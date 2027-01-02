import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {chart} from '../game/haven/bellhart.js'
import {arrangeFive} from '../game/haven/bellhartFive.js'
import {arrange,analyze} from '../game/haven/quantum.js'
import {chartInfo,createJudge,createPlayback,replayJudge} from '../game/haven/timing.js'

const profiles={
  longsword:{difficulty:'Tollgate',thumb:19,presses:90,holds:6,peak:4,minGap:500,
    digest:'2e7e07f9ec213183425f16ac6d719ab6c8accd7587027ea6b8cbb79967472d07'},
  hammer:{difficulty:'Bellfounder',thumb:25,presses:142,holds:0,peak:6,minGap:250,
    digest:'2a8d0e9ed2a6686340e07f2eca1757bff90f46696db6b2840bef95ae4ba4652c'},
  daggers:{difficulty:'Skimming',thumb:26,presses:141,holds:0,peak:4,minGap:500,
    digest:'d7d6f4e84b3cbb7c9d386341d33815450a0213ba87971992c0c1f2598fb00a1c'}
}
const thumbTimes=part=>part.notes.filter(n=>n.lane===2).map(n=>n.time)
function play(part,arts=0){
  const judge=createJudge(part,{arts})
  if(arts)assert.ok(judge.cast(1,9500))
  for(const {lane,time,end} of part.notes){
    judge.press(lane,time)
    judge.release(lane,end??time+50)
  }
  judge.finish()
  return judge
}

test('Tollgate keeps its own standard identity and plays on the recorded handbell attacks',()=>{
  const before=structuredClone(chart)
  const part=arrangeFive(chart)
  assert.equal(chartInfo(part).chartChecksum,'32b1757d')
  assert.equal(part.keys,5)
  assert.equal(part.seed,undefined)
  assert.equal(part.practice,undefined)
  assert.deepEqual(thumbTimes(part),[1512,3512,5512,7512,9012,13012,17012,19512,22012,30512,
    39012,40762,42762,44762,46762,48762,50762,53262])
  assert.deepEqual(part.notes.filter(n=>n.end&&n.lane===2),[{lane:2,time:30512,end:31512,defense:false}])
  const judge=play(part,2)
  assert.equal(judge.stats.maxCombo,96)
  assert.equal(judge.work,play(chart,2).work)
  const replay=judge.replay()
  const playback=createPlayback(part,replay)
  for(let t=0;t<part.duration;t+=483)playback.advance(t)
  assert.deepEqual(playback.finish(),judge.stats)
  assert.deepEqual(playback.events,judge.events)
  assert.throws(()=>replayJudge(chart,replay),/Incompatible/)
  part.notes[0].lane=4
  part.phrases[0].name='Changed'
  part.tempoMap[0].time=300
  assert.deepEqual(chart,before)
})

for(const [weapon,profile] of Object.entries(profiles)){
  test(weapon+' • all 512 five-key paths preserve the pulse, thumb voice and mirrored phrasing',()=>{
    const bell=thumbTimes(arrangeFive(arrange(chart,{weapon,seed:0})))
    const paths=new Set(),sums=[]
    for(let seed=0;seed<512;seed++){
      const source=arrange(chart,{weapon,seed})
      const part=arrangeFive(source)
      const {notes,phrases}=part
      assert.equal(part.difficulty,profile.difficulty)
      assert.equal(part.seed,seed)
      assert.equal(part.algorithmVersion,1)
      assert.equal(part.practice,true)
      assert.equal(part.keys,5)
      assert.equal(part.weapon,weapon)
      assert.deepEqual(phrases,source.phrases)
      assert.deepEqual(thumbTimes(part),bell)
      sums.push(chartInfo(part).chartChecksum)
      paths.add(notes.map(n=>n.lane).join(''))
      const last=Array(5).fill(-Infinity),doubles=[]
      for(const [i,n] of notes.entries()){
        const original=source.notes[i],prev=notes[i-1]
        assert.equal(n.time,original.time)
        assert.equal(n.end,original.end)
        assert.equal(n.defense,original.defense)
        if(n.time===prev?.time)assert.ok(n.lane>prev.lane)
        if(n.time-last[n.lane]<400)doubles.push(n.time)
        last[n.lane]=n.end??n.time
        // Thumb breaks are neutral. Consecutive eighths on the other
        // four lanes must cross hands, up to the last two-hand chord.
        if(weapon==='daggers' && prev && n.time-prev.time<400 && n.time<part.finalImpact)
          assert.notEqual(Math.sign(prev.lane-2),Math.sign(n.lane-2))
      }
      assert.deepEqual(doubles,weapon==='hammer'?[37012,39262,53512,53512]:[])
      if(weapon==='longsword'){
        const motif=i=>notes.slice(phrases[i].first,phrases[i].first+7).map(n=>n.lane)
        assert.deepEqual(motif(1),motif(2).map(lane=>4-lane))
        assert.deepEqual(motif(1),motif(3))
      }
      const {valid,errors,warnings,metrics:m}=analyze(part)
      assert.ok(valid,errors[0])
      assert.deepEqual(warnings,[])
      assert.equal(m.presses,profile.presses)
      assert.equal(m.holds,profile.holds)
      assert.equal(m.laneLoads[2],profile.thumb)
      assert.equal(m.peakNps,profile.peak)
      assert.ok(m.minGap>=200 && m.minFingerGap>=profile.minGap)
      assert.ok(m.maxChord<=3 && m.maxJack<=2 && m.peakStrain<=1.93)
      assert.ok(m.laneLoads.every(n=>n>=.14*m.judgements && n<=.25*m.judgements))
      assert.equal(Math.abs(m.handLoads[0]-m.handLoads[1]),1)
      const {stats}=play(part)
      assert.equal(stats.combo,m.judgements)
      assert.equal(stats.score,1_000_000)
      assert.equal(stats.hp,100)
      assert.equal(stats.stamina,0)
    }
    assert.equal(paths.size,512)
    assert.equal(createHash('sha256').update(sums.join(' ')).digest('hex'),profile.digest)
    const last=arrangeFive(arrange(chart,{weapon,seed:0xffffffff}))
    assert.equal(last.seed,0xffffffff)
    assert.ok(paths.has(last.notes.map(n=>n.lane).join('')))
    assert.deepEqual(replayJudge(last,play(last).replay()).stats,play(last).stats)
  })
}

test('reject unrelated scores, changed phrase boundaries, broken chords and seeded charts without decisions',()=>{
  for(const change of [{keys:5},{version:3},{local:true},{weapon:'daggers'},{weapon:'constructor'},
    {id:'oar'},{seed:1,algorithmVersion:1,practice:true},{phrases:chart.phrases.slice(1)},
    {notes:chart.notes.map((n,i)=>i===53?{...n,time:n.time+1}:n)},
    {notes:chart.notes.filter((_,i)=>i!==14)}])
    assert.throws(()=>arrangeFive({...chart,...change}),RangeError)
})
