// Surface queries for the eight legs. All collision work uses world metres;
// only the final articulated chain is converted back to the spider's frame.
export function createLegContacts(T,surfaces=[],heightAt=()=>3.15) {
  const v=()=>new T.Vector3()
  const {min,max,abs}=Math
  const axes=['x','y','z']
  const walls=surfaces.map(b=>({
    x:b.x-b.w/2,X:b.x+b.w/2,y:b.bottom,Y:b.top,z:b.z-b.d/2,Z:b.z+b.d/2
  }))
  const near=[]
  const up=v(),inv=new T.Quaternion(),center=v(),hip=v(),p=v(),toward=v()
  const start=v(),end=v(),normal=v(),hit=v(),direction=v()
  const points=[v(),v(),v(),v(),v()]
  let root,scale,reset,ceilingY,frameTime
  function world(out,local) {
    return out.copy(local).multiplyScalar(scale).applyQuaternion(root.quaternion).add(root.position)
  }
  function local(out,point) {
    return out.copy(point).sub(root.position).applyQuaternion(inv).multiplyScalar(1/scale)
  }
  function begin(animal,thorax,elapsed,snap) {
    root=animal
    scale=root.scale.x
    frameTime=elapsed
    reset=snap
    inv.copy(root.quaternion).invert()
    up.set(0,1,0).applyQuaternion(root.quaternion)
    world(center,thorax.position)
    near.length=0
    const {x,y,z}=center,r=2.3
    ceilingY=heightAt(x,z)
    for (const b of walls) {
      if (b.x<x+r && b.X>x-r && b.y<y+r && b.Y>y-r && b.z<z+r && b.Z>z-r) near.push(b)
    }
    // A step down between ceiling heights is a vertical riser, not a
    // command to pull a single knee down to the next room's ceiling.
    for(const axis of ['x','z']) for(const side of [-1,1]) {
      const dx=axis==='x'?side:0,dz=axis==='z'?side:0
      const low=heightAt(x+dx*r,z+dz*r)
      if(low>=ceilingY || y+r<low)continue
      let lo=0,hi=r
      for(let i=0;i<16;i++){
        const mid=(lo+hi)*.5
        if(heightAt(x+dx*mid,z+dz*mid)===ceilingY)lo=mid
        else hi=mid
      }
      const riser={x:x-r-1,X:x+r+1,z:z-r-1,Z:z+r+1,y:low,Y:ceilingY+1}
      riser[side>0?axis:axis.toUpperCase()]=center[axis]+side*lo
      near.push(riser)
    }
  }

  // Slab intersection against the actual thickness of the wall, including
  // glass, its frame and door leaves. A thin wall may be entirely between
  // the hip and a toe whose two endpoints both look unobstructed.
  let face,sign,entry
  function crosses(a,b,box,pad) {
    let lo=0,hi=1
    face=null
    for (const axis of axes) {
      const low=box[axis]-pad,high=box[axis.toUpperCase()]+pad
      const x=a[axis],d=b[axis]-x
      if (abs(d)<1e-8) {
        if (x<=low||x>=high) return false
        continue
      }
      const enter=((d>0?low:high)-x)/d, leave=((d>0?high:low)-x)/d
      if (enter>lo) {
        lo=enter
        face=axis
        sign=d>0?-1:1
      }
      hi=min(hi,leave)
      if (lo>=hi) return false
    }
    entry=lo
    return true
  }
  function cast(a,b,margin) {
    let fraction=1
    normal.set(0,0,0)
    if (b.y<margin && a.y>margin) {
      fraction=(a.y-margin)/(a.y-b.y)
      normal.y=1
    }
    const ceiling=ceilingY-margin
    if (b.y>ceiling && a.y<ceiling) {
      fraction=(ceiling-a.y)/(b.y-a.y)
      normal.y=-1
    }
    for(const box of near) {
      if (!crosses(a,b,box,margin)||!face||entry>=fraction) continue
      fraction=entry
      normal.set(0,0,0)[face]=sign
    }
    if (fraction>=1) return false
    hit.lerpVectors(a,b,fraction)
    return true
  }

  // Fold excess reach across the crease rather than shortening all legs at
  // once. A floor toe reaches up the wall, a ceiling toe reaches down it,
  // and a wall toe curls over onto the floor or ceiling.
  function plant(leg,anchor,toe,lift,free,out) {
    const margin=.026
    const contact=leg.contact??={pos:v(),n:v(),from:v(),start:v(),goal:v(),end:v(),on:false}
    world(hip,anchor)
    world(p,toe)
    p.addScaledVector(up,-lift*scale)
    // A complete stride can pass in one frame on a slow device.
    const stride=leg.stride!==contact.stride && !reset && contact.on
    // Pick one landing point at liftoff. Recasting every frame would make
    // the foot snap between perpendicular surfaces while crossing an edge.
    if (stride || !contact.on || free || reset) {
      contact.from.copy(contact.pos)
      contact.start.copy(contact.n)
      if(stride)p.copy(leg.to)
      direction.copy(up)
      let folded=false
      if (!free) {
        for(let i=0;i<3;i++) {
          if(!cast(hip,p,margin)) break
          const spill=toward.subVectors(hit,p).dot(normal)
          p.addScaledVector(normal,spill+.0005)
          const parallel=up.dot(normal)
          if(abs(parallel)<.94) {
            toward.copy(up).addScaledVector(normal,-parallel).normalize()
            p.addScaledVector(toward,min(.84,spill)*.92)
          }
          folded=true
          direction.copy(normal)
        }
        if(!folded) {
          start.copy(p).addScaledVector(up,.31)
          end.copy(p).addScaledVector(up,-.42)
          if(cast(start,end,margin)) {
            p.copy(hit)
            direction.copy(normal)
          }
        }
      }
      contact.goal.copy(p)
      contact.end.copy(direction)
      if(!stride){
        contact.from.copy(p)
        contact.start.copy(direction)
      }
    }
    contact.on=!free
    contact.stride=leg.stride
    const t=leg.step*leg.step*(3-2*leg.step)
    contact.pos.lerpVectors(contact.from,contact.goal,t)
    contact.n.lerpVectors(contact.start,contact.end,t).normalize()
    p.copy(contact.pos)
    direction.copy(contact.n)
    p.addScaledVector(direction,lift*scale)
    local(toe,p)
    out.copy(direction).applyQuaternion(inv).normalize()
  }

  // Constrain an entire chain to the same side of any obstacle it crosses.
  // A separating half-space is convex, so once every joint is inside it
  // the complete shaft between joints is clear as well.
  const clearance=[.123,.121,.084,.05,.025]
  function outside(box,axis,side) {
    const boundary=side>0?box[axis.toUpperCase()]:box[axis]
    for(let i=0;i<5;i++) {
      const q=points[i],gap=(q[axis]-boundary)*side
      if(gap<clearance[i])q[axis]+=side*(clearance[i]-gap+.0001)
    }
  }
  function solve(leg,h,k,a,b,f) {
    world(points[0],h);world(points[1],k);world(points[2],a);world(points[3],b);world(points[4],f)
    // Near a fully folded knee, the analytical bend pole can swing rapidly.
    // Rate-limit that bend before enforcing the final collision bounds.
    const last=leg.bend??=v()
    if(!reset && frameTime>0){
      const delta=toward.subVectors(points[1],last)
      points[1].copy(last).add(delta.clampLength(0,9*frameTime))
    }
    for(let round=0;round<3;round++) {
      let changed=false
      for(let j=0;j<5;j++) {
        const q=points[j],r=clearance[j]
        q.y=max(r,min(ceilingY-r,q.y))
      }
      for(const box of near) {
        for(let i=0;i<4;i++) {
          if(!crosses(points[i],points[i+1],box,clearance[i+1]-.0001))continue
          // Prefer the entry plane seen from the thorax. At a grazing
          // corner choose the plane needing the smallest displacement.
          if(crosses(center,points[i+1],box,.001)&&face) {
            outside(box,face,sign)
          } else {
            let best=Infinity,which,side
            for(const key of axes) for(const s of [-1,1]) {
              const edge=s<0?box[key]:box[key.toUpperCase()]
              let cost=max(0,.08-(center[key]-edge)*s)*6
              for(let j=0;j<5;j++)cost+=max(0,clearance[j]-(points[j][key]-edge)*s)
              if(cost<best){best=cost;which=key;side=s}
            }
            outside(box,which,side)
          }
          changed=true
          break
        }
      }
      if(!changed)break
    }
    last.copy(points[1])
    local(h,points[0]);local(k,points[1]);local(a,points[2]);local(b,points[3]);local(f,points[4])
  }
  return {begin,plant,solve}
}
