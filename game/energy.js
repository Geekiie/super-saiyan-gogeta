// One dynamic batch for the ribbons, glows, arcs and hit sparks. All vertices
// keep their depth, so e.g. the gate can hide a blast travelling behind it.
export function createEnergy(T, scene, camera) {
  const { sin, cos, min, max, PI, hypot } = Math
  const { lerp, smoothstep } = T.MathUtils
  const white = new T.Color(0xffffff), tau = PI * 2
  const palette = {
    kame: [0x1460ff, 0x26ecff],
    galick: [0x8410fc, 0xfe69ff],
    masenko: [0xff7300, 0xffed27],
    ki: [0xff8c09, 0xffed46]
  }
  for (const key of Object.keys(palette)) palette[key] = palette[key].map(value => new T.Color(value))
  const capacity = 65535
  const geometry = new T.BufferGeometry()
  const xyz = new T.BufferAttribute(new Float32Array(capacity * 3), 3).setUsage(T.DynamicDrawUsage)
  const rgba = new T.BufferAttribute(new Float32Array(capacity * 4), 4).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position', xyz)
  geometry.setAttribute('color', rgba)
  const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false,
    side: T.DoubleSide, fog: false, forceSinglePass: true
  }))
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.renderOrder = 3
  camera.add(mesh)
  const bursts = []
  const v = new T.Vector3()
  let count, time, zoom

  function project(point) {
    v.copy(point).applyMatrix4(camera.matrixWorldInverse)
    const depth = max(.04, -v.z)
    return { x: v.x / depth, y: v.y / depth, d: depth }
  }

  // x,y are camera coordinates divided by depth. Working in these units keeps
  // the arcs in smooth perspective even looking down the length of a beam.
  function vertex(x, y, depth, color, alpha) {
    if (count >= capacity) return
    xyz.setXYZ(count, x * depth, y * depth, -depth)
    rgba.setXYZW(count++, color.r, color.g, color.b, alpha)
  }

  function line(a,b,ra,rb,color,alpha=1,fade=alpha) {
    const dx=b.x-a.x, dy=b.y-a.y, length=hypot(dx,dy)
    if (length < .00001) return
    const nx=dy/length, ny=-dx/length
    vertex(a.x+nx*ra,a.y+ny*ra,a.d,color,alpha)
    vertex(a.x-nx*ra,a.y-ny*ra,a.d,color,alpha)
    vertex(b.x+nx*rb,b.y+ny*rb,b.d,color,fade)
    if (rb === 0) return
    vertex(b.x+nx*rb,b.y+ny*rb,b.d,color,fade)
    vertex(a.x-nx*ra,a.y-ny*ra,a.d,color,alpha)
    vertex(b.x-nx*rb,b.y-ny*rb,b.d,color,fade)
  }

  function radial(p, angle, radius) {
    return { x:p.x+cos(angle)*radius, y:p.y+sin(angle)*radius, d:p.d }
  }

  function disc(p,r,color,alpha,edge=alpha) {
    let x=p.x+r, y=p.y
    for(let i=1; i<=28; i++){
      const u = p.x+cos(i*tau/28)*r, w = p.y+sin(i*tau/28)*r
      vertex(p.x,p.y,p.d,color,alpha)
      vertex(x,y,p.d,color,edge)
      vertex(u,w,p.d,color,edge)
      x=u
      y=w
    }
  }

  function orb(p,r,[rim,light],alpha=1) {
    disc(p,r*2.7,rim,.66*alpha,0)
    disc(p,r*1.8,light,.75*alpha,0)
    disc(p,r*1.06,rim,alpha,.78*alpha)
    disc(p,r*.97,light,alpha)
    disc(p,r*.75,white,alpha)
  }

  function sparks(p, radius, colors, progress, n) {
    for(let i=0; i<n; i++) {
      const k = progress ?? (time*2.4+i*.389)%1
      const a = 2.4*i + (progress == null ? time*.89 : 0)
      const r = radius * (1.42+.58*sin(i*85.2))
      const tip=radial(p,a,r*(.43+k))
      const base=radial(p,a,r*(.13+k*.86))
      const width=radius*(1-k)*.052
      line(base,tip,width,0,colors[i%2],1,.5)
      line(base,tip,width*.46,0,white)
    }
  }

  function arc(p,r,tint,angle,span,jitter) {
    let prev = radial(p,angle,r)
    for(let i=1;i<=24;i++) {
      const step=i/24
      const wobble=jitter*sin(i*9.24+Math.floor(time*19))
      const point=radial(p,angle+step*span,r*(1+wobble))
      const w = r*.033*sin(step*PI)
      line(prev,point,w*2,w*2,tint,.85)
      line(prev,point,w,w,white)
      prev=point
    }
  }

  function stream(a,b,r,s,colors,kind) {
    const [rim,light]=colors
    const length=hypot(a.x-b.x,a.y-b.y)
    if (length<.003) return
    // The filament narrows towards the target. The outer, softer strokes
    // sit behind the sharply inked coloured edge and the white-hot centre.
    for (const [size,tint,opacity] of [
      [2.3,rim,.12],[1.7,light,.24],[1.26,rim,.8],[1.1,light,1],[.74,white,1]
    ]) {
      line(a,b,r*size,s*size,tint,opacity)
    }
    const nx=(b.y-a.y)/length, ny=(a.x-b.x)/length
    if (length<.09) return
    const twist=kind==='galick' ? 15 : 11
    for(let j=0;j<3;j++){
      let prev=a
      for(let i=0;i<=32;i++){
        const k=i/32, size=lerp(r,s,k)
        const phase=twist*k-time*14+tau*j/3
        const noise=sin(i*6.87+j*9.3+Math.floor(time*21))*sin(i*11.71)
        const offset=size*(sin(phase)*1.61+noise*(j<2?.1:.55))
        const next={
          x:lerp(a.x,b.x,k)+nx*offset, y:lerp(a.y,b.y,k)+ny*offset,
          d:1/lerp(1/a.d,1/b.d,k)
        }
        if(i>0 && cos(phase)>-.1) {
          const w=size*(j<2?.09:.054)
          line(prev,next,w*2,w*1.65,rim,.81)
          line(prev,next,w,w*.8,j<2?light:white)
        }
        prev=next
      }
    }
    // Detached slivers race towards the target on either side of the spiral.
    for (let j=0;j<16;j++) {
      const k=(time*2.2+j*.383)%1
      const offset=(j%2 ? 1 : -1)*(1.6+.65*cos(j*9.6))
      const streak = u => ({
        x:lerp(a.x,b.x,u)+nx*offset*lerp(r,s,u),
        y:lerp(a.y,b.y,u)+ny*offset*lerp(r,s,u),
        d:1/lerp(1/a.d,1/b.d,u)
      })
      line(streak(k),streak(max(0,k-.21)),.003*sin(k*PI),0,j%3?light:white,1,.18)
    }
  }

  function beam(user,action,local,clash) {
    if (!user || !action || action.kind==='ki') return
    const { kind, age, firing, end } = action
    const colors=palette[kind]
    if (!colors) return
    const charge=min(1,age/.48)
    const push=firing ? 1 : smoothstep(charge,.8,1)
    let a
    if (local) {
      const x=kind==='kame' ? .28 : 0
      const y=kind==='masenko' ? .378 : -.27
      a={x:zoom*lerp(x,0,push), y:zoom*lerp(y,-.308,push), d:.45}
    } else {
      const forward=(.38+push*.45)*cos(user.pitch)
      a=project({
        x:user.x-sin(user.yaw)*forward,
        y:user.y+1.45+sin(user.pitch)*.65+(kind==='masenko'?.54*(1-push):0),
        z:user.z-cos(user.yaw)*forward
      })
      if (a.d<=.04) return
    }
    const base=local ? .095*zoom : min(.23,.29/a.d)
    const r=base*(.18+.82*charge)*(1+.04*sin(45*time))
    if(firing && (end || clash)) {
      const b=project(clash?.point ?? end)
      // Prevent the incoming beam from wrapping over the camera near plane.
      if (b.d<=.04 || (!local && b.d<.7)) {
        b.d=.7
        b.x=0
        b.y=-.12
      }
      const s=min(.108,max(.011,.19/b.d))
      stream(a,b,r*.78,s,colors,kind)
      if (!clash) {
        orb(b,s,colors,.88)
        sparks(b,s,colors,null,13)
      }
    }
    orb(a,r,colors)
    arc(a,1.26*r,colors[0],time*9,4.5,.07)
    arc(a,1.6*r,colors[1],-time*11,2,.02)
    if(firing) sparks(a,r,colors,null,12)
    else {
      for(let i=0;i<24;i++){
        const k=(i*.431+age*2.9)%1
        const angle=i*2.4+age*2
        const distance=base*(1-k)*2.7+r
        line(radial(a,angle,distance),radial(a,angle,distance+base*.42),
          base*.04*k,0,i%2?colors[1]:white,1,0)
      }
    }
  }

  function burst(point,color=0xffbd18) {
    if (bursts.length>=8) bursts.shift()
    bursts.push({ point:v.copy(point).clone(), colors:[new T.Color(color),white], age:0 })
  }

  function update(dt,t,view) {
    count=0
    time=t
    zoom=Math.tan(camera.fov*PI/360)/Math.tan(PI/5)
    camera.updateWorldMatrix(true,false)
    beam(view.other,view.remote,false,view.clash)
    // Only the first-person hands are camera-relative. In third person both
    // casts start at the animated fighter's world-space hand position.
    beam(view.self,view.local,!view.thirdPerson,view.clash)
    const p=view.clash?.point && project(view.clash.point)
    if (p && p.d>.04) {
      const c1=palette[view.local?.kind] ?? palette.kame
      const c2=palette[view.remote?.kind] ?? palette.galick
      const r=min(.124,max(.05,.48/p.d))*(1+.08*sin(t*46))
      sparks(p,r*1.4,[c1[1],c2[1]],null,34)
      orb(p,r,[c1[0],c2[1]])
      for(let i=0;i<4;i++) arc(p,r*(1.1+.16*i),i%2?c1[0]:c2[0],i*2+t*11,3.4,.22)
    }
    for(const ball of view.balls ?? []) {
      const p=project(ball)
      if(p.d<.16) continue
      const r=min(.104,.113/p.d)
      const back=min(.95,p.d*.55)
      const tail=project({x:ball.x-ball.dx*back,y:ball.y-ball.dy*back,z:ball.z-ball.dz*back})
      if (tail.d>.1) {
        line(p,tail,r,0,palette.ki[0],1,0)
        line(p,tail,r*.76,0,palette.ki[1],1,.15)
      }
      orb(p,r,palette.ki)
    }
    for(let i=bursts.length-1;i>=0;i--){
      const hit=bursts[i], k=hit.age/.29
      hit.age+=dt
      if(k>=1){ bursts.splice(i,1); continue }
      const p=project(hit.point)
      if(p.d<=.04) continue
      const r=min(.21,max(.024,.235/p.d))
      // Collision points can be inside a fighter. Draw the contact flash on
      // the facing surface so the torso doesn't hide it.
      p.d=max(p.d*.55,p.d-.38)
      sparks(p,r,hit.colors,k,20)
      if (k<.61) {
        arc(p,r*(.44+k*2.4),hit.colors[0],0,tau,.04)
        orb(p,r*(1-k*1.6),hit.colors,1-k)
      }
    }
    mesh.visible=count>0
    if (!count) return
    geometry.setDrawRange(0,count)
    for (const attr of [xyz,rgba]) {
      attr.clearUpdateRanges()
      attr.addUpdateRange(0,count*attr.itemSize)
      attr.needsUpdate=true
    }
  }
  return {update,burst}
}
