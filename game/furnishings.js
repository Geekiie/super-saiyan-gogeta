// Office furniture is baked once per department. The circuit lights and
// torch illuminate even the monitor glass and paper. No glowing furniture.
export function createFurnishings(T,scene,rooms=[]) {
  const {PI,sin,cos,abs}=Math, quarter=PI/2
  let seed=93854
  const rand=(a=0,b=1)=>a+(b-a)*((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const pick=a=>a[Math.floor(rand(0,a.length))]
  const ink=0x242329, rubber=0x111719, silver=0x938e84, steel=0x535451
  const beige=0xbbb8a6, absPlastic=0xdddbc8, smoke=0x242e32, paper=0xe5e0cf
  const walnut=0x72442f, edge=0x493022, oak=0xb08558, pine=0x3f594e, teal=0x39555b
  const tapes=[0x9e4d3e,0x788490,0xc0aa74,0x45546a,0x53664f,0x8e7962]
  const boxes=[], cube=new T.BoxGeometry(), pipe=new T.CylinderGeometry(.5,.5,1,10)
  const ball=new T.SphereGeometry(.5,8,5), blade=new T.OctahedronGeometry(.5)
  const m=new T.Object3D(), up=new T.Vector3(0,1,0)
  const camera=scene.children.find(child=>child.isPerspectiveCamera)
  const sectors=[]
  let originX=0,originZ=0,yaw=0,groups,decals
  function area({x,z,w,d}) {
    groups=new Map()
    decals={pos:[],uv:[],idx:[]}
    const node=new T.Group()
    node.matrixAutoUpdate=false
    scene.add(node)
    sectors.push({x,z,limit:(15+Math.hypot(w,d)/2)**2,node,groups,decals})
  }
  function frame(x,z,a=0) { originX=x;originZ=z;yaw=a }
  function point(x,y,z) {
    return new T.Vector3(originX+x*cos(yaw)+z*sin(yaw),y,originZ-x*sin(yaw)+z*cos(yaw))
  }
  function solid(x,z,w,d) {
    const p=point(x,0,z)
    boxes.push({x:p.x,z:p.z,w:abs(w*cos(yaw))+abs(d*sin(yaw)),d:abs(w*sin(yaw))+abs(d*cos(yaw))})
  }
  function batch(shape,tint) {
    const size=m.scale
    const cast=size.x>.22 && size.z>.22 && size.y>.14 || size.y>1.1
    const key=shape.id*2+Number(cast)
    if(!groups.has(key))groups.set(key,{shape,cast,items:[]})
    m.updateMatrix()
    groups.get(key).items.push([m.matrix.clone(),tint])
  }
  function obj(shape,tint,x,y,z,w,h,d,spin=0,tilt=0,roll=0) {
    m.position.copy(point(x,y,z))
    m.scale.set(w,h,d)
    m.rotation.set(tilt,yaw+spin,roll,'YXZ')
    batch(shape,tint)
  }
  const box=(...args)=>obj(cube,...args)
  function stick(tint,x,y,z,dx,dy,dz,r,shape=pipe) {
    const a=point(x,y,z),b=point(dx,dy,dz)
    m.position.lerpVectors(a,b,.5)
    m.scale.set(r,a.distanceTo(b),r)
    m.quaternion.setFromUnitVectors(up,b.sub(a).normalize())
    batch(shape,tint)
  }
  // Shared atlas containing memo pads, paperwork, meeting notes and ads.
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=1024
  const c=sheet.getContext('2d')
  const fill=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  function text(str,x,y,size=28,color='#313c42'){
    c.fillStyle=color;c.font='bold '+size+'px Arial';c.fillText(str,x,y,460)
  }
  for(let i=0;i<4;i++){
    c.save();c.translate(i%2*512,i<2?0:512)
    fill(['#e8e4d0','#fff28c','#edece3','#385d64'][i],0,0,512,512)
    if(!i){
      text('INTEROFFICE MEMO',24,51,36)
      text('STAFF SERVICES     /     10.17.96',25,76,16)
      fill('#2f424b',24,89,464,6)
      text('RE   ·   After hours access',24,138,23)
      for(let j=0;j<18;j++) if(j%5!==4)fill('#83847b',24,155+16*j,rand(240,458),6)
      fill('#9a463b',320,451,157,37)
      text('INTERNAL',329,480,26,'#ebe5d5')
    } else if(i===1) {
      c.rotate(-.065)
      for(const [n,str] of ['Do not', 'stay late.', 'Please.'].entries()) {
        c.font='italic 82px Georgia';c.fillStyle='#201e3c';c.fillText(str,35,155+n*114)
      }
      fill('#992431',40,296,336,7)
    } else if(i===2) {
      text('WEEKLY   /   SALES',28,52,35)
      for(let j=0;j<6;j++) {
        const x=32+j*78
        text(['MON','TUE','WED','THU','FRI','SAT'][j],x,95,18)
        fill('#677476',x,110,2,365)
        for(let k=0;k<6;k++) {
          if(rand()<.4)fill(pick(['#537354','#903832','#395871']),x+10,122+60*k,rand(22,54),5)
          fill('#677476',x,110+60*k,79,2)
        }
      }
      text('CANCELLED',300,460,28,'#b73d31')
    } else {
      const grad=c.createLinearGradient(0,0,0,455)
      grad.addColorStop(0,'#2f4848');grad.addColorStop(.75,'#e38c52');grad.addColorStop(1,'#efc285')
      fill(grad,0,0,512,512)
      c.beginPath();c.arc(328,283,89,0,PI*2);c.fillStyle='#fff7ae';c.fill()
      for(let x=0;x<512;x+=2)fill('#243c44',x,337+sin(x*.011)*26+sin(x*.034)*20+rand(-6,6),2,226)
      text('P E R S E V E R E',41,455,46,'#fcf4df')
    }
    c.restore()
  }
  function print(tile,x,y,z,w,h,tilt=0,turn=0){
    const {pos,uv,idx}=decals,o=pos.length/3
    m.position.copy(point(x,y,z));m.rotation.set(tilt,yaw+turn,0,'YXZ')
    m.scale.set(w,h,1);m.updateMatrix()
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      pos.push(...new T.Vector3(u-.5,v-.5,0).applyMatrix4(m.matrix).toArray())
      uv.push(tile%2*.5+.002+u*.496,(tile<2?.5:0)+.002+v*.496)
    }
    idx.push(o,o+1,o+2,o,o+2,o+3)
  }
  function papers(x,y,z,n=4) {
    for(let i=0;i<n;i++){
      const spin=rand(-.35,.35),xx=x+rand(-.05,.05),zz=z+rand(-.04,.04)
      box(i?paper:pick(tapes),xx,y+.006+i*.012,zz,.218,.011,.295,spin)
      if(i===n-1)print(0,xx,y+.013+i*.012,zz,.21,.284,-quarter,spin)
    }
  }
  function mug(x,y,z) {
    const color=pick([0x724c34,0xb7bec1,teal,0x914643])
    obj(pipe,color,x,y+.056,z,.092,.112,.092)
    obj(pipe,0x28180c,x,y+.113,z,.077,.003,.077)
    box(color,x+.062,y+.056,z,.014,.067,.014)
    for(const dy of [.025,.087])box(color,x+.05,y+dy,z,.034,.013,.015)
  }
  function plant(x,z,h=1) {
    frame(x,z)
    solid(0,0,.44,.44)
    obj(pipe,0x774a33,0,.195,0,.38,.39,.38)
    obj(pipe,0x915d3c,0,.378,0,.43,.09,.43)
    obj(pipe,0x382329,0,.425,0,.37,.011,.37)
    for(let i=0;i<15;i++){
      const a=i*2.4, r=rand(.22,.58),d=rand(.45,1.03)*h
      const px=cos(a)*r,pz=sin(a)*r,top=.4+d
      const color=pick([0x3b5d39,0x527245,0x31543f,0x657442])
      stick(pine,0,.42,0,px*.56,top,pz*.56,.014)
      stick(color,px*.15,top-.12,pz*.15,px,top+.12,pz,.18,blade)
      stick(color,px*.63,top+.045,pz*.63,px*1.23,top-.24,pz*1.23,.131,blade)
    }
  }
  function chair(x,z,a=0,fabric=teal) {
    frame(x,z,a)
    boxes.push({x,z,w:.55,d:.56})
    for(let i=0;i<5;i++){
      const k=i*PI*.4,c=cos(k)*.276,s=sin(k)*.276
      box(ink,c*.5,.102,s*.5,.303,.04,.043,-k)
      obj(ball,rubber,c,.054,s,.091,.096,.062)
    }
    obj(pipe,steel,0,.272,0,.085,.35,.085)
    obj(pipe,ink,0,.202,0,.124,.142,.124)
    box(ink,0,.426,0,.475,.053,.414)
    box(fabric,0,.49,0,.508,.103,.466)
    box(ink,0,.66,.233,.095,.39,.046,0,.12)
    box(ink,0,.914,.281,.447,.456,.065,0,.126)
    box(fabric,0,.92,.238,.464,.435,.092,0,.126)
    for(const s of [-1,1]){
      box(ink,s*.257,.558,.061,.031,.264,.044)
      box(ink,s*.26,.702,0,.053,.045,.282)
    }
  }
  function crt(x,z,y=.768) {
    const plastic=rand()<.43?beige:absPlastic
    box(plastic,x,y+.05,z,.466,.1,.41)
    box(smoke,x+.08,y+.048,z+.209,.226,.019,.015)
    box(silver,x-.17,y+.05,z+.208,.043,.035,.015)
    obj(pipe,steel,x,y+.124,z,.263,.062,.26)
    box(plastic,x,y+.328,z-.034,.358,.294,.334)
    box(plastic,x,y+.353,z+.119,.446,.398,.139)
    box(ink,x,y+.37,z+.191,.372,.287,.015)
    box(smoke,x,y+.37,z+.201,.348,.268,.009)
    box(silver,x+.173,y+.189,z+.19,.039,.021,.017)
    box(pine,x+.128,y+.189,z+.19,.018,.012,.012)
    for(let i=0;i<6;i++) box(steel,x-.132+i*.052,y+.479,z-.054,.013,.009,.14)
    box(beige,x,y+.021,z+.389,.44,.038,.167,0,.07)
    for(let i=0;i<5;i++)box(i===4?silver:absPlastic,x,y+.049-.002*i,z+.328+i*.03,.407,.013,.025)
    obj(ball,absPlastic,x+.332,y+.026,z+.386,.072,.052,.118)
    stick(ink,x+.332,y+.014,z+.35,x+.27,y+.009,z-.08,.008)
    if(rand()<.32)print(1,x-.159,y+.257,z+.212,.098,.094)
  }
  function phone(x,y,z) {
    box(steel,x,y+.045,z,.176,.079,.214,0,.16)
    box(rubber,x-.061,y+.111,z,.052,.039,.231,0,.16)
    for(const s of [-1,1])box(ink,x-.061,y+.104-s*.015,z+.095*s,.071,.056,.062)
    for(let i=0;i<4;i++)for(let j=0;j<3;j++)
      box(beige,x+.002+j*.026,y+.098-i*.004,z-.044+i*.026,.021,.012,.018)
  }
  function desk(x,z,a=0,divider=false) {
    frame(x,z,a)
    solid(0,0,1.65,.81)
    box(edge,0,.71,0,1.669,.08,.822)
    box(wood(),0,.757,0,1.68,.022,.835)
    box(steel,0,.445,-.315,1.588,.479,.043)
    box(beige,-.573,.367,0,.428,.682,.72)
    box(steel,.76,.359,0,.048,.70,.694)
    for(let i=0;i<3;i++){
      box(silver,-.573,.151+i*.216,.364,.405,.208,.021)
      box(ink,-.573,.207+i*.216,.386,.12,.023,.034)
    }
    if(divider) {
      box(pine,0,.827,-.414,1.686,1.62,.062)
      box(steel,0,1.644,-.414,1.699,.035,.073)
      print(0,.5,1.363,-.374,.211,.283)
      print(1,.688,1.49,-.372,.097,.097)
    }
    crt(0,-.157)
    phone(-.648,.769,.053)
    mug(.638,.769,-.152)
    papers(.527,.769,.172,Math.floor(rand(1,6)))
  }
  const wood=()=>pick([oak,walnut,0x986e49])
  function files(x,z,a=0,n=2) {
    frame(x,z,a)
    solid(0,0,n*.52,.605)
    for(let i=0;i<n;i++){
      const off=(i-(n-1)/2)*.52
      box(steel,off,.654,0,.51,1.307,.599)
      for(let j=0;j<4;j++){
        const y=.19+j*.313
        box(0x83897f,off,y,.305,.482,.302,.027)
        box(rubber,off,y+.07,.332,.17,.045,.036)
        box(ink,off,y,.323,.138,.054,.018)
        box(beige,off,y,.335,.116,.035,.009)
      }
      if(i%2===0){
        box(0xa28961,off,1.476,0,.432,.343,.516)
        box(0xbb9d73,off,1.635,0,.451,.067,.536)
        box(ink,off,1.51,.262,.116,.034,.011)
      }
    }
  }
  function copier(x,z,a=0){
    frame(x,z,a)
    solid(0,0,.945,.687)
    box(ink,0,.079,0,.716,.154,.628)
    box(beige,0,.506,0,.766,.769,.666)
    for(let j=0;j<3;j++){
      box(absPlastic,0,.241+j*.168,.347,.728,.154,.031)
      box(steel,0,.275+j*.168,.365,.179,.046,.018)
    }
    box(ink,0,.892,0,.797,.091,.661)
    box(absPlastic,0,.956,-.067,.822,.064,.539,0,.095)
    box(steel,-.235,1.011,-.051,.198,.092,.492)
    box(ink,-.159,.91,.308,.286,.068,.155,0,.31)
    box(steel,-.51,.713,.025,.28,.061,.42,0,0,.102)
    papers(-.501,.763,0,2)
  }
  function couch(x,z,a) {
    frame(x,z,a)
    solid(0,0,1.899,.799)
    box(edge,0,.178,0,1.744,.29,.719)
    box(teal,0,.641,-.3,1.905,.662,.21,0,-.072)
    for(const sign of [-1,1]){
      box(teal,sign*.866,.413,0,.183,.534,.81)
      box(0x486766,sign*.389,.399,.069,.769,.174,.641)
      box(0x47605e,sign*.389,.714,-.161,.77,.467,.129,0,-.103)
    }
  }
  function table(x,z,w,d,h=.76) {
    frame(x,z)
    solid(0,0,w,d)
    box(edge,0,h-.065,0,w-.038,.096,d-.029)
    box(oak,0,h-.013,0,w,.026,d)
    for(const u of [-1,1])for(const v of [-1,1])
      box(steel,u*(w/2-.105),h/2-.048,v*(d/2-.105),.09,h-.103,.09)
  }
  function poster(x,z,a) {
    frame(x,z,a)
    box(ink,0,1.62,0,.795,.966,.054)
    box(beige,0,1.62,.031,.764,.926,.018)
    print(3,0,1.62,.046,.682,.836)
  }
  area({x:0,z:9,w:10,d:6})
  couch(-2.625,11.394,PI)
  table(-2.633,10.212,1.312,.535,.41)
  papers(-.293,.411,.013,3)
  mug(.21,.414,.016)
  plant(-4.37,11.279,1.33)
  plant(4.352,6.843,1.184)
  poster(-2.6,11.822,PI)
  // A waist-high reception counter with a thin pencil ledge.
  desk(-1.292,6.71)
  frame(-1.292,6.71)
  box(walnut,0,.48,.419,1.698,.944,.075)
  box(edge,0,.972,.416,1.749,.061,.231)
  box(silver,0,.787,.46,1.69,.022,.025)
  frame(0,0)
  for(let i=0;i<8;i++)print(0,rand(-.5,1.7),.004+i*.0012,rand(7.54,9.31),.218,.306,-quarter,rand(-PI,PI))

  area({x:8.5,z:9,w:7,d:6})
  desk(6.8,11.2,PI)
  chair(6.8,10.4,.19,ink)
  files(6.1,6.6,0,3)
  plant(11.3,11.4,.84)
  frame(11.69,9.5,-quarter)
  box(edge,0,1.667,0,1.54,.944,.037)
  box(0xa68457,0,1.667,.024,1.495,.899,.021)
  print(2,-.35,1.68,.039,.685,.454)
  print(0,.237,1.783,.039,.245,.357)
  print(1,.49,1.54,.039,.168,.168)

  area({x:-8.5,z:9,w:7,d:6})
  files(-6.208,6.573,0,3)
  desk(-7.25,11.269,PI)
  chair(-7.179,10.27,.81)
  copier(-10.744,11.342,PI)
  frame(-5.834,11.23)
  solid(0,0,1.1,.55)
  for(let i=-1;i<=1;i++){
    const h=rand(.459,.587)
    box(beige,i*.329,h/2,0,.301,h,.487)
    for(let j=0;j<4;j++)box(steel,i*.329,h*.78-j*.041,-.252,.246,.019,.021)
    if(i===0)crt(0,0,h)
  }

  area({x:-6.825,z:3.75,w:10.35,d:4.5})
  frame(-11.22,3.031,quarter)
  solid(0,0,1.249,.915)
  box(ink,0,1,0,1.215,1.985,.892)
  box(0x375765,-.188,1.202,.447,.771,1.368,.035)
  for(let j=0;j<5;j++){
    box(steel,-.18,.589+j*.256,.505,.761,.041,.133)
    for(let k=0;k<6;k++){
      if(rand()<.22)continue
      box(pick(tapes),-.484+k*.12,.711+j*.256,.515,.092,.158,.071,0,0,rand(-.11,.11))
      box(beige,-.484+k*.12,.742+j*.256,.557,.068,.058,.02)
    }
  }
  box(steel,-.159,.346,.456,.711,.224,.034)
  box(rubber,-.159,.37,.478,.638,.155,.021)
  box(silver,.404,1.428,.453,.242,.462,.039)
  for(let j=0;j<4;j++)for(let i=0;i<3;i++)box(ink,.349+i*.058,1.395+j*.054,.483,.044,.041,.026)
  frame(-7.906,1.99)
  solid(0,0,3.01,.626)
  box(0x926d4a,0,.44,0,2.991,.858,.582)
  box(beige,0,.884,0,3.011,.065,.657)
  for(let i=0;i<6;i++){
    box(oak,-1.243+i*.495,.467,.305,.476,.716,.019)
    box(steel,-1.09+i*.495,.674,.339,.022,.126,.034)
  }
  box(absPlastic,-.857,1.103,.019,.59,.373,.421)
  box(smoke,-.912,1.11,.246,.419,.287,.018)
  box(ink,-.635,1.11,.246,.074,.287,.019)
  box(steel,.154,.924,.046,.619,.017,.428)
  stick(steel,.154,.93,-.168,.154,1.205,-.168,.032)
  stick(steel,.154,1.205,-.168,.154,1.205,.014,.032)
  mug(.711,.917,.109)
  mug(1.065,.917,-.094)
  table(-6.458,4.82,1.397,.807)
  mug(.152,.76,.079)
  chair(-6.471,4,PI*.9,0x6c3c33)

  area({x:6.825,z:3.75,w:10.35,d:4.5})
  table(6.762,3.786,4.004,1.335)
  phone(.101,.764,.172)
  for(let i=0;i<3;i++)for(const s of [-1,1]){
    const dx=-1.169+i*1.185
    papers(dx,.761,.361*s,2)
    mug(dx+.406,.763,.371*s)
  }
  for(let i=0;i<3;i++)for(const s of [-1,1]) {
    if(i===0&&s===-1||i===2&&s===1)continue
    chair(5.61+i*1.15,3.805+s*.931,(s>0?0:PI)+rand(-.22,.22),ink)
  }
  plant(11.245,5.36,1.2)
  frame(11.762,3.493,-quarter)
  box(steel,0,1.55,0,2.621,1.324,.065)
  box(0xd9dfcb,0,1.55,.04,2.562,1.253,.026)
  print(2,-.5,1.55,.057,1.39,1.153)
  for(let i=0;i<7;i++) print(1,.401+(i%3)*.195,1.19+Math.floor(i/3)*.223,.058,.161,.164)

  area({x:6.825,z:-6.75,w:10.35,d:10.5})
  // Two service aisles and a clear path to the workstation at the back.
  for(const z of [-9.92,-5.081]){
    const shift=z<-8?-.76:0
    for(const x of [5.86+shift,7.559+shift]){
      desk(x,z,0,true)
      chair(x+rand(-.1,.1),z+.86,rand(-.4,.4),teal)
    }
    for(const x of [5.003+shift,6.71+shift,8.412+shift]){
      frame(x,z+.251)
      box(0x5a6769,0,.82,0,.068,1.603,1.407)
      box(steel,0,1.636,0,.079,.036,1.431)
      solid(0,0,.068,1.407)
    }
  }
  files(2.285,-9.839,quarter,5)
  copier(11.383,-4.153,-quarter)
  plant(11.224,-2.133,1.34)
  plant(2.308,-2.209,.762)
  frame(0,0)
  for(let j=0;j<10;j++) print(0,rand(8.956,10.64),.004+j*.0008,rand(-7.65,-5.54),.215,.287,-quarter,rand(-2,2))

  area({x:-6.825,z:-6.75,w:10.35,d:10.5})
  files(-2.187,-9.568,-quarter,5)
  desk(-4.674,-10.893,0,true)
  chair(-4.984,-9.733,-.797)
  desk(-6.167,-3.331,PI,true)
  chair(-6.461,-4.104,2.777)
  copier(-2.474,-3.362,-quarter)
  files(-11.434,-3.791,quarter,5)
  plant(-8.169,-2.213,1.214)
  // The manager's chair has been pushed into a corner.
  chair(-7.651,-9.857,1.85,ink)
  files(-11.415,-8.727,quarter,3)
  desk(-7.69,-8.183,-quarter)
  frame(-9.674,-8.386)
  for(let j=0;j<12;j++) print(j%3===0?1:0,rand(-.601,.535),.004+j*.0008,rand(-.946,1.702),.196,.263,-quarter,rand(-2,2))

  function archive(x,z,a,n) {
    frame(x,z,a)
    const w=.49*n+.09
    solid(0,0,w,.55)
    for(const s of [-1,1])for(const v of [-1,1])
      box(steel,s*(w/2-.023),1.016,.249*v,.041,2.032,.041)
    for(let i=0;i<5;i++){
      const y=.088+i*.473
      box(silver,0,y,0,w,.041,.536)
      if(i===4)break
      for(let j=0;j<n;j++){
        if(rand()<.16)continue
        const u=(j-(n-1)*.5)*.49,offset=rand(-.048,.039)
        box(pick([0xb18c5c,0x998367,0x938268]),u,y+.221,offset,.438,.392,.48)
        box(0xb9a385,u,y+.392,offset,.46,.057,.495)
        box(paper,u,y+.172,offset+.241,.27,.113,.007)
        box(pick(tapes),u-.094,y+.172,offset+.246,.036,.107,.007)
        box(edge,u,y+.287,offset+.242,.138,.042,.008)
      }
    }
  }
  function rack(x,z,a,n){
    frame(x,z,a)
    solid(0,0,.68*n,.881)
    for(let i=0;i<n;i++){
      const u=.68*(i-(n-1)/2)
      box(ink,u,1.021,0,.663,2.042,.778)
      for(const s of [-1,1])box(steel,u+s*.309,1.013,.385,.033,2.013,.061)
      for(let j=0;j<10;j++){
        if(rand()<.15)continue
        const y=.166+j*.19
        box(j<2?steel:smoke,u,y,.389,.574,.163,.044)
        for(let v=0;v<3;v++)box(rubber,u-.049,y-.038+.038*v,.414,.397,.016,.015)
        box(beige,u+.199,y+.022,.414,.114,.038,.01)
        box(pick([pine,0xaf7a34,steel]),u+.219,y-.039,.417,.03,.015,.01)
      }
      for(let s=0;s<3;s++){
        const y=rand(1.02,1.91),y2=y-rand(.39,.89),v=.45+s*.025
        const color=pick(tapes)
        stick(color,u-.19,y,.417,u-.23,y2,v,.02)
        stick(color,u-.23,y2,v,u+.137,y2-.092,v,.02)
        stick(color,u+.137,y2-.092,v,u+.167,y2+.19,.421,.02)
      }
    }
  }
  function coffee(x,z,a){
    frame(x,z,a)
    solid(0,0,1.28,.623)
    box(walnut,0,.464,0,1.254,.88,.591)
    box(beige,0,.916,0,1.288,.058,.624)
    for(const s of [-1,1]){
      box(oak,s*.31,.472,.307,.602,.778,.032)
      box(silver,s*.076,.628,.331,.034,.146,.028)
    }
    box(ink,-.336,1.21,-.112,.341,.515,.204)
    box(steel,-.336,1.458,.033,.367,.149,.483)
    box(ink,-.336,.973,.053,.347,.052,.421)
    obj(pipe,edge,-.336,1.143,.115,.204,.281,.204)
    obj(pipe,rubber,-.336,1.282,.115,.213,.04,.213)
    box(ink,-.209,1.167,.116,.058,.176,.052)
    mug(.043,.945,.157)
    mug(.267,.945,.101)
    mug(.451,.945,-.107)
  }

  // Place islands between a perimeter walk and the two through aisles.
  // The north doors of objective rooms have a wider approach for two players.
  for(const room of rooms){
    area(room)
    const {x,z,w,d,layout}=room
    const gap=room.station?1.62:.91,span=w/2-1.63-gap,depth=d/2-1.63-.85
    const mirror=pick([-1,1]),reverse=pick([-1,1])
    const style=pick([teal,0x705048,0x414461,pine])
    const design={
      desks:['cube','cube','desk','cube'],
      lounge:['sofa','cafe','coffee','sofa'],
      files:['shelf','files','files','shelf'],
      meeting:['meet','meet','meet','meet'],
      print:['copy','shelf','sort','copy'],
      servers:['rack','rack','desk','rack'],
      executive:['desk','files','sofa','plant'],
      training:['class','class','class','class']
    }[layout]||['desk','files','copy','plant']
    const col=gap+span/2,row=.85+depth/2
    for(let i=0;i<4;i++){
      const sx=i%2?mirror:-mirror,sz=i<2?reverse:-reverse
      const px=x+sx*col,pz=z+sz*row
      const side=layout==='training'?reverse:sz,a=side<0?0:PI
      const item=design[i],width=Math.min(span,2.31)
      if(span<.51||depth<.51)continue
      if(item==='rack'&&depth>=.96&&span>.68){
        rack(px,pz,a,Math.min(3,Math.floor(span/.68)))
      }else if(item==='shelf'&&span>.58){
        archive(px,pz,a,Math.min(5,Math.floor((span-.09)/.49)))
      }else if(item==='files'&&span>.52&&depth>.62){
        files(px,pz,a,Math.min(5,Math.floor(span/.52)))
      }else if((item==='desk'||item==='cube')&&span>=1.69&&depth>=1.58){
        desk(px,pz+side*.347,a,item==='cube')
        chair(px+rand(-.172,.172),pz-side*.465,a+rand(-.45,.45),style)
      }else if(item==='sofa'&&span>=1.91&&depth>=1.49){
        couch(px,pz+side*.32,a)
        table(px,pz-side*.48,1.293,.46,.416)
        papers(-.246,.416,0,2)
        mug(.316,.416,.016)
      }else if(item==='coffee'&&span>1.3&&depth>.63){
        coffee(px,pz,a)
      }else if(item==='copy'&&span>1.11&&depth>.7){
        copier(px,pz,a)
      }else if(item!=='plant'&&span>=1.18&&depth>=1.36){
        const deskZ=pz-side*.312
        table(px,deskZ,width,.674)
        const seats=width>1.57?2:1
        for(let j=0;j<seats;j++){
          const u=(j-(seats-1)*.5)*width/seats
          frame(px+u,deskZ,a+PI)
          papers(-.11,.761,0,item==='sort'?9:2)
          if(item==='meet'&&j===0)phone(.227,.761,.023)
          else mug(.204,.761,-.033)
          chair(px+u,pz+side*.394,a+PI+rand(-.25,.25),style)
        }
      }else plant(px,pz,rand(.84,1.41))
    }
    frame(x,z)
    if(rand()<.65){
      const count=Math.floor(rand(2,8))
      for(let i=0;i<count;i++)
        print(i===2?2:0,mirror*rand(.25,col),.006+i*.001,rand(-.78,.78),.216,.28,-quarter,rand(-PI,PI))
    }
  }

  const surface=new T.MeshLambertMaterial()
  const color=new T.Color()
  const map=new T.CanvasTexture(sheet)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=2
  const printed=new T.MeshLambertMaterial({map})
  for(const area of sectors){
    const {node,groups,decals}=area
    for(const {shape,cast,items} of groups.values()){
      const mesh=new T.InstancedMesh(shape,surface,items.length)
      for(let i=0;i<items.length;i++){
        mesh.setMatrixAt(i,items[i][0])
        mesh.setColorAt(i,color.setHex(items[i][1]))
      }
      mesh.castShadow=cast
      mesh.receiveShadow=true
      mesh.computeBoundingSphere()
      mesh.matrixAutoUpdate=false
      node.add(mesh)
    }
    if(decals.idx.length){
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(decals.pos,3))
      geo.setAttribute('uv',new T.Float32BufferAttribute(decals.uv,2))
      geo.setIndex(decals.idx)
      geo.computeVertexNormals()
      const pages=new T.Mesh(geo,printed)
      pages.receiveShadow=true
      pages.matrixAutoUpdate=false
      node.add(pages)
    }
    area.groups=area.decals=null
  }
  // Hide whole departments before both the main pass and flashlight shadows.
  function update(){
    if(!camera)return
    const {x,z}=camera.position
    for(const area of sectors)area.node.visible=(x-area.x)**2+(z-area.z)**2<=area.limit
  }
  update()
  return {boxes,update}
}
