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
  // Rebuild only when the destination has changed cells. Smooth out the
  // staircase of grid steps by looking ahead to the last unobstructed point.
  let sink
  const queue=[]
  function route(s,goal) {
    if (visible(s,goal,body)) return goal
    const end=nearest(goal,goal) || nearest(goal)
    if (!end) return s
    if (sink!==end) {
      sink=end
      for (const n of open) n.next=null
      end.next=end
      queue.length=0
      queue.push(end)
      for (let i=0;i<queue.length;i++) {
        for (const n of queue[i].edges) if (!n.next) {
          n.next=queue[i]
          queue.push(n)
        }
      }
    }
    let n=nearest(s,s)
    if (!n) return s
    while (n.next && n.next!==n && visible(s,n.next,body)) n=n.next
    return n
  }

  // Outer wall ambush sites, chosen from actual clear strips in the map.
  const perches=[]
  for (const yaw of [0,PI/2,PI,-PI/2]) {
    const x=-sin(yaw), z=-cos(yaw)
    for (const offset of [-8,0,8]) {
      const p={x:10.5*x+offset*z,z:10.5*z-offset*x,yaw}
      if (visible(p,{x:p.x+x*.85,z:p.z+z*.85},body)) perches.push(p)
    }
  }
  const rooms=[-8,0,8].flatMap(x=>[-8,0,8].map(z=>({x,z})))

  function update(dt,t,stage,players,m) {
    if (stage<2 || stage>=6) {
      if (m.mode) for (const key of Object.keys(m)) delete m[key]
      return {spider:null,caught:null}
    }
    if (!m.mode) Object.assign(m,{
      mode:stage===2?'reveal':'stalk', age:0, x:8,y:0,z:6,
      yaw:PI, tilt:0,attack:0, time:0, rage:0, safe:2, startle:0,
      side:Math.random()<.5?-1:1, climbAt:9, target:null, seenUntil:0, stage:2
    })
    dt=min(.1,max(0,dt))
    m.time+=dt
    m.age+=dt
    const now=m.time, age=m.age, aggression=stage-2
    let caught=null
    function result() {
      const {x,y,z,yaw,tilt,mode,attack}=m
      return {spider:{x,y,z,yaw,tilt,mode,attack},caught}
    }
    function mode(name) {
      m.mode=name
      m.age=m.attack=0
      m.goal=null
    }
    function face(yaw,rate=7) {
      m.yaw=wrap(m.yaw+max(-dt*rate,min(dt*rate,wrap(yaw-m.yaw))))
    }
    function move(goal,speed,stop=0) {
      const d=distance(m,goal)
      if (d<=stop) return
      const p=route(m,goal), len=distance(m,p)
      if (len<.001) return
      const turn=bearing(m,p)
      face(turn,10)
      const stride=1+.11*sin(19*now)+.08*sin(31*now)
      const k=min(len,d-stop,dt*speed*stride*(.72+.28*cos(turn-m.yaw)))/len
      m.x=mix(m.x,p.x,k)
      m.z=mix(m.z,p.z,k)
    }
    function retreat(grace) {
      mode('retreat')
      m.rage=0
      m.side*=-1
      m.target=null
      m.seenUntil=0
      m.safe=now+grace
      if (caught!=null) m.recovery=now+6
      let best=-Infinity
      for (const p of rooms) {
        const d=distance(m,p)
        if (d<5 || d>15) continue
        const separation=min(16,...players.map(a=>distance(p,a)))
        const score=separation+random(0,3)-.35*d-(players.some(a=>visible(a,p))?4:0)
        if (score>best) {best=score; m.goal=p}
      }
      m.goal??={x:0,z:0}
    }
    if (m.mode==='reveal') {
      // It unfolds from behind the monitor, hangs motionless, strikes at
      // the glass and races sideways off the desk before the lights recover.
      const slip=smooth(age,.13,.71), jab=smooth(age,1.64,1.84)
      const away=smooth(age,1.96,2.38), drop=smooth(age,2.4,2.87)
      m.x=10.43-.27*slip+.04*sin(age*39)-2.17*away
      m.y=3.72-1.62*slip-.36*jab-1.74*drop
      m.z=4.51+.14*slip+.23*jab+1.4*drop
      m.yaw=PI-1.14*away+.8*drop
      m.tilt=-PI/2+.64*jab+.93*drop
      m.attack=.56*jab*(1-away)
      if (age>2.87) {
        m.y=m.tilt=0
        retreat(5.8)
        m.goal={x:0,z:0}
      }
      return result()
    }
    if (m.mode==='climb') {
      // Follow a continuous arc up the wall, crawl across the underside of
      // the ceiling, hang, then swing free. This path stays in one room.
      const p=m.perch, up=smooth(age,.22,.91), out=smooth(age,.93,1.54)
      const landing=m.hang, fall=smooth(age,landing,landing+.49)
      const advance=1.32*smooth(age,0,.28)-2.14*out-.62*fall
      m.x=p.x-sin(p.yaw)*advance
      m.z=p.z-cos(p.yaw)*advance
      m.y=4.12*up*(1-fall)
      m.yaw=p.yaw
      m.tilt=PI*(.5*smooth(age,0,.32)+.5*smooth(age,.82,1.1))*(1-fall)
      if (age>1.6 && age+.1<landing && players.some(a=>distance(a,m)<4)) m.hang=age+.1
      if (fall===1) {
        m.yaw=wrap(m.yaw+PI)
        mode('stalk')
        m.rage=.56
        m.safe=now+.75
      }
      return result()
    }
    if (m.mode==='retreat') {
      move(m.goal,6.8)
      if (distance(m,m.goal)<.5 || age>2.8) mode('stalk')
      return result()
    }

    // Opening a fuse cage, throwing the breaker or spinning up the pumps
    // carries through the ducts. Investigate the machine, not the next goal.
    if (stage!==m.stage) {
      m.stage=stage
      m.last=[null,null,null,{x:10.5,z:-2.3},{x:-5.5,z:-10.3},{x:10.5,z:-10.3}][stage]
      m.seenUntil=m.last?now+6:0
      m.safe=max(m.recovery||0,min(m.safe,now+1.2))
    }

    // Sight needs line of sight. Footfalls can be heard around a corner;
    // quiet players leaving the last known position can break pursuit.
    let prey, best=-Infinity, watched=false, lit=false, inSight=false
    for (const a of players) {
      const d=distance(m,a), direct=visible(m,a)
      const sprint=a.speed>3.6
      const noise=sprint?17:a.speed>.45?6:0
      if (!(direct && d<(a.light?20:12)) && d>noise) continue
      const rel=wrap(bearing(a,m)-a.yaw)
      const elevation=atan2(-.85,d)-(a.pitch||0)
      if (direct && abs(rel)<.86 && abs(elevation)<.85) watched=true
      if (direct && a.light && abs(rel)<.46 && abs(elevation)<.68 && d<10) lit=true
      const score=(direct?7:0)+(a.slot===m.target?3:0)+(sprint?3:0)+(a.light?1:0)-d
      if (score>best) {best=score; prey=a; inSight=direct}
    }
    if (m.mode==='lunge' || m.mode==='feint') {
      // The strike commits to the telegraphed direction. A last-moment
      // sidestep, a sprint or breaking sight behind a door can all save you.
      const fake=m.mode==='feint'
      const windup=fake?.22:.42-.032*aggression
      const k=smooth(age,windup,windup+.21)
      m.attack=(.38*smooth(age,0,windup)+.62*k)*(fake?.69:1)
      const p=m.strike
      face(p.yaw,9)
      const end={x:p.x-sin(p.yaw)*p.range*k,z:p.z-cos(p.yaw)*p.range*k}
      if (visible(m,end,body)) {m.x=end.x; m.z=end.z}
      if (k>.78 && !fake && !p.checked) {
        p.checked=true
        const victim=players.find(a=>a.slot===p.slot)
        if (victim && distance(m,victim)<1.94 && visible(m,victim) &&
            (distance(m,victim)<.75 || abs(wrap(bearing(m,victim)-p.yaw))<.83)) {
          caught=p.slot
          retreat(9)
        }
      }
      if (age>windup+.33 && caught==null) retreat(fake?3.7:4.8)
      return result()
    }
    if (prey) {
      m.target=prey.slot
      m.last=point(prey)
      m.seenUntil=now+(inSight?3.4:2.2)
    }
    const d=prey?distance(m,prey):Infinity
    const awake=now>m.safe
    if (m.mode==='freeze') {
      if (prey) face(bearing(m,prey),3)
      if (age>m.wait || (!watched && age>.25)) {
        if (lit && m.rage<.76) retreat(3)
        else mode(m.rage>=.85?'hunt':'stalk')
      }
      return result()
    }
    if (m.mode==='hunt') {
      if (age>5.1+aggression*.6 || now>m.seenUntil) {
        retreat(4)
      } else if (lit && now>m.startle && d>2.4) {
        mode('freeze')
        m.wait=.65
        m.startle=now+9
      } else if (inSight && d<2.65) {
        const fake=m.rage<1.2 && Math.random()<.24-.05*aggression
        mode(fake?'feint':'lunge')
        m.strike={...point(m),slot:prey.slot,yaw:bearing(m,prey),range:max(0,d-1.32)}
      } else {
        move(m.last,4.15+aggression*.31)
      }
      return result()
    }
    if (awake && prey) {
      const threat=(inSight?1:.55)+(prey.speed>3.6?.6:0)+(!watched?.6:0)+(d<4?.7:0)
      m.rage=min(1.5,m.rage+dt*threat*(.18+.04*aggression))
      if (watched && now>m.startle && d<9) {
        mode('freeze')
        m.wait=random(.55,1.35)
        m.startle=now+random(7,11)
      } else if (m.rage>=1 || (d<2.2 && inSight)) {
        mode('hunt')
      } else {
        // Cut behind the noisy player. If cornered, approach obliquely.
        const yaw=prey.yaw+m.side*.72
        const side={x:prey.x+sin(yaw)*3,z:prey.z+cos(yaw)*3}
        const flank=visible(prey,side,.24) && !watched && inSight
        move(flank?side:prey,1.75+aggression*.3+.68*sin(now*4),flank?.4:3.3)
        if (d<3.6) face(bearing(m,prey))
      }
      return result()
    }
    m.rage=max(0,m.rage-dt*.13)
    if (awake && now<m.seenUntil) {
      move(m.last,2.75,.65)
      return result()
    }
    // Quiet patrols alternate between checking adjoining sectors, taking
    // cover near machinery, and waiting above the player on the ceiling.
    if (!m.goal || now>m.until) {
      const perch=now>m.climbAt && perches.filter(p=>distance(p,m)<9)
      if (perch?.length) {
        m.goal=perch[Math.floor(Math.random()*perch.length)]
        m.climbAt=now+random(15,23)
      } else {
        const patrol=rooms.filter(p=>distance(p,m)>4 && distance(p,m)<12)
        const room=patrol[Math.floor(Math.random()*patrol.length)] || rooms[4]
        const node=nearest({x:room.x+random(-2.5,2.5),z:room.z+random(-2.5,2.5)})
        m.goal=point(node||room)
      }
      m.until=now+random(4,6)
    }
    move(m.goal,2.4+.7*sin(now*5))
    if (distance(m,m.goal)<.18 && m.goal.yaw!=null) {
      m.perch=m.goal
      m.hang=random(2.4,4.2)
      mode('climb')
    }
    return result()
  }
  return {update,visible}
}
