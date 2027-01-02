import test from 'node:test'
import assert from 'node:assert/strict'
import {chart as bell} from '../game/haven/bellhart.js'
import {chart as ray} from '../game/haven/windray.js'
import {chart as fish} from '../game/haven/dredger.js'
import {arrange} from '../game/haven/quantum.js'
import {arrangeFive} from '../game/haven/bellhartFive.js'
import {createJudge,replayJudge,chartInfo} from '../game/haven/timing.js'
import {drills,recommend} from '../game/haven/drills.js'
import * as catalog from '../game/haven/catalog.js'

function inspect(chart,d){
  const {notes,start,end,id,tip,count}=d
  assert.ok(start>=0 && end<=chart.duration && end-start>=5000 && end-start<=10000)
  assert.ok(count>=1 && tip.length<=72)
  const first=chart.notes.indexOf(notes[0])
  const after=first+notes.length
  assert.ok(first>=0 && notes[0].time>=start && notes.length)
  assert.ok(!chart.notes[first-1] || chart.notes[first-1].time<notes[0].time)
  let last=0,chords=0,changes=0,center=0,holds=0
  for(let i=0;i<first;i++)if(chart.notes[i].end!=null)assert.ok(chart.notes[i].end<notes[0].time)
  for(let j=0;j<notes.length;j++){
    const n=notes[j]
    assert.equal(n,chart.notes[first+j])
    last=Math.max(last,n.end??n.time)
    if(notes[j+1]?.time===n.time && notes[j-1]?.time!==n.time)chords++
    if(j && n.defense!==notes[j-1].defense)changes++
    if(n.lane===2)center++
    if(n.end!=null)holds++
  }
  assert.ok(!chart.notes[after] || chart.notes[after].time>last)
  assert.ok(end-last>=650)
  if(id==='chord')assert.equal(chords,count)
  if(id==='bell'){assert.equal(chart.keys,5);assert.equal(center,count)}
  if(id==='guard')assert.ok(changes>0)
  if(id==='sustain')assert.ok(notes.some(a=>notes.some(b=>b.time>a.time && b.time<a.end)))
  if(id==='holds')assert.ok(holds>=count)
}

test('Each playable weapon and width retains its original notes across all 512 seed paths',()=>{
  for(const source of [bell,ray,fish])for(const weapon of ['longsword','daggers','hammer']){
    for(let seed=0;seed<512;seed++){
      const part=arrange(source,{weapon,seed})
      for(const chart of source===bell?[part,arrangeFive(part)]:[part]){
        const list=drills(chart,catalog)
        const ids=new Set(list.map(d=>d.id))
        assert.ok(ids.has('chord') && ids.has('guard'))
        assert.equal(ids.size,list.length)
        assert.equal(ids.has('bell'),chart.keys===5)
        if(weapon==='hammer')assert.ok(ids.has('repeat'))
        if(weapon==='daggers')assert.ok(ids.has('burst'))
        if(weapon==='longsword')assert.ok(ids.has('holds'))
        for(const item of list)inspect(chart,item)
      }
    }
  }
})

test('The unmodified judge can play and replay each excerpt at its original song times',()=>{
  for(const source of [bell,ray,fish]){
    const original=structuredClone(source)
    for(const part of [source,arrange(source,{weapon:'hammer'}),arrange(source,{weapon:'daggers'})]){
      for(const chart of source===bell?[part,arrangeFive(part)]:[part]){
        const before=chartInfo(chart)
        assert.deepEqual(drills(chart),drills(chart,catalog))
        for(const d of drills(chart,catalog)){
          inspect(chart,d)
          const clip={...chart,practice:true,notes:d.notes,drill:d.id,duration:d.end,
            finalImpact:Math.max(...d.notes.map(n=>n.end??n.time))}
          const judge=createJudge(clip)
          const edges=clip.notes.flatMap(({time,end,lane})=>[[time,lane,true],[end??time+36,lane,false]])
          for(const [at,lane,down] of edges.sort((a,b)=>a[0]-b[0]))
            down?judge.press(lane,at):judge.release(lane,at)
          const stats=judge.finish()
          assert.equal(stats.score,1000000)
          assert.deepEqual(replayJudge(clip,judge.replay()).stats,stats)
          assert.deepEqual(drills(clip),[])
          assert.equal(catalog.campaignPlan({chart:clip,practice:true},catalog.encounter(chart.id,1)),undefined)
        }
        assert.deepEqual(chartInfo(chart),before)
      }
    }
    assert.deepEqual(source,original)
  }
})

test('Advice follows the actual missed passage, including a late release and the center bell',()=>{
  const missed=(chart,time,phase='tap')=>{
    const index=chart.notes.findIndex(n=>(phase==='release'?n.end:n.time)===time)
    assert.ok(index>=0)
    return {index,target:time,phase,grade:'miss'}
  }
  const hold=missed(bell,34762,'release')
  const advice=recommend(bell,[hold],catalog)
  assert.equal(advice.id,'holds')
  assert.ok(advice.notes.includes(bell.notes[hold.index]))
  assert.notEqual(advice.start,drills(bell).find(d=>d.id==='holds').start)
  assert.equal(recommend(bell,[missed(bell,44012)]).id,'chord')
  assert.equal(recommend(bell,[missed(bell,12012)]).id,'guard')
  const five=arrangeFive(bell)
  assert.equal(recommend(five,[missed(five,1512)]).id,'bell')
  const hammer=arrange(bell,{weapon:'hammer'})
  assert.equal(recommend(hammer,[missed(hammer,37012)]).id,'repeat')
  assert.equal(recommend(bell,[{...hold,grade:'perfect'}]),null)
  assert.equal(recommend(bell,[{...hold,grade:'great'}]),null)
  assert.equal(recommend(bell,[{...hold,target:0},null,{index:999,grade:'miss'}]),null)
  assert.equal(recommend(bell,[]),null)
})

test('Local songs, lessons, incomplete or altered charts and unknown versions stay outside campaign drills',()=>{
  for(const change of [{tutorial:true},{local:true},{practice:true},{id:'oar'},{version:99},
    {keys:6},{modifiers:{}},{notes:bell.notes.slice(1)},{phrases:bell.phrases.slice(1)},{weapon:'spear'}]){
    const chart={...bell,...change}
    assert.deepEqual(drills(chart),[])
    assert.deepEqual(drills(chart,catalog),[])
    assert.equal(recommend(chart,[{index:0,grade:'miss'}]),null)
  }
  const broken=structuredClone(bell)
  broken.notes[1].lane=-1
  assert.deepEqual(drills(broken),[])
  assert.deepEqual(drills(broken,catalog),[])
})
