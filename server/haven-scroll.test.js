import assert from 'node:assert/strict'
import test from 'node:test'
import {mapScroll,noteSprite} from '../game/haven/highway.js'
import {loadLibrary} from '../game/haven/library.js'
import {createJudge,replayJudge} from '../game/haven/timing.js'

// Synthetic chart. No sound or files leave this test.
async function example() {
  const text=`osu file format v14
[General]
AudioFilename: test.wav
Mode: 3
[Difficulty]
CircleSize: 4
[TimingPoints]
0,500,4,2,0,100,1,0
1000,-50,4,2,0,100,0,0
1500,250,4,2,0,100,1,0
2000,-200,4,2,0,100,0,0
2250,500,4,2,0,100,1,0
[HitObjects]
64,192,750,128,0,2500.25:0:0:0:0:
192,192,750,1,0,0:0:0:0:
320,192,2000,1,0,0:0:0:0:
448,192,4000,1,0,0:0:0:0:`
  const [entry]=await loadLibrary([new File([text],'test.osu'),new File(['sample'],'test.wav')])
  return entry.chart
}

test('Imported heads, chord components, downbeats and long tails cross timing points together',async()=>{
  const chart=await example(),initial=structuredClone(chart)
  const {at,timeAt}=mapScroll(chart)
  const [head,tap]=chart.notes
  assert.equal(at(head.time),at(tap.time))
  assert.equal(at(head.end)-at(head.time),2750.25)
  assert.deepEqual(chart.tempoMap.map(p=>at(p.time)),[0,2000,3250])
  for(const t of [-2000,0,750,999.75,1000,1100,1499.75,1500,1800,2000,2250,2500.25,4000,4500]) {
    assert.equal(timeAt(at(t)),t)
    assert.ok(at(t-.01)<at(t)&&at(t+.01)>at(t))
  }
  const judge=createJudge(chart)
  judge.press(0,750)
  judge.press(1,750)
  judge.release(1,815)
  judge.press(2,2000)
  judge.release(2,2080)
  judge.release(0,2500.25)
  judge.press(3,4000)
  judge.release(3,4090)
  judge.finish()
  const replay=replayJudge(chart,judge.replay())
  assert.equal(replay.stats.accuracy,1)
  assert.deepEqual(replay.events.map(e=>e.target),[750,750,2000,2500.25,4000])
  assert.deepEqual(chart,initial)
})

test('Duration-weighted BPM sets the base speed, and coincident velocity changes win over tempo resets',()=>{
  const chart={local:true,mapEnd:10000,timingPoints:[
    {time:0,beatLength:1000},
    {time:3000,inherited:true,velocity:3},{time:3000,beatLength:500},
    {time:6000,beatLength:1000},
    {time:7000,beatLength:500},{time:7000,inherited:true,velocity:.5},
    {time:12000,beatLength:200}
  ]}
  const {at}=mapScroll(chart)
  assert.deepEqual([0,100,3000,6000,7000,10000].map(at),[0,50,1500,10500,11000,12500])
  const excerpt=mapScroll({...chart,finalImpact:4000})
  assert.equal(excerpt.at(3100),at(3100))
})

test('Constant speed remains the default on campaign songs and an option on imports',async()=>{
  const chart=await example()
  for(const map of [mapScroll(chart,false),mapScroll({...chart,local:false}),
    mapScroll({local:true,timingPoints:[]}),
    mapScroll({local:true,timingPoints:[{time:0,beatLength:333.3333333}],finalImpact:4000})]) {
    for(const t of [-500,500,1500,1950,2200,3300]) {
      assert.equal(map.at(t),t)
      assert.equal(map.timeAt(t),t)
    }
  }
})

test('Thicker attack and guard faces keep their lane width, icon ink and dense note clearance',()=>{
  for(const shape of ['bar','gem'])for(const guard of [false,true]) {
    const thin=noteSprite(shape,guard,88,30)
    const full=noteSprite(shape,guard,88,39,30)
    assert.equal(full.rows[0].length,thin.rows[0].length)
    assert.equal(full.scale,thin.scale)
    assert.ok(full.rows.length>=thin.rows.length*1.24)
    assert.equal(full.rows.join('').match(/i/g).length,thin.rows.join('').match(/i/g).length)
    for(let h=7;h<=39;h++){
      const sprite=noteSprite(shape,guard,64,h,Math.min(30,h))
      assert.ok(sprite.rows.length*sprite.scale<=h)
    }
  }
})
