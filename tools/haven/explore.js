// Start npm run haven, then node tools/haven/explore.js [--tour] [--pad] [--video].
// Keep two independent saves. Observe the HUD and room traffic, and walk
// the routes with ordinary keypresses so blocked doors fail the test.
import assert from 'node:assert/strict'
import { mkdir,writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const tour=process.argv.includes('--tour'), video=process.argv.includes('--video')
const dir='output/playwright/haven/explore'
const url='http://127.0.0.1:'+(process.env.PORT||5173)+'/?localRooms'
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

async function open(code) {
  const viewport=code?{width:1056,height:660}:{width:1440,height:900}
  const page=await browser.newPage({viewport,...video&&!code&&{recordVideo:{dir,size:viewport}}})
  const received=[]
  seats.push({page,received})
  page.setDefaultTimeout(18000)
  page.on('pageerror',e=>{if (!faults.length) console.error(e);faults.push(e.message)})
  page.on('console',m=>{if (m.type()==='error' && /WebGL|shader/i.test(m.text())) faults.push(m.text())})
  page.on('websocket',socket=>{
    if (!socket.url().startsWith('ws://127.0.0.1:')) faults.push('Unexpected external socket')
    socket.on('framereceived',({payload})=>{
      if (typeof payload!=='string'||!payload.startsWith('{')) return
      const m=JSON.parse(payload)
      if (m.type==='haven'&&m.op==='travel') received.push(m)
    })
  })
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:)/,route=>route.abort())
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
  await close(p,speech)
  await checkJournal(p,/Reedwake/,true)
  await close(p,journal)
  await walk(p,'x',-15.95)
  await walk(p,'z',1.1)
  await shot(p,'tavern-door')
  await interact(p,'tavern')
  await zone(p,'tavern')
  await Promise.all([peer(p,false),peer(q,false)])
  await walk(p,'z',-2.9,true)
  await interact(p,'hooks')
  await choice(p,'hooks')
  await shot(p,'tavern')
  await close(p,speech)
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
  await p.keyboard.press('Escape')
  await p.click('#arena-world')
  await done(x=>x.locator('.rh-root').waitFor({state:'detached'}))
  assert.equal(await p.locator('#copy strong').textContent(),code)
  await p.evaluate(()=>document.exitPointerLock())
  await p.click('#haven-world')
  await zone(p,'dunlin')
  await checkJournal(p,/Reedwake/,true)
  await shot(p,'saved')
  await close(p,journal)
  if (process.argv.includes('--pad')) await checkPad(p)
  const summary=seats.map(({received})=>{
    for (const m of received) for (const field of Object.keys(m)) {
      assert.ok(['type','op','zone','x','z','speed','yaw','weapon'].includes(field),'Unexpected travel field '+field)
    }
    const moving=received.filter(m=>m.speed>0)
    assert.ok(moving.length>1,'Each player should receive multiple movement packets')
    assert.ok(received.some(m=>m.zone==='tavern'),'Each player should receive tavern positions')
    return {samples:received.length,moving:moving.length,zones:[...new Set(received.map(m=>m.zone))]}
  })
  assert.deepEqual(faults,[])
  await writeFile(dir+'/presence.json',JSON.stringify({tour,summary},null,2))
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
