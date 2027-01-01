const colors = { punch:0xffb228, ki:0xffe329, kame:0x42cfff, galick:0xde61ff, masenko:0xffd328 }
const beam = kind => kind === 'kame' || kind === 'galick' || kind === 'masenko'
export function chargeLevel(seconds) {
  return 1 + Math.min(9, Math.max(0, Math.floor(seconds * 2)))
}
const refresh = () => document.dispatchEvent(new Event('combatui'))
function pose({x,y,z,yaw,pitch,grounded,flying,speed}) {
  return {x,y,z,yaw,pitch,grounded,flying,speed}
}
function ray(p) {
  const c = Math.cos(p.pitch)
  return {x:p.x,y:p.y+1.55,z:p.z,dx:-Math.sin(p.yaw)*c,dy:Math.sin(p.pitch),dz:-Math.cos(p.yaw)*c}
}
function at(p,d) {return {x:p.x+p.dx*d,y:p.y+p.dy*d,z:p.z+p.dz*d}}

// Sweep against the target's vertical capsule, including between fast projectile frames.
export function trace(p,length,target,radius,obstacles) {
  let distance = p.dy < 0 ? Math.min(length, -p.y/p.dy) : length
  const flat = p.dx*p.dx + p.dz*p.dz
  if (flat > .000001) {
    const dot = p.x*p.dx+p.z*p.dz
    const wall = (Math.sqrt(dot*dot+flat*Math.max(0,18.3**2-p.x*p.x-p.z*p.z))-dot)/flat
    distance = Math.min(distance,wall)
  }
  for (const b of obstacles) {
    const t = ((b.x-p.x)*p.dx+(b.z-p.z)*p.dz) / (flat || 1)
    if (t <= 0 || t > distance + b.r || p.y + p.dy*t > (b.r >= .8 ? 8.8 : b.r === .45 ? 6 : 3)) continue
    const d = Math.hypot(p.x+p.dx*t-b.x,p.z+p.dz*t-b.z)
    if (d < b.r) distance = Math.min(distance, Math.max(0, t-Math.sqrt((b.r*b.r-d*d)/flat)))
  }
  if (target) {
    const dx = target.x-p.x, dz = target.z-p.z
    const t = (dx*p.dx+dz*p.dz)/(flat || 1)
    const y = Math.max(target.y+.35,Math.min(target.y+1.78,p.y+p.dy*t))
    const along = dx*p.dx+dz*p.dz+(y-p.y)*p.dy
    const d = Math.hypot(dx-p.dx*along,y-p.y-p.dy*along,dz-p.dz*along)
    if (along >= 0 && along <= distance && d <= radius) return { point: at(p,along), hit:true }
  }
  return {point:at(p,distance), blocked:distance<length}
}

export function createCombat(ctx,movement,obstacles,energy,sound) {
  const {net,state,modules,toast} = ctx
  const {profiles,kiCost,recharge}=modules['blasts.js']
  const self = state.self
  // Both room sockets must use the same development mode. Passkeys require
  // the localhost origin even when the room workers bind to 127.0.0.1.
  const localServer = ctx.localRooms ?? (location.hostname === '127.0.0.1' && location.search.includes('localRooms'))
  const channel = state.channel ??= modules['channel.js'].createChannel(localServer
    ? 'ws://127.0.0.1:8788' : 'wss://super-saiyan-gogeta-battle.ratom-us.workers.dev')
  const v = state.battle ??= {self,other:null,local:null,remote:null,balls:[],hurt:Infinity,
    landed:Infinity,held:false,queued:0,side:-1,cooldown:0}
  const send = msg => channel.send(msg)
  v.guard ??= false
  v.remoteGuard ??= false
  state.health ??= {hp:[100,100],respawn:[0,0]}
  state.health.ki ??= [100,100]
  v.regenAt ??= [0,0]
  const displayHealth = () => document.dispatchEvent(new Event('healthui'))
  function spend(kind,level) {
    const slot=self.slot, cost=kiCost(kind,level)
    if (!cost) return
    state.health.ki[slot]=Math.max(0,state.health.ki[slot]-cost)
    v.regenAt[slot]=performance.now()+1000
    displayHealth()
  }
  function regenerate() {
    const now=performance.now()
    let changed=false
    for (const slot of [0,1]) {
      const before=state.health.ki[slot]
      if (now<v.regenAt[slot]) continue
      const after=recharge(before,(now-v.regenAt[slot])/1000)
      v.regenAt[slot]=now
      state.health.ki[slot]=after
      if (Math.ceil(before)!==Math.ceil(after)) changed=true
    }
    if (changed) displayHealth()
  }
  function empty() {
    if (!(performance.now()<v.nextWarning)) {
      toast('Low Ki · Let it recharge or switch to fists')
      sound.play('empty')
      v.nextWarning=performance.now()+2300
    }
    v.held=false
    v.queued=0
  }
  if (channel.online) send({type:'syncHealth'})
  function health(hp,remaining,m={}) {
    const wasDead = state.dead
    const knockedOut = state.health.hp[1-self.slot] > 0 && hp[1-self.slot] === 0
    state.health = {hp,respawn:remaining.map(ms=>ms ? performance.now()+ms : 0)}
    state.health.ki=m.ki ?? [100,100]
    v.regenAt=(m.delay ?? [0,0]).map(ms=>performance.now()+ms)
    state.health.guard = m.guard ?? [false,false]
    v.remoteGuard = !!state.health.guard[1-self.slot]
    state.dead = v.dead = hp[self.slot] === 0
    state.frozen = state.dead || !!state.clash
    if (state.dead && !wasDead) {
      sound.play('down')
      v.guard = v.wantGuard = false
      v.held = state.picker = false
      v.local = null
      v.queued = 0
      v.balls.length = 0
    } else if (wasDead && !state.dead && state.inRoom) {
      sound.play('revive')
      movement.respawn()
      v.cooldown = .12
      v.hurt = Infinity
      toast('Respawned · Shielded for 1.5s')
    }
    if (knockedOut && v.other) {
      energy.burst({...v.other, y:v.other.y+1.1},0xffc420,'ko')
      v.remote = null
      sound.play('result')
      toast(`${v.other.name} knocked out`)
    }
    document.dispatchEvent(new Event('healthui'))
    refresh()
  }
  function guard(held) {
    v.wantGuard = !!held && state.selected === 'punch' && state.inRoom && !state.frozen &&
      !state.picker && !state.paused && !state.settingsOpen && !state.dead
    if (v.wantGuard) { v.held = false; v.queued = 0 }
    const active = v.wantGuard && !v.local
    if (v.guard === active) return
    v.guard = active
    send({type:'guard',active})
  }
  function attack(held) {
    if (held && (v.guard || v.wantGuard)) return
    if (!held && v.held && beam(v.local?.kind) && !v.local.firing) {
      v.local.release = performance.now()
      v.local.launch = pose(self)
    }
    v.held = held && !state.frozen && state.inRoom
    if (v.held) { v.queued = .12; sound.enable() }
  }
  function cancel() {
    guard(false)
    v.held = false
    v.queued = 0
    if (beam(v.local?.kind) && !v.local.firing && !state.clash) {
      v.local = null
      send({type:'stop'})
    }
  }
  function mash(key) {
    const clash = state.clash
    if (!clash || (clash.next && key !== clash.next)) return
    send({type:'mash',key})
    sound.play('mash')
    clash.next = key === 'a' ? 'd' : 'a'
    refresh()
  }
  function stopClash() {
    state.clash = v.clash = null
    state.frozen = !!state.dead
    v.held = false
    v.local = v.remote = null
    v.cooldown = .25
    refresh()
  }
  function begin(kind,side,p,remote) {
    sound.play(beam(kind)?'charge':kind,remote,kind,1)
    const a = {kind,side,age:0,firing:false,next:0,end:at(ray(p),48)}
    if (beam(kind)) Object.assign(a,{started:performance.now(),level:1,charge:0,fireAge:0})
    if (kind === 'ki') v.balls.push({...ray(p),age:0,slot:remote?1-self.slot:self.slot,remote})
    return a
  }
  function receive(m) {
    switch (m.type) {
      case 'world': state.setWorld?.(m.world); break
      case 'haven': state.havenPacket?.(m); break
      case 'night': state.receiveNight?.(m.data); break
      case 'race': state.racePacket={...m,received:performance.now()}; break
      case 'kart': state.kartPacket={...m.data,received:performance.now()}; break
      case 'kartExtras': state.kartExtras={...m,received:performance.now()}; break
      case 'kartUse': state.kartUse=m.start; state.kartBack=m.back===true; break
      case 'rtc': state.share.receive(m.data); break
      case 'health': health(m.hp,m.respawn,m); break
      case 'empty':
        v.local=null
        v.balls=v.balls.filter(ball=>ball.remote || ball.age>.22)
        empty()
        break
      case 'ready':
      case 'peer':
        if (m.type==='ready' && !m.peer && ['night','kart','haven'].includes(state.world)) send({type:'world',world:state.world})
        if (m.type==='peer') state.kartPacket=null
        guard(false)
        v.remoteGuard = false
        state.health.guard = [false,false]
        if (m.online === false) {
          state.share.stop()
          state.havenPacket?.(m)
        }
        v.peer = v.remote = null
        if (state.clash) stopClash()
        if (v.local && beam(v.local.kind)) { v.local = null; send({type:'stop'}) }
        break
      case 'pose': v.peer = m; break
      case 'attack':
        v.peer = m.pose
        v.remote = begin(m.kind,m.side,m.pose,true)
        break
      case 'fire':
        if (v.remote) {
          v.remote.level = m.level || 1
          v.remote.charge = (v.remote.level - 1)/9
          v.remote.fireAge = 0
          v.remote.firing = true
          v.remote.launch = m.pose ?? v.peer ?? v.other
          sound.play('fire',true,v.remote.kind,v.remote.level)
        }
        break
      case 'stop': v.remote = null; break
      case 'hit':
        if (!net.other || state.clash) return
        movement.shove(m.dx,m.dz,profiles[m.kind].force*(m.blocked ? .2 : 1),m.dy)
        v.hurt=0
        sound.play(m.blocked?'blocked':'hurt',false,m.kind)
        break
      case 'clash':
        guard(false)
        v.remoteGuard = false
        state.picker = false
        state.frozen = true
        state.clash = v.clash = {score:0,position:0,pulse:1,next:null}
        v.held = false
        v.balls.length = 0
        v.local ??= {kind:state.selected,side:1,age:1}
        v.remote ??= {kind:'kame',side:1,age:1}
        v.local.firing = v.remote.firing = true
        sound.play('clash')
        refresh()
        break
      case 'score':
        if (state.clash) {
          const c=state.clash
          c.impulse=Math.sign(m.score-c.score)
          c.score=m.score
          c.pulse=1
          refresh()
        }
        break
      case 'result': {
        const won = m.winner === self.slot, tie = m.winner == null
        const end = state.clash?.point
        if (end) energy.burst(end,0xffe158,'ko')
        if (!won && v.other) {
          const d = ray(v.other)
          movement.shove(d.dx,d.dz,tie?2:7,d.dy+.14)
          v.hurt=0
        }
        sound.play('result')
        toast(tie?'Beam clash · Draw':won?'You won the beam struggle!':'Beam struggle lost')
        stopClash()
        break
      }
    }
  }
  function impact(kind,point,remote,level=1) {
    energy.burst(point,colors[kind],kind,level)
    const blocked=remote?v.guard:v.remoteGuard
    sound.play(kind==='punch'?(blocked?'blocked':'hit'):'explosion',remote,kind,level,point)
  }
  function hit(kind,p,point) {
    v.landed=0
    if (kind==='punch') impact(kind,point,false)
    send({type:'hit',kind,dx:p.dx,dy:p.dy,dz:p.dz})
  }
  function tickAction(a,p,target,remote,dt) {
    if (!a || !p) return null
    const path=ray(a.launch ?? p)
    a.age+=dt
    if (a.kind==='punch') {
      if (!remote && a.age>=.115 && !a.checked) {
        a.checked=true
        const r=trace(path,1.95,target,.56,obstacles)
        if (r.hit) hit('punch',path,r.point)
      }
      return a.age>=.36?null:a
    }
    if (a.kind==='ki') return a.age>=.285?null:a
    if (!a.firing) {
      a.started ??= performance.now() - a.age*1000
      const seconds = ((a.release ?? performance.now()) - a.started)/1000
      a.level = chargeLevel(seconds)
      const available=state.health.ki[remote ? 1-self.slot : self.slot]
      while (a.level>1 && kiCost(a.kind,a.level)>available) a.level--
      a.charge = Math.min(1,seconds/4.5)
      a.charge = Math.min(a.charge,(a.level-1)/9+.1)
      if (remote || (v.held && a.release == null)) return a
      a.firing = true
      a.fireAge = 0
      spend(a.kind,a.level)
      a.launch ??= pose(p)
      send({type:'fire',level:a.level,pose:a.launch})
      sound.play('fire',false,a.kind,a.level)
    }
    a.fireAge = (a.fireAge || 0) + dt
    const level = a.level || 1
    const radius = level === 10 ? 3 : .45 + (level-1)*.13
    const duration = level === 10 ? 2.85 : .53 + level*.14
    // Advance on the frozen launch ray even when the caster looks away.
    const speed = profiles[a.kind].speed
    const travel = Math.min(dt,Math.max(0,a.fireAge-.1))
    const reach = Math.min(48,(a.reach || 0)+travel*speed)
    const r=trace(path,reach,target,radius,obstacles)
    a.end=r.point
    a.reach=Math.hypot(a.end.x-path.x,a.end.y-path.y,a.end.z-path.z)
    if (reach >= 48) a.contact ??= a.fireAge
    if (reach > 0 && (r.hit || r.blocked)) {
      a.contact ??= a.fireAge
      if (!remote && r.hit && a.fireAge >= a.next) {
        hit(a.kind,path,r.point)
        a.next=a.fireAge+.26
      }
      if (a.fireAge >= (a.burstAt || 0) || a.lastHit !== !!r.hit) {
        impact(a.kind,r.point,remote,level)
        a.burstAt = a.fireAge+.5
        a.lastHit = !!r.hit
      }
    }
    // Only use the longer ray to decide whether to keep casting. Damage
    // still requires the moving front to reach the fighter.
    if (!remote) {
      const onCourse=r.hit || (target && !r.blocked && trace(path,48,target,radius,obstacles).hit)
      if (onCourse) a.offTarget=0
      else a.offTarget=(a.offTarget||0)+dt
    }
    const missed=!remote && (r.blocked || reach>=48 || (a.fireAge>=.42 && a.offTarget>=.14))
    if (missed || a.fireAge > 8.5 || (!remote && a.contact != null && a.fireAge-a.contact > duration)) {
      if (!remote) {send({type:'stop'}); v.cooldown=missed?.08:.24}
      return null
    }
    return a
  }
  function update(dt) {
    channel.sync(net,state,receive)
    if (!state.inRoom) {
      guard(false)
      v.remoteGuard = false
      if (v.room) {
        stopClash()
        health([100,100],[0,0])
        v.room = v.peer = v.other = null
        v.balls.length = v.queued = 0
        v.hurt=v.landed=Infinity
      }
      return v
    }
    v.room=net.code
    regenerate()
    v.other=net.other && channel.peer && v.peer ? {...net.other,...v.peer} : net.other
    if (state.world==='night'||state.world==='kart'||state.world==='haven') return v
    if (state.health.hp[1-self.slot] === 0) v.other = null
    v.hurt+=dt
    v.landed+=dt
    if (state.clash) {
      if (!v.other) {stopClash();return v}
      const c=state.clash
      c.pulse=Math.max(0,(c.pulse||0)-dt*4.8)
      const pressure=c.score+(c.impulse||0)*c.pulse*1.6
      c.position=(c.position||0)+(pressure-(c.position||0))*(1-Math.exp(-dt*17))
      const sway=.022*Math.sin(Date.now()*.008)
      const k=.5+(self.slot===0?1:-1)*Math.max(-.44,Math.min(.44,c.position*.037+sway))
      const source=v.local.launch ?? self, other=v.remote.launch ?? v.other
      const point={x:source.x+(other.x-source.x)*k,y:source.y+1.53+(other.y-source.y)*k,z:source.z+(other.z-source.z)*k}
      state.clash.point=v.local.end=v.remote.end=point
      return v
    }
    v.cooldown-=dt
    v.local=tickAction(v.local,self,v.other,false,dt)
    if (v.wantGuard || v.guard) guard(v.wantGuard)
    v.remote=tickAction(v.remote,v.other,self,true,dt)
    if (!state.dead && !v.local && v.cooldown<=0 && (v.held || v.queued>0) && !state.picker && !state.paused) {
      const kind=state.selected || 'punch'
      if (state.health.ki[self.slot]<kiCost(kind)) empty()
      else {
        if (kind==='ki') spend(kind)
        const side=v.side=-v.side
        v.local=begin(kind,side,self,false)
        send({type:'attack',kind,side,pose:pose(self)})
      }
      v.queued=0
    }
    v.queued=Math.max(0,v.queued-dt)
    for (let i=v.balls.length-1;i>=0;i--) {
      const ball=v.balls[i]
      ball.age+=dt
      if (ball.age<=.08) continue
      const r=trace(ball,Math.min(dt,ball.age-.08)*profiles.ki.speed,ball.remote?self:v.other,.47,obstacles)
      Object.assign(ball,r.point)
      if (r.hit || r.blocked || ball.age>2.65) {
        if (r.hit && !ball.remote) hit('ki',ball,r.point)
        if (r.hit || r.blocked) impact('ki',r.point,ball.remote)
        v.balls.splice(i,1)
      }
    }
    return v
  }
  let showing = false
  function frame(dt) {
    const view = update(dt)
    const charging = state.inRoom && beam(view.local?.kind) && !view.local.firing
    if (charging || showing) document.dispatchEvent(new Event('chargeui'))
    showing = charging
    return view
  }
  return {attack,guard,cancel,mash,update:frame}
}
