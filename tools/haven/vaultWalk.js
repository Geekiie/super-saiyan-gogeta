// Start npm run haven, then node tools/haven/vaultWalk.js. The two keepers
// have independent storage. All movement, conversations and exercises pass
// through the game controls. The test observes the HUD, Web Audio and wire.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const url='http://127.0.0.1:5173/?localRooms'
const dir='output/playwright/haven/vault'
const town='.rh-town:not([hidden])',speech='.rh-speech',book='.rh-journal',map='.rh-folio[open]'
const guests=[],faults=[]
const both=fn=>Promise.all(guests.map(({page},i)=>fn(page,i)))
const read=p=>p.locator(town).evaluate(el=>({...el.dataset}))
const shot=(p,id)=>p.screenshot({path:dir+'/'+id+'.png'})
const choice=(p,id)=>p.locator(speech+' button[data-choice="'+id+'"]')
const zone=(p,id,other)=>p.locator(town+'[data-zone="'+id+'"][data-partner="'+(other?'yes':'no')+'"]').waitFor()
const closed=(p,sel)=>p.locator(sel).waitFor({state:'hidden'})
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:[
  '--enable-unsafe-swiftshader','--disable-background-timer-throttling',
  '--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
async function open(name,code) {
  const viewport=code?{width:960,height:540}:{width:1440,height:900}
  const page=await browser.newPage({viewport,serviceWorkers:'block'})
  const ports=[],travel=[]
  guests.push({page,name,ports,travel})
  page.setDefaultTimeout(16000)
  page.on('pageerror',e=>{console.error(e.message);faults.push(e.message)})
  page.on('console',m=>{
    if(/Could not decode|Sound output unavailable|WebGL.*(?:invalid|error|lost)|shader error/i.test(m.text()))
      faults.push(m.text())
  })
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort())
  await page.routeWebSocket(/^wss?:\/\/(?!127\.0\.0\.1:878[78]\/)/,ws=>{
    faults.push('Nonlocal socket blocked')
    ws.close()
  })
  page.on('websocket',ws=>{
    const port=new URL(ws.url()).port
    ports.push(port)
    ws.on('close',()=>faults.push(name+' disconnected from '+port))
    ws.on('framereceived',({payload})=>{
      if(typeof payload!=='string'||payload[0]!=='{')return
      const m=JSON.parse(payload)
      if(m.type==='haven'&&m.op==='travel')travel.push(m)
    })
  })
  // Observe scheduling in the real mixer. A successful attempt still uses
  // the ordinary controls and trusts the on-screen result for completion.
  await page.addInitScript(()=>{
    const start=AudioBufferSourceNode.prototype.start
    window.bells=[]
    AudioBufferSourceNode.prototype.start=function(...args) {
      const res=start.apply(this,args)
      if(!this.loop && Math.abs(this.buffer?.duration-1.5)<.005 &&
          document.querySelector('.rh-echo:not([hidden])')) {
        const note={when:args[0]??this.context.currentTime,ctx:this.context,rate:this.playbackRate.value}
        this.addEventListener('ended',()=>{note.ended=true},{once:true})
        window.bells.push(note)
      }
      return res
    }
  })
  await page.goto(url)
  if(code){
    await page.click('#settings')
    await page.uncheck('#sound')
    await page.click('#close')
  }
  await page.fill('#nickname',name)
  if(code){
    await page.click('#join')
    await page.fill('#code',code)
    await page.click('#connect')
  }else await page.click('#create')
  await page.locator('#hud:not([hidden])').waitFor({state:'attached'})
  await page.waitForTimeout(700)
  await page.evaluate(()=>document.exitPointerLock())
  await page.waitForSelector('#haven-world')
  return page
}
async function walk(p,axis,goal) {
  for(let n=0;n<4;n++){
    const gap=goal-Number((await read(p))[axis])
    if(Math.abs(gap)<.21)return
    const key=axis==='x'?(gap>0?'d':'a'):(gap>0?'s':'w')
    const run=Math.abs(gap)>3
    if(run)await p.keyboard.down('Shift')
    await p.keyboard.down(key)
    try {
      await p.waitForFunction(({axis,goal,gap,run})=>{
        const at=Number(document.querySelector('.rh-town').dataset[axis])
        return Math.sign(gap)*(goal-at)<=(run?.18:.095)
      },{axis,goal,gap,run},{timeout:13000})
    } finally {
      await p.keyboard.up(key)
      if(run)await p.keyboard.up('Shift')
    }
    await p.waitForTimeout(145)
  }
  assert.fail('Blocked going to '+axis+'='+goal+' at '+JSON.stringify(await read(p)))
}
async function panel(p,selector){
  const el=p.locator(selector)
  await el.waitFor()
  const {x,y,width,height}=await el.boundingBox(),screen=p.viewportSize()
  assert.ok(x>=0&&y>=0&&x+width<=screen.width+1&&y+height<=screen.height+1,selector+' off screen')
  assert.ok(await el.evaluate(node=>node.scrollWidth<=node.clientWidth+1),selector+' text cut off')
}
async function interact(p,id){
  const here=await read(p)
  assert.equal(here.near,id,'Expected '+id+' at '+JSON.stringify(here))
  await p.keyboard.press('e')
  if(!['exit','bells'].includes(id))await panel(p,speech)
}
async function close(p,id){
  await p.keyboard.press('Escape')
  await closed(p,id)
  await p.locator(town).waitFor()
  assert.ok(await p.locator('#resume').isHidden(),'Closing a book or lesson paused the room')
}
async function journal(p,spoon,reply=false) {
  await p.keyboard.press('j')
  await panel(p,book)
  assert.equal(/Perrin’s spoon/.test(await p.locator('.rh-items').textContent()),spoon)
  const pages=await p.locator('.rh-entries h4').allTextContents()
  assert.equal(pages.some(t=>/A reply in brass/i.test(t)),spoon)
  assert.equal(pages.some(t=>/✓\s*A reply in brass/i.test(t)),reply)
  await close(p,book)
}
async function locked(p){
  await walk(p,'z',-9.35)
  await walk(p,'x',-27.25)
  await interact(p,'wick')
  assert.equal(await choice(p,'resonator').count(),0,'The unmarked door was available without the spoon')
  await choice(p,'alder').waitFor()
  await shot(p,'locked')
  await close(p,speech)
  await journal(p,false)
  await walk(p,'x',-6.4)
}
async function orchard(p) {
  await walk(p,'z',5.68)
  await walk(p,'x',21)
  await walk(p,'z',-1)
  await walk(p,'x',23.9)
  await interact(p,'orchard')
  await choice(p,'feel').click()
  assert.match(await p.locator(speech+' p').textContent(),/Perrin/)
  await choice(p,'go').click()
  await closed(p,speech)
  await walk(p,'x',21)
  await walk(p,'z',5.68)
  await walk(p,'x',-6.4)
  await walk(p,'z',-9.35)
  // Perrin walks between x=-25.4 and -23.05. This reaches both ends.
  await walk(p,'x',-24.2)
  await interact(p,'potter')
  await choice(p,'solve').click()
  await choice(p,'go').waitFor()
  await shot(p,'perrin-'+p.viewportSize().width)
  await choice(p,'go').click()
  await closed(p,speech)
  await journal(p,true)
  await walk(p,'x',-27.25)
  await interact(p,'wick')
}
async function enter(p){
  await choice(p,'resonator').click()
  await closed(p,speech)
  await p.locator(town+'[data-zone="resonator"]').waitFor()
  await p.keyboard.press('m')
  await panel(p,map)
  assert.match(await p.locator('.rf-image').getAttribute('aria-label'),/Under Wick End/)
  await shot(p,'map-'+p.viewportSize().width)
  await close(p,map)
}
// Independent fixture of what is heard. Exercise the real Web Audio schedule,
// including a syncopated rest and chords. No access to the game's song clock.
const calls=[
  [[0,'D'],[1,'F'],[2,'J'],[3,'K']],
  [[0,'F'],[1,'J'],[2,'D'],[3,'K'],[4,'J'],[5,'F']],
  [[0,'D'],[.5,'F'],[2,'K'],[2.5,'J'],[3,'F'],[4,'J']],
  [[0,'DK'],[1,'F'],[2,'J'],[3,'FJ'],[4,'K'],[5,'D'],[6,'FJ'],[7,'DK']]
]
const echo='.rh-echo:not([hidden])'
async function play(p,index,{slow=false,miss=false}={}) {
  const strokes=calls[index],beat=slow?850:600
  const notes=strokes.flatMap(([at,keys])=>[...keys].map(key=>({at:at*beat,key})))
  const reply=notes.at(-1).at+beat+1600
  const from=await p.evaluate(()=>window.bells.length)
  if(index===0&&!miss)await p.keyboard.press('Space')
  else await p.click('#rh-listen')
  await p.waitForFunction(n=>window.bells.length>=n,from+notes.length)
  const heard=await p.evaluate(({from,notes,reply,miss})=>{
    const {when,ctx}=window.bells[from]
    const pair=ctx.getOutputTimestamp()
    const first=pair.performanceTime+(when-pair.contextTime)*1000+6
    if(!miss){
      for(const {at,key} of notes)for(const [type,delay] of [['keydown',0],['keyup',65]]){
        setTimeout(()=>window.dispatchEvent(new KeyboardEvent(type,{
          key:key.toLowerCase(),code:'Key'+key,bubbles:true,cancelable:true
        })),first+reply+at+delay-performance.now())
      }
    }
    return window.bells.slice(from).map(({when:t,rate})=>({at:(t-when)*1000,rate}))
  },{from,notes,reply,miss})
  assert.equal(heard.length,notes.length)
  for(const [n,{at,key}] of notes.entries()){
    const rate=[.8,1,1.2,1.6]['DFJK'.indexOf(key)]
    assert.ok(Math.abs(heard[n].rate-rate)<.001,'Unexpected bell pitch')
    assert.ok(Math.abs(heard[n].at-at)<18,'Unexpected bell spacing '+heard[n].at+' vs '+at)
  }
  assert.equal((await p.locator('.re-score b').allTextContents()).join(''),notes.map(n=>n.key).join(''))
  if(!miss&&index===0){
    await p.waitForTimeout(740)
    await shot(p,'listen')
  }
  await p.waitForSelector(echo+'[data-phase="answer"]')
  await p.waitForTimeout(beat+200)
  await shot(p,'play-'+(miss?'miss':index))
  const result=p.locator(echo+':is([data-phase="won"],[data-phase="retry"])')
  await result.waitFor()
  assert.equal(await result.getAttribute('data-phase'),miss?'retry':'won',await result.innerText())
  assert.equal(await p.locator('.re-score .hit').count(),miss?0:notes.length)
  assert.equal(await p.evaluate(()=>window.bells.length)-from,notes.length*(miss?1:2))
  await shot(p,'result-'+(miss?'miss':index))
  return {index,beat,notes:notes.length,miss}
}
// The second keeper uses a muted game and a standard-layout emulated pad.
// Time button edges against the visible cues, with no audio clock or inputs
// injected into the judge. Verify the normal polling route receives them.
async function mutedPad(p){
  await p.bringToFront()
  assert.ok(!await p.isChecked('#sound'))
  await p.evaluate(()=>{
    const pad={connected:true,mapping:'standard',axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]})
  })
  const tap=i=>p.evaluate(async i=>{
    const key=navigator.getGamepads()[0].buttons[i]
    const frame=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
    key.pressed=true
    await frame()
    key.pressed=false
    await frame()
  },i)
  await tap(0)
  await panel(p,echo)
  assert.deepEqual(await p.locator('.re-score b').allTextContents(),['LT','LB','RB','RT'])
  await tap(2)
  assert.equal(await p.locator('.re-slow').getAttribute('aria-pressed'),'true')
  await shot(p,'pad-ready')
  await tap(0)
  await p.waitForSelector(echo+'[data-phase="listen"]')
  await tap(1)
  await closed(p,echo)
  await tap(0)
  await tap(0)
  await p.waitForSelector(echo+'[data-phase="count"]')
  await shot(p,'pad-count')
  await p.evaluate(async()=>{
    const steps=[...document.querySelectorAll('.re-score span')]
    for(const [i,index] of [6,4,5,7].entries()){
      const key=navigator.getGamepads()[0].buttons[index]
      const limit=performance.now()+3000
      while(!steps[i].classList.contains('now')){
        if(performance.now()>limit)throw Error('Missing visual cue '+i)
        await new Promise(requestAnimationFrame)
      }
      await new Promise(resolve=>setTimeout(resolve,124))
      key.pressed=true
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
      key.pressed=false
    }
  })
  await p.waitForSelector(echo+'[data-phase="won"]')
  assert.equal(await p.evaluate(()=>window.bells.length),0)
  assert.equal(await p.locator('.re-score .hit').count(),4)
  await shot(p,'pad-won')
  await tap(1)
  await closed(p,echo)
  await p.evaluate(()=>delete navigator.getGamepads)
  await p.waitForTimeout(100)
}
async function train(a,b){
  await a.bringToFront()
  await interact(a,'bells')
  await panel(a,echo)
  await shot(a,'ready')
  await a.keyboard.down('d')
  await a.waitForTimeout(250)
  await a.keyboard.up('d')
  await a.keyboard.press('m')
  assert.ok(await a.locator(map).isHidden())
  await close(a,echo)
  assert.ok(Math.abs(Number((await read(a)).x))<.05,'Moved while listening')
  await interact(a,'bells')
  await a.click('#rh-listen')
  await a.waitForSelector('.re-score .cue')
  await a.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await a.waitForSelector(echo+'[data-phase="ready"]')
  assert.match(await a.locator('.re-floor p').textContent(),/quiet/)
  await a.waitForFunction(()=>window.bells.length===4&&window.bells.every(n=>n.ended))
  await shot(a,'interrupted')
  const trials=[await play(a,0,{miss:true})]
  await close(a,echo)
  await journal(a,true,false)
  await interact(a,'bells')
  trials.push(await play(a,0))
  assert.match(await a.locator('.re-head strong').textContent(),/A reply in brass/)
  assert.ok(await b.locator(echo).isHidden())
  await journal(b,true,false)
  for(const i of [1,2,3]){
    if(i===2||i===3)await a.click('.re-slow')
    const slow=i===2
    assert.equal(await a.locator('.re-slow').getAttribute('aria-pressed'),String(slow))
    trials.push(await play(a,i,{slow}))
  }
  await close(a,echo)
  await journal(a,true,true)
  await journal(b,true,false)
  await b.bringToFront()
  await interact(b,'bells')
  await panel(b,echo)
  await shot(b,'ready-small')
  await b.click('#rh-listen')
  await b.waitForSelector(echo+'[data-phase="listen"]')
  await close(b,echo)
  await journal(b,true,false)
  await mutedPad(b)
  await journal(b,true,true)
  return trials
}
try {
  const a=await open('Finch'),room=await a.locator('#copy strong').textContent()
  const b=await open('Pike',room)
  await a.click('#haven-world')
  await both(p=>zone(p,'dunlin',true))
  await both(p=>walk(p,'x',-6.4))
  await Promise.all([orchard(a),locked(b).then(()=>orchard(b))])
  console.log('Fresh guest gate, orchard, Perrin and both spoons passed.')
  if(!process.argv.includes('--gate')){
    await enter(a)
    await Promise.all([zone(a,'resonator',false),zone(b,'dunlin',false)])
    await enter(b)
    await both(p=>zone(p,'resonator',true))
    await shot(a,'entry')
    await walk(b,'x',1.24)
    await both(p=>walk(p,'z',-1.35))
    await shot(a,'together')
    const trials=await train(a,b)
    await walk(b,'x',0)
    await walk(b,'z',6)
    await interact(b,'exit')
    await Promise.all([zone(a,'resonator',false),zone(b,'dunlin',false)])
    await walk(a,'z',6)
    await interact(a,'exit')
    await both(p=>zone(p,'dunlin',true))
    await journal(a,true,true)
    await journal(b,true,true)
    await both(async p=>{
      assert.equal((await read(p)).near,'wick')
      assert.equal(await p.locator('#copy strong').textContent(),room)
    })
    const summary=guests.map(({name,ports,travel})=>{
      assert.deepEqual(ports,['8787','8788'])
      const inside=travel.filter(t=>t.zone==='resonator')
      assert.ok(inside.some(p=>p.speed>0),'Peer never saw a moving keeper in the vault')
      for(const m of inside)for(const k of Object.keys(m))
        assert.ok(['type','op','zone','x','z','yaw','speed','weapon'].includes(k),'Unexpected travel field '+k)
      return {name,travel:travel.length,inside:inside.length}
    })
    await writeFile(dir+'/report.json',JSON.stringify({summary,trials},null,2))
    console.log('Vault travel, four calls, retry, cancellation and return passed',summary)
  }
  assert.deepEqual(faults,[])
}catch(e){
  console.error({faults,error:e.message})
  await both(async(p,i)=>{
    console.error('Guest',i,await p.locator('.rh-town').evaluateAll(nodes=>nodes.map(el=>({...el.dataset}))).catch(()=>[]))
    await shot(p,'failed-'+i).catch(()=>{})
  })
  throw e
}finally{
  await browser.close()
}
