import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as catalog from '../game/haven/catalog.js'
import {chart} from '../game/haven/bellhart.js'
import {arrangeFive} from '../game/haven/bellhartFive.js'
import {chart as windray} from '../game/haven/windray.js'
import {arrange} from '../game/haven/quantum.js'
import {createJudge} from '../game/haven/timing.js'
import {createEnsemble} from '../game/haven/ensemble.js'
import {handleHaven} from './haven.js'
import {scoreFor,selection} from './haven-verdict.js'

const four=[chart,...['longsword','hammer','daggers'].map((weapon,i)=>
  arrange(chart,{weapon,seed:[1,0,0xffffffff][i]}))]
const five=four.map(score=>arrangeFive(score))

// Two independent clients. Rehydrate the room and its input journal between
// packets and pass JSON through both directions of the protocol.
function room(left,right,arts=[0,0],changeStart){
  let now=1e5
  const kv=new Map()
  const storage={kv:{
    get:key=>structuredClone(kv.get(key)),put:(key,value)=>kv.set(key,structuredClone(value)),
    delete:key=>kv.delete(key)
  },setAlarm(){}}
  const seats=[left,right].map((part,slot)=>({
    slot,part,data:{slot,world:'haven'},sent:[],received:[],hits:[],results:[],
    deserializeAttachment(){return structuredClone(this.data)},
    serializeAttachment(data){this.data=structuredClone(data)}
  }))
  const transfer=packet=>{
    const json=JSON.stringify(packet)
    assert.ok(Buffer.byteLength(json)<=512)
    return JSON.parse(json)
  }
  for(const seat of seats){
    const send=packet=>{
      const msg=transfer(packet)
      seat.edit?.(msg)
      seat.sent.push(msg)
      handleHaven(seat,seat.deserializeAttachment(),seats[1-seat.slot],msg,now,(target,reply)=>{
        const copy=transfer(reply)
        if(copy.op==='start')changeStart?.(target,copy)
        target.received.push(copy)
        target.app.receive(copy)
      },storage)
      return true
    }
    const state={channel:{online:true,peer:true,send},havenConsent:Number.MAX_SAFE_INTEGER-1}
    seat.mount=()=>seat.app=createEnsemble(state,{catalog,now:()=>now,start:t=>seat.start=t,
      peerHit:h=>seat.hits.push(h),verdict:v=>seat.results.push(v)})
    seat.mount()
    assert.ok(seat.app.ready(seat.part,arts[seat.slot]))
  }
  for(let i=0;i<2;i++){
    now+=200
    for(const seat of seats)seat.app.update()
  }
  const [a,b]=seats
  if(!changeStart){
    assert.equal(a.start,now+4000)
    assert.equal(a.start,b.start)
    for(const seat of seats)seat.mount()
  }
  return {a,b,kv,at:ms=>now=a.start+ms,finish:()=>now=a.start+chart.finalImpact+250}
}

function play(part,arts=0,casts=[],offset=0){
  const judge=createJudge(part,{arts})
  const edges=part.notes.flatMap(n=>[
    [n.time+offset,n.lane,1],[(n.end??n.time+43)+offset,n.lane,0]
  ])
  const last=part.keys-1
  edges.push([-6000,last,1],[-.001,last,0],...casts.map(([time,slot])=>[time,-1-slot,1]))
  for(const [time,lane,down] of edges.sort((a,b)=>a[0]-b[0])){
    if(lane<0)assert.ok(judge.cast(-1-lane,time))
    else if(down)judge.press(lane,time)
    else judge.release(lane,time)
  }
  judge.finish()
  return judge
}

test('Bellhart keeps separate trusted scores for the same weapon and seed at two widths',()=>{
  for(const [i,part] of five.entries()){
    const selected=selection(part)
    assert.deepEqual(selected,{...selection(four[i]),keys:5})
    const part5=scoreFor(selected)
    assert.deepEqual(part5,part)
    assert.deepEqual(scoreFor(selection(four[i])),four[i])
    assert.equal(scoreFor({...selected,id:'bellhart',version:chart.version}),part5)
    assert.equal(scoreFor({...selected,id:windray.id,version:windray.version}),undefined)
  }
  assert.equal(scoreFor({...selection(chart),keys:6}),undefined)
  assert.equal(selection({...windray,keys:5},catalog.windray),undefined)
})

test('Mixed-width and five-key duets retain independent SP, score and shared accents in either seat',()=>{
  const parts=[...four,...five]
  for(const left of parts)for(const right of parts){
    if(left.keys===4&&right.keys===4)continue
    const {a,b,finish,kv}=room(left,right,[13,3])
    const first=play(left,13,[[0,0],[12020,3],[30500.125,2]],0)
    const second=play(right,3,[[4013.125,1],[16210,0]],19.125)
    finish()
    assert.ok(b.app.submit(second.replay()))
    assert.equal(kv.size,1)
    assert.ok(a.app.submit(first.replay()))
    assert.equal(kv.size,0)
    const targets=new Set(second.events.map(e=>e.target))
    const overlap=new Set(first.events.filter(e=>targets.has(e.target)).map(e=>e.target))
    for(const [seat,other,judge] of [[a,b,first],[b,a,second]]){
      const wide=seat.part.keys===5
      const start=seat.received.find(m=>m.op==='start')
      assert.equal(start.keys,wide?5:undefined)
      assert.equal(start.partnerWeapon,other.part.weapon)
      const [team]=seat.results
      assert.ok(team.verified&&team.victory)
      assert.equal(team.synchronized,overlap.size)
      assert.deepEqual(team.personal,other.results[0].partner)
      assert.equal(team.personal.keys,wide?5:undefined)
      assert.equal(team.personal.score,1000000)
      assert.equal(team.personal.contribution,Math.min(1.25,judge.work/judge.staminaTarget))
      const packed=seat.sent.filter(m=>m.op==='edges').flatMap(m=>m.edges)
      assert.deepEqual(packed,judge.replay().inputs.map(([ms,lane,down])=>{
        const time=Math.round(ms*1000)+6000000
        if(wide)return time*16+(lane<0?9-lane:lane*2+down)
        return time*8+(lane<0?0x80000000+(-1-lane)*2+down:lane*2+down)
      }))
    }
  }
})

test('The fourth and fifth lanes relay independently and every public chord and hold animates once',()=>{
  for(const part of five){
    const {a,b,at}=room(part,chart)
    const {events}=play(part)
    assert.ok(events.some(e=>e.lane===4))
    for(const [i,event] of events.entries()){
      at(event.time)
      a.app.strike({...event,lane:(event.lane+1)%5})
      assert.equal(b.hits.length,i)
      a.app.strike(event)
      a.app.strike(event)
      assert.equal(b.hits.length,i+1)
      assert.equal(b.hits[i].lane,event.lane)
      assert.equal(b.hits[i].phase,event.phase)
      assert.equal(b.hits[i].index,event.index)
    }
    assert.ok(Buffer.byteLength(JSON.stringify(a.data))<1024)
  }
})

test('Start width, own replay and server metadata must agree even after remount',()=>{
  for(const part of [chart,five[0]]){
    const other=part.keys===4?five[0]:chart
    const wrong=room(part,chart,[0,0],(seat,packet)=>{
      if(!seat.slot){
        if(part.keys===5)delete packet.keys
        else packet.keys=5
      }
    })
    assert.equal(wrong.a.start,undefined)
    assert.equal(wrong.a.sent.at(-1).op,'cancel')
    for(const substitute of ['keys','chartChecksum']){
      const {a,b,finish,kv}=room(part,chart)
      finish()
      const foreign=play(other).replay()
      assert.equal(a.app.submit(foreign),false)
      assert.ok(b.app.submit(play(chart).replay()))
      a.edit=m=>{if(m.op==='submit')m.meta[substitute]=foreign[substitute]}
      assert.ok(a.app.submit(play(part).replay()))
      assert.equal(kv.size,0)
      for(const seat of [a,b])assert.equal(seat.results[0].verified,false)
    }
  }
})

test('Reserved codes, false presses, missing slots, timing violations and cast overlaps reject both journals',()=>{
  const at=(ms,code)=>(ms*1000+6000000)*16+code
  for(const edges of [
    [at(1,14)],[at(1,15)],[at(1,8)],[at(1,9),at(1,9)],
    [at(0,12)],[at(-1,10)],[at(chart.finalImpact,10)],[at(110,9),at(110,10)],
    [at(100,10),at(9999,10)],[at(1,9),at(0,8)],[at(chart.duration,9)],
    [at(0,10)+.5],[0x100000000]
  ]){
    const {a,b,finish,kv}=room(five[0],chart,[1,0])
    finish()
    assert.ok(b.app.submit(play(chart).replay()))
    const replay=play(five[0],1).replay()
    assert.equal(a.app.submit({...replay,inputs:[[1,5,1]]}),false)
    a.edit=m=>{if(m.op==='edges')m.edges=edges}
    assert.ok(a.app.submit({...replay,inputs:edges.map(()=>[1,4,1])}))
    assert.equal(kv.size,0)
    for(const seat of [a,b])assert.equal(seat.results[0].verified,false,JSON.stringify(edges))
  }
})
