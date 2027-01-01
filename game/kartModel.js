// The cockpit, fairings and suspension are batched separately from moving parts.
export function createKart(T,scene,slot) {
  const {PI,sin,cos}=Math,H=PI/2
  const teams=[
    [0xf03823,0xffa314,0x12213d,'TIDAL   RACING'],
    [0x155ae9,0x18e3fd,0x12213d,'TIDAL   RACING'],
    [0x66da10,0xddff24,0x123225,'LIME   RUSH'],
    [0x8633fc,0xe691ff,0x29144b,'NOVA   DRIVE'],
    [0xffce05,0xff7610,0x482817,'SOLAR   GP'],
    [0xff208a,0xffa9df,0x431932,'PULSE   SPORT']
  ]
  const [paint,flash,visor,sponsor]=teams[slot]||teams[0]
  const cpu=slot>=2, segments=cpu?12:16
  const white=0xfff8e0,black=0x151b2b,steel=0x959fb5,gray=0x475166,ink=0x0c1018
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.14})
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group()
    parent.add(g)
    g.position.set(x,y,z)
    return g
  }
  function part(parent,fn,material=mat){
    const pos=[],normal=[],rgb=[],indices=[]
    const c=new T.Color(),m=new T.Matrix4(),e=new T.Euler()
    function add(shape,color,x,y,z,a=0,b=0,d=0){
      m.makeRotationFromEuler(e.set(a,b,d,'YXZ')).setPosition(x,y,z)
      shape.applyMatrix4(m)
      const {position:p,normal:n}=shape.attributes,offset=pos.length/3
      c.set(color)
      for(let i=0;i<p.count;i++){
        pos.push(p.getX(i),p.getY(i),p.getZ(i))
        normal.push(n.getX(i),n.getY(i),n.getZ(i))
        rgb.push(c.r,c.g,c.b)
      }
      for(const index of shape.index.array)indices.push(offset+index)
      shape.dispose()
    }
    fn({
      box:(c,x,y,z,w,h,d,...r)=>add(new T.BoxGeometry(w,h,d),c,x,y,z,...r),
      tube:(c,x,y,z,top,bottom,len,...r)=>add(new T.CylinderGeometry(top,bottom,len,segments),c,x,y,z,...r),
      oval:(c,x,y,z,w,h,d,...r)=>add(new T.SphereGeometry(1,cpu?12:20,cpu?8:12).scale(w,h,d),c,x,y,z,...r),
      ring:(c,x,y,z,r,w,...a)=>add(new T.TorusGeometry(r,w,cpu?4:6,cpu?12:20),c,x,y,z,...a)
    })
    const geo=new T.BufferGeometry()
    for(const [k,data] of Object.entries({position:pos,normal,color:rgb}))
      geo.setAttribute(k,new T.Float32BufferAttribute(data,3))
    geo.setIndex(indices)
    const mesh=new T.Mesh(geo,material)
    mesh.castShadow=mesh.receiveShadow=material===mat
    parent.add(mesh)
    return mesh
  }
  const root=group(scene),body=group(root),sides=[-1,1]
  const driver=group(body,0,.6,.08)
  const helmet=group(driver,0,.66,0)
  part(body,({box,tube,oval,ring})=>{
    box(black,0,.21,0,1.2,.15,2.15)
    box(paint,0,.29,0,1.14,.13,2.1)
    box(black,0,.38,.06,.71,.15,.84)
    box(black,0,.67,.34,.59,.58,.13,.2)
    box(steel,0,.27,-.85,1.5,.086,.13)
    box(steel,0,.29,.83,1.5,.086,.13)
    box(black,0,.17,-1.17,1.54,.095,.24)
    box(paint,0,.272,-1.156,1.49,.162,.259,.18)
    box(flash,0,.3,-1.272,1.47,.048,.042)
    box(paint,0,.422,-.781,.63,.208,.816,-.353)
    if(cpu){
      for(const s of sides){
        box(slot%2?white:ink,s*.152,.53,-.815,.088,.024,.813,-.353)
        box(flash,s*.152,.547,-.812,.036,.017,.811,-.353)
      }
    }else{
      box(white,0,.53,-.815,.225,.024,.823,-.353)
      box(flash,0,.547,-.812,.076,.017,.816,-.353)
    }
    tube(steel,0,.61,-.461,.036,.042,.374,.47)
    ring(ink,0,.788,-.385,.197,.033,-.38)
    box(gray,0,.788,-.385,.355,.048,.051)
    box(flash,0,.788,-.356,.111,.082,.03)
    box(gray,0,.467,.832,.78,.368,.46)
    for(let i=0;i<9;i++)box(ink,0,.335+.037*i,1.064,.692,.018,.035)
    box(black,0,.199,1.127,1.37,.141,.186)
    box(paint,0,.95,1.035,1.4,.102,.359,.165)
    box(flash,0,1.004,1.199,1.4,.056,.049)
    for(const s of sides){
      box(paint,s*.598,.399,.006,.317,.274,.974)
      box(flash,s*.606,.542,.01,.297,.036,.879)
      box(white,s*.757,.413,.036,.016,.1,.712)
      if(cpu)for(let i=0;i<slot-1;i++)
        box(ink,s*.768,.413,.274-i*.113,.01,.185,.053,-.4)
      box(black,s*.76,.38,-.337,.028,.209,.166)
      for(let i=0;i<3;i++)box(ink,s*.6,.56,.183+.09*i,.217,.019,.04)
      box(black,s*.542,.368,-1.178,.305,.032,.172)
      box(white,s*.542,.388,-1.188,.272,.02,.085)
      box(ink,s*.41,.74,.976,.062,.394,.156,.276)
      box(black,s*.41,.484,.848,.11,.1,.39)
      box(black,s*.691,.939,1.03,.042,.256,.415,.14)
      box(paint,s*.714,.943,1.036,.012,.148,.34,.14)
      box(0xff1718,s*.44,.346,1.094,.246,.083,.052)
      tube(steel,s*.247,.476,1.151,.108,.126,.218,H)
      tube(black,s*.247,.476,1.264,.087,.087,.014,H)
      ring(steel,s*.247,.476,1.266,.101,.015)
      oval(black,s*.159,.572,-.189,.124,.125,.338,.28)
      oval(flash,s*.154,.525,-.514,.108,.136,.177)
    }
  })
  part(driver,({oval,box,tube})=>{
    oval(paint,0,.192,0,.286,.345,.21)
    tube(black,0,.406,0,.141,.194,.133)
    for(const s of sides){
      box(white,s*.138,.22,.172,.061,.393,.064,.008,0,-s*.198)
      oval(flash,s*.24,.331,-.061,.127,.124,.153)
      oval(paint,s*.269,.231,-.169,.095,.109,.204,-.57,s*.17)
      oval(black,s*.211,.164,-.338,.082,.084,.137,.26,-s*.47)
      oval(white,s*.166,.239,-.449,.078,.092,.074)
    }
  })
  part(helmet,({oval,tube,box})=>{
    oval(cpu&&slot%2===0?ink:white,0,0,0,.273,.294,.288)
    oval(paint,0,.053,0,.271,.247,.288)
    oval(flash,0,.092,0,.108,.212,.287)
    oval(cpu?visor:white,0,.097,0,.041,.209,.286)
    if(slot===2)box(ink,0,.295,.022,.034,.084,.245,-.19)
    if(slot===3)for(const s of sides)box(flash,s*.153,.247,.084,.046,.119,.228,-.26,0,-s*.34)
    if(slot===4)box(ink,0,.165,-.202,.422,.032,.22,.11)
    if(slot===5)for(const s of sides)oval(flash,s*.178,.217,.048,.083,.115,.085)
    tube(paint,0,-.166,0,.241,.18,.109)
    for(const s of sides){
      tube(black,s*.26,.001,-.026,.068,.068,.032,0,0,H)
      tube(steel,s*.277,.001,-.026,.041,.041,.015,0,0,H)
      box(ink,s*.09,-.173,-.227,.069,.032,.044,0,-s*.315)
    }
    box(black,0,-.07,.273,.187,.057,.038)
    box(flash,0,-.07,.295,.138,.023,.012)
  })
  part(helmet,({oval})=>{
    oval(visor,0,.01,-.146,.27,.146,.184)
    oval(0x7bcddc,-.051,.075,-.304,.118,.014,.018,0,.14)
  },new T.MeshPhongMaterial({vertexColors:true,specular:0xadd5ff,shininess:68}))
  const wheels=[],flames=[],treads=[]
  for(const s of sides){
    for(const front of [true,false]){
      const r=front ? .263 : .298
      const pivot=group(root,s*.724,r,front?-.823:.821)
      const tire=treads[+front]?.clone()??part(pivot,({tube,ring,box})=>{
        tube(ink,0,0,0,r,r,.28,0,0,H)
        for(const side of sides){
          ring(black,side*.132,0,0,r-.034,.034,0,H)
          tube(black,side*.144,0,0,r-.037,r-.037,.029,0,0,H)
        }
        if(!cpu)for(const a of [-.077,0,.077])ring(black,a,0,0,r-.006,.01,0,H)
        ring(flash,s*.163,0,0,r-.072,.009,0,H)
        ring(steel,s*.169,0,0,.133,.014,0,H)
        for(let i=0;i<3;i++)box(steel,s*.168,0,0,.024,.249,.034,i*PI/3)
        tube(paint,s*.181,0,0,.057,.057,.034,0,0,H)
      })
      if(s<0)treads[+front]=tire
      else { tire.rotation.y=PI; pivot.add(tire) }
      wheels.push({pivot,tire,r,front})
    }
    const flame=group(body,s*.247,.477,1.277)
    part(flame,({tube})=>{
      tube(0x2aaaff,0,0,.404,.005,.089,.8,H)
      tube(0xfffad0,0,0,.198,.009,.091,.396,H)
    },new T.MeshBasicMaterial({vertexColors:true}))
    flames.push(flame)
  }
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=96
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#111a2a';ctx.fillRect(0,0,512,96)
  ctx.fillStyle='#'+flash.toString(16).padStart(6,'0')
  ctx.font='italic 900 88px Arial';ctx.fillText(String(slot+1).padStart(2,'0'),8,80)
  ctx.fillStyle='white';ctx.font='italic 900 58px Arial';ctx.fillText(sponsor,121,69,378)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const decal=new T.Mesh(new T.PlaneGeometry(1.12,.165),new T.MeshBasicMaterial({map}))
  decal.position.set(0,.95,1.231)
  body.add(decal)
  function update(dt,t,speed,steer,drift,boost){
    const ease=1-Math.exp(-dt*12)
    for(const {pivot,tire,r,front} of wheels){
      tire.rotation.x-=speed*dt/r
      if(front)pivot.rotation.y+=(-steer*.45-pivot.rotation.y)*ease
    }
    const lean=steer*Math.min(1,speed/14)
    body.rotation.z+=((drift ? .082 : .05)*lean-body.rotation.z)*ease
    body.position.y=.005*sin(t*46)*Math.min(1,speed/23)
    driver.rotation.z+=(-lean*(drift ? .36 : .21)-driver.rotation.z)*ease
    driver.rotation.x+=((boost?-.219:-.037)-driver.rotation.x)*ease
    helmet.rotation.y+=(-steer*.41-helmet.rotation.y)*ease
    for(let i=0;i<2;i++){
      flames[i].visible=!!boost
      flames[i].scale.z=.95+.21*sin(48*t+i*3)+.12*cos(94*t+i)
    }
  }
  return {root,update}
}
