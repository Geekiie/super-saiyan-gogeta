// Run npm run haven from this checkout, then node tools/haven/rayWalk.js.
// To check an explicitly published revision, use --public <revision prefix>.
// Two fresh guest contexts, real WebSocket sessions and synthetic keyboard
// timing. Never joins an existing room or reads from a player's profile.
import assert from 'node:assert/strict'
import { mkdir,writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { chart } from '../../game/haven/windray.js'
import { arrange } from '../../game/haven/quantum.js'
import { replayJudge } from '../../game/haven/timing.js'
import { swatches } from '../../game/haven/appearance.js'
import { sites } from '../../game/haven/fieldCamera.js'
import { createLatchTerrain } from '../../game/haven/latchSurvey.js'

const [mode,revision,...extra]=process.argv.slice(2)
const live=mode==='--public'
assert.ok(!extra.length && (process.argv.length===2 ||
  live&&/^[0-9a-f]{7,40}$/.test(revision??'')),'Expected no arguments or --public <revision prefix>')
const base=live?'https://geekiie.github.io/super-saiyan-gogeta/':'http://127.0.0.1:'+Number(process.env.PORT||5173)+'/'
const response=await fetch(base+'manifest.json?v='+Date.now(),{redirect:'error',signal:AbortSignal.timeout(15000)})
assert.ok(response.ok,'Missing manifest')
const manifest=await response.json()
assert.ok(!live||manifest.revision.startsWith(revision),'Unexpected revision '+manifest.revision)
for(const file of ['haven/windray.js','haven/music/windray.json','haven/spriteWindray.js','haven/rayEffects.js'])
  assert.ok(manifest.files[file],'Missing '+file)
const url=base+(live?'?proof='+manifest.revision:'?localRooms')
const outside=live?/^(?!wss:\/\/super-saiyan-gogeta-(?:rooms|battle)\.ratom-us\.workers\.dev\/)/:
  /^(?!ws:\/\/127\.0\.0\.1:(?:8787|8788)\/)/
const dir='output/playwright/haven/windray/'+(live?manifest.revision.slice(0,10):'local')
const names=['Lantern','Skipper'],aliases=['Dawn Petrel','Snow Finch'],looks=['115303','224256'],weapons=['daggers','hammer']
const town='.rh-town',dock=town+'[data-zone=latch][data-partner=yes]',dialog='dialog.rh-tailor[open]'
const stage=createLatchTerrain(),{home,origin}=sites.latch
assert.deepEqual(origin,{x:23,y:3.6,z:-16})
const report={revision:manifest.revision,live,players:[],errors:[]}
const seats=[]
const both=fn=>Promise.all(seats.map(fn))
const shot=(seat,tag)=>seat.page.screenshot({path:dir+'/'+tag+'-'+seat.index+'.png'})
const read=p=>p.locator(town).evaluate(el=>({...el.dataset}))
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:[
  '--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows']})

// Observe the output clock and the projection and palette uploads reaching
// WebGL. Do not modify the game, its renderer, event timestamps or saves.
function observe({duration,dyes}) {
  const probe=window.probe={songs:0,pending:dyes,errors:[],frames:[],shift:0}
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args) {
    const result=start.apply(this,args)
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
    if(probe.songs&&probe.pending.length&&args[4]===168&&args[5]===130&&pixels instanceof Uint8Array){
      const colors=new Set()
      for(let i=0;i<pixels.length;i+=4)if(pixels[i+3])colors.add(pixels[i]*65536+pixels[i+1]*256+pixels[i+2])
      probe.pending=probe.pending.filter(outfit=>!outfit.every(ramp=>ramp.some(color=>colors.has(color))))
    }
    return texSubImage2D.apply(this,args)
  }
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
  if(m.op==='verdict')seat.verdict=m.result
  if(m.op==='strike')seat.strikes++
  if(m.op==='travel'&&m.zone==='latch')seat.travel.push(m)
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
  await page.addInitScript(observe,{duration:chart.duration,dyes})
  await page.goto(url)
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

async function walk(page,axis,goal) {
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
async function saltRoad({page}) {
  for(const [i,target] of [-6.4,5.68,21.35,-8.94,27,-10].entries())await walk(page,i%2?'z':'x',target)
  assert.equal((await read(page)).near,'latch')
  await page.keyboard.press('e')
  await page.click('.rh-speech [data-choice=salt]')
  await page.waitForSelector(dock)
}
async function ready(seat) {
  const {index,page}=seat
  if(index)await page.click('#rh-return')
  else await page.keyboard.press('c')
  await page.waitForSelector('#rh-start')
  assert.match(await page.textContent('.rh-ready h1'),/Windray/i)
  assert.equal(await page.textContent('.rh-song span'),chart.title)
  await page.click('[data-weapon='+weapons[index]+']')
  await shot(seat,'ready')
  await page.click('#rh-start')
}
function at(page,ms) {
  return page.waitForFunction(target=>window.probe.elapsed()>target,ms,{timeout:42000})
}

async function perform(seat) {
  const {page,index,summary}=seat
  await page.waitForFunction(()=>window.probe.songs>0,null,{timeout:60000})
  const {selection,start}=seat
  for(const packet of [selection,start]){
    assert.equal(packet?.id,'windray')
    assert.equal(packet.version,chart.version)
  }
  assert.equal(selection.weapon,weapons[index])
  assert.equal(start.partnerWeapon,weapons[1-index])
  assert.ok(Number.isInteger(selection.seed))
  const part=seat.part=arrange(chart,selection)
  summary.seed=selection.seed
  summary.notes=part.notes.length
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
  assert.equal((await read(page)).zone,'latch')
  assert.deepEqual(await page.locator('.rh-vitals span').allTextContents(),[aliases[index],'The Windray'])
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
  for(const [tag,t] of [['attack',7050],['flute',33800],['return',45750],
    ['cut',chart.finalImpact+450],['school',chart.finalImpact+1720]]){
    await at(page,t)
    if(!index||tag==='attack'||tag==='school')await shot(seat,tag)
  }
  await page.locator('.rh-root #retry').waitFor({timeout:20000})
  await page.locator('.rh-root #duet.verified').waitFor({timeout:9000})
  await shot(seat,'verified')
  const sample=await page.evaluate(()=>{
    const {errors,frames,shift,settled,songs}=window.probe
    function p95(values){
      const sorted=values.map(Math.abs).sort((a,b)=>a-b)
      return Number(sorted[Math.floor(.95*sorted.length)].toFixed(2))
    }
    return {songs,frames:frames.length,frameP95:p95(frames),keys:errors.length,inputP95:p95(errors),
      projection:Number(shift.toFixed(4)),settledMs:Math.round(settled)}
  })
  Object.assign(summary,sample)
  assert.equal(sample.songs,1)
  assert.equal(sample.keys,part.notes.length*2)
  assert.ok(Math.abs(sample.projection+.367)<.003&&sample.settledMs<0,'Camera did not settle before playback')
  await verify(seat)
}

async function verify(seat) {
  const {page,index,submit,edges,verdict,part,summary}=seat
  assert.equal(submit?.total,edges.length)
  assert.equal(submit.meta.chartId,'windray')
  // Reverse the public wire format and replay the exact submitted journal.
  const inputs=edges.map(edge=>[((edge>>>3)-6000000)/1000,(edge>>>1)&3,edge&1])
  const {stats,events}=replayJudge(part,{...submit.meta,inputs})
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
  assert.equal(stats.stamina,0)
  assert.ok(stats.accuracy>.95,'Low synthetic input accuracy')
  assert.ok(seat.strikes>0,'No remote strikes')
  seat.hits=events.filter(e=>e.grade!=='miss')
  Object.assign(summary,{grade:stats.grade,score:stats.score,fullCombo:stats.fullCombo,
    misses:stats.misses,accuracy:stats.accuracy,synchronized:verdict.synchronized,received:seat.strikes})
  console.log(weapons[index],summary)
}
function compare(a,b) {
  assert.equal(a.start.start,b.start.start)
  assert.deepEqual(a.verdict.personal,b.verdict.partner)
  assert.deepEqual(b.verdict.personal,a.verdict.partner)
  // A chord is a single musical accent even when the two arrangements
  // strike it on different fingers. Count each shared target at most once.
  const synchronized=new Set(a.hits.filter(e=>b.hits.some(f=>
    e.target===f.target&&Math.abs(e.time-f.time)<=50)).map(e=>e.target))
  assert.ok(synchronized.size>0)
  assert.equal(a.verdict.synchronized,synchronized.size)
  assert.equal(b.verdict.synchronized,synchronized.size)
  console.log(synchronized.size,'shared accents verified against both replays')
}
async function codex(seat) {
  const {index,page,verdict}=seat
  await page.click('.rh-root #back')
  const progress=await page.evaluate(name=>({
    ray:JSON.parse(localStorage.getItem('haven.guest.codex.windray.1.'+name)),
    hart:localStorage.getItem('haven.guest.codex.1.'+name)
  }),names[index])
  assert.equal(progress.hart,null,'Bellhart incorrectly credited')
  assert.equal(progress.ray?.clears,1)
  assert.equal(progress.ray.best.weapon,weapons[index])
  assert.equal(progress.ray.best.score,verdict.personal.score)
  await page.click('#rh-codex')
  await page.click('.rc-creatures [data-id=windray]')
  await page.waitForSelector('.rc-seal')
  assert.equal(await page.textContent('.rc-copy h2'),'The Windray')
  assert.equal(await page.textContent('.rc-seal'),progress.ray.mastery)
  await shot(seat,'codex')
  await page.click('.rc-close')
  await page.click('#rh-explore')
  await page.waitForSelector(dock)
}
async function checkReturn(seat,code) {
  const {page,sockets,index,travel,summary}=seat
  const pos=await read(page)
  assert.equal(pos.zone,'latch')
  assert.equal(pos.near,'windray')
  assert.ok(Math.hypot(pos.x-home.x,pos.z-home.z)<.4,'Left the observation deck')
  assert.equal(stage.ground(+pos.x,+pos.z),origin.y)
  assert.equal(pos.look,looks[index])
  assert.equal(pos.partnerLook,looks[1-index])
  assert.ok(travel.some(m=>m.speed>0&&m.x>16&&m.z<0),'Missing approach on the stairs')
  assert.ok(travel.some(m=>m.look===looks[1-index]&&Math.hypot(m.x-home.x,m.z-home.z)<.4))
  assert.equal(await page.textContent('#copy strong'),code)
  assert.ok(sockets.length===2&&sockets.every(ws=>!ws.isClosed()),'A socket reconnected')
  Object.assign(summary,{returned:[+pos.x,+pos.z],travel:travel.length})
  await shot(seat,'back')
  await page.click('#rh-journal')
  await page.waitForSelector('.rh-journal')
  const journal=await page.textContent('.rh-journal')
  assert.match(journal,/✓\s*Nine knots of red/)
  assert.match(journal,/A knot of scarlet cord/)
  const {personal,partner}=seat.verdict
  assert.equal(journal.includes('wing scale'),personal.fullCombo&&partner.fullCombo)
  assert.doesNotMatch(journal,/The Bellhart sprang free/)
  await shot(seat,'journal')
  await page.click('.rh-journal .rh-close')
}

try{
  const a=await open()
  const code=await a.page.textContent('#copy strong')
  assert.match(code,/^[A-Z0-9]{6}$/i)
  const b=await open(code)
  await a.page.click('#haven-world')
  await both(outfit)
  await both(saltRoad)
  await ready(a)
  await b.page.waitForSelector('#rh-return.rh-invite',{timeout:60000})
  assert.equal(b.invite?.id,'windray')
  await ready(b)
  console.log('Salt road, guest outfits and Windray invitation passed')
  await both(perform)
  compare(a,b)
  await both(codex)
  await a.page.waitForTimeout(900)
  await both(seat=>checkReturn(seat,code))
  assert.deepEqual(report.errors,[])
  console.log('Verified both guest clears and return to the same deck, room and sockets')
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
