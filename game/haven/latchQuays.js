// Latch · The sail hands mark the stone walk with little brass shuttles.
// On the wooden landings the same design is made with a caulking knife.
const {PI,cos,sin,abs,min,max,floor,round,hypot,sqrt}=Math
const salt='#ebd4af',ivory='#fff0c1',iron='#212e3b',ink='#3b2e39',teal='#366065'
const amber='#d98a43',brass='#eeb86c',oak='#6e4036',white='#ffffff'
const rope='#c39163',red='#c13b24',sea='#287f7c'
const brick=['#9a8782','#937e7b','#90726a','#b99b83','#b09b8e','#a38884']
const rind=['#dbc9ac','#aa8e76','#c8b18d','#ba9d85','#dfbd94','#c7ab8c']
const tile=['#a59b94','#b4a396','#beb3a0','#ab9686','#c6b29d','#b3a396']
const boards=['#a8704c','#995740','#a36955','#a5664c','#975c46','#ac7257','#a06445']
const wet=['#685052','#685358','#594551','#766259','#6d5150','#896357']

// Nearest-sampled paint at 36 px/m on the stage's native texel grid. Each
// plank, repair, nail and salt streak lands in whole pixels before mipmaps.
function painter(g,{rr,pick}){
  function rect(x,y,w,h,c){
    g.fillStyle=c
    g.fillRect(floor(x),floor(y),round(w),round(h))
  }
  function line(x,y,u,v,c,w=1) {
    const len=max(1,abs(u-x),abs(v-y))
    for(let i=0;i<=len;i++)rect(x+(u-x)*i/len,y+(v-y)*i/len,w,w,c)
  }
  function block(x,y,w,h,c) {
    rect(x+1,y,w-2,h-1,c);rect(x,y+1,w,h-3,c)
    rect(x+1,y,w-2,1,'#fff4ce66')
    rect(x,y+2,1,h-5,'#f7d2a047')
    rect(x+w-1,y+2,1,h-3,'#34223336')
    rect(x+1,y+h-2,w-2,1,'#34223358')
    for(let i=0;i<5;i++)rect(rr(x+1,x+w-4),rr(y+2,y+h-3),rr(1,5),rr(1,3),
      pick(['#6249482d','#5343521e','#fff3cf48','#e4b78548']))
    if(rr(0,1)>.79){
      let at=floor(rr(x+3,x+w-4))
      for(let j=0;j<h*.6;j++){
        rect(at,y+j,1,1,'#45394880')
        at+=floor(rr(-1,2))
      }
    }
  }
  function plank(x,y,w,h,c){
    rect(x,y,w,h-1,c)
    rect(x,y,w,1,'#fbd6877d')
    rect(x,y+h-2,w,1,'#3a253957')
    rect(x,y,1,h,ink)
    rect(x+1,y+1,1,h-3,'#ffe2995d')
    const knot=rr(0,1)>.7
    for(let i=0;i<w*.29;i++){
      const a=rr(x+3,x+w-3),b=rr(y+1,y+h-1)
      rect(a,b,min(w+x-a,rr(3,27)),1,pick(['#3e213244','#3d202825','#ffce941c','#ffdaa620']))
    }
    if(knot&&w>39){
      const u=round(rr(x+10,x+w-10)),v=round(y+h*.5)
      rect(u-7,v,15,1,'#451a2b5c');rect(u-3,v-1,6,3,'#49293c8c')
      rect(u-1,v-1,2,2,'#322032cc');rect(u-4,v+2,8,1,'#ffd59174')
    }
    for(const px of [x+3,x+w-4]){
      rect(px,y+3,2,2,'#472d35')
      rect(px,y+3,1,1,'#e3b384')
      if(h>8)rect(px,y+h-4,1,2,'#322937')
    }
  }
  return {rect,line,block,plank}
}

function swatches(k){
  const {texture,rr,pick}=k
  const wall=texture('Latch · salt on brick',160,96,(g,w,h)=>{
    const {rect,block}=painter(g,k)
    rect(0,0,w,h,'#4b3b46')
    for(let j=0;j<8;j++)for(let x=j%2?-16:0;x<w;x+=32){
      block(x,j*12,31,12,pick(brick))
      if(rr(0,1)>.7)for(let u=0;u<7;u++)
        rect(x+rr(0,29),j*12+rr(-1,4),rr(1,5),rr(1,4),pick(['#a29c6180','#625a5467','#dccca880']))
    }
  })
  const wood=texture('Latch · pitch pine',128,72,(g,w,h)=>{
    const {rect,plank}=painter(g,k)
    rect(0,0,w,h,ink)
    for(let j=0;j<h;j+=9)plank(0,j,w,9,pick(boards))
  })
  const timber=texture('Latch · split timbers',40,128,(g,w,h)=>{
    const {rect}=painter(g,k)
    rect(0,0,w,h,'#865144')
    for(let i=0;i<350;i++){
      const x=rr(0,w),y=rr(0,h),n=rr(1,2),l=rr(4,37),c=pick(['#3a222941','#edbd8e4a','#41253462'])
      rect(x,y,n,l,c);rect(x,y-h,n,l,c)
    }
    for(let x=0;x<w;x+=10){
      rect(x,0,1,h,'#361e2e');rect(x+1,0,1,h,'#f3ba8363')
    }
  })
  const roof=texture('Latch · scales of the gate',108,72,(g,w,h)=>{
    const {rect}=painter(g,k)
    rect(0,0,w,h,ink)
    // Windward scales overlap by two thirds. Every so often a green
    // replacement interrupts the older blue clay.
    for(let j=8;j>=-1;j--)for(let i=-1;i<=9;i++){
      const x=i*12+6*(j&1),y=9*j
      const c=pick(['#315763','#487081','#39628a','#417e7c','#487681','#38675f'])
      for(let u=0;u<12;u++){
        const depth=15-[2,1,1,0,0,0,0,0,0,1,1,2][u]
        rect(x+u,y,1,depth,ink)
        if(u>0)rect(x+u,y,1,depth-2,c)
        if(u>2&&u<10)rect(x+u,y+depth-3,1,1,'#d2e1d896')
      }
      if(rr(0,1)>.5)rect(x+6,y+10,3,1,'#f3d79454')
    }
  })
  const rush=texture('Latch · salt rush',32,30,(g,w,h)=>{
    const {line,rect}=painter(g,k)
    for(let i=0;i<37;i++){
      const x=rr(6,w-7),y=rr(1,23),d=rr(-7,8)
      line(x,29,x+d*.35,y+4,i%2?'#4f582d':'#24493b',2)
      line(x+d*.35,y+4,x+d,y,pick(['#78953e','#89a356','#b5b15d','#b9aa60']))
      if(i%7===1)rect(x+d-1,y,3,2,i%3?'#fff2bb':'#f77444')
    }
  })
  const strands=texture('Latch · trailing bladderwrack',40,64,(g,w,h)=>{
    const {rect}=painter(g,k)
    for(let j=0;j<20;j++){
      const x=rr(2,37),n=rr(10,h-4),a=rr(-PI,PI)
      for(let i=0;i<n;i++){
        const u=x+1.8*sin(i*.31+a)
        rect(u,i,2,2,'#2e4731')
        if(!(i%4)){
          rect(u+(i%8?-2:1),i,3,4,pick(['#325936','#7d7a33','#5a7338']))
          rect(u+(i%8?-2:1),i,2,1,'#ac9a42')
        }
      }
    }
  })
  return {wall,timber,wood,rush,strands,roof}
}

function dockPainting(k,t,watch){
  const S=36,X=x=>round((x+32)*S),Z=z=>round((z+24)*S)
  const {pick,rr}=k
  return k.texture('Latch · traffic and light',64*S,47*S,(g,w,h)=>{
    const {rect,plank,block,line}=painter(g,k)
    rect(0,0,w,h,'#51333c')
    for(const d of t.decks){
      const xx=X(d.x0),zz=Z(d.z0),W=d.w*S,D=d.d*S
      g.save()
      g.beginPath();g.rect(xx,zz,W,D);g.clip()
      g.translate(xx,zz)
      if(d.kind==='stone'){
        rect(0,0,W,D,'#756365')
        for(let y=0;y<D;y+=12){
          let x=floor(rr(-17,0))
          while(x<W){
            const u=floor(rr(14,32))
            block(x,y,u-1,12,pick(tile))
            x+=u
          }
        }
        for(let n=0;n<W*D/318;n++){
          const a=rr(0,W),b=rr(0,D)
          for(let j=0;j<6;j++)
            rect(a+rr(-9,9),b+rr(-12,12),rr(2,6),rr(1,4),pick(['#65434120','#fae7b12a','#bd913a22']))
        }
      }else{
        const rotate=d.w>d.d && d.kind!=='stair'
        if(rotate){g.translate(W,0);g.rotate(PI/2)}
        const span=rotate?D:W,rows=rotate?W:D
        rect(0,0,span,rows,'#382936')
        const plankWidth=d.kind==='stair'?12:9
        for(let y=0;y<rows;y+=plankWidth){
          let x=0
          while(x<span){
            let n=span-x
            if(n>152)n=round(rr(81,123))
            const color=pick(d.kind==='trail'?wet:boards)
            plank(x,y,n,plankWidth,color)
            if(rr(0,1)>.73)rect(x+2,y,n-3,plankWidth-2,'#fff0ce16')
            x+=n
          }
          for(let j=16;j<span;j+=100){
            rect(j,y+1,4,plankWidth-2,'#271d2423')
            rect(j+1,y+2,1,1,ink);rect(j+1,y+plankWidth-3,1,1,ink)
          }
        }
      }
      g.restore()
    }
    // The old fare road has paired bands of inlaid blue slate. The boat
    // hands translated the motif into green paint and nail heads on wood.
    function stripe(x,z,x1,z1,c,stone){
      const u=X(x),v=Z(z),n=round(hypot(x1-x,z1-z)*S)
      g.save();g.translate(u,v);g.rotate(Math.atan2(z1-z,x1-x))
      rect(0,-4,n,8,stone?'#c39977':'#57303972')
      for(let i=0;i<n-6;i+=12){
        rect(i,-3,min(n-i,11),6,c)
        rect(i+2,-3,7,1,'#f6eac054')
        rect(i+4,-1,2,2,i%60?brass:salt)
        if(!stone)for(let j=0;j<6;j++)rect(i+rr(0,12),rr(-4,4),rr(1,4),1,'#965f489c')
      }
      g.restore()
    }
    for(const s of [-1,1]){
      stripe(-32,9+s*1.68,-18,9+s*1.68,teal,true)
      stripe(-18,9+s*1.68,-16.5,9+s*1.68,'#236767b0')
      stripe(-13.5,9+s*1.68,-1.5,9+s*1.68,'#236767b0')
      stripe(1.5,9+s*1.68,12,9+s*1.68,'#236767b0')
      stripe(12,9+s*1.68,23,9+s*1.68,teal,true)
      stripe(-15+s*1.5,7.32,-15+s*1.5,-10,'#ffba60a6')
      stripe(s*1.5,7.32,s*1.5,-5.25,'#f4ead9aa')
      stripe(19+s*1.46,7.32,19+s*1.46,5,teal,true)
    }
    // Split brass shuttle set into an eight-sided fan, the mark of the
    // net menders' guild. Turn each point toward a crew's berth.
    function shuttle(x,z,yaw,stone=false){
      g.save()
      g.translate(X(x),Z(z));g.rotate(yaw)
      for(let i=-39;i<=39;i++) {
        const r=min(floor(sqrt(39*39-i*i)),36,49-abs(i))
        rect(i,-r,1,r*2,stone?'#533e3e':'#663b329e')
        if(r>=3)rect(i,2-r,1,r*2-4,stone?'#bfd5b3':'#ddab73b0')
        if(r>=6)rect(i,4-r,1,r*2-8,stone?'#315350':'#1f4947b8')
        if(i%5===0&&r>9)for(const sign of [-1,1])rect(i,(r-7)*sign,1,3,'#ffe4a1')
      }
      for(let i=-21;i<=21;i++){
        const u=round((1-(i/21)**2)*9)
        rect(i,-u,1,2*u+1,i%4?'#e3a550':'#cc8945')
        if(u>4)rect(i,3-u,1,2*u-5,'#30444b')
      }
      for(const s of [-1,1])for(const other of [-1,1])
        line(15*s,1,24*s,other*12,ivory,2)
      line(-9,-4,9,4,salt,2);line(-9,4,9,-4,amber,2)
      for(let i=0;i<138;i++)rect(rr(-33,33),rr(-27,27),rr(1,4),rr(1,3),'#8a503b60')
      g.restore()
    }
    shuttle(-27,9,0,true);shuttle(-15,9,PI*.5);shuttle(0,9,PI*.5)
    shuttle(19,9,PI*.5,true);shuttle(23,-3.4,0,true)
    function shade(x,z,a,b,c) {
      g.save();g.translate(X(x),Z(z));g.scale(S*a,S*b)
      const f=g.createRadialGradient(0,0,.12,0,0,1)
      f.addColorStop(0,c);f.addColorStop(1,'#221c3100')
      g.fillStyle=f;g.fillRect(-1,-1,2,2)
      g.restore()
    }
    for(const p of t.piers)if(!p.arch)shade(p.x,p.z,.63,.59,'#1d1629be')
    for(const p of t.houses)shade(p.x,p.z+p.d*.5,p.w*.87,2.15,'#1a1925c7')
    for(const p of t.ways)shade(p.x,p.z,.67,.65,'#18172a90')
    for(const p of t.loads) {
      const radius=p.type==='cargo'?1.37:p.type==='fish'||p.type==='pots'?2.62:.82
      shade(p.x,p.z,radius*p.size,.35+radius*.44,'#16132baf')
    }
    shade(-11,5.75,4,.95,'#221624a1');shade(23,-10.5,3.7,1.8,'#221625a1')
    // High-water stains follow the grain of individual boards. Mix old
    // rope scuffs and the pale slivers left after a day of mending floats.
    for(let i=0;i<630;i++){
      const d=pick(t.decks)
      if(d.kind==='stair'||d.kind==='stone')continue
      const a=rr(d.x0+.32,d.x1-.32),b=rr(d.z0+.32,d.z1-.32)
      const x=X(a),z=Z(b)
      for(let j=0;j<rr(3,11);j++){
        const n=rr(1,7),m=rr(1,3)
        const c=pick(['#eeb67747','#46253248','#c688534a','#d4cfaf4e'])
        rect(x+rr(-9,10),z+rr(-11,11),d.w>d.d?m:n,d.w>d.d?n:m,c)
      }
    }
    for(const [a,b,r] of [[-15,-11,.61],[-5.5,-3.5,.37],[7,10.5,.79],[22,-17,.63]]){
      const u=X(a),v=Z(b)
      for(let i=0;i<75;i++){
        const q=i*PI/39.5
        if(rr(0,1)>.22)rect(u+S*r*cos(q),v+S*r*sin(q),2,2,'#3b283459')
        if(rr(0,1)>.28)rect(u+S*r*1.25*cos(q),v+S*r*1.26*sin(q),2,2,'#d8d29b7c')
      }
    }
    for(const {along,axis,side,from,to} of t.rims) {
      const u=along?X(from):X(axis),v=along?Z(axis):Z(from)
      for(let j=0;j<(to-from)*S;j+=2){
        const length=round(rr(7,21))
        const c=pick(['#23223966','#331c2b4d','#44617a58'])
        if(along)rect(u+j,v-(side>0?length:0),2,length,c)
        else rect(u-(side>0?length:0),v+j,length,2,c)
      }
    }
    watch.paintWatch(g,X(23),Z(-16),S)
  })
}

function platform(k,t,{wall,timber,wood},watch){
  const {quad,box,beam,post,pick}=k
  const map=dockPainting(k,t,watch)
  for(const d of t.decks){
    const {x0,x1,z0,z1,w,kind,base,end}=d
    const level=kind!=='stair'
    const n=level?1:18
    for(let i=0;i<n;i++){
      const a=z1-d.d*i/n,b=z1-d.d*(i+1)/n,y=base+(end-base)*(i+.5)/n
      const uv=[(x0+32)/64,(23-a)/47,(x1+32)/64,(23-b)/47]
      quad([x0,y,a],[x1,y,a],[x1,y,b],[x0,y,b],white,map,uv)
      if(!level) {
        quad([x0,y-.23,a],[x1,y-.23,a],[x1,y,a],[x0,y,a],'#c99473',wood,[1,.29])
        box(d.x,y-.008,a-.005,w+.04,.042,.045,i%3?brass:salt)
        for(const side of [-1,1]){
          box(d.x+(w/2-.38)*side,y+.005,a-.16,.225,.015,.29,i%3?teal:iron)
          box(d.x+(w/2-.38)*side,y+.017,a-.16,.126,.016,.054,salt)
          const x=d.x+w*.5*side
          quad([x,y-.25,a],[x,y-.25,b],[x,y,b],[x,y,a],white,wood,[.11,.25])
        }
      }
    }
    if(level&&kind!=='stone') {
      // A belly beam where the shipwrights join two differently grained
      // landings. Let a little daylight through between bearer and pier.
      const n=max(1,Math.ceil(d.w/3.7))
      for(let i=0;i<n;i++) box(x0+(i+.5)*w/n,base-.28,d.z,.23,.34,d.d-.18,'#956663',timber)
    }
  }
  for(const edge of t.rims){
    const {deck:d,along,axis,side,from,to}=edge
    const stone=d.kind==='stone'
    const point=(u,h=0,offset=0)=>{
      const x=along?u:axis+offset*side,z=along?axis+offset*side:u
      return [x,d.base+(d.end-d.base)*(d.z1-z)/d.d+h,z]
    }
    if(stone){
      const height=d.base+1.24
      quad(point(from,-height),point(to,-height),point(to),point(from),white,wall,
        [from*.225,0,to*.225,height*.375])
      // A separate course of tar-black blocks records the winter tides.
      const base=.1-d.base
      quad(point(from,-height,.015),point(to,-height,.015),point(to,base,.015),
        point(from,base,.015),'#585d5c',wall,[from*.225,0,to*.225,.52])
      const n=Math.ceil((to-from)/.92)
      for(let i=0;i<n;i++){
        const u=from+(to-from)*i/n,v=from+(to-from)*(i+1)/n
        beam(point(u,-.11),point(v-.012,-.11),.23,pick(rind),.29)
      }
      beam(point(from,-.31),point(to,-.31),.1,sea,.2)
      for(let i=from+.71;i<to-.36;i+=2.8){
        const [x,y,z]=point(i,-height/2-.09)
        box(x,y,z,.47,height-.18,.48,white,wall)
        box(x,d.base-.37,z,.56,.18,.56,pick(rind))
        box(x,d.base-.56,z,.53,.19,.53,teal)
      }
    }else {
      quad(point(from,-.32),point(to,-.32),point(to),point(from),white,wood,
        [0,0,(to-from)*.32,.19])
      for(const h of [-.28,-.057])beam(point(from,h,-.02),point(to,h,-.02),.096,h<-.2?ink:amber)
      if(to-from>=1.1){
        beam(point(from,-.35,-.18),point(to,-.35,-.18),.19,oak,.22)
        for(let q=from+.48;q<to-.38;q+=2.2){
          const [x,y,z]=point(q,-.24,-.21)
          post(x,y,z,.153,.56,iron,.153,6)
          post(x,y+.253,z,.161,.07,brass,.161,6)
        }
      }
    }
  }
}

function marker(k,x,y,z,r=.17) {
  const {post,box,glow}=k
  post(x,y+.38,z,.052,.76,iron,.052,6)
  for(const h of [.4,.73])post(x,y+h,z,r*.74,.055,brass,r*.81,8)
  post(x,y+.58,z,r*.62,.3,'#ffe896',r*.62,6)
  post(x,y+.8,z,r,.14,teal,.026,8)
  for(const s of [-1,1])box(x+s*r*.56,y+.57,z+.06,.02,.32,.03,iron)
  glow(x,y+.57,z+.1,1.48,'#ffa144',.81)
}

function piling(k,t,{timber,rush,strands}){
  const {beam,post,rr,pick,sprite,quad}=k
  for(const p of t.piers){
    if(p.arch)continue
    const {x,y,z,r}=p
    const thin=r<.12
    const h=y+1.33
    post(x,h*.5-1.24,z,r+.025,h,white,r,7,timber)
    post(x,-.38,z,r+.037,1.19,'#566150',r+.026,7,timber)
    for(const y1 of [.17,y-.29])post(x,y1,z,r+.055,.125,ink,r+.048,7)
    if(thin||rr(0,1)>.48){
      const width=rr(.27,.86),height=rr(.34,1.15)
      sprite(x,y-height*.5+.05,z+.21,width,height,strands,white,.024)
      sprite(x,y+.104,z,rr(.52,.89),.51,rush,white,.04)
      if(thin)sprite(x-.24,y+.072,z+.11,.58,.43,rush,white,.085,.8)
    }
  }
  // The high platforms use two levels of bracing and a firmer rail. Low
  // footbridges have softer sagging lines, except the open skiff berth.
  const placed=new Set()
  for(const [i,edge] of t.rims.entries()){
    const {deck:d,from,to,along,axis,side,gap}=edge
    if(gap||to-from<.85)continue
    const stone=d.kind==='stone',thin=d.kind==='trail'
    const n=Math.ceil((to-from)/(stone?3:3.1)),step=(to-from-.32)/n
    function point(u,h){
      const x=along?u:axis-.16*side,z=along?axis-.16*side:u
      return [x,d.base+(d.end-d.base)*(d.z1-z)/d.d+h,z]
    }
    const banister=d.kind==='stair'
    const height=banister?.97:thin?.38:stone?.73:axis===-20?.48:.81
    const r=thin?.07:stone?.139:.103
    for(let j=0;j<=n;j++){
      const at=from+.16+j*step,[x,y,z]=point(at,0)
      const key=round(x*16)*1024+round(z*16)
      if(!placed.has(key)){
        placed.add(key)
        post(x,y+height*.54,z,r,height*1.15,stone?teal:oak,r*.92,6)
        post(x,y+.046,z,r*1.4,.124,ink,r*1.4,6)
        post(x,y+height,z,r*1.26,.076,brass,r*1.26,6)
        post(x,y+height-.11,z,r*1.13,.109,ink,r*1.17,6)
        if(!thin&&j===0&&(i%4===0||banister))marker(k,x,y+height+.08,z,.24)
      }
      if(j===n)continue
      if(!stone && !thin && step>1.1){
        const length=banister?.92:d.base>3?2.49:1.26
        beam(point(at,-length),point(at+step,-.36),.139,'#704741')
        if(length>2)beam(point(at+step,-length),point(at,-.36),.139,'#734940')
      }
      if(banister){
        beam(point(at,height),point(at+step,height),.12,iron,.14)
        beam(point(at,height+.051),point(at+step,height+.051),.06,brass,.094)
        beam(point(at,.46),point(at+step,.46),.072,oak)
      }else if(!thin){
        const drop=stone?.078:.188
        const knot=u=>point(at+step*u,height-.13-drop*sin(PI*u))
        for(let m=0;m<6;m++)beam(knot(m/6),knot((m+1)/6),.038,stone?iron:rope)
        if(i%4===2&&step>1.4) for(let m=1;m<=3;m++){
          const [px,py,pz]=knot(m*.25)
          const a=along?.091:0,b=along?0:.091,h=rr(.17,.31)
          quad([px-a,py-h,pz-b],[px+a,py-h+.036,pz+b],[px+a,py,pz+b],[px-a,py,pz-b],
            pick([salt,red,sea,amber]),null,null,[.065,.065,0,0])
        }
      }
    }
  }
}

// The abandoned bridge is a cut-off piece of aqueduct. The middle span
// has one brass tally stud for every name on the opposite bank. The
// twenty-fourth socket is still empty.
function oldSpans(k,t,{wall,strands,rush}){
  const {box,post,beam,quad,tri,sprite,pick,rr}=k
  const front=-14,back=-16
  const spring=.65
  for(const x of t.bridge){
    const small=abs(x)>10,foot=small?1.42:1.79
    box(x,1.56,-15,foot,5.57,2.17,'#b19893',wall)
    box(x,-.36,-15,foot+.14,1.76,2.23,'#68706a',wall)
    box(x,spring-.18,-15,foot+.18,.2,2.32,'#d9b89a')
    box(x,spring+.02,-15,foot+.27,.2,2.42,teal)
    box(x,spring+.135,-15,foot+.32,.086,2.48,'#ba987d')
    for(const s of [-1,1]){
      const X=x+s*(foot*.5-.22)
      box(X,2.48,-13.88,.25,3.36,.24,pick(rind))
      box(X,3.87,-13.88,.34,.16,.29,'#dbc79d')
    }
    const y=small?4.43:5.2
    box(x,y-.74,-15,foot+.02,1.33,2.26,white,wall)
    box(x,y-.21,-15,foot+.25,.18,2.38,pick(rind))
    box(x,y-.056,-15,foot+.18,.14,2.4,teal)
    // Left-behind guides for the water gate. Rust has eaten the central
    // rack. The remaining teeth stop at a different height on each pier.
    if(!small){
      box(x,2.6,-13.82,.63,3.65,.29,'#74534c')
      box(x,2.6,-13.62,.37,3.63,.14,ink)
      const count=x<0?9:13
      for(let i=0;i<count;i++)box(x,1+i*.217,-13.52,.23,.088,.17,i%4?amber:brass)
      for(const h of [1.04,2.69,4.19]){
        box(x,h,-13.68,.86,.176,.28,teal)
        for(const u of [-.3,.3])box(x+u,h,-13.5,.073,.065,.05,brass)
      }
      for(let i=0;i<24;i++){
        const a=i*PI/12,b=a+PI/12
        const point=(a,r)=>[x+cos(a)*r,4.29+sin(a)*r,-13.43]
        beam(point(a,.64),point(b,.64),.112,i%3?teal:amber)
        if(i%3===0)beam(point(a,0),point(a,.68),.075,oak)
      }
      box(x,4.29,-13.36,.29,.29,.19,brass)
      box(x,4.29,-13.23,.14,.14,.12,iron)
    }
    for(let i=0;i<7;i++){
      const px=x+rr(-foot*.5,foot*.5)
      sprite(px,spring-rr(.1,.58),-13.72,.55,rr(.5,1.08),strands,white,.017)
      sprite(px,y+.12,-14.66,.66,rr(.43,.91),rush,white,.086)
    }
    if(small||x===6){
      const height=x===6?1.73:rr(.35,.95)
      box(x,y+height*.5,-15,.79,height,1.13,white,wall)
      box(x,y+height,-15,.92,.19,1.3,pick(rind))
      box(x,y+height+.13,-15,.59,.077,.83,teal)
      if(x===6)post(x,y+height+.36,-15,.19,.45,brass,.031,7)
    }
  }
  for(let j=1;j<t.bridge.length;j++){
    const a=t.bridge[j-1],b=t.bridge[j],x=(a+b)*.5,centre=x===0
    const radius=(b-a)*.5-(centre?.81:.66)
    const rise=centre?3.49:2.42
    const height=u=>centre?5.2:4.43+.77*max(0,(12-abs(u))/6)
    const n=centre?32:16
    function arc(i,z=front,h=0){
      const angle=(i/n-.5)*PI
      return [x+(radius+h)*sin(angle),spring+(rise+h)*cos(angle),z]
    }
    for(let i=0;i<n;i++){
      const A=arc(i),B=arc(i+1)
      const X=A[0],Y=B[0],u=height(X),v=height(Y)
      const tint=pick(rind)
      for(const z of [back,front]){
        const face=z===front?.023:-.023
        const depth=centre?.44:.31
        quad(arc(i,z),arc(i+1,z),[Y,v,z],[X,u,z],white,wall,
          [X*.24,A[1]*.38,Y*.24,v*.38])
        const za=z+face
        quad(arc(i,za),arc(i+1,za),arc(i+1,za,depth),arc(i,za,depth),tint)
        beam(arc(i,za+face,.01),arc(i+1,za+face,.01),.068,'#765a50',.093)
        if(i%2===0)beam(arc(i,za+face),arc(i,za+face,depth),.023,ink)
        if(centre)beam(arc(i,za+face,.53),arc(i+1,za+face,.53),.082,teal)
      }
      quad(A,B,arc(i+1,back),arc(i,back),'#785956',wall,[0,0,(i+1)%2?.25:.33,.75])
      quad([X,u,front],[Y,v,front],[Y,v,back],[X,u,back],'#b29e81',wall,[X*.32,0,Y*.32,.75])
      if(centre && i>=4 && i<28){
        const q=arc(i+.5,front+.053,.53)
        box(...q,.127,.134,.071,i===27?ink:brass)
        if(i!==27)box(q[0]-.016,q[1]+.019,q[2]+.049,.05,.057,.043,ivory)
      }
      for(const z of [back,front]){
        beam([X,u-.23,z],[Y,v-.23,z],.126,teal,.199)
        beam([X,u-.096,z],[Y,v-.096,z],.165,tint,.227)
        if((i%6===2&&rr(0,1)>.32)||i===9){
          const length=rr(.48,1.74)
          sprite(X,u-length*.5,front+.146,rr(.6,1.36),length,strands,white,.024)
          sprite(X,u+.17,z,rr(.6,1.26),rr(.4,1.02),rush,white,.071)
        }
      }
    }
    // An unlevel walkway was once supported by iron stanchions. Leave
    // isolated sections at each end, so the broken joints read clearly.
    for(let i=0;i<=6;i++) {
      const q=a+(b-a)*i/6
      if(!i||i===6||(i===3&&x!==0))continue
      const y=height(q),top=rr(.27,.86)
      beam([q,y-.05,-14.23],[q+.23*(i%3-1),y+top,-14.23],.096,teal)
      if(i===1||i===4){
        const f=q+(b-a)/6
        beam([q,y+top,-14.23],[f,height(f)+.27,-14.23],.064,iron)
      }
    }
  }
  // One sampler still twists on the great wheel. It uses the same bands
  // as the sail dyer on the south landing.
  for(const s of [-1,1]){
    const x=6+s*.63
    beam([x,6.45,-14.82],[x,6.96,-14.46],.086,oak)
    tri([x-.16,6.93,-14.46],[x+.16,6.93,-14.46],[x,5.76,-14.46],s>0?red:sea,null,null,[0,0,.22])
    beam([x-.17,6.93,-14.46],[x+.17,6.93,-14.46],.053,brass)
  }
}

// Carry the carved path back to the Dunlin bank. The broken tide-gate
// frames the transition so travellers stepping west see a road ahead.
function westGate(k,{wall,wood,timber,strands,rush,roof}) {
  const {box,beam,post,tri,quad,sprite,pick,rr}=k
  for(let i=0;i<10;i++){
    const x=-34-4*i
    box(x,1.03,9,4,.34,4.02,'#d6d3c1',wall)
    for(const side of [-1,1]){
      const z=9+side*1.92
      box(x,.82,z,4,.39,.24,teal)
      box(x,1.13,z,4,.26,.33,pick(rind))
      box(x,.06,z,.95,2.25,.7,white,wall)
      box(x,1.59,z,.25,1.03,.28,teal)
      box(x,2.07,z,.36,.12,.35,brass)
      box(x,1.84,z,4,.15,.12,iron)
      box(x,1.92,z,4,.065,.12,amber)
      if(i%2===0)marker(k,x,2.17,z,.22)
    }
  }
  for(const side of [-1,1]){
    const z=9+side*1.7
    box(-32.16,1.77,z,.87,1.13,.89,white,wall)
    box(-32.16,2.31,z,.98,.25,1.01,pick(rind))
    box(-32.16,3.62,z,.58,2.39,.56,white,timber)
    for(const h of [2.56,4.11,4.68]){
      box(-32.16,h,z,.68,.126,.67,iron)
      box(-32.16,h+.081,z,.673,.062,.68,brass)
    }
    for(const s of [-1,1]){
      beam([-32.16+s*.26,3.71,z],[-32.16+s*.26,4.65,z-side*.91],.13,teal)
      beam([-32.16+s*.15,3.56,z],[-32.16+s*.93,4.63,z],.14,oak)
    }
    box(-31.51,4.23,z,.09,.91,.08,iron)
    box(-31.51,4.49,z,.68,.114,.114,teal)
    marker(k,-31.51,3.26,z,.32)
    for(let i=0;i<5;i++)sprite(-31.87,1.33,z+rr(-.31,.31),.51,.54,rush,white,.032)
  }
  box(-32.16,4.81,9,1.98,.35,4.34,white,wood)
  box(-32.16,4.61,9,2.12,.1,4.46,teal)
  for(const side of [-1,1]) {
    const q=-32.16+side*1.29
    tri([q,4.96,6.75],[q,4.96,11.25],[q,5.97,9],white,wood)
    const z=9+side*2.45
    quad([-33.59,4.92,z],[-30.73,4.92,z],[-30.73,6.03,9],[-33.59,6.03,9],white,roof,[1,1.375])
    beam([-33.63,4.92,z],[-30.69,4.92,z],.092,teal)
    for(const dx of [-1,1]){
      const px=-32.16+dx*1.46
      beam([px,6.03,9],[px,4.92,z],.086,brass)
      beam([px,4.92,z],[px,4.97,z+side*.28],.092,brass)
      beam([px,4.97,z+side*.28],[px,5.18,z+side*.38],.083,amber)
      post(px,5.21,z+side*.38,.068,.147,brass,.022,6)
    }
    box(-32.16,4.78,z,2.88,.186,.16,teal)
    box(-32.16,4.68,z,2.96,.057,.17,amber)
    for(let i=-3;i<=3;i++)box(-32.16+i*.4,4.79,z+side*.082,.095,.098,.038,brass)
  }
  box(-32.16,6.076,9,3.23,.138,.21,teal)
  post(-30.58,6.17,9,.131,.27,brass,.024,7)
  sprite(-31.84,4.25,10.91,.83,1.23,strands,white,.03,.39)
}

function fishingGear(k) {
  const {frame,beam,box,post}=k
  // A short light line ends in a pair of needles, a shade too fine for
  // mending a sail. Reserve the clear channel at the pier for the skiff.
  for(const [x,z,yaw,size,y] of [[-17.12,-11.86,.09,1,1.2],[-14.86,5.53,1,.77,1.2],
    [-9,11.96,-.6,.86,1.2],[13.14,6.6,0,.78,1.2],[26.24,-17.4,.78,.9,3.6]]){
    frame(x,y+.03,z,yaw,size,()=>{
      const coil=i=>{
        const r=.158+i*.006,u=i*.602
        return [r*cos(u),.011+i*.00032,r*sin(u)*.79]
      }
      for(let i=0;i<45;i++)beam(coil(i),coil(i+1),.049,i%3?rope:brass)
      beam(coil(45),[.38,.014,.33],.045,rope)
      beam([.38,.014,.33],[.72,.014,.26],.045,rope)
      for(const s of [-1,1]){
        const xx=.54+s*.04
        box(xx,.02,.043,.05,.064,.29,oak)
        box(xx,.046,-.049,.058,.034,.086,brass)
      }
    })
  }
  for(const [x,z,yaw,deck] of [[-5.95,-3.55,.035,1.2],[.67,15.89,.027,1.2],
    [19.1,-14.3,-.05,3.6],[27.4,7.48,-.13,1.2]]){
    frame(x,deck+.017,z,yaw,1,()=>{
      box(0,0,0,1.27,.018,.91,ink)
      for(let j=-4;j<=4;j++)box(j*.134,.014,0,.125,.019,.83,j%2?'#814d37':'#925a43')
      for(const s of [-1,1]){
        box(0,.023,s*.403,1.26,.017,.061,iron)
        box(s*.59,.023,0,.062,.017,.83,iron)
        box(s*.46,.028,-.21,.11,.021,.42,teal)
        for(const q of [-.35,-.14,-.04,.34])post(s*.46,.048,q,.028,.023,brass,.016,5)
      }
      box(0,.031,.23,.24,.036,.16,ink)
      box(0,.063,.21,.2,.029,.071,brass)
    })
  }
}

export function buildQuays(k,t,pass) {
  k.random(88009)
  const maps=swatches(k)
  const watch=pass.modules['haven/latchWatch.js']
  platform(k,t,maps,watch)
  piling(k,t,maps)
  oldSpans(k,t,maps)
  westGate(k,maps)
  fishingGear(k)
  const {prop}=pass.modules['haven/dunlinProps.js']
  for(const p of t.loads) {
    const {x,z,size,yaw}=p
    k.frame(x,t.ground(x,z),z,yaw,size,()=>prop(k,p))
  }
  for(const {x,z,text} of t.ways){
    k.frame(x,t.ground(x,z),z,0,1.06,()=>prop(k,{type:'sign',text}))
  }
  watch.buildWatch(k,maps)
}
