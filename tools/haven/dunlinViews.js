// Repeatable scene review. Load only game modules and Three.js from disk.
// node tools/haven/dunlinViews.js spawn tavern market 4,5 --size=1440,900 --cast
// node tools/haven/dunlinViews.js causeway --fight=1 --daylight=.08 --rain=.75
// node tools/haven/dunlinViews.js --walk --cast --audit --peer
// node tools/haven/dunlinViews.js --portraits
// node tools/haven/dunlinViews.js ferry 12,16 dessa --signal=slab --answered --event=answer --age=1.1 --audit
import {chromium} from 'playwright'
import {readdir,readFile,mkdir} from 'node:fs/promises'
import {createDunlinTerrain} from '../../game/haven/dunlin.js'
import assert from 'node:assert/strict'
const args=process.argv.slice(2)
const option=(name,def)=>args.find(a=>a.startsWith('--'+name+'='))?.split('=')[1]||def
const [width,height]=option('size','1440,900').split(',').map(Number)
const daylight=Number(option('daylight','.94')),rain=Number(option('rain','0'))
const id=option('name','review')
const frames=Number(option('frames','2'))
const fight=Number(option('fight','0'))
const signal=option('signal',null),answered=args.includes('--answered')
const boarding={event:option('event',''),age:Number(option('age','0')),index:Number(option('index','0'))}
const portraits=args.includes('--portraits')
const cast=portraits||args.includes('--cast')
const reduced=args.includes('--freeze')
const audit=args.includes('--audit')
const peer=args.includes('--peer')
const walk=args.includes('--walk')
const terrain=createDunlinTerrain()
const locations=[{...terrain.spawn,id:'spawn'},...terrain.landmarks]
for (const {x,z,id} of locations) assert(terrain.walkable(x,z),id+' is inaccessible')
if (audit) {
  for(let i=0;i<=200;i++)for(let j=0;j<=80;j++){
    const x=38+i*.05,z=4+j*.05
    assert(terrain.walkable(x,z),'Blocked stage at '+x+','+z)
    assert.equal(terrain.ground(x,z),0)
  }
}
const views=args.filter(s=>!s.startsWith('--'))
const dir='output/playwright/haven/dunlin/'+id.replace(/[^\w-]/g,'')
await mkdir(dir,{recursive:true})
const names=(await readdir('game/haven')).filter(name=>/^(dunlin|citizen|sprite|fieldCamera|duellists|wayfinding|headAtlas)\w*\.js$/.test(name))
const sources=cast
  ? {'haven/heads.json':await readFile(option('atlas','game/haven/heads.json'),'utf8')}
  : {}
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
  console.log(await page.evaluate(async ({names,sources,width,height,cast,audit,signal,answered})=>{
    const THREE=await import('/node_modules/three/build/three.module.js')
    const modules={}
    for(const f of names) modules['haven/'+f]=await import('/game/haven/'+f)
    const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=THREE.PCFShadowMap
    renderer.setSize(width,height)
    document.body.appendChild(renderer.domElement)
    // Three retains a single shared unit quad per renderer when a Sprite
    // is used. Warm it before the baseline so repeated audits can detect
    // allocations made by the stage without counting that built-in quad.
    let baseline={...renderer.info.memory}
    if(cast){
      const room=new THREE.Scene(),sprite=new THREE.Sprite()
      room.add(sprite)
      renderer.render(room,new THREE.OrthographicCamera(-1,1,1,-1,-1,1))
      sprite.material.dispose()
      baseline={...renderer.info.memory}
    }
    const boot=performance.now()
    const ctx={THREE,modules,renderer,sources}
    const stage=modules['haven/dunlin.js'].createDunlin(ctx)
    const people=cast&&modules['haven/dunlinPeople.js'].createPeople(ctx,stage.scene,stage.camera)
    const actors=cast&&modules['haven/duellists.js'].createDuellists(ctx,stage.scene,stage.camera)
    const quest=cast&&modules['haven/dunlinQuest.js'].createDunlinQuest(signal?{
      saved:{version:1,freed:true,letters:true,shared:true,news:'public',crew:true,signed:true,paid:true,
        knotted:true,signal,thread:answered},
      drum:()=>({freed:true,call:true})
    }:undefined)
    window.demo={ctx,stage,renderer,people,quest,actors,field:modules['haven/fieldCamera.js'],baseline,modules}
    const buildMs=Math.round(performance.now()-boot)
    if(audit) {
      const seen=new Set()
      stage.scene.traverse(o=>{
        const geo=o.geometry
        if(!geo||seen.has(geo))return
        seen.add(geo)
        for(const attr of Object.values(geo.attributes))
          if(!attr.array.every(Number.isFinite))throw Error('Nonfinite attribute at '+o.name)
        if(geo.index&&!geo.index.array.every(i=>i<geo.attributes.position.count))throw Error('Bad index at '+o.name)
      })
    }
    const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
    return {buildMs,device:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'WebGL',baseline}
  },{names,sources,width,height,cast,audit,signal,answered}))
  if(portraits) {
    await page.evaluate(css=>{window.demo.ctx.sources['haven/village.css']=css},await readFile('game/haven/village.css','utf8'))
    const {capturePortraits}=await import('./portraitViews.js')
    await capturePortraits(page,'output/playwright/haven/dunlin/portraits',JSON.parse(sources['haven/heads.json']))
  }
  if(walk) {
    const route=await page.evaluate(async view=>{
      const {stage,renderer,people,actors,field,quest,modules}=window.demo
      const movement=modules['haven/dunlinTravel.js'].createTravel(stage)
      const p=movement.player
      const path=modules['haven/wayfinding.js'].createRoute(stage,p,field.home)
      const sample=[],memory=[]
      let t=0,then,elapsed=-1,bridge=false,most=0
      for(let i=0;i<780;i++){
        const now=await new Promise(requestAnimationFrame)
        if(i>3)sample.push(now-then)
        then=now
        const dt=1/60,control=path.input(p)
        if(!control)elapsed+=elapsed<0?1:dt
        const player=movement.step(dt,control??{})
        if(!stage.walkable(player.x,player.z))throw Error('Hit a solid fixture')
        if(Math.abs(player.x)<.27&&Math.abs(player.z-5)<1.74)bridge=true
        t+=dt
        const active=elapsed>=0
        const shot={...view,phase:active?'playing':'town',x:player.x,z:player.z}
        if(active)Object.assign(shot,field.frameCamera(shot,elapsed,t))
        if(active && elapsed>1.1 && elapsed<1.16)shot.shake=.75
        stage.update(dt,t,shot)
        if(people) {
          const npcs=quest.npcs(stage,t,player)
          people.update(dt,t,{...shot,player:active?null:player,npcs,ground:stage.ground})
          actors.update(dt,t,{...shot,origin:field.mark,visible:p.x>22,idle:!active})
        }
        for(const name of ['Bell of the crossing','Bell of the return']){
          const bell=stage.scene.getObjectByName(name)
          most=Math.max(most,Math.abs(bell.rotation.z))
        }
        renderer.render(stage.scene,stage.camera)
        if(i%60===0)memory.push({...renderer.info.memory})
        if(elapsed>1.81)break
      }
      sample.sort((a,b)=>a-b)
      const q=f=>+sample[Math.floor(sample.length*f)].toFixed(2)
      return {bridge,reachable:!path.failed&&elapsed>1.81,routeSeconds:+(t-elapsed).toFixed(2),
        endError:Math.hypot(p.x-field.home.x,p.z-field.home.z),swing:most,frames:sample.length,
        p50:q(.5),p95:q(.95),p99:q(.99),slowest:q(.9999),peakTextures:Math.max(...memory.map(s=>s.textures))}
    },{daylight,rain,reduceMotion:reduced,reduceFlashes:reduced,peer})
    console.log('approach',route)
    assert.ok(route.bridge&&route.reachable&&route.endError<.14)
    assert.ok(reduced?route.swing===0:route.swing>.085)
    await page.screenshot({path:dir+'/approach.png'})
  }
  for(const label of views.length||walk||portraits?views:locations.map(l=>l.id)) {
    const [x,z]=label.split(',').map(Number)
    const view=locations.find(p=>p.id===label)??{x,z,id:label}
    if(!Number.isFinite(view.z)) throw Error('Unknown location '+label)
    const result=await page.evaluate(async ({view,frames})=>{
      const {stage,renderer,quest,people,actors,field}=window.demo
      const ts=[],intervals=[]
      let then
      view.phase=view.fight?'playing':'town'
      if(view.fight)Object.assign(view,field.frameCamera(view,.98*view.fight,0))
      for(let i=0;i<frames;i++) {
        const time=await new Promise(requestAnimationFrame)
        if(then!==undefined)intervals.push(time-then)
        then=time
        const now=performance.now()
        stage.update(1/60,i/60,view)
        if(people){
          const player={x:view.x,z:view.z,yaw:0,weapon:'longsword'}
          const t=view.reduceMotion?0:i/60
          const npcs=quest.npcs(stage,t,player)
          people.update(1/60,t,{...view,player:view.fight?null:player,npcs,ground:stage.ground})
          actors.update(1/60,t,{...view,origin:field.mark,visible:view.x>22,idle:!view.fight})
        }
        renderer.render(stage.scene,stage.camera)
        ts.push(performance.now()-now)
      }
      const {calls,triangles,points}=renderer.info.render
      const sample=intervals.slice(3).sort((a,b)=>a-b)
      const p=q=>sample[Math.floor(sample.length*q)]?.toFixed(2)
      return {calls,triangles,points,build:Math.round(ts[0]),...(sample.length?{medianMs:p(.5),p95Ms:p(.95)}:{})}
    },{view:{...view,daylight,rain,fight,peer,signal,answered,boarding,reduceMotion:reduced,reduceFlashes:reduced,snap:true},frames})
    console.log(view.id,result)
    if(errors.length)throw Error(errors[0])
    await page.screenshot({path:dir+'/'+label.replace(/[^\w,.-]/g,'')+'.png'})
  }
  const after=await page.evaluate(()=>{
    const {stage,renderer,people,actors,baseline}=window.demo
    if(actors)actors.dispose()
    if(people)people.dispose()
    stage.dispose()
    const {geometries,textures}=renderer.info.memory
    return {geometries:geometries-baseline.geometries,textures:textures-baseline.textures}
  })
  console.log('release delta',after)
  if(audit)assert.deepEqual(after,{geometries:0,textures:0})
  assert.deepEqual(errors,[])
}finally{await browser.close()}
