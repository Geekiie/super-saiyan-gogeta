// node tools/haven/artsWalk.js [--public <revision prefix>]
// Two empty guest books. Earn a first clear, equip, and rescue the same
// creature again with two different weapons. No edited saves or clocks.
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {chart} from '../../game/haven/bellhart.js'
import {arrange} from '../../game/haven/quantum.js'
import {replayJudge} from '../../game/haven/timing.js'
import {read} from './duetWalk.js'

const [mode,revision,...rest]=process.argv.slice(2)
const live=mode==='--public'
assert.ok(process.argv.length===2||live&&/^[0-9a-f]{7,40}$/.test(revision??'')&&!rest.length,
  'Expected no arguments or --public <revision prefix>')
const base=live?'https://geekiie.github.io/super-saiyan-gogeta/':'http://127.0.0.1:'+Number(process.env.PORT||5173)+'/'
const response=await fetch(base+'manifest.json?'+Date.now(),{redirect:'error',signal:AbortSignal.timeout(15000)})
assert.ok(response.ok,'Missing manifest')
const manifest=await response.json()
assert.ok(!live||manifest.revision.startsWith(revision),'Unexpected revision '+manifest.revision)
for(const file of ['arts','artsBook','artsHud','timing','ensemble'])assert.ok(manifest.files['haven/'+file+'.js'],file)
const url=base+(live?'?proof='+manifest.revision:'?localRooms')
const outside=live?/^(?!wss:\/\/super-saiyan-gogeta-(?:rooms|battle)\.ratom-us\.workers\.dev\/)/:
  /^(?!ws:\/\/127\.0\.0\.1:(?:8787|8788)\/)/
const dir='output/playwright/haven/arts/'+(live?manifest.revision.slice(0,10):'local')
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:[
  '--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows']})
const town='.rh-town[data-zone=dunlin]',book='dialog.rh-arts[open]',hud='.rh-arts-hud:not([hidden])'
const report={revision:manifest.revision,live,rounds:[],errors:[]}
const seats=[]
const both=fn=>Promise.all(seats.map(fn))
const shot=({page,index},tag)=>page.screenshot({path:dir+'/'+tag+'-'+index+'.png'})
const at=(page,ms)=>page.waitForFunction(t=>window.scoreClock.elapsed()>t,ms,{timeout:68000})
const slotButton=slot=>book+' [data-art="'+slot+'"]'
const closeBook=async page=>{
  await page.keyboard.press('Escape')
  await page.waitForSelector(book,{state:'hidden'})
}
async function join({page,name},code){
  await page.fill('#nickname',name)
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
async function open(code){
  const index=seats.length
  const viewport=index?{width:960,height:540}:{width:1280,height:800}
  const page=await browser.newPage({viewport,serviceWorkers:'block'})
  page.setDefaultTimeout(22000)
  const seat={page,index,name:index?'Gannet':'Dove',slot:index?3:0,weapon:index?'hammer':'daggers',sockets:[]}
  seats.push(seat)
  page.on('pageerror',e=>report.errors.push(e.message))
  page.on('console',m=>{
    if(m.type()==='error'||/could not decode|webgl.*(?:invalid|lost)|sound output unavailable/i.test(m.text()))
      report.errors.push(m.text().slice(0,300))
  })
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort())
  await page.routeWebSocket(outside,ws=>{report.errors.push('Unexpected socket');ws.close()})
  page.on('websocket',ws=>{
    seat.sockets.push(ws)
    for(const [event,sent] of [['framesent',true],['framereceived',false]])ws.on(event,({payload})=>{
      if(typeof payload!=='string'||!payload.startsWith('{'))return
      const m=JSON.parse(payload),round=seat.round
      if(m.type!=='haven'||!round)return
      if(sent&&payload.length>512)report.errors.push('Oversized '+m.op)
      if(sent&&m.op==='ready')round.ready=m
      if(sent&&m.op==='submit')round.submit=m
      if(sent&&m.op==='edges'){
        if(m.offset!==round.edges.length)report.errors.push('Non-contiguous replay')
        round.edges.push(...m.edges)
      }
      if(!sent&&m.op==='start')round.start=m
      if(!sent&&m.op==='verdict')round.verdict=m.result
      if(!sent&&m.op==='strike')round.received.push(m.event)
      if(!sent&&m.op==='reject')report.errors.push(m.reason)
    })
  })
  await page.addInitScript(duration=>{
    const clock=window.scoreClock={songs:0}
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      const result=start.apply(this,args)
      if(!this.loop&&Math.abs(this.buffer?.duration*1000-duration)<12){
        const ctx=this.context,when=args[0],offset=args[1]||0
        clock.songs++
        clock.elapsed=()=>{
          const {contextTime,performanceTime}=ctx.getOutputTimestamp()
          return (contextTime-when+offset)*1000+performance.now()-performanceTime
        }
      }
      return result
    }
  },chart.duration)
  await page.goto(url)
  await join(seat,code)
  return seat
}

async function inspect(seat,clears,mask){
  const {page,name,slot}=seat
  await page.waitForSelector(town)
  if(!live)await page.waitForFunction(()=>!document.querySelector('.rh-passport')||
    document.querySelector('#rh-passport').textContent==='Sign in')
  const progress=await page.evaluate(name=>({
    clears:JSON.parse(localStorage.getItem('haven.guest.codex.1.'+name))?.clears??0,
    mask:Number(localStorage.getItem('haven.arts.1.'+name))
  }),name)
  assert.deepEqual(progress,{clears,mask})
  if(clears===1){
    await page.keyboard.press('j')
    await page.click('#rh-arts')
  }else await page.keyboard.press('k')
  await page.waitForSelector(book)
  const points=page.locator(book+' .ka-points')
  assert.equal(await points.getAttribute('data-total'),String(+!!clears))
  assert.equal(await points.getAttribute('data-free'),String(+!!clears-Number(!!mask)))
  const button=page.locator(slotButton(slot))
  assert.equal(await button.getAttribute('aria-pressed'),String(!!mask))
  if(!clears){
    assert.equal(await button.getAttribute('aria-disabled'),'true')
    assert.ok(await page.isDisabled('#rh-arts-save'))
    await shot(seat,'locked')
  }
  if(clears===1&&!mask){
    await button.click()
    assert.equal(await button.getAttribute('aria-pressed'),'true')
    assert.equal(await points.getAttribute('data-free'),'0')
    assert.equal(await page.getAttribute(slotButton(1),'aria-disabled'),'true')
    await shot(seat,'equip')
    await page.click('#rh-arts-save')
    await page.waitForSelector(book,{state:'hidden'})
    assert.equal(await page.evaluate(name=>Number(localStorage.getItem('haven.arts.1.'+name)),name),1<<slot)
    return
  }
  if(mask){
    await shot(seat,'restored')
    // Unset and choose a different art, then close without saving.
    await button.click()
    await page.click(slotButton(1))
    assert.equal(await page.getAttribute(slotButton(1),'aria-pressed'),'true')
  }
  await closeBook(page)
  assert.equal(await page.evaluate(name=>Number(localStorage.getItem('haven.arts.1.'+name)),name),mask)
}

// Use real browser key events measured from each client’s own Web Audio
// output. Deliberately omit one dagger strike after activating Ghost Note.
// A cooldown retry and an unequipped key should never enter either journal.
function play({notes,slot}){
  const edges=[]
  const key=(at,code,key,state)=>edges.push([at,code,key,state])
  for(const {time,lane,end} of notes){
    if(slot===0&&time===4013)continue
    const char='dfjk'[lane],code='Key'+char.toUpperCase()
    key(time,code,char,true)
    key(end??time+54,code,char,false)
  }
  if(slot!==null){
    const attempt=(at,code,char)=>{
      key(at-100,'Space',' ',true)
      key(at,code,char,true)
      key(at+48,code,char,false)
      key(at+90,'Space',' ',false)
    }
    attempt(1120,'KeyX','x')
    if(slot===0){
      attempt(2700,'KeyZ','z')
      attempt(6300,'KeyZ','z')
    }else{
      for(const t of [10900,14800,31200,47200])attempt(t,'Slash','/')
    }
  }
  edges.sort((a,b)=>a[0]-b[0])
  let index=0
  function step(){
    while(index<edges.length){
      const [time,code,key,down]=edges[index],delay=time-window.scoreClock.elapsed()
      if(delay>1)return setTimeout(step,Math.min(180,delay))
      window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key,bubbles:true,cancelable:true}))
      index++
    }
  }
  step()
}

async function perform(seat,armed){
  const {page,slot,round}=seat
  const mask=armed?1<<slot:undefined
  await page.waitForFunction(n=>window.scoreClock.songs===n,armed?2:1,{timeout:60000})
  assert.equal(round.ready.arts,mask)
  assert.equal(round.start.arts,mask)
  const selection=round.ready.chart
  assert.equal(selection.id,chart.id)
  assert.equal(selection.weapon,armed?seat.weapon:'longsword')
  const part=round.part=armed?arrange(chart,selection):chart
  await page.evaluate(play,{notes:part.notes,slot:armed?slot:null})
  await at(page,1800)
  if(armed){
    const meter=page.locator(hud)
    const status=()=>meter.evaluate(node=>({...node.dataset}))
    const entry=await status()
    assert.equal(+entry.mask,mask)
    assert.equal(+entry.sp,100,'Unequipped key consumed SP')
    assert.equal(+entry.uses,0)
    await at(page,slot===0?3260:13100)
    const cast=await status()
    assert.equal(+cast.active,slot)
    assert.equal(+cast.uses,1)
    assert.ok(+cast.sp>=60&&+cast.sp<70)
    await shot(seat,'active')
    await at(page,slot===0?7100:15600)
    const locked=await status()
    assert.equal(+locked.uses,1)
    assert.ok(+locked.sp>+cast.sp,'SP did not regenerate')
    if(slot===0){
      assert.equal(+locked.active,-1)
      assert.equal(+locked.ghosts,1)
    }
    await shot(seat,'cooldown')
    await at(page,51750)
    const last=await status()
    assert.equal(+last.uses,slot===0?1:3)
    if(slot===0)assert.equal(+last.sp,100)
  }else{
    assert.equal(await page.isVisible(hud),false)
    await shot(seat,'standard')
  }
  await page.locator('.rh-root #retry').waitFor({timeout:65000})
  await page.locator('.rh-root #duet.verified').waitFor({timeout:9000})
  await shot(seat,armed?'arts-clear':'first-clear')
  assert.equal(await page.isVisible(hud),false)
  return verify(seat,mask)
}

async function verify({page,round,slot},mask){
  const {verdict,part,edges,submit}=round
  assert.equal(submit.total,edges.length)
  assert.equal(submit.meta.arts,mask)
  const inputs=edges.map(edge=>{
    const lane=(edge>>>1)&3
    return [(((edge&0x7fffffff)>>>3)-6000000)/1000,edge>=0x80000000?-lane-1:lane,edge&1]
  })
  const judge=round.judge=replayJudge(part,{...submit.meta,inputs})
  const {stats,events}=judge
  assert.ok(verdict.verified&&verdict.victory)
  for(const key of ['score','accuracy','hp','stamina','fullCombo'])assert.equal(verdict.personal[key],stats[key])
  assert.equal(verdict.personal.contribution,Math.min(1.25,judge.work/judge.staminaTarget))
  assert.equal(await page.textContent('.rh-root #outcome'),'Duet victory')
  const number=async id=>Number((await page.textContent('.rh-root #'+id)).replace(/[^0-9]/g,''))
  assert.equal(await number('score'),stats.score)
  assert.equal(await number('miss'),stats.misses)
  assert.ok(stats.accuracy>.95)
  assert.equal(stats.stamina,0)
  const casts=inputs.filter(([,lane])=>lane<0)
  assert.equal(casts.length,!mask?0:slot===0?1:3)
  if(mask){
    assert.ok(casts.every(([,lane,on])=>lane===-1-slot&&on===1))
    const {arts,...plain}=submit.meta
    const baseline=replayJudge(part,{...plain,inputs:inputs.filter(([,lane])=>lane>=0)})
    assert.equal(stats.accuracy,baseline.stats.accuracy)
    assert.equal(stats.misses,baseline.stats.misses)
    assert.equal(stats.maxCombo,baseline.stats.maxCombo)
    assert.ok(judge.work>baseline.work,'No combat benefit from equipped art')
    if(slot===0){
      assert.equal(events.find(e=>e.target===4013).grade,'miss')
      assert.equal(stats.fullCombo,false)
      assert.equal(events.find(e=>e.target===5025).defense,false)
      assert.equal(baseline.events.find(e=>e.target===5025).defense,true)
    }else{
      const guards=events.filter(e=>e.defense&&e.grade==='perfect'&&casts.some(([at])=>e.time>=at&&e.time<at+10000))
      assert.ok(guards.length>0)
      assert.equal(judge.work-baseline.work,60*guards.length)
    }
  }
  return {weapon:part.weapon,arts:mask??0,casts:casts.map(e=>e[0]),accuracy:stats.accuracy,
    score:stats.score,misses:stats.misses,work:judge.work,shared:verdict.synchronized}
}

async function round(armed,room){
  for(const seat of seats)seat.round={edges:[],received:[]}
  for(const {page,index,weapon} of seats){
    if(index)await page.waitForSelector('#rh-return.rh-invite',{timeout:60000})
    await page.click('#rh-return')
    await page.click('[data-weapon='+(armed?weapon:'longsword')+']')
    await page.click('#rh-start')
  }
  const summary=await both(seat=>perform(seat,armed))
  const [a,b]=seats.map(s=>s.round)
  assert.equal(a.start.start,b.start.start)
  assert.deepEqual(a.verdict.personal,b.verdict.partner)
  assert.deepEqual(b.verdict.personal,a.verdict.partner)
  for(const [x,y] of [[a,b],[b,a]]){
    const hits=x.judge.events.filter(e=>e.grade!=='miss')
    const shared=new Set(hits.filter(e=>y.judge.events.some(f=>
      f.grade!=='miss'&&e.target===f.target&&Math.abs(e.time-f.time)<=50)).map(e=>e.target))
    assert.ok(shared.size>0)
    assert.equal(x.verdict.synchronized,shared.size)
    assert.equal(x.received.length,y.judge.events.length)
  }
  report.rounds.push(summary)
  console.log('Verified',summary)
  await both(async({page,sockets})=>{
    await page.click('.rh-root #back')
    if(armed)await page.click('[data-weapon=longsword]')
    await page.waitForSelector('#rh-best')
    await page.click('#rh-explore')
    await page.waitForSelector(town+'[data-partner=yes]')
    assert.equal(await page.textContent('#copy strong'),room)
    assert.ok(sockets.length===2&&sockets.every(ws=>!ws.isClosed()))
  })
}

try{
  const a=await open()
  const room=await a.page.textContent('#copy strong')
  assert.match(room,/^[A-Z0-9]{6}$/i)
  await open(room)
  await a.page.click('#haven-world')
  await both(seat=>inspect(seat,0,0))
  console.log('Empty skill books verified')
  await round(false,room)
  await both(seat=>inspect(seat,1,0))
  console.log('Equipped Ghost Note and Riposte in the same room')
  await round(true,room)
  await both(seat=>inspect(seat,2,1<<seat.slot))
  await both(async seat=>{
    const {page}=seat
    await page.keyboard.press('Escape')
    await page.click('#leave')
    await page.waitForSelector('#nickname')
    await page.reload()
    await join(seat)
    await page.click('#haven-world')
    await inspect(seat,2,1<<seat.slot)
    await page.click('#rh-return')
    await page.waitForSelector('#rh-best')
    await page.click('#rh-best')
    await page.waitForSelector('.rh-play')
    await page.waitForFunction(()=>window.scoreClock.songs===1)
    await at(page,1850)
    assert.equal(await page.isVisible(hud),false,'The old replay used today’s loadout')
    await page.click('#rh-stop')
  })
  assert.deepEqual(report.errors,[])
  report.passed=true
  console.log('Guest skill points, loadouts and original best replays survived reload')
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
