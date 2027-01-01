import test from 'node:test'
import assert from 'node:assert/strict'
import {chart as prelude} from '../game/haven/bellhart.js'
import {createJudge,createPlayback} from '../game/haven/timing.js'
import {lesson,hint} from '../game/haven/tutor.js'

const keys = ['KeyD','KeyF','KeyJ','KeyK']
const play = (judge,note)=>{
  judge.press(note.lane,note.time)
  judge.release(note.lane,note.end ?? note.time+60)
}

test('the beginner arrangement uses real opening attacks on four lanes and leaves the Prelude unchanged',()=>{
  const original = structuredClone(prelude)
  const chart = lesson(prelude)
  assert.equal(chart.practice,true)
  assert.equal(chart.tutorial,true)
  assert.equal(chart.id,prelude.id)
  assert.equal(chart.duration,12000)
  assert.equal(chart.notes.at(-1).time,chart.finalImpact)
  assert.ok(chart.finalImpact>10000 && chart.finalImpact+500<=chart.duration)
  const onset = new Set(prelude.notes.slice(0,17).map(n=>n.time))
  const edges = chart.notes.flatMap(n=>n.end ? [n.time,n.end] : [n.time])
  assert.equal(edges.length,7)
  for (const [i,time] of edges.entries()) {
    assert.ok(onset.has(time))
    assert.ok(time-(edges[i-1]??0)>=950)
  }
  assert.deepEqual([...new Set(chart.notes.map(n=>n.lane))].sort(),[0,1,2,3])
  let cursor = 0
  for (const p of chart.phrases) {
    assert.equal(p.first,cursor)
    assert.equal(p.start,cursor ? chart.notes[cursor].time : 0)
    for (const n of chart.notes.slice(cursor,cursor+p.count)) assert.equal(n.defense,p.defense)
    cursor+=p.count
  }
  assert.equal(cursor,chart.notes.length)
  chart.notes[0].time=0
  chart.phrases[0].name='Changed'
  assert.deepEqual(prelude,original)
  assert.equal(hint(prelude,null,0,keys),'')
  assert.throws(()=>lesson({...prelude,local:true}),/Prelude/)
  assert.throws(()=>lesson({...prelude,keys:7}),/Prelude/)
})

test('tutorial hints identify both hands, attack, hold, release, guard and answer without color cues',()=>{
  const chart = lesson(prelude), judge = createJudge(chart)
  const cue = t=>hint(chart,judge,t,keys)
  const [first,second,hold,left,right,answer] = chart.notes
  assert.match(cue(-2000),/Left hand.*D F.*Right hand.*J K/)
  assert.match(cue(0),/F.*sword.*line/)
  play(judge,first)
  assert.match(cue(first.time+60),/J.*strike.*guard/i)
  play(judge,second)
  assert.match(cue(second.time+60),/Hold F/)
  judge.press(hold.lane,hold.time)
  assert.match(cue(hold.time),/Release F.*tail/)
  assert.match(cue(hold.end-1),/Release F.*tail/)
  judge.release(hold.lane,hold.end)
  assert.match(cue(hold.end),/Guard.*D.*shield/)
  play(judge,left)
  assert.match(cue(left.time+60),/Guard.*K.*HP/)
  play(judge,right)
  assert.match(cue(right.time+60),/D.*strike/)
  play(judge,answer)
  assert.match(cue(answer.time+60),/Full combo/)
  const stats = judge.finish()
  assert.equal(stats.maxCombo,7)
  assert.equal(stats.accuracy,1)
  assert.equal(stats.hp,100)
  assert.equal(stats.stamina,0)
  assert.equal(judge.replay().practice,true)
  assert.throws(()=>createPlayback(prelude,judge.replay()),/Incompatible/)
})

test('misses adapt to actual initiative, damage and recovery on the judgement timeline',()=>{
  const chart = lesson(prelude), judge = createJudge(chart)
  const [a,b,hold,guard,second,last] = chart.notes
  const cue = t=>hint(chart,judge,t,keys)
  judge.advance(a.time+200)
  assert.equal(judge.stats.hp,100)
  assert.equal(judge.defense(1),true)
  assert.match(cue(a.time+200),/Missed strike.*J.*guard/)
  play(judge,b)
  assert.match(cue(b.time+60),/Guard.*Hold F/)
  judge.press(hold.lane,hold.time)
  judge.release(hold.lane,hold.time+180)
  assert.match(cue(hold.time+180),/Released early.*D.*guard/)
  judge.advance(guard.time+200)
  assert.match(cue(guard.time+200),new RegExp('Lost '+judge.events.at(-1).damageTaken+' HP.*K'))
  play(judge,second)
  assert.equal(judge.defense(5),true)
  assert.match(cue(second.time+60),/Guard.*D/)
  judge.advance(last.time+200)
  assert.match(cue(last.time+200),/Missed guard.*HP/)
  // A backdated physical input corrects a timeout. No stale cue remains.
  play(judge,last)
  assert.match(cue(last.time+200),/Lesson complete/)
})

test('training follows remapped keyboard labels, pad prompts and recorded inputs across frame stalls',()=>{
  const chart = lesson(prelude), judge = createJudge(chart)
  const remap = ['ArrowLeft','Numpad5','Digit1','Semicolon']
  const pad = ['LT','LB','RB','RT']
  assert.match(hint(chart,judge,-1,remap),/← N5.*1 ;/)
  assert.match(hint(chart,judge,-1,pad),/LT LB.*RB RT/)
  assert.match(hint(chart,judge,1200,pad),/LB.*sword/)
  for (const n of chart.notes) play(judge,n)
  const record = judge.replay()
  for (const fps of [24,60,144,240]) {
    const replay = createPlayback(chart,record)
    for (let t=-2000;t<chart.duration;t+=1000/fps) {
      if (t>=3000 && t<5850) continue
      replay.advance(t)
      for (const layout of [keys,remap,pad]) {
        const current = hint(chart,replay,t,layout)
        assert.ok(current.length<=42,current)
        assert.doesNotMatch(current,/undefined|\b(blue|red)\b/i)
        if (t>=5850 && t<6200) assert.match(current,/Release/)
      }
    }
    assert.deepEqual(replay.finish(),judge.finish())
  }
})
