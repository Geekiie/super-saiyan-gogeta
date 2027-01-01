import test from 'node:test'
import assert from 'node:assert/strict'
import {createTravel} from '../game/haven/dunlinTravel.js'
import {createRoute} from '../game/haven/wayfinding.js'
import {createLatchTerrain} from '../game/haven/latchSurvey.js'
import {sites} from '../game/haven/fieldCamera.js'

test('Latch survey keeps wet feet on the ledge and the open arches clear of land',()=>{
  const t=createLatchTerrain()
  assert.equal(t.walkable(t.spawn.x,t.spawn.z),true)
  for(const {x,z,id} of t.landmarks)assert.ok(t.walkable(x,z),id)
  for(const h of t.houses) {
    assert.ok(!t.walkable(h.x,h.z))
    assert.ok(!t.walkable(h.x,h.z+h.d/2))
    assert.ok(t.walkable(h.x,h.z+h.d/2+.75))
  }
  for(const [x,z] of [[0,-10.5],[0,-15],[-19.8,-11],[-7,15],[9,-7],[23,-12],
    [-13.65,5.78],[-8.35,5.78],[-32.1,9],[32,5],[NaN,9],[0,Infinity],['0',9]]) {
    assert.equal(t.walkable(x,z),false,x+','+z)
  }
  for(const path of [...t.routes,t.trail]){
    for(let j=1;j<path.length;j++){
      const [x,z]=path[j-1],[u,v]=path[j]
      const n=Math.ceil(Math.hypot(u-x,v-z)*10)
      let last=t.ground(x,z)
      for(let i=0;i<=n;i++){
        const a=x+(u-x)*i/n,b=z+(v-z)*i/n
        assert.ok(t.walkable(a,b),'lost the walkway at '+a+','+b)
        const y=t.ground(a,b)
        assert.ok(y>=1.19&&y<3.61&&Math.abs(y-last)<.05)
        last=y
      }
    }
  }
})

test('Latch walks the actual controller to each landing and back to Dunlin',()=>{
  const t=createLatchTerrain()
  const walking=createTravel(t)
  const local=walking.player
  const remote=createTravel(t)
  const stop=id=>t.landmarks.find(p=>p.id===id)
  for(const id of ['gantry','finch','skiff','arch','ledge','loft','windray','dyer','exit']){
    const destination=stop(id)
    const plan=createRoute(t,local,destination)
    let frame=0
    for(;frame<1800;frame++){
      const input=plan.input(local)
      if(!input)break
      walking.step(1/60,input)
      if(frame%6===0)assert.ok(remote.receive(local))
      remote.step(1/60)
      assert.ok(t.walkable(remote.partner.x,remote.partner.z))
      assert.ok(t.walkable(local.x,local.z))
    }
    assert.ok(!plan.failed&&frame<1800,'failed to reach '+id)
    assert.equal(walking.closest()?.id,id)
    assert.ok(Math.hypot(destination.x-local.x,destination.z-local.z)<.1)
  }
})

test('The Windray can dive across a level sea watch with two keepers on deck',()=>{
  const t=createLatchTerrain()
  const mark=t.landmarks.find(p=>p.id==='windray')
  assert.deepEqual(mark,{id:'windray',name:'The Windray',x:23,z:-16})
  assert.deepEqual(sites.latch.origin,{x:mark.x,z:mark.z,y:t.ground(mark.x,mark.z)})
  assert.equal(t.walkable(28.48,-19.4),false)
  for(const z of [-17.65,-16,-15.94,-15.25,-14.5])for(let x=18.5;x<=27.5;x+=.125){
    assert.equal(t.ground(x,z),3.6)
    assert.ok(t.walkable(x,z),'blocked watch at '+x+','+z)
  }
  const floor=t.landmarks.find(p=>p.id==='loft')
  const stops=[sites.latch.home,sites.latch.stand,{x:21,z:-17.65},{x:19.27,z:-17.65}]
  for(const keeper of stops)for(const from of [floor,t.spawn]){
    const route=createRoute(t,from,keeper)
    const guide=createTravel(t,{spawn:from})
    for(let i=0;i<1800;i++){
      const input=route.input(guide.player)
      if(!input)break
      guide.step(1/60,input)
      if(from===floor)assert.equal(guide.player.y,3.6)
    }
    assert.ok(!route.failed)
    assert.ok(Math.hypot(keeper.x-guide.player.x,keeper.z-guide.player.z)<.1)
  }
})

test('Each stair climbs from quay to loft and permits a full speed descent',()=>{
  const t=createLatchTerrain()
  for(const x of [19,28]){
    for(const hz of [30,60,144]){
      const travel=createTravel(t,{spawn:{x,z:6}})
      for(const direction of [-1,1]){
        let y=travel.player.y
        for(let f=0;f<hz*1.5;f++){
          const next=travel.step(1/hz,{down:direction,run:true})
          assert.ok((y-next.y)*direction>=-1e-6)
          assert.ok(Math.abs(y-next.y)<.081)
          y=next.y
        }
        assert.equal(y,direction<0?3.6:1.2)
      }
    }
  }
  // Walk against the north rail for a second. Even with a dropped frame
  // there must be no leap from a landing onto the reflection itself.
  const travel=createTravel(t,{spawn:{x:0,z:-6}})
  for(let i=0;i<4;i++)travel.step(.25,{down:-1,run:true})
  assert.ok(travel.player.z> -7.62&&travel.player.z< -7.55)
  assert.equal(travel.player.speed,0)
  assert.equal(travel.receive({x:0,z:-10.5,yaw:0,speed:0}),false)
})
