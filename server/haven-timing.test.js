import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createJudge, createPlayback, replayJudge, defaultRules, chartInfo } from '../game/haven/timing.js'

function chart(notes,keys=4) {
  return {id:'test',version:1,keys,notes:notes.map(([time,lane,end,defense])=>({time,lane,end,defense}))}
}

function tap(judge,time,lane=0) {
  const event=judge.press(lane,time)
  judge.release(lane,time+10)
  return event
}

test('inclusive timing windows have microsecond precision with early and late symmetry',()=>{
  for (const [offset,grade] of [
    [0,'perfect'],[22,'perfect'],[22.001,'great'],[50,'great'],
    [50.001,'good'],[100,'good'],[100.001,'miss']
  ]) for (const sign of [-1,1]) {
    const song=chart([[200.006,0]])
    const judge=createJudge(song)
    tap(judge,200.006+offset*sign)
    judge.finish()
    assert.equal(judge.events.length,1)
    const event=judge.events[0]
    assert.equal(event.grade,grade)
    if (grade!=='miss') assert.equal(event.delta,offset*sign || 0)
    assert.equal(judge.status(0),grade==='miss'?'miss':'hit')
    assert.equal(judge.stats.early,Number(sign<0 && offset>0 && grade!=='miss'))
    assert.equal(judge.stats.late,Number(sign>0 && offset>0 && grade!=='miss'))
  }
})

test('holds require a physical release and suppress repeated keydowns',()=>{
  const song=chart([[0,0,400],[100,1],[200,1],[500,0],[1000,0,1400]])
  const judge=createJudge(song)
  judge.press(0,-10)
  assert.equal(judge.status(0),'held')
  for (let i=1;i<80;i++) judge.press(0,i)
  tap(judge,100,1)
  tap(judge,200,1)
  assert.equal(judge.events.length,3)
  const tail=judge.release(0,400+27.5)
  assert.equal(tail.phase,'release')
  assert.equal(tail.grade,'perfect')
  assert.equal(tail.index,0)
  tap(judge,500)
  judge.press(0,1011)
  judge.advance(1566)
  assert.equal(judge.events.at(-1).phase,'release')
  assert.equal(judge.events.at(-1).reason,'timeout')
  assert.equal(judge.stats.combo,0)
  assert.equal(judge.stats.maxCombo,6)
  assert.equal(judge.stats.judged,7)
  assert.equal(judge.stats.accuracy,6/7)
  assert.equal(judge.stats.score,857143)
  assert.equal(judge.stats.fullCombo,false)
})

test('dropped holds, missing heads, and focus loss never award unplayed tails',()=>{
  const song=chart([[200,0,1200],[300,1,600],[400,2,1800],[500,3,1500]])
  const judge=createJudge(song)
  judge.press(0,200)
  judge.press(1,300)
  judge.release(1,475)
  judge.press(2,400)
  judge.releaseAll(720)
  judge.finish()
  assert.equal(judge.status(0),'miss')
  assert.equal(judge.status(1),'hit')
  assert.equal(judge.status(2),'miss')
  assert.equal(judge.status(3),'miss')
  assert.equal(judge.events.filter(e=>e.reason==='early-release').length,2)
  assert.equal(judge.events.find(e=>e.index===3).weight,2)
  assert.equal(judge.stats.misses,3)
  assert.deepEqual(judge.stats.counts,{perfect:3,great:0,good:1,miss:3})
  assert.equal(judge.stats.accuracy,3.5/8)
  assert.equal(judge.stats.judged,judge.stats.total)
  assert.equal(judge.press(0,2100),null)
})

test('missed attacks defer defense, preserve committed chords and holds, and require two parries',()=>{
  const song=chart([
    [100,0],[600,0,1900],[900,1],[901,2],[901,3],
    [1300,1],[1600,2],[1700,1,null,true],[1800,2]
  ])
  const judge=createJudge(song)
  judge.advance(260)
  assert.equal(judge.stats.hp,100)
  assert.equal(judge.stats.misses,1)
  assert.deepEqual(song.notes.map((_,i)=>judge.defense(i)),
    [false,false,false,true,true,true,true,true,true])
  judge.press(0,600)
  tap(judge,900,1)
  judge.press(2,901)
  judge.press(3,901)
  judge.release(2,920)
  judge.release(3,920)
  assert.deepEqual(song.notes.map((_,i)=>judge.defense(i)),
    [false,false,false,true,true,true,true,true,false])
  const red=tap(judge,1300,1)
  assert.equal(red.defense,true)
  tap(judge,1600,2)
  tap(judge,1700,1)
  tap(judge,1800,2)
  assert.equal(judge.release(0,1900).defense,false)
  assert.equal(judge.finish().damageTaken,0)
  assert.ok(judge.stats.damageAvoided>0)
})

test('red misses cost HP, and the encounter scores all the way through stamina depletion',()=>{
  const song=chart(Array.from({length:20},(_,i)=>[i*1000,i%4,null,i<3]))
  const judge=createJudge(song)
  judge.advance(150)
  assert.ok(judge.stats.hp<100)
  for (let i=1;i<19;i++) tap(judge,i*1000,i%4)
  assert.equal(judge.stats.stamina,0)
  const before=judge.stats.score
  tap(judge,19000,3)
  assert.ok(judge.finish().score>before)
  assert.equal(judge.stats.hp+judge.stats.damageTaken,100)
  assert.equal(judge.stats.grade,'S')
})

test('chart-specific stamina thresholds change enemy defeat, never score or accuracy',()=>{
  const song=chart(Array.from({length:100},(_,i)=>[i*250,i%4]))
  const intro={...song,staminaRatio:.70}
  const standard=createJudge(song), easier=createJudge(intro)
  for (let i=0;i<70;i++) {
    for (const j of [standard,easier]) tap(j,i*250,i%4)
    if (i<69) assert.ok(easier.stats.stamina>0)
  }
  assert.equal(standard.stats.stamina,12.5)
  assert.equal(easier.stats.stamina,0)
  assert.equal(standard.stats.score,easier.stats.score)
  assert.equal(standard.stats.accuracy,easier.stats.accuracy)
  assert.equal(chartInfo(song).staminaRatio,.8)
  assert.equal(easier.replay().staminaRatio,.70)
  assert.notEqual(chartInfo(song).chartChecksum,chartInfo(intro).chartChecksum)
  assert.throws(()=>replayJudge(song,easier.replay()))
  assert.throws(()=>replayJudge(intro,{...easier.replay(),staminaRatio:.8}))
  for (const staminaRatio of [.499,1.1,NaN,'0.8'])
    assert.throws(()=>createJudge({...song,staminaRatio}))
})

test('missing a dense jack does not pull subsequent presses one strike behind',()=>{
  const judge=createJudge(chart([[500,1],[575,1],[650,1],[725,1]]))
  tap(judge,571,1)
  tap(judge,650,1)
  tap(judge,725,1)
  assert.deepEqual(judge.events.map(e=>e.grade),['miss','perfect','perfect','perfect'])
  assert.equal(judge.events[0].reason,'skipped')
})

test('full seven-key chord followed by a simultaneous release and attack in different lanes',()=>{
  const song=chart([...Array.from({length:7},(_,i)=>[400,i,i===3?800:null]),[800,2]],7)
  const captured=[]
  const judge=createJudge(song,{onJudge:e=>captured.push(e)})
  for (let lane=0;lane<7;lane++) judge.press(lane,400)
  judge.release(2,480)
  judge.release(3,800)
  judge.press(2,800)
  assert.equal(judge.finish().grade,'SS+')
  assert.equal(judge.stats.maxCombo,9)
  assert.equal(judge.stats.score,1000000)
  assert.equal(judge.stats.stamina,0)
  assert.equal(judge.stats.fullCombo,true)
  assert.deepEqual(captured,judge.events)
})

test('a frame presented before a timestamped input cannot change its result',()=>{
  const song=chart([[100,0],[600,1],[1300,2],[1800,3],[2050,1]])
  const reference=createJudge(song), late=createJudge(song)
  tap(reference,100)
  tap(reference,616,1)
  tap(reference,1350,2)
  tap(reference,2030,1)
  reference.finish()
  late.advance(1890)
  tap(late,1350,2)
  tap(late,100)
  tap(late,616,1)
  late.advance(4000)
  tap(late,2030,1)
  late.finish()
  assert.deepEqual(late.events,reference.events)
  assert.deepEqual(late.stats,reference.stats)
  assert.deepEqual(late.replay().inputs,reference.replay().inputs)
})

test('lenient releases overlapping the next tap deadline stay chronological after a stall',()=>{
  const song=chart([[0,0,200],[201,0],[210,1],[224,2]])
  const normal=createJudge(song), delayed=createJudge(song)
  for (const judge of [normal,delayed]) {
    judge.press(0,0)
    if (judge===delayed) judge.advance(370)
    judge.release(0,315)
    judge.finish()
    assert.equal(judge.events.find(e=>e.phase==='release').grade,'good')
    const times=judge.events.map(e=>e.time)
    assert.deepEqual(times,[...times].sort((a,b)=>a-b))
  }
  assert.deepEqual(delayed.events,normal.events)
  assert.deepEqual(delayed.stats,normal.stats)
})

test('out-of-order edges spanning multiple checkpoints restore holds, combos and parries',()=>{
  const notes=[], inputs=[]
  for (let i=0;i<420;i++) {
    const time=100+i*150, lane=i%4, end=i%8===0 ? time+435 : null
    notes.push([time,lane,end,i%11===0])
    if (i%29===0) continue
    inputs.push([time,lane,1], [end??time+50,lane,0])
  }
  inputs.sort((a,b)=>a[0]-b[0])
  const song=chart(notes)
  const stable=createJudge(song), delayed=createJudge(song)
  const heldBack=[]
  for (const [i,[time,lane,on]] of inputs.entries()) {
    const action=on?'press':'release'
    stable[action](lane,time)
    if (i%128===4 || i%128===127) heldBack.push([action,lane,time])
    else delayed[action](lane,time)
  }
  delayed.advance(65000)
  for (const [action,lane,time] of heldBack.reverse()) delayed[action](lane,time)
  assert.deepEqual(delayed.finish(),stable.finish())
  assert.deepEqual(delayed.events,stable.events)
  assert.deepEqual(notes.map((_,i)=>delayed.status(i)),notes.map((_,i)=>stable.status(i)))
  assert.deepEqual(notes.map((_,i)=>delayed.defense(i)),notes.map((_,i)=>stable.defense(i)))
})

// Wall-clock delivery intentionally lags the timestamps. Some frames take
// longer than a hit window. There must be no change to canonical judgements.
function simulate(song,input,fps,stalls) {
  const judge=createJudge(song)
  let i=0, frame=0
  for (let t=-500; t<song.duration+800; t+=1000/fps) {
    if (stalls && ++frame%19===0) t+=243
    judge.advance(t)
    while (i<input.length && input[i][0]+15<=t) {
      const [time,lane,press]=input[i++]
      if (press) judge.press(lane,time)
      else judge.release(lane,time)
    }
  }
  assert.equal(i,input.length)
  judge.finish()
  return judge
}

test('4K–7K deterministic inputs and playback at 30, 60, 90, 120, 144, 165 and 240 fps',()=>{
  for (const keys of [4,5,6,7]) {
    const notes=[], inputs=[]
    for (let i=0;i<240;i++) {
      const t=600+i*123.456, lane=i%keys
      const end=i%7===0 ? t+205 : null
      notes.push([t,lane,end,i%14<3])
      if (i%13===0) continue
      const stamp=t+(i*49%185)-93
      inputs.push([stamp,lane,1], [end==null ? stamp+24 : end+(i*17%150)-75,lane,0])
    }
    inputs.sort((a,b)=>a[0]-b[0])
    const song={...chart(notes,keys),duration:32000}
    const judge=simulate(song,inputs,60,false)
    const record=JSON.parse(JSON.stringify(judge.replay()))
    for (const fps of [30,60,90,120,144,165,240]) {
      const live=simulate(song,inputs,fps,true)
      const replay=createPlayback(song,record)
      for (let t=0;t<song.duration;t+=1000/fps) replay.advance(t)
      replay.finish()
      for (const actual of [live,replay]) {
        assert.deepEqual(actual.stats,judge.stats)
        assert.deepEqual(actual.events,judge.events)
      }
    }
    const offline=replayJudge(song,record)
    assert.deepEqual(offline.events,judge.events)
    assert.deepEqual(offline.replay(),record)
  }
})

test('a live patch restores an in-progress hold including its timing options',()=>{
  const song=chart([[100,0,1100],[650,1]])
  const original=createJudge(song,{windows:{perfect:30},commitMs:975})
  original.press(0,126)
  original.advance(430)
  const restored=replayJudge(song,JSON.parse(JSON.stringify(original.replay())))
  assert.equal(restored.status(0),'held')
  for (const j of [original,restored]) {
    tap(j,650,1)
    j.release(0,1132)
    j.finish()
  }
  assert.deepEqual(original.events,restored.events)
  assert.equal(restored.stats.score,1000000)
  assert.equal(restored.replay().commitMs,975)
  assert.equal(defaultRules.windows.perfect,22)
})

test('reject invalid charts and stale or malformed replay data',()=>{
  for (const bad of [chart([]),chart([[12,4]]),chart([[0,0]],8),chart([[0,0]],3),
    chart([[1,1],[0,0]]),chart([[0,0],[0,0]]),chart([[0,0,600],[600,0]]),
    chart([[200,3,100]]),chart([[NaN,2]])]) assert.throws(()=>createJudge(bad))
  const song={...chart([[100,1],[500,2]]),seed:8,algorithmVersion:1,weapon:'daggers',practice:true}
  const judge=createJudge(song)
  assert.throws(()=>judge.press(4,100))
  assert.throws(()=>judge.advance(Infinity))
  tap(judge,100,1)
  judge.finish()
  const record=judge.replay()
  for (const change of [{id:'other'},{keys:5},{seed:9},{algorithmVersion:2},{version:2},
    {practice:false},{weapon:'hammer'},{notes:[{time:101,lane:1},{time:500,lane:2}]}])
    assert.throws(()=>replayJudge({...song,...change},record))
  for (const change of [{version:-1},{time:-100},{windows:{perfect:22}},
    {inputs:[[100,6,1]]},{inputs:[[100,1,1],[20,1,0]]},{inputs:[[200,0,12]]}])
    assert.throws(()=>replayJudge(song,{...record,...change}))
})
