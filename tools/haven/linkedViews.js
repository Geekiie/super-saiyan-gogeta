// node tools/haven/linkedViews.js [longsword:daggers hammer:hammer reduced]
// Isolate the finishing poses and their timing in the real causeway scene.
import {chromium} from 'playwright'
import {readdir,readFile,mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const dir='output/playwright/haven/linked'
await mkdir(dir,{recursive:true})
const names=(await readdir('game/haven')).filter(name=>/^(dunlin|sprite|fieldCamera|duellists|headAtlas)\w*\.js$/.test(name))
const sources={'haven/heads.json':await readFile('game/haven/heads.json','utf8')}
const files=['node_modules/three/build/three.module.js','node_modules/three/build/three.core.js',...names.map(n=>'game/haven/'+n)]
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[]
try {
  const page=await browser.newPage({viewport:{width:960,height:600}})
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  page.on('pageerror',e=>errors.push(e.stack))
  await page.route('**/*',async route=>{
    const name=new URL(route.request().url()).pathname.slice(1)
    if(!name)return route.fulfill({contentType:'text/html',body:'<!doctype html><style>body{margin:0;overflow:hidden}</style>'})
    if(!files.includes(name))return route.abort()
    await route.fulfill({contentType:'text/javascript',body:await readFile(name)})
  })
  await page.goto('http://127.0.0.1/')
  await page.evaluate(async ({names,sources})=>{
    const THREE=await import('/node_modules/three/build/three.module.js')
    const modules={}
    for(const f of names)modules['haven/'+f]=await import('/game/haven/'+f)
    const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=THREE.PCFShadowMap
    renderer.setSize(innerWidth,innerHeight)
    const ctx={THREE,modules,renderer,sources}
    const stage=modules['haven/dunlin.js'].createDunlin(ctx)
    const actors=modules['haven/duellists.js'].createDuellists(ctx,stage.scene,stage.camera)
    window.demo={stage,renderer,actors,field:modules['haven/fieldCamera.js']}
  },{names,sources})
  const options=process.argv.slice(2)
  for(const pair of options.length?options:['longsword:longsword','daggers:hammer','hammer:daggers','reduced']){
    assert.match(pair,/^(?:(?:longsword|daggers|hammer):(?:longsword|daggers|hammer)|reduced)$/)
    const sheet=await page.evaluate(pair=>{
      const [weapon,partnerWeapon]=pair==='reduced'?['daggers','hammer']:pair.split(':')
      const {stage,renderer,actors,field}=window.demo
      const {scene,camera}=stage
      const view={...field.home,phase:'playing',zoom:.67,daylight:.81,peer:true,stance:1,origin:field.mark,
        weapon,partnerWeapon,reduceMotion:pair==='reduced',fullCombo:true}
      const canvas=document.createElement('canvas')
      const w=578,h=380
      canvas.width=w*3
      canvas.height=h*3
      const c=canvas.getContext('2d')
      const dt=.01
      actors.reset()
      stage.update(dt,24.4,{...view,...field.frameCamera(view,5,24.4)})
      actors.update(dt,24.4,view)
      for(const remote of [false,true])actors.strike({remote,lane:0,grade:'perfect'})
      for(let i=1;i<=60;i++)actors.update(dt,24.4+i*dt,view)
      actors.finish(true,true,{paired:true,fullCombo:true,synchronized:94})
      const cuts=[0,10,18,25,39,52,79,100,222]
      for(let i=0;i<=cuts.at(-1);i++){
        const t=25+i*dt,j=cuts.indexOf(i)
        if(j>=0)stage.update(dt,t,{...view,...field.frameCamera(view,5,t)})
        actors.update(dt,t,view)
        if(j<0)continue
        renderer.render(scene,camera)
        const x=(j%3)*w,y=Math.floor(j/3)*h
        c.drawImage(renderer.domElement,366,62,w,h,x,y,w,h)
        c.fillStyle='#121727'
        c.fillRect(x,y,61,20)
        c.fillStyle='#fff'
        c.font='13px monospace'
        c.fillText((i*dt).toFixed(2)+'s',x+7,y+15)
      }
      return canvas.toDataURL()
    },pair)
    const path=dir+'/'+pair.replace(':','-')+'.png'
    await writeFile(path,Buffer.from(sheet.split(',')[1],'base64'))
    console.log(path)
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
}
