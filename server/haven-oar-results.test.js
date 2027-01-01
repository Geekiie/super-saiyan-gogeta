import test from 'node:test'
import assert from 'node:assert/strict'
import { trialReport } from '../game/haven/results.js'
import { chart, rehearsal, assessment } from '../game/haven/oar.js'
import { createJudge } from '../game/haven/timing.js'

// Exercise the same evidence as the results sheet, including release events.
function play(part,offset=0,omit=()=>false) {
  const judge=createJudge(part)
  const inputs=[]
  for (const n of part.notes) {
    if (omit(n)) continue
    inputs.push([n.time+offset,n.lane,'press'],[(n.end??n.time+50)+offset,n.lane,'release'])
  }
  for (const [ms,lane,op] of inputs.sort((a,b)=>a[0]-b[0])) judge[op](lane,ms)
  judge.finish()
  return {chart:part,stats:judge.stats,events:judge.events,
    won:assessment(judge.stats).passed,rehearsal:part.keys===5}
}

test('The passing stamp separates Hunter rank F from grade B at the accuracy threshold',()=>{
  const result=play(chart,35)
  assert.equal(result.stats.accuracy,.8)
  assert.equal(result.stats.grade,'B')
  const report=trialReport(result)
  assert.equal(report.mark,'pass')
  assert.match(report.outcome,/Rank F/)
  assert.match(report.hint,/five-key.*Hunter board/)
  const replay=trialReport({...result,replay:true})
  assert.match(replay.outcome,/Replay/)
  assert.doesNotMatch(replay.outcome+replay.hint,/Rank F|Hunter board/)
})

test('The retry stamp gives coaching on lost health, timing direction and the hardest phrase',()=>{
  const empty=trialReport(play(chart,0,()=>true))
  assert.equal(empty.mark,'retry')
  assert.match(empty.hint,/shield/)
  assert.match(trialReport(play(chart,70)).hint,/behind/)
  assert.match(trialReport(play(chart,-70)).hint,/ahead/)
  const partial=play(chart,35,n=>n.time>=18002&&n.time<21000)
  assert.equal(partial.won,false)
  assert.ok(partial.stats.hp>0)
  const report=trialReport(partial)
  assert.match(report.hint,/The other crew/)
  assert.equal(report.mark,'retry')
  assert.doesNotMatch(report.outcome,/Rank F/)
})

test('Five keys always show the bell and never indicate another promotion',()=>{
  for (const missed of [true,false]) {
    const result=play(rehearsal,0,n=>missed&&n.lane===2)
    for(const replay of [true,false]){
      const report=trialReport({...result,replay})
      assert.equal(report.mark,'bell')
      assert.match(report.outcome,/Bell rehearsal/)
      assert.doesNotMatch(report.outcome,/rank|passed|trial/i)
      if(missed)assert.match(report.hint,/middle lane/)
    }
  }
})
