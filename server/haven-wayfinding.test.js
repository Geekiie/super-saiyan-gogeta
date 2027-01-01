import test from 'node:test'
import assert from 'node:assert/strict'
import {createRoute} from '../game/haven/wayfinding.js'
import {createTravel} from '../game/haven/dunlinTravel.js'
import {createDunlinTerrain} from '../game/haven/dunlin.js'
import {createInteriorTerrain} from '../game/haven/interiors.js'
import {createAlderTerrain} from '../game/haven/alder.js'

const duel={x:41,z:6.06}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function walk(terrain,spawn,goal,frame,change) {
  const t=createTravel(terrain,{spawn}),p=t.player
  const route=createRoute(terrain,p,goal)
  const length=route.distance
  const error=()=>JSON.stringify({spawn,goal,x:p.x,z:p.z,left:route.distance})
  let elapsed=0,bridge=false,low=6
  for (let i=0;i<10000;i++) {
    const prev={x:p.x,z:p.z}
    change?.(i)
    const command=route.input(p)
    if (!command) break
    if (prev.x!==p.x || prev.z!==p.z) assert.fail('A direction request moved the player directly')
    assert.ok(Math.hypot(command.right,command.down)<=1+1e-8)
    const dt=frame(i)
    t.step(dt,command)
    elapsed+=dt
    assert.ok(terrain.walkable(p.x,p.z))
    assert.ok(dist(p,prev)<=dt*5.6+1e-6)
    if (elapsed>.4 && route.distance>1.5) low=Math.min(low,p.speed)
    if (Math.abs(p.x)<.33 && Math.abs(p.z-5)<1.7) bridge=true
    if (elapsed>35) assert.fail(error())
  }
  if (route.failed || dist(p,goal)>.09) assert.fail(error())
  assert.equal(route.distance,0)
  assert.equal(route.input(p),null)
  // Three idle frames at 12 Hz are enough for natural braking to stop.
  for (let i=0;i<3;i++) t.step(1/12,{})
  assert.equal(p.speed,0)
  assert.ok(dist(p,goal)<.15)
  return {length,elapsed,bridge,low}
}

test('The Bellhart shortcut runs the actual low bridge without cutting through scenery',()=>{
  const terrain=createDunlinTerrain()
  for (const rate of [10,12,30,60,144]) {
    const {length,elapsed,bridge,low}=walk(terrain,terrain.spawn,duel,()=>1/rate)
    assert.ok(bridge)
    assert.ok(length>50 && length<52)
    assert.ok(elapsed>=length/5.6-.1 && elapsed<9.6)
    assert.ok(low>4,'Keep running through the gentle turn onto the bridge')
  }
})

test('Every Dunlin landmark and tight approaches reach the fighting stance on foot',()=>{
  const terrain=createDunlinTerrain()
  const corners=[{x:-7.00282,z:14.91},{x:-27.12529,z:-13.81778},{x:49.8,z:3.4}]
  for (const spawn of [...terrain.landmarks,...corners]) {
    if (!terrain.walkable(spawn.x,spawn.z)) continue
    for (const fps of [12,30,144]) walk(terrain,spawn,duel,()=>1/fps)
  }
})

test('Off-grid starting positions, mixed frame times and autowalk in both interiors',()=>{
  let seed=18481
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const dt=()=>.001+random()*.099
  for (const zone of ['dunlin','mill','tavern']) {
    const town=zone==='dunlin'
    const terrain=town?createDunlinTerrain():createInteriorTerrain(zone)
    for (let n=0;n<80;n++) {
      let spawn
      do {
        spawn=town?{x:random()*82-31,z:random()*36-19.5}:{x:random()*14-7,z:random()*10-5}
      } while (!terrain.walkable(spawn.x,spawn.z))
      walk(terrain,spawn,town?duel:terrain.landmarks[n%terrain.landmarks.length],dt)
    }
  }
})

test('Every district lets players walk through the actual exit and watch beside the duel',()=>{
  const town=createDunlinTerrain(),seat={x:40.75,z:8.25}
  for (const rate of [12,60,144]) {
    for (const stage of [createAlderTerrain(),createInteriorTerrain('mill'),createInteriorTerrain('tavern')]) {
      const exit=stage.landmarks.find(p=>p.id==='exit')
      for(const start of stage.landmarks) walk(stage,start,exit,()=>1/rate)
    }
    for(const start of town.landmarks) walk(town,start,seat,()=>1/rate)
  }
})

test('A newly closed gate prompts a detour, while impossible routes terminate cleanly',()=>{
  let gate=false
  const floor={ground:()=>0,walkable:(x,z)=>Math.abs(x)<8 && Math.abs(z)<5 &&
    !(gate && Math.abs(x)<.7 && Math.abs(z)<2)}
  const from={x:-6,z:0},to={x:6,z:0}
  walk(floor,from,to,()=>1/60,i=>{if (i===8) gate=true})
  const cut={...floor,ground:x=>x<0?0:10}
  for (const goal of [to,{x:0,z:0},{x:9,z:9},null,{x:NaN,z:0}]) {
    const route=createRoute(cut,from,goal)
    assert.equal(route.input(from),null)
    assert.equal(route.failed,true)
  }
  const arrived=createRoute(floor,from,from)
  assert.equal(arrived.input(from),null)
  assert.equal(arrived.failed,false)
})
