// Three districts of Sunbreak. Distances are measured along the course so
// the glass vault, its end hoops and the projected blue light line up.
export function createLandmarks(T,scene,curve,sample) {
  const {PI,cos,sin,abs}=Math, tau=2*PI
  const V=(x,y,z)=>new T.Vector3(x,y,z),length=curve.getLength()
  const steel=0x15304e,cyan=0x30faff,gold=0xffbf18,white=0xfff5d8,red=0xff3f34
  let seed=2763
  const rand=(a,b)=>a+(b-a)*((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  function frame(k){
    const p=curve.getPointAt(k),dir=curve.getTangentAt(k)
    const {yaw,pitch,roll}=sample?sample(k*length,0):{yaw:Math.atan2(-dir.x,-dir.z),pitch:0,roll:0}
    const q=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,roll,'YXZ'))
    const side=V(1,0,0).applyQuaternion(q),d=V(0,0,-1).applyQuaternion(q)
    return {p,d,side,q,angle:yaw,
      at(u,h,v=0){return V(u,h,-v).applyQuaternion(q).add(p)}}
  }
  const batches=new Map(), spins=[], rays=[]
  const box=new T.BoxGeometry(),pole=new T.CylinderGeometry(1,1,1,10),stone=new T.DodecahedronGeometry(1)
  // Large silhouettes stand clear of both ribbons at the figure-eight crossover.
  const path=Array.from({length:310},(_,i)=>curve.getPointAt(i/310))
  const clear=(p,r)=>path.every(t=>(t.x-p.x)**2+(t.z-p.z)**2>r*r)
  function offshore(k,side,offset,radius) {
    const f=frame(k)
    for(const sign of [side,-side])for(let n=0;n<=4;n++){
      const p=f.at(sign*(offset+n*9),0)
      if(clear(p,radius))return p
    }
    return null
  }
  const dummy=new T.Object3D(),up=V(0,1,0)
  function part(geo,col,p,w,h,d,angle=0,glow=false){
    const key=geo.uuid+glow
    if(!batches.has(key))batches.set(key,{geo,glow,items:[]})
    dummy.position.copy(p)
    if(typeof angle==='number')dummy.rotation.set(0,angle,0)
    else dummy.quaternion.copy(angle)
    dummy.scale.set(w,h,d)
    dummy.updateMatrix()
    batches.get(key).items.push([dummy.matrix.clone(),col])
  }
  function link(a,b,r,col,lit=false){
    const delta=b.clone().sub(a)
    part(pole,col,a.clone().lerp(b,.5),r,delta.length()+.025,r,
      new T.Quaternion().setFromUnitVectors(up,delta.normalize()),lit)
  }
  const mesh=(geo,material,root=scene)=>{
    const object=new T.Mesh(geo,material)
    root.add(object)
    return object
  }
  function sign(k,title,tint,y) {
    const f=frame(k)
    const c=document.createElement('canvas')
    c.width=1024;c.height=160
    const g=c.getContext('2d')
    g.fillStyle=tint;g.fillRect(0,0,1024,160)
    g.fillStyle='#102445';g.fillRect(7,7,1010,146)
    g.fillStyle='#fff9dc';g.textAlign='center';g.font='italic 900 104px Arial'
    g.fillText(title,512,117,770)
    for(const x of [54,970]) {
      g.beginPath()
      g.arc(x,80,25,0,tau)
      g.fillStyle=tint;g.fill()
    }
    const map=new T.CanvasTexture(c)
    map.colorSpace=T.SRGBColorSpace
    const label=mesh(new T.PlaneGeometry(16,2.5),new T.MeshBasicMaterial({map}))
    label.position.copy(f.at(0,y,-.62));label.quaternion.copy(f.q)
    part(box,steel,f.at(0,y),16.3,2.78,1.2,f.q)
  }

  // Bore through the reef. Animated light caustics rise from the glass to
  // a bright patch at the crown. The vault seals as the road dives below sea level.
  const time={value:0}
  const glass=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{clock:time},
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      varying vec2 st;
      uniform float clock;
      void main(){
        float top=sin(st.x*3.14159265);
        vec2 q=st*vec2(21.,.61);
        q+=.54*sin(q.yx*1.35+clock*.5);
        float water=sin(q.x+q.y*.47+clock*.32)+sin(q.y*.9-clock*.35)+.56*sin(q.x*1.65-q.y*1.28);
        float glow=pow(max(0.,1.-abs(water)*.49),5.);
        vec3 color=mix(vec3(.008,.019,.146),vec3(.015,.53,.66),top*top);
        color+=vec3(.11,.39,.35)*glow*(.23+.77*top);
        color+=vec3(.015,.11,.12)*pow(.5+.5*sin(q.y*1.3+clock*.26+top),8.);
        float shaft=sin(q.y*.62-4.*top-clock*.44)+.31*sin(q.y*1.56-top*8.-clock*.74);
        color+=vec3(.08,.21,.26)*smoothstep(.81,1.31,shaft)*top;
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }
    `
  })
  function section(start,end) {
    const vertices=[],uv=[],indices=[]
    const rows=Math.ceil((end-start)*length/2.9)
    const point=(f,j)=>f.at(11.15*cos(j*PI/16),-.3+13.26*sin(j*PI/16))
    for(let i=0;i<=rows;i++){
      const k=start+(end-start)*i/rows,f=frame(k)
      for(let j=0;j<=16;j++){
        vertices.push(...point(f,j).toArray())
        uv.push(j/16,k*length)
        const n=i*17+j
        if(i<rows&&j<16)indices.push(n,n+1,n+17,n+1,n+18,n+17)
      }
      if(i===0 || i===rows || i%5===0){
        const rim=i===0||i===rows
        for(let j=0;j<16;j++){
          const a=point(f,j),b=point(f,j+1)
          link(a,b,rim?.51:.156,steel)
          link(a.addScaledVector(f.d,rim?-.44:-.143),b.addScaledVector(f.d,rim?-.44:-.143),rim?.202:.068,rim?cyan:0x47a2ff,true)
        }
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(indices)
    mesh(g,glass)
  }
  section(.325,.519)
  sign(.324,'MANTA REEF','#45ffef',10.02)

  // Sculpt both wings as a single rippling surface, with a long tapering
  // tail and paired cephalic fins. The underside is visible from the road.
  const mantaMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  function ray(k,size,phase) {
    const f=frame(k),geo=new T.BufferGeometry(),verts=[],colors=[],ids=[],color=new T.Color()
    function push(x,y,z,c){
      verts.push(x,y,z);colors.push(...color.setHex(c).toArray())
      return verts.length/3-1
    }
    for(let i=0;i<=20;i++) {
      const u=i/10-1,b=abs(u)
      for(let j=0;j<=7;j++){
        const s=j/7
        const front=-2.37+1.8*b+b*b
        const z=front+(2.78-2.51*b-front)*(s*.95)
        const rim=j===0||j===7||b>.92
        const c=rim?0x3ffaff:b<.25?0xc9ffff:b<.57?0x3284b9:0x182859
        const n=push(u*5,-.43*sin(s*PI)*(1-b),z,c)
        if(i<20&&j<7)ids.push(n,n+1,n+8,n+8,n+1,n+9)
      }
    }
    for(const side of [-1,1]){
      const n=push(.34*side,0,-1.92,0xcaffff)
      push(1.14*side,0,-1.87,0x42fafa)
      push(.89*side,.15,-3.31,0x0f3872)
      ids.push(n,n+1,n+2)
    }
    const tail=push(-.17,0,1.95,0x20338b)
    push(.17,0,1.95,0x20338b);push(0,.17,6.52,0x82ffff)
    ids.push(tail,tail+1,tail+2)
    const attr=new T.Float32BufferAttribute(verts,3)
    geo.setAttribute('position',attr)
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setIndex(ids)
    const body=mesh(geo,mantaMat)
    body.scale.setScalar(size)
    rays.push({f,phase,body,attr,verts})
  }
  ray(.351,1.18,0);ray(.378,.72,2.1);ray(.414,1.24,4.5);ray(.446,.85,4);ray(.497,1.1,2.9)

  // Bubbles collect at the tank edges. Quads are discarded outside the rim.
  const bubbles=[],altitudes=[]
  for(let i=0;i<540;i++){
    const k=rand(.33,.514)
    const f=frame(k)
    bubbles.push(...f.at((i%2?-1:1)*rand(6.8,9.74),rand(0,10)).toArray())
    altitudes.push(f.p.y)
  }
  const bg=new T.BufferGeometry()
  bg.setAttribute('position',new T.Float32BufferAttribute(bubbles,3))
  bg.setAttribute('floorY',new T.Float32BufferAttribute(altitudes,1))
  scene.add(new T.Points(bg,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock:time},
    vertexShader:`
      uniform float clock;
      attribute float floorY;
      varying float fade;
      void main(){
        vec3 p=position;
        float h=mod(p.y-floorY+clock*(.93+.26*sin(p.z)),9.);
        p.y=floorY+h;
        p.x+=.22*sin(p.y+p.z+clock);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp((108.+73.*sin(p.z))/max(.2,-mv.z),1.,20.);
        fade=smoothstep(.8,2.1,h)*(1.-smoothstep(6.9,8.9,h));
        gl_Position=projectionMatrix*mv;
      }
    `,
    fragmentShader:`
      varying float fade;
      void main(){
        float r=length(gl_PointCoord-.5);
        if(r>.48)discard;
        float rim=smoothstep(.27,.43,r);
        float spot=1.-smoothstep(.035,.132,length(gl_PointCoord-vec2(.37,.29)));
        gl_FragColor=vec4(.55,1.,1.,(.1+.5*rim+.81*spot)*fade);
      }
    `
  })))

  // Small reef fish ride the current in alternating schools above the karts.
  // Each instance carries a local axis and phase so the tail can flutter in
  // the vertex shader without updating a matrix per fish every frame.
  const fish=new T.BufferGeometry()
  fish.setAttribute('position',new T.Float32BufferAttribute([
    -.8,0,0, -.1,.38,0, .62,0,0, -.1,-.34,0, -.24,0,.29, -.24,0,-.29,
    1.06,.39,0, 1.06,-.39,0, -.08,.61,-.08, .46,.17,-.06
  ],3))
  fish.setIndex([0,1,4,1,2,4,2,3,4,3,0,4,1,0,5,2,1,5,3,2,5,0,3,5,2,6,7,1,8,9])
  const school=new T.InstancedMesh(fish,new T.ShaderMaterial({
    uniforms:{clock:time},side:T.DoubleSide,
    vertexShader:`
      uniform float clock;
      varying vec3 paint;
      void main() {
        vec3 p=position;
        float a=clock*1.87+instanceMatrix[3].z*.12;
        p.z+=smoothstep(-.4,1.,p.x)*sin(a*6.-p.x*2.)*.26;
        paint=instanceColor*mix(1.24,.51,clamp(p.y+.45,0.,1.));
        if(p.x>.78)paint=vec3(1.,.92,.34);
        p.x+=2.7*sin(a*.55);
        p.y+=.44*sin(a+p.x*.31);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 paint;
      void main(){
        gl_FragColor=vec4(paint,1.);
        #include <colorspace_fragment>
      }`
  }),7*19)
  for(let i=0;i<7;i++){
    const f=frame(.342+i*.0268),s=i%2?1:-1
    for(let j=0;j<19;j++){
      dummy.position.copy(f.at(s*(3.4+rand(-1.95,1.95)),rand(5.7,8.6),rand(-5.7,5.7)))
      dummy.quaternion.copy(f.q);dummy.rotateY((s<0?PI:0)+rand(-.46,.46))
      dummy.scale.setScalar(rand(.41,.92))
      dummy.updateMatrix()
      school.setMatrixAt(i*19+j,dummy.matrix)
      school.setColorAt(i*19+j,new T.Color([0xff6e4d,0xffc518,0x6dffea][i%3]))
    }
  }
  scene.add(school)
  // Branches of glowing staghorn coral on the retaining lip.
  for(let i=0;i<47;i++){
    const f=frame(.329+i*.004),s=i%2?1:-1
    const h=rand(1.45,3.52),tint=[0xfd5180,0xffb52a,0x25f8ee,0xb96fff][i%4]
    const node=(u,v)=>f.at(s*(9.78+u),.3+v*h)
    const root=node(0,0),tip=node(-.17,1)
    link(root,tip,.104,tint,true)
    for(const a of [-1,1]){
      const elbow=node(.21*a,.57).addScaledVector(f.d,a)
      link(node(0,.3),elbow,.111,tint,true)
      link(elbow,elbow.clone().add(V(0,h*.39,0)),.085,tint,true)
    }
    part(stone,tint,tip,.153,.25,.153,f.q,true)
  }

  function islet(p,r,h) {
    const center=p.clone().setY(h*.5-2)
    part(pole,0xdd7841,center,r,h+4,r)
    part(pole,0xffcc71,p.clone().setY(h-.96),r+.42,1.12,r+.42)
    part(pole,0x65cd42,p.clone().setY(h-.24),r+.66,.61,r+.66)
    for(let j=0;j<13;j++){
      const a=tau*j/13,s=rand(2.4,5.2)
      const foot=V(p.x+r*cos(a),-2,p.z+r*sin(a))
      part(stone,j%2?0xc96036:0xffad53,foot,s,rand(4,h+2),s,a)
      part(stone,white,foot.clone().setY(-3.46),s*1.63,.47,s*1.63,a)
    }
  }
  // A striped beacon built on its own volcanic plug. The sweep is translucent
  // geometry with a fading tip, rather than a dynamic light per structure.
  const cape=offshore(.164,1,43,35)||frame(.164).at(55,0)
  const rise=Math.max(0,frame(.164).p.y-3)
  islet(cape,16,8+rise)
  const tower=(y,r,h,c,lit=false)=>part(pole,c,cape.clone().setY(y+rise),r,h,r,0,lit)
  tower(8.8,9.83,2,steel);tower(10.1,8.66,1,gold)
  for(let i=0;i<7;i++){
    const y=12.6+4.21*i,r=7.04-.43*i
    tower(y,r,4.26,i%2?white:red)
    if(i%2===0)for(let j=0;j<5;j++){
      const a=j*tau/5
      part(box,steel,V(cape.x+sin(a)*r,y+rise,cape.z+cos(a)*r),1.32,2.23,.22,a)
      part(box,gold,V(cape.x+sin(a)*(r+.16),y+rise,cape.z+cos(a)*(r+.16)),.91,1.74,.16,a,true)
    }
  }
  tower(40.13,5.63,1.1,white)
  tower(41,7.09,1.18,steel)
  tower(41.64,6.96,.31,gold)
  tower(45.31,4.18,7,steel)
  tower(45.58,4.36,5.02,0xffed80,true)
  for(let i=0;i<12;i++){
    const a=tau*i/12,b=a+tau/12
    const site=(r,y,t)=>V(cape.x+r*cos(t),y+rise,cape.z+r*sin(t))
    link(site(6.65,41.5,a),site(6.65,43.47,a),.113,white)
    link(site(6.65,43.47,a),site(6.65,43.47,b),.13,white)
    link(site(4.44,42.83,a),site(4.44,48.65,a),.175,steel)
  }
  tower(48.91,5.69,.65,red)
  part(new T.ConeGeometry(1,1,14),red,cape.clone().setY(51.37+rise),5.68,4.73,5.68)
  tower(54,.32,3.42,steel)
  part(stone,gold,cape.clone().setY(55.73+rise),.96,.96,.96,0,true)
  const beams=new T.Group()
  beams.position.copy(cape).setY(45.58+rise)
  scene.add(beams)
  const beamMaterial=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:'varying float a;void main(){a=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying float a;void main(){gl_FragColor=vec4(1.,.85,.36,.51*pow(1.-a,1.7));}'
  })
  const shaft=new T.CylinderGeometry(13,1.91,106,16,1,true)
  for(const side of [-1,1]){
    const beam=mesh(shaft,beamMaterial,beams)
    beam.rotation.z=-side*1.62;beam.position.set(54*side,-2.57,0)
  }

  function portal(k,name,color,tint) {
    const f=frame(k)
    for(const s of [-1,1]){
      const a=f.at(s*11.14,0),b=f.at(s*11.14,6.22),c=f.at(s*7.58,10.13)
      link(a,b,.91,steel);link(b,c,.91,steel)
      const forward=p=>p.clone().addScaledVector(f.d,-.81)
      link(forward(a),forward(b),.354,color,true)
      link(forward(b),forward(c),.354,color,true)
      for(const h of [1.15,1.84,2.53,3.22])part(pole,white,f.at(s*11.14,h),1.19,.251,1.19,f.q)
      for(let j=0;j<4;j++) {
        const from=f.at(s*(8.22+j*.84),10-j*.77)
        const to=f.at(s*(11+j*1.64),12-j*.41)
        link(from,to,.393,j%2?color:white)
      }
    }
    sign(k,name,tint,10.11)
  }
  portal(.093,'BEACON BAY',gold,'#ffbd21')
  portal(.579,'GALE RIDGE',0xfa7cff,'#fa7cff')

  // The regatta is marked by giant carp kites. The mouth is tethered to
  // the spar while the body and the split silk tail billow across the road.
  const kiteMaterial=new T.ShaderMaterial({
    uniforms:{clock:time},side:T.DoubleSide,
    vertexShader:`
      uniform float clock;
      varying vec2 st;varying float shade;varying vec3 paint;
      void main(){
        vec3 p=position;
        float a=clock*3.6+instanceMatrix[3].x*.29-p.x*.67;
        p.y+=p.x*(sin(a)*.086+.064);
        p.z+=p.x*(cos(a*1.12)*.116);
        shade=.72+.23*position.y;
        st=uv;paint=instanceColor;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 st;varying float shade;varying vec3 paint;
      void main(){
        vec3 c=paint;
        float u=st.x,v=fract(st.y*2.+.25);
        float eye=length(vec2((u-.142)*3.5,v-.25));
        if (u<.052 || (u>.233 && u<.283) || (u>.635 && u<.67))c=vec3(1.,.88,.56);
        if(u>.304 && u<.623){
          vec2 q=st*vec2(13.,12.);
          q.x+=floor(q.y)*.5;
          float arc=fract(q.x+.32*cos(fract(q.y)*6.283));
          if(arc<.16)c=mix(c,vec3(1.),.67);
        }
        if (eye<.183)c=vec3(1.,.92,.68);
        if (eye<.131)c=vec3(.017,.022,.089);
        if (length(vec2((u-.132)*3.5,v-.211))<.049)c=vec3(1.);
        gl_FragColor=vec4(c*shade,1.);
        #include <colorspace_fragment>
      }`
  })
  const kiteGeo=new T.BufferGeometry(),shell=[],skin=[],tri=[]
  const bands=[[0,.86],[.055,.86],[.145,1.27],[.31,1.42],[.49,1.22],[.665,.74],[.78,.54],[1,1.47]]
  bands.forEach(([u,r],i)=>{
    for(let j=0;j<=20;j++){
      const a=j*tau/20,n=i*21+j
      shell.push(u*9.6-(u===1?1.51*abs(cos(a)):0),sin(a)*r,cos(a)*r*(u===1?.19:.85))
      skin.push(u,j/20)
      if(i&&j)tri.push(n-22,n-21,n,n,n-1,n-22)
    }
  })
  kiteGeo.setAttribute('position',new T.Float32BufferAttribute(shell,3))
  kiteGeo.setAttribute('uv',new T.Float32BufferAttribute(skin,2))
  kiteGeo.setIndex(tri)
  const kites=new T.InstancedMesh(kiteGeo,kiteMaterial,9)
  for(let i=0;i<9;i++){
    const f=frame(.107+i*.022),s=i%2?-1:1
    const h=9.3+(i%3)*1.26,col=[red,0x1990ff,gold,0xfa489e,0x04d9a6][i%5]
    const tip=f.at(12.36*s,h+1.26)
    link(f.at(12.36*s,-1),tip,.191,steel)
    part(stone,gold,tip,.52,.52,.52,f.q,true)
    for(const y of [-.74,.74])link(tip,f.at(9.09*s,h+y),.048,white)
    dummy.position.copy(f.at(s*9.09,h));dummy.quaternion.copy(f.q)
    if(s>0)dummy.rotateY(PI)
    dummy.scale.setScalar(1)
    dummy.updateMatrix()
    kites.setMatrixAt(i,dummy.matrix)
    kites.setColorAt(i,new T.Color(col))
  }
  scene.add(kites)

  // The last descent passes through a split helix. The two ribbons wind
  // around the road at a constant radius and join on the tips of the fins.
  const amethyst=0x8149fb, pink=0xff4bc5
  for(let i=0;i<=52;i++){
    const f=frame(.801+i*.071/52)
    for(const s of [-1,1]){
      const n=i/52*4*PI+(s>0?0:PI),tint=s>0?gold:pink
      const ring=(a,r)=>f.at(s*r*cos(a),2.2+r*sin(a))
      if(i%4===0){
        for(let j=0;j<6;j++) {
          const a=j*PI/12,b=(j+1)*PI/12
          link(ring(a,11.9),ring(b,11.9),.39,amethyst)
          link(ring(a,11.52),ring(b,11.52),.121,j%2?tint:white,true)
        }
        link(ring(0,11.9),f.at(s*11.9,-.77),.47,steel)
        for(let j=0;j<3;j++){
          const a=(j+1)*PI/9
          link(ring(a,11.9),ring(a+.065,16.2-j*1.22),.62,j===1?pink:gold,true)
        }
      }
      if(i<52){
        const next=frame(.801+(i+1)*.071/52),a=n+4*PI/52
        for(const r of [12.21,12.85]){
          const tip=next.at(r*cos(a),2.2+r*sin(a))
          link(f.at(r*cos(n),2.2+r*sin(n)),tip,r<12.5?.35:.134,r<12.5?tint:white,true)
        }
      }
    }
  }

  // Thin swept blades share one indexed mesh and pivot about the nacelle.
  const xyz=[],tints=[],indices=[],color=new T.Color()
  for(let i=0;i<3;i++){
    const a=i*tau/3
    const sections=[[0,-.5,.36],[3,-1.48,1.1],[13,-.693,1.26],[17,.17,1.43],[21,1.06,1.58]]
    for(let j=0;j<sections.length-1;j++){
      const n=xyz.length/3
      const tint=j===3?red:j===2?gold:white
      for(const [p,side] of [[j,1],[j,2],[j+1,1],[j+1,2]]){
        const x=sections[p][side],y=sections[p][0]
        xyz.push(x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),x*.18)
        tints.push(...color.setHex(tint).toArray())
      }
      indices.push(n,n+1,n+2,n+2,n+1,n+3)
    }
  }
  const blade=new T.BufferGeometry()
  blade.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  blade.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  blade.setIndex(indices);blade.computeVertexNormals()
  const enamel=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  const mast=new T.CylinderGeometry(1.05,2.51,1,12)
  for(const k of [.564,.607,.665,.703,.799,.879]){
    const f=frame(k),p=offshore(k,k<.75?-1:1,40,37),h=rand(26,33)+Math.max(f.p.y,7)
    if(!p)continue
    islet(p,8.5,4.4)
    part(mast,white,p.clone().setY(h/2+2),1,h-4,1)
    for(const y of [5.1,6.8,8.5])part(pole,0x1187e1,p.clone().setY(y),2.59,.88,2.59)
    const hub=p.clone().setY(h)
    const axis=f.d.clone().multiplyScalar(-.84).addScaledVector(f.side,-.57).setY(0).normalize()
    link(hub.clone().addScaledVector(axis,-2.6),hub.clone().addScaledVector(axis,3.61),1.79,white)
    const wheel=new T.Group()
    wheel.position.copy(hub).addScaledVector(axis,3.91)
    wheel.rotation.y=Math.atan2(axis.x,axis.z)
    scene.add(wheel)
    const rotor=mesh(blade,enamel,wheel)
    part(stone,red,wheel.position,2.26,2.26,2.26)
    spins.push({rotor,speed:rand(.63,1.06),phase:k*40})
  }
  // A fleet of racing dirigibles hangs just above the upper switchbacks.
  // The gondola, fins and handrails all share the track's static batches.
  const balloon=new T.SphereGeometry(1,24,14)
  for(const [k,side,tint] of [[.613,1,pink],[.675,-1,gold],[.763,1,0x00b3ff],[.902,-1,red]]){
    const f=frame(k),p=offshore(k,side,27,22)
    if(!p)continue
    p.y=f.p.y+18
    const yaw=f.angle+.87*side
    const q=new T.Quaternion().setFromAxisAngle(up,yaw)
    const at=(x,y,z)=>V(x,y,z).applyQuaternion(q).add(p)
    part(balloon,tint,p,6,6,15,yaw)
    part(balloon,white,at(0,-.51,.3),6.04,5.63,14.23,yaw)
    part(balloon,steel,at(0,-1.33,.41),5.83,4.5,13.7,yaw)
    for(const z of [-9,-4.5,4.5,9]){
      const r=Math.sqrt(1-z*z/225)
      const hoop=q.clone().multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),PI/2))
      part(pole,gold,at(0,0,z),r*6.29,.39,r*6.29,hoop)
    }
    for(const s of [-1,1]){
      part(box,tint,at(s*3.9,0,11.42),7.9,.56,4.27,yaw)
      part(box,white,at(s*7.74,0,11.42),.77,.61,4.37,yaw)
      for(const z of [-3,3])link(at(s*1.35,-7.5,z),at(s*3.65,-4,z*1.6),.098,steel)
    }
    part(box,tint,at(0,3.5,11.42),.51,6.49,4.27,yaw)
    part(box,white,at(0,6.48,11.42),.57,.83,4.37,yaw)
    part(box,steel,at(0,-8,0),3.19,1.97,7.6,yaw)
    part(box,gold,at(0,-8.83,0),3.27,.45,7.7,yaw)
    for(let i=-2;i<=2;i++)part(box,cyan,at(0,-7.84,i*1.36),3.22,.91,.96,yaw,true)
    const engine=new T.Group()
    engine.position.copy(at(0,0,15.2));engine.quaternion.copy(q);scene.add(engine)
    const prop=mesh(blade,enamel,engine)
    prop.scale.setScalar(.182)
    part(stone,gold,engine.position,.79,.79,.79)
    spins.push({rotor:prop,speed:4.2,phase:k*6})
  }
  for(const {geo,glow,items} of batches.values()){
    const mat=glow?new T.MeshBasicMaterial():new T.MeshLambertMaterial({flatShading:true})
    const batch=new T.InstancedMesh(geo,mat,items.length)
    items.forEach(([m,c],i)=>{batch.setMatrixAt(i,m);batch.setColorAt(i,color.setHex(c))})
    scene.add(batch)
  }
  batches.clear()
  return {update(dt,t){
    time.value=t
    beams.rotation.y=t*.81
    for(const {rotor,speed,phase} of spins)rotor.rotation.z=t*speed+phase
    for(const {f,phase,body,attr,verts} of rays) {
      const a=t*.63+phase
      body.position.copy(f.at(sin(a)*3.11,7.81+.61*cos(2*a),2.61*cos(a)))
      body.quaternion.copy(f.q)
      body.rotateY(.63*cos(a));body.rotateX(-.047*sin(a));body.rotateZ(.15*cos(a*2))
      for(let i=0;i<attr.count;i++) {
        const reach=abs(verts[3*i])*.2
        attr.setY(i,verts[i*3+1]+reach*reach*1.61*sin(a*3-2*reach))
      }
      attr.needsUpdate=true
    }
  }}
}
