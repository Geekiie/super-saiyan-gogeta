import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chart as hart } from '../game/haven/bellhart.js'
import { chart as ray } from '../game/haven/windray.js'
import { arrange } from '../game/haven/quantum.js'
import { official, play, service } from './keeper-fixture.js'

test('Each keeper earns one point per distinct encounter across catalog changes', {timeout:60000}, async t => {
  const {seat,restart} = await service(t)
  const a = seat(), b = seat()
  await a.create('Finch')
  await b.create('Finch')
  const first = await a.start(hart)
  await a.elapse(hart.finalImpact + 1000)
  const {character:before} = await a.finish(first,play(hart))
  await a.legacy()
  await restart()

  await t.test('an upgraded Bellhart keeper retains prior claims and must play through the Windray finale', async () => {
    delete before.enemies.bellhart.fullComboClear
    assert.deepEqual(await a.view(),before)
    const dormant = await a.start(hart)
    const attempt = await a.start(ray)
    for (const changes of [{id:ray.id},{duration:ray.duration},{id:ray.id,duration:ray.duration,version:0}])
      assert.deepEqual(await a.send('start',{chart:{...official,...changes}},400),{error:'invalid_chart'})
    await a.elapse(hart.finalImpact + 1000)
    assert.deepEqual(await a.finish(dormant,play(hart),409),{error:'invalid_attempt'})
    const missed = play(ray,null)
    assert.deepEqual(await a.finish(attempt,missed,409),{error:'too_early'})
    await a.elapse(ray.finalImpact - hart.finalImpact)
    assert.deepEqual(await a.finish(attempt,play(hart),400),{error:'invalid_replay'})
    assert.deepEqual(await a.finish(attempt,{...missed,chartVersion:2},400),{error:'invalid_replay'})
    assert.deepEqual(await a.finish(attempt,{...missed,chartChecksum:play(hart).chartChecksum},400),{error:'invalid_replay'})
    assert.deepEqual(await a.view(),before)
    await restart()
    const {character} = await a.finish(attempt,missed)
    assert.deepEqual(character.enemies.bellhart,before.enemies.bellhart)
    assert.equal(character.enemies.windray.clears,0)
    assert.equal(character.skillPoints,1)
    assert.deepEqual(await a.counts(),[{enemy:'bellhart',awarded_at:null}])
  })

  await t.test('a Windray rescue commits together with its point and survives retries and edits', async () => {
    const attempt = await a.start(ray), record = play(ray)
    await a.elapse(ray.finalImpact + 1000)
    const prior = await a.view()
    await a.failure(true)
    assert.deepEqual(await a.finish(attempt,record,503),{error:'unavailable'})
    await a.failure(false)
    assert.deepEqual(await a.view(),prior)
    assert.deepEqual(await a.counts(),[{enemy:'bellhart',awarded_at:null}])
    await Promise.all([a.send('look',{look:'212345'}),...Array.from({length:5},()=>a.finish(attempt,record))])
    const keeper = await a.view()
    assert.equal(keeper.revision,prior.revision+2)
    assert.equal(keeper.look,'212345')
    assert.equal(keeper.skillPoints,2)
    assert.deepEqual(keeper.enemies.bellhart,before.enemies.bellhart)
    assert.deepEqual(keeper.enemies.windray,{seen:true,clears:1,fullComboClear:true,mastery:'SS+',
      best:{score:1000000,accuracy:1,fullCombo:true,weapon:'longsword'}})
    assert.deepEqual((await a.counts()).map(row=>row.enemy).sort(),['bellhart','windray'])
    await restart()
    // A late response from the earlier crossing must include the latest
    // keeper revision without unlocking a second copy of either award.
    assert.deepEqual((await a.finish(first,play(hart))).character,keeper)
    assert.deepEqual((await a.finish(attempt,record)).character,keeper)
    assert.deepEqual(await a.finish(attempt,play(hart),409),{error:'invalid_attempt'})
    assert.deepEqual(await a.view(),keeper)
    assert.equal((await b.view()).skillPoints,0)
  })

  await t.test('matching weapon seeds are isolated by encounter in both directions', async () => {
    for (const [i,weapon] of ['hammer','daggers','longsword'].entries()) {
      const options = {weapon,seed:i?0xffffffff:0}
      const east = arrange(ray,options), west = arrange(hart,options)
      const x = await a.start(east), y = await b.start(west)
      await a.elapse(ray.finalImpact+1000)
      await b.elapse(ray.finalImpact+1000)
      const wave = play(east), reeds = play(west)
      assert.deepEqual(await b.finish(x,wave,409),{error:'invalid_attempt'})
      assert.deepEqual(await a.finish(x,reeds,400),{error:'invalid_replay'})
      assert.deepEqual(await b.finish(y,wave,400),{error:'invalid_replay'})
      const {character:one} = await a.finish(x,wave)
      const {character:two} = await b.finish(y,reeds)
      assert.equal(one.skillPoints,2)
      assert.equal(one.enemies.windray.clears,2+i)
      assert.equal(one.enemies.windray.best.weapon,'longsword')
      assert.deepEqual(one.enemies.bellhart,before.enemies.bellhart)
      assert.equal(two.skillPoints,1)
      assert.equal(two.enemies.bellhart.clears,1+i)
      assert.equal(two.enemies.windray,undefined)
    }
  })
})
