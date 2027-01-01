// The Chain Drum • the receiving lock behind the winter sun.
// Relay and clients share these deck bounds, including a sole's clearance
// at the edge of the water. All story states have the same open floor.
const {sin,cos,PI,min,max}=Math
const decks=[
  {x0:-6.44,x1:.7,z0:-3.22,z1:3.22},
  {x0:-4.65,x1:-1.35,z0:3.22,z1:7.62},
  {x0:-5.8,x1:-.2,z0:7.62,z1:12.32}
]
const sat=x=>min(1,max(0,x))
const ease=x=>(x=sat(x),x*x*(3-2*x))
function deck(x,z){
  return decks.some(d=>x>=d.x0&&x<=d.x1&&z>=d.z0&&z<=d.z1)
}
function walkable(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z))return false
  const r=.36
  return deck(x-r,z-r)&&deck(x+r,z-r)&&deck(x-r,z+r)&&deck(x+r,z+r)
}
export function createDrumTerrain(){
  return {id:'drum',name:'The Chain Drum',spawn:{x:-3,z:9,yaw:PI},ground:()=>0,walkable,
    landmarks:[{id:'exit',name:'The Dry Bell',x:-3,z:11},{id:'dredger',name:'The Dredger',x:-1.2,z:.06}]}
}

export function createDrum(ctx){
  const {modules,THREE:T,renderer}=ctx
  const terrain=createDrumTerrain()
  const scene=new T.Scene(),world=new T.Group(),camera=new T.PerspectiveCamera(38,1,.16,112)
  const dims=new T.Vector2(1440,900)
  const resources=new Set(),keep=item=>(resources.add(item),item)
  const u={clock:{value:0},daylight:{value:.38},player:{value:new T.Vector3()},dynamicPitch:true,
    scale:{value:1800},singing:{value:new T.Vector4(0,0,0,0)},still:{value:0},fury:{value:0},
    reflectClock:{value:0},answer:{value:0},fight:{value:0},activity:{value:1}}
  const scenery=modules['haven/dunlinKit.js'].createSceneryClock()
  const base=new T.Color('#19495d'),low=new T.Color('#0c2944'),high=new T.Color('#46636c')
  world.name='Dry Bell · The Chain Drum'
  scene.add(world)
  scene.background=base.clone()
  scene.fog=new T.FogExp2(base,.0235)
  const sky=new T.HemisphereLight('#b7daff','#7ab7ab',1.42)
  const key=new T.DirectionalLight('#ffe1bb',2.04)
  key.castShadow=true
  Object.assign(key.shadow.camera,{left:-16,right:16,bottom:-16,top:16,near:.1,far:68})
  key.shadow.mapSize.set(1536,1536)
  key.shadow.normalBias=.018
  key.shadow.bias=-.00016
  key.position.set(-11,20,-10)
  const wheel=new T.PointLight('#ffbc70',55,13,1.44)
  const green=new T.PointLight('#46edda',38,10,1.7)
  const amber=new T.PointLight('#ffb455',26,10,1.64)
  wheel.position.set(.8,4,-7.4)
  scene.add(sky,key,key.target,wheel,green,amber)
  const kit=modules['haven/dunlinKit.js'].createDunlinKit(T,world,keep,u)
  const craft=modules['haven/drumCraft.js']
  const materials=craft.drawLandings(kit,decks)
  const machine=modules['haven/drumPortal.js'].drawPortal(kit,materials,T,world,u,keep)
  kit.finish()
  const mist=craft.drawShafts(kit,T,world,u,keep)
  const mirror=modules['haven/resonator.js'].pool(T,scene,camera,renderer,u,keep,{plan:decks,height:-.1})
  let turn=0,reveal=0,first=true
  function update(dt,t,v={}){
    const {x=-3,z=9,reduceMotion=false,reduceFlashes=false,coda}=v
    const delta=min(.1,max(0,dt))
    u.player.value.set(x,0,z)
    const fight=u.fight.value=sat(v.fight??0)
    const hush=u.still.value=sat(v.still??0)
    const surge=u.fury.value=sat(v.fury??0)
    u.clock.value+=scenery.step(delta,v)*(1-.94*hush)
    u.activity.value=scenery.activity
    // The reflected scene still changes when the ripple motion freezes.
    u.reflectClock.value+=delta
    const won=coda?.win||v.liberated
    const full=(coda?.win&&coda.fullCombo)||v.brood
    // Let the wheel take the weight, then lift the seal as the
    // returning sun-spark reaches the hub. A first visit after a clear
    // opens directly onto the landscape without replaying the sequence.
    const age=coda?.win?coda.age:9
    // The brief glimpse through the doors during the held breath is
    // a promise. The chain only winds once the fish is actually free.
    const wind=won?ease((age-1.93)/1.9):0,limit=full?1:.34
    const gate=won?ease((age-2.65)/1.15)*limit:hush*.47
    if(reduceMotion){
      turn=Number(!!won&&age>=3.46)
      reveal=won?turn*limit:hush>.56?.47:0
    }else if(first){
      turn=wind
      reveal=gate
    }else{
      turn+=max(-delta*.82,min(delta,wind-turn))
      reveal+=max(-delta*.98,min(delta*1.42,gate-reveal))
    }
    first=false
    u.answer.value=reveal
    const night=hush*(reduceFlashes?.33:1)
    u.daylight.value=.38+.3*reveal-.18*night-.17*fight
    const pool=ease((8-z)/7)
    sky.intensity=1.32+.2*turn-.54*night-.21*fight
    key.intensity=2.08+.32*reveal-.89*night-.43*fight
    green.position.set(-5.47,2.4,z-1.97)
    amber.position.set(-.51,3.18,z-.62)
    wheel.intensity=41+15*surge+34*turn-29*night-8*fight
    green.intensity=37+6*pool+15*night-9*fight
    amber.intensity=22-11*night+3*surge-4*fight
    scene.fog.color.lerpColors(base,low,night).lerp(high,reveal)
    scene.background.copy(scene.fog.color)
    machine(u.clock.value,turn,reveal,reduceMotion)
    mist(u.clock.value,reduceMotion,reduceFlashes)
    renderer?.getDrawingBufferSize?.(dims)
    camera.aspect=max(1,dims.x)/max(1,dims.y)
    camera.zoom=min(1,max(.6,camera.aspect/1.25))
    const slope=reduceMotion?.56:.63-.24*pool
    const distance=17.25
    camera.position.set(x+pool*.85,distance*sin(slope)+1.12,z+distance*cos(slope)-1.22)
    camera.rotation.x=-slope
    v.frameCamera?.(camera)
    camera.updateProjectionMatrix()
    v.lens?.(camera)
    camera.updateMatrixWorld()
    u.scale.value=camera.projectionMatrix.elements[5]*dims.y
    kit.update()
    mirror({...v,resonance:fight>0||v.coda||v.resonance})
  }
  function dispose(){
    key.shadow.dispose()
    scene.clear()
    world.clear()
    for(const r of resources)r.dispose()
    resources.clear()
  }
  return {scene,camera,...terrain,update,dispose}
}
