// Dunlin. Tide marks, old lock masonry and two bridges share one shelf
// profile with the controller. Each bank has one continuous pixel painting.
// World coordinates drive deposits of moss, wear, contact shade and inlay.
const {min,max,abs,floor,round,PI,cos,sin,sqrt,hypot}=Math
const brass='#df9c55',gilt='#ffdf8d',iron='#203440',teal='#2c585d',oak='#57373b'
const shade=['#857b79','#a29687','#736b69','#96897d','#847775','#716466']
const pale=['#cdc1a0','#ded3ba','#d4c3ad','#b39683','#c6b99e']
const white='#ffffff'

function random(seed){
  return (a=0,b=1)=>a+(b-a)*((seed=(Math.imul(22695477,seed)+1)>>>0)/4294967296)
}
function tools(c,rr){
  const pick=a=>a[floor(rr(0,a.length))]
  function rect(x,y,w,h,col){
    c.fillStyle=col
    c.fillRect(floor(x),floor(y),round(w),round(h))
  }
  function dot(x,y,r,col){
    c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,PI*2);c.fill()
  }
  function block(x,y,u,v,col){
    rect(x+1,y+1,u-2,v-1,'#352c3559')
    rect(x+2,y,u-4,v-2,col);rect(x+1,y+1,u-2,v-4,col)
    rect(x+2,y,u-4,1,'#ffe9c254');rect(x+1,y+1,1,v-4,'#efd9b332')
    rect(x+3,y+v-3,u-6,1,'#49374250');rect(x+u-2,y+2,1,v-5,'#5b445025')
    for(let i=0;i<6;i++)rect(rr(x+2,x+u-4),rr(y+1,y+v-3),rr(1,u*.22),rr(1,3),
      pick(['#50444424','#6d484723','#59433c24','#fff4db46']))
    if(rr()<.18){
      const a=floor(rr(3,u-5))+x
      let i=0
      for(let b=a;i<v*.6;i++){
        b+=floor(rr(-1,2))
        rect(b,y+i,1,1,'#422f3c5e')
      }
    }
  }
  function grain(w,h){
    const img=c.getImageData(0,0,w,h),data=img.data
    for(let i=0;i<data.length;i+=4) {
      const g=rr(-9,10)
      data[i]+=g;data[i+1]+=g;data[i+2]+=g
    }
    c.putImageData(img,0,0)
  }
  return {block,pick,rect,dot,grain}
}
function surfaces({texture}){
  const wall=texture('dunlinMasonry',160,96,(c,w,h)=>{
    const rr=random(807),{block,pick,rect,grain}=tools(c,rr)
    rect(0,0,w,h,'#473c47')
    for(let j=0;j<8;j++)for(let x=j%2?-16:0;x<w;x+=32){
      block(x,12*j,32,13,pick(shade))
      if(rr()<.46)for(let s=0;s<5;s++)
        rect(x+rr(2,27),j*12-1,rr(2,5),rr(2,6),pick(['#66694b8f','#586343ba','#373b374e']))
    }
    grain(w,h)
  })
  const bridge=texture('arch cobbles',96,96,(c,w,h)=>{
    const rr=random(300),{block,pick,rect,grain}=tools(c,rr)
    rect(0,0,w,h,'#7a6964')
    for(let j=0;j<8;j++)for(let x=j%2?-12:0;x<w;x+=24)
      block(x,12*j,25,13,pick(pale))
    grain(w,h)
  })
  const wood=texture('dock timbers',144,64,(c,w,h)=>{
    const rr=random(73),{pick,rect,grain}=tools(c,rr)
    rect(0,0,w,h,'#3a2831')
    for(let i=0;i<8;i++){
      const y=i*8
      rect(0,y,w,7,pick(['#865443','#815a50','#a0694c','#8f5a47','#75493e']))
      rect(0,y,w,1,'#fede9e64')
      for(let j=0;j<32;j++)rect(rr(0,w),y+rr(0,7),rr(1,25),1,j%4?'#401e2328':'#ffce932d')
      const t=floor(rr(0,9))*16
      rect(t,y,1,8,'#3d2730');rect(t-2,y+4,1,1,'#191a24');rect(t+2,y+2,1,1,iron)
    }
    grain(w,h)
  })
  return {wall,wood,bridge}
}

function paintRose(c,x,z,r,rr){
  const {dot,pick}=tools(c,rr)
  c.save()
  c.translate(x,z)
  dot(0,0,r+2,'#7f7166')
  dot(0,0,r,'#d6ab70')
  dot(0,0,r-4,'#795a4d')
  dot(0,0,r-6,'#4a666b')
  dot(0,0,r-16,'#cfaa79')
  dot(0,0,r-19,'#40565b')
  for(let i=0;i<32;i++) {
    c.rotate(PI/16)
    if(i%2)dot(0,11-r,2,'#f0c882')
    else {
      c.fillStyle=i%4?'#dbc896':'#d36843'
      c.fillRect(-1,5-r,2,9)
    }
  }
  for(let i=0;i<8;i++){
    const tip=-(i%2?r*.60:r*.88)
    for(const j of [-1,1]){
      c.fillStyle=j===1?'#a36b4a':i%2?'#d8954d':'#ffdfa2'
      c.beginPath();c.moveTo(0,tip);c.lineTo(10*j,-11);c.lineTo(0,0);c.fill()
    }
    c.rotate(PI*.25)
  }
  dot(0,0,11,'#d8bc85');dot(0,0,9,teal)
  dot(0,0,6,'#a5523f');dot(-1,-1,4,gilt)
  // Broken tesserae keep the old port emblem from looking printed.
  for(let i=0;i<470;i++){
    const a=rr(0,PI*2),b=rr(0,r)
    c.fillStyle=pick(['#d4bc822e','#ecdbc638','#2e344c46'])
    c.fillRect(floor(b*cos(a)),floor(b*sin(a)),2,2)
  }
  c.restore()
}
function bankPainting(kit,{quay,props,houses,plants},side) {
  const size=36,W=32,H=40,L=side<0?-34:2
  const X=x=>(x-L)*size,Z=z=>(z+22)*size
  const rr=random(side*9327)
  const map=kit.texture('harbour'+side,size*W,size*H,(c,w,h)=>{
    const {block,pick,rect,grain}=tools(c,rr)
    const limestone=['#a59b91','#bbada0','#aa9e98','#b7a797','#c3b7a8','#ab9a8b','#a5968f']
    rect(0,0,w,h,'#736668')
    for(let j=0;j<h;j+=13){
      let x=rr(-22,-5)
      while(x<w){
        x=floor(x)
        const n=floor(rr(13,28))
        block(x,j,n+1,14,pick(limestone))
        x+=n
      }
    }
    const wet=x=>c.createLinearGradient(X(x),0,X(x+side*2.25),0)
    const edge=wet(side*quay)
    edge.addColorStop(0,'#3335409f');edge.addColorStop(1,'#42505900')
    rect(0,0,w,h,edge)
    // Hand-set boundary courses and a broken double line of blue slate
    // run all the way from the shuttered lock to the capstans.
    for(let y=0;y<Z(12.5);y+=18) {
      const x=X(side*quay)
      for(const i of [0,1]){
        const a=floor(x+side*(14+i*41)-(side<0?8:0))
        rect(a,y,8,18,'#d0af76')
        rect(a+1,y+1,6,17,pick(['#4a6466','#617476','#856c60','#638085']))
        rect(a+3,y+8,2,2,'#f8d086')
      }
    }
    for(const z of [-10,5,12.25]) {
      const span=z===12.25?30:z<0?25:21
      const a=X(side*quay),b=X(side*(quay+span))
      for(const d of z>10?[0]:[-1,1]){
        const v=round(Z(z+1.5*d))
        rect(min(a,b),v,abs(a-b),8,'#c2a078')
        for(let u=min(a,b);u<max(a,b);u+=17)
          rect(u,v+1,16,6,pick(['#52615f','#715c55','#8d7460','#968270']))
      }
    }
    for(let i=0;i<1450;i++){
      const u=rr(0,w),v=rr(0,h)
      for(let j=0;j<8;j++)rect(u+rr(-15,16),v+rr(-9,10),rr(1,8),rr(1,6),j%3?'#eec38e24':'#72533f1a')
    }
    function pool(x,z,rx,rz,col){
      c.save();c.translate(X(x),Z(z));c.scale(size*rx,size*rz)
      const g=c.createRadialGradient(0,0,0,0,0,1)
      g.addColorStop(0,col);g.addColorStop(1,'#2c273900')
      c.fillStyle=g;c.fillRect(-1,-1,2,2)
      c.restore()
    }
    // Grass overruns the old paving at the orchard and old kilns.
    function sod(x,z,rx,rz) {
      pool(x,z,1.45*rx,1.35*rz,'#605b2fdf')
      const leaves=['#567140','#796d36','#799442','#676835','#546036','#9ca345']
      for(let i=0;i<rx*rz*325;i++){
        const a=rr(0,2*PI),v=rr(0,1.12)
        const u=X(x+cos(a)*v*rx),b=Z(z+sin(a)*v*rz)
        rect(u,b,rr(2,12),rr(1,7),pick(leaves))
        if(i%4===0)rect(u,b-1,3,2,pick(['#adc644','#cb8a28','#e3c150']))
      }
    }
    if(side<0){
      paintRose(c,X(-13.55),Z(7.16),67,rr)
      sod(-26.8,-7.3,3.1,1.75)
      sod(-19.72,11.75,2.75,1.6)
      sod(-10.7,-6.8,3.2,1.68)
    }else{
      sod(23.12,-2.7,4.1,4.8)
      sod(22.14,.3,4,1.95)
      sod(28.47,-6.7,3,1.45)
      sod(19.64,-5,2.36,3.4)
      paintRose(c,X(16),Z(5.16),56,rr)
    }
    for(let i=0;i<2500;i++) {
      const x=rr(0,w),z=rr(0,h)
      rect(x,z,rr(1,5),rr(1,3),pick(['#c6906d','#95513e','#897461','#d8b67b','#eee0ae']))
    }
    for(const t of plants)if(t.x*side>0) {
      sod(t.x,t.z,t.size*.29,t.size*.22)
      pool(t.x,t.z,t.size*.6,t.size*.5,'#1b1329d6')
    }
    if(side<0){
      // Kettle has come straight from the water. Pairs of wet toe marks
      // run up the side of the path, paling toward the old lock.
      for(let i=0;i<15;i++){
        const x=X(-5.28-.066*i+.093*sin(i*2.7)+(i%2?.121:-.122))
        const z=Z(-11.57-i*.34+.067*sin(i*2))
        c.globalAlpha=.91-i*.034
        rect(x-2,z,4,3,'#302537')
        rect(x-3,z+1,6,2,'#544045')
        rect(x-4,z-2,2,2,'#3c2734')
        rect(x+2,z-2,2,2,'#3c2734')
        rect(x-1,z-3,2,2,'#3c2734')
      }
      c.globalAlpha=1
    }
    // Parallel planks of the lower wharf replace the stone at the tide line.
    for(let y=round(Z(12.55));y<h;y+=10){
      let x=round(rr(-130,-20))
      while(x<w){
        const d=floor(rr(105,193))
        rect(x,y,d,10,'#4f3938')
        rect(x+1,y,d-1,9,pick(['#956348','#a47555','#986543','#915c45','#885943','#99715a']))
        rect(x+2,y,d-4,1,'#efc0839e')
        for(let i=0;i<24;i++)rect(rr(x+2,x+d-10),rr(y,y+9),rr(2,22),1,i%4?'#4e2a2a3b':'#ffe59c49')
        for(const a of [x+3,x+d-5]){rect(a+1,y+4,2,2,'#bb8c60');rect(a,y+3,2,2,'#38282b')}
        x+=d
      }
    }
    for(const p of props)if(p.x*side>0) {
      const shop=['fish','pear','bread','pots'].includes(p.type)
      const rx=shop?(p.yaw?1.6:2.6):p.type==='cargo'?1.56:.83
      const rz=shop?(p.yaw?2.6:1.6):p.type==='cargo'?1.28:.76
      pool(p.x,p.z,rx*1.3,rz*1.3,'#27162aac')
      pool(p.x,p.z,rx,rz,'#1b0e23cf')
      if(p.type==='lantern')pool(p.x+.37,p.z+.15,1.67,1.7,'#ffab3d7a')
    }
    for(const {x,z,w,d} of houses)if(x*side>0){
      pool(x,z,w*.99,d*1.15,'#150e1ee6')
      for(let i=0;i<6;i++)rect(X(x-w*.5-.22*i),Z(z-d*.5-.2*i),w*size+15*i,d*size+14*i,'#2c1c302c')
    }
    grain(w,h)
  })
  return {map,u:x=>(x-L)/W,v:z=>1-(z+22)/H}
}

function docks(kit,ctx,maps) {
  const {ground,quay,bridges,waterY}=ctx
  const {box,quad,beam,post,pick}=kit
  const {wall,wood}=maps
  const H=(x,z)=>ground(x,z)
  for (const side of [-1,1]) {
    const {map,u,v}=bankPainting(kit,ctx,side)
    const xs=side===1?[quay,33]:[-33,-6.15,-5.77,-5.38,-5,-4.6,-quay]
    const zs=[-21,-15.5,-12,-7,-2,6.85,7.25,7.65,8,8.4,10.35,10.8,11.18,11.55,11.9,12.5,17]
    for(let j=1;j<xs.length;j++)for(let i=1;i<zs.length;i++){
      const x=xs[j-1],b=xs[j],z=zs[i],n=zs[i-1]
      quad([x,H(x,z),z],[b,H(b,z),z],[b,H(b,n),n],[x,H(x,n),n],white,map,[u(x),v(z),u(b),v(n)])
    }
    const x=side*quay
    // The last tidal steps descend toward it, with curved returns on each tread.
    if(side<0)for(let i=1;i<=5;i++){
      const l=-6.15+.39*(i-1)
      box(l+.195,-.14*(i-.5)-.09,9.375,.39,.18,2.06,pick(pale))
      box(l+.359,-.14*i-.044,9.375,.069,.13,2.07,'#7b6e67')
    }
    for(let j=1;j<zs.length;j++) {
      const z=zs[j],n=zs[j-1],a=waterY-.12
      const y1=H(x,z)-.025,y2=H(x,n)-.025
      const s=x+side*.03
      quad([s,a,n],[s,a,z],[s,y1,z],[s,y2,n],'#b3adbd',wall,
        [n*.22,0,z*.22,(max(y1,y2)-a)*.4])
      if(y1>1 || y2>1)
        beam([s,y1-1.1,z],[s,y2-1.1,n],.22,'#504852')
    }
    for(let i=0;i<38;i++) {
      const z=i-21,z1=z+1,m=z+.5
      const a=H(x,z),b=H(x,z1)
      const waterSteps=side<0&&m>=7&&m<12
      const width=waterSteps?.13:.34
      if(!bridges.some(p=>abs(m-p.z)<p.half))
        beam([x,a-.13,z],[x,b-.13,z1],width,pick(pale),.31)
      box(x-side*.06,waterY+.22,m,.18,.68,.98,pick(['#3a454b','#3f4852','#49504e']))
      if(i%3===0&&!waterSteps){
        const h=H(x,m)-waterY-.13
        box(x-side*.1,waterY+h*.5,m,.36,h,.42,'#a69aa0',wall)
        for(const y of [waterY+.63,H(x,m)-.44])box(x-side*.1,y,m,.47,.17,.54,shade[4])
      }
      if(!waterSteps&&!bridges.some(p=>abs(m-p.z)<p.half+.25)&&i%2===0){
        const y=H(x,m)
        post(x,y+.21,m,.167,.64,oak,.13,8,wood)
        post(x,y+.43,m,.17,.11,brass,.17)
        post(x,y+.59,m,.22,.18,iron,.212)
        if(m<14&&!bridges.some(p=>abs(m+1-p.z)<p.half+1)&&(side>0||m<5||m>12)){
          const y1=H(x,m+2)
          beam([x,y+.39,m],[x,(y+y1)/2+.19,m+1],.045,'#af8356')
          beam([x,(y+y1)/2+.19,m+1],[x,y1+.39,m+2],.045,'#9f7857')
        }
      }
    }
    // Open outer pier. Wave-worn oak posts and mooring rings.
    box(side*18.6,-.17,16.95,28.8,.355,.37,white,wood)
    box(side*18.6,-.57,16.83,28.8,.4,.27,white,wood)
    for(let i=0;i<15;i++){
      const a=side*(4.4+i*2)
      post(a,-.43,17,.236,1.98,white,.204,10,wood)
      post(a,.51,17,.246,.124,iron,.257)
      post(a,.58,17,.19,.04,'#a87a58')
      for(const y of [-.4,.29])post(a,y,17,.232,.084,'#c99767')
      beam([a,-.95,17],[a+side*.85,-.22,17],.159,'#6f4035')
    }
  }
  // The ferry chain crosses the lip between the planks and the water.
  // The player can step over the tail, while the bollard stays seaward.
  ctx.prop({type:'mooring',x:12.48,z:16.95,y:0,size:1.24,seed:914})
  let previous
  for(let i=0;i<19;i++) {
    const t=i/18,u=12.55+.17*sin(8*t)+1.38*t,z=16.91-2.73*t
    const h=.039+.47*(1-min(1,t*4.9))**2
    const col=i%5?iron:'#995738'
    const at=[u,h+.01,z],dx=1.38+1.36*cos(8*t),span=hypot(dx,2.73)/18+.045
    if(previous)beam(previous,at,.026,iron)
    previous=at
    kit.frame(u,h,z,-Math.atan2(dx,2.73),1,()=>{
      for(const s of [-1,1]){
        if(i%2) {
          box(.042*s,0,0,.034,.043,span,col)
          box(0,0,s*span*.5,.114,.043,.033,col)
        }else {
          box(0,.041+s*.045,0,.039,.035,span,col)
          box(0,.041,s*span*.5,.043,.116,.041,col)
        }
      }
    })
  }
}
function crossings(kit,{bridges,rise,quay,ground,waterY},maps) {
  const {quad,beam,box,post,glow,pick}=kit
  const {bridge,wall}=maps
  for(const {z,half} of bridges) {
    const near=z>0
    const crest=x=>ground(x,z)
    const trim=near?'#bb6544':'#43757c'
    const arch=x=>rise(z)+.07-(near?1.4:2.88)*(1-sqrt(max(0,1-(x/3.87)**2)))
    for(const s of [-1,1]){
      const a=s*3.95,h=crest(a)-waterY-.1
      box(a,waterY+h*.5,z,1.07,h,half*2+.11,white,wall)
    }
    for(let i=0;i<24;i++){
      const a=quay*(i/12-1),b=quay*((i+1)/12-1)
      const A=crest(a),B=crest(b)
      quad([a,A,z+half],[b,B,z+half],[b,B,z-half],[a,A,z-half],white,bridge,
        [a*.38,0,b*.38,half*.76])
      quad([a,arch(a),z+half],[b,arch(b),z+half],[b,arch(b),z-half],[a,arch(a),z-half],'#51434a',wall)
      for(const s of [-1,1]){
        const d=z+half*s,r=d-.11*s
        quad([a,arch(a),d],[b,arch(b),d],[b,B,d],[a,A,d],white,wall,[a*.25,0,b*.25,.41])
        const base=pick(pale)
        quad([a,arch(a),d+.026*s],[b,arch(b),d+.026*s],[b,arch(b)+.33,d+.026*s],[a,arch(a)+.33,d+.026*s],base)
        beam([a,A+.063,r],[b,B+.063,r],.22,base,.31)
        beam([a,A+.17,r],[b,B+.17,r],.05,trim,.285)
        beam([a,A+.68,r],[b,B+.68,r],.09,iron,.135)
        beam([a,A+.758,r],[b,B+.758,r],.065,brass,.16)
        if(i%6)box(a,A+.397,r,.063,.56,.067,trim)
        if(i%6===0||i===23){
          const x=i===23?b:a,y=crest(x)
          box(x,y+.424,r,.265,1.04,.29,teal)
          box(x,y+.805,r,.312,.08,.34,brass)
          box(x,y+.18,r,.358,.32,.374,base)
          post(x,y+.994,r,.21,.139,brass,.092)
          if(abs(x)>4){
            post(x,y+1.223,r,.137,.431,'#ffe793',.137)
            post(x,y+1.479,r,.229,.12,iron,.066)
            glow(x,y+1.23,r+.11,1.176,'#ffaf36',.82)
          }
        }
      }
    }
  }
}
function lock(kit,ctx,{wall,wood,bridge}) {
  const {box,beam,glow}=kit
  box(0,.99,-19.46,9.1,4.42,4.615,white,wall)
  box(0,3.184,-19.46,9.1,.08,4.664,'#beb9a3',bridge)
  for(const side of [-1,1]){
    const x=side*4.18
    box(x,1.45,-17.82,1.32,5.69,1.606,white,wall)
    box(x,4.28,-17.82,1.58,.45,1.78,shade[3])
    box(x,4.53,-17.82,1.4,.08,1.6,brass)
    for(let n=0;n<4;n++)box(x,4.69+.179*n,-17.82,1.97-.443*n,.221,1.82-.4*n,n===3?brass:teal)
    const a=side*1.82
    box(a,1.05,-16.91,3.55,4.53,.21,white,wood)
    for(const y of [-.4,1,2.73]) {
      box(a,y,-16.71,3.55,.24,.21,iron)
      for(let j=0;j<6;j++)box(a-1.4+.56*j,y,-16.572,.086,.086,.08,brass)
    }
    for(const u of [-1,1])box(a+u*1.66,1.156,-16.72,.202,4.69,.278,teal)
    beam([a-1.6*side,.09,-16.53],[a+side*1.6,2.81,-16.53],.28,oak)
    for(let n=0;n<2;n++) {
      const x=side*(.84+n*1.61)
      beam([x,2.7,-16.52],[x,5.54,-16.55],.062,iron)
      for(let i=0;i<12;i++)box(x,2.75+i*.22,-16.52,.139,.132,.096,i%3?brass:teal)
    }
    box(side*3.48,4,-16.95,.283,3.22,.27,oak)
    box(side*3.48,4.96,-16.89,.47,.306,.475,brass)
    box(x,3.68,-16.97,.347,.646,.346,'#ffc45b')
    for(const y of [3.36,3.99])box(x,y,-16.892,.425,.083,.415,iron)
    for(const s of [-1,1])box(x+s*.137,3.68,-16.781,.032,.592,.038,teal)
    glow(x,3.6,-16.57,1.99,'#ff9634')
    beam([side*3.48,4.28,-16.91],[side*2.52,5.42,-16.91],.165,oak)
    // Iron strapping and pegs on the counterweight beam.
    for(const q of [1.25,2.71,3.45]){
      box(q*side,5.59,-16.706,.129,.604,.45,iron)
      for(const y of [5.42,5.74])box(q*side,y,-16.465,.072,.072,.04,gilt)
    }
  }
  box(0,5.59,-16.7,7.67,.57,.39,'#6bafb3',wood)
  box(0,5.84,-16.7,7.98,.108,.57,brass)
  box(0,5.31,-16.7,7.87,.073,.46,teal)
  for(let i=0;i<18;i++) {
    const a=PI*2*i/18,x=.733*cos(a),y=.733*sin(a)
    beam([x,4.98+y,-16.36],[.733*cos(a+.35),4.98+.733*sin(a+.35),-16.36],.132,brass)
    if(i%3===0)beam([0,4.98,-16.36],[1.166*x,4.98+1.166*y,-16.36],.098,oak)
  }
  box(0,4.98,-16.35,.34,.34,.37,brass)
  box(0,4.98,-16.14,.154,.154,.102,oak)
  box(0,4.98,-16.075,.097,.097,.037,gilt)
  // A child-sized grate at the west jamb holds the missing ticket.
  box(-6,3.53,-17.76,2.48,.92,1.01,white,wall)
  box(-6,4.047,-17.76,2.66,.151,1.073,'#d5bc94')
  box(-6,3.531,-17.23,1.36,.67,.107,'#161721')
  for(let i=0;i<8;i++)box(-6.57+i*.164,3.54,-17.152,.069,.73,.057,'#556165')
  for(const y of [3.24,3.8])box(-6,y,-17.101,1.414,.057,.038,'#8b614c')
  box(-6.26,3.39,-17.08,.237,.148,.03,'#f1d1a5')
  for(const [i,[x,z,yaw]] of [[-3,-15.36,1.16],[-2.69,-15.06,-.95],
    [-1.96,-15.44,.73],[-2.43,-15.94,.58],[-3.16,-15.94,.84],[-2.08,-14.79,-.87],
    [-.72,-15.94,-.85],[.82,-16.16,1.47],[2.56,-15.48,1.13]].entries()){
    ctx.prop({type:'paper',x,z,y:ctx.waterY+.035,yaw,size:.84+(i%4)*.09,seed:i+1633})
  }
}


function hills(kit,ctx,{wall,bridge}) {
  const rr=random(884421)
  const {box,post,quad}=kit
  const {house,plant,ground,plants,props}=ctx
  const leaf=(type,x,z,size,y=ground(x,z),far=false)=>plant({type,x,y,z,far,size,seed:floor(rr(1,100000))})
  box(-9.5,2.982,-27.9,85,.39,14.05,'#79784f')
  box(32.96,.93,-27.9,.17,4.5,14.05,white,wall)
  box(-9.5,3.5,-21.95,85,1.23,1.25,white,wall)
  box(-9.5,4.215,-21.916,85,.259,1.42,'#d6bbab',bridge)
  for(let i=-8;i<=4;i++){
    const x=6.26*i,h=rr(3.44,7)
    house({x,z:-26+rr(-.5,.1),y:3.17,h,w:rr(5.04,6),d:5.74,seed:500+i,style:'house',far:true})
    for(let j=0;j<4;j++)leaf(j===0?'cypress':j%2?'alder':'pear',x+rr(-3,3),-32.7+rr(-2,2),rr(9,17),3.2,true)
    leaf(i%4?'alder':'cypress',x+rr(-1,2),-21,rr(3.7,9.1),3,true)
    for(let j=0;j<7;j++)leaf('hedge',x+j*.865,-20.29,rr(.78,1.26),3.1,true)
  }
  for(let j=0;j<48;j++){
    const x=rr(28.92,32.22),z=rr(-34,-22.22)
    leaf(j%4?'shrub':'hedge',x,z,rr(1.1,2.4),3.16,true)
    if(j%6===0)leaf(j%12?'pear':'cypress',x,z,rr(4.7,9.15),3.16,true)
  }
  for(const s of [-1,1]){
    const x=33*s
    for(const [a,b] of [[-21,-15.5],[-15.5,-12],[-12,-7],[-7,-2],[-2,17]]){
      const h=ground(x,a),k=ground(x,b)
      if(s>0) quad([x,-1.25,a],[x,-1.25,b],[x,k,b],[x,h,a],white,wall,[a*.26,0,b*.26,h*.56+1])
      else quad([x,h,a],[x-20,h,a],[x-20,k,b],[x,k,b],'#627245')
    }
    for(let i=0;i<24;i++){
      const z=16.8-i*1.64,x=s*32
      if(s>0&&z>3&&z<9)continue
      leaf(i%2?'hedge':'shrub',x,z,rr(1.1,1.7))
      leaf('grass',x-.45*s,z-.21,rr(.4,.75))
      if(s>0){
        if(i%3===0)leaf('cypress',32.54,z,rr(3.5,5.25),ground(x,z),true)
        continue
      }
      if(i%2===0)leaf(i%3?'pear':'alder',s*rr(32.8,34.6),z,rr(4.6,8.45),ground(x,z),true)
      leaf(i%3?'cypress':'alder',s*rr(36,42),z,rr(5.4,10.1),ground(x,z),true)
      for(let j=0;j<8;j++){
        const x=-rr(33,43),v=z+rr(-.7,.69)
        leaf(j%2?'shrub':'grass',x,v,j%2?rr(.9,2.2):rr(.5,.98),ground(x,v),true)
      }
    }
    for(let i=0;i<7;i++){
      const x=s*(4.62+rr(-.23,.43)),z=rr(-6.5,1.1)
      leaf('grass',x,z,rr(.23,.44))
      if(i%3)leaf('poppy',x,z,rr(.34,.6))
    }
    for(let i=0;i<75;i++){
      const x=s*rr(3.55,4.023),z=rr(-16,16)
      if(s<0&&z>7&&z<11)continue
      leaf('reed',x,z,rr(.35,1.16),-1.27)
    }
  }
  for(const {x,z,size} of plants) {
    if(z>12.5){
      post(x,.04,z,.685,.174,'#78635c',.75,10)
      post(x,.153,z,.749,.069,'#c7a77f',.791,10)
      post(x,.202,z,.692,.052,'#593c35',.669,10)
    }
    for(let j=0;j<43;j++) {
      const v=z>12.5?rr(.17,.65):rr(.08,.33)*size,a=rr(0,PI*2)
      const u=x+v*cos(a),b=z+v*.68*sin(a)
      leaf(j%9?'grass':'poppy',u,b,rr(.18,.45),ground(u,b)+(z>12.5?.18:0))
    }
    for(let j=0;j<3;j++){
      const a=rr(0,PI*2)
      leaf('shrub',x+.526*cos(a),z+.414*sin(a),rr(.39,.694))
    }
  }
  for(const {x,z} of props)for(let j=0;j<3;j++)
    if(z<12.27&&x!==-16)leaf('grass',x+rr(-.4,.4),z+rr(-.26,.26),rr(.16,.26))
  for(let i=0;i<295;i++) {
    const x=rr(18.7,27.3),z=rr(-6.6,1.67)
    if(x<21&&z>-.4)continue
    leaf(i%11?'grass':'poppy',x,z,rr(.18,.4))
  }
}

export function buildQuays(kit,ctx){
  const mats=surfaces(kit)
  kit.random(31175)
  docks(kit,ctx,mats)
  crossings(kit,ctx,mats)
  lock(kit,ctx,mats)
  hills(kit,ctx,mats)
}
