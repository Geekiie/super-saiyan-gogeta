// node tools/haven/pixels/relics.js
// Record every canvas operation in the native 32 × 32 grid. Test the ink
// against both the dark book and light parchment at 1×, 2× and 8×.
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import sharp from 'sharp'
import {drawRelic,relics} from '../../../game/haven/relics.js'

const dir='output/playwright/haven/relics'
await mkdir(dir,{recursive:true})
const raw={width:32,height:32,channels:4}
const sheet=[]
for(const [id,relic] of relics.entries()){
  const data=Buffer.alloc(32*32*4)
  let painted=0
  const brush={
    fillRect(x,y,w,h){
      assert.ok(Number.isInteger(x)&&x>0&&x<31&&Number.isInteger(y)&&y>0&&y<31,'Allow one clear edge pixel')
      assert.equal(w,1)
      assert.equal(h,1)
      assert.match(this.fillStyle,/^#[0-9a-f]{6}$/)
      const offset=4*(y*32+x)
      assert.equal(data[offset+3],0,'Unexpected overdraw')
      data.writeUInt32BE(parseInt(this.fillStyle.slice(1)+'ff',16),offset)
      painted++
    }
  }
  const canvas={getContext(mode){assert.equal(mode,'2d');return brush}}
  drawRelic(canvas,id)
  assert.deepEqual([canvas.width,canvas.height],[32,32])
  if(!id){
    assert.equal(painted,0)
    continue
  }
  assert.ok(painted>0)
  const input=await sharp(data,{raw}).png().toBuffer()
  await sharp(input).toFile(dir+'/'+relic.enemy+'.png')
  const left=(id-1)*36+2
  for(const top of [2,38])sheet.push({input,left,top})
  console.log(relic.name,painted,'pixels')
}
const panel=background=>({create:{width:108,height:36,channels:4,background}})
const png=await sharp({create:{width:108,height:72,channels:4,background:'#0c2230'}})
  .composite([{input:panel('#edd9b8'),top:36,left:0},...sheet]).png().toBuffer()
for(const scale of [1,2,8])await sharp(png).resize(108*scale,null,{kernel:'nearest'}).toFile(dir+'/proof-'+scale+'x.png')
