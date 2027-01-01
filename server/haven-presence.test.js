import test from 'node:test'
import assert from 'node:assert/strict'
import { handleHaven } from './haven.js'

function room() {
  const p={world:'haven'},other={world:'haven'},messages=[]
  const peer={deserializeAttachment:()=>other}
  const socket={serializeAttachment:next=>Object.assign(p,next)}
  const send=(to,m)=>{ assert.equal(to,peer);messages.push(m) }
  const pose={type:'haven',op:'travel',x:-9,z:9,speed:4,yaw:2,zone:'dunlin',weapon:'hammer'}
  const walk=(changes={},now=10)=>handleHaven(socket,p,peer,{...pose,...changes},now,send)
  return {p,other,walk,messages,pose}
}

test('A travel clasp is strictly cosmetic and limited to the three known designs',()=>{
  const {walk,pose,p,messages}=room()
  for(const relic of [1,2,3,0,4,'1',{},1.2])walk({relic},100+messages.length*100)
  assert.deepEqual(messages,[...[1,2,3].map(relic=>({...pose,relic})),...Array(5).fill(pose)])
  assert.equal(p.relic,undefined)
  assert.equal(p.haven,undefined)
})

test('Dunlin only forwards the cosmetic pose to another Haven traveller',()=>{
  const {walk,pose,other,p,messages}=room()
  walk({token:12,quest:'won',stats:{hp:100},audio:'private',name:'unknown'})
  walk({zone:'away'})
  other.world='night'
  walk()
  p.world='arena'
  other.world='haven'
  walk()
  assert.deepEqual(messages,[pose,{type:'haven',op:'travel',zone:'away'}])
  assert.equal(p.haven,undefined)
})

test('Dunlin presence rejects water, buildings, bogus velocities, weapons and zones',()=>{
  const {walk,messages}=room()
  for(const bad of [{x:0,z:0},{x:-16,z:-3},{x:NaN},{z:'9'},{speed:Infinity},{speed:7},{yaw:4},
    {zone:'tavern',x:-30},{zone:'mill',z:50},{weapon:null},{weapon:'other'},{zone:'arena'}]) walk(bad)
  assert.equal(messages.length,0)
  walk({x:0,z:5})
  walk({x:0,z:2,zone:'tavern'})
  walk({x:0,z:1.55,zone:'mill'})
  assert.deepEqual(messages.map(m=>m.zone),['dunlin','tavern','mill'])
})

test('Dunlin pose traffic is rate limited independently of duet inputs',()=>{
  const {walk,messages,p}=room()
  p.haven={token:5,expires:40000,seq:8}
  for(let t=10;t<1010;t++) walk({},t)
  assert.ok(messages.length>=20&&messages.length<=23)
  assert.deepEqual(p.haven,{token:5,expires:40000,seq:8})
})
