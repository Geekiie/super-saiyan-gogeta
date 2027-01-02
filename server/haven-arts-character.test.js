import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chart as hart} from '../game/haven/bellhart.js'
import {chart as ray} from '../game/haven/windray.js'
import {chart as fish} from '../game/haven/dredger.js'
import {chart as trial} from '../game/haven/oar.js'
import {createJudge,replayJudge} from '../game/haven/timing.js'
import {arrange} from '../game/haven/quantum.js'
import {play,service} from './keeper-fixture.js'

function descriptor({id,version,keys,duration,weapon,seed,algorithmVersion},arts) {
  return {id,version,keys,duration,weapon,seed,algorithmVersion,arts}
}

function perform(score,arts,casts,skip=0) {
  const judge=createJudge(score,{arts})
  const activations=casts.map(([ms,slot])=>[ms,-1-slot,1])
  const inputs=activations.concat(play(score,0,skip).inputs).sort((a,b)=>a[0]-b[0])
  for(const [ms,lane,pressed] of inputs) {
    if(lane<0) assert.equal(judge.cast(-1-lane,ms),true)
    else if(pressed) judge.press(lane,ms)
    else judge.release(lane,ms)
  }
  judge.finish()
  const record=judge.replay()
  assert.equal(record.arts,arts)
  assert.deepEqual(record.inputs,inputs)
  assert.deepEqual(replayJudge(score,record).stats,judge.stats)
  return record
}

test('Equipped arts follow a signed keeper and stay bound to each official attempt', {timeout:60000}, async t=>{
  const {seat,restart}=await service(t)
  const a=seat(),b=seat()
  const equip=async arts=>(await a.send('arts',{arts})).character
  const start=async (score,arts)=>(await a.send('start',{chart:descriptor(score,arts)})).attempt
  const invalid={error:'invalid_arts'}
  assert.deepEqual(await a.send('arts',{arts:0},409),{error:'character_required'})
  const blank=await a.create('Keel')
  const twin=await b.create('Keel')
  const first=await a.start()
  const prior=play(hart)
  await t.test('Authority stays with the signed account and its first-clear ledger',async()=>{
    assert.deepEqual(await a.send('arts',{accountId:b.accountId,arts:1},401),{error:'sign_in'})
    assert.deepEqual(await a.send('arts',{arts:1,skillPoints:1},400),{error:'invalid_request'})
    assert.deepEqual(await a.send('look',{look:'112134',arts:1},400),{error:'invalid_request'})
    for(const arts of [undefined,null,'1',true,[1],{},1.3,-1,1,2,4,8,15,16,2**32+1])
      assert.deepEqual(await a.send('arts',{arts},400),invalid)
    assert.deepEqual(await equip(0),blank)
    assert.deepEqual(await a.send('start',{chart:descriptor(hart,1)},400),invalid)
    // The rejected start must not retire the older, valid attempt.
    await a.elapse(hart.duration)
    assert.deepEqual(await a.finish(first,{...prior,arts:1},400),{error:'invalid_replay'})
    assert.deepEqual(await a.finish(first,{...prior,inputs:[[0,-1,1]]},400),{error:'invalid_replay'})
    const {character}=await a.finish(first,prior)
    assert.equal(character.skillPoints,1)
    assert.equal(character.arts,undefined)
  })
  await t.test('Schema 5 migration preserves pending play, legacy receipts, marks and portrait',async()=>{
    const {character:before}=await a.send('look',{look:'104677'})
    const attempt=await a.start(ray)
    await a.elapse(ray.duration)
    await a.legacy(5)
    await restart()
    assert.deepEqual(await a.view(),before)
    assert.deepEqual((await a.finish(first,prior)).character,before)
    const replies=await Promise.all(Array.from({length:6},()=>equip(1)))
    const signed={...before,arts:1,revision:before.revision+1}
    for(const response of replies)assert.deepEqual(response,signed)
    assert.deepEqual(await a.send('arts',{arts:3},400),invalid)
    assert.deepEqual(await a.send('start',{chart:descriptor(ray,4)},400),invalid)
    const {character}=await a.finish(attempt,play(ray))
    assert.equal(character.arts,1)
    assert.equal(character.skillPoints,2)
    assert.deepEqual(character.enemies.bellhart,before.enemies.bellhart)
    assert.equal(character.look,before.look)
  })
  await t.test('Free respecialization preserves the in-progress loadout through a restart',async()=>{
    const equipped=await equip(5)
    assert.equal(equipped.skillPoints,2)
    for(const arts of [0,null,1,'5',7,8,15])
      assert.deepEqual(await a.send('start',{chart:descriptor(fish,arts)},400),invalid)
    const part=arrange(fish,{weapon:'daggers',seed:0xffffffff})
    const id=await start(part,5)
    const fresh=await equip(10)
    const record=perform(part,5,[[0,0],[10500,2],[46668.225,0],[90000,2]],1)
    await a.elapse(fish.duration)
    await restart()
    assert.deepEqual(await a.view(),fresh)
    const bad=[play(part),{...record,arts:10},{...record,arts:1},{...record,arts:0},
      ...[[[1,-2,1]],[[1,-1,0]],[[-1,-1,1]],[[1,-5,1]],[[1,-1.1,1]],
        [[fish.finalImpact,-1,1]],[[1.00001,-1,1]],[[1,-1,1],[2,-3,1]],
        [[0,-3,1],[10000,-3,1],[20000,-3,1],[30000,-3,1],[40000,-3,1]],
        [[12000,-1,1],[0,-3,1]]].map(inputs=>({...record,inputs}))]
    for(const edited of bad)assert.deepEqual(await a.finish(id,edited,400),{error:'invalid_replay'})
    await a.failure(true)
    assert.deepEqual(await a.finish(id,record,503),{error:'unavailable'})
    await a.failure(false)
    assert.deepEqual(await a.view(),fresh)
    const success=await Promise.all(Array.from({length:4},()=>a.finish(id,record)))
    const saved=await a.view()
    for(const response of success)assert.deepEqual(response.character,saved)
    assert.equal(saved.skillPoints,3)
    assert.equal(saved.revision,fresh.revision+1)
    assert.equal(saved.arts,10)
    assert.equal(saved.enemies.dredger.clears,1)
    assert.equal(saved.enemies.dredger.best.fullCombo,false)
    assert.equal(saved.enemies.dredger.best.score,replayJudge(part,record).stats.score)
    assert.equal(saved.enemies.dredger.best.weapon,'daggers')
    assert.equal(saved.marks.length,3)
    assert.deepEqual(await a.finish(id,{...record,arts:10},409),{error:'invalid_attempt'})
    assert.deepEqual(await b.finish(id,record,409),{error:'invalid_attempt'})
    assert.deepEqual((await a.finish(id,Object.fromEntries(Object.entries(record).reverse()))).character,saved)
  })
  await t.test('All three points can move between the four slots while the trial stays standard',async()=>{
    const current=await a.view()
    const equipped=await equip(14)
    assert.deepEqual(equipped,{...current,arts:14,revision:current.revision+1})
    assert.deepEqual(await a.send('arts',{arts:15},400),invalid)
    assert.deepEqual(await a.send('start',{chart:descriptor(trial,14)},400),invalid)
    const rank=await a.start(trial)
    await a.elapse(trial.duration)
    assert.deepEqual(await a.finish(rank,{...play(trial),arts:14},400),{error:'invalid_replay'})
    const {character:promoted}=await a.finish(rank,play(trial))
    assert.equal(promoted.hunter.rank,'F')
    assert.equal(promoted.arts,14)
    const song=await start(hart,14)
    const record=perform(hart,14,[[0,1],[11000,3],[25102,2]])
    await a.elapse(hart.duration)
    await Promise.all([equip(7),a.finish(song,record),a.send('look',{look:'323456'})])
    const after=await a.view()
    assert.equal(after.revision,promoted.revision+3)
    assert.equal(after.arts,7)
    assert.equal(after.look,'323456')
    assert.equal(after.skillPoints,3)
    assert.equal((await a.counts()).length,3)
    // An older client can opt out even though this keeper has a build.
    const plain=await a.start(hart)
    await a.elapse(hart.duration)
    assert.equal((await a.finish(plain,prior)).character.arts,7)
    const cleared=await equip(0)
    assert.equal(Object.hasOwn(cleared,'arts'),false)
    assert.equal(cleared.skillPoints,3)
    await restart()
    assert.deepEqual(await a.view(),cleared)
    assert.deepEqual((await a.finish(song,record)).character,cleared)
    assert.deepEqual(await b.view(),twin)
    assert.deepEqual(await b.send('arts',{arts:1},400),invalid)
  })
  await t.test('Riposte can earn a clear through guards without changing the timing grade',async()=>{
    const earn=await b.start(ray)
    await b.elapse(ray.duration)
    assert.equal((await b.finish(earn,play(ray))).character.skillPoints,1)
    await b.send('arts',{arts:8})
    const build=arts=>{
      const judge=createJudge(hart,{arts})
      let strike=0
      for(const n of hart.notes){
        if(arts&&n.time===hart.phrases[2].start)assert.ok(judge.cast(3,12000))
        const delta=n.defense?0:strike++<40?80:35
        judge.press(n.lane,n.time+delta)
        judge.release(n.lane,(n.end??n.time+38)+delta)
      }
      judge.finish()
      return judge
    }
    const plain=build(0),riposte=build(8)
    assert.equal(plain.stats.score,riposte.stats.score)
    assert.ok(plain.stats.stamina>0&&riposte.stats.stamina===0)
    const baseline=await b.start(hart)
    await b.elapse(hart.duration)
    assert.deepEqual(await b.finish(baseline,riposte.replay(),400),{error:'invalid_replay'})
    const {character:escaped}=await b.finish(baseline,plain.replay())
    assert.equal(escaped.skillPoints,1)
    assert.equal(escaped.enemies.bellhart.clears,0)
    const {attempt}=await b.send('start',{chart:descriptor(hart,8)})
    await b.elapse(hart.duration)
    const {character:clear}=await b.finish(attempt,riposte.replay())
    assert.equal(clear.skillPoints,2)
    assert.equal(clear.enemies.bellhart.clears,1)
    assert.equal(clear.enemies.bellhart.best.score,plain.stats.score)
    assert.equal(clear.arts,8)
  })
})
