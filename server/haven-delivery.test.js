import test from 'node:test'
import assert from 'node:assert/strict'
import {setImmediate as flush} from 'node:timers/promises'
import {createTransport} from '../game/haven/transport.js'
import {createMixer} from '../game/mixer.js'

// Identify each recording by its first byte. No device, timeouts or game
// assets required to race a delayed HTTP response against changing worlds.
function sound(t) {
  const decoded=[],played=[]
  const node=()=>({
    gain:{setTargetAtTime(){}},pan:{setTargetAtTime(){}},playbackRate:{setTargetAtTime(){}},
    connect(target){return target},disconnect(){},stop(){},
    start(){played.push(this.buffer.id)}
  })
  class Audio {
    currentTime=1
    state='running'
    async resume(){}
    async close(){this.state='closed'}
    createGain=node
    createBufferSource=node
    createStereoPanner=node
    createDynamicsCompressor=()=>({...node(),threshold:{},knee:{},ratio:{},attack:{},release:{}})
    async decodeAudioData(bytes){
      const id=new Uint8Array(bytes)[0]
      decoded.push(id)
      return {id,duration:30}
    }
  }
  for (const [name,value] of Object.entries({window:new EventTarget(),document:new EventTarget(),AudioContext:Audio})) {
    const previous=Object.getOwnPropertyDescriptor(globalThis,name)
    Object.defineProperty(globalThis,name,{configurable:true,value})
    t.after(()=>{if(previous)Object.defineProperty(globalThis,name,previous);else delete globalThis[name]})
  }
  return {decoded,played}
}
const pack=id=>({ogg:btoa(String.fromCharCode(id))})
const entry={chart:{id:'bellhart',finalImpact:29000}}
const file='haven/music/bellhart.json'
test('Cancelled song selection cannot replace or decode over a private recording',async t=>{
  const {decoded,played}=sound(t)
  const track=createTransport()
  const old=Promise.withResolvers()
  const wait=track.prepare(entry,{},name=>{assert.equal(name,file); return old.promise})
  await flush()
  track.stop()
  const privateSong={chart:{id:'local-1',local:true,finalImpact:4000},audio:new Uint8Array([7]).buffer}
  assert.equal(await track.prepare(privateSong,{},()=>assert.fail('private audio never uses the manifest')),30000)
  old.resolve(JSON.stringify(pack(11)))
  assert.equal(await wait,undefined)
  track.play(performance.now())
  assert.deepEqual(played,[7])
  assert.deepEqual(decoded,[7])
  track.dispose()
})
test('A failed read can retry and repeat the same score without a second decode',async t=>{
  const {decoded}=sound(t)
  const track=createTransport()
  await assert.rejects(track.prepare(entry,{}),/unavailable/)
  await assert.rejects(track.prepare(entry,{},async()=>{throw Error('Checksum mismatch')}),/Checksum/)
  await track.prepare(entry,{},async()=>JSON.stringify(pack(2)))
  track.stop()
  await track.prepare(entry,{},()=>assert.fail('rematch already decoded'))
  await track.prepare({...entry},{[file]:JSON.stringify(pack(3))},()=>assert.fail('portable build'))
  await assert.rejects(track.prepare({chart:{...entry.chart,finalImpact:40000}},
    {[file]:JSON.stringify(pack(4))}),/before the last note/)
  assert.deepEqual(decoded,[2,3,4])
  track.dispose()
})
test('Two bank users share one in-flight request, surviving bank owns the loop',async t=>{
  const {decoded,played}=sound(t)
  const wait=Promise.withResolvers(),reads=[]
  const mixer=createMixer({state:{settings:{}},sources:{'audio/ui.json':'{}'},
    readSource:async name=>{reads.push(name);return wait.promise}})
  const one=mixer.bank('dunlin'),two=mixer.bank('dunlin')
  assert.deepEqual(reads,[])
  mixer.enable()
  one.loop('music','theme')
  one.dispose()
  two.loop('music','theme')
  wait.resolve(JSON.stringify({theme:pack(5)}))
  await flush()
  for(const b of [one,two,two]) b.loop('music','theme')
  assert.deepEqual(reads,['audio/dunlin.json'])
  assert.deepEqual(decoded,[5])
  assert.deepEqual(played,[5])
  mixer.dispose()
})
test('Muted startup and a runtime discarded mid-request never start audio',async t=>{
  const {decoded,played}=sound(t)
  const wait=Promise.withResolvers(),state={settings:{sound:false}}
  let reads=0
  const mixer=createMixer({state,sources:{'audio/ui.json':'{}'},readSource:()=>{reads++;return wait.promise}})
  const bank=mixer.bank('alder')
  mixer.enable()
  assert.equal(reads,0)
  state.settings.sound=true
  mixer.enable()
  assert.equal(reads,1)
  mixer.dispose()
  wait.resolve(JSON.stringify({theme:pack(6)}))
  await flush()
  bank.loop('music','theme')
  assert.deepEqual(decoded,[])
  assert.deepEqual(played,[])
})
