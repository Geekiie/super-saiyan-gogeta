// Where the drowned toll road begins. The old spans are the same arches
// seen in rehearsal, viewed from the round stone reserved for disputes.
const {PI,sin,cos,floor,min,max,exp,abs}=Math,TAU=2*PI
const white='#ffffff',ink='#36233a',wine='#6e353d',teal='#2b4c55'
const brass='#d48e4d',gold='#ffd785',honey='#f4b458'
const marble=['#9e6d58','#895646','#a3644d','#a8735a','#826058','#9f7058']
const paths=['#b88871','#b18871','#c39472','#b88a70','#977675','#a9745a','#ba8c71']
const west=34,south=10,north=2,width=18,depth=8
function paving(kit) {
  return kit.texture('salt shrine',width*48,depth*48,(c,W,H)=>{
    const {rr,pick}=kit
    const rect=(x,y,w,h,color)=>{
      c.fillStyle=color
      c.fillRect(floor(x),floor(y),Math.round(w),Math.round(h))
    }
    const arc=(r,line,paint)=>{
      c.beginPath()
      c.arc(0,0,r,0,TAU)
      c.strokeStyle=paint;c.lineWidth=line;c.stroke()
    }
    const path=(v,col,stroke=0)=>{
      c.beginPath()
      for(const p of v)c.lineTo(...p)
      c.closePath()
      if(stroke){c.lineWidth=stroke;c.strokeStyle=col;c.stroke()}
      else {c.fillStyle=col;c.fill()}
    }
    rect(0,0,W,H,'#523746')
    for(let y=0;y<H;y+=24) {
      let x=floor(rr(-31,0))
      while(x<W){
        const n=floor(rr(24,53))
        rect(x+1,y,n-2,23,pick(paths))
        rect(x,y+2,n,18,'#966f6554')
        rect(x+2,y+1,n-4,1,'#ffebb98a')
        rect(x+1,y+2,1,18,'#eed6b968')
        rect(x+2,y+21,n-3,1,'#613537a4')
        for(let j=0;j<18;j++)rect(rr(x,x+n-2),rr(y,y+23),rr(1,6),rr(1,3),j%3?'#5d464629':'#f6bb7e51')
        if(rr()<.26){
          let u=x+floor(rr(4,n-5))
          for(let i=0;i<12;i++){
            u+=floor(rr(-1,2));rect(u,y+i,1,1,'#4923358e')
          }
        }
        x+=n
      }
    }
    // Reversing rows of little hammered bells mark the submerged road.
    for(const j of [31,78,H-78,H-31]){
      rect(0,j-9,W,18,'#3f313aa1')
      rect(0,j-8,W,1,honey)
      rect(0,j+7,W,1,honey)
      if(j===78||j===H-78)rect(0,j-5,W,10,'#335768a9')
      for(let i=0;i<W;i+=24){
        path([[i,j],[i+12,j-6],[i+24,j],[i+12,j+6]],gold,1.5)
        rect(i+11,j-1,2,2,honey)
      }
    }
    c.save();c.translate(W*.5,H*.5)
    for(const x of [-274,274]){
      c.save();c.translate(x,0)
      arc(29,6,'#4b2c36a9');arc(29,2,honey)
      for(let j=0;j<4;j++) {
        path([[0,-27],[5,0],[0,6],[-5,0]],'#ffe289ae')
        c.rotate(PI/2)
      }
      c.restore()
    }
    arc(114,22,'#673947e3');arc(110,9,'#a5604b')
    arc(103,9,'#305663cd');arc(89,4,'#573747cc');arc(82,2,'#30566382')
    arc(19,5,'#673947e3')
    for(const r of [128,124,112,106,99,89,68,32,23,15,4])arc(r,2,'#ffe594df')
    for(let i=0;i<48;i++){
      c.rotate(PI/24)
      path([[0,-114],[4,-119],[0,-124],[-4,-119]],i%3?'#ebb25c':'#f8dc8a')
      if(i%3)continue
      path([[0,-99],[11,-78],[0,-39],[-11,-78]],'#ffc96fcf',1.6)
      path([[0,-92],[0,-48],[-7,-78]],'#86483591')
      path([[0,-92],[0,-48],[7,-78]],'#ffc07093')
      rect(-1,-37,2,5,gold)
    }
    c.restore()
    for(let i=0;i<6100;i++){
      const x=rr(0,W),y=rr(0,H)
      if(i<1260 && abs(x-W/2)<180&&abs(y-H/2)<99)continue
      rect(x,y,rr(1,6),rr(1,3),i<1260?
        pick(['#779144','#656c32','#ad662e','#ffdb74','#fbb052']):i%3?'#ead49f45':'#4d353949')
    }
    const edge=c.createLinearGradient(0,0,0,H)
    edge.addColorStop(0,'#493647bf');edge.addColorStop(.15,'#ffcd720c');edge.addColorStop(.72,'#3a20361a')
    edge.addColorStop(1,'#2a1435ac');rect(0,0,W,H,edge)
    const wear=c.getImageData(0,0,W,H)
    for(let i=0;i<wear.data.length;i+=4){
      const k=rr(-10,12)
      for(let j=0;j<3;j++)wear.data[i+j]+=k
    }
    c.putImageData(wear,0,0)
  })
}
function salt(kit) {
  return kit.texture('toll-stone',120,120,(c,w,h)=>{
    const {pick,rr}=kit
    c.fillStyle='#cbc4bd';c.fillRect(0,0,w,h)
    for(let i=0;i<1060;i++){
      const x=floor(rr(0,w)),y=floor(rr(0,h))
      c.fillStyle=pick(['#fbd7a459','#ffd7945a','#77606428','#271f313e'])
      c.fillRect(x,y,floor(rr(1,6)),floor(rr(1,5)))
    }
    for(let i=0;i<7;i++){
      let x=floor(rr(5,w-5))
      const y=floor(rr(0,h))
      for(let j=0;j<22;j++){
        x+=floor(rr(-1,2))
        c.fillStyle='#442b3c4f';c.fillRect(x,y+j,1,1)
        c.fillStyle='#ffdfa969';c.fillRect(x+1,y+j,1,1)
      }
    }
  })
}
function garlands(kit) {
  return kit.texture('lock ivy',64,112,(c,w,h)=>{
    const {pick,rr}=kit
    for(let i=0;i<6;i++){
      const root=(i+1)*9
      const n=rr(.35,1)*h
      for(let y=0;y<n;y+=2){
        const x=floor(root+2.5*sin(y*.11+i)+.99*sin(y*.26+i))
        c.fillStyle='#45402c';c.fillRect(x,y,1,3)
        if(y%6)continue
        const x1=x+(y%12?-3:0)
        c.fillStyle=pick(['#464830','#587135','#456939','#848341'])
        c.fillRect(x1,y,5,3);c.fillRect(x1+1,y+3,2,2)
        c.fillStyle=pick(['#a7af49','#9daf51','#7b9948','#96883b','#f89b4f'])
        c.fillRect(x1,y+1,3,2)
      }
    }
  })
}

export function buildCrossing(kit,{plant}) {
  kit.random(67231)
  const {box,beam,post,tri,quad,rr,pick,sprite,glow,island}=kit
  const stone=salt(kit),pave=paving(kit),ivy=garlands(kit)
  // Horizontal surface drawn independently so pavers have exactly one UV.
  quad([west,0,south],[west+width,0,south],[west+width,0,north],[west,0,north],white,pave)
  box(33.5,-.612,6,1,1.224,4,'#c1977e',stone)
  box(43,-.77,6,17.993,1.427,7.99,'#664751',stone)
  for(let i=0;i<18;i++)for(const z of [2,10]){
    const x=34.5+i
    for(let t=0;t<4;t++)
      box(x,-.17-.337*t,z,.989,.328,.18,t===0?pick(marble):t%2?'#896153':'#694650',stone)
    box(x,-.074,z,.99,.084,.237,'#9d6250')
    if(z===10) {
      box(x,-.284,z+.109,.97,.192,.112,teal,stone)
      box(x,-.411,z+.107,.99,.038,.134,brass)
      box(x,-.147,z+.105,.994,.027,.138,honey)
      for(let j=0;j<4;j++) {
        const a=x-.492+j*.246
        const u=[a,-.284,z+.17],v=[a+.124,-.217,z+.17],w=[a+.246,-.284,z+.17],q=[a+.124,-.351,z+.17]
        tri(u,v,q,j%2?brass:'#9f663e')
        tri(v,w,q,j%2?honey:brass)
      }
      if(i%4===0){
        box(x,-.29,z+.219,.269,.59,.124,'#965745',stone)
        box(x,-.267,z+.286,.188,.219,.068,teal)
        box(x,-.267,z+.327,.117,.122,.04,brass)
        box(x,-.056,z+.266,.329,.087,.118,brass)
        box(x,-.498,z+.266,.329,.086,.118,brass)
      }
    }
  }
  for(const s of [-1,1])for(let j=0;j<8;j++) {
    const x=43+9*s,z=2.5+j
    if(s<0&&z>4&&z<8)continue
    box(x,-.55,z,.148,1.262,.98,pick(marble),stone)
    box(x,.05,z,.19,.109,.94,brass)
  }
  function creeper(x,y,z,h,w=.58) {
    sprite(x,y-.5*h,z,w,h,ivy,pick(['#d6dc92','#fffac4','#c8cb90']),.021)
  }
  function pier(x,z,y,w,d) {
    const n=Math.ceil((1.4+y)/.42),dh=(1.4+y)/n
    for(let j=0;j<n;j++){
      const u=-1.4+dh*(j+.5),b=j<=1?1.26:j===2?1.14:1
      box(x,u,z,w*b,dh-.019,d*b,pick(marble),stone)
      box(x,u,z,w*.94,dh,d*.98,'#322534')
      if(j%3===0)box(x,u+dh*.5,z,w*b*1.04,.052,d*b*1.04,brass)
    }
    box(x,y-.18,z,w*1.24,.24,d*1.16,teal,stone)
    box(x,y-.033,z,w*1.38,.19,d*1.26,brass,stone)
    box(x,y+.122,z,w*1.47,.155,d*1.34,pick(marble),stone)
    for(let i=0;i<5;i++)creeper(x+rr(-.54,.54)*w,y+.15,z+d*.681,rr(.54,2.1))
    for(let i=0;i<5;i++)plant({type:i%2?'grass':'poppy',x:x+rr(-.49,.49)*w,y:y+.19,z:z+rr(.09,.55)*d,
      size:rr(.22,.51),seed:floor(rr(1,1e6))})
  }
  function arch(x,z,R,h) {
    const n=21
    const r=1.17
    for(let i=0;i<n;i++) {
      const a=i*PI/n,b=(i+1)*PI/n
      const m=i===10?.23:0
      const pos=(r,t,d)=>[x+r*cos(t),h+r*sin(t),z+d]
      for(const [l,u,d,ink] of [[-.025,.107,1.51,brass],[.107,.21,1.45,teal],[.21,.96,1.28,pick(marble)],[.96,1.07,1.45,brass],[1.07,1.26,1.49,pick(marble)]]){
        const L=R+l-m,U=R+u
        const A=pos(L,a,d+m),B=pos(L,b,d+m),C=pos(U,b,d+m),D=pos(U,a,d+m)
        quad(A,B,C,D,ink,stone,[.34,.41])
        quad(A,B,pos(L,b,-r),pos(L,a,-r),'#473441',stone)
        quad(D,C,pos(U,b,-r),pos(U,a,-r),ink,stone)
        if(l===.21) {
          beam(A,D,.039,'#392833')
          if(i%2===0) {
            const theta=(a+b)/2
            const spot=pos((L+U)/2,theta,d+m+.037)
            const p=pos(L+.094,theta,d+m+.037),q=pos(U-.094,theta,d+m+.037)
            const w=pos((L+U)/2,theta-.024,d+m+.039),v=pos((L+U)/2,theta+.024,d+m+.039)
            quad(p,w,q,v,i===10?honey:brass)
            quad([spot[0]-.077,spot[1],spot[2]+.01],[spot[0],spot[1]+.09,spot[2]+.01],
              [spot[0]+.077,spot[1],spot[2]+.01],[spot[0],spot[1]-.09,spot[2]+.01],teal)
          }
        }
      }
      if(i%2===0||rr()<.57) {
        const p=pos(R+1.2,rr(a,b),1.59)
        creeper(...p,rr(.47,1.88),rr(.54,.95))
      }
    }
  }
  function bell(x,y,z,r,major=false){
    const bands=[[-.12,.14,.26,'#a06037'],[.06,.305,.52,brass],[.21,.59,.67,'#a96034'],
      [.34,.72,.67,teal],[.418,.7,.69,honey],[.73,.73,.57,brass],[.95,.79,.16,honey],
      [1.06,.84,.139,wine],[1.18,.941,.126,brass],[1.29,1,.142,gold],[1.431,.9,.15,ink]]
    for(const [u,b,v,col] of major?bands:bands.filter((_,i)=>[0,2,5,9].includes(i)))
      post(x,y-r*u,z,b*r,r*v,col,b*r*.91,major?12:6)
    box(x,y-r*1.57,z,r*.21,r*.8,r*.217,ink)
    post(x,y-r*1.9,z,.166*r,.28*r,honey,.113*r,6)
    if(major){
      for(const side of [-1,1])beam([x,y-.53*r,z+r*.686],[x+side*.194*r,y-.78*r,z+r*.77],.046,white)
    }
  }
  function string(a,b,n,h){
    const pos=t=>a.map((v,j)=>v+(b[j]-v)*t-(j===1?4*t*(1-t)*h:0))
    for(let i=0;i<n;i++) {
      const p=pos(i/n),q=pos((i+1)/n)
      beam(p,q,.033,ink)
      if(!i)continue
      const [x,y,z]=p
      const v=rr(.117,.284)
      beam(p,[x,y-v,z],.018,'#9e633b')
      if(i%3===1)tri([x+.024,y-.542,z],[x-.141,y-.04,z],[x+.14,y-.04,z],i%2?wine:'#b45538',null,null,[.082,0,0])
      else bell(x,y-v,z,rr(.09,.151))
    }
  }

  const swings=[]
  arch(43,-4.4,4.87,1.54)
  for(const side of [-1,1]) {
    const x=43+side*5.74
    pier(x,-4.4,1.54,1.73,2.32)
    if(side>0) {
      arch(53.14,-4.4,3.48,1.54)
      pier(57.5,-4.4,1.54,1.77,2.34)
      for(let i=0;i<3;i++){
        const xx=54+i*1.47,z=-13-i*7
        pier(xx,z,2.1,1.4,1.9)
        arch(xx+3.28,z,2.62,2.1)
        pier(xx+6.56,z,2.1,1.4,1.9)
      }
    }else{
      arch(34.55,-4.4,2.1,1.54)
    }
    string([x-.37*side,4.12,-2.72],[43+side*.93,6.24,-2.64],13,side>0?.97:1.34)
    const xx=43+side*5.26,z=1.13
    const h=side===1?6.52:4.98
    pier(xx,z,h,1.06,1.22)
    for(const j of [-1,1]) {
      box(xx+.43*j,h*.51,z+.637,.119,h*.87,.13,teal)
      box(xx+.43*j,h*.51,z+.704,.037,h*.85,.037,brass)
    }
    const b=xx-side*1.26,y=3.94
    box(xx-.63*side,y,z+.72,2.13,.217,.23,'#612c2e')
    beam([xx,y-.94,z+.72],[b,y,z+.72],.125,'#844332')
    box(xx-.63*side,y+.086,z+.77,2.18,.043,.235,brass)
    for(let j=0;j<5;j++)box(b-.112+.056*j,y,z+.725,.041,.312,.279,j%2?honey:teal)
    const hinge=island('Bell of the '+(side>0?'crossing':'return'),()=>{
      box(0,-.13,0,.057,.293,.055,ink)
      bell(0,-.282,0,.34,true)
    })
    hinge.position.set(b,y,z+.73)
    glow(b,y-.86,z+.962,.96,'#ffb842',.26)
    swings.push({hinge,side,theta:0,velocity:0})
    if(side>0)string([b+.126,y+.13,z+.64],[46.85,5.22,-2.79],7,.54)
    for(let i=0;i<29;i++){
      const x=43+side*rr(3.58,8.73)
      plant({type:i%5?'grass':'poppy',x,y:-.02,z:rr(2.04,2.26),size:rr(.16,.62),seed:i*69})
      if(i%4===0)box(x,.033,2.03,rr(.2,.43),rr(.105,.27),rr(.12,.32),pick(marble),stone)
    }
    for(let i=0;i<27;i++){
      const x=43+side*rr(4.75,8.84),z=rr(9.82,10)
      plant({type:i%7?'grass':'poppy',x,y:-.02,z,size:rr(.12,.39),seed:i+9004})
    }
    for(const j of [0,1]){
      const x=43+side*8.22,z=j?9.86:2.19
      post(x,.41,z,.217,1.01,ink,.19,9)
      post(x,.84,z,.232,.075,brass,.23,10)
      post(x,.54,z,.217,.09,honey,.21,10)
      post(x,1.063,z,.15,.387,'#ffdd80',.15)
      post(x,1.279,z,.258,.168,teal,.087)
      glow(x,1.085,z+.173,1.3,'#ff9d27',.78)
    }
  }
  for(const side of [-1,1]){
    const postX=side>0?51.18:34.82
    const startX=43+side*5.47
    const postZ=10.21
    post(startX,-.318,postZ,.171,1.53,ink,.136)
    post(startX,.317,postZ,.161,.196,brass,.162)
    post(startX,.448,postZ,.206,.08,teal,.18)
    post(startX,.524,postZ,.143,.09,brass,.081)
    for(let i=0;i<10;i++){
      const p=t=>[startX+(postX-startX)*t,.26+.28*t-1.49*t*(1-t),postZ-.38*t]
      beam(p(i*.1),p(i*.1+.1),.048,'#bc8658')
    }
    for(let i=0;i<23;i++){
      const x=43+side*rr(3.41,8.68)
      creeper(x,-.22,10.37,rr(.29,1.12),rr(.36,.61))
    }
  }
  for(let i=0;i<21;i++){
    const x=43+rr(-3.2,3.2)
    plant({type:i%4?'grass':'poppy',x,y:-.02,z:rr(2.04,2.21),size:rr(.09,.29),seed:i*167})
  }
  // The two iron clappers have distinct masses. Take an upward edge of
  // strike energy, then let each rope finish its arc independently.
  let last=0
  return function update(dt,t,view) {
    const reduce=view.reduceMotion
    const p=reduce?0:max(0,min(1,view.shake||0))
    // Let an existing swing settle. Never store up strikes while still.
    const activity=view.backgroundActivity??1
    const impulse=activity>0?max(0,p-last):0
    last=p
    for(const b of swings){
      if(reduce){b.velocity=b.theta=0}
      b.velocity-=impulse*b.side*(b.side>0?3.2:4)
      const step=min(.04,dt)
      b.velocity=(b.velocity-step*b.theta*(b.side>0?41:52))*exp(-step*2.83)
      b.theta=max(-.42,min(.42,b.theta+step*b.velocity))
      b.hinge.rotation.z=b.theta*activity
    }
  }
}

// The humid band above the water catches the light when the keeper looks
// through the opening. Position it behind the combatants in world space
// so the bridge remains part of the view throughout a camera move.
export function crossingLight(T,group,keep,{daylight,rain,clock,battle,scale}) {
  const activity={value:1},intensity={value:1}
  const common={daylight,rain,clock,battle,scale,activity,intensity}
  const mat=keep(new T.ShaderMaterial({
    uniforms:common,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`varying vec3 p;
      void main(){
        p=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec3 p;
      uniform float rain, daylight, battle, clock, activity, intensity;
      void main(){
        vec3 sun=vec3(43.,7.45,-110.);
        vec3 delta=sun-cameraPosition;
        vec3 center=cameraPosition+delta*(p.z-cameraPosition.z)/delta.z;
        vec2 d=p.xy-center.xy;
        float r=length(d);
        float a=atan(d.x,-d.y);
        float t=clock*.24;
        float rays=pow(.5+.5*sin(a*24.+.61*sin(a*36.+t)),4.);
        rays+=.51*pow(.5+.5*cos(a*43.17+1.3+sin(t)),9.);
        rays*=.5+.5*smoothstep(.0,.42,abs(d.x)+abs(d.y));
        float visibility=(1.-smoothstep(4.1,8.,abs(d.x)))*smoothstep(-1.48,-.18,p.y)*(1.-smoothstep(5.,9.,p.y));
        float air=exp(-max(0.,r-1.4)*.37);
        float shimmer=(.075+.125*intensity*rays*activity)*air+.049*exp(-.5*d.y*d.y-.03*d.x*d.x);
        vec3 color=mix(vec3(.17,.39,.84),vec3(1.,.534,.22),daylight);
        float strength=(.35+.65*daylight)*(1.-rain*.8);
        gl_FragColor=vec4(color,shimmer*strength*visibility*smoothstep(.34,.95,battle));
      }`
  }))
  const light=new T.Mesh(keep(new T.PlaneGeometry(24,13)),mat)
  light.name='Low sun in the spray'
  light.renderOrder=2
  light.position.set(43,4.61,1.84)
  group.add(light)

  let seed=73401
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const pos=[],seeds=[]
  for(let i=0;i<168;i++) {
    pos.push(43+15*(rand()-.5),rand()*3.81,rand()*8.93-.86)
    seeds.push(rand(),rand(),rand())
  }
  const geo=keep(new T.BufferGeometry())
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('seeds',new T.Float32BufferAttribute(seeds,3))
  const glints=keep(new T.ShaderMaterial({
    uniforms:common,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`attribute vec3 seeds;
      uniform float scale,daylight,rain,battle,clock,activity,intensity;
      varying vec3 tint;
      void main(){
        vec3 p=position;
        float phase=seeds.y*6.283+clock*(.57+seeds.z*.53);
        p+=vec3(.32*sin(phase)+.15*cos(phase*1.9),.29*sin(phase*.8),.21*cos(phase));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float shine=.14+intensity*.47*pow(.5+.5*sin(phase*1.76),2.);
        float fade=activity*(1.-.88*rain)*(.48+.52*battle)*min(1.,.42+abs(p.x-43.)*.27);
        tint=mix(vec3(1.,.88,.44),vec3(1.,.59,.12),daylight)*shine*fade;
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((.006+.024*seeds.x)*scale/-mv.z,1.,6.);
      }`,
    fragmentShader:`varying vec3 tint;
      void main(){
        float radius=length(gl_PointCoord-.5);
        gl_FragColor=vec4(tint,1.-smoothstep(.11,.51,radius));
      }`
  }))
  const particles=new T.Points(geo,glints)
  particles.name='Bell dust'
  particles.renderOrder=3
  group.add(particles)
  return (dt,t,view)=>{
    activity.value=min(1,max(0,view.backgroundActivity??1))
    intensity.value=(view.reduceFlashes||view.reduceMotion) ? .3 : 1
    light.visible=battle.value>.34
    particles.visible=!view.reduceMotion&&activity.value>.001&&view.x>23
  }
}
