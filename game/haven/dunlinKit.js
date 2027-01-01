// Independent scenery time. Fade movement over a third of a second instead of
// multiplying the current world time, which would reverse the tide or jump
// the boats forward on leaving combat. Integrate smoothstep over the frame so
// the same change has the same drift at 30 and 240 Hz.
export function createSceneryClock(){
  const duration=.32
  const primitive=u=>u*u*u*(1-.5*u)
  let start=1,goal=1,phase=1
  return {
    activity:1,
    step(dt,view){
      const requested=Number.isFinite(view.backgroundFx)?Math.max(0,Math.min(1,view.backgroundFx)):1
      const frame=Math.max(0,Math.min(.1,dt))
      if(requested!==goal){
        start=this.activity
        goal=requested
        phase=0
      }
      const u=phase
      phase=Math.min(1,u+frame/duration)
      this.activity=phase===1?goal:start+(goal-start)*phase*phase*(3-2*phase)
      if(view.reduceMotion)return 0
      if(u===1)return frame*goal
      const area=phase-u-(primitive(phase)-primitive(u))
      return Math.max(0,frame*goal+duration*(start-goal)*area)
    }
  }
}

// Static terrain and fittings share indexed geometry by material. Only boats
// and moving machinery need a separate transform after the town is built.
export function createDunlinKit(T,world,keep,uniforms) {
  const {sin,cos,PI,hypot}=Math
  const texCache=new Map(),inks=new Map(),paint=new Map()
  const daylight=uniforms.daylight,clock=uniforms.clock,player=uniforms.player
  const drifters=[],lamps=[],lighting={value:null}
  // Keep branches and light halos centred on the same opening. The forest
  // lowers the camera to frame its two long views. Follow the sightline to
  // the keeper's chest there, retaining the original fixed slope in town.
  const apertureY=uniforms.dynamicPitch
    ? 'p.y-p.z*((cameraPosition.y-rhPlayer.y-.87)/max(1.,cameraPosition.z-rhPlayer.z))-.87'
    : 'p.y-.82*p.z-.81'
  let seed=10283, root=world, batches=new Map()
  let cover=null
  function building(h,draw) {
    const previous=cover
    if(!h.far)cover=[h.x,h.z-h.d*.5,h.w*.5,h.h+2]
    try{draw()}finally{cover=previous}
  }
  const rr=(a,b)=>a+(b-a)*((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const pick=options=>options[Math.floor(rr(0,options.length))]
  const random=v=>{seed=v>>>0}
  let tx=0,ty=0,tz=0,cs=1,sn=0,scale=1
  function frame(x,y,z,yaw,k,draw) {
    const old=[tx,ty,tz,cs,sn,scale]
    tx+=cs*x+sn*z
    ty+=scale*y
    tz+=cs*z-sn*x
    const C=cos(yaw)*k,S=sin(yaw)*k
    cs=old[3]*C-old[4]*S
    sn=old[3]*S+old[4]*C
    scale*=k
    try {draw()} finally {[tx,ty,tz,cs,sn,scale]=old}
  }
  function texture(id,width,height,draw) {
    if (texCache.has(id)) return texCache.get(id)
    const el=document.createElement('canvas')
    el.width=width;el.height=height
    const g=el.getContext('2d',{willReadFrequently:true})
    g.imageSmoothingEnabled=false
    const saved=seed
    draw(g,width,height)
    seed=saved
    const map=keep(new T.CanvasTexture(el))
    map.name=id
    map.colorSpace=T.SRGBColorSpace
    map.magFilter=T.NearestFilter
    map.minFilter=T.LinearMipmapLinearFilter
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=4
    texCache.set(id,map)
    return map
  }
  function material(map) {
    if (paint.has(map)) return paint.get(map)
    const mat=keep(new T.MeshLambertMaterial({
      map:map||null,vertexColors:true,side:T.DoubleSide,alphaTest:.46,
      shadowSide:T.DoubleSide
    }))
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{rhClock:clock,rhPlayer:player,rhDay:daylight,
        rhLamp:{value:map?(map.name==='ship-smallLights'?1:0):.69},
        rhLamps:lighting,rhRain:uniforms.rain??{value:0},rhExterior:{value:uniforms.rain?1:0},
        rhFight:uniforms.fight??{value:0},rhTown:{value:uniforms.fight?1:0}})
      shader.vertexShader=`attribute float bend;
      attribute vec4 footprint;
      varying float rhCover;
      uniform float rhClock;
      varying vec3 rhWorld;
      `+shader.vertexShader.replace('#include <begin_vertex>',`
      vec3 transformed = vec3(position);
      float phase=position.x*.53+position.z*.63;
      transformed.x+=bend*(sin(phase+rhClock*1.78)+.25*sin(phase*1.8-rhClock*3.1));
      rhWorld=(modelMatrix*vec4(transformed,1.)).xyz;
      `)
      shader.vertexShader='uniform vec3 rhPlayer;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      float behind=footprint.y-rhPlayer.z;
      float margin=abs(footprint.x-rhPlayer.x)-footprint.z;
      rhCover=footprint.w<0.?-1.:(1.-smoothstep(-.38,1.15,margin))*smoothstep(-.44,.41,behind)*
        (1.-smoothstep(2.1,max(2.2,.72*footprint.w+1.72),behind))*step(.5,footprint.w);
      #include <project_vertex>
      `)
      shader.fragmentShader=`uniform vec3 rhPlayer;
      varying float rhCover;
      uniform float rhDay; uniform float rhLamp; uniform float rhRain; uniform float rhExterior; uniform float rhFight;
      uniform float rhTown;
      uniform sampler2D rhLamps;
      varying vec3 rhWorld;
      `+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
      #include <clipping_planes_fragment>
      // Dither an opening around the keeper behind rooftops. Distant
      // silhouettes remain intact and the shadow map always sees the roof.
      vec3 p=rhWorld-rhPlayer;
      if(rhCover>.005) {
        float shade=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
        float road=smoothstep(-1.87,.06,p.y-.82*p.z+.51)*(1.-smoothstep(2.1,4.5,abs(p.x)));
        if(shade<.978*rhCover*road)discard;
      }
      if (rhCover>=0. && p.z>.14 && p.y>.07 && rhFight<.5) {
        float roof=smoothstep(1.8,4.7,p.y);
        vec2 aperture=vec2(1.45*p.x,${apertureY});
        // Open a wider stretch of road when the foreground is tall.
        // The centre is anchored to the player in perspective.
        aperture.y=max(aperture.y,0.)*(1.-.35*roof)+min(aperture.y,0.);
        float gap=length(aperture)/(1.+.35*roof);
        if (gap<1.94) {
          float grain=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
          if(grain>=smoothstep(.96,1.79,gap)) discard;
        }
      }
      `).replace('#include <opaque_fragment>',`
      if (rhExterior>.5) {
      float lamp=smoothstep(.46,.95,diffuseColor.r)*smoothstep(.17,.68,diffuseColor.g)*
        (1.-smoothstep(.11,.55,diffuseColor.b))*rhLamp;
      vec3 pools=texture2D(rhLamps,vec2(.42+rhWorld.x/110.,.5-rhWorld.z/60.)).rgb;
      float edge=smoothstep(9.,25.,length(p.xz));
      float sunlight=(1.-.74*rhRain)*rhDay;
      float dark=1.-sunlight;
      vec3 diffuse=diffuseColor.rgb;
      outgoingLight+=lamp*(.20+1.15*dark)*diffuse;
      outgoingLight+=diffuse*mix(vec3(.017,.022,.071),vec3(.064,.048,.102),sunlight);
      outgoingLight+=diffuse*pools*vec3(1.46,.87,.62)*(.17+.98*dark);
      outgoingLight*=1.-.19*edge;
      outgoingLight=mix(outgoingLight,vec3(.057,.078,.184)*(.33+rhDay),edge*.18);
      if(rhTown>.5 && rhWorld.x>31.) {
        float x=rhWorld.x-43.;
        float east=smoothstep(31.,37.,rhWorld.x);
        float ray=exp(-abs(x*.53+.8-.31*rhWorld.y-.11*rhWorld.z));
        float beam=ray*(1.-smoothstep(6.5,12.,rhWorld.z));
        float edge=smoothstep(.15,1.,abs(normal.x));
        vec3 amber=mix(vec3(.06,.14,.32),vec3(1.,.46,.13),rhDay);
        outgoingLight+=east*(1.-rhRain*.82)*amber*(.13*diffuse+(.095+.31*edge)*beam);
        if(rhRain>.001 && abs(rhWorld.y)<.035) {
          vec2 tile=floor(rhWorld.xz*42.)/42.;
          float streak=sin(tile.y*14.+.49*cos(tile.x*2.)+sin(tile.x*6.4+tile.y));
          float sheen=exp(-abs(x+.29*streak)*.45);
          float shine=.22+pow(.5+.5*streak,6.)*.8;
          vec3 wetSky=mix(vec3(.083,.21,.44),vec3(.56,.69,.97),rhDay);
          outgoingLight=mix(outgoingLight,wetSky,rhRain*(.055+.25*sheen*shine));
        }
      }
      } else {
        float lamp=smoothstep(.30,.95,diffuseColor.r)*smoothstep(.17,.68,diffuseColor.g)*
          (1.-smoothstep(.08,.45,diffuseColor.b));
        outgoingLight+=lamp*(.26+.62*(1.-rhDay))*diffuseColor.rgb;
        outgoingLight+=diffuseColor.rgb*vec3(.080,.069,.10);
      }
      #include <opaque_fragment>
      `)
    }
    // These materials have the same hook but different compiled shader
    // sources. They can coexist while transitioning between districts.
    if (uniforms.dynamicPitch) mat.customProgramCacheKey=()=>mat.onBeforeCompile.toString()+'-dynamic-pitch'
    paint.set(map,mat)
    return mat
  }
  function color(c) {
    if (!inks.has(c)) inks.set(c,new T.Color(c))
    return inks.get(c)
  }
  function face(a,b,c,d,ink,map,uv,bend) {
    let m=batches.get(map)
    if (!m) {
      m={pos:[],col:[],uv:[],normals:[],idx:[],bend:[],cover:[]}
      batches.set(map,m)
    }
    const tint=color(ink)
    const ox=b[0]-a[0],oy=b[1]-a[1],oz=b[2]-a[2]
    const ux=c[0]-a[0],uy=c[1]-a[1],uz=c[2]-a[2]
    let nx=oy*uz-oz*uy,ny=oz*ux-ox*uz,nz=ox*uy-oy*ux
    const length=hypot(nx,ny,nz)
    if (length<1e-9) return
    const l=1/(length*scale)
    const X=l*(cs*nx+sn*nz),Y=ny/length,Z=l*(cs*nz-sn*nx)
    const n=m.pos.length/3
    const vCount=d?4:3
    for (let i=0;i<vCount;i++) {
      const v=i===0?a:i===1?b:i===2?c:d
      const x=tx+cs*v[0]+sn*v[2],y=ty+scale*v[1],z=tz+cs*v[2]-sn*v[0]
      m.pos.push(x,y,z)
      m.col.push(tint.r,tint.g,tint.b)
      if(cover)m.cover.push(...cover)
      else m.cover.push(0,0,0,0)
      m.bend.push(scale*(Array.isArray(bend)?bend[i]:i>1?bend:0))
      m.normals.push(X,Y,Z)
    }
    const crop=uv?.length===4
    const u0=crop?uv[0]:0,v0=crop?uv[1]:0
    const u1=uv?uv[crop?2:0]:1,v1=uv?uv[crop?3:1]:1
    m.uv.push(u0,v0,u1,v0,d?u1:(u0+u1)*.5,v1)
    m.idx.push(n,n+1,n+2)
    if (d) {
      m.uv.push(u0,v1)
      m.idx.push(n,n+2,n+3)
    }
  }
  const quad=(a,b,c,d,ink,map,uv,bend=0)=>face(a,b,c,d,ink,map,uv,bend)
  const tri=(a,b,c,ink,map,uv,bend=0)=>face(a,b,c,null,ink,map,uv,bend)
  function repeats(tex,w,h){
    return tex ? [w*scale*36/tex.image.width,h*scale*36/tex.image.height] : null
  }
  function solid(a,b,c,d,e,f,g,h,ink,tex,w,H,D) {
    const sides=repeats(tex,w,H),caps=repeats(tex,w,D),ends=repeats(tex,D,H)
    quad(a,b,c,d,ink,tex,sides)
    quad(f,e,h,g,ink,tex,sides)
    quad(e,a,d,h,ink,tex,ends)
    quad(b,f,g,c,ink,tex,ends)
    quad(d,c,g,h,ink,tex,caps)
    quad(e,f,b,a,ink,tex,caps)
  }
  function box(x,y,z,w,h,d,ink,tex) {
    const l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5,n=z+d*.5,f=z-d*.5
    solid([l,b,n],[r,b,n],[r,t,n],[l,t,n],[l,b,f],[r,b,f],[r,t,f],[l,t,f],ink,tex,w,h,d)
  }
  function beam(a,b,width,ink,depth=width,tex) {
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
    const len=hypot(dx,dy,dz)
    if(len<1e-6)return
    let ux=dy,uy=-dx,uz=0
    if (absSq(ux,uy)<1e-8) {ux=1;uy=0}
    const k=1/hypot(ux,uy)
    ux*=k;uy*=k
    const vx=-uy*dz/len,vy=ux*dz/len,vz=(ux*dy-uy*dx)/len
    function pt(p,i,j) {
      i*=width*.5;j*=depth*.5
      return [p[0]+ux*i+vx*j,p[1]+uy*i+vy*j,p[2]+uz*i+vz*j]
    }
    solid(pt(a,-1,1),pt(a,1,1),pt(b,1,1),pt(b,-1,1),
      pt(a,-1,-1),pt(a,1,-1),pt(b,1,-1),pt(b,-1,-1),ink,tex,width,len,depth)
  }
  const absSq=(x,y)=>x*x+y*y
  function post(x,y,z,r,h,ink,top=r,n=8,tex) {
    const b=y-h*.5,t=y+h*.5,step=PI*2/n,base=[x,b,z],cap=[x,t,z]
    const uv=repeats(tex,step*r,h),end=repeats(tex,r*step,r)
    for(let i=0;i<n;i++){
      const u=i*step,v=u+step
      const a=[x+r*sin(u),b,z+r*cos(u)],d=[x+top*sin(u),t,z+top*cos(u)]
      const B=[x+r*sin(v),b,z+r*cos(v)],C=[x+top*sin(v),t,z+top*cos(v)]
      if(r<.00001) tri(d,a,C,ink,tex,uv)
        else if(top<.00001) tri(a,B,C,ink,tex,uv)
      else quad(a,B,C,d,ink,tex,uv)
        if(r>=.00001)tri(a,base,B,ink,tex,end)
        if(top>=.00001)tri(d,C,cap,ink,tex,end)
    }
  }
  function sprite(x,y,z,w,h,tex,ink='#ffffff',wind=0,yaw=0) {
    const u=cos(yaw)*w*.5,v=-sin(yaw)*w*.5,D=h*.5
    quad([x-u,y-D,z-v],[x+u,y-D,z+v],[x+u,y+D,z+v],[x-u,y+D,z-v],ink,tex,null,wind)
  }
  function glow(x,y,z,r,ink,opacity=.55){
    lamps.push([tx+cs*x+sn*z,ty+scale*y,tz+cs*z-sn*x,r*scale,color(ink),opacity])
  }
  function flush() {
    for(const [map,m] of batches) {
      if (!m.pos.length) continue
      const geo=keep(new T.BufferGeometry())
      for(const [key,data,size] of [['position',m.pos,3],['normal',m.normals,3],['color',m.col,3],['uv',m.uv,2],['bend',m.bend,1]]) {
        geo.setAttribute(key,new T.Float32BufferAttribute(data,size))
      }
      geo.setIndex(m.idx)
      geo.setAttribute('footprint',new T.Float32BufferAttribute(m.cover,4))
      const obj=new T.Mesh(geo,material(map))
      obj.castShadow=true
      obj.receiveShadow=true
      root.add(obj)
    }
    batches.clear()
  }
  function island(name,draw,{cutaway=true}={}) {
    const parent=root,list=batches,previous=cover
    // Low fittings can sit just inside the camera's aperture without
    // covering the player. Carry this flag through nested batched pieces.
    if(!cutaway)cover=[0,0,0,-1]
    root=new T.Group()
    root.name=name
    parent.add(root)
    batches=new Map()
    draw()
    flush()
    const group=root
    root=parent;batches=list;cover=previous
    return group
  }
  function spin([x,y,z],rate,draw) {
    const pivot=new T.Vector3(tx+cs*x+sn*z,ty+scale*y,tz+cs*z-sn*x)
    const object=island('Wind-powered hoist',draw)
    for(const child of object.children)child.position.sub(pivot)
    object.position.copy(pivot)
    drifters.push(()=>object.rotation.z=clock.value*PI*2*rate)
  }
  function lights() {
    if (!lamps.length) return
    const geo=keep(new T.BufferGeometry())
    const p=[],ink=[],size=[]
    for (const [x,y,z,r,c,a] of lamps) {
      p.push(x,y,z)
      ink.push(c.r*a,c.g*a,c.b*a)
      size.push(r)
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geo.setAttribute('ink',new T.Float32BufferAttribute(ink,3))
    geo.setAttribute('r',new T.Float32BufferAttribute(size,1))
    const mat=keep(new T.ShaderMaterial({
      uniforms:{rhClock:clock,rhDay:daylight,rhScale:uniforms.scale,rhPlayer:player},
      vertexShader:`attribute vec3 ink;attribute float r;
      uniform float rhScale; uniform float rhClock; uniform float rhDay; uniform vec3 rhPlayer;
      varying vec3 col;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        float k=1.-smoothstep(28.,64.,-mv.z);
        vec3 p=position-rhPlayer;
        if (p.z>.14 && p.y>.07) {
          float roof=smoothstep(1.8,4.7,p.y);
          vec2 aperture=vec2(1.45*p.x,${apertureY});
          aperture.y=max(aperture.y,0.)*(1.-.35*roof)+min(aperture.y,0.);
          k*=smoothstep(.96,1.79,length(aperture)/(1.+.35*roof));
        }
        col=ink*k*(.64-rhDay*.43)*(.975+.025*sin(rhClock*4.+position.x));
        mv.z+=.18;
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(r*rhScale/-mv.z,1.,280.);
      }`,fragmentShader:`varying vec3 col;
      void main(){
        float d=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(col*max(0.,exp(-d*d*4.)-exp(-4.)),1.);
      }`,transparent:true,blending:T.AdditiveBlending,depthWrite:false
    }))
    const dots=new T.Points(geo,mat)
    dots.renderOrder=3
    world.add(dots)
    // Warm falloff on wet cobbles and doorways. A shared irradiance map
    // avoids a per-pixel lighting loop over every wick and window in town.
    lighting.value=texture('dunlinLamps',880,480,(ctx,W,H)=>{
      ctx.fillStyle='black';ctx.fillRect(0,0,W,H)
      ctx.globalCompositeOperation='screen'
      for(const [x,y,z,r,c,a] of lamps){
        const u=x*8+W*.42,v=z*8+H/2,R=8*(r*1.41+1.27)
        const g=ctx.createRadialGradient(u,v,0,u,v,R)
        g.addColorStop(0,'#ffc569')
        g.addColorStop(.57,'#a45c22')
        g.addColorStop(1,'#501b0400')
        ctx.fillStyle=g;ctx.globalAlpha=Math.min(.74,a<.28?a*.48:a)
        ctx.fillRect(u-R,v-R,2*R,2*R)
      }
    })
    lighting.value.magFilter=T.LinearFilter
  }
  return {texture,quad,tri,sprite,beam,post,box,glow,rr,random,pick,frame,spin,island,flush,building,
    finish(){flush();lights()},
    update(){for (const f of drifters)f()}}
}
