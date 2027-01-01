import test from 'node:test'
import assert from 'node:assert/strict'
import { auditPoses,checkContact } from '../tools/haven/poses.js'
import { keeperColors,partnerColors } from '../game/haven/spriteKeeper.js'

test('Both travelling keepers and the working cast keep their silhouettes across eight facings',async()=>{
  const cast=new Set(),travel=new Set()
  const {frames,margin}=await auditPoses({cycles:1,onFrame(sheet,{id,action,dir,weapon},i){
    cast.add(id)
    if(!weapon||i!==2)return
    travel.add([id,action,dir,weapon].join('/'))
    const palette=id==='@partner'?partnerColors:keeperColors
    const silk=parseInt(palette.silk,16)
    const data=sheet.texture.image.data
    let matches=0
    for(let p=0;p<data.length;p+=4){
      if(data[p+3]&&((data[p]<<16)|(data[p+1]<<8)|data[p+2])===silk)matches++
    }
    assert.ok(matches>0,id+' lost its scarf colour')
  }})
  assert.ok(frames>=5000)
  assert.ok(margin>0)
  assert.equal(travel.size,2*3*8*3)
  assert.ok(cast.has('dog')&&cast.has('eda')&&cast.size>=14)
})

test('Contact checks reject a clipped or separated limb, a missing collar and a floating pose',()=>{
  const width=30,height=40,pivotX=15,pivotY=34
  const data=new Uint8Array(4*width*height)
  const paint=(x,y,w,h)=>{for(let j=y;j<y+h;j++)for(let k=x;k<x+w;k++)data[4*(j*width+k)+3]=255}
  const pose={role:'keeper',hx:0,hy:-20,sx:0,sy:-12,nod:0,front:1,run:0,effort:0}
  const sheet={width,height,pivotX,pivotY,pose,texture:{image:{data}}}
  function check(){return checkContact(sheet,'fixture')}
  paint(10,6,11,10)
  paint(15,16,1,4)
  paint(10,20,11,9)
  assert.throws(check,/sole offset/)
  paint(10,29,4,6)
  assert.throws(check,/neck gap/)
  paint(14,16,3,4)
  assert.doesNotThrow(check)
  paint(23,19,4,10)
  assert.throws(check,/detached cluster/)
  paint(20,20,4,3)
  assert.doesNotThrow(check)
  paint(27,26,3,3)
  assert.throws(check,/clipped/)
})
