import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chart as hart} from '../game/haven/bellhart.js'
import {chart as ray} from '../game/haven/windray.js'
import {chart as trial} from '../game/haven/oar.js'
import {arrange,weapons} from '../game/haven/quantum.js'
import {createJudge,replayJudge} from '../game/haven/timing.js'
import {measure,improve,sections} from '../game/haven/musicianship.js'

// Play from physical input edges. Even a completely missed song must travel
// through the same replay path as a real keeper submission.
function performance(chart,offset=()=>0,release=n=>n.end??n.time+27){
  const judge=createJudge(chart)
  const edges=chart.notes.flatMap((n,i)=>{
    const shift=offset(n,i)
    if(shift===null)return []
    return [[n.time+shift,n.lane,'press'],[release(n)+shift,n.lane,'release']]
  })
  for(const [at,lane,action] of edges.sort((a,b)=>a[0]-b[0]))judge[action](lane,at)
  judge.finish()
  return replayJudge(chart,judge.replay())
}
function mark(chart,offset,release){
  const {stats,events}=performance(chart,offset,release)
  const m=measure(chart,stats,events)
  assert.ok(m,chart.id+' '+chart.weapon)
  return m
}

test('Training follows tap timing at fixed chart strain, including failures and missing techniques',()=>{
  for(const original of [hart,ray])for(const weapon of weapons){
    const chart=arrange(original,{weapon,seed:23})
    const runs=[0,35,70,null].map(ms=>mark(chart,()=>ms))
    assert.deepEqual(runs.map(r=>r.accuracy),[1,.8,.5,0])
    assert.deepEqual(runs.map(r=>r.fullCombo),[true,true,true,false])
    for(const [i,axis] of runs[0].axes.entries()){
      if((i===6 && weapon==='daggers') || (i===7 && weapon!=='longsword')){
        for(const run of runs)assert.equal(run.axes[i],null)
        continue
      }
      assert.ok(axis.samples>=3)
      const [great,good,miss]=runs.slice(1).map(m=>m.axes[i])
      assert.ok(axis.value>great.value && great.value>good.value && good.value>miss.value)
      assert.deepEqual(miss,{value:0,samples:axis.samples})
    }
  }
})

test('At equal timing, speed and sustained density reflect the chart and coordination reflects the fingering',()=>{
  for(const weapon of weapons){
    const [first,second]=[hart,ray].map(c=>mark(arrange(c,{weapon})).axes)
    assert.equal(first[1].value,100)
    assert.equal(second[1].value,100)
    assert.ok(first[0].value<second[0].value)
    assert.ok(first[2].value<second[2].value)
  }
  for(const chart of [hart,ray]){
    const [sword,hammer,daggers]=weapons.map(weapon=>mark(arrange(chart,{weapon})).axes)
    assert.ok(hammer[4].value>sword[4].value)
    assert.ok(hammer[6].samples>sword[6].samples)
    assert.ok(daggers[0].samples>hammer[0].samples)
    assert.ok(daggers[5].samples>sword[5].samples)
    const partial=mark(chart,(n,i)=>n.time===chart.notes[i-1]?.time?null:0)
    assert.equal(partial.axes[6].value,0)
    assert.ok(partial.axes[1].value>90)
  }
})

test('A dropped head loses two timing units and a dropped tail loses one, both lose the hold',()=>{
  for(const chart of [hart,ray]){
    const total=chart.notes.length+6
    const {stats,events}=performance(chart,n=>n.end==null?0:null)
    assert.equal(stats.misses,6)
    assert.equal(stats.judged,total)
    assert.equal(events.length,total-6)
    const heads=measure(chart,stats,events)
    const tails=mark(chart,()=>0,n=>n.time+35)
    assert.equal(heads.accuracy,(total-12)/total)
    assert.equal(tails.accuracy,(total-6)/total)
    assert.deepEqual(heads.axes[7],{value:0,samples:6})
    assert.deepEqual(tails.axes[7],heads.axes[7])
    assert.deepEqual(measure(chart,stats,events.reverse()),heads)
  }
})

test('One complete record per song and weapon survives ties, repeats and reseeding',()=>{
  const first=mark(hart)
  let saved=improve(undefined,first)
  for(const seed of [0,1,17,113,511,0xffffffff]){
    const variant=arrange(hart,{seed})
    saved=improve(saved,mark(variant))
    saved=improve(saved,mark(variant,()=>35))
  }
  assert.deepEqual(saved,[first])
  const missed=mark(hart,(_,i)=>i===0?null:0)
  const clean=mark(hart,(_,i)=>i<5?35:0)
  assert.equal(clean.score,missed.score)
  assert.deepEqual(improve([missed],clean),[clean])
  assert.deepEqual(improve([clean],missed),[clean])
  const detached=improve(saved)
  detached[0].axes[1].samples=0
  assert.deepEqual(saved,[first])
  assert.equal(first.axes[1].samples,96)
})

test('Overall marks give both songs equal weight and omit weapons without evidence',()=>{
  const empty=sections()
  assert.deepEqual(empty.map(s=>s.id),['all',...weapons])
  for(const section of empty){
    assert.deepEqual(section.axes,Array(8).fill(null))
    assert.equal(section.best,null)
    assert.equal(section.songs,0)
    assert.equal(section.marks,0)
  }
  const records=weapons.map(weapon=>mark(arrange(hart,{weapon})))
  records.push(mark(ray,()=>70))
  const reversed=records.slice().reverse()
  assert.deepEqual(improve(reversed),records)
  const [all,sword,hammer,daggers]=sections([...reversed,...records])
  assert.equal(all.songs,2)
  assert.equal(all.marks,4)
  assert.deepEqual(all.axes[1],{value:75,songs:2,samples:96+142+141+220})
  assert.deepEqual(all.axes[7],sword.axes[7])
  assert.equal(all.axes[7].songs,2)
  assert.equal(hammer.axes[6].songs,1)
  assert.equal(daggers.axes[6],null)
  assert.equal(hammer.axes[7],null)
  assert.equal(sword.marks,2)
  assert.deepEqual(all.best,{song:'bellhart',weapon:'longsword',score:1000000,accuracy:1,fullCombo:true})
})

test('No private tracks, lessons, trials, incomplete judgements, invalid weights or stale totals',()=>{
  const {stats,events}=performance(hart)
  for(const delta of [{local:true},{private:true},{lesson:true},{tutorial:true},{id:'oar'},
    {practice:true},{seed:1},{algorithmVersion:1,seed:-1},{version:3},{modifiers:[]},
    {phrases:[]},{duration:0},{weapon:'hammer'},{keys:7}]){
    assert.equal(measure({...hart,...delta},stats,events),null)
  }
  const oath=performance(trial)
  assert.equal(measure(trial,oath.stats,oath.events),null)
  assert.equal(measure(hart,stats),null)
  assert.equal(measure(hart,stats,events.slice(1)),null)
  assert.equal(measure(hart,stats,[events[1],...events.slice(1)]),null)
  for(const delta of [{index:-1},{grade:['perfect']},{grade:'miss'},{phase:'head'},
    {target:NaN},{weight:2},{earned:0}]){
    assert.equal(measure(hart,stats,[{...events[0],...delta},...events.slice(1)]),null)
  }
  for(const delta of [{judged:0},{misses:1},{accuracy:.8},{total:0},{score:900000},{fullCombo:false}])
    assert.equal(measure(hart,{...stats,...delta},events),null)
})

test('Corrupt save rows are dropped independently and network precision round-trips',()=>{
  const m=mark(hart)
  const badAxes=(index,a)=>m.axes.map((x,i)=>index===i?a:x)
  const bad=[{weapon:'bow'},{song:'__proto__'},{score:0},{accuracy:NaN},{fullCombo:1},
    {fullCombo:false},{axes:Array(8).fill(null)},{axes:m.axes.slice(1)},
    {axes:badAxes(0,null)},{axes:badAxes(3,{value:101,samples:12})},
    {axes:badAxes(6,{value:99,samples:7})},{axes:badAxes(7,null)},
    {axes:badAxes(4,{value:50,samples:1e9})},{axes:badAxes(1,{value:40,samples:96})}]
  const damaged=[null,1,{},...bad.map(delta=>({...m,...delta}))]
  assert.deepEqual(improve(damaged),[])
  assert.deepEqual(improve(damaged,{...m,seed:2,axes:m.axes.map(a=>({...a,extra:1}))}),[m])
  assert.deepEqual(sections(damaged),sections())
  for(const base of [hart,ray])for(const weapon of weapons){
    const local=mark(arrange(base,{weapon}),(_,i)=>i%7===3?null:0)
    const remote={...local,accuracy:local.score/1e6}
    assert.deepEqual(improve([remote]),[remote])
  }
})
