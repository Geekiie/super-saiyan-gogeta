import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createTransport,rhythmPart} from '../game/haven/transport.js'
import {chart,firstEdition} from '../game/haven/bellhart.js'
import {arrange} from '../game/haven/quantum.js'
import {arrangeFive} from '../game/haven/bellhartFive.js'

test('Bellhart keeps the original fingerings, with one pulse for each played subdivision',()=>{
  for(const [weapon,count] of [['longsword',92],['daggers',140],['hammer',94]]) {
    const get=score=>weapon==='longsword'?score:arrange(score,{weapon})
    const score=get(chart),previous=get(firstEdition)
    assert.equal(score.version,2)
    assert.equal(previous.version,1)
    assert.deepEqual(score.notes.map(n=>[n.lane,n.defense,n.end!=null]),
      previous.notes.map(n=>[n.lane,n.defense,n.end!=null]))
    const pulse=rhythmPart(score)
    assert.equal(pulse.size,count)
    assert.deepEqual(rhythmPart(arrangeFive(score)),pulse)
    assert.ok([...pulse.keys()].every(ms=>(ms-12)%250===0))
    assert.equal(Math.max(...pulse.keys()),55012)
  }
})

test('Only one accent plays per chord and a new attack takes priority over a simultaneous lift',()=>{
  const a={time:200,end:500},b={time:200},c={time:500,defense:true,end:800}
  for(const notes of [[a,b,c],[c,b,a]]) {
    assert.deepEqual(rhythmPart({notes}),new Map([[200,'strike'],[500,'guard'],[800,'lift']]))
  }
})

test('Missing and stale device timestamps recover without double-counting latency or epoch time',async t=>{
  let now=1000,stamp
  const starts=[]
  const device={state:'running',currentTime:1.04,baseLatency:.01,outputLatency:.03,
    resume:async()=>{},close:async()=>{},getOutputTimestamp:()=>stamp,
    createGain:()=>({connect(){}}),
    createBufferSource:()=>({start:(when,seek)=>starts.push({when,seek}),stop(){},connect(){},disconnect(){}}),
    decodeAudioData:async()=>({duration:66})}
  t.mock.method(performance,'now',()=>now)
  const old=Object.getOwnPropertyDescriptor(globalThis,'AudioContext')
  Object.defineProperty(globalThis,'AudioContext',{configurable:true,value:class {constructor(){return device}}})
  t.after(()=>old?Object.defineProperty(globalThis,'AudioContext',old):delete globalThis.AudioContext)
  const track=createTransport()
  await track.prepare({chart,audio:new ArrayBuffer(0)},{})
  track.play(1500)
  assert.deepEqual(starts,[{when:1.5,seek:0}])
  assert.equal(track.position(),-500)
  now=1750
  stamp={performanceTime:now,contextTime:1.73}
  assert.equal(track.position(),230)
  assert.equal(track.position(performance.timeOrigin+now),230)
  now=2000
  device.currentTime=2.02
  assert.equal(track.position(),480)
  track.pause()
  now=3000
  assert.equal(track.position(),480)
  device.currentTime=3.02
  track.resume()
  assert.equal(track.position(),480)
  assert.ok(Math.abs(starts[1].seek-.525)<.001)
  track.dispose()
})
