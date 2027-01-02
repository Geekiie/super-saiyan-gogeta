// npm run haven, then node tools/haven/dryWalk.js or --public <revision prefix>.
// Follow two fresh guests from the lobby to different endings and back.
// Movement, bells, choices and recovery only use the game controls.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import {swatches,validLook} from '../../game/haven/appearance.js'

const [mode,revision]=process.argv.slice(2),live=mode==='--public'
assert.ok(process.argv.length===2||process.argv.length===4&&live&&/^[0-9a-f]{7,40}$/.test(revision),
  'Expected no arguments or --public <revision prefix>')
const base=live?'https://geekiie.github.io/super-saiyan-gogeta/':'http://localhost:'+Number(process.env.PORT||5173)+'/'
const response=await fetch(base+'manifest.json?v='+Date.now(),{redirect:'error',signal:AbortSignal.timeout(15000)})
assert.ok(response.ok,'Missing manifest')
const manifest=await response.json()
assert.ok(!live||manifest.revision.startsWith(revision),'Unexpected revision '+manifest.revision)
for(const file of ['dry','dryQuest','dryArchitecture','dryWorks'])assert.ok(manifest.files['haven/'+file+'.js'],'Missing '+file)
assert.ok(manifest.files['audio/dry.json'],'Missing Dry Bell theme')
const url=base+(live?'?proof='+manifest.revision:'?localRooms')
const outside=live?/^(?!wss:\/\/super-saiyan-gogeta-(?:rooms|battle)\.ratom-us\.workers\.dev\/)/:
  /^(?!ws:\/\/(?:127\.0\.0\.1|localhost):(?:8787|8788)\/)/
const dir='output/playwright/haven/dry/'+(live?manifest.revision.slice(0,10):'local')
const town='.rh-town:not([hidden])',speech='.rh-speech',book='.rh-journal'
const guests=[],both=fn=>Promise.all(guests.map(fn))
const report={revision:manifest.revision,live,checks:[],players:[],errors:[]}
const check=label=>{console.log(label);report.checks.push(label)}
const shot=({p,i},label)=>p.screenshot({path:dir+'/'+label+'-'+i+'.png'})
const read=p=>p.locator(town).evaluate(el=>({...el.dataset}),undefined,{timeout:1500})
const line=p=>p.locator(speech+' p').textContent({timeout:1200})
const zone=({p},id,peer)=>p.locator(town+'[data-zone="'+id+'"][data-partner="'+(peer?'yes':'no')+'"]').waitFor()
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:[
  '--enable-unsafe-swiftshader','--disable-background-timer-throttling',
  '--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})

function observe(){
  const gl=WebGL2RenderingContext.prototype,upload=gl.texSubImage2D
  gl.texSubImage2D=function(...args){
    const pixels=args[8]
    if(window.palettes?.length&&args[4]===112&&args[5]===96&&pixels instanceof Uint8Array){
      const colors=new Set()
      for(let n=0;n<pixels.length;n+=4)if(pixels[n+3])colors.add(pixels[n]*65536+pixels[n+1]*256+pixels[n+2])
      window.palettes=window.palettes.filter(dyes=>!dyes.every(ramp=>ramp.some(c=>colors.has(c))))
    }
    return upload.apply(this,args)
  }
  window.themes=[]
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args){
    const result=start.apply(this,args)
    if(this.loop&&this.buffer?.duration>30)window.themes.push(Math.round(this.buffer.duration))
    if(window.listen&&!this.loop)window.listen.push([Math.round(this.buffer?.duration*1000),this.playbackRate.value])
    return result
  }
}
async function join({p,name},code){
  await p.fill('#nickname',name)
  if(code){
    await p.click('#join')
    await p.fill('#code',code)
    await p.click('#connect')
  }else await p.click('#create')
  await p.waitForSelector('#hud:not([hidden])',{state:'attached'})
  await p.waitForTimeout(750)
  await p.evaluate(()=>document.exitPointerLock())
  await p.waitForSelector('#haven-world')
}
async function open(name,code){
  const i=guests.length,viewport=i?{width:960,height:540}:{width:1440,height:900}
  const p=await browser.newPage({viewport,serviceWorkers:'block'})
  const data={name,viewport,answer:i?'ward':'orchard',code:i?'122':'221',gift:i?'A blue organ reed':'A Blush pear pip'}
  const seat={p,name,i,sockets:[],travel:[],data}
  report.players.push(data)
  guests.push(seat)
  p.setDefaultTimeout(16000)
  p.on('pageerror',e=>report.errors.push(e.message))
  p.on('console',m=>{
    if(m.type()==='error'||/Could not decode|Sound output unavailable|recording unavailable|WebGL.*(?:invalid|lost)/i.test(m.text()))
      report.errors.push(m.text().slice(0,240))
  })
  await p.routeWebSocket(outside,ws=>{report.errors.push('Unexpected socket');ws.close()})
  await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort())
  p.on('websocket',ws=>{
    seat.sockets.push(ws)
    ws.on('framereceived',({payload})=>{
      if(typeof payload!=='string'||payload[0]!=='{')return
      const msg=JSON.parse(payload)
      if(msg.type==='haven'&&msg.op==='travel'&&msg.zone==='dry')seat.travel.push(msg)
    })
  })
  await p.addInitScript(observe)
  await p.goto(url)
  await join(seat,code)
  return seat
}

async function walk(p,axis,goal) {
  for(let i=0;i<5;i++){
    const gap=goal-Number((await read(p))[axis])
    if(Math.abs(gap)<.22)return
    const key=axis==='x'?(gap>0?'d':'a'):(gap>0?'s':'w'),run=Math.abs(gap)>3
    if(run)await p.keyboard.down('Shift')
    await p.keyboard.down(key)
    try{
      await p.waitForFunction(({axis,goal,gap,run})=>{
        const at=Number(document.querySelector('.rh-town').dataset[axis])
        return Math.sign(gap)*(goal-at)<=(run?.18:.09)
      },{axis,goal,gap,run},{timeout:4500+Math.abs(gap)*300})
    }catch(error){
      throw Error('Blocked on way to '+axis+'='+goal+' at '+JSON.stringify(await read(p)),{cause:error})
    }finally{
      await p.keyboard.up(key)
      if(run)await p.keyboard.up('Shift')
    }
    await p.waitForTimeout(140)
  }
  assert.fail('Could not settle at '+axis+'='+goal+' from '+JSON.stringify(await read(p)))
}
async function path(p,...points){
  for(const [i,value] of points.entries())if(value!==null)await walk(p,i%2?'z':'x',value)
}
async function barrier({p,data},id,edge){
  const before=Number((await read(p)).z)
  await p.keyboard.down('w')
  try{await p.waitForTimeout(1120)}
  finally{await p.keyboard.up('w')}
  const at=data[id]=Number((await read(p)).z)
  assert.ok(at>=edge-.03&&at<edge+1.02&&before-at>.25,id+' barrier at '+edge+' failed, '+before+' → '+at)
}
async function panel(p,which){
  const el=p.locator(which),view=p.viewportSize()
  await el.waitFor()
  const {x,y,width,height}=await el.boundingBox()
  assert.ok(x>=-1&&y>=-1&&x+width<=view.width+1&&y+height<=view.height+1,which+' outside viewport')
  assert.ok(await el.evaluate(n=>n.scrollWidth<=n.clientWidth+1),which+' text truncated')
}
async function close(p,which=speech){
  await p.keyboard.press('Escape')
  await p.locator(which).waitFor({state:'hidden'})
  assert.ok(await p.locator('#resume').isHidden(),'Closing '+which+' paused the room')
}
async function choice(p,id){
  const btn=p.locator(speech+' [data-choice="'+id+'"]')
  assert.ok(await btn.isVisible(),'Expected choice '+id+' for '+await line(p))
  await btn.click()
}
async function talk(p,id,...choices){
  const state=await read(p)
  assert.equal(state.near,id,'Expected '+id+' at '+JSON.stringify(state))
  await p.keyboard.press('e')
  await panel(p,speech)
  for(const c of choices)await choice(p,c)
  await panel(p,speech)
}
async function enter({p}){
  await talk(p,'ferry')
  await choice(p,'dry')
  await p.locator(speech).waitFor({state:'hidden'})
  await p.locator(town+'[data-zone=dry]').waitFor()
  assert.match(await p.locator(town+' header h2').textContent(),/Dry Bell/)
}
async function together(seat){
  const {p}=seat,{look,partnerLook}=await read(p)
  assert.ok(validLook(look)&&validLook(partnerLook)&&look!==partnerLook)
  const palettes=[look,partnerLook].map(code=>swatches.map((ramp,i)=>Object.values(ramp[code[i+1]].colors).map(v=>parseInt(v,16))))
  await p.evaluate(dyes=>{window.palettes=dyes},palettes)
  // Both enter looking north, away from the camera. Turn south so the
  // uploaded idle cels include the eye ramp as well as clothing and hair.
  await walk(p,'z',14.9)
  await p.waitForFunction(()=>!window.palettes.length)
  await p.waitForFunction(()=>window.themes.includes(95))
  await shot(seat,'lift')
  if(!seat.i){
    await p.keyboard.press('m')
    await panel(p,'.rh-folio[open]')
    assert.equal(await p.textContent('.rf-location'),'Under the ferry landing')
    assert.match(await p.locator('.rf-image').getAttribute('aria-label'),/Dunlin.*Ferry landing/)
    await shot(seat,'atlas')
    await close(p,'.rh-folio[open]')
  }
}
async function intake(seat){
  const {p,i}=seat
  await path(p,0,1.5)
  await talk(p,'plate')
  assert.match(await line(p),/West, a drop/)
  await close(p)
  await barrier(seat,'bridge',0)
  await shot(seat,'sunken')
  await path(p,null,3.5,-14,2)
  await talk(p,'intake','fill','fill')
  assert.match(await line(p),/3 · 1 · 2/)
  if(!i){
    await choice(p,'fill')
    assert.match(await line(p),/over the stripe/)
    await choice(p,'drain')
    assert.match(await line(p),/3 · 1 · 2/)
  }
  await close(p)
  await p.waitForTimeout(670)
  await shot(seat,'glass')
}
async function drum(seat){
  const {p,data}=seat
  await talk(p,'drum','bell2')
  assert.match(await line(p),/catch slips/)
  await p.evaluate(()=>{window.listen=[]})
  for(const key of '312'){
    await choice(p,'bell'+key)
    await p.waitForTimeout(270)
  }
  const heard=await p.evaluate(()=>{const log=window.listen;window.listen=null;return log})
  data.peals=heard.filter(([ms])=>Math.abs(ms-3300)<10).map(([,rate])=>Math.round(rate*100)/100)
  assert.deepEqual(data.peals,[1.32,.66,.92],'Expected the ship bells in the order three, one, two')
  assert.match(await line(p),/caught on its pins/)
  await close(p)
  await shot(seat,'bells')
  await path(p,null,3.5,0,1)
  await shot(seat,'raised')
}
async function casting(seat){
  const {p}=seat
  await zone(seat,'dry',true)
  await shot(seat,'crossing')
  await path(p,0,-15.4)
  await talk(p,'lintel','read')
  assert.match(await line(p),/sunrise/)
  await close(p)
  await barrier(seat,'stairs',-17)
  await path(p,null,-13,-4)
  await talk(p,'port','fill')
  await close(p)
  await path(p,4)
  await talk(p,'starboard','fill')
  assert.match(await line(p),/pawl is loose/)
  await shot(seat,'loaded')
  if(seat.i){
    await close(p)
    await path(p,-4)
    await talk(p,'port','drain')
    assert.match(await line(p),/teeth slipped/)
    await choice(p,'fill')
    await close(p)
    await path(p,4)
    await talk(p,'starboard')
  }
  await choice(p,'drain')
  assert.match(await line(p),/ceiling/)
  await close(p)
  await path(p,0)
  await p.waitForTimeout(900)
  await shot(seat,'open')
}
async function altar(seat){
  const {p,i,data}=seat
  await path(p,i?.75:-.75,-25)
  await zone(seat,'dry',true)
  await shot(seat,'sun')
  await talk(p,'altar',i?'orchard':'ward','back',data.answer,'send')
  assert.match(await line(p),i?/three little pipes/i:/cloth sleeve/i)
  await choice(p,'under')
  assert.match(await line(p),/barley husk/)
  await close(p)
  await talk(p,'altar')
  assert.equal(await p.locator(speech+' [data-choice="send"]').count(),0)
  assert.match(await line(p),i?/Pip’s last night/:/pear cutting/)
  await close(p)
  await path(p,0,3.5,14,2)
  await talk(p,'drum',...[...data.code].map(n=>'bell'+n))
  assert.match(await line(p),i?/WE ARE!/:/your name on the tree/)
  await shot(seat,'response')
  await close(p)
  await path(p,null,3.5,0,15.2)
}
async function journal(seat,label){
  const {p,i,data}=seat
  await p.keyboard.press('j')
  await panel(p,book)
  const text=await p.locator('.rh-entries').textContent()
  for(const title of ['A bridge of links','A tide on the ceiling','The chalk keeper','A cup to spare','Down the speaking pipe'])
    assert.ok(text.includes('✓  '+title),'Missing journal entry '+title+' for '+data.answer)
  assert.match(text,i?/every bed/i:/label says Keeper/)
  const names=await p.locator('.rh-items h4').allTextContents()
  assert.deepEqual(names.filter(t=>/pip|organ reed/i.test(t)),[data.gift])
  await p.locator('.rh-items').scrollIntoViewIfNeeded()
  await shot(seat,label)
  await close(p,book)
}
async function exit(seat){
  const {p}=seat
  assert.equal((await read(p)).near,'exit')
  await p.keyboard.press('e')
  await p.locator(town+'[data-zone=dunlin][data-near=ferry]').waitFor()
}
async function verifyRoom({p,sockets,travel,data},code){
  assert.equal(await p.textContent('#copy strong'),code)
  assert.ok(sockets.length===2&&sockets.every(ws=>!ws.isClosed()),'Connection changed')
  assert.ok(travel.some(m=>m.z<-23&&m.speed>0),'Moving partner never reached the gatehouse')
  for(const m of travel)for(const k of Object.keys(m))
    assert.ok(['type','op','zone','x','z','yaw','speed','weapon','look'].includes(k),'Unexpected travel field '+k)
  data.packets=travel.length
  await p.waitForFunction(()=>window.themes.at(-1)===72)
  data.themes=await p.evaluate(()=>window.themes)
  assert.deepEqual(data.themes,[72,95,72],'Expected Dunlin, Dry Bell, Dunlin')
}
async function restored(seat){
  const {p,i}=seat
  await p.keyboard.press('Escape')
  await p.click('#leave')
  await p.waitForSelector('#nickname')
  await p.reload()
  await join(seat)
  await p.click('#haven-world')
  await zone(seat,'dunlin',false)
  await journal(seat,'restored')
  await path(p,-6.4,5.7,12,13)
  await enter(seat)
  await path(p,0,-25)
  await talk(p,'altar')
  assert.match(await line(p),i?/every bed/i:/label says Keeper/)
  assert.equal(await p.locator(speech+' [data-choice="send"]').count(),0)
  await shot(seat,'return')
}
try{
  const a=await open('Alder'),code=await a.p.textContent('#copy strong')
  assert.match(code,/^[A-Z0-9]{6}$/i)
  const b=await open('Skerry',code)
  await a.p.click('#haven-world')
  await both(s=>zone(s,'dunlin',true))
  await both(({p})=>path(p,-6.4,5.7,12,13))
  await enter(a)
  await Promise.all([zone(a,'dry',false),zone(b,'dunlin',false)])
  await enter(b)
  await both(s=>zone(s,'dry',true))
  await walk(b.p,'x',1.55)
  await both(together)
  check('Ferry descent, district isolation and both keeper sprites on the lift')
  await both(intake)
  await both(({p})=>path(p,null,3.5,14,2.2))
  await drum(a)
  await walk(a.p,'z',-4)
  await Promise.all([zone(a,'dry',true),zone(b,'dry',false)])
  await shot(a,'across')
  assert.ok(b.travel.some(m=>m.z< -2),'Missing travel packets behind closed bridge')
  await drum(b)
  await zone(b,'dry',true)
  await Promise.all([walk(a.p,'x',-.62),path(b.p,.62,-4)])
  check('Closed bridge, intake overflow and recovery, wrong call, remote hidden behind unsolved crossing')
  await both(casting)
  check('Bridge crossed, chalk clue, closed stair, both counterweights and turn')
  await both(altar)
  await both(s=>journal(s,'journal'))
  check('Two choices, proof of life, tailored replies and separate keepsakes')
  await exit(a)
  await Promise.all([zone(a,'dunlin',false),zone(b,'dry',false)])
  await exit(b)
  await both(s=>zone(s,'dunlin',true))
  await both(s=>verifyRoom(s,code))
  check('Both lift returns on original sockets, position packets only')
  await both(restored)
  assert.deepEqual(report.errors,[])
  check('Independent journals, unlocked gates and final decisions survived a reload in fresh rooms')
  report.passed=true
}catch(error){
  report.failure=error.message
  console.error(report.errors.slice(0,3))
  await Promise.allSettled(guests.map(async seat=>{
    console.error('Guest',seat.i,await read(seat.p).catch(()=>null),await line(seat.p).catch(()=>null))
    await shot(seat,'failure')
  }))
  throw error
}finally{
  await browser.close()
  await writeFile(dir+'/summary.json',JSON.stringify(report,null,2))
}
