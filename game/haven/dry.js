// A service lift under Dunlin's quay. Both the renderer and the presence
// relay read these extents. The two catches belong to the local story.
const {max,min,abs,sin,cos,PI}=Math
const sat=x=>min(1,max(0,x))
const ease=x=>x*x*(3-2*x)
const plan=[
  ['lift',-3,3,11,17],['throat',-1.6,1.6,7,11],['nave',-5,5,0,7],
  ['west',-11,-5,2,5],['intake',-17,-11,-1,7],['east',5,11,2,5],['drum',11,17,-1,7],
  ['chain',-1.5,1.5,-8,0],['casting',-6,6,-17,-8],['stair',-2,2,-21,-17],['gate',-5,5,-28,-21,2]
].map(([id,x0,x1,z0,z1,y=0])=>({id,x0,x1,z0,z1,y}))
const stations=[
  ['exit','Ferry landing',0,16],['plate','Brass arrows',0,1.2],
  ['intake','Sight glass',-14,1],['drum','Three bells',14,1],
  ['port','West counterweight',-4,-13],['starboard','East counterweight',4,-13],
  ['lintel','Chalk line',0,-15.7],['altar','Sun wheel',0,-26]
]
function ground(x,z){return 2*sat((-z-17)*.25)}
function deck(x,z){
  if(z>16.58||z< -26.84)return false
  if(z< -8)return abs(x)<=(z> -17?6:z> -21?2:5)
  if(z<0)return abs(x)<=1.5 || z>=-.18&&abs(x)>=11&&abs(x)<=17
  if(z>7)return abs(x)<=(z<11?1.6:3)
  return abs(x)<=5 || abs(x)<=17 && (abs(x)>=11||z>=2&&z<=5)
}
export function createDryTerrain(){
  let bridge=true,turn=true
  function walkable(x,z){
    if(!Number.isFinite(x)||!Number.isFinite(z))return false
    // Hide visitors on the far bank until this keeper has raised the chain.
    if(!bridge && (z< -1 || z<.43 && abs(x)<3))return false
    if(!turn && z< -16.28)return false
    const r=.35
    if(!deck(x-r,z-r)||!deck(x+r,z-r)||!deck(x-r,z+r)||!deck(x+r,z+r))return false
    // The submerged dockworkers left their buckets parked by the walls.
    if(abs(x)>4.37 && abs(z+13)<1.18)return false
    if(abs(x)>1.1 && z>15.5)return false
    if(abs(x)>1.48 && abs(x)<2.41 && z<.65 && z>0)return false
    return true
  }
  return {id:'dry',name:'The Dry Bell',spawn:{x:0,z:14,yaw:PI},ground,walkable,
    landmarks:stations.map(([id,name,x,z])=>({id,name,x,z})),
    latches(up,open){bridge=!!up;turn=bridge&&!!open}}
}

export function createDry(ctx,initial){
  const {THREE:T,modules,renderer}=ctx
  const terrain=createDryTerrain()
  const resources=new Set(),keep=item=>(resources.add(item),item)
  const scene=new T.Scene(),stage=new T.Group(),camera=new T.PerspectiveCamera(36,1,.17,104)
  stage.name='Dunlin • The Dry Bell'
  scene.background=new T.Color('#17273b')
  scene.fog=new T.FogExp2('#1c4157',.023)
  scene.add(stage)
  const dims=new T.Vector2(1440,900)
  const uniforms={clock:{value:0},daylight:{value:.32},player:{value:new T.Vector3()},
    singing:{value:new T.Vector4()},dynamicPitch:true,scale:{value:1800}}
  const kit=modules['haven/dunlinKit.js'].createDunlinKit(T,stage,keep,uniforms)
  modules['haven/dryArchitecture.js'].drawArchitecture(kit,T,keep,stage,plan)
  const works=modules['haven/dryWorks.js'].drawWorks(kit,T,keep,stage,plan)
  kit.finish()
  const sky=new T.HemisphereLight('#b4d9ff','#4ea59b',1.3)
  const key=new T.DirectionalLight('#ffe2c5',2.23)
  Object.assign(key.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:.2,far:66})
  key.castShadow=true
  key.shadow.mapSize.set(1536,1536)
  key.shadow.normalBias=.018
  key.shadow.bias=-.00016
  const green=new T.PointLight('#24fce1',70,10,1.64)
  const amber=new T.PointLight('#ffac4a',41,10,1.55)
  const sun=new T.PointLight('#ffaf59',125,14,1.5)
  sun.position.set(.2,5.6,-28.1)
  scene.add(sky,key,key.target,green,amber,sun)
  const resin=modules['haven/resonator.js']
  const reflect=resin.pool(T,scene,camera,renderer,uniforms,keep,{height:-1.4,plan})
  const mote=columns(T,stage,uniforms,keep,kit)
  let bridge,turn
  function reset(view={}){
    bridge=+!!view.bridge
    turn=+!!view.turn
    terrain.latches(bridge,turn)
  }
  reset(initial)
  function update(dt,t,v={}){
    const {x=0,z=14,reduceMotion=false,reduceFlashes=false}=v
    const h=ground(x,z),delta=min(.1,max(0,dt))
    if(!reduceMotion)uniforms.clock.value+=delta
    uniforms.player.value.set(x,h,z)
    const light=uniforms.daylight.value=.25+.23*sat(v.daylight??1)
    key.intensity=1.76+.93*light
    key.target.position.set(x,0,z)
    key.position.set(x-10,18.25,z-7)
    green.position.set(x-4,.67,z-2.35)
    amber.position.set(x+3.45,3.46+h,z-1.75)
    const finish=ease(sat((-z-17)/6))
    sun.intensity=93+43*finish+(v.answered?40:0)
    if(v.bridge)bridge=reduceMotion?1:sat(bridge+delta*.52)
    if(v.turn)turn=reduceMotion?1:sat(turn+delta*.4)
    terrain.latches(bridge>=.957,turn>=.966)
    works(uniforms.clock.value,{...v,turn:ease(turn),bridge:ease(bridge)})
    renderer?.getDrawingBufferSize?.(dims)
    camera.aspect=max(1,dims.x)/max(1,dims.y)
    const pitch=.68-finish*.15,d=15.78+finish*3.62
    const target=z-.84-finish*.39
    camera.position.set(x,h+1.03+finish*.82+d*sin(pitch),target+d*cos(pitch))
    camera.rotation.x=-pitch
    camera.zoom=min(1,max(.59,camera.aspect/1.25))
    v.frameCamera?.(camera)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    uniforms.scale.value=camera.projectionMatrix.elements[5]*dims.y
    kit.update()
    mote.visible=!reduceMotion&&!reduceFlashes
    reflect(v)
  }
  function dispose(){
    key.shadow.dispose()
    scene.clear()
    stage.clear()
    for(const r of resources)r.dispose()
    resources.clear()
  }
  return {scene,camera,...terrain,reset,update,dispose}
}

// Submerged skylights in the maintenance house illuminate drifting silt.
// Each opening consists of a broad shaft, two glints and a soft penumbra.
function columns(T,world,uniforms,keep,kit){
  const pos=[],uv=[],idx=[],silt=[]
  for(const [x,y,z,r] of [[-6,10,6,1.94],[-19,9,-3,1.6],[9,11,-2,1.45],[-5,12,-10,1.9],
      [-4,13,-16,1.45],[-6,10,-30,2.48],[-5,9,10.6,2.31],[5,9,-6,1.08]]){
    for(const [a,b] of [[0,1],[.64,.13],[-.97,.26],[-.15,.097]]){
      const n=pos.length/3
      for(const v of [0,1])for(const u of [-1,1]){
        pos.push(x+(a+u*b*(1+v*.65))*r+v*5.12,y-(y+1.38)*v,z+v*4.23)
        uv.push(u,v)
      }
      idx.push(n,n+2,n+1,n+1,n+2,n+3)
    }
    for(let i=0;i<91;i++){
      const v=kit.rr(.25,1)
      silt.push(x+kit.rr(-r,r)+5.12*v,y*(1-v),z+4.23*v+kit.rr(-.85,1.04))
    }
  }
  const geo=keep(new T.BufferGeometry())
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx)
  const light=keep(new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 p;
      void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform float clock;
      void main(){
        float w=(1.-smoothstep(.0,1.,abs(p.x)))*sin(3.14159*p.y);
        float shade=.61+.16*sin(p.x*25.+clock*.5)+.19*sin(p.x*61.-clock*.38);
        gl_FragColor=vec4(.38,.87,1.,.29*w*shade);
      }`
  }))
  light.forceSinglePass=true
  world.add(new T.Mesh(geo,light))
  const dots=keep(new T.BufferGeometry())
  dots.setAttribute('position',new T.Float32BufferAttribute(silt,3))
  const dust=keep(new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`uniform float clock,scale;varying float glow;
      void main(){
        vec3 a=position;
        a.y+=.28*sin(a.x*3.+clock*.51);
        a.x+=.37*cos(a.z+clock*.45);
        vec4 p=modelViewMatrix*vec4(a,1.);
        glow=.54+.32*cos(a.x*4.+clock);
        gl_PointSize=clamp(.012*scale/-p.z,1.,3.);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`varying float glow;
      void main(){gl_FragColor=vec4(.91,.96,.76,glow);}`
  }))
  const cloud=new T.Points(dots,dust)
  world.add(cloud)
  return cloud
}
