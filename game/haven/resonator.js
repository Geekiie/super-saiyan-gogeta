// The sounding vault. The geometry and presence validator share the eight
// mitres of the hearing floor, inset by the radius of a keeper's body.
const {max,min,abs,sin,cos,PI}=Math
const floorZ=1.3,half=3.6,diagonal=5.18
const throat=1.27
const sat=n=>min(1,max(0,n))
export function createResonatorTerrain() {
  return {id:'resonator',name:'The sounding vault',
    spawn:{x:0,z:3.5,yaw:PI},ground:()=>0,
    walkable(x,z) {
      if (!Number.isFinite(x)||!Number.isFinite(z)) return false
      const a=abs(x),b=abs(z-floorZ)
      if (a<=throat-.32 && z>=floorZ && z<=6.36) return true
      return max(a,b)<=half-.32 && a+b<=diagonal-.32*Math.SQRT2
    },
    landmarks:[{id:'exit',name:'Wick End',x:0,z:6},
      {id:'bells',name:'The sounding bench',x:0,z:-1.35}]
  }
}

const railX=1.46,railZ=-4.25,waterY=-.36

// A locked horizontal camera lets the four sounds keep the same position
// throughout a phrase. Free movement resumes on the hearing floor.
export function createResonator(ctx) {
  const {renderer,THREE:T,modules}=ctx
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.2,70)
  const stage=new T.Group()
  stage.name='Wick End · The sounding vault'
  scene.add(stage)
  scene.background=new T.Color('#121527')
  const terrain=createResonatorTerrain(),resources=new Set(),dims=new T.Vector2(1440,900)
  const keep=item=>(resources.add(item),item)
  const uniforms={singing:{value:new T.Vector4(0,0,0,0)},clock:{value:0},daylight:{value:.51},player:{value:new T.Vector3(100,0,100)},scale:{value:1}}
  const kit=modules['haven/dunlinKit.js'].createDunlinKit(T,stage,keep,uniforms)
  const {shells,drum}=modules['haven/resonanceArt.js'].drawVault(kit,floorZ,railX,railZ,keep)
  const sky=new T.HemisphereLight('#b1e7ff','#4f677c',1.43)
  const sun=new T.DirectionalLight('#b9ffed',2.27)
  sun.position.set(-5.11,9,-10.14)
  sun.target.position.set(.08,0,1.46)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-9,right:9,bottom:-10,top:10,near:.24,far:38})
  sun.shadow.mapSize.set(1536,1536)
  sun.shadow.normalBias=.012
  sun.shadow.bias=-.00014
  const gap=new T.PointLight('#32ffe7',77,9,1.68)
  gap.position.set(-3.57,1.4,-6.38)
  const gleam=new T.PointLight('#ffb461',19,8,1.46)
  gleam.position.set(railX,2.9,-1.5)
  scene.add(sun,sun.target,sky,gap,gleam)
  const drifts=silt(T,stage,uniforms,keep,kit)
  const reflect=pool(T,scene,camera,renderer,uniforms,keep)
  let blend=0,turn=1,startAngle=0,answered=false
  const decay=[0,0,0,0],lastLight=[0,0,0,0]
  function update(dt,t,view={}) {
    const x=view.x??terrain.spawn.x,z=view.z??terrain.spawn.z
    const frame=max(0,min(dt,.1)),on=!!view.resonance
    if (!view.reduceMotion)uniforms.clock.value+=frame
    blend=view.reduceMotion?Number(on):sat(blend+frame*(on?1.5:-1.9))
    const fade=blend*blend*(3-2*blend)
    const mix=(a,b)=>a+(b-a)*fade
    const day=uniforms.daylight.value=.29+.44*sat(view.daylight??1)
    sky.intensity=1.05+.28*day
    sun.intensity=1.09+1.76*day
    const success=!!view.resonance?.success
    if(success && !answered) {
      startAngle=drum.rotation.z
      turn=0
    }
    answered=success
    if(turn<1) {
      turn=view.reduceMotion?1:sat(turn+frame*.78)
      drum.rotation.z=startAngle-PI*.5*turn*turn*(3-2*turn)
    }
    for(let i=0;i<4;i++) {
      const bell=shells[i]
      const n=view.resonance?.lights?.[i]
      const light=Number.isFinite(n)?sat(n):0
      const previous=decay[i]
      if(!on)decay[i]=0
      else if(light-lastLight[i]>.25)decay[i]=1
      else decay[i]=max(0,previous-frame*1.55)
      lastLight[i]=light
      const swing=decay[i]
      // The swing travels mostly along the channel. Limit the sideways
      // excursion so even the two largest skirts can never meet.
      const arc=view.reduceMotion?0:swing*sin(12*(1-swing))
      bell.rotation.x=-.36*arc
      bell.rotation.z=.043*arc
      const value=light+(success ? .27 : 0)
      uniforms.singing.value.setComponent(i,value*(view.reduceFlashes ? .25 : 1))
      for(const child of bell.children)child.material.emissiveIntensity=(view.reduceFlashes ? .24 : .62)*value*
        (child.material.map ? .04 : 1)
    }
    renderer?.getDrawingBufferSize?.(dims)
    camera.aspect=max(1,dims.x)/max(1,dims.y)
    const pitch=mix(.525,.485),distance=mix(20.68,16.38)
    const tracking=min(.83,max(.25,1.36-camera.aspect*.65))
    const focus=-.2+1.09*sat((.67-camera.aspect)/.28)
    camera.position.set(mix(x*tracking,focus),mix(1.04,1.48)+distance*sin(pitch),mix(z*.5,-.7)+distance*cos(pitch))
    camera.rotation.x=-pitch
    camera.zoom=min(1,max(.51,camera.aspect/1.23))
    view.frameCamera?.(camera)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    uniforms.scale.value=camera.projectionMatrix.elements[5]*dims.y
    kit.update()
    drifts(view)
    reflect(view)
  }
  function dispose() {
    sun.shadow.dispose()
    scene.clear()
    stage.clear()
    for(const resource of resources)resource.dispose()
    resources.clear()
  }
  update(0,0)
  return {scene,camera,...terrain,update,dispose}
}

// Obliquely clip the near plane of the reflected camera to the pool.
// No change to the main camera, global clipping planes or materials.
// The little portrait of the vault can be reused as the sky and water
// change, and refreshed when a keeper moves or one of the bells swings.
export function pool(T,scene,camera,renderer,uniforms,keep,{height=waterY,plan}={}) {
  const decks=plan?.map(d=>new T.Vector4((d.x0+d.x1)/2,(d.z0+d.z1)/2,(d.x1-d.x0)/2,(d.z1-d.z0)/2))
  const mirror=new T.PerspectiveCamera(),matrix=new T.Matrix4()
  const plane=new T.Plane(),normal=new T.Vector3(0,1,0)
  const p=new T.Vector4(),q=new T.Vector4(),saved=new T.Matrix4()
  const map=keep(new T.WebGLRenderTarget(672,384,{colorSpace:T.SRGBColorSpace}))
  const mat=keep(new T.ShaderMaterial({
    defines:plan?{CISTERN:plan.length}:{},
    uniforms:{...uniforms,reflection:{value:map.texture},mirror:{value:matrix},
      bellLine:{value:new T.Vector2(railX,railZ)},decks:{value:decks}},
    vertexShader:`
      varying vec3 ground;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        ground=world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      varying vec3 ground;
      uniform float clock,daylight;
      uniform vec2 bellLine;
      #ifdef CISTERN
        uniform vec4 decks[CISTERN];
      #endif
      uniform vec4 singing;
      uniform sampler2D reflection;
      uniform mat4 mirror;
      float sq(float n){return n*n;}
      void main(){
        vec2 st=(floor(ground.xz*42.)+.5)/42.;
        float x=st.x,z=st.y,t=clock;
        // Three interacting wave fronts and small rings at the piers.
        float ripple=sin(23.*z-1.49*t+2.*sin(x*4.75+1.4*t))+
          .42*sin(11.8*x+40.*z-2.1*t)+.43*sin(9.3*x-z*9.3+.93*t);
        float wave=.57*sin(z*8.1+x*2.3+.53*t+cos(z*1.6-.73*t))+.19*ripple;
        float glow=0.,foam=0.,ring=0.;
        vec2 d=st-bellLine;
        for(int i=0;i<4;i++){
          float dist=length(d-vec2((float(i)-1.5)*1.43,0.));
          float rim=smoothstep(.72,.99,sin(26.*dist-7.8*t));
          glow+=singing[i]*exp(-1.8*dist)*(.85+2.*rim);
          ring+=rim*singing[i]*exp(-1.4*dist);
        }
        #ifdef CISTERN
        float shore=80.,post=80.;
        for(int i=0;i<CISTERN;i++){
          vec2 edge=abs(st-decks[i].xy)-decks[i].zw;
          shore=min(shore,max(edge.x,edge.y));
        }
        #else
        float post=length(vec2(abs(d.x)-3.09,d.y));
        float chop=sin((post+t*.23+wave*.03)*28.);
        foam+=smoothstep(.85,.99,chop)*(1.-smoothstep(.4,1.1,post));
        vec2 a=abs(st-vec2(0.,1.3));
        float shore=max(max(a.x,a.y)-3.74,(a.x+a.y-5.4)*.707);
        if(z>4.8)shore=min(shore,abs(x)-1.31);
        #endif
        foam+=smoothstep(.035,.13,shore)*(1.-smoothstep(.14,.18,shore+.036*ripple));
        vec4 coord=mirror*vec4(st.x,ground.y,st.y,1.);
        vec2 uv=.5+.5*coord.xy/coord.w;
        vec2 jitter=vec2(.005*wave,.0087*ripple+.007*wave+.014*ring);
        vec3 hull=texture2D(reflection,clamp(uv+jitter,.001,.999)).rgb;
        #ifdef CISTERN
        float path=pow(.5+.5*cos(.58*x-.23*z+.21*ripple),12.)*.58;
        float wet=1.-smoothstep(0.,6.,shore);
        #else
        float path=exp(-sq(.73*(x+3.54-.17*z+.18*ripple))-.022*sq(z+3.));
        float wet=exp(-sq(.27*(x+.38))-.19*sq(z+3.29));
        #endif
        float current=sin(14.*x+3.*z+wave*1.4)+cos(9.*z+4.*x-t*.52);
        float caustic=smoothstep(1.52,2.,current);
        float lick=sin(z*76.8+4.*sin(x*4.2+t*.92)+t);
        float glint=smoothstep(.83,.98,lick)*smoothstep(.14,.86,wave);
        vec3 color=mix(vec3(.006,.023,.056),vec3(.024,.165,.202),wet+.06*wave);
        color+=vec3(.013,.096,.073)*caustic;
        color=mix(color,hull,clamp(.42+.13*wave,.24,.64));
        color+=path*vec3(.09,.64,.54)*(.36+.16*ripple+.54*glint);
        color+=vec3(.7,.97,.88)*glint*(.11+.57*path+.42*wet);
        color+=vec3(.79,.37,.063)*glow;
        color+=vec3(.17,.36,.42)*foam*(.51+.27*wave);
        #ifdef CISTERN
        color*=mix(.26,1.,smoothstep(-.15,.67,shore))*(.82+.45*daylight);
        #else
        color*=smoothstep(-.48,.36,min(shore,post-.37))*(.65+.43*daylight);
        #endif
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`
  }))
  const water=new T.Mesh(keep(new T.PlaneGeometry(plan?83:39,plan?94:52)),mat)
  water.rotation.x=-PI/2
  water.position.y=height
  scene.add(water)
  let last=-1
  return view=>{
    if(!renderer?.setRenderTarget)return
    const t=uniforms.reflectClock?.value??uniforms.clock.value
    const moving=!saved.equals(camera.projectionMatrix)||mirror.position.x!==camera.position.x||
      mirror.position.y!==2*height-camera.position.y||mirror.position.z!==camera.position.z
    if(!moving && t-last<(view.resonance ? .095 : .35))return
    last=t
    saved.copy(camera.projectionMatrix)
    mirror.position.set(camera.position.x,2*height-camera.position.y,camera.position.z)
    mirror.rotation.x=-camera.rotation.x
    mirror.updateMatrixWorld()
    mirror.projectionMatrix.copy(saved)
    plane.set(normal,-height+.016).applyMatrix4(mirror.matrixWorldInverse)
    p.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
    q.set(Math.sign(p.x),Math.sign(p.y),1,1).applyMatrix4(camera.projectionMatrixInverse)
    p.multiplyScalar(2/p.dot(q))
    const m=mirror.projectionMatrix.elements
    m[2]=p.x;m[6]=p.y;m[10]=p.z+1;m[14]=p.w
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
    matrix.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
    const old=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel()
    const enabled=renderer.shadowMap.enabled
    try {
      renderer.setRenderTarget(map)
      renderer.shadowMap.enabled=false
      water.visible=false
      renderer.clear()
      renderer.render(scene,mirror)
    }finally{
      renderer.setRenderTarget(old,face,level)
      renderer.shadowMap.enabled=enabled
      water.visible=true
    }
  }
}

// Ribbons follow the stream of light from the broken grille. The water
// depth test clips the bottom of each ray to the pond and stone piers.
function silt(T,stage,uniforms,keep,kit) {
  const positions=[],uv=[],idx=[]
  for(const [x,y,z,r,dx,dz] of [[-3.64,3.42,-6.68,.96,2.16,6.41],
      [-3.22,3.12,-6.32,.46,3.09,6.91],[-4.17,2.82,-6.01,.31,.82,5.11],
      [-4.79,7.39,-1.41,1.62,4.92,4.36],[-4.06,7.89,-1.81,.57,6.16,4.41]]) {
    const n=positions.length/3
    for(const v of [0,1])for(const u of [-1,1]) {
      positions.push(x+v*dx+u*r*(.76+.65*v),y-v*(y+.47),z+v*dz)
      uv.push(u,v)
    }
    idx.push(n,n+2,n+1,n+1,n+2,n+3)
  }
  const geo=keep(new T.BufferGeometry())
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx)
  const mat=keep(new T.ShaderMaterial({
    uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      varying vec2 p;
      void main(){
        p=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform float clock,daylight;
      void main(){
        float x=p.x,s=p.y;
        float band=.44+.26*cos(16.*x+.42*sin(.47*clock))+.22*sin(34.*x-1.15)+.08*sin(x*66.4);
        float rays=(1.-smoothstep(.015,.94,abs(x)))*(.46+band*band);
        float d=pow(1.-s,1.35)*(.75+.37*daylight)*smoothstep(0.,.05,s);
        gl_FragColor=vec4(.55,.97,.88,rays*d*.66);
      }`
  }))
  mat.forceSinglePass=true
  const shaft=new T.Mesh(geo,mat)
  shaft.renderOrder=1
  stage.add(shaft)
  const points=[]
  for(let i=0;i<250;i++) {
    const t=kit.rr(0,1)
    points.push(kit.rr(-5.4,1.1)+t*2.1,kit.rr(.12,4.42),-5.63+9*t)
  }
  const dustGeo=keep(new T.BufferGeometry())
  dustGeo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  const dust=keep(new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying float brightness;
      uniform float clock,scale;
      void main(){
        vec3 p=position;
        p.x+=.17*sin(p.y+clock*.69);
        p.y+=.21*cos(p.x*1.4+clock*.62);
        brightness=pow(.5+.5*cos(p.z*.78+p.y*2.+clock*.95),3.);
        vec4 q=modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp(.013*scale/-q.z,1.,3.8);
        gl_Position=projectionMatrix*q;
      }`,
    fragmentShader:`
      varying float brightness;
      void main(){gl_FragColor=vec4(.88,1.,.81,brightness*.61);}`
  }))
  const cloud=new T.Points(dustGeo,dust)
  cloud.renderOrder=2
  stage.add(cloud)
  return view=>{cloud.visible=!(view.reduceMotion||view.reduceFlashes)}
}
