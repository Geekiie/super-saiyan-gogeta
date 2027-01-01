// Sunbreak GP. Build the centre line from tangent arcs and straights so that
// gates, track ribbons, scenery and kart physics share distance coordinates.
export function createKartTrack(T,scene) {
  const {PI,cos,sin} = Math, tau=PI*2
  let seed=9584
  const rnd=(a=0,b=1)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pick=list=>list[Math.floor(rnd(0,list.length))]
  const v=(x,y,z)=>new T.Vector3(x,y,z)
  const points=[]
  const point=(x,z)=>points.push(v(x*.95,0,z*.95))
  const straight=(x,z,dx,dz,n)=>{for(let i=0;i<n;i++)point(x+dx*i/n,z+dz*i/n)}
  function arc(x,z,r,start,end,n) {
    for(let i=0;i<n;i++){
      const a=(start+(end-start)*i/n)*PI
      point(x+cos(a)*r,z+sin(a)*r)
    }
  }
  const leg=Math.SQRT1_2*60, east=102+leg*2, north=57-leg*2
  straight(0,117,102,0,7)
  arc(102,57,60,.5,-.25,10)
  arc(east,north,60,.75,1,3)
  straight(east-60,north,0,-59-north,2)
  arc(east-122,-59,62,0,-.5,7)
  straight(east-122,-121,127-east,0,4)
  arc(5,-61,60,-.5,-.75,3)
  arc(5-2*leg,-61-2*leg,60,.25,.5,3)
  straight(5-2*leg,-1-2*leg,-124+2*leg,0,3)
  arc(-119,61-2*leg,62,-.5,-1,7)
  straight(-181,61-2*leg,0,2*leg-6,5)
  arc(-119,55,62,1,.5,7)
  straight(-119,117,119,0,8)
  const curve=new T.CatmullRomCurve3(points,true)
  curve.arcLengthDivisions=2400
  curve.updateArcLengths()
  const length=curve.getLength(),pads=[
    {at:.15,side:-4.8},{at:.38,side:4.4},{at:.625,side:-3.8},{at:.82,side:5.1}
  ]
  for(const p of pads) {p.half=1.9;p.depth=3.8}
  const wrap=t=>t-Math.floor(t)
  function frame(t) {
    const p=curve.getPointAt(wrap(t)),d=curve.getTangentAt(wrap(t))
    return {p,d,rot:Math.atan2(-d.z,d.x)}
  }
  function at({p,d},offset,y=0,ahead=0){
    return v(p.x-d.z*offset+d.x*ahead,y,p.z+d.x*offset+d.z*ahead)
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
  scene.fog=new T.Fog(0xa1e2ff,128,530)
  scene.add(new T.HemisphereLight(0xfffcff,0xa3c2ee,2.07))
  const sun=new T.DirectionalLight(0xffedc6,2.48)
  sun.position.set(-155,300,129)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-239,right:239,top:229,bottom:-229,near:4,far:680})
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
    add(cube,c,at(f,l,y,s),w,h,d,f.rot,tilt,0,shadow)
  }
  const asphalt=texture(768,1024,(c,w,h)=>{
    c.fillStyle='#535868';c.fillRect(0,0,w,h)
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
      c.fillStyle='#ffc137';c.fillRect(x-2,0,4,h)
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
  const ribbon=(l,r,y,material,repeat=1,start=0,end=1,n=400)=>{
    const positions=[],uv=[],indices=[]
    for(let i=0;i<=n;i++){
      const t=i/n,f=frame(start+t*(end-start))
      positions.push(...at(f,l,y).toArray(),...at(f,r,y).toArray())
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
  }
  ribbon(-9,9,0,new T.MeshLambertMaterial({map:asphalt}),40)
  ribbon(-23,23,-.096,new T.MeshLambertMaterial({color:0x8fd943}))
  const beach=new T.MeshLambertMaterial({color:0xffde8f})
  ribbon(-27,27,-.224,beach)
  const sea=new T.Mesh(new T.PlaneGeometry(1350,1350),new T.MeshPhongMaterial({color:0x00c7db,specular:0x63e8ef,shininess:23}))
  sea.position.y=-3.4
  sea.rotation.x=-PI/2
  scene.add(sea)
  const arrows=texture(128,256,(c,w,h)=>{
    c.fillStyle='#005fff'; c.fillRect(0,0,w,h)
    for(let i=0;i<4;i++)for(let j=-1;j<3;j++) {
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

  // Shoulders and concrete crash rails follow the actual chord length.
  const segments=360
  for(let i=0;i<segments;i++){
    const t=(i+.5)/segments,f=frame(t),a=frame(i/segments),b=frame((i+1)/segments)
    for(const side of [-1,1]){
      const l=side*10,w=at(a,l).distanceTo(at(b,l))+.064
      box(f,i%2?white:red,side*9.37,.027,0,w,.075,.78)
      box(f,i%6<3?white:blue,l,.464,0,w,.96,.388,true)
      box(f,ink,l,.94,0,w,.135,.47)
      box(f,i%6<3?cyan:gold,l,.158,0,w,.14,.398)
      if(i%2===0) {
        const p=at(f,side*25,-3.79)
        add(rock,pick([0xd69759,0xe7a45e,0xc27a43]),p,rnd(8,12),rnd(6,7.16),8,f.rot)
        add(cube,0xfff2cf,at(f,side*30,-3.35),rnd(3,7),.036,rnd(.25,1.25),f.rot)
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
    mesh.rotation.y=f.rot-PI/2
    if(flip)mesh.rotation.z=PI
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
  for(const [t,s] of [[.127,1],[.19,1],[.275,-1],[.355,1],[.409,1],[.507,1],[.558,-1],[.65,1],[.71,1],[.8,1],[.86,1]]) {
    const f=frame(t)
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
    for(let i=0;i<42;i++) {
      const f=frame(.065+i*.021+rnd(0,.004))
      if(i%3===1) {
        const z=side*12.65
        box(f,ink,z,3.34,0,.103,6.92,.124)
        box(f,i%2===0?blue:red,z,4.36,1.105,2.186,4.721,.152)
        for(const h of [3.15,3.94,4.73])box(f,white,z-side*.092,h,1.105,2.189,.303,.029,false,0)
      } else palm(at(f,side*rnd(16.5,20.9),-.21),rnd(6,11.4))
      for(let j=0;j<6;j++)add(rock,pick([0x609c30,0x85c938,0x3fbc55]),at(f,side*rnd(11.7,21.7),.193,rnd(-9,9)),rnd(2,5),rnd(1,2.56),rnd(2,4),rnd(0,6))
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
  stack(41,16,37,45);stack(-67,-2,30,37)
  for(let i=0;i<30;i++){
    const k=tau*i/30
    stack(rnd(266,347)*cos(k),rnd(208,293)*sin(k),rnd(17,39),rnd(22,94))
  }
  for(let i=0;i<980;i++)add(cube,pick([0xaefcfa,0x76eff9,0x03b1ce]),v(rnd(-346,346),-3.36,rnd(-276,276)),rnd(1,8),.021,rnd(.091,.65),-.15)
  for(const [x,z] of [[-238,22],[25,-170],[218,55],[-102,182],[-25,6]]) {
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
  return {curve,pads,update(dt,t){
    arrows.offset.y=-(t*1.64%1)
  }}
}
