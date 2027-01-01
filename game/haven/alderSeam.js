// The sluice beneath Alder Run. A hammer, a skin of copper and two
// converging banks of hollow isle chalk turn the seep into a small organ.
const {cos,sin,max,min,PI,round,floor}=Math
const tau=2*PI
const white='#ffffff'
const green='#60efdb',gold='#ffdb79',copper='#ce734c',patina='#327477'
const bronze='#733837',iron='#352234'
const bands=['#61727c','#665e79','#898193','#78869e','#5d6c88','#808daa']
const moss=['#387577','#416660','#6c914e','#367177','#4c6d50']
const root=['#392135','#62333d','#895249','#925446']

function paints({texture,rr,pick}) {
  const block=(c,x,y,w,h,col)=>{
    c.fillStyle=col
    c.fillRect(floor(x),floor(y),round(w),round(h))
  }
  const wall=texture('seam-strata',160,160,(g,w,h)=>{
    block(g,0,0,w,h,'#bbb7cc')
    for(let i=0;i<560;i++) block(g,rr(0,w),rr(0,h),rr(1,18),rr(1,4),
      pick(['#59577733','#6379af35','#f7bcb533','#62465831','#4c50511c']))
    for(let y=5;y<=h;y+=rr(4,14)) {
      const bright=rr(0,1)<.31
      let dy=0
      for(let x=0;x<w;x+=2) {
        dy=dy*.93+rr(-.9,.9)
        if(rr(0,1)<.07)continue
        block(g,x,y+dy,2,1,'#54436574')
        block(g,x,y+dy+1,2,1,bright?'#a7faf0a5':'#faeddb70')
      }
    }
    for(let i=0;i<28;i++){
      let x=rr(0,w),y=rr(0,h)
      for(let n=rr(2,20);n>0;n--) {
        block(g,x,y,1,1,'#44314f75')
        x+=floor(rr(-1,2));y++
      }
    }
    for(let n=0;n<2400;n++) block(g,rr(0,w),rr(0,h),rr(1,3),1,
      pick(['#2519442d','#58496623','#ffe0bb46','#e3f7ec48']))
  })
  const jade=texture('seam-glass',32,128,(g,w,h)=>{
    block(g,0,0,w,h,'#eff9ff')
    for(let x=0;x<w;x++){
      block(g,x,0,1,h,rr(0,1)<.3?'#4d96ac31':'#9099ae24')
    }
    for(let i=0;i<165;i++) block(g,rr(0,w),rr(0,h),rr(1,2),rr(2,21),
      pick(['#eaffdc62','#99c0f533','#4584ac26','#32627634']))
    for(let y of [0,1,64,87,93,124])block(g,0,y,w,1,'#e5ffd3b3')
    for(let i=0;i<46;i++)block(g,rr(0,w),rr(0,h),rr(1,6),1,'#ffe8a493')
    block(g,0,0,1,h,'#efffebbd')
  })
  // Painted cutouts on rock faces: fern, pendulous ivy and bryophyte lip.
  const fern=texture('seam-fronds',64,48,g=>{
    for(let i=0;i<13;i++) {
      const u=i/6-1,a=rr(0,1),len=rr(.7,1)
      for(let j=0;j<=40;j++){
        const f=j/40
        const x=32+u*30*len*f, y=47-(f*43*len)*(1-u*u*.74)-sin(f*PI)*8
        const tint=['#16263c','#1b424b','#246457','#388867','#5da770','#b4e98d','#fffbaf']
        let k=min(5,floor(1+f*3+a+rr(-.4,.8)))
        if(j%4===0&&j>3){
          const l=1+3*sin(f*PI)
          for(let m=-l;m<=l;m++)block(g,x+m,y-Math.abs(m)*.62,2,2,tint[k])
        }
        block(g,x,y,1,2,tint[k+1])
      }
    }
  })
  const ivy=texture('seam-ivy',80,96,(g,w)=>{
    for(let i=0;i<16;i++){
      let x=rr(4,w-5)
      const h=rr(12,91),a=rr(0,6),tone=pick(['#86a449','#60bb87','#739658','#70ac77'])
      for(let j=0;j<h;j++){
        const u=x+2*cos(a+j*.102)
        block(g,u,j,1,1,'#6a483c')
        if(rr(0,1)<.25){
          const side=rr(0,1)>.5?1:-1
          block(g,u+side*1-2,j,4,4,'#1f4748')
          block(g,u+side*2-2,j,4,3,tone)
          block(g,u+side*2-1,j,2,1,'#a9dc89')
          if(rr(0,1)<.12)block(g,u+side*2,j+2,1,2,'#f7b53d')
        }
      }
    }
  })
  const pool=texture('seam-stone',512,384,(g,w,h)=>{
    // Floor in world metres, -32..-20 / -19..-10. A line of wet slate
    // leads through the cutaway to the reverse of a hammered brass seal.
    const pal=['#384260','#464560','#364960','#485572','#384261','#324e5e','#59647a']
    const rx=w/12,rz=h/9
    block(g,0,0,w,h,'#222e45')
    for(let k=0;k<3100;k++){
      const x=rr(-10,w),y=rr(-5,h),r=rr(3,17)
      const c=pick(pal)
      block(g,x,y,r*1.7,r,'#292b42')
      block(g,x+1,y+1,r*1.7-2,r-2,c)
      block(g,x+4,y+1,r,1,'#b8e9e433')
      block(g,x+2,y+2,2,r*.37,'#d7bcd544')
    }
    for(let i=0;i<17500;i++)block(g,rr(0,w),rr(0,h),rr(1,4),rr(1,2),
      pick(['#10102d48','#39456676','#b7beff23','#879cb23c']))
    for(let i=0;i<2900;i++){
      const x=rr(0,w),y=rr(0,h)
      if(x>85&&x<w-85 && y<230) continue
      block(g,x,y,rr(1,6),rr(1,3),pick(['#23394b','#416358','#527564','#8d8858','#436752']))
    }
    for(let side of [-1,1]){
      let dy=0
      const pool=6.99*rx,center=6*rz
      for(let y=0;y<h;y++){
        dy=.89*dy+rr(-1.3,1.3)
        const x=pool+side*(94-y*.15+sin(y*.024)*20+55*Math.exp(-((y-center)**2)/2400))+dy
          -max(0,1-y/148)*18
        const d=9+3*cos(y*.16)+rr(-1.5,1.5)
        block(g,x-d*.5-4,y,d+8,1,'#152c46')
        block(g,x-d*.5,y,d,1,'#28637b')
        if(y%6<2)block(g,x-d*.5+rr(0,3),y,d*.56,1,'#88d9d5')
      }
    }
    const cx=6.99*rx,cy=6.03*rz
    for(let r of [1.79,1.65,1.42,.69]) {
      g.lineWidth=r===1.79?7:2
      g.strokeStyle=r===1.79?'#262a40':'#b0875b'
      g.beginPath();g.arc(cx,cy,rx*r,0,tau);g.stroke()
    }
    for(let i=0;i<24;i++){
      const a=i*tau/24
      const p=(r,b=0)=>[cx+rx*r*sin(a+b),cy+rz*r*cos(a+b)]
      g.fillStyle=i%3===0?'#ba9867':'#547977'
      g.beginPath();g.moveTo(...p(1.39,-.055));g.lineTo(...p(1.39,.055));g.lineTo(...p(i%3===0?.73:1.18));g.fill()
      block(g,...p(1.54),3,3,i%3===0?'#d3c29a':'#578383')
    }
    for(let i=0;i<580;i++){
      const x=rr(0,w),y=rr(0,h)
      block(g,x,y,rr(1,5),rr(1,3),pick(['#27374b','#465355','#31445d','#706059']))
    }
    for(let x=0;x<w;x+=4){
      const margin=38+16*sin(x*.046)+19*cos(x*.032)+rr(-3,5)+(x>203&&x<358?4:0)
      g.clearRect(x,h-margin,4,margin+1)
    }
  })
  const cast=texture('hammered seal',96,96,(g,w,h)=>{
    block(g,0,0,w,h,'#ffeeda')
    for(let i=0;i<1000;i++)block(g,rr(0,w),rr(0,h),rr(1,4),rr(1,3),
      pick(['#904d243d','#5a283839','#3a595438','#fffee0ae','#fef4b66a']))
    for(let i=0;i<180;i++)block(g,rr(0,w),rr(0,h),1,rr(2,9),
      pick(['#44384339','#51463845','#ffffec74']))
    block(g,0,0,w,2,'#ffedb379')
    block(g,0,h-3,w,3,'#5a44586b')
  })
  return {wall,jade,fern,ivy,pool,cast}
}

// Complement the town Lambert pass with reflected light from the organ.
// These tints are confined to this island, with no global lighting changes.
function resonance(group,keep) {
  if (!keep) return
  const mats=new Map()
  for(const obj of group.children) {
    const original=obj.material
    if(!original?.isMeshLambertMaterial)continue
    if(!mats.has(original)){
      const m=keep(original.clone())
      m.onBeforeCompile=s=>{
        original.onBeforeCompile(s)
        s.fragmentShader='uniform float rhClock;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 chamber=rhWorld-vec3(-25.65,5.1,-17.35);
          float lyre=exp(-.089*dot(chamber.xz,chamber.xz)-.12*abs(chamber.y));
          float distanceToSeal=length(rhWorld.xz-vec2(-25.,-13.));
          float wave=.95+.05*sin(rhClock*1.2+2.3*chamber.x);
          vec3 paint=diffuseColor.rgb;
          float clear=clamp((paint.g-paint.r)*1.62,0.,1.)*smoothstep(.13,.61,paint.g);
          float brass=smoothstep(.34,.86,paint.r)*smoothstep(.07,.35,paint.g);
          float kelp=smoothstep(.53,.82,paint.g);
          float luster=sin(rhClock*1.61+.54*rhWorld.y+rhWorld.x*2.3);
          float chime=.5+.5*sin(rhWorld.y*4.6+rhClock*3.+rhWorld.x*.48);
          outgoingLight*=vec3(.39,.54,.77);
          outgoingLight+=paint*(vec3(.04,.22,.28)*lyre+vec3(.41,.53,.28)*clear*wave);
          outgoingLight+=vec3(.018,.22,.19)*lyre*wave*(.07+paint.b);
          outgoingLight+=vec3(.36,.59,.35)*clear*kelp*(.8+.12*luster+.08*chime);
          outgoingLight+=vec3(.53,.29,.097)*brass;
          outgoingLight*=1.-.51*smoothstep(5.4,7.5,rhWorld.y)*smoothstep(16.6,18.3,-rhWorld.z);
          float response=1.-smoothstep(.25,2.1,length(rhPlayer.xz-vec2(-25.,-13.)));
          float circle=smoothstep(1.27,1.70,distanceToSeal)*(1.-smoothstep(1.70,1.81,distanceToSeal));
          float rise=1.-smoothstep(.065,.19,abs(3.6*fract(rhClock*.41)-chamber.y-.7));
          outgoingLight+=vec3(.061,.16,.12)*response*circle*(.7+.3*sin(rhClock*2.2));
          outgoingLight+=vec3(.26,.46,.51)*clear*response*rise;
          outgoingLight=outgoingLight/(vec3(.95)+max(vec3(0.),outgoingLight-.54)*.56);
          #include <opaque_fragment>`)
      }
      mats.set(original,m)
    }
    obj.material=mats.get(original)
  }
}

export function buildSeam(kit,terrain,pass={}) {
  const {frame,quad,tri,post,box,beam,sprite,rr,pick,random,island,glow}=kit
  const {ground}=terrain
  random(292917)
  const paint=paints(kit),drops=[]
  const group=island('The singing seam',()=>{
    // Every half-metre shares the terrain diagonal, including sloped joints.
    const pt=(x,z)=>[x,ground(x,z)+.018,z]
    for(let x=-32;x< -20;x+=.5)for(let z=-19;z< -10;z+=.5) {
      quad(pt(x,z+.5),pt(x+.5,z+.5),pt(x+.5,z),pt(x,z),white,paint.pool,
        [(x+32)/12,(-10.5-z)/9,(x+32.5)/12,(-10-z)/9])
    }
    // Irregular shelves of chalk alternate with fine hard bands. The
    // dark lip at each split is the occlusion line between the beds.
    function crag(x,z,w,d,y,h,steps) {
      const n=8,turn=rr(0,.41)
      const points=Array.from({length:n},(_,i)=>{
        const a=turn+tau*i/n
        return [cos(a)*w*rr(.87,1.13),sin(a)*d*rr(.86,1.08)]
      })
      function ring(Y,k){
        return points.map(([a,b])=>[x+a*k+rr(-.065,.065),Y+rr(-.09,.09),z+b*k+rr(-.06,.06)])
      }
      let previous=ring(y,1)
      for(let j=1;j<=steps;j++){
        const Y=y+h*j/steps, wide=rr(.84,1.09),scale=j===steps?.72:1
        const ledge=ring(Y-.1,wide*scale),edge=ring(Y,(wide+.05)*scale)
        const top=j===steps
        const ink=pick(bands)
        for(let i=0;i<n;i++){
          const a=(i+1)%n
          quad(previous[i],previous[a],ledge[a],ledge[i],ink,paint.wall,[.5,.3])
          quad(ledge[i],ledge[a],edge[a],edge[i],top?pick(moss):pick(['#3d465d','#74869c','#485477']),paint.wall,[.5,.1])
          if(top)tri(edge[a],edge[i],[x,Y+.12,z],pick(moss),paint.wall,[.43,.51])
        }
        previous=edge
      }
      return y+h
    }
    for(const [x,z,w,d,h] of [[-32.8,-10.55,1.3,1.5,4],[-33.94,-13.6,2.1,2.3,6.5],
      [-32.4,-16.48,2.35,1.94,6.9],[-31,-18.6,2.05,1.8,8.25],[-29.3,-20.5,2,2.1,8.8],
      [-26.2,-20.85,2.55,2.4,7.7],[-23.1,-20.3,1.76,2.3,8.1],[-20.8,-19.8,2.3,2.2,8.9],
      [-20.15,-17.45,1.67,1.85,6.3],[-19.37,-15.93,2,1.85,7.16],[-18.75,-12.47,1.75,1.83,4.95],
      [-31.18,-15.94,1.04,1.36,2.32],[-20.46,-16.21,1.02,1.42,2.75]]){
      const top=crag(x,z,w,d,ground(x,z)-.68,h,round(h*.78))
      for(let k=0;k<4;k++) sprite(x+w*rr(-.63,.63),top-.93,z+d*.7,rr(.97,2.54),rr(1,2.15),paint.ivy,'#bbcaaa',-.045,rr(-.54,.54))
      for (let k=0;k<4;k++) {
        const size=rr(.58,1.08)
        sprite(x+w*rr(-.62,.62),top+size*.35,z+d*rr(-.41,.49),size*1.53,size,paint.fern,'#e6f9c9',.063,rr(-.88,.88))
      }
    }
    // Truncated overhead vault, open to the camera. Recesses are shaded
    // bands deep behind the mineral pillars. Calcite teardrops hang below.
    const lip=[]
    for(let i=0;i<=22;i++) {
      const x=-32.1+i*.57,y=7.3+2.75*sin(i*PI/22)+rr(-.32,.22),z=rr(-18.2,-17.2)
      const b=[x,2.8,-19.1],m=[x,y,-18.9],l=[x,y-.26,z],t=[x,11.74+rr(-.25,.6),z-.38]
      if(i){
        const p=lip.at(-1)
        quad(p.b,b,m,p.m,pick(['#252039','#282641','#333143']),paint.wall,[.29,1.7])
        quad(p.m,m,l,p.l,'#343344',paint.wall,[.34,.32])
        quad(p.l,l,t,p.t,pick(bands),paint.wall,[.35,.98])
        quad(p.t,t,[x,11.4,-21],[p.b[0],11.4,-21],pick(moss),paint.wall,[.27,.94])
      }
      lip.push({b,m,l,t})
      if(i%2===0)sprite(x,t[1]-1.11,t[2]+.3,rr(1.16,2.2),rr(1.6,2.58),paint.ivy,'#92b6ad',-.055)
      for(let j=0;j<3;j++) {
        const d=rr(.16,1.18),u=x+rr(-.21,.2),v=z-rr(.06,.76)
        post(u,y-d*.5-.06,v,.011,d+.43,pick(bands),rr(.1,.25),6,paint.wall)
      }
      if(i%3===0){
        const u=x,v=-16.36+rr(-.3,.33),tilt=y-rr(.46,1.33)
        beam([u+.16,y-.03,z-.17],[u,tilt+.08,v],.095,pick(root))
        post(u,tilt,v,.012,.16,green,.045,5)
        drops.push([u,tilt,v,ground(u,v)+.06])
        glow(u,tilt,v,.47,green,.73)
      }
    }
    // Root fans hang over the crown and descend behind the pipes.
    function roots(x,y,z,n,dir,d) {
      let a=[x,y,z]
      for(let i=0;i<n;i++) {
        const b=[a[0]+rr(-.33,.33)+dir*.11,a[1]-rr(.26,.63),a[2]+rr(-.07,.12)]
        if (b[2]<-15.9) b[2]=min(-17.22,b[2])
        const w=d*(1-i/n)
        beam(a,b,w,pick(root),w,paint.cast)
        if(w>.056) {
          beam([a[0]-.31*w,a[1]-.05,a[2]+w*.57],
               [b[0]-.45*w,b[1],b[2]+w*.56],w*.28,'#a46a51')
          beam([a[0]+w*.5,a[1]-.05,a[2]+w*.45],
               [b[0]+w*.54,b[1],b[2]+w*.4],w*.24,'#7d4d45')
        }
        if(i%4===2 && d>.12)roots(...b,4,-dir,w*.54)
        if(i===0||rr(0,1)<.18)sprite(b[0],b[1]-.25,b[2]+.1,rr(.6,1.3),rr(.56,1.33),paint.ivy,white,-.04)
        a=b
      }
    }
    for(const [x,z,y,h,side] of [[-30.7,-17.6,11.3,13,1],[-22.8,-17.5,11.6,12,1],[-29,-18,11.7,8,-1],
      [-19.65,-13.6,8.8,12,-1],[-32.92,-12.2,7.88,12,1],[-27,-18.1,11.6,7,-1]])roots(x,y,z,h,side,.29)

    // Six-sided hollow pipes with splintered ends and varying
    // aperture. No two have quite the same degree of mineral accretion.
    function crystal(x,y,z,h,r,bend,braced=false) {
      const spin=rr(-.18,.18), sides=6, gap=rr(.05,.17)
      const ring=(k,p,lip=0)=>Array.from({length:sides},(_,i)=>{
        const a=tau*i/sides+spin
        return [x+bend*k+r*p*sin(a),y+h*k+lip*gap*sin(a+.8),z+r*p*cos(a)]
      })
      const base=ring(0,.8),low=ring(.31,1.1),tip=ring(1,.92,1),inside=ring(.99,.53,1)
      const c=[x+bend,y+h*.76,z]
      for(let i=0;i<sides;i++){
        const j=(i+1)%sides
        const inks=['#6bd0bb','#337d86','#295976','#639c9b','#8ffff5','#caffeb']
        quad(base[i],base[j],low[j],low[i],pick(['#477389','#38526d','#486286']),paint.jade,[.64,.43])
        quad(low[i],low[j],tip[j],tip[i],inks[i],paint.jade,[.72,.91])
        quad(tip[i],tip[j],inside[j],inside[i],i<3?'#baece2':'#e2ffe8')
        tri(inside[i],inside[j],c,'#225367')
      }
      if (braced) {
        const k=.62
        for(const [a,w,ink] of [[0,.13,bronze],[.04,.045,gold],[-.045,.042,copper]]) {
          post(x+bend*k,y+h*k+a,z,r*1.08,w,ink,r*1.08,8)
        }
        box(x+bend*k,y+h*k,z+r+.017,.092,.22,.05,patina)
        box(x+bend*k,y+h*k,z+r+.052,.069,.088,.04,gold)
      }
      if(h>.75)glow(x+bend,y+h-.1,z+r,.6+r*2.1,green,.42)
    }
    for(let s of [-1,1]) {
      const x=-25.65
      for(let i=0;i<5;i++){
        const rise=(s<0?[3.81,4.56,3.33,2.72,2.26]:[3.34,3.87,2.86,3.37,2.26])[i]
        const u=x+(1.17+i*.45)*s
        crystal(u,4,-18.18+rr(-.21,.21),rise,.24+s*.015,s*rr(.05,.41),true)
      }
      for(let j=0;j<16;j++){
        const u=x+s*rr(.67,3.25),v=rr(-17.8,-17.2)
        crystal(u,ground(u,v)-.12,v,rr(.42,1.77),rr(.084,.191),s*.22)
      }
      for(let j=0;j<12;j++){
        const u=(s<0?-30.6:-21.02)+rr(-.51,.51),v=rr(-16.47,-14.7)
        crystal(u,ground(u,v)-.22,v,rr(.71,2.29),rr(.074,.196),-s*rr(.03,.32))
      }
    }
    // A round copper gong with a memory of the ferry crew. Cast rays
    // and tide notches surround a raised dark boss. A slip of blue paper
    // is still tied to the left suspension cord.
    frame(-25.65,6.02,-17.68,0,1,()=>{
      const p=(a,r,z)=>[sin(a)*r,cos(a)*r,z]
      for(let i=0;i<40;i++){
        const a=i*tau/40,b=(i+1)*tau/40
        for(const [r,d,u,v,c] of [[1.11,1.04,.04,.14,gold],[1.04,.95,.14,.06,copper],
          [.95,.83,.06,.07,patina],[.83,.52,.07,.12,i%2?bronze:copper],[.52,.34,.12,.22,gold],
          [.34,.26,.22,.27,copper],[.26,.22,.27,.33,patina]]) {
          quad(p(a,r,u),p(b,r,u),p(b,d,v),p(a,d,v),c,paint.cast,[.17,.24])
        }
        const glint=cos(a-.85)
        tri(p(a,.22,.33),p(b,.22,.33),[0,0,.42],glint>.71?'#88564d':glint>0?'#a86943':glint>-.65?'#dd874a':'#fbbb72',paint.cast,[.21,.43])
        if(i%2===0)tri(p(a-.047,.93,.078),p(a+.047,.93,.078),p(a,.79,.14),gold)
      }
      for(let s of [-1,1]){
        beam([s*.65,.84,0],[s*.69,2.17,0],.045,gold)
        box(s*.67,.94,.095,.11,.28,.095,copper)
        box(s*.67,1,.14,.079,.073,.048,gold)
      }
      box(0,2.12,0,2.8,.21,.21,bronze,paint.cast)
      box(0,2.17,.102,2.91,.06,.075,gold,paint.cast)
      for(const side of [-1,1]){
        beam([side*.69,2.12,-.1],[side*.95,2.63,-1.91],.16,bronze,.16,paint.cast)
        beam([side*.69,2.08,-.1],[side*.47,1.78,-1.82],.08,patina)
        box(side*.67,2.12,0,.16,.28,.31,patina)
        box(side*.67,2.12,.17,.1,.09,.09,gold)
        beam([side*1.12,2.15,0],[side*1.32,2.43,0],.095,copper)
        beam([side*1.32,2.44,0],[side*1.46,2.55,0],.054,gold)
        beam([side*1.33,2.17,0],[side*1.71,2.38,0],.073,gold)
      }
      for(let i=0;i<8;i++){
        const a=tau*i/8
        tri(p(a+.047,.68,.15),p(a-.047,.68,.15),p(a,.39,.26),patina)
        tri(p(a+.036,.67,.16),p(a-.036,.67,.16),p(a,.48,.24),gold)
      }
      beam([-.67,1.6,.08],[-.85,1.34,.33],.039,iron)
      tri([-1.17,1.36,.42],[-.86,1.33,.4],[-.69,.93,.42],'#9fe6ff')
      tri([-.87,1.35,.44],[-.43,1.27,.47],[-.69,.93,.44],'#416bc9')
      tri([-.86,1.34,.43],[-.82,1.68,.45],[-.54,1.31,.46],'#d4ffff')
      glow(-.78,1.26,.51,1.28,'#64daff',.51)
      glow(.12,.06,.47,1.8,'#fca64c',.35)
    })
    // A pinned rocker supports two mallets below the gong.
    box(-25.65,4.23,-17.21,1.91,.13,.27,patina)
    for(let s of [-1,1]) {
      const x=-25.65+s*.33
      post(x,4.07,-17.21,.126,.52,bronze,.095,6,paint.cast)
      beam([x,4.2,-17.19],[x+s*.35,4.88,-17.21],.085,bronze,.085,paint.cast)
      beam([x+s*.23,4.99,-17.21],[x+s*.49,4.76,-17.21],.185,copper,.19,paint.cast)
      beam([x+s*.19,5.03,-17.21],[x+s*.24,4.99,-17.21],.195,patina)
      box(x,4.27,-17.09,.12,.12,.14,gold)
    }
    for(let i=0;i<128;i++){
      const side=i%2===1
      const x=side?rr(-31.56,-29.38):rr(-22,-19.85),z=rr(-18,-10)
      const y=ground(x,z)
      if(i%3===1) {
        const d=rr(.33,.82)
        sprite(x,y+d*.46,z,d*1.52,d,paint.fern,white,.037,rr(-1,1))
      } else if(i%3===0) crystal(x,y-.04,z,rr(.1,.42),.085,(side?1:-1)*.13)
      else post(x,y+.03,z,rr(.06,.21),rr(.068,.21),pick(bands),.035,6)
    }
    for(let i=0;i<48;i++){
      const x=rr(-31.7,-19.88),z=rr(-18.33,-17.1)
      const d=rr(.3,.68)
      sprite(x,ground(x,z)+d*.47,z,d*1.5,d,paint.fern,white,.03,rr(-1.01,1.01))
    }
    // Eroded shell over the opening. Concave ribs still hold the roof
    // together, each with an inner strip of white marine calcite.
    for(let j=0;j<3;j++){
      const arch=(a,d)=>[-25.81+cos(a)*(4.62+j*.43+d),4.16+sin(a)*(5.86+j*.68+d),-17.28-j*.17]
      const steps=31+j*8
      for(let i=0;i<steps;i++) {
        const a=i*PI/steps,b=(i+1.012)*PI/steps
        const depth=rr(-.07,.027)
        const u=arch(a,depth),v=arch(b,depth),p=arch(b,.74),q=arch(a,.74)
        const w=arch(a,depth-.06),h=arch(b,depth-.06)
        w[2]-=.87;h[2]-=.87
        quad(u,v,p,q,pick(bands),paint.wall,[.23,.27])
        quad(w,h,v,u,j?'#383345':'#27263c',paint.wall,[.23,.27])
        if(j===0){
          const k=arch(a,depth+.047),t=arch(b,depth+.047)
          k[2]+=.02;t[2]+=.02
          quad(u,v,t,k,pick(['#487d80','#3b6769','#417076']))
          if(i%2)post(u[0],u[1]-.16,u[2]-.08,.02,rr(.28,.83),'#617f88',.136,6,paint.wall)
        }
      }
    }
    // Soft zinc-blue bracket fungus, rooted in the seams between beds.
    // Lit pinpricks lead all the way to the two low banks of pipes.
    function brackets(x,y,z,side) {
      for(let i=0;i<5;i++){
        const r=rr(.17,.44),u=x+side*.085*sin(i*3.7),v=z+.24*cos(i*3.8),h=y+i*.14
        const point=(a,k,offset)=>[u+side*r*k*sin(a),h+offset,v+r*k*cos(a)]
        for(let a=0;a<PI-.1;a+=PI/7){
          const b=a+PI/7
          const A=point(a,1,-.05),B=point(b,1,-.05),C=point(b,.94,0),D=point(a,.94,0)
          quad(A,B,C,D,i%2?'#e0b36e':'#7bd0c6')
          tri(D,C,[u,h+r*.24,v],i%2?'#6f4553':'#426d90')
          tri(A,B,[u,h-.12,v],'#49364d')
        }
      }
    }
    for(const [x,y,z,s] of [[-31.83,4.51,-13.92,1],[-31.75,3.6,-12.21,1],[-30.32,5.64,-15.88,1],
      [-20.38,4.36,-12.88,-1],[-21.38,5.14,-15.74,-1],[-20.39,3.86,-14.53,-1]])brackets(x,y,z,s)
    for(let i=0;i<54;i++){
      const s=i%2?1:-1,x=-25.76+s*rr(2.67,5.89),z=rr(-12.19,-10.47)
      const y=ground(x,z),d=rr(.097,.32)
      post(x,y+.025,z,d,.14,pick(bands),d*.88,6,paint.wall)
      if(i%2===0)sprite(x,y+d,z,d*2.9,d*2.17,paint.fern,'#b9cd9c',.033,rr(-1.2,1.2))
    }
    // Worn thresholds follow the trail. Their interrupted edges let
    // dirt and leaf litter show between the chalk paving.
    for(let i=0;i<15;i++){
      const x=-26.27+i%5*.49+rr(-.07,.09),z=-11.39+floor(i/5)*.32+rr(-.05,.065)
      const w=rr(.38,.52),d=rr(.2,.31)
      const top=(X,Z)=>[X,ground(X,Z)+.055,Z]
      const a=top(x,z+d),b=top(x+w,z+d),c=top(x+w,z),e=top(x+.037,z)
      const base=([x,y,z])=>[x,y-.106,z]
      quad(a,b,c,e,pick(['#837979','#ad9074','#715c5d']),paint.wall,[.28,.22])
      quad(base(a),base(b),b,a,'#53495d')
      quad(base(c),base(b),b,c,'#867376')
      quad(base(e),base(a),a,e,'#544657')
    }
    // Wild fern beds and ochre flower combs soften the outer cliff foot.
    for(let i=0;i<104;i++){
      const s=i%2===0?-1:1,u=rr(0,1)
      const x=-25.72+s*(1.48+u*4.9),z=rr(-11.67,-10.4)+u*.46
      const y=ground(x,z),h=rr(.24,.82)*(.64+.44*u)
      sprite(x,y+h*.4,z,h*1.42,h,paint.fern,pick(['#bfbe82','#87b2a3','#a2d581']),.041,rr(-.87,.87))
      if(i%4<2){
        const b=[x+rr(-.16,.1),y+h*1.28,z+.1]
        beam([x,y,z],b,.022,'#528b6e')
        box(...b,.082,.092,.07,'#df8849')
        box(b[0]+.03,b[1]+.056,b[2],.058,.056,.072,'#fcba62')
      }
    }
  })
  resonance(group,pass.keep)
  drips(pass,drops)
}

function drips({THREE:T,world,keep,uniforms},drops) {
  if(!T)return
  const geometry=keep(new T.BufferGeometry())
  // The droplet falls with constant acceleration, then bursts in three
  // smaller beads. The point sprite also paints a widening surface ripple.
  const vertices=[],phase=[]
  drops.forEach(([x,y,z,base],i)=>{
    for(let j=0;j<5;j++){
      vertices.push(x,y,z)
      phase.push(i*.327,j,base)
    }
  })
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('phase',new T.Float32BufferAttribute(phase,3))
  const mat=keep(new T.ShaderMaterial({uniforms:{tick:uniforms.clock,scale:uniforms.scale},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float tick,scale;
      attribute vec3 phase;
      varying vec3 glow;
      void main(){
        float progress=fract(tick*.63+phase.x);
        float fall=min(1.,progress/.58);
        float splash=max(0.,(progress-.58)/.42);
        float size=.12;
        vec3 loc=position;
        glow=vec3(phase.y,splash,1.);
        loc.y=mix(position.y,phase.z,fall*fall);
        if (phase.y==0.) {
          glow.z=1.-step(.58,progress);
        } else {
          glow.z=step(.58,progress)*(1.-splash);
          if(phase.y==1.){
            size=1.3*splash+.07;
            loc.y+=.01;
          } else {
            size=.061;
            loc.xz+=vec2(sin(phase.y*2.11),cos(phase.y*2.11))*.34*splash;
            loc.y+=.69*splash*(1.-splash);
          }
        }
        vec4 v=modelViewMatrix*vec4(loc,1.);
        gl_PointSize=clamp(size*scale/-v.z,1.,92.);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec3 glow;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float r=length(p*vec2(1.,1.48));
        float a=glow.x==1.?1.-smoothstep(.01,.06,abs(r-.41)):1.-smoothstep(.07,.44,length(p*vec2(1.69,1.)));
        gl_FragColor=vec4(.5,.95,1.,glow.z*a);
      }`}))
  const v=new T.Points(geometry,mat)
  v.name='Seep striking the hollow chalk'
  geometry.boundingSphere=new T.Sphere(new T.Vector3(-25.6,6.7,-16.4),8.2)
  world.add(v)
}
