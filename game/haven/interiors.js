// Door-side arrivals face north. Landmarks are on the walkable side of each
// fixture so Dunlin's interaction ray and the other player's path agree.
const plans = {
  tavern: {
    name:'The Knotted Oar', half:7.35, back:-5.1, front:5.1, spawn:2.15,
    points:[
      ['cook','Hob',-3,-2], ['carving','Name slab',5.2,-1.6],
      ['hooks','Copper pans',0,-3.5], ['board','Hunter board',4.6,-3.9],
      ['exit','Dunlin',0,4.6]
    ],
    // Centre X / Z, half width / depth. Leave the galley open on the right.
    fixtures:[
      [-4.34,-.7,2.34,.48],[-5.92,-2.6,.76,1.5],[-4.48,-4.36,2.2,.74],
      [0,-4.81,2.26,.29],[4.6,-4.9,1.73,.23],
      [6.22,-1.1,.53,1.5], [6.32,-3.77,.46,.84],
      [-4.34,2.68,1.82,1.23],[4.29,2.45,1.92,1.29]
    ]
  },
  mill: {
    name:'Saffron Mill', half:6.2, back:-4.65, front:4.5, spawn:1.55,
    points:[
      ['miller','Mile',2,-1.3], ['wheel','Saffron wheel',-2.8,-1.4],
      ['exit','Dunlin',0,4]
    ],
    fixtures:[
      [-3.44,-3.51,2.76,1.09],[-.55,-2.95,1.14,1.39],
      [2.97,-4.05,2.29,.6],[4.63,-1.76,.93,1.78],
      [3.49,2.41,1.97,1.03],[-3.84,2.28,1.53,1.21]
    ]
  }
}

export function createInteriorTerrain(id) {
  const plan=Object.hasOwn(plans,id)&&plans[id]
  if (!plan) throw new RangeError('Unknown Dunlin room')
  const {points,fixtures,half,front,back,spawn}=plan
  const walkable=(x,z)=>{
    if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>half-.76||z<back+.52||z>front-.35)return false
    for(const [a,b,w,h] of fixtures) {
      if(Math.abs(x-a)<w+.32 && Math.abs(z-b)<h+.32)return false
    }
    return true
  }
  return {id,spawn:{x:0,z:spawn,yaw:Math.PI},ground:()=>0,walkable,
    landmarks:points.map(([id,name,x,z])=>({id,name,x,z}))}
}

export function createInterior(ctx,id) {
  const {THREE:T,modules,renderer}=ctx
  const terrain=createInteriorTerrain(id),plan=plans[id]
  const mill=id==='mill', resources=new Set()
  const keep=item=>(resources.add(item),item)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(25,1,.2,55)
  const room=new T.Group()
  room.name=plan.name
  scene.add(room)
  const dims=new T.Vector2(1440,900)
  const uniforms={
    clock:{value:0},daylight:{value:1},player:{value:new T.Vector3(100,0,100)},scale:{value:1500}
  }
  const kit=modules['haven/dunlinKit.js'].createDunlinKit(T,room,keep,uniforms)
  const craft=modules['haven/insideCraft.js'].createWorkshop(ctx,room,kit,plan,keep,uniforms,mill)
  let practice
  if (mill) modules['haven/insideMill.js'].buildMill(craft)
  else practice=modules['haven/insideOar.js'].buildOar(craft,ctx)
  kit.finish()
  craft.lightRoom()
  scene.background=craft.backdrop
  const {min,max}=Math
  function update(dt,t,view={}) {
    const x=view.x??terrain.spawn.x, z=view.z??terrain.spawn.z
    if(!view.reduceMotion)uniforms.clock.value+=max(0,min(.1,dt))
    uniforms.daylight.value=max(0,min(1,view.daylight??.95))*(1-.5*max(0,min(1,view.rain??0)))
    renderer?.getDrawingBufferSize?.(dims)
    camera.aspect=max(1,dims.x)/max(1,dims.y)
    camera.zoom=min(1,max(.58,camera.aspect/1.29))*(mill?.965:.888)
    const track=min(.94,max(.22,1.34-camera.aspect*.65))
    camera.position.set(x*track,11.35,15.62+z*.266)
    camera.rotation.x=-.573
    view.frameCamera?.(camera)
    practice?.update(dt,view,camera)
    camera.updateProjectionMatrix()
    practice?.lens(camera)
    camera.updateMatrixWorld()
    uniforms.scale.value=camera.projectionMatrix.elements[5]*dims.y
    kit.update()
    craft.update(view)
  }
  function dispose() {
    craft.dispose()
    scene.remove(room)
    scene.background=null
    room.clear()
    for(const resource of resources)resource.dispose()
    resources.clear()
  }
  update(0,0)
  return {scene,camera,update,dispose,practice,...terrain}
}
