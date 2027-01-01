// The spillway descends all the way from the Vey ridge. Build the ribbon
// along its centre line, so foam follows both the bends and the cascades.
const {cos,sin,PI,hypot,abs,floor,min,max}=Math
const white='#ffffff',bronze='#9e6238',brass='#f9c672',iron='#232339'
function timber(kit) {
  return kit.texture('Tarred alder planks',40,128,(g,w,h)=>{
    const {rr,pick}=kit
    g.fillStyle='#775248';g.fillRect(0,0,w,h)
    for(let i=0;i<410;i++){
      const x=floor(rr(0,w)),y=floor(rr(0,h)),k=rr(3,27)
      g.fillStyle=pick(['#411f2050','#351c3040','#ffd69936','#92755738','#f5c3962a'])
      g.fillRect(x,y,rr(1,3),k)
      g.fillRect(x,y-h,rr(1,3),k)
    }
    for(let x=2;x<w;x+=10) {
      g.fillStyle='#30192f';g.fillRect(x,0,1,h)
      g.fillStyle='#b9845d';g.fillRect(x+1,0,1,h)
    }
  })
}

function bridge(k,t,{half,z},wood) {
  const {post,quad,beam,glow,rr,pick}=k
  const x=t.stream(z),south=z+half,north=z-half
  const y=(d,v=0)=>t.ground(x+d,z+v)
  const u=5.2/18
  const tone=['#f8e2c9','#d0c5c1','#eac7b6',white]
  for(let i=-18;i<18;i++) {
    const a=u*i+.009,b=a+u-.018
    const P=(d,v,h=0)=>[x+d,y(d,v)+h+.032,z+v]
    quad(P(a,half),P(b,half),P(b,-half),P(a,-half),pick(tone),wood,[.25,1])
    quad(P(a,half,-.16),P(b,half,-.16),P(b,half),P(a,half),pick(tone),wood,[.25,.05])
    quad(P(b,-half,-.16),P(a,-half,-.16),P(a,-half),P(b,-half),'#a36d5e')
    for(const d of [-1,1]) {
      const v=half*d*.78
      beam(P(a,v,-.21),P(b+.02,v,-.21),.29,'#513335',.24,wood)
      post(...P((a+b)/2,v,.002),.032,.014,iron,.025,5)
    }
  }
  for (const dir of [-1,1]) {
    const v=dir*(half-.075)
    for(let i=-2;i<=2;i++) {
      const d=i*2.08,a=x+d,b=y(d,v)
      post(a,b-.94,z+v,.112,3.97,'#6e4640',.139,8,wood)
      for (const h of [-.32,.12,.87,1.05]) post(a,b+h,z+v,.151,.135,bronze,.149,8)
      post(a,b+1.17,z+v,.121,.18,brass,.051,8)
      if(abs(i)===2) {
        post(a,b+1.4,z+v,.084,.52,iron,.078,6)
        post(a,b+1.52,z+v,.198,.08,bronze,.252,8)
        post(a,b+1.69,z+v,.17,.303,'#ffdb85',.224,8)
        post(a,b+1.98,z+v,.31,.28,'#27525e',.05,6)
        post(a,b+2.14,z+v,.087,.11,brass,.024,6)
        glow(a,b+1.68,z+v+.1,1.44,'#ffc76b',.58)
      }
      if (i===2) continue
      for (const h of [.38,.81]) {
        const pt=j=>[a+j*.26,y(d+j*.26,v)+h-.136*sin(PI*j/8),z+v]
        for(let j=0;j<8;j++)beam(pt(j),pt(j+1),.053,h>.4?'#bd8656':'#6f4341')
      }
      if(dir<0)for(let j=1;j<8;j+=2) {
        const xx=a+j*.26
        const f=.64-.136*sin(j*PI/8)+y(d+j*.26,v)
        const len=rr(.21,.53)
        const tint=pick(['#b84f3f','#245769','#eab65f','#fcdeb4'])
        quad([xx-.086,f-len+.12,z+v],[xx+.086,f-len,z+v],[xx+.086,f+.18,z+v],[xx-.086,f+.18,z+v],tint,null,null,[.055,.055,0,0])
      }
    }
  }
}

function stream(t,{THREE:T,world,keep,uniforms}) {
  const geo=keep(new T.BufferGeometry())
  const pos=[],ink=[],idx=[]
  for(let j=0;j<=300;j++){
    const z=.25*j-34,y=t.run(z),half=t.width(z)+.56
    const pressure=.75*max(0,t.run(z-.5)-t.run(z+.5))
    for(const s of [-1,1]) {
      pos.push(t.stream(z)+s*half,y,z)
      ink.push(s*half,half-.56,pressure)
    }
    if(j)idx.push(j*2-2,j*2-1,j*2,j*2+1,j*2,j*2-1)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('river',new T.Float32BufferAttribute(ink,3))
  geo.setIndex(idx)
  const deck=t.crossings.map(b=>{
    const x=t.stream(b.z)
    return new T.Vector3(x,t.ground(x,b.z),b.z+b.half-.075)
  })
  const materials=keep(new T.ShaderMaterial({
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),...T.UniformsUtils.clone(T.UniformsLib.fog),
      decks:{value:deck},t:uniforms.clock,daylight:uniforms.daylight,rain:uniforms.rain,quiet:{value:1}},
    lights:true,fog:true,side:T.DoubleSide,
    vertexShader:`
      #include <fog_pars_vertex>
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
        uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS];
        varying vec3 projected;
      #endif
      attribute vec3 river;
      varying vec3 water,xyz;
      void main() {
        water=river;
        xyz=position;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
        #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
          projected=(directionalShadowMatrix[0]*vec4(position,1.)).xyz;
        #endif
      }`,
    fragmentShader:`
      uniform float t,daylight,rain,quiet;
      uniform vec3 decks[2];
      varying vec3 water,xyz;
      #include <fog_pars_fragment>
      #include <packing>
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
        uniform sampler2D directionalShadowMap[NUM_DIR_LIGHT_SHADOWS];
        varying vec3 projected;
      #endif
      float hash(vec2 p) {
        vec3 q=fract(vec3(p.xyx)*vec3(.1117,.1359,.1411));
        q+=dot(q,q.yzx+17.18);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 uv=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(uv),hash(uv+vec2(1.,0.)),f.x),
          mix(hash(uv+vec2(0.,1.)),hash(uv+vec2(1.,1.)),f.x),f.y);
      }
      float shadow(){
        float light=1.;
        #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
          if(max(abs(projected.x-.5),abs(projected.y-.5))<.498)
            light=step(projected.z-.0002,unpackRGBAToDepth(texture2D(directionalShadowMap[0],projected.xy)));
        #endif
        return light;
      }
      // Intersect the reflected eye ray with the faces of the footbridges
      // and the Vey gallery. Unlike a planar reflection pass these work on
      // each pool's own level, and cost no extra scene draw.
      vec3 spans(vec3 col,vec2 d,float cascade) {
        vec2 eye=vec2(xyz.x-cameraPosition.x,cameraPosition.y-xyz.y)/max(.1,cameraPosition.z-xyz.z);
        float wave=.15+.85*rain;
        vec2 bend=d*(1.+wave);
        for (int i=0;i<2;i++) {
          vec3 base=decks[i];
          float dz=xyz.z-base.z;
          if(dz<0.||dz>13.)continue;
          vec2 hit=xyz.xy+eye*dz+bend*(.19+.069*dz)-base.xy;
          hit.y+=.41*(1.-cos(hit.x*.262));
          float x=abs(hit.x);
          float y=hit.y;
          float rung=abs(mod(x+1.04,2.08)-1.04);
          float wood=max((1.-smoothstep(.065,.21,rung))*step(y,1.31),
            (1.-smoothstep(.08,.26,abs(y+.105)))*step(x,5.12));
          float rope=abs(abs(y+.136*abs(sin(x*1.51))-.595)-.215);
          wood=max(wood,(1.-smoothstep(.023,.115,rope))*step(x,4.16));
          float dusk=(1.-.56*cascade)*step(x,4.38);
          col=mix(col,vec3(.012,.035,.06),.71*wood*dusk);
          float gap=length(vec2(x-4.16,(y-1.68)*.65));
          col+=vec3(.84,.43,.11)*(exp(-gap*1.92)*.28+exp(-gap*4.2))*dusk;
        }
        if(xyz.z> -6.78&&xyz.z<8.) {
          vec2 q=xyz.xy+eye*(xyz.z+6.78)+bend*1.14;
          float x=abs(mod(q.x+6.,12.)-6.);
          float y=q.y;
          float spring=6.33+3.65*sqrt(max(0.,1.-x*x/21.62));
          float stone=max(smoothstep(4.34,4.67,x),smoothstep(spring-.13,spring+.16,y));
          float strength=(1.-.77*cascade)*(1.-smoothstep(11.84,12.21,y));
          col=mix(col,vec3(.091,.144,.18),strength*stone*.66);
          float skirt=(1.-smoothstep(.55,.89,x+.26*(y-7.21)))*smoothstep(6.93,7.22,y)*(1.-smoothstep(8.42,8.56,y));
          col=mix(col,vec3(.34,.19,.074),skirt*.79*strength);
          col+=vec3(.49,.29,.09)*strength*skirt*(1.-smoothstep(.02,.18,abs(y-7.33)));
        }
        return col;
      }
      void main() {
        vec2 p=floor(vec2(water.x,xyz.z)*34.)/34.;
        float sun=shadow();
        float cascade=smoothstep(.08,.42,water.z);
        float bank=1.-smoothstep(-.1,.87,water.y-abs(p.x));
        vec2 flow=p+vec2(.11*sin(.69*p.y-t*1.9),-t*.875);
        float wave=noise(flow*vec2(2.1,3.)+vec2(t*.24,.01*xyz.y));
        float glimmer=noise(p*vec2(2.,15.)+vec2(1.2*wave,t*(-1.8+rain*.5)));
        float ripple=noise(flow*vec2(5.2,7.2)+.49*wave+t*.28);
        float bottom=noise(p*vec2(2.5,2.)+(.47+ripple*.19)*wave);
        vec3 col=mix(vec3(.007,.084,.12),vec3(.034,.36,.37),.28+.26*bottom+.25*wave+.22*bank);
        float mirror=noise(vec2(xyz.x*1.45+wave*.5,xyz.z*.24+glimmer*.27));
        col*=.66+smoothstep(.19,.71,mirror)*.71;
        col=spans(col,vec2(glimmer+wave*.42-.71,ripple*.31+glimmer*.68-.495),cascade);
        float foam=smoothstep(.46,.72,ripple*.72+wave*.3)*(.82*bank+.74*cascade);
        col=mix(col,vec3(.45,.94,.95),min(1.,foam));
        float line=smoothstep(.84,.89,glimmer)*smoothstep(.35,.78,wave);
        col+=vec3(.64,.83,.77)*line*(.44+sun*.63)*quiet;
        float drop=noise(flow*vec2(19.,2.)+wave*.9);
        col+=vec3(.21,.45,.39)*cascade*drop;
        vec2 rr=fract(p*1.72)-.5;
        float age=fract(hash(floor(p*1.72))+t*.97);
        col+=rain*vec3(.48,.73,.82)*(1.-smoothstep(.01,.058,abs(length(rr)-age*.4)))*(1.-age);
        col*=mix(vec3(.18,.26,.53),vec3(1.),daylight)*(.61+sun*.51);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  }))
  const mesh=new T.Mesh(geo,materials)
  mesh.receiveShadow=true
  mesh.name='Alder Run · chalkwater'
  world.add(mesh)
  return (time,view)=>{materials.uniforms.quiet.value=view.reduceFlashes?.27:1}
}
export function buildRun(k,t,pass) {
  k.random(30041)
  const wood=timber(k)
  for(const b of t.crossings) bridge(k,t,b,wood)
  // Wet shingle and little pockets of foam. Keep both paths open.
  const {rr,pick,post}=k
  for(let j=0;j<350;j++) {
    const z=rr(-33,34),x=t.stream(z)+(j%2?1:-1)*(t.width(z)+rr(-.28,.35))
    if(t.crossings.some(b=>abs(b.z-z)<b.half))continue
    const r=rr(.058,.31)
    const y=t.profile(x,z)
    const c=pick(['#544b4c','#70847a','#817873','#89836d','#789281','#6a6162'])
    post(x,y-r*.26,z,r,r*1.48,c,r*.56,6)
  }
  return stream(t,pass)
}
