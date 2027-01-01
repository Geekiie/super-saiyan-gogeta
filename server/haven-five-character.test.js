import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chart as hart} from '../game/haven/bellhart.js'
import {arrangeFive} from '../game/haven/bellhartFive.js'
import {chart as trial,rehearsal} from '../game/haven/oar.js'
import {chart as ray} from '../game/haven/windray.js'
import {arrange} from '../game/haven/quantum.js'
import {encounter} from '../game/haven/catalog.js'
import {advance,storyFacts} from '../game/haven/mastery.js'
import {createJudge,replayJudge} from '../game/haven/timing.js'
import {official,play,service} from './keeper-fixture.js'

const five=arrangeFive(hart)
const descriptor={...official,keys:5}
const rankRequired={error:'rank_required'}

async function playThrough(seat,chart,replay=play(chart)){
  const attempt=await seat.start(chart)
  await seat.elapse(chart.duration)
  return (await seat.finish(attempt,replay)).character
}

test('The shared codex preserves the lane count of the best official Bellhart performance',()=>{
  const stats=replayJudge(five,play(five)).stats
  const direct=advance(null,{chart:five,stats})
  const catalog=advance(null,{chart:five,stats},encounter(hart.id,hart.version))
  assert.deepEqual(direct,catalog)
  assert.equal(direct.best.keys,5)
  assert.deepEqual(storyFacts(direct),{freed:true,crossing:true})
  for(const chart of [{...hart,keys:5},{...five,keys:6},{...five,keys:7},{...five,local:true}])
    assert.equal(advance(direct,{chart,stats}),direct)
  for(const flag of ['replay','practice'])
    assert.equal(advance(direct,{chart:five,stats,[flag]:true}),direct)
  const wrong={...ray,keys:5}
  assert.equal(advance(null,{chart:wrong,stats:replayJudge(ray,play(ray)).stats},encounter(ray.id,ray.version)),null)
})

test('The signed fifth lane requires All Hands and shares one first-clear grant with four keys',
  {timeout:60000},async t=>{
    const {seat,restart}=await service(t)
    const a=seat(),b=seat()
    await a.create('Reed')
    await b.create('Reed')
    const record=play(five)
    const before=play(hart,0,1)
    const initial=await a.start()
    await t.test('A rejected fifth lane does not retire a legacy attempt or accept rank from the caller',async()=>{
      assert.deepEqual(await a.send('start',{chart:descriptor},409),rankRequired)
      assert.deepEqual(await a.send('start',{chart:descriptor,hunter:{rank:'F'}},400),{error:'invalid_request'})
      for(const invalid of [{...descriptor,rank:'F'},{...descriptor,keys:6},{...descriptor,keys:'5'},
        {...descriptor,id:ray.id,duration:ray.duration},{...descriptor,id:trial.id,duration:trial.duration}])
        assert.deepEqual(await a.send('start',{chart:invalid},400),{error:'invalid_chart'})
      await a.elapse(hart.duration)
      await a.legacy(5)
      await restart()
      assert.deepEqual(await a.finish(initial,record,400),{error:'invalid_replay'})
      const {character}=await a.finish(initial,before)
      assert.equal(character.skillPoints,1)
      assert.equal(character.marks.length,1)
      assert.equal(character.enemies.bellhart.best.keys,undefined)
      assert.deepEqual(await a.send('start',{chart:descriptor},409),rankRequired)
      const trialAttempt=await a.start(trial)
      await a.elapse(trial.duration)
      assert.deepEqual(await a.finish(trialAttempt,play(rehearsal),400),{error:'invalid_replay'})
      assert.deepEqual((await a.finish(trialAttempt,play(trial,null))).character,character)
      assert.deepEqual(await a.send('start',{chart:descriptor},409),rankRequired)
    })
    await t.test('The fifth lane survives a restart and accepts only its own replay',async()=>{
      const promoted=await playThrough(a,trial)
      assert.equal(promoted.hunter.rank,'F')
      assert.deepEqual(await b.send('start',{chart:descriptor},409),rankRequired)
      const id=await a.start(five)
      assert.deepEqual(await a.finish(id,record,409),{error:'too_early'})
      await a.elapse(five.duration)
      await restart()
      for(const bad of [play(hart),play(rehearsal),{...record,keys:4},{...record,inputs:[[100,5,1]]},
        {...record,inputs:[[100,4,1],[101,4,1]]},{...record,chartChecksum:before.chartChecksum},
        play(arrangeFive(arrange(hart,{seed:1,weapon:'hammer'})))])
        assert.deepEqual(await a.finish(id,bad,400),{error:'invalid_replay'})
      await a.failure(true)
      assert.deepEqual(await a.finish(id,record,503),{error:'unavailable'})
      await a.failure(false)
      assert.deepEqual(await a.view(),promoted)
      const receipts=await Promise.all(Array.from({length:4},()=>a.finish(id,record)))
      const saved=await a.view()
      for(const r of receipts)assert.deepEqual(r.character,saved)
      assert.equal(saved.revision,promoted.revision+1)
      assert.equal(saved.enemies.bellhart.clears,2)
      assert.equal(saved.skillPoints,1)
      assert.deepEqual(saved.enemies.bellhart.best,{weapon:'longsword',keys:5,accuracy:1,score:1000000,fullCombo:true})
      assert.deepEqual(saved.marks,promoted.marks)
      assert.deepEqual((await a.finish(initial,before)).character,saved)
      assert.deepEqual(await a.finish(id,before,409),{error:'invalid_attempt'})
      assert.deepEqual((await a.counts()).map(row=>row.enemy),['bellhart'])
    })
    await t.test('A five-key first clear can earn a point before any four-key enemy performance',async()=>{
      const promoted=await playThrough(b,trial)
      assert.equal(promoted.skillPoints,0)
      const escaped=await playThrough(b,five,play(five,null))
      assert.equal(escaped.skillPoints,0)
      assert.equal(escaped.enemies.bellhart.clears,0)
      assert.equal(escaped.marks,undefined)
      const hammer=arrangeFive(arrange(hart,{weapon:'hammer',seed:0xffffffff}))
      const rescued=await playThrough(b,hammer,play(hammer,0,1))
      assert.equal(rescued.marks,undefined)
      assert.equal(rescued.skillPoints,1)
      assert.equal(rescued.enemies.bellhart.best.keys,5)
      assert.equal(rescued.enemies.bellhart.best.weapon,'hammer')
      assert.equal(rescued.enemies.bellhart.fullComboClear,false)
      const fresh=await playThrough(b,hart)
      assert.equal(fresh.skillPoints,1)
      assert.equal(fresh.enemies.bellhart.clears,2)
      assert.equal(fresh.enemies.bellhart.best.keys,undefined)
      assert.equal(fresh.enemies.bellhart.fullComboClear,true)
      assert.equal(fresh.marks.length,1)
      assert.equal(fresh.marks[0].weapon,'longsword')
      assert.deepEqual((await b.counts()).map(row=>row.enemy),['bellhart'])
    })
    await t.test('Seeded five-key arrangements retain their loadouts without overwriting four-key training marks',async()=>{
      const {character:equipped}=await b.send('arts',{arts:8})
      for(const [seed,weapon] of ['longsword','hammer','daggers'].entries()){
        const base=arrange(hart,{weapon,seed})
        const chart=arrangeFive(base)
        const {attempt}=await b.send('start',{chart:{...descriptor,weapon,seed,algorithmVersion:chart.algorithmVersion,arts:8}})
        const judge=createJudge(chart,{arts:8})
        assert.equal(judge.cast(3,11900),true)
        for(const [ms,lane,down] of play(chart).inputs)down?judge.press(lane,ms):judge.release(lane,ms)
        judge.finish()
        assert.ok(judge.artsAt(chart.duration).bonus>0)
        await b.elapse(chart.duration)
        assert.deepEqual(await b.finish(attempt,play(chart),400),{error:'invalid_replay'})
        const {character}=await b.finish(attempt,judge.replay())
        assert.equal(character.skillPoints,1)
        assert.equal(character.enemies.bellhart.clears,3+seed)
        assert.deepEqual(character.enemies.bellhart.best,equipped.enemies.bellhart.best)
        assert.deepEqual(character.marks,equipped.marks)
      }
      const saved=await b.view()
      await restart()
      assert.deepEqual(await b.view(),saved)
    })
  })
