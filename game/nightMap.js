// Relay 09. Every room shares the same service grid. Wall returns and solid
// props register their footprints as they are built, including rotated pieces.
export function createNightMap(T, scene) {
  const {PI,cos,sin,abs} = Math
  const boxes = [], batches = new Map(), rotors = []
  const rooms = ['SWITCHGEAR','DISCHARGE','PUMPS','TURBINES','EXCHANGE','ARCHIVE','LOCKERS','ARRIVALS','SECURITY']
  let seed = 4081
  const rnd = (a=0,b=1) => a + (b-a) * ((seed = Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const one = values => values[Math.floor(rnd(0,values.length))]
  const iron=0x374348, dark=0x1c262a, alloy=0x777d78, rust=0x884630, brass=0xac8751
  const blue=0x476770, bone=0xb3ae98, red=0x9d3329, yellow=0xc78c39
  const paint = new T.MeshLambertMaterial()
  const lamp = (name,color,intensity) => new T.MeshLambertMaterial({
    name, color:0x404040, emissive:color, emissiveIntensity:intensity
  })
  const tube=lamp('tube',0xbceaff,1.4), emergency=lamp('emergency',0xff5a19,1.1)
  const led=new T.MeshBasicMaterial()
  const block = new T.BoxGeometry(), pipe = new T.CylinderGeometry(1,1,1,12)
  const cable = new T.CylinderGeometry(1,1,1,5,1,true)
  const round = new T.TorusGeometry(1,.12,6,18)
  const dummy = new T.Object3D(), up=new T.Vector3(0,1,0)
  let ox=0,oz=0,a=0,ca=1,sa=0
  function frame(x,z,angle=0) { ox=x; oz=z; a=angle; ca=cos(a); sa=sin(a) }
  function pos(x,y,z) { return new T.Vector3(ox+x*ca+z*sa,y,oz-x*sa+z*ca) }
  function solid(x,z,w,d) {
    const p=pos(x,0,z)
    boxes.push({x:p.x,z:p.z,w:abs(w*ca)+abs(d*sa),d:abs(d*ca)+abs(w*sa)})
  }
  const bay = n => n < -4 ? -1 : n > 4 ? 1 : 0
  function instance(shape,material,color) {
    // Keep structural shapes in the torch's shadow pass. Group the thousands
    // of small parts by bay, so looking away culls their entire batch.
    const {x,y,z}=dummy.scale
    const large=material===paint && y>.27 && x>.105 && z>.105
    const detail=material===paint && !large && shape!==round
    const cell=detail ? bay(dummy.position.x)+3*bay(dummy.position.z) : 'all'
    const key=shape.uuid+material.uuid+cell
    if (!batches.has(key)) batches.set(key,{shape,material,large,items:[]})
    dummy.updateMatrix()
    batches.get(key).items.push([dummy.matrix.clone(),color])
  }
  function box(color,x,y,z,w,h,d,material=paint,spin=0,shape=block) {
    dummy.position.copy(pos(x,y,z))
    dummy.rotation.set(0,a,spin,'YXZ')
    dummy.scale.set(w,h,d)
    instance(shape,material,color)
  }
  function rod(color,x,y,z,x2,y2,z2,r) {
    const start=pos(x,y,z), end=pos(x2,y2,z2)
    dummy.position.copy(start).lerp(end,.5)
    dummy.scale.set(r,start.distanceTo(end),r)
    dummy.quaternion.setFromUnitVectors(up,end.sub(start).normalize())
    instance(r<=.033?cable:pipe,paint,color)
  }
  function wheel(x,y,z,r) {
    box(red,x,y,z,r,r,r,paint,0,round)
    for(let i=0;i<3;i++) box(red,x,y,z,r*2,.032,.038,paint,i*PI/3)
    rod(brass,x,y,z-.22,x,y,z+.045,.052)
  }

  function texture(w,h,draw) {
    const el=document.createElement('canvas')
    el.width=w; el.height=h
    draw(el.getContext('2d'),w,h)
    const t = new T.CanvasTexture(el)
    t.colorSpace=T.SRGBColorSpace
    t.anisotropy=2
    return t
  }
  // Several scales of concrete grain plus spalled paint, casting seams, and
  // water runs. Reuse a small noise tile to avoid a readback of the map.
  const grain=document.createElement('canvas')
  grain.width=grain.height=256
  const gc=grain.getContext('2d')
  const noise=gc.createImageData(256,256)
  for(let i=0;i<noise.data.length;i+=4) {
    noise.data[i]=noise.data[i+1]=noise.data[i+2]=rnd(0,256)
    noise.data[i+3]=255
  }
  gc.putImageData(noise,0,0)
  function weather(c,w,h) {
    c.save()
    c.globalCompositeOperation='overlay'
    for (const [scale,alpha] of [[.125,.19],[.5,.16],[2,.19],[8,.32],[32,.26]]) {
      c.globalAlpha=alpha
      const size=Math.max(256,w*scale)
      for(let x=0;x<w;x+=size) for(let y=0;y<h;y+=size) c.drawImage(grain,x,y,size,size)
    }
    c.restore()
  }
  const wallMap=texture(1024,512,(c,w,h)=>{
    c.fillStyle='#a39e91'; c.fillRect(0,0,w,h)
    c.fillStyle='#416569'; c.fillRect(0,338,w,h)
    c.fillStyle='#243c40'; c.fillRect(0,318,w,13)
    for(let x=0;x<w;x+=256) {
      c.fillStyle='#262c2d88'; c.fillRect(x,0,2,h)
      c.fillStyle='#e5e1cf80'; c.fillRect(x+2,0,1,h)
      for(let y=48;y<h;y+=136) {
        for(const u of [x+28,x+228]) {
          c.fillStyle='#37363581'; c.beginPath(); c.arc(u,y,3,0,2*PI); c.fill()
          c.fillStyle='#161a2180'; c.fillRect(u-2,y-1,3,2)
        }
      }
    }
    for(let i=0;i<380;i++) {
      const x=rnd(0,w),y=one([0,0,0,318,338,470,rnd(0,500)])
      const len=rnd(5,175),width=rnd(.5,12)
      const stain=c.createLinearGradient(x,y,x,y+len)
      stain.addColorStop(0,one(['#6e3e1880','#282a2866','#55412848','#d2cec35c']))
      stain.addColorStop(1,'#28291b00')
      c.fillStyle=stain; c.fillRect(x,y,width,len)
      c.fillRect(x+width*1.1,y,.9,len)
    }
    for(let i=0;i<150;i++){
      const x=rnd(0,w),y=rnd(0,h)
      c.fillStyle=one(['#6c553899','#8e8670ad','#a7a08dbb'])
      for(let j=0;j<11;j++) c.fillRect(x+rnd(-6,6),y+rnd(-4,6),rnd(.3,5),rnd(.4,3))
    }
    const shade=c.createLinearGradient(0,0,0,h)
    for(const [f,col] of [[0,'#020706d4'],[.25,'#00000000'],[.82,'#00000000'],[1,'#080d0dbb']]) shade.addColorStop(f,col)
    c.fillStyle=shade; c.fillRect(0,0,w,h)
    weather(c,w,h)
  })
  const wallPaint = new T.MeshPhongMaterial({map:wallMap,bumpMap:wallMap,bumpScale:.035,shininess:12,specular:0x111111})
  const slabs=new Map()
  function wall(x,w,h=4.2,u=0) {
    const key=w+'-'+u
    if(!slabs.has(key)) {
      const geometry=new T.BoxGeometry()
      const uv=geometry.attributes.uv
      for(let i=0;i<uv.count;i++) uv.setXY(i,(u+uv.getX(i)*w)/8,1-(1-uv.getY(i))*h/4.2)
      slabs.set(key,geometry)
    }
    box(0xffffff,x,4.2-h/2,0,w,h,.22,wallPaint,0,slabs.get(key))
    if(h<4) return
    box(iron,x,.09,0,w,.18,.26)
    box(alloy,x,1.55,0,w,.035,.245)
    solid(x,0,w,.26)
  }

  // One atlas for two-sided wayfinding placards and maintenance notices.
  const labels=[...rooms, 'STAFF ENTRY','RELAY 09','HIGH VOLTAGE','NO ENTRY','WEAR PPE','TIDE GATE','KEEP CLEAR']
  const signs=texture(1024,1024,(c)=>{
    for(let i=0;i<labels.length;i++) {
      c.save()
      c.translate((i%2)*512,Math.floor(i/2)*128)
      c.fillStyle='#111c1f'; c.fillRect(0,0,512,128)
      const ink=i<9?'#dfefdf':'#ffb345'
      c.strokeStyle=ink; c.lineWidth=3; c.strokeRect(8,8,496,112)
      c.fillStyle=i<9?'#ce902e':'#802516'; c.fillRect(14,14,86,100)
      c.textBaseline='middle'
      c.textAlign='center'
      c.font='900 52px Arial'
      c.fillStyle=i<9?'#141b1b':'#ffd78d'
      c.fillText(i<9?'0'+(i+1):'!',57,68)
      c.font='900 59px Arial'
      c.fillStyle=ink
      c.fillText(labels[i],302,68,372)
      c.restore()
    }
    weather(c,1024,1024)
  })
  const signMat = new T.MeshLambertMaterial({map:signs,emissiveMap:signs,emissive:0xffffff,emissiveIntensity:.30})
  const marked=[]
  function sign(id,x,y,z,w,dir=1) {
    const p=pos(x,y,z)
    marked.push({p,w,id,angle:a+(dir===1?0:PI)})
  }
  function assembleSigns() {
    const vertices=[],uv=[],indices=[]
    for(const {p,w,id,angle} of marked) {
      const i=vertices.length/3
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]) {
        vertices.push(p.x+(u-.5)*w*cos(angle),p.y+(v-.5)*w/4,p.z-(u-.5)*w*sin(angle))
        uv.push(((id%2)*512+2+508*u)/1024,1-(Math.floor(id/2)*128+126-124*v)/1024)
      }
      indices.push(i,i+1,i+2,i,i+2,i+3)
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices,3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv,2))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    scene.add(new T.Mesh(geometry,signMat))
  }

  function portal(near,far) {
    wall(-2.85,2.3); wall(2.85,2.3,4.2,5.7); wall(0,3.4,1.1,2.3)
    box(iron,0,3.23,0,3.75,.26,.44)
    box(dark,0,3.145,0,3.8,.07,.48)
    for (const s of [-1,1]) {
      box(iron,1.79*s,1.55,0,.18,3.1,.44)
      box(alloy,1.73*s,1.55,0,.055,3.1,.47)
      box(dark,1.82*s,.39,0,.23,.78,.49)
      solid(s*1.81,0,.22,.49)
      for(let j=0;j<4;j++) box(yellow,1.82*s,.1+j*.18,0,.184,.071,.5,paint,-.42)
      box(dark,0,3.51,s*.19,2.4,.66,.15)
      sign(s===1?far:near,0,3.51,s*.27,2.3,s)
      box(iron,1.82*s,2.76,s*.29,.22,.42,.12)
      box(0xffffff,1.82*s,2.76,s*.37,.13,.27,.08,emergency)
      for(let i=-1;i<2;i++) box(dark,1.82*s,2.76+i*.105,s*.42,.185,.016,.021)
    }
    box(iron,0,.01,0,3.4,.02,.46)
    for(const s of [-1,1]) box(alloy,0,.021,s*.16,3.4,.008,.023)
  }
  for(let n=0;n<3;n++) {
    const c=n*8-8
    for(const i of [-12,12]) {
      frame(c,i); wall(0,8)
      frame(i,c,PI/2); wall(0,8)
    }
    for(let j=0;j<2;j++) {
      const line=j*8-4
      frame(c,line); portal((j+1)*3+n,j*3+n)
      frame(line,c,PI/2); portal(n*3+j+1,n*3+j)
    }
  }

  // Distinct silhouettes break up the floor plan. Keep the four crossing
  // aisles passable so a running player has more than one way out.
  function locker(x,z,count=3) {
    const width=.5*count
    solid(x,z,width,.68)
    box(dark,x,1.03,z,width,2.06,.59)
    box(iron,x,2.08,z,width+.03,.067,.63)
    for(let i=0;i<count;i++) {
      const s=x+.5*(i-(count-1)/2)
      box(one([0x627d79,0x536868,0x5b7573]),s,1.062,z+.31,.483,1.962,.041)
      for(let j=0;j<4;j++) box(dark,s,1.64+j*.046,z+.335,.287,.024,.02)
      box(alloy,s-.119,1.13,z+.35,.072,.22,.033)
      box(dark,s-.119,1.13,z+.37,.039,.145,.04)
      box(bone,s,1.895,z+.337,.17,.063,.015)
      box(one([iron,rust]),s+.16,.26,z+.337,.072,.124,.012)
    }
  }
  function motor(x,z) {
    solid(x,z,1.75,1.84)
    box(iron,x,.15,z,1.72,.3,1.82)
    box(alloy,x,.32,z,1.62,.07,1.72)
    box(blue,x,.52,z,1.25,.38,1.27)
    rod(blue,x,1.19,z-.74,x,1.19,z+.64,.69)
    for(let i=-3;i<=3;i++) rod(i===3?yellow:iron,x,1.19,z+i*.21,x,1.19,z+i*.21+.039,.74)
    rod(dark,x,1.19,z+.68,x,1.19,z+.72,.55)
    rod(alloy,x,1.19,z+.72,x,1.19,z+.83,.21)
    for(let i=0;i<9;i++) {
      const k=PI*i/9
      box(iron,x,1.19,z+.795,1.08,.022,.023,paint,k)
      rod(alloy,x+.632*cos(2*k),1.19+.632*sin(2*k),z+.68,x+.632*cos(2*k),1.19+.632*sin(2*k),z+.73,.032)
    }
    rod(rust,x,1.66,z-.44,x,4.2,z-.44,.27)
    for(const h of [1.94,2.1,3.61]) rod(iron,x,h,z-.44,x,h+.08,z-.44,.34)
    wheel(x,2.54,z+.04,.314)
  }
  function cabinet(x,z) {
    solid(x,z,1.6,.87)
    box(iron,x,1.28,z,1.56,2.56,.61)
    box(dark,x,2.56,z,1.58,.11,.65)
    for(const s of [-1,1]) {
      const k=x+s*.38
      box(0x737b71,k,1.32,z+.307,.734,2.31,.035)
      box(dark,k,1.99,z+.34,.61,.34,.07)
      for(let j=-1;j<=1;j++) {
        box(iron,k+.181*j,1.99,z+.38,.147,.18,.05)
        box(bone,k+.181*j,1.99,z+.409,.116,.09,.02)
        box(dark,k+.181*j,1.99,z+.424,.008,.084,.01,paint,rnd(-.4,.4))
        box(one([0x8e2113,0xc48732,0x557957]),k+.181*j,1.66,z+.377,.066,.047,.04,led)
      }
      box(dark,k+.19,1.16,z+.371,.086,.29,.055)
      for(let j=0;j<5;j++) box(iron,k,.34+j*.052,z+.34,.5,.031,.017)
      sign(11,k,1.38,z+.329,.43)
    }
    for(let i=-2;i<=2;i++) rod(i===1?yellow:dark,x+.19*i,2.6,z,x+.19*i,4.2,z,.053)
  }
  function shelving(x,z) {
    solid(x,z,1.74,.69)
    for(const side of [-1,1]) for(const depth of [-1,1]) box(iron,x+.827*side,1.22,z+.31*depth,.052,2.44,.054)
    for(let j=0;j<=4;j++) {
      const h=.11+j*.55
      box(alloy,x,h,z,1.69,.051,.616)
      box(iron,x,h-.031,z+.32,1.68,.07,.023)
      for(let i=-1;i<=1;i++) {
        if(rnd()<.25) continue
        const px=x+.502*i+rnd(-.046,.045),d=z+rnd(-.065,.07),height=rnd(.255,.435)
        box(one([0x947656,0x685744,0x8a785a]),px,h+.025+height*.5,d,.45,height,.518)
        box(0x645442,px,h+.026+height,d,.466,.048,.524)
        box(bone,px,h+.02+height*.5,d+.261,.275,.086,.009)
        box(iron,px,h+.018+height*.5,d+.268,.131,.026,.009)
      }
    }
    box(rust,x,1.15,z-.31,.032,2.69,.03,paint,.61)
  }
  function drum(x,z) {
    solid(x,z,.66,.66)
    rod(one([rust,blue,0x55534a]),x,.03,z,x,.96,z,.315)
    for(const y of [.03,.34,.67,.94]) rod(iron,x,y,z,x,y+.035,z,.33)
    rod(yellow,x,.72,z,x,.79,z,.317)
    rod(dark,x-.115,.975,z+.08,x-.115,.996,z+.08,.044)
  }
  function desk(x,z) {
    solid(x,z,1.65,1.06)
    box(0x725a45,x,.79,z,1.65,.08,.819)
    for(const d of [-1,1]) {
      box(iron,x+.61*d,.387,z,.31,.751,.71)
      for(let i=0;i<3;i++) {
        box(alloy,x+.61*d,.152+.23*i,z+.371,.283,.203,.032)
        box(iron,x+.61*d,.189+.23*i,z+.396,.136,.022,.026)
      }
    }
    box(dark,x-.11,.88,z-.08,.31,.094,.31)
    box(0x6d7169,x-.11,1.12,z-.085,.61,.451,.509)
    box(dark,x-.11,1.12,z+.178,.513,.354,.039)
    box(0x183237,x-.11,1.12,z+.204,.457,.306,.02,led)
    for(let i=0;i<7;i++) box(0x407071,x-.11,1+i*.039,z+.217,.41,.003,.006,led)
    box(alloy,x-.13,.842,z+.295,.55,.03,.17)
    for(let i=0;i<3;i++) box(iron,x-.13,.861,z+.25+.04*i,.49,.017,.028)
    rod(bone,x+.512,.83,z+.203,x+.512,.968,z+.203,.052)
    rod(dark,x+.512,.966,z+.203,x+.512,.971,z+.203,.046)
    box(bone,x+.438,.838,z-.143,.218,.011,.32)
  }
  function riser(x,z) {
    solid(x,z,1.46,.922)
    for(let i=-1;i<2;i++){
      const p=x+.478*i,r=i===0?.202:.148
      rod(i===0?rust:blue,p,.03,z,p,4.2,z,r)
      for(const y of [.08,.97,1.63,2.84,3.74]) rod(iron,p,y,z,p,y+.063,z,r+.046)
    }
    wheel(x,1.39,z+.41,.257)
    sign(15,x,2.53,z+.23,.949)
  }
  for(let id=0;id<9;id++) {
    const x=id%3*8-8,z=Math.floor(id/3)*8-8
    frame(x,z)
    if(id===0) cabinet(-2.71,-3.44)
    if(id===1) riser(-2.78,-3.37)
    if(id===2 || id===3) motor(-2.76,-2.78)
    if(id===4) drum(-2.94,-3.2)
    if(id===5) shelving(-2.75,-3.44)
    if(id===6) locker(-2.75,-3.5)
    if(id===7) desk(-2.75,-3.22)
    if(id===8) cabinet(-2.77,-3.5)
    frame(x,z,PI)
    if(id===0 || id===3) {cabinet(-2.78,-3.5); riser(2.8,-3.36)}
    if(id===1) {drum(3.22,-2.26);drum(2.39,-2.82);drum(3.18,-3.24)}
    if(id===2) {motor(-2.78,-2.75);riser(2.72,-3.33)}
    if(id===4) riser(-2.71,-3.36)
    if(id===5) {shelving(2.77,-3.46);shelving(-2.76,-3.39)}
    if(id===6) {locker(2.76,-3.49); locker(-2.78,-3.49)}
    if(id===7) {locker(2.77,-3.49);drum(-3,-3.21)}
    if(id===8) {desk(-2.79,-3.2);desk(2.74,-3.17)}
  }

  // Recessed extraction fans behind steel louvres on the two end walls.
  const vane=new T.BoxGeometry(.225,.773,.03)
  const vaneMat=new T.MeshLambertMaterial({color:0x6e756b})
  for(const s of [-1,1]) for(const z of [-8,0,8]) {
    frame(12*s,z,-PI*s/2)
    box(iron,0,2.28,.119,2.96,2.92,.154)
    box(dark,0,2.28,.206,2.67,2.65,.102)
    box(0x131b1c,0,2.28,.29,1.097,1.097,.55,paint,0,round)
    rod(0x111a1b,0,2.28,.251,0,2.28,.292,1.08)
    rod(alloy,0,2.28,.292,0,2.28,.455,.19)
    const spin=new T.InstancedMesh(vane,vaneMat,6)
    const mount=new T.Group()
    mount.position.copy(pos(0,2.28,.353)); mount.rotation.y=a
    mount.add(spin)
    scene.add(mount)
    for(let i=0;i<6;i++) {
      const k=i*PI/3
      dummy.position.set(-sin(k)*.615,cos(k)*.615,0)
      dummy.rotation.set(0,.332,k-.264,'ZYX')
      dummy.scale.set(1,1,1)
      dummy.updateMatrix()
      spin.setMatrixAt(i,dummy.matrix)
    }
    rotors.push({spin,rate:rnd(.33,2.14)*s})
    for(let i=-6;i<=6;i++) box(iron,0,2.28+i*.2,.464,2.65,.043,.064)
    for(let i=-1;i<=1;i++) box(iron,i*.862,2.28,.495,.043,2.65,.063)
    solid(0,.28,2.94,.486)
  }

  frame(0,12,PI)
  box(iron,0,1.65,.18,3.43,3.3,.15)
  for(let i=0;i<24;i++) {
    box(i<2?dark:0x485858,0,.067+i*.122,.26,3.09,.107,.056)
    box(0x536462,0,.111+i*.122,.288,3.09,.012,.016)
  }
  for(const s of [-1,1]) box(dark,s*1.589,1.5,.331,.164,3.06,.185)
  sign(9,0,3.18,.273,1.823)
  sign(12,0,1.53,.318,.85)
  solid(0,.22,3.41,.42)
  frame(0,-12)
  sign(14,0,2.9,.145,2.11)
  for(let j=0;j<8;j++) {
    box(iron,0,1.3+j*.186,.188,2.55,.163,.126)
    box(alloy,0,1.324+j*.186,.265,2.55,.015,.015)
  }
  solid(0,.165,2.6,.2)
  frame(8,-12)
  sign(13,0,2.1,.141,1.79)
  frame(-8,-12)
  sign(11,0,2.1,.141,1.79)
  frame(-8,12,PI)
  sign(10,0,2.31,.14,2.09)
  frame(8,12,PI)
  sign(15,0,2.11,.14,1.99)
  assembleSigns()

  // A printed evacuation diagram hangs over the arrivals desk.
  const layout=texture(768,512,(c,w,h)=>{
    c.fillStyle='#19292a'; c.fillRect(0,0,w,h)
    c.fillStyle='#e8ae4e'; c.font='900 49px Arial'; c.fillText('RELAY 09',21,56)
    c.fillStyle='#9bb5b1'; c.font='bold 24px Arial'
    c.fillText('COASTAL FLOOD CONTROL',267,54)
    c.textAlign='center'
    for(let id=0;id<9;id++){
      const x=146+238*(id%3),y=157+127*Math.floor(id/3)
      c.fillStyle=id===7?'#d5a148':'#486765'
      c.fillRect(x-109,y-54,218,108)
      c.fillStyle='#c9cbac'
      if(id%3!==2) c.fillRect(x+109,y-12,20,24)
      if(id<6) c.fillRect(x-12,y+54,24,19)
      c.fillStyle=id===7?'#142120':'#efedd6'
      c.font='bold 26px Arial'
      c.fillText('0'+(id+1),x,y-10)
      c.fillText(id===7?'YOU ARE HERE':rooms[id],x,y+26,196)
    }
    weather(c,w,h)
  })
  frame(0,4)
  box(iron,-2.75,2.26,.156,1.786,1.218,.083)
  const diagram = new T.Mesh(new T.PlaneGeometry(1.716,1.148),new T.MeshLambertMaterial({
    map:layout,emissiveMap:layout,emissive:0xffffff,emissiveIntensity:.24
  }))
  diagram.position.set(-2.75,2.26,4.199)
  scene.add(diagram)

  const strands=[]
  function thread(x,y,z,x2,y2,z2) {
    strands.push(...pos(x,y,z).toArray(),...pos(x2,y2,z2).toArray())
  }
  function web(size) {
    const x=-3.82,z=3.82,y=4.09
    const rays=13
    function point(i,t) {
      const k=i/rays
      return [x+size*t*(1-k),y-size*t*(.075+1.06*k*k)+.032*sin(i),z-size*t*(.27+.478*sin(PI*k))]
    }
    for(let i=0;i<=rays;i++) {
      thread(x,y,z,...point(i,rnd(.86,1.12)))
      if(!i) continue
      for(let j=0;j<8;j++) {
        if(rnd()<.21) continue
        const t=(j+1)/9
        const p=point(i,t), q=point(i-1,t),mid=point(i-.5,t)
        mid[1]-=rnd(.012,.049)
        thread(...p,...mid);thread(...mid,...q)
      }
    }
    thread(x,y,z,x+size,y-.03,z-size*.25)
    thread(x,y,z,x+size*.64,y-size*.46,z)
  }
  for(let id=0;id<9;id++) {
    const x=id%3*8-8,z=Math.floor(id/3)*8-8
    frame(x,z)
    // Suspended reflector, guards and separate replaceable tubes.
    for(const s of [-1,1]) {
      rod(dark,s*.91,3.84,0,s*.91,4.2,0,.016)
      box(iron,s*1.12,3.78,0,.069,.19,.546)
      box(0xffffff,0,3.76,s*.113,2.11,.071,.075,tube)
      box(iron,0,3.75,s*.24,2.26,.087,.033)
    }
    box(iron,0,3.866,0,2.32,.113,.568)
    box(bone,0,3.801,0,2.17,.023,.463)
    for(let i=-2;i<=2;i++) box(alloy,i*.465,3.694,0,.018,.016,.476)

    // Utility mains and steel clamps disappear into the concrete headers.
    for(let lane=0;lane<3;lane++) {
      const dx=-2.75+lane*.342,r=[.142,.092,.064][lane]
      rod([rust,blue,alloy][lane],dx,3.83,-4,dx,3.83,4,r)
      for(const p of [-3,-1.11,1.11,3]) rod(iron,dx,3.83,p-.029,dx,3.83,p+.03,r+.032)
    }
    for(const p of [-3,0,3]) {
      box(iron,-2.39,3.61,p,1.32,.069,.117)
      for(const side of [-1,1]) box(iron,-2.39+side*.598,3.915,p,.039,.576,.054)
    }
    box(0x536166,2.61,3.815,0,.997,.47,8)
    for(let j=-3;j<=3;j+=1.5) box(iron,2.61,3.815,j,1.049,.512,.052)
    for(let j=0;j<10;j++) box(iron,2.61,3.573,-2+j*.066,.81,.026,.029)
    for(let i=-1;i<2;i++) box(iron,0,4.117,i*2.7,8,.142,.149)
    const sag=rnd(.29,.88)
    for(let strand=0;strand<2;strand++) {
      const height=k=>3.996-(sag+strand*.17)*sin(PI*k/12)
      const dz=2.68+.051*strand
      for(let j=0;j<12;j++) rod(strand===0?dark:rust,j*.346-2, height(j),dz,(j+1)*.346-2,height(j+1),dz,.017)
    }
    web(rnd(.9,2))
    frame(x,z,PI/2)
    if(id===8 || id===1 || id===4 || id===2) web(rnd(1.3,2.4))
  }
  frame(0,0)
  const silk=new T.BufferGeometry()
  silk.setAttribute('position',new T.Float32BufferAttribute(strands,3))
  scene.add(new T.LineSegments(silk,new T.LineBasicMaterial({
    color:0xc9cabc,transparent:true,opacity:.18,depthWrite:false
  })))

  // One floor atlas keeps grout lines, drains and old route paint aligned
  // across room boundaries. Contact shadows use the same footprints as play.
  const floorMap=texture(2048,2048,(c,w,h)=>{
    c.save()
    c.setTransform(w/24,0,0,h/24,w/2,h/2)
    function rect(color,x,z,s,d) {
      c.fillStyle=color; c.fillRect(x,z,s,d)
    }
    function wash(x,z,w,d,col) {
      c.save()
      c.translate(x,z);c.scale(w,d)
      const f=c.createRadialGradient(0,0,0,0,0,1)
      f.addColorStop(0,col); f.addColorStop(1,'#0b151600')
      rect(f,-1,-1,2,2)
      c.restore()
    }
    rect('#292e2c',-12,-12,24,24)
    for(let x=-12;x<12;x++) for(let z=-12;z<12;z++) {
      rect(one(['#777267','#777165','#736e65','#676962','#746f65']),x+.009,z+.009,.983,.982)
      rect('#d0d5bf55',x+.009,z+.008,.978,.012)
      rect('#27252544',x+.01,z+.984,.974,.011)
      if(rnd()>.13) continue
      c.beginPath()
      c.moveTo(x,z)
      let a=x,b=z
      for(let j=0;j<12;j++){
        a+=rnd(-.032,.162); b+=rnd(-.02,.129)
        c.lineTo(a,b)
      }
      c.strokeStyle='#21211e90';c.lineWidth=.011;c.stroke()
    }
    for(let i=0;i<9;i++) {
      const x=i%3*8-8,z=Math.floor(i/3)*8-8
      wash(x,z,4.7,4.7,'#dad9b233')
      c.save();c.translate(x,z)
      for(let j=0;j<4;j++){
        c.rotate(.5*PI)
        for(const s of [-1,1]) {
          rect('#d7a93aa6',s*1.275-.031,1.26,.063,2.68)
          rect('#393a3655',s*1.275-.06,1.26,.022,2.68)
        }
        rect('#d2a34fa9',-.89,3.53,1.78,.042)
        for(let stripe=0;stripe<4;stripe++) rect('#ebc565ae',-.855+.45*stripe,3.388,.125,.071)
      }
      c.restore()
      const dx=x-.56,dz=z-.317
      rect('#453f39',dx-.041,dz-.038,1.202,.713)
      rect('#161e1e',dx,dz,1.12,.634)
      for(let j=1;j<26;j++) {
        rect('#4b524f',dx+.043*j,dz,.023,.63)
        rect('#929285',dx+.043*j,dz,.009,.63)
      }
      for(let j=1;j<3;j++) rect('#656b65',dx,dz+.21*j,1.12,.02)
      for(const side of [-1,1]) rect('#858573',dx-.017,z+.339*side,1.16,.015)
    }
    c.fillStyle='#d1c7a5d0'; c.font='900 31px Arial'; c.textAlign='center'
    c.save(); c.translate(2.55,8.085); c.scale(.009,.009)
    c.fillText('SECURITY',-14,0,166)
    c.fillRect(79,-15,13,7)
    c.beginPath(); c.moveTo(92,-24);c.lineTo(110,-11);c.lineTo(92,2);c.fill()
    c.restore()
    for(let i=0;i<130;i++) {
      const x=rnd(-12,12),z=rnd(-12,12),l=rnd(.07,1.5)
      wash(x,z,l*1.42,l,'#273339a0')
      for(let j=0;j<17;j++) rect('#41383255',x+rnd(-l,l),z+rnd(-l,l),rnd(.01,.065),rnd(.012,.051))
    }
    for(let i=0;i<35;i++) {
      const x=7.9+1.7*sin(i*.17)+rnd(-.26,.26),z=4.6-.24*i
      wash(x,z,.34,.28,'#53220f91')
      for(let j=0;j<9;j++){
        c.fillStyle='#471b0e96'; c.beginPath()
        c.ellipse(x+rnd(-.3,.3),z+rnd(-.24,.24),rnd(.009,.046),rnd(.019,.081),.4,0,PI*2); c.fill()
      }
    }
    for(const b of boxes) {
      const {x,z,w,d}=b
      for(let j=0;j<8;j++) {
        const halo=.0075*j*j
        rect('#10191b27',x-w*.5-halo,z-d*.5-halo,w+halo*2,d+halo*2)
      }
    }
    c.restore()
    weather(c,w,h)
  })
  const floor=new T.Mesh(new T.PlaneGeometry(24,24),new T.MeshPhongMaterial({
    map:floorMap,bumpMap:floorMap,bumpScale:.046,specular:0x373938,shininess:27
  }))
  floor.rotation.x=-PI/2
  floor.receiveShadow=true
  scene.add(floor)
  const ceiling=new T.Mesh(new T.PlaneGeometry(24.3,24.3),new T.MeshLambertMaterial({map:wallMap,color:0x6d7778}))
  ceiling.rotation.x=PI/2;ceiling.position.y=4.2
  scene.add(ceiling)

  for (const {shape,material,large,items} of batches.values()) {
    const mesh=new T.InstancedMesh(shape,material,items.length)
    const color=new T.Color()
    items.forEach(([m,c],index)=>{
      mesh.setMatrixAt(index,m)
      mesh.setColorAt(index,color.setHex(c))
    })
    mesh.castShadow=large || material===wallPaint
    mesh.receiveShadow=material===paint || material===wallPaint
    mesh.computeBoundingSphere()
    mesh.matrixAutoUpdate=false
    scene.add(mesh)
  }
  batches.clear()
  return {
    boxes,
    update(dt,t,stage) {
      for(const {spin,rate} of rotors) spin.rotation.z+=dt*rate*(stage>=2?.41:1)
    }
  }
}
