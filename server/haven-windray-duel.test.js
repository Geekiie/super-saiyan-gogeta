import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as THREE from 'three'
import {createDuellists} from '../game/haven/duellists.js'
import * as headAtlas from '../game/haven/headAtlas.js'
import * as keeper from '../game/haven/spriteKeeper.js'
import * as raster from '../game/haven/spriteRaster.js'
import * as rayEffects from '../game/haven/rayEffects.js'
import * as ray from '../game/haven/spriteWindray.js'
import {watch,frameCamera} from '../game/haven/fieldCamera.js'

const sources={'haven/heads.json':readFileSync(new URL('../game/haven/heads.json',import.meta.url),'utf8')}
const weapons=['longsword','hammer','daggers']
function deck(t,options={}){
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(38,1.6,.24,210)
  const view={phase:'playing',origin:watch,peer:true,fullCombo:true,...options}
  const aim=frameCamera(view,1,0,watch)
  aim.frameCamera(camera)
  camera.updateProjectionMatrix()
  aim.lens(camera)
  camera.updateMatrixWorld()
  // Keep the positions returned by the actual stamps, including pose rounding.
  const tips={}
  const modules={
    'haven/spriteRaster.js':raster,
    'haven/headAtlas.js':headAtlas,
    'haven/rayEffects.js':rayEffects,
    'haven/spriteKeeper.js':{...keeper,drawKeeper(brush,pose){
      const tip=keeper.drawKeeper(brush,pose)
      tips[pose.partner?'far':'near']=tip
      return tip
    }},
    'haven/spriteWindray.js':{...ray,drawWindray(brush,pose){
      tips.freed=pose.freed
      const anchors=ray.drawWindray(brush,pose)
      tips.knot={x:anchors.knot.x,y:-anchors.knot.y}
      return anchors
    }}
  }
  // Only the radial shadow needs a 2D canvas.
  const prior=globalThis.document
  let actors
  try{
    const context={createRadialGradient(){return {addColorStop(){}}},fillRect(){}}
    globalThis.document={createElement(){return {getContext:()=>context}}}
    actors=createDuellists({THREE,sources,modules},scene,camera,'windray')
  }finally{
    if(prior===undefined)delete globalThis.document
    else globalThis.document=prior
  }
  t.after(()=>actors.dispose())
  const step=(age,dt=.01)=>actors.update(dt,25+age,view)
  step(-.01)
  const near=scene.getObjectByName('Keeper'),far=scene.getObjectByName('Partner')
  const net=scene.getObjectByName('Torn net'),mother=scene.getObjectByName('Windray')
  const distance=(sprite,tip)=>{
    const a=sprite.localToWorld(new THREE.Vector3(tip.x/36,tip.y/36,0)).project(camera)
    const b=net.localToWorld(new THREE.Vector3()).project(camera)
    return Math.hypot((a.x-b.x)*camera.aspect,a.y-b.y)
  }
  return {actors,step,view,scene,near,far,net,mother,tips,distance}
}

test('A returning family stays free until a new encounter begins',t=>{
  const {step,view,scene,mother,tips,net}=deck(t,{phase:'town',idle:true,liberated:true,brood:true})
  const young=()=>Array.from({length:7},
    (_,i)=>scene.getObjectByName('Lantern ray '+(i+1))).filter(o=>o.visible).length
  for(let i=0;i<360;i++){
    step(i/30,1/30)
    assert.equal(tips.freed,true)
    assert.equal(net.visible,false)
    assert.equal(mother.visible,true)
    assert.equal(young(),3)
  }
  view.brood=false
  step(12)
  assert.equal(young(),0)
  assert.equal(tips.freed,true)
  Object.assign(view,{liberated:false,phase:'intro',idle:false})
  step(13)
  assert.equal(tips.freed,false)
  assert.equal(young(),0)
})

test('Both keepers are visible on separate marks while they draw their weapons',t=>{
  const {near,far,step,view}=deck(t,{phase:'intro',stance:0})
  for(let i=0;i<=12;i++){
    view.stance=i/12
    step(i/12,1/12)
    assert.ok(far.visible&&near.visible)
    assert.ok(far.position.x<near.position.x-1)
    assert.ok(far.position.z<near.position.z-1)
  }
})

test('The first loose net frame matches each weapon tip and removes the floats from the Windray',t=>{
  for(const hz of [24,30,60,90,120,144,240]){
    for(const weapon of weapons)for(const partnerWeapon of [null,...weapons]){
      const peer=!!partnerWeapon
      const {step,near,far,actors,tips,mother,net,distance}=deck(t,{peer,weapon,partnerWeapon})
      actors.finish(true,true,peer?{paired:true,fullCombo:true}:null)
      for(let i=0;i<=hz/3&&!net.visible;i++)step(i/hz,1/hz)
      const label=hz+' Hz · '+weapon+' / '+(partnerWeapon||'solo')
      assert.ok(net.visible,label)
      assert.equal(tips.freed,true,label)
      assert.ok(distance(mother,tips.knot)<.02,label)
      assert.ok(distance(near,tips.near)<.04,label)
      if(peer)assert.ok(distance(far,tips.far)<.04,label)
    }
  }
})

test('Only a full rescue summons the lantern rays, including reduced motion and verified duets',t=>{
  for(const reduceMotion of [false,true])for(const reduceFlashes of [false,true]){
    for(const variant of ['paired','solo','ordinary','loss','retreat']){
      const peer=variant!=='solo'
      const full=variant==='paired'||variant==='solo'
      // A perfect personal result cannot rescue the school alone in a duet.
      const {actors,scene,step,mother,net}=deck(t,{reduceMotion,reduceFlashes,peer,fullCombo:true})
      assert.equal(scene.getObjectByName('The Halfpenny'),undefined)
      const school=()=>scene.getObjectByName('Lantern ray 5')?.visible??false
      for(let i=0;i<24;i++){
        if(i%4===0)actors.strike({lane:i/4%4,grade:'perfect',defense:i%8===0,phase:'tap'})
        step(i*.025,.025)
      }
      const won=variant!=='loss'&&variant!=='retreat'
      actors.finish(won,variant!=='loss',peer?{paired:won,fullCombo:full}:null)
      for(let i=0;i<=84;i++){
        step(1+i*.05,.05)
        assert.equal(net.visible,i>=4&&won)
        if(i===33)assert.equal(school(),full)
        scene.traverseVisible(o=>{
          assert.ok(Number.isFinite(o.position.x+o.position.y+o.position.z))
          const n=o.geometry?.drawRange.count
          if(n>0&&Number.isFinite(n)){
            const attr=o.geometry.getAttribute('position')
            assert.ok(n<attr.count)
            assert.ok(attr.array.subarray(0,n*3).every(Number.isFinite))
          }
        })
      }
      assert.equal(school(),false)
      actors.reset()
      step(6)
      assert.ok(!net.visible&&mother.visible)
    }
  }
})
