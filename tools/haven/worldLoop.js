// Start npm run haven, then node tools/haven/worldLoop.js. Two private Chrome
// guests, ordinary controls, the real local lobby and battle channels.
import { chromium } from 'playwright'
import { mkdir,writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const dir='output/playwright/haven/world-loop'
const url='http://127.0.0.1:'+(process.env.PORT||5173)+'/?localRooms'
const names=['Aster','Rowan'], guests=[], faults=[], itinerary=[]
const town='.rh-town[data-zone=dunlin][data-partner=yes]'
const markers={haven:'.rh-root',night:'#posture',kart:'#dial'}
const shot=(p,name)=>p.screenshot({path:dir+'/'+name+'.png'})
const both=fn=>Promise.all(guests.map(({page},index)=>fn(page,index)))
const frame=(p,n=3)=>p.evaluate(n=>new Promise(done=>{
  function tick(){if (--n) requestAnimationFrame(tick);else done()}
  requestAnimationFrame(tick)
}),n)
let room
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:[
  '--enable-unsafe-swiftshader','--disable-background-timer-throttling',
  '--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})

async function join(i) {
  const page=await browser.newPage({viewport:{width:i?1056:1280,height:i?660:800},serviceWorkers:'block'})
  const guest={page,ports:[],worlds:[],seen:new Set()}
  guests.push(guest)
  page.setDefaultTimeout(22000)
  page.on('pageerror',e=>{console.error(e);faults.push(e.message)})
  page.on('console',m=>{
    if (/WebGL.*(lost|invalid|error)|shader error/i.test(m.text()) ||
        (m.type()==='error'&&!m.text().includes('Failed to load resource'))) faults.push(m.text())
  })
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:)/,route=>route.abort())
  await page.routeWebSocket(/^wss?:\/\/(?!127\.0\.0\.1:878[78]\/)/,ws=>{
    faults.push('Nonlocal socket blocked')
    ws.close()
  })
  page.on('websocket',socket=>{
    const port=new URL(socket.url()).port
    guest.ports.push(port)
    socket.on('close',()=>faults.push(names[i]+' socket closed on port '+port))
    if (port!=='8788') return
    socket.on('framereceived',({payload})=>{
      if(typeof payload!=='string'||payload[0]!=='{') return
      const m=JSON.parse(payload)
      if(m.type==='world') guest.worlds.push(m.world)
      if(m.type==='pose'&&m.flying) guest.seen.add('flight')
      if(m.type==='night'&&m.data?.crouch&&m.data.light===false) guest.seen.add('stealth')
      if(m.type==='kart'&&m.data?.speed>1) guest.seen.add('racing')
      if(m.type==='haven'&&m.op==='travel'&&m.speed>0) guest.seen.add('walking')
    })
  })
  // Observe the real mixer and transport. Keep individual sources until their
  // ended event or context shutdown. Global one-shot effects may finish later.
  await page.addInitScript(()=>{
    const start=AudioBufferSourceNode.prototype.start
    const voices=new Set()
    AudioBufferSourceNode.prototype.start=function(...args){
      const value=start.apply(this,args)
      if (this.loop||this.buffer?.duration===66) {
        if (this.buffer.duration===66) window.elapsedInSong=()=>this.context.currentTime-args[0]
        voices.add(this)
        this.addEventListener('ended',()=>voices.delete(this),{once:true})
      }
      return value
    }
    window.activeVoices=()=>[...voices].filter(v=>v.context.state!=='closed')
    window.rememberVoices=()=>{window.previousVoices=window.activeVoices()}
  })
  await page.goto(url)
  await page.fill('#nickname',names[i])
  if (i) {
    await page.click('#join')
    await page.fill('#code',room)
    await page.click('#connect')
  } else await page.click('#create')
  await page.locator('#hud:not([hidden])').waitFor({state:'attached'})
  if (!i) room=await page.locator('#copy strong').textContent()
  await frame(page,8)
  await page.evaluate(()=>document.exitPointerLock())
  await page.waitForSelector('#haven-world')
  return page
}

async function enter(world,i) {
  const trigger=guests[i].page
  const button='#'+world+'-world'
  await both(p=>p.evaluate(()=>window.rememberVoices()))
  if (!await trigger.locator(button).isVisible()) await trigger.keyboard.press('Escape')
  await trigger.click(button)
  itinerary.push(world)
  await both(async(p,index)=>{
    await p.locator(button+'[aria-pressed=true]').waitFor({state:'attached'})
    if (world==='haven') {
      await p.waitForSelector(town)
      await p.waitForFunction(()=>document.pointerLockElement===null)
      await p.waitForFunction(()=>window.activeVoices().some(v=>v.loop&&v.buffer.duration>80))
    } else {
      // The other seat did not initiate the switch, so its click supplies
      // the user gesture required for its own pointer lock.
      if (await p.locator('#resume').isVisible()) await p.click('#resume')
      await p.waitForFunction(()=>document.pointerLockElement===document.querySelector('#game'))
      await p.waitForSelector(markers[world]||'#equipped')
    }
    await frame(p)
    await p.waitForFunction(()=>!window.previousVoices.some(v=>window.activeVoices().includes(v)))
    for (const [id,selector] of Object.entries(markers)) {
      assert.equal(await p.locator(selector).count(),Number(world===id),world+' stale or duplicated '+id+' UI')
    }
    assert.equal(await p.locator('.rh-folio').count(),Number(world==='haven'))
    assert.equal(await p.locator('dialog[open]').count(),0,'A dialog followed the party across worlds')
    assert.equal(await p.locator('.vitals .hp:visible').count(),world==='arena'?2:0)
    assert.equal(await p.locator('#copy strong').textContent(),room)
    assert.equal(await p.locator('.roster span').textContent(),names[1-index])
    assert.equal(await p.locator('.roster b').textContent(),'2 / 2')
    assert.deepEqual(guests[index].ports,['8787','8788'])
    assert.deepEqual(guests[index].worlds,itinerary)
  })
  assert.deepEqual(faults,[])
  console.log(names[i],'took both players into',world)
}

async function dunlin(p) {
  const x=Number(await p.locator(town).getAttribute('data-x'))
  await p.keyboard.down('d')
  try {
    await p.waitForFunction(x=>Number(document.querySelector('.rh-town').dataset.x)>x+.5,x)
  } finally {await p.keyboard.up('d')}
  await p.keyboard.press('j')
  await p.waitForSelector('.rh-journal')
  await p.keyboard.press('Escape')
  await p.waitForSelector(town)
  assert.equal(await p.locator('.rh-journal').isVisible(),false)
  assert.equal(await p.locator('#escape').isVisible(),false)
}

try {
  const a=await join(0),b=await join(1)
  await both(p=>p.locator('.roster b').filter({hasText:'2 / 2'}).waitFor())
  await enter('haven',0)
  await both(dunlin)
  await shot(a,'dunlin')
  await enter('arena',1)
  await both(async p=>{
    await p.keyboard.press('v')
    await p.keyboard.press('f')
    await p.waitForSelector('#air[data-flying=true]')
    assert.match(await p.locator('#view-key b').textContent(),/3rd person/)
    await frame(p,9)
  })
  await shot(a,'arena')
  await enter('haven',0)
  await both(dunlin)
  await enter('night',0)
  await both(async p=>{
    await p.locator('#crew').filter({hasText:'Partner online'}).waitFor()
    await p.keyboard.press('c')
    await p.keyboard.press('f')
    await p.locator('#light').filter({hasText:'Light off'}).waitFor()
    await p.waitForSelector('#posture.low')
    await frame(p,8)
  })
  await shot(b,'night')
  await enter('haven',1)
  await both(dunlin)
  // Leave a real solo fight from the second seat while the song plays.
  await a.click('#rh-return')
  await a.click('#rh-solo')
  await a.waitForFunction(()=>window.activeVoices().some(v=>v.buffer.duration===66),null,{timeout:45000})
  await a.waitForSelector('canvas[aria-label^="Rhythm lanes"]:visible')
  await a.waitForFunction(()=>window.elapsedInSong()>.65)
  await shot(a,'interrupted-duel')
  await enter('kart',1)
  await both(p=>p.keyboard.down('w'))
  try {
    await both(p=>p.locator('#speed').filter({hasText:/^\d{2,}$/}).waitFor())
    await both(p=>frame(p,8))
    await shot(a,'kart')
  } finally {await both(p=>p.keyboard.up('w'))}
  await enter('haven',0)
  await both(dunlin)
  await shot(b,'return')
  // The first Night Shift ended crouched in the dark. A new shift should
  // start unencumbered, with the flashlight on for both participants.
  await a.keyboard.press('m')
  await a.waitForSelector('dialog.rh-folio[open]')
  await shot(a,'interrupted-atlas')
  await enter('night',1)
  await both(async p=>{
    await p.locator('#crew').filter({hasText:'Partner online'}).waitFor()
    assert.equal(await p.locator('#light').textContent(),'Light on')
    assert.equal(await p.locator('#posture').textContent(),'Quiet')
  })
  await enter('haven',0)
  await both(dunlin)
  await shot(b,'final')
  const results=guests.map(({ports,worlds,seen},i)=>{
    assert.deepEqual([...seen].sort(),['flight','racing','stealth','walking'])
    return {name:names[i],ports,worlds,received:[...seen]}
  })
  assert.deepEqual(faults,[])
  await writeFile(dir+'/report.json',JSON.stringify({results,faults},null,2))
  console.log('All world transitions passed with both original socket pairs, controls, peer traffic and audio cleanup.')
} catch (e) {
  console.error('World sequence',itinerary,'Errors',faults.slice(0,3))
  await both(async(p,i)=>{
    console.error(names[i],guests[i].ports,guests[i].worlds,guests[i].seen,
      await p.evaluate(()=>({locked:!!document.pointerLockElement,voices:window.activeVoices().map(v=>v.buffer.duration)})))
    await shot(p,'failed-'+i)
  })
  throw e
} finally {await browser.close()}
