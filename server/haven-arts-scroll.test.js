import test from 'node:test'
import assert from 'node:assert/strict'
import { createScroll,closestGap } from '../game/haven/highway.js'
import { createJudge,createPlayback } from '../game/haven/timing.js'
import { chart } from '../game/haven/dredger.js'
import { arrange } from '../game/haven/quantum.js'

function cast(slot,time=6000){
  return {casts:[{slot,time,until:time+10000}],changesMs:[]}
}
test('Cold Fingers sizes the note cel from the narrowest same-lane gap, including held tails',()=>{
  assert.equal(closestGap([{time:0,lane:1},{time:0,lane:0}]),Infinity)
  assert.equal(closestGap([{time:0,lane:0,end:750},{time:625,lane:1},{time:900,lane:0}]),150)
  assert.equal(closestGap(arrange(chart,{weapon:'hammer',seed:32}).notes),187)
})
test('Defensive notes and their beat marks move at 75%, Overclock at 125%, and all meet the same line',()=>{
  const draw=createScroll(chart.notes)
  for(const [slot,rate] of [[0,1],[1,.75],[2,1.25],[3,1]]){
    const judge=createJudge(chart,{arts:1<<slot})
    assert.ok(judge.cast(slot,6000))
    const map=draw(judge,8200,2220)
    const later=draw(judge,8300,2220)
    assert.equal(map(0),0)
    assert.equal(map(2000),2000*rate)
    assert.equal(map(2000)-later(1900),100*rate)
    assert.equal(draw(judge,16000,2220)(1800),1800)
  }
  assert.equal(draw(undefined,8000,2220)(100),100)
  assert.equal(draw(cast(1),14000,2220)(1500),1500)
  assert.equal(draw(cast(2),6700,2220)(1000),1250)
  assert.equal(draw(cast(2),7200,2220,6000)(1000),1000)
})

test('A red release, red and blue chord and intervening strikes keep one shared order',()=>{
  const draw=createScroll([
    {time:2000,lane:0},
    {time:2200,lane:2,defense:true,end:2800},
    {time:2200,lane:3},
    {time:2500,lane:0},
    {time:2800,lane:1},
    {time:3250,lane:0}
  ])
  const distance=draw(cast(1,0),1000,2220)
  assert.deepEqual([1000,1200,1500,1800,2250].map(distance),[1000,1150,1450,1675,2125])
  const judge=cast(1,0)
  judge.changesMs=[1700]
  const onset=draw(judge,1000,2220)
  assert.equal(onset(2250),distance(2250),'No jump on a forced guard')
  assert.equal(draw(judge,2800,1800)(450),337.5)
  judge.changesMs.push(3500)
  assert.equal(draw(judge,2800,1800)(450),337.5)
})

test('The full visible field moves forward across both transitions, consecutive casts and reactive guard changes',()=>{
  for(const weapon of ['hammer','daggers','longsword']){
    const score=arrange(chart,{weapon,seed:137})
    const draw=createScroll(score.notes)
    for(const approach of [350,2220,3500])for(const first of [1,2]){
      const judge=cast(first)
      judge.casts.push(...cast(3-first,16000).casts)
      judge.changesMs=[7911,8700,15100,18201,20005,26328]
      let previous
      for(let now=5900;now<26050;now+=8){
        const at=draw(judge,now,approach)
        assert.equal(at(0),0)
        const step=approach/12
        for(let i=1;i<=19;i++){
          const d=i*step
          assert.ok(at(d)-at(d-step)>=step*.75-1e-7,'Order compressed below the 75% minimum')
          if(previous)assert.ok(previous(d+8)>at(d),'Note moved upward at '+now)
        }
        previous=at
      }
    }
  }
})

test('Cold Fingers and Overclock read from the journal identically on replay, including a missed defense',()=>{
  const draw=createScroll(chart.notes)
  const live=createJudge(chart,{arts:6})
  const samples=[]
  for(let now=0;now<=21600;now+=75){
    if(now===525)live.cast(1,500)
    if(now===10500)live.cast(2,10500)
    live.advance(now)
    samples.push(draw(live,now,2220))
  }
  const result=live.finish()
  const replay=createPlayback(chart,live.replay())
  const first=replay.advance(-500)
  assert.equal(first.judged,0)
  for(let now=0;now<=21600;now+=75){
    replay.advance(now)
    const plan=samples[now/75],actual=draw(replay,now,2220)
    for(const d of [0,80,300,1400,2450])assert.equal(actual(d),plan(d))
  }
  assert.deepEqual(replay.finish(),result)
})
