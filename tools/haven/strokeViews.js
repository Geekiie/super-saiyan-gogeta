// node tools/haven/strokeViews.js <tag> [--feet] [--fps=120] [cut hammer quick duet prelude ...]
// Fixed-step simulation on the causeway. Paired eye rows are the same pose
// with and without the shared FX mesh. Changes include any sparks and ribbons
// crossing the eye window, including during blinks. Inspect the PNGs as well.
// Partner pairs additionally hide the near keeper to catch scarf and hair occlusion.
import {chromium} from 'playwright'
import {readdir,readFile,mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {chart} from '../../game/haven/bellhart.js'

const [tag,...args]=process.argv.slice(2)
const feet=args.includes('--feet')
const rate=args.find(arg=>arg.startsWith('--fps='))
const fps=rate?Number(rate.slice(6)):60
const range=n=>Array.from({length:n},(_,i)=>i)
const rush=[1,0,3,1,2,3,2].map((lane,i)=>({at:fps*i/10,lane}))
const opening=chart.notes.slice(0,8).map(({time,lane,defense})=>({
  at:Math.round((time-chart.notes[0].time)*fps/1000),lane,defense
}))
const stroke={at:0,lane:0}
const guard={at:0,lane:3,defense:true}
const cases={
  cut:{},
  rise:{events:[{at:-fps*.6,lane:0},stroke]},
  daggers:{weapon:'daggers'},
  hammer:{weapon:'hammer'},
  leap:{events:[{at:0,lane:2}]},
  double:{peer:true},
  quick:{weapon:'daggers',events:rush},
  evade:{events:[{at:-fps*.6,lane:1},guard]},
  miss:{events:[{...guard,grade:'miss'}]},
  block:{events:[guard]},
  duet:{peer:true,events:rush},
  swords:{peer:true,events:rush,partnerWeapon:'longsword'},
  knives:{peer:true,events:rush,weapon:'daggers',partnerWeapon:'daggers'},
  anvils:{peer:true,events:rush,weapon:'hammer',partnerWeapon:'hammer'},
  flurry:{peer:true,events:rush,weapon:'hammer',partnerWeapon:'daggers'},
  forge:{peer:true,events:rush,weapon:'daggers',partnerWeapon:'hammer'},
  counter:{peer:true,events:rush,partnerWeapon:'daggers',soloBack:true},
  toll:{peer:true,events:rush,partnerWeapon:'hammer',soloBack:true},
  fence:{peer:true,events:rush,partnerWeapon:'longsword',soloBack:true},
  prelude:{events:opening}
}
const selected=args.filter(arg=>arg!=='--feet' && arg!==rate)
if(!tag || !/^[a-z\d][a-z\d_-]{0,63}$/i.test(tag) || ![30,60,120].includes(fps) ||
    selected.some(id=>!Object.hasOwn(cases,id))){
  throw Error('Usage: node tools/haven/strokeViews.js <tag> [--feet] [--fps=30|60|120] ['+Object.keys(cases).join(' ')+']')
}
const dir='output/playwright/haven/strokes/'+tag
await mkdir(dir,{recursive:true})

function scenario(id){
  const {events=[stroke],peer=false,weapon='longsword',partnerWeapon='hammer'}=cases[id]
  const frame=i=>Math.round(i*fps/60)
  const window=range(fps/5)
  let shots=fps===30?[-8,-4,-2,-1,0,1,2,3,4,6,8,11]:
    [-16,-9,-4,-1,0,1,2,3,4,5,7,9,12,16,22].map(frame)
  let ticks=window
  if(events===rush){
    // Six strokes with the seventh telegraphed at the end of the window.
    shots=range(18).map(i=>i*fps/30)
    ticks=range(fps*.6)
  }else if(events===opening){
    shots=events.flatMap(({at})=>[-3,1,5].map(i=>at+frame(i)))
    ticks=events.flatMap(({at})=>window.map(i=>at+i))
  }
  return {soloBack:cases[id].soloBack,events,shots,ticks,peer,weapon,partnerWeapon,fps,feet}
}

async function setup({names,sources,feet}){
  const THREE=await import('/node_modules/three/build/three.module.js')
  const modules={}
  for(const f of names)modules['haven/'+f]=await import('/game/haven/'+f)
  const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=THREE.PCFShadowMap
  renderer.setSize(innerWidth,innerHeight)
  const ctx={THREE,modules,renderer,sources}
  const body=modules['haven/spriteKeeper.js']
  const anchors={}
  // Observe the actual raster pass, including held animation frames.
  function drawKeeper(brush,pose){
    const sample=anchors[pose.partner?'Partner':'Keeper']={boots:[]}
    const observed={...brush,stamp(runs,x,y){
      sample.x=Math.round(x)
      sample.y=Math.round(y)
      brush.stamp(runs,x,y)
    }}
    if(feet){
      // spriteKeeper.leg draws the far (leading) boot first. Keep the
      // actual sole corners so a tilted toe can touch before the heel.
      let pivot
      observed.at=(x=0,y=0,angle=0)=>{
        pivot={x:Math.round(x),y:Math.round(y),angle}
        brush.at(x,y,angle)
      }
      observed.poly=(color,...p)=>{
        if(color==='ink' && p.length===18 && p[0]===-3 && p[1]===-4 && p[2]===3 && p[3]===-4){
          sample.boots.push(pivot)
        }
        brush.poly(color,...p)
      }
    }
    const tip=body.drawKeeper(observed,pose)
    if(!Number.isFinite(sample.x) || (feet && sample.boots.length!==2)){
      throw Error('Keeper head or boot drawing changed. Check strokeViews anchor probes.')
    }
    return tip
  }
  modules['haven/spriteKeeper.js']={...body,drawKeeper}
  const stage=modules['haven/dunlin.js'].createDunlin(ctx)
  const actors=modules['haven/duellists.js'].createDuellists(ctx,stage.scene,stage.camera)
  const keeper=stage.scene.getObjectByName('Keeper')
  const light=keeper.parent.children.find(o=>o.renderOrder===5 && o.geometry?.attributes.color?.itemSize===4)
  if(!light)throw Error('Missing shared duellist FX mesh')
  window.rig={THREE,stage,renderer,actors,light,anchors,field:modules['haven/fieldCamera.js']}
}

function capture({soloBack,events,shots,ticks,peer,weapon,partnerWeapon,fps,feet}){
  const {THREE,stage,renderer,actors,light,anchors,field}=window.rig
  const {scene,camera}=stage
  const view={...field.home,phase:'playing',zoom:.15,daylight:.72,peer,stance:1,origin:field.mark,
    weapon,partnerWeapon,reduceMotion:false,fullCombo:false,look:'000000',partnerLook:'131211'}
  const dt=1/fps
  function context(w,h,frequent=false){
    const canvas=document.createElement('canvas')
    canvas.width=w
    canvas.height=h
    return canvas.getContext('2d',{willReadFrequently:frequent})
  }
  const w=550,h=298
  const strip=context(w*3,h*Math.ceil(shots.length/3))
  const ew=74,eh=48,cols=Math.min(12,fps/5)
  const roles=peer?['Keeper','Partner']:['Keeper']
  const cast=roles.map(name=>({name,actor:scene.getObjectByName(name),eyes:[],steps:[],
    sheet:context(ew*cols,eh*2*Math.ceil(ticks.length/cols),true)}))

  function project(actor,x,y){
    const p=actor.localToWorld(new THREE.Vector3(x/36,-y/36,0)).project(camera)
    return [Math.round((1+p.x)*innerWidth/2),Math.round((1-p.y)*innerHeight/2)]
  }
  function sole(actor,{x,y,angle}){
    const s=Math.sin(angle),c=Math.cos(angle)
    const low=y+4*c+Math.max(-4*s,9*s)
    const floor=actor.position.y-.018-actor.scale.y*low/36
    return {floor:+floor.toFixed(4),projected:project(actor,x-4*s,y+4*c)}
  }
  function sampleEyes({name,actor,sheet,eyes},i,j,on){
    const {x,y}=anchors[name]
    const point=(u,v)=>project(actor,x+u,y+v)
    const [cx,cy]=point(2,1)
    const sx=cx-ew/2,sy=cy-eh/2,left=(j%cols)*ew,top=Math.floor(j/cols)*eh*2
    sheet.drawImage(renderer.domElement,sx,sy,ew,eh,left,top+(on?0:eh),ew,eh)
    if(on)return
    const {data}=sheet.getImageData(left,top,ew,eh*2)
    function changed(u,v,r,b){
      const [x0,y0]=point(u,v),[x1,y1]=point(r,b)
      if(x0<sx || x1>sx+ew || y0<sy || y1>sy+eh || x1<=x0 || y1<=y0)throw Error('Invalid face window')
      let count=0
      for(let py=y0;py<y1;py++)for(let px=x0;px<x1;px++){
        const a=((py-sy)*ew+px-sx)*4,b=a+ew*eh*4
        if([0,1,2].some(k=>Math.abs(data[a+k]-data[b+k])>=20))count++
      }
      return +(100*count/((x1-x0)*(y1-y0))).toFixed(1)
    }
    // Side and braced cels share the same two-by-three eye window.
    eyes.push({at:i,ms:Math.round(i*dt*1000),face:changed(0,-1,5,4),eyes:changed(1,-1,3,2)})
  }
  actors.reset()
  const last=Math.max(shots.at(-1),ticks.at(-1),feet?events.at(-1).at+Math.ceil(31*fps/60):0)
  for(let i=-70*fps/60;i<=last;i++){
    const t=25+i*dt
    const now=events.find(e=>e.at===i),next=events.find(e=>e.at>i)
    view.upcoming=!soloBack&&next?{inMs:(next.at-i)*dt*1000,lane:next.lane,defense:next.defense}:null
    // Hold the decorative scene clock. The river and motes otherwise start
    // at different phases depending on the order of the selected cases.
    stage.update(0,t,{...view,...field.frameCamera(view,5,t)})
    if(now)for(const {name} of cast)if(!soloBack||name==='Partner')actors.strike({grade:'perfect',...now,remote:name==='Partner'})
    actors.update(dt,t,view)
    if(feet && i>=-19*fps/60)for(const {name,actor,steps} of cast){
      const [front,rear]=anchors[name].boots.map(p=>sole(actor,p))
      steps.push({at:i,ms:Math.round(i*dt*1000),front,rear})
    }
    const k=shots.indexOf(i),j=ticks.indexOf(i)
    if(k<0 && j<0)continue
    renderer.render(scene,camera)
    if(k>=0){
      const x=(k%3)*w,y=Math.floor(k/3)*h
      strip.drawImage(renderer.domElement,374,116,w,h,x,y,w,h)
      strip.fillStyle='#121727'
      strip.fillRect(x,y,76,20)
      strip.fillStyle=now?'#fee49f':'#fff'
      strip.font='13px monospace'
      strip.fillText(Math.round(i*dt*1000)+'ms',x+7,y+15)
    }
    if(j>=0){
      for(const player of cast)sampleEyes(player,i,j,true)
      light.visible=false
      renderer.render(scene,camera)
      sampleEyes(cast[0],i,j,false)
      if(peer){
        cast[0].actor.visible=false
        renderer.render(scene,camera)
        sampleEyes(cast[1],i,j,false)
        cast[0].actor.visible=true
      }
      light.visible=true
    }
  }
  return {strip:strip.canvas.toDataURL(),players:cast.map(({name,eyes,steps,sheet})=>({
    name,eyes,steps,png:sheet.canvas.toDataURL()
  }))}
}

// Contact is approximate within one source pixel of the artist's floor.
// Measure uninterrupted grounded travel in screen pixels, not total stride.
function footSummary(steps){
  const down=p=>p.floor<=.03
  let jumpPx=0,jumpMs=null
  function slide(foot){
    let lo=Infinity,hi=-Infinity,max=0,last
    for(const sample of steps){
      const p=sample[foot],x=p.projected[0]
      if(down(p) && last!=null && Math.abs(x-last)>jumpPx){
        jumpPx=Math.abs(x-last)
        jumpMs=sample.ms
      }
      last=down(p)?x:null
      lo=down(p)?Math.min(lo,x):Infinity
      hi=down(p)?Math.max(hi,x):-Infinity
      max=Math.max(max,hi-lo)
    }
    return max
  }
  let longest=0,air=0
  for(const {front,rear} of steps){
    air=down(front)||down(rear)?0:air+1
    longest=Math.max(air,longest)
  }
  return {frontSlidePx:slide('front'),rearSlidePx:slide('rear'),jumpPx,jumpMs,airMs:Math.round(longest*1000/fps)}
}

const png=(id,data)=>writeFile(dir+'/'+id+'.png',Buffer.from(data.split(',')[1],'base64'))
const json=(id,data)=>writeFile(dir+'/'+id+'.json',JSON.stringify(data,null,2)+'\n')
const names=(await readdir('game/haven')).filter(name=>/^(dunlin|sprite|fieldCamera|duellists|headAtlas|appearance|citizenPortrait)\w*\.js$/.test(name))
const sources={'haven/heads.json':await readFile('game/haven/heads.json','utf8')}
const files=['node_modules/three/build/three.module.js','node_modules/three/build/three.core.js',...names.map(n=>'game/haven/'+n)]
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[],summary={}
try {
  const page=await browser.newPage({viewport:{width:960,height:600}})
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  page.on('pageerror',e=>errors.push(e.stack))
  await page.route('**/*',async route=>{
    const name=new URL(route.request().url()).pathname.slice(1)
    if(!name)return route.fulfill({contentType:'text/html',body:'<!doctype html>'})
    if(!files.includes(name))return route.abort()
    await route.fulfill({contentType:'text/javascript',body:await readFile(name)})
  })
  await page.goto('http://127.0.0.1/')
  await page.evaluate(setup,{names,sources,feet})
  for(const id of selected.length?selected:Object.keys(cases)){
    const {strip,players}=await page.evaluate(capture,scenario(id))
    await png(id,strip)
    for(const {name,eyes,steps,png:sheet} of players){
      const base=id+(name==='Keeper'?'':'-partner')
      await png(base+'-eyes',sheet)
      await json(base+'-eyes',eyes)
      if(feet)await json(base+'-feet',steps)
      const affected=eyes.filter(r=>r.eyes>0)
      summary[base]={fps,changed:affected.length,total:eyes.length,maxPct:Math.max(...eyes.map(r=>r.eyes)),
        ...(feet?footSummary(steps):{})}
    }
  }
  assert.deepEqual(errors,[])
  await json('summary',summary)
  console.table(summary)
  console.log(dir)
}finally{
  await browser.close()
}
