// Latch harbour. Bake lengths to the actual footings once so a moving
// foam line can hug every mooring without tracing every pier per pixel.
const {min,max,floor,ceil,hypot,abs,sin,cos}=Math
const schools=[[-8,-8.7],[6.5,-7.14],[-24,-11.1]]
function shoals(T,terrain,keep) {
  const unit=16,w=80*unit,h=64*unit
  const bytes=new Uint8Array(w*h*4)
  // R = waterline distance. G = submerged shelf. B = contact shadow.
  // A = distance to the skiff's hull.
  function paint(x,z,width,depth,r,solid=false,boat=false) {
    const halfX=width/2,halfZ=depth/2
    const reach=boat?3:solid?2:5.2
    const left=max(0,floor(w/2+unit*(x-halfX-r-reach)))
    const right=min(w,ceil(w/2+unit*(x+halfX+r+reach)))
    const top=max(0,floor(h/2+unit*(z-halfZ-r-reach)))
    const bottom=min(h,ceil(h/2+unit*(z+halfZ+r+reach)))
    for(let v=top;v<bottom;v++){
      const dy=abs((v+.5-h*.5)/unit-z)
      for(let u=left;u<right;u++){
        const dx=abs((u+.5-w*.5)/unit-x),i=(v*w+u)*4
        const d=boat?hypot(dx,dy*r/halfZ)-r:hypot(max(0,dx-halfX),max(0,dy-halfZ))-r
        if(d>=reach)continue
        if(boat){
          bytes[i+3]=min(255,255-d*85)
        }else if(solid){
          bytes[i]=max(bytes[i],min(255,255-128*d))
        }else{
          // A soft falloff follows the underside of each landing.
          bytes[i+1]=max(bytes[i+1],255*(1-d/reach))
          bytes[i+2]=max(bytes[i+2],255-d*165)
        }
      }
    }
  }
  for(const d of [...terrain.houses,...terrain.decks]) {
    paint(d.x,d.z,d.w,d.d,0)
    if(d.kind==='stone')paint(d.x,d.z,d.w,d.d,0,true)
  }
  for(const post of terrain.piers){
    if(post.arch)paint(post.x,post.z,abs(post.x)>10?1.56:1.93,2.23,0,true)
    else paint(post.x,post.z,0,0,post.r+.03,true)
  }
  for(const house of terrain.houses)for(const u of [-1,1])for(const v of [-1,1]){
    paint(house.x+u*(house.w*.5-.35),house.z+v*(house.d*.5-.24),0,0,.20,true)
  }
  paint(-19.8,-10.7,0,6.16,1.205,true,true)
  const tex=keep(new T.DataTexture(bytes,w,h))
  tex.magFilter=tex.minFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
}

// RGB carry three independent layers of currents. Sample the spare
// channel at world scale for breakers over the outer reefs.
function seaGrain(T,keep,reefs) {
  let n=54837
  const raw=Uint8Array.from({length:128*128*4},()=>((n=Math.imul(n,1664525)+1013904223>>>0)>>>24))
  for(let v=0;v<128;v++)for(let u=0;u<128;u++){
    let shelf=0
    for(const [x,z,r] of reefs){
      const d=hypot(u-63.5-x,v-91.5-z)-r
      shelf=max(shelf,min(1,1-d*.194))
    }
    raw[4*(v*128+u)+3]=shelf*255
  }
  const tex=keep(new T.DataTexture(raw,128,128))
  tex.magFilter=tex.minFilter=T.LinearFilter
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.needsUpdate=true
  return tex
}

// The ferryman calls them copper needles. Read each row from tail to nose.
// The tail and the pair of white flank scales are one or two pixels wide.
const needle=[
  'ki......................',
  '.ki.........k...........',
  '..ka.....kkggiki........',
  '...ka..ikgaaaawwkkk.....',
  '....iikgabbbaaaacccik...',
  '.....kacccbaaaaacaawwkk.',
  '....iikgggccbbbbbbbkbckk',
  '...ka..ikkkgggggccgagik.',
  '..ka.......kkikikkikk...',
  '.ki.........gi..........',
  'ki......................'
]
function copperNeedle(T,keep) {
  const w=needle[0].length,h=needle.length
  const bytes=new Uint8Array(w*h*4)
  const pal={k:0x102336,i:0x25465d,g:0x678c83,a:0xe6914a,b:0xa14934,c:0xffc974,w:0xfff4b1}
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const rgb=pal[needle[j][i]]
    if(rgb)bytes.set([rgb>>>16,rgb>>>8&255,rgb&255,255],4*(w*j+i))
  }
  const tex=keep(new T.DataTexture(bytes,w,h))
  tex.needsUpdate=true
  return tex
}

// A small reflected perspective view follows the player. Project each
// world-space ripple through the last capture's own matrix between updates.
// That keeps the foot of a post fixed during camera travel at high FPS.
function tideMirror({THREE:T,scene,camera,renderer,keep},water,u) {
  if(!renderer?.setRenderTarget||!camera?.isPerspectiveCamera)return ()=>{}
  const plate=keep(new T.WebGLRenderTarget(768,432,{
    colorSpace:T.SRGBColorSpace,generateMipmaps:false
  }))
  const lens=new T.PerspectiveCamera(),target=new T.Vector3()
  const up=new T.Vector3(0,1,0),floorPlane=new T.Plane(),edge=new T.Vector4(),corner=new T.Vector4()
  const prev=new T.Vector3(Infinity,0,0),black=new T.Color(),hidden=[]
  let then=-Infinity,oldY=Infinity,oldDay=Infinity,oldRain=0,zoom=0
  function lost(){u.ready.value=0}
  renderer.domElement?.addEventListener('webglcontextlost',lost)
  keep({dispose(){renderer.domElement?.removeEventListener('webglcontextlost',lost)}})
  function filter(o){
    if(!o.visible)return
    if(o.userData.skipMirror||o.isSprite||o.isPoints||o.material?.transparent){
      hidden.push(o)
      o.visible=false
    }else for(const child of o.children)filter(child)
  }
  u.mirror.value=plate.texture
  return function capture(time) {
    if(renderer.getContext?.().isContextLost?.()||renderer.xr?.isPresenting)return
    const y=water.position.y,day=u.daylight.value,rain=u.rain.value
    const P=camera.projectionMatrix
    const position=camera.position
    const d=prev.distanceToSquared(position),elapsed=time-then
    const still=d<.0001
    if(u.ready.value&&elapsed>=0&&elapsed<(still?.15:1/24)&&d<.18&&
       abs(oldY-y)<.045&&abs(oldDay-day)<.025&&abs(oldRain-rain)<.045&&
       lens.aspect===camera.aspect&&zoom===camera.zoom)return
    then=time
    prev.copy(position)
    oldY=y;oldDay=day;oldRain=rain;zoom=camera.zoom
    lens.position.set(position.x,2*y-position.y,position.z)
    camera.getWorldDirection(target)
    target.y=-target.y
    lens.lookAt(target.add(lens.position))
    lens.aspect=camera.aspect
    lens.near=camera.near
    lens.far=camera.far
    lens.updateMatrixWorld()
    // A horizontal oblique near plane cuts away the submerged underside
    // of the jetty. This is the projection-space clipping method of Lengyel.
    const projection=lens.projectionMatrix.copy(P),m=projection.elements
    m[0]*=.93;m[5]*=.93
    floorPlane.set(up,-y+.015).applyMatrix4(lens.matrixWorldInverse)
    const {normal,constant}=floorPlane
    edge.set(normal.x,normal.y,normal.z,constant)
    const inverse=lens.projectionMatrixInverse.copy(projection).invert()
    corner.set(Math.sign(edge.x),Math.sign(edge.y),1,1).applyMatrix4(inverse)
    edge.multiplyScalar(2/edge.dot(corner))
    m[2]=edge.x;m[6]=edge.y;m[10]=edge.z+1;m[14]=edge.w
    inverse.copy(projection).invert()
    u.reflectedVP.value.multiplyMatrices(projection,lens.matrixWorldInverse)

    const old=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel()
    const sky=scene.background,shadows=renderer.shadowMap.enabled
    const alpha=renderer.getClearAlpha()
    renderer.getClearColor(black)
    try {
      filter(scene)
      scene.background=null
      renderer.shadowMap.enabled=false
      renderer.setRenderTarget(plate)
      renderer.setClearColor(0,0)
      renderer.state.buffers.depth.setMask(true)
      if(!renderer.autoClear)renderer.clear()
      renderer.render(scene,lens)
      u.ready.value=1
    }finally{
      renderer.setRenderTarget(old,face,mip)
      renderer.setClearColor(black,alpha)
      renderer.shadowMap.enabled=shadows
      scene.background=sky
      for(const object of hidden)object.visible=true
      hidden.length=0
    }
  }
}

const vertexShader=`
  varying vec3 water;
  uniform mat4 reflectedVP;
  varying vec4 reflection;
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS];
    varying vec3 lightUV;
  #endif
  void main() {
    vec4 p=modelMatrix*vec4(position,1.);
    water=p.xyz;
    reflection=reflectedVP*p;
    gl_Position=projectionMatrix*viewMatrix*p;
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      lightUV=(directionalShadowMatrix[0]*p).xyz;
    #endif
  }
`
const fragmentShader=`
  #include <packing>
  varying vec3 water;
  varying vec4 reflection;
  uniform sampler2D grain,harbour,mirror,fish;
  uniform vec3 seaTint;
  uniform vec4 packet;
  uniform float clock,daylight,rain,tide,glint,ready,knockAge;
  uniform vec4 needles[12];
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    uniform sampler2D directionalShadowMap[NUM_DIR_LIGHT_SHADOWS];
    varying vec3 lightUV;
  #endif

  float shade(){
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0 && !defined(SHADOWMAP_TYPE_VSM)
      vec2 edge=abs(lightUV.xy-.5);
      float fade=smoothstep(.43,.5,max(edge.x,edge.y));
      if(fade>=1.)return 1.;
      float z=lightUV.z-.00018;
      float a=unpackRGBAToDepth(texture2D(directionalShadowMap[0],lightUV.xy+vec2(-.0006,.0002)));
      float b=unpackRGBAToDepth(texture2D(directionalShadowMap[0],lightUV.xy+vec2(.0007,.0006)));
      float c=unpackRGBAToDepth(texture2D(directionalShadowMap[0],lightUV.xy+vec2(.0003,-.0008)));
      return mix((step(z,a)+step(z,b)+step(z,c))/3.,1.,fade);
    #else
      return 1.;
    #endif
  }

  vec3 mottling(vec2 p){return texture2D(grain,p/128.).rgb;}
  float drops(vec2 p){
    vec3 seed=mottling(floor(p)+.5);
    float age=fract(clock*(.65+.43*seed.r)+seed.g);
    float d=length(fract(p)-.28-.44*seed.rb);
    return (1.-smoothstep(.004,.038,abs(d-.24*age)))*(1.-age);
  }

  float pulse(float radius,float age) {
    float edge=radius-.18-3.76*age;
    return (1.-smoothstep(.017,.082,abs(edge)))*smoothstep(0.,.06,age)*(1.-smoothstep(.27,1.21,age));
  }

  float windowGlow(vec2 uv) {
    vec4 light=texture2D(mirror,uv);
    return smoothstep(.37,.86,light.r)*(1.-smoothstep(.055,.44,light.b))*light.a;
  }

  // The packet's bow carries a broken chevron, opening into two thin
  // streaks of white left by the paddle boxes.
  float boatWake(vec2 p,float chop) {
    vec2 d=p-packet.xy;
    vec2 stern=vec2(-dot(d,packet.zw),dot(d,vec2(-packet.w,packet.z)));
    float behind=stern.x+4.1;
    if(behind<0.||behind>20.||abs(stern.y)>7.)return 0.;
    float spread=.74*smoothstep(.0,2.8,behind)+behind*.19;
    float edge=abs(abs(stern.y)-spread+.22*chop);
    float jagged=.65+.35*sin(behind*2.1-clock*3.5+chop);
    float crest=1.-smoothstep(.04,.16+.024*behind,edge);
    return crest*(1.-smoothstep(3.,20.,behind))*jagged;
  }

  // Indexed fish lie a little below the silvery surface film. Flex
  // around a point behind the gills, leaving the nose and eyes steady.
  vec4 shoal(vec2 x){
    for(int i=0;i<12;i++){
      vec4 f=needles[i];
      vec2 d=x-f.xy;
      if(dot(d,d)>.24)continue;
      vec2 uv=vec2(dot(d,f.zw),dot(d,vec2(-f.w,f.z)));
      uv.y+=.068*sin(clock*5.7+float(i)*2.1+uv.x*6.)*max(0.,.23-uv.x);
      uv=vec2(uv.x+.5,uv.y*2.1818+.5);
      if(all(lessThan(abs(uv-.5),vec2(.5))))return texture2D(fish,uv);
    }
    return vec4(0.);
  }

  void main(){
    // Match the 36 pixel actor grid at the pier. Mute small-scale
    // detail as the horizontal water plane turns away from the viewer.
    float pixel=length(fwidth(water.xz));
    float closeup=1.-smoothstep(.055,.31,pixel);
    vec2 p=(floor(water.xz*36.)+.5)/36.;
    vec3 eye=cameraPosition-water;
    float range=length(eye);
    float fresnel=1.-eye.y/range;
    vec4 field=texture2D(harbour,p/vec2(80.,64.)+.5);
    float sun=shade();
    float night=1.-daylight;

    vec3 a=mottling(p*vec2(.53,1.4)+clock*vec2(.047,-.23));
    vec3 b=mottling(p*vec2(1.8,6.5)+clock*vec2(-.21,-.57)+a.xy*.65);
    vec3 c=mottling(p*vec2(4.,12.)+clock*vec2(.11,.85)+b.yz);
    float swell=sin(p.y*4.35+.38*p.x+2.77*a.y-.91*clock);
    float ripple=1.1*(a.x-.5)+.36*swell+1.13*(b.z-.5)+.69*(c.y-.5)*closeup;
    float shower=rain>.001?drops(p*1.28)+drops(p.yx*1.94+5.3):0.;

    // Underwater chalk terraces and moving nets of light. The shallows
    // are greener on the falling tide, with the outlying channels blue.
    float bank=field.g*.74+.3*a.g+.11*b.r+.22*(1.-tide);
    float shoalDepth=smoothstep(.19,1.27,bank);
    float far=smoothstep(23.,67.,range);
    vec3 deep=mix(vec3(.035,.205,.316),vec3(.10,.32,.49),far);
    vec3 glass=mix(deep,vec3(.20,.686,.62),shoalDepth);
    float caustic=abs(sin(4.91*p.x+2.41*p.y+3.21*a.r+clock*.31)
                     +.83*sin(5.29*p.y-1.27*p.x+1.97*a.b-clock*.37)+.55*b.g);
    float line=1.-smoothstep(.03,.21,caustic);
    glass+=vec3(.18,.20,.11)*line*shoalDepth*closeup*(.42+.67*a.g);
    glass+=vec3(.082,.113,.10)*ripple;
    if(p.y> -16. && p.y<14. && closeup>.2){
      vec4 school=shoal(p+.073*(a.xy-.5)+.03*(b.rb-.5));
      glass=mix(glass,school.rgb,school.a*(.86-.21*tide)*closeup);
    }
    glass*=mix(vec3(.34,.39,.56),vec3(1.),daylight);
    glass*=mix(vec3(.56,.63,.76),vec3(1.),sun);
    glass*=1.-.49*field.b;

    // Reflect the actual pilings, roof silhouettes, crests and windows.
    // Long ripples displace an image more along the direction of the wave.
    vec2 uv=.5+.5*reflection.xy/max(.01,reflection.w);
    float turbulence=.59+.45*rain+.27*fresnel;
    vec2 offset=vec2(.005*(b.y+a.z-1.),.022*ripple+.0025*shower)*turbulence;
    vec4 cut=texture2D(mirror,uv+offset);
    float rim=max(abs(uv.x-.5),abs(uv.y-.5));
    float reflected=cut.a*ready*(1.-smoothstep(.475,.5,rim));
    vec3 face=sRGBTransferOETF(vec4(cut.rgb/max(.06,cut.a),1.)).rgb;
    vec3 horizon=sRGBTransferOETF(vec4(seaTint,1.)).rgb;
    vec3 air=mix(vec3(.085,.22,.39),vec3(.42,.738,.85),daylight);
    vec3 color=mix(glass,air,.075+fresnel*.22+.05*ripple);
    color=mix(color,face*vec3(.77,.85,.93),reflected*(.43+.31*fresnel+.056*ripple));
    if(daylight<.9&&ready>.5){
      vec2 wick=uv+offset;
      vec2 spread=vec2(.0013*ripple,.012+.009*b.g);
      float lamps=windowGlow(wick);
      float halo=windowGlow(wick-spread)+windowGlow(wick+spread);
      color+=vec3(.82,.38,.098)*(lamps+.39*halo)*(.9-daylight)*(.74+.34*ripple);
    }

    // Match the sky disc, interrupted by the bridge and the fishing huts.
    // Keep the old message beneath the arch legible even against the path.
    float letter=1.-smoothstep(1.8,4.3,length((p-vec2(0.,-12.25))*vec2(.62,1.)));
    float dx=p.x-(cameraPosition.x-.19*eye.z)+.65*(a.r-.5)+.18*ripple;
    float delta=dx/(1.+.043*max(0.,eye.z-14.));
    float aura=exp(-.082*delta*delta),core=exp(-.74*delta*delta);
    float glimmer=glint*(1.-.74*letter)*(1.-.83*rain)*(1.-.89*reflected);
    float path=glimmer*mix(.29,1.,sun)*smoothstep(8.,23.,eye.z);
    vec3 gold=mix(vec3(.23,.45,.8),vec3(1.,.44,.11),daylight);
    vec3 white=mix(vec3(.58,.81,1.),vec3(1.,.85,.57),daylight);
    float fragment=smoothstep(.28,.82,ripple);
    float flash=smoothstep(.77,1.18,ripple);
    color+=gold*path*(aura*(.27+.14*ripple)+core*.26);
    color+=white*path*(core*.71*fragment+.29*aura*flash);
    color+=white*glimmer*sun*.39*flash*closeup;
    color=mix(color,horizon,far*.67);
    color+=gold*path*far*core*.24;

    float shore=(1.-field.r)*1.992;
    float hull=(1.-field.a)*3.;
    float distanceToPier=min(shore,hull);
    float lip=.062+.15*b.y+.05*swell+.031*c.y;
    float lace=1.-smoothstep(.008,.073,abs(distanceToPier-lip));
    float foam=1.-smoothstep(.01,.049,abs(distanceToPier-lip*1.86-.1-.075*a.z));
    float wake=(1.-smoothstep(.15,2.85,hull))*smoothstep(.69,.995,sin(8.7*hull-2.17*clock+1.8*b.y));
    color*=1.-.49*(1.-smoothstep(.01,.41,distanceToPier));
    vec3 salt=mix(vec3(.23,.4,.51),vec3(.71,.89,.78),daylight)*(.64+.36*sun);
    color+=salt*(lace+.49*foam+.46*wake)*(.17+.57*c.r)*closeup;
    // The copper nails knock twice, then once. A wave on the sea
    // expands from the same timber with each impact.
    if(knockAge<2.14){
      float radius=length(p-vec2(8.69,-11.36))+.06*ripple;
      float ring=pulse(radius,knockAge)+pulse(radius,knockAge-.22)+pulse(radius,knockAge-.92);
      color+=mix(salt,white,.39)*ring*(.41+.16*b.r)*glint;
    }
    if(p.y< -22. && abs(p.x)<61.){
      float reef=texture2D(grain,(p+vec2(64.,92.))/128.).a;
      float surge=reef+.19*(a.r-.5)+.07*swell;
      float froth=1.-smoothstep(.014,.08,abs(surge-.74-.06*b.r));
      float rocks=smoothstep(.15,.91,surge);
      color+=salt*boatWake(p,ripple)*(.31+.38*b.x);
      color+=salt*(.16+.21*b.g)*froth+vec3(.028,.155,.131)*rocks*(.55+.45*daylight);
    }
    if(rain>.001){
      color=mix(color,horizon*.69,rain*.27);
      color+=salt*shower*rain*closeup*.42;
    }
    // Retain enough value in the far sheet to meet the sky at the waterline.
    color=mix(color,horizon,smoothstep(59.,90.,range));
    gl_FragColor=vec4(color,1.);
  }
`

export function buildSea(k,terrain,pass) {
  const {THREE:T,keep,world,uniforms}=pass
  const noise=seaGrain(T,keep,pass.reefs??[])
  const needles=Array.from({length:12},()=>new T.Vector4())
  const u={
    ...T.UniformsUtils.clone(T.UniformsLib.lights),
    daylight:uniforms.daylight,rain:uniforms.rain,tide:uniforms.tide,clock:{value:0},
    seaTint:{value:pass.scene.fog?.color??new T.Color('#acd7cc')},packet:{value:new T.Vector4(-300,0,1,0)},
    glint:{value:1},ready:{value:0},knockAge:{value:3},mirror:{value:null},reflectedVP:{value:new T.Matrix4()},
    grain:{value:noise},harbour:{value:shoals(T,terrain,keep)},fish:{value:copperNeedle(T,keep)},
    needles:{value:needles}
  }
  const plane=keep(new T.PlaneGeometry(200,160).rotateX(-Math.PI*.5))
  const mat=keep(new T.ShaderMaterial({
    name:'Latch · tide glass',vertexShader,fragmentShader,lights:true,uniforms:u
  }))
  const water=new T.Mesh(plane,mat)
  water.name='The sea below Latch'
  water.receiveShadow=true
  water.position.z=-20
  water.userData.skipMirror=true
  world.add(water)
  const capture=tideMirror(pass,water,u)
  const boat=world.getObjectByName('Latch · morning packet')
  let previous=0
  return function update(clock,view={}) {
    // The tide is shared. The smaller local movements can stop independently.
    if(!view.reduceMotion)u.clock.value+=min(.1,max(0,clock-previous))
    previous=clock
    const time=u.clock.value
    const tide=u.tide.value
    u.glint.value=(view.reduceFlashes?.17:1)*(.28+.72*(view.backgroundActivity??1))
    u.knockAge.value=view.reduceMotion||!Number.isFinite(view.knockAge)?3:view.knockAge
    water.position.y=-.7+.6*tide
    if(boat)u.packet.value.set(boat.position.x,boat.position.z,cos(boat.rotation.y),-sin(boat.rotation.y))
    for(let i=0;i<needles.length;i++){
      const school=floor(i/4),phase=time*.34-.23*(i%4)+2.2*school
      const w=2.66+.29*cos(i*3.64),d=1.95+.52*sin(i*2.52)
      const x=schools[school][0]+w*cos(phase),z=schools[school][1]+d*sin(phase)
      const dx=-w*sin(phase),dz=d*cos(phase),scale=1/((.58+.16*cos(i*1.27))*hypot(dx,dz))
      needles[i].set(x,z,dx*scale,dz*scale)
    }
    if(view.snap)u.ready.value=0
    // Other players can still cross the pier when local waves are frozen.
    capture(uniforms.reflectClock.value)
  }
}
