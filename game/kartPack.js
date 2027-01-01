const kinds=['turbo','pulse','shield','mine','shell']
const shellSpeed=122
// Only players get the new odds. Bots keep their original four pickups.
export function rollItem(slot,roll=Math.random()){
  if(slot>=2)return kinds[Math.floor(roll*4)]
  return roll<.4?'turbo':roll<.75?'shell':roll<.85?'shield':roll<.95?'pulse':'mine'
}
const round=n=>Math.round(n*100)/100
const names=['','', 'Pip','Vex','Sunny','Dash']
export function createPack(ctx,scene,track,pads,r,grid,drive){
  const {modules,state,THREE:T}=ctx
  const {channel}=state, slot=state.self.slot
  const {cpuControls}=modules['kartAI.js']
  const length=track.length
  const boxes=[.055,.24,.46,.56,.733,.915].flatMap((at,i)=>
    (i%2?[-4.7,0,4.7]:[-6,-2,2,6]).map(side=>({dist:at*length,side,hidden:false})))
  const items=modules['kartItems.js'].createKartItems(T,scene,track,boxes)
  let snap,last=-Infinity,request=false,notice='',until=0
  const host=()=>slot===0 || !channel.peer
  const inform=message=>{notice=message;until=performance.now()+1250}
  const gap=(a,b)=>Math.hypot((a.dist-b.dist+length*5.5)%length-length*.5,a.side-b.side)
  const init=k=>Object.assign(k,{item:null,shield:0,stun:0,shot:0,truck:0})
  function reset(){
    r.me.slot=slot
    r.peer.slot=1-slot
    init(r.me);init(r.peer)
    r.pack={start:r.start,bots:[2,3,4,5].map(id=>Object.assign(init(grid(id)),{
      slot:id,dist:Math.max(0,r.me.dist-15)-6*(1+Math.floor((id-2)/2)),side:id%2?2:-2
    })),cool:boxes.map(()=>0),mines:[],pulses:[],shells:[]}
    request=false
    until=last=-Infinity
  }
  function use(back=false){
    if(!r.start || r.winner!=null || !r.me.item) return
    if(back && r.me.item!=='shell')return
    if(host())request=back?-1:1
    else channel.send({type:'kartUse',start:r.start,back})
  }
  function affect(k){
    if(k.shield>0){
      k.shield=0
      k.blocked=(k.blocked||0)+1
      if(k===r.me)inform('Shield saved you!')
    }else if(!k.stun){
      k.shot++
      k.speed*=.43
      k.turbo=0
      k.stun=.61
      if(k===r.me)inform('Hit!')
    }
  }
  function launch(k,all,p,dir){
    // Commit to the chosen direction even when leading or running last.
    const target=all.filter(v=>v!==k && (v.dist-k.dist)*dir>=0)
      .sort((a,b)=>dir*(a.dist-b.dist))[0]
    p.shells.push({owner:k.slot,dist:k.dist+dir*1.7,side:k.side,dir,target:target?.slot??-1,life:5})
  }
  function chase(s,all,dt){
    const target=all.find(k=>k.slot===s.target)
    if((s.life-=dt)<=0)return false
    const step=shellSpeed*dt
    if(!target){s.dist+=step*s.dir;return true}
    const gap=(target.dist-s.dist)*s.dir
    s.dist+=step*s.dir
    s.side+=Math.max(-32*dt,Math.min(32*dt,target.side-s.side))
    if(gap>=-2 && gap<=step+1.5 && Math.abs(target.side-s.side)<1.7 && target.air<.8){
      affect(target)
      return false
    }
    return gap>step-1.5
  }
  function activate(k,all,p,dir=1){
    if(!k.item || k.stun) return
    const item=k.item
    k.item=null
    if(item==='turbo'){k.turbo=2.15;k.truck++}
    if(item==='shell')launch(k,all,p,dir)
    if(item==='shield')k.shield=5
    if(item==='pulse'){
      p.pulses.push({dist:k.dist,side:k.side,age:0,radius:0})
      for(const victim of all)if(victim!==k && gap(k,victim)<17)affect(victim)
    }
    if(item==='mine'){
      if(p.mines.length>=12)p.mines.shift()
      p.mines.push({dist:k.dist-3,side:k.side,owner:k.slot,life:15})
    }
    if(k===r.me)inform(item==='mine'?'Mine dropped':item==='pulse'?'Pulse fired':item==='turbo'?'Turbo!':item==='shell'?'Shell launched!':'Shield up')
  }
  const stats=k=>[k.item,round(k.shield),round(k.stun),k.shot,k.truck,k.blocked||0]
  function publish(p,now) {
    if(!channel.peer || now-last<68)return
    last=now
    const bots=p.bots.map(k=>[round(k.dist),round(k.side),round(k.speed),round(k.angle),round(k.steer),k.drift,k.boost,...stats(k)])
    const data={bots,human:[stats(r.me),stats(r.peer)],cool:p.cool.map(round),mines:p.mines,pulses:p.pulses,shells:p.shells}
    channel.send({type:'kartExtras',start:r.start,data})
  }
  function sync(k,values) {
    const [item,shield,stun,shot,truck,blocked]=values
    if(![shield,stun,shot,truck,blocked].every(Number.isFinite))return
    if(k===r.me) {
      if(shot>k.shot){k.speed*=.43;k.turbo=0;inform('Hit!')}
      if(truck>k.truck){k.turbo=2.15;inform('Turbo!')}
      if(blocked>(k.blocked||0))inform('Shield saved you!')
      if(k.item && !item && k.item!=='turbo')inform(k.item==='pulse'?'Pulse fired':k.item==='mine'?'Mine dropped':k.item==='shell'?'Shell launched!':'Shield up')
    }
    Object.assign(k,{item:kinds.includes(item)?item:null,shield,stun,shot,truck,blocked})
  }
  const validPoint=p=>Number.isFinite(p?.dist)&&Number.isFinite(p?.side)
  function receive(p,now,dt){
    const packet=state.kartExtras
    if(!packet || packet.start!==r.start)return
    const data=packet.data
    if(!Array.isArray(data?.bots)||data.bots.length!==4||!data.bots.every(a=>Array.isArray(a)&&a.length===13&&a.slice(0,5).every(Number.isFinite)))return
    if(packet!==snap){
      snap=packet
      if(Array.isArray(data.cool)&&data.cool.length===boxes.length&&data.cool.every(Number.isFinite))p.cool=data.cool
      if(Array.isArray(data.mines))p.mines=data.mines.filter(m=>validPoint(m)&&Number.isFinite(m.life)).slice(0,12)
      if(Array.isArray(data.pulses))p.pulses=data.pulses.filter(a=>validPoint(a)&&Number.isFinite(a.age)&&Number.isFinite(a.radius)).slice(0,6)
      if(Array.isArray(data.shells)) {
        // The relay sees the guest's kart a few frames behind. Preserve the
        // launch offset and never rewind a projectile on a late packet.
        const previous=p.shells
        p.shells=data.shells.filter(s=>validPoint(s)&&Math.abs(s.dir)===1&&Number.isFinite(s.life)).slice(0,8).map(s=>{
          const old=previous.find(v=>v.owner===s.owner && v.dir===s.dir && Math.abs(v.life-s.life)<.45 && v.target===s.target)
          let progress=s.dir*s.dist
          if(old)progress=Math.max(progress,old.dist*s.dir)
          if(s.owner===slot && s.dir===1)progress=Math.max(progress,r.me.dist+1.7)
          return {...s,dist:progress*s.dir}
        })
      }
      if(Array.isArray(data.human)&&Array.isArray(data.human[0])&&Array.isArray(data.human[1])){
        sync(r.me,data.human[slot]);sync(r.peer,data.human[1-slot])
      }
    }
    for(const s of p.shells)s.dist+=dt*shellSpeed*s.dir
    p.bots.forEach((k,i)=>{
      const a=data.bots[i],v=a[0]+a[2]*Math.min(.16,(now-packet.received)/1000+.036)
      const ease=Math.abs(v-k.dist)>9?1:1-Math.exp(-dt*21)
      k.dist+=(v-k.dist)*ease
      k.side+=(a[1]-k.side)*ease
      k.speed=a[2];k.angle+=(a[3]-k.angle)*ease;k.steer=a[4]
      k.drift=!!a[5];k.boost=!!a[6]
      sync(k,a.slice(7))
    })
  }
  function update(dt,t,running,peer){
    if(!r.pack || r.pack.start!==r.start || r.me.slot!==slot)reset()
    const p=r.pack,now=performance.now()
    p.shells??=[]
    const all=[r.me,...(peer?[peer]:[]),...p.bots]
    if(running && host()){
      p.cool=p.cool.map(x=>Math.max(0,x-dt))
      p.mines=p.mines.filter(m=>(m.life-=dt)>0)
      p.pulses=p.pulses.filter(a=>{a.age+=dt;a.radius=Math.min(17,32*a.age);return a.age<.55})
      for(const k of all){
        k.shield=Math.max(0,k.shield-dt)
        k.stun=Math.max(0,k.stun-dt)
        if(!k.item)for(let i=0;i<boxes.length;i++){
          if(!p.cool[i] && gap(k,boxes[i])<1.72){
            k.item=rollItem(k.slot)
            p.cool[i]=3.2
            break
          }
        }
        for(const m of p.mines)if(k.air<=.3 && m.life>0 && (m.owner!==k.slot||m.life<14) && gap(k,m)<1.7){
          affect(k);m.life=0
        }
      }
      p.shells=p.shells.filter(s=>chase(s,all,dt))
      if(request)activate(r.me,all,p,request)
      request=false
      if(peer && state.kartUse===r.start)activate(peer,all,p,state.kartBack?-1:1)
      state.kartUse=0
      for(const k of p.bots){
        const controls=cpuControls(k,all,boxes,pads,p.mines,track,r.time)
        if(controls.use)activate(k,all,p)
        drive(k,controls,track,pads,all,dt,r.time)
        if(!r.finishSent && k.dist>=3*length)r.finishSent=channel.send({type:'kartFinish',start:r.start,winner:k.slot})
      }
      publish(p,now)
    }else if(running)receive(p,now,dt)
    boxes.forEach((box,i)=>box.hidden=p.cool[i]>0)
    items.update(dt,t,all,p.mines,p.pulses,p.shells)
    return {bots:p.bots,all,notice:now<until?notice:'',winnerName:names[r.winner]}
  }
  return {update,use}
}
