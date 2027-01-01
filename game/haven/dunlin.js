// The lower town is laid out in metres. The same plan drives collisions,
// the visual passes and autonomous NPC navigation. +Z is toward the shore.
const {abs,cos,sin,PI,max,min,floor}=Math
const unit=v=>min(1,max(0,v))
const spawn={x:-9,z:9}
const landmarks=[
  ['tavi','Fish steps',-6,8],['tavern','The Knotted Oar',-16,1],
  ['dessa','Stonecutters’ table',-13,2],['market','Pear market',-13,7],
  ['lock','Shuttered lock',-6,-16],['tower','Sounding tower',-17,-15],
  ['wick','Wick End',-27,-9],['latch','Latch road',27,-10],
  ['ferry','Ferry landing',12,13],['causeway','Reedwake Causeway',43,6],
  ['mill','Saffron Mill',14,-6],['orchard','Halfpenny orchard',24,-1]
].map(([id,name,x,z])=>({id,name,x,z}))

const houses=[
  // Width, depth, eave height. The two retired barges open onto the fish steps.
  ['tavern',-16,-3.5,11.6,7,5.45],['mill',14,-10.5,8,7,5],
  ['tower',-17,-18.7,5,5,9.6],
  ['house',-26.8,-2.2,6,6,4.75],['house',-26.6,4.2,5.6,5.8,3.4],
  ['house',-26.5,-17.3,6.75,6,5.65,'potter'],['house',-9.65,-17.58,4.6,5.25,3.75],
  ['house',-24.1,13.55,6.6,5.4,3.45],
  ['house',9.7,-18.1,5.9,5.8,3.75],['house',16.15,-18.6,6.45,5,5.25],
  ['house',24,-16.2,7,6,4.6],['house',29.25,-15.5,3.95,5.05,3.3],
  ['house',29.1,1.5,4.75,6.4,3.35,'pear'],
  ['house',9.65,.56,4.6,4.5,3.15,'fish'],['house',24.3,13.1,7.1,6.1,4.4,'hoist'],
].map(([style,x,z,w,d,h,trade],i)=>({style,x,z,w,d,h,trade,seed:i+67}))

const plants=[
  ['alder',-7.75,1.6,5.1],['cypress',-9.21,-5.8,5.6],['pear',-21.8,2.1,5.25],
  ['pear',-19.8,8.75,3.95],['alder',-21.3,-13.15,5.45],
  ['cypress',-13.35,-18.75,7.6],['alder',-28.5,-10.9,5.4,true],
  ['pear',-23.35,-7.55,4.25],['alder',-29,11.1,5.4],
  ['pear',-13.9,15.42,3.85],['alder',8.61,11.51,4.85],
  ['cypress',17,8.28,4.6],['pear',22.7,-3.05,4.55,true],
  ['pear',26.6,-5.2,5.8],['pear',20.1,-6,4.75],['pear',22.75,1.7,4.35],
  ['alder',24.25,-8,5.5],['cypress',18.87,-14.62,4.8],['alder',7.3,-12.5,5.3],
  ['cypress',12.35,-2.65,4.9],['pear',28.95,8.5,4.75],
].map(([type,x,z,size,spoons=false],i)=>({type,x,z,size,spoons,seed:i+1701}))

const props=[
  ['fish',-18.35,6.9,PI/2],['pear',-18.3,3.3,PI/2],
  ['bread',-10,3.9],['pots',-25.35,-12.58],
  ['fish',15,10.05],['pear',18.9,10.05],['bread',22.55,-10.7],
  ['sign',-7.95,6.9,0,1,['<Oar','>Ferry','<Wick End']],
  ['sign',7.85,3.5,0,.94,['<Market','>Reedwake','>Latch']],
  ['sign',-8,-11.35,0,.88,['<Wick End','>Latch','<Tower']],
  ['plaque',27,-11.55],
  ['crane',8,15.4],['crane',-7.8,16.1,.37,.87],
  ['lantern',-12.13,3.42],['lantern',-9.92,13.75],['lantern',-17.7,10.06],
  ['lantern',-19.4,-13.6],['lantern',-5.18,-7.25],['lantern',-28.25,-6.5],
  ['lantern',5.18,-12.6],['lantern',11.4,-5.65],['lantern',18.8,-7.1],
  ['lantern',20.2,4],['lantern',25.65,8.5],['lantern',11,15.8],
  ['lantern',14.55,15.8],['lantern',-4.9,12.16],
  ['cargo',-11.67,.45],['cargo',-20.5,6],['cargo',-8.5,13.4],
  ['cargo',7,13.75],['cargo',15.9,13.95],['cargo',16.94,-6.46],
  ['barrel',-17.7,.45],['barrel',-10.5,1.5],['barrel',-11.6,4.15],
  ['barrel',-17.25,9],['barrel',6.8,-2.48],['barrel',10,-1.99],
  ['barrel',8.85,13.45],['barrel',16.2,15.22],
  ['crate',-6.2,11.82],['crate',-7,12.63],['crate',15.3,-6.25],
  ['prices',-14.17,5.77],
  ['sign',-30.8,-10.35,0,.85,['<Kiln road','>Market','>Oar']],
  ['sign',31.1,8.37,0,.86,['>Reedwake','<Ferry','<Oar']],
].map(([type,x,z,yaw=0,size=1,text],i)=>({type,x,z,yaw,size,text,seed:i+321}))

const bridges=[{z:5,half:2.1},{z:-10,half:1.9}]
const quay=4.2
function bridge(z) { return bridges.find(b=>abs(z-b.z)<=b.half) }
function rise(z) {return unit((-z-2)/5)*1.55+unit((-z-12)/3.5)*1.65}
function ground(x,z) {
  const xx=abs(x)
  const arch=xx<quay && bridge(z) ? .36*(1+cos(PI*x/quay)) : 0
  const steps=unit((x+6.15)/1.95)*unit(-x-2)*unit((z-6.85)/1.55)*unit((11.9-z)/1.55)
  return rise(z)+arch-.7*steps
}

export function createDunlinTerrain() {
  const obstacles=[]
  function block(x,z,rx,rz=rx,circle=false) {
    obstacles.push({x,z,rx:rx+.32,rz:rz+.32,circle})
  }
  for (const {x,z,w,d} of houses) block(x,z,w*.5+.16,d*.5+.14)
  // Seal the service gaps behind the northern roofline. None have a door.
  block(27,-18.4,7.22,2.13)
  block(-13.3,-18.96,.93,.62)
  // Causeway lamps are compact but should stop a keeper at the corners.
  for(const x of [34.78,51.22])for(const z of [2.19,9.86])block(x,z,.19,.19,true)
  for (const {x,z,size} of plants) block(x,z,size*.05,size*.05,true)
  for (const {type,x,z,yaw,size} of props) {
    if (['fish','pear','pots','bread'].includes(type)) {
      if (abs(sin(yaw))>.5) block(x,z,.9,1.69)
      else block(x,z,1.69,.9)
    } else if (type==='cargo') block(x,z,.75,.5)
    else if (type==='prices') block(x,z,.51,.42)
    else if (type==='crate') block(x,z,.38,.36)
    else if (type==='plaque'||type==='oar') block(x,z,.66,.16)
    else {
      const r=(type==='crane'?.59:type==='barrel'?.37:.14)*size
      block(x,z,r,r,true)
    }
  }
  // Partition collision fixtures into 4m cells, retaining radius clearance.
  const cells=new Map()
  const cell=(i,j)=>(i+16)*32+j+16
  for (const o of obstacles) {
    for(let x=floor((o.x-o.rx)/4);x<=floor((o.x+o.rx)/4);x++)
      for(let z=floor((o.z-o.rz)/4);z<=floor((o.z+o.rz)/4);z++){
        const key=cell(x,z)
        if (!cells.has(key)) cells.set(key,[])
        cells.get(key).push(o)
      }
  }
  function walkable(x,z) {
    if (!Number.isFinite(x+z)||x<-31.25||z<-19.4||z>16.5) return false
    if (x>31.25 && (x>51.6||abs(z-6)>(x<34.4?1.54:3.55))) return false
    if (abs(x)<quay+.36) {
      const b=bridge(z)
      if (!b||abs(z-b.z)>b.half-.45) return false
    }
    if (abs(x)<7.5&&z<-17) return false
    const list=cells.get(cell(floor(x/4),floor(z/4)))
    if (list) for (const o of list) {
      const dx=abs(x-o.x),dz=abs(z-o.z)
      if (dx<o.rx&&dz<o.rz&&(!o.circle||dx*dx+dz*dz<o.rx*o.rx)) return false
    }
    return true
  }
  function circleAt(x,z) {
    const list=cells.get(cell(floor(x/4),floor(z/4)))
    return list?.find(o=>o.circle&&(x-o.x)**2+(z-o.z)**2<o.rx*o.rx)??null
  }
  return {spawn:{...spawn},landmarks:landmarks.map(p=>({...p})),ground,walkable,circleAt}
}

export function createDunlin(ctx) {
  const {THREE:T,renderer,modules}=ctx
  const terrain=createDunlinTerrain()
  const module=id=>modules['haven/dunlin'+id+'.js']
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.25,170)
  const world=new T.Group()
  world.name='Dunlin';world.userData.dunlinTown=true
  scene.add(world)
  scene.background=new T.Color('#f8b686')
  scene.fog=new T.Fog('#efb17f',29,59)
  const owned=new Set(),keep=item=>(owned.add(item),item)
  const daylight={value:1},clock={value:0},player={value:new T.Vector3()},scale={value:1500}
  const rain={value:0},battle={value:0}
  const kit=module('Kit').createDunlinKit(T,world,keep,{daylight,clock,player,scale,rain,fight:battle})
  const scenery=module('Kit').createSceneryClock()
  const {frame,random}=kit
  const waterY=-1.2,boats=[]
  const sun=new T.DirectionalLight('#ffdeb0',2.45)
  const fill=new T.HemisphereLight('#fbf0ec','#aa83a5',1.8)
  world.add(sun,sun.target,fill)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-21,right:21,bottom:-21,top:21,near:.5,far:78})
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.normalBias=.025
  sun.shadow.bias=-.00012
  sun.shadow.radius=1.5
  function place(id,key,o) {
    const draw=module(id)[key]
    random(o.seed)
    const {x,y=ground(o.x,o.z),z,yaw=0,size=1}=o
    frame(x,y,z,yaw,size,()=>draw(kit,{...o,y}))
  }
  const house=o=>kit.building(o,()=>place('Buildings','buildHouse',o))
  const prop=o=>place('Props','prop',o)
  const plant=o=>place('Plants','plant',{...o,ground})
  const roofs=houses.map(h=>({...h,y:rise(h.z+h.d*.5),chimneys:[]}))
  for (const h of roofs)house(h)
  for (const p of props) prop(p)
  prop({type:'emblem',x:-16,y:2.648,z:1.149,size:.97})
  for (const p of plants) plant(p)
  for (const [x,z,yaw,size] of [[2.8,.63,.025,1],[-2.85,-5.7,.01,.87],[-5,20,-.25,1],[9,20,-.23,.95],[14,20,.14,1],[16.29,20,.14,.9]]) {
    prop({type:'boat',x,y:waterY,z,yaw,size,seed:87+floor(x)})
  }
  for (let i=0;i<3;i++) {
    const boat=kit.island('A passenger ticket',()=>prop({type:'paper',x:0,y:0,z:0,seed:i+73}))
    boats.push(boat)
  }
  module('Quays').buildQuays(kit,{ground,rise,quay,bridges,houses,waterY,spawn,plants,props,prop,plant,house})
  const bells=module('Crossing').buildCrossing(kit,{ground,plant,prop,clock,daylight})
  const call=module('QuayArt').createQuayArt(kit)
  kit.finish()
  const weather=module('Weather').createDunlinWeather(ctx,world,keep,{clock,daylight,player,scale,ground,houses:roofs,props,plants})
  const horizon=new T.Group()
  scene.add(horizon)
  const skyUpdate=module('Sky').createDunlinSky(ctx,horizon,keep,{clock,daylight,rain,player,scale})
  const lightVeil=module('Crossing').crossingLight(T,horizon,keep,{daylight,rain,clock,battle,scale})
  const river=module('River').createRiver(ctx,scene,camera,{waterY,boats})
  const water=new T.Mesh(keep(new T.PlaneGeometry(300,200)),river.material)
  water.position.set(0,waterY,-5)
  water.rotation.x=-PI/2
  scene.add(water)
  const dims=new T.Vector2(1440,900)
  const c=hex=>new T.Color(hex)
  const night=c('#293064'),gold=c('#efbf96'),cloud=c('#8398b2')
  const moon=c('#6d9ff0'),light=c('#ffe1b1'),grey=c('#b1c5fb')
  const street=c('#45366c'),courtyard=c('#a078a0')
  const indigo=c('#7399fb'),sky=c('#e1e1ff')
  function update(dt,t,view={}) {
    const x=view.x??spawn.x,z=view.z??spawn.z,y=ground(x,z)
    daylight.value=unit(view.daylight??.95)
    rain.value=unit(view.rain??0)
    const drift=scenery.step(dt,view)
    clock.value+=drift
    player.value.set(x,y,z)
    if(renderer?.getDrawingBufferSize)renderer.getDrawingBufferSize(dims)
    camera.aspect=max(1,dims.x)/max(1,dims.y)
    camera.fov=38
    camera.zoom=min(1,max(.65,camera.aspect/1.2))
    camera.position.set(x,y+15.2,z+17.6)
    camera.rotation.set(-.629,0,0)
    view.frameCamera?.(camera)
    camera.updateProjectionMatrix()
    view.lens?.(camera)
    camera.updateMatrixWorld()
    scale.value=camera.projectionMatrix.elements[5]*dims.y
    sun.target.position.set(x,1,z-1)
    const east=unit((x-31)/10),fight=unit(view.fight??0)
    battle.value=fight
    sun.position.set(x-18+east*11,21-east*7,z-14-east*11)
    const d=daylight.value,r=rain.value
    sun.intensity=(.52+2.64*d)*(1-r*.77)
    sun.color.lerpColors(moon,light,d).lerp(grey,r*.84*d)
    sun.intensity*=1+.22*east
    fill.color.lerpColors(indigo,sky,d)
    fill.groundColor.lerpColors(street,courtyard,d)
    fill.intensity=.59+1.1*d
    scene.fog.color.lerpColors(night,gold,d).lerp(cloud,r*d*.97)
    scene.fog.near=25-3.5*r-9*fight
    scene.fog.far=51-8*r+6*east
    scene.background.copy(scene.fog.color)
    for(let i=0;i<boats.length;i++) {
      // The final current funnels tickets between the stranded boats and
      // pulls them under the gates. Send them back around beyond the pier.
      const v=clock.value*.43+i*9.2,z=29-(v+15)%45.78
      const drift=unit((z+14.3)*.5),sink=unit((-16.24-z)*2)
      const x=(i===2?.04:-1.31)+drift*((i===2?.21:-.09)+sin(v*.63)*.43)
      boats[i].position.set(x,waterY+.039+.012*sin(v*2)-.37*sink,z)
      boats[i].rotation.y=-.24*cos(v*.63)*drift
      boats[i].rotation.x=-.28*sink
      boats[i].rotation.z=.065*sin(v*2.5)
    }
    kit.update()
    const frame={...view,daylight:daylight.value,backgroundActivity:scenery.activity}
    bells(dt,t,frame)
    call(drift,t,frame)
    lightVeil(dt,t,frame)
    skyUpdate(dt,t,frame)
    weather(dt,t,frame)
    river.update(drift,t,frame)
  }
  function releaseHandles(){
    sun.shadow.dispose()
    for(const resource of owned)resource.dispose()
  }
  renderer?.domElement?.addEventListener('webglcontextlost',releaseHandles)
  function dispose(){
    renderer?.domElement?.removeEventListener('webglcontextlost',releaseHandles)
    river.dispose()
    releaseHandles()
    scene.remove(water,world,horizon)
    horizon.clear()
    world.clear()
    owned.clear()
  }
  update(0,0)
  return {scene,camera,update,dispose,...terrain}

}
