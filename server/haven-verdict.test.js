import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chart } from '../game/haven/bellhart.js'
import { chart as ray } from '../game/haven/windray.js'
import * as catalog from '../game/haven/catalog.js'
import { createJudge } from '../game/haven/timing.js'
import { arrange } from '../game/haven/quantum.js'
import { createEnsemble } from '../game/haven/ensemble.js'
import { handleHaven } from './haven.js'
import { discardInputs, selection, scoreFor } from './haven-verdict.js'

const hammer = arrange(chart, { weapon:'hammer', seed:0xffffffff })
const daggers = arrange(chart, { weapon:'daggers', seed:0 })
const longsword = arrange(chart, { weapon:'longsword', seed:117 })

function replay(score, offset = 0) {
  const judge = createJudge(score)
  if (offset != null) {
    const edges = score.notes.flatMap(n => [[n.time, n.lane, 1], [n.end ?? n.time+40, n.lane, 0]])
    for (const [time, lane, state] of edges.sort((a,b) => a[0]-b[0])) {
      if (state) judge.press(lane, time+offset)
      else judge.release(lane, time+offset)
    }
  }
  judge.finish()
  return judge.replay()
}

function room(left, right) {
  let t = 1e5
  const kv = new Map()
  const storage = { kv:{
    get:k => structuredClone(kv.get(k)), put:(k,v) => kv.set(k, structuredClone(v)),
    delete:k => kv.delete(k)
  }, setAlarm:expires => { storage.alarm = expires } }
  const send = (ws,m) => ws.app.receive(m)
  const players = [left, right].map((score, slot) => ({
    score, slot, sent:[], hits:[], verdicts:[], data:{ slot, world:'haven' },
    deserializeAttachment() { return structuredClone(this.data) },
    serializeAttachment(p) { this.data = structuredClone(p) }
  }))
  for (const ws of players) {
    ws.send = m => {
      assert.ok(JSON.stringify(m).length <= 512)
      ws.sent.push(m)
      if (!ws.drop?.(m)) handleHaven(ws, ws.deserializeAttachment(), players[1-ws.slot],
        JSON.parse(JSON.stringify(m)), t, send, storage)
      return true
    }
    ws.channel = { online:true, peer:true, send:ws.send }
    ws.app = createEnsemble({ channel:ws.channel }, { catalog, now:() => t, start:at => { ws.start=at },
      peerHit:e => ws.hits.push(e), verdict:v => ws.verdicts.push(v) })
  }
  function tick(delta) {
    t += delta
    for (const ws of players) ws.app.update()
  }
  function start() {
    for (const ws of players) assert.ok(ws.app.ready(ws.score))
    tick(200)
    tick(200)
    for (const ws of players) assert.ok(ws.app.active)
  }
  start()
  return { a:players[0], b:players[1], storage, kv, tick, start,
    finish:() => tick(players[0].start+left.finalImpact+250-t) }
}

test('Crosswind replays keep separate song clocks and score metadata past the Bellhart finale', () => {
  const { a,b,finish,kv,tick,storage } = room(ray,ray)
  assert.equal(a.data.haven.expires,a.start+ray.duration)
  assert.equal(a.app.submit(replay(chart)),false)
  assert.equal(a.app.submit({...replay(ray), chartVersion:2}),false)
  tick(4000+chart.finalImpact+1000)
  const {inputs, ...meta} = replay(ray)
  a.send({type:'haven',op:'submit',token:a.data.haven.token,meta,total:inputs.length})
  assert.equal(kv.size,0)
  assert.equal(a.data.haven.upload,undefined)
  finish()
  assert.equal(a.app.submit(replay(ray)),true)
  assert.equal(kv.size,1)
  assert.equal(storage.alarm,a.start+ray.duration)
  assert.equal(b.app.submit(replay(ray)),true)
  assert.equal(kv.size,0)
  const [team]=a.verdicts
  assert.ok(team.verified && team.victory && team.personal.fullCombo && team.partner.fullCombo)
  assert.equal(team.personal.score,1000000)
  assert.equal(team.synchronized,new Set(ray.notes.flatMap(n=>n.end?[n.time,n.end]:[n.time])).size)

  for(const patch of [{chartId:chart.id},{chartVersion:2},{chartChecksum:'1234abcd'}]){
    const {a,b,finish}=room(ray,ray)
    finish()
    b.app.submit(replay(ray))
    a.drop=m=>{ if(m.op==='submit')Object.assign(m.meta,patch) }
    a.app.submit(replay(ray))
    assert.equal(a.verdicts[0].verified,false)
    assert.equal(b.verdicts[0].verified,false)
  }
})

test('A public selection binds both song and edition, and cached weapon parts stay disjoint', () => {
  const legacy={weapon:'longsword',seed:null}
  assert.equal(scoreFor(legacy),chart)
  assert.equal(scoreFor({...legacy,id:ray.id,version:ray.version}),ray)
  for(const descriptor of [{id:ray.id},{version:1},{id:ray.id,version:'1'},{id:'unknown',version:1}])
    assert.equal(scoreFor({...legacy,...descriptor}),undefined)
  for(const weapon of Object.keys(catalog.windray.heads)) {
    const seed=0xffffffff
    const left=scoreFor({weapon,seed,id:ray.id,version:ray.version})
    const right=scoreFor({weapon,seed})
    assert.equal(left.id,ray.id)
    assert.equal(right.id,chart.id)
    const part=arrange(ray,{weapon:'longsword',seed:1})
    const {a,b,finish} = room(left,part)
    assert.equal(a.app.partnerWeapon,part.weapon)
    finish()
    assert.equal(a.app.submit(replay(left)),true)
    assert.equal(b.app.submit(replay(part)),true)
    assert.equal(a.verdicts[0].victory,true)
    assert.equal(b.verdicts[0].victory,true)
  }
})

test('All public Windray strikes including release edges survive room hibernation exactly once',()=>{
  const score = Object.hasOwn(catalog.windray.heads,'daggers') ?
    arrange(ray,{weapon:'daggers',seed:7}) : ray
  for(const left of new Set([ray,score])){
    const {a,b,tick}=room(left,ray)
    let time=-4000
    const hits=left.notes.flatMap(({time,lane,end,defense},index)=>{
      const base={index,lane,grade:'perfect',defense}
      return end ? [{...base,time,phase:'head'},{...base,time:end,phase:'release'}]
        : [{...base,time,phase:'tap'}]
    })
    for(const [i,{time:at,...event}] of hits.sort((a,b)=>a.time-b.time).entries()){
      tick(at-time)
      time=at
      const action={...event,combo:i+1}
      a.app.strike(action)
      a.app.strike(action)
      assert.equal(b.hits.length,i+1)
      assert.deepEqual(b.hits.at(-1),action)
    }
    assert.ok(JSON.stringify(a.data).length<1024)
  }
})

test('Bellhart duet validates weapon choices and rejects unsupported variations', () => {
  assert.deepEqual(selection(chart), { weapon:'longsword', seed:null })
  for (const bad of [{ seed:-1 }, { seed:null }, { seed:0x100000000 }, { seed:'5' },
    { algorithmVersion:0 }, { weapon:'unknown' }, { duration:65999 }, { local:true },
    { version:2 }, { modifiers:{ speed:2 } }]) {
    assert.equal(selection({ ...hammer, ...bad }), undefined)
  }
})

test('two independently seeded weapon charts verify with normalized stamina and shared accents', () => {
  for (const left of [chart, hammer, daggers, longsword]) {
    for (const right of [chart, hammer, daggers, longsword]) {
      const { a, b, tick, finish, kv, start } = room(left,right)
      assert.equal(a.app.partnerWeapon,right.weapon)
      assert.equal(b.app.partnerWeapon,left.weapon)
      tick(4000+left.notes[0].time)
      a.app.strike({index:0, lane:left.notes[0].lane, grade:'miss', defense:false, combo:0})
      assert.equal(b.hits[0].grade,'miss')
      finish()
      assert.ok(a.app.submit(replay(left, -20.25)))
      assert.ok(a.app.verifying)
      assert.equal(a.app.submit(replay(left)), false)
      assert.equal(kv.size, 1)
      assert.ok(b.app.submit(replay(right, 19.125)))
      assert.equal(kv.size, 0)
      assert.equal(a.app.verifying, false)
      const [v] = a.verdicts
      assert.ok(v.verified && v.victory)
      assert.equal(v.stamina, 0)
      assert.equal(v.personal.fullCombo, true, 'untrusted visual misses do not alter evaluation')
      assert.equal(v.personal.score, 1000000)
      assert.equal(v.personal.contribution, 1.25)
      assert.equal(v.personal.weapon, left.weapon)
      assert.deepEqual(v.personal, b.verdicts[0].partner)
      assert.deepEqual(v.partner, b.verdicts[0].personal)
      const accents = s => new Set(s.notes.flatMap(n => n.end ? [n.time,n.end] : [n.time]))
      const overlap = [...accents(left)].filter(t => accents(right).has(t))
      assert.equal(v.synchronized,overlap.length)
      start()
      assert.ok(a.app.active && b.app.active)
    }
  }
})

test('stagger carry has a cap and never guarantees automatic success for absent players', () => {
  function duo(x, y) {
    const {a,b,finish} = room(hammer,daggers)
    finish()
    a.app.submit(replay(hammer,x))
    b.app.submit(replay(daggers,y))
    return a.verdicts[0]
  }
  const idle = duo(0,null)
  assert.ok(idle.verified && !idle.victory)
  assert.equal(idle.stamina,37.5)
  assert.equal(idle.partner.hp,0)
  assert.equal(idle.partner.contribution,0)
  assert.equal(idle.synchronized,0)
  assert.equal(duo(null,null).stamina,100)
  assert.equal(duo(0,50.001).synchronized,0)
  assert.ok(duo(0,50).synchronized>0)
  const mixed = duo(0,70)
  assert.ok(mixed.stamina>0)
  assert.equal(mixed.partner.fullCombo,true)
  assert.equal(mixed.victory,false)
})

test('replays preserve exact timing windows and a partner can close a small gap', () => {
  const { a, b, finish } = room(hammer, chart)
  finish()
  const personal = createJudge(chart)
  for (const [i, n] of chart.notes.entries()) {
    const offset = i % 2 === 0 ? 50 : 50.001
    personal.press(n.lane,n.time+offset)
    personal.release(n.lane,(n.end ?? n.time+40)+offset)
  }
  const stats = personal.finish()
  assert.ok(stats.stamina > 0 && stats.stamina < 25)
  a.app.submit(replay(hammer))
  b.app.submit(personal.replay())
  assert.equal(b.verdicts[0].personal.score,stats.score)
  assert.equal(b.verdicts[0].personal.stamina,stats.stamina)
  assert.equal(b.verdicts[0].stamina,0)
  assert.equal(b.verdicts[0].victory,true)
})

test('untrusted replay metadata, invalid edges, chunk order and unfinished uploads never verify', () => {
  const malicious = [
    m => { m.meta.windows.perfect=99 },
    m => { m.meta.chartChecksum='abcd1234' },
    m => { m.meta.staminaRatio=.5 },
    m => { m.meta.generatorVersion++ },
    m => { m.meta.seed++ },
    m => { m.meta.keys=6 },
    m => { m.meta.version++ },
    m => { m.meta.finished=false },
    m => { m.total=2049 }
  ]
  for (const change of malicious) {
    const {a,b,finish,kv} = room(hammer,chart)
    finish()
    b.app.submit(replay(chart))
    a.drop = m => { if (m.op==='submit') change(m) }
    a.app.submit(replay(hammer))
    assert.equal(a.verdicts[0].verified, false)
    assert.equal(b.verdicts[0].verified, false)
    assert.equal(kv.size,0)
  }
  for (const change of [
    m => { m.offset++ }, m => { m.edges.pop() },
    m => { m.edges[0]=-1 }, m => { m.edges[1]=m.edges[0] },
    m => { m.edges[1]=0 }, m => { m.edges[0]=66000000*8+1 }
  ]) {
    const {a,b,finish,kv} = room(chart,daggers)
    finish()
    a.drop = m => { if (m.op==='edges' && !m.offset) change(m) }
    a.app.submit(replay(chart))
    assert.equal(b.verdicts[0].verified,false)
    assert.equal(kv.size,0)
  }
})

test('expiry, manual cancel, disconnect and late packets leave no previous inputs in a rematch', () => {
  for (const leave of ['expire','cancel','disconnect']) {
    const {a,b,finish,tick,storage,kv,start} = room(daggers,chart)
    finish()
    a.app.submit(replay(daggers))
    b.drop = m => m.op==='edges' && m.offset>=32
    b.app.submit(replay(chart))
    assert.equal(kv.size,2)
    const stale = b.sent.at(-1)
    if (leave==='expire') {
      discardInputs(storage,storage.alarm-1)
      assert.equal(kv.size,2)
      discardInputs(storage,storage.alarm)
      tick(chart.duration-chart.finalImpact)
    } else if (leave==='cancel') {
      b.app.cancel()
    } else {
      a.channel.peer=false
      a.app.update()
      discardInputs(storage)
    }
    assert.equal(kv.size,0)
    assert.equal(a.verdicts[0].verified,false)
    if (leave!=='disconnect') {
      b.drop=null
      start()
      b.send(stale)
      assert.equal(kv.size,0)
      assert.ok(a.app.active && b.app.active)
    }
  }
})
