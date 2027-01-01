// Alder Run • A single cutout atlas for bark, catkins, ferns, rafts of
// leaves and Eda's listening spoons. Light catches the left edge of each
// little fan of leaves. The opposite edge falls through jade into indigo.
const {floor,round,sin,cos,PI,abs,hypot,max,min,sqrt}=Math
const tau=2*PI,white='#ffffff'
function rng(n) {
  return (a=0,b=1)=>{
    n=(Math.imul(n,1664525)+1013904223)>>>0
    return a+(b-a)*n/4294967296
  }
}
const tiles={}
const W=1024,H=416
// Keep a texel of inset around packed bark and hanging strings so mip
// filtering won't pick up a neighbour's foliage from across the atlas.
const tile=(key,x,y,w,h)=>tiles[key]=[(x+1)/W,1-(y+h-1)/H,(x+w-1)/W,1-(y+1)/H]
for(let i=0;i<8;i++) {
  tile('leaf'+i,i*128,0,128,104)
  tile('needle'+i,i*128,104,128,96)
  tile('moss'+i,i*64,200,64,48)
  tile('spray'+i,i*64,248,64,104)
  tile('tuft'+i,i*64,352,64,64)
  tile('bark'+i,512+i*64,200,64,128)
}
for(let i=0;i<4;i++) {
  tile('pod'+i,512+i*48,328,48,80)
  tile('spoon'+i,704+i*32,328,32,88)
  tile('lichen'+i,832+i*48,328,48,80)
}
const ink={
  alder:'121931 102441 163452 174453 1b5757 256c54 50834a 77983e 9db436 bfd94a e1ed78 f9f89f',
  spring:'171934 122f40 0e484a 126150 176f4b 328444 629843 90a43d bac53a e2d744 f4ec76 fff8ac',
  needle:'131833 15233f 162e46 153e47 215458 1f6961 34896d 579f70 77b960 9fcb5b d2df70 ffe998',
  fall:'181634 361e40 53253c 763431 953e2e b05623 d37132 e78e24 f2ac2f ffc84f ffe37d fffaad',
  bark:'1a1430 2d1b37 342338 432837 54303b 623a3d 79433b 91503b ab6545 bf8952 cda46a dfbd89',
  rust:'2c1933 46223a 673439 843925 a75839 c4723e de853b f39a36 fbbf4c fde475 fff39a fffcd7',
  red:'240f20 47182b 7f1b31 a4222f b52838 d32f33 e6382b f5542c fc6945 ffa456 ffbf6c ffd986',
  ash:'2b1c36 4a2935 623838 84513d a87242 cc984b d8b865 e6c873 ebd997 f1dfac faecbd fffbcd',
}
for(const name of Object.keys(ink)) ink[name]=ink[name].split(' ').map(hex=>{
  const n=parseInt(hex,16)
  return ((n&255)<<16)|(n&65280)|(n>>>16)|0xff000000
})
const tint=(p,n)=>p[max(0,min(11,round(n)))]

function paint(context) {
  const layer=context.createImageData(W,H),data=new Uint32Array(layer.data.buffer)
  const rr=rng(19057)
  let ox,oy,w,h
  function select(name){
    const [u,v,s,t]=tiles[name]
    ox=round(u*W)-1;oy=round((1-t)*H)-1;w=round((s-u)*W)+2;h=round((t-v)*H)+2
  }
  function dot(x,y,c) {
    x=round(x);y=round(y)
    if(x>=0&&x<w&&y>=0&&y<h) data[(y+oy)*W+x+ox]=c
  }
  function line(x,y,u,v,c,s=1) {
    const n=max(1,round(max(abs(x-u),abs(y-v))))
    for(let i=0;i<=n;i++) {
      const a=x+(u-x)*i/n,b=y+(v-y)*i/n
      for(let j=0;j<s;j++)dot(a+j,b,c)
    }
  }
  function oval(x,y,a,b,c) {
    for(let j=-floor(b);j<=floor(b);j++) {
      const d=round(a*sqrt(1-j*j/(b*b)))
      for(let i=-d;i<=d;i++)dot(x+i,y+j,c)
    }
  }
  function frond(x,y,dx,dy,p,q) {
    const tip=tint(p,q+1),upper=tint(p,q),underside=tint(p,q-1.5)
    line(x,y+1,x+dx,y+dy+1,underside)
    line(x,y,x+dx,y+dy,upper)
    line(x+dx*.18,y+dy*.18-1,x+.71*dx,y+.71*dy-1,upper)
    dot(x+dx*.68,y+dy*.68-1,tip)
    if(abs(dx)>3)line(x+.4*dx,y+.4*dy-2,x+.63*dx,y+.63*dy-2,tip)
    if(abs(dy)>abs(dx))line(x-1,y+.33*dy,x+.76*dx-1,y+.76*dy,upper)
  }
  // One airy bough. Each patch is a shaded spray of individual stepped
  // leaves, arranged like shingles with glimpses of sky between the fans.
  function bough(p,idx,low) {
    const fans=[]
    const n=low?8:21
    for(let i=0;i<n;i++) {
      const s=(i+.5)/n,a=i*2.4+.4*idx,r=sqrt(s)
      const dx=cos(a)*r,dy=sin(a)*r
      const x=w*(.49+dx*.36)
      const y=h*(.456+.272*dy+.123*dx*dx+.067*sin(a*2+idx))
      const radius=rr(.088,.163)*w
      fans.push({x,y,radius,q:5.9-dy*2.5-dx*1.4+rr(-.7,.7)})
    }
    fans.sort((a,b)=>b.y-a.y)
    for(const f of fans) {
      line(w*.5,h*.58,f.x,f.y,ink.bark[1],2)
      oval(f.x,f.y,f.radius*.76,f.radius*.58,tint(p,f.q-2.5))
    }
    for(const f of fans) {
      const {x,y,radius,q}=f
      for(let j=0;j<(low?23:83);j++) {
        const a=rr(0,tau),r=sqrt(rr()),dx=cos(a)*r,dy=sin(a)*r
        const value=q-.82*dx-2.08*dy-r*r*.52+rr(-1,1)
        const dir=dx+rr(-.5,.5)<0?-1:1
        frond(x+dx*radius,y+dy*radius*.76,dir*rr(1.5,5.4),dy*3+rr(-1,1.4),p,value)
      }
    }
  }
  function branchlet(x,y,dx,dy,scale,q,p) {
    const ex=x+dx,ey=y+dy
    line(x,y,ex,ey,tint(p,q-2),2)
    const k=dx>0?1:-1
    for(let i=0;i<13;i++) {
      const t=i/13,a=x+dx*t,b=y+dy*t
      const u=rr(4,11)*(1-t*.5)*scale
      line(a,b,a+k*u,b+u*1.14,tint(p,q-rr(0,2)),2)
      line(a,b,a+k*u*.74,b-u,tint(p,q+rr(0,2)),2)
    }
  }
  for(let i=0;i<8;i++) {
    const p=i===7?ink.fall:i>=5?ink.spring:ink.alder
    select('leaf'+i)
    bough(p,i,false)
    select('moss'+i)
    bough(i>3?ink.spring:ink.alder,i,true)
    select('needle'+i)
    const fir=ink.needle
    const bias=rr(-.16,.16)
    for(let j=0;j<16;j++) {
      const t=j/16,side=j%2?-1:1
      const x=64+rr(-7,7),y=46-t*35
      const dx=side*(54-t*29)*rr(.72,1.04)
      const dy=rr(10,20)+bias*dx*(1-t)
      line(x-1,y,x+dx,y+dy,fir[1],3)
      for(let k=0;k<8;k++) {
        const v=k*.118+.04
        const a=x+dx*v,b=y+dy*v
        const q=4+3.2*t-1.1*v-.025*dx+rr(-1,1)
        branchlet(a,b,side*rr(4,10),rr(8,16),.9,q-1.4,fir)
        branchlet(a,b-1,side*rr(4,10),rr(-8,2),.8,q+1,fir)
      }
    }
    select('spray'+i)
    const s=i>3?ink.alder:ink.spring
    for(let j=0;j<10;j++) {
      const left=rr(-24,24)
      const x=32+left,y=10+abs(left)*.45
      const l=rr(.72,1)*(.95-abs(left)/48)
      for(let k=0;k<12;k++) {
        const a=x+sin(k*.36+j+1)*1.3,b=y+k*6*l
        const q=6-k*.34+rr(-1,1)
        const dir=(k+j)%2?1:-1
        line(a,b,a,b+7*l,tint(s,q-2))
        frond(a,b,dir*rr(1,5),rr(2,5),s,q+(dir===1?0:1))
      }
    }
    select('tuft'+i)
    for(let j=0;j<14;j++) {
      const dir=j%2?1:-1
      const x=32+rr(-11,11),y=59
      const dx=dir*rr(4,19),dy=rr(-45,-17)
      for(let k=0;k<8;k++) {
        const t=k/8,u=(k+1)/8
        const a=x+dx*t,b=y+dy*t*(1.25-.25*t)
        const q=3+5*t+rr(-1.5,1.5)
        line(a,b,x+dx*u,y+dy*u*(1.25-.25*u),tint(s,q))
        frond(a,b,dir*rr(3,7),rr(-5,2),s,q)
        frond(a,b,-dir*rr(2,5),rr(-6,0),s,q)
      }
    }
    select('bark'+i)
    const wood=ink.bark
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
      const u=x+2*sin(y*.084+i)+sin(y*.22-x*.06)
      const q=5.36+1.65*sin(u*.56)+1.24*cos(u*.18+y*.03)+rr(-.8,.8)
      dot(x,y,tint(wood,q))
    }
    for(let j=0;j<103;j++) {
      const x=floor(rr(0,w)),y=floor(rr(0,h)),d=rr(3,29),dx=rr(-3,3)
      const q=rr(1.2,3.8)
      line(x,y,x+dx*.7,y-d*.65,tint(wood,q),2)
      line(x+dx*.7,y-d*.65,x+dx-2,y-d,tint(wood,q))
      line(x-1,y,x+dx*.7-1,y-d*.65,tint(wood,q+4))
    }
    for(let j=0;j<3;j++) {
      const x=rr(7,w-7),y=rr(21,h-19)
      oval(x,y,5,12,wood[2]);oval(x+1,y-1,4,11,wood[6])
      oval(x,y+1,3,8,wood[3]);oval(x,y+1,2,4,wood[1])
      line(x-1,y+8,x+1,y+7,wood[8]);line(x-5,y,x-5,y-4,wood[8])
    }
    for(let j=0;j<24;j++) {
      const x=rr(0,w),y=rr(0,h)
      for(let n=0;n<3;n++) {
        const a=x+rr(-4,4),b=y+rr(-7,7)
        oval(a,b,rr(1,3),1,ink.alder[3])
        dot(a,b-1,tint(ink.alder,rr(5,7)))
      }
    }
  }
  for(let i=0;i<4;i++) {
    select('pod'+i)
    for(let j=0;j<3;j++) {
      const x=24+(j-1)*rr(10,16),y=rr(19,47)
      line(24,3,x,y,ink.bark[2],2)
      for(let k=0;k<6;k++) {
        const a=x+sin(k*2.2)*2,b=y+k*3
        oval(a,b,3,3,ink.rust[2]);oval(a-1,b-1,2,2,ink.rust[5])
        dot(a,b-1,ink.rust[9])
      }
      frond(x,y-4,j===0?5:-5,4,ink.spring,8)
    }
    select('lichen'+i)
    for(let j=0;j<7;j++) {
      const x=rr(10,34),y=rr(12,64),s=rr(3,9)
      const p=ink.rust
      oval(x,y,s,.45*s,p[0]);oval(x,y-1,s,.43*s,p[6])
      oval(x,y-2,.88*s,.35*s,p[3]);oval(x,y-3,s*.73,s*.32,p[5])
      line(x-s*.65,y+s*.15,x+s*.53,y+s*.15,p[8])
      dot(x-s*.51,y-2,p[10])
    }
    select('spoon'+i)
    const x=16,p=i===1?ink.rust:i===2?ink.bark:ink.ash
    line(x-2,0,x-2,19,ink.red[1],6)
    line(x-1,0,x-1,18,ink.red[7],4)
    for(let j=0;j<4;j++) line(x-1,j*4,x+2,j*4+2,ink.red[10])
    for(const side of [-1,1]) {
      line(x,9,x+side*9,6,ink.red[2],3)
      line(x+side*9,6,x+side*8,10,ink.red[5],3)
      line(x+side*8,10,x,9,ink.red[8],2)
      line(x+side*4,10,x+side*6,18,ink.red[5],2)
    }
    oval(x,21,5,6,p[0]);oval(x,21,4,5,p[7])
    line(x-3,22,x-3,57,p[0],7); line(x-2,22,x-2,57,p[6],5)
    line(x-2,23,x-2,55,p[10],1);line(x,35,x,53,p[8])
    oval(x,21,2,3,p[1]);line(x,17,x,20,ink.red[7],2)
    oval(x,65,11,17,p[0]);oval(x,65,10,16,p[8])
    oval(x,65,8,13,p[3]);oval(x+1,67,7,11,p[6])
    line(x-8,60,x-8,68,p[11],2);line(x+5,71,x+3,75,p[9],2)
    line(x-7,57,x-5,54,p[10],2)
    line(x-4,63,x,59,p[8],2)
    line(x-2,73,x+2,73,p[7],2)
    if(i===2) {
      line(x-3,61,x-2,59,ink.needle[8])
      line(x-3,38,x-3,42,ink.needle[7]);dot(x-3,39,ink.ash[11])
      oval(x,80,2,3,ink.needle[6]);dot(x,82,ink.ash[11])
    }
    if(i===3) {
      line(x-4,26,x-4,33,ink.red[2],9)
      for(let j=0;j<3;j++)line(x-4,26+2*j,x+4,27+2*j,ink.red[8])
    }
  }
  context.putImageData(layer,0,0)
}

// Grow each branch along a bent centre line. The local plane follows the
// tangent at each joint, so a horizontal bough has a full cross section.
// The underbelly is indigo, the sun shoulder a thin strip of ash.
const light=['#9d8eb6','#af9dbd','#d1b2af','#e5c5b4','#fce0b9','#ffeecc',white]
function twig(kit,map,nodes,n,seed) {
  let last
  for(let j=0;j<nodes.length;j++) {
    const [x,y,z,r]=nodes[j],a=nodes[max(0,j-1)],b=nodes[min(nodes.length-1,j+1)]
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
    const m=hypot(dx,dy,dz),l=hypot(dx,dy)||1
    const ux=dy/l,uy=-dx/l,vx=-dz*uy/m,vy=dz*ux/m,vz=-l/m
    const next=[]
    for(let k=0;k<n;k++) {
      const theta=k*tau/n+seed*.28
      const u=cos(theta),v=sin(theta)
      const px=u*ux+v*vx,py=u*uy+v*vy,pz=v*vz
      const rad=r*(1+.08*sin(k*2.44+j*.56+seed))
      next.push({p:[x+rad*px,y+rad*py,z+rad*pz],q:3+2*py-1.92*px-.61*pz})
    }
    if(last) for(let k=0;k<n;k++) {
      const f=(k+1)%n
      const q=round((next[k].q+next[f].q)*.5)
      kit.quad(last[k].p,last[f].p,next[f].p,next[k].p,
        light[q],map,tiles['bark'+((seed+k+j)&7)])
    }
    last=next
  }
}

function tree(kit,map,terrain,{x,z,size,seed,type}) {
  const rr=rng(Math.imul(seed,2654435761))
  const snag=type==='snag',pine=type==='pine',hero=type==='spoons'
  const y=terrain.ground(x,z)
  const ground=(u,v)=>(terrain.ground(x+size*u,z+size*v)-y)/size
  const limb=(nodes,n=5)=>twig(kit,map,nodes,n,floor(rr(0,8)))
  function card(key,u,v,w,a,b,rake,spin,bend,ink=white) {
    const horizontal=cos(spin)*a*.5,near=-sin(spin)*a*.5
    const rise=cos(rake)*b*.5,back=sin(rake)*b*.5
    const q=back*cos(spin),p=back*sin(spin)
    kit.quad([u-horizontal+p,v-rise,w-near+q],[u+horizontal+p,v-rise,w+near+q],
      [u+horizontal-p,v+rise,w+near-q],[u-horizontal-p,v+rise,w-near-q],
      ink,map,tiles[key],bend)
  }
  const variant=()=>floor(rr(0,8))
  const spray=()=>rr()<.13?'spray'+variant():'moss'+variant()
  kit.frame(x,y,z,0,size,()=>{
    const sign=rr()>.5?-1:1
    const width=pine?.034:hero?.075:rr(.043,.059)
    const u=hero?-.024:sign*rr(.019,.052),v=rr(-.032,.016)
    const trunk=[[0,-.062,0,width*1.86],[0,.043,0,width*1.18],
      [u*.37,.18,v*.25,width*.9],[u,.315,v,width*.85],
      [u*.86,.397,v*.43,width*.99],[u*.14,.52,-v*.4,width*.62],
      [u*.48,.68,v*.4,width*.37],[u*.13,pine?.97:.81,v*.72,width*.064]]
    if(snag) trunk.splice(5,3,[u*1.1,.51,v+.05,width*.62],[u*.74,.59,v+.05,width*.53],[u*.62,.61,v+.04,width*.1])
    if(pine)for(const pt of trunk){pt[0]*=.31;pt[2]*=.31}
    limb(trunk,hero?9:7)
    // Broad runs of root that climb slopes, with a fern at each ankle.
    for(let j=0;j<7;j++) {
      const a=tau*(j+rr(-.14,.14))/7
      const reach=rr(.113,.197)*(hero?1.43:1)
      const pt=(t,h,r)=>{
        const f=a+.14*sin(t*5),X=t*reach*cos(f),Z=t*reach*sin(f)
        return [X,h+ground(X,Z),Z,r]
      }
      const [X,Y,Z]=pt(.7,.018,.016)
      limb([pt(.13,rr(.09,.158),width*.51),pt(.39,.033,.034),pt(.7,.006,.018),pt(1,-.027,.004)],4)
      card('tuft'+variant(),X,Y+.009,Z,.127,.084,.49,rr(-.9,.9),.004)
      if(j%2===0) card('moss'+variant(),X*.82,Y+.006,Z*.82,.093,.042,.6,rr(-.4,.4),.002)
    }
    // Clusters of amber bracket fungi interrupt the dark face of the trunk.
    if(!pine)for(let j=0;j<3;j++) {
      const h=rr(.07,.31),f=h/.315,side=j===1?-.7:.8
      card('lichen'+floor(rr(0,4)),u*f+width*side,h,v*f+width*.77,.056,.082,.1,.28*side,0)
    }
    const crownKind=hero?7:rr()<.27?5:floor(rr(0,5))
    // Prune back the canopies over the pointer and the listening tree.
    // Leave Eda a clear line of sight to all fourteen spoons.
    const offset=x===-13.7&&z===20.7?-.17:x===17.9&&z===16.8?.095:0
    const canopy=(a,b,c,s,under,key)=>{
      card('leaf'+key,a,b,c,s,s*.74,rr(.43,.75),rr(-.45,.45),.015,under?'#a4baba':'#faf8d8')
      card('leaf'+(hero?7:(key+1)%7),a-s*.15,b+s*.052,c+s*.044,
        s*.67,s*.46,.61,.21,.011,under?'#bcc9b0':white)
      if(!under)card('leaf'+(hero?7:key),a+s*.12,b+s*.129,c-s*.13,
        s*.77,s*.49,.65,-.29,.014)
    }
    if(pine) {
      const h=rr(.32,.43)
      for(let j=0;j<10;j++) {
        const t=j/10,sz=.51*(1-.77*t)
        const y=h+t*(1-h),turn=j*2.4
        for(let k=0;k<4;k++) {
          const a=turn+k*1.57,d=sz*rr(.12,.21)
          card('needle'+variant(),cos(a)*d,y+rr(-.01,.021),sin(a)*d,sz*rr(.73,.92),sz*.45,
            rr(.29,.64),.57*sin(a),.014,k===0?'#a3b0c8':white)
        }
      }
      for(let j=0;j<5;j++) {
        const a=j*2.36,f=.28+j*.108,d=.16-j*.019
        limb([[0,f,0,.014],[d*cos(a)*.71,f-.018,d*sin(a)*.71,.008],
          [d*cos(a),f+.014,d*sin(a),.004]],4)
        card('needle'+variant(),d*cos(a),f+.033,d*sin(a),.24,.133,.42,.16,.016)
      }
      card('needle'+variant(),0,.932,0,.146,.19,.25,0,.009)
      return
    }
    const n=hero?9:snag?5:7
    for(let j=0;j<n;j++) {
      const a=tau*(j+rr(-.21,.21))/n
      const reach=rr(.156,.263)*(hero?1.32:snag?.82:1)
      const X=u+cos(a)*reach+offset,Z=v+sin(a)*reach
      const f=snag?rr(.457,.72):rr(.56,.774)+(hero?.05:0)
      const pole=trunk[snag?3+j%2:4]
      const bend=rr(-.16,.16)
      const fork=[X*.66+u*.34+bend*.13,pole[1]+(f-pole[1])*.47,Z*.69+v*.31-.018,.015]
      const joint=[fork[0]*.4+X*.6,fork[1]*.56+f*.44,fork[2]*.55+Z*.45,.011]
      limb([[pole[0],pole[1]-.035,pole[2],.029],
        [u+cos(a-.21)*.068+offset*.34,pole[1]+.042,v+sin(a-.21)*.064,.022],
        fork,joint,[X,f,Z,.005]])
      const tip=[X+.091*cos(a+.8),f+.092,Z+.099*sin(a+.8),.002]
      limb([fork,[(tip[0]+fork[0])*.5,f-.008,(tip[2]+fork[2])*.5,.011],tip],4)
      const under=sin(a)>.5&&f<.62
      card(spray(),fork[0],fork[1]-.005,fork[2]+.014,.091,.073,.34,.12,.003)
      if (!snag) {
        const s=rr(.254,.367)
        canopy(X,f+.06,Z,s,under,crownKind)
        canopy(tip[0],tip[1],tip[2],s*.64,false,(hero?7:variant()%7))
        if(j%3===0 || rr()<.31)card('pod'+floor(rr(0,4)),X,f-.043,Z+.071,.053,.089,.13,.03,[.012,.012,0,0])
        const low=rr(.095,.198)
        if (!hero&&j%2===1)card('spray'+variant(),X,f-.064,Z+.039,.099,low,.04,.1,[.013,.013,.002,.002])
      } else {
        card('spray'+variant(),fork[0],fork[1]-.075,fork[2]+.023,.102,.214,.09,.11,[.015,.015,.002,.002])
        if(j%3===0)canopy(X,f+.02,Z,.121,true,variant()%5)
        card('lichen'+j%4,joint[0],joint[1],joint[2]+.011,.044,.078,.04,.11,.001)
      }
    }
    if(snag) return
    for(let j=0;j<5;j++) {
      const a=j*tau/5,d=j?.128:0
      canopy(cos(a)*d+offset,j?rr(.773,.834):.87,sin(a)*d,rr(.28,.36),false,crownKind)
    }
    if(hero) {
      // The collector ties a red line high on the twig. The carved handle
      // hangs on a second knot just above the blade of light on the bowl.
      for(const side of [-1,1]) {
        const arm=[[u,.284,v,.034],[side*.114,.385,.104,.029],
          [side*.246,.39,.149,.021],[side*.327,.43,.168,.013],[side*.396,.481,.168,.004]]
        limb(arm,7)
        limb([arm[2],[side*.3,.478,.129,.017],[side*.38,.534,.16,.004]])
        canopy(side*.373,.548,.137,.22,false,7)
        for(let j=1;j<arm.length;j++) {
          const [a,b,c]=arm[j]
          card('moss'+variant(),a,b+.012,c+.015,.145,.055,.56,.03,.007)
        }
        for(let j=0;j<7;j++) {
          const i=j<3?1:j<5?2:3
          const t=j<3?.06+j*.354:j<5?.18+(j-3)*.51:.24+(j-5)*.55
          const [a,b,c]=arm[i].map((s,k)=>s+(arm[i+1][k]-s)*t)
          const h=rr(.137,.178),lean=.009*side*sin(j*1.8+1)
          const w=.0225,kind=j===2&&side===1?2:(j%2===0?3:j%3?1:0)
          const bottom=b-h,front=c+.027
          kit.quad([a-w+lean,bottom,front],[a+w+lean,bottom,front],
            [a+w,b+.012,front],[a-w,b+.012,front],white,map,tiles['spoon'+kind],[.009,.009,0,0])
          if(j%3===1) kit.glow(a+lean,bottom+.032,c+.042,.064,'#ffab36',.39)
          if(kind===2) kit.glow(a+lean,bottom+.004,c+.042,.035,'#63fbec',.58)
        }
      }
    }
  })
}

export function buildTrees(kit,terrain) {
  const map=kit.texture('Alder beds and hanging spoons',W,H,paint)
  for(const t of terrain.trees) tree(kit,map,terrain,t)
}
