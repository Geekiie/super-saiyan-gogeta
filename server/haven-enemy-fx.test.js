import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import * as THREE from 'three'
import * as headAtlas from '../game/haven/headAtlas.js'
import * as spriteKeeper from '../game/haven/spriteKeeper.js'
import * as spriteDredger from '../game/haven/spriteDredger.js'
import * as spriteWindray from '../game/haven/spriteWindray.js'
import * as spriteRaster from '../game/haven/spriteRaster.js'
import * as dredgerEffects from '../game/haven/dredgerEffects.js'
import * as rayEffects from '../game/haven/rayEffects.js'
import {createDuellists} from '../game/haven/duellists.js'

const sources={'haven/heads.json':readFileSync(new URL('../game/haven/heads.json',import.meta.url),'utf8')}
const modules=Object.fromEntries(Object.entries({headAtlas,spriteKeeper,spriteDredger,spriteWindray,
  spriteRaster,dredgerEffects,rayEffects}).map(([file,mod])=>['haven/'+file+'.js',mod]))

// Exercise the actual sprite painters, dynamic triangles, materials and pose
// clock. Only the gradient texture's canvas needs a browser stand-in here.
function sceneFor(t,id,enemyFx,extra={}){
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(38,1.6,.24,210)
  camera.rotation.x=-.214
  const old=globalThis.document
  const ctx={createRadialGradient(){return {addColorStop(){}}},fillRect(){}}
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  let cast
  try{cast=createDuellists({THREE,sources,modules},scene,camera,id)}
  finally{
    if(old===undefined)delete globalThis.document
    else globalThis.document=old
  }
  t.after(()=>cast.dispose())
  let clock=0
  const view={phase:'playing',fullCombo:true,personalFx:0,partyFx:0,enemyFx,...extra}
  const step=(dt=1/48)=>cast.update(dt,clock+=dt,view)
  const find=name=>scene.getObjectByName(name)
  const mesh=scene.children[0].children.find(m=>m.geometry?.getAttribute('color'))
  const lampSum=()=>scene.children[0].children.reduce((v,m)=>
    v+(m.visible&&m.material.blending===THREE.AdditiveBlending?m.material.opacity:0),0)
  const triangles=()=>mesh.geometry.drawRange.count/3
  const body=find(id==='windray'?'Windray':'Dredger')
  return {view,cast,find,body,step,lampSum,triangles}
}

function near(a,b){
  assert.ok(Math.abs(a-b)<1e-6,a+' differs from '+b)
}

for(const id of ['windray','dredger'])test(id+' keeps its tether, pose and attack tell as enemy light dims',t=>{
  const all=[undefined,1,.5,0].map(power=>sceneFor(t,id,power))
  const [legacy,full,half,off]=all
  for(const run of all){
    run.step()
    run.view.upcoming={defense:true,inMs:71}
    run.cast.strike({lane:1,phase:'tap',grade:'perfect',defense:false})
    run.step()
    assert.ok(run.body.visible)
    assert.deepEqual(run.body.position,legacy.body.position)
    assert.deepEqual(run.body.material.map.image.data,legacy.body.material.map.image.data)
  }
  const flash=run=>run.body.material.emissive.r-.78
  assert.ok(flash(full)>0)
  near(flash(full),flash(legacy))
  near(flash(full)*.5,flash(half))
  near(flash(off),0)
  assert.ok(off.triangles()>0,'cord or chain disappeared')
  assert.ok(full.triangles()>off.triangles(),'decorative particles should be omitted')
  assert.equal(legacy.triangles(),full.triangles())
  assert.equal(off.lampSum(),0)
  if(id==='dredger'){
    assert.ok(full.lampSum()>0)
    near(half.lampSum(),full.lampSum()*.5)
  }
  for(const run of all){
    run.view.reduceFlashes=true
    run.step()
    near(flash(run),0)
    run.cast.finish(true,true)
    run.step(.21)
    run.step()
    const drop=run.find(id==='windray'?'Torn net':'Sun link')
    assert.ok(drop.visible)
    assert.equal(drop.material.opacity,1)
  }
})

test('Windray school and returning brood survive dimming, including with reduced motion',t=>{
  for(const reduced of [false,true]){
    const run=sceneFor(t,'windray',1,{reduceMotion:reduced})
    run.step()
    run.cast.finish(true,true)
    run.step(1.58)
    for(const count of [7,3]){
      if(count===3){
        run.cast.reset()
        Object.assign(run.view,{phase:'town',liberated:true,brood:true,idle:true})
      }
      let peak
      for(const power of [1,.25,0,1]){
        run.view.enemyFx=power
        run.step(0)
        const young=Array.from({length:7},(_,i)=>run.find('Lantern ray '+(i+1)))
        assert.equal(young.filter(o=>o.visible&&o.material.opacity>0).length,count)
        peak??=run.lampSum()
        assert.ok(peak>0)
        near(run.lampSum(),peak*power)
      }
    }
  }
})

test('The last drop and a handful of grains still carry the Dredger ending at zero effects',t=>{
  for(const reduced of [false,true]){
    const run=sceneFor(t,'dredger',0,{reduceMotion:reduced})
    run.step()
    run.cast.finish(true,true)
    run.step(1.4)
    run.step(0)
    assert.equal(run.lampSum(),0)
    assert.equal(run.triangles(),6,'one outlined enamel bead carries the answer')
    run.step(2.8)
    run.step(0)
    assert.ok(run.triangles()>0,'barley absent')
    run.view.enemyFx=1
    run.step(0)
    const full=run.triangles()
    run.view.enemyFx=0
    run.step(0)
    assert.ok(full>run.triangles())
    run.cast.reset()
    Object.assign(run.view,{phase:'town',liberated:true,brood:true,idle:true})
    run.step()
    assert.ok(run.triangles()>0,'no grain on returning to the lock')
    run.view.brood=false
    run.step()
    assert.equal(run.triangles(),0)
  }
})
