// Saffron Mill • the water gate supplies the horizontal stone. The wind
// hoist over the street lifts the sacks into the hopper on the mezzanine.
const {sin,cos,PI,floor,abs,hypot}=Math,tau=PI*2,pair=[-1,1]
const ink='#26182b',iron='#354159',tar='#472737',oak='#884232',cedar='#c37640'
const barley='#eda43c',gold='#ffcb64',cream='#ffe4aa',ivory='#fff3d2',jade='#247173',blue='#17425a',red='#b53525'

function sheaves(k,x,y,z,size=1) {
  const {texture,rr,sprite,frame,post,pick}=k
  const bundle=texture('Marsh barley',54,74,(g,w,h)=>{
    const dot=(x,y,c,b=1)=>{g.fillStyle=c;g.fillRect(floor(x),floor(y),b,b)}
    for(let i=0;i<32;i++) {
      const x=rr(4,50),y=rr(5,26),d=rr(11,43)
      for(let j=0;j<h-y;j++)
        dot(x+(d-x)*j/(h-y),y+j,i%3?'#8a4923':'#d28231')
      const col=pick([gold,barley,cream,'#d7772d'])
      for(let j=-6;j<14;j++){
        const u=x+j*(d-x)/(h-y)
        dot(u,y+j,j<0?barley:col)
        if(j>=0&&j%2===1) {
          const s=j%4===1?1:-1
          dot(u+s,y+j-1,oak,2);dot(u+s,y+j-2,col,2);dot(u+2*s,y+j-3,cream)
        }
      }
    }
  })
  for(let i=0;i<2;i++)sprite(x,y+.894*size,z+.04*i,1.33*size,1.826*size,bundle,i?ivory:cream,.012,i?.47:-.178)
  frame(x,y,z,0,size,()=>{
    post(0,.363,0,.271,.724,cedar,.419,10)
    for(let i=0;i<10;i++){
      const a=tau*i/10
      k.beam([.276*sin(a),.03,.276*cos(a)],[.416*sin(a),.725,.416*cos(a)],.039,oak)
    }
    for(let j=0;j<4;j++)post(0,.615+j*.052,0,.418,.04,j%2?gold:tar,.429,10)
  })
}

function sack(k,x,y,z,size=1,open=false) {
  const {frame,rr,post,quad,box,pick,plaster}=k
  const skin=pick(['#dcc787','#d3a66e','#efdeb0','#e1b783'])
  const trim=pick([jade,red,blue])
  frame(x,y,z,rr(-.32,.31),size,()=>{
    // Offset the seams and pinch alternating folds at the throat.
    const strip=[[0,.287,skin],[.094,.424,skin],[.22,.463,trim],[.266,.469,skin],
      [.315,.48,trim],[.344,.476,skin],[.576,.443,skin],[.808,.361,skin]]
    if(!open) strip.push([.934,.149,tar],[.976,.128,barley],[1.014,.115,skin],[1.174,.219,oak],[1.073,.062])
    else strip.push([.9,.423,cream],[.923,.367,oak],[.821,.327])
    const n=13
    const point=(i,j)=>{
      const [y,r]=strip[j]
      const a=i/n*tau
      const fold=.15*y*y*(i%2?1:-1)
      return [r*sin(a)*(1+fold)+.053*y,y+sin(a*4)*.046*y*y,r*cos(a)*(.91+fold)]
    }
    for(let i=0;i<n;i++)for(let j=1;j<strip.length;j++){
      const c=strip[j-1][2]
      quad(point(i,j-1),point(i+1,j-1),point(i+1,j),point(i,j),c,plaster,[.17,.135])
    }
    if(open) {
      post(.038,.861,0,.351,.104,cream,.243,13)
      for(let j=0;j<43;j++){
        const t=rr(0,tau),r=rr(0,.293)
        box(.038+r*sin(t),.962-.252*r,.91*r*cos(t),.047,.044,.043,pick([cream,ivory,barley]))
      }
    }
    else post(.045,1.03,0,.082,.021,oak)
  })
}

function water(k){
  const {T,keep,clock,room,beam,box,timber,masonry,post,glow}=k
  const material=keep(new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{t:clock},
    vertexShader:`
      varying vec2 v;
      void main() {v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec2 v;
      uniform float t;
      void main(){
        vec2 q=floor(v*vec2(48.,90.));
        float sheet=sin(q.x*2.84+q.y*.075+t*.5)+sin(q.x*.41+q.y*.05-t*.7);
        float froth=sin(q.y*.34+t*9.+sin(q.x*2.2));
        float white=step(1.22,sheet*.47+froth)+(1.-smoothstep(.0,.39,v.y));
        vec3 c=mix(vec3(.04,.33,.46),vec3(.51,.9,.82),.5+.36*sheet);
        gl_FragColor=vec4(mix(c,vec3(.99,1.,.86),clamp(white,0.,1.)),1.);
      }
    `
  }))
  function flow(x,y,z,w,h,pitch=0){
    const fall=new T.Mesh(keep(new T.PlaneGeometry(w,h)),material)
    fall.position.set(x,y,z)
    fall.rotation.x=pitch
    room.add(fall)
  }
  flow(-3.696,.053,-3.44,4.81,1.87,-PI*.5)
  flow(-5.391,1.044,-3.744,.88,2.093,-.04)
  box(-3.645,.189,-2.514,4.716,.369,.221,'#806b68',masonry)
  timber(-3.645,.434,-2.515,4.806,.111,.239,oak)
  for(let i=0;i<6;i++){
    const x=-5.872+.874*i
    timber(x,.495,-2.527,.096,.936,.111,tar)
    box(x,.95,-2.527,.128,.052,.138,barley)
  }
  timber(-3.669,.866,-2.527,4.512,.094,.119,cedar)
  for(let s of pair) {
    const z=-3.65+s*.482
    beam([-6.1,2.57,z],[-5.097,2.158,z],.254,oak,.114)
    beam([-6.1,2.677,z],[-5.097,2.265,z],.05,gold,.117)
    post(-5.771,1.149,z,.088,2.291,tar)
  }
  beam([-6.1,2.388,-3.65],[-5.149,2.02,-3.65],.151,tar,.904)
  glow(-5.318,.356,-3.086,1.1,'#53eed8',.44)
}

// The eight radial arms carry 24 paddles. Brass pins must follow
// their mortises even when reduced motion holds every shaft still.
function wheel(k){
  const {spin,hoop,beam,box,timber,quad,tri,glow,grain,light}=k
  const x=-3.439,y=1.996,z=-3.591,r=1.834
  const rim=(angle,distance,depth)=>[x+cos(angle)*distance,y+sin(angle)*distance,z+depth]
  const circle=(cx,cy,cz,radius,depth,c)=>{
    for(let j=0;j<16;j++){
      const a=tau*j/16,b=tau*(j+1)/16
      const v=(a,z)=>[cx+radius*cos(a),cy+radius*sin(a),cz+z]
      quad(v(a,0),v(b,0),v(b,depth),v(a,depth),c)
      tri([cx,cy,cz+depth],v(a,depth),v(b,depth),c)
    }
  }
  // A head of water on the left drives the wheel anticlockwise.
  spin([x,y,z],.043,()=>{
    for(let i=0;i<24;i++){
      const a=tau*i/24,b=tau*(i+1)/24
      const p=(u,v)=>rim(a,u,v)
      const q=(u,v)=>rim(b,u,v)
      for(let s of pair) {
        quad(p(1.347,.42*s),p(1.789,.42*s),q(1.789,.42*s),q(1.347,.42*s),i%3?red:oak,grain,[.19,.18])
        quad(p(1.417,.22*s),p(1.417,.42*s),q(1.417,.42*s),q(1.417,.22*s),tar)
        beam(p(1.772,s*.441),q(1.772,s*.441),.099,cedar,.09)
        beam(p(1.395,s*.431),q(1.395,s*.431),.084,gold,.064)
        beam(p(1.707,s*.494),q(1.707,s*.494),.034,barley,.052)
      }
      beam(p(1.468,-.408),p(r+.086,-.408),.099,i%2?cedar:oak,.826,grain)
      beam(p(r+.102,-.421),p(r+.102,.421),.123,tar)
      if(i%3===0){
        beam(p(.08,.344),p(1.615,.344),.205,oak,.165,grain)
        beam(p(.228,.431),p(1.61,.431),.117,cedar,.061)
        beam(p(.411,.465),p(1.355,.465),.037,barley)
        beam(p(1.175,.416),q(1.384,.416),.093,oak)
        beam(p(1.149,.419),rim(a-tau/24,1.384,.419),.093,oak)
      }
      box(...p(1.55,.445),.057,.057,.076,cream)
    }
    circle(x,y,z-.417,.391,1.08,iron)
    hoop(x,y,z+.676,.318,.108,barley)
    circle(x,y,z+.642,.232,.47,oak)
    hoop(x,y,z+1.098,.209,.068,iron,13)
    box(x,y,z+1.114,.16,.155,.071,barley)
  })
  light(-3.375,2.81,-1.96,'#ffbb6d',6.93,5.32)
  // A bearing and brakes in front of the fast water.
  for(let s of pair)beam([x+s*.422,.176,-2.62],[x+s*.097,y-.031,-2.648],.109,tar)
  timber(x,y-.256,-2.664,.712,.106,.208,cedar)
  const bell=()=> {
    k.post(0,-.089,0,.133,.171,barley,.087,9)
    k.post(0,-.217,0,.189,.102,barley,.127,9)
    k.post(0,-.276,0,.208,.038,cream,.181,9)
    k.post(0,-.324,0,.057,.116,oak)
    k.post(0,-.405,0,.063,.054,barley)
  }
  const tongue=k.island('Brake bell',bell)
  tongue.position.set(-2.414,1.625,-2.283)
  timber(-2.117,.87,-2.307,.088,1.727,.143,oak)
  box(-2.257,1.64,-2.298,.56,.073,.099,iron)
  k.animate(t=>{tongue.rotation.z=.12*sin(t*3.5)})
  glow(-2.435,1.397,-2.238,.332,'#ffbe57',.47)
}

function grind(k) {
  const {island,timber,box,beam,post,quad,grain,plaster,rr,frame,animate,spin}=k
  const x=-.539,z=-3.168
  // A vertical shaft from the loft meets a runner stone with inlaid balance
  // weights. Only the runner and its shaft spin. The bed stone is fixed.
  frame(x,0,z,0,1,()=>{
    post(0,.37,0,.833,.708,oak,.831,18,grain)
    post(0,.857,0,.899,.319,'#8e827d',.899,20,plaster)
    post(0,.717,0,.926,.079,iron,.926,20)
    post(0,1.025,0,.918,.046,tar,.918,20)
    for(let s of pair) {
      timber(.979*s,1.657,0,.139,3.301,.149,oak)
      beam([s*.99,1.963,0],[s*.47,2.562,0],.088,tar)
      box(s*.979,2.72,0,.165,.156,.197,barley)
      for(const t of pair) {
        const a=(d,y)=>[s*d,y,t*d],b=(d,y)=>[-s*d,y,t*d]
        quad(a(.178,1.825),b(.178,1.825),b(.788,2.77),a(.788,2.77),s===1?cedar:oak,grain,[.61,.32])
        if(s===1) {
          beam(a(.802,2.765),b(.802,2.765),.129,tar)
          beam(a(.812,2.826),b(.812,2.826),.046,barley)
        }
      }
    }
    for(let s of pair) {
      const a=(d,y)=>[s*d,y,d],b=(d,y)=>[s*d,y,-d]
      quad(a(.178,1.825),b(.178,1.825),b(.788,2.77),a(.788,2.77),s===1?cedar:oak,grain,[.61,.32])
      beam(a(.799,2.765),b(.799,2.765),.129,tar)
      beam(a(.8,2.826),b(.8,2.826),.042,barley)
      beam(a(.176,1.821),a(.797,2.759),.087,oak)
    }
    box(0,2.67,0,1.395,.099,1.395,barley,plaster)
    post(0,2.819,0,.704,.256,cream,.054,11,plaster)
    for(let j=0;j<78;j++){
      const a=rr(0,tau),r=rr(.08,.652)
      box(cos(a)*r,2.945-.322*r,sin(a)*r,.046,.059,.063,j%3?barley:ivory)
    }
    box(0,1.833,0,.43,.126,.432,iron)
    for(let s of pair)beam([s*.141,1.064,.81],[s*.141,.767,1.222],.093,cedar)
    beam([0,1.008,.804],[0,.718,1.22],.089,oak,.282)
    sack(k,0,0,1.237,.564,true)
  })
  const runner=island('Runner stone',()=>{
    post(0,1.226,0,.874,.345,'#cdbbaa',.855,20,plaster)
    post(0,1.27,0,.889,.057,iron,.881,20)
    post(0,1.444,0,.249,.089,barley,.201,12)
    post(0,1.662,0,.11,.407,oak)
    post(0,3.741,0,.125,1.893,oak)
    for(let i=0;i<10;i++){
      const a=tau*i/10
      beam([.266*cos(a),1.398,.266*sin(a)],[.816*cos(a+.349),1.398,.816*sin(a+.349)],.062,'#87787b',.043)
      box(.872*cos(a),1.265,.872*sin(a),.073,.102,.078,barley)
    }
  })
  runner.position.set(x,0,z)
  animate(t=>{runner.rotation.y=-t*.927})
  const flour=island('Flour chute',()=>{
    for(let j=0;j<35;j++){
      const u=rr(0,1),r=rr(-.086,.086)
      box(r,.961-u*.323,.949+.363*u,.029,.037,.044,j%3?cream:ivory)
    }
  })
  flour.position.set(x,0,z)
  animate(t=>{
    // A cam on the wheel lifts the shoe once on each revolution.
    const lift=Math.max(0,cos(t*tau*.043))**36
    flour.position.y=.025*(sin(t*7)+.52*sin(t*15))+.044*lift
  })
  spin([x,3.547,z+.169],-.129,()=>{
    k.hoop(x,3.547,z+.168,.439,.126,barley,14,.147)
    for(let j=0;j<12;j++){
      const a=tau*j/12
      const p=d=>[x+cos(a)*d,3.547+sin(a)*d,z+.169]
      beam(p(j%3?.417:.061),p(.583),.102,oak,.153)
    }
    box(x,3.547,z+.192,.196,.196,.174,tar)
  })
}

function shop(k) {
  const {box,beam,post,timber,frame,arch,jar,prop,light,rr,pick,lamp,garland}=k
  // Graded seed jars, linen sacks and the shop's hanging scales.
  timber(3.786,1.259,-4.331,3.41,2.51,.475,tar)
  for(let i=0;i<3;i++) {
    timber(3.78,.548+i*.781,-4.068,3.561,.143,.446,cedar)
    for(let j=0;j<8;j++){
      const x=2.331+j*.398
      if(j>5&&i===2)continue
      jar(x,.628+i*.781,-4.021,rr(.774,1.153),pick([red,'#dc8746',jade,'#895182']))
    }
  }
  for(const x of [2.063,5.46]) timber(x,1.55,-4.116,.121,3.09,.45,oak)
  lamp(3.747,3.64,-3.521,.946)
  light(3.321,2.414,-2.66,'#ffb466',6.51)
  frame(4.64,0,-1.76,0,1,()=>{
    timber(0,.441,0,1.539,.883,3.286,oak)
    for(let i=-2;i<=2;i++)timber(.315*i,.926,0,.308,.143,3.375,i%2?cedar:'#dd965a')
    for(let i=0;i<6;i++)box((i-2.5)*.244,.549,1.659,.231,.659,.037,i%2?red:'#9d282e')
    box(0,.843,1.691,1.611,.066,.07,barley)
    for(const s of pair) {
      post(s*.59,1.103,-1.237,.13,.206,s===1?jade:red,.093)
      jar(s*.366,1,-.752,.77,s===1?blue:red)
    }
    post(0,1.031,.542,.253,.075,iron)
    post(0,1.619,.548,.054,1.158,barley)
    beam([-.713,2.082,.561],[.713,2.167,.561],.059,iron)
    post(0,2.224,.546,.121,.203,barley,.013)
    for(const s of pair){
      const y=1.406+s*.052,x=.61*s
      for(let j=0;j<3;j++) {
        const a=tau*j/3
        beam([x,y+.103,.56],[x+.267*sin(a),y+.119,.56+.267*cos(a)],.025,iron)
        beam([x,2.127+s*.041,.56],[x+.267*sin(a),y+.119,.56+.267*cos(a)],.017,tar)
      }
      post(x,y+.073,.56,.146,.146,barley,.28,10)
      post(x,y+.15,.56,.275,.038,gold,.27,10)
      if(s===1)box(x,y+.206,.56,.132,.137,.145,iron)
      else post(x,y+.22,.56,.224,.095,cream,.061)
    }
  })
  prop('barrel',4.63,0,3.003,.916)
  sheaves(k,4.37,0,1.967,1.241)
  sheaves(k,3.545,0,2.59,.959)
  sack(k,2.648,0,2.879,1.04,true)
  sack(k,2.263,0,2.098,.863)
  sack(k,3.014,0,1.946,.943)
  for(let i=0;i<4;i++)sack(k,-4.92+i*.709,0,2.931,rr(.704,1.106),i===2)
  for(let i=0;i<3;i++)sack(k,-4.51+i*.818,0,2.096,rr(.734,.993),i===1)
  sheaves(k,-4.826,0,1.602,.921)
  prop('barrel',-3.684,0,1.562,.872)
  prop('crate',-2.837,0,1.656,.891)
  garland([1.049,4.629,-3.279],[5.671,4.419,-2.83],.47,true)
}

export function buildMill(k) {
  for(const x of [-4.947,-3.041,-1.212,.915]){
    k.windowPane(x,1.173,-4.384,.681,1.776)
  }
  k.windowPane(5.156,2.676,-4.391,.414,.865)
  water(k)
  wheel(k)
  grind(k)
  shop(k)
}
