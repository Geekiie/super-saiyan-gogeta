import test from 'node:test'
import assert from 'node:assert/strict'
import { createJudge, replayJudge } from '../game/haven/timing.js'
import { chart } from '../game/haven/bellhart.js'
import { analyzePerformance, duetSummary, practiceTarget } from '../game/haven/results.js'

test('only verified duet responses disclose partner stats and team outcomes', () => {
  assert.equal(duetSummary(null),null)
  const partner = {score:950000,accuracy:.95,hp:90,stamina:5,fullCombo:true,weapon:'hammer',contribution:.95}
  const personal = {score:1000000,accuracy:1,hp:100,stamina:0,fullCombo:true,weapon:'daggers',contribution:1.25}
  const pending = duetSummary({pending:true,partner,personal})
  assert.equal(pending.partner,undefined)
  assert.match(pending.message,/Waiting/)
  const rejected = duetSummary({verified:false,reason:'Partner left.',victory:true,partner,personal})
  assert.equal(rejected.partner,undefined)
  assert.equal(rejected.message,'Partner left.')
  assert.doesNotMatch(rejected.outcome,/victory/i)
  const clear = duetSummary({verified:true,victory:true,synchronized:32,stamina:0,partner,personal})
  assert.equal(clear.personal,'Daggers')
  assert.equal(clear.ownShare,'125% of target')
  assert.equal(clear.partnerShare,'95% of target')
  assert.match(clear.outcome,/victory/)
  assert.match(clear.message,/32 synchronized hits/)
  assert.match(clear.partner,/Hammer.*950,000.*95.00%.*90 HP.*Full combo/)
  const loss = duetSummary({verified:true,victory:false,synchronized:1,stamina:14.2,partner,personal})
  assert.match(loss.outcome,/defeat/)
  assert.match(loss.message,/1 synchronized hit\s.*14\.2%/)
})

test('phrase retry uses original song time for clipped charts and releases', () => {
  const clip = {
    phrases:[{start:0,name:'A'},{start:900,name:'B'},{start:1200,name:'C'}],
    notes:[{time:950,end:1250,lane:0},{time:1260,lane:1},{time:1500,lane:2}],
    keys:4
  }
  const judge = createJudge(clip)
  judge.press(0,950)
  judge.release(0,990)
  judge.finish()
  const [head,release,miss1,miss2] = judge.events
  assert.equal(practiceTarget(clip,judge.events).name,'C')
  assert.equal(practiceTarget(clip,[head,release]).start,900)
  assert.equal(practiceTarget(clip,[head,release,miss1]).name,'C')
  assert.equal(practiceTarget(clip,[miss2,release]).name,'B')
  assert.equal(practiceTarget(clip,[head]),null)
  assert.equal(practiceTarget({...clip,phrases:undefined},judge.events),null)
  assert.equal(practiceTarget({...clip,tutorial:true},judge.events),null)
})

test('lane accuracy preserves missed hold weight and distinguishes empty lanes', () => {
  const judge = createJudge({keys:7, notes:[
    {time:500,lane:0,end:1300},
    {time:1600,lane:0},
    {time:2000,lane:1,end:2700},
    {time:3000,lane:6}
  ]})
  judge.press(0,1600)
  judge.release(0,1750)
  judge.press(1,1950)
  judge.release(1,2825)
  const stats = judge.finish()
  const report = analyzePerformance(7, judge.events)
  assert.equal(stats.misses,2)
  assert.deepEqual(report.lanes.map(l=>l.accuracy),[1/3,.65,null,null,null,null,0])
  assert.equal(report.lanes.reduce((n,l)=>n+l.weight,0),stats.judged)
  assert.equal(report.lanes.reduce((n,l)=>n+l.points,0)/(10*stats.judged),stats.accuracy)
  assert.equal(report.bins[15],1)
  assert.equal(report.bins.at(-1),1)
  assert.equal(report.bins[25],1)
  assert.equal(report.timed,3)
  assert.equal(report.mean,25)
})

test('histogram excludes missed early releases and timeouts, including an empty run', () => {
  const judge = createJudge({keys:4, notes:[{lane:0,time:200,end:500},{lane:1,time:700}]})
  judge.press(0,210)
  judge.release(0,220)
  judge.finish()
  const report = analyzePerformance(4,judge.events)
  assert.equal(report.mean,10)
  assert.equal(report.late,1)
  assert.equal(report.early,0)
  assert.equal(report.exact,0)
  assert.equal(report.bins.reduce((a,b)=>a+b),1)
  assert.equal(report.lanes[0].accuracy,.5)
  const empty = createJudge(chart)
  empty.finish()
  const noHits = analyzePerformance(chart.keys,empty.events)
  assert.equal(noHits.mean,null)
  assert.equal(noHits.timed,0)
  assert.ok(noHits.bins.every(n=>n===0))
})

test('five millisecond grouping is symmetric with exact hits counted separately', () => {
  const offsets = [-125,-2.5,-.001,0,.001,2.5,125]
  const report = analyzePerformance(4,offsets.map(delta => ({
    lane:1, weight:1, earned:1, grade:'perfect', delta
  })))
  assert.equal(report.early,3)
  assert.equal(report.late,3)
  assert.equal(report.exact,1)
  assert.equal(report.nearEarly,1)
  assert.equal(report.nearLate,1)
  assert.equal(report.mean,0)
  assert.deepEqual(report.bins.slice(24,27),[1,3,1])
  assert.deepEqual(report.bins,[...report.bins].reverse())
})

test('results reproduce the complete Bellhart encounter from a replay', () => {
  const judge = createJudge(chart)
  for (const [i,note] of chart.notes.entries()) {
    if (i%17===0) continue
    judge.press(note.lane,note.time+((i%9)-4)*15)
    judge.release(note.lane,note.end??note.time+90)
  }
  const stats = judge.finish()
  const restored = replayJudge(chart,judge.replay())
  const report = analyzePerformance(chart.keys,judge.events)
  assert.deepEqual(report,analyzePerformance(chart.keys,restored.events))
  assert.equal(report.early,stats.early)
  assert.equal(report.late,stats.late)
  assert.equal(report.timed,judge.events.length-stats.misses)
})
