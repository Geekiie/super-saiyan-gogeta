// Repeatable scene review. Load only game modules and Three.js from disk.
// node tools/haven/alderViews.js spawn seam eyrie 4,5 --size=1440,900
// node tools/haven/alderViews.js sluice --signal=2 --siphon --frames=30 --daylight=.12 --rain=.7
// node tools/haven/alderViews.js spawn --survey --size=800,500
// node tools/haven/alderViews.js eyrie --siphon --order=bread --served --frames=60
import {chromium} from 'playwright'
import {readdir,readFile,mkdir} from 'node:fs/promises'
import {createAlderTerrain} from '../../game/haven/alder.js'
import assert from 'node:assert/strict'
const args=process.argv.slice(2)
const option=(name,def)=>args.find(a=>a.startsWith('--'+name+'='))?.split('=')[1]||def
const [width,height]=option('size','1440,900').split(',').map(Number)
const daylight=Number(option('daylight','.94')),rain=Number(option('rain','0'))
const id=option('name','review')
const frames=Number(option('frames','2'))
const reduceMotion=args.includes('--reduced'),siphon=args.includes('--siphon')
const order=option('order',null),served=args.includes('--served')
const signal=Number(option('signal','0'))
const terrain=createAlderTerrain()
const locations=[{...terrain.spawn,id:'spawn'},...terrain.landmarks]
for (const {x,z,id} of locations) assert(terrain.walkable(x,z),id+' is inaccessible')
const views=args.filter(s=>!s.startsWith('--'))
const dir='output/playwright/haven/alder/'+id.replace(/[^\w-]/g,'')
await mkdir(dir,{recursive:true})
const names=(await readdir('game/haven')).filter(name=>/^(alder|dunlin|citizen|sprite|headAtlas)\w*\.js$/.test(name))
const sources={'haven/heads.json':await readFile(option('atlas','game/haven/heads.json'),'utf8')}
const files=['node_modules/three/build/three.module.js','node_modules/three/build/three.core.js',...names.map(n=>'game/haven/'+n)]
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[]
try {
  const page=await browser.newPage({viewport:{width,height}})
  page.on('console',msg=>{ if (msg.type()==='error') errors.push(msg.text()) })
  page.on('pageerror',e=>errors.push(e.stack))
  await page.route('**/*',async route=>{
    const name=new URL(route.request().url()).pathname.slice(1)
    if (!name) return route.fulfill({contentType:'text/html',body:'<!doctype html><style>body{margin:0;overflow:hidden}</style>'})
    if(!files.includes(name))return route.abort()
    await route.fulfill({contentType:'text/javascript',body:await readFile(name)})
  })
  await page.goto('http://127.0.0.1/')
  console.log(await page.evaluate(async ({names,sources,width,height})=>{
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
    const stage=modules['haven/alder.js'].createAlder(ctx)
    const people=modules['haven/dunlinPeople.js'].createPeople(ctx,stage.scene,stage.camera)
    const quest=modules['haven/alderQuest.js'].createAlderQuest()
    window.demo={stage,renderer,people,THREE,quest}
    return {buildMs:Math.round(performance.now()-boot),modules:names.filter(n=>n.startsWith('alder'))}
  },{names,sources,width,height}))
  for(const label of views.length?views:locations.map(l=>l.id)) {
    const [x,z]=label.split(',').map(Number)
    const view=locations.find(p=>p.id===label)??{x,z,id:label}
    if(!Number.isFinite(view.z)) throw Error('Unknown location '+label)
    const result=await page.evaluate(async ({view,frames})=>{
      const {stage,renderer,people,quest}=window.demo
      const ts=[],intervals=[]
      let last
      // At Eda's mark, walk up beside her so both faces are visible.
      const meeting=view.id==='eda'
      const x=view.x-(meeting?1.55:0),z=view.z+(meeting?.5:0)
      if(meeting) {
        if(!stage.walkable(x,z))throw Error('Blocked approach to Eda')
        quest.talk('eda')
      }else quest.close()
      const player={x,z,y:stage.ground(x,z),yaw:meeting?Math.atan2(view.x-x,view.z-z):.15,speed:0}
      for(let i=0;i<frames;i++) {
        const time=await new Promise(requestAnimationFrame)
        if(i>2)intervals.push(time-last)
        last=time
        const now=performance.now()
        stage.update(1/60,i/60,view)
        const npcs=quest.npcs(stage,i/60,player)
        people.update(1/60,i/60,{...view,ground:stage.ground,player,npcs})
        renderer.render(stage.scene,stage.camera)
        ts.push(performance.now()-now)
      }
      const {calls,triangles,points}=renderer.info.render
      const percentile=(a,p)=>a.toSorted((x,y)=>x-y)[Math.floor(a.length*p)].toFixed(1)
      return {calls,triangles,points,firstSubmitMs:Math.round(ts[0]),cpuMedianMs:percentile(ts,.5),
        ...intervals.length&&{rafMedianMs:percentile(intervals,.5),raf95Ms:percentile(intervals,.95)}}
    },{view:{...view,daylight,rain,reduceMotion,siphon,signal,order,served,snap:true},frames})
    console.log(view.id,result)
    if(errors.length)throw Error(errors[0])
    await page.screenshot({path:dir+'/'+label.replace(/[^\w,-]/g,'')+'.png'})
  }
  if (args.includes('--survey')) {
    const story=await page.evaluate(({reduceMotion})=>{
      const {stage,quest,renderer,people}=window.demo
      const {scene,camera}=stage
      // Visit both the view and the siphon with the live dialogue model.
      // An absent mesh or invalid state should fail, even if the landmarks
      // are reachable and the camera still has an unobstructed view.
      const visible=name=>scene.getObjectByName(name).visible
      const pennants=scene.getObjectsByProperty('name','Vey · supper signal')
      const answer=()=>({
        slack:visible('Watch line • slack'),taut:visible('Watch line • taut'),
        caller:visible('The caller'),sibling:visible('A second helping'),
        lantern:visible('Watch lamps'),basket:visible('The supper basket'),
        flags:pennants.filter(p=>p.visible).length,served:visible('Supper • bread')
      })
      const positions=Object.fromEntries(stage.landmarks.map(p=>[p.id,p]))
      const frame=(id,signal)=>{
        const {x,z}=positions[id]
        const view={x,z,reduceMotion,signal,siphon:quest.siphon,order:quest.order,served:quest.served}
        stage.update(.1,0,view)
        people.update(.1,0,{...view,ground:stage.ground,player:{x,z,yaw:0,speed:0}})
        renderer.render(scene,camera)
      }
      const tested=new Set()
      scene.traverse(o=>{
        const g=o.geometry
        if(!g||tested.has(g))return
        tested.add(g)
        for(const a of Object.values(g.attributes)) if(!a.array.every(Number.isFinite))throw Error('invalid vertex '+o.name)
        if(g.index&&!g.index.array.every(i=>i<g.attributes.position.count))throw Error('invalid index '+o.name)
      })
      quest.close()
      frame('eyrie')
      const closed=answer()
      quest.talk('seam')
      quest.choose('read')
      quest.talk('sluice')
      for(const [id,n] of [['stone',1],['spark',3],['spark',3],['water',2]]){
        quest.choose(id)
        frame('sluice',n)
        if(!visible('Bell siphon • hammer'))throw Error('no visual clapper for '+id)
      }
      frame('eyrie')
      const open=answer()
      quest.talk('eyrie')
      quest.choose('bread')
      frame('eyrie')
      const ordered=answer()
      quest.talk('eda')
      quest.choose('serve')
      frame('eyrie')
      return {geometries:tested.size,closed,open,ordered,meal:quest.served}
    },{reduceMotion})
    assert.deepEqual(story.closed,{slack:true,taut:false,caller:false,sibling:false,lantern:false,basket:false,flags:0,served:false})
    assert.deepEqual(story.open,{slack:false,taut:true,caller:true,sibling:false,lantern:true,basket:true,flags:0,served:false})
    assert.deepEqual(story.ordered,{...story.open,sibling:true,flags:2,served:true})
    assert.ok(story.meal)
    console.log('watch and siphon states verified',story.geometries,'geometries')
    const report=await page.evaluate(({width,height,reduceMotion})=>{
      // Replace the local figure's final colour, retaining sprite alpha and
      // depth. Compare visible pixels with the same frame painted on top.
      // This detects a small hidden figure even if the camera centre and
      // player foot point both project correctly.
      const {stage,renderer,people,THREE}=window.demo
      const {camera,scene}=stage
      const keeper=scene.getObjectByName('Dunlin · @keeper')
      keeper.material.onBeforeCompile=shader=>{
        const end=shader.fragmentShader.lastIndexOf('}')
        shader.fragmentShader=shader.fragmentShader.slice(0,end)+'gl_FragColor=vec4(1.,0.,1.,1.); }'
      }
      keeper.material.needsUpdate=true
      keeper.renderOrder=100
      renderer.shadowMap.enabled=false
      // Disable translucent pollen and light shafts during the depth test.
      // Sample without MSAA so edge coverage is independent of the sky.
      scene.traverse(o=>{if(o.material?.transparent)o.layers.disableAll()})
      const mask=new THREE.WebGLRenderTarget(width,height)
      renderer.setRenderTarget(mask)
      const r=Math.max(8,Math.ceil(.101*height))
      const pixels=new Uint8Array(16*r*r)
      function count(p,depthTest) {
        keeper.material.depthTest=depthTest
        renderer.render(scene,camera)
        renderer.readRenderTargetPixels(mask,Math.floor(width*(1+p.x)/2)-r,Math.floor(height*(1+p.y)/2)-r,2*r,2*r,pixels)
        let n=0
        for(let i=0;i<pixels.length;i+=4) if (pixels[i]>235 && pixels[i+1]<68 && pixels[i+2]>235) n++
        return n
      }
      const samples=[]
      let time=0
      function inspect(x,z,yaw) {
        if(!stage.walkable(x,z)) return
        const dt=.1,y=stage.ground(x,z)
        time+=dt
        stage.update(dt,time,{x,z,reduceMotion})
        people.update(dt,time,{ground:stage.ground,reduceMotion,player:{x,z,y,yaw,speed:3}})
        const p=new THREE.Vector3(x,y+.9,z).project(camera)
        if(Math.abs(p.x)>.6||Math.abs(p.y)>.75)throw Error('offscreen at '+x+','+z)
        const visible=count(p,true),full=count(p,false)
        if(!full)throw Error('empty keeper mask at '+x+','+z)
        samples.push({x,z,visible:Math.round(100*visible/full)})
      }
      for(const p of stage.landmarks) inspect(p.x,p.z,0)
      for(const road of stage.routes)for(let i=1;i<road.length;i++) {
        const [x,z]=road[i-1],[u,v]=road[i]
        const n=Math.ceil(Math.hypot(u-x,v-z)/.9)
        for(let j=1;j<=n;j++)inspect(x+(u-x)*j/n,z+(v-z)*j/n,Math.atan2(u-x,v-z))
      }
      renderer.setRenderTarget(null)
      mask.dispose()
      samples.sort((a,b)=>a.visible-b.visible)
      return {poses:samples.length,worst:samples.slice(0,6)}
    },{width,height,reduceMotion})
    console.log('survey',report)
    assert.ok(report.worst[0].visible>=90,'keeper obscured along a signed road')
  }
  const released=await page.evaluate(()=>{
    const {stage,renderer,people}=window.demo
    people.dispose()
    stage.dispose()
    return {...renderer.info.memory}
  })
  console.log('release',released)
  assert.equal(released.geometries,0)
  assert.equal(released.textures,0)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
