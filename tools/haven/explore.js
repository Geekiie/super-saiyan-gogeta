// Start npm run haven, then node tools/haven/explore.js [--tour] [--pad] [--hooks] [--video] [--portraits].
// --public=<revision prefix> uses two fresh guests in a new public room.
// Keep two independent saves. Observe the HUD and room traffic, and walk
// the routes with ordinary keypresses so blocked doors fail the test.
import assert from 'node:assert/strict'
import { mkdir,writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { chart } from '../../game/haven/bellhart.js'
import { validLook } from '../../game/haven/appearance.js'

const tour=process.argv.includes('--tour'), video=process.argv.includes('--video')
const hooks=process.argv.includes('--hooks')
const zoom=process.argv.includes('--zoom')
const atlas='.rh-folio[open]'
const survey=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('haven.map.1.Aster')))
const release=process.argv.find(arg=>arg.startsWith('--public'))
const base='https://geekiie.github.io/super-saiyan-gogeta/'
let revision
if(release){
  assert.match(release,/^--public=[a-f0-9]{7,40}$/)
  assert.ok(!hooks,'Keep audio instrumentation on local runs')
  const response=await fetch(base+'manifest.json?v='+Date.now(),{redirect:'error',signal:AbortSignal.timeout(15000)})
  assert.ok(response.ok,'Cannot read public game manifest')
  revision=(await response.json()).revision
  assert.ok(revision.startsWith(release.slice(9)),'Unexpected public revision '+revision)
}
const dir='output/playwright/haven/explore'+(release?'/'+revision.slice(0,10):'')
const url=release?base+'?proof='+revision:'http://127.0.0.1:'+(process.env.PORT||5173)+'/?localRooms'
const outside=release?/^(?!wss:\/\/super-saiyan-gogeta-(?:rooms|battle)\.ratom-us\.workers\.dev\/)/:
  /^(?!ws:\/\/127\.0\.0\.1:(?:8787|8788)\/)/
const town='.rh-town:not([hidden])'
const speech='.rh-speech', journal='.rh-journal'
const faults=[], seats=[]
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:[
  '--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows']})
const shot=(p,id)=>p.screenshot({path:dir+'/'+id+'.png'})
const read=p=>p.locator(town).evaluate(el=>({...el.dataset}))
const visible=(p,selector)=>p.locator(selector).waitFor()
async function panel(p,selector) {
  await visible(p,selector)
  const {x,y,width,height}=await p.locator(selector).boundingBox()
  const view=p.viewportSize()
  assert.ok(x>=0 && y>=0 && x+width<=view.width && y+height<=view.height,
    selector+' extends outside viewport at '+JSON.stringify({x,y,width,height,view}))
}
const peer=(p,yes)=>visible(p,town+'[data-partner="'+(yes?'yes':'no')+'"]')
const zone=(p,id)=>visible(p,town+'[data-zone="'+id+'"]')
const done=fn=>Promise.all(seats.map(({page},i)=>fn(page,i)))
const frames=(p,n)=>p.evaluate(n=>new Promise(resolve=>{
  function tick() { if (--n>0) requestAnimationFrame(tick); else resolve() }
  requestAnimationFrame(tick)
}),n)
async function lensCheck(p,name,scroll,receive=true){
  // Observe real wheel consumption. Store full frame captures so an
  // off-axis room or the performance lens can be inspected independently.
  const view=p.viewportSize()
  await p.mouse.move(view.width*.59,view.height*.45)
  await p.evaluate(()=>{window.wheelCheck=[];window.addEventListener('wheel',e=>{
    queueMicrotask(()=>window.wheelCheck.push(e.defaultPrevented))
  },{once:true})})
  await p.mouse.wheel(0,scroll)
  await p.waitForFunction(()=>window.wheelCheck.length)
  assert.equal(await p.evaluate(()=>window.wheelCheck[0]),receive,name)
  await p.waitForTimeout(530)
  await shot(p,'zoom-'+name)
}

async function open(code) {
  const viewport=code?{width:1056,height:660}:{width:1440,height:900}
  const page=await browser.newPage({viewport,...video&&!code&&{recordVideo:{dir,size:viewport}}})
  const received=[]
  seats.push({page,received})
  page.setDefaultTimeout(18000)
  page.on('pageerror',e=>{if (!faults.length) console.error(e);faults.push(e.message)})
  page.on('console',m=>{if (m.type()==='error' && /WebGL|shader/i.test(m.text())) faults.push(m.text())})
  page.on('websocket',socket=>{
    if (outside.test(socket.url())) faults.push('Unexpected external socket')
    socket.on('framereceived',({payload})=>{
      if (typeof payload!=='string'||!payload.startsWith('{')) return
      const m=JSON.parse(payload)
      if (m.type==='haven'&&m.op==='travel') received.push(m)
    })
  })
  await page.routeWebSocket(outside,ws=>{faults.push('Unexpected destination');ws.close()})
  if(!release)await page.route(/^https?:\/\/(?!127\.0\.0\.1:)/,route=>route.abort())
  if (hooks && !code) await page.addInitScript(()=>{
    const real=AudioBufferSourceNode.prototype.start
    window.songs=[]
    window.copper=[]
    AudioBufferSourceNode.prototype.start=function(...args) {
      if (this.buffer?.duration===66) window.songs.push({context:this.context,when:args[0],offset:args[1]||0})
      if (Math.abs(this.buffer?.duration-.75)<.01) window.copper.push(this.playbackRate.value)
      return real.apply(this,args)
    }
    window.elapsed=()=>{
      const {context,when,offset}=window.songs.at(-1), output=context.getOutputTimestamp()
      return (output.contextTime-when+offset)*1000+performance.now()-output.performanceTime
    }
  })
  await page.goto(url)
  await page.fill('#nickname',code?'Rowan':'Aster')
  if (code) {
    await page.click('#join')
    await page.fill('#code',code)
    await page.click('#connect')
  } else await page.click('#create')
  await page.waitForSelector('#hud:not([hidden])',{state:'attached'})
  await page.waitForTimeout(800)
  await page.evaluate(()=>document.exitPointerLock())
  await visible(page,'#haven-world')
  return page
}

// Stop by observed coordinates instead of assuming a fixed framerate. The
// engine caps a frame at 80 ms, even on software WebGL or during captures.
async function walk(p,axis,goal,run=false) {
  const [neg,pos]=axis==='x'?['a','d']:['w','s']
  for (let attempt=0;attempt<3;attempt++) {
    const from=Number((await read(p))[axis]), sign=Math.sign(goal-from)
    if (Math.abs(goal-from)<.32) return
    const key=sign>0?pos:neg
    const sprint=run && !attempt && Math.abs(goal-from)>3
    if (sprint) await p.keyboard.down('Shift')
    await p.keyboard.down(key)
    try {
      await p.waitForFunction(({axis,goal,sign,sprint})=>{
        const value=Number(document.querySelector('.rh-town').dataset[axis])
        return (goal-value)*sign<=(sprint?.27:.145)
      },{axis,goal,sign,sprint},{timeout:12000})
    } catch (e) {
      throw Error('Blocked approaching '+axis+'='+goal+' at '+JSON.stringify(await read(p)),{cause:e})
    } finally {
      await p.keyboard.up(key)
      if (sprint) await p.keyboard.up('Shift')
    }
    await frames(p,7)
  }
  assert.ok(Math.abs(Number((await read(p))[axis])-goal)<.35,'Could not reach '+axis+'='+goal)
}
async function interact(p,id) {
  const here=await read(p)
  assert.equal(here.near,id,'Expected '+id+' at '+JSON.stringify(here))
  await p.keyboard.press('e')
}
const choice=(p,id)=>p.locator(speech+' .rh-choices button[data-choice="'+id+'"]').click()
async function close(p,selector) {
  await p.keyboard.press('Escape')
  await p.locator(selector).waitFor({state:'hidden'})
  assert.ok(await p.locator(town).isVisible(),'Closing a book or dialogue should not pause the room')
}
async function checkJournal(p,goal,hasTicket) {
  await p.keyboard.press('j')
  await panel(p,journal)
  assert.match(await p.locator('.rh-next').textContent(),goal)
  assert.equal((await p.locator('.rh-items').textContent()).includes('Passenger brass'),hasTicket)
}
async function stayStill(p) {
  const before=await read(p)
  await p.keyboard.down('d')
  await frames(p,10)
  await p.keyboard.up('d')
  const after=await read(p)
  assert.ok(Math.abs(before.x-after.x)<.01,'Reading should block movement')
}
async function playHooks(p) {
  const status=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('haven.story.1.Aster')).lessons)
  let take=0
  for (let i=0;i<4;i++) {
    if (!i) await choice(p,'hook-0')
    const {first,count,start}=chart.phrases[i*2]
    await choice(p,'practice-'+i*2)
    if (!i) {
      await p.waitForFunction(i=>window.songs.length>i,take++)
      await visible(p,'.rh-root #retry')
      assert.match(await p.locator('.rh-root #outcome').textContent(),/Try again/)
      assert.equal(await status(),0)
      await p.click('.rh-root #retry')
    }
    await p.waitForFunction(i=>window.songs.length>i,take++)
    await p.evaluate(notes=>{
      for(const n of notes) for(const [type,t] of [['keydown',n.time],['keyup',n.end??n.time+75]]) {
        const key='DFJK'[n.lane]
        setTimeout(()=>window.dispatchEvent(new KeyboardEvent(type,{code:'Key'+key,key:key.toLowerCase(),bubbles:true})),
          Math.max(0,t-window.elapsed()))
      }
    },chart.notes.slice(first,first+count))
    assert.equal(await p.locator('.rh-town').getAttribute('data-zone'),'tavern')
    await p.waitForFunction(t=>window.elapsed()>t,start+1900)
    await shot(p,'pans-'+i)
    await visible(p,'.rh-root #retry')
    assert.match(await p.locator('.rh-root #outcome').textContent(),/Hook earned/)
    assert.equal(await status(),(2<<i)-1)
    await p.waitForTimeout(680)
    await shot(p,'hook-'+i)
    if(i===2) {
      await p.click('.rh-root #replay')
      await p.waitForFunction(i=>window.songs.length>i,take++)
      await visible(p,'.rh-root #retry')
      assert.match(await p.locator('.rh-root #outcome').textContent(),/Replay/)
      assert.equal(await status(),7)
    }
    if (i<3) await p.click('.rh-root #rehearse')
    else {
      assert.match(await p.locator('.rh-root #best').textContent(),/Low Table cup/)
      await p.click('.rh-root #back')
    }
    await zone(p,'tavern')
    console.log('Hook earned',i,await status())
  }
  await walk(p,'x',0)
  const rates=await p.evaluate(()=>window.copper)
  for(const rate of [.73,.87,1.095,1.3]) assert.ok(rates.some(n=>Math.abs(rate-n)<.001),'Missing pot strike '+rate)
  await checkJournal(p,/Reedwake/,true)
  assert.match(await p.locator('.rh-items').textContent(),/Low Table cup/)
  await close(p,journal)
}
async function visitMill(p,q) {
  await walk(p,'x',-15.8)
  await walk(p,'z',8,true)
  await walk(p,'x',-9.5,true)
  await walk(p,'z',5.65)
  await walk(p,'x',0,true)
  await shot(p,'bridge')
  await walk(p,'x',14,true)
  await walk(p,'z',-5.5,true)
  await shot(p,'mill-door')
  await interact(p,'mill')
  await zone(p,'mill')
  await peer(q,false)
  await walk(p,'z',-.65)
  await walk(p,'x',1.35)
  await shot(p,'mill')
  await interact(p,'miller')
  await choice(p,'wheel')
  await close(p,speech)
  await checkJournal(p,/Reedwake/,true)
  assert.match(await p.locator('.rh-entries').textContent(),/wheel/i)
  await close(p,journal)
  await walk(p,'x',0)
  await walk(p,'z',3.4)
  await interact(p,'exit')
  await zone(p,'dunlin')
  await peer(q,true)
  await walk(p,'x',14)
  await walk(p,'z',5.65,true)
  await walk(p,'x',41.4,true)
  await interact(p,'causeway')
  await panel(p,speech)
  await shot(p,'causeway')
  await choice(p,'practice-0')
  await visible(p,'.rh-play')
  await p.waitForFunction(()=>document.querySelector('.rh-foot span').textContent.includes('first toll'))
  await shot(p,'practice')
  if(zoom){
    await lensCheck(p,'duel-wide',460)
    await lensCheck(p,'duel-close',-460)
  }
  await p.click('#rh-stop')
}

// Feed the browser's polling API, leaving the real gamepad and control
// handlers untouched. This verifies the standard layout, not hardware.
async function checkPad(p) {
  await p.bringToFront()
  await p.evaluate(()=>{
    const pad={connected:true,mapping:'standard',axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]})
  })
  async function tap(index) {
    await p.evaluate(i=>navigator.getGamepads()[0].buttons[i].pressed=true,index)
    await frames(p,3)
    await p.evaluate(i=>navigator.getGamepads()[0].buttons[i].pressed=false,index)
    await frames(p,3)
  }
  await tap(3)
  await panel(p,journal)
  await tap(2)
  await panel(p,atlas)
  await tap(1)
  await p.locator(atlas).waitFor({state:'hidden'})
  await tap(3)
  await panel(p,journal)
  await tap(1)
  await p.locator(journal).waitFor({state:'hidden'})
  assert.equal(await p.locator('#rh-journal kbd').textContent(),'Y')
  await p.evaluate(()=>{
    const pad=navigator.getGamepads()[0]
    pad.axes[0]=.8
    pad.buttons[5].pressed=true
  })
  await p.waitForFunction(()=>Number(document.querySelector('.rh-town').dataset.x)>-7.4)
  await p.evaluate(()=>{
    const pad=navigator.getGamepads()[0]
    pad.axes[0]=.06
    pad.buttons[5].pressed=false
  })
  await frames(p,10)
  const here=await read(p)
  assert.equal(here.near,'tavi')
  await frames(p,12)
  // Allow the last few millimetres of natural deceleration after running.
  assert.ok(Math.abs((await read(p)).x-here.x)<.01,'Stick jitter should stay inside the dead zone')
  await tap(0)
  await panel(p,speech)
  await tap(13)
  assert.equal(await p.locator('.rh-choices button:nth-child(2):focus').count(),1)
  await shot(p,'gamepad')
  await tap(1)
  await p.locator(speech).waitFor({state:'hidden'})
  await tap(1)
  await visible(p,'#rh-start')
  await p.evaluate(()=>delete navigator.getGamepads)
  await frames(p,5)
  console.log('Emulated controller journal, analog run, dead zone, conversation, D-pad and return passed.')
}

try {
  const p=await open()
  const code=await p.locator('#copy strong').textContent()
  const q=await open(code)
  await p.click('#haven-world')
  await done(x=>zone(x,'dunlin'))
  await done(x=>peer(x,true))
  await shot(p,'dunlin')
  if(zoom){
    await lensCheck(p,'wide',400)
    await lensCheck(p,'closer',-400)
    await lensCheck(p,'close',-400)
  }
  const initial=await survey(p)
  assert.ok(initial.dunlin && !initial.alder)
  await p.keyboard.press('m')
  await panel(p,atlas)
  if(zoom)await lensCheck(p,'map',120,false)
  await stayStill(p)
  assert.equal(await p.locator('.rf-sheets button').count(),1)
  await shot(p,'first-map')
  await close(p,atlas)
  console.log('Paired keepers in Dunlin.')
  await Promise.all([walk(p,'x',-7),walk(q,'x',-13.5,true)])
  await interact(p,'tavi')
  await panel(p,speech)
  await stayStill(p)
  await shot(p,'tavi')
  await choice(p,'passage')
  await close(p,speech)
  await checkJournal(p,/Dessa/,true)
  await stayStill(p)
  await shot(p,'journal')
  await close(p,journal)
  await checkJournal(q,/Tavi/,false)
  await close(q,journal)
  await walk(p,'x',-15.8,true)
  await walk(p,'z',1.65,true)
  await walk(p,'x',-13.6)
  await interact(p,'dessa')
  await choice(p,'manifest')
  await shot(p,'dessa')
  if(process.argv.includes('--portraits')){
    const desktop=p.viewportSize()
    for(const [width,height] of [[360,740],[568,320],[768,600],[1280,720]]){
      await p.setViewportSize({width,height})
      await frames(p,3)
      await panel(p,speech)
      const box=p.locator(speech)
      assert.equal(await box.locator('.rh-speaker:visible').getAttribute('data-sitter'),'dessa')
      assert.ok(await box.evaluate(el=>el.scrollWidth<=el.clientWidth),'Conversation is too wide at '+width)
      await box.screenshot({path:dir+'/speaker-'+width+'.png'})
    }
    await p.setViewportSize(desktop)
    await frames(p,3)
  }
  await close(p,speech)
  await checkJournal(p,/Reedwake/,true)
  await close(p,journal)
  await walk(p,'x',-15.95)
  await walk(p,'z',1.1)
  await shot(p,'tavern-door')
  await interact(p,'tavern')
  await zone(p,'tavern')
  await Promise.all([peer(p,false),peer(q,false)])
  if(zoom){
    await lensCheck(p,'room',-200)
    await lensCheck(p,'room-wide',400)
  }
  await checkJournal(p,/Reedwake/,true)
  await p.click('#rh-map')
  await panel(p,atlas)
  assert.match(await p.locator('.rf-image').getAttribute('aria-label'),/Knotted Oar/)
  await p.keyboard.press('m')
  await p.locator(atlas).waitFor({state:'hidden'})
  await p.locator(journal).waitFor({state:'hidden'})
  await walk(p,'z',-2.9,true)
  await interact(p,'hooks')
  await choice(p,'hooks')
  await shot(p,'tavern')
  if (hooks) await playHooks(p)
  else await close(p,speech)
  await walk(q,'x',-15.8)
  await walk(q,'z',1.1,true)
  await interact(q,'tavern')
  await zone(q,'tavern')
  await done(x=>peer(x,true))
  await frames(q,10)
  await shot(q,'tavern-pair')
  await walk(p,'z',3.8,true)
  await interact(p,'exit')
  await zone(p,'dunlin')
  await peer(q,false)
  await walk(q,'z',3.8)
  await interact(q,'exit')
  await zone(q,'dunlin')
  await done(x=>peer(x,true))
  console.log('Independent journal answers, tavern, partner separation and reunion passed.')
  if (tour) await visitMill(p,q)
  else await p.click('#rh-return')
  await visible(p,'#rh-start')
  await p.click('#rh-start')
  await visible(q,'#rh-return.rh-invite')
  await shot(q,'invite')
  await q.click('#rh-return')
  await q.click('#rh-decline')
  await p.waitForFunction(()=>document.querySelector('#rh-explore').disabled===false)
  const visited=await survey(p)
  assert.notDeepEqual(visited,initial)
  await p.keyboard.press('Escape')
  await p.click('#arena-world')
  await done(x=>x.locator('.rh-root').waitFor({state:'detached'}))
  assert.equal(await p.locator('#copy strong').textContent(),code)
  await p.evaluate(()=>document.exitPointerLock())
  await p.click('#haven-world')
  await zone(p,'dunlin')
  await checkJournal(p,/Reedwake/,true)
  assert.deepEqual(await survey(p),visited)
  await shot(p,'saved')
  await close(p,journal)
  if (process.argv.includes('--pad')) await checkPad(p)
  const summary=seats.map(({received})=>{
    for (const m of received) {
      if(m.zone==='away') {
        assert.deepEqual(m,{type:'haven',op:'travel',zone:'away'})
        continue
      }
      for (const field of Object.keys(m)) {
        assert.ok(['type','op','zone','x','z','speed','yaw','weapon','look','relic'].includes(field),'Unexpected travel field '+field)
      }
      assert.ok(validLook(m.look),'Expected a valid keeper appearance')
      if ('relic' in m) assert.ok([1,2,3].includes(m.relic),'Unexpected relic')
    }
    const moving=received.filter(m=>m.speed>0)
    assert.ok(moving.length>1,'Each player should receive multiple movement packets')
    assert.ok(received.some(m=>m.zone==='tavern'),'Each player should receive tavern positions')
    return {samples:received.length,moving:moving.length,zones:[...new Set(received.map(m=>m.zone))]}
  })
  assert.deepEqual(faults,[])
  await writeFile(dir+'/presence.json',JSON.stringify({revision,tour,summary},null,2))
  console.log('Invite, decline, same room and restored journal passed.',summary)
} catch (e) {
  console.error('Script or WebGL errors',faults.slice(0,4))
  await done(async (x,i)=>{
    console.error('Client',i,await x.locator('.rh-town').evaluateAll(nodes=>nodes.map(n=>({...n.dataset}))))
    await shot(x,'failed-'+i)
  })
  throw e
} finally {
  for (const context of browser.contexts()) await context.close()
  await browser.close()
}
