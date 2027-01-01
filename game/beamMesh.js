// All points are in world metres. Solid cores participate in the same
// depth pass as arena geometry, with a second pass for the luminous gas.
export function createBeamMesh(T,scene,camera,palette,beamRadius) {
  const {sin,cos,PI,min,max}=Math, tau=2*PI
  const v=()=>new T.Vector3()
  const white=new T.Color(0xffffff), tint=new T.Color()
  const axis=v(), u=v(), w=v(), start=v(), end=v(), center=v(), a=v(), b=v()
  const normal=v(), tangent=v(), binormal=v()
  let time
  function batch(glow) {
    const limit=24000, geo=new T.BufferGeometry()
    const xyz=new T.BufferAttribute(new Float32Array(limit*3),3).setUsage(T.DynamicDrawUsage)
    const col=new T.BufferAttribute(new Float32Array(limit*4),4).setUsage(T.DynamicDrawUsage)
    const ids=new T.BufferAttribute(new Uint16Array(limit*6),1).setUsage(T.DynamicDrawUsage)
    geo.setAttribute('position',xyz)
    geo.setAttribute('color',col)
    geo.setIndex(ids)
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({
      vertexColors:true,transparent:glow,depthTest:true,depthWrite:!glow,
      side:T.FrontSide,fog:false
    }))
    mesh.frustumCulled=false
    mesh.visible=false
    scene.add(mesh)
    let count=0,index=0
    function ring(p,x,y,r,n,c,alpha,join,noise=0,phase=0) {
      const base=count
      for(let j=0;j<n;j++){
        const angle=tau*j/n
        const radius=r*(1+noise*(sin(angle*3-phase)+.46*sin(7*angle+phase*1.76)))
        const h=radius*cos(angle), k=radius*sin(angle)
        xyz.setXYZ(count,p.x+h*x.x+k*y.x,p.y+h*x.y+k*y.y,p.z+h*x.z+k*y.z)
        col.setXYZW(count++,c.r,c.g,c.b,alpha)
        if(!join) continue
        const i=base+j, next=base+(j+1)%n
        ids.array[index++]=i-n; ids.array[index++]=next-n; ids.array[index++]=i
        ids.array[index++]=i; ids.array[index++]=next-n; ids.array[index++]=next
      }
    }
    function finish() {
      mesh.visible=index>0
      geo.setDrawRange(0,index)
      if(index) for(const attr of [xyz,col,ids]) {
        attr.clearUpdateRanges()
        attr.addUpdateRange(0,attr===ids?index:count*attr.itemSize)
        attr.needsUpdate=true
      }
      count=index=0
    }
    return {ring,finish}
  }
  const solid=batch(false), glow=batch(true)
  function basis(z,x,y) {
    if(Math.abs(z.y)>.97) x.set(1,0,0)
    else x.set(0,1,0)
    x.cross(z).normalize()
    y.crossVectors(z,x)
  }
  function wire(p,q,r,c) {
    normal.subVectors(q,p).normalize()
    basis(normal,tangent,binormal)
    solid.ring(p,tangent,binormal,r,4,c,1,false)
    solid.ring(q,tangent,binormal,r,4,c,1,true)
  }
  function offset(out,p,r,angle) {
    return out.copy(p).addScaledVector(u,r*cos(angle)).addScaledVector(w,r*sin(angle))
  }
  function orb(p,r,colors,mix=colors) {
    if(r<.007) return
    for(let i=0;i<=12;i++) {
      const angle=PI*(i/12-.5), h=sin(angle), width=r*cos(angle)
      const c=h<0?colors:mix
      center.copy(p).addScaledVector(axis,h*r*.76)
      solid.ring(center,u,w,width*.76,22,tint.copy(white).lerp(c[1],.13),1,i>0)
    }
    for(const factor of [1,1.33,1.73]) for(let i=0;i<=12;i++){
      const angle=PI*(i/12-.5), h=sin(angle), c=h<0?colors:mix
      center.copy(p).addScaledVector(axis,h*r*factor)
      glow.ring(center,u,w,cos(angle)*r*factor,22,c[factor>1?0:1],
        factor===1?.49:factor<1.5?.22:.08,i>0,.04,i*.43-time*15)
    }
  }
  function cast(actor,action,first,clash) {
    if(!actor || !action?.firing || !palette[action.kind]) return
    const launch=action.launch||actor, {yaw,pitch}=launch
    const target=clash?.point||action.end
    if(!target) return
    const colors=palette[action.kind]
    const level=action.level||1, power=(level-1)/9, radius=beamRadius(level)
    const push=T.MathUtils.smoothstep(action.fireAge??.1,0,.085)
    // Anchor to the recorded cast, so rotating the view never drags the
    // beam. Leave a narrow throat between the first-person palms.
    const lateral=first && action.kind==='kame'?.115*(1-push):0
    const dy=(action.kind==='masenko'?.18:-.16)*(1-push)-.157*push
    const depth=first?.44+.16*push:.4+.39*push
    const forward=depth*cos(pitch)-dy*sin(pitch)
    start.set(launch.x-sin(yaw)*forward+cos(yaw)*lateral,
      launch.y+1.65+depth*sin(pitch)+dy*cos(pitch),
      launch.z-cos(yaw)*forward-sin(yaw)*lateral)
    end.copy(target)
    axis.subVectors(end,start)
    const length=axis.length()
    axis.normalize()
    const ready=length>.025 && (clash ||
      -axis.x*sin(yaw)*cos(pitch)+axis.y*sin(pitch)-axis.z*cos(yaw)*cos(pitch)>.05)
    if(!ready) axis.set(-sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch))
    basis(axis,u,w)
    const near=first?.057+.039*power:.16+.12*power
    orb(start,min(near*1.14,start.distanceTo(camera.position)*.2),colors)
    if(!ready) return
    // Cap the cross section near either viewer to avoid covering the
    // camera from inside. The full hit radius is reached farther out.
    function sample(k) {
      center.lerpVectors(start,end,k)
      return min(radius,near+k*length*.52,center.distanceTo(camera.position)*(first?.124+.045*power:.24))
    }
    const steps=min(72,20+Math.ceil(length*2))
    const twist=action.kind==='galick'?2.88:action.kind==='masenko'?-2.18:1.78
    const pulse=clash?.pulse||0
    for(let layer=0;layer<4;layer++) {
      const batch=layer===0?solid:glow
      for(let j=0;j<=steps;j++) {
        const k=j/steps
        const phase=k*length*twist-time*17
        const r=sample(k)*(1+.047*sin(phase*2)+.04*pulse)
        const surge=.5+.5*sin(phase*1.47+sin(phase))
        const scale=layer===0?.62:layer===1?.87:layer===2?1.06:1.38
        const opacity=layer===0?1:layer===1?.44:layer===2?.23:.075
        if(layer===0) tint.copy(white).lerp(colors[1],.05+.23*surge)
        else tint.copy(colors[0]).lerp(colors[1],layer===1?.88:surge*.43)
        batch.ring(center,u,w,r*scale,22,tint,opacity,j>0,.022+.018*layer,phase)
      }
    }
    for(let strand=0;strand<5;strand++){
      const electric=strand>=3
      for(let j=0;j<=steps;j++) {
        const k=j/steps,r=sample(k)
        const phase=k*length*twist-time*13+strand*tau/3
        const noise=electric?.33*sin(Math.floor(time*21)+j*27.1+strand):0
        const angle=electric?strand*3+sin(time*5+k*9)*.56+noise:phase
        offset(b,center,r*(electric?1.45+noise:1.18+.08*sin(phase*3)),angle)
        if(j) wire(a,b,r*(electric?.023+.019*pulse:.047),electric?white:colors[strand%2])
        a.copy(b)
      }
    }
    if(!clash) orb(end,sample(1)*1.13,colors)
  }
  function collision(view) {
    const {clash,local,remote}=view
    if(!clash?.point) return
    const ca=palette[local?.kind]||palette.kame, cb=palette[remote?.kind]||palette.galick
    const pulse=clash.pulse||0
    end.copy(clash.point)
    axis.subVectors(end,local?.launch||view.self)
    axis.y-=1.55
    if(axis.lengthSq()<.0001) axis.set(0,0,-1)
    axis.normalize()
    basis(axis,u,w)
    const r=min(beamRadius(max(local?.level||1,remote?.level||1))*1.32,
      end.distanceTo(camera.position)*.19)*(1+.18*pulse+.06*sin(45*time))
    orb(end,r,ca,cb)
    for(let i=0;i<3;i++){
      const k=i===2?1-pulse:(time*1.8+i*.5)%1
      if(k>=1) continue
      for(let j=0;j<=36;j++){
        const angle=tau*j/36
        offset(b,end,r*(1.18+2.3*k),angle).addScaledVector(axis,.16*r*sin(3*angle+time*8))
        if(j) wire(a,b,r*.053*(1-k),i===2?white:i?ca[1]:cb[1])
        a.copy(b)
      }
    }
    for(let i=0;i<12;i++){
      const c=i%2?ca:cb
      const angle=tau*i/12+time*.73
      for(let j=0;j<=9;j++){
        const k=j/9
        const jitter=.19*sin(Math.floor(time*21)+i*7.41+j*13.85)
        offset(b,end,r*(.64+k*(1.66+.58*sin(i*9+time*13)+pulse)),angle+jitter)
          .addScaledVector(axis,r*(jitter+k*sin(i*7.8+time*4)))
        if(j) wire(a,b,r*(1.2-k)*(.045+.026*pulse),j%3?c[1]:white)
        a.copy(b)
      }
    }
  }
  function update(t,view) {
    time=t
    cast(view.other,view.remote,false,view.clash)
    cast(view.self,view.local,!view.thirdPerson,view.clash)
    collision(view)
    solid.finish()
    glow.finish()
  }
  return {update}
}
