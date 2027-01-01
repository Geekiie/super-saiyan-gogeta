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

export function createStalker(boxes) {
  const walls = boxes.map(({x,z,w,d}) => [x-w/2,x+w/2,z-d/2,z+d/2])

  // Slab intersection, with a wider swept body for walking than for vision.
  function visible(a,b,r=0) {
    const dx = b.x-a.x, dz = b.z-a.z
    for (const [left,right,back,front] of walls) {
      let lo=0, hi=1
      if (abs(dx)<1e-7) {
        if (a.x<left-r || a.x>right+r) continue
      } else {
        const u=(left-r-a.x)/dx, v=(right+r-a.x)/dx
        lo=max(lo,min(u,v)); hi=min(hi,max(u,v))
        if (hi<lo) continue
      }
      if (abs(dz)<1e-7) {
        if (a.z<back-r || a.z>front+r) continue
      } else {
        const u=(back-r-a.z)/dz, v=(front+r-a.z)/dz
        lo=max(lo,min(u,v)); hi=min(hi,max(u,v))
      }
      if (lo<=hi) return false
    }
    return true
  }
  const body = .48, size=49, grid=[], open=[]
  for (let i=0;i<size*size;i++) {
    const p={x:i%size*.5-12,z:Math.floor(i/size)*.5-12,edges:[]}
    if (abs(p.x)>11.4 || abs(p.z)>11.4 || !visible(p,p,body)) continue
    grid[i]=p
    open.push(p)
    for (const offset of [1,size,size-1,size+1]) {
      const q=grid[i-offset]
      if (!q || !visible(p,q,body)) continue
      p.edges.push(q)
      q.edges.push(p)
    }
  }

  function nearest(goal,from) {
    let best, cost=Infinity
    for (const n of open) {
      const d=(goal.x-n.x)**2+(goal.z-n.z)**2
      if (d<cost && (!from || d<2 && visible(from,n,body))) {
        best=n
        cost=d
      }
    }
    return best
  }
  // Build one route per decision. Keep the path until the creature reaches
  // cover or hears something new. Rounding positions every frame made the
  // old hunter change its mind at corners.
  function route(start,goal) {
    if (visible(start,goal,body)) return [point(goal)]
    const first=nearest(start,start), end=nearest(goal,goal)||nearest(goal)
    if (!first || !end) return []
    const queue=[first], parent=new Map([[first,null]])
    for (let i=0;i<queue.length && !parent.has(end);i++) {
      const n=queue[i]
      for (const q of n.edges) if (!parent.has(q)) {
        parent.set(q,n)
        queue.push(q)
      }
    }
    if (!parent.has(end)) return []
    const raw=[]
    for (let n=end;n;n=parent.get(n)) raw.push(n)
    const path=[]
    let p=start
    for (let i=raw.length-1;i>=0;i--) {
      while (i>0 && visible(p,raw[i-1],body)) i--
      if (distance(p,raw[i])>.015) path.push(point(raw[i]))
      p=raw[i]
    }
    return path
  }

  // Only wait beside a jamb or a piece of furniture. An unobstructed node
  // one step away gives it a place to lean out from behind that cover.
  const cover=open.filter(p=>p.edges.length>=3 && p.edges.length<8 &&
    abs(p.x)<10.9 && abs(p.z)<10.9 && (abs(p.x)<3.4 || abs(p.z)<3.2 || p.z>5))
  const alarms=[null,null,null,{x:10,z:-10.4},{x:-10.5,z:7.6},{x:-9.5,z:-10.4}]
  const doors=[[5,9],[9,6],[4.5,1.5],[4.5,-1.5],[1.65,-6.5],
    [-1.65,-6.5],[-4.5,-1.5],[-4.5,1.5],[-5,9],[-9.5,-6]].map(([x,z])=>({x,z}))
  const landing=point(nearest({x:9,z:7.65}) || {x:9,z:7.65})
  function update(dt,t,stage,players,m) {
    if (stage<2 || stage>=6) {
      if (m.mode) for (const key of Object.keys(m)) delete m[key]
      return {spider:null,caught:null}
    }
    if (!m.office) {
      const start=nearest({x:2.5,z:1.5})||landing
      for (const key of Object.keys(m)) delete m[key]
      Object.assign(m,{office:true,mode:stage===2?'reveal':'freeze',stage:2,
        ...point(start),y:0,yaw:PI,tilt:0,attack:0,age:0,time:0,
        path:[],wait:5,safe:stage===2?20:11,seenUntil:0,target:null,
        watched:0,dark:0,locked:0,cool:0,turn:0,speed:0,lit:0})
    }
    dt=min(.1,max(0,dt))
    m.time+=dt
    m.age+=dt
    const now=m.time, age=m.age
    let caught=null
    function result() {
      const {x,y,z,yaw,tilt,mode,attack}=m
      return {spider:{x,y,z,yaw,tilt,mode,attack},caught}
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
      m.cruise=name==='retreat'?1.32:random(.81,1.17)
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

    if (m.mode==='reveal') {
      // Fold over the ceiling edge, go absolutely still above the CRT,
      // then ease down the side of the desk. No attack during this sighting.
      const creep=smooth(age,.65,2.35), curl=smooth(age,1.47,3.2)
      const unfold=smooth(age,4.85,6.9)
      m.z=mix(7.62-1.25*creep,landing.z,unfold)
      m.x=mix(10.55-.12*creep,landing.x,unfold)
      m.y=(3.11-1.06*curl)*(1-unfold)
      m.tilt=-PI*(1-.5*curl)*(1-unfold)
      m.yaw=PI-.45*unfold
      if (unfold===1) sit(3.8)
      return result()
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
        if (victim && distance(m,victim)<1.83 && visible(m,victim) &&
            (distance(m,victim)<.74 || abs(wrap(bearing(m,victim)-m.yaw))<.83)) {
          caught=p.slot
        }
        m.safe=now+(caught!=null?24:13)
        m.target=null
        m.seenUntil=0
      }
      if (age>1.35) {sit(3.3);m.withdraw=true}
      return result()
    }

    // The sound of a machine carries around corners, as do running steps.
    // Once a quiet player slips out of view we only know where they were.
    if (stage!==m.stage) {
      m.stage=stage
      m.last=alarms[stage]
      m.seenUntil=now+16
    }
    let prey, best=-Infinity, watched=false, lit=false, inSight=false, loud=false
    for (const a of players) {
      const d=distance(m,a), direct=visible(m,a)
      const sprint=a.speed>3.55
      const noise=sprint?17:a.speed>1?4.7:0
      if ((!direct || d>(a.light?19:11)) && d>noise) continue
      const rel=abs(wrap(bearing(a,m)-a.yaw))
      const up=abs(atan2(-.86,d)-(a.pitch||0))
      if (direct && rel<.89 && up<.85) watched=true
      if (direct && a.light && rel<.48 && up<.65 && d<11) lit=true
      const score=(direct?8:0)+(a.slot===m.target?3.4:0)+(sprint?3:0)+(a.light?1:0)-d
      if (score>best) {best=score; prey=a; inSight=direct; loud=sprint}
    }
    if (prey) {
      m.target=prey.slot
      m.last=point(prey)
      m.seenUntil=now+(loud?11:7)
    }
    const d=prey?distance(m,prey):Infinity
    m.watched=watched?m.watched+dt:max(0,m.watched-2*dt)
    m.lit=lit?m.lit+dt:max(0,m.lit-2*dt)
    m.dark=watched?0:m.dark+dt
    const memory=now<m.seenUntil && m.last
    const alert=inSight && d<3.55 && now>=m.safe && (!watched || d<1.76) && (!lit || d<1.25)

    // Pick actual cover with a sightline just beyond it. Prefer the edge
    // of a hall that the player will pass over the centre of an open room.
    function hide(retreat) {
      const focus=memory || doors[Math.floor(Math.random()*doors.length)]
      let best=-Infinity, choice=null
      for (const p of cover) {
        const travel=distance(m,p), range=distance(p,focus)
        if (travel<2.1 || travel>12 || range<2.35 || range>15) continue
        const occluded=!visible(p,focus)
        if (retreat && inSight && range<d+1) continue
        const peek=occluded && p.edges.some(n=>visible(n,focus))
        const hall=min(abs(p.x),abs(p.z))
        const score=(occluded?3:0)+(peek?3:0)-.52*travel-.47*hall
          -.84*abs(range-(retreat?7:4))+random(0,1.6)
        if (score>best) {best=score;choice=p}
      }
      if (choice && plan(choice,retreat?'retreat':'stalk')) return true
      const door=doors.filter(p=>distance(p,m)>2).sort((a,b)=>distance(a,focus)-distance(b,focus))[0]
      return !!door && plan(door,'stalk')
    }

    // In a beam of light it becomes part of the furniture. Sustained light
    // eventually makes it withdraw; quick sweeps cannot toggle its motion.
    if (m.mode==='stalk' && ((m.watched>.16 && now>m.cool) || alert)) {
      walk(0)
      if (m.speed<.04 || !m.path.length) {
        sit(lit?random(5,8):random(3.2,6.4))
        m.cool=now+5
      }
      return result()
    }
    if (m.mode==='freeze') {
      // No idle head sweeps. Only a nearby target can pull it out of stillness.
      if (inSight && (d<4.3 || (age<1.6 && !watched))) {
        const turn=bearing(m,prey)
        if (abs(wrap(turn-m.yaw))>.06) face(turn,1.3)
      }
      if (alert && abs(wrap(bearing(m,prey)-m.yaw))<.26) {
        m.locked+=dt
        if (m.locked>(loud?.26:.48)) {
          const end=point(m), reach=max(0,d-1.2)
          // Truncate the sweep at a desk or a doorframe, even if the
          // much narrower sight ray was clear on the previous tick.
          for (let i=1;i<=16;i++) {
            const q={x:m.x-sin(m.yaw)*reach*i/16,z:m.z-cos(m.yaw)*reach*i/16}
            if (!visible(m,q,body)) break
            Object.assign(end,q)
          }
          mode('lunge')
          m.strike={...point(m),end,slot:prey.slot,yaw:m.yaw}
          return result()
        }
      } else m.locked=0
      const sound=loud && !watched && age>2.4
      if (alert || (age<m.wait && !sound)) return result()
      const retreat=m.withdraw || m.lit>2.1 || m.watched>4
      m.withdraw=false
      if (retreat) {
        if (!hide(true)) sit()
      } else if (m.dark<1.05) {
        // Wait until both viewers have looked away before resuming.
        m.wait=age+1.6
      } else if (memory && (!inSight || d>3.2)) {
        if (!plan(memory) && !hide(false)) sit()
      } else if (!hide(false)) sit()
      return result()
    }

    // Never chase down a clear corridor at running speed. Move to the last
    // known location in measured stretches, pausing just inside cover.
    if (m.mode==='stalk' && memory && !watched && now-m.sincePlan>1.85 &&
        m.path.length && distance(m.path[m.path.length-1],memory)>3.6 && (loud || inSight)) {
      if (plan(memory)) return result()
    }
    const recovering=m.mode==='retreat'
    const close=inSight && d<(now<m.safe?3.8:2.45)
    const speed=recovering?m.cruise:loud?1.53:m.cruise
    walk(!recovering && close?0:speed)
    if (!m.path.length || (!recovering && close && m.speed<.04) || age>12) {
      sit(recovering?random(6.3,10.5):random(4.5,8.9))
    }
    return result()
  }
  return {update,visible}
}
