// Firing beams live in a solid world mesh. This batch handles charge and impact particles.
export function createEnergy(T, scene, camera, modules = {}) {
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
  const beams = modules['beamMesh.js']?.createBeamMesh(T,scene,camera,palette,beamRadius)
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
    return { x: v.x / depth, y: v.y / depth, d: depth, depth:-v.z }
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

  function beamRadius(level) {
    return level >= 10 ? 3 : .45 + (level - 1) * 1.05 / 8
  }

  function chargeOrb(user,action,local) {
    if (!user || !action || action.firing || !palette[action.kind] || action.kind==='ki') return
    const {kind,age}=action
    const colors=palette[kind]
    const charge=max(0,min(1,action.charge ?? 0))
    const level=max(1,min(10,action.level ?? 1))
    const full=level===10
    const power=(level-1)/9
    const forward=.38*cos(user.pitch)
    const a=local ? {x:kind==='kame'?.28*zoom:0, y:zoom*(kind==='masenko'?.378:-.27), d:.45}
      : project({x:user.x-sin(user.yaw)*forward,
        y:user.y+1.45+sin(user.pitch)*.65+(kind==='masenko'?.54:0),
        z:user.z-cos(user.yaw)*forward})
    if (a.d<=.04) return
    const base=local ? zoom*(.055+.055*charge+(full?.043:0))
      : min(zoom*(full?.245:.17),(.16+.55*charge+(full?.62:0))/a.d)
    const r=base*(.38+.62*smoothstep(age,0,.17))*(1+.038*sin(39*time))
    if (level>=3) disc(a,r*(2.1+power),colors[1],.27*power,0)
    orb(a,r,colors)
    const spin=time*(5+charge*6)
    arc(a,1.23*r,colors[0],spin,4.5,.035+.07*power)
    arc(a,1.52*r,colors[1],-spin,2+.75*power,.02)
    if (level>=4) arc(a,1.47*r,colors[0],-spin+PI,2,.16)
    if (level>=7) arc(a,1.73*r,colors[1],spin*.7,3.5,.17)
    if (full) {
      arc(a,1.87*r,colors[0],spin*.7+PI,3.6,.19)
      sparks(a,r,colors,null,24)
    }
    {
      for(let i=0;i<16+level*3;i++){
        const k=(i*.431+age*2.3+charge*1.4)%1
        const angle=i*2.4+age*2
        const distance=base*(1-k)*2.2+r
        line(radial(a,angle,distance),radial(a,angle+.06*power,distance+base*.54),
          base*.04*k,0,i%2?colors[1]:white,1,0)
      }
    }
  }

  const dust = new T.Color(0xc68f6a), smoke = new T.Color(0x584768)
  function burst(point,color=0xffbd18,kind='punch',level=1) {
    if (bursts.length>=8) bursts.shift()
    const power=max(1,min(10,level))
    const size=kind==='punch' ? .22 : kind==='ki' ? .43 : kind==='ko' ? 2.3 : .71+beamRadius(power)*1.03
    const duration=kind==='punch' ? .26 : kind==='ki' ? .42 : kind==='ko' ? .96 : .56+.028*power
    const colors=palette[kind] ?? [new T.Color(color),kind==='ko' ? palette.ki[1] : white]
    bursts.push({ point:v.copy(point).clone(), colors, age:0, size, duration, kind })
  }

  function wave(p,r,tint,fade,jagged,flat=1) {
    let prev=radial(p,0,r)
    for(let j=1;j<=40;j++) {
      const angle=tau*j/40
      const edge=radial(p,angle,r*(jagged && j%2 ? 1.12+.11*sin(j*5.8+time*27) : 1))
      edge.y=lerp(p.y,edge.y,flat)
      const width=r*fade*.034
      line(prev,edge,width,width,tint,fade)
      line(prev,edge,width*.35,width*.35,white,fade)
      prev=edge
    }
  }

  function explosion(hit,k) {
    const {point,kind,size,colors}=hit
    const p=project(point)
    // Impact at our own chest is normally below or behind the near plane.
    // Keep the flash low in the view, leaving the crosshair visible.
    if (camera.position.distanceToSquared(point)<.68) {
      p.d=.52
      p.x=0
      p.y=-.26*zoom
    }
    if(p.d<=.04) return
    const small=kind==='punch' || kind==='ki'
    const r=min(zoom*(small ? .16 : .265),max(small ? .016 : .028,size/p.d))
    p.d=max(p.d*.55,p.d-.39)
    const front=1-(1-k)**3
    const fade=1-smoothstep(k,.22,1)
    const galick=kind==='galick', kame=kind==='kame', star=kind==='masenko' || kind==='ko'
    const ground=point.y<.45
    const origin=ground ? { ...p, y:p.y+r*.36*front } : p
    if(ground && kind!=='punch') {
      wave(p,r*(.45+1.72*front),colors[1],fade,false,.23)
      for(let i=0;i<8;i++) {
        const u=i/7*2-1
        const puff={x:p.x+r*u*(.8+front),y:p.y+r*k*(.31+.13*sin(i*6.9)),d:p.d}
        disc(puff,r*(.23+.29*k+.06*sin(i*9)),dust,fade*.72,0)
      }
    }
    const shell=r*(.31+1.38*front)
    wave(origin,shell,colors[0],fade,galick)
    if(kame || kind==='ko') {
      wave(origin,shell*.78,colors[1],fade,false)
      wave(origin,shell*1.22,colors[0],fade*.65,false,.73)
    }
    if(!small) {
      // Fragments peel off an irregular corona, rise and cool to smoke.
      for(let i=0;i<11;i++) {
        const angle=i*2.4+.23*k
        const puff=radial(origin,angle,r*front*(.69+.26*sin(i*73)))
        puff.y+=r*k*k*(.51+.44*cos(i*8))
        const width=r*(.22+.14*sin(i*16)+k*.21)
        disc(puff,width*1.45,smoke,fade*.66,0)
        disc(puff,width,colors[i%2],fade*.91,fade*.21)
      }
    }
    if (star || galick || kind==='ki') {
      const rays=star ? 8 : galick ? 13 : 5
      for(let i=0;i<rays;i++) {
        const a=tau*i/rays+(galick ? k*.46 : .13)
        const width=r*.17*fade
        const tip=radial(origin,a,r*(i%2 ? .88 : 1.53)*(.52+front))
        line(origin,tip,width,0,colors[0],fade)
        line(origin,tip,width*.48,0,white,fade)
      }
    }
    if(galick && k<.6) arc(origin,shell*.74,colors[1],-k*8,5.1,.31)
    sparks(origin,r,colors,k,small ? 14 : 30)
    const heat=1-smoothstep(k,.07,.64)
    if (heat>0) orb(origin,r*(.54+.48*front)*heat,colors,heat)
  }

  function update(dt,t,view) {
    count=0
    time=t
    zoom=Math.tan(camera.fov*PI/360)/Math.tan(PI/5)
    camera.updateWorldMatrix(true,false)
    beams?.update(t,view)
    chargeOrb(view.other,view.remote,false)
    chargeOrb(view.self,view.local,!view.thirdPerson)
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
      const hit=bursts[i], k=hit.age/hit.duration
      hit.age+=dt
      if(k>=1){ bursts.splice(i,1); continue }
      explosion(hit,k)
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
