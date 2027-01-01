import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {chart} from '../game/haven/dredger.js'
import {arrange,analyze,weapons} from '../game/haven/quantum.js'
import {createJudge,createPlayback,chartInfo} from '../game/haven/timing.js'
import {validateChart,dredger} from '../game/haven/catalog.js'

const profiles={
  longsword:{name:'Undertow',presses:408,holds:14,chords:25,peak:7,gap:414,balance:16,
    digest:'56e5fbc75727794d416ce96ee3e9a074a127a9857ea7342b4208920adf7d28e9'},
  hammer:{name:'Pile Driver',presses:529,holds:0,chords:173,peak:11,gap:187,balance:13,
    digest:'b8cbd7f8d2c9cf8b7fea4675df89dcf23a4b4e78c93a9dea5ed843474fdb05ef'},
  daggers:{name:'Riptide',presses:535,holds:1,chords:1,peak:10,gap:307,balance:2,
    digest:'a241f005fe7afde7cba4c464b929792f4655ad650e8b45631f3ca29c7ff20e05'}
}

// Feed physical key edges in time order. A chord may sustain one lane
// through a second attack on another, especially in the horn reprise.
function play(score,offset=()=>0){
  const judge=createJudge(score)
  const edges=score.notes.flatMap(({lane,time,end},i)=>{
    const delta=offset(i)
    return [[time+delta,lane,'press'],[(end??time+45)+delta,lane,'release']]
  })
  for(const [time,lane,action] of edges.sort(([a],[b])=>a-b))judge[action](lane,time)
  judge.finish()
  return judge
}

test('Undertow follows the solo, the held breath and the final orchestral stop',()=>{
  assert.equal(validateChart(chart,dredger),chart)
  assert.equal(chartInfo(chart).chartChecksum,'a3103deb')
  assert.equal(chart.bpm,144)
  assert.equal(chart.beatMs,60000/144)
  assert.equal(chart.notes[0].time,1675)
  assert.deepEqual(chart.phrases.filter(p=>p.defense).map(p=>p.start),[6675,26668,40001,53344,60025,80018,100001])
  assert.deepEqual(chart.notes.filter(n=>n.end).map(n=>[n.time,n.end]),[
    [48410,49505],[50070,50805],[52580,52910],[53840,54905],[56695,57585],[59245,59875],
    [63500,66315],[68375,69110],[70035,70770],[73475,74630],[76690,77575],[80035,80875],
    [89998,91234],[110000,110800]
  ])
  const take=play(chart)
  assert.equal(take.stats.combo,422)
  assert.equal(take.stats.grade,'SS+')
  assert.equal(take.stats.stamina,0)
  assert.equal(take.events.at(-1).target,119999)
  assert.equal(chart.duration-chart.finalImpact,9001)
})

for(const weapon of weapons)test('Dredger · '+weapon+' · all 512 paths keep the rhythm, stance and finger limits',()=>{
  const expected=profiles[weapon],paths=new Set(),checksums=[]
  let pulse
  for(let seed=0;seed<512;seed++){
    const score=arrange(chart,{weapon,seed})
    assert.equal(validateChart(score,dredger),score)
    assert.equal(score.difficulty,expected.name)
    checksums.push(chartInfo(score).chartChecksum)
    paths.add(score.notes.map(n=>n.lane).join(''))
    const {valid,warnings,metrics:m}=analyze(score)
    assert.ok(valid)
    assert.deepEqual(warnings,[])
    assert.equal(m.presses,expected.presses)
    assert.equal(m.holds,expected.holds)
    assert.equal(m.chords,expected.chords)
    assert.equal(m.peakNps,expected.peak)
    assert.ok(m.minFingerGap>=expected.gap)
    assert.ok(Math.abs(m.handLoads[0]-m.handLoads[1])<=expected.balance)
    const p=score.phrases
    for(const [i,phrase] of p.entries())assert.equal(phrase.defense,chart.phrases[i].defense)
    assert.equal(p[14].variant,p[16].variant)
    assert.equal(p[15].variant,p[17].variant)
    // Reflection changes which member of a chord sustains. Compare
    // attacks and releases separately so either order remains legal.
    const releases=[]
    for(const [i,n] of score.notes.entries()){
      if(n.end)releases.push(n.end)
      if(!i)continue
      const last=score.notes[i-1]
      if(last.time===n.time)assert.ok(last.lane<n.lane)
      if(weapon==='daggers'&&n.time<score.finalImpact&&n.time-last.time<300)
        assert.notEqual(n.lane<2,last.lane<2)
    }
    const clock=score.notes.map(n=>n.time).join(',')+'|'+releases.join(',')
    pulse??=clock
    assert.equal(clock,pulse)
    assert.equal(m.maxJack,weapon==='hammer'?2:0)
    assert.equal(m.maxChordJack,weapon==='hammer'?2:0)
    assert.equal(m.maxChord,weapon==='hammer'?3:2)
    const {stats}=play(score)
    assert.equal(stats.combo,m.judgements)
    assert.equal(stats.grade,'SS+')
    assert.equal(stats.hp,100)
    assert.equal(stats.stamina,0)
  }
  assert.equal(paths.size,512)
  assert.equal(createHash('sha256').update(checksums.join(' ')).digest('hex'),expected.digest)
})

test('The three Dredger parts meet at the pause, pickups and last chord',()=>{
  const pulse=(weapon,seed)=>new Set(play(arrange(chart,{weapon,seed})).events.map(e=>e.target))
  const common=(a,b)=>[...a].filter(time=>b.has(time)).length
  const sword=pulse('longsword',0),hammer=pulse('hammer',71),daggers=pulse('daggers',0xffffffff)
  assert.equal(common(sword,hammer),338)
  assert.equal(common(sword,daggers),397)
  assert.equal(common(hammer,daggers),350)
  for(const clock of [sword,hammer,daggers]){
    assert.deepEqual([...clock].filter(time=>time>=60025&&time<66684),[63500,66315])
    assert.equal([...clock].at(-1),119999)
  }
})

test('Dredger replays survive render stalls over a long hold and the fastest string run',()=>{
  for(const weapon of weapons){
    const score=arrange(chart,{weapon,seed:0xffffffff})
    const take=play(score,i=>i%29===0?117:i%17===0?-58:i%5===0?29:-12)
    assert.ok(take.stats.misses>0&&take.stats.accuracy<1)
    const record=JSON.parse(JSON.stringify(take.replay()))
    assert.throws(()=>createPlayback(chart,record),/Incompatible replay/)
    assert.throws(()=>createPlayback(arrange(chart,{weapon,seed:7}),record),/Incompatible replay/)
    for(const fps of [30,60,144,240]){
      const replay=createPlayback(score,record)
      for(let t=0;t<chart.duration;t+=1000/fps){
        if((t>63000&&t<67000)||(t>101000&&t<104000))continue
        replay.advance(t)
      }
      assert.deepEqual(replay.finish(),take.stats)
      assert.deepEqual(replay.events,take.events)
    }
  }
})

test('Dredger practice accepts only the complete master',()=>{
  for(const patch of [{local:true},{practice:true},{duration:120000},{keys:7},{version:2},
    {notes:chart.notes.slice(1)},{phrases:[]},{finalImpact:120000},{weapon:'hammer'}])
    assert.throws(()=>arrange({...chart,...patch}),/original/)
  assert.throws(()=>arrange(arrange(chart)),/original/)
  assert.throws(()=>arrange(chart,{seed:2**32}),/Seed/)
})
