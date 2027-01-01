import test from 'node:test'
import assert from 'node:assert/strict'
import {createJudge,createPlayback,replayJudge} from '../game/haven/timing.js'
import {chart} from '../game/haven/bellhart.js'
import {arrangeFive} from '../game/haven/bellhartFive.js'
import {chart as windray} from '../game/haven/windray.js'
import {chart as dredger} from '../game/haven/dredger.js'
import {arrange} from '../game/haven/quantum.js'

const song={keys:4,notes:[{lane:0,time:1000},{lane:1,time:1500,defense:true}]}
// Captured on 2eed559 before relic support. No recalculation of the fixture.
const legacy={version:1,windows:{perfect:22,great:50,good:100},commitMs:700,graceMs:40,
  chartId:null,chartVersion:null,keys:4,staminaRatio:.8,chartChecksum:'b1be5eaa',weapon:null,
  practice:false,seed:null,generatorVersion:null,modifiers:null,time:1625.001,finished:true,
  inputs:[[1000,0,1],[1100,0,0]]}

function tap(j,time,lane=0) {
  const event=j.press(lane,time)
  j.release(lane,time+10)
  return event
}
function prove(part,j) {
  const record=JSON.parse(JSON.stringify(j.replay()))
  const check=replayJudge(part,record,{relic:0})
  assert.equal(check.work,j.work)
  const play=createPlayback(part,record,{relic:0})
  for(let t=0;t<record.time;t+=239.55)play.advance(t)
  play.finish()
  for (const other of [check,play]) {
    assert.deepEqual(other.replay(),record)
    assert.deepEqual(other.stats,j.stats)
    assert.deepEqual(other.events,j.events)
    assert.deepEqual(other.changesMs,j.changesMs)
    assert.deepEqual(other.artsAt(record.time),j.artsAt(record.time))
  }
}
test('Legacy replays stay unarmed, byte for byte, including the original score and health',()=>{
  const read=replayJudge(song,legacy,{relic:3})
  assert.deepEqual(read.stats,{total:2,judged:2,combo:0,maxCombo:1,misses:1,accuracy:.5,score:500000,
    counts:{perfect:1,great:0,good:0,miss:1},early:0,late:0,grade:'F',fullCombo:false,
    hp:86,stamina:10.71,damageDealt:89.29,damageTaken:14,damageAvoided:0})
  for (const options of [{},{relic:0}]) {
    const j=createJudge(song,options)
    j.press(0,1000)
    j.release(0,1100)
    assert.deepEqual(j.finish(),read.stats)
    assert.equal(JSON.stringify(j.replay()),JSON.stringify(legacy))
    assert.deepEqual(j.events,read.events)
    prove(song,j)
  }
})
test('Only relics 1 through 3 may appear on a replay',()=>{
  for (const relic of [0,-1,4,.25,Infinity,NaN,'1',false,null,[],{}]) {
    if (relic!==0)assert.throws(()=>createJudge(song,{relic}),/relic/)
    for(const review of [createPlayback,replayJudge])
      assert.throws(()=>review(song,{...legacy,relic}),/relic/)
  }
})
test('Clapper and Ratchet change guard work and risk, including missed holds and Ghost Note',()=>{
  const guards={keys:4,notes:[
    {lane:0,time:100,defense:true,end:500},
    {lane:1,time:800,defense:true,end:1000},
    {lane:2,time:1300,defense:true,end:1850}
  ]}
  for(const [relic,rate,damage] of [[0,4,14],[1,3,13],[2,4,14],[3,6,15]]) {
    const j=createJudge(guards,{relic,arts:1})
    assert.equal(j.stats.hp,100)
    assert.ok(j.cast(0,0))
    j.press(0,100)
    j.release(0,550)
    j.press(2,1300)
    j.release(2,1550)
    j.finish()
    assert.equal(j.work,(10+8+10)*rate)
    assert.equal(j.staminaTarget,192)
    assert.equal(j.stats.damageAvoided,3*damage)
    assert.equal(j.stats.hp,100-2*damage)
    assert.deepEqual(j.events.map(e=>e.damageTaken),[0,0,damage,0,damage])
    assert.equal(j.events[2].ghost,true)
    assert.equal(j.events[2].weight,2)
    assert.deepEqual(j.changesMs,[2250])
    assert.equal(j.stats.score,466667)
    assert.equal(j.replay().relic,relic||undefined)
    prove(guards,j)
  }
})
test('Sail Needle rewards Perfect strikes only. Overclock adds its normal bonus to each grade',()=>{
  const part={keys:4,notes:[650,700,1000,1300,1600,2000].map((time,i)=>({time,lane:i%2,defense:i===5}))}
  const j=createJudge(part,{relic:2,arts:4})
  assert.ok(j.cast(2,0))
  for(const [i,t] of [650,722,1022.001,1350,1650.001,2000].entries())tap(j,t,i%2)
  j.finish()
  assert.deepEqual(j.events.map(e=>e.bonus??0),[0,15,12,12,7.5,0])
  assert.equal(j.work,2*110+(8+8+5)*8+40+46.5)
  assert.equal(j.stats.score,850000)
  assert.equal(j.stats.maxCombo,6)
  assert.equal(j.artsAt(2000).sp,64)
  prove(part,j)
})
test('Riposte always delivers a normal Perfect strike, including a guard following a missed blue note',()=>{
  const part={keys:4,notes:[100,1200,1500,2500].map(time=>({lane:0,time}))}
  for (const [relic,rate,blue] of [[0,4,100],[1,3,100],[2,4,110],[3,6,100]]) {
    const j=createJudge(part,{arts:8,relic})
    tap(j,1200)
    // A delayed cast lands on the first parry after a missed blue.
    assert.ok(j.cast(3,1200))
    assert.equal(j.work,100)
    assert.equal(j.events[1].bonus,100-10*rate)
    tap(j,1530)
    assert.equal(j.work,100+8*rate)
    tap(j,2500)
    j.finish()
    assert.equal(j.work,100+8*rate+blue)
    assert.equal(j.stats.hp,100)
    assert.deepEqual(j.changesMs,[900.001,2230])
    prove(part,j)
  }
})
test('Five-key Bellhart keeps the same judgements and SP through a delayed cast and a live remount',()=>{
  const part=arrangeFive(chart)
  let original
  for(const relic of [0,1,2,3]) {
    let j=createJudge(part,{relic,arts:12})
    for (const [i,n] of part.notes.entries()) {
      if(i%21===10)continue
      j.press(n.lane,n.time+(i%4===1?35:0))
      j.release(n.lane,n.end??n.time+45)
    }
    assert.ok(j.cast(3,20000))
    j=replayJudge(part,JSON.parse(JSON.stringify(j.replay())))
    assert.ok(j.cast(2,200))
    j.finish()
    original??=j
    for(const k of ['counts','grade','score','accuracy','misses','combo','maxCombo','fullCombo'])
      assert.deepEqual(j.stats[k],original.stats[k])
    assert.equal(j.staminaTarget,original.staminaTarget)
    assert.deepEqual(j.changesMs,original.changesMs)
    assert.deepEqual(j.replay().inputs,original.replay().inputs)
    for(const t of [0,200,20000,40000])assert.equal(j.artsAt(t).sp,original.artsAt(t).sp)
    prove(part,j)
  }
})
test('Every relic allows a perfect clear across the three rescue scores, weapons and available widths',()=>{
  for(const source of [chart,windray,dredger])for(const weapon of ['longsword','daggers','hammer']) {
    for(const seed of [0,1,3457,130271,92513883,4294967295]) {
      const score=arrange(source,{weapon,seed})
      for(const part of source===chart?[score,arrangeFive(score)]:[score]) {
        const edges=part.notes.flatMap(n=>[[n.time,n.lane,1],[n.end??n.time+10,n.lane,0]])
          .sort((a,b)=>a[0]-b[0])
        for(let relic=0;relic<=3;relic++) {
          const j=createJudge(part,{relic})
          for(const [time,lane,down] of edges)down?j.press(lane,time):j.release(lane,time)
          const stats=j.finish()
          assert.equal(stats.score,1000000)
          assert.equal(stats.stamina,0)
          assert.equal(stats.hp,100)
        }
      }
    }
  }
})
