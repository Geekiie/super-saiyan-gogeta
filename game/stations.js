// Relay 09. The cabinets face +Z. All their mechanical parts, pilot lights
// and video cues derive from the shared objective stage, even for late joins.
export function createStations(T,scene) {
  const sites = [
    [2.5,4.5,'TIME CLOCK'],[10.5,4.5,'SECURITY'],
    [10.5,-3.5,'FUSE RACK'],[-5.5,-11.5,'SWITCHGEAR'],
    [10.5,-11.5,'RELIEF VALVE'],[2.5,-11.5,'AIRLOCK']
  ]
  const boxes = [], pilots = [], parts = [], cabinets=[]
  const camera=scene.children.find(child=>child.isPerspectiveCamera)
  const view=new T.Frustum(),projection=new T.Matrix4()
  // A cabinet occupies less than one bay. Skip it when its whole footprint
  // is hidden behind the solid portion of an intervening partition.
  function obscured(a,b,x,z,dx,dz) {
    for(let wall=-4;wall<=4;wall+=8) {
      if((a-wall)*(x-wall)>=0||Math.abs(x-wall)<=dx)continue
      const u=(wall-a)/(x-a)
      const cross=b+(z-b)*u
      const spread=u*(dz+Math.abs(z-b)*dx/Math.abs(x-a))/(1-dx/Math.abs(x-a))
      if(Math.abs(cross-8*Math.round(cross/8))>1.88+spread)return true
    }
    return false
  }
  const {PI,sin,cos} = Math
  let seed=990405
  const rand = () => (seed=(1664525*seed+1013904223)>>>0)/4294967296
  const steel=0x737b77, black=0x191d1c, lead=0x3a413e, tin=0xc3c2a7, red=0xac3625,
    green=0x49726d, yellow=0xffb835, copper=0xa06742, white=0xe7e2c9
  function canvas(w,h,draw) {
    const c=document.createElement('canvas')
    c.width=w; c.height=h
    draw(c.getContext('2d'),w,h)
    return c
  }
  function map(c) {
    const m=new T.CanvasTexture(c)
    m.colorSpace=T.SRGBColorSpace
    m.anisotropy=2
    return m
  }
  function text(c,s,x,y,size,color,limit=999) {
    c.font='bold '+size+'px Arial, sans-serif'
    c.textAlign='center'
    c.textBaseline='middle'
    c.fillStyle=color
    c.fillText(s,x,y,limit)
  }
  function scuff(c,w,h,n) {
    for(let i=0;i<n;i++) {
      c.fillStyle=rand()>.42?'#170d0738':'#fff5d752'
      c.fillRect(rand()*w,rand()*h,1+rand()**7*22,rand()*2)
    }
  }
  const patina=map(canvas(128,128,(c,w,h)=>{
    c.fillStyle='#edece9'; c.fillRect(0,0,w,h)
    for(let i=0;i<230;i++) {
      c.fillStyle='#48231421'
      c.fillRect(rand()*w,rand()*.16*h,rand()**3*5,rand()**3*96)
    }
    scuff(c,w,h,900)
    for(let i=0;i<5;i++) {
      c.strokeStyle='#261c1430'
      c.strokeRect(i,i,w-2*i,h-2*i)
    }
  }))
  const metal=new T.MeshStandardMaterial({map:patina,roughness:.68,metalness:.24})
  const cube=new T.BoxGeometry(), tube=new T.CylinderGeometry(1,1,1,10)
  const circle=new T.CylinderGeometry(1,1,1,24)
  const transform=new T.Object3D()
  // Batch the hardware, including fasteners, grilles and the keyboard.
  function kit(parent,x=0,y=0,z=0) {
    const g=new T.Group(), sets=new Map()
    parent.add(g); g.position.set(x,y,z)
    function add(geo,color,x,y,z,w,h,d,rx=0,rz=0) {
      if(!sets.has(geo)) sets.set(geo,[])
      transform.position.set(x,y,z)
      transform.scale.set(w,h,d)
      transform.rotation.set(rx,0,rz)
      transform.updateMatrix()
      sets.get(geo).push([transform.matrix.clone(),new T.Color(color)])
    }
    parts.push(()=>{
      for(const [geo,data] of sets) {
        const mesh=new T.InstancedMesh(geo,metal,data.length)
        data.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m); mesh.setColorAt(i,c)})
        mesh.computeBoundingSphere()
        g.add(mesh)
      }
    })
    const box=(...a)=>add(cube,...a)
    const pipe=(color,x,y,z,r,l,angle=0)=>add(tube,color,x,y,z,r,l,r,0,angle)
    const disk=(color,x,y,z,r,l)=>add(r>.08?circle:tube,color,x,y,z,r,l,r,PI/2)
    function panel(c,x,y,z,w,h,brightness=.6) {
      const material=new T.MeshBasicMaterial({map:map(c),color:new T.Color().setScalar(brightness)})
      const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material)
      mesh.position.set(x,y,z); g.add(mesh)
      return material.map
    }
    return {g,box,disk,pipe,panel}
  }
  const glow=map(canvas(64,64,c=>{
    const a=c.createRadialGradient(32,32,0,32,32,32)
    a.addColorStop(0,'white'); a.addColorStop(.15,'#ffffff80'); a.addColorStop(1,'#ffffff00')
    c.fillStyle=a; c.fillRect(0,0,64,64)
  }))
  function beacon(k,i) {
    const y=2.61
    k.box(black,0,y,-.286,.54,.127,.155)
    const lamp=new T.Mesh(cube,new T.MeshBasicMaterial())
    lamp.position.set(0,y,-.203); lamp.scale.set(.46,.076,.03)
    const bloom=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,
      blending:T.AdditiveBlending,depthWrite:false}))
    bloom.position.set(0,y,-.14); bloom.scale.set(1.45,.8,1)
    k.g.add(lamp,bloom)
    pilots[i]={lamp,bloom}
  }
  function decal(k,label,x,y,z,w,h,bg='#c8bd99',fg='#171b1c') {
    const image=canvas(512,110,(c,u,v)=>{
      c.fillStyle=bg;c.fillRect(0,0,u,v)
      c.strokeStyle=fg; c.lineWidth=5; c.strokeRect(7,7,u-14,v-14)
      text(c,label,u/2,v*.535,67,fg,u-45)
      scuff(c,u,v,580)
    })
    k.panel(image,x,y,z,w,h,.49)
  }
  function gauge(k,x,y,z,r,clock=false) {
    k.disk(black,x,y,z-.06,r*1.11,.118)
    k.disk(tin,x,y,z,r,.02)
    k.panel(canvas(256,256,c=>{
      c.fillStyle='#111916';c.fillRect(0,0,256,256)
      const g=c.createRadialGradient(128,128,20,128,128,128)
      g.addColorStop(0,'#fff9d8');g.addColorStop(1,'#827655')
      c.fillStyle=g;c.beginPath();c.arc(128,128,122,0,PI*2);c.fill()
      c.translate(128,128)
      for(let i=0;i<60;i++) {
        c.fillStyle=!clock&&i>11&&i<25?'#ae301b':'#171715'
        c.fillRect(-2,-114,i%5===0?6:2,i%5===0?15:7)
        c.rotate(PI/30)
      }
      text(c,clock?'R09':'BAR',0,48,19,'#261d12')
      c.rotate(clock?-.17:1.84)
      c.fillStyle=clock?'#161d1d':'#b13123'
      c.fillRect(-4,-96,8,120)
      if(clock){c.rotate(-.38);c.fillRect(-6,-65,12,76)}
    }),x,y,z+.012,2*r,2*r,.55)
  }

  let card,fuse,installed,wheel,door,monitor,feed,video
  sites.forEach(([x,z,title],i)=>{
    const k=kit(scene,x,0,z), {box,disk,pipe,panel}=k
    cabinets.push({g:k.g,x,z,bound:new T.Sphere(new T.Vector3(x,1.4,z),1.78)})
    const depth=[.54,.76,.55,.59,.76,.59][i]
    boxes.push({x,z:z-.38+depth/2,w:1.54,d:depth})
    box(black,0,2.36,-.329,1.49,.322,.102)
    panel(canvas(640,128,(c,w,h)=>{
      c.fillStyle='#111c1f';c.fillRect(0,0,w,h)
      c.fillStyle='#ce902e';c.fillRect(5,5,119,118)
      text(c,'0'+(i+1),65,67,75,'#111c1f')
      text(c,title,380,66,71,'#dfefdf',472)
      scuff(c,w,h,920)
    }),0,2.36,-.274,1.435,.282,.49)
    beacon(k,i)
    for(const side of [-1,1]){
      pipe(steel,side*.727,1.08,-.333,.04,2.16)
      for(let n=0;n<5;n++) pipe(lead,side*.727,.17+n*.43,-.333,.054,.07)
    }
    if(i===0) {
      box(green,-.21,1.45,-.187,.72,1.08,.388)
      box(lead,-.21,1.66,.026,.62,.58,.09)
      gauge(k,-.21,1.66,.099,.226,true)
      box(black,-.21,1.264,.06,.477,.14,.1)
      box(tin,-.21,1.18,.1,.56,.031,.115)
      decal(k,'INSERT CARD',-.21,1.042,.012,.524,.097)
      box(lead,.412,1.43,-.278,.39,1.13,.201)
      for(let n=0;n<9;n++){
        const y=.98+n*.105
        box(steel,.412,y,-.145,.39,.064,.071)
        if(n!==2&&n!==6)box(n===7?yellow:tin,.412,y+.049,-.159,.27,.073,.014)
      }
      card=kit(k.g,-.21,1.31,.105)
      card.box(white,0,0,0,.265,.22,.012)
      card.box(red,0,.067,.009,.262,.027,.004)
      for(let n=0;n<7;n++)card.box(lead,-.09+.03*n,.024,.008,.012,.02,.009)
    } else if(i===1) {
      box(lead,0,.493,-.088,1.35,.982,.58)
      for(let n=0;n<3;n++){
        box(steel,0,.165+n*.29,.22,1.277,.268,.055)
        box(black,0,.217+n*.29,.27,.35,.043,.069)
      }
      box(black,0,.966,0,1.51,.085,.738)
      box(lead,0,1.47,-.121,1.29,.915,.511)
      box(black,-.081,1.47,.137,1.017,.796,.051)
      feed=makeFeed()
      video=canvas(384,288,c=>c.drawImage(feed,0,0))
      monitor=panel(video,-.081,1.47,.166,.975,.744,1)
      monitor.generateMipmaps=false;monitor.minFilter=T.LinearFilter
      for(let n=0;n<11;n++)box(black,.537,1.56+n*.025,.142,.11,.011,.021)
      for(let n=0;n<3;n++)disk(n===2?red:black,.54,1.169+n*.136,.153,.049,.04)
      box(steel,-.08,1.023,.268,1,.031,.172)
      for(let a=0;a<16;a++)for(let b=0;b<4;b++){
        box(a===15?red:tin,-.524+a*.058,1.05,.211+b*.038,.05,.024,.032)
      }
    } else if(i<=3) {
      box(i===2?green:steel,0,1.28,-.207,1.22,1.55,.343)
      box(black,0,1.37,-.033,1.087,.972,.061)
      decal(k,i===2?'C-17  /  40 A':'DANGER   440 V',0,.718,-.03,.775,.118,i===2?'#cabb95':'#efac36')
      for(let a=-1;a<=1;a++){
        const x=a*.344
        for(const s of [-1,1]) {
          box(lead,x,1.371+s*.346,.033,.274,.189,.083)
          disk(tin,x,1.37+s*.357,.086,.046,.038)
          box(copper,x,1.37+s*.263,.08,.13,.069,.104)
        }
        const part=kit(k.g,x,1.37,.091)
        part.pipe(white,0,0,0,.065,.452)
        for(const side of [-1,1])part.pipe(copper,0,side*.21,0,.077,.096)
        for(let n=-2;n<=2;n++)part.pipe(n===0?red:tin,0,n*.06,0,.072,.021)
        if(!a) {if(i===2)fuse=part;else installed=part}
      }
      for(let a=0;a<15;a++)box(black,-.46+.066*a,1.95,-.027,.021,.087,.025)
    } else if(i===4) {
      pipe(green,0,1.11,-.14,.176,2.19)
      for(const y of [.203,.286,.91,.98,1.639,1.71])pipe(steel,0,y,-.14,.226,.06)
      pipe(green,0,1.296,-.154,.106,1.48,PI/2)
      disk(steel,0,1.298,.084,.193,.283)
      disk(black,0,1.298,.184,.127,.204)
      gauge(k,.407,1.84,.043,.181)
      wheel=kit(k.g,0,1.298,.292)
      const rim=new T.Mesh(new T.TorusGeometry(.409,.042,10,36),new T.MeshStandardMaterial({color:red,map:patina}))
      wheel.g.add(rim)
      for(let a=0;a<3;a++)wheel.pipe(red,0,0,0,.029,.816,a*PI/3)
      wheel.disk(red,0,0,0,.096,.088)
      wheel.disk(tin,0,0,.055,.054,.037)
      decal(k,'TURN   CCW',-.412,.624,.04,.497,.096,'#d29431')
      box(black,-.412,.624,-.157,.53,.131,.38)
    } else {
      for(const s of [-1,1]) {
        box(steel,s*.692,1.086,-.122,.16,2.17,.508)
        for(let j=0;j<9;j++)box(black,s*.692,.21+j*.221,.14,.13,.079,.037,0,-.45)
      }
      box(lead,0,2.09,-.11,1.52,.184,.536)
      panel(canvas(320,512,(c,w,h)=>{
        c.fillStyle='#c9e7d4'; c.fillRect(0,0,w,h)
        for(let j=0;j<8;j++){
          c.strokeStyle='rgba(12,38,35,'+(.86-j*.104)+')'; c.lineWidth=31-3*j
          c.strokeRect(16+j*14,12+j*22,w-32-j*28,h-24-j*44)
        }
      }),0,1.019,-.352,1.26,2.04,1.3)
      door=kit(k.g,0,0,-.145)
      door.box(green,0,1,0,1.255,2,.19)
      for(const y of [.203,.543,.883,1.886])door.box(lead,0,y,.096,1.205,.066,.068)
      door.disk(steel,0,1.51,.098,.295,.089)
      door.disk(black,0,1.51,.156,.244,.032)
      for(let j=0;j<8;j++)door.disk(tin,sin(j*PI/4)*.269,1.51+cos(j*PI/4)*.269,.152,.014,.027)
      door.box(yellow,0,.986,.205,.697,.082,.063)
      for(const s of [-1,1])door.box(lead,.37*s,.986,.149,.073,.122,.162)
      decal(door,'PUSH TO EXIT',0,1.135,.101,.599,.09)
    }
  })
  parts.forEach(build=>build())
  parts.length=0
  for(const {g} of cabinets)g.traverse(item=>{
    if(item===door.g||item===card.g||item===wheel.g)return
    item.updateMatrix()
    item.matrixAutoUpdate=false
  })

  // One fixed camera looking down a partially submerged pump gallery.
  // Refract the lower part of the frame scanline by scanline for the water.
  function makeFeed() {
    return canvas(384,288,(c,w,h)=>{
      const line=(x,y,u,v,width,col)=>{
        c.beginPath();c.moveTo(x,y);c.lineTo(u,v)
        c.lineWidth=width;c.strokeStyle=col;c.stroke()
      }
      const fog=c.createRadialGradient(190,145,1,190,145,215)
      fog.addColorStop(0,'#70967f');fog.addColorStop(1,'#0b1917')
      c.fillStyle=fog;c.fillRect(0,0,w,h)
      for(let i=1;i<9;i++){
        const d=i*i*.02
        const x=160*d,y=140-124*d
        for(const s of [-1,1]){
          line(192+s*x,y,192+s*x,140+75*d,15*d,'#1b3029')
          line(192+s*x,y,192+s*x*.97,140+75*d,2*d,'#99b692')
        }
        line(192-x,y,192+x,y,16*d,'#132623')
        line(192-x/4,y,192+x/4,y,6*d,'#d4ffdb')
      }
      for(let i=0;i<3;i++) {
        const y=93+i*47
        line(0,y,176,141,23,'#0a1818')
        line(0,y-8,169,135,4,'#678475')
      }
      line(352,40,352,229,68,'#132a25')
      line(328,47,328,229,9,'#466655')
      for(let i=0;i<4;i++)line(302,61+i*43,390,61+i*43,13,'#10211d')
      for(let i=0;i<45;i++){
        c.strokeStyle='#bae9ce55';c.lineWidth=rand()*1.5;c.beginPath()
        c.moveTo(315+rand()*70,rand()*65)
        c.quadraticCurveTo(254+rand()*102,40+rand()*120,96+rand()*200,0)
        c.stroke()
      }
      for(let i=0;i<5;i++){
        const x=250+i*21,y=42+rand()*67
        line(363,0,x,y,8,'#091311')
        line(x,y,x-55-i*6,y+26,5,'#091311')
        line(x-55-i*6,y+26,x-68-i*6,y+62,2,'#091311')
      }
      for(let j=196;j<h;j++)c.drawImage(c.canvas,0,391-j,w,1,rand()*8-4,j,w,1)
      c.fillStyle='#09201e7a';c.fillRect(0,196,w,h-196)
      scuff(c,w,h,780)
      text(c,'CAM 03   /   PUMPS',95,23,16,'#d0ffd8')
      text(c,'11   04   1998',307,267,16,'#d0ffd8')
    })
  }
  const signal=video.getContext('2d')
  function scan(t,offline) {
    const c=signal
    if(!offline) {
      c.drawImage(feed,0,0)
      const y=Math.floor(269*rand())
      c.drawImage(feed,0,y,380,9,rand()*8-4,y,380,9)
      if(t%1<.5) {c.fillStyle='#da622b'; c.fillRect(350,16,13,13)}
    } else {
      c.fillStyle='#051411';c.fillRect(0,0,384,288)
      if(t%3>1)text(c,'NO SIGNAL',192,144,19,'#62846d')
    }
    c.fillStyle='#03101258'
    for(let i=0;i<288;i+=3)c.fillRect(0,i,384,1)
    c.fillStyle='#b1e5cd1a';c.fillRect(0,t*89%306-18,384,18)
    scuff(c,384,288,300)
    monitor.needsUpdate=true
  }
  let last=-1,nextScan=0,punched=0,angle=0,opening=0
  function update(dt,t,stage) {
    const changed=last!==stage
    if(camera) {
      camera.updateMatrixWorld()
      view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      const {x:a,z:b}=camera.position
      for(const {g,x,z,bound} of cabinets) {
        g.visible=view.intersectsSphere(bound)&&b>=z-.59&&
          !obscured(a,b,x,z,.8,.4)&&!obscured(b,a,z,x,.4,.8)
      }
    }
    if(changed||(cabinets[1].g.visible&&t>=nextScan)){
      scan(t,stage>=2)
      nextScan=t+(stage>=2?.28:.105)
    }
    if(changed){
      fuse.g.visible=stage<3
      installed.g.visible=stage>=4
      pilots.forEach(({lamp,bloom},i)=>{
        const color=i===stage?0x9ffff3:i<stage?0x3c9966:0x7a3423
        lamp.material.color.setHex(color);bloom.material.color.setHex(color)
      })
      if(last<0||stage===0){
        punched=stage>=1?1:0
        angle=stage>=5?PI*3:0
        opening=stage===6?1:0
      }
      last=stage
    }
    pilots.forEach(({bloom},i)=>{
      bloom.material.opacity=i===stage?.7+.26*sin(t*5):.12
    })
    if(stage>=1)punched=Math.min(1,punched+dt*3)
    card.g.position.y=1.31-.11*punched
    card.g.position.z=.105-.14*punched
    if(stage>=5)angle=Math.min(PI*3,angle+dt*6)
    wheel.g.rotation.z=angle
    if(stage===6)opening=Math.min(1,opening+dt*.7)
    door.g.position.y=2.02*opening
    door.g.visible=opening<1
    // Pull the shutter behind the fixed header before lifting it.
    door.g.position.z=-.145-Math.min(1,opening*12)*.115
  }
  return {boxes,update}
}
