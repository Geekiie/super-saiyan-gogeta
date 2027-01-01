// Exercise the real workshop, roster, settings and highway in isolation.
// node tools/haven/pans.js  (no active server required)
import assert from 'node:assert/strict'
import {mkdir,readdir,readFile} from 'node:fs/promises'
import {chromium} from 'playwright'
const out='output/playwright/haven/pans'
await mkdir(out,{recursive:true})
const names=(await readdir('game/haven')).filter(n=>/^(dunlin|citizen|sprite|interiors|inside|panLesson|settings|headAtlas|wayfinding|highway|bellhart|oar|appearance)\w*\.js$/.test(n))
const sources={'haven/heads.json':await readFile('game/haven/heads.json','utf8')}
const allowed=['node_modules/three/build/three.module.js','node_modules/three/build/three.core.js',...names.map(n=>'game/haven/'+n)]
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:['--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  const errors=[]
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('pageerror',e=>errors.push(e.stack))
  await page.route('**/*',async route=>{
    const file=new URL(route.request().url()).pathname.slice(1)
    if(!file)return route.fulfill({contentType:'text/html',body:'<!doctype html><style>body{margin:0;overflow:hidden}</style><main style="position:fixed;inset:0"></main>'})
    if (!allowed.includes(file))return route.abort()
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
    const settings=modules['haven/settings.js'].defaults()
    const ctx={THREE,modules,renderer,sources,state:{settings:{haven:settings}}}
    const stage=modules['haven/interiors.js'].createInterior(ctx,'tavern')
    const people=modules['haven/dunlinPeople.js'].createPeople(ctx,stage.scene,stage.camera)
    const quest=modules['haven/dunlinQuest.js'].createDunlinQuest()
    const highway=modules['haven/highway.js'].createHighway(ctx,document.querySelector('main'))
    const trialParts=modules['haven/oar.js']
    const {practice,camera}=stage
    const player={...practice.point,speed:0}
    if(!stage.walkable(player.x,player.z))throw Error('Pans unreachable')
    const pans=Array.from({length:4},(_,i)=>stage.scene.getObjectByName('Skillet '+(i+1)))
    const bell=stage.scene.getObjectByName('Ship bell')
    const sail=stage.scene.getObjectByName('Pennant')
    function project(x,y,z) {
      const v=new THREE.Vector3(x,y,z).project(camera)
      return [.5+.5*v.x,.5-.5*v.y]
    }
    window.render=({active=true,trial=false,rehearsal=false,passed=false,labels,events=[],upcoming,reduceMotion=false,laneWidth=.81,highwayPosition=.75,
      elapsed=2,paused=false,frames=1,reset=false,reduceFlashes=false,colorblind=false,time=3120}={})=>{
      renderer.setSize(innerWidth,innerHeight)
      Object.assign(settings,{reduceMotion,laneWidth,highwayPosition,reduceFlashes,colorblind})
      if(reset)practice.reset()
      for(const event of events){practice.hit(event);highway.hit(event)}
      const chart=trial?rehearsal?trialParts.rehearsal:trialParts.chart:modules['haven/bellhart.js'].chart
      const lesson=active&&{active,trial,rehearsal,passed,labels:labels??settings.bindings[chart.keys],
        phase:'playing',upcoming,elapsed,paused}
      for(let f=0;f<frames;f++)stage.update(1/60,2,{...player,lesson,reduceMotion,reduceFlashes})
      const npcs=quest.npcs(stage,2,player)
      const poses=active?practice.pose(player,npcs):{player,npcs}
      people.update(1/60,2,{...poses,ground:stage.ground,reduceMotion})
      renderer.render(stage.scene,camera)
      highway.draw({phase:active?'playing':'free',chart,time,settings,keys:labels??settings.bindings[chart.keys],pressed:new Set()})
      const box=document.querySelector('main canvas').getBoundingClientRect()
      return {
        left:box.left/innerWidth,right:box.right/innerWidth,hob:project(-3,1.5,-2),
        player:project(player.x,1.6,player.z),key:project(1.308,1.116,-4.457),ascend:project(0,2.72,-4.36),
        swing:pans.map(p=>p.rotation.x),marks:pans.map(p=>p.children.at(-2).visible),
        bell:bell.visible,tilt:bell.rotation.x,bellMark:bell.children.at(-2).visible,
        hooks:pans.map(p=>p.position.x),
        length:sail.parent.visible?-sail.geometry.attributes.position.getY(sail.geometry.attributes.position.count-1):0,
        gesture:poses.npcs[0].action,draws:renderer.info.render.calls,
        memory:{...renderer.info.memory},lens:camera.projectionMatrix.elements[8]
      }
    }
    window.cleanup=()=>{
      people.dispose();highway.dispose();stage.dispose()
      const memory={...renderer.info.memory}
      renderer.dispose()
      return memory
    }
  },{names,sources})
  async function capture(name,options={}) {
    const result=await page.evaluate(o=>window.render(o),options)
    if(name)await page.screenshot({path:out+'/'+name+'.png'})
    if(name)console.log(name,JSON.stringify(result,(key,v)=>typeof v==='number'?Number(v.toFixed(3)):v))
    return result
  }
  const room=await capture('room',{active:false})
  const cue=await capture('cue',{upcoming:{lane:0,inMs:560}})
  const tap=(lane,phase='tap',defense=false,grade='perfect')=>({lane,phase,defense,grade,time:3120,delta:5})
  const hit=await capture('hit',{events:[tap(0),tap(2,'head',true)],frames:6})
  assert(hit.swing[0]<-.1&&hit.swing[2]<-.1)
  assert.deepEqual(hit.marks,[true,false,true,false])
  const stop=await capture(null,{paused:true,frames:15})
  const next=await capture(null,{paused:true,frames:30})
  assert.deepEqual(stop.swing,hit.swing)
  assert.deepEqual(next.swing,stop.swing)
  const hold=await capture(null,{frames:42})
  assert.deepEqual(hold.marks,[false,false,true,false])
  const release=await capture('release',{events:[tap(2,'release',true),tap(3,'tap',false,'miss')],frames:7})
  assert(release.swing[2]<-.1)
  assert(release.swing[3]===0)
  assert.deepEqual(release.marks,[false,false,true,true])
  const off=await capture('reduced',{events:[tap(1),tap(2,'head',true)],reset:true,
    reduceMotion:true,reduceFlashes:true,labels:['LT','LB','RB','RT'],colorblind:true,frames:6})
  assert(off.swing.every(x=>x===0))
  assert.deepEqual(off.marks,[false,true,true,false])
  assert.equal(off.gesture,'idle')
  const retry=await capture(null,{reset:true,elapsed:.01})
  assert.equal(retry.lens,hit.lens)
  assert(!retry.marks.some(Boolean))
  const exit=await capture(null,{active:false,frames:40})
  assert(!exit.marks.some(Boolean))
  assert.equal(exit.lens,room.lens)
  for(const [width,height] of [[1920,1080],[1024,768],[768,1024],[800,450]]){
    await page.setViewportSize({width,height})
    const shot=await capture('wide-'+width,{labels:['Numpad1','Space','ArrowLeft','Semicolon'],
      laneWidth:1.25,highwayPosition:1,upcoming:{lane:1,defense:true,inMs:450}})
    assert(shot.hob[0]>shot.right+.04)
    assert(shot.player[0]<.95)
    assert(shot.key[1]<shot.player[1])
    assert(shot.ascend[1]>.14)
  }
  assert(Math.abs(cue.left-.117375)<.002)
  assert(Math.abs(cue.right-cue.left-.2835)<.002)
  await page.setViewportSize({width:1440,height:900})
  const five={trial:true,rehearsal:true,time:12001}
  const incoming=await capture('bell',{...five,reset:true,upcoming:{lane:2,inMs:541},time:11460})
  assert(incoming.bell&&incoming.bellMark)
  assert(!cue.bell)
  assert(incoming.hooks[0]<cue.hooks[0]&&incoming.hooks[3]>cue.hooks[3])
  const strike=await capture('hit-bell',{...five,events:[tap(2,'head',true),tap(4)],frames:7})
  assert(strike.tilt<-.42)
  assert.deepEqual(strike.marks,[false,false,false,true])
  const held=await capture('hold-bell',{...five,frames:37,time:12740})
  assert(held.tilt<-.31&&held.bellMark)
  const paused=await capture(null,{...five,paused:true,frames:15})
  assert.equal(paused.tilt,held.tilt)
  const still=await capture('still-bell',{...five,labels:['LT','LB','A','RB','RT'],
    reduceMotion:true,reduceFlashes:true,colorblind:true})
  assert(still.tilt===0&&still.bellMark)
  const drop=await capture('release-bell',{...five,events:[tap(2,'release',true)],time:13003,frames:36})
  assert(!drop.bellMark&&Math.abs(drop.tilt)<.1)
  const four=await capture('trial',{trial:true,reset:true,time:38001})
  assert.deepEqual(four.hooks,cue.hooks)
  assert(!four.bell)
  const award={trial:true,passed:true,time:42100}
  assert.equal(four.length,0)
  const unfurl=await capture('unfurl',{...award,frames:19})
  assert(unfurl.length>.9&&unfurl.length<1.4)
  assert.equal((await capture(null,{...award,frames:6,paused:true})).length,unfurl.length)
  const seal=await capture('seal',{...award,frames:24})
  assert(seal.length>2.2)
  const reduced=await capture('reduced-seal',{...award,reset:true,reduceMotion:true,reduceFlashes:true})
  assert.equal(reduced.length,seal.length)
  const retryTrial=await capture(null,{trial:true,reset:true})
  assert.equal(retryTrial.length,0)
  for(const [width,height] of [[768,1024],[800,450],[1280,720]]){
    await page.setViewportSize({width,height})
    const brass=await capture('five-'+width,{...five,laneWidth:1.25,highwayPosition:1})
    assert(brass.hob[0]>brass.right+.04)
    assert(brass.player[0]<.95)
    assert(brass.key[1]<brass.player[1])
    assert.equal(brass.length,0)
    assert((await capture('four-'+width,{...award,frames:40})).length>2.2)
  }
  assert.deepEqual(await page.evaluate(()=>window.cleanup()),{geometries:0,textures:0})
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
}
