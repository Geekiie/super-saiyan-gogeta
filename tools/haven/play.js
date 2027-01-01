// Run npm run haven first. This suite only touches loopback. Every browser
// context has private storage and no permission to reach the public game.
import { chromium } from 'playwright'
import { mkdir,writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { chart } from '../../game/haven/bellhart.js'
import { arrange } from '../../game/haven/quantum.js'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { snapshot } from '../build.js'
import { isRecording } from '../../shell/deferred.js'
const account=process.argv.includes('--account')
const hot=process.argv.includes('--hot')
const duet=process.argv.includes('--duet')
const quick=process.argv.includes('--quick')
const imported=process.argv.includes('--import')
const holds=process.argv.includes('--holds')
const movie=process.argv.includes('--video')
const mixed=duet && !imported && process.argv.includes('--mixed')
const path='output/playwright/haven/'+(account?'account':holds?'holds':imported?'import':quick?'quick':'bellhart')+(duet?'-duet':'')
await mkdir(path,{recursive:true})
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:[
  '--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows']})
const errors=[]
const selections=new WeakMap()
const passkeys=new WeakMap()
const url=account?'http://localhost:5317/?localRooms':'http://127.0.0.1:'+(process.env.PORT||5173)+'/?localRooms'
let server,host,patched,downloads=0,submitted=false
const digest=text=>createHash('sha256').update(text).digest('hex')
async function usePatch(page) {
  // The server under test stays pristine. Serve one changed module to
  // this browser only and assert that the updater never requests the rest.
  const game=snapshot(true),file='haven/spriteKeeper.js'
  const next=game.sources[file]+'\n/* test mount */\n'
  const hash=digest(next)
  const media=new Set(Object.keys(game.manifest.files).filter(isRecording)
    .map(name=>'/files/'+game.manifest.files[name]))
  await page.route('**/manifest.json*',route=>route.fulfill({json:patched??game.manifest}))
  await page.route('**/files/*',route=>{
    if(media.has(new URL(route.request().url()).pathname))return route.continue()
    assert.equal(new URL(route.request().url()).pathname,'/files/'+hash)
    downloads++
    return route.fulfill({body:next})
  })
  return ()=>{
    const files={...game.manifest.files,[file]:hash}
    patched={...game.manifest,files,builtAt:Date.now(),revision:digest(JSON.stringify(files))}
  }
}
let publish
const shot=(page,id)=>page.screenshot({path:path+'/'+id+'.png'})
async function open(code) {
  const viewport=duet?{width:1056,height:660}:{width:1440,height:900}
  const page=await browser.newPage({viewport,...movie&&{recordVideo:{dir:path,size:viewport}}})
  page.setDefaultTimeout(18000)
  await page.routeWebSocket(/^(?!ws:\/\/127\.0\.0\.1:(?:8787|8788)\/)/,ws=>{
    errors.push('Unexpected socket outside test workers')
    ws.close()
  })
  page.on('pageerror',e=>{if(errors.length<3) console.error(e); errors.push(e.message)})
  page.on('websocket',socket=>{
    if (!socket.url().startsWith('ws://127.0.0.1:')) errors.push('Unexpected external socket')
    socket.on('framesent',({payload})=>{
      if (!mixed || typeof payload!=='string' || !payload.startsWith('{')) return
      const m=JSON.parse(payload)
      if (m.type==='haven' && m.op==='ready' && m.chart) selections.set(page,m.chart)
    })
  })
  await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(url).origin?
    route.continue():route.abort())
  if (account) {
    const cdp=await page.context().newCDPSession(page)
    await cdp.send('WebAuthn.enable')
    const {authenticatorId}=await cdp.send('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',transport:'internal',
      hasResidentKey:true,hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true}})
    passkeys.set(page,{cdp,authenticatorId})
    page.on('response',response=>{
      const name=new URL(response.url()).pathname
      if (!name.startsWith('/haven/')) return
      console.log(name,response.status())
      if(!response.ok()) errors.push(name+' rejected')
      if(name==='/haven/character/finish' && response.ok()) submitted=true
    })
  }
  if (hot) publish=await usePatch(page)
  // Observe the scheduled source time, not internal judge state. Synthetic
  // timing is a regression fixture. It says nothing about human play feel.
  await page.addInitScript(()=>{
    const real=AudioBufferSourceNode.prototype.start
    window.songs=[]
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer?.duration===66) window.songs.push({context:this.context,when:args[0],offset:args[1]||0})
      return real.apply(this,args)
    }
    window.elapsed=()=>{
      const {context,when,offset}=window.songs.at(-1)
      const output=context.getOutputTimestamp()
      return (output.contextTime-when+offset)*1000+performance.now()-output.performanceTime
    }
    window.frameTimes=[]
    let last
    function sample(t) {
      if (last) window.frameTimes.push(t-last)
      last=t
      requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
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
  await page.waitForSelector('#haven-world')
  return page
}
async function inspectKeepsake(p,earned) {
  await p.click('#rh-explore')
  await p.click('#rh-journal')
  await p.waitForSelector('.rh-journal')
  const journal=await p.locator('.rh-journal').textContent()
  assert.equal(journal.includes('The crossing'),earned)
  assert.equal(journal.includes('The Bellhart sprang free'),earned)
  assert.equal(journal.includes('saved to your keeper'),earned)
  await shot(p,earned?'print':'signed-out')
  await p.click('.rh-journal .rh-close')
  await p.click('#rh-return')
}
async function verifyFreshProfile(p) {
  // Simulate the same resident credential on a clean browser. No cookies,
  // storage or character data are copied between the two test contexts.
  const {cdp,authenticatorId}=passkeys.get(p)
  const {credentials}=await cdp.send('WebAuthn.getCredentials',{authenticatorId})
  assert.equal(credentials.length,1)
  const other=await open()
  try {
    const fixture=passkeys.get(other)
    await fixture.cdp.send('WebAuthn.addCredential',{authenticatorId:fixture.authenticatorId,credential:credentials[0]})
    await other.click('#haven-world')
    await other.click('#rh-return')
    await other.click('#rh-passport')
    await other.click('#rh-signin')
    await other.waitForSelector('[data-rp=keeper]')
    await other.waitForFunction(()=>/1 skill point/i.test(document.querySelector('.rp-details').textContent))
    await other.click('.rp-close')
    await inspectKeepsake(other,true)
    console.log('Clean browser restored the Halfpenny print and rescue.')
  } finally { await other.context().close() }
}
async function loadSong(p) {
  const recording=JSON.parse(readFileSync('game/haven/music/bellhart.json','utf8'))
  const body=`osu file format v14

[General]
AudioFilename: Bell.ogg
Mode: 3

[Metadata]
Title:Bellhart <local>
Artist:Rhythm Haven
Creator:QA
Version:Test

[Difficulty]
CircleSize:7

[TimingPoints]
12,500,4,2,0,100,1,0

[HitObjects]
34,192,1504,1,0,0:0:0:0:
183,192,2005,1,0,0:0:0:0:
328,192,2515,128,0,3010:0:0:0:0:
477,192,3515,1,0,0:0:0:0:
`
  await p.setInputFiles('#rh-files',[
    {name:'Bell.osu',mimeType:'text/plain',buffer:Buffer.from(body)},
    {name:'Bell.ogg',mimeType:'audio/ogg',buffer:Buffer.from(recording.ogg,'base64')}
  ])
  await p.waitForSelector('#rh-track')
  assert.match(await p.locator('#rh-track option:checked').textContent(),/Bellhart <local>/)
}
async function play(p,number){
  await p.waitForFunction(()=>window.songs.length>0)
  if (mixed) {
    const selection=selections.get(p)
    assert.equal(selection?.weapon,number?'hammer':'daggers')
    assert.ok(Number.isInteger(selection.seed))
  }
  const notes=imported?[{time:1504,lane:0},{time:2005,lane:2},{time:2515,lane:4,end:3010},{time:3515,lane:6}]:
    mixed?arrange(chart,selections.get(p)).notes:
    quick?chart.notes.slice(0,chart.phrases[0].count):chart.notes
  await p.evaluate(({notes,keys})=>{
    window.frameTimes.length=0
    window.scheduled=[]
    for(const n of notes) for(const [type,at] of [['keydown',n.time],['keyup',n.end??n.time+75]]) {
      const code=keys[n.lane]===' '?'Space':'Key'+keys[n.lane]
      setTimeout(()=>{
        window.scheduled.push(window.elapsed()-at)
        window.dispatchEvent(new KeyboardEvent(type,{code,key:code.at(-1).toLowerCase(),bubbles:true}))
      },Math.max(0,at-window.elapsed()))
    }
  },{notes,keys:imported?'SDF JKL':'DFJK'})
  await p.waitForFunction(()=>window.elapsed()>860)
  const lanes=await p.locator('canvas[aria-label^="Rhythm lanes"]:visible').boundingBox()
  const {width,height}=p.viewportSize()
  assert.ok(Math.abs(lanes.x-width*.117375)<1 && Math.abs(lanes.width-width*.2835)<1)
  assert.ok(Math.abs(lanes.height-height*.92)<1)
  console.log('Note field',lanes)
  if (!number) {
    await shot(p,'onset')
    if (!quick && !imported) {
      for (const [t,id] of [[8100,'attack'],[12600,'guard'],[33200,'hold'],[53500,'coda'],[55370,'cross'],[55530,'finish'],[56500,'release'],[57500,'ferry']]) {
        await p.waitForFunction(t=>window.elapsed()>t,t,{timeout:30000})
        await shot(p,id)
      }
    }
  }
  await p.locator('.rh-root #retry').waitFor({timeout:80000})
  const stats=await p.evaluate(()=>{
    function pc(values,p){
      const a=values.map(Math.abs).sort((a,b)=>a-b)
      return (a[Math.floor(p*a.length)]??0).toFixed(2)
    }
    return {frames:window.frameTimes.length,p50:pc(window.frameTimes,.5),p95:pc(window.frameTimes,.95),
      inputP95:pc(window.scheduled,.95)}
  })
  for(const key of ['grade','accuracy','score','combo','outcome','best'])
    stats[key]=await p.locator('.rh-root #'+key).textContent()
  console.log(number,stats)
  await writeFile(path+'/performance-'+number+'.json',JSON.stringify(stats,null,2))
  await shot(p,'results-'+number)
  assert.ok(Number.parseFloat(stats.accuracy)>0)
  if (!quick && !imported && !mixed) assert.match(stats.best,/best/i)
  if (duet && !imported) {
    await p.locator('.rh-root #duet.verified').waitFor({timeout:9000})
    console.log('Team',await p.locator('.rh-root #team').textContent())
    await shot(p,'verified-'+number)
  }
  return stats
}
try {
  if (account) {
    assert.ok(!quick&&!duet&&!holds&&!imported)
    // Temporary isolated accounts, on top of the existing loopback room worker.
    process.env.PORT='5317'
    const {createAccountHost}=await import('./accountHost.js')
    globalThis.havenDevHost=host=await createAccountHost(5317,{persist:false})
    ;({server}=await import('../dev.js'))
  }
  if (hot) assert.ok(holds&&!duet)
  const p=await open()
  const code=await p.locator('#copy strong').textContent()
  const q=duet?await open(code):null
  const pages=[p,q].filter(Boolean)
  await shot(p,'worlds')
  await p.click('#haven-world')
  await p.waitForSelector('#rh-return')
  await shot(p,'town')
  await Promise.all(pages.map(x=>x.click('#rh-return')))
  await Promise.all(pages.map(x=>x.waitForSelector('#rh-start')))
  await p.waitForTimeout(1100)
  if (account) {
    await p.click('#rh-passport')
    await p.click('#rh-register')
    await p.fill('#rh-account-name','Cedar')
    await p.click('#rh-enroll')
    await p.fill('#rh-keeper-name','Rowan')
    await p.click('#rh-create-keeper')
    await p.waitForSelector('[data-rp=keeper]')
    await shot(p,'keeper')
    await p.click('.rp-close')
  }
  if (imported) for (const x of pages) await loadSong(x)
  if (mixed) {
    await p.click('[data-weapon=daggers]')
    await q.click('[data-weapon=hammer]')
  }
  await shot(p,'ready')
  if (holds) {
    await p.click('#rh-learn')
    await p.waitForSelector('.rh-hint')
    await p.waitForFunction(()=>window.elapsed()>350)
    await shot(p,'lesson')
    await p.click('#rh-stop')
    await p.click('#rh-practice')
    await p.selectOption('#rh-phrase','4')
    await p.click('#rh-rehearse')
    await p.waitForFunction(()=>window.songs.length>1)
    await p.waitForSelector('.rh-play')
    assert.match(await p.locator('.rh-foot').textContent(),/Brass on the wind/)
    await p.waitForFunction(()=>window.elapsed()>24010)
    await p.keyboard.down('f')
    // Use the stick during a keyboard hold, then remove it while paused.
    // Neither transition should create a release in the scoring journal.
    await p.evaluate(()=>{
      const pad={connected:true,mapping:'standard',axes:[0,0,.7,0],
        buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
      Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]})
    })
    await p.waitForTimeout(100)
    await p.keyboard.press('Escape')
    await p.keyboard.up('f')
    await p.waitForSelector('#resume')
    await p.evaluate(()=>delete navigator.getGamepads)
    await p.waitForTimeout(170)
    assert.ok(await p.isVisible('#resume'),'Disconnect dismissed the pause menu')
    if (hot) {
      const root=await p.locator('.rh-root').elementHandle()
      publish()
      await p.click('#apply')
      await p.waitForFunction(old=>!old.isConnected,root)
      assert.equal(downloads,1)
      assert.equal(await p.locator('#copy strong').textContent(),code)
      await root.dispose()
    }
    await p.click('#resume')
    await p.waitForSelector('.rh-hint')
    assert.match(await p.locator('.rh-hint').textContent(),/Hold F to resume/)
    await shot(p,'suspended')
    await p.keyboard.down('f')
    await p.waitForFunction(()=>window.songs.length>2 && window.elapsed()>24755)
    await p.keyboard.up('f')
    await p.waitForSelector('.rh-root #retry')
    await p.locator('.rh-root #inspect').click()
    const first=await p.locator('.rh-root #notes tr').allTextContents()
    console.log(first.slice(0,2))
    assert.doesNotMatch(first[1],/miss/i)
    await shot(p,'released')
    await p.locator('.rh-root #log button').first().click()
    await p.locator('.rh-root #replay').click()
    await p.waitForSelector('.rh-play')
    await p.waitForSelector('.rh-root #retry')
    await p.locator('.rh-root #retry').click()
    await p.waitForSelector('.rh-play')
    assert.match(await p.locator('.rh-foot').textContent(),/Brass on the wind/)
    await p.click('#rh-stop')
    assert.deepEqual(errors,[])
    console.log('Hold, retake, release, replay and phrase retry OK.')
  } else {
  if (quick && !duet && !imported) {
    await p.click('#rh-settings')
    await p.waitForTimeout(350)
    await shot(p,'tuning')
    await p.keyboard.press('Escape')
    await p.click('#rh-practice')
    await p.selectOption('#rh-phrase',{index:1})
    await p.click('#rh-rehearse')
  } else for(const x of pages) await x.click(imported&&duet?'#rh-duet':'#rh-start')
  await Promise.all(pages.map(play))
  await Promise.all(pages.map(x=>x.locator('.rh-root #back').click()))
  if (account) {
    assert.ok(submitted,'Character journal did not reach the worker')
    await p.click('#rh-codex')
    await p.waitForSelector('.rh-codex[open]')
    await shot(p,'codex')
    assert.match(await p.locator('.rc-owner').textContent(),/Rowan/)
    await p.click('.rc-close')
    await p.click('#rh-passport')
    await p.waitForFunction(()=>/1 skill point/i.test(document.querySelector('.rp-details').textContent))
    await shot(p,'cleared')
    await p.click('#rh-signout')
    await p.waitForSelector('#rh-signin')
    await p.click('.rp-close')
    await inspectKeepsake(p,false)
    await verifyFreshProfile(p)
  }
  if (!quick && !imported && !mixed) await p.waitForSelector('#rh-best')
  if (!duet) {
    if (!quick && !imported) await p.click('#rh-best')
    else await p.click('#rh-start')
    await p.waitForSelector('.rh-play')
    await p.waitForTimeout(3600)
    await p.keyboard.press('Escape')
    await p.waitForSelector('#resume')
    const pos=await p.locator('.rh-foot small').textContent()
    await p.waitForTimeout(1150)
    assert.equal(await p.locator('.rh-foot small').textContent(),pos)
    await p.click('#resume')
    await p.waitForTimeout(1250)
    assert.notEqual(await p.locator('.rh-foot small').textContent(),pos)
    await p.click('#rh-stop')
  }
  }
  await p.keyboard.press('Escape')
  await p.click('#arena-world')
  await Promise.all(pages.map(x=>x.locator('.rh-root').waitFor({state:'detached'})))
  assert.equal(await p.locator('#copy strong').textContent(),code)
  assert.deepEqual(errors,[])
  console.log('Returned to same arena room.',pages.length,'client(s).')
} finally {
  for (const context of browser.contexts()) await context.close()
  await browser.close()
  server?.close()
  await host?.dispose()
}
