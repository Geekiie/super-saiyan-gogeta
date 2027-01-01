import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chart as hart} from '../game/haven/bellhart.js'
import {chart as ray} from '../game/haven/windray.js'
import {chart as fish} from '../game/haven/dredger.js'
import {arrange} from '../game/haven/quantum.js'
import {storyFacts} from '../game/haven/mastery.js'
import {play,service} from './keeper-fixture.js'

test('The Dredger adds one third permanent point across all weapon arrangements and restarts',
  {timeout:60000},async t=>{
    const {seat,restart}=await service(t)
    const keeper=seat(),twin=seat()
    await keeper.create('Reed')
    const other=await twin.create('Reed')
    const hammer=chart=>arrange(chart,{weapon:'hammer',seed:0xffffffff})
    const knives=chart=>arrange(chart,{weapon:'daggers',seed:0})
    async function perform(chart,record=play(chart)) {
      const token=await keeper.start(chart)
      await keeper.elapse(chart.finalImpact+1000)
      return (await keeper.finish(token,record)).character
    }
    for(const song of [hart,ray])for(const score of [song,hammer(song),knives(song)])await perform(score)
    const before=await keeper.view()
    assert.equal(before.skillPoints,2)
    assert.equal(before.marks.length,6)

    // The Windray clock used to cover every encounter. The final minute
    // of this score is compulsory even if the player misses every note.
    const first=await keeper.start(fish)
    await keeper.elapse(ray.duration)
    const lost=play(fish,null)
    assert.deepEqual(await keeper.finish(first,lost,409),{error:'too_early'})
    await keeper.elapse(fish.finalImpact-ray.duration+1000)
    const {character:attempted}=await keeper.finish(first,lost)
    assert.equal(attempted.enemies.dredger.clears,0)
    assert.equal(attempted.skillPoints,2)
    assert.deepEqual(storyFacts(attempted.enemies.dredger),{freed:false,crossing:false})

    const part=knives(fish)
    const token=await keeper.start(part)
    await keeper.elapse(fish.finalImpact+1000)
    await restart()
    const saved=play(part,0,1)
    assert.ok(saved.inputs.length>1024)
    for(const wrong of [fish,hammer(fish),knives(ray),arrange(fish,{weapon:'daggers',seed:1})])
      assert.deepEqual(await keeper.finish(token,play(wrong),400),{error:'invalid_replay'})
    assert.deepEqual(await twin.finish(token,saved,409),{error:'invalid_attempt'})
    assert.deepEqual(await keeper.view(),attempted)

    const replies=await Promise.all(Array.from({length:4},()=>keeper.finish(token,saved)))
    const granted=await keeper.view()
    for(const response of replies)assert.deepEqual(response.character,granted)
    assert.equal(granted.revision,attempted.revision+1)
    assert.equal(granted.skillPoints,3)
    assert.equal(granted.enemies.dredger.clears,1)
    assert.deepEqual(storyFacts(granted.enemies.dredger),{freed:true,crossing:false})

    const clean=await perform(hammer(fish))
    assert.deepEqual(storyFacts(clean.enemies.dredger),{freed:true,crossing:true})
    const final=await perform(fish)
    assert.equal(final.enemies.dredger.clears,3)
    assert.equal(final.skillPoints,3)
    assert.equal(final.marks.length,9)
    assert.equal(new Set(final.marks.map(m=>m.song+'/'+m.weapon)).size,9)
    assert.deepEqual(final.marks.filter(m=>m.song!==fish.id),before.marks)
    assert.deepEqual(final.enemies.bellhart,before.enemies.bellhart)
    assert.deepEqual(final.enemies.windray,before.enemies.windray)
    await restart()
    assert.deepEqual(await keeper.view(),final)
    assert.deepEqual((await keeper.finish(token,saved)).character,final)
    assert.deepEqual((await keeper.counts()).map(r=>r.enemy).sort(),['bellhart','dredger','windray'])
    assert.deepEqual(await twin.view(),other)
  })
