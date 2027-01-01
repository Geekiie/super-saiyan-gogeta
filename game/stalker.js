// One host simulates the animal. Everything except the static navigation graph
// lives in the serializable mind, including the last place a sound was heard.
const { PI, sin, cos, hypot, atan2, min, max, abs } = Math
const random = (a,b) => a + Math.random()*(b-a)
const distance = (a,b) => hypot(a.x-b.x,a.z-b.z)
const bearing = (a,b) => atan2(a.x-b.x,a.z-b.z)
const wrap = a => atan2(sin(a),cos(a))
const point = a => ({x:a.x,z:a.z})
const mix = (a,b,k) => a+(b-a)*k
function smooth(t,start,end) {
  const k = min(1,max(0,(t-start)/(end-start)))
  return k*k*(3-2*k)
}

export function createStalker(boxes,options={}) {
  const {width=24,depth=24,heightAt=()=>3.15}=options
  const hx=width/2,hz=depth/2, body=.45
  const alarms=options.alarms||[null,null,null,{x:10,z:-10.4},{x:-10.5,z:7.6},{x:-9.5,z:-10.4}]
  const doors=options.doors||[[5,9,1],[9,6],[4.5,1.5],[4.5,-1.5],[1.65,-6.5,1],
    [-1.65,-6.5,1],[-4.5,-1.5],[-4.5,1.5],[-5,9,1],[-9.5,-6],[-9,6],[-3.4,6]]
    .map(([x,z,v])=>({x,z,vertical:!!v}))

  // Furniture is static. Index it once in two-metre cells and visit only
  // the bins touched by the sightline or the swept footprint.
  const nx=Math.ceil(hx), nz=Math.ceil(hz)
  const bx=x=>min(nx-1,max(0,Math.floor((x+hx)/2)))
  const bz=z=>min(nz-1,max(0,Math.floor((z+hz)/2)))
  const bins=Array.from({length:nx*nz},()=>[])
  let query=0
  // Block every navigation sweep through Security, including direct paths
  // across an open door, without blocking rescues or sight in the room.
  const inSecurity=p=>p.x>5 && p.x<12 && p.z>6 && p.z<12
  const lintels=doors.map(({x,z,vertical})=>({x,z,w:vertical?.16:2.2,d:vertical?2.2:.16,lintel:true}))
  for (const {x,z,w,d,safe,lintel} of [...boxes,...lintels,{x:8.5,z:9,w:7,d:6,safe:true}]) {
    const b={l:x-w/2,r:x+w/2,b:z-d/2,f:z+d/2,stamp:0,safe,lintel,
      high:safe || lintel || min(w,d)<.31 || max(w,d)>4.5}
    for (let j=bz(b.b);j<=bz(b.f);j++)
      for (let i=bx(b.l);i<=bx(b.r);i++) bins[j*nx+i].push(b)
  }
  function visible(a,b,r=0,ceiling=false) {
    const dx=b.x-a.x,dz=b.z-a.z,stamp=++query
    const x0=bx(min(a.x,b.x)-r),x1=bx(max(a.x,b.x)+r)
    const z0=bz(min(a.z,b.z)-r),z1=bz(max(a.z,b.z)+r)
    for (let j=z0;j<=z1;j++) for(let i=x0;i<=x1;i++) {
      const cell=bins[j*nx+i]
      for (let k=0;k<cell.length;k++) {
        const q=cell[k]
        if (q.stamp===stamp || (q.safe && !r) || (ceiling?!q.high:q.lintel)) continue
        q.stamp=stamp
        let lo=0,hi=1
        if (abs(dx)<1e-7) {
          if (a.x<q.l-r || a.x>q.r+r) continue
        } else {
          const u=(q.l-r-a.x)/dx,v=(q.r+r-a.x)/dx
          lo=max(lo,min(u,v));hi=min(hi,max(u,v))
          if (hi<lo) continue
        }
        if (abs(dz)<1e-7) {
          if (a.z<q.b-r || a.z>q.f+r) continue
        } else {
          const u=(q.b-r-a.z)/dz,v=(q.f+r-a.z)/dz
          lo=max(lo,min(u,v));hi=min(hi,max(u,v))
        }
        if (lo<=hi) return false
      }
    }
    return true
  }
  const cols=Math.ceil(width*2)+1,rows=Math.ceil(depth*2)+1,grid=[],open=[]
  const offsets=[1,cols,cols-1,cols+1]
  const inside=p=>abs(p.x)<=hx-body && abs(p.z)<=hz-body
  for (let i=0;i<cols*rows;i++) {
    const p={x:i%cols*.5-hx,z:Math.floor(i/cols)*.5-hz,edges:[],stamp:0,prev:null}
    if (!inside(p) || !visible(p,p,body)) continue
    grid[i]=p
    open.push(p)
    for (const offset of offsets) {
      const q=grid[i-offset]
      if (!q || !visible(p,q,body)) continue
      p.edges.push(q)
      q.edges.push(p)
    }
  }
  function nearest(goal,from) {
    let best,cost=Infinity
    const x=Math.round((goal.x+hx)*2),z=Math.round((goal.z+hz)*2)
    for (let j=max(0,z-4);j<=min(rows-1,z+4);j++)
      for (let i=max(0,x-4);i<=min(cols-1,x+4);i++) {
        const n=grid[j*cols+i]
        if (!n) continue
        const d=(goal.x-n.x)**2+(goal.z-n.z)**2
        if (d<cost && (!from || visible(from,n,body))) {best=n;cost=d}
      }
    return best
  }

  // Reuse the graph and queue for path searches. Only the smoothed list of
  // waypoints is retained in the transferable state.
  const queue=new Array(open.length)
  let search=0
  function route(start,goal) {
    if (inside(goal) && visible(start,goal,body)) return [point(goal)]
    const first=nearest(start,start),end=nearest(goal,goal)||nearest(goal)
    if (!first || !end) return []
    first.stamp=++search
    first.prev=null
    queue[0]=first
    for (let i=0,n=1;i<n && end.stamp!==search;i++) {
      for (const q of queue[i].edges) if (q.stamp!==search) {
        q.stamp=search
        q.prev=queue[i]
        queue[n++]=q
      }
    }
    if (end.stamp!==search) return []
    const raw=[],path=[]
    for (let n=end;n;n=n.prev) raw.push(n)
    let p=start
    for (let i=raw.length-1;i>=0;i--) {
      while (i>0 && visible(p,raw[i-1],body)) i--
      if (distance(p,raw[i])>.015) path.push(point(raw[i]))
      p=raw[i]
    }
    if (inside(goal) && visible(p,goal,body) && distance(p,goal)>.02) path.push(point(goal))
    return path
  }

  // A valid climb starts on a solid wall section with clear space to turn
  // onto the ceiling and land. Local +X faces the wall; a quarter roll
  // plants the feet there while the spider moves along it sideways.
  const climbs=[]
  for (const {x,z,w,d} of boxes) {
    const length=max(w,d),thin=min(w,d)
    if (thin>.30 || length<1.95) continue
    for (const s of [-1,1]) for (let j=0,n=Math.ceil(length/4);j<n;j++) {
      const u=w<d?s:0,v=w<d?0:s
      const along=length*((j+.5)/n-.5)
      const wall={x:x-u*thin/2+v*along,z:z-v*thin/2-u*along}
      const pos=(inset,travel)=>({x:wall.x-u*inset+v*travel,z:wall.z-v*inset-u*travel})
      const base=pos(1.15,-.65),land=pos(2.42,.68)
      if (!inside(base) || !inside(land) || !visible(base,pos(.53,-.65),body) ||
          !visible(pos(.53,-.65),pos(.53,.68),body) || !visible(pos(.53,.68),land,body)) continue
      const height=heightAt(base.x,base.z)
      if (heightAt(land.x,land.z)!==height ||
          heightAt(wall.x-u*.13,wall.z-v*.13)!==height) continue
      climbs.push({base,wall,land,u,v,height,yaw:atan2(-v,u),id:climbs.length})
    }
  }
  const cover=open.filter(p=>p.edges.length>=3 && p.edges.length<8)
  // Keep the ceiling route clear of partitions and lintels. It may cross
  // above desks but must end over a floor patch wide enough to land on.
  function overhead(c,focus) {
    const start=c.land
    let end=start,best=-Infinity
    for (const angle of [0,-.65,.65,-1.3,1.3,-1.65,1.65]) {
      const yaw=c.yaw+PI*.5+angle
      for (let d=1;d<=12;d++) {
        const q={x:start.x-d*sin(yaw),z:start.z-d*cos(yaw)}
        if (!inside(q) || heightAt(q.x,q.z)!==c.height || !visible(start,q,.6,true)) break
        if (d<2 || !visible(q,q,body)) continue
        const score=.56*d+(focus?-.93*distance(q,focus):0)-abs(angle)*.42+random(0,.55)
        if (score>best) {best=score;end=q}
      }
    }
    return end
  }
  function spawnPoint(spawn,players) {
    // Only start in the connected part of the office, never in a sealed
    // furniture pocket. Security may be absent from the active player list.
    const origin=nearest({x:0,z:0})||open[0]
    if (!origin) return null
    queue[0]=origin
    origin.stamp=++search
    let best=null,clearance=-1,cost=Infinity
    for (let i=0,n=1;i<n;i++) {
      const p=queue[i]
      for (const q of p.edges) if (q.stamp!==search) {
        q.stamp=search
        queue[n++]=q
      }
      let gap=min(15,hypot(max(0,5-p.x,p.x-12),max(0,6-p.z,p.z-12)))
      for (const a of players) gap=min(gap,distance(p,a))
      const error=(p.x-spawn.x)**2+(p.z-spawn.z)**2
      if (gap>clearance || (gap===clearance && error<cost)) {
        clearance=gap
        cost=error
        best=p
      }
    }
    return best
  }
  function update(dt,t,stage,players,m,spawn=options.spawn) {
    if (stage<2 || stage>=6) {
      if (m.mode) for (const key of Object.keys(m)) delete m[key]
      return {spider:null,caught:null,weave:null}
    }
    if (!m.cctv) {
      const start=spawnPoint(spawn||{x:20,z:-18},players)
      if (!start) return {spider:null,caught:null,weave:null}
      for (const key of Object.keys(m)) delete m[key]
      const sound=alarms?.[stage]||{x:9,z:5.25}
      const last=inSecurity(sound)?{x:9,z:5.25}:point(sound)
      Object.assign(m,{office:true,cctv:true,mode:'freeze',stage,
        ...point(start),y:0,yaw:bearing(start,last),tilt:0,attack:0,age:0,time:0,
        path:[],wait:2.4,safe:0,seenUntil:38,last,target:null,
        watched:0,dark:0,locked:0,cool:0,turn:0,speed:0,lit:0})
    }
    if (m.roll==null) Object.assign(m,{roll:0,safe:min(m.safe,7.6),webAt:10,wallAt:4,
      spun:{},quiet:0,blind:0,listen:0,rush:0,pause:0,spot:0})
    m.hides??=[]
    dt=min(.1,max(0,dt))
    m.time+=dt
    m.age+=dt
    const now=m.time, age=m.age
    let caught=null,weave=null
    function result() {
      const {x,y,z,yaw,tilt,mode,attack}=m
      const still=now<m.pause || (mode==='climb' && m.overheadWait)
      return {spider:{x,y,z,yaw,tilt,roll:m.roll,mode:still?'freeze':mode,attack},caught,weave}
    }
    function mode(name) {
      m.age=m.attack=m.locked=0
      m.mode=name
    }
    function sit(seconds=random(5.2,10.8)) {
      mode('freeze')
      m.wait=seconds
      m.path=[]
      m.speed=0
    }
    function face(yaw,rate=1.8) {
      // Keep the continuous angle across the +/-PI seam. Never snap from
      // facing one player to the other when they pass on opposite sides.
      const turn=wrap(yaw-m.yaw)
      m.yaw+=signLimit(turn*(1-Math.exp(-dt*4)),rate*dt)
    }
    function signLimit(x,limit) {return min(limit,max(-limit,x))}
    function plan(p,name='stalk') {
      const path=route(m,p)
      if (!path.length) return false
      mode(name)
      m.path=path
      m.cruise=name==='scuttle'?random(8.3,10.1):name==='retreat'?2.4:random(1.13,1.57)
      m.sincePlan=now
      return true
    }
    function walk(speed) {
      const p=m.path[0]
      if (!p) return
      const d=distance(m,p)
      if (d<.025) {m.path.shift(); return}
      const yaw=bearing(m,p)
      const fast=m.mode==='scuttle'
      face(yaw,fast?5.5:2.1)
      // Brake before turning a corner. Ease into the next segment instead
      // of oscillating between two equally good paths around a partition.
      const align=max(0,cos(wrap(yaw-m.yaw)))
      const target=min(speed*align,Math.sqrt((fast?33:4.8)*d))
      m.speed+=signLimit(target-m.speed,dt*(fast?19:target<m.speed?4.2:2.5))
      const k=min(1,m.speed*dt/d)
      m.x=mix(m.x,p.x,k)
      m.z=mix(m.z,p.z,k)
      if (k===1) m.path.shift()
    }

    if (m.mode==='lunge') {
      // Commit exactly once. The animal cannot steer after the tell.
      // Sidestepping it or ducking behind the door saves the player.
      const p=m.strike
      const push=smooth(age,.27,.57)
      m.attack=(.31*smooth(age,0,.27)+.69*push)*(1-smooth(age,.72,1.35))
      m.yaw=p.yaw
      m.x=mix(p.x,p.end.x,push)
      m.z=mix(p.z,p.end.z,push)
      if (age>=.49 && !p.checked) {
        p.checked=true
        const victim=players.find(a=>a.slot===p.slot)
        if (victim && !inSecurity(victim) && distance(m,victim)<2.12 && visible(m,victim) &&
            (distance(m,victim)<1.28 || abs(wrap(bearing(m,victim)-m.yaw))<.83)) {
          caught=p.slot
        }
        m.safe=now+(caught!=null?8:2.7)
        m.target=null
        m.seenUntil=0
      }
      if (age>1.35) {sit(2.2);m.withdraw=true}
      return result()
    }

    if (stage!==m.stage) {
      m.stage=stage
      if (alarms?.[stage]) {
        m.last=point(alarms[stage]);m.seenUntil=now+28;m.rush=now+5
        m.divertUntil=m.nearBlind=0
        m.searchAt=now+5;m.area=false
      }
    }
    let prey,best=-Infinity,watched=false,lit=false,inSight=false,volume=0
    const sections=[]
    let range=Infinity,nearby=false,spotted=false,loud=false
    for (const a of players) {
      if (inSecurity(a)) continue
      const d=distance(m,a)
      if (d<8) nearby=true
      // Keep just a coarse office sector for silent workers, even when
      // they split up. The remainder of the patrol never gets their poses.
      const area={slot:a.slot,x:Math.floor(a.x/12)*12+6,z:Math.floor(a.z/12)*12+6}
      sections.push(area)
      range=min(range,distance(m,area))
      const noise=a.noise??(a.speed<.1?0:a.crouch?.06:a.speed>3.5?1:.4)
      const ear=noise*(noise>.65?52:noise>.15?38:23),eye=a.light?19:a.crouch?4.2:10
      if (d>max(eye,ear)) continue
      const direct=visible(m,a)
      const seen=direct && d<=eye
      const heard=d<=ear*(direct?1:.8)
      if (seen) spotted=true
      if (heard && noise>.65) loud=true
      if (m.divertUntil>now && !seen && noise<=.65) continue
      if (!seen && !heard) continue
      const rel=abs(wrap(bearing(a,m)-a.yaw))
      const up=abs(atan2(m.y+.73*cos(m.roll)-(a.crouch?1.03:1.62),d)-(a.pitch||0))
      if (direct && rel<.89 && up<.85) watched=true
      if (direct && a.light && rel<.48 && up<.65 && d<11) lit=true
      const score=(seen?8:0)+(direct && d<3.9?28:0)+(a.slot===m.target?1.2:0)+noise*3-d
      if (score>best) {best=score;prey=a;inSight=seen;volume=heard?noise:0}
    }
    const d=prey?distance(m,prey):Infinity
    const alert=inSight && d<3.8 && now>=m.safe
    // Give a hidden player an opening after a fruitless search. A fresh
    // sighting or loud sound can still interrupt the trip to another room.
    if(spotted || loud) {
      if(m.divertUntil>now) {m.task=null;sit(.32)}
      m.divertUntil=0
    }
    m.nearBlind=nearby && !spotted && !loud && !(m.divertUntil>now)
      ? (m.nearBlind||0)+dt : 0
    const giveUp=m.nearBlind>=5
    if(giveUp && m.mode!=='climb') {
      const here=point(m), choices=[]
      for(const p of doors) {
        const dist=distance(here,p)
        if(dist<12 || dist>22 || !visible(p,p,body)) continue
        const clearance=min(...players.map(a=>distance(p,a)))
        if(clearance<12)continue
        choices.push({p,score:clearance-dist*.45+random(0,3)})
      }
      choices.sort((a,b)=>b.score-a.score)
      for(const {p} of choices.slice(0,6)) {
        const exit=route(here,p)
        let length=0,from=here,blocked=false
        for(const to of exit) {
          const dx=to.x-from.x,dz=to.z-from.z
          for(const a of players) {
            const k=max(0,min(1,((a.x-from.x)*dx+(a.z-from.z)*dz)/(dx*dx+dz*dz||1)))
            if(hypot(from.x+k*dx-a.x,from.z+k*dz-a.z)<2.5 && visible(from,a))blocked=true
          }
          length+=distance(from,to)
          from=to
        }
        if(blocked || length>28 || !exit.length)continue
        mode('scuttle')
        Object.assign(m,{task:'divert',path:exit,cruise:6.4,divertUntil:now+12,nearBlind:0,
          seenUntil:0,target:null,area:false,pause:0,rush:0,sincePlan:now})
        return result()
      }
      m.nearBlind=3
    }
    if(m.divertUntil>now) {
      if(m.task==='divert') {
        walk(m.cruise)
        if(!m.path.length) {
          m.task=null
          m.divertUntil=now+7
          sit(7)
        }
      }
      return result()
    }
    if (prey) {
      m.target=prey.slot
      m.last=point(prey)
      m.seenUntil=now+(volume>.65?17:10)
      m.searchAt=now+4
      m.area=false
    } else if (sections.length && now>=(m.searchAt||3) && now>=m.rush) {
      // Investigate a section of the building rather than pursuing a silent
      // player's exact location. Only fresh sight or sound pinpoints them.
      let area=sections.find(a=>a.slot===m.sectorSlot)
      if (!area || now>=m.switchAt) {
        const pool=sections.filter(a=>a.slot!==m.sectorSlot)
        area=pool.sort((a,b)=>distance(m,a)-distance(m,b))[0]||sections[0]
        m.sectorSlot=area.slot
        m.switchAt=now+random(17,24)
      }
      let door=null,cost=Infinity
      for (const p of doors) {
        if (distance(m,p)<3 || !visible(p,p,body)) continue
        const score=distance(p,area)+.14*distance(m,p)+random(0,3)
        if (score<cost) {cost=score;door=p}
      }
      for (const p of cover) {
        if (abs(p.x-area.x)>6 || abs(p.z-area.z)>6 || distance(m,p)<3) continue
        const score=distance(p,area)+.14*distance(m,p)+random(1.4,6)
        if (score<cost) {cost=score;door=p}
      }
      if (door) {m.last=point(door);m.seenUntil=now+15;m.area=true}
      m.searchAt=now+random(4.1,6.3)
    }
    m.watched=watched?m.watched+dt:max(0,m.watched-2*dt)
    m.lit=lit?m.lit+dt:max(0,m.lit-2*dt)
    m.dark=watched?0:m.dark+dt
    const memory=now<m.seenUntil && m.last
    // Register the onset of a sound or a new sighting, never every footstep.
    const sight=inSight && m.blind>.85 && now>=m.spot
    const sound=volume>.18 && (m.quiet>.7 || volume>.85 && m.lastNoise<.65) && now>=m.listen
    m.blind=inSight?0:m.blind+dt
    m.quiet=volume>.18?0:m.quiet+dt
    m.lastNoise=volume
    if (sight || sound) {
      m.pause=now+(alert?.28:sight?1.72:.77)
      m.spot=now+6
      m.listen=now+5
      if (volume>.65) m.rush=now+5
    }
    if (alert) m.pause=min(m.pause,now+.28)
    if (m.pause>now && (!alert || m.pause-now<.29)) {
      m.age=max(0,age-dt)
      return result()
    }
    if (m.mode==='climb') {
      const c=m.perch
      const a=age/(1+(c.height-3.15)*.072)
      const up=smooth(a,.66,1.55),vertical=smooth(a,1.12,2.94)
      const over=smooth(a,2.72,3.75),crawl=smooth(a,3.55,5.38)
      const inset=1.15*(1-up)+.91*over+1.51*crawl
      const along=-.65+1.33*smooth(a,.86,3.24)
      const end=m.ceilingEnd||c.land, leg=m.crawlEnd||5.38
      const progress=leg>5.38?smooth(a,5.38,leg):1
      const travel=min(progress,m.dropProgress??1)
      m.x=c.wall.x-c.u*inset+c.v*along+(end.x-c.land.x)*travel
      m.z=c.wall.z-c.v*inset-c.u*along+(end.z-c.land.z)*travel
      // Wait inverted above a threshold. If somebody passes underneath,
      // release early, but never land on a desk or inside a partition.
      const pursue=giveUp || alert || volume>.65 || (sections.length && range>18)
      if (a>=5.38 && pursue && a<m.drop && visible(m,m,body)) {
        m.drop=a
        m.dropProgress=progress
      }
      const drop=smooth(a,m.drop,m.drop+.69)
      m.overheadWait=a>=leg && a<m.drop
      m.roll=PI*.5*(up+over)*(1-drop)
      m.y=(.73*up+(c.height-1.46)*vertical+.73*over)*(1-drop)
      const turn=leg>5.38?wrap(bearing(c.land,end)-c.yaw-PI*.5):0
      if (!m.overheadWait) face(c.yaw+PI*.5*smooth(a,3.7,4.96)+turn*smooth(a,4.9,6.1),3.4)
      if (drop===1) {
        m.perch=null
        m.wallAt=now+random(4.4,8.2)
        sit(pursue?.45:2.6)
      }
      return result()
    }
    // A light can make it stop and listen. It cannot protect someone
    // standing within reach, even during a retreat or while laying silk.
    if (alert) {
      if (m.mode!=='freeze') {sit(.45);m.task=null}
      const turn=bearing(m,prey)
      face(turn,5.2)
      if (d<1.2 || abs(wrap(turn-m.yaw))<.33) m.locked+=dt
      else m.locked=0
      if (m.locked>.17) {
        const end=point(m),reach=max(0,d-1.14)
        for (let i=1;i<=16;i++) {
          const q={x:m.x-sin(m.yaw)*reach*i/16,z:m.z-cos(m.yaw)*reach*i/16}
          if (!visible(m,q,body)) break
          Object.assign(end,q)
        }
        mode('lunge')
        m.strike={...point(m),end,slot:prey.slot,yaw:m.yaw}
      }
      return result()
    }
    m.locked=0
    if (m.mode==='weave') {
      const p=m.door
      face((p.vertical?PI/2:0)+.3*sin(age*2.4))
      if (age>=2.8) {
        weave={x:p.x,z:p.z,vertical:!!p.vertical}
        m.spun[p.x+','+p.z]=now+76
        m.webAt=now+random(20,31)
        sit(2.15)
      }
      return result()
    }

    function arrive() {
      const task=m.task
      m.speed=0
      m.task=null
      if (task==='wall') {
        mode('climb')
        m.lastWall=m.perch.id
        m.ceilingEnd=overhead(m.perch,memory)
        m.crawlEnd=5.38+distance(m.perch.land,m.ceilingEnd)/1.68
        m.drop=m.crawlEnd+random(4.3,7.1)
        m.dropProgress=null
        m.overheadWait=false
      } else if (task==='door') {
        mode('weave')
      } else {
        m.hides.push(point(m))
        if (m.hides.length>6) m.hides.shift()
        sit(random(5.3,9.2))
      }
    }
    function visit() {
      let best=Infinity,place=null,task=null
      function score(p,kind,site,delay) {
        const travel=distance(m,p)
        if (travel>10 || !visible(p,p,body)) return
        const wall=kind==='wall'
        const goal=wall?site.land:p
        const cost=travel*.69+(memory?.78*distance(goal,memory):0)
          -min(5,(now-delay)*.24)+(wall?-3.2:0)+random(0,1.65)
          +(wall && m.lastWall===site.id?7:0)+(visible(m,p,body)?0:3.4)
        if (cost<best) {best=cost;place=site;task=kind}
      }
      if (now>=m.webAt) for (const p of doors)
        if (!(m.spun[p.x+','+p.z]>now)) score(p,'door',p,m.webAt)
      if (now>=m.wallAt) for (const c of climbs) score(c.base,'wall',c,m.wallAt)
      if (!place) return false
      const goal=task==='wall'?place.base:place
      if (!plan(goal,distance(m,goal)>4?'scuttle':'stalk')) return false
      let pathCost=0,from=m
      for(const to of m.path) {pathCost+=distance(from,to);from=to}
      if (distance(from,goal)>.1 || pathCost>15) return false
      m.task=task
      if (task==='wall') m.perch=place
      else m.door={...point(place),vertical:!!place.vertical}
      return true
    }
    function hide() {
      const focus=memory||doors[Math.floor(Math.random()*doors.length)]||m
      let best=-Infinity,choice=null
      for (const p of cover) {
        const travel=distance(m,p)
        if (travel<2.1 || travel>13 || m.hides.some(h=>distance(p,h)<2.7)) continue
        const range=distance(p,focus)
        if (range<2.35 || range>20) continue
        const hidden=!visible(p,focus)
        const peek=hidden && p.edges.some(n=>visible(n,focus))
        const score=(hidden?3:0)+(peek?3:0)-.32*travel-.91*abs(range-4.5)+random(0,2.4)
        if (score>best) {best=score;choice=p}
      }
      return !!choice && plan(choice,distance(choice,m)>3.5?'scuttle':'retreat')
    }
    const remote=memory && distance(memory,m)>13
    const urgent=now<m.rush || volume>.65
    if (m.mode==='freeze') {
      if (inSight && age<1.3 && !watched) face(bearing(m,prey),1.3)
      if (age<m.wait && !((urgent || remote) && age>1.24)) return result()
      if (now<m.safe && m.withdraw) {
        m.withdraw=false
        if (hide()) return result()
      }
      if (!urgent && !remote && visit()) return result()
      if (!urgent && !remote && (!inSight || m.area) && hide()) return result()
      if (memory && (d>3.9 || !inSight)) {
        if (plan(memory,urgent || distance(m,memory)>7?'scuttle':'stalk')) return result()
      }
      if (!hide()) sit()
      return result()
    }
    if (m.mode==='stalk' && !m.task && m.watched>.25 && now>m.cool) {
      walk(0)
      if (m.speed<.04 || !m.path.length) {
        sit(lit?3.1:2.2)
        m.cool=now+6
      }
      return result()
    }
    if ((!m.task || urgent || remote) && memory && now-m.sincePlan>1.4 && m.path.length &&
        distance(m.path.at(-1),memory)>5 && (urgent || inSight || remote || m.area)) {
      if (plan(memory,urgent || remote?'scuttle':'stalk')) {m.task=null;return result()}
    }
    walk(m.mode==='scuttle' && watched && !urgent?min(4.9,m.cruise):m.cruise)
    if (!m.path.length) arrive()
    else if (!m.task && !remote && !urgent && age>(m.mode==='scuttle'?4.5:10)) sit(random(4.1,7.3))
    return result()
  }
  return {update,visible}
}
