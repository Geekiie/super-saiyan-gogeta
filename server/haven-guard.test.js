import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import * as THREE from 'three'
import * as rig from '../game/haven/spriteKeeper.js'
import * as headAtlas from '../game/haven/headAtlas.js'
import * as portrait from '../game/haven/citizenPortrait.js'
import { createRaster } from '../game/haven/spriteRaster.js'
import { resolveLook, swatches } from '../game/haven/appearance.js'
import { drawGuard, guardFrame } from '../game/haven/tailor.js'

const data=await readFile(new URL('../game/haven/heads.json',import.meta.url),'utf8')
const ctx={sources:{'haven/heads.json':data},modules:{
  'haven/spriteKeeper.js':rig,'haven/headAtlas.js':headAtlas,'haven/citizenPortrait.js':portrait
}}

function colorAt(pixels,i){
  return pixels[i]*65536+pixels[i+1]*256+pixels[i+2]
}

test('The iris stays on the authored pixels for each cut, complexion, eye color and facing',()=>{
  const shapes=['keeper','partner','gale','briar'],art=JSON.parse(data)
  for(const [cut,role] of shapes.entries())for(let tone=0;tone<8;tone++)for(let eye=0;eye<8;eye++){
    const look=String(cut)+'3'+tone+eye+'00'
    const {heads,palette}=resolveLook(ctx,look)
    const tile=createRaster(THREE,32,32,16,20,palette)
    const colors=tone>=6&&eye===7?{j:'632527',k:'2f1823'}:swatches[2][eye].colors
    for(const [name,front] of [['front',1],['quarter',.7],['side',0],['braced',0],['blinkQuarter',.7]]){
      tile.draw(brush=>heads.draw(brush,role,0,0,front,name==='blinkQuarter',0,name==='braced'))
      const pixels=tile.texture.image.data
      let count=0
      for(const [i,ch] of [...art[role].frames[name].join('')].entries())if(ch==='k'||ch==='j'){
        assert.equal(colorAt(pixels,i*4),parseInt(colors[ch],16),look+' '+name)
        if(ch==='j')count++
      }
      assert.equal(count,name==='blinkQuarter'?0:front>0?2:1)
    }
    tile.texture.dispose()
  }
})

test('The Outfitter retains the entire weapon, ribbon and face through a guard cycle',()=>{
  const {width,height,x,y}=guardFrame
  for(let cut=0;cut<4;cut++){
    const {heads,palette}=resolveLook(ctx,cut+'37711')
    const tile=createRaster(THREE,width,height,x,y,palette)
    const wide=createRaster(THREE,width+64,height+64,x+32,y+32,palette)
    const count=tile=>{
      const pixels=tile.texture.image.data
      let n=0
      for(let i=3;i<pixels.length;i+=4)if(pixels[i])n++
      return n
    }
    for(const grip of ['longsword','hammer','daggers'])for(let i=0;i<80;i++){
      const t=i/20
      drawGuard(tile,rig,heads,grip,t)
      drawGuard(wide,rig,heads,grip,t)
      assert.equal(count(tile),count(wide),grip+' cropped at '+t)
      const data=tile.texture.image.data
      let iris=0
      for(let j=0;j<data.length;j+=4)if(colorAt(data,j)===0x632527)iris++
      assert.equal(iris,t>3.88?0:1,grip+' iris at '+t)
    }
    tile.texture.dispose()
    wide.texture.dispose()
  }
})
