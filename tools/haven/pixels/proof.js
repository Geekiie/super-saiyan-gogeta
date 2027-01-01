// node tools/haven/pixels/proof.js [pass] • Draw directly from the source
// cels before pressing a build. Only nearest-neighbour zooms are permitted.
import {mkdir} from 'node:fs/promises'
import sharp from 'sharp'
import * as THREE from 'three'
import {sheet} from './press.js'
import {drawGuard,guardFrame} from '../../../game/haven/tailor.js'
const name=process.argv[2]??'working'
if(!/^[a-zA-Z0-9_-]+$/.test(name))throw Error('Pass name must be a simple slug')
const dir='output/playwright/haven/ink/'+name
await mkdir(dir,{recursive:true})
const roles=['keeper','partner','gale','briar']
const looks=['000000','110111','221220','333333']
const sources={},modules={}
const art={}
for(const f of ['appearance','citizenFigure','citizenPortrait','citizenProps','spriteRaster','headAtlas','spriteKeeper'])
  modules['haven/'+f+'.js']=await import('../../../game/haven/'+f+'.js')
for(const role of roles)art[role]=(await import('./art/'+role+'.js')).default
sources['haven/heads.json']=JSON.stringify(art)
const ctx={modules,sources,THREE}
const mod=k=>modules['haven/'+k+'.js']
const entries=[],faces=[],guards=[]
for(const [row,role]of roles.entries()){
  const suite=art[role]
  const suit=mod('appearance').resolveLook(ctx,looks[row])
  const raster=mod('spriteRaster').createRaster(THREE,112,96,56,86,suit.palette)
  const raw={width:112,height:96,channels:4}
  for(let i=0;i<8;i++){
    const yaw=i*Math.PI/4
    raster.draw(mod('citizenFigure').drawFigure,{heads:suit.heads,role:'keeper',artist:mod('citizenProps'),
      portrait:mod('citizenPortrait'),act:'idle',time:.52,phase:.1,effort:0,run:0,
      side:Math.abs(Math.sin(yaw)),front:Math.cos(yaw),weapon:'longsword'})
    const tile=sharp(Buffer.from(raster.texture.image.data),{raw})
    if(i>4)tile.flop()
    const input=await tile.extract({left:36,top:10,width:40,height:78}).png().toBuffer()
    entries.push({input,left:i*41,top:row*80})
  }
  raster.texture.dispose()
  // Compare combat guards against the walking turnaround using the
  // exact same cut, dyes, stance and physical canvas as the Outfitter.
  const {width,height,x,y}=guardFrame
  const stance=mod('spriteRaster').createRaster(THREE,width,height,x,y,suit.palette)
  for(const [column,weapon] of ['longsword','hammer','daggers'].entries()){
    drawGuard(stance,mod('spriteKeeper'),suit.heads,weapon,.52)
    const input=await sharp(Buffer.from(stance.texture.image.data),{raw:{width,height,channels:4}})
      .extract({left:0,top:36,width,height:82}).png().toBuffer()
    guards.push({input,left:column*width,top:row*84})
  }
  stance.texture.dispose()
  for(let i=0;i<9;i++){
    const input=await sharp(sheet(suite)).extract({left:i*32+2,top:4,width:27,height:28}).png().toBuffer()
    faces.push({input,left:i*28,top:row*29})
  }
}
for(const [id,width,height,content,scale] of [['cels',251,115,faces,6],['turn',327,318,entries,3],['guards',384,334,guards,3]]){
  const png=await sharp({create:{width,height,channels:4,background:'#676273'}}).composite(content).png().toBuffer()
  await sharp(png).toFile(dir+'/'+id+'.png')
  await sharp(png).resize(width*scale,null,{kernel:'nearest'}).toFile(dir+'/'+id+'-zoom.png')
}
console.log(dir)
