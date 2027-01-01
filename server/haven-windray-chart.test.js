import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {chart} from '../game/haven/windray.js'
import {chart as hart} from '../game/haven/bellhart.js'
import {arrange,analyze,weapons} from '../game/haven/quantum.js'
import {createJudge,createPlayback,chartInfo} from '../game/haven/timing.js'
import {validateChart,windray} from '../game/haven/catalog.js'

// A fresh pair of physical edges per note. Interleave other lanes with
// sustained notes exactly as a keyboard would, without judging from a frame.
function perform(q,offset=()=>0) {
  const judge=createJudge(q)
  const edges=q.notes.flatMap(({lane,time,end},i)=>{
    const delta=offset(i)
    return [[time+delta,lane,'press'],[(end??time+50)+delta,lane,'release']]
  })
  edges.sort(([a],[b])=>a-b)
  for(const [t,lane,action] of edges)judge[action](lane,t)
  judge.finish()
  return judge
}

const profiles={
  longsword:{heads:214,holds:6,chords:6,peak:6,gap:365,balance:12,strain:2.01,
    digest:'d7174a220d0fdcf983072fbe88be033d6295cc6d7b700d7e4e76caf0533c0d76'},
  hammer:{heads:280,holds:0,chords:95,peak:8,gap:182,balance:8,strain:2.46,
    digest:'7186af17ab3211ad70bebfe92b156b388ae2d98c91e694c9ab21847bf6d40a37'},
  daggers:{heads:317,holds:0,chords:1,peak:7,gap:364,balance:1,strain:2.26,
    digest:'623584b7d31815df220704a4a4dafffb9740bfe2a42e0860cb1a419655236560'}
}

test('Crosswind follows the recorded pickups, flute sustains and the orchestral stop',()=>{
  assert.equal(validateChart(chart,windray),chart)
  assert.equal(chartInfo(chart).chartChecksum,'b4843899')
  assert.equal(chart.bpm,160)
  assert.equal(chart.beatMs,375)
  assert.equal(chart.offset,0)
  assert.equal(chart.duration,79000)
  assert.equal(chart.notes[0].time,1501)
  assert.deepEqual(chart.notes.slice(-2).map(n=>n.time),[69007,69007])
  assert.deepEqual(chart.phrases.filter(p=>p.defense).map(p=>p.start),[11995,30002,36001,59996])
  const holds=chart.notes.filter(n=>n.end)
  assert.ok(holds.every(n=>n.defense))
  assert.deepEqual(holds.map(n=>[n.time,n.end]),[
    [30002,30748],[32260,32629],[33016,34125],[36756,37129],[38253,38630],[39376,40879]
  ])
  const judged=perform(chart)
  assert.equal(judged.stats.combo,220)
  assert.equal(judged.stats.grade,'SS+')
  assert.equal(judged.stats.stamina,0)
})

for(const weapon of weapons)test('Windray · '+weapon+' · all 512 paths preserve the score and play cleanly',()=>{
  const expected=profiles[weapon]
  const distinct=new Set(),checksums=[]
  let pulse
  for(let seed=0;seed<512;seed++){
    const q=arrange(chart,{weapon,seed})
    assert.equal(validateChart(q,windray),q)
    checksums.push(chartInfo(q).chartChecksum)
    distinct.add(q.notes.map(n=>n.lane).join(''))
    const attacks=q.notes.map(n=>[n.time,n.end??0,+n.defense].join('/')).join(' ')
    pulse??=attacks
    assert.equal(attacks,pulse)
    const {valid,metrics:m,warnings}=analyze(q)
    assert.ok(valid)
    assert.deepEqual(warnings,[])
    assert.equal(m.presses,expected.heads)
    assert.equal(m.holds,expected.holds)
    assert.equal(m.chords,expected.chords)
    assert.equal(m.peakNps,expected.peak)
    assert.ok(m.minFingerGap>=expected.gap)
    assert.ok(Math.abs(m.handLoads[0]-m.handLoads[1])<=expected.balance)
    assert.ok(m.laneLoads.every(n=>n>=.19*m.judgements&&n<=.32*m.judgements))
    assert.ok(m.peakStrain<=expected.strain)
    const {phrases:p}=q
    for(const i of [3,7,9])assert.equal(p[1].variant,p[i].variant)
    assert.equal(p[2].variant,p[8].variant)
    for(const [i,ph] of p.entries())assert.equal(ph.defense,chart.phrases[i].defense)
    if(weapon==='daggers'){
      // Close bursts alternate hands until both strike the final chord.
      for(const [i,n] of q.notes.entries())if(i&&n.time<q.finalImpact&&n.time-q.notes[i-1].time<300)
        assert.notEqual(n.lane<2,q.notes[i-1].lane<2)
    }else if(weapon==='hammer'){
      assert.equal(m.maxJack,2)
      assert.equal(m.maxChordJack,2)
      assert.equal(m.chordJackAt,67870)
      assert.equal(q.notes.filter(n=>n.time===q.finalImpact).length,3)
    }else{
      const lastHold=q.notes.find(n=>n.time===39376)
      const accent=q.notes.find(n=>n.time===39748)
      assert.ok(lastHold.end>accent.time)
      assert.notEqual(lastHold.lane<2,accent.lane<2)
    }
    const {stats}=perform(q)
    assert.equal(stats.combo,m.judgements)
    assert.equal(stats.grade,'SS+')
    assert.equal(stats.hp,100)
    assert.equal(stats.stamina,0)
  }
  assert.equal(distinct.size,512)
  assert.equal(createHash('sha256').update(checksums.join(' ')).digest('hex'),expected.digest)
})

test('Shared Windray accents are independent of the chosen fingerings',()=>{
  const targets=(weapon,seed)=>new Set(perform(arrange(chart,{weapon,seed})).events.map(e=>e.target))
  const intersects=(a,b)=>[...a].filter(t=>b.has(t)).length
  const sword=targets('longsword',0),hammer=targets('hammer',100),daggers=targets('daggers',0xffffffff)
  assert.equal(intersects(sword,hammer),169)
  assert.equal(intersects(sword,daggers),214)
  assert.equal(intersects(hammer,daggers),184)
  assert.ok([sword,hammer,daggers].every(track=>track.has(69007)))
})

test('Variable timing and interrupted rendering give the same Windray replay in every weapon',()=>{
  for(const weapon of weapons){
    const q=arrange(chart,{weapon,seed:0xffffffff})
    const take=perform(q,i=>i%37===0?110:i%19===0?-66:i%5===0?25:-8)
    assert.ok(take.stats.misses>0&&take.stats.accuracy<1)
    const replay=JSON.parse(JSON.stringify(take.replay()))
    assert.throws(()=>createPlayback(hart,replay),/Incompatible replay/)
    assert.throws(()=>createPlayback(arrange(chart,{weapon,seed:7}),replay),/Incompatible replay/)
    for(const fps of [30,60,144,240]){
      const playback=createPlayback(q,replay)
      for(let ms=0;ms<chart.duration;ms+=1000/fps){
        if(ms>38500&&ms<41500)continue
        playback.advance(ms)
      }
      assert.deepEqual(playback.finish(),take.stats)
      assert.deepEqual(playback.events,take.events)
    }
  }
})

test('The Windray recipe only accepts the complete four-key master',()=>{
  for(const patch of [{local:true},{practice:true},{duration:66000},{keys:6},{version:2},
    {notes:chart.notes.slice(1)},{phrases:[]},{finalImpact:69000},{weapon:'daggers'}])
    assert.throws(()=>arrange({...chart,...patch}),/original/)
  assert.throws(()=>arrange(arrange(chart)),/original/)
  assert.throws(()=>arrange(chart,{seed:2**32}),/Seed/)
})
