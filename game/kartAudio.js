// Each voice follows the car's slot, including the four computer drivers.
// Compare acknowledged inventory changes so a guest hears each launch once.
export function createKartAudio(state,sfx) {
  const bank=sfx.bank('kart')
  const last=new Map(), playing=new Set()
  const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x))
  const sound=(name,gain,rate=1,pan=0,delay=0)=>bank.play(name,{gain,rate,pan,delay})
  const itemGain={shell:.53,mine:.54,shield:.29,pulse:.59}
  let start,beat,ended,gear=0,lap=0,incoming=false,impactCooldown=0
  function loop(key,name,gain,rate,pan=0,fade=.075) {
    if(gain>.002) {
      bank.loop(key,name,{gain,rate,pan,fade})
      playing.add(key)
    } else if(playing.delete(key))bank.stop(key,fade)
  }
  function update(dt,r,control,countdown,all) {
    const me=r.me,finished=r.winner!=null
    const step=countdown==null?null:Math.max(0,Math.ceil(countdown))
    const live=!state.paused&&!state.settingsOpen&&!document.hidden
    const running=step===0&&!finished
    const crossed=Math.floor(me.dist/r.length)
    if(start!==r.start) {
      start=r.start
      gear=impactCooldown=0
      lap=crossed
      beat=null
      ended=finished
      incoming=false
      last.clear()
    }
    if(live) {
      if(step!==null && step<=3 && step!==beat && countdown>-.38 && !finished)
        sound(step?'count'+step:'go',step===3?.58:.69)
      if(finished && !ended) {
        sound('crowd',.62)
        if(r.winner===me.slot)sound('you_win',.77,1,0,.23)
        else sound('lap',.35,.77)
      } else if(running && crossed>lap && !r.finishSent) {
        sound('lap',.34,crossed===2?1.13:1)
        sound('crowd',.23,1.13)
      }
    }
    lap=crossed
    beat=step
    ended=finished
    impactCooldown=Math.max(0,impactCooldown-dt)

    // Crossfade between the small idle motor and the running exhaust.
    // Gear hysteresis keeps the pitch steady when hovering at a shift point.
    const v=running?clamp(me.speed/72):0
    const load=finished||me.stun?0:clamp(control.throttle)
    if(gear<4 && v>(gear+1)*.184)gear++
    else if(gear>0 && v<gear*.184-.044)gear--
    const throttle=clamp(5*v+.48*load)
    const rpm=.77+v*1.61-.205*gear+.27*load+(running&&me.boost?.16:0)+(me.air?.09:0)
    const volume=live?(finished?.36:1):0
    loop('idle','idle',volume*(1-throttle)*.145,1+load*.4)
    loop('motor','engine',volume*throttle*(.125+.065*load),rpm)
    loop('air','road',volume*(.084*v+.063*v*v),.71+.66*v)
    const skid=me.air?0:Math.max(me.drift?clamp(v*3):0,control.brake*clamp(v*2)*.7)
    loop('rubber','skid',volume*skid*.116,.68+.26*v,me.steer*.24,.046)

    const threats=r.pack.shells.some(s=>s.target===me.slot && Math.abs(s.dist-me.dist)<32)
    if(live && running && threats && !incoming)sound('whoosh',.43,.61)
    incoming=threats
    for(const k of all) {
      const own=k===me,prev=last.get(k.slot)
      const ahead=(k.dist-me.dist+5.5*r.length)%r.length-r.length*.5
      const across=k.side-me.side
      const range=Math.hypot(ahead,across)
      const pan=clamp(across/(4+.26*Math.abs(ahead)),-.93,.93)
      const proximity=clamp(1-range/31)**2
      const gain=own?1:.44*proximity
      const touching=!own && Math.abs(ahead)<2.32 && Math.abs(across)<1.91 && Math.abs(k.air-me.air)<1.25
      if(!own) {
        const doppler=clamp((me.speed-k.speed)*Math.sign(ahead)*.004,-.14,.14)
        const pitch=.78+k.speed*.014+doppler+.026*k.slot
        loop('driver'+k.slot,'engine',running?volume*proximity*.073:0,pitch,pan)
      }
      if(live && running && prev && gain>.009) {
        const play=(name,level,rate=1)=>sound(name,level*gain,rate,pan)
        if(k.item && k.item!==prev.item)play('pickup',.35)
        if(prev.item && prev.item!==k.item && itemGain[prev.item]) {
          play(prev.item,itemGain[prev.item])
          if(prev.item==='shell')play('whoosh',.34,1.25)
        }
        if(k.shot>prev.shot){play('hit',.5);play('land',.65,.78)}
        if(k.blocked>prev.blocked){play('block',.68);play('shield',.19,1.55)}
        if(k.boost && !prev.boost || k.truck>prev.truck || k.pad>prev.pad) {
          play('boost',.46)
          play('whoosh',.32,.66)
        }
        if(k.air>0 && !prev.air)play('jump',.27)
        if(!k.air && prev.air && (!own || k.jumpWait>0))play('land',.55)
        if(k.hit>prev.hit) {
          sound('bump',gain*.68,.82,Math.sign(k.side)*.55)
          play('land',.58,.85)
        }
        if(touching && !prev.touching && !impactCooldown && me.speed>5) {
          sound('bump',.37,1.19,pan)
          impactCooldown=.29
        }
        if(!own && ahead*prev.ahead<0 && Math.abs(k.speed-me.speed)>9)
          play('whoosh',.74,1.2)
      }
      last.set(k.slot,{item:k.item,shot:k.shot,blocked:k.blocked||0,boost:k.boost,truck:k.truck,
        pad:k.pad,air:k.air,hit:k.hit,ahead,touching})
    }
    for(const slot of last.keys())if(!all.some(k=>k.slot===slot)){
      loop('driver'+slot,'engine',0,1)
      last.delete(slot)
    }
  }
  return {enable:()=>bank.enable(),update,dispose:()=>bank.dispose()}
}
