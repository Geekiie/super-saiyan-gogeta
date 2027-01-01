// All effects are clips from audio/arena.json. The charge, release and
// sustained sections of each weapon come from the same source recording.
const beams=['kame','galick','masenko']
const vary=(amount=.065)=>1+(Math.random()*2-1)*amount
const clamp=x=>Math.max(0,Math.min(1,x))

export function createSound(state,sfx) {
  const bank=sfx.bank('arena')
  const tracks=[{},{}]
  let locked=false,sea=1,birds=4
  function position(p) {
    if(!p || p===state.self)return {pan:0,gain:1}
    const self=state.self,x=p.x-self.x,z=p.z-self.z
    const d=Math.hypot(x,z,p.y-self.y)
    return {pan:.88*(x*Math.cos(self.yaw)-z*Math.sin(self.yaw))/Math.max(1,d),gain:.83/(1+d*.068)}
  }
  function play(kind,remote=false,move,level=1,point) {
    if(state.world!=='arena' || !state.inRoom)return
    const {gain,pan}=position(point || (remote?state.battle.other:null))
    const strength=clamp((level-1)/9)
    const cue=(name,v,rate=1,delay=0)=>bank.play(name,{gain:v*gain,pan,rate,delay})
    switch(kind) {
      case 'punch':cue('swish'+Math.floor(Math.random()*3),.46,vary(.15)*.8);break
      case 'hit':case 'hurt':
        cue('hit'+Math.floor(Math.random()*3),kind==='hit'?.79:.64,vary(.105))
        if(!move || move==='punch')cue('bass',.32,1.55)
        break
      case 'blocked':cue('block',.63,.75*vary());cue('guard',.55,1.12);break
      case 'ki':cue('ki',.61,vary(.12));break
      case 'charge':cue(move+'Rise',.44,.82);break
      case 'fire':
        cue(move+'Fire',.65+.16*strength,1.04-.18*strength)
        cue('bass',.32+strength*.26,1.23-strength*.45)
        if(level>=8)cue('rush',.36,.78)
        break
      case 'explosion':
        if(move==='ki')cue('burst',.53,1.38*vary())
        else {
          cue(move==='galick'?'crack':move==='masenko'?'flash':'slam',.52+.23*strength,vary()*(1.1-.34*strength))
          if(level>=7)cue('boom',.32,.97)
        }
        break
      case 'clash':cue('surge',.54);cue('arc',.62,.8);break
      case 'mash':cue('pulse',.21,1.3+Math.random()*.45);break
      case 'result':cue('boom',.64);cue('crack',.43,.85,.13);break
      case 'empty':cue('low',.28,.76);break
      case 'down':cue('vanish',.65,.88);break
      case 'revive':cue('revive',.55,1.09);break
    }
  }
  function step(slot,p,action,guard,clash,dt) {
    const track=tracks[slot]
    const {gain,pan}=position(p)
    const active=p && beams.includes(action?.kind)
    const flight='flight'+slot,beam='beam'+slot
    if(active) {
      const charge=clamp(action.charge??0)
      const shot=action.firing
      const rate=[1,.74,1.24][beams.indexOf(action.kind)]
      if(!shot && action.level>track.level && [4,7,10].includes(action.level))
        bank.play(action.level===10?'surge':'pulse',{gain:gain*.31,rate:.92+charge*.65,pan})
      bank.loop(beam,shot?action.kind+'Loop':'aura',{
        gain:gain*(shot?(clash?.29:.38)+.12*charge:.16+.28*charge),
        rate:shot?1-.17*charge:rate*(.81+charge*1.06),pan,fade:shot?.12:.18
      })
    } else bank.stop(beam)
    track.level=active?action.level:0
    if(!p) {
      bank.stop(flight)
      track.present=false
      return
    }
    const cue=(name,volume,rate=1)=>bank.play(name,{gain:gain*volume,rate,pan})
    const speed=p.speed||0
    if(track.present && dt>0) {
      if(guard && !track.guard)cue('guard',.38,.8)
      if(p.flying && !track.flying)cue('rush',.33,1.37)
      if(!p.flying && !p.grounded && track.grounded)cue('jump',.42,.53)
      if(p.grounded && !track.grounded) {
        cue('step3',.41,.79)
        cue('bass',.29,1.66)
        track.stride=0
      }
      const distance=Math.hypot(p.x-track.x,p.z-track.z)
      if(p.grounded && speed>.35 && distance<1.65) {
        track.stride+=distance
        if(track.stride>1.38+.057*speed) {
          track.stride=0
          track.foot=(track.foot+1)%4
          cue('step'+track.foot,speed>6?.24:.15,.91*vary())
        }
      } else if(!p.grounded || speed<.2)track.stride=0
    } else {track.foot=slot;track.stride=0}
    if(p.flying) {
      const v=clamp(Math.hypot(speed,p.vy||0)/15)
      bank.loop(flight,'wind',{gain:gain*(.055+.32*v),rate:.77+v*.73,pan,fade:.2})
    } else bank.stop(flight,.18)
    Object.assign(track,{x:p.x,z:p.z,guard,grounded:p.grounded,flying:p.flying,present:true})
  }
  function update(view,dt=0) {
    const active=state.inRoom && state.world==='arena' && !document.hidden
    const self=active && !state.dead?state.self:null
    // The waterfront is easier to hear toward the edges of the courtyard.
    if(self && !view.clash && !view.local && !view.remote) {
      const edge=clamp(Math.hypot(self.x,self.z)/18)
      sea-=dt
      birds-=dt
      if(sea<=0) {
        bank.play(Math.random()<.5?'surf1':'surf2',{gain:.043+.087*edge,rate:.84*vary(),pan:Math.sin(self.yaw)*.56})
        sea=4.1+Math.random()*3
      }
      if(birds<=0) {
        bank.play('birds',{gain:.046,rate:vary(.14),pan:Math.random()*1.6-.8})
        birds=18+Math.random()*24
      }
    }
    step(0,self,view.local,view.guard,view.clash,dt)
    step(1,active?view.other:null,view.remote,view.remoteGuard,view.clash,dt)
    if(active && view.clash) {
      const pos=view.clash.position||0
      bank.loop('clash','wind',{gain:.28,rate:.83+Math.abs(pos)*.025,pan:0})
    } else bank.stop('clash')
    if(self && state.targetLock && !locked)bank.play('lock',{gain:.52,rate:1.35})
    locked=!!state.targetLock
  }
  return {play,enable:bank.enable,update,dispose:bank.dispose}
}
