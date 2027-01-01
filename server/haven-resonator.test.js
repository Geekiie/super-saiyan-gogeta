import test from 'node:test'
import assert from 'node:assert/strict'
import {createTravel} from '../game/haven/dunlinTravel.js'
import {createRoute} from '../game/haven/wayfinding.js'
import {createResonatorTerrain} from '../game/haven/resonator.js'

test('Sounding vault landmarks are reachable without contacting the flooded channel',()=>{
  const terrain=createResonatorTerrain(), traveller=createTravel(terrain)
  assert.equal(terrain.id,'resonator')
  assert.deepEqual(terrain.landmarks.map(p=>p.id),['exit','bells'])
  assert.equal(traveller.closest(),null)
  for(const [x,z] of [[0,-2],[0,6.37],[.98,6],[3.5,0],[-2.6,-.9],[2.8,4.2],[NaN,1],[1,Infinity],['0',0],[0,null]]){
    assert.equal(terrain.walkable(x,z),false)
    assert.equal(traveller.receive({x,z,yaw:0,speed:1}),false)
  }
  for(const x of [-1.24,0,1.24]){
    assert.ok(traveller.teleport(x,3.5,Math.PI))
    for (let i=0;i<90;i++){
      traveller.step(1/60,{down:-1})
      assert.ok(terrain.walkable(traveller.player.x,traveller.player.z))
    }
    assert.equal(traveller.closest()?.id,'bells')
    assert.ok(traveller.receive({...traveller.player}))
    assert.equal(traveller.partner.y,0)
  }
})

test('Vault navigation returns through the narrow gangway at high and low frame rates',()=>{
  const terrain=createResonatorTerrain()
  const [door,bells]=terrain.landmarks
  for(const spawn of [terrain.spawn,{x:3.22,z:1.21},{x:-2.68,z:3.25}])for(const hz of [12,60,144]){
    const t=createTravel(terrain,{spawn})
    for (const point of [door,bells,door]){
      const route=createRoute(terrain,t.player,point)
      for(let i=0;i<hz*5;i++){
        const input=route.input(t.player)
        if(!input)break
        t.step(1/hz,input)
        assert.ok(terrain.walkable(t.player.x,t.player.z))
        assert.equal(t.player.y,0)
      }
      assert.equal(route.failed,false)
      assert.ok(Math.hypot(point.x-t.player.x,point.z-t.player.z)<.1)
      assert.equal(t.closest()?.id,point.id)
    }
  }
})
