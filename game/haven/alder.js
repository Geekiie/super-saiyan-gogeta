// Alder Run • One continuous survey serves feet, district validation,
// the bank and the stream. +Z faces Dunlin, uphill is toward negative Z.
const {sin,cos,PI,abs,hypot,min,max,floor}=Math
const clamp=n=>min(1,max(0,n))
const fade=n=>(n=clamp(n),n*n*(3-2*n))
const band=(a,b,v)=>fade((v-a)/(b-a))
const spawn={x:-8,z:24,yaw:PI}
const landmarks=[
  ['exit','Dunlin',-8,27],['eda','Eda',-13,12],
  ['kiln','Cold charcoal kiln',-20,10],['spoons','Listening alder',12,13],
  ['seam','Singing chalk seam',-25,-13],['sluice','Bell siphon',6,-5],
  ['eyrie','Vey lookout',20,-28]
].map(([id,name,x,z])=>({id,name,x,z}))
const routes=[
  [[-8,32],[-8,24],[-9.4,19],[-8.9,15],[-6,12.8],[8.5,13],[12,13],[18,12.8],[21,9],[22,4],[19.6,1],[16,-1]],
  [[-8.9,15],[-13,12],[-19.4,11.2],[-23,10.5],[-24,8],[-23,4],[-23,-1],[-25,-6],[-25,-13]],
  [[-8.9,15],[-7,9.8],[-9,6],[-9.5,1],[-7,-1.5],[6,-1.5],[10,-4],[12,-9],[10,-14],[10.4,-19],[14,-22],[19,-23.6],[20,-28]],
  [[-23,1],[-20,-1],[-14,-2.8],[-7,-1.5]],[[16,-1],[10,-4],[6,-5]],
  [[16,-1],[21,-4],[24,-7],[24,-12],[21,-15],[19,-17],[12,-16],[10,-15]],
  [[-9.5,1],[-12,-4],[-12,-10],[-10,-14],[-11,-18]]
]
const crossings=[{z:13,half:1.52},{z:-1.5,half:1.28}]
const ways=[
  [-5.35,25.7,['<Dunlin','<Kilns','>Alder']],
  [-10.6,14.73,['<Kilns','>Alder','>Vey']],
  [-10.8,-.25,['<Seam','>Vey','<Kilns']],
  [8,12,['<Dunlin','>Alder','>Vey']],
  [13,-3.65,['<Siphon','<Vey','>Ridge']],
  [-21.8,-1.6,['<Seam','>Vey','<Kilns']]
].map(([x,z,text])=>({x,z,text}))
const trees=[
  [-13,25,9],[-15,27,7,'pine'],[-17.3,22.7,7],[-13.7,20.7,6.75],[-4.1,23.4,8.1],
  [-4.4,31.3,4,'snag'],[-18.5,18.65,7.5,'pine'],[-20.9,19.4,4.5,'snag'],[-26.7,16.1,9.3],
  [-28.2,22.6,9.8,'pine'],[-30.2,18.5,6],[-30.1,11.5,7.5],[-32.6,6.9,9.5],
  [-29,-.55,6.5,'snag'],[-32,-4.15,10],[-18.7,25.3,6.8,'pine'],[-26.5,26.1,7.8],
  [-23.4,24,7.1],[-32.4,24,6,'pine'],[-32,28.7,9],
  [-5.85,17.2,6.2,'snag'],[-4.2,10,7.6],[-13.1,3.2,8.6],[-6,3.55,6.7,'pine'],
  [-16.3,-4.75,6],[-20.2,-5.2,6.7,'snag'],[-4.3,-4.5,5,'snag'],
  [-15.9,-14,6.4,'pine'],[-8.1,-12.9,5.1],[-6,-16.2,6.2],[-14,-20.2,8.7],
  [-6.6,-20.6,9,'pine'],[-14.8,-24.6,9.8,'pine'],[-6.2,-27,8.7],
  [7.2,24,8.3,'pine'],[9.5,22,7.7],[13,25.5,8.5,'pine'],[16.2,23,7.6],
  [5.9,17.6,7.2],[17.9,16.8,8.9],[20.3,17,6.4,'snag'],[23,21,8.8],
  [25.8,24.7,8.4],[28.3,19,10.6,'pine'],[30.2,13,9.4],[26.4,11,7.8],
  [19,7.25,6.5],[12,10.8,9.5,'spoons'],[15.1,6.3,6.6],[6.8,7.85,8.3],
  [8,2,6.3,'snag'],[15.9,2,6.8],[26.1,4.6,8.8],[29.3,.9,9.5,'pine'],
  [33,-3.5,9.6],[26,-2,6.1],[33.6,7,7.5],[34,15,9],
  [32,-12.95,10],[30.2,-16,9.1,'pine'],[26,-18.3,7.7], [15.9,-11.4,5.8,'snag'],
  [5.3,-12.8,8.1],[15.1,-19.5,7.45],[5.1,-19.9,6.2,'pine'],
  [29.9,-23,8.65],[7.8,-26.2,9.8,'pine'],[11,-29,9],[27.7,-27.7,7.25,'pine']
].map(([x,z,size,type='alder'],i)=>({x,z,size,type,seed:7721+i*29}))

function stream(z) {
  return .24+1.59*sin((z+4)*.149)+.65*sin((z-4)*.377)+.32*cos(z*.55)
}
function width(z) {return 2.43+.31*sin(z*.23)+.24*cos(z*.57)+.43*cos(.355*z)}
function shelf(z) {
  return .18+.61*band(20,7,z)+1.45*band(1,-8,z)+2.37*band(-10,-17.5,z)+
    4.36*band(-19,-27,z)+1.3*band(-27.5,-31,z)
}
function run(z) {return shelf(z)-.66-.014*z}
function profile(x,z) {
  const shore=abs(x-stream(z))-width(z)
  const cut=band(-.58,.64,shore)
  const field=band(1,6,shore)
  const yard=band(-12,-16,x)*band(-3,2,z)*band(14,9,z)
  const ridge=band(3,16,x)*band(-11,-24,z)
  const moss=sin(z*.31+x*.2)*.12+sin(x*.45-z*.1)*.09+.06*cos(z*.6-x*.4)
  const y=shelf(z)
  const target=y+field*(moss+3.96*ridge+2.68*band(23,33,x)*band(12,-4,z)+
    1.12*band(-16,-30,x)*band(15,25,z)-.65*band(-12,-23,x)*band(-9,-14,z))
  return (1-cut)*(run(z)-.42)+cut*(target+(.8-target)*yard)
}
function bridgeAt(z) { return crossings.find(b=>abs(z-b.z)<=b.half+.000001) }
function ground(x,z) {
  const b=bridgeAt(z)
  if (b) {
    const d=abs(x-stream(b.z))
    if(d<5.2) return profile(x,z)*band(4.3,5.2,d)+(shelf(b.z)+.15+.41*cos(d*.262))*(1-band(4.3,5.2,d))
  }
  return profile(x,z)
}

export function createAlderTerrain() {
  const cells=new Map(),cell=(x,z)=>(x+12)*32+z+12
  function block(x,z,w,d=w,circle=false) {
    const obstacle={x,z,rx:w+.28,rz:d+.28,circle}
    const {rx,rz}=obstacle
    for (let i=floor((x-rx)/4);i<=floor((x+rx)/4);i++)
      for (let j=floor((z-rz)/4);j<=floor((z+rz)/4);j++) {
        const k=cell(i,j)
        if (!cells.has(k)) cells.set(k,[])
        cells.get(k).push(obstacle)
      }
  }
  for (const t of trees) block(t.x,t.z,t.size*.075,t.size*.075,true)
  for (const sign of ways) block(sign.x,sign.z,.12,.12,true)
  for (let x=-30;x<36;x+=12) block(x,-8,1.56,1.51)
  block(6,-6.24,1.08,.31)
  block(-20,6.5,3.1,3.1,true)
  block(-27,4,2.75,2.75,true)
  block(-15,7,1.5,1)
  block(-11,-20.3,1.27,.86)
  block(20,-29.8,.73,.73,true)
  for(let i=-10;i<=10;i++) block(20+i*.62,-30.62+.053*(i*.62)**2,.3,.1)
  function walkable(x,z) {
    if (!Number.isFinite(x)||!Number.isFinite(z)||abs(x)>35||z>29||z< -32) return false
    // The mouth of the seam has no stair to the high country behind it.
    if (z< -9.6 && x< -18) {
      if (x< -31 || x> -21 || z< -18.4) return false
      if ((z< -14 && x< -29.5)||(z< -14.4&&x> -22)||(z< -16.85&&x>=-29.5&&x<=-22)) return false
    }
    if (x< -16 && z< -21.5) return false
    if (x>13.2&&x<26.8&&z< -30.3+.053*(x-20)**2) return false
    const b=bridgeAt(z)
    const d=abs(x-stream(z))
    if (b && abs(x-stream(b.z))<5.17) {
      if (abs(z-b.z)>b.half-.3) return false
    } else if (d<width(z)+.53) return false
    const fixtures=cells.get(cell(floor(x/4),floor(z/4)))
    return !fixtures?.some(o=>{
      const dx=abs(x-o.x),dz=abs(z-o.z)
      return dx<o.rx&&dz<o.rz&&(!o.circle || dx*dx+dz*dz<o.rx*o.rx)
    })
  }
  function circleAt(x,z) {
    return cells.get(cell(floor(x/4),floor(z/4)))?.find(o=>o.circle&&(x-o.x)**2+(z-o.z)**2<o.rx*o.rx)
  }
  return {spawn:{...spawn},landmarks:landmarks.map(p=>({...p})),walkable,circleAt,ground,
    stream,run,profile,width,crossings,ways,trees,routes}
}

// Fade overlapping masonry as the camera crosses the line of the aqueduct.
// Shadow casters stay intact, so the trail remains in deep shade under it.
function cutAway(group,keep) {
  const clones=new Map()
  group.traverse(o=>{
    if (!o.isMesh || !o.material?.isMeshLambertMaterial) return
    const original=o.material
    if (!clones.has(original)) {
      const mat=keep(original.clone())
      mat.onBeforeCompile=s=>{
        original.onBeforeCompile(s)
        s.fragmentShader=s.fragmentShader.replace('#include <clipping_planes_fragment>',`
          #include <clipping_planes_fragment>
          float cover=smoothstep(-10.2,-6.,rhPlayer.z);
          float cut=1.-smoothstep(7.,15.,abs(rhWorld.x-rhPlayer.x));
          float dither=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
          if (dither<(1.-cover)*cut) discard;
        `)
      }
      clones.set(original,mat)
    }
    o.material=clones.get(original)
  })
}

export function createAlder(ctx) {
  const {THREE:T,renderer,modules}=ctx
  const terrain=createAlderTerrain()
  const module=id=>modules['haven/alder'+id+'.js']
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.24,185)
  const world=new T.Group()
  world.name='Alder Run'
  scene.add(world)
  scene.background=new T.Color('#aec5af')
  scene.fog=new T.Fog('#aec5af',25.5,60)
  const resources=new Set(),keep=item=>(resources.add(item),item)
  const uniforms={daylight:{value:1},clock:{value:0},player:{value:new T.Vector3()},scale:{value:1500},rain:{value:0}}
  const {daylight,clock,player,scale,rain}=uniforms
  const kit=modules['haven/dunlinKit.js'].createDunlinKit(T,world,keep,{...uniforms,dynamicPitch:true})
  const pass={...ctx,world,keep,uniforms,scene,camera}
  const sun=new T.DirectionalLight('#ffdb9c',3.24)
  const fill=new T.HemisphereLight('#cdefec','#ba889d',1.66)
  world.add(sun,sun.target,fill)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-22,right:22,bottom:-22,top:22,near:.5,far:90})
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.normalBias=.02
  sun.shadow.bias=-.0001
  sun.shadow.radius=1.5
  const build=id=>module(id)['build'+id](kit,terrain,pass)
  const updates=[]
  for (const id of ['Earth','Run','Vey','Seam','Kilns','Trees','Understory','Rays']) updates.push(build(id))
  const arch=kit.island('The high channel',()=>updates.push(build('Aqueduct')))
  cutAway(arch,keep)
  for (const item of ways) {
    const {x,z,text}=item
    kit.frame(x,ground(x,z),z,0,1.1,()=>modules['haven/dunlinProps.js'].prop(kit,{type:'sign',text}))
  }
  kit.finish()
  const weather=modules['haven/dunlinWeather.js'].createDunlinWeather(ctx,world,keep,{
    ...uniforms,ground,plants:trees,houses:[],props:[]})
  const dims=new T.Vector2(1440,900)
  const night=new T.Color('#28365e'),noon=new T.Color('#8cae99'),mist=new T.Color('#728394')
  const moon=new T.Color('#708bd8'),honey=new T.Color('#ffdd9d')
  function update(dt,t,view={}) {
    const x=view.x??spawn.x,z=view.z??spawn.z,y=ground(x,z)
    daylight.value=clamp(view.daylight??.95)
    rain.value=clamp(view.rain??0)
    if (!view.reduceMotion) clock.value+=min(.1,dt)
    player.value.set(x,y,z)
    if(renderer?.getDrawingBufferSize) renderer.getDrawingBufferSize(dims)
    camera.aspect=max(1,dims.x)/max(1,dims.y)
    camera.zoom=min(1,max(.65,camera.aspect/1.2))
    const crest=band(-19,-28,z)*band(12,18,x)*band(29,22,x)
    const channel=band(8,0,z)*band(-7,-1,z)*band(15,7,abs(x))
    const pitch=view.reduceMotion?.493:.704-.3*crest-.12*channel
    camera.position.set(x,y+23.8*sin(pitch),z+23.8*cos(pitch))
    camera.rotation.x=-pitch+(view.reduceMotion?.12:.076+.09*channel+.064*crest)
    view.frameCamera?.(camera)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    scale.value=camera.projectionMatrix.elements[5]*dims.y
    sun.target.position.set(x,y,z-1)
    sun.position.set(x-17,y+24,z-14)
    sun.color.lerpColors(moon,honey,daylight.value)
    sun.intensity=(.39+daylight.value*3.28)*(1-rain.value*.7)
    fill.intensity=.61+1.06*daylight.value
    scene.fog.color.lerpColors(night,noon,daylight.value).lerp(mist,rain.value*daylight.value*.68)
    scene.fog.far=57+crest*41-rain.value*10
    scene.background.copy(scene.fog.color)
    kit.update()
    if (weather) weather(dt,t,{...view,daylight:daylight.value})
    const weatherView={...view,crest}
    for (const render of updates) if (typeof render==='function') render(clock.value,weatherView)
  }
  function dispose() {
    sun.shadow.dispose()
    scene.remove(world)
    world.clear()
    for (const r of resources) r.dispose()
    resources.clear()
  }
  update(0,0)
  return {scene,camera,update,dispose,...terrain}
}
