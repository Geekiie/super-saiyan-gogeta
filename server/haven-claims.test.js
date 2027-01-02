import test from 'node:test'
import assert from 'node:assert/strict'
import { createClaims } from '../game/haven/claims.js'
import * as mastery from '../game/haven/mastery.js'
import { chart } from '../game/haven/bellhart.js'
import { chart as ray } from '../game/haven/windray.js'
import { arrange } from '../game/haven/quantum.js'
import { createJudge } from '../game/haven/timing.js'
import {chartInfo} from '../game/haven/timing.js'
import * as catalog from '../game/haven/catalog.js'
const modules={'haven/mastery.js':mastery,'haven/catalog.js':catalog,'haven/quantum.js':{arrange},
  'haven/bellhart.js':{chart},'haven/windray.js':{chart:ray},'haven/timing.js':{chartInfo}}

function perform(chart, failed=false) {
  const judge = createJudge(chart)
  if (!failed) {
    const edges = chart.notes.flatMap(n => [[n.time,n.lane,1],[n.end ?? n.time+31,n.lane,0]])
    for (const [time,lane,down] of edges.sort((a,b)=>a[0]-b[0]))
      down ? judge.press(lane,time) : judge.release(lane,time)
  }
  const stats = judge.finish()
  return [{stats,chart},judge.replay()]
}

function game(t) {
  const store = new Map(),calls = [], notices = []
  const localStorage = {
    getItem:key=>store.get(key)??null,
    setItem:(key,value)=>store.set(key,value)
  }
  const portal = {
    account:{id:'A',displayName:'Ada'},
    character:{id:'K',name:'Tavi',revision:1,skillPoints:0,enemies:{}},
    updated:0,refresh(){this.updated++}
  }
  const saved = {
    id:'K',name:'Tavi',revision:2,skillPoints:1,
    enemies:{bellhart:mastery.advance(null,perform(chart)[0])}
  }
  const api = {
    start:async ()=>({attempt:'round'}),
    finish:async ()=>({character:saved})
  }
  const oldStorage = Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:localStorage})
  t.after(()=>{
    if (oldStorage) Object.defineProperty(globalThis,'localStorage',oldStorage)
    else delete globalThis.localStorage
  })
  t.mock.method(globalThis,'fetch',async (path,opts)=>{
    const action = path.split('/').at(-1)
    const data = JSON.parse(opts.body)
    calls.push({path,opts,action,data})
    const response = await api[action](data)
    return Response.json(response,{status:response.error ? 409 : 200})
  })
  const mount = (session={},passport=null,name='Perrin',notice=message=>notices.push(message))=>
    createClaims({state:{self:{name}},modules},session,passport,{notice})
  return {mount,portal,api,saved,calls,notices,store,localStorage}
}

test('Guest journal is per name, retained after remount and isolated from account progress',async t=>{
  const {mount,portal,calls,store} = game(t)
  const guest = mount()
  assert.deepEqual(guest.progress,{name:'Perrin',authenticated:false,enemies:{},skillPoints:0})
  guest.start({chart})
  guest.finish(...perform(chart,true))
  assert.equal(guest.progress.enemies.bellhart.mastery,'F')
  assert.equal(guest.progress.skillPoints,0)
  const score = arrange(chart,{seed:7,weapon:'daggers'})
  guest.start({chart:score,duet:true})
  guest.finish(...perform(score))
  guest.finish(...perform(score))
  assert.equal(guest.progress.enemies.bellhart.clears,1)
  assert.equal(guest.progress.enemies.bellhart.best.weapon,'daggers')
  assert.equal(guest.progress.skillPoints,1)
  assert.deepEqual(mount().progress,guest.progress)
  assert.deepEqual(mount({},null,'Dessa').progress.enemies,{})
  assert.deepEqual(mount({},portal).progress.enemies,{})
  assert.equal(store.size,1)
  assert.doesNotMatch([...store.values()][0],/inputs|chartChecksum/)
  assert.equal(calls.length,0)
})

test('Arts cost one distinct clear each, follow guests across visits and leave signed keepers alone',async t=>{
  const {mount,store,portal,calls,notices,localStorage}=game(t)
  const session={}
  const guest=mount(session)
  await assert.rejects(guest.equip(2),/point/)
  for(let i=0;i<2;i++){
    guest.start({chart})
    guest.finish(...perform(chart))
  }
  await assert.rejects(guest.equip(5),/point/)
  await guest.equip(4)
  assert.equal(mount().arts,4)
  assert.equal(mount({},null,'Sivi').arts,0)
  assert.equal(mount({},portal).arts,0)
  store.set('haven.arts.1.Perrin','15')
  assert.equal(mount().arts,0)
  localStorage.setItem=()=>{throw Error('Unavailable')}
  await guest.equip(1)
  assert.match(notices.at(-1),/visit only/)
  const next=mount(session)
  assert.equal(next.arts,1)
  await assert.rejects(guest.equip(4),/return/)
  next.start({chart,arts:1})
  next.finish(...perform(chart))
  assert.equal(next.progress.enemies.bellhart.clears,2,'a mismatched replay must not count')
  assert.equal(calls.length,0)
})

test('Relics follow personal rescues across mounts, never guest names, team outcomes or different identities',async t=>{
  const {mount,portal,store}=game(t)
  const guest=mount()
  await assert.rejects(guest.equip(0,1),/relic/)
  guest.start({chart})
  const [loss,journal]=perform(chart,true)
  guest.finish({...loss,duet:{verified:true,victory:true}},journal)
  assert.deepEqual(guest.owned,[])
  const [win,replay]=perform(chart)
  guest.start({chart})
  guest.finish(win,replay)
  assert.equal(win.loot,1)
  assert.deepEqual(guest.owned,[1])
  assert.equal(guest.relic,0)
  await assert.rejects(guest.equip(1,2),/relic/)
  for(const id of [-1,1.25,'1',null,{},4])await assert.rejects(guest.equip(1,id),/relic/)
  await guest.equip(1,1)
  const again=mount()
  assert.equal(again.arts,1)
  assert.equal(again.relic,1)
  again.start({chart,relic:1})
  again.finish(...perform(chart))
  assert.equal(again.progress.enemies.bellhart.clears,1)
  assert.equal(mount({},null,'Piper').relic,0)
  assert.equal(mount({},portal).relic,0)
  store.set('haven.relic.1.Perrin','3')
  assert.equal(mount().relic,0)
  await again.equip(1,0)
  assert.equal(mount().relic,0)
})

test('Signed loadout sends one transaction for two changes and a relic-only update on removal',async t=>{
  const {mount,portal,calls,saved,api}=game(t)
  portal.character=saved
  api.arts=async ({arts,relic})=>({character:{...saved,revision:3,arts,relic}})
  api.relic=async ()=>({character:{...saved,revision:4,arts:2}})
  const signed=mount({},portal)
  await signed.equip(2,1)
  assert.equal(signed.relic,1)
  assert.equal(signed.arts,2)
  assert.deepEqual(calls[0].data,{accountId:'A',arts:2,relic:1})
  await signed.start({chart,arts:2,relic:1})
  assert.equal(calls[1].data.chart.relic,1)
  await signed.equip(2,0)
  assert.deepEqual(calls[2].data,{accountId:'A',relic:0})
  assert.equal(signed.relic,0)
  assert.equal(signed.arts,2)
})

test('Confirmed arts are immediately used, and a late equipment reply cannot cross an account switch',async t=>{
  const {mount,portal,calls,saved,api}=game(t)
  portal.character=saved
  api.arts=async ({arts})=>({character:{...saved,revision:3,arts}})
  const signed=mount({},portal)
  await signed.equip(2)
  assert.equal(signed.arts,2)
  await signed.start({chart,arts:signed.arts})
  assert.equal(calls[0].action,'arts')
  assert.deepEqual(calls[0].data,{accountId:'A',arts:2})
  assert.equal(calls[1].data.chart.arts,2)
  api.arts=async ()=>{
    portal.account={id:'B'}
    portal.character={id:'J',skillPoints:0,revision:1}
    return {character:{...saved,revision:4,arts:1}}
  }
  await assert.rejects(signed.equip(1),/changed/)
  assert.equal(signed.arts,0)
})

test('Guest codex recovers from malformed storage and survives an unavailable disk within a visit',t=>{
  const {mount,notices,store,localStorage} = game(t)
  const session = {}
  store.set('haven.guest.codex.1.Perrin','{"mastery":"SS+","clears":32,"seen":true}')
  const guest = mount(session)
  assert.deepEqual(guest.progress.enemies,{})
  localStorage.setItem=()=>{throw Error('Quota')}
  guest.start({chart})
  guest.finish(...perform(chart))
  assert.equal(mount(session).progress.enemies.bellhart.clears,1)
  assert.match(notices.join(),/this visit/)
})

test('Guest records survive an older client and keep separate first clears for both creatures',async t=>{
  const {mount,store,calls}=game(t)
  const oldEntry=mastery.advance(null,perform(chart)[0])
  const key='haven.guest.codex.1.Perrin'
  const legacy={name:'Perrin',key,entry:oldEntry}
  store.set(key,JSON.stringify(oldEntry))
  const session={keeperClaims:{guest:legacy,attempt:{chart,guest:legacy},queue:Promise.resolve()}}
  const claims=mount(session)
  claims.finish(...perform(chart))
  const saved=store.get(key)
  assert.equal(claims.progress.enemies.bellhart.clears,2)
  assert.equal(claims.progress.skillPoints,1)
  claims.start({chart:ray})
  claims.finish(...perform(ray,true))
  assert.equal(claims.progress.enemies.windray.mastery,'F')
  assert.equal(claims.progress.skillPoints,1)
  claims.start({chart:ray,duet:true})
  const next=mount(session)
  claims.dispose()
  next.finish(...perform(ray))
  assert.equal(next.progress.enemies.windray.mastery,'SS+')
  assert.equal(next.progress.skillPoints,2)
  assert.equal(store.size,2)
  assert.equal(store.get(key),saved)
  assert.equal(JSON.parse(store.get('haven.guest.codex.windray.1.Perrin')).clears,1)
  assert.deepEqual(mount().progress,next.progress)
  assert.deepEqual(mount({},null,'windray.1.Perrin').progress.enemies,{})
  assert.equal(calls.length,0)
})

test('Signed Windray clear uses its own identity, skill point and saved chart selection',async t=>{
  const {mount,portal,api,saved,calls,notices,store}=game(t)
  const record=mastery.advance(null,perform(ray)[0],catalog.encounter(ray.id,ray.version))
  portal.character=saved
  api.finish=()=>({character:{...saved,revision:3,skillPoints:2,enemies:{...saved.enemies,windray:record}}})
  const claims=mount({},portal)
  await claims.start({chart:ray})
  await claims.finish(...perform(chart))
  assert.equal(calls.length,1)
  await claims.finish(...perform(ray))
  assert.equal(calls[0].data.chart.id,'windray')
  assert.equal(calls[1].data.replay.chartId,'windray')
  assert.equal(claims.progress.skillPoints,2)
  assert.equal(claims.progress.enemies.windray.best.score,1000000)
  assert.match(notices.join(),/Windray.*1 skill point/)
  assert.equal(store.size,0)
})

test('Display names can change while a guest keeps their own instrument mastery',t=>{
  const {mount,store}=game(t)
  const session={guestStyle:{name:'Orris'}}
  const guest=mount(session)
  for(const weapon of ['daggers','hammer','longsword']){
    const score=arrange(ray,{weapon,seed:134})
    guest.start({chart:score,duet:true})
    guest.finish(...perform(score))
  }
  assert.deepEqual(Object.keys(guest.progress.enemies),['windray'])
  assert.equal(guest.progress.enemies.windray.clears,3)
  assert.equal(guest.progress.skillPoints,1)
  assert.equal(guest.progress.name,'Orris')
  session.guestStyle.name='Kite'
  assert.equal(guest.progress.name,'Kite')
  assert.equal(mount().progress.enemies.windray.clears,3)
  assert.equal(mount({},null,'Kite').progress.skillPoints,0)
  assert.deepEqual([...store.keys()],['haven.guest.codex.windray.1.Perrin'])
})

test('Practice and private files never submit, even when an account is active',async t=>{
  const {mount,portal,calls} = game(t)
  const claims = mount({},portal)
  for (const plan of [
    {chart,practice:true},{chart,lesson:true},{chart,replay:{}},{chart,loop:true},
    {chart,start:1000},{chart,end:6000},{chart:{...chart,local:true},duet:true},
    {chart:{...chart,notes:chart.notes.slice(1)}},{chart:{...chart,modifiers:{slow:1}}},
    {chart:{...chart,id:'local-song'}},{chart:{...chart,practice:true}},
    {chart:{...chart,seed:4,algorithmVersion:9}},
  ]) {
    await claims.start(plan)
    await claims.finish(...perform(chart))
  }
  assert.equal(calls.length,0)
})

test('Claim survives a live module replacement during both the start and finish requests',async t=>{
  const {mount,portal,saved,api,calls,notices,store} = game(t)
  const session = {}, pending = Promise.withResolvers(), end = Promise.withResolvers()
  api.start=()=>pending.promise
  api.finish=()=>end.promise
  const first = mount(session,portal)
  const begun = first.start({chart})
  await Promise.resolve()
  const next = mount(session,portal)
  first.dispose()
  pending.resolve({attempt:'dont-leak'})
  await begun
  const [result,replay] = perform(chart)
  const done = next.finish(result,replay)
  await Promise.resolve()
  const latest = mount(session,portal)
  next.dispose()
  const other = mount({},null)
  end.resolve({character:saved})
  await done
  await latest.finish(result,replay)
  assert.deepEqual(calls.map(r=>r.path),['/haven/character/start','/haven/character/finish'])
  assert.deepEqual(calls[0].data,{accountId:'A',chart:{
    id:'bellhart',version:2,keys:4,weapon:'longsword',duration:66000}})
  assert.deepEqual(calls[1].data,{accountId:'A',attempt:'dont-leak',replay})
  for (const {opts} of calls) {
    assert.equal(opts.credentials,'same-origin')
    assert.equal(opts.redirect,'error')
    assert.equal(opts.cache,'no-store')
  }
  assert.equal(latest.progress.skillPoints,1)
  assert.equal(latest.progress.authenticated,true)
  assert.equal(portal.updated,1)
  assert.match(notices.join(),/1 skill point/)
  assert.equal(other.progress.skillPoints,0)
  assert.equal(store.size,0)
})

test('An install during passport restoration retains the expected keeper without writing guest data',async t=>{
  const {mount,portal,calls,saved,store} = game(t)
  const session={activeKeeper:portal.character}
  mount(session,portal).dispose()
  const fresh={restoring:true,account:null,character:null,refresh(){}}
  const active=mount(session,fresh)
  await active.start({chart})
  await active.finish(...perform(chart))
  assert.deepEqual(calls.map(c=>[c.action,c.data.accountId]),[['start','A'],['finish','A']])
  assert.equal(store.size,0)
  assert.equal(active.progress.authenticated,false)
  assert.equal(active.progress.skillPoints,0)
  assert.deepEqual(active.remember(portal.account,portal.character),saved)
  const other={...portal.character,id:'B'}
  assert.deepEqual(active.remember({id:'B'},other),other)
  assert.equal(active.remember(null,null),null)
})

test('A lost response retries the identical claim before a new chart starts',async t=>{
  const {mount,portal,calls,api,saved,notices} = game(t)
  const claims = mount({},portal)
  const hammer = arrange(chart,{seed:0xffffffff,weapon:'hammer'})
  let count = 0
  api.finish=()=>{
    if (count++ === 0) throw Error('offline')
    return {character:saved}
  }
  await claims.start({chart:hammer,duet:true})
  const done = claims.finish(...perform(hammer))
  await claims.start({chart})
  await done
  assert.deepEqual(calls.map(c=>c.action),['start','finish','finish','start'])
  assert.deepEqual(calls[1].data,calls[2].data)
  assert.equal(calls[0].data.chart.weapon,'hammer')
  assert.equal(calls[0].data.chart.seed,0xffffffff)
  assert.equal(calls[0].data.chart.algorithmVersion,1)
  assert.equal(notices.length,1)
})

test('Another tab changing sessions never assigns a claim to the new keeper or to the guest',async t=>{
  const {mount,portal,api,calls,notices,store} = game(t)
  const claims = mount({},portal)
  await claims.start({chart})
  portal.character={id:'new',name:'Dessa',skillPoints:0,enemies:{}}
  portal.account={id:'B',displayName:'B'}
  api.finish=()=>({error:'sign_in'})
  await claims.finish(...perform(chart))
  assert.equal(calls[1].data.accountId,'A')
  assert.equal(claims.progress.name,'Dessa')
  assert.deepEqual(claims.progress.enemies,{})
  assert.equal(store.size,0)
  assert.equal(portal.updated,1)
  assert.match(notices.join(),/session changed/)
})

test('Failed starts and missing keeper never become successful account or guest records',async t=>{
  const {mount,portal,api,calls,notices,store} = game(t)
  const claims = mount({},portal)
  api.start=()=>({error:'invalid_chart'})
  await claims.start({chart})
  await claims.finish(...perform(chart))
  assert.match(notices.join(),/arrangement/)
  portal.character=null
  await claims.start({chart})
  await claims.finish(...perform(chart))
  assert.match(notices.join(),/Create a keeper/)
  assert.equal(calls.length,1)
  assert.equal(store.size,0)
  assert.deepEqual(claims.progress.enemies,{})
})


// Set HAVEN_BROWSER_CLAIMS=1 for the opening duel, windray for Latch, or
// all for both. Use a temporary local Worker and virtual passkeys.
const browserClaims=process.env.HAVEN_BROWSER_CLAIMS==='1'?'bellhart':process.env.HAVEN_BROWSER_CLAIMS
for(const {id,finalImpact} of [chart,ray])test('Chrome remount during '+id+', then reload from the keeper service',
  {skip:browserClaims!=='all'&&browserClaims!==id,timeout:100000},async ()=>{
  const {createServer}=await import('node:http')
  const {once}=await import('node:events')
  const {build}=await import('esbuild')
  const {chromium}=await import('playwright')
  const {createAccountHost}=await import('../tools/haven/accountHost.js')
  const {outputFiles} = await build({stdin:{resolveDir:process.cwd(),contents:`
  import {createClaims} from './game/haven/claims.js'
  import {createPassport} from './game/haven/passport.js'
  import * as mastery from './game/haven/mastery.js'
  import {createJudge} from './game/haven/timing.js'
  import {chart} from './game/haven/${id}.js'
  import {arrange} from './game/haven/quantum.js'
  import {chartInfo} from './game/haven/timing.js'
  import * as catalog from './game/haven/catalog.js'
  const modules={'haven/mastery.js':mastery,'haven/catalog.js':catalog,'haven/quantum.js':{arrange},
    'haven/${id}.js':{chart},'haven/timing.js':{chartInfo}}
  const ctx = {localRooms:true,modules,sources:{'haven/passport.css':''},state:{name:'Guest'}}
  const session = {}
  window.messages=[]
  window.changes=[]
  window.mount=()=>{
    const old=window.claims,prior=window.passport
    window.passport=createPassport(ctx,document.body,{changed:(a,c)=>window.changes.push(c?.name??null)})
    window.claims=createClaims(ctx,session,window.passport,{notice:m=>window.messages.push(m)})
    old?.dispose();prior?.dispose()
  }
  mount()
  window.begin=async ()=>{
    const score=chart.id==='bellhart'?arrange(chart,{weapon:'daggers',seed:17}):chart
    const judge=createJudge(score)
    const edges=score.notes.flatMap(n=>[[n.time,n.lane,1],[n.end??n.time+44,n.lane,0]])
    const start=performance.now()
    const started=claims.start({chart:score})
    let fired=0
    for(const [ms,lane,down] of edges.sort((a,b)=>a[0]-b[0])) {
      setTimeout(()=>{
        const time=performance.now()-start
        if(down)judge.press(lane,time)
        else judge.release(lane,time)
        fired++
      },ms)
    }
    window.finish=async()=>{
      const stats=judge.finish()
      await claims.finish({chart:score,stats},judge.replay())
      return {fired,total:edges.length,grade:stats.grade,accuracy:stats.accuracy,stamina:stats.stamina}
    }
    await started
  }
  `},bundle:true,write:false,format:'iife'})
  const actions=[]
  let host
  const server=createServer(async(req,res)=>{
    try {
      if(req.url.startsWith('/haven/')){
        actions.push(req.url.split('/').pop())
        const reply=await host.fetch(new Request(origin+req.url,{method:'POST',headers:req.headers,body:req,duplex:'half'}))
        const cookies=reply.headers.getSetCookie()
        if(cookies.length)res.setHeader('Set-Cookie',cookies)
        res.writeHead(reply.status,{'Content-Type':'application/json'})
        res.end(Buffer.from(await reply.arrayBuffer()))
        return
      }
      if(req.url==='/bundle.js'){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(outputFiles[0].text);return}
      res.writeHead(200,{'Content-Type':'text/html'})
      res.end('<!doctype html><body><script src="/bundle.js"></script></body>')
    }catch {res.writeHead(500);res.end()}
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const port=server.address().port
  const origin='http://localhost:'+port
  let browser
  try {
    host=await createAccountHost(port,{persist:false})
    browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']})
    const p=await browser.newPage()
    p.setDefaultTimeout(7000)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    const cdp=await p.context().newCDPSession(p)
    await cdp.send('WebAuthn.enable')
    await cdp.send('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',transport:'internal',hasResidentKey:true,hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true}})
    await p.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort())
    await p.goto(origin+'/?localRooms')
    await p.waitForFunction(()=>window.changes?.length>0)
    await p.evaluate(()=>window.passport.open())
    await p.click('#rh-register')
    await p.fill('#rh-account-name','Virtual keeper')
    await p.click('#rh-enroll')
    await p.fill('#rh-keeper-name','Marsh')
    await p.click('#rh-create-keeper')
    await p.waitForFunction(()=>window.passport.character?.name==='Marsh')
    await p.keyboard.press('Escape')
    await p.evaluate(()=>window.begin())
    assert.equal(actions.at(-1),'start')
    await p.waitForTimeout(4200)
    await p.evaluate(()=>mount())
    await p.waitForFunction(()=>window.passport.character?.name==='Marsh')
    await p.waitForTimeout(finalImpact+1600-4200)
    const stats=await p.evaluate(()=>window.finish())
    await p.waitForFunction(()=>window.passport.character?.skillPoints===1)
    assert.equal(stats.fired,stats.total)
    assert.equal(stats.stamina,0)
    const relic=id==='bellhart'?1:2
    assert.deepEqual(await p.evaluate(()=>window.claims.owned),[relic])
    await p.evaluate(id=>window.claims.equip(2,id),relic)
    await p.waitForFunction(id=>window.passport.character?.relic===id,relic)
    await p.reload()
    await p.waitForFunction(()=>window.passport.character?.name==='Marsh')
    const progress=await p.evaluate(()=>window.claims.progress)
    assert.deepEqual(await p.evaluate(()=>[window.claims.arts,window.claims.relic]),[2,relic])
    assert.equal(progress.skillPoints,1)
    assert.deepEqual(Object.keys(progress.enemies),[id])
    assert.equal(progress.enemies[id].clears,1)
    assert.equal(progress.enemies[id].best.weapon,id==='bellhart'?'daggers':'longsword')
    assert.equal(progress.enemies[id].best.accuracy,stats.accuracy)
    assert.equal(actions.filter(x=>x==='finish').length,1)
    assert.deepEqual(errors,[])
  }finally{
    await browser?.close()
    await host?.dispose()
    server.closeAllConnections()
    server.close()
  }
})
