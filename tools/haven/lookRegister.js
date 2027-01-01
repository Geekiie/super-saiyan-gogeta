// Run npm run haven, then node tools/haven/lookRegister.js. Only the two
// loopback room sockets are shared. The register and browser data are temporary.
import assert from 'node:assert/strict'
import { mkdir,writeFile } from 'node:fs/promises'
import { once } from 'node:events'
import { chromium } from 'playwright'
import { createAccountHost } from './accountHost.js'
import { defaultLook } from '../../game/haven/appearance.js'

const port=Number(process.env.HAVEN_LOOK_PORT||5327)
const origin='http://localhost:'+port
const path='output/playwright/haven/look/register'
const dialog='dialog.rh-tailor[open]'
const guest='363474',first='112125',edited='256241',final='136352'
const report={checks:[],writes:[],errors:[]}
const check=message=>{report.checks.push(message);console.log(message)}
const shot=(page,id)=>page.screenshot({path:path+'/'+id+'.png'})
const town=(p,look)=>p.waitForSelector('.rh-town[data-look="'+look+'"]')
const portrait=p=>p.locator('.rh-passport .rp-keeper canvas').evaluate(c=>c.toDataURL())
await mkdir(path,{recursive:true})
let browser,server,host
async function open(credential){
  const p=await browser.newPage({viewport:{width:1280,height:800}})
  p.setDefaultTimeout(18000)
  p.on('pageerror',e=>report.errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())})
  await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort())
  await p.routeWebSocket(/^(?!ws:\/\/127\.0\.0\.1:(?:8787|8788)\/)/,ws=>{
    report.errors.push('Unexpected socket')
    ws.close()
  })
  p.on('response',response=>{
    const endpoint=new URL(response.url()).pathname
    if(endpoint.startsWith('/haven/')&&!response.ok())report.errors.push(endpoint+' '+response.status())
    if(/^\/haven\/character\/(create|look)$/.test(endpoint))report.writes.push(endpoint.split('/').pop())
  })
  const cdp=await p.context().newCDPSession(p)
  await cdp.send('WebAuthn.enable')
  const {authenticatorId}=await cdp.send('WebAuthn.addVirtualAuthenticator',{options:{
    protocol:'ctap2',transport:'internal',hasResidentKey:true,hasUserVerification:true,
    isUserVerified:true,automaticPresenceSimulation:true}})
  if(credential)await cdp.send('WebAuthn.addCredential',{authenticatorId,credential})
  await p.goto(origin+'/?localRooms')
  await p.fill('#nickname','Aster')
  await p.click('#create')
  await p.waitForSelector('#hud:not([hidden])',{state:'attached'})
  await p.waitForTimeout(800)
  await p.evaluate(()=>document.exitPointerLock())
  await p.click('#haven-world')
  await town(p,defaultLook)
  await p.click('#rh-return')
  await p.click('#rh-passport')
  await p.waitForSelector('#rh-signin:enabled')
  return {p,cdp,authenticatorId}
}
async function outfit(p,trigger,prior,next,{alias,cancel}={}){
  await p.click(trigger)
  await p.waitForSelector(dialog)
  assert.equal(await p.getAttribute(dialog,'data-look'),prior)
  const name=p.locator(dialog+' input')
  assert.equal(await name.isVisible(),!!alias)
  if(alias)await name.fill(alias)
  for(const [i,v] of [...next].entries())
    await p.click(dialog+' [data-choice="'+i+'"][data-value="'+v+'"]')
  assert.equal(await p.getAttribute(dialog,'data-look'),next)
  if(trigger==='#rh-create-look')await shot(p,'draft')
  if(cancel)await p.keyboard.press('Escape')
  else await p.click('#rh-sew')
  await p.waitForSelector(dialog,{state:'hidden'})
}
async function saved(p,action,trigger,look,revision){
  const [response]=await Promise.all([
    p.waitForResponse(r=>r.url()===origin+'/haven/character/'+action),trigger()])
  const {character}=await response.json()
  assert.equal(character.look,look)
  assert.equal(character.name,'Willow')
  assert.equal(character.revision,revision)
  return character
}
async function inspectGuest(p,look,name){
  await p.click('.rp-close')
  await p.click('#rh-explore')
  await town(p,look)
  await p.click('#rh-style')
  assert.equal(await p.inputValue(dialog+' input'),name)
  assert.equal(await p.getAttribute(dialog,'data-look'),look)
  await p.click('#rh-undo')
}
try{
  process.env.PORT=String(port)
  globalThis.havenDevHost=host=await createAccountHost(port,{persist:false})
  ;({server}=await import('../dev.js'))
  if(!server.listening)await once(server,'listening')
  browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:['--enable-unsafe-swiftshader']})
  const {p,cdp,authenticatorId}=await open()
  await p.click('.rp-close')
  await outfit(p,'#rh-dress',defaultLook,guest,{alias:'Cove'})
  await p.click('#rh-passport')
  await p.click('#rh-register')
  await p.fill('#rh-account-name','Blue Harbor')
  await p.click('#rh-enroll')
  await p.fill('#rh-keeper-name','Willow')
  const original=await portrait(p)
  await outfit(p,'#rh-create-look',defaultLook,first)
  const draft=await portrait(p)
  assert.notEqual(draft,original)
  assert.equal(await p.inputValue('#rh-keeper-name'),'Willow')
  assert.deepEqual(report.writes,[])
  await shot(p,'before-creation')
  const registered=await saved(p,'create',()=>p.click('#rh-create-keeper'),first,1)
  await p.waitForSelector('[data-rp=keeper]')
  assert.equal(await portrait(p),draft)
  check('Created a keeper from the preview in a separate local account')
  await outfit(p,'#rh-edit-look',first,guest,{cancel:true})
  assert.ok(await p.isVisible('[data-rp=keeper]'))
  assert.equal(await portrait(p),draft)
  await saved(p,'look',()=>outfit(p,'#rh-edit-look',first,edited),edited,2)
  assert.notEqual(await portrait(p),draft)
  await shot(p,'edited')
  await p.click('.rp-close')
  await p.click('#rh-explore')
  await town(p,edited)
  check('Escape discarded an edit and Save updated the portrait and town')
  const latest=await saved(p,'look',()=>outfit(p,'#rh-style',edited,final),final,3)
  assert.equal(registered.id,latest.id)
  await town(p,final)
  await p.click('#rh-return')
  await p.click('#rh-passport')
  await p.waitForSelector('[data-rp=keeper]')
  const finalPortrait=await portrait(p)
  await p.click('#rh-signout')
  await p.waitForSelector('#rh-signin:enabled')
  await inspectGuest(p,guest,'Cove')
  await shot(p,'guest')
  check('Town edit reached the same keeper and sign-out restored the original guest')
  const {credentials}=await cdp.send('WebAuthn.getCredentials',{authenticatorId})
  assert.equal(credentials.length,1)
  await p.context().close()
  // Only the virtual credential crosses into this profile. No account
  // cookie, localStorage, portrait, or character payload is retained there.
  const {p:q}=await open(credentials[0])
  assert.deepEqual(await saved(q,'view',()=>q.click('#rh-signin'),final,3),latest)
  await q.waitForSelector('[data-rp=keeper]')
  assert.equal(await q.textContent('.rp-keeper h3 bdi'),'Willow')
  assert.equal(await portrait(q),finalPortrait)
  await shot(q,'restored')
  await q.click('.rp-close')
  await q.click('#rh-explore')
  await town(q,final)
  await outfit(q,'#rh-style',final,final)
  await q.click('#rh-return')
  await q.click('#rh-passport')
  await q.click('#rh-signout')
  await q.waitForSelector('#rh-signin:enabled')
  await inspectGuest(q,defaultLook,'Aster')
  assert.deepEqual(report.writes,['create','look','look'])
  assert.deepEqual(report.errors,[])
  check('Fresh browser restored the exact portrait and outfit, with no guest transfer or redundant writes')
}catch(error){
  for(const context of browser?.contexts()??[])for(const page of context.pages()){
    await shot(page,'failure').catch(()=>{})
    console.error('Register',await page.locator('.rp-status').allTextContents())
  }
  throw error
}finally{
  await browser?.close()
  server?.close()
  await host?.dispose()
  await writeFile(path+'/summary.json',JSON.stringify(report,null,2))
}
