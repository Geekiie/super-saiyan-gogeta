import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chart as hart} from '../game/haven/bellhart.js'
import {chart as ray} from '../game/haven/windray.js'
import {chart as fish} from '../game/haven/dredger.js'
import {chart as trial} from '../game/haven/oar.js'
import {arrangeFive} from '../game/haven/bellhartFive.js'
import {createJudge} from '../game/haven/timing.js'
import {official,play,service} from './keeper-fixture.js'

const invalid={error:'invalid_relic'}
const forged={error:'invalid_replay'}
const retired={error:'invalid_attempt'}
const descriptor=({id,version,keys,duration,weapon},gear)=>({id,version,keys,duration,weapon,...gear})

async function rescue(seat,chart,record=play(chart)){
  const attempt=await seat.start(chart)
  await seat.elapse(chart.duration)
  return (await seat.finish(attempt,record)).character
}

test('Signed rescue relics require their own first clear and bind to the attempt', {timeout:60000},async t=>{
  const {seat,restart}=await service(t)
  const a=seat(),b=seat()
  const change=async relic=>(await a.send('relic',{relic})).character
  const book=async (arts,relic)=>(await a.send('arts',{arts,relic})).character
  const start=async (chart,gear)=>(await a.send('start',{chart:descriptor(chart,gear)})).attempt
  assert.deepEqual(await a.send('relic',{relic:0},409),{error:'character_required'})
  const first=await a.create('Fenn')
  const other=await b.create('Fenn')
  await t.test('A signed keeper cannot substitute an unrelated point, a sighting or another account',async()=>{
    assert.deepEqual(await a.send('relic',{accountId:b.accountId,relic:0},401),{error:'sign_in'})
    assert.deepEqual(await a.send('relic',{relic:1,clears:1},400),{error:'invalid_request'})
    assert.deepEqual(await a.send('relic',{relic:1,arts:1},400),{error:'invalid_request'})
    assert.deepEqual(await a.send('create',{name:'Fenn',relic:1},400),{error:'invalid_request'})
    for(const relic of [undefined,null,'1',true,[1],{},1.01,-1,1,2,3,4,2**32+1])
      assert.deepEqual(await a.send('relic',{relic},400),invalid)
    assert.deepEqual(await change(0),first)
    const escaped=await rescue(a,ray,play(ray,null))
    assert.equal(escaped.enemies.windray.clears,0)
    const clear=await rescue(a,hart)
    assert.equal(clear.skillPoints,1)
    assert.deepEqual(await a.send('arts',{arts:1,relic:2},400),invalid)
    assert.deepEqual(await a.send('arts',{arts:3,relic:1},400),{error:'invalid_arts'})
    assert.deepEqual(await a.send('relic',{relic:3},400),invalid)
    assert.deepEqual(await a.view(),clear)
    assert.deepEqual(await b.send('relic',{relic:1},400),invalid)
    assert.deepEqual(await b.view(),other)
  })
  await t.test('Schema 6 retains equipped arts, a pending attempt, receipts and prior unlocks',async()=>{
    const before=await book(1)
    const previous=await start(hart,{arts:1})
    const record={...play(hart),arts:1}
    await a.elapse(hart.duration)
    const {character:saved}=await a.finish(previous,record)
    assert.equal(saved.arts,1)
    assert.deepEqual(saved.marks,before.marks)
    const pending=await start(ray,{arts:1})
    await a.elapse(ray.duration)
    await a.legacy(6)
    await restart()
    assert.deepEqual(await a.view(),saved)
    assert.deepEqual((await a.finish(previous,record)).character,saved)
    // Arts-only [1] and relic-only [1] must not share a receipt.
    assert.deepEqual(await a.finish(previous,{...play(hart),relic:1},409),retired)
    const writes=await Promise.all(Array.from({length:5},()=>change(1)))
    for(const character of writes)assert.deepEqual(character,{...saved,relic:1,revision:saved.revision+1})
    assert.deepEqual(await a.finish(pending,{...play(ray),arts:1,relic:1},400),forged)
    const {character:after}=await a.finish(pending,{...play(ray),arts:1})
    assert.equal(after.relic,1)
    assert.equal(after.skillPoints,2)
    const switched=await book(9,2)
    assert.deepEqual(switched,{...after,arts:9,relic:2,revision:after.revision+1})
    assert.deepEqual(await book(9,2),switched)
    assert.deepEqual(await book(8),{...switched,arts:8,revision:switched.revision+1})
  })
  await t.test('A different loadout cannot replace a sealed one, including after a restart',async()=>{
    const gear={relic:2,arts:8}
    const attempt=await start(fish,gear)
    const moved=await book(1,1)
    const record={...play(fish),...gear,inputs:[[0,-4,1],...play(fish).inputs]}
    await a.elapse(fish.duration)
    await restart()
    assert.deepEqual(await a.view(),moved)
    for(const relic of [0,null,2,'1',-1,1.1,3,4,false]){
      assert.deepEqual(await a.send('start',{chart:{...official,relic}},400),invalid)
      if(relic!==2)assert.deepEqual(await a.finish(attempt,{...record,relic},400),forged)
    }
    for(const bad of [{relic:undefined},{relic:1},{arts:1}])
      assert.deepEqual(await a.finish(attempt,{...record,...bad},400),forged)
    assert.deepEqual(await b.finish(attempt,record,409),retired)
    await a.failure(true)
    assert.deepEqual(await a.finish(attempt,record,503),{error:'unavailable'})
    await a.failure(false)
    assert.deepEqual(await a.view(),moved)
    assert.deepEqual(await a.send('relic',{relic:3},400),invalid)
    const writes=await Promise.all(Array.from({length:3},()=>a.finish(attempt,record)))
    const saved=await a.view()
    for(const response of writes)assert.deepEqual(response.character,saved)
    assert.equal(saved.revision,moved.revision+1)
    assert.equal(saved.arts,1)
    assert.equal(saved.relic,1)
    assert.equal(saved.skillPoints,3)
    assert.equal(saved.enemies.dredger.clears,1)
    assert.deepEqual(await a.finish(attempt,{...record,relic:1},409),retired)
    assert.equal((await change(3)).arts,1)
  })
  await t.test('The rank trial excludes all relics, and five-key play accepts the same equipment',async()=>{
    assert.deepEqual(await a.send('start',{chart:descriptor(trial,{relic:3})},400),invalid)
    const trialId=await a.start(trial)
    await a.elapse(trial.duration)
    assert.deepEqual(await a.finish(trialId,{...play(trial),relic:3},400),forged)
    const {character:promoted}=await a.finish(trialId,play(trial))
    assert.equal(promoted.hunter.rank,'F')
    assert.equal(promoted.relic,3)
    const five=arrangeFive(hart)
    const token=await start(five,{relic:3})
    await a.elapse(five.duration)
    const {character:saved}=await a.finish(token,{...play(five),relic:3})
    assert.equal(saved.enemies.bellhart.clears,promoted.enemies.bellhart.clears+1)
    assert.equal(saved.skillPoints,3)
    const cleared=await book(0,0)
    assert.equal(Object.hasOwn(cleared,'arts'),false)
    assert.equal(Object.hasOwn(cleared,'relic'),false)
    assert.deepEqual(await change(0),cleared)
    await restart()
    assert.deepEqual(await a.view(),cleared)
  })
  await t.test('Only the ratchet turns these guards into a Bellhart rescue, with identical score',async()=>{
    await rescue(b,fish)
    await b.send('relic',{relic:3})
    const build=relic=>{
      const judge=createJudge(hart,{relic})
      let strikes=0
      for(const n of hart.notes){
        const delta=n.defense?0:strikes++<40?80:35
        judge.press(n.lane,n.time+delta)
        judge.release(n.lane,(n.end??n.time+38)+delta)
      }
      judge.finish()
      return judge
    }
    const plain=build(0),ratchet=build(3)
    assert.equal(plain.stats.score,ratchet.stats.score)
    assert.ok(plain.stats.stamina>0 && ratchet.stats.stamina===0)
    const escaped=await rescue(b,hart,plain.replay())
    assert.equal(escaped.enemies.bellhart.clears,0)
    assert.equal(escaped.relic,3)
    assert.deepEqual(await b.send('relic',{relic:1},400),invalid)
    const {attempt}=await b.send('start',{chart:{...official,relic:3}})
    await b.elapse(hart.duration)
    assert.deepEqual(await b.finish(attempt,plain.replay(),400),forged)
    const {character}=await b.finish(attempt,ratchet.replay())
    assert.equal(character.enemies.bellhart.clears,1)
    assert.equal(character.enemies.bellhart.best.score,plain.stats.score)
    assert.equal(character.skillPoints,2)
    assert.equal((await b.send('relic',{relic:1})).character.relic,1)
    assert.deepEqual(await b.send('relic',{relic:2},400),invalid)
  })
})
