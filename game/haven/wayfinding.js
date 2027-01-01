// Autowalk is an input source. Collision, acceleration, facing and the
// poses sent to other travellers stay with the ordinary walking controller.
const scale=4, finish=.085
const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z)
const valid=p=>p && Number.isFinite(p.x) && Number.isFinite(p.z)
const point=p=>({x:p.x,z:p.z})

function survey(terrain,from,to,retry) {
  const {walkable,ground}=terrain
  if (!valid(from) || !valid(to) || !walkable(from.x,from.z) || !walkable(to.x,to.z)) return []
  // A grid line may coincide exactly with a building edge. Shift a new
  // search slightly so steering can clear that corner from either side.
  const gridOffset=[0,.125,.065,-.065][retry]
  const offsetX=gridOffset??(from.x-Math.round(from.x*scale)/scale)
  const offsetZ=gridOffset??(from.z-Math.round(from.z*scale)/scale)
  const margin=retry ? .06 : .21
  // The terrain includes a player's radius. Add a little room to round
  // turns at a run, tapering at endpoints beside a doorway or a prop.
  function clear(a,b,pad=0) {
    const n=distance(a,b)
    const steps=Math.max(1,Math.ceil(n/.065))
    const dx=(b.x-a.x)/steps, dz=(b.z-a.z)/steps
    let y=ground(a.x,a.z)
    for (let i=1;i<=steps;i++) {
      const x=a.x+dx*i,z=a.z+dz*i
      if (!walkable(x,z)) return false
      const h=ground(x,z)
      if (!Number.isFinite(h) || Math.abs(h-y)>.22) return false
      y=h
      if (pad && n) {
        const r=Math.min(pad*steps/n,i,steps-i)
        if (!walkable(x+r*dz,z-r*dx) || !walkable(x-r*dz,z+r*dx)) return false
      }
    }
    return true
  }
  if (clear(from,to,margin)) return [point(to)]

  // Quarter-metre A*. Terrain samples are memoized for just this search,
  // so replanning after a changed obstacle never consults stale geography.
  const cells=new Map(),heap=[]
  function cell(i,j) {
    const id=i*65536+j
    let node=cells.get(id)
    if (node===undefined) {
      const x=i/scale+offsetX,z=j/scale+offsetZ
      node=walkable(x,z)?{i,j,x,z,y:ground(x,z),cost:Infinity,closed:false}:null
      cells.set(id,node)
    }
    return node
  }
  function add(node,parent,cost) {
    node.cost=cost
    node.parent=parent
    const dx=Math.abs(node.x-to.x),dz=Math.abs(node.z-to.z)
    const priority=cost+1.14*(Math.max(dx,dz)+(Math.SQRT2-1)*Math.min(dx,dz))
    let i=heap.length
    while (i && heap[(i-1)>>1].priority>priority) {
      heap[i]=heap[(i-1)>>1]
      i=(i-1)>>1
    }
    heap[i]={node,priority}
  }
  function take() {
    const first=heap[0].node,last=heap.pop()
    if (heap.length) {
      let i=0
      while (2*i+1<heap.length) {
        let child=2*i+1
        if (child+1<heap.length && heap[child+1].priority<heap[child].priority) child++
        if (last.priority<=heap[child].priority) break
        heap[i]=heap[child]
        i=child
      }
      heap[i]=last
    }
    return first
  }
  const ix=Math.round((from.x-offsetX)*scale), iz=Math.round((from.z-offsetZ)*scale)
  for (let i=ix-2;i<=ix+2;i++) for (let j=iz-2;j<=iz+2;j++) {
    const c=cell(i,j)
    if (c && clear(from,c)) add(c,null,distance(from,c))
  }
  // Bound pathological input such as a disconnected, unbounded floor.
  let end=null
  while (heap.length && cells.size<90000) {
    const current=take()
    if (current.closed) continue
    current.closed=true
    if (Math.abs(current.x-to.x)<=.5 && Math.abs(current.z-to.z)<=.5 && clear(current,to)) {
      end=current
      break
    }
    for (let dx=-1;dx<=1;dx++) for (let dz=-1;dz<=1;dz++) {
      const i=current.i+dx,j=current.j+dz
      const next=cell(i,j)
      if (!next || next.closed || Math.abs(next.y-current.y)>.22) continue
      if (dx && dz && (!cell(current.i,j) || !cell(i,current.j))) continue
      const g=current.cost+(dx && dz?Math.SQRT2:1)/scale
      if (g>=next.cost) continue
      // Prefer a clear shoulder if there is one. Never close a tight
      // passage that is the only way out of a building.
      const cramped=!cell(i+1,j)||!cell(i-1,j)||!cell(i,j+1)||!cell(i,j-1)
      const cost=g+(cramped ? .14 : 0)
      if (cost<next.cost) add(next,current,cost)
    }
  }
  if (!end) return []
  const path=[point(to)]
  for (let p=end;p;p=p.parent) path.push(point(p))
  path.reverse()
  // Pull the route straight over entire streets and bridges. Grow the ray
  // exponentially to avoid checking the same segment for every grid point.
  const result=[]
  let origin=from
  for (let i=0;i<path.length;) {
    let lo=i,hi=i+1
    while (hi<path.length && clear(origin,path[hi],margin)) {
      lo=hi
      hi=i+(hi-i)*2+1
    }
    hi=Math.min(hi,path.length)
    while (lo+1<hi) {
      const mid=(lo+hi)>>1
      if (clear(origin,path[mid],margin)) lo=mid
      else hi=mid
    }
    origin=path[lo]
    result.push(origin)
    i=lo+1
  }
  return result
}

export function createRoute(terrain,player,goal) {
  const to=goal && point(goal)
  let path,leg,remaining,best,stalled,retries=0
  function plan(p) {
    path=survey(terrain,p,to,retries)
    // An off-grid starting point may be inside a slot narrower than one
    // cell, e.g. the passage behind the potter's stand at Wick End.
    if (!path.length && valid(p)) path=survey(terrain,p,to,4)
    leg=0
    stalled=0
    best=Infinity
    remaining=0
    for (let i=path.length-1;i>=0;i--) {
      path[i].after=remaining
      remaining+=distance(i?path[i-1]:p,path[i])
    }
  }
  plan(player)
  function input(p) {
    if (leg>=path.length) return null
    if (!valid(p)) {path=[];return null}
    let target=path[leg],d=distance(p,target)
    while (d<=(leg===path.length-1 ? finish : retries ? .055 : .19)) {
      if (++leg===path.length) {remaining=0;return null}
      target=path[leg]
      d=distance(p,target)
      best=Infinity
    }
    remaining=target.after+d
    // A sustained lack of progress means an obstruction, not a frame drop.
    // A new search begins at the player's actual position. Never snap them
    // to a grid point, even to recover from an interrupted run.
    if (d<best-.003) {best=d;stalled=0}
    else if (++stalled>=16) {
      if (++retries>3) {path=[];return null}
      plan(p)
      return input(p)
    }
    const next=path[leg+1]
    // Look through gentle bends. Only brake at a sharp turn or the end
    // of the route. No dependence on render frequency or a timer.
    if (next && !retries && d<.85 && distance(target,next)>.7) {
      const length=distance(target,next)
      const u=(target.x-p.x)/d,v=(target.z-p.z)/d
      const a=(next.x-target.x)/length,b=(next.z-target.z)/length
      if (u*a+v*b>.6) {
        const ahead=.85-d
        const x=d*u+ahead*a,z=d*v+ahead*b
        const norm=Math.hypot(x,z)
        if (terrain.walkable(p.x+x,p.z+z) && terrain.walkable(p.x+x/2,p.z+z/2)) {
          if (d<.53) {leg++;best=Infinity}
          return {right:x/norm,down:z/norm,run:true}
        }
      }
    }
    const amount=1/Math.max(.69,d)
    return {right:(target.x-p.x)*amount,down:(target.z-p.z)*amount,run:true}
  }
  return {input,get distance(){return remaining},get failed(){return !path.length}}
}
