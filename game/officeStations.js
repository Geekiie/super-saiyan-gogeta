// Office shift hardware. Labels and paperwork require a flashlight.
export function createOfficeStations(T,scene,jobs) {
  const sites = [
    [2.5,6.45,'TIME CLOCK'],[10.6,6.45,'SECURITY  /  SAFE ROOM'],
    [10,-11.5,'SALES  /  DESK 14'],[-10.5,6.45,'SERVER ROOM'],
    [-9.5,-11.5,"DIRECTOR'S OFFICE"],[0,-11.5,'ELEVATOR']
  ]
  const boxes = [], pilots = [], parts = [], cabinets=[]
  const camera=scene.children.find(child=>child.isPerspectiveCamera)
  const view=new T.Frustum(),projection=new T.Matrix4()
  const {PI} = Math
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
    for(let i=0;i<23;i++) {
      c.fillStyle='#48231421'
      c.fillRect(rand()*w,rand()*.16*h,rand()**3*5,rand()**3*96)
    }
    scuff(c,w,h,300)
    for(let i=0;i<5;i++) {
      c.strokeStyle='#261c1430'
      c.strokeRect(i,i,w-2*i,h-2*i)
    }
  }))
  const metal=new T.MeshStandardMaterial({map:patina,roughness:.84,metalness:.08})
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
      const material=brightness===1
        ? new T.MeshBasicMaterial({map:map(c),color:0xb4c8ba,toneMapped:false})
        : new T.MeshLambertMaterial({map:map(c)})
      const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material)
      mesh.position.set(x,y,z); g.add(mesh)
      return material.map
    }
    return {g,box,disk,pipe,panel}
  }

  function beacon(k,i,x,y,z) {
    k.box(black,x,y,z,.048,.039,.017)
    const lamp=new T.Mesh(cube,new T.MeshBasicMaterial())
    lamp.position.set(x,y,z+.011); lamp.scale.set(.024,.014,.008)
    k.g.add(lamp)
    pilots[i]=lamp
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
      text(c,'QUARTZ',0,48,19,'#261d12')
      c.rotate(clock?-.17:1.84)
      c.fillStyle=clock?'#161d1d':'#b13123'
      c.fillRect(-4,-96,8,120)
      if(clock){c.rotate(-.38);c.fillRect(-6,-65,12,76)}
    }),x,y,z+.012,2*r,2*r,.55)
  }


  const wood=0x70442d
  let card,key,pass,doors=[],monitor,feed,video
  sites.forEach(([defaultX,defaultZ,title],i)=>{
    const {x=defaultX,z=defaultZ}=jobs?.[i]??{}
    const k=kit(scene,x,0,z), {box,disk,pipe,panel}=k
    cabinets.push({g:k.g,x,z,bound:new T.Sphere(new T.Vector3(x,1.25,z),1.68)})
    const depth=[.54,.85,.85,.78,.85,.46][i]
    boxes.push({x,z:z-.36+depth/2,w:[1.25,1.72,1.72,.84,1.72,1.88][i],d:depth})
    const y=[2.12,1.88,1.83,2.14,1.86,2.38][i]
    box(lead,0,y,-.317,1.045,.167,.075)
    decal(k,title,0,y,-.277,1.011,.14,'#183337','#d8d5bd')
    if(i===0) {
      beacon(k,i,.055,1.265,.039)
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


    }else if(i===3){
      box(black,0,1,.015,.798,2,.746)
      for(const s of [-1,1])box(steel,s*.368,1,.389,.045,1.96,.032)
      for(let n=0;n<9;n++){
        const y=.16+n*.207
        box(n===6?tin:lead,0,y,.393,.676,.176,.024)
        for(let x=0;x<10;x++)box(black,-.272+x*.022,y,.407,.009,.12,.005)
        box(black,.112,y+.02,.408,.2,.061,.006)
        disk(n===6?red:steel,.277,y,.409,.019,.016)
      }
      beacon(k,i,.19,1.348,.41)
      decal(k,'RESET',.12,1.422,.414,.18,.047)
    }else if(i===5){
      box(black,0,1.095,-.313,1.86,2.19,.075)
      for(const s of [-1,1]){
        box(steel,s*.825,1.12,-.15,.22,2.24,.387)
        const d=kit(k.g,s*.355,0,-.161)
        d.box(0x8a8777,0,1.08,0,.703,2.16,.089)
        d.box(lead,-s*.335,1.08,.046,.012,2.16,.004)
        doors.push(d.g)
      }
      box(steel,0,2.2,-.16,1.87,.097,.36)
      box(black,.823,1.26,.061,.151,.305,.034)
      disk(steel,.823,1.327,.085,.029,.008)
      box(steel,.823,1.23,.083,.125,.013,.013)
      beacon(k,i,.823,1.165,.081)
    }else{
      const finish=i===4?wood:lead
      box(i===4?wood:0x837565,0,.75,.057,1.72,.069,.838)
      box(finish,0,.39,-.281,1.65,.648,.066)
      box(finish,-.79,.358,.04,.083,.713,.764)
      box(finish,.592,.36,.038,.463,.717,.742)
      for(let a=0;a<3;a++){
        box(i===4?wood:steel,.592,.14+a*.218,.417,.435,.211,.04)
        box(black,.592,.204+a*.218,.449,.167,.022,.03)
      }
      if(i===4){
        box(lead,-.36,.795,.202,.689,.02,.46)
        for(let a=0;a<6;a++){
          box(a%2?tin:white,-.4+.013*a,.812+.009*a,.165+.008*a,.31,.009,.396)
        }
        for(let a=0;a<4;a++){
          box([green,black,red,lead][a],-.705+a*.1,.961,-.18,.092,.351,.263)
          box(white,-.705+a*.1,.984,-.044,.062,.107,.013)
        }
        box(lead,.555,.847,-.003,.424,.127,.39)
        box(black,.407,.943,-.003,.113,.074,.408)
        for(let n=0;n<12;n++)box(tin,.54+.054*(n%3),.925,-.107+.062*Math.floor(n/3),.043,.03,.04)
        pass=kit(k.g,.08,.947,.255)
        pass.box(white,0,0,0,.209,.131,.012)
        pass.box(black,0,.032,.009,.205,.028,.005)
        pass.box(red,-.075,-.024,.009,.038,.044,.005)
        pass.box(lead,0,-.076,0,.264,.037,.079)
        box(wood,.08,.828,.255,.31,.093,.118)
        beacon(k,i,.08,.829,.32)
      }else{
        const shell=i===1?lead:tin
        box(shell,-.109,.857,-.057,.735,.145,.492)
        box(black,-.154,.865,.195,.287,.028,.012)
        box(shell,-.109,1.185,-.057,.657,.521,.501)
        box(black,-.109,1.204,.198,.568,.414,.022)
        if(i===1){
          feed=makeFeed()
          video=canvas(384,288,c=>c.drawImage(feed,0,0))
          monitor=panel(video,-.109,1.204,.212,.536,.389,1)
          monitor.generateMipmaps=false;monitor.minFilter=T.LinearFilter
        }
        beacon(k,i,.118,.959,.204)
        box(shell,-.137,.808,.334,.654,.042,.2)
        for(let a=0;a<15;a++)for(let b=0;b<5;b++)
          box(i===1?steel:white,-.424+a*.041,.836,.263+b*.035,.034,.02,.03)
        box(lead,.484,.81,.028,.363,.043,.461)
        box(tin,.487,.844,.017,.317,.033,.399)
        if(i===2){
          key=kit(k.g,.476,.88,.087)
          key.disk(yellow,-.042,0,0,.057,.021)
          key.box(yellow,.043,0,0,.124,.024,.019)
          key.box(yellow,.09,-.017,0,.028,.023,.021)
          key.box(red,-.042,0,.017,.047,.033,.01)
        }else{
          for(let j=0;j<4;j++){
            box(black,.504,.882+j*.056,.013,.304,.055,.196)
            box(white,.504,.882+j*.056,.114,.266,.036,.009)
          }
        }
        pipe(tin,-.654,.866,.163,.069,.162)
        pipe(black,-.654,.95,.163,.063,.005)
      }
    }
  })
  parts.forEach(build=>build())
  parts.length=0
  for(const {g} of cabinets)g.traverse(item=>{
    if(doors.includes(item)||item===card.g)return
    item.updateMatrix()
    item.matrixAutoUpdate=false
  })
  function makeFeed(){
    return canvas(384,288,(c,w,h)=>{
      c.fillStyle='#525f58';c.fillRect(0,0,w,h)
      const line=(x,y,u,v,width,col)=>{
        c.beginPath();c.moveTo(x,y);c.lineTo(u,v)
        c.lineWidth=width;c.strokeStyle=col;c.stroke()
      }
      for(let j=-6;j<=6;j++)line(192,112,192+66*j,0,2,'#202a23')
      for(let j=0;j<8;j++){
        const y=112-j*j*2.33
        line(0,y,w,y,2,'#182223')
        line(192-j*6,y+6,192+j*6,y+6,j*1.6,'#adbbac')
      }
      c.fillStyle='#94b49c';c.fillRect(0,110,w,h)
      for(let j=-5;j<=5;j++)line(192,103,192+j*88,288,2,'#697e73')
      for(let n=0;n<7;n++)line(0,110+n*n*4.5,w,110+n*n*4.5,2,'#697e73')
      for(let n=1;n<5;n++)for(const s of [-1,1]){
        const x=192+s*(28+n*n*10)
        line(x,98-n*n*8,x,110+n*n*6,10+n*5,'#27392f')
        line(x-5,98-n*n*8,x-5,110+n*n*6,4,'#67776c')
      }
      c.fillStyle='#12211d';c.fillRect(0,4,207,34)
      text(c,'ATRIUM CAM 02',103,22,22,'#dadfd7')
      text(c,'22  OCT  1998',312,263,15,'#dadfd7')
    })
  }
  function surveillance(c,t){
    // Emerge from behind a pillar, freeze, then rush the lens.
    const enter=Math.min(1,t*.96),rush=Math.max(0,(t-4.32)/1.68)**2
    const scale=.42+.48*enter+rush*3.3
    const step=t<1.12||t>4.32?1:.09
    c.save()
    c.translate(45+enter*147+Math.sin(t*6)*step*9,135+enter*18+Math.sin(t*18)*step*3)
    c.scale(scale,scale)
    function oval(x,y,a,b,color){
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,0,0,2*PI);c.fill()
    }
    oval(0,50,99,24,'#13271f66')
    c.strokeStyle='#020705';c.lineCap='round';c.lineJoin='round'
    for(const sign of [-1,1])for(let n=0;n<4;n++){
      const phase=t*18+sign*1.57+n*2.6
      const twitch=step*Math.sin(phase)
      const x=sign*[55,89,110,70][n],y=[-79,-62,-28,-13][n]+twitch*8
      const toe=sign*([122,157,141,97][n]+twitch*15)
      c.beginPath();c.moveTo(sign*16,n*7-10);c.lineTo(x,y);c.lineWidth=11;c.stroke()
      c.beginPath();c.moveTo(x,y);c.lineTo(toe*.91,y+53)
      c.lineTo(toe,11+n*24-Math.max(0,Math.cos(phase))*step*26)
      c.lineWidth=6;c.stroke()
    }
    oval(0,-18,41,38,'#0e1813');oval(0,8,34,29,'#030706')
    for(const s of [-1,1]){
      oval(s*12,33,6,15,'#030706')
      oval(s*8,6,4,4,'#eaffd9');oval(s*19,3,2,2,'#dcffdb')
    }
    c.restore()
    if(t>5.54)for(let i=0;i<20;i++){
      c.fillStyle=rand()>.5?'#061613ba':'#bedac7a5'
      c.fillRect(0,rand()*288,384,rand()*9)
    }
  }
  let last=-1,nextScan=0,punched=0,opening=0,review=0
  function update(dt,t,stage){
    const changed=last!==stage
    if(changed&&stage===2)review=t
    if(camera){
      camera.updateMatrixWorld()
      view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      for(const {g,x,z,bound} of cabinets)g.visible=camera.position.z>=z-.5&&view.intersectsSphere(bound)
    }
    if(changed||(cabinets[1].g.visible&&t>=nextScan)){
      const c=video.getContext('2d')
      const reveal=stage===2&&t-review<6
      if(stage<2||reveal){
        c.drawImage(feed,0,0)
        if(reveal)surveillance(c,t-review)
      }else {
        c.fillStyle='#040605';c.fillRect(0,0,384,288)
        if(t%3>1)text(c,'NO SIGNAL',192,144,19,'#667369')
      }
      c.fillStyle='#03101258'
      for(let i=0;i<288;i+=3)c.fillRect(0,i,384,1)
      scuff(c,384,288,245)
      monitor.needsUpdate=true
      nextScan=t+(reveal?.067:.155)
    }
    if(changed){
      key.g.visible=stage<3
      pass.g.visible=stage<5
      pilots.forEach((lamp,i)=>lamp.material.color.setHex(i===stage?0x316043:0x4e1918))
      if(last<0||stage===0){
        punched=stage>=1?1:0
        opening=stage===6?1:0
      }
      last=stage
    }
    if(stage>=1)punched=Math.min(1,punched+dt*3)
    card.g.position.y=1.31-.11*punched
    card.g.position.z=.105-.14*punched
    if(stage===6)opening=Math.min(1,opening+dt*.7)
    for(const d of doors)d.scale.x=Math.max(.001,1-opening)
    doors[0].position.x=-.355*(1+opening)
    doors[1].position.x=.355*(1+opening)
  }
  return {boxes,update}
}
