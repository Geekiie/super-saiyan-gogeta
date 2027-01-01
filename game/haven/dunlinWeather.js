// Weather around the ferry. Fixed particle seeds keep the world still when
// the camera moves. All drift is evaluated from Dunlin's animation clock.
export function createDunlinWeather(ctx,world,keep,{clock,daylight,player,scale,ground,houses,props=[],plants=[]}) {
  const T=ctx.THREE
  let seed=193704
  function next() {
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return seed/4294967296
  }
  const rain={value:0},shimmer={value:1}
  const activity={value:1}
  const uniforms={clock,daylight,player,scale,rain,shimmer,activity}

  // One instanced patch per effect, including the repeated flue and leaf
  // sprites. No CPU particle sorting or buffer updates while walking.
  function batch(name,anchors,vertex,fragment,order,additive=false) {
    const geometry=keep(new T.InstancedBufferGeometry())
    geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0],3))
    geometry.setIndex([0,1,2,0,2,3])
    geometry.instanceCount=anchors.length/4
    const salt=Float32Array.from(anchors,next)
    geometry.setAttribute('anchor',new T.InstancedBufferAttribute(new Float32Array(anchors),4))
    geometry.setAttribute('salt',new T.InstancedBufferAttribute(salt,4))
    const shared=`
      uniform float clock, daylight, rain, shimmer, scale, activity;
      uniform vec3 player;
      varying vec2 uvv;
      varying vec4 data;
      varying vec4 hue;
      const float tau=6.28318531;
    `
    const material=keep(new T.ShaderMaterial({
      uniforms,transparent:true,depthWrite:false,
      blending:additive?T.AdditiveBlending:T.NormalBlending,
      vertexShader:shared+`
        attribute vec4 anchor, salt;
        void main(){
          // Exclude transient particles from the river's baked reflection.
          if(projectionMatrix[3][3]>.5){
            gl_Position=vec4(2.,2.,2.,1.);
            return;
          }
          uvv=position.xy;
          data=salt;
          ${vertex}
          gl_Position=projectionMatrix*mv;
        }
      `,
      fragmentShader:shared+`
        void main(){
          ${fragment}
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    }))
    const mesh=new T.Mesh(geometry,material)
    mesh.name=name
    mesh.renderOrder=order
    mesh.frustumCulled=false
    world.add(mesh)
    return mesh
  }

  // Vary shutter length and wind by drop size. Wrap well outside the near
  // field, fading the edges before the volume crosses the viewer's position.
  const drops=[]
  for(let i=0;i<2600;i++) drops.push(next()*46,next(),next()*40,next())
  const streaks=batch('Reedwake rain',drops,`
    float t=clock*(.42+.23*salt.x)+anchor.y;
    float age=fract(t);
    float y=16.-age*17.55;
    float drift=.225+.028*sin(clock*.89)+.02*(salt.w-.5);
    vec2 cell=vec2(46.,40.);
    vec2 at=player.xz+vec2(0.,1.);
    vec2 xz=anchor.xz+vec2(3.2*age+floor(t)*2.17-.21*cos(clock*.89),floor(t)*1.35);
    vec2 offset=mod(xz-at+cell*.5,cell)-cell*.5;
    vec4 mv=modelViewMatrix*vec4(at.x+offset.x,y,at.y+offset.y,1.);
    float edge=(1.-smoothstep(17.5,22.9,abs(offset.x)))*(1.-smoothstep(14.,20.,abs(offset.y)));
    float haze=smoothstep(4.,12.,-mv.z)*(1.-smoothstep(30.,43.,-mv.z));
    float density=smoothstep(0.,.12,1.12*rain-anchor.w);
    float a=edge*haze*density*(.19+.27*salt.z)*(.54+.46*shimmer)*activity;
    float trail=(.098+.14*salt.y)*(.8+.38*rain);
    mv.xy+=vec2(-drift,1.)*uvv.y*trail;
    mv.x+=uvv.x*max(.012,-mv.z*1.62/max(1.,scale));
    hue=vec4(mix(vec3(.31,.55,.77),vec3(.72,.89,.96),daylight),a);
  `,`
    float taper=(1.-uvv.x*uvv.x)*(1.-smoothstep(.77,1.,abs(uvv.y)));
    gl_FragColor=vec4(hue.rgb,hue.a*taper*(.65-.37*uvv.y));
  `,7)

  // Catch lanterns in hollows on level cobbles. Water on the canal itself
  // has its own ripple field in dunlinRiver.
  const pools=[]
  function pool(x,z,sz,lit) {
    const y=ground(x,z)
    if(Math.abs(x)<4.26+sz*(lit ? .53 : 1) || z+sz>16.8 || z-sz< -19.5)return
    for(const s of [-1,1])for(const t of [-1,1]) {
      if(Math.abs(ground(x+s*sz,z+t*sz)-y)>.012)return
    }
    if(houses.some(h=>Math.abs(h.x-x)<h.w*.5+sz&&Math.abs(h.z-z)<h.d*.5+sz))return
    if(plants.some(p=>Math.hypot(p.x-x,p.z-z)<p.size*(lit ? .15 : .27)+sz))return
    for(let i=0;i<pools.length;i+=4) {
      if(Math.hypot(pools[i]-x,pools[i+2]-z)<(sz+Math.abs(pools[i+3]))*.73)return
    }
    pools.push(x,y+.023,z,lit?-sz:sz)
  }
  for(const p of props) {
    if(p.type!=='lantern')continue
    // The last pair of lanterns stands at the water's edge. Their reflection
    // is split between the plank ends and the river.
    const z=Math.min(p.z+1.61,16.36)
    const size=Math.min(.87,16.79-z)
    pool(p.x+.654*Math.cos(p.yaw||0),z,size,true)
  }
  for(const h of houses) {
    if(h.style==='tavern'||h.style==='tower') {
      for(const s of [-1,1])pool(h.x+s*1.21,h.z+h.d*.5+1.95,.72,true)
    }
  }
  for(let i=0;i<450;i++)pool((next()-.5)*62,next()*36-19,.28+.57*next(),false)
  if(houses.some(h=>h.style==='tavern')){
    for(let i=0;i<90;i++)pool(35+next()*16,2.8+next()*6.4,.23+.48*next(),false)
  }
  const puddles=batch('Wet paving',pools,`
    float lamp=1.-step(0.,anchor.w);
    vec2 size=abs(anchor.w)*mix(vec2(1.,.53+.32*salt.w),vec2(.53,1.),lamp);
    vec4 mv=modelViewMatrix*vec4(anchor.xyz+vec3(uvv.x*size.x,0.,-uvv.y*size.y),1.);
    float strength=rain*(1.-smoothstep(29.,39.,-mv.z));
    data.z=.55*tanh((cameraPosition.x-anchor.x)*.137);
    hue=vec4(lamp,strength,clock*(.96+.44*salt.w),salt.x*tau);
  `,`
    vec2 p=floor(uvv*28.)/28.;
    float edge=length(p)+.084*sin(16.*p.x+3.*p.y+hue.w)+.08*sin(29.*p.y+5.*p.x);
    float mask=1.-smoothstep(.72,.875,edge);
    float phase=hue.z*(.64+.4*data.x)+data.y;
    vec2 offset=.29*vec2(sin(floor(phase)*2.+hue.w),cos(floor(phase)*3.6));
    vec2 q=(p+offset)*mix(vec2(1.,.64),vec2(.53,1.),hue.x);
    float elapsed=min(1.,fract(phase)*1.34);
    float ring=length(q)-(.37+.21*data.w)*elapsed;
    float crest=1.-smoothstep(.013,.06,abs(ring));
    crest+=.29*(1.-smoothstep(.01,.05,abs(ring+.12)));
    float caustic=crest*(1.-elapsed)*smoothstep(.0,.09,elapsed)*shimmer;
    float streaks=sin(p.y*48.+sin(p.y*23.+hue.z*2.)+.7*sin(p.x*12.));
    float dx=p.x-data.z-.084*streaks;
    float glint=exp(-9.*dx*dx)*(.5+.44*streaks*shimmer);
    float light=hue.x*(1.-.8*daylight);
    vec3 sky=mix(vec3(.074,.16,.24),vec3(.38,.61,.71),daylight);
    vec3 color=mix(sky,vec3(1.,.36,.055),light);
    float a=.21+glint*(.09+.5*light)+.38*caustic;
    gl_FragColor=vec4(color+caustic*vec3(.52,.51,.45),hue.y*mask*a);
  `,2)

  const embers=[],leaves=[]
  for(const p of plants) {
    if(p.type==='pear'||p.type==='alder') {
      const radius=.29*p.size
      for(let j=0;j<5;j++){
        const a=next()*Math.PI*2
        leaves.push(p.x+Math.sin(a)*radius,ground(p.x,p.z),p.z+Math.cos(a)*radius,p.size*(p.type==='pear'?1:-1))
      }
    }
    for(let j=0;j<6;j++) {
      const x=p.x+4*next()-2,z=p.z+3.6*next()-1.8
      embers.push(x,ground(x,z)+.5+next()*2.7,z,next())
    }
  }
  for(let i=0;i<85;i++) {
    const x=(next()-.5)*8,z=next()*33-17
    embers.push(x,-.7+next()*2.7,z,next())
  }
  const pollen=batch('Sunlit motes and fireflies',embers,`
    float a=tau*anchor.w;
    float u=clock*(.49+salt.z*.61)+a;
    float night=1.-smoothstep(.18,.75,daylight);
    vec3 p=anchor.xyz+vec3(.91*sin(u)+.27*cos(u*.64),.31*cos(1.83*u),.46*sin(u*.91));
    p.y+=daylight*.42*sin(u*.78);
    vec4 mv=modelViewMatrix*vec4(p,1.);
    float pulse=.58+.36*shimmer*sin(u*1.28+salt.w*19.);
    float strength=(1.-smoothstep(29.,42.,-mv.z))*pulse*(1.-rain)*activity;
    float radius=mix(.084,.21,night)*(.67+.5*salt.x);
    mv.xy+=uvv*max(radius,-mv.z*4./max(1.,scale));
    hue=vec4(mix(vec3(1.,.64,.23),vec3(.87,1.,.25),night),strength);
    data.x=night;
  `,`
    float d=dot(uvv,uvv);
    float spark=1.-smoothstep(.004,.044-.026*data.x,d);
    float soft=(.15+.21*data.x)*max(0.,exp(-4.7*d)-.012);
    gl_FragColor=vec4(hue.rgb,hue.a*(spark+soft));
  `,4,true)

  const litter=batch('Alder and winter pear leaves',leaves,`
    float u=clock*(.072+.056*salt.y)+salt.x;
    float v=fract(u);
    float spin=salt.z*17.+clock*(2.4+.7*salt.x);
    float angle=spin+.9*sin(spin*.71);
    vec3 p=anchor.xyz+vec3(v*2.4+.58*sin(angle*.69),abs(anchor.w)*.78*(1.-v)+.16*cos(spin),.64*cos(angle*.63));
    vec4 mv=modelViewMatrix*vec4(p,1.);
    mat2 turn=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
    mv.xy+=turn*vec2(uvv.x,uvv.y*(.15+.49*abs(cos(spin*.9))))*(.061+.028*salt.y);
    float alpha=smoothstep(.06,.24,v)*(1.-smoothstep(.78,.96,v));
    vec3 color=mix(vec3(.57,.87,.15),vec3(.99,.25,.033),step(0.,anchor.w));
    hue=vec4(color*(.25+.7*daylight),alpha*(.6+.4*shimmer)*activity);
  `,`
    vec2 p=floor(uvv*4.+.5)*.25;
    if(abs(p.y)+.87*abs(p.x)>.96)discard;
    float vein=p.y<.0?.72:1.;
    gl_FragColor=vec4(hue.rgb*vein,hue.a);
  `,5)

  // Each house exposes the mouths of its flues in local coordinates. Start
  // the curls inside each opening and let the shared wind carry them east.
  const curls=[]
  for(const h of houses) {
    for(const [x,y,z] of h.chimneys??[]) {
      for(let i=0;i<9;i++)curls.push(x+h.x,y+h.y,z+h.z,i/9)
    }
  }
  const smoke=batch('Kitchen smoke',curls,`
    float age=fract(anchor.w+clock*.233+.07*anchor.x);
    float angle=anchor.x*.44+age*8.+clock*.77;
    float radius=.118+age*.73;
    vec3 p=anchor.xyz;
    p.x+=age*age*(1.38+rain)+age*(.23*sin(angle)+.39);
    p.y+=age*(2.7-.51*rain);
    p.z+=age*(.19*cos(angle)-.15);
    vec4 mv=modelViewMatrix*vec4(p,1.);
    mv.xy+=uvv*radius*(.88+.22*salt.z);
    float alpha=smoothstep(0.,.076,age)*(1.-age)*(.29+.23*salt.w)*(1.-smoothstep(28.,38.,-mv.z));
    alpha*=smoothstep(9.,15.,-mv.z)*(.74+.26*daylight);
    vec2 gap=vec2(p.x-player.x,p.y-player.y-.81*(p.z-player.z)-.85);
    if(p.z>player.z)alpha*=smoothstep(1.6,3.5,length(gap));
    vec3 color=mix(vec3(.18,.21,.32),vec3(.94,.846,.695),daylight);
    hue=vec4(color,alpha);
  `,`
    vec2 p=floor(uvv*12.)/12.;
    float shape=length(p)+.078*sin(p.y*11.+p.x*4.+data.x*11.)+.048*sin(p.x*14.);
    gl_FragColor=vec4(hue.rgb,hue.a*(1.-smoothstep(.25,.92,shape)));
  `,6)

  return function update(dt,t,view={}) {
    rain.value=Math.max(0,Math.min(1,view.rain??0))
    const moving=(activity.value=view.backgroundActivity??1)>0
    shimmer.value=((view.reduceFlashes||view.reduceMotion) ? .17 : 1)*activity.value
    streaks.visible=moving&&rain.value>.004&&!view.reduceMotion
    puddles.visible=rain.value>.004
    pollen.visible=moving&&rain.value<.99
    litter.visible=moving&&!view.reduceMotion&&leaves.length>0
    smoke.visible=curls.length>0
  }
}
