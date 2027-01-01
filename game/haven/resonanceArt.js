// Drawing at a nominal 36 px/m keeps the salt on the stone, grain on
// the gate and ink on the compass close to the texel size on a keeper.
const {sin,cos,PI,hypot,atan2,round,floor,min,max,abs}=Math
const both=[-1,1],tau=PI*2
const chalk='#d6ddcf',salt='#94c6c0',slate='#4c6b7a',deep='#1d233a'
const cedar='#784135',iron='#332635',heel='#482b29',gold='#e6a254'
const glint='#ffe49b',blue='#287c78',reed='#499778',tar='#533439'
const white='#ffffff'
function swatch(k,name,w,h,palette,draw) {
  // Explicit, integer index maps. No font rasterization or subpixel paint.
  return k.texture(name,w,h,g=>{
    const pixels=new Uint8Array(w*h)
    function put(x,y,c){if(x>=0 && y>=0 && x<w && y<h)pixels[y*w+x]=c}
    function run(x,y,n,c){for(let i=x;i<x+n;i++)put(i,y,c)}
    function line(x,y,u,v,c) {
      const n=max(1,abs(x-u),abs(y-v))
      for(let i=0;i<=n;i++)put(round(x+(u-x)*i/n),round(y+(v-y)*i/n),c)
    }
    draw({w,h,pixels,put,run,line})
    const colors=palette.split(' ').map(s=>s==='-'?[0,0,0,0]:[parseInt(s.slice(0,2),16),parseInt(s.slice(2,4),16),parseInt(s.slice(4),16),255])
    const img=g.createImageData(w,h)
    for(let i=0;i<pixels.length;i++)img.data.set(colors[pixels[i]],i*4)
    g.putImageData(img,0,0)
  })
}

function materials(k) {
  const {rr,pick}=k
  const stone=swatch(k,'Limewash',108,72,'e6e4d7 fdf4de d5d9d5 c2c8c6 9b9eb7',({run,w,h})=>{
    for(let i=0;i<300;i++) {
      const x=floor(rr(0,w)),y=floor(rr(0,h)),n=floor(rr(1,8)),c=pick([1,2,2,3])
      run(x,y,n,c)
      if(i%7===0){run(x-1,y-1,n+4,1);run(x+1,y+1,max(1,n-2),c===3?4:c)}
    }
    for(let x=0;x<w;x++)if(rr(0,1)<.35)run(x,h-1,1,3)
  })
  const block=swatch(k,'Bonded chalk',152,84,'636179 7d7e8b a8a2a4 c7bcb4 cdc8c7 d8d3ca b0b6bb e4ddcd faf1dd',({run,w,h})=>{
    for(let j=0;j<h;j+=14)for(let i=-19*(j/14%2);i<w;i+=38) {
      const c=pick([3,4,4,4,5,6,7])
      for(let y=1;y<14;y++)run(i+1,j+y,37,y===1?7:y===13?2:c)
      run(i+2,j+1,round(rr(11,29)),8)
      for(let t=0;t<14;t++)run(i+round(rr(2,33)),j+round(rr(2,12)),round(rr(1,5)),t%5?c-1:8)
      run(i+1,j+1,1,1);run(i+1,j+2,1,2)
      if(rr(0,1)<.24)for(let t=0;t<4;t++)run(i+35+t,j+13-t,4-t,t%2)
    }
  })
  const grain=swatch(k,'Brined ash',96,62,'dfc8b1 fff6d2 f4dfc0 ac9697 96797d 736070',({run,w,h})=>{
    for(let i=0;i<155;i++){
      const x=floor(rr(0,w)),y=floor(rr(0,h)),n=round(rr(3,27))
      const color=pick([1,2,2,2,3,4])
      for(const u of [x,x-w]) {
        run(u,y,n,color)
        if(i%7===0)run(u-4,y+1,9,color)
      }
    }
    for(const [x,y] of [[19,9],[36,42],[74,29]]) {
      run(x-12,y,9,4);run(x-4,y-1,10,3);run(x+6,y,14,4)
      run(x,y,5,5);run(x+2,y,2,4);run(x-6,y+1,12,1)
    }
  })
  const leaves=swatch(k,'Maidenhair',42,63,'- 123f40 1c5751 33826a 51a77c 9ace8e b3e89d',({line,run})=>{
    for(const [a,b,c,d] of [[8,3,51,-1],[12,8,36,1],[19,4,59,1],[34,6,43,-1],[31,3,26,1]]) {
      let x=a
      for(let y=b;y<=c;y+=4){
        const p=x
        x+=round(rr(-2,2))+d
        x=max(3,min(39,x))
        line(p,y-3,x,y,1)
        const s=y%3?d:-d
        const w=max(2,round(rr(2,5)*min(1,(c-y)/9)))
        const l=s<0?x-w:x+1
        const col=pick([2,3,3,4])
        run(l,y,w,1)
        run(l,y+1,w,col+1)
        run(l+s,y+2,w,col)
        run(l+s+1,y+3,w-1,2)
        if(w>=4)run(l+s+2,y+4,1,2)
        if(col===4)run(l,y+1,2,6)
      }
    }
    for(let i=0;i<66;i++) {
      const x=round(rr(4,37)),y=round(rr(1,12)),w=round(rr(2,6))
      run(x,y,w,3);run(x+1,y+1,w,2);run(x-1,y-1,w,4)
    }
  })
  return {stone,block,grain,leaves}
}

// Tide dial. Each of the four paths is a spoon, its cup nested inside a
// compass arm. The handles continue as a wave under the outer brass lip.
function dialMap(k) {
  return swatch(k,'Whistling spoons',288,288,
    '302338 433449 665361 857271 a2978b bca992 c9b9a1 d8cfb0 fde09a f6bb64 bb7842 86403d 16405a 19606b 309184 84c7a5 -',
    ({put,w,h,pixels})=>{
      for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
        const u=x-143.5,v=y-143.5,r=hypot(u,v),theta=atan2(v,u)
        const a=abs(u),b=abs(v),l=max(a,b),s=min(a,b)
        const oct=max(l,(s+l)/Math.SQRT2)
        const seam=abs((theta+PI)*8/PI-round((theta+PI)*8/PI))*r
        const tile=floor((theta+PI)*8/PI)
        const rings=floor((r-90)/19)
        const wave=sin(theta*24+r*.013)
        let c=5
        if(oct>144)c=16
        else if(oct>141)c=0
        else if(oct>139)c=9
        else if(oct>137)c=1
        else if(oct>130)c=oct>133?2:3
        else if(oct>128)c=9
        else if(oct>126)c=1
        else if(r>93){
          c=4+(rings+tile)%3
          if(abs(r-111)<.68||seam<1.6)c=2
          else if(seam<3.1)c=7
          if(abs(oct-123)<.76)c=8
          if(s<2)c=s<1?9:0
          if(abs(a-b)<2.6)c=abs(a-b)<1.3?9:0
        }
        else if(r>90)c=0
        else if(r>87)c=8
        else if(r>85)c=10
        else if(r>72){
          c=12
          if(abs(r-78-wave*3.9)<1.35)c=15
          if(abs(r-78+wave*3.9)<1.3)c=9
          if(abs(r-78)<1.15&&abs(wave)>.86)c=8
        }
        else if(r>70)c=10
        else if(r>67)c=8
        else if(r>64)c=1
        else{
          c=13+(floor((theta+PI)*4/PI)%2)
          if(abs(r-57)<.8||abs(r-39)<.75)c=15
          if(seam<1.7)c=12
          const cup=hypot(s,(l-42)*.8)
          if(cup<10)c=cup<5?12:cup<7?8:cup<8.5?10:1
          if(cup<2.2)c=15
          if(l<34 && s<4)c=s<1.6?8:s<2.6?10:0
          if(l+s<79&&abs(l-s)<(79-l-s)*.34)c=l-s<2?8:l-s<(79-l-s)*.26?9:0
          if(r<26)c=r<22?12:8
          if(l+s<19)c=s<.45*l?8:9
          if(l+s<12)c=l+s<7?15:1
        }
        put(x,y,c)
      }
      for(let n=0;n<1460;n++) {
        const x=floor(k.rr(1,285)),y=floor(k.rr(1,285)),i=x+y*288
        const c=pixels[i]
        if(c>2&&c<8||c===13||c===14){
          const shade=c+(n%2?1:-1)
          put(x,y,shade)
          if(n%3===0 && c===pixels[i+1])put(x+1,y,shade)
        }
      }
    })
}

function floorway(k,z) {
  const {post,box,quad,stone,grain}=k
  const half=3.6,d=1.58
  const edges=[[-d,-half],[d,-half],[half,-d],[half,d],[d,half],[-d,half],[-half,d],[-half,-d]]
  const map=dialMap(k)
  for(let i=0;i<8;i++) {
    const [x,u]=edges[i],[y,v]=edges[(i+1)%8]
    const n=hypot(x-y,u-v)
    k.frame((x+y)/2,0,z+(u+v)/2,atan2(u-v,y-x),1,()=>{
      box(0,-.39,0,n+.125,.73,.32,i%2?slate:chalk,stone)
      box(0,-.19,0,n+.13,.15,.34,deep)
      box(0,-.15,0,n+.13,.031,.35,gold)
      if(i!==4){
        box(0,.017,0,n+.125,.086,.324,slate,stone)
        box(0,.065,0,n+.12,.02,.24,gold)
      }
    })
    post(x,.05,z+u,.225,.29,deep,.225,8)
    post(x,.193,z+u,.204,.053,gold,.201)
    post(x,.238,z+u,.142,.052,blue,.101)
    post(x,.278,z+u,.078,.045,glint,.066)
  }
  // Only the octagon survives the indexed alpha test.
  quad([-half,0,z+half],[half,0,z+half],[half,0,z-half],[-half,0,z-half],white,map)
  for(let i=0;i<25;i++) {
    const v=z+3.78+i*.379
    box(0,-.099,v,2.62,.2,.37,i%3?cedar:'#b3724c',grain)
    for(const s of both) {
      post(1.1*s,.006,v,.033,.017,gold)
      if(i%4===1){
        if(i>1)cord(k,[s*1.46,.674,v-.379*4],[s*1.46,.674,v],'#b58955',.23,.046)
        post(s*1.46,.16,v,.145,1.55,tar,.113,10,grain)
        post(s*1.46,.9,v,.138,.071,gold)
        post(s*1.46,.78,v,.144,.092,slate)
        for(let j=0;j<3;j++)post(s*1.46,.635+j*.039,v,.146,.035,'#b78a60')
      }
    }
  }
}

function arc(k,x,y,z,r,width,ink,depth=.08,start=0,end=PI,count=20) {
  const step=(end-start)/count
  for(let i=0;i<count;i++) {
    const a=start+step*i,b=a+step*1.008
    k.beam([x+r*cos(a),y+r*sin(a),z],[x+r*cos(b),y+r*sin(b),z],width,ink,depth)
  }
}
function cord(k,a,b,hue,sag=.5,size=.042) {
  const point=t=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])-sag*4*t*(1-t),a[2]+t*(b[2]-a[2])]
  for(let j=0;j<15;j++)k.beam(point(j/15),point((j+1)/15),size,hue,size)
  return point
}
function stoneArch(k,x,y,z,r,depth) {
  const {box,post,stone,quad,sprite,leaves,rr,pick}=k
  const n=17,w=.37
  for(const s of both) {
    const u=x+(r+w/2)*s
    box(u,y/2-.4,z,w,y+.8,depth,slate,stone)
    for(let j=0;j<7;j++)box(u,y*(j+.5)/7,z,w+.013,y/7-.028,depth+.035,pick([chalk,salt,'#bdac9d']),stone)
    for(const t of [y-.22,.11]){
      box(u,t,z,w+.32,.19,depth+.19,slate,stone)
      box(u,t+.133,z,w+.21,.071,depth+.29,chalk,stone)
      box(u,t+.18,z,w+.18,.031,depth+.26,gold)
    }
    box(u,y/2,z+depth*.53,.082,y-.4,.067,blue)
    for(const h of [y-.43,.47])post(u,h,z+depth*.56,.084,.094,gold)
  }
  for(let i=0;i<n;i++){
    const width=i===8?.6:w+rr(-.022,.062),d=depth*.5+(i===8?.089:0)
    const a=i*PI/n+.005,b=(i+1)*PI/n-.005
    const point=(t,s,v)=>[x+(r+s)*cos(t),y+(r+s)*sin(t),z+v*d]
    const p=point(a,0,1),q=point(a,width,1),u=point(b,width,1),v=point(b,0,1)
    const c=pick([chalk,salt,'#bfc6c0','#c9c7b7'])
    quad(p,q,u,v,c,stone,[.15,.26])
    quad(v,p,point(a,0,-1),point(b,0,-1),slate,stone,[.19,.42])
    quad(q,u,point(b,width,-1),point(a,width,-1),c,stone,[.22,.42])
    quad(p,point(a,0,-1),point(a,width,-1),q,slate)
    quad(point(b,0,-1),v,u,point(b,width,-1),slate)
  }
  arc(k,x,y,z+depth*.5+.05,r+.066,.065,slate)
  arc(k,x,y,z+depth*.5+.09,r+.066,.025,gold)
  for(let i=0;i<9;i++) {
    const t=rr(.035,PI-.035),u=x+(r+.35)*cos(t),v=y+(r+.35)*sin(t),h=rr(.62,2.25)
    sprite(u,v-h*.43,z+depth*.5+.135,h*.67,h,leaves,pick([white,'#bbffe6','#71ab94']),.023)
  }
}
function vault(k) {
  const {box,grain,beam,post,block,stone,leaves,sprite,rr,pick}=k
  // Open water intake. The recess repeated behind the broken portcullis
  // leads up toward daylight rather than ending in a painted blue wall.
  const x=-3.58
  for(let i=0;i<3;i++) {
    const z=-6.45-i*3.6
    stoneArch(k,x,2.48,z,1.56,1.04)
    for(const s of both) {
      box(x+3.22*s,2.5,z,2.68,7.2,3.7,slate,block)
      box(x+1.99*s,2.59,z+1.18,.26,6.07,.25,salt,stone)
    }
  }
  const shaft=k.island('Distant tideglow',()=>{
    box(x,1.66,-15.6,4,5,.1,white)
  })
  for(const child of shaft.children) {
    child.material=k.keep(child.material.clone())
    child.material.emissive.set('#caffff')
    child.castShadow=false
  }
  for(let i=-5;i<=5;i++) {
    const a=x+.251*i,h=i===-1?1.53:i===0?.75:3.9
    box(a,3.15-h/2,-7.29,.104,h,.14,i%2?cedar:heel,grain)
    box(a,3.14-h,-7.29,.12,.12,.18,slate)
    box(a,3.17-h,-7.29,.123,.035,.19,gold)
  }
  box(x,2.78,-7.15,3.13,.26,.25,heel,grain)
  beam([x-1.6,-.55,-7.17],[x-.3,.39,-7.17],.18,tar,.26,grain)
  for(const s of both) {
    const a=s<0?-8.55:8.82
    box(a,3.9,-.06,1,9.4,23,slate,block)
    for(let i=-2;i<4;i++){
      const u=a-.44*s,z=i*3.3-1.9
      post(u,2.87,z,.62,7.35,pick([slate,'#55677d']),.46,10,block)
      for(const v of [.25,3.14,4.14]) {
        post(u,v,z,.69,.28,salt,.62,10,stone)
        post(u,v-.151,z,.61,.052,blue,.59,10)
      }
      sprite(u-s*.52,3.04,z+.4,1.45,2.33,leaves,salt,.04)
      if(i%2===0) {
        box(u-s*.52,1.65,z,.46,2.43,.42,cedar,grain)
        beam([u-s*.5,.44,z],[u-1.97*s,2.91,z],.27,tar,.36,grain)
      }
    }
    box(s*6.46,.33,2.14,2.06,.39,11.96,slate,block)
    for(let i=0;i<12;i++) {
      const a=rr(.26,.62),b=rr(.21,.74)
      post(s*rr(5.15,7.3),.02+i%3*.14,rr(-4.14,8),a,b,pick([blue,slate,salt]),a*.78,7,stone)
    }
  }
  box(3.68,3.84,-8.43,10.9,9.93,1.13,'#84929b',block)
  box(3.68,.23,-7.74,10.9,1.69,1.26,blue,block)
  for(let i=1;i<3;i++){
    const u=1.5+(i-1)*4.36
    stoneArch(k,u,2.68,-7.3,1.58,.95)
    box(u,1.08,-7.58,3.05,2.68,.31,'#273f57',block)
    for(let j=-2;j<=2;j++)box(u+j*.51,1.96,-7.28,.12,3.99,.2,heel,grain)
    box(u,1.45,-7.12,3.24,.26,.13,deep)
  }
  // The answer advances the old lock by a quarter revolution. A copper
  // arrow belongs to the rotating drum, while the two leads stay put.
  const drum=k.island('Answer wheel',()=>{
    for(let i=0;i<14;i++){
      const a=i*tau/14
      beam([0,0,0],[cos(a)*1.36,sin(a)*1.36,0],.14,cedar,.2,grain)
      beam([cos(a)*1.18,sin(a)*1.18,.004],[cos(a)*1.25,sin(a)*1.25,.004],.162,gold,.214)
    }
    arc(k,0,0,0,1.05,.19,tar,.21,0,tau,30)
    arc(k,0,0,.12,1.044,.06,gold,.036,0,tau,30)
    arc(k,0,0,.04,.26,.23,gold,.25,0,tau,12)
    beam([0,0,-.47],[0,0,.36],.25,slate,.25)
    beam([0,0,.36],[0,0,.4],.2,glint,.2)
    k.tri([-.157,.46,.22],[.157,.46,.22],[0,.948,.22],glint)
  })
  drum.position.set(-5.42,1.45,-1.66)
  drum.rotation.order='YXZ'
  drum.rotation.y=.29
  k.frame(-5.42,1.45,-1.66,.29,1,()=>{
    for(const s of both){
      beam([0,0,-.27],[s*.77,-1.45,-.27],.24,heel,.23,grain)
      cord(k,[s*.94,.5,-.15],[s*.83,4.52,-.15],gold,.15)
      arc(k,s*.83,4.52,-.15,.123,.057,tar,.1,0,tau,8)
    }
  })
  for(const [a,b,sag] of [[[-7.6,4.42,-2.18],[-1.36,3.62,-4.29],1.12],
    [[-7.66,4.7,-1.6],[2.84,5.76,-6.13],1.51],
    [[5.42,3.37,-4.23],[7.48,4.32,.68],.65]]) {
    const path=cord(k,a,b,tar,sag,.038)
    for(let i=1;i<12;i++) {
      const [x,y,z]=path(i/12),h=rr(.18,.54)
      if(i%4===2) {
        const ink=pick([blue,'#a2553e',glint])
        k.tri([x-.114,y,z],[x+.114,y,z],[x+.074,y-h,z],ink)
      }else if(i%3===0){
        sprite(x,y-.2,z,.56,.84,leaves,reed,.059)
      }else{
        post(x,y-h*.4,z,.015,h*.8,cedar)
        post(x,y-h*.76,z,.047,.126,gold,.022)
        post(x,y-h*.84,z,.027,.073,glint)
      }
    }
  }
  for(let i=0;i<62;i++) {
    const s=pick(both),x=s*rr(5.3,7.3),z=rr(-3.3,7.5)
    for(let j=0;j<4;j++) {
      const h=rr(.48,1.27),u=x+rr(-.26,.26),v=z+rr(-.24,.24)
      const v0=[u,.43,v],p=[u+.08,.44,v],b=[u+rr(-.14,.14),h,v-.12]
      k.tri(v0,p,b,pick([blue,reed,'#9fc364']),null,null,.035)
    }
  }
  return drum
}

const coils=[
  // Four cast emblems echo one to four taps even without colour.
  [[0,0]],
  [[-3,-2],[3,2]],
  [[-4,3],[0,-3],[4,3]],
  [[-3,-3],[3,-3],[-3,3],[3,3]]
]
function bellFace(k,lane) {
  const tone=['b44739','408399','597336','7e579b'][lane]
  return swatch(k,'Bellkeeper stamp '+lane,21,21,'- 321f30 894631 ffa452 ffdc89 fff0ae 193747 '+tone,
    ({put})=>{
      for(let x=-10;x<=10;x++)for(let y=-10;y<=10;y++){
        const r=abs(x)+abs(y)
        if(r>10)continue
        let c=r>9?1:r>7?(x+y<0?5:3):r===7?1:6
        for(const [a,b] of coils[lane]){
          const d=abs(x-a)+abs(y-b)
          if(d<3)c=d<1?5:d===1?4:7
        }
        put(10+x,10+y,c)
      }
    })
}
function lanthorn(k,x,y,z,d) {
  k.frame(x,y,z,0,d,()=>{
    k.post(0,-.2,0,.014,.41,tar)
    k.post(0,-.36,0,.186,.12,iron,.063)
    k.post(0,-.437,0,.2,.047,gold)
    k.post(0,-.616,0,.115,.336,glint,.16)
    k.post(0,-.677,0,.133,.031,'#fffbcb')
    k.post(0,-.815,0,.143,.066,tar,.155)
    k.post(0,-.867,0,.047,.076,gold)
    for(const s of both)k.beam([s*.11,-.82,0],[s*.15,-.44,0],.036,heel)
    k.glow(0,-.58,.05,.98,'#ff923e',1.23)
  })
}

function chimes(k,center,z) {
  const {box,post,beam,grain,stone}=k
  for(const s of both) {
    const x=center+s*3.09
    post(x,.06,z,.44,1.61,slate,.35,8,stone)
    post(x,.82,z,.39,.17,gold,.4,8)
    post(x,.976,z,.34,.14,blue,.22,8)
    box(x,2.31,z,.362,2.88,.36,cedar,grain)
    box(x,2.1,z+.196,.14,2.04,.039,tar)
    for(const y of [1.1,2.67,3.1,3.58]){
      box(x,y,z,.46,.136,.436,iron)
      box(x,y+.039,z,.464,.038,.452,gold)
      box(x,y+.013,z+.228,.063,.063,.029,glint)
    }
    beam([x,2.58,z],[x+s*.66,3.14,z],.19,heel,.2,grain)
    lanthorn(k,x+s*.672,3.04,z,1.14)
    post(x,3.849,z,.23,.27,tar,.078)
    post(x,4.02,z,.096,.16,gold,.021)
  }
  box(center,3.27,z,8.18,.372,.39,tar,grain)
  box(center,3.34,z+.199,8.17,.069,.059,gold)
  box(center,3.152,z+.2,8.16,.071,.058,blue)
  box(center,3.487,z,8.35,.09,.68,slate)
  box(center,3.546,z,8.25,.046,.69,salt,stone)
  for(const s of both) {
    const x=center+4.08*s
    for(let i=0;i<4;i++)box(x+i*s*.09,3.556+i*.053,z,.145,.116,.68,slate)
    const a=cord(k,[x,3.78,z],[center+s*.22,4.02,z],gold,.27)
    for(let j=0;j<6;j++) {
      const [x,y,z]=a(j/6)
      post(x,y-.09,z,.016,.18,slate)
    }
  }
  box(center,3.76,z,.24,.51,.32,cedar,grain)
  arc(k,center,3.974,z+.18,.328,.092,iron,.073,0,tau,18)
  arc(k,center,3.974,z+.22,.35,.032,gold,.064,0,tau,18)
  for(let j=0;j<4;j++){
    const a=j*PI/2
    beam([center,3.974,z+.19],[center+.379*cos(a),3.974+.379*sin(a),z+.19],.041,gold,.068)
  }
  const bells=[]
  for(let i=0;i<4;i++) {
    const x=center+(i-1.5)*1.43, y=3.01, size=1-i*.073
    const badge=bellFace(k,i)
    for(const s of both) {
      box(x+s*.172,3.273,z,.058,.48,.482,iron)
      box(x+s*.172,3.273,z+.25,.034,.043,.046,glint)
    }
    box(x,3.061,z,.46,.104,.47,iron)
    box(x,2.994,z+.127,.34,.045,.244,gold)
    const shell=k.island('Tuned bronze '+(i+1),()=>{
      arc(k,0,-.063,0,.179,.083,gold,.095,0,tau,12)
      k.frame(0,-.223,0,0,size,()=>{
        const bands=[
          [0,.135,0],[.038,.185,1],[.078,.185,6],[.106,.296,4],
          [.188,.408,3],[.255,.448,2],[.296,.451,6],[.327,.462,1],[.366,.456,4],
          [.875,.487,3],[.915,.493,1],[.947,.507,6],[1.031,.538,0],
          [1.063,.546,5],[1.161,.602,3],[1.233,.652,4],[1.29,.66,6],
          [1.355,.66,1],[1.372,.644,3],[1.372,.539,0],[.7,.245,0]
        ]
        const c=['#28182c','#562e32','#935039','#c97331','#df9340','#fab849','#ffe397','#fffbc1']
        const n=24
        for(let j=1;j<bands.length;j++) {
          const [u,r]=bands[j-1],[v,R,tone]=bands[j]
          for(let m=0;m<n;m++) {
            const a=m*tau/n,b=(m+1)*tau/n
            const vertex=(t,y,w)=>[w*sin(t),-y,w*cos(t)]
            // Hand-set value ramps put a narrow glint opposite the sky.
            const shine=[0,-1,-1,0,2,-1,-2,-1,1,0,-1,-1,0,1,0,-2,0,1,1,0,1,3,2,0][m]
            const level=tone===0||tone===6?tone:max(0,min(7,tone+shine))
            const ink=j===12?blue:c[level]
            k.quad(vertex(a,v,R),vertex(b,v,R),vertex(b,u,r),vertex(a,u,r),ink)
          }
        }
        post(0,-1.349,0,.043,.42,iron)
        post(0,-1.533,0,.097,.13,gold,.046)
        post(0,-1.62,0,.041,.076,glint,.1)
        k.sprite(0,-.659,.539,.567,.567,badge)
      })
    })
    shell.position.set(x,y,z)
    for(const child of shell.children) {
      child.material=k.keep(child.material.clone())
      child.material.emissive.set('#ffdd85')
      child.material.emissiveIntensity=0
    }
    bells.push(shell)
  }
  return bells
}

export function drawVault(kit,floorZ,center,z,keep) {
  const k={...kit,...materials(kit),keep}
  floorway(k,floorZ)
  const drum=vault(k)
  crown(k)
  pond(k)
  const shells=chimes(k,center,z)
  soundingBench(k,floorZ-3.74,shells)
  kit.finish()
  return {shells,drum}
}

// Climb above the lock toward the inlet. The upper storey appears when
// travelling or playing in portrait. The braces continue around the sides
// at the same height, and every rope has a ring or a peg to take its weight.
function crown(k) {
  const {box,beam,post,block,stone,grain,sprite,leaves,rr,pick}=k
  const y=4.88,z=-4.55
  box(0,11.6,-6.3,20,13.48,3.36,'#456274',block)
  for(const h of [y,y+.26,y+3.94]) {
    box(0,h,z,19,.18,.35,slate,stone)
    box(0,h+.11,z,19,.048,.414,salt)
  }
  box(0,y+.138,z,19,.12,.36,blue)
  for(let i=-2;i<=2;i++) {
    const u=i*3.83
    const h=y+1.83,r=1.33
    arc(k,u,h,z+.199,r,.26,'#516878',.31,0,PI,21)
    arc(k,u,h,z+.36,r-.13,.067,gold,.11,0,PI,21)
    for(const s of both){
      box(u+s*r,y+1.1,z+.199,.32,1.52,.31,slate,stone)
      box(u+s*r,h-.09,z+.2,.44,.16,.49,salt)
      box(u+s*r,h-.22,z+.2,.37,.072,.47,blue)
    }
    box(u,y+.48,z+.19,3.25,.22,.63,slate,stone)
    box(u,y+.61,z+.19,3.29,.06,.68,salt,stone)
    for(let j=0;j<5;j++) {
      const l=u+rr(-1.34,1.34),d=rr(.47,1.86)
      sprite(l,y+.71-d*.45,z+.56,d*.68,d,leaves,pick([salt,'#85bda1',white]),.035)
    }
    const az=z+.22
    if(!i) {
      arc(k,u,h-.27,az,.96,.113,blue,.09,0,tau,32)
      arc(k,u,h-.27,az+.06,.966,.042,gold,.09,0,tau,32)
      for(let j=0;j<8;j++){
        const a=j*PI/4
        beam([u,h-.27,az],[u+.98*cos(a),h-.27+.98*sin(a),az],.058,gold,.056)
        beam([u+.24*cos(a),h-.27+.24*sin(a),az+.08],[u+.88*cos(a),h-.27+.88*sin(a),az+.08],.21,blue,.051)
      }
      arc(k,u,h-.27,az+.14,.24,.13,glint,.07,0,tau,12)
    }else for(let j=-2;j<=2;j++){
      const v=1.13+1.18*cos(j*.45)
      box(u+j*.39,y+.59+v*.5,z+.128,.105,v,.21,tar,grain)
      box(u+j*.39,y+.67,z+.148,.13,.16,.22,gold)
    }
  }
  for(const s of both) {
    box(s*8.44,11,0,1.5,13.28,24,slate,block)
    for(const h of [y,y+3.89])box(s*7.8,h,0,.7,.26,24,salt,stone)
    for(let i=0;i<5;i++) {
      const v=-4.09+3.1*i
      beam([s*7.74,y-.46,v],[s*5.43,y+3.49,v],.35,tar,.61,grain)
      box(s*7.26,y+2.08,v,1.77,.32,.62,cedar,grain)
      sprite(s*6.63,y+1.66,v+.37,1.06,1.57,leaves,white,.02)
      post(s*6.45,y+2.02,v,.215,.41,iron)
    }
  }
  // Broad overhanging ash leaves soften the boundaries of the diorama.
  for(const s of both)for(let j=0;j<16;j++) {
    const x=s*rr(5.71,8.2),z=rr(1.2,5.6)
    const h=rr(2.3,4.04)
    sprite(x,6.48-h*.28,z,h*.66,h,leaves,pick(['#488375','#426985','#8bb48f']),.04)
  }
}
function pond(k) {
  const {post,rr,pick,frame,tri,quad}=k
  // Lotus leaves collect in eddies behind the broken wheel and step.
  const flower=(size)=>{
    for(let i=0;i<8;i++){
      frame(0,0,0,i*PI/4,size,()=>{
        const x=.069,z=.17
        const h=.082+(i%2)*.04
        quad([0,0,0],[x,.053,z*.39],[0,h,z],[-x,.053,z*.39],i%2?'#ffe691':'#fffce3')
        tri([-.028,.04,.041],[.028,.04,.041],[0,.153,.072],glint)
      })
    }
    post(0,.099,0,.041,.061,gold,.024)
  }
  for(const [a,b,count] of [[4.37,.64,6],[3.25,5.15,9],[-3.83,5.34,15],[-4.87,-3.03,5],[7.1,7.94,19],[-6.8,8.1,18]]) {
    for(let i=0;i<count;i++) {
      const d=.82*Math.sqrt(i/count),ang=i*2.403
      const x=a+cos(ang)*d,z=b+sin(ang)*d*1.05
      frame(x,-.339+i*.0021,z,ang,rr(.61,1.22),()=>{
        const tint=pick([blue,reed,'#56af70','#80b967','#357c5f'])
        for(let j=0;j<10;j++){
          const a=j*tau/11,b=(j+1)*tau/11
          tri([0,0,0],[.22*cos(b),.01,.22*sin(b)],[.22*cos(a),.01,.22*sin(a)],tint)
          if(j%3===1)tri([0,.002,0],[.18*cos(b),.013,.18*sin(b)],[.18*cos(b-.064),.013,.18*sin(b-.064)],'#b6b557')
        }
        if(i===2||i===0||i===6||i%7===4) {
          flower(.78)
          k.glow(0,.12,0,.41,'#fddc90',.52)
        }
      })
    }
  }
}

// Four striking tongues sit on a shared bench. Their brass inserts are
// cut from the same alloy as the corresponding bell, and share its glow.
function soundingBench(k,z,bells) {
  const {box,post,grain}=k
  box(0,.49,z,2.54,.16,.49,heel,grain)
  box(0,.56,z,2.58,.035,.51,gold)
  box(0,.377,z,2.42,.077,.42,blue)
  for(const s of both) {
    box(s*1.04,.12,z,.17,.69,.23,cedar,grain)
    box(s*1.04,.031,z,.241,.22,.28,iron)
    box(s*1.04,.137,z,.249,.038,.296,gold)
    box(s*1.04,.49,z,.15,.157,.499,tar)
    for(let i=0;i<4;i++)box(s*(.93-i*.23),.467,z+.25,.046,.049,.027,glint)
  }
  for(let i=0;i<4;i++) {
    const x=(i-1.5)*.49
    box(x,.585,z,.406,.075,.447,iron)
    const tongue=k.island('Striking tongue '+(i+1),()=>{
      box(x,.649,z,.35,.07,.394,gold)
      box(x,.691,z-.06,.23,.018,.082,glint)
      for(let j=0;j<=i;j++)post(x+.06*(j-i*.5),.69,z+.079,.021,.013,heel)
    })
    for(const child of tongue.children)child.material=bells[i].children[0].material
  }
}
