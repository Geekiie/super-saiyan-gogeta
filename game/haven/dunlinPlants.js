// Dunlin • the winter pear terraces and Wick End's spoon trees.
// Local metre ratios. The town kit owns the instance frame, the cutout batch,
// wind and shadows. Pigment, crown shape and branch growth are reproducible
// independently of the order in which the town is streamed.
const {sin,cos,PI,sqrt,abs,min,max,round,floor}=Math
const tau=PI*2
const random=seed=>(a=0,b=1)=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return a+(b-a)*seed/4294967296
}
const white='#ffffff'
const pigments={
  // Violet underpaint through the last lemon flecks on the lit rims.
  pear:   '312038 582440 822747 b73b32 d35323 ee7625 f89d30 ffbe4c ffd465 ffeb9c',
  leaf:   '222338 343446 50513c 756738 998936 b3b12b d3ca3e e7dc5a fbe96c fff5a9',
  ruby:   '301d38 4f1e45 832044 a92d3e d8373b ee4c38 ff6636 ff9339 ffb85a ffe989',
  alder:  '16213a 153147 1f4d4a 275f49 357d4a 559d45 7fba4c a9d25a d6ea7b fcf5ad',
  fir:    '171732 182644 193953 164754 1a615e 308369 52976b 76b460 a2c769 e6e991',
  moss:   '1c2432 263235 304a43 4c6733 728434 94a63a b9c33d e1d753 f5e261 fff2a8',
  poppy:  '511f35 701a2a a8252a c72c20 da3123 eb2923 ff4730 ff663b ff8b51 fff079',
  pearl:  '392435 4a3e59 736383 a77089 d99a87 e3bd97 f6cf93 ffe6bc fff5d6 ffffe6',
  seed:   '231936 382039 60302c a75627 cf7624 f29b2a f2c138 ffe05c ffec95 ffffdc',
  bark:   '211832 382139 452538 5e3334 754438 8e5340 a76644 be8557 d2985c e8bc79',
}
const color={}
for(const [name,row] of Object.entries(pigments)) {
  color[name]=row.split(' ').map(hex=>{
    const n=parseInt(hex,16)
    return (0xff000000|((n&255)<<16)|(n&65280)|(n>>>16))>>>0
  })
}
const atlasW=1024,atlasH=464
const rects={}
const tile=(name,x,y,w,h)=>{rects[name]=[x/atlasW,1-(y+h)/atlasH,(x+w)/atlasW,1-y/atlasH]}
// 12 wide cells per row. Keeping them on an eight-pixel grid prevents
// adjacent colors from leaking at the first three mip levels.
const crowns=['pear','leaf','ruby','alder','fir','moss']
for(let i=0;i<crowns.length;i++)for(let j=0;j<4;j++)
  tile(crowns[i]+j,(i%3*4+j)*80,floor(i/3)*72,80,72)
// Tall trees at the edge of the valley can frame the near camera when
// walking the outside of town. A second density keeps the pixels in scale.
for(let i=0;i<5;i++) tile(crowns[i]+'Tall',i*200,312,200,152)
for(let j=0;j<4;j++){
  tile('shrub'+j,j*64,144,64,48)
  tile('grass'+j,256+j*48,144,48,32)
  tile('poppy'+j,448+j*48,144,48,48)
  tile('reed'+j,640+j*64,144,64,96)
  tile('fruit'+j,896+j*32,144,32,48)
}
for(let j=0;j<4;j++)tile('bark'+j,j*32,208,32,96)
for(let j=0;j<3;j++)tile('spoon'+j,144+j*24,192,24,64)
for(let j=0;j<4;j++) {
  tile('russet'+j,224+j*40,200,40,40)
  tile('olive'+j,224+j*40,248,40,40)
  tile('clover'+j,400+j*64,248,64,48)
}

function paint(ctx,w,h) {
  const layer=ctx.createImageData(w,h)
  const pixels=new Uint32Array(layer.data.buffer)
  const rr=random(145872)
  let ox,oy,width,height
  function region(key) {
    const [u,b,r,t]=rects[key]
    ox=round(u*w); oy=round((1-t)*h)
    width=round((r-u)*w); height=round((t-b)*h)
  }
  const shade=(pal,i)=>pal[min(9,max(0,round(i)))]
  function dot(x,y,col) {
    x=round(x); y=round(y)
    if(x>=0&&x<width&&y>=0&&y<height)pixels[(oy+y)*w+ox+x]=col
  }
  function line(x,y,u,v,col,s=1) {
    const dx=u-x, dy=v-y, steps=max(1,Math.ceil(max(abs(dx),abs(dy))))
    for(let j=0;j<=steps;j++) {
      const xx=x+dx*j/steps, yy=y+dy*j/steps
      for(let k=0;k<s;k++)dot(xx+k,yy,col)
    }
  }
  function oval(x,y,rx,ry,col) {
    x=round(x); y=round(y)
    for(let i=-floor(ry);i<=ry;i++){
      const a=round(rx*sqrt(1-i*i/(ry*ry)))
      for(let j=-a;j<=a;j++)dot(x+j,y+i,col)
    }
  }
  // A cluster has several smaller scalloped faces. Each leaf shares the
  // group's light direction, but the tip can catch a second reflected color.
  function leaf(x,y,dx,dy,pal,t) {
    const c=shade(pal,t),low=shade(pal,t-1),tip=shade(pal,t+1)
    const a=x+dx*.6,b=y+dy*.6
    line(x,y,x+dx,y+dy,low)
    line(x,y-1,a,b-1,c)
    dot(a,b,c)
    dot(x+dx,y+dy-1,tip)
    if(abs(dx)>2)dot(a,b-2,tip)
    else dot(x+dx*.5-1,y+dy*.5,c)
  }
  function crown(kind,k) {
    const pal=color[kind], pine=kind==='fir'
    const bush=kind==='shrub'
    const p=bush?color.alder:pal
    const sx=width*.5,sy=height*.5
    const tall=width>100
    const lobes=[]
    for(let i=0;i<13;i++) {
      const side=i<9
      const a=side?tau*i/9+rr(-.1,.1):tau*(i-9)/4+.64
      const x=cos(a)*(side?.62:.24)
      const y=sin(a)*(side?.52:.16)
      const r=rr(.25,.4)*(side?1:1.13)
      const w=pine?1+y*.34:1
      const u=(sx-.5)+sx*x*w*.88,v=sy*(.98+(bush?.82:1)*y+.22*x*x)
      lobes.push({u,v,r:sx*r*(pine?.77:.92)*(tall?.94:1),tint:rr(-.7,.65)})
    }
    lobes.sort((a,b)=>b.v-a.v)
    for(const {u,v,r} of lobes)oval(u,v,r*.9,r*.74,p[1])
    for(const {u,v,r,tint} of lobes) {
      const base=4.6+tint+((sy-v)*.116+(sx-u)*.048)*(tall?.45:1)
      oval(u,v,r*.9,r*.74,shade(p,base-1.5))
      for(let n=0;n<(tall?276:60);n++) {
        const a=rr(0,tau),d=sqrt(rr())
        const x=cos(a)*d,y=sin(a)*d
        const directed=base-(x*.85+y*1.85)-d*d*.59+rr(-.86,.83)
        const xx=u+x*r,yy=v+y*r*.85
        const dx=rr(1,3.9)*(x>.15?1:-1),dy=rr(-1.7,2.2)+y*.93
        leaf(xx,yy,dx,pine?dy*1.7+1:dy,p,directed)
      }
    }
    if (bush) {
      for(let i=0;i<18;i++){
        const a=rr(0,tau),r=sqrt(rr())
        const u=sx+sx*.79*r*cos(a),v=sy+sy*.73*r*sin(a)
        const pal=k%2===0?color.pearl:color.poppy
        oval(u,v+1,2,2,p[1]); oval(u,v,2,1,pal[6]);oval(u,v,1,2,pal[7])
        dot(u,v,color.seed[7]);dot(u-1,v-1,pal[9])
      }
    }
    // Individual teeth and flecks on the canopy's sunlit silhouette.
    for(let x=4;x<width-4;x++){
      for(let y=0;y<height;y++){
        const i=(oy+y)*w+ox+x
        if(!pixels[i])continue
        if(rr()<.45&&y<sy)dot(x,y,shade(p,rr(7,9)))
        break
      }
    }
  }
  for(const k of [0,1,2,3]) {
    for(const kind of [...crowns,'shrub']) {
      region(kind+k)
      crown(kind,k)
    }
    region('bark'+k)
    for(let x=0;x<width;x++) {
      const t=rr(3,6)+1.66*cos(x*.29)
      for(let y=0;y<height;y++)dot(x,y,shade(color.bark,t+rr(-.53,.53)))
    }
    for(let j=0;j<72;j++) {
      const x=rr(1,31),y=rr(5,96)
      const bright=rr(0,1)>.7, t=bright?rr(5,7):rr(1,4)
      line(x,y,x+rr(-2,2),y-rr(2,24),shade(color.bark,t),rr()>.8?2:1)
    }
    for(let j=0;j<4;j++) {
      const x=rr(1,31),y=rr(2,95)
      oval(x,y,2,4,color.bark[2])
      oval(x,y,1,2,color.bark[5])
      dot(x-2,y-1,color.bark[6])
    }

    // Bowed culms, clumps of rushes and upright poppies. The sprite root
    // is narrow so a card can emerge from cracks in steps or a grassy bank.
    for(const kind of ['grass','poppy','reed']) {
      region(kind+k)
      const rush=kind==='reed'
      const p=k%2===0?color.alder:color.moss
      const base=height-1
      const stalks=rush?36:26
      for(let j=0;j<stalks;j++){
        const v=rr(.19,.89)*(kind==='poppy'?.55:1)
        const u=rr(-.46,.46)
        const x=width*.5+width*u,y=base-height*v*(1-u*u)
        const r=width*.5+width*u*rr(.14,.86)
        const shadeIndex=rr(3,7)+(rush?.45:0)
        const mx=x*.34+r*.66, my=y*.68+base*.32-rr(0,height*.11)
        line(r,base,mx,my,shade(p,shadeIndex-2),2)
        line(mx,my,x,y,shade(p,shadeIndex))
        line(mx,my,x*.85+mx*.15,y*.85+my*.15,shade(p,shadeIndex+1))
        if(rr()>.5)line(x,y,(mx+x)*.5,(my+y)*.5,shade(p,shadeIndex+2))
      }
      if (rush) {
        for(let j=0;j<4;j++) {
          const x=width*(.2+j*.17)+rr(-3,3),y=rr(6,32)
          line(width*.5+(x-width*.5)*.67,base,x,y,color.moss[6],2)
          line(x,y+2,x-1,y+18,color.bark[1],4)
          line(x,y+2,x-1,y+17,color.bark[6],2)
          line(x,y+2,x-1,y+11,color.seed[6])
          dot(x+1,y+1,color.seed[8])
        }
      } else if(kind==='poppy') {
        for(let j=0;j<5;j++) {
          const x=7+j*8+rr(-2,2),y=rr(5,23)
          const root=x*.78+width*.11
          line(root,base,x,y,p[5])
          leaf((root+x)*.5,(base+y)*.5,j%2===0?5:-5,-3,p,4)
          const f=k===3?color.pearl:color.poppy
          oval(x,y+1,3,2,f[3])
          oval(x-2,y,2,2,f[6]);oval(x+2,y-1,2,2,f[7])
          oval(x,y-1,1,1,p[0]);dot(x,y,color.seed[8]);dot(x-3,y-2,f[8])
        }
      }
    }
    region('fruit'+k)
    for(let j=0;j<2+(k%2);j++) {
      const x=j===2?16:8+15*j,y=rr(14,29)+(j===2?9:0)
      line(16,0,x,y,color.bark[2],2)
      leaf(x-1,y-7,j%2?6:-5,-4,color.leaf,6)
      const p=color.seed
      oval(x,y,4,7,p[2]);oval(x,y+3,6,5,p[2])
      oval(x-1,y,3,6,p[5]);oval(x,y+2,5,4,p[5])
      oval(x-1,y+1,4,3,p[6]);oval(x-2,y,2,3,p[7])
      dot(x-2,y-2,p[9]);dot(x-3,y,p[9]);dot(x+1,y+6,p[3])
    }
  }
  for(let k=0;k<3;k++) {
    region('spoon'+k)
    const dry=k!==1, p=color.bark, q=color.seed
    line(12,0,12,15,q[3],2)
    line(11,0,11,15,q[7])
    oval(12,16,3,4,p[1]); oval(12,16,2,3,dry?q[5]:p[3])
    line(10,15,10,43,p[1],5);line(10,17,10,41,dry?q[7]:p[3],3)
    line(10,18,10,42,dry?q[9]:p[5]);dot(11,16,p[1])
    oval(12,49,8,11,p[1]); oval(11,49,7,10,dry?q[7]:p[5])
    oval(12,48,5,8,dry?q[4]:p[2]); oval(13,50,4,6,dry?q[6]:p[4])
    line(6,45,6,51,dry?q[9]:p[7]);line(8,55,10,57,dry?q[8]:p[7])
    if(!dry){
      line(11,23,11,29,color.fir[6])
      line(11,24,11,26,color.pearl[9])
      oval(10,32,1,2,color.fir[6]);dot(10,31,color.pearl[9])
      line(8,47,9,45,color.pearl[8]);dot(10,45,color.pearl[9])
    }
  }
  for(let k=0;k<4;k++)for(const kind of ['olive','russet']) {
    region(kind+k)
    for(let j=0;j<(k===0?3:6+k*3);j++) {
      const a=rr(0,tau),d=sqrt(rr())*13
      const x=20+cos(a)*d,y=20+sin(a)*d
      const rotation=rr(0,tau),u=cos(rotation)*5,v=sin(rotation)*4
      const pal=kind==='olive'?color.moss:(j%2?color.pear:color.ruby)
      leaf(x+.5,y+1,u,v,pal,1.5)
      leaf(x,y,u,v,pal,rr(4,7.5))
    }
  }
  // Squat rosettes break up the right angle where a rush or tall stalk
  // meets the soil. Keep their midribs close to the clump's root.
  for(let k=0;k<4;k++){
    region('clover'+k)
    for(let j=0;j<52;j++) {
      const x=rr(7,57),y=rr(15,38)
      const a=rr(-1.45,1.45)
      const u=sin(a)*5,v=-cos(a)*9
      const pal=j%3?color.alder:color.moss
      const t=rr(3,6.5)+(24-y)*.06
      line(x,45,x+u,y+v,shade(pal,t-2),2)
      leaf(x,y+2,u,v,pal,t-2)
      leaf(x-1,y,u,v,pal,t)
    }
  }
  for(const kind of crowns.slice(0,5)) {
    region(kind+'Tall')
    crown(kind,0)
  }
  ctx.putImageData(layer,0,0)
}

// A small tapered limb follows its actual joints, including at the roots.
// We keep the cross sections level so branch sections share ring vertices.
const wood=['#9e8498','#be9b8e','#e0b78c','#e6c698','#dfae96','#f0c38b','#ffffff']
function branch(quad,points,tex,k,n=5) {
  const a0=k*2.2
  const ring=(p,yaw)=>[p[0]+cos(yaw)*p[3],p[1],p[2]+sin(yaw)*p[3]]
  for(let j=0;j<n;j++) {
    const a=a0+tau*j/n,b=a0+tau*(j+1)/n
    const ink=wood[round(3-2*cos((a+b)*.5)-sin((a+b)*.5))]
    for(let i=1;i<points.length;i++) {
      const l=points[i-1],u=points[i]
      quad(ring(l,b),ring(l,a),ring(u,a),ring(u,b),ink,tex,rects['bark'+k])
    }
  }
}

export function plant(kit,{type,seed=0,spoons=false,far=false,ground,x=0,z=0,size=1,yaw=0}) {
  const {texture}=kit
  let quad=kit.quad
  const tex=texture('dunlinOrchard',atlasW,atlasH,paint)
  const hash=Math.imul(seed^0x4bf9273,0x9e3779b1)
  const rr=random(hash^(hash>>>16))
  const v=()=>floor(rr(0,4))
  // Positive rake tips the top away from camera. Different cards can be
  // seen from the arch and the wharf. Their normals admit high evening sun.
  function card(name,x,y,z,w,h,yaw,rake,wind,ink=white) {
    const c=cos(yaw),s=sin(yaw)
    const a=w*.5*c,b=-w*.5*s
    const u=sin(rake)*h*.5,p=u*s,q=u*c,r=cos(rake)*h*.5
    quad([x-a+p,y-r,z-b+q],[x+a+p,y-r,z+b+q],
      [x+a-p,y+r,z+b-q],[x-a-p,y+r,z-b-q],
      ink,tex,rects[name],wind)
  }
  if(type==='reed'||type==='grass'||type==='poppy') {
    const reed=type==='reed',short=type==='grass',amt=reed?.045:.094
    const w=reed?.85:short?1.8:1.2
    const base=rr(-.16,.16)
    for(let i=0;i<(far?2:3);i++) {
      const h=i?rr(.62,.96):1.08, yaw=base+(i===2?-.66:i*.72)
      const z=i?rr(-.22,.22):0
      card(type+v(),rr(-.11,.11),h*.46,z,w*h,h,yaw,rr(.06,.32),amt*h,
        i?'#e6dac9':white)
    }
    if(!far)card('clover'+v(),0,.086,.105,w*.97,.316,base,.77,amt*.2)
    return
  }
  if(type==='shrub'||type==='hedge') {
    const hedge=type==='hedge'
    const n=far?3:7
    for(let j=0;j<n;j++){
      const a=tau*j/n+.36,dist=j?.36:0,h=j?rr(.54,.84):1.02
      const x=dist*cos(a),z=dist*sin(a)
      card((hedge?'alder':j%3?'shrub':'moss')+v(),x,h*.46,z,h*1.42,h,
        j?rr(-.78,.78):0,rr(.08,.39),.025,j?'#ede8c7':white)
    }
    return
  }
  const pear=type==='pear',pine=type==='cypress'
  if(!far&&ground) {
    // Warp just the buttress roots and grass clumps to the canal ramps.
    const y=ground(x,z),s=sin(yaw)*size,c=cos(yaw)*size
    const height=(dx,dz)=>(ground(x+dx*c+dz*s,z+dz*c-dx*s)-y)/size
    const root=p=>{
      if(p[1]>.15)return p
      return [p[0],p[1]+height(p[0],p[2])*min(1,(.15-p[1])*10),p[2]]
    }
    quad=(a,b,c,d,...f)=>kit.quad(root(a),root(b),root(c),root(d),...f)
    // Small fallen leaf piles sit flush on the paving. The scattered
    // outliers trail the prevailing wind away from the roots.
    const fall=random(hash^0x43e21b1)
    for(let i=0;i<17;i++) {
      const a=tau*i*.618+fall(-.28,.28)
      const d=i<10?fall(.104,.15):fall(.16,.23)
      const angle=fall(0,tau),r=fall(.037,.064)
      const X=cos(a)*d+(i<10?0:fall(.05,.13)),Z=sin(a)*d
      const u=cos(angle)*r,w=sin(angle)*r
      const p=(dx,dz)=>[X+dx,height(X+dx,Z+dz)+.012/size,Z+dz]
      const key=(pear?'russet':'olive')+(i<10?1+i%3:i%2)
      kit.quad(p(-u+w,u+w),p(u+w,u-w),p(u-w,-u-w),p(-u-w,-u+w),white,tex,rects[key])
    }
  }
  const cx=rr(-.039,.039),cz=rr(-.023,.023),bark=v()
  const hue=rr()
  const crown=pear?(hue<.33?'ruby':hue<.55?'pear':'leaf'):(pine?'fir':'alder')
  const spray=()=>far&&size>7.5 ? crown+'Tall' : crown+v()
  if(far) {
    const mid=pine?.036:.048
    branch(quad,[[0,-.08,0,mid*2.05],[cx*.5,.137,cz*.5,mid],
      [cx,.68,cz,.017]],tex,bark,5)
    for(let j=-1;j<=1;j++) {
      const root=j%2?'shrub':'moss'
      card(root+v(),j*.092,.043,.044,j?.138:.187,.109,j*.542,.35,.004,'#bfd2a5')
    }
    if(!pine) {
      card(spray(),cx-.102,.553,cz+.045,.341,.283,.24,.35,.011,'#d2c3ac')
      card(spray(),cx+.086,.576,cz-.044,.322,.317,-.18,.31,.015,'#cfb3bd')
    }
  } else {
    const width=pine?.036:pear?.045:.051
    branch(quad,[[0,-.045,0,width*2.46],[0,.066,0,width],
      [-cx*.24,.243,cz*.4,width*.92],[cx,.385,cz,width*(pear?.81:1.26)],
      [cx*.63,.51,cz,width*.65],[cx,.765,cz,.015]],tex,bark,7)
    for(let j=0;j<6;j++) {
      const a=tau*j/6+rr(0,.33)
      const t=rr(.078,.123)
      const p=[t*cos(a),-.018,t*sin(a),.021]
      const ankle=[.062*cos(a),.024,.062*sin(a),.025]
      const joint=[.026*cos(a+.26),rr(.08,.15),.026*sin(a+.26),.016]
      branch(quad,[p,ankle,joint],tex,(bark+1)%4,4)
      const h=.069+.02*sin(a*6)
      card('grass'+j%4,p[0],h*.47,p[2],h*1.84,h,.46*cos(a),.21,.005)
    }
  }
  // Pollarded alder shoots grow out of a single broad wooden knot. Pear
  // boughs spread at a lower angle. Cypress fans stay close to the leader.
  const stems=far?5:7
  for(let j=0;j<stems;j++) {
    const angle=tau*(j+rr(-.14,.14))/stems
    const edge=rr(.83,1.08)*(pear?.244:.192)
    const t=j/stems
    const u=pine?.065*(1-t):edge
    const x=cx+u*cos(angle),z=cz+u*sin(angle)
    let y=pine?.38+.52*t:rr(.57,.765)+(pear?-.04:.01)
    if(spoons&&z>0)y+=.065
    if(!far&&!pine) {
      const joint=[cx+u*cos(angle+.23)*.78,pear ? .436 : .54,cz+u*sin(angle+.23)*.74,.013]
      const tip=[x,y,z-.038,.005]
      const base=[cx,pear?.31+rr(-.034,.07):.39,cz,.02]
      branch(quad,[base,joint,tip],tex,(bark+j)%4,4)
      const fork=[x+.076*cos(angle+1.05),y+.016,z-.048+.055*sin(angle+1.05),.004]
      branch(quad,[joint,fork],tex,bark,4)
    }
    const d=pine?rr(.27,.335)*(1-t*.58):rr(.31,.421)
    const lo=pine?d*1.54:d*.99
    const baseInk=j%3?'#efd6c5':'#d8bbc5'
    const yaw=rr(-.18,.18)
    card(spray(),x,y,z,d,lo,yaw,rr(.32,.43),.009,baseInk)
    card(spray(),x-.026,y+.048,z-.078,d*.98,lo*.92,yaw+.25,.49,.014)
    if(far&&j<2)card(spray(),x,y-.006,z+.075,d*.67,lo*.65,yaw,.36,.012,'#f0d4bd')
    if(!far) {
      const sun=pear && crown==='ruby' ? 'pear' : !pine && j%4===0?'leaf':crown
      card(sun+v(),x-.032,y+.095,z-.015,d*.96,lo*.82,yaw-.16,.57,.017)
      if(pine&&j<5) {
        card('fir'+v(),cx,y+.032,cz+.079,d*1.14,lo*.84,-yaw,.42,.014)
        const side=j%2?-1:1
        card('fir'+v(),cx+d*.39*side,y+.072,cz-.017,d*.52,lo*.63,
          .31*side,.37,.019,'#c5dbb7')
      }
      if(!pine)card(crown+v(),x+.052*cos(angle),y+.008,z+.072,
        d*.74,lo*.6,yaw+.056,.32,.018,'#ffdfd2')
      if(pear&&z>-.07)card('fruit'+v(),x,y-.082+.03*sin(j*7),z+.144,.078,.118,yaw,.05,
        [.014,.014,.007,.007],j%2?'#efc098':white)
    }
  }
  const width=pine?.196:.427
  for(let j=0;j<(far?3:5);j++) {
    const a=tau*j/5
    const x=cx+(j?.18*width*cos(a):0),z=cz+(j?.18*width*sin(a):0)
    const y=.835-(j?.05:0)
    card(spray(),x,y,z,width*(j?.88:1),pine?.37:.365,.25*sin(a),
      j?.52:.38,.014)
  }
  if(spoons&&!far) {
    // Wick End. Two spoons ring dry, the third hangs over the water vein.
    // The low arm wants transverse rings instead of the trunk's level ones.
    const knots=[[cx,.38,cz,.021],[cx+.093,.466,cz+.169,.016],
      [cx+.254,.481,cz+.231,.011],[cx+.352,.508,cz+.274,.005]]
    const point=([x,y,z,r],a)=>[x-.44*r*cos(a),y+r*sin(a),z+.91*r*cos(a)]
    for(let i=1;i<knots.length;i++)for(let k=0;k<4;k++){
      const a=PI*.5*k,b=a+PI*.5,l=knots[i-1],u=knots[i]
      quad(point(l,a),point(l,b),point(u,b),point(u,a),wood[k===0?5:3],tex,rects['bark'+bark])
    }
    card((pear?crown:'moss')+v(),cx+.344,.526,cz+.27,.075,.05,.45,.42,.006)
    for(let j=0;j<3;j++) {
      const h=j===1?.195:.166
      const u=j<2?.31+.51*j:.6
      const l=knots[j<2?1:2],r=knots[j<2?2:3]
      const [a,b,c]=[0,1,2].map(k=>l[k]+u*(r[k]-l[k]))
      // The wet handles lean toward the buried inlet from opposite banks.
      const lean=j===1?(pear?-.051:.051):0
      const w=.032,dy=w*lean/h
      const sway=j===1?.006:.012
      quad([a+lean-w,b-h-dy,c],[a+lean+w,b-h+dy,c],
        [a+w,b+.004+dy,c],[a-w,b+.004-dy,c],white,tex,rects['spoon'+j],[sway,sway,0,0])
    }
  }
}
