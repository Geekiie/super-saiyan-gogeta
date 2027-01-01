// node tools/haven/rayPoses.js [--audit]
// Exercise the same native-pixel raster, pivots and artist as the Latch duel.
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import sharp from 'sharp'
import {createRaster} from '../../game/haven/spriteRaster.js'
import {drawWindray,drawTornNet,windrayColors} from '../../game/haven/spriteWindray.js'
import {createFlight} from '../../game/haven/rayEffects.js'
import {chart} from '../../game/haven/windray.js'

const dir='output/playwright/haven/windray'
const main=createRaster(THREE,166,164,94,151,windrayColors)
const net=createRaster(THREE,32,32,16,16,windrayColors)
const sequence=[
  {t:0,wing:0,bank:0,tilt:0},
  {t:.45,wing:.45,bank:.15,tilt:.06},
  {t:1,wing:-.3,bank:-.25,tilt:-.04},
  {t:1.37,wing:-.7,bank:.5,tilt:.8,attack:1},
  {t:1.6,wing:.87,bank:-.5,tilt:-.4,hurt:.6},
  {t:1.74,wing:.65,bank:.1,tilt:.14},
  {t:2.4,wing:.4,bank:0,tilt:0},
  {t:2.69,wing:-.18,bank:.44,tilt:-.3,freed:true,free:.32,blink:true},
  {t:2.93,wing:1,bank:-.26,tilt:-.75,freed:true,free:1}
]
async function proof(name,w,h,n,frames){
  const tiles=frames.map((pose,i)=>{
    const piece=w===166?main:net
    piece.draw(piece===main?drawWindray:drawTornNet,pose)
    return {input:Buffer.from(piece.texture.image.data),raw:{width:w,height:h,channels:4},left:(i%n)*w,top:Math.floor(i/n)*h}
  })
  const width=w*n,height=h*Math.ceil(frames.length/n)
  const png=await sharp({create:{width,height,channels:4,background:'#777491'}}).composite(tiles).png().toBuffer()
  await sharp(png).toFile(dir+'/'+name+'.png')
  await sharp(png).resize(width*3,height*3,{kernel:'nearest'}).png().toFile(dir+'/'+name+'-3x.png')
}
if(!process.argv.includes('--audit')){
  await mkdir(dir,{recursive:true})
  await proof('call',166,164,3,sequence)
  await proof('floats',32,32,8,Array.from({length:8},(_,i)=>({angle:i*Math.PI/4})))
  await proof('sweep',166,164,4,Array.from({length:16},(_,i)=>({
    t:i/16,wing:i/7.5-1,bank:Math.sin(i*.4)*.5,tilt:Math.cos(i*.4)*.52})))
}
const info={frames:0,minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity,loose:0}
const visited=new Uint8Array(main.width*main.height),queue=new Int32Array(visited.length)
function audit(sheet,label){
  const {width,height,pivotX,pivotY,texture}=sheet
  const solid=i=>texture.image.data[4*i+3]
  let largest=0,second=0
  visited.fill(0)
  for(let i=0;i<width*height;i++){
    if(visited[i]||!solid(i))continue
    visited[i]=1
    queue[0]=i
    let n=1
    for(let j=0;j<n;j++){
      const v=queue[j],x=v%width,y=Math.floor(v/width)
      assert.ok(x>0&&x<width-1&&y>0&&y<height-1,label+' touched boundary at '+x+','+y)
      if(sheet===main){
        info.minX=Math.min(info.minX,x-pivotX)
        info.minY=Math.min(info.minY,y-pivotY)
        info.maxX=Math.max(info.maxX,x-pivotX)
        info.maxY=Math.max(info.maxY,y-pivotY)
      }
      for(let k=v-width;k<=v+width;k+=width)for(let u=k-1;u<=k+1;u++){
        if(!visited[u]&&solid(u)){visited[u]=1;queue[n++]=u}
      }
    }
    if(n>largest){second=largest;largest=n}
    else second=Math.max(second,n)
  }
  assert.ok(largest>0,label+' is empty')
  assert.equal(second,0,label+' has a disconnected cluster')
  if(second>info.loose)info.loose=second
  info.frames++
}
for(let i=0;i<128;i++){
  net.draw(drawTornNet,{angle:i*Math.PI/64})
  audit(net,'net '+i)
}
for(let i=0;i<30;i++)for(const tilt of [-1,-.4,0,.8,1])for(const bank of [-1,0,1]){
  const pose={t:i*.3,wing:i/14.5-1,bank,tilt,attack:i%2,hurt:i%3===0,freed:i%3===2,blink:i%4===2}
  const anchors=main.draw(drawWindray,pose)
  for(const p of [anchors.knot,anchors.eyes,anchors.wing])assert.ok(Number.isFinite(p.x+p.y))
  audit(main,JSON.stringify(pose))
}
const {knot}=main.draw(drawWindray,{t:0,wing:.4,bank:0,tilt:0})
assert.deepEqual(knot,{x:-38,y:-48})
const floatPixel=4*((main.pivotY+knot.y)*main.width+main.pivotX+knot.x)
const before=main.texture.image.data.slice(floatPixel,floatPixel+4)
main.draw(drawWindray,{t:0,wing:.4,bank:0,tilt:0,freed:true})
assert.notDeepEqual(main.texture.image.data.slice(floatPixel,floatPixel+4),before)
// Feed the actual choreographer the complete authored four-key part. This
// catches combinations of wing pitch and wake not sampled by the extremes.
function duel(rate,reduced){
  const camera=new THREE.PerspectiveCamera()
  camera.rotation.x=-.214
  const actor=()=>({sprite:new THREE.Mesh(),ghost:new THREE.Mesh(),ground:new THREE.Mesh(),cast:new THREE.Mesh(),frame:0})
  const foe=actor(),prop=actor(),stub=()=>{}
  const turn=[],release=[],pass=[]
  function poseActor(actor,x,y,motion,pose){
    actor.x=x
    actor.frame++
    actor.sprite.position.set(x,y+.018,actor.z)
    const sheet=actor===foe?main:net
    actor.tip=sheet.draw(actor===foe?drawWindray:drawTornNet,pose)
    audit(sheet,JSON.stringify(pose))
    if(actor===foe){
      if(frame%4===0&&turn.length<20)turn.push(pose)
      if(frame%4===0&&pass.length<18&&(pass.length||pose.attack>.05))pass.push(pose)
      if(ending&&frame%8===0)release.push(pose)
    }
  }
  const flight=createFlight({T:THREE,foe,prop,camera,poseActor,lozenge:stub,point:stub,sweep:stub,gleam:stub})
  let frame=0,next=0,dive=10,lastHit=10,ending=null
  const dt=1/rate
  for(frame=0;frame<(chart.finalImpact*.001+3.2)*rate;frame++){
    const stamp=frame*1000/rate
    while(chart.notes[next]?.time<=stamp){
      if(chart.notes[next].defense)dive=0
      else lastHit=0
      next++
    }
    const upcoming=chart.notes[next]
    if(stamp>=chart.finalImpact)ending='rescue'
    flight.update(dt,{stance:1,lastHit,dive,reduced,quiet:reduced,ending,finishAge:(stamp-chart.finalImpact)*.001,
      upcoming:upcoming&&{defense:upcoming.defense,inMs:upcoming.time-stamp}})
    dive+=dt
    lastHit+=dt
  }
  for(const actor of [foe,prop])for(const key of ['sprite','ghost','ground','cast']){
    actor[key].geometry.dispose()
    actor[key].material.dispose()
  }
  return {turn,release,pass}
}
const {turn,release,pass}=duel(48,false)
duel(20,true)
if(!process.argv.includes('--audit')){
  await proof('idle',166,164,5,turn)
  await proof('free',166,164,5,release)
  await proof('pass',166,164,6,pass)
}
assert.ok(info.maxX<70&&info.minY>-142&&info.maxY<0,'The fins crossed the deck or the stage limits')
main.texture.dispose()
net.texture.dispose()
console.log('Latch · native rasters',info)
