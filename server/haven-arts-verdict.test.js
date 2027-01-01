import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as catalog from '../game/haven/catalog.js'
import { chart } from '../game/haven/bellhart.js'
import { chart as dredger } from '../game/haven/dredger.js'
import { arrange } from '../game/haven/quantum.js'
import { createEnsemble } from '../game/haven/ensemble.js'
import { createJudge } from '../game/haven/timing.js'
import { handleHaven } from './haven.js'

// Recreate both attachments on every message, including in the middle
// of a chord or a cast. The wire carries only JSON and no shared objects.
function room() {
  let now = 1e5
  const kv = new Map()
  const storage = {kv:{
    get:key=>structuredClone(kv.get(key)), put:(key,value)=>kv.set(key,structuredClone(value)),
    delete:key=>kv.delete(key)
  },setAlarm(){}}
  const seats = [0,1].map(slot=>({
    data:{slot,world:'haven'},sent:[],received:[],verdicts:[],
    deserializeAttachment(){return structuredClone(this.data)},
    serializeAttachment(data){this.data=structuredClone(data)}
  }))
  const transfer=packet=>{
    const wire=JSON.stringify(packet)
    assert.ok(Buffer.byteLength(wire)<=512)
    return JSON.parse(wire)
  }
  for(const [i,seat] of seats.entries()){
    const send=packet=>{
      const msg=transfer(packet)
      seat.edit?.(msg)
      seat.sent.push(msg)
      handleHaven(seat,seat.deserializeAttachment(),seats[1-i],msg,now,(target,reply)=>{
        const received=transfer(reply)
        target.received.push(received)
        target.app.receive(received)
      },storage)
      return true
    }
    const state={channel:{online:true,peer:true,send},havenConsent:Number.MAX_SAFE_INTEGER-1}
    seat.send=send
    seat.mount=()=>seat.app=createEnsemble(state,{catalog,now:()=>now,start:t=>seat.start=t,
      verdict:result=>seat.verdicts.push(result),practiceProof:async()=>''})
    seat.mount()
  }
  const [a,b]=seats
  function start(left,right,partA=chart,partB=chart){
    assert.ok(a.app.ready(partA,left))
    assert.ok(b.app.ready(partB,right))
    for(let i=0;i<2;i++){
      now+=200
      for(const seat of seats)seat.app.update()
    }
    assert.equal(a.start,now+4000)
    assert.equal(a.start,b.start)
    now=a.start+partA.finalImpact+250
  }
  return {a,b,start,kv}
}

function performance(part,arts,casts=[],skip=0) {
  const judge=createJudge(part,{arts})
  const keys=part.notes.slice(skip).flatMap(n=>[
    [n.time+32,n.lane,1],[(n.end??n.time+40)+32,n.lane,0]
  ])
  // A real pre-roll key and its release remain independent of casts.
  const inputs=[[-6000,3,1],[-.001,3,0],...keys,...casts.map(([ms,slot])=>[ms,-1-slot,1])]
  for(const [ms,lane,down] of inputs.sort((a,b)=>a[0]-b[0])){
    if(lane<0)assert.equal(judge.cast(-1-lane,ms),true)
    else if(down)judge.press(lane,ms)
    else judge.release(lane,ms)
  }
  judge.finish()
  return judge
}

test('Mixed skill masks remain personal and old-style guest packets stay byte-compatible',()=>{
  const {a,b,start,kv}=room()
  start(13,0)
  assert.equal(a.data.haven.selection.arts,13)
  assert.equal(a.sent.find(m=>m.op==='ready').arts,13)
  assert.equal(a.received.find(m=>m.op==='start').arts,13)
  for(const seat of [a,b])seat.mount()
  const skilled=performance(chart,13,[[0,0],[12020,3],[30200.125,2]],1)
  const ordinary=performance(chart,0,[],1)
  assert.ok(skilled.work>ordinary.work)
  assert.equal(skilled.stats.score,ordinary.stats.score)
  assert.ok(b.app.submit(ordinary.replay()))
  assert.equal(kv.size,1)
  assert.ok(a.app.submit(skilled.replay()))
  assert.equal(kv.size,0)
  assert.ok(b.received.concat(b.sent).every(m=>!JSON.stringify(m).includes('"arts"')))
  const legacy=b.sent.filter(m=>m.op==='edges').flatMap(m=>m.edges)
  assert.deepEqual(legacy,ordinary.replay().inputs.map(([ms,lane,down])=>
    (Math.round(ms*1000)+6000000)*8+lane*2+down))
  assert.equal(a.sent.find(m=>m.op==='submit').meta.arts,13)
  const [result]=a.verdicts
  assert.ok(result.verified&&result.victory)
  assert.equal(result.personal.contribution,Math.min(1.25,skilled.work/skilled.staminaTarget))
  assert.equal(result.partner.contribution,Math.min(1.25,ordinary.work/ordinary.staminaTarget))
  assert.deepEqual(result.personal,b.verdicts[0].partner)
  assert.equal(result.personal.fullCombo,false)
  assert.equal(result.synchronized,new Set(skilled.events.filter(e=>e.grade!=='miss').map(e=>e.target)).size)
})

test('Long mixed weapon journals support all four slots, including a cast inside a held note',()=>{
  const {a,b,start,kv}=room()
  const hammer=arrange(dredger,{weapon:'hammer',seed:0xffffffff})
  const knives=arrange(dredger,{weapon:'daggers',seed:0})
  start(6,11,hammer,knives)
  const hold=knives.notes.find(n=>n.end)
  const left=performance(hammer,6,[[1.125,1],[12000,2],[110000.999,1]])
  const right=performance(knives,11,[[500,0],[hold.time+50,hold.lane],[109000,3]])
  assert.ok(a.app.submit(left.replay()))
  assert.ok(b.app.submit(right.replay()))
  assert.equal(kv.size,0)
  for(const [seat,judge] of [[a,left],[b,right]]){
    assert.ok(seat.verdicts[0].verified)
    const {personal}=seat.verdicts[0]
    for(const key of ['hp','stamina','fullCombo','score','accuracy'])assert.equal(personal[key],judge.stats[key])
    assert.equal(personal.contribution,Math.min(1.25,judge.work/judge.staminaTarget))
    const edges=seat.sent.filter(m=>m.op==='edges').flatMap(m=>m.edges)
    assert.equal(edges.length,judge.replay().inputs.length)
    assert.equal(edges.filter(n=>n>=0x80000000).length,judge.casts.length)
  }
})

test('Disallow masks over budget, private loadouts, cast releases and out-of-slot inputs',()=>{
  for(const arts of [-1,1.5,15,16,null,false,'2',[],{}]){
    const {a,b}=room()
    assert.equal(a.app.ready(chart,arts),false)
    assert.equal(a.sent.length,0)
    a.send({type:'haven',op:'ready',token:1,chart:{id:'bellhart',version:1,keys:4,duration:66000},arts})
    assert.equal(a.received.at(-1).reason,'chart')
    assert.equal(b.received.length,0)
  }
  const local={...chart,id:'local-example',local:true}
  const {a,b,start}=room()
  assert.equal(a.app.ready(local,2),false)
  a.send({type:'haven',op:'ready',token:1,practice:1,arts:2})
  assert.equal(a.received.at(-1).reason,'chart')
  a.send({type:'haven',op:'ready',token:2,chart:{id:'bellhart',version:1,keys:4,duration:66000,arts:2}})
  assert.equal(a.received.at(-1).reason,'chart')
  assert.equal(b.received.length,0)
  start(2,0)
  const good=performance(chart,2)
  for(const sample of [[0,-1,1],[0,-2,0],[10,-5,1],[-1,-2,1],[50.0001,-2,1]])
    assert.equal(a.app.submit({...good.replay(),inputs:[sample]}),false)
  assert.equal(a.app.submit(ordinaryReplay()),false)
  assert.equal(b.app.submit(good.replay()),false)
})

function ordinaryReplay(){return performance(chart,0).replay()}

test('Riposte begins on a simultaneous guard without adding points or a shared hit',()=>{
  const {a,b,start,kv}=room()
  start(8,0)
  const scored=createJudge(chart,{arts:8})
  const red=chart.notes.find(n=>n.defense)
  // Dispatch the key first. The replay must sort the cast before the note.
  scored.press(red.lane,red.time)
  assert.ok(scored.cast(3,red.time))
  scored.release(red.lane,red.time+30)
  scored.finish()
  const record=scored.replay()
  assert.deepEqual(record.inputs[0],[red.time,-4,1])
  assert.ok(scored.artsAt(red.time).bonus>0)
  assert.ok(a.app.submit(record))
  assert.ok(b.app.submit(ordinaryReplay()))
  const [team]=a.verdicts
  assert.ok(team.verified)
  assert.equal(team.personal.score,scored.stats.score)
  assert.equal(team.personal.contribution,scored.work/scored.staminaTarget)
  assert.equal(team.synchronized,1)
  assert.equal(kv.size,0)
})

test('A stale invitation or response cannot silently start with another build',()=>{
  for(const changed of [0,1,2]){
    const sent=[],starts=[]
    let now=5000
    const channel={online:true,peer:true,send:m=>{sent.push(m);return true}}
    const state={channel}
    const mount=()=>createEnsemble(state,{now:()=>now,start:t=>starts.push(t)})
    const initial=mount()
    assert.ok(initial.ready(chart,1))
    for(let i=0;i<3;i++){
      const {stamp}=sent.at(-1)
      initial.receive({type:'haven',op:'pong',stamp,now})
      now+=200
      initial.update()
    }
    const fresh=mount()
    const ready=sent.find(m=>m.op==='ready')
    assert.equal(ready.arts,1)
    const message={type:'haven',op:'start',token:ready.token,id:chart.id,version:chart.version,
      start:now+4000,...(changed&&{arts:changed})}
    initial.receive(message)
    assert.equal(starts.length,0)
    fresh.receive(message)
    assert.equal(fresh.active,changed===1)
    assert.deepEqual(starts,changed===1?[message.start]:[])
    if(changed!==1)assert.equal(sent.at(-1).op,'cancel')
  }
})

test('Missing, substituted and injected technique metadata reject the entire duet',()=>{
  for(const [mask,edit] of [
    [8,meta=>delete meta.arts],[8,meta=>meta.arts=1],[0,meta=>meta.arts=8],
    [8,meta=>meta.arts='8'],[0,meta=>meta.arts=0],[8,meta=>meta.sp=100]
  ]){
    const {a,b,start,kv}=room()
    start(mask,0)
    b.app.submit(ordinaryReplay())
    a.edit=m=>{if(m.op==='submit')edit(m.meta)}
    a.app.submit(performance(chart,mask).replay())
    assert.equal(kv.size,0)
    assert.equal(a.verdicts[0].verified,false)
    assert.equal(b.verdicts[0].verified,false)
  }
})

test('The verifier independently enforces cast eligibility, timestamps, overlaps and SP',()=>{
  const cast=(ms,slot=2,down=1)=>0x80000000+(ms*1000+6000000)*8+slot*2+down
  for(const [mask,edges] of [
    [0,[cast(0)]],[4,[cast(100,1)]],[4,[cast(100,2,0)]],[4,[cast(-1)]],
    [4,[cast(chart.finalImpact)]],[4,[cast(1000),cast(900)]],
    [4,[6000000*8+1,cast(0)]],
    [4,[cast(0),cast(9999)]],[12,[cast(0),cast(0,3)]],
    [4,[0,10000,20000,30000,40000].map(time=>cast(time))],
    [4,[cast(0),cast(0)+.5]],[4,[0x100000000]]
  ]){
    const {a,b,start,kv}=room()
    start(mask,0)
    b.app.submit(ordinaryReplay())
    const {inputs,...meta}=performance(chart,mask).replay()
    const envelope={type:'haven',token:a.data.haven.token}
    a.send({...envelope,op:'submit',meta,total:edges.length})
    a.send({...envelope,op:'edges',offset:0,edges})
    assert.equal(kv.size,0)
    for(const seat of [a,b])assert.equal(seat.verdicts[0].verified,false,JSON.stringify(edges))
  }
})
