// With npm run haven running, use node tools/haven/framing.js from the repo root.
// Add --notice to check HUD clearance with a pending update. One local player,
// fresh browser storage, real combat renderer and audio transport.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir, readFile, writeFile} from 'node:fs/promises'
import {defaults} from '../../game/haven/settings.js'
import {chart} from '../../game/haven/bellhart.js'

const notice=process.argv.includes('--notice')
const output='output/playwright/haven/framing'+(notice?'/notice':'')
const url='http://127.0.0.1:'+(process.env.PORT||5173)+'/?localRooms'
const sizes=[[1440,900],[1366,768],[960,540],[720,1280],[2560,1080],[1024,768]]
const custom={approach:2700,laneWidth:.94,highwayPosition:.64,noteSize:.67,reduceMotion:true}
const step=150
// Even note intervals let us measure actual time-on-screen from successive
// note centres. Reuse our own recording, entirely in the test browser.
const stream=Array.from({length:280},(_,i)=>({lane:i%7,time:1500+i*step}))
async function sevenKeys(page) {
  const recording=JSON.parse(await readFile('game/haven/music/bellhart.json','utf8'))
  const body=`osu file format v14

[General]
AudioFilename: Bell.ogg
Mode: 3

[Metadata]
Title:Bellhart lanes
Artist:Rhythm Haven
Creator:QA
Version:Spacing

[Difficulty]
CircleSize:7

[TimingPoints]
0,600,4,2,0,100,1,0

[HitObjects]
${stream.map(({lane,time})=>Math.floor((lane+.5)*512/7)+',192,'+time+',1,0,0:0:0:0:').join('\n')}
`
  await page.setInputFiles('#rh-files',[
    {name:'Bell.osu',mimeType:'text/plain',buffer:Buffer.from(body)},
    {name:'Bell.ogg',mimeType:'audio/ogg',buffer:Buffer.from(recording.ogg,'base64')},
  ])
  await page.waitForSelector('#rh-track')
  assert.match(await page.locator('#rh-track option:checked').textContent(),/Bellhart lanes/)
}

function observe() {
  const start=AudioBufferSourceNode.prototype.start
  window.songs=[]
  AudioBufferSourceNode.prototype.start=function(...args) {
    if(this.buffer?.duration===66) window.songs.push({audio:this.context,when:args[0],offset:args[1]||0})
    return start.apply(this,args)
  }
  window.elapsed=()=>{
    const {audio,when,offset}=window.songs.at(-1)
    const output=audio.getOutputTimestamp()
    return (output.contextTime-when+offset)*1000+performance.now()-output.performanceTime
  }
  const proto=CanvasRenderingContext2D.prototype
  const {drawImage,clearRect,rect}=proto
  let field
  proto.clearRect=function(...args) {
    if (this.canvas.ariaLabel?.startsWith('Rhythm lanes') && this.canvas.closest('.rh-root')) {
      field=this
      window.notes={heads:[],width:args[2],height:args[3]}
    }
    return clearRect.apply(this,args)
  }
  proto.rect=function(...args) {
    if(this===field && args[2]>window.notes.width*.8 && args[3]>window.notes.height*.5) {
      window.notes.edge=args[0]
      window.notes.top=args[1]
    }
    return rect.apply(this,args)
  }
  proto.drawImage=function(...args) {
    if (this===field && window.notes.top>0 && args.length===5 && args[3]<window.notes.width*.26) {
      const [,x,y,w,h]=args
      window.notes.heads.push({x:x+w/2,y:y+h/2,w,h})
    }
    return drawImage.apply(this,args)
  }
}

async function start(page,keys) {
  const before=await page.evaluate(()=>window.songs.length)
  await page.click('#rh-start')
  await page.waitForFunction(n=>window.songs.length>n,before)
  await page.evaluate(({notes,bindings})=>{
    const timers=window.timers=[]
    for(const n of notes) for(const [type,at] of [['keydown',n.time],['keyup',n.end??n.time+65]]) {
      const code=bindings[n.lane]
      timers.push(setTimeout(()=>window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true})),
        Math.max(0,at-window.elapsed())))
    }
  },{notes:keys===4?chart.notes:stream,bindings:defaults().bindings[keys]})
  if(keys===4){
    await page.waitForSelector('.rh-count:not(:empty)',{state:'visible'})
    await page.screenshot({path:output+'/pickup.png'})
  }
  await page.waitForFunction(ms=>window.elapsed()>ms,keys===4?780:1700)
}

async function capture(page,keys,settings,tag) {
  const {width,height}=page.viewportSize()
  const name=tag+'-'+width+'x'+height
  await page.waitForFunction(laneWidth=>window.notes?.width===Math.round(innerWidth*.35*laneWidth) &&
    window.notes?.height===innerHeight-Math.round(innerHeight*.08) && window.notes.heads.length,settings.laneWidth)
  const sample=await page.evaluate(()=>{
    const bounds=node=>{
      const {x,y,width,height}=node.getBoundingClientRect()
      return {x,y,width,height}
    }
    const box=selector=>bounds(document.querySelector('.rh-root '+selector))
    // Check the pickup layout even when the song has advanced. Restore
    // the empty count before painting the actual playing frame.
    const count=document.querySelector('.rh-count')
    if(count.textContent || count.getBoundingClientRect().width)throw Error('Count visible after pickup')
    count.textContent='3'
    const pickup=bounds(count),bars=Array.from(document.querySelectorAll('.rh-vitals div'),bounds)
    count.textContent=''
    return {canvas:box('canvas[aria-label^="Rhythm lanes"]'),stats:box('.rh-stats'),
      pickup,bars,
      labels:Array.from(document.querySelectorAll('.rh-stats span'),bounds),
      vitals:box('.rh-vitals'),foot:box('.rh-foot'),notes:window.notes,
      update:bounds(document.querySelector('#update'))}
  })
  await page.screenshot({path:output+'/'+name+'.png'})
  const {canvas,stats,labels:[score,accuracy],vitals,foot,notes,update}=sample
  const close=(a,b,msg)=>assert.ok(Math.abs(a-b)<=1,name+' '+msg+' '+a+' vs '+b)
  const right=r=>r.x+r.width, bottom=r=>r.y+r.height
  const {pickup,bars}=sample
  assert.ok(pickup.width>=28&&pickup.y>=0&&bottom(pickup)<.16*height,name+' count clipped')
  for(const bar of bars)assert.ok(right(pickup)<bar.x||right(bar)<pickup.x,name+' count overlaps vitals')
  close(canvas.x,(.44-.35*settings.laneWidth)*settings.highwayPosition*width,'inset')
  close(canvas.width,.35*settings.laneWidth*width,'width')
  close(stats.x,canvas.x,'score left')
  close(stats.width,canvas.width,'score width')
  close(bottom(stats),canvas.y,'score baseline')
  close(bottom(canvas),height,'bottom')
  assert.ok(right(canvas)<Math.min(vitals.x,foot.x),name+' battle HUD overlaps lanes')
  if (notice) {
    assert.ok(update.width>0 && update.height>0 && right(update)<=width && bottom(update)<=height,name+' update hidden')
    assert.ok(right(canvas)<update.x && bottom(vitals)<update.y && bottom(update)<foot.y,name+' update overlaps HUD')
  }
  assert.ok(right(score)<=accuracy.x || bottom(score)<=accuracy.y,name+' score overlaps accuracy')
  for (const text of [score,accuracy]) assert.ok(text.x>=stats.x-1 && text.y>=stats.y-1 &&
    right(text)<=right(stats)+1 && bottom(text)<=bottom(stats)+1,name+' stats overflow')
  const hit=Math.round(height*settings.hitPosition)-canvas.y
  const heads=notes.heads.filter(n=>n.y>=notes.top && n.y<=hit).sort((a,b)=>a.y-b.y)
  assert.ok(heads.length,name+' no readable notes')
  const lane=(canvas.width-2*notes.edge)/keys
  for (const n of heads) {
    const column=Math.floor((n.x-notes.edge)/lane)
    assert.ok(column>=0 && column<keys && n.w<=lane,name+' note escaped lane')
    close(n.x,notes.edge+(column+.5)*lane,'lane centre')
    assert.ok(Number.isInteger(n.x-n.w/2) && Number.isInteger(n.y-n.h/2),name+' subpixel note')
  }
  if(keys===7) {
    const count=new Set(heads.map(n=>Math.round(n.x))).size
    assert.equal(count,7,name+' visible lanes')
    const spacing=(heads.at(-1).y-heads[0].y)/(heads.length-1)
    sample.approach=(hit-notes.top)*step/spacing
    // Integer pixel art rounds the first and last centre by up to half a pixel each.
    assert.ok(Math.abs(spacing-(hit-notes.top)*step/settings.approach)<=1/(heads.length-1)+1e-6,
      name+' measured approach '+sample.approach+' vs '+settings.approach)
    assert.ok(heads.length>=Math.floor(settings.approach/step-.01),name+' too few notes')
    assert.ok(heads[0].h<spacing,name+' note heads taller than beat spacing')
  }
  console.log(name,canvas.x,canvas.width,heads.length,'visible',sample.approach?.toFixed(1)??'')
  return {name,...sample}
}

await mkdir(output,{recursive:true})
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:[
  '--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows']})
const errors=[],results=[]
try {
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  page.setDefaultTimeout(25000)
  page.on('pageerror',e=>errors.push(e.message))
  await page.routeWebSocket(/^(?!ws:\/\/127\.0\.0\.1:(?:8787|8788)\/)/,ws=>{
    errors.push('Unexpected socket')
    ws.close()
  })
  await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(url).origin?
    route.continue():route.abort())
  // Hold a single manifest for this run, even if the working tree changes
  // during play. --notice simulates a pending revision without applying it.
  const response=await page.request.get(new URL('manifest.json',url).href)
  const manifest=await response.json()
  if (notice) manifest.revision='a'.repeat(64)
  await page.route(new URL('manifest.json*',url).href,route=>route.fulfill({json:manifest}))
  await page.addInitScript(observe)
  await page.goto(url)
  await page.fill('#nickname','Rowan')
  await page.click('#create')
  await page.waitForSelector('#hud:not([hidden])',{state:'attached'})
  await page.waitForTimeout(800)
  await page.evaluate(()=>document.exitPointerLock())
  await page.click('#haven-world')
  await page.click('#rh-return')
  await page.waitForSelector('#rh-start')
  for(const [keys,tag] of [[4,'4K'],[7,'7K'],[7,'custom']]) {
    const tuned=tag==='custom'
    if(tag==='7K') await sevenKeys(page)
    if(tuned) {
      await page.click('#rh-settings')
      await page.click('#tab1')
      for (const [key,value] of Object.entries(custom)) {
        if (key==='reduceMotion') {
          await page.click('#tab3')
          await page.check('#reduceMotion')
        } else await page.locator('#'+key).evaluate((el,n)=>{
          el.value=n
          el.dispatchEvent(new Event('input',{bubbles:true}))
        },value)
      }
      await page.click('dialog .done')
    }
    await start(page,keys)
    for(const [width,height] of sizes) {
      await page.setViewportSize({width,height})
      results.push(await capture(page,keys,tuned?{...defaults(),...custom}:defaults(),tag))
    }
    await page.evaluate(()=>window.timers.forEach(clearTimeout))
    await page.click('#rh-stop')
    await page.waitForSelector('#rh-start')
  }
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
  await writeFile(output+'/geometry.json',JSON.stringify({errors,results},null,2))
}
