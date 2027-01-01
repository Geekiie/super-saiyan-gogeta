import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chart} from '../game/haven/bellhart.js'
import {chart as windray} from '../game/haven/windray.js'
import {chart as dredger} from '../game/haven/dredger.js'
import {arrange} from '../game/haven/quantum.js'
import {arrangeFive} from '../game/haven/bellhartFive.js'
import {createJudge} from '../game/haven/timing.js'
import {createEnsemble} from '../game/haven/ensemble.js'
import {handleHaven} from './haven.js'

// Real client and room protocols with an isolated clock and in-memory storage.
// Every packet makes a JSON round trip, even the final two personal reports.
function duet(){
  let now=100000
  const db=new Map()
  const storage={kv:{
    get:k=>structuredClone(db.get(k)),put:(k,v)=>db.set(k,structuredClone(v)),delete:k=>db.delete(k)
  },setAlarm(){}}
  function wire(packet){
    const json=JSON.stringify(packet)
    assert.ok(Buffer.byteLength(json)<=512,json)
    return JSON.parse(json)
  }
  const seats=[0,1].map(slot=>({
    data:{slot,world:'haven'},sent:[],received:[],
    serializeAttachment(v){this.data=structuredClone(v)},
    deserializeAttachment(){return structuredClone(this.data)}
  }))
  for(const [index,seat] of seats.entries()){
    const send=seat.send=packet=>{
      const message=wire(packet)
      seat.sent.push(message)
      handleHaven(seat,seat.deserializeAttachment(),seats[1-index],message,now,(who,response)=>{
        const reply=wire(response)
        who.received.push(reply)
        who.intercept?.(reply)
        who.app.receive(reply)
      },storage)
      return true
    }
    const state={channel:{online:true,peer:true,send},havenConsent:Number.MAX_SAFE_INTEGER-1}
    seat.mount=()=>seat.app=createEnsemble(state,{now:()=>now,start:t=>seat.start=t,
      verdict:result=>seat.result=result,practiceProof:async()=>'0'.repeat(64)})
    seat.mount()
  }
  function begin(left,right){
    assert.ok(seats[0].app.ready(...left))
    assert.ok(seats[1].app.ready(...right))
    for(let i=0;i<2;i++){
      now+=200
      for(const seat of seats)seat.app.update()
    }
    now+=4000+left[0].finalImpact+250
  }
  return {a:seats[0],b:seats[1],begin,db}
}

function play(part,arts=0,relic=0){
  const judge=createJudge(part,{arts,relic})
  if(arts){
    assert.ok(judge.cast(2,1))
    assert.ok(judge.cast(3,11000))
  }
  // One lost guard, every other note Great. All three relics have measurable
  // effects even when the player's accuracy, loadout of arts and input match.
  const skip=part.notes.find(n=>n.defense)
  const edges=part.notes.filter(n=>n!==skip).flatMap(n=>[
    [n.time+32,n.lane,1],[(n.end??n.time+40)+32,n.lane,0]
  ])
  for(const [t,lane,down] of edges.sort((a,b)=>a[0]-b[0])){
    if(down)judge.press(lane,t)
    else judge.release(lane,t)
  }
  judge.finish()
  return judge
}

test('A guest can wear any one relic in a 5K duet with an unchanged 4K partner',()=>{
  const five=arrangeFive(arrange(chart,{weapon:'daggers',seed:0xffffffff}))
  const ordinary=play(chart),base=play(five,14)
  for(const relic of [1,2,3]){
    const {a,b,begin,db}=duet()
    begin([five,14,relic],[chart])
    assert.equal(a.start,b.start)
    assert.equal(a.data.haven.selection.relic,relic)
    assert.equal(a.received.find(m=>m.op==='start').relic,relic)
    assert.equal(a.sent.find(m=>m.op==='ready').relic,relic)
    a.mount()
    b.mount()
    assert.ok(b.app.submit(ordinary.replay()))
    assert.equal(db.size,1)
    assert.equal(a.app.submit(base.replay()),false)
    const equipped=play(five,14,relic)
    assert.ok(a.app.submit(equipped.replay()))
    assert.equal(a.sent.find(m=>m.op==='submit').meta.relic,relic)
    assert.equal(db.size,0)
    assert.ok(a.result.verified&&b.result.verified)
    assert.equal(a.result.personal.score,base.stats.score)
    assert.equal(a.result.personal.hp,base.stats.hp+2-relic)
    assert.equal(a.result.personal.contribution,equipped.work/equipped.staminaTarget)
    assert.notEqual(a.result.personal.contribution,base.work/base.staminaTarget)
    assert.equal(b.result.personal.contribution,ordinary.work/ordinary.staminaTarget)
    assert.deepEqual(a.result.personal,b.result.partner)
    assert.ok([...b.sent,...b.received].every(m=>!JSON.stringify(m).includes('"relic"')))
  }
})

test('Independent guard gear can turn a close Dredger duet while preserving both scores',()=>{
  const part=arrange(dredger,{weapon:'longsword',seed:0xffffffff})
  for(const relic of [1,3]){
    const {a,b,begin}=duet()
    begin([part,14,1],[part,14,relic])
    const first=play(part,14,1),second=play(part,14,relic)
    assert.deepEqual(first.replay().inputs,second.replay().inputs)
    assert.ok(a.app.submit(first.replay()))
    assert.ok(b.app.submit(second.replay()))
    assert.equal(a.result.verified,true)
    assert.equal(a.result.victory,relic===3)
    assert.equal(a.result.personal.score,b.result.personal.score)
    for(const [seat,judge] of [[a,first],[b,second]]){
      for(const key of ['hp','stamina','accuracy','score'])assert.equal(seat.result.personal[key],judge.stats[key])
      assert.equal(seat.result.personal.contribution,judge.work/judge.staminaTarget)
    }
  }
})

test('A fully equipped 2048-input journal fits every current weapon, encounter and width',()=>{
  for(const song of [chart,windray,dredger])for(const weapon of ['longsword','hammer','daggers']){
    const variant=arrange(song,{weapon,seed:0xffffffff})
    for(const part of song===chart?[variant,arrangeFive(variant)]:[variant]){
      const {a,begin}=duet()
      begin([part,14,3],[song])
      const judge=createJudge(part,{arts:14,relic:3})
      // Exercise maximum upload sizes with key edges in the empty count-in.
      for(let i=0;i<1024;i++){
        judge.press(0,-5000+2*i)
        judge.release(0,-4999+2*i)
      }
      judge.finish()
      assert.ok(a.app.submit(judge.replay()))
      assert.equal(a.sent.find(m=>m.op==='submit').total,2048)
      assert.equal(a.sent.filter(m=>m.op==='edges').length,64)
      assert.equal(a.data.haven.complete,true)
    }
  }
})

test('Reject invalid, embedded or private relics before accepting an invitation or matching files',()=>{
  const song={id:chart.id,version:chart.version,keys:4,duration:chart.duration}
  const ready={type:'haven',op:'ready',token:1}
  for(const relic of [0,4,-1,1.5,null,false,'2',{},[1]]){
    const {a,b}=duet()
    if(relic!==0)assert.equal(a.app.ready(chart,0,relic),false)
    a.send({...ready,chart:song,relic})
    assert.equal(a.received.at(-1).reason,'chart')
    assert.equal(b.received.length,0)
  }
  const {a,b}=duet()
  assert.equal(a.app.ready({...chart,local:true,id:'local-1'},0,1),false)
  assert.equal(a.app.ready({...chart,relic:1}),false)
  a.send({...ready,chart:{...song,relic:1}})
  assert.equal(a.received.at(-1).reason,'chart')
  a.send({...ready,practice:1,relic:2})
  assert.equal(a.received.at(-1).reason,'chart')
  assert.equal(b.received.length,0)
  for(const seat of [a,b])seat.send({...ready,practice:1})
  a.send({...ready,op:'proof',count:90,keys:4,duration:chart.duration,proof:'0'.repeat(64),relic:1})
  for(const seat of [a,b])assert.equal(seat.received.at(-1).reason,'proof')
})

test('Changed gear cancels before launch and forged submissions invalidate both journals',()=>{
  const {a,begin}=duet()
  a.intercept=m=>{if(m.op==='start')m.relic=2}
  begin([chart,0,1],[chart])
  assert.equal(a.start,undefined)
  assert.equal(a.sent.at(-1).op,'cancel')
  for(const [worn,substitute] of [[0,1],[0,0],[1,undefined],[1,3],[1,'1']]){
    const {a,b,begin,db}=duet()
    begin([chart,0,worn],[chart])
    assert.ok(b.app.submit(play(chart).replay()))
    const altered={...play(chart,0,worn).replay(),relic:substitute}
    assert.equal(a.app.submit(altered),false)
    const {inputs,...meta}=altered
    a.send({type:'haven',op:'submit',token:a.data.haven.token,meta,total:inputs.length})
    assert.equal(db.size,0)
    for(const seat of [a,b])assert.equal(seat.result.verified,false)
  }
})

test('A second relic choice cannot ride a header or input chunk',()=>{
  for(const op of ['submit','edges']){
    const {a,b,begin,db}=duet()
    begin([chart,0,1],[chart])
    assert.ok(b.app.submit(play(chart).replay()))
    const {inputs,...meta}=play(chart,0,1).replay()
    const envelope={type:'haven',token:a.data.haven.token}
    a.send({...envelope,op:'submit',meta,total:inputs.length,...(op==='submit'&&{relic:2})})
    if(op==='edges'){
      const edges=inputs.slice(0,32).map(([t,lane,down])=>(t*1000+6000000)*8+lane*2+down)
      a.send({...envelope,op,offset:0,edges,relic:2})
    }
    assert.equal(db.size,0)
    for(const seat of [a,b])assert.equal(seat.result.verified,false)
  }
})
