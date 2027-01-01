// Three districts of Sunbreak. Distances are measured along the course so
// the glass vault, its end hoops and the projected blue light line up.
export function createLandmarks(T,scene,curve) {
  const {PI,cos,sin,abs}=Math, tau=2*PI
  const V=(x,y,z)=>new T.Vector3(x,y,z),length=curve.getLength()
  const steel=0x15304e,cyan=0x30faff,gold=0xffbf18,white=0xfff5d8,red=0xff3f34
  let seed=2763
  const rand=(a,b)=>a+(b-a)*((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  function frame(k){
    const p=curve.getPointAt(k),d=curve.getTangentAt(k)
    const side=V(-d.z,0,d.x),y=p.y
    return {p,d,side,angle:Math.atan2(-d.x,-d.z),
      at(u,h,v=0){return p.clone().addScaledVector(side,u).addScaledVector(d,v).setY(y+h)}}
  }
  const batches=new Map(), spins=[], rays=[]
  const box=new T.BoxGeometry(),pole=new T.CylinderGeometry(1,1,1,10),stone=new T.DodecahedronGeometry(1)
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
    label.position.copy(f.at(0,y,-.62));label.rotation.y=f.angle
    part(box,steel,f.at(0,y),16.3,2.78,1.2,f.angle)
  }

  // Bore through the reef. Animated light caustics rise from the glass to
  // a bright patch at the crown. Open breaks expose the sky between tanks.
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
  section(.325,.39);section(.396,.465);section(.472,.519)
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
  const bubbles=[]
  for(let i=0;i<540;i++){
    const k=rand(.33,.514)
    if(k>.389&&k<.397 || k>.463&&k<.473)continue
    bubbles.push(...frame(k).at((i%2?-1:1)*rand(6.8,9.74),rand(0,10)).toArray())
  }
  const bg=new T.BufferGeometry()
  bg.setAttribute('position',new T.Float32BufferAttribute(bubbles,3))
  scene.add(new T.Points(bg,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock:time},
    vertexShader:`
      uniform float clock;
      varying float fade;
      void main(){
        vec3 p=position;
        p.y=mod(p.y+clock*(.93+.26*sin(p.z)),9.);
        p.x+=.22*sin(p.y+p.z+clock);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp((108.+73.*sin(p.z))/max(.2,-mv.z),1.,20.);
        fade=smoothstep(.8,2.1,p.y)*(1.-smoothstep(6.9,8.9,p.y));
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
  const cape=frame(.171).at(39,0)
  islet(cape,16,8)
  const tower=(y,r,h,c,lit=false)=>part(pole,c,cape.clone().setY(y),r,h,r,0,lit)
  tower(8.8,9.83,2,steel);tower(10.1,8.66,1,gold)
  for(let i=0;i<7;i++){
    const y=12.6+4.21*i,r=7.04-.43*i
    tower(y,r,4.26,i%2?white:red)
    if(i%2===0)for(let j=0;j<5;j++){
      const a=j*tau/5
      part(box,steel,V(cape.x+sin(a)*r,y,cape.z+cos(a)*r),1.32,2.23,.22,a)
      part(box,gold,V(cape.x+sin(a)*(r+.16),y,cape.z+cos(a)*(r+.16)),.91,1.74,.16,a,true)
    }
  }
  tower(40.13,5.63,1.1,white)
  tower(41,7.09,1.18,steel)
  tower(41.64,6.96,.31,gold)
  tower(45.31,4.18,7,steel)
  tower(45.58,4.36,5.02,0xffed80,true)
  for(let i=0;i<12;i++){
    const a=tau*i/12,b=a+tau/12
    const site=(r,y,t)=>V(cape.x+r*cos(t),y,cape.z+r*sin(t))
    link(site(6.65,41.5,a),site(6.65,43.47,a),.113,white)
    link(site(6.65,43.47,a),site(6.65,43.47,b),.13,white)
    link(site(4.44,42.83,a),site(4.44,48.65,a),.175,steel)
  }
  tower(48.91,5.69,.65,red)
  part(new T.ConeGeometry(1,1,14),red,cape.clone().setY(51.37),5.68,4.73,5.68)
  tower(54,.32,3.42,steel)
  part(stone,gold,cape.clone().setY(55.73),.96,.96,.96,0,true)
  const beams=new T.Group()
  beams.position.copy(cape).setY(45.58)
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
      for(const h of [1.15,1.84,2.53,3.22])part(pole,white,f.at(s*11.14,h),1.19,.251,1.19)
      for(let j=0;j<4;j++) {
        const from=f.at(s*(8.22+j*.84),10-j*.77)
        const to=f.at(s*(11+j*1.64),12-j*.41)
        link(from,to,.393,j%2?color:white)
      }
    }
    sign(k,name,tint,10.11)
  }
  portal(.093,'BEACON BAY',gold,'#ffbd21')
  portal(.604,'GALE RIDGE',0x77ff39,'#79ff4e')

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
  for(const k of [.592,.659,.731,.79,.871]){
    const f=frame(k),p=f.at(38,0),h=rand(32,42)
    islet(p,8.5,4.4)
    part(mast,white,p.clone().setY(h/2+2),1,h-4,1)
    for(const y of [5.1,6.8,8.5])part(pole,0x1187e1,p.clone().setY(y),2.59,.88,2.59)
    const hub=p.clone().setY(h)
    const axis=f.d.clone().multiplyScalar(-.84).addScaledVector(f.side,-.57).normalize()
    link(hub.clone().addScaledVector(axis,-2.6),hub.clone().addScaledVector(axis,3.61),1.79,white)
    const wheel=new T.Group()
    wheel.position.copy(hub).addScaledVector(axis,3.91)
    wheel.rotation.y=Math.atan2(axis.x,axis.z)
    scene.add(wheel)
    const rotor=mesh(blade,enamel,wheel)
    part(stone,red,wheel.position,2.26,2.26,2.26)
    spins.push({rotor,speed:rand(.63,1.06),phase:k*40})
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
      body.rotation.set(-.047*sin(a),f.angle+.63*cos(a),.15*cos(a*2),'YXZ')
      for(let i=0;i<attr.count;i++) {
        const reach=abs(verts[3*i])*.2
        attr.setY(i,verts[i*3+1]+reach*reach*1.61*sin(a*3-2*reach))
      }
      attr.needsUpdate=true
    }
  }}
}
