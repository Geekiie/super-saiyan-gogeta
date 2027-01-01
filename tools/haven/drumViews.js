// Offline browser proof of the actual scenery, wheel and perspective lens.
// npm run haven isn't needed. Pass --duel to include the Dredger and effects.
// node tools/haven/drumViews.js --duel --size=1280,800 --survey
import {chromium} from 'playwright'
import {mkdir,readdir,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createDrumTerrain} from '../../game/haven/drum.js'
import {createTravel} from '../../game/haven/dunlinTravel.js'
import {createRoute} from '../../game/haven/wayfinding.js'

const args=process.argv.slice(2)
const option=(name,def)=>args.find(a=>a.startsWith('--'+name+'='))?.split('=')[1]||def
const [width,height]=option('size','1280,800').split(',').map(Number)
const duel=args.includes('--duel'),reduced=args.includes('--reduced'),survey=args.includes('--survey')
const frames=Number(option('frames','2'))
for(const n of [width,height,frames])assert.ok(Number.isInteger(n)&&n>0)
const terrain=createDrumTerrain(),travel=createTravel(terrain)
for(const dest of [{x:-2,z:.06},{x:-3.27,z:-1.28},{x:-3.45,z:1.8},...terrain.landmarks]){
  const route=createRoute(terrain,travel.player,dest)
  for(let n=0;n<540;n++){
    const input=route.input(travel.player)
    if(!input)break
    travel.step(1/60,input)
  }
  assert.ok(Math.hypot(travel.player.x-dest.x,travel.player.z-dest.z)<.1)
}
for(const [x,z]of [[.72,0],[-2,12.7],[-5.4,5],[-3,-3.4],[NaN,2],['-3',9]])
  assert.equal(terrain.walkable(x,z),false)
const dir='output/playwright/haven/drum/'+option('name','review').replace(/[^\w-]/g,'')
await mkdir(dir,{recursive:true})
const names=(await readdir('game/haven')).filter(f=>/^(drum|dunlinKit|dunlinPeople|citizen|sprite|headAtlas|appearance|fieldCamera|duellists|dredgerEffects|resonator)\w*\.js$/.test(f))
const allowed=['node_modules/three/build/three.module.js','node_modules/three/build/three.core.js',...names.map(n=>'game/haven/'+n)]
const sources={'haven/heads.json':await readFile('game/haven/heads.json','utf8')}
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[]
try{
  const page=await browser.newPage({viewport:{width,height}})
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  page.on('pageerror',e=>errors.push(e.stack))
  await page.route('**/*',async route=>{
    const name=new URL(route.request().url()).pathname.slice(1)
    if(!name)return route.fulfill({contentType:'text/html',body:'<!doctype html><style>body{margin:0;overflow:hidden}</style>'})
    if(!allowed.includes(name))return route.abort()
    await route.fulfill({contentType:'text/javascript',body:await readFile(name)})
  })
  await page.goto('http://127.0.0.1/')
  console.log(await page.evaluate(async({names,sources,width,height,duel,reduced})=>{
    const THREE=await import('/node_modules/three/build/three.module.js')
    const modules={}
    for(const n of names)modules['haven/'+n]=await import('/game/haven/'+n)
    const renderer=new THREE.WebGLRenderer({preserveDrawingBuffer:true,antialias:true})
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=THREE.PCFShadowMap
    renderer.setSize(width,height)
    document.body.appendChild(renderer.domElement)
    const start=performance.now(),ctx={THREE,modules,renderer,sources}
    const stage=modules['haven/drum.js'].createDrum(ctx),{scene,camera}=stage
    const people=modules['haven/dunlinPeople.js'].createPeople(ctx,scene,camera)
    const actors=duel?modules['haven/duellists.js'].createDuellists(ctx,scene,camera,'dredger'):null
    const {frameCamera,sites}=modules['haven/fieldCamera.js']
    let t=0,surveying=false
    function frame(opts,dt){
      const {x=-2,z=.06,elapsed,peer=false,watch=false}=opts
      const focus=elapsed!==undefined
      const view={x,z,peer,origin:sites.drum.origin,look:'000000',partnerLook:'110111',id:'dredger',
        phase:watch?'watching':!focus?'ready':elapsed<1?'intro':'playing',
        spectating:watch,reduceMotion:reduced,reduceFlashes:reduced,...opts}
      if(actors&&opts.coda)view.coda=actors.coda()
      if(focus)Object.assign(view,frameCamera(view,elapsed,t,view.origin))
      t+=dt
      stage.update(dt,t,view)
      const player={x,y:0,z,yaw:z>2?Math.PI:1.57,speed:0}
      people.update(dt,t,{player:focus?null:player,ground:stage.ground,daylight:.55,reduceMotion:reduced})
      actors?.update(dt,t,{...view,visible:!surveying,idle:!focus&&!watch})
      renderer.render(scene,camera)
      if(renderer.getRenderTarget()!==null)throw Error('unrestored target')
    }
    window.demo={THREE,scene,camera,stage,people,actors,renderer,frame,survey(){surveying=true}}
    return {buildMs:Math.round(performance.now()-start)}
  },{names,sources,width,height,duel,reduced}))
  const combat={elapsed:1,peer:true}
  const scenes={
    landing:{x:-3,z:9},causeway:{x:-3,z:4.6},approach:{},watch:{x:-3.45,z:1.8,watch:true},
    shift:{elapsed:.49},solo:{elapsed:1},duet:combat,hush:{...combat,still:1},fury:{...combat,fury:1},
    lift:{...combat,coda:{win:true,fullCombo:false,age:4}},
    spark:{...combat,coda:{win:true,fullCombo:true,age:2.65}},
    mill:{...combat,coda:{win:true,fullCombo:true,age:5}},
    return:{liberated:true,brood:true}
  }
  for(const [id,shot]of Object.entries(scenes)){
    const only=args.filter(a=>!a.startsWith('--'))
    if(only.length&&!only.includes(id))continue
    const stats=await page.evaluate(async({frames,shot})=>{
      const {frame,renderer,actors}=window.demo
      const times=[]
      if(shot.coda){
        const {win,fullCombo,age}=shot.coda
        const prep={...shot,coda:null}
        actors?.reset()
        for(let n=0;n<12;n++)frame(prep,.1)
        actors?.finish(win,false,{paired:true,fullCombo})
        const steps=Math.ceil(age*10)
        for(let n=0;n<steps;n++)frame({...shot,coda:{...shot.coda,age:n*age/steps}},age/steps)
        if(actors&&Math.abs(actors.coda().age-age)>.001)throw Error('Ending time mismatch')
      }else if(shot.liberated||shot.still||shot.fury)for(let n=0;n<12;n++)frame(shot,.1)
      for(let i=0;i<frames;i++){
        const time=await new Promise(requestAnimationFrame)
        times.push(time)
        frame(shot,1/60)
      }
      const intervals=times.slice(3).map((t,i)=>t-times[i+2]).sort((a,b)=>a-b)
      const {calls,triangles}=renderer.info.render
      return {calls,triangles,median:intervals[Math.floor(intervals.length*.5)],p95:intervals[Math.floor(intervals.length*.95)]}
    },{frames,shot})
    if(errors.length)throw Error(errors[0])
    console.log(id,stats)
    await page.screenshot({path:dir+'/'+id+'.png'})
  }
  if(survey){
    const samples=[]
    for(let z=-3;z<12.3;z+=.74)for(let x=-6.34;x<.65;x+=.71)if(terrain.walkable(x,z))samples.push({x,z})
    const result=await page.evaluate(samples=>{
      const {THREE,scene,camera,renderer,frame}=window.demo
      scene.traverse(obj=>{
        for(const a of Object.values(obj.geometry?.attributes??{}))if(!a.array.every(Number.isFinite))
          throw Error('Invalid vertices '+obj.name)
      })
      window.demo.survey()
      frame(samples[0],0)
      const keeper=scene.getObjectByName('Dunlin · @keeper')
      keeper.material.onBeforeCompile=shader=>{
        const where=shader.fragmentShader.lastIndexOf('}')
        shader.fragmentShader=shader.fragmentShader.slice(0,where)+'gl_FragColor=vec4(1.,0.,1.,1.);}'
      }
      keeper.material.needsUpdate=true
      keeper.renderOrder=100
      renderer.shadowMap.enabled=false
      scene.traverse(obj=>{if(obj.material?.transparent)obj.layers.disableAll()})
      const width=renderer.domElement.width,height=renderer.domElement.height
      const rt=new THREE.WebGLRenderTarget(width,height)
      const pixels=new Uint8Array(width*height*4)
      function mask(p,mode){
        keeper.material.depthFunc=mode
        renderer.setRenderTarget(rt)
        renderer.render(scene,camera)
        const left=Math.floor(width*(p.x+1)/2)-Math.floor(height*.1)
        const top=Math.floor(height*(p.y+1)/2)-Math.floor(height*.1)
        const w=Math.floor(height*.2)
        if(left<0||top<0||left+w>width||top+w>height)throw Error('off-screen mask')
        renderer.readRenderTargetPixels(rt,left,top,w,w,pixels)
        renderer.setRenderTarget(null)
        let n=0
        for(let i=0;i<w*w*4;i+=4)if(pixels[i]>242&&pixels[i+1]<23&&pixels[i+2]>242)n++
        return n
      }
      for(const s of samples){
        frame(s,.04)
        const p=new THREE.Vector3(s.x,.9,s.z).project(camera)
        const visible=mask(p,THREE.LessEqualDepth),full=mask(p,THREE.AlwaysDepth)
        if(!full)throw Error('empty mask')
        s.visible=visible/full
      }
      rt.dispose()
      return {count:samples.length,worst:samples.sort((a,b)=>a.visible-b.visible).slice(0,3)}
    },samples)
    console.log(result)
    assert.ok(result.worst[0].visible>.93,'Keeper hidden')
  }
  const memory=await page.evaluate(()=>{
    const {stage,people,actors,renderer}=window.demo
    actors?.dispose()
    people.dispose()
    stage.dispose()
    return renderer.info.memory
  })
  assert.deepEqual(memory,{geometries:0,textures:0})
  assert.deepEqual(errors,[])
  console.log('released',memory)
}finally{await browser.close()}
