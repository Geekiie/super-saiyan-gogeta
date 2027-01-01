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
  for (const {x,z,w,d,safe} of [...boxes,{x:8.5,z:9,w:7,d:6,safe:true}]) {
    const b={l:x-w/2,r:x+w/2,b:z-d/2,f:z+d/2,stamp:0,safe}
    for (let j=bz(b.b);j<=bz(b.f);j++)
      for (let i=bx(b.l);i<=bx(b.r);i++) bins[j*nx+i].push(b)
  }
  function visible(a,b,r=0) {
    const dx=b.x-a.x,dz=b.z-a.z,stamp=++query
    const x0=bx(min(a.x,b.x)-r),x1=bx(max(a.x,b.x)+r)
    const z0=bz(min(a.z,b.z)-r),z1=bz(max(a.z,b.z)+r)
    for (let j=z0;j<=z1;j++) for(let i=x0;i<=x1;i++) {
      const cell=bins[j*nx+i]
      for (let k=0;k<cell.length;k++) {
        const q=cell[k]
        if (q.stamp===stamp || (q.safe && !r)) continue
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
      climbs.push({base,wall,land,u,v,height,yaw:atan2(-v,u)})
    }
  }
  const cover=open.filter(p=>p.edges.length>=3 && p.edges.length<8)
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
    if (m.roll==null) Object.assign(m,{roll:0,safe:min(m.safe,7.6),webAt:8,wallAt:13,
      spun:{},quiet:0,blind:0,listen:0,rush:0,pause:0,spot:0})
    dt=min(.1,max(0,dt))
    m.time+=dt
    m.age+=dt
    const now=m.time, age=m.age
    let caught=null,weave=null
    function result() {
      const {x,y,z,yaw,tilt,mode,attack}=m
      return {spider:{x,y,z,yaw,tilt,roll:m.roll,mode:now<m.pause?'freeze':mode,attack},caught,weave}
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
      m.cruise=name==='scuttle'?4.35:name==='retreat'?1.75:random(1.06,1.45)
      m.sincePlan=now
      return true
    }
    function walk(speed) {
      const p=m.path[0]
      if (!p) return
      const d=distance(m,p)
      if (d<.025) {m.path.shift(); return}
      const yaw=bearing(m,p)
      face(yaw,2.1)
      // Brake before turning a corner. Ease into the next segment instead
      // of oscillating between two equally good paths around a partition.
      const align=max(0,cos(wrap(yaw-m.yaw)))
      const target=min(speed*align,Math.sqrt(3*d))
      m.speed+=signLimit(target-m.speed,dt*(target<m.speed?3.4:1.6))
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
      if (alarms?.[stage]) {m.last=point(alarms[stage]);m.seenUntil=now+28}
    }
    let prey,best=-Infinity,watched=false,lit=false,inSight=false,volume=0
    for (const a of players) {
      if (inSecurity(a)) continue
      const d=distance(m,a)
      const noise=a.noise??(a.speed<.1?0:a.crouch?.06:a.speed>3.5?1:.4)
      const ear=noise*24,eye=a.light?19:a.crouch?4.2:10
      if (d>max(eye,ear)) continue
      const direct=visible(m,a)
      const seen=direct && d<=eye
      const heard=d<=ear*(direct?1:.8)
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
    if (prey) {
      m.target=prey.slot
      m.last=point(prey)
      m.seenUntil=now+(volume>.65?17:10)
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
      m.pause=now+(alert?.28:sight?1.58:.94)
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
      const drop=smooth(a,m.drop,m.drop+.69)
      const inset=1.15*(1-up)+.91*over+1.51*crawl
      const along=-.65+1.33*smooth(a,.86,3.24)
      m.x=c.wall.x-c.u*inset+c.v*along
      m.z=c.wall.z-c.v*inset-c.u*along
      m.roll=PI*.5*(up+over)*(1-drop)
      m.y=(.73*up+(c.height-1.46)*vertical+.73*over)*(1-drop)
      face(c.yaw+PI*.5*smooth(a,3.7,4.96),3.4)
      if (alert && a>=5.38) m.drop=min(m.drop,a)
      if (drop===1) {
        m.perch=null
        sit(2.5)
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
        m.drop=random(7.8,10.8)
        m.wallAt=now+random(23,32)
      } else if (task==='door') {
        mode('weave')
      } else sit(m.mode==='scuttle'?random(5.5,8):random(3.5,6.4))
    }
    function visit() {
      let best=Infinity,place=null,task=null
      function score(p,kind,site,delay) {
        const travel=distance(m,p)
        if (travel>9 || !visible(p,p,body)) return
        const cost=travel+(memory?.42*distance(p,memory):0)-min(6,(now-delay)*.32)
        if (cost<best) {best=cost;place=site;task=kind}
      }
      if (now>=m.webAt) for (const p of doors)
        if (!(m.spun[p.x+','+p.z]>now)) score(p,'door',p,m.webAt)
      if (now>=m.wallAt) for (const c of climbs) score(c.base,'wall',c,m.wallAt)
      if (!place) return false
      const goal=task==='wall'?place.base:place
      if (!plan(goal,distance(m,goal)>4?'scuttle':'stalk')) return false
      if (distance(m.path.at(-1),goal)>.1) return false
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
        if (travel<2.1 || travel>10) continue
        const range=distance(p,focus)
        if (range<2.35 || range>20) continue
        const hidden=!visible(p,focus)
        const peek=hidden && p.edges.some(n=>visible(n,focus))
        const score=(hidden?3:0)+(peek?3:0)-.42*travel-.8*abs(range-5)+random(0,1.6)
        if (score>best) {best=score;choice=p}
      }
      return !!choice && plan(choice,distance(choice,m)>3.5?'scuttle':'retreat')
    }
    if (m.mode==='freeze') {
      if (inSight && age<1.3 && !watched) face(bearing(m,prey),1.3)
      if (age<m.wait && !(now<m.rush && age>1.6)) return result()
      if (now<m.safe && m.withdraw) {
        m.withdraw=false
        if (hide()) return result()
      }
      if (now>=m.rush && visit()) return result()
      if (memory && (d>3.9 || !inSight)) {
        if (plan(memory,now<m.rush || distance(m,memory)>12?'scuttle':'stalk')) return result()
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
    if (!m.task && memory && now-m.sincePlan>2 && m.path.length &&
        distance(m.path.at(-1),memory)>4 && (volume>.65 || inSight)) {
      if (plan(memory,volume>.65?'scuttle':'stalk')) return result()
    }
    walk(m.cruise)
    if (!m.path.length) arrive()
    else if (!m.task && age>(m.mode==='scuttle'?2.85:10)) sit(random(3.7,6.5))
    return result()
  }
  return {update,visible}
}
