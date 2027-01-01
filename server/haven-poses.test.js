import test from 'node:test'
import assert from 'node:assert/strict'
import { auditPoses,checkContact } from '../tools/haven/poses.js'
import { keeperColors,partnerColors } from '../game/haven/spriteKeeper.js'
import { readFile } from 'node:fs/promises'

test('Custom eyes and hair keep their anchors in both travelling roles across every stride',async()=>{
  const art=JSON.parse(await readFile(new URL('../game/haven/heads.json',import.meta.url),'utf8'))
  const roles=['keeper','partner','gale','briar']
  const frames=['front','quarter','side','turn','back','turn','side','quarter']
  const lids={front:'blinkFront',quarter:'blinkQuarter',side:'blinkSide'}
  // Verify the rendered texture after the pack, scarf and weapons are layered.
  for(let cut=0;cut<4;cut++){
    const looks=[cut+'37711',(cut+1)%4+'36722']
    const result=await auditPoses({looks,cycles:1,onFrame(sheet,{id,dir}) {
      const {pose,pivotX,pivotY,width,texture}=sheet
      const look=looks[Number(id==='@partner')]
      const {frames:cels}=art[roles[look[0]]]
      const name=frames[dir]
      const rows=cels[pose.blink&&lids[name]||name]
      const x=pivotX+pose.hx-16,y=pivotY+pose.hy+Math.round(pose.nod*4)-20
      const pixels=texture.image.data
      for(let row=0;row<rows.length;row++){
        for(let col=0;col<rows[row].length;col++){
          const key=rows[row][col]
          if(key!=='j'&&key!=='k'&&key!=='h')continue
          const at=4*((row+y)*width+col+x)
          const rgb=pixels[at]*65536+pixels[at+1]*256+pixels[at+2]
          assert.equal(rgb,key==='k'?0x2f1823:key==='j'?0x632527:0xefc7ac,look+' '+name+' '+key)
        }
      }
    }})
    assert.equal(result.frames,2*3*3*8*8)
    assert.equal(result.largestSpeck,0)
  }
})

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
