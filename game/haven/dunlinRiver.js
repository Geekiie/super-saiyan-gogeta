// Reflections in Dunlin move with the camera. A single oblique pass at
// town load captures the colour and elevation of the canal frontage.
// Keep the canal texels aligned when the atlas spans the eastern shore.
const atlasWidth=110, atlasLength=85, atlasX=15, atlasZ=-3.5, slope=1.38, height=26

function captureTown(T,renderer,scene,atlas,waterY,material,accents,boats) {
  if (!renderer?.setRenderTarget || !scene.children.some(o=>o.userData.dunlinTown)) return false
  const s=1/Math.hypot(1,slope)
  const w=atlasWidth/2,h=atlasLength*s/2
  const camera=new T.OrthographicCamera(-w,w,h,-h,.01,160)
  camera.position.set(atlasX,waterY-45,atlasZ+45*slope)
  camera.lookAt(atlasX,waterY,atlasZ)
  camera.updateMatrixWorld()
  // Tilt both clipping planes until they lie parallel to the surface.
  // Depth is now height above water. This also cuts away the submerged
  // backs of quays which would otherwise hide their own reflections.
  const m=camera.projectionMatrix.elements
  m[6]=2*s*slope/height
  m[10]=-2*s/height
  m[14]=-1+2*(camera.position.y-waterY+.015)/height
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  const target=renderer.getRenderTarget()
  const face=renderer.getActiveCubeFace?.(),mip=renderer.getActiveMipmapLevel?.()
  const background=scene.background,fog=scene.fog,visible=material.visible
  const shadows=renderer.shadowMap?.enabled
  const hidden=[]
  function hide(o) {
    if (o?.visible) { o.visible=false;hidden.push(o) }
  }
  try {
    material.visible=false
    hide(accents)
    boats.forEach(hide)
    for (const child of scene.children) {
      if (!child.userData.dunlinTown) hide(child)
      else child.traverse(o=>{
        // Fleeting rain streaks, smoke and sparks must not be baked in.
        if (o.isPoints || o.isSprite) hide(o)
      })
    }
    if (renderer.shadowMap) renderer.shadowMap.enabled=false
    scene.background=new T.Color(0xb0dbda)
    scene.fog=null
    renderer.setRenderTarget(atlas)
    renderer.clear()
    renderer.render(scene,camera)
  } finally {
    renderer.setRenderTarget(target,face,mip)
    if (renderer.shadowMap) renderer.shadowMap.enabled=shadows
    scene.fog=fog
    scene.background=background
    material.visible=visible
    for (const child of hidden) child.visible=true
  }
  return true
}

const vertexShader=`
  varying vec3 p;
  #include <fog_pars_vertex>
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS];
    varying vec3 shade;
  #endif
  void main(){
    p=(modelMatrix*vec4(position,1.)).xyz;
    vec4 mvPosition=viewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      shade=(directionalShadowMatrix[0]*vec4(p,1.)).xyz;
    #endif
  }`

const fragmentShader=`
  #include <fog_pars_fragment>
  #include <packing>
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    uniform sampler2D directionalShadowMap[NUM_DIR_LIGHT_SHADOWS];
    varying vec3 shade;
  #endif
  uniform sampler2D frontage, elevation, noiseMap;
  uniform sampler2D upperGate, islands;
  uniform float horizon;
  uniform vec4 bounds;
  uniform float clock, daylight, rain, glint, hasTown, atlasHeight, originX;
  uniform float fight, wakeStrength, wakeAge;
  uniform vec2 paper[3], birds[3];
  uniform vec4 shoal[6];
  varying vec3 p;

  vec2 tide(vec2 uv) { return texture2D(noiseMap,uv/128.).rg; }

  // Sample the same directional shadow as the quay. A small staggered
  // footprint softens leaf shadows while retaining the broken edge.
  float lightOnWater() {
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0 && !defined(SHADOWMAP_TYPE_VSM)
      vec2 edge=abs(shade.xy-.5);
      float fade=smoothstep(.445,.50,max(edge.x,edge.y));
      if (fade>=1.) return 1.;
      float z=shade.z-.00012;
      float a=unpackRGBAToDepth(texture2D(directionalShadowMap[0],shade.xy+vec2(-.00071,.00043)));
      float b=unpackRGBAToDepth(texture2D(directionalShadowMap[0],shade.xy+vec2(.00061,.00050)));
      float c=unpackRGBAToDepth(texture2D(directionalShadowMap[0],shade.xy+vec2(.00007,-.00082)));
      return mix((step(z,a)+step(z,b)+step(z,c))/3.,1.,fade);
    #else
      return 1.;
    #endif
  }

  // A stern shadow and broken bow waves.
  vec2 wake(vec2 d,float size,float phase) {
    float r=length(d/size);
    float shadow=1.-smoothstep(.57,1.13,r);
    float froth=smoothstep(.76,.98,r)*(1.-smoothstep(1.,3.7,r));
    froth*=smoothstep(.46,.93,sin(5.4*r-phase));
    return vec2(shadow,froth);
  }

  float shower(vec2 uv) {
    vec2 cell=floor(uv);
    vec2 seed=tide(cell+.5);
    vec2 tempo=tide(cell.yx+18.5);
    float age=fract(clock*(.48+.51*tempo.y)+tempo.x)*1.68;
    float r=length(fract(uv)-.24-.52*seed);
    return max(0.,1.-age)*(1.-smoothstep(.012,.051,abs(r-.249*age)));
  }

  float lantern(vec2 wave,vec2 pos,float h) {
    vec2 contact=mix(pos,cameraPosition.xz,h/(cameraPosition.y-p.y+h));
    vec2 d=(wave-contact)*vec2(2.71,.79);
    return exp(-dot(d,d));
  }

  // Local coordinates run from tail (-1) to snout (+1). The little
  // shoal sits beneath the caustics, sun path and boat wakes.
  vec3 minnows(vec3 water,vec2 point,float ripple) {
    for (int i=0;i<6;i++) {
      vec4 fish=shoal[i];
      vec2 d=point-fish.xy;
      float along=dot(d,fish.zw);
      if (abs(along)>1.) continue;
      float across=dot(d,vec2(-fish.w,fish.z));
      float sway=sin(clock*6.3+float(i)*1.86+along*2.2);
      across+=sway*.16*max(0.,.38-along);
      float tail=(along<-.56) ? (-.52-along)*.65 : 0.;
      float belly=max(0.,.31-.41*(along-.15)*(along-.15));
      if (abs(across)>max(tail,belly)) continue;
      float silver=smoothstep(-.21,.24,across+.06*sway);
      vec3 tint=mix(vec3(.035,.175,.197),vec3(.62,.84,.72),silver);
      if (abs(along-.61)<.09 && abs(across)<.13) tint=vec3(.02,.09,.16);
      water=mix(water,tint,.65-.13*rain-.14*ripple);
    }
    return water;
  }

  // At floor level a small depth error turns into a large horizontal one.
  // Intersect the reflected sightline with the arches and the toll posts
  // before sampling the oblique painting of the lake-facing masonry.
  vec3 lake(vec2 uv,vec2 a,vec2 b,vec2 c,float wave,float ripple,float pixel) {
    float x=uv.x,z=uv.y;
    vec3 eye=cameraPosition-p;
    vec2 shear=vec2(0.,bounds.w)-eye.xz/max(.1,eye.y);
    float nearField=1.-smoothstep(.08,.45,pixel);
    float platform=smoothstep(9.90,10.05,z)*(1.-smoothstep(9.,9.37,abs(x-43.)));
    float anchorZ=mix(-4.4,10.,platform);
    float archHeight=clamp((z-anchorZ)*eye.y/max(.1,eye.z),0.,17.);
    float postHeight=clamp((z-1.13)*eye.y/max(.1,eye.z),0.,9.);
    float postX=x-eye.x*postHeight/max(.1,eye.y);
    float post=(1.-smoothstep(.45,.65,abs(abs(postX-43.)-5.26)))*smoothstep(.58,1.21,z);
    vec2 shift=vec2(.23*(a.y+b.y-1.),.47*ripple+.13*wave);
    float stone=mix(archHeight,postHeight,post*(1.-platform));
    float toWall=(x-33.)*eye.y/max(.1,eye.x);
    if (eye.x>0. && toWall>0. && toWall<max(stone,.18) && x<37.7)
      stone=min(toWall,6.);
    vec2 at=(uv-vec2(originX,bounds.z)+shear*stone+shift)/bounds.xy+.5;
    float elevationAt=texture2D(elevation,at).r;
    vec3 masonry=pow(texture2D(frontage,at).rgb,vec3(.455));
    float inside=step(.0,at.x)*step(.0,at.y)*step(at.x,1.)*step(at.y,1.);
    float reflected=inside*(1.-step(.999,elevationAt))*hasTown;
    float distant=smoothstep(1.,26.,-z);
    float deep=smoothstep(1.6,11.,-z);
    float night=1.-daylight;
    float light=lightOnWater();
    float sunX=mix(cameraPosition.x,43.,clamp((cameraPosition.z-z)/(cameraPosition.z+110.),0.,1.));
    float delta=x-sunX+.48*(a.x-.5)+.14*wave;
    float aura=exp(-delta*delta*.043);
    float trail=exp(-delta*delta*.33);
    float frost=smoothstep(.72,1.21,ripple);
    vec3 base=mix(vec3(.055,.22,.29),vec3(.12,.47,.53),.62+.21*ripple);
    vec3 farDay=mix(vec3(.52,.38,.49),vec3(1.,.64,.40),.51+.23*ripple);
    vec3 farNight=mix(vec3(.053,.085,.18),vec3(.24,.36,.52),.45+.18*ripple);
    vec3 tone=mix(base*vec3(.24,.36,.58),base,daylight);
    tone=mix(tone,mix(farNight,farDay,daylight),.75*distant+.21*deep);
    tone=mix(tone,masonry*mix(vec3(.41,.51,.70),vec3(.82,.83,.90),daylight),
      reflected*(.59+.16*deep+.09*ripple));
    tone*=mix(vec3(.68,.73,.81),vec3(1.),light);
    vec3 solar=mix(vec3(.14,.34,.56),vec3(.87,.38,.13),daylight);
    vec3 glimmer=mix(vec3(.57,.78,1.),vec3(1.,.84,.52),daylight);
    float shine=(1.-rain*.84)*(1.-.73*reflected)*(.55+.45*light);
    shine*=smoothstep(0.,10.,3.-z)*(.58+.42*nearField);
    float facets=(.49+.31*ripple)*aura+.39*trail;
    tone+=solar*shine*facets*(.86+.14*fight);
    tone+=glimmer*shine*glint*(trail*smoothstep(.22,.75,ripple)
         +(.26+.56*aura)*frost)*nearField;
    float torch=lantern(uv+shift,vec2(34.78,9.86),2.27)
               +lantern(uv+shift,vec2(51.22,9.86),2.27);
    tone+=vec3(.98,.51,.14)*torch*(.69+.35*ripple)*(.34+.66*night);
    float footing=min(length(max(abs(vec2(abs(x-43.)-5.26,z-1.13))-vec2(.53,.61),0.)),
                      length(max(abs(vec2(abs(x-43.)-5.74,z+4.4))-vec2(.865,1.16),0.)));
    float wall=length(max(vec2(x-33.,abs(z+2.)-19.),0.));
    float apron=length(max(abs(uv-vec2(43.,6.))-vec2(9.,4.),0.));
    float shore=min(wall,min(footing,apron));
    float shadow=1.-smoothstep(.0,1.26,shore+.18*(a.y+b.x-1.));
    tone*=mix(vec3(1.),vec3(.57,.62,.74),shadow);
    float foam=1.-smoothstep(.01,.08,abs(shore-.17-.15*a.y-.09*b.y));
    tone+=vec3(.35,.53,.49)*foam*(.11+.49*c.x)*(.41+.59*daylight);
    if (rain>.005) {
      tone=mix(tone,vec3(.085,.135,.25)+daylight*vec3(.21,.26,.28),rain*.32);
      tone+=vec3(.24,.32,.36)*rain*nearField*(shower(uv*1.46)+shower(uv.yx*.8));
    }
    float ring=length(uv-vec2(43.,2.))-wakeAge*6.;
    tone+=glimmer*wakeStrength*exp(-ring*ring*2.6)*(.33+.21*ripple)*glint;
    return tone;
  }

  // Project the mirrored ray onto each ridge's actual drawing. Discard
  // transparent sky and soften the foot of the ridge into the fog.
  vec4 ridge(sampler2D paint,float bank,vec2 shift) {
    float d=bank-cameraPosition.z;
    float scale=d/min(-.01,p.z-cameraPosition.z);
    vec2 q=(p.xy-cameraPosition.xy)*vec2(1.,-1.)*scale;
    q+=vec2(cameraPosition.x-43.,2.*p.y-cameraPosition.y+2.3);
    float w=(18.-bank)*1.78;
    vec2 tex=(q+shift)/vec2(w,w*.135417)+vec2(.5,0.);
    vec4 pigment=texture2D(paint,tex);
    float visible=step(0.,tex.y)*step(tex.y,1.)*smoothstep(1.,5.,q.y);
    visible*=1.-smoothstep(8.,20.,q.y);
    vec3 shade=mix(vec3(.085,.134,.25),vec3(.53,.29,.37),daylight);
    shade+=vec3(.27,.22,.15)*(.58*pigment.r-.37*pigment.g);
    shade+=vec3(.97,.67,.2)*pigment.b*(1.-daylight);
    return vec4(shade,pigment.a*visible);
  }

  vec3 canal(vec2 uv,vec2 a,vec2 b,vec2 c,float wave,float ripple){
    float x=uv.x,z=uv.y,ax=abs(x);
    float shore=min(length(max(vec2(4.2-ax,z-17.),0.)),z+18.);
    float wall=smoothstep(0.,1.1,shore);
    float bridge=min(smoothstep(1.73,3.25,abs(z-5.63)),smoothstep(1.61,3.,abs(z+8.46)));
    float sun=bridge*(.6+.4*wall)*smoothstep(-17.9,-14.9,z)*mix(.26,1.,lightOnWater());
    float sky=smoothstep(13.,23.,z);

    // Reproject the frontage towards this eye. Height is sampled before
    // the shift, with modest clamping near silhouettes to prevent holes.
    vec2 st=(uv-vec2(originX,bounds.z))/bounds.xy+.5;
    vec2 d=vec2(.11*(a.y+b.y-1.),.33*ripple+.11*wave);
    vec3 eye=cameraPosition-p;
    float roof=texture2D(elevation,st).r;
    vec2 shear=vec2(0.,bounds.w)-eye.xz/max(.1,eye.y);
    // The stones, rail gaps and open sky are adjacent in this image.
    // Reproject each bridge as one continuous face so that a sliver of
    // sky between two uprights cannot displace a whole section of rail.
    float span=z<2. ? -8.1 : 7.1;
    float level=z<2. ? 2.75 : 1.2;
    float along=(z-span)/max(.2,eye.z/eye.y);
    float arch=level-.06-level*(1.-sqrt(max(0.,1.-x*x*.0668)));
    float faceHeight=clamp(along,max(.05,arch),level+1.61);
    float onBridge=(1.-smoothstep(2.6,3.78,ax))*smoothstep(span-3.5,span,z)*
                    (1.-smoothstep(level+1.66,level+2.78,along));
    float parallax=mix(min(roof*atlasHeight,4.4)*.76,faceHeight,onBridge);
    vec2 at=st+(d+shear*parallax)/bounds.xy;
    float h=texture2D(elevation,at).r;
    float exists=hasTown*(1.-step(.999,h))*step(0.,at.x)*step(0.,at.y)*step(at.x,1.)*step(at.y,1.);
    vec3 image=pow(texture2D(frontage,at).rgb,vec3(.455));
    float fresnel=1.-normalize(eye).y;
    vec3 air=mix(vec3(.29,.65,.72),vec3(.99,.71,.46),sky*.65+.10);
    vec3 reflected=mix(air,image,exists*(1.-.15*onBridge));

    // Two differently flowing depths of colour and a submerged lattice
    // of caustics, brightest in the greener shallows below the steps.
    float shallow=1.-smoothstep(.32,2.73,shore+.53*a.x+.25*b.y-.35);
    float lattice=abs(sin(x*4.6+z*1.72+2.*a.y+clock*.43)+
                       sin(z*5.17-x*1.7+a.x*2.6-clock*.47)+.53*b.y);
    float caustic=(1.-smoothstep(.025,.135,lattice))*shallow;
    vec3 body=mix(vec3(.05,.22,.32),vec3(.10,.53,.54),.55+.16*ripple+.36*shallow);
    body+=vec3(.16,.19,.09)*shallow*.48;
    if (x<0. && x>-3.97 && z>7. && z<14.) body=minnows(body,uv+.036*(b-.5),ripple);
    body+=vec3(.16,.19,.09)*caustic*.66;
    vec3 color=mix(body,reflected,clamp(.15+fresnel*.54+.053*ripple+.08*exists,.1,.77));
    color*=mix(vec3(.43,.54,.66),vec3(1.),sun);
    color*=mix(.66,1.,wall);
    color+=vec3(.09,.13,.16)*sky;

    float band=x+1.45+.12*(11.-z)+.26*wave;
    float gold=exp(-band*band*.19)*sun*(1.-.62*exists)*mix(.23,1.,daylight);
    float crest=smoothstep(.82,1.17,ripple);
    color+=vec3(.71,.31,.063)*gold*(.37+.26*ripple);
    color+=vec3(.96,.67,.31)*gold*glint*smoothstep(.46,.86,ripple);
    color+=vec3(.43,.47,.39)*sun*glint*crest;

    // Broken waterlines at the walls and narrow rings from the boats.
    float edge=1.-smoothstep(.02,.075,abs(shore-.1-.113*a.y-.07*b.y));
    float line=1.-smoothstep(.012,.043,abs(shore-.27-.21*a.y-.12*b.y));
    vec2 trace=vec2(0.);
    for (int i=0;i<3;i++) {
      vec2 chop=.064*(b-.5);
      trace+=wake((uv-paper[i]+chop)*vec2(1.32,.87),.23,clock*3.5+float(i));
      trace+=wake(uv-birds[i]+chop,i==0?.29:.166,clock*4.+float(i)*1.7);
    }
    trace+=wake((uv-vec2(2.8,.63))*vec2(1.15,.41),.76,clock*1.7)*vec2(1.,.29);
    trace+=wake((uv-vec2(-2.85,-5.7))*vec2(1.15,.41),.67,clock*1.7+2.)*vec2(1.,.29);
    float foam=(edge+.44*line)*(.08+.46*b.x)+trace.y*(.14+.41*c.x);
    color*=1.-.54*min(1.,trace.x);
    color+=vec3(.54,.69,.68)*foam*(.38+.62*bridge);
    if (rain>.005) {
      float drops=shower(uv*1.31)+shower(mat2(1.57,-.91,.91,1.57)*uv+5.3);
      color=mix(color,vec3(.23,.39,.47),rain*.32);
      color+=rain*vec3(.28,.33,.37)*drops;
    }
    color*=mix(vec3(.42,.51,.64),vec3(1.),daylight);
    // Amber window-light and hanging paper lanterns after sunset. Project
    // the lanterns to the surface along the line of sight to their mirror.
    float lamp=exists*smoothstep(.65,.96,image.r)*(1.-smoothstep(.22,.65,image.b));
    vec2 flicker=uv+vec2(.21*ripple,.38*wave);
    float glow=lantern(flicker,vec2(-4.25,12.16),3.37)
              +lantern(flicker,vec2(-4.53,-7.25),4.92)
              +lantern(flicker,vec2(5.83,-12.6),5.2)
              +lantern(flicker,vec2(11.65,15.8),3.37)
              +lantern(flicker,vec2(15.20,15.8),3.37)
              +lantern(flicker,vec2(-4.20,6.99),2.43)
              +lantern(flicker,vec2(4.20,6.99),2.43)
              +lantern(flicker,vec2(-4.20,-8.21),3.98)
              +lantern(flicker,vec2(4.20,-8.21),3.98);
    color+=vec3(.72,.34,.073)*lamp*(1.-daylight);
    color+=vec3(.88,.52,.125)*glow*(.67+.35*ripple)*(1.-.82*daylight);
    return color;
  }

  void main(){
    vec2 uv=(floor(p.xz*36.)+.5)/36.;
    vec2 a=tide(uv*vec2(.76,3.33)+clock*vec2(.10,.54));
    vec2 b=tide(uv*vec2(2.35,9.3)+clock*vec2(-.23,.70));
    vec2 c=tide(uv*vec2(4.5,17.2)-clock*vec2(.09,.82));
    float wave=sin(6.2*uv.y+3.7*a.y+clock*.54);
    float ripple=(a.x-.5)*1.38+(b.x-.5)*1.17+(c.x-.5)*.49+wave*.31;
    float pixel=length(fwidth(p.xz));
    float east=smoothstep(31.25,33.,uv.x);
    vec3 color=vec3(0.);
    if (east<1.) color=canal(uv,a,b,c,wave,ripple);
    if (east>0.) color=mix(color,lake(uv,a,b,c,wave,ripple,pixel),east);
    gl_FragColor=vec4(color,1.);
    #include <fog_fragment>
    if (fight>0. && east>0. && uv.y<0. && horizon>.5) {
      vec2 chop=vec2(.47*(a.y+b.y-1.),ripple*.88);
      vec4 farHill=ridge(upperGate,-71.,chop);
      vec4 nearHill=ridge(islands,-48.,chop*.71);
      float distance=smoothstep(.0,18.,-uv.y);
      float mist=fight*east*distance*(1.-rain*.74);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,farHill.rgb,.25*mist*farHill.a);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,nearHill.rgb,.36*mist*nearHill.a);
      float ray=exp(-.021*(uv.x-43.)*(uv.x-43.));
      float path=ray*smoothstep(16.,38.,-uv.y)*(1.-smoothstep(66.,95.,-uv.y));
      gl_FragColor.rgb+=mix(vec3(.02,.11,.21),vec3(.16,.114,.005),daylight)*
        mist*path*(.84+.43*ripple*glint);
    }
  }`

// A handful of broken pads, dark undersides and ivory water-lilies in one
// static batch. Leave the middle channel clear for the paper boats.
function createLilies(T,keep,random,clock) {
  const {sin,cos,PI}=Math
  const pos=[],ink=[]
  const paint=new T.Color()
  function tri(a,b,c,color) {
    pos.push(...a,...b,...c)
    paint.set(color)
    for (let i=0;i<3;i++) ink.push(paint.r,paint.g,paint.b)
  }
  for (const [cx,cz,count] of [
    [-3.3,-15,16],[3.28,-14,11],[3.14,-6.1,16],[-3.05,-1.3,11],
    [3.11,8.33,12],[3.16,14.9,14],[-3.11,13.13,13],
    [6.3,17.6,19],[-13,17.52,15],[19.1,17.4,21],
    [34.48,-1.2,17],[33.87,-10.8,20],[36.74,-3.08,14],[39.47,-4.68,8],
    [36.04,.54,16],[40.18,.73,6],[47.04,-2.34,13],[49.43,-5.76,11],
    [51.69,.38,13],[52.92,4.16,16],[52.25,10.69,13],[49.07,11.21,19],
    [37.03,10.79,16],[33.74,13.49,9],[39.31,11.69,14],[40.76,12.67,11],
    [42.18,10.78,7],[45.13,11.74,13],[46.35,12.65,18]
  ]) {
    for (let i=0;i<count;i++) {
      const angle=i*2.4,spread=Math.sqrt(i)*.23
      const x=cx+spread*cos(angle)*.69,z=cz+spread*sin(angle)*1.51
      const phase=random()*PI*2,r=i===0?.29:.08+.135*random(),y=.011+.0016*i
      const c=[x,y,z],shade=random()
      const base=shade>.63?'#8cb650':shade>.33?'#549452':'#397757'
      function rim(t,k=1) {return [x+r*k*cos(t),y,z+r*k*sin(t)]}
      for (let j=0;j<9;j++) {
        const a=phase+j*.622,b=a+.622
        tri([x,.006,z],[x+r*1.08*cos(a),.006,z+.055+r*1.15*sin(a)],
          [x+r*1.08*cos(b),.006,z+.055+r*1.15*sin(b)],'#154956')
        const tint=sin(a)+cos(a)<-.57?'#d7d977':base
        tri(c,rim(a),rim(b),tint)
        if (base!==tint) tri([x,y+.001,z],rim(a,.84),rim(b,.84),base)
      }
      if (i>0) continue
      for (let j=0;j<7;j++) {
        const a=j*PI*2/7,radius=.156
        const top=[x+radius*cos(a),y+.137,z+radius*sin(a)]
        const left=[x+.11*cos(a-.61),y+.082,z+.11*sin(a-.61)]
        const right=[x+.11*cos(a+.61),y+.082,z+.11*sin(a+.61)]
        const tip=[x,y+.179,z]
        tri(c,left,top,'#e9918d')
        tri(c,top,right,'#ffc9aa')
        tri(left,top,right,'#fff7d4')
        tri(left,tip,right,'#ffc159')
      }
    }
  }
  // Bronze rushes on the old foundations grow in fans with occasional
  // velvet seed heads. A single attribute controls the flex at each tip.
  const bend=Array(pos.length/3).fill(0)
  function blade(a,b,c,tint) {
    tri(a,b,c,tint)
    for (const point of [a,b,c]) bend.push(Math.max(0,point[1])**2*.066)
  }
  const greens=['#1c3739','#515f38','#69743e','#345141','#92903d','#988338','#8b8541']
  function rushes(x,z,h,n,spread) {
    for (let i=0;i<n;i++) {
      const theta=i*2.399,radius=spread*Math.sqrt(i/n)
      const u=x+radius*cos(theta),v=z+radius*sin(theta)*.66
      const scale=h*(1-.55*radius/spread)*(.65+.48*random())
      for (let j=0;j<8;j++) {
        const dx=(random()-.5)*scale*.68,dz=(random()-.5)*scale*.24
        const w=scale*(.012+random()*.037),dy=scale*(.49+random()*.56)
        const root=[u-w,-.06,v],base=[u+w,-.06,v]
        const mid=[u+.26*dx,dy*.58,v+dz*.42]
        const left=[mid[0]-w*.81,mid[1],mid[2]],right=[mid[0]+w*.81,mid[1],mid[2]]
        const tip=[u+dx,dy,v+dz]
        const green=greens[Math.floor(random()*greens.length)]
        blade(root,base,right,'#263b36')
        blade(root,right,left,green)
        blade(left,right,tip,random()<.31?'#ba9e46':green)
        if(j!==0||random()>.78) continue
        const stem=[u+dx*.53,scale*1.12,v+dz*.44]
        const head=[stem[0]+scale*.044,stem[1],stem[2]]
        const peak=[stem[0]+dx*.085,stem[1]+scale*.186,stem[2]+.027]
        const shoulder=[peak[0]+scale*.035,peak[1],peak[2]]
        blade(root,base,stem,'#806439')
        blade(base,head,stem,'#947237')
        blade(stem,head,peak,'#d69a3a')
        blade(head,shoulder,peak,'#8d5335')
        blade(peak,shoulder,[peak[0],peak[1]+.04,peak[2]],'#ffe7a1')
      }
    }
  }
  for (const [x,z,size,count,spread] of [
    [33.35,-9,1.3,26,.96],[33.46,-2.43,1.23,21,.9],
    [37.74,-3.1,1.25,28,1.18],[38.72,-4.45,.91,15,.8],
    [47.29,-4.14,1.16,22,.86],[48.81,-3.2,1.02,29,1.03],
    [37.24,1.24,1.15,18,.77],[48.78,.94,1.38,20,.74],
    [51.16,1.66,.8,24,.89],[52.25,3.19,1.19,21,.8],
    [52.33,9.36,1.22,29,1.13],[47.56,10.41,.98,18,.79],
    [35.7,10.38,1.08,26,1.12],[33.31,12.48,1.23,21,.87],
    [38.78,12.42,1.35,22,.91],[40.14,12.35,.74,15,.67],
    [45.52,12.73,1.08,19,.86],[44.44,10.43,.77,17,.68]
  ]) rushes(x,z,size,count,spread)
  const geometry=keep(new T.BufferGeometry())
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(ink,3))
  geometry.setAttribute('flex',new T.Float32BufferAttribute(bend,1))
  const material=keep(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  material.onBeforeCompile=shader=>{
    shader.uniforms.rhWaterClock=clock
    shader.vertexShader='uniform float rhWaterClock; attribute float flex;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`
        vec3 transformed=vec3(position);
        transformed.x+=flex*(.46+sin(rhWaterClock*1.32+.47*position.x+.63*position.z));
      `)
  }
  const pads=new T.Mesh(geometry,material)
  pads.name='White cups at the wall'
  return pads
}

const adult=[
  '...............tttt.....',
  '..............tmmmmt....',
  '.............tmlmmmmt...',
  '.............tmlmmwkt...',
  '.............tmmmkkkt...',
  '..............tmmmkkggg.',
  '..............ttmkkkoggg',
  '..............wttttooo..',
  'kkt..........twwwt......',
  '.kktdddddddddssssst.....',
  '..ktdwwwwaaaddsssst.....',
  '...kkllbbbaaaasssst.....',
  '....kkttbbrrarrsst......',
  '......kktttrrrrtt.......',
  '........kkkkkkk.........'
]
const young=[
  '........ggg....',
  '.......gwwgg...',
  '.......gwwkg...',
  '.......gggggoo.',
  '.g....gggggooo.',
  '..ggggwwwggg...',
  '..ggwwgggggs...',
  '...oggggggs....',
  '.....ossss.....'
]

function duckMaterial(T,keep,rows) {
  const w=rows[0].length,h=rows.length,bytes=new Uint8Array(w*h*4)
  const palette={
    t:0x163839,m:0x228964,l:0x62b681,w:0xfff6cd,k:0x152135,
    g:0xffcd46,o:0xe38136,s:0x9d4d37,d:0xdbc6a7,a:0xbd9979,
    b:0x4462a1,r:0x735144
  }
  for (let i=0;i<w*h;i++) {
    const c=palette[rows[h-1-Math.floor(i/w)][i%w]]
    if (c) bytes.set([c>>16,(c>>8)&255,c&255,255],i*4)
  }
  const map=keep(new T.DataTexture(bytes,w,h))
  map.colorSpace=T.SRGBColorSpace
  map.needsUpdate=true
  return keep(new T.MeshBasicMaterial({map,alphaTest:.5,side:T.DoubleSide}))
}

export function createRiver(ctx,scene,camera,{waterY=-1.2,boats=[]}={}) {
  const {THREE:T,renderer}=ctx
  const owned=[],keep=o=>(owned.push(o),o)
  let seed=45017
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  const noise=keep(new T.DataTexture(Uint8Array.from({length:128*128*4},()=>random()*256),128,128))
  noise.wrapS=noise.wrapT=T.RepeatWrapping
  noise.magFilter=noise.minFilter=T.LinearFilter
  noise.needsUpdate=true

  const atlas=keep(new T.WebGLRenderTarget(1408,1088,{
    colorSpace:T.SRGBColorSpace,depthTexture:new T.DepthTexture(1408,1088,T.UnsignedIntType)
  }))
  const points=()=>Array.from({length:3},()=>new T.Vector2(-200,-200))
  const paper=points(),birds=points()
  const shoal=Array.from({length:6},()=>new T.Vector4())
  const ridge=n=>scene.getObjectByName('Reedwake cliff '+n)?.material?.uniforms?.paint?.value
  const upperGate=ridge(2),islands=ridge(3)
  const uniforms={
    ...T.UniformsUtils.merge([T.UniformsLib.fog,T.UniformsLib.lights]),
    clock:{value:0}, daylight:{value:1}, rain:{value:0}, glint:{value:1}, hasTown:{value:0},
    paper:{value:paper}, birds:{value:birds}, shoal:{value:shoal},
    noiseMap:{value:noise}, atlasHeight:{value:height},
    fight:{value:0},wakeStrength:{value:0},wakeAge:{value:0},originX:{value:atlasX},
    upperGate:{value:upperGate??null},islands:{value:islands??null},horizon:{value:upperGate&&islands ? 1 : 0},
    bounds:{value:new T.Vector4(atlasWidth,atlasLength,atlasZ,slope)},
    frontage:{value:atlas.texture}, elevation:{value:atlas.depthTexture}
  }
  const material=keep(new T.ShaderMaterial({
    name:'Dunlin canal',vertexShader,fragmentShader,uniforms,side:T.DoubleSide,lights:true,fog:true
  }))
  // Drop the old context's handles before Three replaces its caches.
  // Geometry and pixel sources survive. Redraw the atlas after restore.
  function releaseHandles() {
    uniforms.hasTown.value=0
    for (const item of owned) item.dispose()
  }
  renderer?.domElement?.addEventListener('webglcontextlost',releaseHandles)
  const accents=new T.Group()
  accents.name='Fish steps shallows'
  accents.position.y=waterY
  scene.add(accents)
  const pads=createLilies(T,keep,random,uniforms.clock)
  accents.add(pads)
  const big=duckMaterial(T,keep,adult),small=duckMaterial(T,keep,young)
  const geometry=keep(new T.PlaneGeometry())
  geometry.translate(0,.5,0)
  const ducks=birds.map((_,i)=>{
    const duck=new T.Mesh(geometry,i?small:big)
    duck.name=i?'Duckling':'Pied mallard'
    accents.add(duck)
    return duck
  })

  const clamp=n=>Math.min(1,Math.max(0,n))
  const offsets=[0,.29,.44,.65,.82,1.1],radii=[1.1,.85,1.26,.54,1,.71]
  // When a keeper steps down to the water the fish dart out of the way,
  // then settle. Integrate the decaying burst exactly at any frame rate.
  let bySteps=false,burst=0,swim=2.1,previousHit=0
  function swimSchool(tick,view) {
    const near=Math.abs(view.x+4.5)<1.39 && Math.abs(view.z-9.3)<1.86
    if (near && !bySteps && tick>0) burst=1.12
    bySteps=near
    const decay=Math.exp(-2.37*tick)
    swim+=.32*tick+burst*(1-decay)
    burst*=decay
    for (let i=0;i<shoal.length;i++) {
      const phase=swim-offsets[i],r=radii[i]
      const dx=-r*Math.cos(phase),dz=-1.56*r*Math.sin(phase)
      const scale=1/((.262-.018*i)*Math.hypot(dx,dz))
      shoal[i].set(-1.72+dz/1.56,10.37-1.56*dx,dx*scale,dz*scale)
    }
  }
  function update(dt,t,view={}) {
    if (!uniforms.hasTown.value && !renderer?.getContext?.()?.isContextLost?.()) {
      uniforms.hasTown.value=Number(captureTown(T,renderer,scene,atlas,waterY,material,accents,boats))
    }
    const day=uniforms.daylight.value=clamp(view.daylight??1)
    const rain=uniforms.rain.value=clamp(view.rain??0)
    const still=view.reduceMotion||view.reducedMotion
    const safe=view.reduceFlashes||view.flashes===false
    const battle=uniforms.fight.value=clamp(view.fight??0)
    const activity=clamp(view.backgroundActivity??1)
    uniforms.glint.value=(1-rain*.87)*(safe ? .12 : 1)*activity
    // dt already follows the same current as the three paper boats.
    const tick=still ? 0 : Math.min(.1,Math.max(0,dt))
    const hit=still||safe ? 0 : battle*clamp(view.shake??0)*activity
    if (hit>previousHit+.024&&(hit>.56||uniforms.wakeAge.value>.32)) {
      uniforms.wakeAge.value=0
      uniforms.wakeStrength.value=hit
    }
    previousHit=hit
    uniforms.wakeAge.value+=tick
    uniforms.wakeStrength.value*=still||safe||activity===0 ? 0 : Math.exp(-2.22*tick)
    uniforms.clock.value+=tick
    swimSchool(tick,view)
    const time=uniforms.clock.value
    for (let i=0;i<3;i++) {
      const boat=boats[i]?.position
      if (boat) paper[i].set(boat.x,boat.z)
      const phase=time*.264-(i===0 ? 0 : i===1 ? .87 : 1.49)
      const x=2.14+(.89-.026*i)*Math.sin(phase)
      const z=11.68+(1.88-.058*i)*Math.cos(phase)
      const duck=ducks[i]
      const turn=Math.cos(phase),size=i ? .385 : .79
      duck.position.set(x,.012+.015*Math.sin(3*time+i),z)
      duck.scale.set(size*(turn<0?-1:1)*(.85+.15*Math.abs(turn)),size*.625,1)
      duck.quaternion.copy(camera.quaternion)
      birds[i].set(x,z)
    }
    const brightness=(.32+.68*day)*(1-.22*rain)
    pads.material.color.setRGB(brightness,brightness,brightness+.11*(1-day))
    big.color.copy(pads.material.color)
    small.color.copy(pads.material.color)
  }
  function dispose() {
    renderer?.domElement?.removeEventListener('webglcontextlost',releaseHandles)
    scene.remove(accents)
    accents.clear()
    releaseHandles()
    owned.length=0
  }
  return {material,update,dispose}
}
