import { test } from 'node:test'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import assert from 'node:assert/strict'
import { chart as trial, rehearsal, assessment } from '../game/haven/oar.js'
import { replayJudge } from '../game/haven/timing.js'
import { play, service } from './keeper-fixture.js'

const board = {id:'oar',version:1,keys:4,duration:46000,weapon:'longsword'}
const perfect = {rank:'F',score:1000000,accuracy:1,fullCombo:true}

test('The Knotted Oar promotes only the keeper who passes the fixed trial', {timeout:60000}, async t => {
  const {seat,restart} = await service(t)
  const a = seat(), b = seat()
  const plain = await a.create('Lark')
  const other = await b.create('Lark')
  const pass = play(trial), fail = play(trial,null)

  await t.test('the board does not accept practice parts, seeded arrangements or client marks', async () => {
    for (const changes of [{version:2},{keys:5},{duration:45000},{weapon:'hammer'},{weapon:undefined},
      {seed:0},{algorithmVersion:1},{practice:true},{notes:[]},{passed:true},{rank:'F'}])
      assert.deepEqual(await a.send('start',{chart:{...board,...changes}},400),{error:'invalid_chart'})
    assert.deepEqual(await a.send('look',{look:'100000',hunter:perfect},400),{error:'invalid_request'})
    const attempt = await a.start(trial)
    assert.deepEqual(await a.finish(attempt,pass,409),{error:'too_early'})
    await a.elapse(trial.duration)
    assert.deepEqual(await b.finish(attempt,pass,409),{error:'invalid_attempt'})
    for (const invalid of [play(),play(rehearsal),{...pass,practice:true},{...pass,seed:0},{...pass,keys:5},
      {...pass,chartChecksum:'different'},{...pass,finished:false},{...fail,score:perfect.score},
      {...pass,inputs:[[1,4,1]]},{...pass,windows:{...pass.windows,great:75}}])
      assert.deepEqual(await a.finish(attempt,invalid,400),{error:'invalid_replay'})
    assert.deepEqual(await a.view(),plain)
    assert.deepEqual((await a.finish(attempt,fail)).character,plain)
    assert.deepEqual((await a.finish(attempt,fail)).character,plain)
    assert.deepEqual(await a.finish(attempt,pass,409),{error:'invalid_attempt'})
    assert.deepEqual(await a.counts(),[])
  })

  await t.test('v3 migration keeps the portrait, first clear, receipt and open trial intact', async () => {
    await a.send('look',{look:'115303'})
    const prior = await a.start()
    await a.elapse(60000)
    const {character:signed} = await a.finish(prior,play())
    assert.equal(signed.skillPoints,1)
    assert.equal(Object.hasOwn(signed,'hunter'),false)
    const grants = await a.counts()
    const attempt = await a.start(trial)
    await a.elapse(trial.duration)
    await a.legacy(3)
    await restart()
    assert.deepEqual(await a.view(),signed)
    assert.deepEqual((await a.finish(prior,play())).character,signed)
    assert.deepEqual(await a.counts(),grants)

    // One late head gives a real pass with room for a later improvement.
    const first = play(trial)
    first.inputs[0][0] += 32
    first.inputs.sort((a,b)=>a[0]-b[0])
    const stats = replayJudge(trial,first).stats
    assert.equal(assessment(stats).passed,true)
    assert.ok(stats.accuracy<1)
    const hunter = {rank:'F',score:stats.score,accuracy:stats.accuracy,fullCombo:stats.fullCombo}
    const earned = {...signed,revision:signed.revision+1,hunter}
    await a.failure(true)
    assert.deepEqual(await a.finish(attempt,first,503),{error:'unavailable'})
    await a.failure(false)
    assert.deepEqual(await a.view(),signed)
    const results = await Promise.all(Array.from({length:6},()=>a.finish(attempt,first)))
    for (const response of results) assert.deepEqual(response.character,earned)
    assert.deepEqual(await a.counts(),grants)
    await restart()
    assert.deepEqual(await a.view(),earned)
    assert.deepEqual((await a.finish(attempt,first)).character,earned)

    const retry = await a.start(trial)
    await a.elapse(trial.duration)
    await Promise.all([a.finish(retry,pass),a.finish(retry,pass),a.send('look',{look:'224256'})])
    const best = {...earned,look:'224256',hunter:perfect,revision:earned.revision+2}
    assert.deepEqual(await a.view(),best)
    assert.deepEqual((await a.finish(attempt,first)).character,best)
    for (const record of [fail,first,pass]) {
      const again = await a.start(trial)
      await a.elapse(trial.duration)
      assert.deepEqual((await a.finish(again,record)).character,best)
    }
    assert.deepEqual(await a.counts(),grants)
    assert.deepEqual(await b.view(),other)
  })

  await t.test('a keeper may pass before discovering either creature',async () => {
    const attempt = await b.start(trial)
    await b.elapse(trial.duration)
    const {character} = await b.finish(attempt,pass)
    assert.deepEqual(character,{...other,hunter:perfect,revision:2})
    assert.deepEqual(await b.counts(),[])
    await restart()
    assert.deepEqual(await b.view(),character)
    const enemy = await b.start()
    await b.elapse(60000)
    const {character:cleared} = await b.finish(enemy,play())
    assert.deepEqual(cleared.hunter,perfect)
    assert.equal(cleared.skillPoints,1)
    assert.deepEqual(Object.keys(cleared.enemies),['bellhart'])
  })

  await t.test('a full combo below the cutoff fails while exactly 80 percent earns promotion',async () => {
    const c = seat()
    const initial = await c.create('Dunlin')
    const edge = play(trial,35)
    const below = structuredClone(edge)
    below.inputs[0][0] += 25
    const almost = replayJudge(trial,below).stats
    assert.ok(almost.fullCombo && almost.hp>0 && almost.accuracy<.8)
    const first = await c.start(trial)
    await c.elapse(trial.duration)
    assert.deepEqual((await c.finish(first,below)).character,initial)
    const second = await c.start(trial)
    await c.elapse(trial.duration)
    const {character} = await c.finish(second,edge)
    assert.deepEqual(character.hunter,{rank:'F',score:800000,accuracy:.8,fullCombo:true})
    assert.deepEqual(await c.counts(),[])
  })
})

// Needs npm run haven for the local room sockets. Run the front end in
// its own process to keep the disposable account binding out of this suite.
test('Chrome earns a trial rank and restores it in a clean profile by passkey',
  {skip:process.env.HAVEN_BROWSER_RANK!=='1',timeout:150000},async ()=>{
    await promisify(execFile)(process.execPath,['tools/haven/oarKeeper.js'],{timeout:140000,windowsHide:true})
  })
