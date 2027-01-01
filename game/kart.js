const laps=3
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
const fraction=x=>x-Math.floor(x)
function grid(slot) {
  return {dist:0,side:slot?2:-2,speed:0,angle:0,steer:0,drift:false,boost:false,
    slip:0,nitro:1,turbo:0,charge:0,hit:0,pad:-1,lapTime:0,best:null,air:0,vy:0,jumpWait:0}
}

// Arc length keeps both the lap clock and steering independent of spline spacing.
function circuit(curve,sample) {
  const length=curve.getLength()
  const n=Math.ceil(length*2)
  const path=Array.from({length:n},(_,i)=>{
    const dist=i*length/n,p=sample(dist),right=sample(dist,1)
    return {...p,dx:right.x-p.x,dy:right.y-p.y,dz:right.z-p.z}
  })
  function at(dist,side=0) {
    const u=fraction(dist/length)*n,i=Math.floor(u),k=u-i
    const a=path[i],b=path[(i+1)%n]
    const yaw=a.yaw+wrap(b.yaw-a.yaw)*k
    return {x:a.x+(b.x-a.x)*k+side*(a.dx+(b.dx-a.dx)*k),
      y:a.y+(b.y-a.y)*k+side*(a.dy+(b.dy-a.dy)*k),
      z:a.z+(b.z-a.z)*k+side*(a.dz+(b.dz-a.dz)*k),
      yaw,pitch:a.pitch+(b.pitch-a.pitch)*k,roll:a.roll+(b.roll-a.roll)*k}
  }
  // Reserve is the steering left after holding the curve. The long sweeps
  // sit near .014 rad/m, while the hairpins reach .03–.04 rad/m.
  function handling(bend,speed,slide,ahead=bend) {
    const load=bend*speed
    const grip=clamp((speed-25)/38,0,1)
    const normal=.246-.046*grip
    const tight=clamp((Math.abs(ahead)-.014)/.016,0,1)
    const reserve=Math.max(normal-11*Math.abs(bend),.070+.120*tight*tight*(3-2*tight))
    const driftWash=clamp(load*.146,-.21,.21)
    const driftSteer=Math.abs(driftWash)+reserve*Math.min(1,49/Math.max(1,speed))
    const steering=normal+(driftSteer-normal)*slide
    const wash=clamp(load*.226,-.32,.32)*(1-slide)+driftWash*slide
    return {steering,wash}
  }
  return {length,at,handling}
}

function drive(car,keys,track,pads,racers,dt,time) {
  const {length,at}=track
  if(car.stun>0)keys={throttle:0,steer:0,brake:0}
  const nearby=racers.filter(other=>other!==car&&Math.abs(other.dist-car.dist)<18)
  const steps=Math.ceil(dt*120)
  const h=dt/steps
  for(let i=0;i<steps;i++){
    const k=car, old=k.dist
    k.jumpWait=Math.max(0,k.jumpWait-h)
    if(k.air || k.vy) {
      k.air=Math.max(0,k.air+h*(k.vy-12*h))
      k.vy=k.air>0?k.vy-24*h:0
    }
    const startYaw=at(old-2).yaw
    const bend=wrap(startYaw-at(old+4).yaw)/6
    const turn=keys.steer
    k.steer+=(turn-k.steer)*(1-Math.exp(-h*(turn*k.steer<=0?32:20)))
    const sliding=!!keys.drift && k.speed>13 && Math.abs(k.steer)>.15
    k.slide??=0
    k.slide+=(Number(sliding)-k.slide)*(1-Math.exp(-h*(sliding?15:20)))
    // Changing steering direction crosses the dead zone even on a continuous drift.
    // Only cash in the charge on an actual release, once per button press.
    if(!keys.drift || k.speed<=13) {
      if(keys.drift===false && k.speed>13 && k.charge>.32) k.turbo=Math.max(k.turbo,.35+k.charge*.6)
      k.charge=0
    } else if(sliding) k.charge=Math.min(1,k.charge+h*1.45)
    else k.charge=Math.max(0,k.charge-h*.7)
    k.drift=sliding
    k.hit=Math.max(0,k.hit-h)
    k.turbo=Math.max(0,k.turbo-h)
    const burning=keys.nitro && k.nitro>0 && keys.throttle>0
    k.boost=burning || k.turbo>0
    const drafting=nearby.some(rival=>rival.dist>old+2 && rival.dist<old+13 && Math.abs(k.side-rival.side)<2)
    k.nitro=clamp(k.nitro+h*(burning?-.34:keys.nitro?0:sliding?.32:drafting?.23:.065),0,1)
    const top=(k.boost?72:drafting?55:49)*(keys.pace??1)
    const motor=(k.boost?36:25-11*Math.min(1,k.speed/top))*keys.throttle
    const accel=(k.speed>top?-24+10*k.slide:motor)-(keys.throttle?0:8)-keys.brake*37
    k.speed=clamp(k.speed+accel*h,0,Math.max(top,k.speed))
    // Track-relative heading and rear slip. Running straight through a bend
    // washes out toward its outside, while a drift lets the nose rotate faster.
    const speed=k.speed
    // Preview the next tenth of a second for steering only. The actual
    // curve still determines tyre load and distance travelled.
    const lead=.1*speed
    const ahead=sliding?wrap(startYaw-at(old+4+lead).yaw)/(6+lead):bend
    const {steering,wash}=track.handling(bend,speed,k.slide,ahead)
    const desired=k.steer*steering*Math.min(1,speed/7)-wash
    // Catch the rear on release or reversal before feeding in opposite lock.
    const catching=turn*k.slip<=0 || desired*k.slip<0 || (!keys.drift && k.slide>.05)
    const limit=.44+(.25*Math.min(1,49/Math.max(1,speed))-.44)*k.slide
    k.angle+=(clamp(desired,-limit,limit)-k.angle)*(1-Math.exp(-h*(catching?32:16)))
    k.slip+=(k.angle-k.slip)*(1-Math.exp(-h*(catching?39:29-10*k.slide)))
    k.side+=Math.sin(k.slip)*speed*h
    for(const rival of nearby) if(Math.abs(k.air-rival.air)<1.25 && Math.abs(rival.dist-old)<2.25 && Math.abs(k.side-rival.side)<1.85) {
      const dir=k.side<rival.side?-1:1
      k.side+=dir*h*4.5
      if(old<rival.dist) k.speed=Math.min(k.speed,rival.speed+1)
    }
    if(Math.abs(k.side)>8.05) {
      const sign=Math.sign(k.side)
      k.side=sign*8.03
      if(!k.hit) {
        k.speed*=.64
        k.hit=.36
        k.turbo=0
        k.charge=0
      }
      k.angle=k.slip=-sign*.14
    }
    k.dist=Math.min(length*laps,old+speed*Math.cos(k.slip)*h/clamp(1-bend*k.side,.82,1.18))
    const along=k.dist%length
    for(const pad of pads) {
      const line=pad.at*length
      const id=Math.floor(k.dist/length)+pad.at
      if(k.air<.18 && k.pad!==id && Math.abs(along-line)<=pad.depth && Math.abs(k.side-pad.side)<=pad.half) {
        k.pad=id
        k.turbo=1.32
      }
    }
    // Compare metres directly. Dividing the finish distance by the lap
    // length can round the third crossing down to 2.9999999999999996.
    const line=(Math.floor(old/length)+1)*length
    if(line>0 && old<line && k.dist>=line) {
      const crossing=time-h*(steps-i-1)-h*(k.dist-line)/(k.dist-old)
      const split=crossing-k.lapTime
      k.best=Math.min(k.best??Infinity,split)
      k.lapTime=crossing
    }
  }
}

export function createRace(ctx) {
  const {THREE:T,modules,state,renderer,net}=ctx
  const slot=state.self.slot,channel=state.channel
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(66,innerWidth/innerHeight,.1,1600)
  const map=modules['kartTrack.js'].createKartTrack(T,scene)
  const landmarks=modules['kartLandmarks.js'].createLandmarks(T,scene,map.curve,map.sample)
  const track=circuit(map.curve,map.sample)
  const cars=[0,1,2,3,4,5].map(i=>modules['kartModel.js'].createKart(T,scene,i))
  const hud=modules['kartHud.js'].createKartHud(state,map.curve)
  const audio=modules['kartAudio.js'].createKartAudio(state)
  const r=state.race??={start:0,me:grid(slot),peer:grid(1-slot),time:0}
  // Preserve lap fractions and deployed items across live changes of course.
  const scale=track.length/(r.length??954.4556822684394)
  for(const k of [r.me,r.peer,...(r.pack?.bots||[])]) {
    k.air??=0
    k.vy??=0
    k.jumpWait??=0
    k.dist*=scale
  }
  if(scale!==1) {
    for(const item of [...(r.pack?.mines||[]),...(r.pack?.pulses||[])])item.dist*=scale
    state.kartPacket=state.kartExtras=null
  }
  r.length=track.length
  const pack=modules['kartPack.js'].createPack(ctx,scene,track,map.pads,r,grid,drive)
  const events=new AbortController(), opts={signal:events.signal}
  const keys=new Set()
  const playing=()=>state.inRoom && !state.paused && !state.settingsOpen && (state.locked || state.gamepad)
  let lastSent=-Infinity,requested=-Infinity,seen,viewYaw,viewPitch,viewRoll
  const chase=new T.Vector3(),aim=new T.Vector3(),roadFrame=new T.Euler()
  function ready(){
    if(performance.now()-requested<500) return
    if(channel.send({type:'kartReady'})) requested=performance.now()
  }
  state.kartInput=action=>{
    if (!playing()) return
    audio.enable()
    if (action==='use') pack.use()
    if (action==='back') pack.use(true)
    if (action==='jump' && r.start && r.winner==null && r.time>0 && !r.finishSent &&
        !r.me.jumpWait && !r.me.air && !r.me.stun) {
      r.me.vy=8.4
      r.me.jumpWait=.94
    }
    if (action==='rematch' && r.winner!=null) ready()
    if (action==='reset' && r.start && r.winner==null && r.time>0) {
      Object.assign(r.me,{side:0,angle:0,slip:0,slide:0,speed:0,charge:0,turbo:0,boost:false,drift:false,air:0,vy:0,jumpWait:0})
      viewYaw=undefined
    }
  }
  window.addEventListener('keydown',e=>{
    if(!playing() || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
    audio.enable()
    keys.add(e.code)
    if(e.code==='KeyE') state.kartInput('use')
    if(e.code==='KeyF') state.kartInput('back')
    if(e.code==='KeyQ') state.kartInput('jump')
    if(e.code==='KeyR') state.kartInput('reset')
    if(e.code==='Enter') state.kartInput('rematch')
    if(e.code==='Space' || e.code.startsWith('Arrow')) e.preventDefault()
  },opts)
  window.addEventListener('keyup',e=>keys.delete(e.code),opts)
  window.addEventListener('blur',()=>keys.clear(),opts)
  window.addEventListener('pointerdown',audio.enable,opts)
  document.addEventListener('pointerlockchange',()=>keys.clear(),opts)
  audio.enable()
  const held=(...codes)=>Number(codes.some(code=>keys.has(code)))
  function input(){
    if(!playing()) {keys.clear();return {steer:0,throttle:0,brake:0}}
    const pad=state.pad
    return state.gamepad ? {steer:pad.right,throttle:pad.throttle,brake:pad.brake,drift:pad.drift,nitro:pad.nitro} :
      {throttle:held('KeyW','ArrowUp'),brake:held('KeyS','ArrowDown'),
       steer:held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),drift:!!held('Space'),nitro:!!held('ShiftLeft','ShiftRight')}
  }
  function place(i,k,dt,t) {
    const pos=track.at(k.dist,k.side)
    const car=cars[i]
    car.root.position.set(pos.x,pos.y+k.air,pos.z)
    car.root.rotation.set(pos.pitch,pos.yaw,pos.roll,'YXZ')
    const slide=k.slide??Number(k.drift)
    car.root.rotateY(-k.angle-k.steer*slide*.22+(k.stun?Math.PI*2*k.stun/.61:0))
    if(k.air>0)car.root.rotateX(k.vy*.024*Math.min(1,k.air*3))
    car.update(dt,t,k.speed,k.steer,k.drift,k.boost)
    return pos
  }
  function frame(dt,t) {
    const now=performance.now(), packet=state.racePacket
    if(packet && seen!==packet) {
      seen=packet
      if(packet.start!==r.start || (!packet.start && r.winner!=null)) {
        Object.assign(r,{start:packet.start,me:grid(slot),peer:grid(1-slot),time:0,
          go:packet.received+packet.start-packet.now,finishSent:false})
        viewYaw=undefined
      }
      r.ready=packet.ready[slot]
      r.winner=packet.winner
    }
    const k=r.me,peer=channel.peer?r.peer:null,control=input()
    const countdown=r.start?(r.go-now)/1000:null
    const running=r.start && countdown<=0 && r.winner==null
    if(!r.start && !r.ready && control.throttle>.1) ready()
    const data=state.kartPacket
    if(peer && data && data.start===r.start && r.start) {
      const ahead=data.speed*clamp((now-data.received)/1000+.035,0,.15)
      const aim=Math.min(track.length*laps,data.dist+ahead)
      const blend=Math.abs(peer.dist-aim)>7?1:1-Math.exp(-dt*18)
      peer.dist=Math.max(peer.dist,peer.dist+(aim-peer.dist)*blend)
      for(const prop of ['side','angle','steer','speed'])peer[prop]+=(data[prop]-peer[prop])*blend
      peer.air+=((data.air||0)-peer.air)*blend
      peer.drift=data.drift
      peer.boost=data.boost
    }
    if(running && !r.finishSent) r.time=-countdown
    const {bots,all,notice}=pack.update(dt,t,running && !r.finishSent,peer)
    if(running && !r.finishSent) {
      drive(k,control,track,map.pads,all,dt,r.time)
      if(peer && now-lastSent>=50) {
        const {dist,side,speed,angle,steer,drift,boost,air}=k
        channel.send({type:'kart',data:{start:r.start,dist,side,speed,angle,steer,drift,boost,air}})
        lastSent=now
      }
      if(k.dist>=track.length*laps) r.finishSent=channel.send({type:'kartFinish',start:r.start})
    }
    const finished=r.winner!=null
    const pos=place(slot,k,dt,t)
    cars[1-slot].root.visible=!!peer
    if(peer)place(1-slot,peer,dt,t)
    for(const bot of bots) place(bot.slot,bot,dt,t)
    // Look into the next bend and over the crest, while keeping most of the
    // banking on the car. Absorb short jumps without dragging the horizon up.
    const ahead=track.at(k.dist+7+k.speed*.13,k.side)
    const heading=pos.yaw+wrap(ahead.yaw-pos.yaw)*.24-k.angle*.42
    const pitch=pos.pitch*.72+ahead.pitch*.28
    const roll=pos.roll*.44
    const reset=viewYaw==null
    viewYaw=reset?heading:viewYaw+wrap(heading-viewYaw)*(1-Math.exp(-dt*20))
    viewPitch=reset?pitch:viewPitch+(pitch-viewPitch)*(1-Math.exp(-dt*17))
    viewRoll=reset?roll:viewRoll+(roll-viewRoll)*(1-Math.exp(-dt*8))
    roadFrame.set(viewPitch,viewYaw,viewRoll,'YXZ')
    const rear=5.5+k.speed*.012
    chase.set(pos.x,pos.y+k.air*.46,pos.z)
    camera.position.set(0,2.85+k.speed*.006,rear).applyEuler(roadFrame).add(chase)
    aim.set(0,.94,-6).applyEuler(roadFrame).add(chase)
    camera.up.set(0,1,0).applyEuler(roadFrame)
    camera.lookAt(aim)
    camera.aspect=innerWidth/innerHeight
    camera.fov+=(62+.17*k.speed+(k.boost?5:0)-camera.fov)*(1-Math.exp(-dt*5))
    camera.updateProjectionMatrix()
    map.update(dt,t)
    landmarks.update(dt,t)
    const progress=dist=>dist>=track.length*laps?1:fraction(dist/track.length)
    hud.update({lap:Math.min(laps,Math.floor(k.dist/track.length)+1),laps,time:r.time,
      rank:finished && r.winner===slot?1:1+all.filter(o=>o!==k && (o.dist>k.dist || o.slot===r.winner)).length,racers:all.length,
      bots:bots.map(b=>({slot:b.slot,progress:progress(b.dist)})),item:k.item,shield:k.shield,notice,
      speed:k.speed*3.6,boost:k.boost,drift:k.drift,nitro:k.nitro,progress:progress(k.dist),
      peerProgress:peer?progress(peer.dist):null,countdown,finished,winner:r.winner,best:k.best,
      waiting:!r.start,ready:!!r.ready})
    audio.update(dt,{speed:k.speed,throttle:control.throttle,boost:k.boost,drift:k.drift,hit:k.hit>0,countdown,finished})
    renderer.render(scene,camera)
  }
  function dispose(){
    events.abort()
    hud.dispose()
    audio.dispose()
    const resources=new Set()
    scene.traverse(obj=>{
      if(obj.isInstancedMesh)resources.add(obj)
      if(obj.shadow)resources.add(obj.shadow)
      if(obj.geometry)resources.add(obj.geometry)
      for(const mat of [obj.material].flat()) if(mat){
        resources.add(mat)
        for(const v of Object.values(mat))if(v?.isTexture)resources.add(v)
      }
    })
    for(const obj of resources)obj.dispose()
    scene.clear()
  }
  return {frame,dispose}
}
