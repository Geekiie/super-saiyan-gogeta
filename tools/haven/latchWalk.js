// npm run haven, then node tools/haven/latchWalk.js
// Two guests in a fresh local room. Drive the actual controls, including the
// narrow path and both flights of the signal station, without editing saves.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import {swatches,validLook} from '../../game/haven/appearance.js'

const url='http://127.0.0.1:'+Number(process.env.PORT||5173)+'/?localRooms'
const dir='output/playwright/haven/latch/walk'
const town='.rh-town:not([hidden])',speech='.rh-speech',map='.rh-folio[open]',book='.rh-journal'
const guests=[],faults=[],evidence=[]
const both=fn=>Promise.all(guests.map(({page},i)=>fn(page,i)))
const read=p=>p.locator(town).evaluate(el=>({...el.dataset}))
const shot=(p,label)=>p.screenshot({path:dir+'/'+label+'.png'})
const closed=(p,which)=>p.locator(which).waitFor({state:'hidden'})
const zone=(p,id,peer)=>p.locator(town+'[data-zone="'+id+'"][data-partner="'+(peer?'yes':'no')+'"]').waitFor()
const button=(p,id)=>p.locator(speech+' [data-choice="'+id+'"]')
const line=p=>p.locator(speech+' p').textContent()
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:[
  '--enable-unsafe-swiftshader','--disable-background-timer-throttling',
  '--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']})
async function open(name,code) {
  const viewport=code?{width:960,height:540}:{width:1280,height:800}
  const page=await browser.newPage({viewport,serviceWorkers:'block'})
  const sockets=[],travel=[]
  guests.push({page,sockets,travel,name})
  page.setDefaultTimeout(20000)
  page.on('pageerror',e=>faults.push(e.message))
  page.on('console',m=>{
    if(m.type()==='error'||/Could not decode|Sound output unavailable|WebGL.*(?:invalid|lost)/i.test(m.text()))faults.push(m.text())
  })
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort())
  await page.routeWebSocket(/^wss?:\/\/(?!127\.0\.0\.1:878[78]\/)/,ws=>{faults.push('Nonlocal socket');ws.close()})
  page.on('websocket',ws=>{
    sockets.push(ws)
    ws.on('framereceived',({payload})=>{
      if(typeof payload!=='string'||payload[0]!=='{')return
      const msg=JSON.parse(payload)
      if(msg.type==='haven'&&msg.op==='travel'&&msg.zone==='latch')travel.push(msg)
    })
  })
  await page.addInitScript(()=>{
    // Check the actual speaker calls and raster uploads, separately from
    // presence packets that may come from a keeper outside the camera.
    const gl=WebGL2RenderingContext.prototype,upload=gl.texSubImage2D
    gl.texSubImage2D=function(...args){
      const pending=window.palettes,pixels=args[8]
      if(pending?.length&&args[4]===112&&args[5]===96&&pixels instanceof Uint8Array){
        const colors=new Set()
        for(let i=0;i<pixels.length;i+=4)if(pixels[i+3])colors.add(pixels[i]*65536+pixels[i+1]*256+pixels[i+2])
        window.palettes=pending.filter(dyes=>!dyes.every(ramp=>ramp.some(c=>colors.has(c))))
      }
      return upload.apply(this,args)
    }
    window.themes=[]
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      const result=start.apply(this,args)
      if(this.loop&&this.buffer?.duration>70)window.themes.push(Math.round(this.buffer.duration))
      // Ignore the shorter dialogue button click that precedes the copper.
      if(window.knocks&&!this.loop&&Math.abs(this.buffer?.duration-.747)<.01)
        window.knocks.push({time:Math.max(this.context.currentTime,args[0]||0),rate:this.playbackRate.value})
      return result
    }
  })
  await page.goto(url)
  await page.fill('#nickname',name)
  if(code){
    await page.click('#join')
    await page.fill('#code',code)
    await page.click('#connect')
  }else await page.click('#create')
  await page.waitForSelector('#hud:not([hidden])',{state:'attached'})
  await page.waitForTimeout(700)
  await page.evaluate(()=>document.exitPointerLock())
  await page.waitForSelector('#haven-world')
  return page
}
async function walk(p,axis,goal) {
  for(let i=0;i<5;i++){
    const gap=goal-Number((await read(p))[axis])
    if(Math.abs(gap)<.21)return
    const key=axis==='x'?(gap>0?'d':'a'):(gap>0?'s':'w'),run=Math.abs(gap)>3
    if(run)await p.keyboard.down('Shift')
    await p.keyboard.down(key)
    try{
      await p.waitForFunction(({axis,goal,gap,run})=>{
        const at=Number(document.querySelector('.rh-town').dataset[axis])
        return Math.sign(gap)*(goal-at)<=(run?.18:.09)
      },{axis,goal,gap,run},{timeout:14500})
    }finally{
      await p.keyboard.up(key)
      if(run)await p.keyboard.up('Shift')
    }
    await p.waitForTimeout(140)
  }
  assert.fail('Could not reach '+axis+'='+goal+' at '+JSON.stringify(await read(p)))
}
async function path(p,...points){
  for(const [i,value] of points.entries())if(value!==null)await walk(p,i%2?'z':'x',value)
}
async function panel(p,which) {
  const el=p.locator(which),view=p.viewportSize()
  await el.waitFor()
  const {x,y,width,height}=await el.boundingBox()
  assert.ok(x>=0&&y>=0&&x+width<=view.width+1&&y+height<=view.height+1,which+' outside viewport')
  assert.ok(await el.evaluate(n=>n.scrollWidth<=n.clientWidth+1),which+' text truncated')
}
async function close(p,which) {
  await p.keyboard.press('Escape')
  await closed(p,which)
  assert.ok(await p.locator('#resume').isHidden(),'Closing a panel paused the room')
}
async function talk(p,id,...choices) {
  const state=await read(p)
  assert.equal(state.near,id,'Expected '+id+' at '+JSON.stringify(state))
  await p.keyboard.press('e')
  await panel(p,speech)
  for(const choice of choices)await button(p,choice).click()
  await panel(p,speech)
}
async function atlas(p,seen) {
  await p.keyboard.press('m')
  await panel(p,map)
  assert.equal(await p.locator('.rf-sheets [aria-pressed=true]').getAttribute('data-sheet'),'latch')
  const labels=await p.locator('.rf-image').getAttribute('aria-label')
  assert.match(labels,/Latch.*Disused bridge/)
  assert.equal(labels.includes('Hidden ledge'),seen)
  await shot(p,seen?'ledge-chart':'bridge-chart')
  await close(p,map)
}
async function journal(p,flag,photo) {
  await p.keyboard.press('j')
  await panel(p,book)
  const rows=await p.locator('.rh-entries h4').allTextContents()
  assert.ok(rows.some(t=>/✓\s*The fleet in cork/.test(t)))
  assert.equal(rows.some(t=>/✓\s*A dry first step/.test(t)),!!flag)
  const items=await p.locator('.rh-items h4').allTextContents()
  const keepsake=items.filter(t=>/gold sailcloth|crimson thread/i.test(t))
  assert.deepEqual(keepsake,flag?[flag==='gold'?'A square of gold sailcloth':'A crimson thread']:[])
  if(photo){
    await p.locator('.rh-items').scrollIntoViewIfNeeded()
    await shot(p,photo)
  }
  await close(p,book)
}
async function enter(p,trace) {
  await talk(p,'latch')
  if(trace){
    await p.keyboard.press('1')
    assert.match(await line(p),/Paid in salt/)
    await button(p,'salt').click()
  }else await p.keyboard.press('2')
  await closed(p,speech)
  await p.locator(town+'[data-zone=latch]').waitFor()
  assert.equal(await p.locator(town+' header h2').textContent(),'Latch')
}
async function together(p,i) {
  const {look,partnerLook}=await read(p)
  assert.ok(validLook(look)&&validLook(partnerLook)&&look!==partnerLook)
  const palettes=[look,partnerLook].map(code=>swatches.map((ramp,i)=>Object.values(ramp[code[i+1]].colors).map(v=>parseInt(v,16))))
  await p.evaluate(dyes=>{window.palettes=dyes},palettes)
  await p.waitForFunction(()=>!window.palettes.length)
  await shot(p,'together-'+i)
}
async function bridge(p,i) {
  await path(p,-11,7.5)
  await talk(p,'gantry','floats')
  assert.match(await line(p),/Thimble, two then one/)
  await close(p,speech)
  await journal(p,null)
  await path(p,null,9,-14.7,-6)
  if(!i){
    await talk(p,'finch','trace')
    assert.match(await line(p),/E. A. S. T./)
    await shot(p,'finch')
    await close(p,speech)
  }
  await path(p,null,-3.5,0,-5.9)
  if(!i)await atlas(p,false)
  await talk(p,'arch',...(i?['study']:[]))
  assert.match(await line(p),i?/EAST|Finch knows/:/EAST/)
  await close(p,speech)
  await path(p,null,-3.5,11,-10.32,i?9.3:8)
}
async function listen(p,i){
  await talk(p,'ledge')
  await p.evaluate(()=>{window.knocks=[]})
  await p.keyboard.press('1')
  assert.match(await line(p),/Two close knocks, a pause, then one/)
  await p.waitForTimeout(1350)
  const notes=await p.evaluate(()=>{const heard=window.knocks;window.knocks=null;return heard})
  assert.equal(notes.length,3,JSON.stringify(notes))
  const [first,second,last]=notes.map(n=>n.time)
  assert.ok(notes.every(n=>Math.abs(n.rate-.68)<.001),JSON.stringify(notes))
  assert.ok(Math.abs(second-first-.22)<.025&&Math.abs(last-second-.70)<.025,JSON.stringify(notes))
  evidence[i]={notes}
  await shot(p,'sounding-post-'+i)
  await close(p,speech)
  if(!i)await atlas(p,true)
  await path(p,11,-3.5,0,9,8)
  await talk(p,'dyer','square')
  assert.match(await line(p),/sister/)
  await close(p,speech)
  if(i)await path(p,null,7.45,28,-3,23.9,-8.5)
  else await path(p,19,-8.5,22.2)
}
async function hoist(p,i){
  const flag=i?'crimson':'gold'
  await talk(p,'loft','gudgeon')
  assert.match(await line(p),/Wrong spacing/)
  await button(p,'thimble').click()
  await button(p,i?'gold':'crimson').click()
  await button(p,'back').click()
  await button(p,flag).click()
  await button(p,'hoist').click()
  assert.match(await line(p),i?/heel/:/carpet/)
  await shot(p,flag+'-arrival')
  await close(p,speech)
  await journal(p,flag,flag+'-book')
  await talk(p,'loft')
  assert.equal(await p.locator(speech+' [data-choice]').count(),1)
  await close(p,speech)
  await shot(p,flag+'-loft')
  await path(p,19,9,-14.7,-6)
  await talk(p,'finch')
  assert.match(await line(p),i?/button/:/washing duty/)
  await close(p,speech)
  await walk(p,'z',-11)
  await talk(p,'skiff')
}
async function sail(p) {
  await button(p,'sail').click()
  await closed(p,speech)
  await p.locator(town+'[data-zone=dunlin][data-near=ferry]').waitFor()
}
async function restored(p) {
  // A fresh room after the original connections have been checked. Use the
  // same nickname, through the lobby, to read the stored quest and atlas.
  await p.keyboard.press('Escape')
  await p.click('#leave')
  await p.waitForSelector('#nickname')
  await p.reload()
  await p.fill('#nickname',guests[0].name)
  await p.click('#create')
  await p.waitForSelector('#hud:not([hidden])',{state:'attached'})
  await p.waitForTimeout(700)
  await p.evaluate(()=>document.exitPointerLock())
  await p.click('#haven-world')
  await zone(p,'dunlin',false)
  await journal(p,'gold','restored')
  await p.keyboard.press('m')
  await panel(p,map)
  await p.keyboard.press('ArrowRight')
  assert.match(await p.locator('.rf-image').getAttribute('aria-label'),/Latch.*Signal loft.*Hidden ledge/)
  await shot(p,'restored-chart')
  await close(p,map)
}
try {
  const a=await open('Kite'),room=await a.locator('#copy strong').textContent()
  assert.ok(room.trim())
  const b=await open('Orris',room)
  await a.click('#haven-world')
  await both(p=>zone(p,'dunlin',true))
  await both(p=>path(p,-6.4,5.68,21.35,-8.94,27,-10))
  await enter(a,true)
  await Promise.all([zone(a,'latch',false),zone(b,'dunlin',false)])
  await walk(a,'x',-30)
  assert.equal((await read(a)).near,'exit')
  await a.keyboard.press('e')
  await both(p=>zone(p,'dunlin',true))
  await both(p=>enter(p,false))
  await both(p=>zone(p,'latch',true))
  await walk(b,'x',-24.7)
  await both(together)
  await both(p=>p.waitForFunction(()=>window.themes.includes(100)))
  console.log('Salt road, west exit and shared keeper sprites passed')
  await both(bridge)
  await both(listen)
  console.log('Bridge, hidden ledge, three knocks and signal stairs passed')
  await both(hoist)
  await shot(a,'skiff')
  await sail(a)
  await Promise.all([zone(a,'dunlin',false),zone(b,'latch',false)])
  await sail(b)
  await both(p=>zone(p,'dunlin',true))
  await both((p,i)=>journal(p,i?'crimson':'gold'))
  for(const [i,{page,name,sockets,travel}] of guests.entries()){
    assert.equal(await page.locator('#copy strong').textContent(),room)
    assert.deepEqual(sockets.map(s=>new URL(s.url()).port),['8787','8788'])
    assert.ok(sockets.every(s=>!s.isClosed()))
    assert.ok(travel.some(t=>t.speed>0&&t.z<-7&&t.x>17),'No moving keeper reached the signal deck')
    for(const msg of travel)for(const k of Object.keys(msg))
      assert.ok(['type','op','zone','x','z','yaw','speed','weapon','look'].includes(k),'Unexpected travel field '+k)
    const themes=await page.evaluate(()=>window.themes)
    assert.deepEqual(themes,i?[87,100,87]:[87,100,87,100,87])
    Object.assign(evidence[i],{name,themes,packets:travel.length,viewport:page.viewportSize()})
  }
  await restored(a)
  assert.deepEqual(faults,[])
  await writeFile(dir+'/walk.json',JSON.stringify(evidence,null,2))
  console.log('Both pennants, keepsakes and skiff returns on original sockets passed',evidence)
}catch(e){
  console.error(faults.slice(0,3))
  await both(async(p,i)=>{
    console.error('Guest',i,await read(p).catch(()=>null),await line(p).catch(()=>null))
    await shot(p,'failed-'+i).catch(()=>{})
  })
  throw e
}finally{
  await browser.close()
}
