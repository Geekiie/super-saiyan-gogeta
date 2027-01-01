import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as catalog from '../game/haven/catalog.js'
import {chart as fish} from '../game/haven/dredger.js'
import {chart as ray} from '../game/haven/windray.js'
import {createEnsemble} from '../game/haven/ensemble.js'
import {arrange} from '../game/haven/quantum.js'
import {replayJudge} from '../game/haven/timing.js'
import {handleHaven} from './haven.js'
import {play} from './keeper-fixture.js'

const hammer=arrange(fish,{weapon:'hammer',seed:0xffffffff})
const knives=arrange(fish,{weapon:'daggers',seed:0})
const sword=arrange(fish,{weapon:'longsword',seed:29})

// Run the actual ensemble messages through both socket attachments. Copy
// the journals on each chunk just as a hibernating room would on wake.
function room(left,right){
  let now=1798834000000
  const pending=new Map()
  const storage={kv:{get:k=>structuredClone(pending.get(k)),
    put:(k,v)=>pending.set(k,structuredClone(v)),delete:k=>pending.delete(k)},
    setAlarm:at=>{storage.expires=at}}
  const seats=[left,right].map((chart,slot)=>({
    chart,data:{slot,world:'haven'},hits:[],results:[],chunks:0,
    serializeAttachment(data){this.data=structuredClone(data)},
    deserializeAttachment(){return structuredClone(this.data)}
  }))
  for(const [i,ws] of seats.entries()){
    const send=packet=>{
      const body=JSON.stringify(packet)
      assert.ok(Buffer.byteLength(body)<=512)
      if(packet.op==='edges')ws.chunks++
      handleHaven(ws,ws.deserializeAttachment(),seats[1-i],JSON.parse(body),now,
        (target,msg)=>target.app.receive(msg),storage)
      return true
    }
    ws.app=createEnsemble({channel:{online:true,peer:true,send}},{catalog,now:()=>now,
      start:t=>{ws.start=t},peerHit:h=>ws.hits.push(h),verdict:v=>ws.results.push(v)})
    assert.ok(ws.app.ready(ws.chart))
  }
  for(let i=0;i<2;i++){
    now+=200
    for(const ws of seats)ws.app.update()
  }
  const [a,b]=seats
  assert.equal(a.start,now+4000)
  assert.equal(a.start,b.start)
  for(const ws of seats)assert.equal(ws.data.haven.expires,ws.start+fish.duration)
  return {a,b,pending,storage,at(ms){now=a.start+ms}}
}

test('Every Dredger part relays through the last chord, including tail judgements and large indices',()=>{
  for(const score of [fish,hammer,knives,sword]){
    const {a,b,at}=room(score,fish)
    const {events}=replayJudge(score,play(score))
    for(const hit of events){
      at(hit.time)
      assert.ok(a.app.strike(hit))
      assert.ok(a.app.strike(hit))
      assert.equal(b.hits.length,hit.combo)
      assert.equal(b.hits.at(-1).index,hit.index)
      assert.equal(b.hits.at(-1).phase,hit.phase)
    }
    assert.equal(events.at(-1).time,fish.finalImpact)
    assert.ok(Buffer.byteLength(JSON.stringify(a.data))<1024)
  }
})

test('Mixed Dredger duets score both parts independently and count each shared chord once',()=>{
  const parts=[fish,sword,hammer,knives]
  const targets=score=>new Set(score.notes.flatMap(n=>n.end?[n.time,n.end]:[n.time]))
  for(const left of parts)for(const right of parts){
    const {a,b,at,pending,storage}=room(left,right)
    at(fish.finalImpact+250)
    const first=play(left,-19.125),second=play(right,20.25)
    assert.ok(a.app.submit(first))
    assert.equal(a.chunks,Math.ceil(first.inputs.length/32))
    assert.equal(pending.size,1)
    assert.equal(storage.expires,a.start+fish.duration)
    // The longer part can finish uploading during the reverb tail.
    at(fish.duration-1)
    assert.ok(b.app.submit(second))
    assert.equal(b.chunks,Math.ceil(second.inputs.length/32))
    assert.equal(pending.size,0)
    const [team]=a.results
    assert.ok(team.verified&&team.victory)
    assert.equal(team.stamina,0)
    const other=targets(right)
    assert.equal(team.synchronized,[...targets(left)].filter(time=>other.has(time)).length)
    for(const [self,peer] of [[a,b],[b,a]]){
      assert.equal(self.results.length,1)
      const {personal}=self.results[0]
      assert.deepEqual(personal,peer.results[0].partner)
      assert.equal(personal.weapon,self.chart.weapon)
      assert.equal(personal.score,1e6)
      assert.equal(personal.fullCombo,true)
      assert.equal(self.data.haven,undefined)
    }
  }
})

test('A partner cannot substitute a different Dredger part or claim a rescue alone',()=>{
  for(const record of [play(hammer),play(arrange(fish,{weapon:'daggers',seed:7})),play(knives,null)]){
    const {a,b,at,pending}=room(hammer,knives)
    at(fish.finalImpact+250)
    assert.equal(b.app.submit(play(ray)),false)
    assert.ok(a.app.submit(play(hammer)))
    assert.ok(b.app.submit(record))
    for(const ws of [a,b]){
      assert.equal(ws.results.length,1)
      const [team]=ws.results
      assert.equal(team.verified,record.inputs.length===0)
      assert.ok(!team.victory)
      if(team.verified){
        assert.equal(team.stamina,37.5)
        assert.equal(team.synchronized,0)
      }
    }
    assert.equal(pending.size,0)
  }
})
