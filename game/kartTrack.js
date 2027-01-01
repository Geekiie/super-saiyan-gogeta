// Sunbreak GP. The lower and upper passes through the bay cross at the
// origin. Sample the same banked road frame for the track and its occupants.
export function createKartTrack(T,scene) {
  const {PI,cos,sin} = Math, tau=PI*2
  let seed=9584
  const rnd=(a=0,b=1)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pick=list=>list[Math.floor(rnd(0,list.length))]
  const v=(x,y,z)=>new T.Vector3(x,y,z)
  const plan=new T.CatmullRomCurve3([
    [245,0],[245,-35],[243,-66],[230,-95],[205,-116],[171,-124],
    [140,-116],[110,-96],[81,-86],[53,-70],[28,-39],[0,0],
    [-29,39],[-59,61],[-92,73],[-123,98],[-154,117],[-188,118],
    [-219,101],[-235,73],[-236,42],[-222,8],[-221,-22],
    [-235,-54],[-235,-86],[-219,-113],[-188,-128],[-155,-125],
    [-122,-105],[-94,-89],[-65,-79],[-32,-49],[0,0],
    [30,40],[62,62],[96,65],[132,59],[166,74],[197,90],
    [222,88],[239,69],[245,42]
  ].map(([x,z])=>v(x,0,z)),true)
  plan.arcLengthDivisions=2600
  const crests=[[0,0],[.039,0],[.122,21],[.17,11],[.227,31],[.313,6],
    [.332,5],[.403,-21],[.46,-15],[.511,5],[.558,9],[.642,54],
    [.691,39],[.765,64],[.847,27],[.875,30],[.957,0],[1,0]]
  function elevation(t) {
    const j=crests.findIndex(([u])=>u>t)
    const [a,lo]=crests[j-1],[b,hi]=crests[j]
    return lo+(hi-lo)*(.5-.5*cos(PI*(t-a)/(b-a)))
  }
  const points=Array.from({length:640},(_,i)=>plan.getPointAt(i/640).setY(elevation(i/640)))
  const curve=new T.CatmullRomCurve3(points,true)
  curve.arcLengthDivisions=2400
  curve.updateArcLengths()
  const length=curve.getLength(),pads=[
    {at:.116,side:-4.8},{at:.238,side:4.4},{at:.377,side:-3.8},
    {at:.542,side:5.1},{at:.702,side:-4.4},{at:.845,side:3.7}
  ]
  for(const p of pads) {p.half=1.9;p.depth=3.8}
  const wrap=t=>t-Math.floor(t)
  const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
  const heading=d=>Math.atan2(-d.x,-d.z)
  const turn=(a,b)=>Math.atan2(sin(b-a),cos(b-a))
  // A moving average of curvature banks the road before the apex. This
  // also rounds out joins between adjacent spline sections at high speed.
  const banks=Array.from({length:800},(_,i)=>{
    const yaw=d=>heading(curve.getTangentAt(wrap(i/800+d/length)))
    return clamp(.6*turn(yaw(-11),yaw(11))+.19*turn(yaw(-21),yaw(21)),-.46,.46)
  })
  const bankAt=i=>banks[(i+800)%800]
  const filtered=banks.map((_,i)=>(bankAt(i-2)+4*bankAt(i-1)+6*bankAt(i)+4*bankAt(i+1)+bankAt(i+2))/16)
  const quarter=new T.Quaternion().setFromAxisAngle(v(0,1,0),PI/2)
  function frame(t) {
    t=wrap(t)
    const p=curve.getPointAt(t),d=curve.getTangentAt(t)
    const n=t*800,i=Math.floor(n),s=n-i
    const roll=filtered[i]*(1-s)+filtered[(i+1)%800]*s
    const yaw=heading(d),pitch=Math.asin(clamp(d.y,-1,1))
    const q=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,roll,'YXZ'))
    return {p,d,yaw,pitch,roll,q,side:v(1,0,0).applyQuaternion(q),normal:v(0,1,0).applyQuaternion(q)}
  }
  function at({p,d,side,normal},offset,y=0,ahead=0){
    return p.clone().addScaledVector(side,offset).addScaledVector(normal,y).addScaledVector(d,ahead)
  }
  function sample(dist,side=0){
    const f=frame(dist/length)
    const {x,y,z}=at(f,side)
    return {x,y,z,yaw:f.yaw,pitch:f.pitch,roll:f.roll}
  }

  function texture(w,h,draw){
    const c=document.createElement('canvas')
    c.width=w;c.height=h
    draw(c.getContext('2d'),w,h)
    const tex=new T.CanvasTexture(c)
    tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=4
    return tex
  }
  scene.background=new T.Color(0x65cfff)
  scene.fog=new T.Fog(0xa1e2ff,165,655)
  scene.add(new T.HemisphereLight(0xfffcff,0xa3c2ee,2.07))
  const sun=new T.DirectionalLight(0xffedc6,2.48)
  sun.position.set(-155,300,129)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-316,right:316,top:282,bottom:-282,near:4,far:740})
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.normalBias=.079
  sun.shadow.bias=-.00012
  scene.add(sun)
  const sky=texture(2048,768,(c,w,h)=>{
    const grad=c.createLinearGradient(0,90,0,393)
    for(const [k,col] of [[0,'#0c65ee'],[.56,'#229eff'],[.83,'#57c4ff'],[1,'#cefbff']]) grad.addColorStop(k,col)
    c.fillStyle=grad;c.fillRect(0,0,w,h)
    for(let i=0;i<36;i++){
      const x=rnd(0,w),y=rnd(229,373),r=rnd(12,44)
      for(let j=-3;j<=3;j++){
        const s=r*rnd(.43,1.36)*(1-Math.abs(j)*.18)
        for(const b of [-2048,0,2048]) {
          c.beginPath()
          c.ellipse(x+j*r*.54+b,y-s*.52,s*1.25,s,0,0,tau)
          c.fillStyle='#fffef7';c.fill()
        }
      }
      for(const b of [-2048,0,2048]){
        c.beginPath();c.ellipse(x+b,y+r*.26,r*2.24,r*.283,0,0,tau)
        c.fillStyle='#d9f3ff';c.fill()
      }
    }
  })
  const dome=new T.Mesh(new T.SphereGeometry(730,48,28),new T.MeshBasicMaterial({map:sky,side:T.BackSide,depthWrite:false,fog:false}))
  dome.renderOrder=-10
  scene.add(dome)
  const cube=new T.BoxGeometry(),cone=new T.CylinderGeometry(.68,1,1,9)
  const trunk=new T.CylinderGeometry(.83,1,1,7)
  const rock=new T.DodecahedronGeometry(.5),leaf=new T.OctahedronGeometry(.5)
  const batches=new Map(),dummy=new T.Object3D(),up=v(0,1,0)
  const ink=0x142949,white=0xfffcf1,red=0xf3254a,gold=0xffb814,blue=0x006fea,cyan=0x1ae1ff
  const team=[red,white,gold,blue,cyan,0x963dff,0xf546ac,0x72c943]
  function add(shape,color,p,w,h,d,ry=0,rx=0,rz=0,cast=false,rot=null){
    const key=shape.uuid+cast
    if(!batches.has(key))batches.set(key,{shape,cast,items:[]})
    dummy.position.copy(p)
    dummy.scale.set(w,h,d)
    if(rot)dummy.quaternion.copy(rot)
    else dummy.rotation.set(rx,ry,rz,'YXZ')
    dummy.updateMatrix()
    batches.get(key).items.push([dummy.matrix.clone(),color])
  }
  function pole(color,a,b,r) {
    const diff=b.clone().sub(a)
    add(trunk,color,a.clone().lerp(b,.5),r,diff.length(),r,0,0,0,true,new T.Quaternion().setFromUnitVectors(up,diff.normalize()))
  }
  function box(f,c,l,y,s,w,h,d,shadow=false,tilt=0) {
    const q=f.q.clone().multiply(quarter)
    if(tilt)q.multiply(new T.Quaternion().setFromAxisAngle(v(1,0,0),tilt))
    add(cube,c,at(f,l,y,s),w,h,d,0,0,0,shadow,q)
  }
  function road(base,paint,trim,night=false){
    const asphalt=texture(768,1024,(c,w,h)=>{
    c.fillStyle=base;c.fillRect(0,0,w,h)
    for(let i=0;i<52000;i++){
      c.fillStyle=pick(['#131a272a','#d4e1f92b','#1518382a'])
      c.fillRect(rnd(0,w),rnd(0,h),rnd(.3,2.4),rnd(.5,3.7))
    }
    for(let i=0;i<50;i++) {
      c.fillStyle='#181c2b0b'
      c.fillRect(rnd(0,w),0,rnd(1,14),h)
    }
    for(const x of [30,w-30]){
      c.fillStyle='#fffefa';c.fillRect(x-5,0,10,h)
      c.fillStyle=paint;c.fillRect(x-2,0,4,h)
    }
    for(const edge of [0,w]){
      c.save()
      c.translate(edge,0)
      c.scale(edge?-1:1,1)
      c.fillStyle=paint;c.fillRect(0,0,19,h)
      for(let i=0;i<16;i++){
        c.fillStyle=i%2?trim:paint
        c.beginPath();c.moveTo(38,i*64);c.lineTo(56,i*64+21)
        c.lineTo(56,i*64+47);c.lineTo(38,i*64+26);c.fill()
      }
      if(night) {
        const glow=c.createLinearGradient(18,0,180,0)
        glow.addColorStop(0,paint+'55');glow.addColorStop(1,paint+'00')
        c.fillStyle=glow;c.fillRect(18,0,162,h)
        c.strokeStyle=trim+'80';c.lineWidth=2
        for(let i=0;i<4;i++){
          c.beginPath();c.moveTo(57,256*i);c.lineTo(188,256*i+45)
          c.lineTo(384,256*i+45);c.stroke()
        }
      }
      c.restore()
    }
    for(const x of [256,512])for(let i=0;i<3;i++){
      c.fillStyle='#ffffffad';c.fillRect(x-3,i*h/3,6,92)
    }
    for(let i=0;i<3;i++) {
      c.beginPath()
      const x=rnd(101,w-101),y=rnd(80,600)
      c.moveTo(x,y)
      c.quadraticCurveTo(x+16,y+136,x+rnd(-88,88),y+320)
      c.lineWidth=5;c.strokeStyle='#141b282e';c.stroke()
    }
    })
    asphalt.wrapT=T.RepeatWrapping
    return new T.MeshLambertMaterial({map:asphalt})
  }
  function strip(l,r,y,yr,material,repeat=1,start=0,end=1,n=Math.ceil((end-start)*length/1.3)) {
    const positions=[],uv=[],indices=[]
    for(let i=0;i<=n;i++){
      const t=i/n,f=frame(start+t*(end-start))
      positions.push(...at(f,l,y).toArray(),...at(f,r,yr).toArray())
      uv.push(0,t*repeat,1,t*repeat)
      const j=i*2
      if(i<n)indices.push(j,j+1,j+2,j+2,j+1,j+3)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(indices)
    g.computeVertexNormals()
    const surface=new T.Mesh(g,material)
    surface.receiveShadow=true
    scene.add(surface)
    return surface
  }
  const ribbon=(l,r,y,...args)=>strip(l,r,y,y,...args)
  const coast=road('#4e5267','#ffac0d','#13dfee')
  const reef=road('#0c2548','#08fbea','#4f9bff',true)
  const ridge=road('#443766','#ffcc21','#ff6ccf',true)
  for(const [a,b,mat] of [[0,.319,coast],[.319,.529,reef],[.529,.917,ridge],[.917,1,coast]])
    ribbon(-9,9,0,mat,Math.round((b-a)*length/21),a,b)
  const deck=new T.MeshLambertMaterial({color:ink,side:T.DoubleSide})
  ribbon(-10.4,10.4,-1.1,deck).castShadow=true
  const sideWall=new T.MeshLambertMaterial({color:0x7fa1ce,side:T.DoubleSide})
  for(const s of [-1,1])strip(10.4*s,10.4*s,-1.1,.06,sideWall)
  const grass=new T.MeshLambertMaterial({color:0x8dda43,side:T.DoubleSide})
  const sand=new T.MeshLambertMaterial({color:0xffd576,side:T.DoubleSide})
  for(const [a,b] of [[-.071,.186],[.274,.321]])for(const s of [-1,1]) {
    strip(s*9.8,s*22,-.28,-.6,grass,1,a,b)
    strip(s*22,s*26,-.6,-1.44,sand,1,a,b)
    strip(s*26,s*25,-1.44,-11,sand,1,a,b)
  }
  // Punch a channel in the water plane around the glass tube. The water
  // remains at sea level as the road dives and resurfaces inside the reef.
  const mask=texture(1024,1024,(c,w,h)=>{
    c.fillStyle='#fff';c.fillRect(0,0,w,h)
    c.strokeStyle='#000';c.lineWidth=23.7*w/1350;c.lineJoin='round';c.beginPath()
    for(let i=0;i<=200;i++){
      const p=curve.getPointAt(.327+i*.191/200)
      c.lineTo((.5+p.x/1350)*w,(.5+p.z/1350)*h)
    }
    c.stroke()
  })
  mask.colorSpace=T.NoColorSpace
  const sea=new T.Mesh(new T.PlaneGeometry(1350,1350),new T.MeshPhongMaterial({
    color:0x00bcd6,specular:0x63e8ef,shininess:23,alphaMap:mask,alphaTest:.5
  }))
  sea.position.y=-3.4
  sea.rotation.x=-PI/2
  scene.add(sea)
  const arrows=texture(128,256,(c,w,h)=>{
    c.fillStyle='#005fff'; c.fillRect(0,0,w,h)
    for(let i=0;i<2;i++)for(let j=-1;j<3;j++) {
      c.beginPath()
      c.moveTo(i*128,128*j+111);c.lineTo(i*128+64,j*128+45);c.lineTo(i*128+128,128*j+111)
      c.lineWidth=31;c.strokeStyle='#13f5fe';c.stroke()
      c.lineWidth=14;c.strokeStyle='#e4ffff';c.stroke()
    }
    c.fillStyle='#ffdf25'
    c.fillRect(0,0,10,h);c.fillRect(w-10,0,10,h)
  })
  arrows.wrapT=T.RepeatWrapping
  const boost=new T.MeshBasicMaterial({map:arrows})
  for(const p of pads)ribbon(p.side-p.half,p.side+p.half,.032,boost,1,p.at-p.depth/length,p.at+p.depth/length,10)
  const start=frame(0)
  for(let row=0;row<2;row++)for(let i=0;i<24;i++)box(start,(row+i)%2?white:ink,(i-11.5)*.75,.018,2.25+.75*row,.75,.032,.75)
  for(let row=0;row<4;row++)for(const s of [-1,1]){
    box(start,white,2*s,.023,1-6*row,.136,.026,2.65)
    for(const d of [-1,1])box(start,white,2*s+1.25*d,.023,.59-6*row,.91,.028,.134)
  }

  // Continuous rails follow the outer edge of each banked bend. Each
  // district has its own striped curb and a luminous carriageway border.
  const livery=texture(64,1024,(c,w,h)=>{
    for(let i=0;i<16;i++){
      c.fillStyle=i%2?'#ff3356':'#fffbde';c.fillRect(0,i*64,w,64)
    }
  })
  livery.wrapT=T.RepeatWrapping
  const curb=new T.MeshLambertMaterial({map:livery,side:T.DoubleSide})
  const neon=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide})
  for(const s of [-1,1]) {
    strip(8.99*s,10.36*s,0,.065,curb,Math.round(length/48))
    strip(9.88*s,10.16*s,.065,.84,deck)
    strip(10.16*s,10.42*s,.84,.06,sideWall)
    for(const [a,b,c] of [[0,.32,0xffbf16],[.32,.529,0x00fff4],[.529,.914,0xeb5fff],[.914,1,0xffbf16]]){
      const mat=neon(c)
      strip(9.93*s,10.2*s,.84,.84,mat,1,a,b)
      strip(9.96*s,10.03*s,.33,.53,mat,1,a,b)
    }
  }
  const segments=Math.round(length/5.3)
  for(let i=0;i<segments;i++){
    const t=(i+.5)/segments,f=frame(t)
    const beach=t>.93 || t<.186 || (t>.274 && t<.315)
    for(const side of [-1,1]){
      if(beach) {
        const p=at(f,side*21,-1.6)
        const h=Math.max(1,p.y+5)
        add(cone,pick([0xd69759,0xe7a45e,0xc27a43]),p.clone().setY(p.y-h*.5),8,h,8,f.yaw)
        add(rock,0xffcf73,p,11,2.2,9,f.yaw)
      } else if((t<.315||t>.53) && i%2===0) {
        const active=t>.53
        box(f,active?0x4b2fac:blue,side*10.46,.61,0,1.32,2.46,1)
        box(f,active?0xff49b4:gold,side*10.45,1.86,0,1.35,.36,1.07)
        box(f,white,side*10.45,1.39,0,1.38,.24,1.06)
      }
    }
    if(i%5===0 && !(t>.315 && t<.53) && !(t>.68 && t<.807)) {
      box(f,ink,0,-1.41,0,3.2,1.02,21)
      for(const s of [-1,1]) {
        const a=at(f,6.5*s,-1.2)
        if(a.y<-3)continue
        const b=a.clone().setY(-5)
        pole(0x214a7c,a,b,1.65)
        if(a.y>6)pole(0x70b1d9,at(f,s*9.4,-1.29),a.clone().setY(a.y-5.5),.84)
        add(trunk,0xd5e3e9,b.setY(-3.6),3.3,2.2,3.3)
      }
    }
  }
  const finish=texture(1536,256,(c,w,h)=>{
    c.fillStyle='#0d2048';c.fillRect(0,0,w,h)
    c.fillStyle='#ffb20d';c.fillRect(0,0,w,19);c.fillRect(0,h-19,w,19)
    for(const side of [0,w-246])for(let j=0;j<4;j++)for(let i=0;i<5;i++){
      c.fillStyle=(j+i)%2?'#183165':'#fff'
      c.fillRect(side+i*49,30+j*49,49,49)
    }
    c.font='italic 900 157px Arial';c.textAlign='center'
    c.fillStyle='#fff4cb';c.fillText('SUNBREAK',630,184,755)
    c.fillStyle='#ffba11';c.fillText('GP',1144,184,192)
  })
  const chevron=texture(512,192,(c,w,h)=>{
    c.fillStyle='#101d39'; c.fillRect(0,0,w,h)
    for(let i=0;i<3;i++){
      c.beginPath();c.moveTo(28+162*i,18);c.lineTo(124+162*i,96);c.lineTo(28+162*i,174)
      c.strokeStyle='#ffdc13';c.lineWidth=46;c.stroke()
    }
  })
  const signMat=map=>new T.MeshBasicMaterial({map})
  const turnMat=signMat(chevron),finishMat=signMat(finish)
  function board(material,f,l,y,s,w,h,flip=false) {
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material)
    mesh.position.copy(at(f,l,y,s))
    mesh.quaternion.copy(f.q)
    if(flip)mesh.rotateZ(PI)
    scene.add(mesh)
  }
  for(const s of [-1,1]) {
    box(start,ink,10.71*s,4.1,3,1.29,8.2,.97,true)
    box(start,gold,10.71*s,3.15,3,1.34,4.32,.53)
    pole(white,at(start,10.71*s,3.8,3),at(start,7.88*s,6.7,3),.21)
  }
  box(start,ink,0,8.04,3,1.52,3.78,22.7,true)
  board(finishMat,start,0,8.04,2.216,22.3,3.72)
  for(let i=-2;i<=2;i++){
    box(start,ink,i*1.16,5.7,3,.8,1.12,1.122)
    add(rock,0x40ff87,at(start,i*1.16,5.7,2.57),.45,.94,.94)
  }
  for(const t of [.052,.083,.111,.161,.174,.285,.554,.568,.611,.659,.775,.872,.906,.928]) {
    const f=frame(t)
    const direction=turn(f.yaw,frame(t+.024).yaw)
    if(Math.abs(direction)<.18)continue
    const s=Math.sign(direction)
    box(f,ink,s*11.6,-.18,0,.69,.55,8)
    box(f,ink,13.18*s,2.28,0,.22,1.91,4.93,true)
    board(turnMat,f,13.18*s,2.28,-.124,4.85,1.82,s>0)
    for(const z of [-1.68,1.68])box(f,ink,13.18*s+z,.93,0,.217,2.01,.218)
  }

  function palm(p,h) {
    const lean=rnd(-1.45,1.45),start=p.clone(),end=p.clone().add(v(lean,h,0))
    for(let i=0;i<5;i++) {
      const q=t=>start.clone().lerp(end,t).add(v(0,0,.47*sin(PI*t)))
      pole(i%2?0xb5723e:0x995029,q(i/5),q((i+1)/5),.282-.013*i)
    }
    for(let i=0;i<9;i++){
      const angle=i*2.4+h, r=rnd(1.35,2.02)
      const point=(d,y)=>end.clone().add(v(d*cos(angle),y,d*sin(angle)))
      const top=rnd(.46,1.1)
      add(leaf,pick([0x37aa57,0x81d344,0x2fb854]),point(r*.76,top*.58),r*2.1,.46,1.39,-angle,0,.296,true)
      add(leaf,pick([0x31a84e,0x5ec838,0x209657]),point(r*1.67,top*.39),r*1.46,.31,1.12,-angle,0,-.5,true)
    }
    for(let j=0;j<3;j++)add(rock,0x813813,end.clone().add(v(.38*cos(j*2),-.16,.38*sin(j*2))),.6,.7,.6)
  }
  for(const side of [-1,1]){
    for(let i=-8;i<=7;i++){
      const f=frame(i*6/length),z=side*16
      for(let j=0;j<6;j++){
        box(f,j%2===0?blue:ink,z+side*j,j*.63+.694,0,6.01,1.437+j*.015,1.027,true)
        for(let k=0;k<6;k++){
          const s=k-2.5+rnd(-.162,.162)
          if(rnd()<.13)continue
          box(f,pick(team),z+side*j,j*.63+1.69,s,.59,.64,.51)
          box(f,pick([0xdf9059,0xffc996,0x9b6947]),z+side*j,j*.63+2.15,s,.42,.42,.39)
          box(f,pick(team),z+side*j,j*.63+2.376,s,.511,.132,.491)
        }
      }
      box(f,ink,21.68*side,3.48,0,6.006,7.16,.53)
      box(f,i%2===0?red:gold,18.7*side,7.375,0,6.015,.389,8.15,true)
      box(f,white,14.627*side,7.156,0,6.02,.278,.171)
      box(f,ink,21.02*side,8.22,0,.086,3.68,.095)
      box(f,pick(team),21.02*side,9.5,1.226,2.453,1.19,.099)
    }
    for(let i=0;i<22;i++) {
      const f=frame((i<16?.04+i*.009:.278+(i-16)*.006)+rnd(0,.002))
      if(i%3===1) {
        const z=side*12.65
        box(f,ink,z,3.34,0,.103,6.92,.124)
        box(f,i%2===0?blue:red,z,4.36,1.105,2.186,4.721,.152)
        for(const h of [3.15,3.94,4.73])box(f,white,z-side*.092,h,1.105,2.189,.303,.029,false,0)
      } else palm(at(f,side*rnd(16.5,20.9),-.66),rnd(6,11.4))
      for(let j=0;j<6;j++)add(rock,pick([0x609c30,0x85c938,0x3fbc55]),at(f,side*rnd(11.7,21.7),.193,rnd(-9,9)),rnd(2,5),rnd(1,2.56),rnd(2,4),rnd(0,6))
    }
  }
  // Two split pylons carry the high pass above the outbound lane. The
  // main cables are swept along the bends so they clear even the outer rail.
  for(const s of [-1,1]){
    let last
    for(let j=0;j<=36;j++) {
      const u=j/36,f=frame(.697+u*.097)
      const foot=at(f,s*11.2,-1),peak=at(f,s*11.2,4.6+29*(2*u-1)**2)
      if(j===0||j===36){
        pole(0x3f286b,foot,foot.clone().setY(-5),2.4)
        pole(0x6c319d,foot,peak,1.6)
        pole(gold,peak,peak.clone().add(v(0,4,0)),1.23)
        pole(0xff64cb,peak,at(f,s*4,20),.87)
        if(s===1) box(f,gold,0,20,0,1.93,1.06,23.9,true)
      }
      if(last)pole(gold,last,peak,.46)
      if(j%2===0)pole(white,foot,peak,.133)
      box(f,0x572d99,s*10.64,-1,0,length*.097/36+.84,1.28,1.46)
      last=peak
    }
  }
  // Volcanic stacks ring the bay, with distant whitecaps and sailboats.
  function stack(x,z,r,h) {
    add(cone,0xbb8050,v(x,h*.5-3.7,z),r,h,r,0)
    add(cone,0x56ba48,v(x,h-3.72,z),r*.757,2.3,r*.757,0)
    for(let j=0;j<8;j++){
      const k=j*tau/8, height=h*rnd(.35,.94),w=r*rnd(.26,.41)
      const p=v(x+r*.768*sin(k),height*.5-4,z+r*.768*cos(k))
      add(cone,pick([0xe4ae75,0xbe8051,0xe59966]),p,w,height,w,k)
      add(cone,pick([0x5ac242,0x84cf3f]),p.clone().add(v(0,height*.5,0)),w*.746,2,w*.746,k)
    }
  }
  stack(125,-11,34,39);stack(-114,1,30,37)
  for(let i=0;i<30;i++){
    const k=tau*i/30
    stack(rnd(362,435)*cos(k),rnd(264,320)*sin(k),rnd(17,39),rnd(22,94))
  }
  for(let i=0;i<980;i++){
    const x=rnd(-346,346),z=rnd(-276,276)
    if(x<0&&z>-40)continue
    add(cube,pick([0xaefcfa,0x76eff9,0x03b1ce]),v(x,-3.36,z),rnd(1,8),.021,rnd(.091,.65),-.15)
  }
  for(const [x,z] of [[-294,23],[25,-170],[300,55],[-102,182],[157,-25]]) {
    add(rock,white,v(x,-3.019,z),15,2.1,4.85)
    pole(ink,v(x,-2,z),v(x,12,z),.116)
    for(let i=0;i<10;i++)add(cube,i%4===0?red:white,v(x+(10-i)*.422,-.52+i*1.136,z),.846*(10-i),1.161,.154)
  }
  for(const {shape,cast,items} of batches.values()){
    const mesh=new T.InstancedMesh(shape,new T.MeshLambertMaterial({flatShading:true}),items.length)
    const color=new T.Color()
    items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,color.setHex(c))})
    mesh.castShadow=cast
    mesh.receiveShadow=cast
    scene.add(mesh)
  }
  batches.clear()
  return {curve,pads,sample,update(dt,t){
    arrows.offset.y=-(t*1.64%1)
  }}
}
