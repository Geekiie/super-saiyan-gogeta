// The animal's local XZ plane is the surface underneath it. The same gait
// works on concrete, the wall and the underside of the service ducts.
export function createArachnid(T, scene, contacts) {
  const {update,getSteps}=buildAnimal(T,scene,false,contacts)
  return {update,getSteps}
}

function buildAnimal(T, scene,close=false,contacts) {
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
  const scale=close?1:.76
  root.scale.setScalar(scale)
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
      if (close) {
        egg(x,y,z-r*1.15,r*.45,r*.46,r*.132,u=>color(0xff4d11,
          .34+.4*abs(sin(28*Math.atan2(u.x,u.y)))+.23*rand()),36,18)
        egg(x,y,z-r*1.26,r*.139,r*.415,r*.089,0x0a0504,14,12)
        egg(x+r*.32,y+r*.32,z-r*1.234,r*.087,r*.067,r*.052,0xffefd7,9,6)
      } else {
        egg(x+r*.16,y+r*.12,z-r*1.2,r*.28,r*.29,r*.07,0xc3571b,9,6)
        egg(x+r*.28,y+r*.22,z-r*1.25,r*.111,r*.11,r*.05,0xffd597,8,5)
      }
    }
  },shine)

  // At biting distance the recessed mouth and curved inner rows of
  // cheliceral teeth become visible as the outer fangs separate.
  const throat=close?group(head,0,-.086,-.248):null
  if (close) {
    const lining=new T.MeshPhongMaterial({vertexColors:true,specular:0x663435,shininess:78,side:T.DoubleSide})
    part(throat,({egg,spine})=>{
      egg(0,0,-.01,.085,.088,.044,0x0e0306,22,12)
      for(let i=0;i<24;i++) {
        const a=tau*i/24,x=cos(a),y=sin(a),h=.042+.026*rand()
        egg(x*.077,y*.076,-.033,.015,.017,.032,i%2?0x651b18:0x390b13,8,5)
        spine(v(x*.063,y*.061,-.049),v(x*.029,y*.023,-.049-h),.009,0xdfb387)
        spine(v(x*.084,y*.086,-.047),v(x*.066,y*.072,-.07-h),.008,0x9a6854)
      }
    },lining)
  }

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
        const reach=end<.015&&!close?min(1-h,.05+k*.132):.05+k*.132
        spine(p,p.clone().add(v(l*dx,reach,l*dz)),.004+radius*.074,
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
  const rod=new T.Object3D(), direction=v(), previous=v()
  const boneRotations=Array.from({length:32},()=>new T.Quaternion())
  function connect(batch,index,a,b) {
    direction.subVectors(b,a)
    const length=max(.001,direction.length())
    rod.position.copy(a)
    rod.scale.y=length
    // Parallel transport the shaft around the joint. Rebuilding from a
    // fixed up vector makes the leg spin when it passes through vertical.
    const orientation=boneRotations[8*batch+index]
    previous.copy(axis).applyQuaternion(orientation)
    rod.quaternion.setFromUnitVectors(previous,direction.normalize()).multiply(orientation).normalize()
    orientation.copy(rod.quaternion)
    rod.updateMatrix()
    bones[batch].setMatrixAt(index,rod.matrix)
  }

  const legs=[]
  for (const s of sides) for(let i=0;i<4;i++) {
    const [x,z,femur,shin]=[[.79,-1.39,.83,.76],[1.37,-.705,.76,.68],
      [1.48,.41,.755,.69],[1.025,1.324,.855,.785]][i]
    legs.push({s,i,femur,shin,anchor:v(s*(.265+.044*sin(i*1.05)),-.05,-.24+i*.158),
      home:v(s*x,.013,z),foot:v(),from:v(),to:v(),last:v(),velocity:v(),step:1,
      phase:((i+(s>0?1:0))%2)*.5+.043*i})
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
  const footNormal=v(0,1,0)
  const orientation=new T.Quaternion(), rotation=new T.Euler(0,0,0,'YXZ')
  const thread=new T.BufferGeometry()
  const silk=new T.BufferAttribute(new Float32Array(3*6*2),3).setUsage(T.DynamicDrawUsage)
  thread.setAttribute('position',silk)
  const strands=new T.LineSegments(thread,new T.LineBasicMaterial({
    color:0xc6dee3,transparent:true,opacity:.5,depthWrite:false
  }))
  strands.frustumCulled=false
  strands.visible=false
  root.add(strands)
  let gait=0, speed=0, feint=0, attack=0, weave=0, rest=0, steps=0, lastStep=-Infinity
  function update(dt,t,spider) {
    if (!spider) { root.visible=false; return }
    const {x,y,z,mode} = spider
    rotation.set(spider.tilt||0,spider.yaw||0,spider.roll||0,'YXZ')
    orientation.setFromEuler(rotation)
    delta.set(x,y,z).sub(root.position)
    // Smooth packet corrections and abrupt AI heading changes before deriving
    // the gait. Keep the short, telegraphed strike responsive.
    const reset=!root.visible||delta.lengthSq()>6.25
    const rapid=mode==='lunge'||mode==='reveal'||mode==='catch'
    const blend=reset?1:1-exp(-dt*(rapid?36:16))
    const swivel=reset?1:1-exp(-dt*(rapid?21:9))
    delta.multiplyScalar(blend)
    const travelled=delta.length()+root.quaternion.angleTo(orientation)*swivel*.77
    root.position.add(delta)
    root.quaternion.slerp(orientation,swivel)
    weave+=((mode==='weave'?1:0)-weave)*(reset?1:1-exp(-dt*6))
    rest+=((mode==='freeze'?1:0)-rest)*(reset?1:1-exp(-dt*5))
    attack+=(clamp(spider.attack||0)-attack)*(mode==='catch'?1:blend)
    feint+=((mode==='feint'?.06:0)-feint)*swivel
    inv.copy(root.quaternion).invert()
    root.visible=true
    const distance = reset?0:travelled
    speed=reset?0:speed+(min(8,distance/max(dt,.0001))-speed)*(1-exp(-dt*9))
    const run=clamp(speed*.25)
    const old=gait
    gait+=min(.32,distance*1.12)
    const stride=tau*gait
    const rear=ease(clamp(attack*2.4))
    const strike=ease(clamp((attack-.36)*2.15))
    const pull=sin(t*4.1)
    thorax.position.set(.014*sin(stride)*run+weave*.045*pull,
      .702+.012*run*sin(stride)-.052*run+rear*.52+feint-.11*weave,
      .01*cos(stride)*run+.125*rear-.45*strike)
    thorax.rotation.set(.044+.014*run*cos(stride)+.395*rear-.235*strike,
      .025*run*sin(stride),.019*sin(stride)*run)
    abdomen.rotation.set(.074-rear*.26,.03*sin(stride-.9)*run,0)
    head.rotation.set(.066+.032*sin(1.07*t)*(1-rest)+.23*rear-.13*strike-.36*weave,
      .058*sin(t*.94)*(1-strike)*(1-rest)+weave*.18*pull,.032*sin(t*.78)*(1-rest))
    for(let i=0;i<2;i++) {
      const s=sides[i]
      jaws[i].rotation.set(.13+.038*sin(2.4*t+i)+.24*rear+.62*strike,
        -.13*s*rear,s*(.09+.43*rear-.3*strike+.022*sin(t*3)))
      palps[i].rotation.set(.12+.07*sin(2.2*t+2.3*i)+.4*rear+.26*s*weave*pull,
        s*(.03*sin(1.2*t)-.5*rear+.43*weave),s*.06*sin(t*1.8))
    }
    thorax.updateMatrix()
    strands.visible=weave>.035
    strands.material.opacity=.65*weave
    up.set(0,1,0)
    contacts?.begin(root,thorax,dt,reset)
    for (let index=0;index<8;index++) {
      const leg=legs[index], {i,s,home,foot,from,to,phase}=leg
      hip.copy(leg.anchor).applyMatrix4(thorax.matrix)
      target.copy(home).multiplyScalar(scale).applyQuaternion(root.quaternion).add(root.position)
      // Velocity at each home position includes angular motion. A turning
      // spider plants its outside feet farther ahead than the inside pair.
      if (reset) leg.velocity.set(0,0,0)
      else if(dt>0) {
        lead.subVectors(target,leg.last).multiplyScalar(1/dt)
        leg.velocity.lerp(lead,1-exp(-dt*13))
      }
      leg.last.copy(target)
      // Alternate the two diagonal tetrapods. Plant feet in world space,
      // only moving a stance foot if its joint is about to overextend.
      if (reset) {
        foot.copy(target)
        leg.step=1
      } else {
        const advance=Math.floor(old+phase)!==Math.floor(gait+phase)
        const miss=target.distanceToSquared(foot)
        if(leg.step>=1 && (advance || miss>.46*scale*scale || (speed<.13 && miss>.102*scale*scale))) {
          from.copy(foot)
          lead.copy(leg.velocity).multiplyScalar(.32).clampLength(0,.48*scale)
          to.copy(target).add(lead)
          leg.weight=from.distanceTo(to)
          leg.rate=max(2.6,min(11,speed*2.8))
          leg.stride=(leg.stride||0)+1
          leg.step=0
        }
        if (leg.step<1) {
          leg.step=min(1,leg.step+dt*max(leg.rate,speed*2.4))
          foot.lerpVectors(from,to,ease(leg.step))
          if (leg.step===1 && leg.weight>.125 && i<2 && t-lastStep>.12 &&
              mode!=='freeze' && mode!=='weave' && mode!=='catch') {
            steps++
            lastStep=t
          }
        }
      }
      toe.copy(foot).sub(root.position).applyQuaternion(inv).multiplyScalar(1/scale)
      // Swing across a curved path in the current contact plane. During a
      // wall transition project the old stance onto the new surface so
      // planted feet never hang in the air or pass through the concrete.
      const swing=sin(PI*leg.step)**2
      const arc=swing*min(1,(leg.weight||0)*2)
      const lift=arc*((i===0?.268:.154)+.055*run)
      toe.y=.013+lift
      toe.x-=s*arc*(.09+.05*cos(PI*leg.step))
      toe.z+=arc*(i-1.5)*.067
      if (i===0) {
        if (strands.visible) {
          const reach=(1+s*pull)*.5
          toe.x+=(s*(.105+.74*reach)-toe.x)*weave
          toe.z+=(-.83-.55*reach-toe.z)*weave
          toe.y+=(.19+.17*(1-reach)+s*.15*cos(4.1*t)-toe.y)*weave
          const n=s<0?0:6
          silk.setXYZ(n,s*.08,.36,-.63)
          silk.setXYZ(n+1,toe.x,toe.y,toe.z)
          silk.setXYZ(n+2,toe.x,toe.y,toe.z)
          silk.setXYZ(n+3,s*.91,.014,-1.53)
          silk.setXYZ(n+4,toe.x,toe.y,toe.z)
          silk.setXYZ(n+5,-s*.41,.014,-1.48)
        }
        toe.y+=rear*(1.35+.04*sin(3*t))
        toe.x+=s*(.43*rear-.79*strike)
        toe.z+=.41*rear-.85*strike
      } else if(i===1) toe.y+=.31*rear
      const free=(i===0 && weave>.035)||(i<2 && rear>.02)
      contacts?.plant(leg,hip,toe,lift,free,footNormal)
      outward.subVectors(toe,hip)
      outward.addScaledVector(footNormal,-footNormal.dot(outward)).normalize()
      const curl=arc*.54+weave*(i===0?.28:0)
      heel.copy(toe).addScaledVector(outward,-.194*sin(.641+curl))
      heel.addScaledVector(footNormal,.194*cos(.641+curl))
      ankle.copy(heel).addScaledVector(outward,-.48*sin(.22+.46*curl))
      ankle.addScaledVector(footNormal,.48*cos(.22+.46*curl)-.22*rear*(i===0?1:0))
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
      contacts?.solve(leg,hip,knee,ankle,heel,toe)
      connect(0,index,hip,knee)
      connect(1,index,knee,ankle)
      connect(2,index,ankle,heel)
      connect(3,index,heel,toe)
    }
    if (strands.visible) silk.needsUpdate=true
    for (const b of bones) b.instanceMatrix.needsUpdate=true
  }
  return {update,getSteps:()=>steps,root,thorax,head,jaws,palps,glass,shadow,throat}
}

// A separate physical rig lets a caught player see the jaws close while
// the same animal keeps moving through the level on their partner's screen.
export function createScare(T,scene,camera) {
  const {sin,PI,max,min}=Math
  const rig=new T.Group()
  camera.add(rig)
  rig.visible=false
  const animal=buildAnimal(T,rig,true)
  const {root,head,jaws,palps,thorax,shadow,glass,throat}=animal
  shadow.visible=false
  root.traverse(node=>{node.castShadow=node.receiveShadow=false})
  glass.emissive.setHex(0x240602)
  glass.shininess=103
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
    if (!(age>=0 && age<1.65)) {
      rig.visible=false
      key.intensity=edge.intensity=0
      return
    }
    rig.visible=true
    const ramp=(lo,hi)=>T.MathUtils.smoothstep(age,lo,hi)
    const pounce=ramp(0,.154), recoil=ramp(.178,.388)
    const seize=ramp(.42,.556), drawBack=ramp(.66,.897)
    const snap=ramp(.918,1.033), fall=ramp(1.366,1.644)
    const bite=ramp(.09,.18)-recoil+seize-drawBack+snap
    const lunge=seize-drawBack+snap
    const light=ramp(.012,.147)*(1-ramp(1.34,1.59))
    key.intensity=.32*light
    edge.intensity=(.43+.33*lunge)*light
    pose.attack=.28+.72*pounce-.23*recoil+.23*lunge
    animal.update(dt,t,pose)
    throat.scale.set(.86+.28*(1-bite),.76+.37*(1-bite),1+.55*bite)
    // Track the face rather than the feet. The impact comes entirely from
    // the animal's motion, leaving the player's view and aim untouched.
    head.rotation.set(.095-thorax.rotation.x+.058*sin(age*6)-.096*snap,
      .14*(1-pounce)+.107*sin(age*8),-.35+.51*pounce-.46*recoil+.56*seize-.48*drawBack+.19*snap+.34*fall,'YXZ')
    for(let i=0;i<2;i++){
      const side=i?1:-1
      const jaw=jaws[i]
      jaw.rotation.set(.446+.506*bite,-side*.052,side*(.67-.565*bite))
      palps[i].rotation.set(.21+.44*pounce-.26*lunge,side*(-.62+.51*bite),side*.18)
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
    const depth=.676+.139*recoil-.211*seize+.259*drawBack-.338*snap+max(-.022,(lens-1)*.29)
    mark.set(.26*(1-pounce)+.038*sin(age*7),
      -.52*(1-pounce)+.027+.031*sin(age*8)-2.43*fall,
      -depth-3.3*(1-pounce)-.6*fall)
    rig.scale.setScalar(scale)
    rig.position.subVectors(mark,anchor).multiplyScalar(scale)
  }
  return {update}
}
