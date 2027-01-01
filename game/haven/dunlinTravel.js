// Metres, seconds, +Z toward the camera. The terrain includes body clearance.
// Fixed simulation ticks keep a diagonal slide identical at different refresh rates.
const hz = 240, walk = 3.2, run = 5.6, stepHeight = .22
const follow = 1-Math.exp(-44/hz), brake = 1-Math.exp(-64/hz), turn = 1-Math.exp(-32/hz)
const finite = Number.isFinite
const axis = value => finite(value) ? Math.max(-1,Math.min(1,value)) : 0
const angle = yaw => Math.atan2(Math.sin(yaw),Math.cos(yaw))
const pose = () => ({x:0,y:0,z:0,yaw:0,speed:0})

export function createTravel(terrain,{spawn}={}) {
  const player=pose(), body=pose(), remote=pose()
  let vx=0, vz=0, remainder=0, clock=0
  const samples=[]

  function height(x,z) {
    if (!finite(x) || !finite(z) || !terrain.walkable(x,z)) return NaN
    const y=terrain.ground(x,z)
    return finite(y) ? y : NaN
  }
  function teleport(x,z,yaw=player.yaw) {
    const y=height(x,z)
    if (!finite(y) || !finite(yaw)) return false
    vx=vz=remainder=0
    Object.assign(player,{x,y,z,yaw:angle(yaw),speed:0})
    Object.assign(body,player)
    return true
  }
  if (!teleport(spawn?.x,spawn?.z,spawn?.yaw) &&
      !teleport(terrain.spawn?.x,terrain.spawn?.z,terrain.spawn?.yaw))
    throw new RangeError('Dunlin needs a walkable spawn.')

  function place(actor,x,z) {
    const y=height(x,z)
    // Only local steps have a fixed duration. Peer packets can span a full
    // flight of stairs, especially when a snapshot is lost or delayed.
    if (!finite(y) || (actor!==remote && Math.abs(y-actor.y)>stepHeight)) return false
    actor.x=x
    actor.y=y
    actor.z=z
    return true
  }
  // A chord between peer updates can cut slightly inside a tree even if
  // both endpoints are legal. Use the same radial correction as local motion.
  function roundCorner(actor,x,z) {
    const o=terrain.circleAt?.(x,z)
    if (!o) return false
    const dx=x-o.x, dz=z-o.z, distance=Math.hypot(dx,dz)
    if (!distance) return false
    const scale=(o.rx+1e-8)/distance
    return place(actor,o.x+dx*scale,o.z+dz*scale)
  }
  function move(actor,tx,tz) {
    const pushed=tx!==0 || tz!==0
    const response=pushed ? follow : brake
    vx+=(tx-vx)*response
    vz+=(tz-vz)*response
    if (!pushed && vx*vx+vz*vz<.0004) {
      actor.speed=vx=vz=0
      return
    }
    const {x,z}=actor
    const nx=x+vx/hz, nz=z+vz/hz
    if (!place(actor,nx,nz) && !roundCorner(actor,nx,nz)) {
      // Try the stronger axis first where two faces meet at a corner.
      if (Math.abs(vx)>=Math.abs(vz)) {
        if (!place(actor,nx,z)) place(actor,x,nz)
      } else if (!place(actor,x,nz)) place(actor,nx,z)
    }
    // Keep only velocity actually travelled, so running at a wall doesn't
    // build up pressure, play footsteps or leave the character skating.
    vx=(actor.x-x)*hz
    vz=(actor.z-z)*hz
    actor.speed=Math.min(run,Math.hypot(vx,vz))
    if (pushed) {
      const facing=actor.speed>.08 ? Math.atan2(vx,vz) : Math.atan2(tx,tz)
      actor.yaw=angle(actor.yaw+angle(facing-actor.yaw)*turn)
    }
  }

  function receive(packet) {
    if (packet===null) { samples.length=0; return true }
    if (!packet || !finite(packet.yaw) || !finite(packet.speed) || packet.speed<0) return false
    let {x,z}=packet
    if (!finite(x) || !finite(z)) return false
    let y=height(x,z)
    // A packet rounded to millimetres can land just inside a solid face.
    if (!finite(y)) {
      for (let i=0;i<16;i++) {
        const direction=i*Math.PI/8
        const nx=x+.0015*Math.sin(direction), nz=z+.0015*Math.cos(direction)
        y=height(nx,nz)
        if (finite(y)) { x=nx; z=nz; break }
      }
    }
    if (!finite(y)) return false
    const point={x,y,z,yaw:angle(packet.yaw),speed:Math.min(run,packet.speed)}
    const prev=samples.at(-1)
    // Long gaps and warps are discontinuities. Don't tow the sprite over
    // the canal when a player rejoins on the opposite bank.
    if (!prev || clock-prev.at>.5 || Math.hypot(x-prev.x,z-prev.z)>3) {
      samples.length=0
      Object.assign(remote,point)
    } else if (prev.at===clock) samples.pop()
    samples.push({...point,at:clock})
    if (samples.length>32) samples.shift()
    return true
  }
  function interpolate() {
    if (!samples.length) return
    if (clock-samples.at(-1).at>=2) { samples.length=0; return }
    // Render one 10 Hz packet behind. Never predict through a ferry gate
    // or keep walking indefinitely after a lost connection.
    const at=clock-.1
    while (samples.length>=2 && samples[1].at<=at) samples.shift()
    const [a,b]=samples
    if (!b || at<=a.at) {
      remote.x=a.x
      remote.y=a.y
      remote.z=a.z
      remote.yaw=a.yaw
      remote.speed=a.speed*Math.max(0,1-Math.max(0,at-a.at)/.1)
      return
    }
    const t=(at-a.at)/(b.at-a.at)
    const x=a.x+(b.x-a.x)*t, z=a.z+(b.z-a.z)*t
    remote.yaw=angle(a.yaw+angle(b.yaw-a.yaw)*t)
    remote.speed=a.speed+(b.speed-a.speed)*t
    if (!place(remote,x,z) && !roundCorner(remote,x,z)) remote.speed=0
  }
  function step(dt,{right,down,run:sprinting}={}) {
    if (!finite(dt) || dt<=0) return player
    clock+=dt
    interpolate()
    const dx=axis(right), dz=axis(down)
    const scale=(sprinting ? run : walk)/Math.max(1,Math.hypot(dx,dz))
    // A suspended tab must not walk several blocks on stale input.
    remainder+=Math.min(dt,.25)*hz
    const ticks=Math.floor(remainder+1e-9)
    remainder-=ticks
    const tx=dx*scale, tz=dz*scale
    for (let i=0;i<ticks;i++) move(body,tx,tz)
    Object.assign(player,body)
    if (remainder>1e-9) {
      // A fractional tick keeps the following camera smooth on 144/165 Hz
      // displays. This preview never alters the next simulation tick.
      const savedX=vx, savedZ=vz
      move(player,tx,tz)
      vx=savedX
      vz=savedZ
      const x=body.x+(player.x-body.x)*remainder, z=body.z+(player.z-body.z)*remainder
      // The chord may skim through the inside of a sharp corner as a slide
      // ends. Keep the unobstructed axis moving until the next tick.
      if (place(player,x,z) || roundCorner(player,x,z) ||
          place(player,x,body.z) || place(player,body.x,z)) {
        player.yaw=angle(body.yaw+angle(player.yaw-body.yaw)*remainder)
        player.speed=body.speed+(player.speed-body.speed)*remainder
      } else Object.assign(player,body)
    }
    return player
  }

  function reachable(dx,dz,distance) {
    const steps=Math.max(1,Math.ceil(distance/.15))
    let y=player.y
    for (let i=1;i<=steps;i++) {
      const next=height(player.x+dx*(i/steps),player.z+dz*(i/steps))
      if (!finite(next) || Math.abs(next-y)>stepHeight) return false
      y=next
    }
    return true
  }
  function closest(points=terrain.landmarks,radius=2.2) {
    if (!finite(radius) || radius<0) return null
    let found=null
    for (const p of points??[]) {
      if (!finite(p?.x) || !finite(p.z)) continue
      const dx=p.x-player.x, dz=p.z-player.z, distance=Math.hypot(dx,dz)
      if (distance>radius || (found && distance===radius) || !reachable(dx,dz,distance)) continue
      found=p
      radius=distance
    }
    return found
  }
  return {player,step,teleport,receive,closest,get partner(){return samples.length ? remote : null}}
}
