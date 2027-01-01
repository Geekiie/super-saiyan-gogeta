// node tools/haven/dredgerPoses.js [--audit]
// Rasterize the actual encounter's creature and enamel pin at atlas size.
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import sharp from 'sharp'
import {createRaster} from '../../game/haven/spriteRaster.js'
import {drawDredger,drawLink,dredgerColors} from '../../game/haven/spriteDredger.js'
import {createBreach} from '../../game/haven/dredgerEffects.js'
import {chart} from '../../game/haven/dredger.js'

const dir='output/playwright/haven/dredger'
const main=createRaster(THREE,208,170,106,155,dredgerColors)
const pin=createRaster(THREE,32,32,16,16,dredgerColors)
const frames=[
  {t:0},
  {t:1.7,attack:.65,tilt:.2,fury:.4},
  {t:2.65,free:1,freed:true,tilt:-.42},
  {t:3.3,sink:1,blink:true},
  {t:3.57,attack:1,tilt:1,fury:1},
  {t:3.71,tilt:-.4,hurt:1,blink:true},
  {t:3.81,still:1},
  {t:4.04,free:.1,freed:true},
  {t:4.42,free:.6,freed:true,sink:.2}
]

async function proof(name,raster,draw,cols,poses,scale,background){
  const {width:w,height:h}=raster
  const input=poses.map((pose,i)=>{
    raster.draw(draw,pose)
    return {input:Buffer.from(raster.texture.image.data),raw:{width:w,height:h,channels:4},
      left:(i%cols)*w,top:Math.floor(i/cols)*h}
  })
  const width=w*cols,height=h*Math.ceil(poses.length/cols)
  const page=await sharp({create:{width,height,channels:3,background}}).composite(input).png().toBuffer()
  await sharp(page).toFile(dir+'/'+name+'.png')
  await sharp(page).resize(width*scale,height*scale,{kernel:'nearest'}).png().toFile(dir+'/'+name+'-'+scale+'x.png')
}
if(!process.argv.includes('--audit')){
  await mkdir(dir,{recursive:true})
  await proof('dredger',main,drawDredger,3,frames,3,'#736570')
  await proof('gate',main,drawDredger,1,[frames[0]],6,'#1a3649')
  await proof('swim',main,drawDredger,4,Array.from({length:16},(_,i)=>({
    t:i*.17,tilt:.22*Math.sin(i*.41),attack:i>10?(i-10)*.2:0
  })),2,'#354660')
  await proof('clasp',pin,drawLink,8,Array.from({length:16},(_,i)=>({angle:i*Math.PI/4,open:i>7})),5,'#766675')
}
const checks={frames:0,minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity,largestSpeck:0}
const queue=new Int32Array(main.width*main.height)
const seen=new Uint8Array(queue.length)
function audit(raster,label){
  const {width,height,pivotX,pivotY,texture}=raster
  const solid=i=>texture.image.data[i*4+3]!==0
  let largest=0,second=0
  seen.fill(0)
  for(let i=0;i<width*height;i++){
    if(seen[i]||!solid(i))continue
    seen[i]=1
    queue[0]=i
    let n=1
    for(let j=0;j<n;j++){
      const u=queue[j],x=u%width,y=Math.floor(u/width)
      assert.ok(x>0&&x<width-1&&y>0&&y<height-1,label+' touched the edge at '+x+','+y)
      if(raster===main){
        checks.minX=Math.min(checks.minX,x-pivotX)
        checks.minY=Math.min(checks.minY,y-pivotY)
        checks.maxX=Math.max(checks.maxX,x-pivotX)
        checks.maxY=Math.max(checks.maxY,y-pivotY)
      }
      for(let a=u-width;a<=u+width;a+=width)for(let v=a-1;v<=a+1;v++){
        if(!seen[v]&&solid(v)){seen[v]=1;queue[n++]=v}
      }
    }
    if(n>largest){second=largest;largest=n}
    else second=Math.max(second,n)
  }
  assert.ok(largest>0,label+' empty')
  assert.equal(second,0,label+' detached pixels')
  checks.largestSpeck=Math.max(second,checks.largestSpeck)
  checks.frames++
}
for(let i=0;i<128;i++){
  pin.draw(drawLink,{angle:i*Math.PI/32,open:i>=64})
  audit(pin,'pin '+i)
}
for(let i=0;i<18;i++)for(const tilt of [-1,0,1])for(const attack of [0,.45,1])
  for(const sink of [0,.5,1])for(const hurt of [0,1]){
    const pose={t:i*.29,tilt,attack,sink,hurt,blink:i%3===1,free:i%4/3,freed:i%4>0,fury:i%2}
    const anchors=main.draw(drawDredger,pose)
    for(const loc of Object.values(anchors))assert.ok(Number.isFinite(loc.x+loc.y))
    audit(main,JSON.stringify(pose))
  }
const {knot,nose,eyes,wheel}=main.draw(drawDredger,{t:0})
assert.deepEqual(knot,{x:-50,y:-47})
assert.deepEqual(nose,{x:-79,y:-49})
assert.deepEqual(eyes,{x:-53,y:-65})
assert.deepEqual(wheel,{x:0,y:-62})
const i=4*((main.pivotY+knot.y)*main.width+main.pivotX+knot.x)
const before=main.texture.image.data.slice(i,i+4)
main.draw(drawDredger,{t:0,free:0,freed:true})
assert.notDeepEqual(before,main.texture.image.data.slice(i,i+4))
function pixels(raster,draw,pose){
  raster.draw(draw,pose)
  return raster.texture.image.data.slice()
}
for(const freeze of [{still:1},{reduced:true}]){
  assert.deepEqual(pixels(main,drawDredger,{...freeze,t:0}),pixels(main,drawDredger,{...freeze,t:3.4}))
}
assert.notDeepEqual(pixels(pin,drawLink,{open:true}),pixels(pin,drawLink,{open:false}))
assert.notDeepEqual(pixels(main,drawDredger,{blink:true}),pixels(main,drawDredger,{blink:false}))

// Sample the actual cue sequence in addition to the extreme poses above.
// Render each sprite at native size, leaving the world particles to the
// in-game walkthrough. Check for detached cels or a double pin on the cut.
function performance(rate,reduced){
  const camera=new THREE.PerspectiveCamera()
  camera.rotation.x=-.214
  const resources=[]
  function mesh(geometry,material){
    const o=new THREE.Mesh(geometry,material)
    resources.push(o.geometry,o.material)
    return o
  }
  const actor=()=>({sprite:mesh(),ghost:mesh(),ground:mesh(),cast:mesh(),frame:0,x:0})
  const foe=actor(),prop=actor(),stub=()=>{}
  let freed=false,sawPin=false
  const launch=[]
  function poseActor(actor,x,y,motion,pose){
    assert.ok(Number.isFinite(x+y+actor.z+motion))
    actor.x=x
    actor.sprite.position.set(x,y+.018,actor.z)
    if(actor===prop){
      assert.ok(freed && pose.open)
      sawPin=true
      pin.draw(drawLink,pose)
      audit(pin,JSON.stringify(pose))
    }else{
      const anchors=actor.tip=main.draw(drawDredger,pose)
      for(const loc of Object.values(anchors))assert.ok(Number.isFinite(loc.x+loc.y))
      audit(main,JSON.stringify(pose))
      if(!reduced && frame%6===0 && age>0)launch.push(pose)
      freed=pose.freed
    }
  }
  const breach=createBreach({T:THREE,camera,foe,prop,mesh,halo:null,poseActor,
    point:stub,lozenge:stub,gleam:stub,sweep:stub})
  const dt=1/rate,clamp=x=>Math.min(1,Math.max(0,x))
  let frame=0,next=0,dive=10,lastHit=10,age=0
  for(;frame<(chart.finalImpact*.001+3.2)*rate;frame++){
    const ms=frame*1000/rate
    while(chart.notes[next]?.time<=ms){
      if(chart.notes[next++].defense)dive=0
      else lastHit=0
    }
    const upcoming=chart.notes[next]
    age=(ms-chart.finalImpact)*.001
    breach.update(dt,{stance:1,songMs:ms,lastHit,dive,reduced,quiet:reduced,fullCombo:true,
      ending:age>=0?'rescue':null,finishAge:age,
      still:clamp((ms-46669)/850)*clamp((66684-ms)/1400),fury:clamp((ms-90000)/3232),
      upcoming:upcoming&&{defense:upcoming.defense,inMs:upcoming.time-ms}})
    dive+=dt
    lastHit+=dt
  }
  assert.equal(next,chart.notes.length)
  assert.ok(sawPin&&freed)
  for(const resource of resources)resource.dispose()
  return launch
}
const launch=performance(48,false)
performance(20,true)
if(!process.argv.includes('--audit'))await proof('release',main,drawDredger,5,launch,2,'#1a3649')
assert.ok(checks.minX>=-88&&checks.maxX<=95&&checks.minY>=-144&&checks.maxY<=0,
  'Outside the waterway '+JSON.stringify(checks))
main.texture.dispose()
pin.texture.dispose()
console.log(checks)
