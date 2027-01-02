import test from 'node:test'
import assert from 'node:assert/strict'
import * as catalog from '../game/haven/catalog.js'
import {chart} from '../game/haven/bellhart.js'
import {arrange} from '../game/haven/quantum.js'
import {arrangeFive} from '../game/haven/bellhartFive.js'
import {createJudge} from '../game/haven/timing.js'
import {createObserver,readPerformance} from '../game/haven/observe.js'
import {performanceEvent} from './haven-presence.js'

const solo={id:chart.id,version:chart.version,weapon:'longsword',keys:5}
const win={type:'haven',op:'performance',kind:'pose',run:1,seq:1,age:0,weapon:'longsword',pose:'playing'}
const strike={lane:4,grade:'perfect',defense:false,phase:'tap'}

function room(){
  const events=[],packets=[]
  let clock=20000,record={world:'haven'}
  const live={online:true,peer:true}
  const socket={serializeAttachment:p=>{record=structuredClone(p)}}
  const peer={deserializeAttachment:()=>({world:'haven'})}
  const viewer={channel:live}
  const watch=()=>createObserver(viewer,{catalog,now:()=>clock,strike:e=>events.push(e)})
  let client=watch()
  function send(msg){
    performanceEvent(socket,structuredClone(record),peer,JSON.parse(JSON.stringify(msg)),clock,(_,m)=>{
      const text=JSON.stringify(m)
      assert.ok(text.length<256)
      packets.push(m)
      client.receive(JSON.parse(text))
    })
    return true
  }
  const performer={channel:{...live,send}}
  const play=()=>createObserver(performer,{catalog,now:()=>clock})
  let actor=play()
  return {send,events,packets,
    get actor(){return actor},get client(){return client},
    remount(){actor=play();client=watch()},
    tick(dt,art){clock+=dt;client.update(dt/1000);actor.update(dt/1000,0,art)}
  }
}

test('Bellhart fifth lane survives every public weapon, all attacks and held releases without aliasing',()=>{
  for(const base of [chart,...['longsword','daggers','hammer'].map(weapon=>arrange(chart,{weapon,seed:47}))]){
    const score=arrangeFive(base),r=room()
    assert.ok(r.actor.start(base===chart?solo:{chart:score}))
    assert.equal(r.client.watching.keys,5)
    const judge=createJudge(score,{onJudge:e=>r.actor.strike(e)})
    let last=0
    const edges=score.notes.flatMap(n=>[[n.time,n.lane,true],[n.end??n.time+50,n.lane,false]])
    for(const [at,lane,down] of edges.sort(([a],[b])=>a-b)){
      while(at-last>200){r.tick(200);last+=200}
      if(last<at)r.tick(at-last)
      last=at
      if(down)judge.press(lane,at)
      else judge.release(lane,at)
    }
    assert.ok(judge.finish().fullCombo)
    assert.ok(r.events.some(e=>e.lane===4))
    assert.deepEqual(r.events,judge.events.map(({lane,phase,grade,defense})=>({lane,phase,grade,defense})))
    r.actor.finish(true,true,true)
    assert.equal(r.client.watching.fullCombo,true)
    r.actor.stop()
    assert.ok(r.packets.every(m=>m.keys===5))
    assert.equal(r.client.watching,null)
  }
})

test('The room and the viewer bind lane count for the entire run and retain legacy four-key packets',()=>{
  const r=room()
  assert.ok(r.actor.start({chart}))
  assert.deepEqual(r.packets,[win])
  assert.equal(r.actor.strike(strike),false)
  const extra={...win,keys:5,seq:3}
  for(const packet of [extra,{...extra,kind:'strike',event:strike},{...extra,kind:'stop'}]){
    r.send(packet)
    r.client.receive(packet)
  }
  assert.deepEqual(r.packets,[win])
  assert.deepEqual(r.events,[])
  assert.equal(r.client.watching.id,'bellhart')
  r.actor.stop()
  assert.ok(r.actor.start(solo))
  const short={...win,run:2,seq:3}
  for(const packet of [short,{...short,kind:'strike',event:{...strike,lane:0}},{...short,kind:'stop'}]){
    r.send(packet)
    r.client.receive(packet)
  }
  assert.equal(r.client.watching.keys,5)
  assert.equal(r.packets.length,3)
  r.actor.strike(strike)
  assert.deepEqual(r.events,[strike])
  r.actor.stop()
  assert.equal(r.client.watching,null)
  for(const edit of [{keys:3},{keys:4.5},{keys:6},{keys:7},{keys:'5'},{keys:null},
      {id:'windray'},{id:'dredger'},{id:'local'},{version:3}]){
    assert.equal(readPerformance({...win,...solo,...edit},catalog),undefined)
    assert.equal(r.actor.start({...solo,...edit}),false)
  }
  for(const lane of [-1,5,4.5,'4',null]){
    assert.equal(readPerformance({...extra,kind:'strike',event:{...strike,lane}},catalog),undefined)
  }
  for(const edit of [{practice:true},{local:true},{replay:{}},{duet:true},{lesson:true}]){
    assert.equal(r.actor.start({chart:arrangeFive(chart),...edit}),false)
  }
})

test('Only active seal and its animation age cross the socket, never a loadout, power or activation time',()=>{
  const r=room()
  r.actor.start(solo)
  const raw={active:0,start:2440,time:2465.87,mask:13,sp:60,uses:1,until:12440}
  r.tick(20,raw)
  assert.deepEqual(r.packets.at(-1),{...win,seq:2,keys:5,age:.02,art:{active:0,ms:25}})
  r.tick(0,{...raw,time:2497})
  assert.ok(r.client.watching.paused)
  r.client.update(.5)
  assert.deepEqual(r.client.watching.art,{active:0,start:0,time:57,until:10000})
  r.remount()
  r.tick(50,{...raw,time:2547})
  r.actor.strike({...strike,ghost:true,grade:'miss',damageTaken:10,private:'hidden'})
  assert.equal(r.client.watching.art,undefined)
  assert.deepEqual(r.events[0],{...strike,ghost:true,grade:'miss'})
  r.tick(100)
  r.tick(760,{active:3,time:17002,start:12500})
  r.actor.strike({...strike,defense:true,bonus:60,damageDealt:5})
  assert.deepEqual(r.events[1],{...strike,defense:true,bonus:true})
  r.tick(100,{active:3,time:17102,start:12500})
  assert.equal(r.client.watching.art.time,4602)
  r.tick(800,{active:3,time:22480,start:12500})
  r.client.update(.03)
  assert.equal(r.client.watching.art,undefined)
  r.tick(500,{active:2,time:25000,start:24500})
  assert.equal(r.client.watching.art.active,2)
  r.actor.finish(false,true)
  assert.equal(r.client.watching.art,undefined)
  assert.ok(r.client.watching.finished)
})

test('Cosmetic inputs are bounded, have no scoring payload and leave terminal poses clean',()=>{
  for(const art of [null,{}, {active:4,ms:0},{active:-1,ms:0},{active:1.25,ms:1},
      {active:2,ms:10000},{active:0,ms:-100},{active:3,ms:'5'},{active:2,ms:Infinity}]){
    assert.deepEqual(readPerformance({...win,art},catalog),win)
  }
  const art={active:1,ms:0}
  const boss={...win,id:'dredger',version:1,age:60,ms:54000}
  assert.deepEqual(readPerformance({...boss,art:{...art,mask:14,sp:60}},catalog),{...boss,art})
  assert.equal(readPerformance({...boss,art,pose:'ferry'},catalog).art,undefined)
  const five={...win,keys:5,kind:'strike'}
  for(const patch of [{ghost:true},{bonus:40},{bonus:{}},{bonus:true,grade:'miss'},
      {bonus:true,defense:true,grade:'great'}]){
    const hit=readPerformance({...five,event:{...strike,...patch}},catalog).event
    assert.equal(hit.ghost,undefined)
    assert.equal(hit.bonus,undefined)
  }
})
