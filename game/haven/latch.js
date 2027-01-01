// Latch · The Salt Road goes out on piles. Both lookout walks lower
// the eye to the level of the offshore wind road. Other piers stay
// steep enough to see their junctions and the marks under the bridge.
const {abs,cos,sin,min,max}=Math
const unit=n=>min(1,max(0,n))
function sweep(a,b,n) {
  const t=unit((n-a)/(b-a))
  return t*t*(3-2*t)
}

// The shoreline is too narrow for the usual opening through a roof. Cut
// the entire foreground cottage back to its mooring deck when walking
// behind it. Occlusion follows a house's footprint, including its gables.
// The shadow cast still comes from the intact house. The two cottages
// on the upper quay (seaward of z=0) stand beside the path, never on it.
function lowerRoofs(group,keep) {
  const variants=new Map()
  group.traverse(mesh=>{
    if(!mesh.isMesh||!mesh.material.isMeshLambertMaterial)return
    const original=mesh.material
    if(!variants.has(original)){
      const material=keep(original.clone())
      material.customProgramCacheKey=()=>original.customProgramCacheKey()+'-salt-road'
      material.onBeforeCompile=shader=>{
        original.onBeforeCompile(shader)
        shader.vertexShader='varying float lowerRoof;\n'+shader.vertexShader.replace('#include <project_vertex>',`
          float rear=footprint.y-rhPlayer.z;
          float attention=abs(footprint.x-rhPlayer.x)-footprint.z;
          lowerRoof=(1.-smoothstep(.98,1.67,attention))*smoothstep(-.34,.23,rear)
            *(1.-smoothstep(9.,11.,rear))*step(.5,footprint.w)*step(0.,footprint.y);
          #include <project_vertex>
        `)
        shader.fragmentShader='varying float lowerRoof;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
          #include <clipping_planes_fragment>
          float screen=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
          if(screen<lowerRoof && rhWorld.y>1.226) discard;
        `)
      }
      variants.set(original,material)
    }
    mesh.material=variants.get(original)
  })
}

export function createLatch(ctx) {
  const {THREE:T,renderer,modules}=ctx
  const part=id=>modules['haven/latch'+id+'.js']
  const terrain=part('Survey').createLatchTerrain()
  const {spawn,ground}=terrain
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.24,210)
  const world=new T.Group()
  world.name='Latch'
  scene.add(world)
  scene.background=new T.Color('#acd7cc')
  scene.fog=new T.Fog('#acd7cc',30,65)
  const resources=new Set(),keep=item=>(resources.add(item),item)
  const uniforms={clock:{value:0},reflectClock:{value:0},daylight:{value:1},rain:{value:0},tide:{value:0},
    player:{value:new T.Vector3()},scale:{value:1500}}
  const {clock,daylight,rain,tide,player,scale}=uniforms
  const k=modules['haven/dunlinKit.js'].createDunlinKit(T,world,keep,{...uniforms,dynamicPitch:true})
  const scenery=modules['haven/dunlinKit.js'].createSceneryClock()
  const pass={...ctx,world,keep,uniforms,scene,camera}
  const sun=new T.DirectionalLight('#ffdb9c',3.24)
  const fill=new T.HemisphereLight('#defff8','#bd8893',1.66)
  world.add(sun,sun.target,fill)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-24,right:24,bottom:-24,top:24,near:.5,far:90})
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.normalBias=.02
  sun.shadow.bias=-.0001
  sun.shadow.radius=1.5

  const build=id=>part(id)['build'+id](k,terrain,pass)
  const sky=build('Sky'),quays=build('Quays')
  let houses
  lowerRoofs(k.island('Latch · hinged doors',()=>{houses=build('Houses')}),keep)
  const details=build('Details'),sea=build('Sea')
  k.finish()
  const weather=modules['haven/dunlinWeather.js'].createDunlinWeather(ctx,world,keep,{
    ...uniforms,ground,houses:houses?.houses??terrain.houses,plants:[],props:[]})
  const dims=new T.Vector2(1440,900)
  const night=new T.Color('#24305a'),noon=new T.Color('#acd7cc'),mist=new T.Color('#8293ab')
  const moon=new T.Color('#7893ed'),honey=new T.Color('#ffdb9c'),cloud=new T.Color('#e2ebfc')
  function update(dt,t,view={}) {
    const x=view.x??spawn.x,z=view.z??spawn.z,y=ground(x,z)
    daylight.value=unit(view.daylight??.95)
    rain.value=unit(view.rain??0)
    tide.value=unit(view.tide??.5)
    // The shared tide and the post's call keep their own clocks. Only the
    // windmills, packet, gulls, spray and smaller swells follow this rate.
    clock.value+=scenery.step(dt,view)
    uniforms.reflectClock.value+=min(.1,max(0,dt))
    player.value.set(x,y,z)
    renderer?.getDrawingBufferSize?.(dims)
    camera.aspect=max(1,dims.x)/max(1,dims.y)
    camera.zoom=min(1,max(.65,camera.aspect/1.2))
    const west=sweep(-16,-26,x)*sweep(2,-3,z)
    const east=sweep(15,20,x)*sweep(-10,-17.5,z)
    const berth=sweep(3,0,abs(x+15))*sweep(-2,-11,z)
    const arch=sweep(7,1,abs(x))*sweep(3,-6,z)
    const fight=unit(view.fight??0)
    const reveal=view.reduceMotion?0:max(west,east)
    const pitch=view.reduceMotion?.73:.71-.40*reveal-.219*berth+.064*arch
    const tilt=view.reduceMotion?.635:pitch-.09-.05*east-.069*west-.038*berth
    camera.position.set(x,y+23.8*sin(pitch),z+23.8*cos(pitch))
    camera.rotation.x=-tilt
    view.frameCamera?.(camera)
    camera.updateProjectionMatrix()
    view.lens?.(camera)
    camera.updateMatrixWorld()
    scale.value=camera.projectionMatrix.elements[5]*dims.y
    const d=daylight.value,r=rain.value
    sun.target.position.set(x,y,z-1)
    sun.position.set(x-16,y+22,z-16)
    sun.color.lerpColors(moon,honey,d).lerp(cloud,.78*r*d)
    sun.intensity=(.47+3.04*d)*(1-r*.75)
    fill.intensity=.64+1.04*d
    scene.fog.color.lerpColors(night,noon,d).lerp(mist,r*d*.87)
    // Lift a thin band of sea mist behind the action. At full zoom the
    // packet passes behind the keeper. Keep enough contrast between
    // a diving fin and the shadow from the mill on the far side.
    scene.fog.near=30-3*r-12*fight
    scene.fog.far=65+40*(reveal*(1-fight)+.61*fight)+19*berth-12*r
    scene.background.copy(scene.fog.color)
    const frame={...view,x,z,daylight:d,rain:r,tide:tide.value,reveal,backgroundActivity:scenery.activity}
    k.update()
    sky?.(clock.value,frame)
    quays?.(clock.value,frame)
    houses?.(clock.value,frame)
    details?.(clock.value,frame)
    weather(dt,t,frame)
    // Reflect the final pose of every moving fitting, using this frame's
    // modelview and daylight. The main camera is drawn by explore.js.
    sea?.(clock.value,frame)
  }
  function dispose() {
    sun.shadow.dispose()
    scene.remove(world)
    world.clear()
    for(const r of resources)r.dispose()
    resources.clear()
  }
  update(0,0)
  return {scene,camera,update,dispose,...terrain}
}
