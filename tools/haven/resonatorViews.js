// Standalone captures from the actual live materials, room and keeper sprite.
// node tools/haven/resonatorViews.js [--quick]
import assert from 'node:assert/strict'
import {mkdir,readdir,readFile} from 'node:fs/promises'
import {chromium} from 'playwright'

const out='output/playwright/haven/resonator'
await mkdir(out,{recursive:true})
const names=(await readdir('game/haven')).filter(n=>/^(dunlinKit|dunlinPeople|citizen|sprite|resonat|resonanc|headAtlas|settings|echo)\w*\.js$/.test(n))
const sources={'haven/heads.json':await readFile('game/haven/heads.json','utf8')}
for (const sheet of ['haven','echo'])sources['haven/'+sheet+'.css']=await readFile('game/haven/'+sheet+'.css','utf8')
const allowed=['node_modules/three/build/three.module.js','node_modules/three/build/three.core.js',...names.map(n=>'game/haven/'+n)]
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:['--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  const errors=[]
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
  page.on('pageerror',e=>errors.push(e.stack))
  await page.route('**/*',async route=>{
    const file=new URL(route.request().url()).pathname.slice(1)
    if(!file)return route.fulfill({contentType:'text/html',body:'<!doctype html><style>body{margin:0;overflow:hidden}</style>'})
    if(!allowed.includes(file))return route.abort()
    await route.fulfill({contentType:'text/javascript',body:await readFile(file)})
  })
  await page.goto('http://127.0.0.1/')
  await page.evaluate(async ({names,sources})=>{
    const THREE=await import('/node_modules/three/build/three.module.js')
    const modules={}
    for(const name of names)modules['haven/'+name]=await import('/game/haven/'+name)
    const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=THREE.PCFShadowMap
    document.body.appendChild(renderer.domElement)
    const ctx={THREE,modules,renderer,sources,state:{settings:{haven:{}}}}
    ctx.state.settings.haven=modules['haven/settings.js'].defaults()
    const host=document.createElement('main'),styles=document.createElement('style')
    host.className='rh-root'
    styles.textContent='*{box-sizing:border-box}'+sources['haven/haven.css']
    document.body.append(styles,host)
    const echo=modules['haven/echo.js'].createEcho(ctx,host,()=>false)
    const stage=modules['haven/resonator.js'].createResonator(ctx)
    const {camera,scene}=stage
    const people=modules['haven/dunlinPeople.js'].createPeople(ctx,scene,camera)
    const marker=new THREE.Vector3()
    scene.traverse(item=>{
      if(!item.geometry)return
      const attr=item.geometry.getAttribute('position')
      if(attr.array.some(n=>!Number.isFinite(n)))throw Error('Nonfinite vertex in '+item.name)
    })
    const bells=Array.from({length:4},(_,i)=>scene.getObjectByName('Tuned bronze '+(i+1)))
    function project({x,y,z}) {
      const v=new THREE.Vector3(x,y,z).project(camera)
      return [.5+.5*v.x,.5-.5*v.y]
    }
    window.render=({lights,hud=false,success=false,partner,frames=60,x=0,z=lights?-1.35:3.5,
        yaw=Math.PI,reduceMotion=false,reduceFlashes=false,daylight=1}={})=>{
      if(!stage.walkable(x,z))throw Error('Test player outside floor')
      renderer.setSize(innerWidth,innerHeight)
      if(hud && !echo.isOpen)echo.open()
      if(!hud && echo.isOpen)echo.close()
      const player={x,z,yaw,speed:0}
      const resonance=lights?{lights,success}:null
      for(let i=0;i<frames;i++)stage.update(1/60,2,{x,z,daylight,resonance,reduceMotion,reduceFlashes})
      people.update(1/60,2,{player,partner,ground:stage.ground,reduceMotion})
      renderer.render(scene,camera)
      return {
        bells:bells.map(b=>project({...b.position,y:b.position.y-.96})),
        swing:bells.map(b=>b.rotation.z),glow:bells.map(b=>b.children[0].material.emissiveIntensity),
        player:project({...player,y:1.46}),
        clearance:project({x:-.7,z:-1.98,y:1.9})[1]-
          project(bells[0].localToWorld(marker.set(0,-1.595,.66)))[1],
        wheel:scene.getObjectByName('Answer wheel').rotation.z,
        foot:hud?document.querySelector('.re-floor').getBoundingClientRect().y/innerHeight:null,
        draws:renderer.info.render.calls,
        triangles:renderer.info.render.triangles,memory:{...renderer.info.memory}
      }
    }
    window.cleanup=()=>{
      echo.dispose();people.dispose();stage.dispose()
      const memory={...renderer.info.memory}
      renderer.dispose()
      return memory
    }
  },{names,sources})
  async function capture(name,options={}) {
    const result=await page.evaluate(o=>window.render(o),options)
    if(name)await page.screenshot({path:out+'/'+name+'.png'})
    if(name)console.log(name,JSON.stringify(result,(k,v)=>typeof v==='number'?Number(v.toFixed(3)):v))
    return result
  }
  const room=await capture('entry')
  const quiet=await capture('quiet',{lights:[0,0,0,0]})
  const hit=await capture('chime',{lights:[0,1,1,0],frames:5})
  assert.deepEqual(hit.glow.map(Boolean),[false,true,true,false])
  assert.ok(hit.swing[1]!==0 && hit.swing[2]!==0)
  if(!process.argv.includes('--quick')){
    const settle=await capture(null,{lights:[0,1,1,0],frames:48})
    assert.ok(settle.swing.every(v=>v===0),'A sustained note must not restart the swing')
    const retrigger=await capture(null,{lights:[1,1,1,0],frames:5})
    assert.deepEqual(retrigger.swing.map(Boolean),[true,false,false,false])
    const spun=await capture('reply',{success:true,lights:[0,0,0,0],frames:90})
    assert.equal(spun.wheel,-Math.PI/2)
    const steady=await capture(null,{success:true,lights:[0,0,0,0],frames:10})
    assert.equal(steady.wheel,spun.wheel)
    const silent=await capture(null,{lights:[0,0,0,0],frames:45})
    assert.ok(silent.swing.every(v=>v===0))
    const off=await capture('reduced',{lights:[1,1,1,1],frames:2,reduceMotion:true,reduceFlashes:true})
    assert.ok(off.swing.every(x=>x===0))
    assert.ok(off.glow[1]>0 && off.glow[1]<hit.glow[1])
    const lesson=await capture('lesson',{lights:[0,0,0,0],hud:true})
    assert.ok(lesson.bells[0][0]>.44 && lesson.bells[3][0]<.9)
    await capture('night',{x:2.9,z:1.45,daylight:0,partner:{x:-1,z:1.4,yaw:.75}})
    await capture('exit',{x:0,z:6.24,yaw:0})
    for(const [width,height] of [[2560,1080],[1024,768],[720,1280],[800,450],[390,844]]){
      await page.setViewportSize({width,height})
      const shot=await capture('wide-'+width,{lights:[0,0,0,0],hud:true,partner:{x:2,z:.47}})
      assert.ok(shot.foot>shot.player[1]+.05)
      assert.ok(shot.clearance>.005,'The keeper obscures the bell skirt')
      assert.ok(shot.bells.every(([u,v])=>u>.04 && u<.96 && v>.04 && v<.54))
    }
  }
  assert.deepEqual(await page.evaluate(()=>window.cleanup()),{geometries:0,textures:0})
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
}
