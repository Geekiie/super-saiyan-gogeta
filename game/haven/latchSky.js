// The crescent of islands beyond Latch. The cut between the two rocks
// lines up with the sunset from the plank walk behind the signal loft.
const {PI,cos,sin,floor,round,max,min,sqrt,abs}=Math
const tau=2*PI
const white='#ffffff',ink='#27203e',slate='#263856',peacock='#25667a',jade='#488884'
const bronze='#975736',gold='#ed9e50',linen='#ffe8b5',brick='#b44234',oak='#5a3840'
// Keep the east light clear of the Windray's fins on the sea watch.
// Each beacon fixes its rock, tower and glow to the same coordinates.
const beacons=[[-25,-33,2.13,4,13],[1,-41,2.4,3,8],[34.8,-35,2.09,4,8]]

// Sample along a viewing ray. This keeps the horizon level as the camera
// descends, even on portrait displays. The two cloud banks drift at
// different speeds. The third ink plate carries the distant tidal terraces.
function horizon(k,{THREE:T,world,keep,uniforms,scene}) {
  const {texture,rr,pick,random}=k
  const plate=texture('Tidewater • nacre clouds',2048,512,(g,W,H)=>{
    random(42420)
    const rect=(x,y,w,h,color)=>{
      g.fillStyle=color
      g.fillRect(floor(x),floor(y),max(1,round(w)),max(1,round(h)))
    }
    const ink=['#f0aba7','#e6a68d','#f8cec6','#ffeac7','#fffaec']
    // Billowing tops and narrow flattened tails. Leave open spaces between
    // banks so the hidden stars emerge in the evenings.
    for(let i=0;i<59;i++) {
      const x=rr(0,W),y=rr(43,280),size=rr(.35,1.4)
      for(let j=0;j<6;j++) {
        const u=x+rr(-55,55)*size,r=floor(rr(7,24)*size)
        for(let v=-r;v<r;v++) {
          const h=1.8*sqrt(r*r-v*v),p=v<0?v:v*.26
          const col=ink[v<-.8*r?4:v<-.66*r?3:v<-r*.34?2:v<-.06*r?0:1]
          for(let d=-W;d<=W;d+=W)rect(u+d-h,y+p,2*h,1,col)
        }
      }
      for(let j=0;j<16;j++) {
        const u=x+rr(-105,140)*size,v=y+rr(0,13)*size
        rect(u,v,rr(8,77)*size,rr(1,3),pick(ink))
      }
    }
    // High sandstone ports and their beacon windows. Their spillways
    // merge into pale mist before they reach the reefs.
    for(let x=0;x<W;x+=2){
      const h=24+15*cos(x*.018)+14*sin(x*.046)+7*sin(x*.11)+4*sin(x*.23)
      rect(x,455-h,2,h+3,pick(['#766ca0','#8278a2','#695d8e']))
      rect(x,455-h,2,rr(1,4),'#ae8d9b')
    }
    for(const [x,y,w] of [[90,380,51],[340,369,45],[508,384,44],[704,379,27],
      [893,388,31],[1138,372,29],[1325,360,46],[1614,387,31],[1831,371,61]]) {
      for(let j=-w;j<w;j++){
        const h=26*max(0,abs(j/w)*2-1)+sin(j*.12)*5+sin(j*.47)*2
        rect(x+j,y+h,1,454-y-h,j%5?'#56557e':'#716283')
        rect(x+j,y+h,1,rr(3,7),'#a37e96')
        if(j%7===0)rect(x+j+2,y+h+6,1,rr(6,48),'#8f7898')
      }
      for(let i=-2;i<=2;i++) {
        const u=x+i*8,b=round(y-rr(4,19)-(i===0?26:0))
        rect(u-3,b,7,y-b+11,'#505077')
        rect(u-4,b,9,2,'#3c4064')
        for(let n=0;n<9;n++)rect(u-4+n*.45,b-n,9-n,1,'#4c4067')
        rect(u,b-15,1,10,'#4c4166')
        rect(u-2,b+3,1,4,'#ffbe6d')
        rect(u+2,b+3,1,4,'#ffbe6d')
      }
      for(const d of [0,4,6])rect(x-8+d,y+9,2,451-y,'#c7d3cd')
    }
  })
  plate.minFilter=T.LinearFilter
  plate.generateMipmaps=false
  plate.wrapT=T.ClampToEdgeWrapping
  const material=keep(new T.ShaderMaterial({
    uniforms:{plates:{value:plate},seaTint:{value:scene.fog?.color??new T.Color('#acd7cc')},sun:uniforms.daylight,rain:uniforms.rain,time:uniforms.clock},
    depthWrite:false,
    vertexShader:`
      varying vec3 sight;
      void main(){
        vec4 p=inverse(projectionMatrix)*vec4(position.xy,1.,1.);
        sight=p.xyz*mat3(viewMatrix);
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      varying vec3 sight;
      uniform sampler2D plates;
      uniform float sun,rain,time;
      uniform vec3 seaTint;
      void main(){
        vec2 ray=sight.xy/max(-sight.z,.01);
        float day=smoothstep(.09,.88,sun);
        vec3 wet=vec3(.185,.258,.325)*(.24+.76*sun);
        vec3 haze=seaTint;
        vec3 high=mix(vec3(.006,.009,.052),vec3(.077,.347,.587),sun);
        vec3 warm=mix(vec3(.077,.134,.33),vec3(1.,.676,.398),day);
        vec3 sky=mix(warm,high,smoothstep(-.04,.225,ray.y));
        sky=mix(haze,sky,smoothstep(-.068,.013,ray.y));
        vec2 p=ray-vec2(-.19,.055);
        float r=length(p);
        vec3 light=mix(vec3(.275,.52,1.),vec3(1.,.706,.282),day);
        sky+=light*(.31*exp(-r*4.7)+.24*exp(-r*16.));
        vec2 pix=floor(ray*910.);
        float star=fract(52.982*fract(dot(pix,vec2(.06711056,.00583715))));
        sky+=step(.9982,star)*smoothstep(.018,.12,ray.y)*(.68-.28*cos(time+pix.y))*(1.-day);
        vec2 cloud=vec2(.5+ray.x*.36-time*.00068,.50+ray.y*1.22);
        vec4 cumulus=texture2D(plates,vec2(cloud.x,clamp(cloud.y,.426,.999)));
        vec4 stratus=texture2D(plates,vec2(cloud.x*.83-time*.0013+.41,clamp(.49+ray.y*1.84,.426,.999)));
        vec4 art=mix(stratus,cumulus,cumulus.a);
        vec3 pearl=mix(vec3(.024,.046,.124),vec3(.67,.36,.37),day)+
          art.b*mix(vec3(.031,.063,.16),vec3(.45,.52,.41),day);
        sky=mix(sky,pearl+light*.86*exp(-r*6.),.63*art.a*smoothstep(-.045,.046,ray.y));
        float disc=(1.-smoothstep(.024,.025,r))*(1.-rain);
        sky+=light*.21*exp(-r*30.);
        sky=min(sky,vec3(1.));
        sky=mix(sky,mix(vec3(.77,.905,1.),vec3(1.,1.,.91),day),disc);
        vec2 coast=vec2(.50+ray.x*.36+cameraPosition.x*.0015,clamp(.166+ray.y*1.03,.11,.411));
        vec4 city=texture2D(plates,coast);
        vec3 far=mix(vec3(.012,.016,.087),vec3(.207,.179,.331),day)+city.rgb*(.18+.31*day);
        far+=step(.78,city.r)*vec3(1.,.54,.18)*(1.-day);
        far=mix(far,sky,.29+.53*(1.-smoothstep(-.057,.062,ray.y)));
        sky=mix(sky,far,city.a*smoothstep(-.08,-.018,ray.y));
        sky=mix(sky,wet+art.b*.059*sun,rain*.81);
        gl_FragColor=vec4(mix(haze,sky,smoothstep(-.084,-.035,ray.y)),1.);
        #include <colorspace_fragment>
      }`
  }))
  const mesh=new T.Mesh(keep(new T.PlaneGeometry(2,2)),material)
  mesh.name='The salt road · sky and tidal terraces'
  mesh.userData.skipMirror=true
  mesh.frustumCulled=false
  mesh.renderOrder=999
  world.add(mesh)
}

// Seabirds nest on the bare north ledges. Scale the strata in metres
// rather than stretching any one drawing over the entire stack.
function reefs(k,footprints) {
  const {random,rr,pick,quad,post,box,beam,texture}=k
  const chalk=texture('Latch • banded limestone',144,208,(g,w,h)=>{
    random(88499)
    g.fillStyle='#dbc5ae';g.fillRect(0,0,w,h)
    for(let i=0;i<415;i++) {
      const x=floor(rr(0,w)),y=floor(rr(0,h)),a=floor(rr(1,16)),b=floor(rr(8,71))
      g.fillStyle=pick(['#f2ce8578','#684f6957','#3733663e','#f8f2ca73','#684f6941'])
      g.fillRect(x,y,a,b);g.fillRect(x,y-h,a,b)
      g.fillStyle=i%4?'#2b315034':'#fff9c779'
      g.fillRect(x,y,a,2)
      if(i%8===0){
        g.fillStyle='#38366a6a'
        g.fillRect(x,y,a,2);g.fillRect(x+2,y-3,1,8)
      }
    }
  })
  const moss=texture('Latch • windswept thrift',72,72,(g,w,h)=>{
    random(73581)
    g.fillStyle='#637745';g.fillRect(0,0,w,h)
    for(let i=0;i<350;i++){
      g.fillStyle=pick(['#deb351','#bba35c','#bda964','#27414c','#486842','#294738'])
      g.fillRect(floor(rr(0,w)),floor(rr(0,h)),floor(rr(1,5)),floor(rr(1,4)))
    }
  })
  const groves=texture('Latch • salt pine and samphire',384,128,(g,w,h)=>{
    const p=['#19172f','#212d45','#1b4054','#156054','#307865','#438958','#82a84c','#b1bb60','#ffe488']
    const dot=(x,y,v,s=1,d=1)=>{
      g.fillStyle=p[min(8,max(0,round(v)))]
      g.fillRect(round(x),round(y),s,d)
    }
    const twig=(a,b,x,y,r,c)=>{
      const n=Math.ceil(max(abs(a-x),abs(y-b)))
      for(let j=0;j<n;j++){
        const u=j/n,v=max(1,round(r*(1-u)))
        dot(a+(x-a)*u,b+(y-b)*u,c,v,v)
      }
    }
    function spray(x,y,a,b,i){
      for(let j=0;j<34;j++){
        const u=rr(-1,1),v=rr(-1,1)*(1-u*u)
        const q=x+a*u,w=y+b*v
        const c=i+rr(-.5,1)-v*1.8-u*.87
        dot(q,w,c-1,round(rr(3,7)),3)
        dot(q-1,w-1,c,round(rr(2,6)),2)
        dot(q+1,w-2,c+1,2)
        if(j%3===0)dot(q,w+2,c-.4,2,round(rr(2,6)))
      }
    }
    random(91863)
    for(let i=0;i<4;i++){
      const x=i*96,gust=i%2?1.5:.73
      g.save();g.beginPath();g.rect(x+1,1,94,126);g.clip()
      const trunk=x+33
      let a=trunk,b=129
      for(let q=0;q<11;q++){
        const u=q/11,v=1-u
        const X=trunk+gust*(15*u+5*sin(u*6.1+i))
        const Y=118-10*q
        twig(a,b,X,Y-6,v*7,1)
        twig(a+1,b,X+1,Y-3,v*4,4)
        if(q>0)for(const side of [-1,1]){
          if(side===-1&&q===1)continue
          const dx=side*(12+v*rr(9,19))*(side===1?gust:.82)
          const tip=X+dx,y=Y-rr(3,12)
          twig(X,Y,tip,y,v*3.8,1)
          twig(X+dx*.45,Y-2,tip-4,y-9,v*3,2)
          spray(tip,y,rr(7,13),rr(2,6),2+2.4*u)
          spray(X+dx*.46,Y-5,10,rr(3,8),2.7+1.6*u)
        }
        a=X;b=Y
      }
      spray(a+4,b-7,13,4,5)
      for(let j=0;j<24;j++)spray(trunk+rr(-34,34),rr(112,126),rr(6,14),rr(2,8),rr(3.4,6))
      g.restore()
    }
  })
  function pine(x,y,z,h) {
    const u=floor(rr(0,4))*.25
    const width=h*rr(.79,1.27)
    const sheet=(l,r,b,t,v)=>quad([l,b,z],[r,b,z],[r,t,z],[l,t,z],white,groves,[u+.003,.012,u+.247,v],[0,0,.009,.009])
    sheet(x-width*.37,x+width*.63,y-.13,y+h,.994)
  }
  function stack(x,z,r,H,n,shear=0) {
    footprints.push([x,z,r])
    const m=11,points=[]
    for(let j=0;j<m;j++){
      const a=tau*j/m,u=r*rr(.82,1.09)
      points.push([u*sin(a),u*cos(a)])
    }
    function rim(i,t,f){
      const [a,b]=points[i%m]
      const notch=1+.24*sin(a*4+b*2+sin(t*7))*(1-t)
      return [x+a*f*notch+shear*t,-2+(H+2)*t,z+b*f*notch]
    }
    const rings=[[0,1.25],[.19,1],[.41,.87],[.49,.79],[.77,.74],[.89,.85],[.978,.78],[1,.751]]
    for(let i=0;i<m;i++){
      for(let j=0;j<rings.length-1;j++) {
        const a=rings[j],b=rings[j+1]
        const tone=j===0?'#5a5665':j===6?white:pick(['#ca9e8f','#9496b9','#b1adb7','#7b7e9d'])
        quad(rim(i,...a),rim(i+1,...a),rim(i+1,...b),rim(i,...b),tone,j===6?moss:chalk,[r*.32,H*(b[0]-a[0])*.28])
      }
      k.tri(rim(i,1,.751),rim(i+1,1,.751),[x+shear,H,z],white,moss,[r*.48,r*.5])
    }
    for(let i=0;i<n;i++) {
      const a=tau*i/n
      const rang=rr(.72,1.09)*r,h=rr(.24,.973)*H
      const d=r*rr(.077,.184)
      const X=x+rang*sin(a)+shear*(h/H)*.54,Z=z+rang*cos(a)
      post(X,h*.5-1,Z,d*1.96,h+2,pick(['#bac2cd','#676489','#b4938c','#766f8a']),d,6,chalk)
      if(h>.62*H)post(X,h,Z,d*1.01,.27,white,d*.8,6,moss)
    }
    for(let j=0;j<r*2;j++){
      const a=rr(0,tau)
      if(cos(a)>.09)continue
      pine(x+shear+.55*r*sin(a),H,z+.55*r*cos(a),rr(2.35,4.97))
    }
    for(let j=0;j<r*5;j++){
      const a=j*tau/(r*5),d=r*rr(.52,.68),u=floor(rr(0,4))*.25
      const X=x+shear+d*sin(a),Z=z+d*cos(a)
      const Y=H+.01,v=rr(.47,1.31)
      quad([X-v,Y-.47,Z],[X+v,Y-.47,Z],[X+v,Y+.31,Z],[X-v,Y+.31,Z],
        white,groves,[u+.008,.014,u+.24,.16],[0,0,.024,.017])
    }
    for(let j=0;j<r*2.25;j++){
      const a=rr(0,tau),u=r*rr(.9,1.28),R=rr(.22,1.47)
      post(x+u*sin(a),-.72,z+u*cos(a),R,rr(.68,2.24),pick([slate,'#594660','#645c78']),R*.55,6)
    }
  }
  random(76831)
  stack(-39,-59,9,8.4,19)
  stack(-15,-66,10,5.7,22)
  stack(5,-59,3.4,15.2,11,-2)
  stack(13.7,-61,3.8,13.6,13,1.6)
  stack(35,-64,10,4.9,22)
  stack(50,-43,6,5.8,18)
  stack(-44,-34,7,3.2,17)
  for(const [x,z,y,r,n] of beacons)stack(x,z,r,y,n)
  // Eroded arch at the western approach. Broken teeth of the old
  // causeway remain on top, silhouetted against the tower beyond.
  const pt=(a,r,z)=>[-28+r*cos(a),1.3+r*.84*sin(a),z]
  for(let i=0;i<15;i++) {
    const a=PI*i/15,b=PI*(i+1)/15
    const r=8.09+sin(i*1.69)*.55,s=8.09+sin((i+1)*1.69)*.55
    const u=5.04+.21*sin(i*1.67),v=5.04+.21*sin((i+1)*1.67)
    for(const z of [-60,-63])quad(pt(a,u,z),pt(a,r,z),pt(b,s,z),pt(b,v,z),'#9996aa',chalk)
    quad(pt(a,u,-60),pt(b,v,-60),pt(b,v,-63),pt(a,u,-63),'#695e7e',chalk)
    quad(pt(a,r,-60),pt(a,r,-63),pt(b,s,-63),pt(b,s,-60),white,moss)
    if(i%2===0&&i>1&&i<14) {
      const [x,y,z]=pt(a,r,-61)
      box(x,y+.44,z,.34,1.42,.52,slate)
      box(x,y+1.03,z,.53,.15,.65,bronze)
    }
  }
  // A broken line of signal pennants strung between the two faces of the sundered beacon.
  const start=[3,15.2,-59],end=[15.3,13.6,-61]
  for(const [x,y,z] of [start,end]){
    post(x,y+.99,z,.22,2.18,oak,.17)
    post(x,y+2.15,z,.26,.38,gold,.15)
  }
  const line=u=>[3+12.3*u,17.1-u*1.6-5.5*sin(u*PI),-59-2*u]
  for(let j=0;j<23;j++){
    const p=line(j/23),q=line((j+1)/23)
    beam(p,q,.053,ink)
    if(j%3===1)k.tri(p,q,[q[0]+.43,q[1]-.68,q[2]],j%2?brick:linen,null,null,[0,0,.21])
  }
  // The short shore beacons share a red banding with the harbour flags.
  for(const [x,z,y] of beacons) {
    post(x,y+1.19,z,.31,2.49,linen,.19)
    for(let i=0;i<3;i++)post(x,y+.45+i*.77,z,.31-i*.035,.385,brick,.306-i*.035)
    post(x,y+2.63,z,.31,.47,'#ffc044',.26)
    post(x,y+2.95,z,.46,.38,slate,.03)
    post(x,y+.16,z,.63,.32,slate,.52,8,chalk)
    post(x,y+2.39,z,.52,.13,oak,.52)
    post(x,y+3.18,z,.067,.24,gold,.038)
    for(const d of [-1,1]){
      beam([x+d*.25,y+2.33,z],[x+d*.88,y+.17,z],.073,oak)
      post(x+d*.24,y+2.63,z+.14,.029,.43,slate)
    }
  }
}

// High winds lift buckets from the water and empty them into sluices
// on the outlying terraces. A band of red canvas marks each sail.
function windmills(k) {
  const {box,beam,post,quad,frame,island}=k
  const sails=[]
  function mill(x,y,z,size,phase) {
    frame(x,y,z,0,size,()=>{
      post(0,5.1,0,2.8,10.4,'#f2bb8b',1.52,12)
      for(let i=0;i<12;i++)frame(0,0,0,tau*i/12,1,()=>{
        beam([0,0,2.73],[0,10.2,1.54],.18,oak)
        box(0,3.6,2.39,.69,1.33,.41,slate)
        box(0,3.6,2.61,.39,1.13,.06,'#ffce61')
        box(0,8.76,1.76,.57,.95,.31,slate)
        box(0,8.76,1.93,.26,.72,.05,'#ffd67c')
        beam([0,5.1,2.07],[0,6.15,3.21],.21,oak)
        post(0,6.64,3.05,.081,.97,slate)
        beam([0,7,3.05],[1.525,7,2.641],.1,slate)
      })
      for(const [at,r,h,color,end] of [[.63,2.88,1.33,slate,2.73],[1.28,2.78,.19,bronze,2.78],
        [5.93,2.84,.27,oak,3.17],[6.19,3.32,.32,bronze,3.32],[6.43,2.16,.25,slate,2.16],
        [10,2.19,.32,oak,2.16],[10.4,2.24,.64,peacock,1.56],[11.4,1.67,1.5,jade,.63],
        [12.26,.64,.41,bronze,.46],[13,.45,1.4,slate,.038],[13.71,.104,.31,gold,.04]]){
        post(0,at,0,r,h,color,end,12)
      }
      beam([0,9.2,1.2],[0,9.2,3.75],.63,oak)
      for(const dir of [-1,1]){
        box(3.9*dir,1.28,0,3.6,2.72,2.92,'#dc9c69')
        const X=dir*3.9
        for(const side of [-1,1]){
          quad([X-2.1,2.42,1.76*side],[X+2.1,2.42,1.76*side],[X+2.1,4.23,0],[X-2.1,4.23,0],peacock)
          if(side===1)for(const x of [X-1.79,X+1.79])k.tri([x,2.4,1.49],[x,2.4,-1.49],[x,4.2,0],brick)
          for(let j=0;j<6;j++)box(X,2.47+j*.29,(1.71-j*.287)*side,4.26,.069,.15,j===0?gold:jade)
        }
        box(dir*3.9,1.16,1.53,1.17,2.34,.15,oak)
        box(dir*3.9,1.16,1.63,.84,1.76,.08,bronze)
        const flag=dir*6.1
        post(flag,1.6,0,.13,4.6,slate)
        quad([flag,2.68,0],[flag+1.6,2.93,0],[flag+1.6,3.38,0],[flag,3.82,0],brick,null,null,[0,.18,.18,0])
      }
    })
    // Narrow bucket track runs from the wet rock to the high chute.
    const X=x-3.7*size,Z=z+5.51*size,roof=y+2.37*size
    for(const d of [-1,1]){
      beam([X+d*.68,-.8,Z+5.2],[X+d*.68,roof,Z],.27,slate)
      post(X+d*.68,roof/2-1,Z,.21,roof+2,oak)
    }
    for(let j=0;j<=11;j++){
      const u=j/11
      box(X,roof*(1-u),Z+u*5.2,1.56,.26,.38,j%4?oak:gold)
      box(X,roof*(1-u)+.21,Z+u*5.2,.98,.28,.48,bronze)
    }
    // Keep the rotation pivot local so a farm of mills can share one
    // angular velocity without introducing multiple wind directions.
    const fan=island('Latch · reef mill',()=>{
      for(let j=0;j<6;j++){
        const a=j*tau/6
        const p=(u,v,s=0)=>[u*sin(a)+v*cos(a),u*cos(a)-v*sin(a),s]
        beam(p(-.42,0),p(7.33,0),.138,oak)
        beam(p(1.75,0),p(6.88,1.83),.088,bronze)
        for(let i=0;i<9;i++){
          const u=2.28+.542*i,v=u+.542
          const sail=(r,q)=>p(r,(r-1.75)*.33*q,.28*sin(q*PI)+.04)
          const fill=i===2?brick:i===7?gold:i%2?'#f9dba5':linen
          quad(sail(u,.03),sail(v,.03),sail(v,.57),sail(u,.57),fill)
          quad(sail(u,.57),sail(v,.57),sail(v,1),sail(u,1),i%4?fill:'#e4ad6d')
          beam(sail(u,0),sail(u,1.09),.046,oak)
        }
        beam(p(7.17,0),p(7.17,1.87),.093,oak)
        beam(p(7.16,1.77),[sin(a+tau/6)*4.61,cos(a+tau/6)*4.61,0],.042,ink)
      }
      box(0,0,.09,.83,.84,.66,bronze)
      box(0,0,.47,.52,.52,.2,gold)
    })
    fan.position.set(x,y+9.2*size,z+3.77*size)
    fan.scale.setScalar(size)
    sails.push({fan,size,phase})
  }
  mill(-39,8.4,-59,.72,.97)
  mill(-15,5.7,-66,.88,.27)
  mill(35,4.9,-64,.87,.69)
  return clock=>{
    for(const {fan,size,phase} of sails)fan.rotation.z=phase-clock*(.103+.018*sin(phase))/size
  }
}

// Cut out each feather fan, then bank both wings about the spine.
// The birds turn over the shoals and rise with the tide.
function gulls({THREE:T,world,keep,uniforms}) {
  const count=14,points=[],colors=[],indices=[],axes=[]
  const amber=new T.Color('#ffe5b7'),milk=new T.Color('#fffbe9'),tip=new T.Color('#352947'),bone=new T.Color('#c5d1cf')
  for(let j=0;j<count;j++){
    const seed=j*3.4
    function face(col,a,b,c) {
      const n=points.length/3
      for(const p of [a,b,c]){
        points.push(...p)
        colors.push(col.r,col.g,col.b)
        axes.push(seed)
      }
      indices.push(n,n+1,n+2)
    }
    for(const s of [-1,1]){
      const a=[0,0,-.15],b=[0,0,.25],c=[.34*s,.11,-.18],d=[.43*s,.08,.02]
      const e=[.72*s,.04,.09]
      face(milk,a,c,b)
      face(bone,c,d,b)
      face(amber,c,e,d)
      face(tip,d,e,[.87*s,-.045,.23])
      face(milk,a,b,[.07*s,0,.32])
      face(amber,[-.042*s,0,-.14],[.042*s,.065,-.2],[0,.034,-.31])
    }
  }
  const geo=keep(new T.BufferGeometry())
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('bird',new T.Float32BufferAttribute(axes,1))
  geo.setIndex(indices)
  const time={value:0}
  const mat=keep(new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,
    uniforms:{time,day:uniforms.daylight,rain:uniforms.rain,tide:uniforms.tide},
    vertexShader:`
      attribute float bird;
      uniform float time,day,rain,tide;
      varying vec3 feather;
      void main(){
        float u=time*.197+bird;
        float turn=sin(.24*bird)+time*(.14+.014*cos(bird));
        // The bill points down -Z in the bird's local frame. Align with
        // the ellipse tangent rather than the radius.
        vec2 heading=normalize(vec2(-12.*sin(turn),7.*cos(turn)));
        vec3 p=position;
        float flap=smoothstep(.36,.74,sin(.83*time+bird))*sin(time*9.8+bird);
        p.y+=abs(p.x)*(.32*flap+.08)-p.x*.23*sin(u);
        p.x*=1.-.16*abs(flap);
        p.xz=mat2(-heading.y,heading.x,-heading.x,-heading.y)*p.xz;
        vec3 orbit=vec3(24.*cos(bird*.13),5.+2.7*cos(bird*.68)+1.23*tide,-28.+3.*sin(bird));
        orbit+=vec3(12.*cos(turn),cos(u*1.3),7.*sin(turn));
        float bank=smoothstep(26.,31.,-orbit.z);
        orbit.y+=bank*max(0.,7.3-orbit.y);
        vec4 eye=modelViewMatrix*vec4(orbit+p,1.);
        gl_Position=projectionMatrix*eye;
        feather=color*(.22+.78*day)*(.96-.51*rain);
      }`,
    fragmentShader:`
      varying vec3 feather;
      void main(){
        gl_FragColor=vec4(feather,1.);
        #include <colorspace_fragment>
      }`
  }))
  const mesh=new T.Mesh(geo,mat)
  mesh.name='The skiff gulls'
  mesh.frustumCulled=false
  world.add(mesh)
  return t=>{time.value=t}
}

function steam(boat,{THREE:T,keep,uniforms}) {
  const geometry=keep(new T.BufferGeometry())
  const plume=new Float32Array(15*3)
  for(let i=0;i<15;i++)plume[3*i]=i*.0667
  geometry.setAttribute('position',new T.Float32BufferAttribute(plume,3))
  const time={value:0}
  const mat=keep(new T.ShaderMaterial({
    uniforms:{time,scale:uniforms.scale,day:uniforms.daylight},
    transparent:true,depthWrite:false,
    vertexShader:`
      uniform float time,scale;
      varying float age;
      void main(){
        age=fract(position.x+time*.27);
        float seed=position.x*127.;
        vec3 p=vec3(-.83-age*age*4.28+.33*age*sin(seed),3.87+2.46*age+.24*age*cos(seed),0.);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp((.56+1.37*age)*scale/(-2.*eye.z),1.,80.);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      uniform float day;
      varying float age;
      void main(){
        vec2 p=floor(gl_PointCoord*14.)/14.-.46;
        float r=length(p);
        vec3 ash=mix(vec3(.14,.18,.274),vec3(.97,.893,.76),day);
        gl_FragColor=vec4(ash,(1.-smoothstep(.21,.485,r))*(1.-age)*.37);
        #include <colorspace_fragment>
      }`
  }))
  const smoke=new T.Points(geometry,mat)
  smoke.frustumCulled=false
  smoke.name='The packet flue'
  boat.add(smoke)
  return t=>{time.value=t}
}

function packet(k,pass) {
  const {island,post,beam,box,quad,tri}=k
  const boat=island('Latch · morning packet',()=>{
    const rows=[[-.63,3.87,.86,slate],[.29,4.45,1.22,brick],[.42,4.62,1.25,oak],[.84,4.84,1.26,peacock],[.93,4.9,1.28,gold]]
    for(let j=1;j<rows.length;j++) {
      const p=(m,a)=>{
        const [y,w,h]=rows[m],d=sin(a)
        return [d*w,y+.37*d**6,cos(a)*h*(1.+.3*abs(d))]
      }
      for(let i=0;i<24;i++){
        const a=i*tau/24,b=(i+1)*tau/24
        quad(p(j-1,a),p(j-1,b),p(j,b),p(j,a),rows[j][3])
        if(j===4)tri(p(j,a),p(j,b),[0,.92,0],oak)
      }
    }
    for(const x of [-2.9,2.7]) {
      post(x,2.25,0,.058,2.92,ink)
      box(x,2.83,0,1.18,.078,.093,bronze)
      beam([x,3.6,0],[x*1.61,1.26,0],.056,ink)
      quad([x,3.26,0],[x+.82,3.48,0],[x+.82,3.8,0],[x,3.73,0],brick,null,null,[0,.043,.043,0])
    }
    box(.04,1.53,0,4.06,1.23,1.89,linen)
    for(const side of [-1,1]) {
      for(let n=-2;n<=2;n++){
        box(n*.75,1.68,side*.95,.52,.61,.12,slate)
        box(n*.75,1.68,side*1.035,.39,.45,.067,'#ffe16d')
        box(n*.75,1.68,side*1.08,.041,.48,.046,bronze)
      }
      for(let i=-4;i<=4;i++)box(i*.51,1.08,side*1.22,.055,.49,.05,oak)
      box(0,1.32,side*1.24,4.17,.052,.061,oak)
      box(0,1.05,side*1.13,5.04,.11,.11,bronze)
      for(const p of [-2.76,2.76]){
        box(p,.47,side*1.11,.18,.84,.12,ink)
        box(p,.64,side*1.13,.22,.26,.12,linen)
      }
    }
    box(.04,2.21,0,4.45,.23,2.19,peacock)
    post(-.83,2.94,0,.43,1.66,ink,.38)
    for(const y of [2.95,3.28,3.75])post(-.83,y,0,.45,.17,y===3.75?oak:brick)
    box(1,2.64,0,1.18,.59,1.08,gold)
    box(1,2.98,0,1.37,.11,1.31,oak)
  })
  boat.traverse(o=>{o.castShadow=false;o.receiveShadow=false})
  const smoke=steam(boat,pass)
  // Round the submerged noses of the west and east reefs.
  const course=x=>-48.8+2.68*Math.exp(-(((x+38)/15)**2))-
    4.78*Math.exp(-(((x-52)/10)**2))+1.63*Math.exp(-(((x-33)/8)**2))
  return (t,{tide})=>{
    const a=.024*t+.218,x=81*sin(a)
    boat.position.set(x,-.73+.6*(tide??0)+.063*sin(t*2.53),course(x))
    boat.rotation.z=.024*sin(t*1.63)
    boat.rotation.y=(cos(a)>0?0:PI)-Math.atan2(course(x+2)-course(x-2),4)
    smoke(t)
  }
}

// The coast shares its lamp map with the village but has a separate
// light response. Cloud banks wipe across the cliffs. Small windows
// and the narrow beacons pick through the offshore haze at night.
function atmosphere(stacks,{THREE:T,keep,uniforms,world}) {
  const daylight=uniforms.daylight
  const materials=new Map()
  stacks.traverse(o=>{
    o.castShadow=false
    o.receiveShadow=false
    if(!o.isMesh)return
    const source=o.material
    if(!materials.has(source)){
      const mat=keep(source.clone())
      mat.customProgramCacheKey=()=>source.customProgramCacheKey()+'-shorelight'
      mat.onBeforeCompile=s=>{
        source.onBeforeCompile(s)
        s.fragmentShader='uniform float rhClock;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
          float phase=.139*rhWorld.x-.063*rhWorld.y+.121*rhWorld.z-rhClock*.153;
          float shade=smoothstep(.28,1.21,sin(phase)+.42*sin(phase*.68+rhWorld.z*.248));
          outgoingLight*=1.-.31*shade*rhDay*(1.-rhRain);
          #ifndef USE_MAP
          float pane=step(.98,diffuseColor.r)*step(.492,diffuseColor.g)*(1.-step(.235,diffuseColor.b));
          outgoingLight+=pane*vec3(2.2,1.,.31)*(.16+.87*(1.-rhDay));
          #endif
          #include <opaque_fragment>
        `)
      }
      materials.set(source,mat)
    }
    o.material=materials.get(source)
  })
  const geo=keep(new T.BufferGeometry())
  geo.setAttribute('position',new T.Float32BufferAttribute(beacons.flatMap(([x,z,y])=>[x,y+2.63,z+.26]),3))
  const mat=keep(new T.ShaderMaterial({
    uniforms:{daylight,scale:uniforms.scale},
    blending:T.AdditiveBlending,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float scale;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(scale*1.275/(-eye.z),1.,124.);
      }`,
    fragmentShader:`
      uniform float daylight;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float a=length(p);
        float halo=exp(-a*8.9)+.52*exp(-abs(p.y)*74.)*exp(-abs(p.x)*6.);
        gl_FragColor=vec4(1.,.41,.075,halo*(.84-.61*daylight)*(1.-smoothstep(.39,.5,a)));
        #include <colorspace_fragment>
      }`
  }))
  const glow=new T.Points(geo,mat)
  glow.name='Latch · the three navigation lights'
  world.add(glow)
}

export function buildSky(k,terrain,pass) {
  pass.reefs=[]
  horizon(k,pass)
  let mills
  const stacks=k.island('Latch · the high wind road',()=>{
    reefs(k,pass.reefs)
    mills=windmills(k)
  })
  atmosphere(stacks,pass)
  const wing=gulls(pass),ship=packet(k,pass)
  return (clock,view)=>{
    // The scenery clock stops in place. Resetting the clock to zero here
    // would send the packet back to its first berth as motion is reduced.
    mills(clock)
    wing(clock)
    ship(clock,view)
  }
}
