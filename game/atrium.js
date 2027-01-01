// The mezzanine is architectural. Only furniture at floor level blocks movement.
export function createAtrium(T,scene) {
  const camera=scene.children.find(o=>o.isPerspectiveCamera)
  const root=new T.Group(), boxes=[], batches=new Map(), tmp=new T.Object3D()
  scene.add(root)
  const {PI,sin,cos}=Math
  const metal=new T.MeshPhongMaterial({specular:0x878374,shininess:46})
  const dull=new T.MeshLambertMaterial()
  const glass=new T.MeshPhongMaterial({specular:0x9fbdca,shininess:93})
  const cube=new T.BoxGeometry(), tube=new T.CylinderGeometry(.5,.5,1,28)
  const ring=new T.TorusGeometry(1,.048,10,60), sphere=new T.SphereGeometry(.5,28,18)
  const pot=new T.CylinderGeometry(.5,.37,1,16), leaf=new T.OctahedronGeometry(.5)
  const brass=0xbc955c, bronze=0x856336, iron=0x2a3232, walnut=0x734638
  const limestone=0xbfb8a4, green=0x245452, granite=0x313939
  function put(shape,material,color,x,y,z,w,h,d,yaw=0,tilt=0,roll=0) {
    const key=shape.id+':'+material.id
    if(!batches.has(key)) batches.set(key,{shape,material,items:[]})
    tmp.position.set(x,y,z)
    tmp.rotation.set(tilt,yaw,roll,'YXZ')
    tmp.scale.set(w,h,d)
    tmp.updateMatrix()
    batches.get(key).items.push([tmp.matrix.clone(),color])
  }
  const box=(color,...args)=>put(cube,dull,color,...args)
  const trim=(color,...args)=>put(cube,metal,color,...args)
  const drum=(color,x,y,z,d,h)=>put(tube,metal,color,x,y,z,d,h,d)
  const block=(x,z,w,d)=>boxes.push({x,z,w,d})

  // Armillary sculpture. Its intersecting brass meridians repeat on the woven pennants.
  const cx=24,cz=-18.35
  block(cx,cz,2.24,2.24)
  box(granite,cx,.09,cz,2.24,.18,2.24)
  trim(bronze,cx,.195,cz,2.15,.03,2.15)
  box(0x585b55,cx,.5,cz,1.82,.58,1.82)
  trim(brass,cx,.8,cz,1.88,.032,1.88)
  box(granite,cx,.883,cz,2,.14,2)
  for(const s of [-1,1]) {
    trim(brass,cx,.512,cz+s*.917,.74,.252,.016)
    for(let i=0;i<4;i++) box(bronze,cx,.565-i*.038,cz+s*.927,i?.5:.29,.009,.005)
  }
  drum(iron,cx,.99,cz,1.23,.079)
  drum(bronze,cx,1.08,cz,.62,.128)
  drum(brass,cx,1.22,cz,.24,.27)
  drum(bronze,cx,1.8,cz,.08,1.2)
  for(let i=0;i<3;i++) {
    put(ring,metal,[brass,0x3b8076,0xd3b375][i],cx,2.89,cz,
      1.21-i*.14,1.79-i*.25,1.16,.21+i*PI/3,0,i===1?.44:-.24)
  }
  put(sphere,metal,0xb4734e,cx,2.89,cz,1.22,1.22,1.22)
  put(ring,metal,0x537b70,cx,2.89,cz,.7,.7,.62,0,1.16)

  // A continuous gallery wraps around the two interior walls above the doors.
  function gallery(west,count) {
    function detail(mat,color,u,y,depth,w,h,d) {
      if(west) put(cube,mat,color,12+depth,y,-12-u,d,h,w)
      else put(cube,mat,color,12+u,y,-12-depth,w,h,d)
    }
    const span=count*3, start=west?1.48:0
    for(const [color,y,depth,h,d] of [
      [limestone,3.14,.78,.24,1.54],[iron,3.06,1.56,.09,.075],
      [bronze,3.21,1.56,.032,.085],[iron,3.39,1.47,.058,.05],
      [walnut,4.27,1.47,.091,.108],[brass,4.2,1.47,.032,.07],
      [granite,3.66,.24,.115,.29],[iron,5.91,.2,.1,.25]
    ]) detail(color===brass?metal:dull,color,(span+start)/2,y,depth,span-start,h,d)
    for(let j=0;j<count;j++) {
      const u=1.5+j*3
      detail(glass,0x142225,u,4.81,.164,2.91,2.13,.043)
      for(const offset of [-1.456,0,1.456])
        detail(metal,0x605f54,u+offset,4.81,.21,.065,2.18,.093)
      detail(dull,iron,u,5.43,.23,3,.069,.079)
      for(let k=0;k<3+(j*7)%13;k++)
        detail(dull,0x77786c,u,5.79-k*.105,.195,2.86,.064,.013)
    }
    for(let i=0;i<=count*10;i++) {
      const u=i*.3
      if(u<start) continue
      const size=i%5?.024:.063
      detail(metal,iron,u,3.755,1.47,size,.964,size)
    }
  }
  gallery(false,8)
  gallery(true,4)

  // Screen-printed cloth mounted on bronze rails, unlit like the rest of the room.
  const cloth=document.createElement('canvas')
  cloth.width=256;cloth.height=768
  const c=cloth.getContext('2d')
  c.fillStyle='#16433f';c.fillRect(0,0,256,768)
  c.strokeStyle=c.fillStyle='#d4b078';c.lineWidth=3
  c.strokeRect(13,12,230,742)
  for(const a of [-.62,0,.62]) {
    c.beginPath();c.ellipse(128,215,42,125,a,0,PI*2);c.stroke()
  }
  c.beginPath();c.arc(128,215,25,0,PI*2);c.fill()
  c.textAlign='center';c.font='26px Georgia';c.fillText('F L O O R',128,533)
  c.font='104px Georgia';c.fillText('09',128,646)
  c.fillRect(49,678,158,2)
  for(let i=0;i<256;i++) {
    c.fillStyle='rgba(0,0,0,'+(.11+.1*sin(i*.116))+')'
    c.fillRect(i,0,1,768)
  }
  const map=new T.CanvasTexture(cloth)
  map.colorSpace=T.SRGBColorSpace
  const fabric=new T.MeshLambertMaterial({map,side:T.DoubleSide})
  const banner=new T.PlaneGeometry(1.02,3.06)
  for(const x of [14.7,20.5,27.5,33.3]) {
    for(const y of [2.78,5.84]) trim(bronze,x,y,-13.76,1.26,.047,.05)
    for(const s of [-1,1]) trim(iron,x+s*.453,6.06,-13.76,.016,.45,.016)
    put(banner,fabric,0xffffff,x,4.31,-13.76,1,1,1,PI)
  }

  function bench(x,z,s) {
    block(x,z,.78,2.56)
    for(const dz of [-.92,.92]) {
      trim(iron,x,.056,z+dz,.753,.076,.155)
      trim(iron,x,.235,z+dz,.124,.36,.125)
      trim(iron,x,.38,z+dz,.706,.067,.127)
      trim(iron,x+s*.286,.644,z+dz,.077,.565,.084)
    }
    for(let j=-3;j<=3;j++) box(walnut,x+j*.094,.45,z,.086,.077,2.51)
    for(let j=0;j<4;j++) box(j%2?walnut:0x664330,x+s*(.192+j*.018),.598+j*.105,z,.064,.094,2.51)
    for(const dz of [-1.23,1.23]) {
      trim(brass,x,.642,z+dz,.707,.047,.056)
      for(const dx of [-.289,.289]) trim(iron,x+dx,.546,z+dz,.038,.18,.04)
    }
  }
  for(const side of [-1,1]) bench(cx+side*4.66,cz,side)

  function planter(x,z) {
    block(x,z,.91,.91)
    drum(iron,x,.06,z,.702,.119)
    put(pot,dull,0x89796a,x,.5,z,.875,.856,.875)
    drum(bronze,x,.886,z,.91,.084)
    drum(0x29261f,x,.934,z,.813,.02)
    for(let i=0;i<21;i++){
      const a=2.4*i, size=1.75-(i%7)*.131, lean=.11+(i%7)*.151
      const r=.061+size*.49*sin(lean)
      put(leaf,dull,[0x406438,0x254f38,green][i%3],
        x+sin(a)*r,.906+size*.47*cos(lean),z+cos(a)*r,.204,size,.059,a,lean)
    }
  }
  for(const x of [14.2,33.8]) for(const z of [-16.85,-21.9]) planter(x,z)
  for(const {shape,material,items} of batches.values()) {
    const mesh=new T.InstancedMesh(shape,material,items.length), color=new T.Color()
    items.forEach(([matrix,tint],i)=>{
      mesh.setMatrixAt(i,matrix)
      mesh.setColorAt(i,color.setHex(tint))
    })
    mesh.castShadow=mesh.receiveShadow=true
    mesh.matrixAutoUpdate=false
    root.add(mesh)
  }
  batches.clear()
  function update(dt,t) {
    if(camera) root.visible=(camera.position.x-cx)**2+(camera.position.z-cz)**2<29*29
  }
  update(0,0)
  return {boxes,update}
}
