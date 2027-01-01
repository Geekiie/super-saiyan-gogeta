import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as THREE from 'three'
import {createDuellists} from '../game/haven/duellists.js'
import * as headAtlas from '../game/haven/headAtlas.js'
import * as keeper from '../game/haven/spriteKeeper.js'
import * as bellhart from '../game/haven/spriteBellhart.js'
import * as raster from '../game/haven/spriteRaster.js'
import * as ferry from '../game/haven/spriteFerry.js'

const sources={'haven/heads.json':readFileSync(new URL('../game/haven/heads.json',import.meta.url),'utf8')}
const duet={paired:true,synchronized:94,fullCombo:true}
function stage(t,opts={}){
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(38,1.6,.25,170)
  camera.rotation.x=-.214
  camera.position.set(0,1.29+12.9*Math.sin(.214),12.9*Math.cos(.214))
  camera.updateMatrixWorld()
  const tips={}
  const modules={'haven/spriteKeeper.js':{...keeper,drawKeeper(brush,pose){
    const tip=keeper.drawKeeper(brush,pose)
    tips[pose.partner?'far':'near']=tip
    return tip
  }},'haven/spriteRaster.js':raster,'haven/headAtlas.js':headAtlas,
  'haven/spriteBellhart.js':bellhart,'haven/spriteFerry.js':ferry}
  // The only DOM-dependent texture is a radial shadow. Render the actual
  // head atlas, weapons, animation and particles in memory.
  let actors
  const prior=globalThis.document
  try{
    const context={createRadialGradient(){return {addColorStop(){}}},fillRect(){}}
    globalThis.document={createElement(){return {getContext:()=>context}}}
    actors=createDuellists({THREE,sources,modules},scene,camera)
  }finally{
    if(prior===undefined)delete globalThis.document
    else globalThis.document=prior
  }
  t.after(()=>actors.dispose())
  const view={phase:'playing',peer:true,fullCombo:true,...opts}
  const near=scene.getObjectByName('Keeper'),far=scene.getObjectByName('Partner')
  const bell=scene.getObjectByName('Ferry bell'),boat=scene.getObjectByName('The Halfpenny')
  const step=(age,dt=.01)=>actors.update(dt,25+age,view)
  step(-.01)
  function distance(sprite,tip){
    const p=sprite.localToWorld(new THREE.Vector3(tip.x/36,tip.y/36,0)).project(camera)
    const q=new THREE.Vector3(.32,2.36,.77).project(camera)
    return Math.hypot((p.x-q.x)*camera.aspect,p.y-q.y)
  }
  return {scene,actors,step,near,far,bell,boat,tips,distance}
}

test('Attack effect channels preserve both actors and independently scale the particle batch',t=>{
  function draw(opts){
    const {scene,actors,step,near,far}=stage(t,{weapon:'daggers',partnerWeapon:'hammer',...opts})
    actors.strike({lane:0,phase:'head',grade:'perfect'})
    actors.strike({lane:2,grade:'great',remote:true})
    step(0)
    step(.03,.03)
    const field=scene.children[0].children.find(o=>o.geometry?.attributes.color?.itemSize===4)
    const {count}=field.geometry.drawRange
    const attr=field.geometry.attributes.color
    assert.ok(near.visible&&far.visible)
    const alpha=[]
    for(let i=0;i<count;i++)alpha.push(attr.getW(i))
    return {alpha,pose:[...near.position,...far.position]}
  }
  const off={personalFx:0,partyFx:0,enemyFx:0}
  const empty=draw(off)
  assert.equal(empty.alpha.length,0)
  const channels=['personalFx','partyFx','enemyFx']
  const counts=channels.map(key=>{
    const full=draw({...off,[key]:1}),half=draw({...off,[key]:.5})
    assert.deepEqual(full.pose,empty.pose)
    assert.deepEqual(half.pose,empty.pose)
    assert.ok(full.alpha.some(n=>n>0))
    assert.deepEqual(half.alpha,full.alpha.map(n=>n*.5))
    return full.alpha.length
  })
  assert.equal(draw({}).alpha.length,counts.reduce((a,b)=>a+b,0))
})

test('Both drawn weapons converge at the chain, then both keepers return to guard', t=>{
  const weapons=['longsword','daggers','hammer']
  for(const weapon of weapons)for(const partnerWeapon of weapons){
    const {actors,step,near,far,bell,tips,distance}=stage(t,{weapon,partnerWeapon})
    const home=near.position.clone(),back=far.position.clone()
    actors.finish(true,true,duet)
    for(let i=0;i<=100;i++){
      step(i*.01)
      assert.ok(Math.abs(near.position.y-home.y)<.001)
      if(i===17)assert.equal(bell.visible,false)
      if(i===18){
        assert.equal(bell.visible,true)
        assert.ok(far.position.y>1.2)
        assert.ok(far.position.z>back.z+.8)
        for(const [sprite,tip] of [[near,tips.near],[far,tips.far]]){
          const error=distance(sprite,tip)
          assert.ok(error<.04,weapon+'/'+partnerWeapon+' '+sprite.name+' offset '+error)
        }
      }
      if(i>=50)assert.ok(Math.abs(far.position.y-back.y)<.001)
    }
    assert.ok(near.position.distanceTo(home)<.001)
    assert.ok(far.position.distanceTo(back)<.001)
  }
})

test('The shared ferry needs both full combos even if the local player was perfect', t=>{
  for(const fullCombo of [false,true]){
    const {actors,step,boat}=stage(t,{fullCombo:!fullCombo})
    actors.finish(true,true,{...duet,fullCombo})
    for(let i=0;i<=45;i++)step(i*.05,.05)
    assert.equal(boat.visible,fullCombo)
    if(fullCombo)assert.ok(boat.material.opacity>.8)
    actors.reset()
    step(3)
    assert.equal(boat.visible,false)
  }
})

test('The first frame with a loose bell catches both strokes across refresh rates', t=>{
  for(const hz of [24,30,60,90,120,144,240]){
    const {actors,step,near,far,tips,distance,bell}=stage(t,{weapon:'daggers',partnerWeapon:'longsword'})
    actors.finish(true,true,duet)
    for(let i=0;i<=hz/3 && !bell.visible;i++)step(i/hz,1/hz)
    assert.ok(bell.visible)
    for(const [sprite,tip] of [[near,tips.near],[far,tips.far]]){
      const error=distance(sprite,tip)
      assert.ok(error<.04,hz+' Hz '+sprite.name+' offset '+error)
    }
  }
})

test('Reduced motion keeps both feet on the paving and the full combo crossing intact', t=>{
  const {actors,near,far,step,boat}=stage(t,{reduceMotion:true})
  const home=near.position.clone(),back=far.position.clone()
  actors.finish(true,true,duet)
  for(let i=0;i<=45;i++){
    step(i*.05,.05)
    assert.ok(Math.abs(near.position.y-home.y)<.001)
    assert.ok(Math.abs(far.position.y-back.y)<.001)
    assert.ok(near.position.distanceTo(home)<.3)
    assert.ok(far.position.distanceTo(back)<.6)
  }
  assert.ok(boat.visible)
})

test('A loss, a spectator or a peer without a verified win never launches the paired stroke', t=>{
  for(const [won,verdict,options] of [[false,duet,{}],[true,null,{}],
    [true,undefined,{peer:false,spectating:true}],[true,undefined,{peer:false}]]){
    const {actors,step,near,far,boat,bell}=stage(t,options)
    const back=far.position.clone()
    actors.finish(won,true,verdict)
    for(let i=0;i<=45;i++){
      step(i*.05,.05)
      assert.ok(far.position.distanceTo(back)<.001)
      if(i===4 && won)assert.ok(near.position.y>.4)
    }
    assert.equal(bell.visible,won)
    assert.equal(boat.visible,won)
  }
})
