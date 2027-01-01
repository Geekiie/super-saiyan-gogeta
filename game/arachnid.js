// The animal's local XZ plane is the surface underneath it. The same gait
// works on concrete, the wall and the underside of the service ducts.
export function createArachnid(T, scene) {
  const {update}=buildAnimal(T,scene)
  return {update}
}

function buildAnimal(T, scene) {
  const { PI, sin, cos, abs, max, min, sqrt, exp } = Math
  const tau = PI*2
  const v = (x,y,z) => new T.Vector3(x,y,z)
  const axis = v(0,1,0), up = v(0,1,0)
  const clamp = x => max(0,min(1,x))
  const ease = x => x*x*(3-2*x)
  let seed = 93042
  const rand = () => (seed = (Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
  const color = (value, k=1) => new T.Color(value).multiplyScalar(k)
  const shell = new T.MeshPhongMaterial({
    vertexColors:true, specular:0x44372e, shininess:22, side:T.DoubleSide
  })
  const glass = new T.MeshPhongMaterial({
    vertexColors:true, specular:0xffe2b5, shininess:68, emissive:0x1e0802
  })
  const shine = new T.MeshBasicMaterial({vertexColors:true})
  const dark = 0x211922, russet = 0x6b4233, stone = 0x978167
  const group = (parent,x=0,y=0,z=0) => {
    const g = new T.Group()
    parent.add(g)
    g.position.set(x,y,z)
    return g
  }
  const root = group(scene)
  root.visible = false
  const thorax = group(root)
  const abdomen = group(thorax,0,.035,.31)
  const head = group(thorax,0,.035,-.29)

  // Batch cuticle, joints, individual setae and spines into each rigid
  // piece. Contour radii can be offset from the axis for hooked shapes.
  function geometry(build) {
    const points = [], colors = [], faces = []
    function vertex(p,c) {
      points.push(p.x,p.y,p.z)
      colors.push(c.r,c.g,c.b)
    }
    function surface(n,m,sample) {
      const base = points.length/3
      for (let j=0;j<=m;j++) for (let i=0;i<n;i++) {
        sample(tau*i/n,j/m,j)
        if (j) {
          const a=base+(j-1)*n+i, b=base+(j-1)*n+(i+1)%n
          faces.push(a,a+n,b, b,a+n,b+n)
        }
      }
    }
    function egg(x,y,z,w,h,d,shade,n=14,m=9,deform=null) {
      surface(n,m,(a,t)=>{
        const Y=sin(PI*(t-.5)), r=sqrt(max(0,1-Y*Y))
        const u = v(r*cos(a),Y,r*sin(a))
        const p = v(u.x*w,u.y*h,u.z*d)
        if (deform) deform(p,u)
        p.x+=x; p.y+=y; p.z+=z
        vertex(p,typeof shade==='function' ? shade(u) : color(shade))
      })
    }
    // Rows are height, radius, color, optional X and Z displacement and Z radius.
    function ridge(rows,n=10) {
      surface(n,rows.length-1,(a,t,j)=>{
        const [y,r,c,x=0,z=0,d=r] = rows[j]
        const k = 1+.035*sin(5*a+j*.6)
        vertex(v(x+cos(a)*r*k,y,z+sin(a)*d*k),color(c,.82+rand()*.32))
      })
    }
    function spine(start,end,r,c) {
      const offset = end.clone().sub(start).normalize()
      const normal = abs(offset.y)>.8 ? v(1,0,0) : v(0,1,0)
      normal.cross(offset).normalize()
      const side = offset.cross(normal)
      const base = points.length/3
      for (let i=0;i<3;i++) {
        const a=i*tau/3
        vertex(start.clone().addScaledVector(normal,r*cos(a)).addScaledVector(side,r*sin(a)),color(c,.38))
        faces.push(base+i,base+(i+1)%3,base+3)
      }
      vertex(end,color(c,1.23))
    }
    build({egg,ridge,spine})
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setIndex(faces)
    g.computeVertexNormals()
    return g
  }
  function part(parent,build,mat=shell) {
    const mesh = new T.Mesh(geometry(build),mat)
    mesh.castShadow = mesh.receiveShadow = mat!==shine
    parent.add(mesh)
    return mesh
  }
  const sides = [-1,1]
  part(abdomen,({egg,ridge,spine})=>{
    // Taper the abdomen into the spinnerets. Broken chevrons and a pale
    // cardiac stripe run down the dorsal surface.
    egg(0,.01,.27,.395,.35,.555,u=>{
      const stripe = sin(16*u.z-8*abs(u.x)+rand()*.9)
      const base = color(u.y<-.28 ? 0x211c22 : 0x453c39)
      if (u.y>-.08 && stripe>.12 && abs(u.x)>.135)
        base.lerp(color(0xb79b73),stripe*.84)
      if (abs(u.x)<.16 && u.y>.45) base.lerp(color(0x927758),.78)
      return base.multiplyScalar(.51+rand()*.7)
    },36,26,(p,u)=>{
      const taper = (1-u.z*.17)*(1+.031*cos(21*u.z))
      p.x*=taper
      p.y=p.y*taper-.05*u.z
    })
    for(let i=0;i<700;i++) {
      const a=tau*rand(), z=rand()*2-1, r=sqrt(1-z*z)*(1-z*.17)
      const x=cos(a)*r, y=sin(a)*r
      const p=v(x*.383,.01+y*.341-.05*z,.27+z*.55)
      const l=.028+.081*rand()**2
      spine(p,p.clone().add(v(x*l,y*l,.057+z*l*.46)),.003+rand()*.005,
        rand()<.12?0xbfa989:rand()<.52?0x79634e:0x362d2a)
    }
    for(const s of sides) {
      ridge([[-.19,.01,dark,.06*s,.86],[-.16,.045,0x665143,.06*s,.81],
        [-.07,.05,dark,.086*s,.72],[0,.01,dark,.1*s,.68]],8)
    }
  })
  part(thorax,({egg,spine})=>{
    egg(0,0,-.02,.332,.233,.402,u=>{
      const grooves = .5+.5*cos(29*(u.z-.33*abs(u.x)))
      const c = color(0x362524).lerp(color(0x895e46),grooves)
      if (abs(u.x)>.72 && u.y>.16) c.lerp(color(0xb39b7e),.76)
      return c.multiplyScalar((.72+rand()*.4)*max(.28,.52+u.y*.6))
    },32,19)
    for(const s of sides) for(let i=0;i<4;i++) {
      const p=v(s*(.255+.04*sin(i*1.05)),-.05,-.24+i*.158)
      egg(p.x,p.y,p.z,.099,.119,.094,0x312728,11,7)
      for(let j=0;j<12;j++) {
        const a=rand()*PI
        const q=p.clone().add(v(s*.079*cos(a),.11*sin(a),rand()*.13-.065))
        spine(q,q.clone().add(v(s*(.06+rand()*.1),.06,.03)),.008,stone)
      }
    }
  })
  part(head,({egg,spine})=>{
    egg(0,.012,-.024,.258,.215,.236,u=>color(u.y>.27?0x4b372e:0x221b20,.74+rand()*.56),26,17)
    for(const s of sides) {
      for(let i=0;i<72;i++) {
        const a=rand()*1.72, b=rand()*1.53
        const x=s*cos(a)*sin(b), y=sin(a), z=-cos(a)*cos(b)
        if (y<.69 && abs(x)<.89) continue
        const p=v(x*.244,y*.216,-.024+z*.23)
        spine(p,p.clone().add(v(x*.064,y*(.04+rand()*.062),.062)),.006,stone)
      }
      egg(.077*s,-.122,-.18,.085,.078,.07,0x542d24,11,9)
    }
  })
  // Paired anterior and lateral eyes. Separate bright corneal catches are
  // just visible when the head peeks out of an unlit opening.
  const eyes=[]
  for (const s of sides) for (const [x,y,z,r] of [
    [.069,.068,-.223,.062],[.172,.062,-.178,.038],
    [.117,.145,-.157,.032],[.209,.105,-.107,.024]
  ]) eyes.push([s*x,y,z,r])
  part(head,({egg})=>{
    for(const [x,y,z,r] of eyes)
      egg(x,y,z,r*1.18,r*1.2,r*.84,0x684331,14,8)
  })
  part(head,({egg})=>{
    for(const [x,y,z,r] of eyes)
      egg(x,y,z-r*.24,r,r*.99,r,u=>color(u.y<-.42?0x5b2914:0x0a0c0d),16,10)
  },glass)
  part(head,({egg})=>{
    for(const [x,y,z,r] of eyes) {
      egg(x+r*.16,y+r*.12,z-r*1.2,r*.28,r*.29,r*.07,0xc3571b,9,6)
      egg(x+r*.28,y+r*.22,z-r*1.25,r*.111,r*.11,r*.05,0xffd597,8,5)
    }
  },shine)

  const jaws=[], palps=[]
  for(const s of sides) {
    const jaw=group(head,s*.099,-.058,-.169)
    jaws.push(jaw)
    part(jaw,({egg,spine,ridge})=>{
      egg(0,-.079,-.048,.091,.133,.098,u=>color(u.z<-.67?russet:dark,.69+.56*rand()),16,12)
      ridge([[-.382,0,0xf5dfbe,-s*.079,-.223],[-.36,.014,0xbd976d,-s*.048,-.188],
        [-.325,.03,0x86624d,-s*.026,-.145],[-.257,.043,0x4b261c,-s*.012,-.107],
        [-.187,.056,dark,0,-.101],[-.13,.033,0x2b171b,0,-.082]],12)
      for(let i=0;i<6;i++) {
        const p=v(-s*.063,-.06-i*.022,-.104)
        spine(p,p.clone().add(v(-s*.022,-.06,-.039)),.013,0xb89a75)
      }
      for(let i=0;i<18;i++) {
        const a=rand()*PI/2
        const p=v(s*.08*cos(a),-.038-rand()*.13,-.048-.08*sin(a))
        spine(p,p.clone().add(v(s*.03,-.043,-.046)),.006,stone)
      }
    })
    const palp=group(head,s*.189,-.069,-.092)
    palps.push(palp)
    part(palp,({ridge,spine,egg})=>{
      ridge([[-.32,.009,stone,.068*s,-.331],[-.25,.039,dark,.099*s,-.352],
        [-.204,.052,russet,.123*s,-.341],[-.127,.035,dark,.156*s,-.289],
        [-.101,.05,stone,.159*s,-.259],[-.034,.05,dark,.132*s,-.235],
        [.021,.058,russet,.11*s,-.18],[.04,.046,0x251a19,.041*s,-.061]],9)
      egg(.047*s,.02,-.056,.065,.056,.092,0x453127,9,7)
      for(let i=0;i<20;i++) {
        const a=rand()*PI*2
        const p=v(s*(.146+cos(a)*.036),-.06-rand()*.17,-.29+sin(a)*.042)
        spine(p,p.clone().add(v(.055*cos(a),-.067,.055*sin(a))),.006,0x896c57)
      }
    })
  }

  // Each leg has a high patella, an angled shin, a long metatarsus and
  // a short clawed foot. Corresponding segments share one instance batch.
  function segment(r,end,n,tufts) {
    const geo=geometry(({ridge,spine})=>{
      ridge([[-.045,r*.46,dark],[0,r*1.05,0x271c1c],[.061,r*1.11,russet],
        [.118,r*.93,stone],[.144,r*.95,0x604538],[.26,r*.81,dark],
        [.58,r*.43+end*.37,0x4f372e],[.815,end*.85,0x362123],
        [.85,end*.91,0xaa8864],[.907,end*.97,russet],[.963,end*1.1,dark],
        [1,end,0x251c1c],[1.041,end*.41,dark]],n)
      for(let i=0;i<tufts;i++) {
        const a=i*2.4, h=.054+rand()*.894
        const radius=(r*(1-h)+end*h)*.72, k=rand()**2
        const dx=cos(a), dz=sin(a), l=radius*(.58+1.45*k)
        const p=v(radius*dx,h,radius*dz)
        spine(p,p.clone().add(v(l*dx,.05+k*.132,l*dz)),.004+radius*.074,
          k>.78?0xb09670:rand()<.54?0x463830:0x7b6451)
      }
    })
    const mesh=new T.InstancedMesh(geo,shell,8)
    mesh.castShadow=mesh.receiveShadow=true
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    // The root moves as one unit, but the local instance bounds change
    // every frame as legs reach out for the next surface.
    mesh.frustumCulled=false
    root.add(mesh)
    return mesh
  }
  const bones=[segment(.081,.062,10,53),segment(.064,.043,9,44),
    segment(.046,.021,8,36),segment(.026,.012,7,14)]
  const rod=new T.Object3D(), direction=v()
  function connect(batch,index,a,b) {
    direction.subVectors(b,a)
    const length=max(.001,direction.length())
    rod.position.copy(a)
    rod.scale.y=length
    rod.quaternion.setFromUnitVectors(axis,direction.normalize())
    rod.updateMatrix()
    bones[batch].setMatrixAt(index,rod.matrix)
  }

  const legs=[]
  for (const s of sides) for(let i=0;i<4;i++) {
    const [x,z,femur,shin]=[[.79,-1.39,.83,.76],[1.37,-.705,.76,.68],
      [1.48,.41,.755,.69],[1.025,1.324,.855,.785]][i]
    legs.push({s,i,femur,shin,anchor:v(s*(.265+.044*sin(i*1.05)),-.05,-.24+i*.158),
      home:v(s*x,.013,z),foot:v(),from:v(),to:v(),step:1,phase:((i+(s>0?1:0))%2)*.5+.031*i})
  }
  // An ambient contact stain also grounds the creature outside the beam of
  // the flashlight. Local-space projection follows its wall transitions.
  const shadow = new T.Mesh(new T.PlaneGeometry(2.15,2.67),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 p; void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 p; void main(){float a=max(0.,1.-dot(p,p));gl_FragColor=vec4(0.,0.,0.,.54*a*a);}'
  }))
  shadow.rotation.x=-PI/2
  shadow.position.set(0,.012,.115)
  root.add(shadow)

  const delta=v(), target=v(), hip=v(), knee=v(), ankle=v(), heel=v(), toe=v()
  const outward=v(), span=v(), bend=v(), lead=v(), inv=new T.Quaternion()
  let gait=0, speed=0, yaw=0, tilt=0, feint=0, attack=0
  function update(dt,t,spider) {
    if (!spider) { root.visible=false; return }
    const {x,y,z,mode} = spider
    const turn=spider.yaw||0, pitch=spider.tilt||0
    const dyaw=Math.atan2(sin(turn-yaw),cos(turn-yaw))
    delta.set(x,y,z).sub(root.position)
    // Smooth packet corrections and abrupt AI heading changes before deriving
    // the gait. Keep the short, telegraphed strike responsive.
    const reset=!root.visible||delta.lengthSq()>6.25||dt<=0
    const rapid=mode==='lunge'||mode==='reveal'||mode==='catch'
    const blend=reset?1:1-exp(-dt*(rapid?36:16))
    const swivel=reset?1:1-exp(-dt*(rapid?22:8))
    delta.multiplyScalar(blend)
    const travelled=delta.length()+abs(dyaw)*swivel*.57+abs(pitch-tilt)*blend*.38
    root.position.add(delta)
    yaw+=dyaw*swivel
    tilt+=(pitch-tilt)*blend
    attack+=(clamp(spider.attack||0)-attack)*(mode==='catch'?1:blend)
    feint+=((mode==='feint'?.06:0)-feint)*swivel
    root.rotation.set(tilt,yaw,0,'YXZ')
    inv.copy(root.quaternion).invert()
    root.visible=true
    const distance = reset?0:travelled
    speed=reset?0:speed+(min(8,distance/dt)-speed)*(1-exp(-dt*9))
    const run=clamp(speed*.25)
    const old=gait
    gait+=min(.36,distance*.81)
    const stride=tau*gait
    const breath=sin(t*1.83)
    const rear=ease(clamp(attack*2.4))
    const strike=ease(clamp((attack-.36)*2.15))
    thorax.position.set(.014*sin(stride)*run,
      .702+.009*breath+.012*run*sin(stride)-.052*run+rear*.52+feint,
      .01*cos(stride)*run+.125*rear-.45*strike)
    thorax.rotation.set(.044+.014*breath+.014*run*cos(stride)+.395*rear-.235*strike,
      .025*run*sin(stride),.019*sin(stride)*run)
    abdomen.rotation.set(.074+.027*breath-rear*.26,.03*sin(stride-.9)*run,0)
    abdomen.scale.set(1+.015*breath,1+.025*breath,1)
    head.rotation.set(.066+.032*sin(1.07*t)+.23*rear-.13*strike,
      .058*sin(t*.94)*(1-strike),.032*sin(t*.78))
    for(let i=0;i<2;i++) {
      const s=sides[i]
      jaws[i].rotation.set(.13+.038*sin(2.4*t+i)+.24*rear+.62*strike,
        -.13*s*rear,s*(.09+.43*rear-.3*strike+.022*sin(t*3)))
      palps[i].rotation.set(.12+.07*sin(2.2*t+2.3*i)+.4*rear,
        s*(.03*sin(1.2*t)-.5*rear),s*.06*sin(t*1.8))
    }
    thorax.updateMatrix()
    lead.copy(delta).applyQuaternion(inv)
    lead.y=0
    if (lead.lengthSq()>0) lead.normalize().multiplyScalar(.285*run)
    up.set(0,1,0)
    for (let index=0;index<8;index++) {
      const leg=legs[index], {i,s,home,foot,from,to,phase}=leg
      hip.copy(leg.anchor).applyMatrix4(thorax.matrix)
      target.copy(home).applyQuaternion(root.quaternion).add(root.position)
      // Alternate the two diagonal tetrapods. Plant feet in world space,
      // only moving a stance foot if its joint is about to overextend.
      if (reset) {
        foot.copy(target)
        leg.step=1
      } else {
        const advance=Math.floor(old+phase)!==Math.floor(gait+phase)
        const miss=target.distanceToSquared(foot)
        if(leg.step>=1 && (advance || miss>.235 || (speed<.25 && miss>.032))) {
          from.copy(foot)
          to.copy(home).add(lead)
          to.x+=.03*sin(t*1.3+index)
          to.z+=.024*sin(t*.91+i)
          to.applyQuaternion(root.quaternion).add(root.position)
          leg.step=0
        }
        if (leg.step<1) {
          leg.step=min(1,leg.step+dt*max(3.4,speed*2.14))
          foot.lerpVectors(from,to,ease(leg.step))
        }
      }
      toe.copy(foot).sub(root.position).applyQuaternion(inv)
      toe.y=max(.012,toe.y)+sin(ease(leg.step)*PI)*(.095+.072*run)
      if (i===0) {
        toe.y+=rear*(1.35+.04*sin(3*t))
        toe.x+=s*(.43*rear-.79*strike)
        toe.z+=.41*rear-.85*strike
      } else if(i===1) toe.y+=.31*rear
      outward.set(toe.x-hip.x,0,toe.z-hip.z).normalize()
      heel.copy(toe).addScaledVector(outward,-.116)
      heel.y+=.155
      ankle.copy(heel).addScaledVector(outward,-.105)
      ankle.y+=.468-.22*rear*(i===0?1:0)
      // Solve femur and tibia by the law of cosines. The pole gives the
      // front and back knees their characteristic spread around the body.
      span.subVectors(ankle,hip)
      const d=max(.001,span.length())
      span.normalize()
      bend.copy(up)
      bend.x=s*.24
      bend.z=(i-1.5)*.295
      bend.addScaledVector(span,-span.dot(bend)).normalize()
      const a=min(leg.femur,max(0,(d*d+leg.femur**2-leg.shin**2)/(2*d)))
      const h=sqrt(max(.005,leg.femur**2-a*a))
      knee.copy(hip).addScaledVector(span,a).addScaledVector(bend,h)
      connect(0,index,hip,knee)
      connect(1,index,knee,ankle)
      connect(2,index,ankle,heel)
      connect(3,index,heel,toe)
    }
    for (const b of bones) b.instanceMatrix.needsUpdate=true
  }
  return {update,root,thorax,head,jaws,palps,glass,shadow}
}

// A separate physical rig lets a caught player see the jaws close while
// the same animal keeps moving through the level on their partner's screen.
export function createScare(T,scene,camera) {
  const {sin,PI,max,min}=Math
  const rig=new T.Group()
  camera.add(rig)
  rig.visible=false
  const animal=buildAnimal(T,rig)
  const {root,head,jaws,palps,thorax,shadow,glass}=animal
  shadow.visible=false
  root.traverse(node=>{node.castShadow=node.receiveShadow=false})
  glass.emissive.setHex(0x491303)
  glass.shininess=46
  const wet=new T.MeshPhongMaterial({
    color:0x87bab4,emissive:0x142022,specular:0xf5ffff,shininess:85,
    transparent:true,opacity:.76,depthWrite:false
  })
  const filament=new T.CylinderGeometry(.002,.0011,1,7)
  const bead=new T.SphereGeometry(1,10,8)
  const drips=jaws.map((jaw,i)=>{
    const thread=new T.Mesh(filament,wet)
    const drop=new T.Mesh(bead,wet)
    head.add(thread,drop)
    drop.scale.set(.005,.009,.005)
    return {thread,drop,tip:new T.Vector3(i?-.048:.048,-.36,-.188)}
  })
  // Keep both light entries resident at zero intensity so the first
  // attack does not trigger a lighting shader rebuild in the entire room.
  const key=new T.PointLight(0xabeeff,0,.78,2)
  const edge=new T.PointLight(0xff431d,0,.83,2)
  camera.add(key,edge)
  key.position.set(-.17,.151,-.03)
  edge.position.set(.232,-.062,-.28)
  const anchor=new T.Vector3(), mark=new T.Vector3()
  const pose={x:0,y:0,z:0,mode:'catch',yaw:PI,tilt:0,attack:0}
  function update(dt,t,age) {
    if (!(age>=0 && age<1.22)) {
      rig.visible=false
      key.intensity=edge.intensity=0
      return
    }
    rig.visible=true
    const ramp=(lo,hi)=>T.MathUtils.smoothstep(age,lo,hi)
    const pounce=ramp(0,.18), recoil=ramp(.18,.36)
    const seize=ramp(.39,.57), fall=ramp(.89,1.21)
    const bite=ramp(.12,.215)-ramp(.235,.42)+ramp(.44,.6)
    const light=ramp(.012,.172)*(1-ramp(.87,1.16))
    key.intensity=.39*light
    edge.intensity=.51*light
    pose.attack=.28+.72*pounce-.16*recoil+.16*seize
    animal.update(dt,t,pose)
    // Track the face rather than the feet. The impact comes entirely from
    // the animal's motion, leaving the player's view and aim untouched.
    head.rotation.set(.095-thorax.rotation.x+.036*sin(age*6),
      .14*(1-pounce)+.05*sin(age*8),-.2+.28*pounce-.21*seize+.29*fall,'YXZ')
    for(let i=0;i<2;i++){
      const side=i?1:-1
      const jaw=jaws[i]
      jaw.rotation.set(.46+.403*bite,-side*.033,side*(.48-.38*bite))
      palps[i].rotation.set(.21+.44*pounce-.21*seize,side*(-.54+.31*bite),side*.18)
      jaw.updateMatrix()
      const {thread,drop,tip}=drips[i]
      const length=.018+(.091+.047*i)*ramp(.16+i*.086,.89)
      thread.position.copy(tip).applyMatrix4(jaw.matrix)
      drop.position.copy(thread.position)
      drop.position.y-=length
      thread.position.y-=length*.5
      thread.scale.y=length
    }
    root.updateMatrix()
    anchor.copy(head.position).applyMatrix4(thorax.matrix).applyMatrix4(root.matrix)
    const scale=.47
    const lens=max(.85,min(1.31,.7265/Math.tan(camera.fov*PI/360)))
    const depth=.706+.062*recoil-.047*seize+max(-.022,(lens-1)*.29)
    mark.set(.26*(1-pounce)+.023*sin(age*7),
      -.52*(1-pounce)+.027+.016*sin(age*8)-2.43*fall,
      -depth-3.3*(1-pounce)-.6*fall)
    rig.scale.setScalar(scale)
    rig.position.subVectors(mark,anchor).multiplyScalar(scale)
  }
  return {update}
}
