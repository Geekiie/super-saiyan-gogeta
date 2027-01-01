// Render the real village assets using the same camera and shader stack as play.
// node tools/haven/latchViews.js --details --size=1440,900
// node tools/haven/latchViews.js west east --daylight=.08 --frames=60
// node tools/haven/latchViews.js spawn --survey --size=800,500 --reduced
// node tools/haven/latchViews.js --watch --size=1280,800 --name=watch
// node tools/haven/latchViews.js --duel --survey --size=1280,800 --name=windray
import {chromium} from 'playwright'
import {readdir,readFile,mkdir} from 'node:fs/promises'
import {createLatchTerrain} from '../../game/haven/latchSurvey.js'
import {sites} from '../../game/haven/fieldCamera.js'
import assert from 'node:assert/strict'

const args=process.argv.slice(2)
const option=(name,def)=>args.find(a=>a.startsWith('--'+name+'='))?.split('=')[1]||def
const [width,height]=option('size','1440,900').split(',').map(Number)
const daylight=Number(option('daylight','.94')),rain=Number(option('rain','0'))
const tide=Number(option('tide','.2')),pennant=Number(option('pennant','0'))
const frames=Number(option('frames','3')),reduceMotion=args.includes('--reduced')
const watch=args.includes('--watch'),duel=args.includes('--duel')
for(const n of [width,height,frames])assert(Number.isSafeInteger(n)&&n>0,'positive size and frame count required')
for(const n of [daylight,rain,tide])assert(n>=0&&n<=1,'lighting and tide range from 0 to 1')
assert([0,1,2].includes(pennant),'unknown pennant')
const terrain=createLatchTerrain()
const locations=[{...terrain.spawn,id:'spawn'},...terrain.landmarks,
  {id:'west',x:-27,z:-5},{id:'east',x:22,z:-18},{id:'court',x:1,z:10.6},
  {id:'landing',x:1,z:21.6},{id:'trail',x:11,z:-5}]
for(const p of locations) assert(terrain.walkable(p.x,p.z),p.id+' is inaccessible')
const byID=Object.fromEntries(locations.map(p=>[p.id,p]))
const view=(id,options={})=>({...byID[id],...options})
const views=args.filter(s=>!s.startsWith('--')).map(id=>{
  if(Object.hasOwn(byID,id))return byID[id]
  const [x,z]=id.split(',').map(Number)
  assert(Number.isFinite(x)&&Number.isFinite(z),'unknown location '+id)
  assert(terrain.walkable(x,z),'Unknown or blocked location '+id)
  return {x,z,id}
})
if(args.includes('--details'))views.push(view('skiff'),view('gantry'),view('arch',{tide:.2}),
  view('arch',{id:'high',tide:.8}),view('ledge',{trailVisible:true}),
  view('loft',{pennant:1}),view('loft',{id:'crimson',pennant:2}))
if(args.includes('--weather'))views.push(view('east',{id:'moon',daylight:.08}),
  view('west',{id:'sunset',daylight:.43}),view('skiff',{id:'rain',daylight:.57,rain:1,tide:1}),
  view('gantry',{id:'quiet',reduceMotion:true,reduceFlashes:true,daylight:.12,rain:.65}))
if(watch||duel){
  const stage=(id,elapsed,opts={})=>view('windray',{id,elapsed,...sites.latch.home,peer:true,...opts})
  views.push(view('east'),stage('approach',0),stage('shift',.49),stage('solo',1,{peer:false}),
    stage('duet',1),stage('moonlit',1,{daylight:.08}),stage('squall',1,{daylight:.45,rain:.86}))
  if(duel)views.push(view('windray',{id:'spectator',...sites.latch.stand,spectating:true,phase:'watching'}))
}
if(!views.length)views.push(...locations)
const dir='output/playwright/haven/latch/'+option('name','review').replace(/[^\w-]/g,'')
await mkdir(dir,{recursive:true})
const names=(await readdir('game/haven')).filter(name=>/^(latch|dunlin|citizen|sprite|headAtlas|appearance|fieldCamera|duellists|rayEffects)\w*\.js$/.test(name))
const sources={'haven/heads.json':await readFile(option('atlas','game/haven/heads.json'),'utf8')}
const files=['node_modules/three/build/three.module.js','node_modules/three/build/three.core.js',...names.map(n=>'game/haven/'+n)]
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[]
try {
  const page=await browser.newPage({viewport:{width,height}})
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  page.on('pageerror',e=>errors.push(e.stack))
  await page.route('**/*',async route=>{
    const name=new URL(route.request().url()).pathname.slice(1)
    if(!name)return route.fulfill({contentType:'text/html',body:'<!doctype html><style>body{margin:0;overflow:hidden}</style>'})
    if(!files.includes(name))return route.abort()
    await route.fulfill({contentType:'text/javascript',body:await readFile(name)})
  })
  await page.goto('http://127.0.0.1/')
  console.log(await page.evaluate(async ({names,sources,width,height,duel})=>{
    const THREE=await import('/node_modules/three/build/three.module.js')
    const modules={}
    for(const f of names) modules['haven/'+f]=await import('/game/haven/'+f)
    const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=THREE.PCFShadowMap
    renderer.setSize(width,height)
    document.body.appendChild(renderer.domElement)
    const boot=performance.now()
    const ctx={THREE,modules,renderer,sources}
    const stage=modules['haven/latch.js'].createLatch(ctx)
    const people=modules['haven/dunlinPeople.js'].createPeople(ctx,stage.scene,stage.camera)
    const quest=modules['haven/latchQuest.js'].createLatchQuest()
    const origin={...stage.landmarks.find(p=>p.id==='windray')}
    origin.y=stage.ground(origin.x,origin.z)
    const actors=duel?modules['haven/duellists.js'].createDuellists(ctx,stage.scene,stage.camera,origin.id):null
    const {frameCamera}=modules['haven/fieldCamera.js']
    window.demo={stage,renderer,people,THREE,quest,origin,actors,frameCamera}
    return {buildMs:Math.round(performance.now()-boot),modules:names.filter(n=>n.startsWith('latch'))}
  },{names,sources,width,height,duel}))
  for(const v of views) {
    const result=await page.evaluate(async ({view,frames})=>{
      const {stage,renderer,people,quest,actors,origin,frameCamera}=window.demo
      const ts=[],intervals=[]
      let last
      const meeting=view.id==='finch'||view.id==='dyer'
      const x=view.x-(meeting?1.45:0),z=view.z+(meeting?.55:0)
      if(!stage.walkable(x,z))throw Error('Blocked approach to '+view.id)
      const player={x,z,y:stage.ground(x,z),yaw:meeting?Math.atan2(view.x-x,view.z-z):.1,speed:0}
      const focus=view.elapsed!==undefined
      const partner=focus&&view.peer?{x:origin.x-3.73,z:origin.z-1.65,y:origin.y,yaw:1.57,speed:0}:null
      if(focus)player.yaw=1.57
      quest.updateTide(view.tide)
      view={...quest.visual(),...view}
      if(focus){
        view.phase=view.elapsed<1?'intro':'playing'
        Object.assign(view,frameCamera(view,view.elapsed,0,origin))
      }
      if(meeting)quest.talk(view.id)
      else quest.close()
      for(let i=0;i<frames;i++) {
        const time=await new Promise(requestAnimationFrame)
        if(i>2)intervals.push(time-last)
        last=time
        const now=performance.now()
        stage.update(1/60,i/60,{...view,x,z,snap:i===0})
        const npcs=quest.npcs(stage,i/60,player)
        people.update(1/60,i/60,{...view,ground:stage.ground,player:actors&&focus?null:player,
          partner:actors?null:partner,npcs})
        actors?.update(1/60,i/60,{...view,origin,visible:focus||x>10&&z< -5,idle:!focus&&!view.spectating,
          look:'000000',partnerLook:'110111'})
        renderer.render(stage.scene,stage.camera)
        ts.push(performance.now()-now)
      }
      const {calls,triangles}=renderer.info.render
      if(renderer.getRenderTarget()!==null)throw Error('unrestored render target')
      const sea=stage.scene.getObjectByName('The sea below Latch')
      if(Math.abs(sea.position.y-(-.7+.6*view.tide))>1e-5)throw Error('tide mismatch')
      const percentile=(a,p)=>a.toSorted((x,y)=>x-y)[Math.floor(a.length*p)].toFixed(1)
      return {calls,triangles,firstMs:Math.round(ts[0]),cpuMs:percentile(ts,.5),
        ...intervals.length&&{rafMedianMs:percentile(intervals,.5),raf95Ms:percentile(intervals,.95)}}
    },{view:{daylight,rain,tide,pennant,reduceMotion,...v},frames})
    console.log(v.id,result)
    if(errors.length)throw Error(errors[0])
    await page.screenshot({path:dir+'/'+v.id.replace(/[^\w.,-]/g,'')+'.png'})
  }
  if(args.includes('--survey')) {
    const report=await page.evaluate(({width,height,reduceMotion})=>{
      // Replace the local figure's final colour, retaining sprite alpha and
      // depth. Compare visible pixels with the same frame painted on top.
      // This detects a small hidden figure even if the camera centre and
      // player foot point both project correctly.
      const {stage,renderer,people,THREE,actors,origin,frameCamera}=window.demo
      const {camera,scene}=stage
      actors?.update(0,0,{visible:false})
      stage.update(0,0,stage.spawn)
      people.update(0,0,{player:stage.spawn,ground:stage.ground})
      const keeper=scene.getObjectByName('Dunlin · @keeper')
      function magenta(shader){
        const end=shader.fragmentShader.lastIndexOf('}')
        shader.fragmentShader=shader.fragmentShader.slice(0,end)+'gl_FragColor=vec4(1.,0.,1.,1.); }'
      }
      keeper.material.onBeforeCompile=magenta
      keeper.material.needsUpdate=true
      keeper.renderOrder=100
      renderer.shadowMap.enabled=false
      // Disable translucent pollen and light shafts during the depth test.
      // Sample without MSAA so edge coverage is independent of the sky.
      scene.traverse(o=>{if(o.material?.transparent)o.layers.disableAll()})
      const mask=new THREE.WebGLRenderTarget(width,height)
      renderer.setRenderTarget(mask)
      const pixels=new Uint8Array(width*height*4)
      function count(p,depthTest,target=keeper) {
        // Preserve depth writes in both passes so sky drawn last
        // cannot replace pixels of the foreground reference.
        target.material.depthFunc=depthTest?THREE.LessEqualDepth:THREE.AlwaysDepth
        renderer.render(scene,camera)
        const r=Math.max(8,Math.ceil((target===keeper?.101:.28)*height))
        const x=Math.floor(width*(1+p.x)/2),y=Math.floor(height*(1+p.y)/2)
        const l=Math.max(0,x-r),b=Math.max(0,y-r)
        const w=Math.min(width,x+r)-l,h=Math.min(height,y+r)-b
        renderer.readRenderTargetPixels(mask,l,b,w,h,pixels)
        let n=0
        for(let i=0;i<4*w*h;i+=4) if (pixels[i]>235 && pixels[i+1]<68 && pixels[i+2]>235) n++
        return n
      }
      const tested=new Set()
      scene.traverse(o=>{
        const g=o.geometry
        if(!g||tested.has(g))return
        tested.add(g)
        for(const a of Object.values(g.attributes))if(!a.array.every(Number.isFinite))throw Error('invalid vertex '+o.name)
        if(g.index&&!g.index.array.every(i=>i<g.attributes.position.count))throw Error('invalid index '+o.name)
      })
      const samples=[]
      let time=0
      function inspect(x,z,yaw) {
        if(!stage.walkable(x,z))throw Error('blocked road at '+x+','+z)
        const dt=.1,y=stage.ground(x,z)
        time+=dt
        stage.update(dt,time,{x,z,reduceMotion})
        if(renderer.getRenderTarget()!==mask)throw Error('unrestored survey target')
        people.update(dt,time,{ground:stage.ground,reduceMotion,player:{x,z,y,yaw,speed:3}})
        const p=new THREE.Vector3(x,y+.9,z).project(camera)
        if(!Number.isFinite(p.x+p.y+p.z)||Math.abs(p.x)>.6||Math.abs(p.y)>.75||Math.abs(p.z)>1)
          throw Error('offscreen at '+x+','+z)
        const visible=count(p,true),full=count(p,false)
        if(!full)throw Error('empty keeper mask at '+x+','+z)
        samples.push({x,z,visible:Math.round(100*visible/full)})
      }
      for(const p of stage.landmarks) inspect(p.x,p.z,0)
      for(const road of [...stage.routes,stage.trail])for(let i=1;i<road.length;i++) {
        const [x,z]=road[i-1],[u,v]=road[i]
        const n=Math.ceil(Math.hypot(u-x,v-z)/.9)
        for(let j=1;j<=n;j++)inspect(x+(u-x)*j/n,z+(v-z)*j/n,Math.atan2(u-x,v-z))
      }
      // The exploration keeper is removed for the combat sprites. Check
      // each silhouette against the rigging and the other two actors
      // throughout the camera drop, including reduced motion.
      const visibility={}
      if(actors){
        people.update(0,0,{})
        for(const name of ['Keeper','Partner','Windray']){
          const actor=scene.getObjectByName(name)
          const paint=actor.material.onBeforeCompile
          actor.material.onBeforeCompile=magenta
          actor.material.needsUpdate=true
          actor.renderOrder=100
          visibility[name]=[]
          for(const t of [0,.27,.49,.72,1,1.42]){
            const view={x:origin.x-2,z:origin.z+.06,origin,peer:true,reduceMotion,phase:t<1?'intro':'playing'}
            Object.assign(view,frameCamera(view,t,t,origin))
            stage.update(.1,t,view)
            actors.update(.1,t,view)
            const p=actor.getWorldPosition(new THREE.Vector3())
            p.y+=1
            p.project(camera)
            if(!Number.isFinite(p.x+p.y+p.z)||Math.abs(p.x)>.94||Math.abs(p.y)>.8||Math.abs(p.z)>1)
              throw Error(name+' offscreen at '+t)
            const visible=count(p,true,actor),full=count(p,false,actor)
            if(!full)throw Error('empty '+name+' mask at '+t)
            visibility[name].push(Math.round(100*visible/full))
          }
          actor.material.onBeforeCompile=paint
          actor.material.depthFunc=THREE.LessEqualDepth
          actor.material.needsUpdate=true
          actor.renderOrder=0
        }
      }
      renderer.setRenderTarget(null)
      mask.dispose()
      samples.sort((a,b)=>a.visible-b.visible)
      return {geometries:tested.size,poses:samples.length,worst:samples.slice(0,6),visibility}
    },{width,height,reduceMotion})
    console.log('survey',report)
    assert.ok(report.worst[0].visible>=90,'keeper obscured along a signed road')
    for(const [name,coverage] of Object.entries(report.visibility))assert.ok(Math.min(...coverage)>=90,name+' obscured in battle')
  }
  const released=await page.evaluate(()=>{
    const {stage,renderer,people,actors}=window.demo
    actors?.dispose()
    people.dispose()
    stage.dispose()
    return {...renderer.info.memory}
  })
  console.log('release',released)
  assert.equal(released.geometries,0)
  assert.equal(released.textures,0)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
