// Relay 09 night crew. Each articulated section is a single rigid mesh.
export function createWorkers(T,scene,camera) {
  const {sin,cos,PI} = Math, half = PI/2
  const shell=0xbd7625, hood=0x8b521c, trim=0xffba39, tape=0xdbdfbd
  const gear=0x293334, rubber=0x191f21, steel=0x788989, seam=0x443b2a
  const glove=0x574940, palm=0x302f2d, glass=0x405961, lime=0xe8dc61
  const cloth=new T.MeshLambertMaterial({vertexColors:true})
  // The beam starts just inside the view model. Shade the glove independently
  // so the lamp doesn't illuminate its own handle at point-blank range.
  const held=new T.MeshMatcapMaterial({vertexColors:true})
  const lens=new T.MeshBasicMaterial({color:0xe2fff9})
  const pilot=new T.MeshBasicMaterial({color:0xa8f89c})
  const sides=[-1,1]
  function joint(parent,x=0,y=0,z=0) {
    const obj=new T.Group()
    obj.position.set(x,y,z)
    parent.add(obj)
    return obj
  }

  // Bake the primitive transforms once. Tint and abrasion on exposed edges
  // vary slightly across the surface without needing individual textures.
  function section(parent,build,material=cloth) {
    const positions=[],normals=[],colors=[],indices=[]
    const c=new T.Color(), m=new T.Matrix4(), euler=new T.Euler()
    let seed=41
    function add(color,geometry,x,y,z,rx=0,ry=0,rz=0) {
      m.makeRotationFromEuler(euler.set(rx,ry,rz,'YXZ'))
      m.setPosition(x,y,z)
      geometry.applyMatrix4(m)
      const {position:p,normal:n}=geometry.attributes, start=positions.length/3
      c.set(color)
      for (let i=0;i<p.count;i++) {
        positions.push(p.getX(i),p.getY(i),p.getZ(i))
        normals.push(n.getX(i),n.getY(i),n.getZ(i))
        seed=(seed*16807)%2147483647
        const w=seed/2147483647
        const tint=(.81+.28*w+.11*n.getY(i))*(w<.055 ? .48 : 1)
        colors.push(c.r*tint,c.g*tint,c.b*tint)
      }
      for(const index of geometry.index.array) indices.push(index+start)
      geometry.dispose()
    }
    function oval(color,x,y,z,w,h,d,...r) {
      const geometry=new T.SphereGeometry(1,12,8).scale(w,h,d)
      add(color,geometry,x,y,z,...r)
    }
    function tube(color,x,y,z,top,bottom,len,ratio=1,...r) {
      const geometry=new T.CylinderGeometry(top,bottom,len,14).scale(1,1,ratio)
      add(color,geometry,x,y,z,...r)
    }
    function box(color,x,y,z,w,h,d,...r) {
      add(color,new T.BoxGeometry(w,h,d),x,y,z,...r)
    }
    build({oval,box,tube})
    const geo=new T.BufferGeometry()
    for(const [name,values] of Object.entries({position:positions,normal:normals,color:colors}))
      geo.setAttribute(name,new T.Float32BufferAttribute(values,3))
    geo.setIndex(indices)
    const mesh=new T.Mesh(geo,material)
    mesh.castShadow=mesh.receiveShadow=material===cloth
    parent.add(mesh)
    return mesh
  }

  function lamp(root,first) {
    const mat=first ? held : cloth
    section(root,({box,oval,tube})=>{
      const ring=(color,z,front,rear,d)=>tube(color,0,0,z,front,rear,d,1,-half)
      // Machined flashlight, finger guards, knurled focus ring and switch.
      ring(gear,-.035,.034,.035,.238)
      ring(rubber,.083,.038,.036,.03)
      ring(steel,.091,.035,.035,.004)
      ring(gear,.097,.029,.029,.005)
      ring(rubber,.1,.018,.018,.004)
      ring(steel,-.098,.038,.037,.015)
      ring(trim,-.11,.039,.038,.009)
      ring(gear,-.133,.057,.036,.042)
      ring(rubber,-.17,.058,.058,.039)
      for(let i=0;i<5;i++) ring(steel,-.151-i*.007,.059,.059,.0018)
      ring(trim,-.192,.061,.061,.008)
      ring(gear,-.2,.062,.063,.011)
      ring(steel,-.205,.057,.057,.004)
      for(let i=0;i<18;i++) {
        const a=PI*i/9
        box(rubber,sin(a)*.06,cos(a)*.06,-.17,.008,.006,.034,0,0,-a)
      }
      box(rubber,0,.034,-.063,.035,.012,.056)
      box(trim,0,.041,-.06,.021,.007,.013)
      oval(gear,.019,-.02,.093,.014,.018,.011)
      // Padded right glove around the barrel and thumb over the switch.
      oval(glove,.028,-.019,.014,.046,.055,.069)
      oval(palm,.009,-.045,.02,.046,.041,.06)
      for(let i=0;i<4;i++) {
        const z=-.029+i*.026
        oval(glove,-.03,-.032,z,.021,.035,.014,.02,0,-.28)
        oval(palm,-.039,-.005,z,.014,.022,.013,0,0,.27)
        oval(seam,-.047,-.025,z,.004,.011,.01)
        oval(glove,.061,-.011,z,.012,.022,.012)
      }
      oval(glove,.032,.024,-.016,.024,.024,.056,.18,.33,0)
      oval(palm,.017,.034,-.051,.016,.015,.027,0,.26,0)
      if (first) {
        tube(rubber,.055,-.066,.071,.056,.06,.086,1,-.89,0,.34)
        tube(hood,.094,-.108,.143,.073,.086,.15,1,-.9,0,.35)
        tube(shell,.137,-.156,.216,.09,.105,.135,1,-.9,0,.35)
        tube(tape,.116,-.132,.179,.088,.091,.025,1,-.9,0,.35)
      }
    },mat)
    const lampFace=section(root,({tube})=>tube(0xffffff,0,0,-.208,.052,.052,.002,1,-half),lens)
    const indicator=section(root,({box})=>box(0xffffff,0,.041,-.082,.014,.003,.004),pilot)
    return on=>{ lampFace.visible=indicator.visible=!!on }
  }

  const hand=joint(camera), shine=lamp(hand,true)
  const root=joint(scene), hip=joint(root,0,.9), body=joint(hip,0,.04)
  section(body,({oval,tube,box})=>{
    oval(gear,0,-.053,0,.191,.125,.134)
    tube(hood,0,.052,0,.186,.211,.138,.72)
    tube(shell,0,.299,0,.222,.178,.406,.69)
    oval(shell,0,.482,0,.251,.086,.155)
    oval(hood,0,.533,.055,.204,.098,.143)
    tube(gear,0,.554,0,.129,.148,.086,.95)
    tube(rubber,0,.087,0,.199,.205,.068,.76)
    box(steel,0,.085,-.159,.075,.049,.012)
    tube(lime,0,.205,0,.201,.195,.084,.72)
    tube(tape,0,.206,0,.202,.199,.044,.73)
    box(seam,0,.319,-.146,.017,.383,.018,-.09)
    for(const s of sides) {
      box(tape,s*.13,.362,-.118,.042,.294,.025,-.074,-s*.49,s*.1)
      box(tape,s*.12,.362,.119,.044,.284,.025,.074,s*.48,-s*.1)
      box(gear,s*.102,.081,-.13,.088,.108,.048,0,-s*.49)
      box(rubber,s*.103,.107,-.144,.09,.046,.038,0,-s*.49)
      box(gear,s*.073,.353,-.151,.094,.102,.018,0,-s*.34)
      box(hood,s*.073,.372,-.164,.094,.032,.012,0,-s*.34)
      box(steel,s*.073,.369,-.174,.011,.011,.007)
    }
    box(gear,.153,.428,-.145,.068,.133,.046,0,-.33)
    tube(rubber,.17,.53,-.14,.005,.006,.13)
    for(let i=0;i<4;i++) box(steel,.149,.396+i*.009,-.17,.039,.003,.005,0,-.33)
    box(gear,0,.357,.155,.178,.209,.066)
    for(let i=0;i<3;i++) box(tape,0,.405-i*.049,.19,.12,.013,.005)
  })
  const head=joint(body,0,.558,-.014)
  section(head,({oval,tube,box})=>{
    oval(gear,0,.133,0,.117,.164,.131)
    oval(rubber,0,.149,-.094,.124,.073,.065)
    oval(glass,0,.154,-.104,.112,.056,.063)
    oval(rubber,0,.077,-.123,.079,.067,.072)
    tube(steel,0,.063,-.19,.029,.03,.023,1,-half)
    for(const s of sides) {
      tube(gear,s*.078,.064,-.158,.041,.044,.063,1,-half,-s*.59)
      tube(hood,s*.097,.064,-.188,.04,.041,.013,1,-half,-s*.59)
      oval(rubber,s*.118,.134,0,.022,.058,.046)
    }
    oval(shell,0,.218,0,.147,.119,.162)
    oval(trim,0,.212,-.033,.163,.022,.203,-.045)
    tube(rubber,0,.248,0,.144,.151,.035,1.11)
    oval(trim,0,.283,0,.039,.06,.143)
    box(gear,0,.252,-.156,.099,.056,.045)
    tube(steel,0,.252,-.18,.023,.023,.02,1,-half)
  })
  const beacon=section(head,({tube})=>tube(0xffffff,0,.252,-.191,.019,.019,.002,1,-half),lens)
  const limbs=sides.map(s=>{
    const thigh=joint(hip,s*.109,0), shin=joint(thigh,0,-.393), ankle=joint(shin,0,-.391)
    section(thigh,({tube,box})=>{
      tube(gear,0,-.18,0,.107,.083,.403,1.13)
      box(seam,s*.082,-.203,0,.048,.139,.138)
      box(gear,s*.089,-.167,0,.055,.052,.144)
    })
    section(shin,({tube,oval})=>{
      oval(rubber,0,-.016,-.046,.086,.106,.069)
      tube(gear,0,-.145,0,.087,.073,.277,1.09)
      tube(rubber,0,-.275,0,.085,.069,.259,1.11)
      tube(tape,0,-.189,0,.087,.086,.031,1.13)
    })
    section(ankle,({oval,box})=>{
      oval(rubber,0,-.034,-.048,.082,.069,.15)
      box(seam,0,-.093,-.055,.155,.042,.265)
    })
    const arm=joint(body,s*.233,.463), elbow=joint(arm,0,-.31), wrist=joint(elbow,0,-.295)
    section(arm,({tube,oval})=>{
      oval(shell,0,-.029,0,.092,.108,.101)
      tube(shell,0,-.167,0,.091,.071,.294,1.08)
      tube(tape,0,-.171,0,.087,.083,.043,1.08)
      oval(hood,0,-.291,.014,.078,.069,.081)
    })
    section(elbow,({tube,oval})=>{
      tube(shell,0,-.113,0,.078,.064,.246,1.08)
      tube(tape,0,-.172,0,.073,.072,.035,1.07)
      tube(rubber,0,-.253,0,.065,.049,.092)
      if(s<0) oval(glove,0,-.323,-.009,.053,.09,.064)
    })
    const torch=s>0 ? lamp(wrist,false) : null
    return {s,thigh,shin,ankle,arm,elbow,wrist,torch}
  })

  let step=0, gait=0, collapse=0, crouch=0, breath=0, stride=0, lag=0, lastYaw
  function update(dt,t,self,peer) {
    const ease=1-Math.exp(-dt*12)
    const walk=self.speed||0
    stride+=(Math.min(1,walk/4.6)-stride)*ease
    breath+=dt*(2+stride*4)
    step+=dt*walk*2.74
    const turn=self.yaw-(lastYaw??self.yaw)
    lastYaw=self.yaw
    lag=lag*(1-ease)-Math.max(-.06,Math.min(.06,sin(turn)*.35))
    hand.visible=!self.down
    const width=Math.min(1,camera.aspect/1.5)
    hand.position.set(.247*width+.013*sin(step)*stride,.004*sin(breath)-.184-.016*stride*cos(step*2),-.437)
    hand.rotation.set(.126+.007*sin(breath)-.066*stride,.22*width+lag,.05+.042*stride*sin(step),'YXZ')
    shine(self.light)
    held.color.setScalar(self.light ? 1.4 : .55)
    root.visible=!!peer
    if(!peer) return
    const speed=peer.down?0:peer.speed||0
    const pitch=Math.max(-.88,Math.min(.88,peer.pitch||0))
    gait+=(Math.min(1,speed/3.8)-gait)*ease
    collapse+=(Number(!!peer.down)-collapse)*ease
    crouch+=(Number(!!peer.crouch&&!peer.down)-crouch)*ease
    root.position.set(peer.x,peer.y||0,peer.z)
    root.rotation.y=peer.yaw
    const phase=(root.userData.phase??0)+dt*speed*2.74
    root.userData.phase=phase
    // Lower the pelvis by the projected length lost as the knees bend.
    const bend=.393*(1-cos(1.425*crouch))+.391*(1-cos(.85*crouch))
    hip.position.y=.9-.031*gait*(1+cos(phase*2))-.427*collapse-bend
    hip.position.z=.112*crouch
    body.rotation.set(-.134*gait-.91*collapse-.56*crouch+.13*pitch,.085*gait*sin(phase),.018*cos(phase)*gait)
    body.position.y=.04+.003*sin(t*2.2)
    head.rotation.x=.83*pitch-.24*collapse+.46*crouch
    beacon.visible=!!peer.light&&!peer.down
    for(const {s,thigh,shin,ankle,arm,elbow,wrist,torch} of limbs) {
      const swing=s*sin(phase)*gait, fold=Math.max(0,s*cos(phase))*gait
      thigh.rotation.x=.58*swing+.46*fold+1.47*collapse+1.425*crouch
      shin.rotation.x=-.09-.82*fold-.12*gait-1.47*collapse-2.275*crouch
      ankle.rotation.x=-thigh.rotation.x-shin.rotation.x-.48*fold
      arm.rotation.z=s*(.115+.06*gait)
      arm.rotation.x=torch ? .2+.26*pitch-.13*swing-.34*collapse : -.23-.56*swing
      elbow.rotation.x=torch ? 1.96+.45*pitch-1.25*collapse : .42+.55*gait
      wrist.rotation.x=pitch-arm.rotation.x-elbow.rotation.x-body.rotation.x
      if(torch) torch(peer.light&&!peer.down)
    }
  }
  return {update}
}
