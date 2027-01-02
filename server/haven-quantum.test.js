import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {chart,firstEdition} from '../game/haven/bellhart.js'
import {arrange,compileArrangement,analyze,algorithmVersion,weapons} from '../game/haven/quantum.js'
import {createJudge,createPlayback,replayJudge,chartInfo} from '../game/haven/timing.js'

function play(q) {
  const judge=createJudge(q)
  const input=q.notes.flatMap(({time,end,lane})=>[
    [time,lane,'press'],[end??time+45,lane,'release']
  ]).sort(([a],[b])=>a-b)
  for (const [t,lane,action] of input) judge[action](lane,t)
  judge.finish()
  return judge
}

const profile={
  longsword:{presses:90,holds:6,chords:4,maxChord:2,peakNps:4},
  hammer:{presses:142,holds:0,chords:46,maxChord:3,peakNps:6},
  daggers:{presses:141,holds:0,chords:1,maxChord:2,peakNps:4}
}

// Version 1 fixtures recorded from the original practice player. Keep
// editor demo seeds and the entire generated cycle reproducible.
const referenceV1={
  longsword:['282320c0','d24f6ca9','2c45375e','aae3cece','2fb8fc8b',
    'ab949ae0d29cb570ca5341fd062787c79785555a4f30418ccfb86a6acd8ae8ba'],
  hammer:['5dabc133','1bdc1740','3137f723','68d7fa0c','bf116e04',
    '3c332e4c50124a3ea4ac48dbe831c6abbbc6fd68c24a915b15ece1740947f366'],
  daggers:['60a70a47','bb3d7d79','087ae989','442ca19f','92d96190',
    '3e1cc6aff2dd6cab999e272c412aeee27ea9df57220c25eb5ceb4bd3899c6826']
}

const referenceV2={
  longsword:['d91106d8','89d70561','26b0ef26','7f98d596','ca2873d3','41c57f5421f860b42ad8305f026b2af3a92f27a5f8a97dbd83bba3218954fc01'],
  hammer:['e8591feb','39088c88','8ed0ff5b','5b8bf9c4','d5d8cdfc','06119ba3e73f0c5070a3d223335489439dcc8da639f7209d63fa76aac7cc3736'],
  daggers:['58a75517','3be975e9','3531eb79','c6a9a58f','e9e58590','b54b62d43e7b898fee1bb599a76e18cb6969c101aa06c2463076ae87e689e9cf']
}
test('Original duet editions retain their full generator cycle',()=>{
  for(const weapon of weapons){
    const sums=Array.from({length:512},(_,seed)=>chartInfo(arrange(firstEdition,{weapon,seed})).chartChecksum)
    assert.equal(createHash('sha256').update(sums.join(' ')).digest('hex'),referenceV1[weapon][5])
  }
})

// The low nine bits permute all eight motif decisions and both stances.
// Larger seeds fold onto the same paths. Play every possible outcome.
for (const weapon of weapons) test(weapon+' • all 512 phrase paths are distinct and playable',()=>{
  const distinct=new Set(), checksums=[]
  let clock
  for (let seed=0;seed<512;seed++) {
    const q=arrange(chart,{weapon,seed})
    checksums.push(chartInfo(q).chartChecksum)
    assert.equal(q.practice,true)
    assert.equal(q.seed,seed)
    assert.equal(q.weapon,weapon)
    assert.equal(q.algorithmVersion,algorithmVersion)
    assert.equal(q.duration,chart.duration)
    assert.equal(q.finalImpact,chart.finalImpact)
    assert.equal(q.notes.at(-1).time,chart.finalImpact)
    distinct.add(q.notes.map(n=>n.lane).join(''))
    const path=q.notes.map(n=>[n.time,n.end??0,+n.defense].join('/')).join(' ')
    clock??=path
    assert.equal(path,clock,'seed must never shift the music or move enemy attacks')
    const {valid,warnings,metrics:m}=analyze(q)
    assert.ok(valid)
    assert.deepEqual(warnings,[])
    for (const [k,v] of Object.entries(profile[weapon])) assert.equal(m[k],v)
    assert.ok(m.minFingerGap>=(weapon==='hammer'?225:450))
    assert.ok(m.minGap>=200)
    assert.ok(Math.abs(m.handLoads[0]-m.handLoads[1])<=4)
    assert.ok(m.laneLoads.every(n=>n>=.17*m.judgements && n<=.33*m.judgements))
    assert.ok(m.strain.every(p=>p.lanes.every(f=>f<=2.1)))
    let next=0
    for (const [i,p] of q.phrases.entries()) {
      assert.equal(p.start,chart.phrases[i].start)
      assert.equal(p.defense,chart.phrases[i].defense)
      assert.equal(p.first,next)
      next+=p.count
      const until=q.phrases[i+1]?.start??q.duration
      assert.ok(q.notes.slice(p.first,next).every(n=>
        n.time>=p.start && (n.end??n.time)<until && n.defense===p.defense))
    }
    assert.equal(next,q.notes.length)
    assert.equal(q.phrases[1].variant,q.phrases[2].variant)
    assert.equal(q.phrases[1].variant,q.phrases[3].variant)
    const {stats}=play(q)
    assert.equal(stats.combo,m.judgements)
    assert.equal(stats.grade,'SS+')
    assert.equal(stats.hp,100)
    assert.equal(stats.stamina,0)
  }
  assert.equal(distinct.size,512)
  assert.equal(algorithmVersion,1)
  assert.deepEqual([checksums[0],checksums[1],checksums[287],checksums[288],
    chartInfo(arrange(chart,{weapon,seed:0xffffffff})).chartChecksum,
    createHash('sha256').update(checksums.join(' ')).digest('hex')],referenceV2[weapon])
})

test('Longsword mirrors the fiddle response, hammer doubles snare and final hits, daggers alternate in runs',()=>{
  for (const seed of [0,1,2,9,12,4294967295]) {
    const {phrases,notes}=arrange(chart,{weapon:'longsword',seed})
    const lanes=i=>notes.slice(phrases[i].first,phrases[i].first+7).map(n=>n.lane)
    assert.deepEqual(lanes(1),lanes(2).map(n=>3-n))
    assert.deepEqual(lanes(1),lanes(3))
    const hammer=arrange(chart,{weapon:'hammer',seed})
    const last=Array(4).fill(-Infinity), repeated=[]
    for (const n of hammer.notes) {
      if (n.time-last[n.lane]<400) repeated.push(n.time)
      last[n.lane]=n.time
    }
    assert.deepEqual(repeated,[37012,39262,53512,53512])
    const daggers=arrange(chart,{weapon:'daggers',seed})
    for (const [i,n] of daggers.notes.entries()) {
      if (i && n.time<daggers.finalImpact && n.time-daggers.notes[i-1].time<400)
        assert.notEqual(n.lane<2,daggers.notes[i-1].lane<2)
    }
  }
})

test('Practice replay is tied to the generator version, arrangement, configuration and seed',()=>{
  for (const weapon of weapons) {
    const q=arrange(chart,{weapon,seed:0xffffffff})
    const live=play(q)
    const journal=JSON.parse(JSON.stringify(live.replay()))
    assert.equal(journal.seed,q.seed)
    assert.equal(journal.generatorVersion,algorithmVersion)
    assert.equal(journal.weapon,weapon)
    assert.equal(journal.practice,true)
    const rebuilt=arrange(chart,{weapon:journal.weapon,seed:journal.seed})
    const playback=createPlayback(rebuilt,journal)
    for (let t=0;t<q.duration;t+=33) playback.advance(t)
    assert.deepEqual(playback.finish(),live.stats)
    assert.deepEqual(playback.events,live.events)
    assert.deepEqual(replayJudge(rebuilt,journal).stats,live.stats)
    for (const patch of [{practice:false},{seed:1},{generatorVersion:0},{weapon:'other'}])
      assert.throws(()=>createPlayback(rebuilt,{...journal,...patch}),/Incompatible replay/)
    assert.throws(()=>createPlayback(chart,journal),/Incompatible replay/)
  }
})

test('Arrangement generation is deterministic and does not mutate the source chart',()=>{
  const source=structuredClone(chart)
  const q=arrange(source,{seed:8754})
  assert.deepEqual(q,arrange(chart,{seed:8754}))
  q.notes[1].lane=3
  q.phrases[0].first=8
  q.tempoMap[0].bpm=203
  assert.deepEqual(source,chart)
  assert.throws(()=>arrange(q),/original/)
  for (const seed of [-1,1.5,'25',NaN,Infinity,4294967296]) assert.throws(()=>arrange(chart,{seed}),/Seed/)
  for (const weapon of ['bow','constructor','__proto__',null]) assert.throws(()=>arrange(chart,{weapon}),/weapon/)
  for (const patch of [{local:true},{practice:true},{id:'tavern'},{keys:5},{version:3},{phrases:[]},{notes:[]}])
    assert.throws(()=>arrange({...chart,...patch}),/original/)
  const altered=structuredClone(chart)
  altered.notes[0].time=altered.notes[1].time-120
  assert.throws(()=>arrange(altered),/limits/)
  altered.notes[0].time=altered.notes[1].time
  altered.notes[0].lane=altered.notes[1].lane
  assert.throws(()=>arrange(altered),/overlap/)
})

test('Editor validation handles time quantization, holds, odd-key center lanes and sliding density',()=>{
  const c={keys:5,duration:2200,notes:[
    {time:0,lane:0,end:1200},{time:910,lane:1},{time:910,lane:2},
    {time:1050,lane:4},{time:1500,lane:0},{time:1910,lane:3}
  ]}
  const {valid,errors,warnings,metrics:m}=analyze(c)
  assert.ok(valid)
  assert.deepEqual(errors,[])
  assert.deepEqual(warnings,[])
  assert.equal(m.peakNps,5)
  assert.equal(m.minGap,140)
  assert.equal(m.minFingerGap,300)
  assert.equal(m.releases,1)
  assert.equal(m.maxChord,2)
  assert.equal(m.chords,1)
  assert.deepEqual(m.handLoads,[4.5,2.5])
  assert.deepEqual(m.laneLoads,[3,1,1,1,1])
  assert.deepEqual(m.strain.map(s=>s.time),[0,1000])
  assert.ok(m.strain[1].lanes[0]>1)
  for (const bad of [null,{keys:4,notes:[]},{...c,keys:8},{...c,duration:1550},
    {...c,notes:c.notes.toReversed()},...[
      [null],[{time:0,lane:4,end:0}],[{time:1,lane:-1}],[{time:0,lane:5}],
      [{time:1,lane:1.25}],[{time:NaN,lane:2}],[{time:-10,lane:3}],
      [{time:10,lane:0},{time:10.0001,lane:0}],
      [{time:0,lane:1,end:100},{time:100,lane:1}]
    ].map(notes=>({...c,notes}))]) {
    const report=analyze(bad)
    assert.equal(report.valid,false)
    assert.ok(report.errors.length)
  }
  const flagged=analyze({keys:7,notes:[{time:0,lane:0,end:50},{time:55,lane:0}]})
  assert.equal(flagged.valid,true)
  assert.equal(flagged.warnings.length,3)
})

test('Density and strain checkpoints are reproducible on the recording',()=>{
  // Seed zero is a stable reference for future changes to phrasing or strain.
  const reference={
    longsword:[54512,2.75,51262,1.563,24012,0],
    hammer:[52762,4.25,51262,1.895,39262,3],
    daggers:[24512,3.75,51262,1.638,40012,1]
  }
  for (const weapon of weapons) {
    const {metrics:m}=analyze(arrange(chart,{weapon,seed:0}))
    assert.deepEqual([m.peakNpsAt,m.sustainedNps,m.sustainedAt,
      m.peakStrain,m.peakStrainAt,m.peakLane],reference[weapon])
    const peak=m.strain.find(s=>s.time===Math.floor(m.peakStrainAt/1000)*1000)
    assert.equal(peak.peakTimes[m.peakLane],m.peakStrainAt)
    assert.equal(peak.lanes[m.peakLane],m.peakStrain)
    assert.equal(m.strain.reduce((sum,s)=>sum+s.inputs,0),m.judgements)
    assert.equal(m.maxJack,weapon==='hammer'?2:0)
    assert.equal(m.maxChordJack,weapon==='hammer'?2:0)
    assert.equal(m.jackAt,weapon==='hammer'?36762:null)
    assert.equal(m.chordJackAt,weapon==='hammer'?53262:null)
  }
})

test('Tap repetitions restart after rests, hold heads or a change to the repeated pair',()=>{
  const rows=(...patterns)=>patterns.flatMap((mask,i)=>
    Array.from(mask,digit=>({lane:+digit,time:105+i*150})))
  const c={keys:7,notes:rows('01','012','12','12','012','56','','56','56')}
  const {metrics:m,warnings}=analyze(c)
  assert.equal(m.maxJack,5)
  assert.equal(m.jackAt,105)
  assert.equal(m.maxChordJack,4)
  assert.equal(m.chordJackAt,255)
  assert.ok(warnings.some(w=>w.includes('Repeated chord')))
  const changed=analyze({keys:7,notes:rows('01','012','12')}).metrics
  assert.equal(changed.maxJack,3)
  assert.equal(changed.maxChordJack,2)
  const broken=analyze({keys:4,notes:[{time:0,lane:0},{time:140,lane:0,end:240},
    {time:300,lane:0},{time:600.001,lane:0}]}).metrics
  assert.equal(broken.maxJack,0)
  const switches=analyze({keys:4,notes:rows('01','23','01','23','01')})
  assert.equal(switches.metrics.maxJack,0)
  assert.ok(switches.warnings.some(w=>w.includes('10 inputs/s')))
})

test('Sliding density follows microsecond boundaries and hand loads are conserved in 4K–7K',()=>{
  for (const keys of [4,5,6,7]) {
    const notes=Array.from({length:100},(_,i)=>({time:1.111+i*100,lane:i%keys}))
    const m=analyze({keys,notes}).metrics
    assert.equal(m.peakNps,10)
    assert.equal(m.peakNpsAt,1.111)
    assert.equal(m.sustainedNps,10)
    assert.equal(m.sustainedAt,1.111)
    assert.equal(m.handLoads[0]+m.handLoads[1],100)
    notes[10].time-=.001
    assert.equal(analyze({keys,notes}).metrics.peakNps,11)
  }
})

// Synthetic authored drills isolate the compiler from the bundled score.
function exercise(keys=4,count=2) {
  const source={
    id:'lesson',version:1,weapon:'bow',keys,duration:count*2000,
    tempoMap:[{time:0,bpm:120,meter:4,beatLength:500}],
    phrases:Array.from({length:count},(_,i)=>({
      name:'Test '+i,start:i*2000,first:i*4,count:4,defense:!!(i%2),voice:'Strings'
    })),
    notes:Array.from({length:count*4},(_,i)=>({time:500*i,lane:i%keys,defense:!!(i&4)}))
  }
  const end=keys-1
  const recipe={
    id:'lesson',version:1,keys,mirror:true,
    motifs:Array.from({length:count},(_,i)=>i),
    scores:{bow:{patterns:Array.from({length:count},()=>[
      '0[ '+end+'[ 1'+end+'] 0]', '1[ '+(end-1)+'[ 0'+(end-1)+'] 1]'
    ])}}
  }
  return {source,recipe}
}

test('Author recipes support overlapping holds, simultaneous releases and taps on 4K–7K',()=>{
  for (const keys of [4,5,6,7]) {
    const {source,recipe}=exercise(keys)
    recipe.motifs=[0,0]
    recipe.scores.bow.layers=['Fiddle','Horn']
    for (const seed of [0,1,2,3,4,5,402045]) {
      const q=compileArrangement(source,recipe,{seed})
      assert.equal(q.phrases[0].variant,q.phrases[1].variant)
      assert.equal(q.phrases[1].voice,'Horn')
      assert.equal(q.phrases[1].first,3)
      assert.equal(q.notes[0].end,1500)
      assert.equal(q.notes[1].end,q.notes[2].time)
      assert.equal(q.notes[2].defense,false)
      assert.equal(q.notes[3].defense,true)
      assert.equal(q.finalImpact,3500)
      assert.ok(q.finalImpact>q.notes.at(-1).time)
      assert.ok(q.notes.every(n=>n.lane<keys && n.lane>=0))
      assert.equal(play(q).stats.maxCombo,10)
    }
  }
})

test('A long score can couple motifs beyond the first seed word and add authored pickups',()=>{
  const {source,recipe}=exercise(7,25)
  recipe.motifs[24]=recipe.motifs[15]
  recipe.scores.bow.extras={0:[250,750]}
  recipe.scores.bow.patterns[0]='06 2 - 4 1 5'
  const paths=new Set()
  for (let seed=0;seed<128;seed++) {
    const q=compileArrangement(source,recipe,{seed})
    assert.deepEqual(q.notes.slice(0,6).map(n=>n.time),[0,0,250,750,1000,1500])
    assert.equal(q.phrases[24].variant,q.phrases[15].variant)
    paths.add(q.phrases.slice(18,24).map(p=>p.variant).join(''))
    assert.deepEqual(q,compileArrangement(source,recipe,{seed}))
  }
  assert.ok(paths.size>=32)
})

test('Invalid recipes fail before playback even when the malformed branch is unselected',()=>{
  const {source,recipe}=exercise()
  const compile=patch=>compileArrangement(source,{...recipe,...patch})
  for (const patch of [{id:'unknown'},{version:2},{keys:5},{motifs:[0]},{motifs:[0,-1]},
    {motifs:[0,9.5]},{scores:{}},{limits:{minGap:'10'}},{limits:{maxChord:NaN}},
    {limits:{handImbalance:3}},{limits:{maxLaneShar:0}}]) assert.throws(()=>compile(patch))
  const bad=['0 1 2','0 11 2 3','0 31 2 3','0 4 2 3','0 ? 2 3','0 2 0] 1',
    '0[ 2 0 3','0[ 2 3 1','0 ~ ~ 1','02 ~ 3 1','~ 0 2 1','0[ 3[ 0] 3]']
  for (const invalid of bad)
    assert.throws(()=>compile({scores:{bow:{patterns:[['0 2 1 3',invalid],'0 2 1 3']}}}))
  for (const extras of [{0:[-1]},{0:[NaN]},{0:[2000]},{0:'250'}])
    assert.throws(()=>compile({scores:{bow:{...recipe.scores.bow,extras}}}),/inside/)
  assert.throws(()=>compile({limits:{minGap:600}}),/minGap/)
  assert.throws(()=>compile({limits:{handImbalance:0}}),/handImbalance/)
  assert.throws(()=>compile({limits:{maxLaneShare:.1}}),/maxLaneShare/)
  assert.throws(()=>compile({limits:{peakStrain:.9}}),/peakStrain/)
  assert.throws(()=>compile({limits:{peakNps:1}}),/peakNps/)
  const score={patterns:['03 12 03 12','03 12 03 12']}
  assert.throws(()=>compile({scores:{bow:score},limits:{maxChord:1}}),/maxChord/)
  const widened=compile({scores:{bow:{...score,limits:{maxChord:2}}},limits:{maxChord:1}})
  assert.equal(analyze(widened).metrics.maxChord,2)
})
