import test from 'node:test'
import assert from 'node:assert/strict'
import {createTravel} from '../game/haven/dunlinTravel.js'
import {createDunlinTerrain} from '../game/haven/dunlin.js'

const flat={spawn:{x:0,z:0},walkable:()=>true,ground:()=>0}
const near=(a,b,tolerance=1e-7)=>assert.ok(Math.abs(a-b)<=tolerance,`${a} should be near ${b}`)
function hold(travel,input,frames=60,fps=60) {
  for (let i=0;i<frames;i++) travel.step(1/fps,input)
  return travel.player
}

test('walking, running, diagonal normalization, analog input and quick braking',()=>{
  const t=createTravel(flat)
  const p=t.step(1/60,{right:1})
  assert.ok(p.x>0)
  hold(t,{right:1},4)
  assert.ok(p.speed>3)
  hold(t,{right:1})
  near(p.speed,3.2)
  near(p.yaw,Math.PI/2)
  hold(t,{right:1,down:-1,run:true})
  near(p.speed,5.6)
  near(p.yaw,3*Math.PI/4)
  const x=p.x, z=p.z
  hold(t,{right:1,down:-1,run:true})
  near(Math.hypot(p.x-x,p.z-z),5.6)
  hold(t,{},6)
  assert.equal(p.speed,0)
  const from=p.z
  hold(t,{down:.5})
  near(p.yaw,0)
  near(p.speed,1.6)
  near(p.z-from,1.6,.04)
})

test('deterministic ticks and even camera motion across 24–500 Hz',()=>{
  const path=[
    {right:.5,down:.3},{right:-1,down:-.75,run:true},{right:-.6,down:1},
    {right:1,run:true},{down:-1,run:true},{right:.4,down:-1},{right:1},{}
  ]
  let baseline
  for (const fps of [24,30,60,90,120,144,165,240,500]) {
    const t=createTravel(createDunlinTerrain())
    const frames=path.map(input=>({...hold(t,input,fps,fps)}))
    baseline??=frames
    assert.deepEqual(frames,baseline)
    const straight=createTravel(flat), input={right:1,run:true}
    hold(straight,input,fps,fps)
    for (let i=0;i<fps;i++) {
      const x=straight.player.x
      near((straight.step(1/fps,input).x-x)*fps,5.6)
    }
  }
})

test('walls permit sliding, respect speed, and stop at inside corners and steep drops',()=>{
  const t=createTravel({...flat,walkable:(x,z)=>x<1&&z<3,ground:(_,z)=>z<0?-2:0})
  const input={right:1,down:1,run:true}
  const p=hold(t,input,30)
  assert.ok(p.x>.98 && p.x<1)
  assert.ok(p.z>1.8)
  near(p.speed,5.6/Math.SQRT2)
  hold(t,input)
  assert.ok(p.z>2.98 && p.z<3)
  near(p.speed,0)
  hold(t,{down:-1,run:true})
  assert.ok(p.z>=0 && p.z<.02)
  assert.equal(p.y,0)
  near(p.speed,0)
})

test('a 144 Hz camera does not hitch when leaving the end of a wall',()=>{
  const t=createTravel({...flat,spawn:{x:1.06,z:0},walkable:(x,z)=>x<=0||z<=0})
  for(let i=0;i<90;i++){
    const {x,z}=t.player
    const p=t.step(1/144,{right:-.968,down:.249,run:true})
    assert.ok(p.x<=0 || p.z<=0)
    assert.ok(Math.hypot(p.x-x,p.z-z)<=5.6/144+1e-7)
  }
  assert.ok(t.player.z>0)
})

test('an offset shoulder glides around a circular trunk without teleporting or stalling',()=>{
  const tree={x:0,z:0,rx:1}
  const t=createTravel({...flat,spawn:{x:-2,z:.2},walkable:(x,z)=>x*x+z*z>=1,
    circleAt:(x,z)=>x*x+z*z<1?tree:null})
  for(let i=0;i<300;i++){
    const {x,z}=t.player
    const p=t.step(1/144,{right:1})
    assert.ok(Math.hypot(p.x,p.z)>=1)
    assert.ok(Math.hypot(p.x-x,p.z-z)<=3.2/144+1e-7)
  }
  assert.ok(t.player.x>2)
  near(t.player.z,1,.01)
})

test('the canal blocks crossing except along the two arched bridges',()=>{
  const terrain=createDunlinTerrain()
  const t=createTravel(terrain)
  const p=hold(t,{right:1,run:true})
  assert.ok(p.x<-4.5 && p.x>-4.6)
  assert.equal(p.y,terrain.ground(p.x,p.z))
  for(const z of [5,-10]){
    assert.equal(t.teleport(-5,z),true)
    const base=p.y
    let high=base
    for(let i=0;i<120;i++){
      const y=p.y
      t.step(1/60,{right:1,run:true})
      assert.ok(terrain.walkable(p.x,p.z))
      near(p.y,terrain.ground(p.x,p.z))
      assert.ok(Math.abs(p.y-y)<.04)
      high=Math.max(high,p.y)
    }
    assert.ok(p.x>5)
    assert.ok(high-base>.7)
    near(p.y,base)
  }
})

test('all authored landmarks can be reached from spawn using movement input',()=>{
  const terrain=createDunlinTerrain()
  // Flood the town with a 25 cm clearance grid, then follow the actual
  // route with analog input. A connected grid alone cannot verify movement.
  const queue=[terrain.spawn]
  const id=(x,z)=>x+'|'+z
  const seen=new Map([[id(terrain.spawn.x,terrain.spawn.z),terrain.spawn]])
  for (const p of queue) {
    for (const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]) {
      const x=p.x+dx*.25,z=p.z+dz*.25
      if (!seen.has(id(x,z)) && terrain.walkable(x,z)) {
        const next={x,z,parent:p,dx,dz}
        seen.set(id(x,z),next)
        queue.push(next)
      }
    }
  }
  assert.ok(terrain.landmarks.length>=12)
  for (const landmark of terrain.landmarks) {
    const t=createTravel(terrain), player=t.player
    let node=seen.get(id(Math.round(landmark.x*4)/4,Math.round(landmark.z*4)/4))
    assert.ok(node,'No route to '+landmark.id)
    const path=[node]
    while(node.parent){
      if (node.dx!==node.parent.dx || node.dz!==node.parent.dz) path.unshift(node.parent)
      node=node.parent
    }
    for (const target of path) {
      const distance=()=>Math.hypot(target.x-player.x,target.z-player.z)
      const limit=120+Math.ceil(15*distance())
      let i=0
      while(distance()>.015 && ++i<=limit){
        const scale=1/Math.max(.6,distance())
        t.step(1/60,{right:(target.x-player.x)*scale,down:(target.z-player.z)*scale,run:true})
        assert.ok(terrain.walkable(player.x,player.z))
        near(player.y,terrain.ground(player.x,player.z))
      }
      assert.ok(distance()<=.015,'Stalled on the way to '+landmark.id)
    }
    assert.equal(t.closest(),landmark)
  }
})

test('proximity uses actual points, nearest distance, stable ties and line of sight',()=>{
  const t=createTravel({...flat,walkable:x=>x<.3 || x>.8})
  const wall={id:'behind',x:1,z:0}, a={id:'a',x:0,z:2}, b={id:'b',x:0,z:-2}
  assert.equal(t.closest([wall,a,b]),a)
  assert.equal(t.closest([a,wall,b],1.99),null)
  assert.equal(t.closest([wall,b,a],2),b)
  assert.equal(t.closest([null,{x:NaN,z:1}]),null)
  assert.equal(t.closest([a],-1),null)
  assert.equal(t.closest([{x:0,z:0}],0).z,0)
})

test('teleports, stall recovery and invalid inputs leave a legal pose',()=>{
  const terrain=createDunlinTerrain()
  const t=createTravel(terrain,{spawn:{x:0,z:0}})
  assert.equal(t.player.x,terrain.spawn.x)
  const start={...t.player}
  for(const bad of [NaN,Infinity,-Infinity,'3',null]){
    assert.equal(t.teleport(bad,7),false)
    t.step(bad,{right:1})
    t.step(1/60,{right:bad,down:bad})
  }
  assert.deepEqual(t.player,start)
  t.step(10,{right:1,run:true})
  assert.ok(t.player.x-start.x<=5.6*.25)
  assert.ok(t.teleport(1,5,Math.PI))
  assert.equal(t.player.y,terrain.ground(1,5))
  t.step(1/60)
  near(t.player.speed,0)
  near(t.player.yaw,Math.PI)
  assert.throws(()=>createTravel({...flat,walkable:()=>false}),RangeError)
})

test('a remote proxy interpolates positions, resamples elevation and turns by the shortest arc',()=>{
  const terrain={...flat,ground:(x,z)=>.2*x*x}
  const t=createTravel(terrain)
  assert.equal(t.partner,null)
  const a={x:0,z:0,yaw:Math.PI-.1,speed:2}
  const b={x:1,z:0,yaw:-Math.PI+.1,speed:4}
  assert.equal(t.receive(a),true)
  t.step(.1)
  assert.equal(t.receive(b),true)
  t.step(.05)
  near(t.partner.x,.5)
  near(t.partner.y,.05)
  near(Math.abs(t.partner.yaw),Math.PI)
  near(t.partner.speed,3)
  t.step(.15)
  near(t.partner.x,1)
  near(t.partner.speed,0)
  t.step(1.81)
  assert.equal(t.partner,null)
})

test('a late snapshot on a long staircase keeps the partner moving up the incline',()=>{
  const t=createTravel({...flat,ground:(x,z)=>z*.47})
  t.receive({x:0,z:0,yaw:0,speed:5})
  t.step(.3)
  t.receive({x:0,z:1.5,yaw:0,speed:5})
  t.step(.05)
  near(t.partner.z,1.25)
  near(t.partner.y,1.25*.47)
  near(t.partner.speed,5)
})

test('a rounded peer location in the narrow angle between a tree and wall recovers onto the path',()=>{
  const terrain={...flat,walkable:(x,z)=>x>=-.51 && x*x+z*z>=.36}
  const t=createTravel(terrain,{spawn:{x:1,z:0}})
  assert.ok(t.receive({x:-.51,z:.316,yaw:0,speed:0}))
  const {x,z}=t.partner
  assert.ok(terrain.walkable(x,z))
  assert.ok(Math.hypot(x+.51,z-.316)<.002)
})

test('proxy rejects malformed samples, tolerates rounding, handles reconnects and stops on disconnect',()=>{
  const t=createTravel({...flat,walkable:x=>x<1})
  const packet={x:0,z:2,yaw:0,speed:1}
  assert.ok(t.receive(packet))
  for(const fields of [{x:6},{speed:NaN},{speed:-1},{z:NaN},{yaw:'2'},{x:Infinity}])
    assert.equal(t.receive({...packet,...fields}),false)
  assert.equal(t.partner.x,0)
  assert.ok(t.receive({...packet,x:1.0003,speed:10}))
  t.step(.2)
  assert.ok(t.partner.x<1 && t.partner.x>.998)
  assert.ok(t.partner.speed<=5.6)
  assert.ok(t.receive({...packet,z:9}))
  assert.equal(t.partner.z,9)
  assert.ok(t.receive(null))
  assert.equal(t.partner,null)
})
