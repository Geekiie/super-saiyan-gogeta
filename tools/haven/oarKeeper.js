// Run npm run haven for the local rooms, then node tools/haven/oarKeeper.js.
// This proof uses temporary browser profiles and a disposable account Worker.
// Neither the passkey nor the session or raw input journal enters the report.
import assert from 'node:assert/strict'
import { mkdir,writeFile } from 'node:fs/promises'
import { once } from 'node:events'
import { chromium } from 'playwright'
import { createAccountHost } from './accountHost.js'
import { goBoard,observeOar,playOar } from './oarWalk.js'
import { chart,assessment } from '../../game/haven/oar.js'
import { replayJudge } from '../../game/haven/timing.js'

const port=Number(process.env.HAVEN_RANK_PORT||5328)
const origin='http://localhost:'+port
const dir='output/playwright/haven/oar/register'
const choice=id=>'.rh-choices [data-choice='+id+']'
const summary={writes:[],errors:[]}
const shot=(p,name)=>p.screenshot({path:dir+'/'+name+'.png'})
await mkdir(dir,{recursive:true})
let browser,server,host
async function open(credential) {
  const p=await browser.newPage({viewport:{width:1280,height:800}})
  p.setDefaultTimeout(18000)
  p.on('pageerror',e=>summary.errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')summary.errors.push(m.text())})
  await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort())
  await p.routeWebSocket(/^(?!ws:\/\/127\.0\.0\.1:(?:8787|8788)\/)/,ws=>{
    summary.errors.push('Unexpected socket')
    ws.close()
  })
  p.on('response',r=>{
    const path=new URL(r.url()).pathname
    if(path.startsWith('/haven/')&&!r.ok())summary.errors.push(path+' '+r.status())
    if(/^\/haven\/character\/(create|look|start|finish)$/.test(path))summary.writes.push(path.split('/').pop())
  })
  const cdp=await p.context().newCDPSession(p)
  await cdp.send('WebAuthn.enable')
  const {authenticatorId}=await cdp.send('WebAuthn.addVirtualAuthenticator',{options:{
    protocol:'ctap2',transport:'internal',hasResidentKey:true,hasUserVerification:true,
    isUserVerified:true,automaticPresenceSimulation:true}})
  if(credential)await cdp.send('WebAuthn.addCredential',{authenticatorId,credential})
  await observeOar(p)
  await p.goto(origin+'/?localRooms')
  await p.fill('#nickname','Alder')
  await p.click('#create')
  await p.waitForSelector('#hud:not([hidden])',{state:'attached'})
  await p.waitForTimeout(800)
  await p.evaluate(()=>document.exitPointerLock())
  await p.click('#haven-world')
  await p.waitForSelector('.rh-town')
  await p.click('#rh-return')
  await p.click('#rh-passport')
  await p.waitForSelector('#rh-signin:enabled')
  return {p,cdp,authenticatorId}
}
async function explore(p) {
  await p.waitForSelector('[data-rp=keeper]')
  await p.click('.rp-close')
  await p.click('#rh-explore')
  await p.waitForSelector('.rh-town')
}
async function journal(p,hunter,label) {
  await p.click('#rh-journal')
  await p.waitForSelector('.rh-journal')
  const text=await p.textContent('.rh-journal')
  assert.equal(text.includes('All Hands · Hunter rank F'),!!hunter)
  assert.equal(text.includes('Hunter’s brass · F'),!!hunter)
  if(hunter)assert.ok(text.includes((hunter.accuracy*100).toFixed(2)+'%'))
  await shot(p,label)
  await p.click('.rh-journal .rh-close')
}
async function action(p,op,selector) {
  const [r]=await Promise.all([p.waitForResponse(origin+'/haven/character/'+op),p.click(selector)])
  assert.equal(r.status(),200)
  return r
}

try {
  process.env.PORT=String(port)
  globalThis.havenDevHost=host=await createAccountHost(port,{persist:false})
  ;({server}=await import('../dev.js'))
  if(!server.listening)await once(server,'listening')
  browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:[
    '--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
  const {p,cdp,authenticatorId}=await open()
  await p.click('#rh-register')
  await p.fill('#rh-account-name','Virtual trial')
  await p.click('#rh-enroll')
  await p.fill('#rh-keeper-name','Tern')
  const {character:initial}=await (await action(p,'create','#rh-create-keeper')).json()
  assert.equal(initial.hunter,undefined)
  await explore(p)
  await goBoard(p)
  await p.click(choice('trial'))
  assert.equal(await p.locator(choice('five')).count(),0)
  await shot(p,'first-board')
  const start=await action(p,'start',choice('four'))
  assert.deepEqual(start.request().postDataJSON().chart,{
    id:chart.id,version:chart.version,keys:4,duration:chart.duration,weapon:chart.weapon
  })
  const [end]=await Promise.all([
    p.waitForResponse(origin+'/haven/character/finish',{timeout:65000}),playOar(p,chart)
  ])
  assert.equal(end.status(),200)
  const {replay}=end.request().postDataJSON()
  const {stats}=replayJudge(chart,replay)
  const {accuracy,score,fullCombo}=stats
  assert.ok(assessment(stats).passed)
  assert.equal(replay.inputs.length,chart.notes.length*2)
  const hunter={rank:'F',accuracy,score,fullCombo}
  const {character}=await end.json()
  assert.deepEqual(character,{...initial,hunter,revision:initial.revision+1})
  Object.assign(summary,{hunter,judged:stats.judged,inputs:replay.inputs.length})
  await p.waitForSelector('.rh-root #back')
  assert.match(await p.textContent('.rh-root #outcome'),/Trial passed/)
  // Let the brass stamp settle before capturing the result.
  await p.waitForTimeout(650)
  await shot(p,'passed')
  await p.click('.rh-root #back')
  await p.waitForSelector('.rh-town[data-zone=tavern]')
  await journal(p,hunter,'earned')
  assert.equal(await p.evaluate(()=>localStorage.getItem('haven.guest.hunter.1.Alder')),null)
  const {credentials}=await cdp.send('WebAuthn.getCredentials',{authenticatorId})
  assert.equal(credentials.length,1)
  await p.context().close()

  // The virtual authenticator alone is copied. A second browser starts with
  // empty local state, the same guest nickname, and an independent room.
  const {p:q}=await open(credentials[0])
  const restored=await (await action(q,'view','#rh-signin')).json()
  assert.deepEqual(restored.character,character)
  await explore(q)
  await journal(q,hunter,'restored')
  await goBoard(q)
  await q.click(choice('trial'))
  await q.waitForSelector(choice('five'))
  await shot(q,'restored-board')
  await q.keyboard.press('Escape')
  await q.click('#rh-return')
  await q.click('#rh-passport')
  await q.click('#rh-signout')
  await q.waitForSelector('#rh-signin:enabled')
  await q.click('.rp-close')
  await q.click('#rh-explore')
  await journal(q,null,'guest')
  assert.deepEqual(summary.writes,['create','start','finish'])
  assert.deepEqual(summary.errors,[])
  summary.restored=true
  console.log('Signed trial, clean-profile rank recovery and guest isolation passed',summary)
} catch(error) {
  for(const c of browser?.contexts()??[])for(const p of c.pages())await shot(p,'failure').catch(()=>{})
  throw error
} finally {
  await browser?.close()
  server?.close()
  await host?.dispose()
  await writeFile(dir+'/summary.json',JSON.stringify(summary,null,2))
}
