// Relay 09. The torch projects its reflector through a shadow map, so the
// ribs of a ladder or a moving leg throw shadows across the walls behind it.
function reflector(T) {
  const n=192, pixels=new Uint8Array(n*n*4)
  for (let y=0; y<n; y++) for (let x=0; x<n; x++) {
    const u=(x+.5)*2/n-1, v=(y+.5)*2/n-1
    const r=Math.hypot(u,v), arc=Math.atan2(v,u)
    const ring=(d,width)=>Math.exp(-(((r-d)/width)**2))
    const beam=.082+.92*ring(0,.328)+.135*ring(.32,.05)+.052*ring(.59,.028)
    const ripple=.98+.022*Math.cos(arc*13+r*3)+.014*Math.sin(r*70)
    const value=Math.min(255,252*beam*ripple)
    pixels.set([value,value,value,255],(y*n+x)*4)
  }
  const map=new T.DataTexture(pixels,n,n)
  map.minFilter=map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

// Dust only catches the light close to a fixture or in the torch beam.
function driftingDust(T) {
  const count=1800, positions=new Float32Array(count*3)
  for(let i=0; i<count; i++) {
    positions[3*i]=Math.random()*24-12
    positions[3*i+1]=Math.random()*3.15
    positions[3*i+2]=Math.random()*24-12
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(positions,3))
  const material=new T.ShaderMaterial({
    transparent:true, depthWrite:false, blending:T.AdditiveBlending,
    uniforms:{clock:{value:0},lights:{value:0},lamp:{value:0}},
    vertexShader:`
      uniform float clock, lights, lamp;
      varying float strength;
      void main() {
        vec3 p=position;
        p.y=mod(p.y-clock*(.034+.011*sin(p.x*52.)),3.15);
        p.xz+=.14*sin(p.zx*31.+clock*vec2(.41,.69));
        vec3 v=(modelViewMatrix*vec4(p,1.)).xyz;
        float d=max(.001,-v.z);
        float spot=1.-smoothstep(.08,.36,length(v.xy)/d);
        float ceiling=smoothstep(1.3,3.9,p.y)*lights;
        strength=(.32*spot*lamp+.09*ceiling)*smoothstep(.1,.5,d)*(1.-smoothstep(2.,9.,d));
        gl_PointSize=clamp(5./d,1.,5.);
        gl_Position=projectionMatrix*vec4(v,1.);
      }
    `,
    fragmentShader:`
      varying float strength;
      void main() {
        float a=1.-smoothstep(.05,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(.83,.91,.82,a*strength);
      }
    `
  })
  return new T.Points(geometry,material)
}

function lens(T,renderer) {
  const hdr=renderer.extensions.has('EXT_color_buffer_float')
  const target=new T.WebGLRenderTarget(1,1,{
    type:hdr?T.HalfFloatType:T.UnsignedByteType,depthTexture:new T.DepthTexture(1,1)
  })
  const scene=new T.Scene(), view=new T.Camera(), size=new T.Vector2()
  const uniforms={
    image:{value:target.texture},zMap:{value:target.depthTexture},
    texel:{value:new T.Vector2()},clip:{value:new T.Vector2()},
    pulse:{value:0},glitch:{value:0},danger:{value:0},clock:{value:0},detail:{value:1}
  }
  const material=new T.ShaderMaterial({
    uniforms, depthTest:false, depthWrite:false,
    vertexShader:`
      varying vec2 pos;
      void main(){ pos=uv; gl_Position=vec4(position.xy,0.,1.); }
    `,
    fragmentShader:`
      uniform sampler2D image,zMap;
      uniform vec2 texel,clip;
      uniform float pulse,glitch,danger,clock,detail;
      varying vec2 pos;
      float hash(vec2 p) {
        vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      float distanceAt(vec2 uv) {
        float z=texture2D(zMap,uv).r;
        return (clip.x*clip.y)/(clip.y-z*(clip.y-clip.x));
      }
      float crease(vec2 uv,vec2 offset,float depth) {
        // Opposite samples cancel out on an unbroken sloping surface.
        float a=depth-distanceAt(uv+offset);
        float b=depth-distanceAt(uv-offset);
        return smoothstep(.012,.26,a+b)*(1.-smoothstep(.36,1.15,max(a,b)));
      }
      vec3 scatter(vec2 uv) {
        vec3 c=texture2D(image,uv).rgb;
        return max(c-.44,vec3(0.));
      }
      void main() {
        vec2 q=pos*2.-1.;
        float r=dot(q,q);
        float noise=hash(gl_FragCoord.xy+fract(clock)*161.);
        vec2 uv=pos;
        vec3 c=texture2D(image,uv).rgb;
        if(detail>.5){
          float d=distanceAt(uv);
          vec2 stepUV=texel*clamp(34./d,2.,14.);
          float ao=crease(uv,stepUV*vec2(.9,.43),d)+crease(uv,stepUV*vec2(-.43,.9),d);
          c*=1.-.21*ao;
          vec2 radius=texel*(4.+noise*8.);
          vec2 a=radius*vec2(1.,.35),b=radius*vec2(-.45,.77);
          vec3 bloom=scatter(uv+a)+scatter(uv-a)+scatter(uv+b)+scatter(uv-b);
          c+=min(bloom*.052,vec3(.24));
        }
        // Compressed highlights retain close-up detail inside the beam.
        c=max(c,vec3(0.));
        c=(1.13*c)/(1.+.85*c);
        float luma=dot(c,vec3(.22,.68,.10));
        c=mix(vec3(luma),c,.89);
        // Leave unlit corners black without crushing dimly lit detail.
        c=max(vec3(0.),c-vec3(.0005));
        float edge=smoothstep(.12,1.8,r);
        c*=1.-edge*(.54+.32*danger+.12*pulse);
        c.r+=edge*(danger*.026+pulse*.052);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(noise-.5)*(.011+.016*danger+.17*glitch);
      }
    `
  })
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),material)
  quad.frustumCulled=false
  scene.add(quad)
  // Use a sustained frame-time window so a single slow frame or the
  // first shader compile never causes repeated framebuffer reallocations.
  let quality=0,frames=0,elapsed=0,fast=0
  function render(world,camera,t,threat,glitch,dt) {
    if (dt>0 && !document.hidden) {
      elapsed+=dt
      frames++
      if (elapsed>=.75) {
        const fps=frames/elapsed
        fast=fps>58 ? fast+1 : 0
        if (fps<49) quality=Math.min(3,quality+(fps<32?2:1))
        if (fast>=10 && quality>0) { quality--; fast=0 }
        frames=elapsed=0
      }
    }
    renderer.getDrawingBufferSize(size)
    uniforms.detail.value=quality<2?1:0
    const scale=Math.min(1,Math.sqrt(1550000/Math.max(1,size.x*size.y)))*[1,.85,.72,.59][quality]
    const w=Math.max(1,Math.round(size.x*scale)),h=Math.max(1,Math.round(size.y*scale))
    if (target.width!==w || target.height!==h) target.setSize(w,h)
    uniforms.texel.value.set(1/w,1/h)
    uniforms.clip.value.set(camera.near,camera.far)
    uniforms.clock.value=t
    uniforms.danger.value=threat
    uniforms.glitch.value=glitch
    const beat=t*1.57%1
    uniforms.pulse.value=threat*(Math.exp(-beat*17)+.56*Math.exp(-Math.abs(beat-.22)*21))
    const previous=renderer.getRenderTarget()
    try {
      renderer.setRenderTarget(target)
      renderer.render(world,camera)
    } finally { renderer.setRenderTarget(previous) }
    renderer.render(scene,view)
  }
  return {render,dispose(){ target.dispose(); material.dispose(); quad.geometry.dispose() }}
}

export function createNightLight(T,scene,camera,renderer) {
  const fog=scene.fog,background=scene.background
  scene.fog=new T.FogExp2(0x010204,.082)
  scene.background=new T.Color(0x000001)
  const tubes=new Map(),emergency=new Map()
  scene.traverse(node=>{
    if(!node.material) return
    for(const mat of [node.material].flat()) {
      if(mat.name==='tube') tubes.set(mat,mat.emissiveIntensity)
      if(mat.name==='emergency') emergency.set(mat,mat.emissiveIntensity)
    }
  })
  const rig=new T.Group(), dust=driftingDust(T), post=lens(T,renderer)
  // The main power stays out. Stray light only reaches the edges of
  // the office and the two backup lamps at the ends of the hall.
  const fill=new T.HemisphereLight(0x7492ac,0x202a45,.028)
  const exit=new T.PointLight(0xff3814,0,2.8,2)
  const alarm=new T.PointLight(0xff4515,0,2.6,2)
  const moon=new T.PointLight(0x6baaff,.88,4.8,1.95)
  const spill=new T.PointLight(0x6384c0,.68,4,2)
  exit.position.set(1.8,2.73,-11.6)
  alarm.position.set(-1.8,2.73,11.6)
  moon.position.set(11.5,2.25,7.4)
  spill.position.set(-11.5,2.4,-7.6)
  rig.add(exit,alarm,moon,spill)
  const hand=new T.SpotLight(0xfff5de,0,16,.567,.62,1.57)
  hand.map=reflector(T)
  hand.castShadow=true
  hand.shadow.mapSize.set(768,768)
  hand.shadow.camera.near=.095
  hand.shadow.bias=-.00016
  hand.shadow.normalBias=.019
  const partner=new T.SpotLight(0xd7ebff,0,14,.57,.65,1.6)
  partner.map=hand.map
  partner.castShadow=true
  partner.shadow.mapSize.set(512,512)
  partner.shadow.camera.near=.07
  partner.shadow.bias=-.0002
  partner.shadow.normalBias=.022
  const direction=new T.Vector3(), aim=new T.Vector3()
  rig.add(fill,dust,hand,hand.target,partner,partner.target)
  scene.add(rig)
  let stageBefore, flash=0, threat=0
  function render(dt,t,stage=0,lightOn=true,peer,danger=0) {
    if(stageBefore!==undefined && stageBefore!==stage && (stage===2 || stage===4)) flash=1
    if(danger>.84 && threat<.55) flash=Math.max(flash,.48)
    stageBefore=stage
    flash=Math.max(0,flash-dt*2.35)
    threat+=(Math.max(0,Math.min(1,danger))-threat)*(1-Math.exp(-dt*6))
    const brownout=Math.max(0,Math.cos(t*1.27)*Math.sin(t*2.8)-.83)*4.4
    const line=(1-brownout)*(.978+.022*Math.cos(t*35))*(1-flash*.87)
    const cycle=.7+.3*Math.sin(t*3.25)
    exit.intensity=1.28*line*cycle
    alarm.intensity=1.05*line*(1.32-cycle)
    for(const [mat] of tubes) mat.emissiveIntensity=0
    for(const [mat,base] of emergency) mat.emissiveIntensity=base*.24*cycle*line
    camera.getWorldDirection(direction)
    // Keep the source inside the player's collision radius even at a wall.
    hand.position.set(.23,-.17,-.17).applyQuaternion(camera.quaternion).add(camera.position)
    hand.target.position.copy(camera.position).addScaledVector(direction,5.8)
    hand.intensity=lightOn ? 69*(1-.14*flash) : 0
    hand.shadow.autoUpdate=!!lightOn
    partner.intensity=peer && peer.light && !peer.down ? 52 : 0
    partner.shadow.autoUpdate=partner.intensity>0
    if(partner.intensity) {
      const yaw=peer.yaw||0, pitch=peer.pitch||0
      aim.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
      partner.position.set(peer.x+.17*Math.cos(yaw),(peer.y||0)+1.3,peer.z-.17*Math.sin(yaw)).addScaledVector(aim,.15)
      partner.target.position.copy(partner.position).add(aim)
    }
    const u=dust.material.uniforms
    u.clock.value=t
    u.lights.value=.01*line
    u.lamp.value=lightOn?1:0
    post.render(scene,camera,t,threat,flash,dt)
  }
  function dispose() {
    scene.remove(rig)
    scene.fog=fog
    scene.background=background
    for(const [mat,value] of [...tubes,...emergency]) mat.emissiveIntensity=value
    hand.map.dispose()
    hand.shadow.dispose()
    partner.shadow.dispose()
    dust.material.dispose()
    dust.geometry.dispose()
    post.dispose()
  }
  return {render,dispose}
}
