import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createAlderTerrain} from '../game/haven/alder.js'
import {createTravel} from '../game/haven/dunlinTravel.js'

test('Alder Run • every landmark is walkable, discoverable, and in one connected district',()=>{
  const terrain=createAlderTerrain()
  const actor=createTravel(terrain)
  assert.deepEqual(terrain.landmarks.map(p=>p.id),['exit','eda','kiln','spoons','seam','sluice','eyrie'])
  assert.equal(actor.closest(),null)
  assert.ok(terrain.ground(20,-28)-actor.player.y>12)
  for (const {x,z,id} of terrain.landmarks) {
    assert.ok(actor.teleport(x,z),id)
    assert.equal(actor.closest()?.id,id)
  }
  // Flood-fill the terrain at a quarter metre. In particular this catches
  // pockets between roots and piers that might strand a returning player.
  const grid=new Set()
  const key=(x,z)=>4*(x+35)*256+4*(z+32)
  for (let x=-35;x<=35;x+=.25) for (let z=-32;z<=29;z+=.25) {
    if (!terrain.walkable(x,z)) continue
    assert.ok(Number.isFinite(terrain.ground(x,z)))
    grid.add(key(x,z))
  }
  const pending=[key(terrain.spawn.x,terrain.spawn.z)]
  assert.ok(grid.size>50000)
  while (pending.length) {
    const k=pending.pop()
    if (grid.delete(k)) pending.push(k+1,k-1,k+256,k-256)
  }
  assert.equal(grid.size,0)
})

test('Alder Run • reconnects cannot put a player inside a prop, cliff or false passage',()=>{
  const t=createAlderTerrain()
  const actor=createTravel(t)
  const solids=[[-20,6.5],[-27,4],[-15,7],[20,-29.8],[-11,-20.3],[6,-6.24],
    [-25,-17],[-32,-13],[20,-31],[35.01,0],[0,29.1],[20,-32.1]]
  for (let x=-30;x<36;x+=12) solids.push([x,-8])
  for (const {x,z} of [...t.trees,...t.ways]) solids.push([x,z])
  for (const bad of [NaN,Infinity,'0',null,undefined]) solids.push([bad,13],[2,bad])
  for (const [x,z] of solids) {
    assert.equal(t.walkable(x,z),false,x+','+z)
    assert.equal(actor.receive({x,z,speed:0,yaw:0}),false)
    assert.equal(actor.teleport(x,z),false)
  }
})

test('Alder Run • stream is solid except for the two spans and deck rails stop a sprint',()=>{
  const t=createAlderTerrain(),actor=createTravel(t)
  for (let i=-3200;i<=2900;i++) {
    const z=i/100
    const b=t.crossings.find(bridge=>Math.abs(z-bridge.z)<bridge.half-.3+1e-6)
    for (const f of [-.83,0,.83]) {
      const x=t.stream(z)+f*t.width(z)
      if (!b) assert.equal(t.walkable(x,z),false,x+','+z)
    }
  }
  for(const {z,half} of t.crossings){
    const x=t.stream(z)
    assert.ok(t.ground(x,z)>t.run(z)+1)
    for (const sign of [-1,1]) {
      assert.ok(actor.teleport(x,z))
      for (let i=0;i<45;i++) actor.step(1/60,{run:true,down:sign})
      assert.ok(Math.abs((actor.player.z-z)*sign-(half-.3))<.025)
    }
  }
})

test('Alder Run • a player can run every painted road in both directions at 30 and 144 Hz',()=>{
  const t=createAlderTerrain(),actor=createTravel(t)
  for (const hz of [30,144]) for (const way of t.routes) {
    // The approach is drawn south of the return gate. Start just inside.
    const road=way.map(([x,z])=>[x,Math.min(z,28)])
    for (let dir=0;dir<2;dir++) {
      assert.ok(actor.teleport(...road[0]))
      for (const [x,z] of road.slice(1)) {
        const {player}=actor
        const distance=()=>Math.hypot(x-player.x,z-player.z)
        const limit=Math.ceil(hz*(distance()/5+1))
        for (let i=0;i<limit&&distance()>.15;i++) {
          const d=distance(),before=player.y
          actor.step(1/hz,{right:(x-player.x)/d,down:(z-player.z)/d,run:true})
          assert.ok(Math.abs(player.y-before)<.25)
        }
        assert.ok(distance()<=.15,'blocked near '+x+','+z+' at '+hz+' Hz')
      }
      road.reverse()
    }
  }
})
