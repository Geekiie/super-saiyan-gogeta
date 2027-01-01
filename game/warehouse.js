// The distribution hall's aisles lead directly to all three exits. Each
// loaded bay has one solid footprint for visibility, pathfinding and collision.
export function createWarehouse(T,scene) {
  const camera=scene.children.find(c=>c.isPerspectiveCamera)
  const boxes=[],sectors=[],batches=new Map()
  const cube=new T.BoxGeometry(),wheel=new T.CylinderGeometry(1,1,1,14)
  const cable=new T.CylinderGeometry(1,1,1,5,1,true)
  const iron=0x36434a,paint=0x496776,rust=0x96492e,brass=0xc88627
  const cream=0xcfc5a6,dark=0x1a1e1f,wood=0x956f48,alloy=0x797c75
  const flat=new T.MeshLambertMaterial()
  const metal=new T.MeshPhongMaterial({shininess:29,specular:0x545453})
  const m=new T.Object3D(), up=new T.Vector3(0,1,0)
  let seed=973,area
  const rand=(a=0,b=1)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pick=values=>values[Math.floor(rand(0,values.length))]
  function zone(x,z,r) {
    const group=new T.Group()
    group.matrixAutoUpdate=false
    scene.add(group)
    area={group,x,z,r}
    sectors.push(area)
  }
  function put(shape,c,shadow,mat) {
    const key=area.group.id+'/'+shape.id+'/'+mat.id+'/'+shadow
    if(!batches.has(key))batches.set(key,{shape,group:area.group,mat,shadow,items:[]})
    m.updateMatrix()
    batches.get(key).items.push([m.matrix.clone(),c])
  }
  function box(c,x,y,z,w,h,d,cast=false,tilt=0,spin=0,mat=flat) {
    m.position.set(x,y,z)
    m.scale.set(w,h,d)
    m.rotation.set(tilt,spin,0,'YXZ')
    put(cube,c,cast,mat)
  }
  function rod(c,x,y,z,ex,ey,ez,r,shape=cable) {
    const a=new T.Vector3(x,y,z),b=new T.Vector3(ex,ey,ez)
    m.position.lerpVectors(a,b,.5)
    m.scale.set(r,a.distanceTo(b),r)
    m.quaternion.setFromUnitVectors(up,b.sub(a).normalize())
    put(shape,c,false,metal)
  }
  function pallet(x,y,z) {
    for(let i=-1;i<=1;i++)box(wood,x+i*.512,y+.079,z,.105,.138,1.12)
    for(let i=-2;i<=2;i++)box(i%2?0xac8054:wood,x,y+.164,z+i*.238,1.22,.039,.179)
  }
  function crate(x,y,z,h=1.11) {
    box(0x8b6845,x,y+h*.5,z,1.16,h,1.092,true)
    for(const s of [-1,1]){
      for(const height of [y+.067,y+h-.067])box(wood,x,height,z+s*.561,1.172,.134,.065)
      for(const dir of [-1,1])box(0xab8051,x+s*.6,y+h*.5,z+dir*.478,.06,h,.127)
      box(0xad814e,x+s*.606,y+h*.5,z,.061,.128,Math.hypot(.884,h-.1),false,s*Math.atan2(h-.1,.884))
      box(alloy,x+s*.36,y+h*.5,z,.035,h+.021,1.2)
    }
  }
  const ends=[]
  function rack(x,z,id,high) {
    boxes.push({x,z,w:1.61,d:5.96})
    const levels=high?5:4, top=levels*1.32+.38
    const rail=high?0xa64b25:0xa1793a
    for(const side of [-1,1]) {
      const u=x+.713*side
      for(let col=-1;col<=1;col++) {
        const v=z+2.92*col
        box(paint,u,top/2,v,.121,top,.142,true)
        box(iron,u,.077,v,.182,.154,.196)
        box(brass,u,.35,v,.164,.5,.182)
      }
      const end=z+side*2.92
      ends.push({x,z:end+side*.091,side,id})
      for(let n=0;n<levels;n++){
        const y=.22+1.32*n
        box(rail,u,y,z,.102,.163,5.77,true)
        box(iron,u,y-.105,z,.117,.037,5.77)
        const skew=n%2?1:-1
        rod(iron,x-.66*skew,y,end,x+.66*skew,y+1.3,end,.042)
        box(iron,x,y,end,1.39,.103,.073)
        if(n<3)for(const dz of [-1.29,1.29]){
          box(cream,u+.056*side,y,z+dz,.012,.103,.365)
          box(dark,u+.066*side,y,z+dz,.014,.05,.18)
        }
      }
    }
    for(let n=0;n<levels;n++){
      const y=.257+1.32*n
      box(0x765d45,x,y,z,1.33,.094,5.78,true)
      for(let i=0;i<4;i++){
        const v=z+(i-1.5)*1.42
        if(rand()<.18)continue
        if(rand()<.105){crate(x,y+.05,v,.995); continue}
        const h=rand(.57,1.091),w=rand(.895,1.23),d=rand(.91,1.25)
        const tint=pick([0x846747,0x7a5740,0x625549,0xb08b5b,0x947655])
        box(tint,x,y+.05+h/2,v,w,h,d,true)
        box(0x875c39,x,y+h+.039,v,w+.031,.082,d+.038)
        box(0x5a4931,x,y+h/2+.06,v,w+.018,h+.026,.064)
        for(const side of [-1,1]) {
          box(cream,x+side*(w*.5+.012),y+h*.56,v+.19,.017,.17,.229)
          box(iron,x+side*(w*.5+.023),y+h*.56,v+.19,.009,.066,.114)
        }
      }
    }
  }

  // A parked counterbalance truck, forks lowered and carriage chained.
  function forklift(x,z){
    boxes.push({x,z:z-.44,w:1.65,d:3.88})
    box(iron,x,.489,z,1.36,.418,2.46,true)
    box(brass,x,.875,z+.688,1.43,.766,1.113,true)
    box(rust,x,.77,z+1.255,1.21,.316,.088)
    for(let j=0;j<5;j++)box(dark,x,1.016+j*.036,z+1.257,.751,.021,.051)
    box(dark,x,1.184,z+.431,.69,.189,.669)
    box(dark,x,1.456,z+.661,.69,.731,.139,false,.09)
    box(iron,x,1.251,z-.562,1.184,.403,.3,true)
    rod(iron,x,1.32,z-.584,x,1.59,z-.357,.061)
    for(let i=0;i<10;i++){
      const a=i*Math.PI*.2,b=a+Math.PI*.2
      rod(dark,x+.23*Math.cos(a),1.59+.099*Math.sin(a),z-.357+.18*Math.sin(a),
        x+.23*Math.cos(b),1.59+.099*Math.sin(b),z-.357+.18*Math.sin(b),.025)
    }
    for(const s of [-1,1]){
      const u=x+s*.62
      for(const v of [-.812,.792]){
        rod(dark,u-.166,.383,z+v,u+.166,.383,z+v,.38,wheel)
        rod(alloy,u-.17,.383,z+v,u+.17,.383,z+v,.19,wheel)
        rod(dark,u-.18,.383,z+v,u+.18,.383,z+v,.09,wheel)
        box(brass,u,.799,z+v,.361,.11,.882)
        box(iron,u,1.565,z+v,.094,1.521,.11,true)
      }
      box(brass,x+s*.53,.82,z,.239,.298,1.95)
      box(iron,u,2.34,z,.124,.137,1.94)
      box(iron,x+.494*s,1.60,z-1.075,.146,2.997,.156,true)
      box(alloy,x+.352*s,1.624,z-1.065,.066,2.856,.071)
      box(iron,x+.35*s,.566,z-1.189,.135,.889,.121)
      box(alloy,x+.35*s,.109,z-1.743,.135,.076,1.19)
      box(cream,u,2.35,z-.994,.147,.121,.04)
      box(redTail,u,1.009,z+1.272,.112,.11,.053)
    }
    box(iron,x,.683,z-1.144,1.18,.291,.128,true)
    box(iron,x,3.033,z-1.071,1.147,.127,.182)
    for(let i=-3;i<=3;i++)box(iron,x,2.343,z+i*.296,1.18,.089,.109)
    rod(iron,x,2.298,z+.61,x,2.511,z+.61,.132,wheel)
    rod(brass,x,2.513,z+.61,x,2.659,z+.61,.114,wheel)
  }
  const redTail=0x8b3022
  for(const east of [false,true])for(const north of [false,true]){
    const z=north?-18.57:-8.06
    zone(east?-18:-30,z,20.4)
    for(const outer of [false,true]) {
      const x=-24+(east?1:-1)*(outer?8.61:3.19)
      if(east&&!outer&&!north) {
        forklift(x,z+.035)
        boxes.push({x,z:z+2.24,w:1.26,d:1.21})
        for(let i=0;i<5;i++)pallet(x,i*.187,z+2.24)
      } else if(!east&&!outer&&north) {
        for(let j=-1;j<=1;j++) {
          const v=z+1.77*j
          boxes.push({x,z:v,w:1.29,d:1.22})
          pallet(x,0,v)
          for(let i=0;i<(j===0?3:1);i++)crate(x,.19+i*1.14,v)
        }
      } else rack(x,z,(east?2:1)+(outer?2:0)+(north?4:0),outer||north)
    }
  }

  zone(-24,-12.75,29)
  // Long slack overhead feeds, bundled service lines and floor lanes.
  for(const z of [-19.4,-12.8,-6.6]){
    for(let i=0;i<3;i++){
      const sag=z===-12.8?rand(1.37,3.64):rand(.51,1.27)
      const height=t=>8.54-sag*Math.sin(Math.PI*t/18)
      for(let j=0;j<18;j++)rod(i===2?rust:dark,-35+j*1.22,height(j),z+i*.118,-35+(j+1)*1.22,height(j+1),z+i*.118,.034)
    }
  }
  for(const s of [-1,1]){
    box(brass,-24,.009,-13.24+1.435*s,22.12,.012,.083)
    for(const x of [-30,-24,-18]){
      for(const dz of [-18.7,-7.41]) {
        box(brass,x+1.21*s,.009,dz,.071,.012,6.89)
        for(const edge of [-1,1])box(brass,x+1.05*s,.011,dz+edge*3.41,.32,.013,.063)
      }
    }
  }
  // One non-emissive enamel plate atlas. Both faces can be read in a torch beam.
  const sheet=document.createElement('canvas')
  sheet.width=1024;sheet.height=512
  const c=sheet.getContext('2d')
  c.fillStyle='#e0b962';c.fillRect(0,0,1024,512)
  for(let i=0;i<8;i++){
    c.save()
    c.translate(i%4*256,Math.floor(i/4)*256)
    c.fillStyle='#222a29';c.fillRect(8,8,240,240)
    c.fillStyle='#e2bf68';c.fillRect(13,13,230,230)
    c.textAlign='center';c.fillStyle='#272727'
    c.font='900 36px Arial';c.fillText('WREN & CO.',128,59,219)
    c.font='900 146px Arial';c.fillText('0'+(i+1),128,190,221)
    c.font='bold 24px Arial';c.fillText('DISTRIBUTION',128,226,209)
    c.restore()
  }
  const map=new T.CanvasTexture(sheet)
  map.colorSpace=T.SRGBColorSpace
  const coords=[],uv=[],idx=[]
  for(const {x,z,id,side} of ends){
    const i=coords.length/3
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]) {
      coords.push(x+(u-.5)*side*.655,2.389+v*.655,z)
      uv.push(((id-1)%4+u)/4,(1-Math.floor((id-1)/4)+v)/2)
    }
    idx.push(i,i+1,i+2,i+2,i+3,i)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const signs=new T.Mesh(geo,new T.MeshLambertMaterial({map}))
  signs.receiveShadow=true
  area.group.add(signs)
  for(const {shape,mat,items,group,shadow} of batches.values()){
    const mesh=new T.InstancedMesh(shape,mat,items.length)
    const color=new T.Color()
    items.forEach(([matrix,tint],i)=>{
      mesh.setMatrixAt(i,matrix)
      mesh.setColorAt(i,color.setHex(tint))
    })
    mesh.matrixAutoUpdate=false
    mesh.receiveShadow=true
    mesh.castShadow=shadow
    mesh.computeBoundingSphere()
    group.add(mesh)
  }
  batches.clear()
  return {boxes,update(dt,t) {
    if(!camera)return
    const p=camera.position
    for(const {x,z,r,group} of sectors)group.visible=(p.x-x)**2+(p.z-z)**2<r*r
  }}
}
