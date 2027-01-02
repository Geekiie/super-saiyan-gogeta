import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {home,mark,frameCamera,sites,separateCast,scrollZoom,followZoom,focusKeeper} from '../game/haven/fieldCamera.js'
import {createLatchTerrain} from '../game/haven/latchSurvey.js'
import {createDunlinTerrain} from '../game/haven/dunlin.js'

test('Wheel steps, trackpad motion and line scrolling agree and the follow rate is independent of refresh',()=>{
  const one=scrollZoom(1,{deltaY:-100})
  assert.ok(one>1)
  assert.equal(one,scrollZoom(1,{deltaY:-3,deltaMode:1}))
  let small=1
  for(let i=0;i<10;i++)small=scrollZoom(small,{deltaY:-10})
  assert.ok(Math.abs(one-small)<1e-9)
  assert.ok(Math.abs(scrollZoom(one,{deltaY:100})-1)<1e-9)
  assert.equal(scrollZoom(1,{deltaY:NaN}),1)
  for(const [fight,lo,hi] of [[false,.72,2.5],[true,.8,1.06]]) {
    assert.equal(scrollZoom(hi,{deltaY:-120},fight),hi)
    assert.equal(scrollZoom(lo,{deltaY:120},fight),lo)
  }
  for(const fps of [30,60,120]){
    let z=1
    for(let i=0;i<fps/10;i++)z=followZoom(z,2,1/fps,false)
    assert.ok(Math.abs(z-(2-Math.exp(-1.8)))<1e-9)
    assert.equal(followZoom(z,1,0,true),1)
  }
})

test('The close view preserves the keeper anchor at the edges of the tavern',()=>{
  for(const x of [-6,0,6])for(const z of [-4,0,4]){
    const camera=new PerspectiveCamera(38,1.6,.25,170)
    camera.position.set(x*.3,11.35,15.62+z*.266)
    camera.rotation.set(-.573,0,0)
    const project=()=>{
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      return new Vector3(x,.89,z).project(camera)
    }
    const start=project()
    focusKeeper(camera,2.5,x,0,z)
    assert.ok(project().distanceTo(start)<1e-8)
    assert.equal(camera.zoom,2.5)
  }
})

test('A strike follows the blade without shifting the lanes, and camera controls can suppress it',()=>{
  const view={phase:'playing',battleZoom:1.06}
  const baseline=pose(1.6,view)
  for(const impact of [-.46,.46]){
    const frame=pose(1.6,{...view,impact})
    assert.equal(frame.camera.projectionMatrix.elements[8],baseline.camera.projectionMatrix.elements[8])
    assert.equal(Math.sign(frame.camera.zoom-baseline.camera.zoom),Math.sign(impact))
    for(const reduced of [{cameraMotion:0},{reduceMotion:true}]){
      const still=pose(1.6,{...view,...reduced,impact})
      assert.deepEqual(still.camera.matrixWorld.elements,baseline.camera.matrixWorld.elements)
      assert.deepEqual(still.camera.projectionMatrix.elements,baseline.camera.projectionMatrix.elements)
    }
  }
})

// Follow Dunlin's update order. In particular a lens shift made before
// updateProjectionMatrix would silently disappear on every frame.
function pose(aspect,view,elapsed=3,t=0,origin=mark) {
  const camera=new PerspectiveCamera(38,aspect,.25,170)
  camera.zoom=Math.min(1,Math.max(.65,aspect/1.2))
  camera.position.set(origin.x-2,origin.y+15.2,origin.z+.06+17.6)
  camera.rotation.set(-.629,0,0)
  const frame=frameCamera(view,elapsed,t,origin)
  frame.frameCamera(camera)
  camera.updateProjectionMatrix()
  frame.lens(camera)
  camera.updateMatrixWorld()
  function screen(x,y,z) {
    const point=new Vector3(origin.x+x,origin.y+y,origin.z+z)
    const clip=point.clone().project(camera)
    assert.ok(Math.abs(clip.z)<1)
    assert.ok(clip.clone().unproject(camera).distanceTo(point)<1e-9,'inverse projection out of sync')
    return {x:(clip.x+1)/2,y:(1-clip.y)/2}
  }
  return {...frame,camera,screen}
}

test('A shorter slide preserves final framing and the time both fighters reach guard',()=>{
  for(const origin of Object.values(sites).map(site=>site.origin)){
    const slide=(cameraMotion,elapsed,phase='intro')=>pose(1.6,{phase,cameraMotion},elapsed,0,origin)
    const end=slide(1,.98)
    for(const t of [0,.2,.63,.83,.98]){
      const {fight,stance}=slide(1,t)
      for(const factor of [0,.1,.5,.75,1]){
        const sample=slide(factor,t)
        assert.equal(sample.stance,stance)
        assert.ok(Math.abs(1-sample.fight-factor*(1-fight))<1e-8)
        if(!factor||t===.98)assert.deepEqual(sample.camera.matrixWorld.elements,end.camera.matrixWorld.elements)
        assert.equal(slide(factor,.8,'ready').fight,0)
      }
    }
  }
})

test('opening up the field preserves the aim point on the right and keeps both players clear of the lanes',()=>{
  for (const aspect of [16/10,1366/768,16/9,9/16,2560/1080,4/3]) {
    for (const peer of [false,true]) for (const zoom of [0,.15,.67]) {
      const {camera,screen}=pose(aspect,{phase:'playing',peer,zoom})
      const centre=screen(0,1.29,0)
      assert.ok(Math.abs(centre.x-(peer?.6835:.665))<1e-6)
      assert.ok(Math.abs(centre.y-.5)<1e-6)
      const distance=camera.position.distanceTo(new Vector3(mark.x,1.29,mark.z))
      assert.ok(Math.abs(distance-12.9)<1e-6)
      // Root to crown bounds from duellists at rest, including the high
      // antlers and the partner standing a step behind the keeper.
      const players=peer?[[-1.79,1.96,.49],[-3.53,1.87,-1.65]]:[[-2,1.96,.06]]
      for (const [x,h,z] of [...players,[2,3.38,-.06]]) {
        const feet=screen(x,0,z),head=screen(x,h,z)
        assert.ok(feet.y>head.y && feet.y<.83 && head.y>.15)
        for (const p of [feet,head]) assert.ok(p.x>.44 && p.x<.96)
      }
    }
  }
})

test('stance settles before the notes appear and the return restores the original world projection',()=>{
  const view={phase:'intro'}
  let last=0
  for (let i=0;i<=100;i++) {
    const {fight,screen}=pose(1.6,view,i/100)
    assert.ok(fight>=last && fight-last<.016)
    assert.ok(screen(-2,.96,.06).x>.45)
    last=fight
  }
  assert.equal(last,1)
  assert.equal(pose(1.6,view,.11).stance,0)
  assert.equal(pose(1.6,view,.85).stance,1)
  assert.equal(pose(1.6,{phase:'results'}).fight,1)
  const first=pose(1.6,view,0),back=pose(1.6,{phase:'ready'},.71)
  assert.equal(first.fight,0)
  assert.equal(back.fight,0)
  assert.deepEqual(first.camera.matrixWorld.elements,back.camera.matrixWorld.elements)
  assert.deepEqual(first.camera.projectionMatrix.elements,back.camera.projectionMatrix.elements)
})

test('Two keepers returning to the same mark stay legible without moving the actual network position',()=>{
  for (const [site,terrain] of [[sites.dunlin,createDunlinTerrain()],[sites.latch,createLatchTerrain()]]) {
    const remote=Object.freeze({...site.home,speed:0,yaw:1,weapon:'hammer'})
    const posed=separateCast(site,site.home,remote)
    assert.equal(posed.weapon,'hammer')
    assert.ok(terrain.walkable(posed.x,posed.z))
    assert.equal(terrain.ground(posed.x,posed.z),site.origin.y)
    assert.equal(separateCast(site,site.stand,remote),remote)
    assert.equal(separateCast(site,site.home,null),null)
    for(const aspect of [4/3,16/9,9/16,21/9]){
      for(const t of [0,.2,.5,.71]){
        const screen=pose(aspect,{phase:'ready',peer:true},t,0,site.origin).screen
        const a=screen(-2,.9,.06),b=screen(-3.27,.9,-1.28)
        assert.ok(a.x>b.x+.014)
        assert.ok(b.y<a.y)
      }
      const stage=pose(aspect,{phase:'playing',peer:true},3,0,site.origin)
      assert.ok(Math.abs(stage.screen(0,1.29,0).x-.6835)<1e-6)
      assert.ok(stage.screen(-3.73,0,-1.65).x>.40)
    }
  }
})

test('reduced motion skips travel and rejects shake, including when returning to the world',()=>{
  const view={phase:'playing',reduceMotion:true,shake:1}
  const early=pose(16/9,view,0,.13),playing=pose(16/9,view,2,.69)
  assert.equal(early.fight,1)
  assert.deepEqual(early.camera.matrixWorld.elements,playing.camera.matrixWorld.elements)
  assert.deepEqual(early.camera.projectionMatrix.elements,playing.camera.projectionMatrix.elements)
  assert.equal(pose(16/9,{...view,phase:'ready'},0).fight,0)
})
