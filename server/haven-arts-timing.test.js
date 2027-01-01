import test from 'node:test'
import assert from 'node:assert/strict'
import {createJudge,createPlayback,replayJudge} from '../game/haven/timing.js'
import {chart as dredger} from '../game/haven/dredger.js'

const chart=(notes,keys=4)=>({keys,notes:notes.map(([time,lane=0,defense=false,end])=>({time,lane,defense,end}))})
function tap(j,ms,lane=0) {
  const hit=j.press(lane,ms)
  j.release(lane,ms+10)
  return hit
}
const full={arts:15}
function same(j,expected) {
  assert.deepEqual(j.stats,expected.stats)
  assert.deepEqual(j.events,expected.events)
  assert.deepEqual(j.casts,expected.casts)
  assert.deepEqual(j.changesMs,expected.changesMs)
  for (const time of [0,1000,7400,10000,24330,40613,55800,90000,130000])
    assert.deepEqual(j.artsAt(time),expected.artsAt(time))
  assert.deepEqual(j.replay(),expected.replay())
}

test('A standard run keeps its exact original replay fields and scoring events',()=>{
  const song=chart([[50],[90,1,true],[210]])
  const plain=createJudge(song),disabled=createJudge(song,{arts:0}),cold=createJudge(song,{arts:2})
  assert.equal(plain.cast(0,0),false)
  assert.equal(disabled.cast(1,0),false)
  assert.ok(cold.cast(1,0))
  for (const j of [plain,disabled,cold]){
    tap(j,50)
    tap(j,125,1)
    j.finish()
  }
  assert.ok(!('arts' in plain.replay()))
  same(plain,disabled)
  assert.deepEqual(cold.stats,plain.stats)
  assert.deepEqual(cold.events,plain.events)
  assert.equal(cold.work,plain.work)
  assert.equal(cold.replay().arts,2)
  assert.deepEqual(cold.casts,[{slot:1,time:0,until:10000}])
  assert.equal(cold.artsAt(9999.999).active,1)
  assert.equal(cold.artsAt(10000).active,-1)
})

test('SP retains sub-point recharge and honors both cooldown and pool limits at a microsecond boundary',()=>{
  const song=chart([[100000]])
  const j=createJudge(song,full)
  assert.deepEqual(j.artsAt(-200),{sp:100,mask:15,uses:0,ghosts:0,bonus:0,start:0,until:0,active:-1})
  for(const [slot,ms] of [[0,-.001],[-1,0],[4,0],[1.5,0],['0',0],[2,Infinity],[1,'0'],[3,100000]])
    assert.equal(j.cast(slot,ms),false)
  assert.deepEqual(j.replay().inputs,[])
  assert.ok(j.cast(1,.001))
  assert.equal(j.artsAt(0).sp,100)
  assert.equal(j.artsAt(.001).sp,60)
  assert.equal(j.artsAt(500).sp,60)
  assert.equal(j.artsAt(500.001).sp,61)
  assert.equal(j.cast(1,10000),false)
  assert.ok(j.cast(2,10000.21))
  assert.ok(j.cast(3,20000.51))
  assert.equal(j.artsAt(30000).sp,39)
  assert.equal(j.cast(2,30000),false)
  assert.equal(j.artsAt(30000.001).sp,40)
  assert.equal(j.cast(3,30000.509),false)
  assert.ok(j.cast(2,30000.51))
  assert.equal(j.artsAt(30000.51).sp,0)
  const paid=j.replay()
  assert.equal(j.cast(1,50000),false)
  assert.deepEqual(j.replay(),paid)
  assert.ok(j.cast(1,50000.001))
  assert.equal(j.artsAt(50000.001).sp,0)
  assert.equal(j.artsAt(99999).sp,99)
  assert.equal(j.artsAt(100020).sp,100)
  assert.equal(j.artsAt(100020).uses,5)
  assert.deepEqual(j.replay().inputs,[[.001,-2,1],[10000.21,-3,1],[20000.51,-4,1],[30000.51,-3,1],[50000.001,-2,1]])
  j.finish()
  assert.equal(j.cast(0,99000),false)
  same(replayJudge(song,j.replay()),j)
})

test('A late cast can use a spare window without stealing a later cast or changing a completed checkpoint',()=>{
  const song=chart([[70000,0,false,73000],[71000,1]])
  const j=createJudge(song,full),k=createJudge(song,full)
  for(const n of [1,3,2,0])assert.ok(j.cast(n,n*10000))
  for(const n of [0,1,2,3])assert.ok(k.cast(n,n*10000))
  same(j,k)
  for(const t of [11000,16000,40000,49999.999])assert.equal(j.cast(2,t),false)
  same(j,k)
  assert.equal(j.cast(0,73000),false)
  assert.ok(j.cast(0,72999.999))
  const bounded=createJudge({...song,duration:80000,finalImpact:71000},full)
  assert.equal(bounded.cast(2,71000),false)
  assert.ok(bounded.cast(2,70999.999))
  const reserved=createJudge(song,full)
  for(const t of [10000,20000,30000,40000])assert.ok(reserved.cast(3,t))
  const before=reserved.replay()
  assert.equal(reserved.cast(0,0),false)
  assert.deepEqual(reserved.replay(),before)
})

test('Ghost Note shields the first initiative change, preserving misses, HP, combo breaks and release weight',()=>{
  const song=chart([[100],[1100,1,true,1600],[2200],[2600],[3900],[5000],[11500]])
  const j=createJudge(song,{arts:1})
  assert.ok(j.cast(0,0))
  tap(j,100)
  j.advance(1500)
  const miss=j.events.at(-1)
  assert.equal(miss.ghost,true)
  assert.equal(miss.weight,2)
  assert.equal(miss.grade,'miss')
  assert.equal(j.stats.misses,1)
  assert.equal(j.stats.combo,0)
  assert.equal(j.stats.hp,86)
  assert.equal(j.stats.accuracy,1/3)
  assert.deepEqual(j.changesMs,[])
  assert.equal(j.artsAt(1200).active,0)
  assert.deepEqual(j.artsAt(1200.001),{sp:62,mask:1,uses:1,ghosts:1,bonus:0,start:0,until:10000,active:-1})
  assert.equal(j.cast(0,9999.999),false)
  j.advance(2400)
  assert.equal(j.events.at(-1).ghost,undefined)
  assert.deepEqual(j.changesMs,[3000.001])
  assert.equal(j.defense(3),false)
  assert.equal(j.defense(4),true)
  assert.ok(j.cast(0,10000))
  assert.equal(j.artsAt(10000).active,0)
  j.finish()
  assert.equal(j.artsAt(12000).ghosts,2)
  assert.equal(j.stats.fullCombo,false)
  same(replayJudge(song,j.replay()),j)
})

test('A ghost during an existing guard preserves the first parry, including a dropped hold tail',()=>{
  const song=chart([[100],[1300],[1600,1,false,2200],[2700],[3800]])
  const j=createJudge(song,full)
  j.advance(500)
  assert.equal(tap(j,1300).defense,true)
  j.press(1,1600)
  // The second parry scheduled a return. A lost release still costs HP.
  assert.deepEqual(j.changesMs,[900.001,2300])
  assert.ok(j.cast(0,1800))
  assert.equal(j.release(1,1900).ghost,true)
  assert.equal(j.stats.hp,86)
  assert.equal(tap(j,2700).defense,false)
  const during=createJudge(chart([[100],[1300],[1600],[2400],[3500]]),{arts:1})
  tap(during,1300)
  during.cast(0,1450)
  tap(during,2400)
  assert.deepEqual(during.changesMs,[900.001,3100])
  assert.equal(during.defense(4),false)
})

test('Overclock affects strike work on [700ms,10s), Riposte only on perfect guards, neither awards score',()=>{
  const song=chart([[699.999],[700,1],[1000,2,true],[1300],[1500],[9999.999],[10000,1],
    [10100,3,true,11100],[12000,2,true],[16000],[20000,0,true]])
  const j=createJudge(song,full),plain=createJudge(song)
  for(const a of [j,plain]){
    a.cast(2,0)
    tap(a,699.999)
    tap(a,700,1)
    tap(a,1000,2)
    tap(a,1330)
    tap(a,1551)
    tap(a,9999.999)
    tap(a,10000,1)
    a.cast(3,10000)
    a.press(3,10100)
    a.release(3,11100)
    tap(a,12030,2)
    tap(a,16000)
    tap(a,20000)
    a.finish()
  }
  assert.deepEqual(j.events.map(e=>e.bonus??0),[0,15,0,12,7.5,15,0,60,60,0,0,0])
  assert.equal(j.artsAt(9999).bonus,34.5)
  assert.equal(j.artsAt(10000).bonus,49.5)
  assert.equal(j.artsAt(20000).bonus,169.5)
  assert.equal(j.work-plain.work,169.5)
  for(const k of ['score','accuracy','fullCombo','hp','maxCombo','damageAvoided'])assert.equal(j.stats[k],plain.stats[k])
  same(replayJudge(song,j.replay()),j)
})

test('Equally timed casts precede keys or deadlines, and late edges can unspend a ghost',()=>{
  const song=chart([[500,0,true],[1500,1],[2500]])
  const j=createJudge(song,full)
  j.advance(1500)
  assert.ok(j.cast(0,600.001))
  assert.equal(j.events[0].ghost,true)
  tap(j,500)
  assert.equal(j.artsAt(1500).active,0)
  j.advance(1700)
  assert.equal(j.events[1].ghost,true)
  assert.equal(j.artsAt(1700).ghosts,1)
  assert.equal(j.stats.hp,100)
  assert.deepEqual(j.changesMs,[])
  same(replayJudge(song,j.replay()),j)
  const k=createJudge(song,full)
  tap(k,500)
  assert.ok(k.cast(3,500))
  assert.equal(k.events[0].bonus,60)
  assert.deepEqual(k.replay().inputs.slice(0,2),[[500,-4,1],[500,0,1]])
  same(replayJudge(song,k.replay()),k)
})

test('Replay preflight rejects invalid mask, spelling, timing, order, cooldown and SP before playback',()=>{
  const song=chart([[51000]])
  const j=createJudge(song,full)
  j.finish()
  const record=j.replay()
  for (const arts of [-1,16,0.1,'1',Infinity,null,false,{}]){
    assert.throws(()=>createJudge(song,{arts}))
    assert.throws(()=>createPlayback(song,{...record,arts}))
  }
  for (const patch of [
    {arts:0},{arts:2,inputs:[[0,-1,1]]},{arts:undefined,inputs:[[0,-1,1]]},
    ...[[[1,-5,1]],[[0,-1,0]],[[0,-1.5,1]],[[.0001,-1,1]],[[-.001,-1,1]],[[51000,-1,1]],
      [[0,1,1],[0,-1,1]],[[0,-1,1],[9999.999,-4,1]],
      [0,10000,20000,30000,40000].map(t=>[t,-2,1])].map(inputs=>({inputs}))
  ])for(const review of [createPlayback,replayJudge])assert.throws(()=>review(song,{...record,...patch}))
})

test('Dredger replay, playback, live remount and delayed skills stay identical through stalls and rewinds',()=>{
  const edges=dredger.notes.flatMap((n,i)=>i%23===6 ? [] :
    [[n.time,n.lane,1],[n.end??n.time+12,n.lane,0]])
  for (const [i,ms] of [0,10100,23300,33700,51000,71500,91750,112000].entries())
    edges.push([ms,-1-i%4,1])
  edges.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  const feed=(j,[time,lane,value])=>lane<0?assert.ok(j.cast(-1-lane,time)):value?j.press(lane,time):j.release(lane,time)
  const j=createJudge(dredger,full)
  for(const row of edges)feed(j,row)
  j.finish()
  assert.equal(j.casts.length,8)
  const record=JSON.parse(JSON.stringify(j.replay()))
  same(replayJudge(dredger,record),j)
  for(const fps of [30,60,144,240]){
    let next=0,frame=0,live=createJudge(dredger,full),remounted=false
    const playback=createPlayback(dredger,record),late=[]
    for(let ms=-200;ms<dredger.duration;ms+=1000/fps){
      if(++frame%47===0)ms=Math.min(dredger.duration,ms+243)
      playback.advance(ms)
      live.advance(ms)
      while(next<edges.length && edges[next][0]+15<=ms){
        const row=edges[next++]
        if (row[1]<0 && next%2 || next%128===3) late.push(row)
        else feed(live,row)
      }
      if(ms>57000&&!remounted){
        live=replayJudge(dredger,JSON.parse(JSON.stringify(live.replay())))
        remounted=true
      }
    }
    for(const row of late.reverse())feed(live,row)
    for(const actual of [live,playback]){
      actual.finish()
      same(actual,j)
    }
  }
})
