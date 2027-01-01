// One painted bank-to-bank trail map. Paths follow the same world-space
// control points used by the trail survey and the placement of understory.
const {cos,sin,PI,hypot,abs,floor,min,max,round}=Math
const scale=25,half=44,north=-34,south=40
const W=2*half*scale,H=(south-north)*scale
function paint(kit,t) {
  const {rr,pick,random}=kit
  return kit.texture('The two charcoal roads',W,H,(c,w,h)=>{
    random(28512)
    const X=x=>round((x+half)*scale),Z=z=>round((z-north)*scale)
    const rect=(a,b,w,h,color)=>{
      c.fillStyle=color
      c.fillRect(floor(a),floor(b),round(w),round(h))
    }
    function blot(x,z,r,tint,ctx=c) {
      const a=X(x),b=Z(z),d=r*scale
      const g=ctx.createRadialGradient(a,b,d*.26,a,b,d)
      g.addColorStop(0,tint)
      g.addColorStop(1,tint.slice(0,7)+'00')
      ctx.fillStyle=g
      ctx.fillRect(a-d,b-d,d*2,d*2)
    }
    // The base wash only contains colour transitions wider than a metre.
    // Paint them on a small canvas before adding the crisp, single pixel
    // grit, ruts, leaves and edge highlights at their full resolution.
    const wash=document.createElement('canvas')
    wash.width=Math.ceil(w/5)
    wash.height=Math.ceil(h/5)
    const under=wash.getContext('2d',{willReadFrequently:true})
    under.scale(.2,.2)
    under.fillStyle='#577555'
    under.fillRect(0,0,w,h)
    for(let i=0;i<900;i++)blot(rr(-45,45),rr(-34,40),rr(1,6),
      pick(['#82a4558d','#94b1417b','#274953ad','#38735891','#95a6389a','#2a697696']),under)
    c.imageSmoothingEnabled=true
    c.drawImage(wash,0,0,w,h)
    c.imageSmoothingEnabled=false
    for(const {x,z,size} of t.trees) blot(x,z,size*.48,'#16373f70')
    for(const [x,z,r] of [[-19,7,11],[-27,6,8],[-15,10,6],[-26,-14,8]]) {
      blot(x,z,r,'#624744fb')
      blot(x,z,r*.83,'#49424afa')
    }
    for(let i=0;i<55000;i++){
      const x=rr(0,w),y=rr(0,h),s=rr(2,12)
      const hue=pick(['#1f425434','#9eb65842','#a7bd4947','#3059343f','#8bba6555'])
      rect(x,y,s*1.36,s*.66,hue)
      rect(x+3,y-3,s*.7,s*1.1,hue)
    }
    for(let z=north;z<south;z+=.28) {
      const v=t.stream(z),r=t.width(z)
      for(const sign of [-1,1]) {
        const x=v+r*sign
        blot(x,z,1.69,'#1a40494f')
        blot(x,z,.95,'#65565c96')
        for(let i=0;i<7;i++) {
          const a=X(x+rr(-.8,.8)),b=Z(z+rr(-.34,.34))
          rect(a,b,rr(3,10),rr(3,8),pick(['#313d46','#88917c','#524a52','#8b816f']))
          rect(a,b,rr(3,8),1,'#c2ae89')
        }
      }
    }
    function path(points,d,col,offset=0) {
      c.lineJoin=c.lineCap='round'
      c.strokeStyle=col
      c.lineWidth=d*scale
      c.beginPath()
      for(let i=0;i<points.length;i++) {
        const [x,z]=points[i]
        const [x1,z1]=points[max(0,i-1)],[x2,z2]=points[min(i+1,points.length-1)]
        const angle=Math.atan2(z2-z1,x2-x1)
        c.lineTo(X(x-sin(angle)*offset),Z(z+cos(angle)*offset))
      }
      c.stroke()
    }
    for (const [i,road] of t.routes.entries()) {
      const size=i>3?1.17:i>0?1.73:2.04
      path(road,size+1.22,'#a6ac532e')
      path(road,size+.54,'#b7844861')
      path(road,size,'#8f6c4c')
      path(road,size-.23,'#b4855b')
      path(road,size-.55,'#c99a69')
      if (i<=2) for(const s of [-1,1]) {
        path(road,.14,'#5f44434b',s*.43)
        path(road,.041,'#ffe5a19a',s*.51)
      }
      for(let j=1;j<road.length;j++) {
        const [x,z]=road[j-1],[x2,z2]=road[j]
        const d=hypot(x2-x,z2-z),dx=(x2-x)/d,dz=(z2-z)/d
        for(let p=0;p<d;p+=.013) {
          const off=rr(-1,1),a=X(x+p*dx-off*dz*size*.67),b=Z(z+p*dz+off*dx*size*.67)
          if(abs(off)>.58){
            const hue=pick(['#526a47b4','#b58450b6','#7a86499e','#795840d9','#ada88389'])
            const s=rr(1,7)
            rect(a,b,s*1.6,s,hue)
            rect(a+3,b-2,s*.73,s*.72,hue)
          } else {
            const shape=rr(1,5)
            rect(a,b,shape*1.2,shape,pick(['#9e704a8e','#593c3c6d','#f6d09275']))
            if(shape>4)rect(a,b,shape,1,'#ffe9ae9a')
          }
        }
      }
    }
    for (const [x,z,r] of [[-20,6.5,3.6],[-27,4,3.3],[-15,7,2.4]]) {
      blot(x,z,r+1,'#46333dc8')
      blot(x,z,r,'#191e38cf')
    }
    for(const p of [...t.trees,...t.ways]) {
      const r=p.size*.164||.6
      blot(p.x,p.z,r*1.7,'#2430378e')
      blot(p.x,p.z,r,'#161937ba')
    }
    for(let i=0;i<47000;i++) {
      const x=rr(0,w),z=rr(0,h),u=rr(1,4)
      const color=pick(['#ffffbc5e','#30584e62','#d8b33a84','#421e3d5a','#7b33245c','#ee852e93'])
      rect(x,z,1+u,2,color)
      if (i%4===0) {
        rect(x+u*.7,z-1,2,3,color)
        rect(x+2,z+5,2,2,color)
        rect(x-2,z+3,3,1,color)
      }
    }
    const img=c.getImageData(0,0,w,h),d=img.data
    for(let i=0;i<d.length;i+=4) {
      const value=rr(-9,9)
      d[i]+=value;d[i+1]+=value;d[i+2]+=value
    }
    c.putImageData(img,0,0)
  })
}
export function buildEarth(kit,t) {
  const map=paint(kit,t)
  // Facing +Y, the diagonal runs from southwest to northeast. The
  // half-metre samples match the undersides of the mineral formations.
  const row=(x,z)=>Array.from({length:45},(_,i)=>[x+i*.5,t.profile(x+i*.5,z),z])
  for (let west=-half;west<half;west+=22) for(let first=north;first<south;first+=18.5) {
    kit.island('Alder marl · '+west+', '+first,()=>{
      let a=row(west,first)
      for(let z=first;z<first+18.5;z+=.5) {
        const b=row(west,z+.5)
        for(let i=0;i<44;i++) {
          const x=west+i*.5
          kit.quad(b[i],b[i+1],a[i+1],a[i],'#ffffff',map,
            [(x+half)/(2*half),(south-z-.5)/(south-north),(x+half+.5)/(2*half),(south-z)/(south-north)])
        }
        a=b
      }
    })
  }
}
