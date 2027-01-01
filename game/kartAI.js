const {abs, min, max, sin, cos, atan2, sign} = Math
const clamp=(x,a,b)=>min(b,max(a,x))
const wrap=x=>atan2(sin(x),cos(x))
// Each driver has a preferred lane, launch reaction, cornering and boost habits.
const drivers=[
  {lane:-1.7, launch:.21, apex:3.9, burn:.52, drift:.48, skip:5},
  {lane: 2.2, launch:.37, apex:2.3, burn:.68, drift:.37, skip:3},
  {lane:-3.4, launch:.16, apex:3.1, burn:.61, drift:.56, skip:4},
  {lane: 3.6, launch:.46, apex:1.9, burn:.78, drift:.41, skip:2}
]

export function cpuControls(k,racers,boxes,pads,mines,track,time) {
  const style=drivers[k.slot-2]
  const ai=k.ai??={plan:-1,lane:k.side,slide:0,grip:0,burn:0,item:null}
  const {length,at}=track
  const finish=3*length-k.dist, speed=k.speed
  const delta=dist=>(dist-k.dist)%length
  const ahead=dist=>(delta(dist)+length)%length
  const bend=wrap(at(k.dist-2).yaw-at(k.dist+4).yaw)/6
  const curve=wrap(at(k.dist+7).yaw-at(k.dist+31).yaw)/24
  let close=0,tail=false,danger=false,leader=-Infinity
  for(const r of racers) {
    if(!r || r.slot===k.slot) continue
    if(r.slot<2) leader=max(leader,r.dist)
    const gap=r.dist-k.dist
    if(Math.hypot(gap,r.side-k.side)<16.4 && !r.shield) close++
    if(gap<0 && gap>-21 && abs(r.side-k.side)<2.7) tail=true
    if(abs(gap)<19 && r.item==='pulse') danger=true
  }
  // A comfortable lead makes the driver conservative about spending nitro.
  const leading=k.dist>leader+28
  const chasing=k.dist<leader-20
  if(time>=ai.plan || ai.plan>time+.3) {
    ai.plan=time+.1+.009*(k.slot-2)
    const horizon=clamp(speed*.81,21,50)
    let line=style.lane*.64+sin(k.dist*.026+k.slot)*.73
    line+=clamp(curve*56,-1,1)*style.apex
    let prize=null, priority=0
    function aim(p,d,value) {
      if(d>horizon || d>finish || abs(p.side-k.side)>d*.35+2) return
      const score=value-d*.06-abs(k.side-p.side)*.48
      if(score>priority) { priority=score; prize=p }
    }
    for(let i=0;i<pads.length;i++) {
      const p=pads[i]
      if((i+k.slot+Math.floor(k.dist/length))%style.skip || chasing)
        aim(p,ahead(p.at*length),k.turbo>.75?5:10)
    }
    if(!k.item) for(const p of boxes) if(!p.hidden) aim(p,ahead(p.dist),8.3)
    if(prize) line=prize.side

    // Score candidate passing lanes against where each bumper will be
    // when we get there. A clean draft is worth staying in until we close.
    let best=Infinity
    for(let lane=-6;lane<=6;lane+=.5) {
      let cost=abs(lane-line)*(prize?1.6:.72)+abs(lane-k.side)*.24+abs(lane-ai.lane)*.27
      for(const r of racers) {
        if(!r || r.slot===k.slot) continue
        const d=r.dist-k.dist
        if(d< -4 || d>23) continue
        const gap=d+(r.speed-speed)*.42
        const side=abs(lane-clamp(r.side+sin(r.slip||0)*r.speed*.14,-7,7))
        if((gap<4.6 && gap> -3) || abs(d)<3)
          cost+=max(0,2.6-side)*5
        else if(d>4 && d<15 && gap>4 && side<1.75 && !k.boost) cost-=2.7
      }
      if(!k.shield) for(const p of mines) {
        const d=ahead(p.dist)
        if(d>horizon*.8) continue
        const atMine=k.side+(lane-k.side)*clamp(d/14,.35,1)
        cost+=max(0,2.65-abs(atMine-p.side))*9
      }
      if(cost<best) {best=cost;ai.lane=lane}
    }
  }
  let mine=false
  for(const p of mines) if(ahead(p.dist)<13 && abs(p.side-k.side)<2.45) mine=true
  if(ai.item!==k.item) {ai.item=k.item;ai.got=time}
  const held=time-ai.got
  const use=!!k.item && held>.19 && (
    k.item==='shield' ? !k.shield && (danger || mine || held>4) :
    k.item==='pulse' ? close>0 :
    k.item==='mine' ? tail || held>3 :
    k.item==='turbo' && k.turbo<.1 && abs(k.side)<6.2 && speed>13
  )

  // Predict the wash from the front wheels and rear slip separately, then
  // cancel the bend term used in drive(). No direct velocity/position edits.
  const margin=abs(k.side)
  const loaded=abs(bend)*speed>.84
  if(time>ai.grip && (loaded || abs(curve)>.011 && sign(bend)===sign(curve)) &&
     speed>29 && (margin<5.5 || k.side*bend<0) && !mine && !k.stun && !k.hit &&
     (ai.lane-k.side)*sign(bend)>-1.8) {
    ai.slide=time+style.drift+.23
    ai.grip=ai.slide+.46+(k.slot-2)*.11
    ai.dir=sign(bend)
  }
  if(loaded && time<ai.slide && sign(bend)===ai.dir)ai.slide=max(ai.slide,time+.16)
  if(k.side*ai.dir>5.7 || mine || k.hit || k.stun || bend*ai.dir<-.004 ||
     (ai.lane-k.side)*ai.dir< -2.35) ai.slide=0
  const drift=time<ai.slide
  const coast=speed*(drift?k.slip*.09+k.angle*.09:k.slip*.034+k.angle*.063)
  const error=ai.lane-k.side-coast
  const slip=atan2(error,max(7,speed*(drift?.29:.22)))
  const {steering,wash}=track.handling(bend,speed,k.slide||0)
  let steer=(slip+wash)/steering
  if(drift) steer=ai.dir*max(.19,steer*ai.dir)
  if(margin>6.85) steer=-sign(k.side)

  const reserve=style.burn+(leading?.17:chasing?-.21:0)
  if(k.nitro>reserve && time>=ai.burn && speed>19 && k.turbo<=0 && !drift &&
    (abs(curve)<.011 || chasing || k.nitro>.96)) ai.burn=time+.91+max(0,.78-reserve)
  const nitro=k.nitro>.015 && (time<ai.burn || finish<83) && !drift && k.turbo<=0 && margin<6.45
  const brake=margin>6.7 && k.side*k.slip>1.15 && speed>42?.48:0
  const throttle=time<style.launch || k.stun || finish<=0 ? 0 : leading && speed>47 && !nitro && !k.turbo ? .65 : 1
  return {throttle,brake,steer:clamp(steer,-1,1),drift,nitro,use}
}
