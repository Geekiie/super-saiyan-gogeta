import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createStalker } from '../game/stalker.js'
import * as plan from '../game/floorPlan.js'

const worker = (x,z) => ({x,z,slot:0,speed:0,crouch:true,light:false,noise:0,yaw:0,pitch:0})

test('Night Shift keeps Security safe and opens a route for a hidden player', () => {
  const spider=createStalker([{x:0,z:0,w:10,d:.16}],plan)
  const mind={},p=worker(10.4,8.4)
  const step=()=>spider.update(.05,0,2,[p],mind)
  for(const stage of [0,1,6]) {
    assert.equal(spider.update(.05,0,stage,[p],mind).spider,null)
  }
  const start=step().spider
  assert.ok(Math.hypot(start.x-p.x,start.z-p.z)>=15)
  Object.assign(mind,{mode:'freeze',wait:30,x:9,z:5.3,seenUntil:0})
  for(let i=0;i<80;i++)assert.equal(step().caught,null)
  assert.equal(mind.target,null)

  Object.assign(p,{x:0,z:2})
  Object.assign(mind,{x:0,z:-2,age:0,nearBlind:0,wait:30})
  for(let i=0;i<98;i++)step()
  assert.equal(mind.mode,'freeze')
  for(let i=0;i<5;i++)step()
  assert.equal(mind.task,'divert')
  for(let i=0;i<200 && mind.task==='divert';i++)step()
  assert.equal(mind.mode,'freeze')
  assert.ok(Math.hypot(mind.x-p.x,mind.z-p.z)>11)
  const {x,z}=mind
  for(let i=0;i<120;i++)step()
  assert.deepEqual([mind.x,mind.z],[x,z])
  Object.assign(p,{noise:1,speed:5.4})
  step()
  assert.equal(mind.target,p.slot)
  assert.equal(mind.divertUntil,0)
})
