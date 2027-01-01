// Two fresh guest contexts, real WebSocket sessions and synthetic keyboard
// timing. Never joins an existing room or reads from a player's profile.
import assert from 'node:assert/strict'
import { mkdir,writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { arrange } from '../../game/haven/quantum.js'
import { replayJudge } from '../../game/haven/timing.js'
import { swatches } from '../../game/haven/appearance.js'
import { duetSummary } from '../../game/haven/results.js'
import { encounter } from '../../game/haven/catalog.js'

const looks=['115303','224256'],weapons=['daggers','hammer']
const town='.rh-town',dialog='dialog.rh-tailor[open]'
export const read=page=>page.locator(town).evaluate(el=>({...el.dataset}))

// Observe the output clock and the projection and palette uploads reaching
// WebGL. Do not modify the game, its renderer, event timestamps or saves.
function observe({duration,dyes,bossSize}) {
  const probe=window.probe={songs:0,pending:dyes,errors:[],frames:[],shift:0,bossFrames:0,ending:[]}
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args) {
    const result=start.apply(this,args)
    if(bossSize&&probe.songs&&!this.loop&&probe.elapsed()>duration-9000)
      probe.ending.push({ms:Math.round(this.buffer.duration*1000),delay:Math.round(1000*(args[0]-this.context.currentTime)),
        rate:Number(this.playbackRate.value.toFixed(2))})
    if(!this.loop&&Math.abs(this.buffer?.duration*1000-duration)<12) {
      const ctx=this.context,when=args[0],offset=args[1]||0
      probe.songs++
      probe.elapsed=()=>{
        const stamp=ctx.getOutputTimestamp()
        return (stamp.contextTime-when+offset)*1000+performance.now()-stamp.performanceTime
      }
      let last
      function sample(t) {
        if(last)probe.frames.push(t-last)
        last=t
        if(probe.elapsed()<duration)requestAnimationFrame(sample)
      }
      requestAnimationFrame(sample)
    }
    return result
  }
  const gl=WebGL2RenderingContext.prototype
  const {uniformMatrix4fv,texSubImage2D}=gl
  gl.uniformMatrix4fv=function(location,transpose,matrix,...rest) {
    if(probe.songs&&matrix.length===16&&matrix[11]===-1&&matrix[15]===0&&matrix[8]<probe.shift) {
      probe.shift=matrix[8]
      if(probe.settled==null&&probe.shift<-.36)probe.settled=probe.elapsed()
    }
    return uniformMatrix4fv.call(this,location,transpose,matrix,...rest)
  }
  gl.texSubImage2D=function(...args) {
    const pixels=args[8]
    if(probe.songs&&bossSize&&args[4]===bossSize[0]&&args[5]===bossSize[1]&&pixels instanceof Uint8Array)probe.bossFrames++
    if(probe.songs&&probe.pending.length&&args[4]===168&&args[5]===130&&pixels instanceof Uint8Array){
      const colors=new Set()
      for(let i=0;i<pixels.length;i+=4)if(pixels[i+3])colors.add(pixels[i]*65536+pixels[i+1]*256+pixels[i+2])
      probe.pending=probe.pending.filter(outfit=>!outfit.every(ramp=>ramp.some(color=>colors.has(color))))
    }
    return texSubImage2D.apply(this,args)
  }
}

export async function walk(page,axis,goal) {
  for(let attempt=0;attempt<5;attempt++){
    const gap=goal-Number((await read(page))[axis])
    if(Math.abs(gap)<.24)return
    const key=axis==='x'?(gap>0?'d':'a'):(gap>0?'s':'w'),run=Math.abs(gap)>3
    if(run)await page.keyboard.down('Shift')
    await page.keyboard.down(key)
    try{
      await page.waitForFunction(({axis,goal,gap,run})=>{
        const at=Number(document.querySelector('.rh-town').dataset[axis])
        return Math.sign(gap)*(goal-at)<=(run?.18:.09)
      },{axis,goal,gap,run},{timeout:14500})
    }finally{
      await page.keyboard.up(key)
      if(run)await page.keyboard.up('Shift')
    }
    await page.waitForTimeout(150)
  }
  assert.fail('Missed '+axis+'='+goal+' at '+JSON.stringify(await read(page)))
}
function at(page,ms) {
  return page.waitForFunction(target=>window.probe.elapsed()>target,ms,{timeout:64000})
}

function compare(a,b,sharedTargets) {
  assert.equal(a.start.start,b.start.start)
  assert.deepEqual(a.verdict.personal,b.verdict.partner)
  assert.deepEqual(b.verdict.personal,a.verdict.partner)
  if(sharedTargets){
    const targets=seat=>new Set(seat.judge.events.map(e=>e.target))
    const other=targets(b)
    assert.equal([...targets(a)].filter(t=>other.has(t)).length,sharedTargets)
  }
  // A chord is a single musical accent even when the two arrangements
  // strike it on different fingers. Count each shared target at most once.
  const synchronized=new Set(a.hits.filter(e=>b.hits.some(f=>
    e.target===f.target&&Math.abs(e.time-f.time)<=50)).map(e=>e.target))
  assert.ok(synchronized.size>0)
  assert.equal(a.verdict.synchronized,synchronized.size)
  assert.equal(b.verdict.synchronized,synchronized.size)
  console.log(synchronized.size,'shared accents verified against both replays')
}
export async function runDuetWalk({chart,zone,name,names,aliases,art,approach,captures,finish,returned,bossSize,sharedTargets,requireFC=false,restore}){
  const entry=encounter(chart.id,chart.version)
  assert.equal(entry.name,name)
  assert.equal(entry.zone,zone)
  const [mode,revision,...extra]=process.argv.slice(2)
  const live=mode==='--public'
  assert.ok(!extra.length && (process.argv.length===2 ||
    live&&/^[0-9a-f]{7,40}$/.test(revision??'')),'Expected no arguments or --public <revision prefix>')
  const base=live?'https://geekiie.github.io/super-saiyan-gogeta/':'http://127.0.0.1:'+Number(process.env.PORT||5173)+'/'
  const response=await fetch(base+'manifest.json?v='+Date.now(),{redirect:'error',signal:AbortSignal.timeout(15000)})
  assert.ok(response.ok,'Missing manifest')
  const manifest=await response.json()
  assert.ok(!live||manifest.revision.startsWith(revision),'Unexpected revision '+manifest.revision)
  for(const file of ['haven/'+chart.id+'.js','haven/music/'+chart.id+'.json',...art])
    assert.ok(manifest.files[file],'Missing '+file)
  const url=base+(live?'?proof='+manifest.revision:'?localRooms')
  const outside=live?/^(?!wss:\/\/super-saiyan-gogeta-(?:rooms|battle)\.ratom-us\.workers\.dev\/)/:
    /^(?!ws:\/\/127\.0\.0\.1:(?:8787|8788)\/)/
  const dir='output/playwright/haven/'+chart.id+'/'+(live?manifest.revision.slice(0,10):'local')
  const report={revision:manifest.revision,live,players:[],errors:[]}
  const seats=[]
  const both=fn=>Promise.all(seats.map(fn))
  const shot=(seat,tag)=>seat.page.screenshot({path:dir+'/'+tag+'-'+seat.index+'.png'})
  await mkdir(dir,{recursive:true})
  const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:[
    '--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows']})

  async function join({page,index},code){
    await page.fill('#nickname',names[index])
    if(code){
      await page.click('#join')
      await page.fill('#code',code)
      await page.click('#connect')
    }else await page.click('#create')
    await page.waitForSelector('#hud:not([hidden])',{state:'attached'})
    await page.waitForTimeout(750)
    await page.evaluate(()=>document.exitPointerLock())
    await page.waitForSelector('#haven-world')
  }

  function packet(seat,sent,payload) {
    if(typeof payload!=='string'||!payload.startsWith('{'))return
    if(aliases.some(alias=>payload.includes(alias)))report.errors.push('Guest alias transmitted')
    const m=JSON.parse(payload)
    if(m.type!=='haven')return
    if(sent){
      if(m.op==='ready')seat.selection=m.chart
      if(m.op==='submit')seat.submit=m
      if(m.op==='edges') {
        if(m.offset!==seat.edges.length)report.errors.push('Non-contiguous replay')
        seat.edges.push(...m.edges)
      }
      return
    }
    if(m.op==='reject')report.errors.push('Duet rejected · '+m.reason)
    if(m.op==='start')seat.start=m
    if(m.op==='invite')seat.invite=m
    if(m.op==='verdict'){
      seat.verdict=m.result
      seat.verdictMs=seat.page.evaluate(()=>window.probe.elapsed()).catch(()=>null)
    }
    if(m.op==='strike')seat.strikes++
    if(m.op==='travel'&&(m.zone===zone||m.zone==='dry'))seat.travel.push(m)
  }

  async function open(code) {
    const index=seats.length,viewport=index?{width:960,height:540}:{width:1152,height:720}
    const page=await browser.newPage({viewport,serviceWorkers:'block'})
    const seat={page,index,sockets:[],travel:[],strikes:0,edges:[],summary:{viewport,weapon:weapons[index]}}
    seats.push(seat)
    report.players.push(seat.summary)
    page.setDefaultTimeout(22000)
    page.on('pageerror',e=>report.errors.push(e.message))
    page.on('console',m=>{
      if(m.type()==='error'||/could not decode|webgl.*(?:invalid|lost)|sound output unavailable/i.test(m.text()))
        report.errors.push(m.text().slice(0,300))
    })
    await page.routeWebSocket(outside,ws=>{report.errors.push('Unexpected socket');ws.close()})
    await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort())
    page.on('websocket',ws=>{
      seat.sockets.push(ws)
      ws.on('framereceived',({payload})=>packet(seat,false,payload))
      ws.on('framesent',({payload})=>packet(seat,true,payload))
    })
    const dyes=looks.map(look=>swatches.map((options,i)=>
      Object.values(options[look[i+1]].colors).map(color=>parseInt(color,16))))
    await page.addInitScript(observe,{duration:chart.duration,dyes,bossSize})
    await page.goto(url)
    await join(seat,code)
    return seat
  }

  async function outfit({page,index}) {
    await page.waitForSelector(town+'[data-zone=dunlin][data-partner=yes]')
    await page.click('#rh-style')
    await page.fill(dialog+' input',aliases[index])
    for(const [i,value] of [...looks[index]].entries())
      await page.click(dialog+' [data-choice="'+i+'"][data-value="'+value+'"]')
    await page.click('#rh-sew')
    await page.waitForSelector(town+'[data-look="'+looks[index]+'"][data-partner-look="'+looks[1-index]+'"]')
  }

  async function ready(seat) {
    const {index,page}=seat
    if(index)await page.click('#rh-return')
    else await page.keyboard.press('c')
    await page.waitForSelector('#rh-start')
    assert.ok((await page.textContent('.rh-ready h1')).toLowerCase().includes(name.toLowerCase()))
    assert.equal(await page.textContent('.rh-song span'),chart.title)
    await page.click('[data-weapon='+weapons[index]+']')
    assert.ok((await page.textContent('.rh-detail')).includes(entry.heads[weapons[index]]+'\u00a0notes'))
    await shot(seat,'ready')
    await page.click('#rh-start')
  }
  async function perform(seat) {
    const {page,index,summary}=seat
    await page.waitForFunction(()=>window.probe.songs>0,null,{timeout:60000})
    const {selection,start}=seat
    for(const packet of [selection,start]){
      assert.equal(packet?.id,chart.id)
      assert.equal(packet.version,chart.version)
    }
    assert.equal(selection.weapon,weapons[index])
    assert.equal(start.partnerWeapon,weapons[1-index])
    assert.ok(Number.isInteger(selection.seed))
    const part=seat.part=arrange(chart,selection)
    summary.seed=selection.seed
    summary.notes=part.notes.length
    summary.releases=part.notes.filter(n=>n.end!=null).length
    assert.equal(summary.notes,entry.heads[weapons[index]])
    assert.equal(summary.releases,entry.releases[weapons[index]])
    // Schedule from the actual Web Audio origin. Split checks of long notes
    // into physical key edges and let the installed judge process the events.
    await page.evaluate(notes=>{
      const {elapsed,errors}=window.probe
      const edges=[]
      for(const {time,end,lane} of notes) {
        edges.push([time,lane,'keydown'],[end??time+54,lane,'keyup'])
      }
      edges.sort((a,b)=>a[0]-b[0])
      let index=0
      function advance(){
        while(index<edges.length){
          const [at,lane,type]=edges[index],delay=at-elapsed()
          if(delay>1)return setTimeout(advance,Math.min(180,delay))
          const key='dfjk'[lane]
          errors.push(-delay)
          window.dispatchEvent(new KeyboardEvent(type,{code:'Key'+key.toUpperCase(),key,bubbles:true}))
          index++
        }
      }
      advance()
    },part.notes)
    await at(page,-1250)
    assert.equal((await read(page)).zone,zone)
    assert.deepEqual(await page.locator('.rh-vitals span').allTextContents(),[aliases[index],name])
    const lanes=await page.locator('canvas[aria-label^="Rhythm lanes"]:visible').boundingBox()
    const {width,height}=summary.viewport
    assert.ok(lanes&&Math.abs(lanes.x-width*.117375)<1&&Math.abs(lanes.width-width*.2835)<1)
    assert.ok(Math.abs(lanes.height-height*.92)<1)
    const vitals=await page.locator('.rh-vitals').boundingBox()
    assert.ok(vitals.x>lanes.x+lanes.width&&vitals.x+vitals.width<=width+1)
    await shot(seat,'stance')
    await at(page,900)
    assert.match(await page.textContent('.rh-foot span'),/Duet/)
    await page.waitForFunction(()=>!window.probe.pending.length,null,{timeout:9000})
    for(const [tag,t,both] of captures){
      await at(page,t)
      if(!index||both)await shot(seat,tag)
    }
    if(finish){
      await at(page,chart.finalImpact+200)
      for(let i=0;!seat.verdictMs&&i<250;i++)await page.waitForTimeout(20)
      const start=await seat.verdictMs
      assert.ok(Number.isFinite(start),'No verdict during the release')
      summary.verdictMs=Math.round(start)
      for(const [tag,t,both] of finish){
        await at(page,start+t)
        assert.ok(await page.isVisible('.rh-vitals'),'Coda interrupted before '+tag)
        if(!index||both)await shot(seat,tag)
      }
      summary.ending=await page.evaluate(()=>window.probe.ending)
    }
    await page.locator('.rh-root #retry').waitFor({timeout:20000})
    await page.locator('.rh-root #duet.verified').waitFor({timeout:9000})
    await shot(seat,'verified')
    const sample=await page.evaluate(()=>{
      const {errors,frames,shift,settled,songs,bossFrames}=window.probe
      function p95(values){
        const sorted=values.map(Math.abs).sort((a,b)=>a-b)
        return Number(sorted[Math.floor(.95*sorted.length)].toFixed(2))
      }
      return {songs,bossFrames,frames:frames.length,frameP95:p95(frames),keys:errors.length,inputP95:p95(errors),
        projection:Number(shift.toFixed(4)),settledMs:Math.round(settled)}
    })
    Object.assign(summary,sample)
    assert.equal(sample.songs,1)
    if(bossSize)assert.ok(sample.bossFrames>100,'Missing boss animation')
    assert.equal(sample.keys,part.notes.length*2)
    assert.ok(Math.abs(sample.projection+.367)<.003&&sample.settledMs<0,'Camera did not settle before playback')
    await verify(seat)
  }

  async function verify(seat) {
    const {page,index,submit,edges,verdict,part,summary}=seat
    assert.equal(submit?.total,edges.length)
    assert.equal(submit.meta.chartId,chart.id)
    // Reverse the public wire format and replay the exact submitted journal.
    const inputs=edges.map(edge=>[((edge>>>3)-6000000)/1000,(edge>>>1)&3,edge&1])
    const {stats,events,work,staminaTarget}=seat.judge=replayJudge(part,{...submit.meta,inputs})
    const text=id=>page.textContent('.rh-root #'+id)
    const number=async id=>Number((await text(id)).replace(/[^0-9]/g,''))
    assert.equal(await text('title'),chart.title)
    assert.equal(await text('outcome'),'Duet victory')
    assert.equal(await text('grade'),stats.grade)
    assert.equal(await text('accuracy'),(100*stats.accuracy).toFixed(2)+'%')
    assert.equal(await number('score'),stats.score)
    assert.equal(await number('combo'),stats.maxCombo)
    assert.equal(await number('miss'),stats.misses)
    assert.equal(verdict?.verified,true)
    assert.equal(verdict.victory,true)
    assert.equal(verdict.personal.weapon,weapons[index])
    assert.equal(verdict.partner.weapon,weapons[1-index])
    for(const key of ['score','accuracy','hp','stamina','fullCombo'])assert.equal(verdict.personal[key],stats[key])
    assert.equal(verdict.personal.contribution,Math.min(1.25,work/staminaTarget))
    assert.equal(verdict.stamina,0)
    const team=duetSummary(verdict)
    assert.equal(await text('team'),team.message)
    assert.equal(await text('partner'),team.partner)
    assert.ok((await text('own-share')).endsWith(team.ownShare))
    assert.ok((await text('partner-share')).endsWith(team.partnerShare))
    if(requireFC){
      assert.equal(stats.fullCombo,true,'Lost the full-combo finisher')
      assert.equal(await text('combo-label'),'Full combo')
      assert.equal(stats.maxCombo,stats.total)
    }
    assert.equal(stats.stamina,0)
    assert.ok(stats.accuracy>.95,'Low synthetic input accuracy')
    assert.ok(seat.strikes>0,'No remote strikes')
    seat.hits=events.filter(e=>e.grade!=='miss')
    Object.assign(summary,{grade:stats.grade,score:stats.score,fullCombo:stats.fullCombo,
      contribution:verdict.personal.contribution,misses:stats.misses,accuracy:stats.accuracy,synchronized:verdict.synchronized,received:seat.strikes})
    console.log(weapons[index],summary)
  }
  async function codex(seat){
    const {index,page,verdict}=seat
    await page.click('.rh-root #back')
    const progress=await page.evaluate(([id,name])=>({
      foe:JSON.parse(localStorage.getItem('haven.guest.codex.'+id+'.1.'+name)),
      hart:localStorage.getItem('haven.guest.codex.1.'+name)
    }),[chart.id,names[index]])
    assert.equal(progress.hart,null,'Bellhart incorrectly credited')
    assert.equal(progress.foe?.clears,1)
    assert.equal(progress.foe.best.weapon,weapons[index])
    assert.equal(progress.foe.best.score,verdict.personal.score)
    assert.equal(progress.foe.fullComboClear,verdict.personal.fullCombo)
    await page.click('#rh-codex')
    await page.click('.rc-creatures [data-id='+chart.id+']')
    await page.waitForSelector('.rc-seal')
    assert.equal(await page.textContent('.rc-copy h2'),name)
    assert.equal(await page.textContent('.rc-seal'),progress.foe.mastery)
    await shot(seat,'codex')
    await page.click('.rc-close')
    await page.click('#rh-explore')
    await page.waitForSelector(town+'[data-zone='+zone+'][data-partner=yes]')
  }
  async function checkReturn(seat,code) {
    const {page,sockets,index,travel,summary}=seat
    const pos=await read(page)
    assert.equal(pos.zone,zone)
    assert.equal(pos.near,chart.id)
    assert.equal(pos.look,looks[index])
    assert.equal(pos.partnerLook,looks[1-index])
    assert.equal(await page.textContent('#copy strong'),code)
    assert.ok(sockets.length===2&&sockets.every(ws=>!ws.isClosed()),'A socket reconnected')
    Object.assign(summary,{returned:[+pos.x,+pos.z],travel:travel.length})
    await shot(seat,'back')
    await returned(seat,{pos,shot,looks,names,aliases})
  }

  try{
    const a=await open()
    const code=await a.page.textContent('#copy strong')
    assert.match(code,/^[A-Z0-9]{6}$/i)
    const b=await open(code)
    await a.page.click('#haven-world')
    await both(outfit)
    await both(seat=>approach(seat,shot))
    await ready(a)
    await b.page.waitForSelector('#rh-return.rh-invite',{timeout:60000})
    assert.equal(b.invite?.id,chart.id)
    await ready(b)
    console.log('Approach, guest outfits and '+name+' invitation passed')
    await both(perform)
    compare(a,b,sharedTargets)
    await both(codex)
    await a.page.waitForTimeout(900)
    await both(seat=>checkReturn(seat,code))
    console.log('Verified both guest clears and return to the same site, room and sockets')
    if(restore)await both(async seat=>{
      const {page}=seat
      await page.keyboard.press('Escape')
      await page.click('#leave')
      await page.waitForSelector('#nickname')
      await page.reload()
      await join(seat)
      await page.click('#haven-world')
      await page.waitForSelector(town+'[data-zone=dunlin][data-partner=no]')
      await restore(seat,{shot,names,aliases})
    })
    assert.deepEqual(report.errors,[])
    report.passed=true
  }catch(error){
    report.passed=false
    report.failure=error.message
    await Promise.allSettled(seats.map(async seat=>{
      console.error('Guest',seat.index,await read(seat.page).catch(()=>null),
        await seat.page.locator('.rh-status').textContent({timeout:600}).catch(()=>null))
      await shot(seat,'failure')
    }))
    console.error(report.errors.slice(0,4))
    throw error
  }finally{
    await browser.close()
    await writeFile(dir+'/summary.json',JSON.stringify(report,null,2))
  }
}
