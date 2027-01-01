import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chart as hart} from '../game/haven/bellhart.js'
import {chart as ray} from '../game/haven/windray.js'
import {chart as trial} from '../game/haven/oar.js'
import {arrange} from '../game/haven/quantum.js'
import {replayJudge} from '../game/haven/timing.js'
import {measure,improve} from '../game/haven/musicianship.js'
import {official,play,service} from './keeper-fixture.js'

const hammer = (score,seed) => arrange(score,{weapon:'hammer',seed})
const expected = (chart,replay) => {
  const {stats,events} = replayJudge(chart,replay)
  return measure(chart,stats,events)
}
async function perform(keeper,chart,replay=play(chart)) {
  const token = await keeper.start(chart)
  await keeper.elapse(chart.duration)
  return (await keeper.finish(token,replay)).character
}

test('Personal profiles keep one server-measured performance per enemy and weapon', {timeout:60000}, async t=>{
  const {seat,restart} = await service(t)
  const a = seat(), b = seat()
  const forged = {marks:[expected(hart,play(hart))]}
  assert.deepEqual(await a.send('create',{name:'Perrin',...forged},400),{error:'invalid_request'})
  const before = await a.create('Perrin')
  const twin = await b.create('Perrin')
  assert.ok(!Object.hasOwn(before,'marks'))

  await t.test('Only verified input events provide evidence, regardless of public display name',async ()=>{
    assert.deepEqual(await a.send('look',{look:'111111',...forged},400),{error:'invalid_request'})
    assert.deepEqual(await a.send('start',{chart:{...official,...forged}},400),{error:'invalid_chart'})
    const token = await a.start(hart)
    await a.elapse(hart.duration)
    const journal = play(hart,0,2)
    assert.deepEqual(await a.send('finish',{attempt:token,replay:journal,...forged},400),{error:'invalid_request'})
    assert.deepEqual(await a.finish(token,{...journal,...forged},400),{error:'invalid_replay'})
    assert.deepEqual(await a.finish(token,play(ray),400),{error:'invalid_replay'})
    assert.deepEqual(await b.finish(token,journal,409),{error:'invalid_attempt'})
    assert.deepEqual(await a.view(),before)
    const saved = (await a.finish(token,journal)).character
    assert.equal(saved.revision,before.revision+1)
    assert.equal(saved.skillPoints,1)
    assert.deepEqual(saved.marks,[expected(hart,journal)])
    assert.ok(saved.marks[0].accuracy<1)
    assert.doesNotMatch(JSON.stringify(saved.marks),/"(?:time|inputs|events|seed|attempt|accountId|name|replay)"/)
    assert.deepEqual(await b.view(),twin)
  })

  await t.test('Upgrade from a v4 account keeps trial, codex, pending attempt and receipts without invented marks',async ()=>{
    const pass = await perform(a,trial)
    assert.equal(pass.hunter?.rank,'F')
    assert.equal(pass.marks.length,1)
    const first = await a.start(hart)
    const record = play(hart)
    await a.elapse(hart.duration)
    const {character} = await a.finish(first,record)
    assert.equal(character.marks[0].score,1000000)
    const {marks,...v4} = character
    const pending = await a.start(ray)
    await a.elapse(ray.duration)
    await a.legacy(4)
    await restart()
    assert.deepEqual(await a.view(),v4)
    assert.deepEqual((await a.finish(first,record)).character,v4)
    const restored = (await a.finish(pending,play(ray))).character
    assert.equal(restored.revision,v4.revision+1)
    assert.equal(restored.skillPoints,2)
    assert.deepEqual(restored.marks,[expected(ray,play(ray))])
    assert.deepEqual(restored.hunter,v4.hunter)
    assert.deepEqual(restored.enemies.bellhart,v4.enemies.bellhart)
    await restart()
    assert.deepEqual(await a.view(),restored)
    assert.deepEqual(await b.view(),twin)
  })

  await t.test('A failed save rolls back marks, codex, points and receipt together',async ()=>{
    const wave = hammer(ray,777)
    const token = await b.start(wave)
    await b.elapse(wave.duration)
    const record = play(wave)
    await b.failure(true)
    assert.deepEqual(await b.finish(token,record,503),{error:'unavailable'})
    await b.failure(false)
    assert.deepEqual(await b.view(),twin)
    assert.deepEqual(await b.counts(),[])
    const writes = await Promise.all(Array.from({length:5},()=>b.finish(token,record)))
    const saved = await b.view()
    for(const {character} of writes)assert.deepEqual(character,saved)
    assert.equal(saved.revision,twin.revision+1)
    assert.equal(saved.skillPoints,1)
    assert.equal(saved.enemies.windray.clears,1)
    assert.deepEqual(saved.marks,[expected(wave,record)])
    assert.deepEqual(await b.finish(token,play(wave,30),409),{error:'invalid_attempt'})
    await restart()
    assert.deepEqual(await b.view(),saved)
    assert.deepEqual((await b.finish(token,record)).character,saved)
  })

  await t.test('A better seed replaces the whole part and a lower score cannot donate individual axes',async ()=>{
    const weak = hammer(hart,1), strong = hammer(hart,0xffffffff)
    const first = await perform(a,weak,play(weak,0,2))
    const better = await perform(a,strong)
    assert.equal(first.marks.length,2)
    assert.deepEqual(better.marks,improve(first.marks,expected(strong,play(strong))))
    assert.ok(first.marks.find(m=>m.song===hart.id).score<better.marks.find(m=>m.song===hart.id).score)
    const lower = await perform(a,weak,play(weak,35))
    assert.deepEqual(lower.marks,better.marks)
    let marks = better.marks
    for(const chart of [hart,hammer(ray,1),arrange(ray,{weapon:'daggers',seed:2}),arrange(hart,{weapon:'daggers',seed:2})]){
      const update = await perform(a,chart)
      marks = improve(marks,expected(chart,play(chart)))
      assert.deepEqual(update.marks,marks)
      assert.equal(update.skillPoints,2)
    }
    assert.equal(marks.length,6)
    assert.equal(new Set(marks.map(m=>m.song+'/'+m.weapon)).size,6)
    const {character:outfit} = await a.send('look',{look:'115303'})
    assert.deepEqual(outfit.marks,marks)
    const retry = await perform(a,trial)
    assert.deepEqual(retry,outfit)
    await restart()
    assert.deepEqual(await a.view(),outfit)
    assert.equal((await b.view()).marks.length,1)
  })
})
