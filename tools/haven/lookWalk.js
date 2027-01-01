// node tools/haven/lookWalk.js after npm run haven
// node tools/haven/lookWalk.js --public [expected revision prefix]
// Guest-only. Never accepts a room code, credentials or an arbitrary remote URL.
import assert from 'node:assert/strict'
import { mkdir,writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { swatches,validLook } from '../../game/haven/appearance.js'

const [, ,mode,revision,...extra]=process.argv
assert.ok(!extra.length && (!mode||mode==='--public') && (!revision||/^[a-f0-9]{7,40}$/.test(revision)))
const live=mode==='--public'
const base=live?'https://geekiie.github.io/super-saiyan-gogeta/':'http://127.0.0.1:'+Number(process.env.PORT||5173)+'/'
const response=await fetch(base+'manifest.json?v='+Date.now(),{redirect:'error',signal:AbortSignal.timeout(15000)})
assert.ok(response.ok,'Cannot read game manifest')
const manifest=await response.json()
assert.ok(manifest.files['haven/tailor.js'],'Outfitter is missing from this build')
assert.ok(!revision||manifest.revision.startsWith(revision),'Unexpected build '+manifest.revision)
const path='output/playwright/haven/look/'+(live?manifest.revision.slice(0,10):'local')
await mkdir(path,{recursive:true})
const url=base+(live?'?proof='+manifest.revision:'?localRooms')
const outside=live?/^(?!wss:\/\/super-saiyan-gogeta-(?:rooms|battle)\.ratom-us\.workers\.dev\/)/:
  /^(?!ws:\/\/127\.0\.0\.1:(?:8787|8788)\/)/
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:[
  '--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows']})
const report={revision:manifest.revision,live,checks:[],errors:[],warnings:[]}
const pages=[],records=new Map()
const check=step=>{report.checks.push(step);console.log(step)}
const both=fn=>Promise.all(pages.map(fn))
const shot=(page,name)=>page.screenshot({path:path+'/'+name+'.png'})
const town='.rh-town[data-partner=yes]',dialog='dialog.rh-tailor[open]'
const nickname=['Aster','Rowan'],alias=['Sable','Bay Willow']
const townLooks=['224234','365425'],duetLooks=['224231','365425']

// Observe uploads without touching the game's scene graph or its material data.
// All five dyes must occur on one sprite, on each screen, for each player.
function observeSprites() {
  const gl=WebGL2RenderingContext.prototype,upload=gl.texSubImage2D
  gl.texSubImage2D=function(...args){
    const p=window.outfitProbe,data=args[8]
    if(p && args[4]===p.width && args[5]===p.height && data instanceof Uint8Array && p.pending.length){
      const colors=new Set()
      for(let i=0;i<data.length;i+=4)if(data[i+3])colors.add(data[i]*65536+data[i+1]*256+data[i+2])
      p.pending=p.pending.filter(s=>!s.dyes.every(ramp=>ramp.some(c=>colors.has(c))))
      p.uploads++
    }
    return upload.apply(this,args)
  }
}
async function sprites(looks,duet=false){
  const pending=looks.map(look=>({look,dyes:swatches.map((options,i)=>
    Object.values(options[look[i+1]].colors).map(c=>parseInt(c,16)))}))
  await both(async p=>{
    await p.evaluate(probe=>{window.outfitProbe=probe},{pending,uploads:0,width:duet?168:112,height:duet?130:96})
    await p.waitForFunction(()=>!window.outfitProbe.pending.length,null,{timeout:10000})
    await p.evaluate(()=>{window.outfitProbe=null})
  })
  check('Both clients rendered both palettes in '+(duet?'duet':'town'))
}
async function open(viewport){
  const p=await browser.newPage({viewport})
  pages.push(p)
  const rec={sockets:[],received:new Set()}
  records.set(p,rec)
  p.setDefaultTimeout(30000)
  p.on('pageerror',e=>report.errors.push(e.message))
  p.on('console',m=>{
    if(m.type()==='error')report.errors.push(m.text())
    if(m.type()==='warning' && report.warnings.length<12) report.warnings.push(m.text())
  })
  await p.routeWebSocket(outside,ws=>{report.errors.push('Unexpected socket');ws.close()})
  if(!live)await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort())
  p.on('websocket',ws=>{
    rec.sockets.push(ws)
    ws.on('framereceived',({payload})=>{
      if(typeof payload!=='string'||!payload.startsWith('{'))return
      const m=JSON.parse(payload)
      if(m.type==='haven'&&m.op==='travel'&&validLook(m.look))rec.received.add(m.look)
    })
  })
  await p.addInitScript(observeSprites)
  await p.goto(url)
  return p
}
async function join(p,name,code){
  await p.fill('#nickname',name)
  if(code){
    await p.click('#join')
    await p.fill('#code',code)
    await p.click('#connect')
  }else await p.click('#create')
  await p.waitForSelector('#hud:not([hidden])',{state:'attached'})
  await p.waitForTimeout(800)
  await p.evaluate(()=>document.exitPointerLock())
  await p.waitForSelector('#haven-world')
}
async function pair(){
  const [a,b]=pages
  await join(a,nickname[0])
  const code=await a.locator('#copy strong').textContent()
  assert.ok(code.trim())
  await join(b,nickname[1],code)
  await a.click('#haven-world')
  await both(p=>p.waitForSelector(town))
}
async function shared(looks){
  await both(async(p,i)=>{
    await p.waitForSelector(town+'[data-look="'+looks[i]+'"][data-partner-look="'+looks[1-i]+'"]')
    assert.ok(records.get(p).received.has(looks[1-i]),'Missing peer travel look')
  })
}
async function choose(p,look){
  for(const [i,v] of [...look].entries())await p.click(dialog+' [data-choice="'+i+'"][data-value="'+v+'"]')
  assert.equal(await p.locator(dialog).getAttribute('data-look'),look)
  assert.equal(await p.locator(dialog+' [aria-pressed=true]').count(),6)
}
// Capture the eight actual preview angles at native pixel density. The upper
// crop includes the braid, eyes and scarf. No interpolated pixels.
async function turntable(p){
  const frames=[]
  for(let i=0;i<8;i++){
    const url=await p.locator(dialog+' canvas').evaluate(c=>c.toDataURL())
    const input=await sharp(Buffer.from(url.split(',')[1],'base64')).extract({left:28,top:20,width:56,height:52}).png().toBuffer()
    frames.push({input,left:56*(i%4),top:52*Math.floor(i/4)})
    await p.click('#rh-turn-right')
  }
  const sheet=await sharp({create:{width:224,height:104,channels:4,background:'#13283a'}}).composite(frames).png().toBuffer()
  await sharp(sheet).resize(1344,624,{kernel:'nearest'}).toFile(path+'/topknot.png')
}
// The four actual starter looks at a common eye line, captured in one
// task per turn so a blink never leaves a mismatched pair of eyes.
async function lineup(p){
  const looks=['000000','110111','221220','333333']
  const photos=await p.locator(dialog).evaluate((root,looks)=>{
    const pixels=root.querySelector('canvas')
    const views=[]
    for(const look of looks){
      for(let i=0;i<6;i++)root.querySelector('[data-choice="'+i+'"][data-value="'+look[i]+'"]').click()
      for(let i=0;i<8;i++){
        if(i<=4)views.push(pixels.toDataURL())
        root.querySelector('#rh-turn-right').click()
      }
    }
    return views
  },looks)
  const out=[]
  for(const [i,url] of photos.entries()){
    const input=await sharp(Buffer.from(url.split(',')[1],'base64')).extract({left:34,top:22,width:44,height:40}).png().toBuffer()
    out.push({left:(i%5)*45,top:Math.floor(i/5)*41,input})
  }
  const row=await sharp({create:{width:224,height:163,channels:4,background:'#13283a'}}).composite(out).png().toBuffer()
  await sharp(row).resize(1120,815,{kernel:'nearest'}).toFile(path+'/cuts.png')
  await choose(p,'110111')
}
async function leave(p){
  await p.keyboard.press('Escape')
  await p.click('#leave')
  await p.waitForSelector('#nickname')
  await p.reload()
  records.get(p).received.clear()
}
async function stancePad(p){
  await p.bringToFront()
  await p.evaluate(()=>{
    const pad={connected:true,mapping:'standard',axes:[0,0,.7,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]})
  })
  try{
    const press=i=>p.evaluate(async i=>{
      const pad=navigator.getGamepads()[0]
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
      await frame();await frame()
      pad.axes.fill(0)
      pad.buttons[i]={pressed:true,value:1}
      await frame();await frame()
      pad.buttons[i]={pressed:false,value:0}
      await frame();await frame()
    },i)
    const width=()=>p.locator(dialog+' canvas').evaluate(c=>c.width)
    await press(11)
    assert.equal(await width(),128)
    assert.equal(await p.getAttribute('#rh-stance','data-key'),'R3')
    assert.equal(await p.getAttribute('#rh-portrait','data-key'),'L3')
    const prev=p.viewportSize()
    for(const [w,h] of [[960,540],[800,600],[720,1280], [prev.width,prev.height]]){
      await p.setViewportSize({width:w,height:h})
      const fit=await p.locator(dialog).evaluate(d=>{
        const box=s=>d.querySelector(s).getBoundingClientRect()
        const {left,right}=box('.rt-scene')
        return box('#rh-portrait').right<box('#rh-stance').left &&
          box('#rh-turn-left').left>=left && box('#rh-turn-right').right<=right
      })
      assert.ok(fit,'Preview shortcuts collide at '+w+' × '+h)
    }
    await press(2)
    assert.equal(await p.innerText('#rh-pace'),'Hammer')
    await press(10)
    assert.equal(await width(),41)
    await press(5)
    await shot(p,'pad-mirror')
    await press(4)
    await press(10)
    assert.equal(await width(),128)
    await press(11)
    assert.equal(await width(),112)
    assert.equal(await p.innerText('#rh-pace'),'Walk')
    // Keep the pad present. A keyboard event should switch prompts even
    // while the Outfitter is modal, without requiring a physical unplug.
    await p.keyboard.press('z')
    await p.waitForSelector('#rh-portrait[data-key="Z"]',{timeout:3000})
    assert.equal(await width(),41)
    await p.keyboard.press('z')
    assert.equal(await width(),112)
    assert.equal(await p.getAttribute('#rh-stance','data-key'),'F')
    check('Simulated controller toggled battle, grip, zoom and returned to town view')
  }finally{await p.evaluate(()=>delete navigator.getGamepads)}
}
try {
  const a=await open({width:1440,height:900}),b=await open({width:1056,height:660})
  await pair()
  check('Two fresh guests in a new room')
  const prior=await a.locator(town).getAttribute('data-look')
  await a.click('#rh-style')
  await choose(a,'110111')
  const preview=()=>a.locator(dialog+' canvas').evaluate(c=>c.toDataURL())
  const before=await preview()
  await a.click('#rh-turn-left')
  assert.ok(before!==await preview(),'Preview did not turn')
  await shot(a,'front')
  await turntable(a)
  await lineup(a)
  await a.click('#rh-portrait')
  assert.equal(await a.locator(dialog+' canvas').evaluate(c=>c.width),41)
  await shot(a,'close')
  await a.keyboard.press('z')
  assert.equal(await a.locator(dialog+' canvas').evaluate(c=>c.width),112)
  await choose(a,'137711')
  assert.equal(await a.getAttribute('#rh-stance','data-key'),'F')
  assert.equal(await a.getAttribute('#rh-portrait','data-key'),'Z')
  await shot(a,'chestnut')
  await a.keyboard.press('f')
  const width=()=>a.locator(dialog+' canvas').evaluate(c=>c.width)
  assert.equal(await width(),128)
  for(const grip of ['Longsword','Hammer','Daggers']){
    assert.equal(await a.innerText('#rh-pace'),grip)
    await shot(a,'stance-'+grip)
    await a.click('#rh-pace')
  }
  await a.click('#rh-portrait')
  assert.equal(await width(),41)
  await shot(a,'stance-eye')
  await a.click('#rh-turn-left')
  await shot(a,'stance-other')
  await a.click('#rh-stance')
  assert.equal(await width(),41)
  await a.click('#rh-portrait')
  assert.equal(await width(),112)
  assert.equal(await a.innerText('#rh-pace'),'Walk')
  assert.equal(await a.locator(dialog).getAttribute('data-look'),'137711')
  check('Battle view, all three grips, mirrored close-up, Chestnut on Ebony and return to town preview')
  await stancePad(a)
  await choose(a,'177777')
  await a.click('#rh-turn-right')
  await a.click('#rh-pace')
  assert.equal(await a.innerText('#rh-pace'),'Stand')
  await a.fill(dialog+' input',' ')
  await a.click('#rh-sew')
  assert.ok(await a.locator(dialog+' input').isVisible(),'Accepted an empty name')
  await a.click('#rh-undo')
  await a.waitForSelector(dialog,{state:'hidden'})
  assert.equal(await a.locator(town).getAttribute('data-look'),prior)
  await a.keyboard.press('v')
  await a.waitForSelector(dialog)
  assert.notEqual(await a.locator(dialog).getAttribute('data-look'),'177777')
  await a.keyboard.press('Escape')
  await a.waitForSelector(dialog,{state:'hidden'})
  check('Turn, walk, cancel, V and Escape')
  await both(async(p,i)=>{
    await p.click('#rh-style')
    assert.equal(await p.inputValue(dialog+' input'),nickname[i])
    await p.fill(dialog+' input',alias[i])
    await choose(p,townLooks[i])
    await shot(p,'keeper-'+i)
    const overflow=await p.locator(dialog).evaluate(d=>[d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight])
    assert.deepEqual(overflow,[0,0],'Character editor clipped at '+p.viewportSize().width+'px. Overflow '+overflow)
    await p.click('#rh-sew')
  })
  await shared(townLooks)
  assert.ok(!records.get(b).received.has('177777'),'Draft leaked to the other guest')
  check('Saved appearances exchanged without transmitting the cancelled outfit')
  await a.keyboard.down('d')
  await a.waitForFunction(()=>+document.querySelector('.rh-town').dataset.x>=-7)
  await a.keyboard.up('d')
  await a.keyboard.down('s')
  await a.waitForFunction(()=>+document.querySelector('.rh-town').dataset.z>=9.55)
  await a.keyboard.up('s')
  await sprites(townLooks)
  await both((p,i)=>shot(p,'town-'+i))
  await both(p=>p.click('#rh-return'))
  await a.click('#rh-dress')
  assert.equal(await a.locator(dialog).getAttribute('data-look'),townLooks[0])
  await choose(a,duetLooks[0])
  await a.click('#rh-sew')
  await both(p=>p.click('#rh-start'))
  await both(p=>p.waitForSelector('#rh-stop',{timeout:55000}))
  await both(p=>p.waitForFunction(()=>document.querySelector('.rh-count').textContent===''))
  await sprites(duetLooks,true)
  await both(async(p,i)=>assert.equal(await p.textContent('.rh-vitals span'),alias[i]))
  await both((p,i)=>shot(p,'duet-'+i))
  await both(p=>p.click('#rh-stop'))
  await both(p=>p.click('#rh-explore'))
  await shared(duetLooks)
  for(const {sockets} of records.values())assert.ok(sockets.length===2&&sockets.every(ws=>!ws.isClosed()),'Socket reconnected')
  check('Ready edit persisted through duet and return with original sockets')
  await both(leave)
  await pair()
  await shared(duetLooks)
  await both(async(p,i)=>{
    await p.click('#rh-style')
    assert.equal(await p.inputValue(dialog+' input'),alias[i])
    await p.click('#rh-undo')
  })
  check('Both names and looks restored after reload and rejoining a new room')
  await both(leave)
  await join(b,'Iris')
  await b.click('#haven-world')
  await b.waitForSelector('#rh-style')
  await b.click('#rh-style')
  assert.equal(await b.inputValue(dialog+' input'),'Iris')
  assert.ok(!duetLooks.includes(await b.locator(dialog).getAttribute('data-look')),'Outfit leaked across nicknames')
  check('Different guest nickname gets independent appearance')
  assert.deepEqual(report.errors,[])
}catch(e){
  await Promise.allSettled(pages.map(async(p,i)=>{
    await shot(p,'failure-'+i)
    console.error('Client',i,await p.evaluate(()=>({town:{...document.querySelector('.rh-town')?.dataset},probe:window.outfitProbe})))
  }))
  console.error(report.errors.slice(0,4))
  throw e
}finally{
  await browser.close()
  await writeFile(path+'/summary.json',JSON.stringify(report,null,2))
}
