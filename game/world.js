// The court is built from a fixed seed. Both clients get the same landmarks and collision circles.
export function createWorld(THREE, scene) {
  const T = THREE, tau = Math.PI * 2, {cos, sin, PI} = Math
  let seed = 284623
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296
  const range = (a,b) => a + random()*(b-a)
  const pick = list => list[Math.floor(random()*list.length)]
  const obstacles = []
  const v = (x,y,z) => new T.Vector3(x,y,z)

  scene.fog = new T.Fog(0xc4ebff, 20, 142)
  scene.add(new T.HemisphereLight(0xfffcff, 0xa3c5f7, 2.05))
  const sun = new T.DirectionalLight(0xffedcf, 2.25)
  sun.position.set(-16,24,12)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, {left:-24,right:24,top:24,bottom:-24,near:1,far:66})
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.normalBias = .027
  sun.shadow.bias = -.00022
  sun.shadow.radius = 2
  scene.add(sun)

  function texture(w,h,paint) {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    paint(canvas.getContext('2d'),w,h)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    return map
  }

  // Paint a seamless sky once, with banks of clouds built from scalloped washes.
  const skyMap = texture(4096,1536,(c,w,h)=>{
    const gradient = c.createLinearGradient(0,90,0,1220)
    for (const [p,color] of [[0,'#1051c2'],[.5,'#1689e3'],[.71,'#13bafa'],[.84,'#64ddff'],[.94,'#d3f7ff'],[1,'#fdfaff']])
      gradient.addColorStop(p,color)
    c.fillStyle = gradient
    c.fillRect(0,0,w,h)
    const ellipse = (x,y,a,b,color) => {
      c.fillStyle=color
      x=(x+w)%w
      c.beginPath()
      c.ellipse(x,y,a,b,0,0,tau)
      c.fill()
      if (x<a || x>w-a) {
        c.beginPath()
        c.ellipse(x<a?x+w:x-w,y,a,b,0,0,tau)
        c.fill()
      }
    }
    for (let i=0; i<150; i++) {
      const x=range(0,w), y=range(630,1090), size=range(8,175)
      ellipse(x,y,size,range(.2,2.3),'#ffffff38')
      ellipse(x+size*.5,y-4,size*.3,.85,'#ffffff55')
    }
    function cloud(x,y,s) {
      // A cool blue base with a sunlit rim along each overlapping cloud.
      const puffs=[]
      for (let i=-4; i<=4; i++) {
        const a= (5-Math.abs(i))/5
        puffs.push([x+i*s*.56, y-s*range(.45,1.85)*a, s*range(.55,1.22)*(.33+a*.58)])
      }
      puffs.sort((a,b)=>a[1]-b[1])
      for (const [cx,cy,r] of puffs) {
        const lobes=[[cx,cy,r]]
        for (let j=0; j<16; j++) {
          const angle=j*2.4
          lobes.push([cx+cos(angle)*r*.78,cy+sin(angle)*r*.78,r*range(.2,.42)])
        }
        for (const [dx,dy,k] of lobes) ellipse(dx,dy,k,k,'#fffff7')
        for (const [dx,dy,k] of lobes) ellipse(dx+.13*r,dy+.27*r,k*.95,k*.88,'#dff6ff')
        for (const [dx,dy,k] of lobes) ellipse(dx+.11*r,dy+.5*r,k*.86,k*.67,'#c2eaff')
        for (let j=0; j<9; j++) {
          const a=range(-PI,-.3)
          ellipse(cx+cos(a)*r,cy+sin(a)*r,r*range(.06,.16),r*.1,'#ffffffa5')
        }
      }
      ellipse(x,y+s*.61,s*2.96,s*.52,'#d8f5ff')
      ellipse(x-s*.2,y+s*.35,s*3,s*.1,'#efffff')
      for (let i=0; i<10; i++) ellipse(x+range(-2,2)*s,y+range(-.65,1)*s,s*range(.1,1),range(.5,2.1),'#ffffffa0')
    }
    for (let i=0; i<14; i++) cloud(120+i*298,1060,range(43,100))
    cloud(1430,1040,121)
    cloud(2095,1045,132)
    for (let i=0; i<24; i++) cloud(80+i*170,1110,range(30,53))
  })
  skyMap.wrapS = T.RepeatWrapping
  skyMap.repeat.y=2048/1536
  skyMap.offset.y=-616/1536
  const sky = new T.Mesh(new T.SphereGeometry(210,96,48),
    new T.MeshBasicMaterial({map:skyMap,side:T.BackSide,fog:false,depthWrite:false}))
  sky.rotation.y=PI/2
  sky.renderOrder=-20
  scene.add(sky)
  scene.background=new T.Color('#1051c2')

  // Batch the timber, stone, foliage and rock silhouette pieces by primitive.
  const batches = new Map(), dummy = new T.Object3D()
  const boxShape = new T.BoxGeometry(), leafShape = new T.DodecahedronGeometry(.5,0)
  const boulderShape = new T.IcosahedronGeometry(.5,0)
  const cylinders=new Map()
  let near = false
  function add(geo,color,x,y,z,w,h,d,rx=0,ry=0,rz=0,rot=null) {
    const key = geo.uuid + near
    if (!batches.has(key)) batches.set(key,{geo,near,items:[]})
    dummy.position.set(x,y,z)
    dummy.scale.set(w,h,d)
    if(rot) dummy.quaternion.copy(rot)
    else dummy.rotation.set(rx,ry,rz)
    dummy.updateMatrix()
    batches.get(key).items.push([dummy.matrix.clone(),color])
  }
  const box = (color,...props) => add(boxShape,color,...props)
  function column(k=1,n=12) {
    const key=k+':'+n
    if (!cylinders.has(key)) cylinders.set(key,new T.CylinderGeometry(k,1,1,n))
    return cylinders.get(key)
  }
  const cyl = (color,x,y,z,r,h,k=1,n=12) => add(column(k,n),color,x,y,z,r,h,r)
  const up=v(0,1,0)
  function rod(color,a,b,r,k=1,n=8) {
    const start=v(...a), end=v(...b), diff=end.clone().sub(start)
    const mid=start.clone().lerp(end,.5)
    add(column(k,n),color,mid.x,mid.y,mid.z,r,diff.length(),r,0,0,0,
        new T.Quaternion().setFromUnitVectors(up,diff.normalize()))
  }

  // Deep water with glints of reflected sky, broken mountain ridges and stepped cliffs.
  const water=new T.Mesh(new T.PlaneGeometry(285,285),new T.MeshBasicMaterial({color:0x11c6d9}))
  water.rotation.x=-PI/2
  water.position.y=-10.75
  scene.add(water)
  for(let i=0;i<480;i++) {
    const a=range(0,tau), r=range(21,94)
    box(pick([0x8feffe,0x58dbef,0x2dd7e0]),r*sin(a),-10.74,-r*cos(a),range(.45,5),.02,.09,0,-a)
  }
  for(let i=0;i<72;i++) {
    const a=i*tau/72, r=range(88,119), h=range(19,39)+8*sin(8*a)
    const x=r*sin(a),z=-r*cos(a),w=range(28,59)
    add(boulderShape,pick([0x3977b7,0x306eb0,0x498cc6]),x,-14,z,w,h*2,w,range(-.3,.3),a,range(-.4,.4))
    add(boulderShape,0x379eaf,x*.79,-12,z*.79,w*.76,h*1.12,w*.75,.2,a,.5)
  }
  function mesa(x,z,w,h) {
    const stone=pick([0xba8458,0xd0965e,0xca7952])
    cyl(stone,x,(h-15)*.5,z,w,h+15,.82,9)
    cyl(0x458c5a,x,h-.8,z,w*.88,1,.98,9)
    cyl(0x89ce48,x,h-.17,z,w*.91,.42,.96,9)
    for(let i=0;i<14;i++) {
      const a=range(0,tau),px=x+sin(a)*w*.79,pz=z+cos(a)*w*.79
      const top=h-range(.4,6),size=range(.8,2.6)
      cyl(pick([stone,0x945f53,0xb37151,0xe5a86b]),px,(top-14)*.5,pz,size,top+14,.74,6)
      if(i%2) cyl(0x75bc43,px,top,pz,size*.78,.5,.92,6)
      if(i%3===0) {
        const y=h+range(1,3)
        cyl(0x794a35,px,y-1,pz,.16,2.6)
        add(leafShape,0x36a85b,px,y,pz,3.6,3.1,3.5)
      }
    }
  }
  for(let i=0;i<17;i++) {
    const a=i*tau/17,r=range(42,69)
    mesa(r*sin(a),-r*cos(a),range(5,11),i===1 ? -4 : range(-3,11))
  }
  mesa(-3,-37,6,6.5)
  mesa(24,-21,6,5.8)

  near=true
  cyl(0x77bc3b,0,-1,0,20.1,1.91,.996,88)
  cyl(0xf1ce8d,0,-.21,0,18.27,.4,1,96)
  const courtMap=texture(2048,2048,(c,w)=>{
    const mid=w/2
    c.fillStyle='#c9bfa6'
    c.fillRect(0,0,w,w)
    const size=w/18
    for(let i=0;i<18;i++) for(let j=0;j<18;j++) {
      const x=i*size,y=j*size
      c.fillStyle = pick(['#ebe1c9','#f2e5ce','#f5e8d3','#f1e6ce','#ede4d0'])
      c.fillRect(x+.65,y+.65,size-1.3,size-1.3)
      c.fillStyle='#fff5de'
      c.fillRect(x+1,y+1,size-2,1.75)
      c.fillRect(x+1,y+1,1.75,size-2)
      for(let k=0;k<8;k++) {
        c.fillStyle='#c0946220'
        c.fillRect(x+range(0,size),y+range(0,size),range(1,5),range(1,2))
      }
    }
    c.translate(mid,mid)
    const ring = (r,width,color) => {
      c.strokeStyle=color
      c.lineWidth=width
      c.beginPath()
      c.arc(0,0,r,0,tau)
      c.stroke()
    }
    for(const r of [178,767,964]) {
      ring(r,15,'#b68149bd')
      ring(r,7,'#ffc86aca')
      ring(r+16,2,'#9f6738a8')
      ring(r-16,2,'#9f6738a8')
    }
    ring(105,13,'#d9ad6c')
    for(let i=0;i<16;i++){
      c.rotate(PI/8)
      c.fillStyle='#d8a45fb8'
      c.beginPath()
      c.moveTo(0,147)
      c.lineTo(-18,118)
      c.lineTo(18,118)
      c.fill()
      c.fillRect(-22,730,44,10)
      c.fillRect(-5,715,10,20)
    }
  })
  const tiles=new T.Mesh(new T.CircleGeometry(18,128),new T.MeshLambertMaterial({map:courtMap,color:0xf9fafa}))
  tiles.rotation.x=-PI/2
  tiles.receiveShadow=true
  scene.add(tiles)

  // Branching pines, rounded shrubs and blades of rim grass.
  const bark=0x5a352d
  function pine(x,z,size) {
    const bend=range(-1,1)*size, y=3.1*size
    rod(bark,[x,-.3,z],[x+bend,y,z],.42*size,.48)
    for(let j=0;j<5;j++){
      const angle=j*2.4, r=(4-j)*.52*size
      const bx=x+bend+cos(angle)*r,bz=z+sin(angle)*r,by=y+(.6*j-.45)*size
      rod(bark,[x+bend*.6,y*.67,z],[bx,by,bz],.16*size,.48)
      const w=size*range(2.7,3.9)
      add(leafShape,0x14654d,bx,by,bz,w,1.42*size,w*.85,.02,angle)
      for(let l=0;l<4;l++){
        const q=l*1.6
        add(leafShape,pick([0x359544,0x44a646,0x64b641,0x8ac838]),bx+cos(q)*w*.21,by+size*.55,bz+sin(q)*w*.21,
          w*.71,range(1,1.65)*size,w*.57,.1,q,.21)
      }
    }
  }
  for(let i=0;i<120;i++){
    const a=i*tau/120, r=range(18.9,20),x=sin(a)*r,z=-cos(a)*r
    if(i%5===0 && (a>1.05 || a<.11)) pine(x,z,range(.65,1.58))
    if(i%2===0) add(boulderShape,pick([0x938173,0xb9aca1,0x968577]),x,-.18,z,range(1,3.6),range(.71,2.7),2,.12,a,.46)
    if(a<.06 || a>.88 || i%3===0) add(leafShape,pick([0x45964a,0x7bbd31,0x459846]),x,.32,z,2.2,range(.9,2.5),1.95,.12,a,.3)
    for(let j=0;j<6;j++) {
      const b=a+j*.009,dist=range(18.16,18.9)
      add(column(0,3),pick([0x8ac82f,0xb5d936,0x6db93a]),sin(b)*dist,.16,-cos(b)*dist,.118,range(.44,.86),.09,.29,a,range(-.66,.66))
    }
  }
  pine(11.55,-14.9,1.4)
  pine(-6.1,-17.4,1.2)

  // A curved tiled lintel, vermilion pillars, brass hardware and a woven ceremonial rope.
  const red=0xea3416, bright=0xff5324, maroon=0x9b1d19, ink=0x172237, blue=0x284061, gold=0xffb827
  const X=3.5, Z=-10
  for(const dir of [-1,1]){
    const x=X+dir*3.49
    obstacles.push({x,z:Z,r:.8})
    cyl(ink,x,.13,Z,.83,.26,.9,16)
    cyl(blue,x,.34,Z,.71,.17,.91,16)
    cyl(ink,x,.85,Z,.61,1.12,.95,16)
    cyl(red,x,4.34,Z,.52,6.3,.86,20)
    for(const h of [.53,1.3,1.46,6.66,7.18]) cyl(gold,x,h,Z,h<2?.61:.48,.083,1,20)
    cyl(maroon,x,7.3,Z,.54,.23,1.18,16)
    box(ink,x,7.47,Z,1.36,.18,1.2)
    box(gold,x,7.59,Z,1.47,.08,1.18)
    for(const dz of [-1,1]){
      const z=Z+dz*1.35
      obstacles.push({x,z,r:.4})
      cyl(ink,x,.32,z,.39,.64,.86)
      cyl(red,x,1.4,z,.29,1.78,.87)
      cyl(gold,x,.62,z,.34,.09)
      cyl(ink,x,2.32,z,.34,.17,.85)
      box(red,x,1.9,Z+dz*.87,.35,.31,1.97)
      box(ink,x,1.9,Z+dz*1.89,.38,.34,.12)
    }
    box(ink,X+dir*5.1,6.05,Z,.21,.64,.56)
    box(gold,X+dir*4.95,6.05,Z,.1,.61,.54)
  }
  box(red,X,6.05,Z,10.1,.56,.49)
  box(bright,X,6.34,Z,10.1,.075,.51)
  box(maroon,X,5.77,Z,10.1,.08,.49)
  box(red,X,6.96,Z,1.08,1.45,.6)
  box(red,X,7.76,Z,9.92,.54,.94)
  box(maroon,X,7.51,Z,9.98,.085,.96)
  const arch = x => 8.13+.59*(Math.abs(x)/6.3)**3
  const segments=22
  for(let i=0;i<segments;i++){
    const w=12.6/segments, a=i*w-6.3, x=a+w*.5, y=arch(x), angle=Math.atan((arch(a+w)-arch(a))/w)
    const beam=(color,dy,dz,h,d)=>box(color,X+x,y+dy,Z+dz,w/cos(angle)+.018,h,d,0,0,angle)
    beam(red,-.14,0,.38,1.42)
    beam(gold,.055,0,.09,1.6)
    beam(ink,.26,0,.34,1.82)
    beam(blue,.46,0,.11,1.8)
    beam(blue,.55,0,.13,.91)
    beam(ink,.68,0,.16,.38)
    for(const s of [-1,1]) {
      beam(blue,.19,.91*s,.049,.035)
      for(const ox of [-.15,.15]) {
        const h=arch(x+ox)
        rod(ink,[X+x+ox,h+.61,Z],[X+x+ox,h+.48,Z+s*.91],.065,1,6)
      }
    }
  }
  for(const s of [-1,1]){
    box(gold,X,6.87,Z+s*.34,1.54,2.06,.18)
    box(ink,X,6.87,Z+s*.44,1.41,1.94,.07)
    const crest=(color,r,z)=>rod(color,[X,6.88,Z+s*z],[X,6.88,Z+s*(z+.022)],r,1,28)
    crest(gold,.54,.49)
    crest(ink,.47,.52)
    crest(gold,.26,.55)
    for (let j=0;j<8;j++) {
      const a=tau*j/8
      box(gold,X+cos(a)*.373,6.88+sin(a)*.373,Z+s*.54,.09,.09,.048,0,0,a+PI/4)
    }
  }
  const ropeY=u=>4.49+.91*(u/3.44)**2
  for(let i=0;i<60;i++){
    const u=(i-30)*.115
    rod(i%2 ? 0xfac363:0xe6a245,[X+u,ropeY(u),Z+.54],[X+u+.115,ropeY(u+.115),Z+.54],.082,1.08)
  }
  for(let i=-4;i<=4;i++) {
    const x=X+.755*i,y=ropeY(x-X)
    if(i%2) {
      for(let j=0;j<3;j++) {
        box(0xfffaf0,x+(j%2)*.08,y-.185-.2*j,Z+.58,.18,.32,.055,0,0,j%2?-.59:.59)
      }
    } else {
      cyl(maroon,x,y-.17,Z+.54,.084,.24)
      cyl(gold,x,y-.37,Z+.54,.127,.31,.48)
    }
  }
  // Festival banners and paired stone lanterns.
  const silk=texture(256,768,(c,w,h)=>{
    c.fillStyle='#193c6f'
    c.fillRect(0,0,w,h)
    c.fillStyle=c.strokeStyle='#ffc14a'
    c.lineWidth=7
    c.strokeRect(15,13,w-30,h-32)
    c.fillRect(0,39,w,6)
    c.fillRect(0,h-57,w,7)
    c.translate(w/2,257)
    c.beginPath()
    c.arc(0,0,84,0,tau)
    c.stroke()
    c.beginPath()
    c.arc(0,0,44,0,tau)
    c.fill()
    for(let j=0;j<12;j++) {
      c.rotate(tau/12)
      c.fillRect(-5,53,10,16)
    }
    for(let j=0;j<3;j++){
      c.beginPath()
      c.moveTo(-49,169+j*46)
      c.lineTo(0,200+j*46)
      c.lineTo(49,169+j*46)
      c.stroke()
    }
  })
  const banners=[]
  for(const s of [-1,1]){
    const x=X+6.9*s,z=Z+.15
    obstacles.push({x,z,r:.45})
    cyl(blue,x,.2,z,.52,.4,.64,8)
    cyl(ink,x,3,z,.077,6)
    cyl(gold,x,5.85,z,.148,.42,0,6)
    rod(ink,[x-s*.24,5.55,z],[x+s*1.56,5.55,z],.059)
    const geo=new T.PlaneGeometry(1.28,3.93,6,16)
    const flag=new T.Mesh(geo,new T.MeshLambertMaterial({map:silk,side:T.DoubleSide}))
    flag.castShadow=true
    flag.position.set(x+.754*s,3.56,z)
    scene.add(flag)
    banners.push({pos:geo.attributes.position,s})
    for(const side of [-1,1]) {
      const lx=X+s*5.5,lz=Z+side*3.41
      obstacles.push({x:lx,z:lz,r:.54})
      box(0x80796f,lx,.096,lz,1.17,.192,1.17)
      box(0xa6a094,lx,.27,lz,.87,.17,.87)
      cyl(0x958d83,lx,.73,lz,.327,.85,.69,8)
      cyl(0xb1a797,lx,1.19,lz,.35,.3,1.75,8)
      box(0x615e61,lx,1.4,lz,1.05,.16,1.05)
      box(0xffc552,lx,1.8,lz,.62,.65,.62)
      for(const a of [-1,1]) for(const b of [-1,1]) box(ink,lx+.322*a,1.8,lz+.322*b,.091,.71,.091)
      box(ink,lx,2.17,lz,1.25,.114,1.25)
      add(column(.33,4),blue,lx,2.38,lz,.919,.343,.919,0,PI/4)
      cyl(ink,lx,2.59,lz,.234,.15)
      add(leafShape,gold,lx,2.77,lz,.28,.34,.28)
    }
  }
  const floor = courtMap.image.getContext('2d')
  floor.setTransform(2048/36,0,0,2048/36,1024,1024)
  for (const {x,z,r} of obstacles) {
    const size=r*2.55
    const shadow=floor.createRadialGradient(x,z,0,x,z,size)
    shadow.addColorStop(0,'#3922389e')
    shadow.addColorStop(.4,'#69443366')
    shadow.addColorStop(1,'#82563a00')
    floor.fillStyle=shadow
    floor.fillRect(x-size,z-size,2*size,2*size)
  }
  for(const {geo,near,items} of batches.values()){
    const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial({flatShading:true}),items.length)
    mesh.castShadow=mesh.receiveShadow=near
    const col = new T.Color()
    items.forEach(([matrix,color],index)=>{
      mesh.setMatrixAt(index,matrix)
      mesh.setColorAt(index,col.setHex(color))
    })
    scene.add(mesh)
  }
  batches.clear()

  const petals = new T.InstancedMesh(boulderShape,new T.MeshBasicMaterial(),86)
  petals.frustumCulled=false
  const gusts = Array.from({length:petals.count},(_,i)=>{
    petals.setColorAt(i,new T.Color(pick([0xffda40,0xffa234,0xa3c81f,0xfff497])))
    return [range(0,41),range(0,14),range(-18,15),range(.6,1.5)]
  })
  scene.add(petals)
  return {
    obstacles,
    update(dt,t) {
      for(const {pos,s} of banners) {
        for(let i=0;i<pos.count;i++){
          const p=.5-pos.getY(i)/3.93
          pos.setZ(i,p*(.25*sin(s+t*3-p*8+pos.getX(i))+.17*cos(t*2+pos.getX(i)*3.8)))
        }
        pos.needsUpdate=true
      }
      gusts.forEach(([x,y,z,s],i)=>{
        dummy.position.set((x+t*s*1.7)%41-20.5,14-(y+t*s*.63)%14+.22*sin(3*t+i),z+sin(i+t*s))
        dummy.rotation.set(t*4+i,i+t*s*3,2*t+i)
        dummy.scale.set(.17*s,.027,.081*s)
        dummy.updateMatrix()
        petals.setMatrixAt(i,dummy.matrix)
      })
      petals.instanceMatrix.needsUpdate=true
    },
    menuCamera(camera,t,aspect) {
      const fov=55+Math.max(0,1.51-aspect)*15
      if(camera.fov!==fov || camera.aspect!==aspect) {
        camera.fov=fov
        camera.aspect=aspect
        camera.updateProjectionMatrix()
      }
      camera.position.set(-6.35+.45*sin(t*.12),2.49+.12*sin(t*.24),7.25+.18*cos(.16*t))
      const dx=(3.5-camera.position.x), dz=camera.position.z+10
      const shift=aspect>1.1 ? Math.min(.4,aspect*.195) : 0
      const angle=Math.atan2(dx,dz)-Math.atan(shift*Math.tan(fov*PI/360)*2)
      camera.lookAt(camera.position.x+sin(angle)*10,camera.position.y+.99,camera.position.z-cos(angle)*10)
    }
  }
}
