import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { randomUUID } from 'node:crypto'
import { build } from 'esbuild'
import { Miniflare, convertV4MiniflareOptions } from 'miniflare'
import { chart } from '../game/haven/bellhart.js'
import { arrange } from '../game/haven/quantum.js'
import { createJudge } from '../game/haven/timing.js'
import { storyFacts } from '../game/haven/mastery.js'

const describe = ({id,version,keys,duration,weapon,seed,algorithmVersion}) =>
  ({id,version,keys,duration,weapon,seed,algorithmVersion})
const official = describe(chart)
function play(score = chart, shift = 0, skip = 0) {
  const judge = createJudge(score)
  if (shift != null) {
    const edges = score.notes.slice(skip).flatMap(n => [[n.time,n.lane,1],[n.end ?? n.time+36,n.lane,0]])
    for (const [time,lane,down] of edges.sort((a,b)=>a[0]-b[0])) {
      if (down) judge.press(lane,time+shift)
      else judge.release(lane,time+shift)
    }
  }
  judge.finish()
  return judge.replay()
}

// Exercise a real SQLite Durable Object with the same routing and migrations
// as the game. Only the test worker provides a synthetic identity and can age
// an attempt or simulate a failed write. No account credentials or real saves.
async function service(t) {
  const output = resolve('output')
  await mkdir(output,{recursive:true})
  const persist = await mkdtemp(resolve(output,'haven-character-test-'))
  let host
  t.after(async () => {
    await host?.dispose()
    assert.equal(dirname(persist),output)
    await rm(persist,{recursive:true,force:true,maxRetries:3,retryDelay:100})
  })
  const spec = `
    import {HavenCharacter,handleCharacter} from './server/haven-character.js'
    export class TestKeeper extends HavenCharacter {
      elapse(ms) {
        this.sql.exec('UPDATE attempts SET issued=issued-?, finished=finished-?',ms,ms)
      }
      failure(on) {
        this.sql.exec(on ?
          "CREATE TRIGGER fail BEFORE UPDATE ON attempts BEGIN SELECT RAISE(ABORT,'test rollback'); END" :
          "DROP TRIGGER fail")
      }
      legacy() {
        this.sql.exec('DROP TABLE first_clears; DELETE FROM schema_versions WHERE version=2')
        this.sql.exec("UPDATE codex SET record=json_remove(record,'$.fullComboClear')")
      }
      counts() {
        return this.sql.exec('SELECT enemy,awarded_at FROM first_clears').toArray()
      }
    }
    export default {
      async fetch(request,env) {
        const id = request.headers.get('test-user')
        const op = request.headers.get('test-op')
        if (op) {
          const stub = env.HAVEN_CHARACTERS.getByName(id)
          if (op === 'elapse') await stub.elapse(await request.json())
          else if (op === 'legacy') await stub.legacy()
          else if (op === 'counts') return Response.json(await stub.counts())
          else await stub.failure(await request.json())
          return Response.json({ok:true})
        }
        try { return await handleCharacter(request,env,{id}) }
        catch { return Response.json({error:'unavailable'},{status:503}) }
      }
    }
  `
  const {outputFiles} = await build({
    stdin:{contents:spec,resolveDir:process.cwd()},
    format:'esm',bundle:true,write:false,external:['cloudflare:*']
  })
  async function restart() {
    await host?.dispose()
    host = new Miniflare(convertV4MiniflareOptions({
      port:0,host:'127.0.0.1',cf:false,logRequests:false,telemetry:{enabled:false},
      resourcePersistencePath:persist,workers:[{
        name:'character-test',modules:true,script:outputFiles[0].text,compatibilityDate:'2026-12-10',
        durableObjects:{HAVEN_CHARACTERS:{className:'TestKeeper',useSQLite:true}}
      }]
    }))
    await host.ready
  }
  await restart()
  function seat(accountId = randomUUID()) {
    async function send(action,body={},status=200,op='') {
      const data = op ? body : {accountId,...body}
      const r = await host.dispatchFetch('http://localhost/haven/character/'+action,{
        method:'POST',headers:{'content-type':'application/json','test-user':accountId,'test-op':op},
        body:JSON.stringify(data)
      })
      const value = await r.json()
      assert.equal(r.status,status,action+' · '+JSON.stringify(value))
      if (!op && status !== 503) assert.match(r.headers.get('cache-control'),/no-store/)
      return value
    }
    return {
      send,accountId,
      view:async ()=>(await send('view')).character,
      create:async (name='Nera')=>(await send('create',{name})).character,
      start:async (score=chart)=>(await send('start',{chart:describe(score)})).attempt,
      finish:(attempt,replay,status)=>send('finish',{attempt,replay},status),
      elapse:ms=>send('test',ms,200,'elapse'),
      legacy:()=>send('test',0,200,'legacy'),
      counts:()=>send('test',0,200,'counts'),
      failure:on=>send('test',on,200,'failure')
    }
  }
  return {seat,restart}
}

test('Haven keeper service persists and isolates authenticated first clears', {timeout:60000}, async t => {
  const {seat,restart} = await service(t)
  const a = seat(), b = seat()
  await t.test('account guard, names, request bounds, single creation under contention', async () => {
    assert.equal(await a.view(),null)
    assert.deepEqual(await a.send('view',{accountId:b.accountId},401),{error:'sign_in'})
    assert.deepEqual(await a.send('create',{name:'Alice',accountId:b.accountId},401),{error:'sign_in'})
    assert.deepEqual(await a.send('start',{chart:official},409),{error:'character_required'})
    for (const name of [null,99,'   ','🦌'.repeat(25),'A\u202eB','<img>','\nAda','\ud800','\u200e','\u034f','\u2800\u200b']) {
      assert.deepEqual(await a.send('create',{name},400),{error:'invalid_name'})
    }
    assert.deepEqual(await a.send('create',{name:'x'.repeat(2049)},400),{error:'invalid_request'})
    assert.deepEqual(await a.send('create',{name:'Vera',skillPoints:500},400),{error:'invalid_request'})
    const keeper = await a.create('  Ro\u0301  ')
    assert.ok(keeper.id && keeper.id !== a.accountId)
    assert.deepEqual(keeper,{id:keeper.id,name:'Ró',version:1,revision:1,skillPoints:0,enemies:{}})
    assert.equal(await b.view(),null)
    const name = '🦌'.repeat(24)
    const results = await Promise.allSettled(Array.from({length:5},()=>b.create(name)))
    assert.equal(results.filter(r=>r.status==='fulfilled').length,1)
    for (const r of results) if (r.status==='rejected') assert.match(r.reason.message,/already_created/)
    assert.equal((await b.view()).name,name)
    assert.deepEqual(await a.view(),keeper)
  })

  await t.test('attempt is bound to a keeper, a chart and a time interval',async ()=>{
    for (const changes of [{keys:7},{id:'local-unsent'},{seed:-1},{weapon:'bow'},{version:0},
      {algorithmVersion:3,seed:145},{practice:true},{notes:[]},{local:true}]) {
      assert.deepEqual(await a.send('start',{chart:{...official,...changes}},400),{error:'invalid_chart'})
    }
    const first = await a.start()
    const attempt = await a.start()
    assert.notEqual(first,attempt)
    const replay = play()
    assert.deepEqual(await b.finish(attempt,replay,409),{error:'invalid_attempt'})
    assert.deepEqual(await a.finish(first,replay,409),{error:'invalid_attempt'})
    assert.deepEqual(await a.finish(attempt,replay,409),{error:'too_early'})
    await a.elapse(55000)
    const badCases = [
      {...replay,score:1000000}, {...replay,fullComboClear:true}, {...replay,finished:false}, {...replay,chartChecksum:'bad'},
      {...replay,windows:{...replay.windows,perfect:100}}, {...replay,commitMs:100},
      {...replay,graceMs:80},{...replay,time:54000}, {...replay,modifiers:['warp']},
      {...replay,inputs:[[0,0,1],[50,0,1]]},{...replay,inputs:[[-6100,1,1]]},
      {...replay,inputs:[[60000,1,1]]},{...replay,inputs:[[100,1,1],[60,1,0]]},
      {...replay,inputs:[[300,0,0]]},{...replay,inputs:[[0,4,1]]},
      {...replay,inputs:[[1.00001,2,1]]},{...replay,inputs:Array(2049).fill([0,0,1])},
      play(arrange(chart,{weapon:'hammer',seed:23}))
    ]
    for (const bad of badCases)
      assert.deepEqual(await a.finish(attempt,bad,400),{error:'invalid_replay'})
    assert.deepEqual(await a.finish(attempt,{...replay,extra:'x'.repeat(65536)},400),{error:'invalid_request'})
    assert.equal((await a.view()).revision,1)
    await a.elapse(2*60*60*1000)
    assert.deepEqual(await a.finish(attempt,replay,409),{error:'invalid_attempt'})
  })

  await t.test('a failed performance reveals the entry and grants no point',async ()=>{
    const attempt = await a.start()
    await a.elapse(55000)
    const {character} = await a.finish(attempt,play(chart,null))
    assert.equal(character.revision,2)
    assert.equal(character.skillPoints,0)
    assert.deepEqual(character.enemies.bellhart,{seen:true,clears:0,fullComboClear:false,mastery:'F',
      best:{score:0,accuracy:0,fullCombo:false,weapon:'longsword'}})
  })

  await t.test('rollback and concurrent retry grant the first skill point once',async ()=>{
    const attempt = await a.start()
    const replay = play()
    await a.elapse(900000)
    const original = await a.view()
    await a.failure(true)
    assert.deepEqual(await a.finish(attempt,replay,503),{error:'unavailable'})
    await a.failure(false)
    assert.deepEqual(await a.view(),original)
    assert.deepEqual(await a.counts(),[])
    const results = await Promise.all(Array.from({length:8},()=>a.finish(attempt,replay)))
    const keeper = await a.view()
    for (const r of results) assert.deepEqual(r.character,keeper)
    assert.equal(keeper.revision,3)
    assert.equal(keeper.skillPoints,1)
    assert.deepEqual(keeper.enemies.bellhart,{seen:true,clears:1,fullComboClear:true,mastery:'SS+',
      best:{score:1000000,accuracy:1,fullCombo:true,weapon:'longsword'}})
    assert.deepEqual(await a.finish(attempt,play(chart,25),409),{error:'invalid_attempt'})
    assert.deepEqual(await a.finish(attempt,{...replay,skillPoints:99},400),{error:'invalid_replay'})
    assert.equal((await a.counts()).length,1)
    const reverse = Object.fromEntries(Object.entries(replay).reverse())
    assert.deepEqual((await a.finish(attempt,reverse)).character,keeper)
    await restart()
    assert.deepEqual(await a.view(),keeper)
    assert.deepEqual((await a.finish(attempt,replay)).character,keeper)
    assert.equal((await b.view()).skillPoints,0)
    await a.elapse(24*60*60*1000)
    assert.deepEqual(await a.finish(attempt,replay,409),{error:'invalid_attempt'})
  })

  await t.test('v1 schema migration restores prior claims without changing points',async ()=>{
    const before = await a.view()
    delete before.enemies.bellhart.fullComboClear
    await a.legacy()
    await b.legacy()
    await restart()
    const restored=await a.view()
    assert.deepEqual(restored,before)
    assert.deepEqual(storyFacts(restored.enemies.bellhart),{freed:true,crossing:true})
    assert.deepEqual(await a.counts(),[{enemy:'bellhart',awarded_at:null}])
    assert.deepEqual(await b.counts(),[])
    const next=await a.start()
    await a.elapse(60000)
    const {character}=await a.finish(next,play(chart,null))
    assert.equal(character.enemies.bellhart.fullComboClear,true)
    assert.equal(character.enemies.bellhart.clears,1)
    assert.equal(character.skillPoints,1)
  })

  await t.test('seeded weapons share a codex claim, a new account has its own',async ()=>{
    for (const [i,weapon] of ['hammer','daggers','longsword'].entries()) {
      const score = arrange(chart,{weapon,seed:i?i:0xffffffff})
      const attempt = await a.start(score)
      await a.elapse(60000)
      const {character} = await a.finish(attempt,play(score))
      assert.equal(character.enemies.bellhart.clears,2+i)
      assert.equal(character.skillPoints,1)
      assert.equal(character.enemies.bellhart.best.weapon,'longsword')
    }
    const other = await b.start()
    await b.elapse(56000)
    const {character} = await b.finish(other,play())
    assert.equal(character.enemies.bellhart.clears,1)
    assert.equal(character.skillPoints,1)
    assert.equal((await a.view()).enemies.bellhart.clears,4)
  })

  await t.test('a lower-scoring seeded clear earns the print once, retaining the best and one skill point',async ()=>{
    const keeper=seat()
    await keeper.create()
    const first=await keeper.start()
    await keeper.elapse(60000)
    const {character:rescue}=await keeper.finish(first,play(chart,0,1))
    const prior=rescue.enemies.bellhart
    assert.equal(rescue.skillPoints,1)
    assert.equal(prior.best.fullCombo,false)
    assert.deepEqual(storyFacts(prior),{freed:true,crossing:false})

    const hammer=arrange(chart,{weapon:'hammer',seed:123})
    const failed=await keeper.start(hammer)
    await keeper.elapse(60000)
    const {character:escape}=await keeper.finish(failed,play(hammer,80))
    assert.equal(escape.enemies.bellhart.fullComboClear,false)
    assert.equal(escape.enemies.bellhart.clears,1)

    const second=await keeper.start(hammer),replay=play(hammer,35)
    await keeper.elapse(60000)
    const {character:print}=await keeper.finish(second,replay)
    assert.equal(print.enemies.bellhart.clears,2)
    assert.equal(print.enemies.bellhart.fullComboClear,true)
    assert.deepEqual(print.enemies.bellhart.best,prior.best)
    assert.equal(print.enemies.bellhart.mastery,prior.mastery)
    assert.equal(print.skillPoints,1)
    assert.equal((await keeper.counts()).length,1)
    assert.deepEqual((await keeper.finish(second,replay)).character,print)
    await restart()
    assert.deepEqual(await keeper.view(),print)
    assert.deepEqual((await keeper.finish(second,replay)).character,print)
    const last=await keeper.start()
    await keeper.elapse(60000)
    const {character:miss}=await keeper.finish(last,play(chart,null))
    assert.deepEqual(storyFacts(miss.enemies.bellhart),{freed:true,crossing:true})
    assert.equal(miss.enemies.bellhart.clears,2)
    assert.equal(miss.skillPoints,1)
  })
})
