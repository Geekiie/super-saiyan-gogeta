// node tools/haven/poses.js [--weapon=longsword|hammer|daggers] [--atlas=path]
// node tools/haven/poses.js --audit    (no PNG output)
// Exercise the actual overworld pose clock, projection, equipment and palette
// without a browser or a WebGL context. Read each sprite before scene lighting.
import { mkdir,readFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { createPeople } from '../../game/haven/dunlinPeople.js'
import * as headAtlas from '../../game/haven/headAtlas.js'
import * as appearance from '../../game/haven/appearance.js'
import * as spriteKeeper from '../../game/haven/spriteKeeper.js'
import * as spriteRaster from '../../game/haven/spriteRaster.js'
import * as citizenFigure from '../../game/haven/citizenFigure.js'
import * as citizenSpaniel from '../../game/haven/citizenSpaniel.js'
import * as citizenPortrait from '../../game/haven/citizenPortrait.js'
import * as citizenProps from '../../game/haven/citizenProps.js'

const weapons=['longsword','daggers','hammer']
const tau=Math.PI*2
const tasks={
  tavi:['sit','work','offer'],dessa:['chisel','listen'],pilot:['wave','bow','work'],
  cook:['tap','talk'],passenger:['fold','listen','offer','wave'],trader:['work','offer'],
  fishmonger:['offer','work','wave'],potter:['listen','work'],orro:['work','wave'],
  villager:['work','talk'],eda:['offer','work'],dog:['sniff','listen','wave'],
  finch:['work','offer'],dyer:['fold','work','offer']
}

// The principal silhouette must span from the head to the planted boot.
// Eight-way neighbours keep diagonal ink strokes attached. Tiny detached
// highlights such as the hot grit falling from Eda's sieve are intentional.
export function checkContact({texture,width,height,pivotX,pivotY,pose},label,scratch={}) {
  const alpha=texture.image.data
  const solid=i=>alpha[4*i+3]
  if(scratch.visited?.length!==width*height){
    scratch.visited=new Uint8Array(width*height)
    scratch.stack=new Int32Array(width*height)
  }
  const {visited,stack}=scratch
  visited.fill(0)
  let largest=0,second=0,top=height,bottom=0,margin=Math.min(width,height)
  for(let i=0;i<visited.length;i++){
    if(visited[i]||!solid(i))continue
    let count=1,lo=height,hi=0
    stack[0]=i
    visited[i]=1
    for(let j=0;j<count;j++){
      const at=stack[j],x=at%width,y=Math.floor(at/width)
      margin=Math.min(margin,x,y,width-1-x,height-1-y)
      if(!margin)throw Error(label+' clipped at '+x+','+y)
      lo=Math.min(lo,y)
      hi=Math.max(hi,y)
      for(let row=at-width;row<=at+width;row+=width){
        for(let n=row-1;n<=row+1;n++)if(!visited[n]&&solid(n)){
          visited[n]=1
          stack[count++]=n
        }
      }
    }
    if(count>largest){
      second=largest
      largest=count
      top=lo
      bottom=hi
    }else second=Math.max(second,count)
  }
  const sparks=pose.role==='eda' && (pose.act==='offer'||pose.act==='work')
  if(second>(sparks?2:0))throw Error(label+' detached cluster of '+second+' pixels')
  // Projected steps away from the camera move a planted sole up the
  // texture. Check a tighter bound in profile, where depth vanishes.
  const delta=bottom-pivotY
  const retreat=Math.round(Math.abs(pose.front)*(11+4.5*pose.run)*pose.effort*.36)
  if(delta< -2-retreat || delta>2)throw Error(label+' sole offset '+delta+' px')
  if(pose.role!=='dog'){
    const {hx,hy,sx,sy,nod}=pose
    const eye=hy+Math.round(nod*4)
    if(!Number.isFinite(hx+eye+sx+sy)||top>pivotY+eye-6)throw Error(label+' missing head')
    for(let y=eye+1;y<=sy+2;y++){
      const center=pivotX+Math.round(sx+(hx-sx)*(sy+2-y)/(sy+2-eye))
      let support=0
      for(let x=center-2;x<=center+2;x++)if(solid((pivotY+y)*width+x))support++
      if(support<3)throw Error(label+' neck gap at row '+(pivotY+y))
    }
  }
  return {margin,delta,second}
}

export async function auditPoses({atlas=new URL('../../game/haven/heads.json',import.meta.url),cycles=3,onFrame,looks}={}) {
  if(looks)assert.ok(looks.length===2 && looks.every(appearance.validLook),'Expected two keeper looks')
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(42,1,.1,50)
  camera.position.set(0,1,5)
  const sources={'haven/heads.json':await readFile(atlas,'utf8')}
  const available=JSON.parse(sources['haven/heads.json'])
  // Old atlases from before Latch still support comparison sheets.
  const cast=looks?[]:Object.entries(tasks).filter(([id])=>!['finch','dyer'].includes(id)||available[id])
  const sheets=new WeakMap(),scratch={}
  const modules={
    'haven/appearance.js':appearance,
    'haven/headAtlas.js':headAtlas,'haven/spriteKeeper.js':spriteKeeper,
    'haven/citizenFigure.js':citizenFigure,'haven/citizenSpaniel.js':citizenSpaniel,
    'haven/citizenPortrait.js':citizenPortrait,'haven/citizenProps.js':citizenProps,
    'haven/spriteRaster.js':{createRaster(...args){
      const sheet=spriteRaster.createRaster(...args)
      sheets.set(sheet.texture,sheet)
      return {...sheet,draw(artist,pose){
        sheet.pose=pose
        return sheet.draw(artist,pose)
      }}
    }}
  }
  const people=createPeople({THREE,modules,sources},scene,camera)
  const stats={frames:0,margin:Infinity,lowestSole:-Infinity,highestSole:Infinity,largestSpeck:0}
  function batch(actors,speed,dt){
    // Start each batch at stride phase zero. For the keepers, eight
    // frames span one cycle. NPCs follow their own shorter steps.
    people.update(0,0,{})
    const npcs=actors.filter(a=>!a.id.startsWith('@'))
    const view={player:actors.find(a=>a.id==='@keeper'),partner:actors.find(a=>a.id==='@partner'),npcs}
    if(looks)[view.look,view.partnerLook]=looks
    for(const actor of actors)Object.assign(actor,{x:0,z:0,speed,yaw:actor.dir*Math.PI/4})
    for(let i=0;i<8*cycles;i++){
      people.update(i===0?0:dt,1+i*dt,view)
      for(const actor of actors){
        const {id,dir,action,weapon}=actor
        const mesh=scene.getObjectByName('Dunlin · '+id)
        const label=[id,weapon,action,dir,i].filter(x=>x!=null).join('/')
        assert.ok(mesh?.visible,label+' missing sprite')
        const sheet=sheets.get(mesh.material.map)
        const {pose}=sheet
        assert.equal(pose.role,id.startsWith('@')?'keeper':id,label)
        assert.equal(pose.partner,id==='@partner',label)
        assert.equal(mesh.scale.x<0,dir>4,label)
        assert.ok(Math.abs(pose.front-Math.cos(actor.yaw))<1e-6,label+' forward projection')
        assert.ok(Math.abs(pose.side-Math.abs(Math.sin(actor.yaw)))<1e-6,label+' profile projection')
        if(weapon&&speed>0){
          const step=pose.phase/tau-i/8
          assert.ok(Math.abs(step-Math.round(step))<1e-6,label+' unexpected stride period')
        }
        const {margin,second,delta}=checkContact(sheet,label,scratch)
        stats.frames++
        stats.margin=Math.min(stats.margin,margin)
        stats.lowestSole=Math.max(stats.lowestSole,delta)
        stats.highestSole=Math.min(stats.highestSole,delta)
        stats.largestSpeck=Math.max(stats.largestSpeck,second)
        if(onFrame&&i<8)onFrame(sheet,actor,i,mesh.scale.x<0)
      }
    }
  }
  try{
    for(let dir=0;dir<8;dir++){
      for(const weapon of weapons)for(const [action,speed,dt] of [
        // Use the actual travel speeds. At 3.2 m/s the rig blends 1/12
        // of the run cycle into the 1.66 m walk, making a 1.7175 m stride.
        ['idle',0,.1],['walk',3.2,1.7175/(8*3.2)],['run',5.6,2.35/(8*5.6)]
      ])batch(['@keeper','@partner'].map(id=>({id,dir,weapon,action})),speed,dt)
      if(!cast.length)continue
      const actions=cast.map(([id,list])=>[id,[...new Set([...list,'talk','idle'])]])
      for(let j=0;j<Math.max(...actions.map(([,list])=>list.length));j++){
        batch(actions.filter(([,list])=>list[j]).map(([id,list])=>({id,dir,action:list[j]})),0,.1)
      }
      batch(cast.map(([id])=>({id,dir,action:'walk'})),1.2,.1)
    }
  }finally{people.dispose()}
  return stats
}

async function review({atlas,weapon='longsword',audit}){
  assert.ok(weapons.includes(weapon),'Unknown weapon '+weapon)
  const boards=new Map()
  function capture(sheet,{id,dir,action,weapon:kit},frame,mirrored){
    const {width,height,texture}=sheet
    function place(name,col,row,cols,rows){
      if(!boards.has(name))boards.set(name,{tiles:[],width:cols*width,height:rows*height})
      const input=Buffer.from(texture.image.data)
      boards.get(name).tiles.push({input,raw:{width,height,channels:4},left:col*width,top:row*height,mirrored})
    }
    if(id.startsWith('@')){
      const partner=Number(id==='@partner')
      if(action==='idle'&&frame===2)place('idle',dir,partner*3+weapons.indexOf(kit),8,6)
      if(kit===weapon&&dir<=4&&action!=='idle')place(id.slice(1)+'-'+action,frame,dir,8,5)
    }else{
      if(frame!==2)return
      const row=Object.keys(tasks).indexOf(id)
      const job=tasks[id].indexOf(action)
      const count=Object.keys(tasks).length
      if(job>=0&&job<2&&dir<=2)place('tasks',3*job+dir,row,8,count)
      if(dir===7&&action==='talk')place('tasks',6,row,8,count)
      if(dir===1&&action==='walk')place('tasks',7,row,8,count)
    }
  }
  const stats=await auditPoses({atlas,onFrame:audit?null:capture})
  console.log('Travel poses',stats)
  if(audit)return
  const {default:sharp}=await import('sharp')
  const dir='output/playwright/haven/poses'
  await mkdir(dir,{recursive:true})
  for(const [name,{width,height,tiles}] of boards){
    for(const tile of tiles)if(tile.mirrored)tile.input=await sharp(tile.input,{raw:tile.raw}).flop().raw().toBuffer()
    const flat=await sharp({create:{width,height,channels:3,background:'#726f7f'}}).composite(tiles).png().toBuffer()
    await sharp(flat).toFile(dir+'/'+name+'.png')
    await sharp(flat).resize(width*2,null,{kernel:'nearest'}).toFile(dir+'/'+name+'-2x.png')
  }
  console.log(dir,[...boards.keys()].join(', '))
}

if(import.meta.main){
  const {values}=parseArgs({options:{weapon:{type:'string'},atlas:{type:'string'},audit:{type:'boolean'}}})
  await review(values)
}
