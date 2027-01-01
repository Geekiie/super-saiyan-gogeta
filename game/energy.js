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
    return { x: v.x / depth, y: v.y / depth, d: depth, depth:-v.z }
  }

  // Intersect the segment with the near plane before dividing by depth.
  // A tip passing beside the viewer must never jump to the crosshair.
  function clipNear(a,b) {
    const k=(.16-a.depth)/(b.depth-a.depth)
    a.x=lerp(a.x*a.d,b.x*b.d,k)/.16
    a.y=lerp(a.y*a.d,b.y*b.d,k)/.16
    a.d=.16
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

  function beamRadius(level) {
    return level >= 10 ? 3 : .45 + (level - 1) * 1.05 / 8
  }

  // Stray current runs along both beams and forks out of the impact.
  // Hold the small bends for a few frames while the main curve moves.
  function lightning(a,b,r,colors,seed,pulse,branch) {
    const dx=b.x-a.x,dy=b.y-a.y, span=hypot(dx,dy)
    if(span<.012) return
    const nx=-dy/span,ny=dx/span
    const tick=Math.floor(time*19)+seed*42
    let prev=a
    for(let j=1;j<=12;j++) {
      const k=j/12, arc=sin(PI*k)
      const jitter=sin(tick*8.52+j*15.7)*cos(j*4.11+tick)
      const bend=branch ? .29*sin(seed*4+time*8+k*6) : (seed%2?1:-1)*(1.48+.34*sin(k*11-time*19))
      const offset=r*arc*(bend+.56*jitter)
      const next={x:a.x+dx*k+nx*offset,y:a.y+dy*k+ny*offset,d:1/lerp(1/a.d,1/b.d,k)}
      const w=r*(.026+.018*pulse)*(branch ? 1.12-k : .7+.3*arc)
      line(prev,next,w*3,w*2,colors[0],.76)
      line(prev,next,w*1.4,w,colors[1])
      line(prev,next,w*.56,w*.4,white)
      if(branch && j===5) {
        const tip={x:next.x+dx*.22+nx*r*jitter,y:next.y+dy*.22+ny*r*jitter,d:next.d}
        line(next,tip,w*1.7,0,colors[1],.95,.22)
        line(next,tip,w*.6,0,white)
      }
      prev=next
    }
  }

  function beam(user,action,local,clash) {
    if (!user || !action || action.kind==='ki') return
    const { kind, age, firing, end } = action
    if (firing && action.launch) user=action.launch
    const colors=palette[kind]
    if (!colors) return
    const charge=max(0,min(1,action.charge ?? 0))
    const level=max(1,min(10,action.level ?? 1))
    const full=level===10
    const power=(level-1)/9
    const radius=beamRadius(level)
    const push=firing ? smoothstep(action.fireAge ?? .1,0,.085) : 0
    let a,b
    if (local && !firing) {
      const x=kind==='kame' ? .28 : 0
      const y=kind==='masenko' ? .378 : -.27
      a={x:zoom*lerp(x,0,push), y:zoom*lerp(y,-.31-.055*power,push), d:.45}
    } else if (local) {
      // Reconstruct the first-person hand offset in the frozen launch frame.
      const x=zoom*(kind==='kame'?.28:0)*(1-push)*.45
      const y=zoom*lerp(kind==='masenko'?.378:-.27,-.31-.055*power,push)*.45
      const forward=.45*cos(user.pitch)-y*sin(user.pitch)
      a=project({x:user.x+cos(user.yaw)*x-sin(user.yaw)*forward,
        y:user.y+1.65+.45*sin(user.pitch)+y*cos(user.pitch),
        z:user.z-sin(user.yaw)*x-cos(user.yaw)*forward})
    } else {
      const forward=(.38+push*.45)*cos(user.pitch)
      a=project({
        x:user.x-sin(user.yaw)*forward,
        y:user.y+1.45+sin(user.pitch)*.65+(kind==='masenko'?.54*(1-push):0),
        z:user.z-cos(user.yaw)*forward
      })
      if (!firing && a.d<=.04) return
    }
    if (firing && (end || clash)) {
      b=project(clash?.point ?? end)
      if (a.depth<.16 && b.depth<.16) return
      if (a.depth<.16) clipNear(a,b)
      else if (b.depth<.16) clipNear(b,a)
    }
    // Charge can grow continuously between power levels. Cap the on-screen
    // radius separately from the world size to preserve the player's view.
    const base=local ? zoom*(.055+.055*charge+(full?.043:0))
      : min(zoom*(full?.245:.17),(.16+.55*charge+(full?.62:0))/a.d)
    const tube=local ? zoom*(.061+.05*power+(full?.055:0))
      : min(zoom*(full?.245:.17),radius/a.d)
    const r=lerp(base*(.38+.62*smoothstep(age,0,.17)),tube,push)*(1+.038*sin(39*time))
    if(b) {
      // A travelling beam starts at the palms. Blend out of that point
      // before drawing a full-width tip (especially close to the eyes).
      const extend=clash ? 1 : smoothstep(hypot(end.x-user.x,end.y-user.y-1.65,end.z-user.z),.63,1.7)
      b.x=lerp(a.x,b.x,extend)
      b.y=lerp(a.y,b.y,extend)
      b.d=lerp(a.d,b.d,extend)
      const s=min(zoom*(full?.18:.095+.038*power),max(.011,radius/b.d))*extend
      if (extend>.01) stream(a,b,tube,s,colors,kind)
      if (clash) for(let side=0;side<2;side++)
        lightning(a,b,max(tube,s),colors,side,clash.pulse||0,false)
      if (!clash && b.depth>=.16) {
        orb(b,s,colors,.88)
        sparks(b,s,colors,null,13)
      }
    }
    if (a.depth<.16) return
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
    if(firing) sparks(a,r,colors,null,12+level)
    else {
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
    beam(view.other,view.remote,false,view.clash)
    // Only the first-person hands are camera-relative. In third person both
    // casts start at the animated fighter's world-space hand position.
    beam(view.self,view.local,!view.thirdPerson,view.clash)
    const p=view.clash?.point && project(view.clash.point)
    if (p && p.d>.04) {
      const c1=palette[view.local?.kind] ?? palette.kame
      const c2=palette[view.remote?.kind] ?? palette.galick
      const peak=max(view.local?.level??1,view.remote?.level??1)
      const pulse=view.clash.pulse||0
      const base=min(zoom*(peak>=10?.19:.145),max(.052,beamRadius(peak)*1.25/p.d))
      const r=base*(1+.08*sin(t*46)+.2*pulse)
      for(let i=0;i<2;i++) {
        const k=(t*1.8+i*.5)%1
        wave(p,base*(1.12+2.25*k),i?c1[1]:c2[1],.73*(1-k),false,.45+.45*k)
      }
      if(pulse>.01) {
        wave(p,base*(1.17+2.64*(1-pulse)),white,pulse*.78,true,.8)
        disc(p,r*2.48,white,pulse*.55,0)
      }
      for(let i=0;i<10;i++) {
        const angle=tau*i/10+.24*sin(t*5+i*3)+t*.83
        const reach=base*(2.12+.72*sin(t*13+i*9)+.98*pulse)
        lightning(radial(p,angle,.74*r),radial(p,angle,reach),base,i%2?c1:c2,i,pulse,true)
      }
      sparks(p,r*1.4,[c1[1],c2[1]],null,34)
      orb(radial(p,t*6,.42*r),r*.89,c1,.86)
      orb(radial(p,t*6+PI,.42*r),r*.89,c2,.86)
      orb(p,r,[c1[0],c2[1]])
      for(let i=0;i<4;i++) arc(p,r*(1.1+.16*i),i%2?c1[0]:c2[0],i*2+t*(i%2?-11:9),3.4,.18)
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
