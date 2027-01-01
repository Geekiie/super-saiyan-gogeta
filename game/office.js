// Floor 9. The same partition schedule defines the visible architecture,
// pedestrian collisions and the occlusion tests used by the creature.
export function createOffice(T,scene,walls=[]) {
  const boxes=[], surfaces=[], batches=new Map(), {PI}=Math
  const camera=scene.children.find(child=>child.isPerspectiveCamera), localMeshes=[]
  const cube=new T.BoxGeometry(), tmp=new T.Object3D()
  let seed=75304
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const put=(mat,x,y,z,w,h,d,color=0xffffff,rotation=0,shadow=false,tilt=0)=>{
    // Batch the many slats, door fittings and ceiling details in 12 m sections.
    // Keep the room shell continuous for long sight lines and flashlight shadows.
    const local=mat===plain||mat===metal
    const key=mat.uuid+shadow+(local?Math.floor(x/12)+','+Math.floor(z/12):'')
    if(!batches.has(key))batches.set(key,{mat,shadow,local,items:[]})
    tmp.position.set(x,y,z)
    tmp.scale.set(w,h,d)
    tmp.rotation.set(tilt,rotation,0,'YXZ')
    tmp.updateMatrix()
    batches.get(key).items.push([tmp.matrix.clone(),color])
  }
  function texture(w,h,paint,u=1,v=1) {
    const c=document.createElement('canvas')
    c.width=w;c.height=h
    paint(c.getContext('2d'),w,h)
    const map=new T.CanvasTexture(c)
    map.colorSpace=T.SRGBColorSpace
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.repeat.set(u,v)
    map.anisotropy=2
    return map
  }
  function grain(c,w,h,amount) {
    const data=c.getImageData(0,0,w,h)
    for(let i=0;i<data.data.length;i+=4) {
      const n=(rand()+rand()-1)*amount
      for(let k=0;k<3;k++)data.data[i+k]+=n
    }
    c.putImageData(data,0,0)
  }
  const plain=new T.MeshLambertMaterial()
  const metal=new T.MeshPhongMaterial({specular:0x6a6861,shininess:33})
  const dark=0x26302e, trim=0x4f514d, brass=0xb69b65, frame=0x45362d
  const windowGlass=new T.MeshPhongMaterial({color:0x75908b,transparent:true,opacity:.195,depthWrite:false,specular:0xc9f5fe,shininess:88})
  const carpet=texture(512,512,(c,w,h)=>{
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      c.save()
      c.translate(128*i+64,128*j+64)
      if((i+j)%2)c.rotate(PI*.5)
      c.fillStyle=['#465258','#434e52','#3e5056','#465657'][i^j]
      c.fillRect(-64,-64,128,128)
      for(let k=-64;k<64;k+=2){
        c.fillStyle=k%16===0?'#1b272da0':rand()>.6?'#71685455':'#26283833'
        c.fillRect(k,-64,rand()+1,128)
      }
      for(let k=0;k<400;k++){
        c.fillStyle=rand()<.65?'#222f3338':'#96856940'
        c.fillRect(128*rand()-64,120*rand()-64,1,rand()*8)
      }
      c.strokeStyle='#0e17183d';c.strokeRect(-64,-64,128,128)
      c.restore()
    }
    grain(c,w,h,40)
  })
  const ceiling=texture(512,512,(c,w,h)=>{
    c.fillStyle='#b9b8aa'; c.fillRect(0,0,w,h)
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      c.fillStyle='#68655f';c.fillRect(i*128+2,j*128+2,125,125)
      c.fillStyle=rand()<.23?'#b7b3a0':'#c8c6b8'
      c.fillRect(i*128+3,j*128+3,122,122)
      if(rand()<.12){
        c.fillStyle='#7c623a29'
        for(let n=0;n<8;n++){
          c.beginPath()
          c.arc(i*128+36+rand()*24,j*128+91+rand()*4,rand()*26,0,2*PI)
          c.fill()
        }
      }
    }
    c.fillStyle='#24242277'
    for(let n=0;n<10700;n++)c.fillRect(rand()*w,rand()*h,1,rand()*2.7)
    grain(c,w,h,19)
  })
  const wallpaper=texture(256,512,(c,w,h)=>{
    c.fillStyle='#dad5c1';c.fillRect(0,0,w,h)
    for(let i=0;i<w;i+=3){
      c.fillStyle=rand()>.55?'#73695118':'#ffffff1f'
      c.fillRect(i,0,1,h)
    }
    const g=c.createLinearGradient(0,0,0,h)
    g.addColorStop(0,'#32291848');g.addColorStop(.12,'#32291800')
    g.addColorStop(.76,'#32291800');g.addColorStop(1,'#3229186c')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    for(let i=0;i<220;i++){
      c.fillStyle='#53463220'; c.fillRect(rand()*w,h-90*rand(),rand()*6,.7)
    }
    grain(c,w,h,16)
  },3,1)
  const plaster=new T.MeshLambertMaterial({map:wallpaper})
  const veneer=new T.MeshPhongMaterial({map:texture(256,512,(c,w,h)=>{
    c.fillStyle='#926648';c.fillRect(0,0,w,h)
    for(let i=0;i<970;i++){
      c.fillStyle=rand()>.5?'#36291e26':'#e4bd9228'
      c.fillRect(rand()*w,rand()*h,rand()*2.3,rand()*360)
    }
    grain(c,w,h,11)
  }),specular:0x333027,shininess:18})
  const concrete=texture(512,512,(c,w,h)=>{
    c.fillStyle='#787975';c.fillRect(0,0,w,h)
    for(let i=0;i<350;i++){
      c.fillStyle=rand()<.45?'#00000005':'#e0ddc206'
      c.beginPath();c.arc(w*rand(),h*rand(),rand()*64,0,2*PI);c.fill()
    }
    c.strokeStyle='#3e4442';c.lineWidth=3;c.strokeRect(0,0,w,h)
    c.fillStyle='#353734'
    for(let i=0;i<900;i++)c.fillRect(rand()*w,rand()*h,rand()*1.8,rand()*3)
    grain(c,w,h,26)
  })
  // World-aligned UVs keep tiles continuous across changes in ceiling height.
  function slab(map,y,up,x0,x1,z0,z1,tile=2.44) {
    const geo=new T.PlaneGeometry(x1-x0,z1-z0), uv=geo.attributes.uv
    for(let i=0;i<uv.count;i++){
      uv.setXY(i,(x0+uv.getX(i)*(x1-x0))/tile,(up?-z1:z0)/tile+uv.getY(i)*(z1-z0)/tile)
    }
    const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({map}))
    mesh.position.set((x0+x1)/2,y,(z0+z1)/2)
    mesh.rotation.x=up?-PI/2:PI/2
    mesh.receiveShadow=true
    scene.add(mesh)
  }
  slab(carpet,0,true,-12,36,-24,24)
  slab(carpet,0,true,-36,-12,-1.5,24)
  slab(concrete,0,true,-36,-12,-24,-1.5,3)
  slab(ceiling,3.15,false,-36,-12,-1.5,24)
  slab(ceiling,3.15,false,-12,12,-24,24)
  slab(ceiling,3.15,false,12,36,-12,24)
  slab(concrete,8.8,false,-36,-12,-24,-1.5,3)
  slab(ceiling,6.3,false,12,36,-24,-12)
  // Dark recessed troffers, prismatic diffusers and air returns.
  const bulb=new T.MeshLambertMaterial({emissive:0xb1e7d5,emissiveIntensity:.008})
  bulb.name='tube'
  for(let i=-11;i<=11;i++)for(let j=-7;j<=7;j++){
    const x=i*3.05,z=j*3.05+.305
    if((x-.61<-12&&z-.31<-1.5)||(x+.61>12&&z-.31<-12))continue
    if((i===-2&&j===1)||(i===1&&j===-3)||(!i&&j===-1)||((Math.abs(i)>3||Math.abs(j)>3)&&(i+4*j)%13===0)){
      put(plain,x,3.12,z,.6,.036,.6,dark)
      for(let n=-7;n<=7;n++)put(plain,x,3.082,z+n*.037,.574,.015,.02,0x999992,0,false,.35)
    } else {
      put(plain,x,3.13,z,1.21,.035,.603,trim)
      put(rand()<.15?bulb:plain,x,3.108,z,1.16,.018,.55,0x938f87)
      for(const side of [-1,1])put(plain,x,3.093,z+side*.129,1.11,.015,.155,0xd1d0c2)
      for(let n=-5;n<=5;n++)put(plain,x+n*.103,3.078,z,.009,.028,.566,0x696d65)
    }
  }
  const cityMap=texture(1024,512,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    g.addColorStop(0,'#151826');g.addColorStop(.65,'#3b5261');g.addColorStop(1,'#414457')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    for(let row=0;row<3;row++)for(let i=0;i<20;i++){
      const x=i*52-10+rand()*14,y=40+row*102+rand()*230,width=38+rand()*35
      c.fillStyle=['#232f39','#162530','#0c141e'][row]; c.fillRect(x,y,width,h-y)
      c.fillRect(x+width*.3,y-6,width*.3,6)
      if(rand()<.17){c.fillStyle='#c53031';c.fillRect(x+width*.5,y-8,2,2)}
      for(let a=3;a<width-5;a+=7)for(let b=y+4;b<h;b+=10){
        c.fillStyle=rand()<.22?(rand()<.65?'#957959':'#7190a4'):'#192734'
        c.fillRect(x+a,b,4,5)
      }
    }
    grain(c,w,h,5)
  })
  const city=new T.MeshBasicMaterial({map:cityMap,color:0x525c68,fog:false})
  const rainMap=texture(256,512,(c,w,h)=>{
    for(let i=0;i<280;i++){
      c.fillStyle=rand()<.5?'#abcfff24':'#b1d8ed16'
      c.fillRect(Math.floor(rand()*w),rand()*h,1,2+rand()*58)
    }
  },2,1)
  const rain=new T.MeshBasicMaterial({map:rainMap,color:0x263e50,transparent:true,depthWrite:false})
  // Local length axes follow world X on horizontal walls and Z on vertical ones.
  function span(vertical,wall,a,b) {
    const x=vertical?wall:(a+b)*.5,z=vertical?(a+b)*.5:wall
    const rot=vertical?-PI/2:0
    const w=b-a
    function part(mat,col,u,y,f,l,h,d,tilt=0) {
      const px=vertical?x-f:x+u,pz=vertical?z+u:z+f
      const structural=mat===plaster||mat===veneer
      put(mat,px,y,pz,l,h,d,col,rot,structural,tilt)
      // Use the rendered component dimensions, including the real depth of
      // glass, lintels and open leaves. Decorative slats aren't footholds.
      if(structural || mat===windowGlass || (mat===city && f===0) ||
        (mat===metal && (h>.5 || (l>1 && h>.04)))) {
        surfaces.push({x:px,z:pz,w:vertical?d:l,d:vertical?l:d,bottom:y-h/2,top:y+h/2})
      }
    }
    function solid(){boxes.push({x,z,w:vertical?.16:w,d:vertical?w:.16})}
    return {part,solid,w}
  }
  function windowBay(vertical,wall,a,b,inside) {
    const {part,solid,w}=span(vertical,wall,a,b)
    solid()
    part(plaster,0xcbcbc5,0,.41,0,w,.82,.16)
    part(plaster,0xe6e0ca,0,2.934,0,w,.435,.16)
    part(plain,dark,0,.067,0,w,.134,.19)
    part(metal,trim,0,.824,inside*.07,w,.052,.34)
    part(city,0xffffff,0,1.78,-inside*.09,w,1.93,.02)
    part(rain,0xffffff,0,1.78,-inside*.06,w,1.93,.012)
    part(windowGlass,0xffffff,0,1.78,-inside*.025,w,1.93,.013)
    for(let j=0;j<=3;j++){
      const u=w*(j/3-.5)
      part(metal,dark,u,1.78,.01*inside,.059,1.895,.125)
      if(j===3)continue
      const count=rand()<.5?6+Math.floor(rand()*11):27
      const offset=u+w/6
      part(plain,trim,offset,2.693,.105*inside,w/3,.071,.098)
      for(let n=0;n<count;n++)part(plain,0xaaa79a,offset,2.61-.061*n,.113*inside,w/3-.017,.012,.076,inside*.65)
      for(const s of [-1,1])part(plain,trim,offset+s*w*.124,2.65-.0305*count,.12*inside,.007,count*.061,.008)
    }
  }
  // Upper walls sit on the ground-floor partitions, including above the doors.
  // The warehouse has high strip windows and a solid concrete lower perimeter.
  function upperWalls(x0,x1,z1,roof,warehouse){
    const tint=warehouse?0x8c8e88:0xe3d7bc
    for(const [v,fixed,a,b,inside,exterior] of [
      [true,x0,-24,z1,-1,warehouse],[true,x1,-24,z1,1,!warehouse],
      [false,-24,x0,x1,1,true],[false,z1,x0,x1,-1,false]
    ]){
      const {part,solid,w}=span(v,fixed,a,b)
      const low=warehouse&&exterior?0:3.15
      if(!low)solid()
      const top=exterior?roof-2.25:roof
      part(plaster,tint,0,(top+low)/2,0,w,top-low,.16)
      part(metal,trim,0,3.18,inside*.09,w,.13,.11)
      if(!exterior)continue
      part(plaster,tint,0,roof-.25,0,w,.5,.16)
      const n=Math.ceil(w/6)
      for(let i=0;i<n;i++){
        const u=w*((i+.5)/n-.5)
        part(city,0xa0aecc,u,roof-1.375,0,w/n,1.75,.024)
        part(rain,0xffffff,u,roof-1.375,inside*.025,w/n,1.75,.01)
      }
      for(let i=0;i<=n*4;i++)part(metal,dark,w*(i/(n*4)-.5),roof-1.375,inside*.05,.067,1.75,.17)
      for(const y of [roof-.5,roof-2.25])part(metal,trim,0,y,inside*.05,w,.09,.22)
    }
  }
  upperWalls(-36,-12,-1.5,8.8,true)
  upperWalls(12,36,-12,6.3,false)
  for(let i=0;i<5;i++)windowBay(true,-36,-1.5+i*5.1,-1.5+(i+1)*5.1,-1)
  for(let i=-24;i<24;i+=6)windowBay(true,36,i,i+6,1)
  for(let i=-12;i<36;i+=6)windowBay(false,-24,i,i+6,1)
  for(let i=-36;i<36;i+=6)windowBay(false,24,i,i+6,-1)
  // Steel I-joists and purlins above the loading aisles.
  for(let i=0;i<=5;i++){
    const z=-23.78+i*4.41
    put(metal,-24,8.39,z,24,.7,.08,0x565955)
    for(const y of [8.04,8.74])put(metal,-24,y,z,24,.07,.32,0x474f50)
  }
  for(let x=-35.25;x<-12;x+=1.5)put(metal,x,8.725,-12.75,.11,.145,22.5,trim)
  // Deep stone coffers around a smoked glass roof in the atrium.
  const skylight=new T.MeshPhongMaterial({color:0x293647,emissive:0x081120,specular:0x91aabd,shininess:70})
  put(skylight,24,6.26,-18,18,.064,7.5)
  for(const z of [-21.75,-14.25]){
    put(plain,24,6.055,z,24,.48,.31,0xc2baa5)
    put(metal,24,5.81,z,24,.035,.345,brass)
  }
  for(let x=15;x<=33;x+=1.5){
    put(metal,x,6.133,-18,.069,.195,7.5,dark)
    if(x%3===0)put(plain,x,6.055,-18,.19,.455,12,0xc2baa5)
  }
  for(let z=-20.25;z<-14.25;z+=1.5)put(metal,24,6.15,z,18,.128,.065,dark)
  // A single directory atlas keeps the room names and their reverses cheap.
  const legends=[]
  function sign(v,w,u,y,side,label,width=1.84,height=.29,offset=.12) {
    const a=v?w-side*offset:u,b=v?u:w+side*offset
    const angle=(v?-PI/2:0)+(side===1?0:PI)
    legends.push({x:a,y,z:b,angle,label,width,height})
    put(plain,a-Math.sin(angle)*.017,y,b-Math.cos(angle)*.017,width+.044,height+.04,.028,dark,angle)
  }
  const plaqueWalls=[]
  function wall(v,w,a,b,window=false) {
    if(b-a<.005)return
    plaqueWalls.push({v,w,a,b})
    const {solid,part,w:len}=span(v,w,a,b)
    solid()
    const glass=window && len>1.25
    part(plaster,0xffffff,0,glass?.55:1.575,0,len,glass?1.1:3.15,.16)
    part(plain,dark,0,.063,0,len,.126,.19)
    part(veneer,0x9d8973,0,.954,0,len,.063,.19)
    part(plain,trim,0,3.09,0,len,.088,.165)
    if(glass){
      const n=Math.ceil(len/1.42)
      part(plaster,0xffffff,0,2.887,0,len,.526,.16)
      part(windowGlass,0xffffff,0,1.856,0,len,1.53,.024)
      for(let i=0;i<=n;i++)part(metal,dark,(i/n-.5)*(len-.05),1.85,0,.054,1.53,.11)
      for(const h of [1.1,2.61])part(metal,trim,0,h,0,len,.074,.16)
      for(const h of [1.32,1.395,1.43])part(plain,0x919d96,0,h,0,len,h===1.32?.083:.016,.029)
      for(let i=0;i<11;i++)part(plain,0x999d8b,0,2.54-i*.062,.053,len,.016,.073,.49)
    } else if(len>1.5) {
      for(let i=0;i<2;i++){
        const side=i?1:-1,offset=(rand()-.5)*(len-1)
        part(plain,0xbdbbb4,offset,.307,side*.088,.154,.09,.022)
        for(const s of [-1,1])part(plain,0x343330,offset+s*.027,.307,side*.102,.014,.046,.009)
      }
    }
  }
  function partition(v,w,a,b,doors,windowed=false){
    let lo=a
    for(let i=0;i<doors.length;i++) {
      const [mid,name,back]=doors[i]
      const next=doors[i+1]?.[0]??Infinity
      const half=Math.min(1.5,mid-lo,b-mid,(next-mid)/2)
      if(half<.2)continue
      wall(v,w,lo,mid-half,windowed)
      const {part}=span(v,w,mid-half,mid+half)
      part(plaster,0xffffff,0,2.792,0,half*2,.716,.16)
      part(veneer,frame,0,2.434,0,half*2,.097,.224)
      part(metal,0x8e908a,0,.006,0,half*2,.012,.212)
      for(const s of [-1,1]){
        part(veneer,0x98836d,s*(half-.044),1.215,0,.088,2.43,.221)
        part(metal,brass,s*(half-.08),1.21,.001,.017,2.421,.208)
        for(const y of [.23,1.13,2.11])part(metal,dark,s*(half-.098),y,0,.03,.13,.134)
      }
      const u=half-.119
      part(veneer,0xb5a293,u,1.165,0,.056,2.319,.61)
      part(metal,brass,u,1.013,.293,.104,.23,.078)
      part(metal,brass,u,1.051,.241,.19,.028,.154)
      part(plain,trim,u,.143,0,.063,.24,.571)
      const width=Math.min(1.84,2*half-.08)
      if(name)sign(v,w,mid,2.77,1,name,width)
      if(back)sign(v,w,mid,2.77,-1,back,width)
      lo=mid+half
    }
    wall(v,w,lo,b,windowed)
  }
  for(const args of walls)partition(...args)
  partition(false,-2.25,-12,-2.35,[[-4.9,'ACCOUNTING','MAIN HALL']],true)
  partition(false,-2.25,2.35,12,[[4.9,'OPEN OFFICE','MAIN HALL']],true)
  partition(false,2.25,-12,-2.35,[[-4.9,'MAIN HALL','BREAK ROOM']])
  partition(false,2.25,2.35,12,[[4.9,'MAIN HALL','CONFERENCE']],true)
  partition(true,-2.35,-12,-2.25,[[-6.5,'ELEVATORS','ACCOUNTING']])
  partition(true,2.35,-12,-2.25,[[-6.5,'OPEN OFFICE','ELEVATORS']],true)
  wall(true,-2.35,2.25,6)
  wall(true,2.35,2.25,6)
  partition(false,6,-12,-2.35,[[-9,'BREAK ROOM','IT SERVICES'],[-4,'BREAK ROOM','RECEPTION']])
  partition(false,6,2.35,12,[[8.1,'CONFERENCE','SECURITY']])
  partition(true,-5,6,12,[[9,'RECEPTION','IT SERVICES']])
  partition(true,5,6,12,[[9,'SECURITY','RECEPTION']])
  wall(true,-7,-12,-6,true)
  partition(false,-6,-12,-7,[[-9.5,'MANAGER','ACCOUNTING']],true)
  for(const z of [-9.6,3.3]){
    for(const s of [-1,1])put(metal,.86*s,2.96,z,.019,.38,.019,trim)
    sign(false,z,0,2.688,1,z<0?'EXIT   /   ELEVATOR':'↑   ELEVATOR',2.22,.365,.035)
    sign(false,z,0,2.688,-1,'RECEPTION',2.22,.365,.035)
  }
  // The arrow is relative to the reader facing the plaque. On the opposite
  // side of a corridor the same destination points the other way.
  function plaque(vertical,wall,along,side,rows,width=1.92) {
    // Fit every plaque to one continuous wall span, clear of nearby jambs.
    const support=plaqueWalls.find(({v,w,a,b})=>v===vertical && w===wall && along>=a && along<=b)
    if(!support)return
    width=Math.min(width,support.b-support.a-.2)
    if(width<.5)return
    along=Math.max(support.a+.1+width/2,Math.min(support.b-.1-width/2,along))
    rows.forEach((row,i)=>sign(vertical,wall,along,1.66+(rows.length-1-2*i)*.16,
      side,row,width,.30,.164))
  }
  const north=(z,x,...rows)=>plaque(false,z,x,1,rows)
  const south=(z,x,...rows)=>plaque(false,z,x,-1,rows)
  const east=(x,z,...rows)=>plaque(true,x,z,1,rows)
  const west=(x,z,...rows)=>plaque(true,x,z,-1,rows)
  // From Reception, either the main corridor or the south gallery leads to Sales.
  east(5,7,'SECURITY  →','←  TIME CLOCK')
  sign(false,6,3.65,2.52,1,'SECURITY  →',1.85,.31)
  east(2.35,3.65,'←  ELEVATOR','←  SALES','SECURITY  →')
  west(-2.35,3.65,'ELEVATOR  →','SERVER ROOM  →','←  RECEPTION')
  south(12,2.6,'←  SECURITY','IT SERVICES  →')
  south(12,10.93,'←  SALES','SERVER ROOM  →')
  plaque(false,6,5.8,1,['←  RECEPTION','←  MAIN HALL'],1.34)
  north(2.25,7.65,'←  MAIN HALL','←  SALES')
  // Crosshalls, including the two routes back from the east wing.
  for(const x of [-8,8,14.1,20.15,27.8]) {
    north(-2.25,x,'←  SERVER ROOM','SALES  →',x>0?'←  ELEVATOR':'ELEVATOR  →')
    south(2.25,x,'←  SALES','SERVER ROOM  →',x>0?'ELEVATOR  →':'←  ELEVATOR')
  }
  north(-1.5,-14.45,'←  WAREHOUSE','←  SERVER ROOM','ELEVATOR  →')
  north(-1.5,-24,'←  WAREHOUSE','DIRECTOR  →')
  south(2.25,-20.13,'←  ELEVATOR','SERVER ROOM  →')
  west(26.35,4.15,'SALES  →','←  SOUTH HALL')
  east(21.65,4.15,'←  SALES','SERVER ROOM  →')
  east(21.65,-3.46,'←  ATRIUM','MAIN HALL  →')
  west(26.35,-3.46,'SALES  →','←  SERVER ROOM')
  east(-21.65,3.84,'←  WAREHOUSE','SERVER ROOM  →')
  west(-26.35,3.84,'←  SERVER ROOM','DIRECTOR  →')
  for(const x of [-21,-13,-3,3,13,21,27]) {
    south(16.5,x,'←  SALES','SERVER ROOM  →')
    north(12,x,'←  SERVER ROOM','SALES  →',x>9?'←  SECURITY':'SECURITY  →')
  }
  // West service route to the director and the centre elevator.
  north(12,-28,'WAREHOUSE  →','DIRECTOR  →')
  south(16.5,-29,'←  WAREHOUSE','←  DIRECTOR')
  east(-21.65,9.36,'←  DIRECTOR','←  WAREHOUSE')
  south(-1.5,-20.8,'←  DIRECTOR','←  NORTH HALL')
  east(-12,-10.6,'←  DIRECTOR','←  NORTH HALL')
  east(-12,-17.6,'NORTH HALL  →','DIRECTOR  →')
  north(-16.5,-10,'DIRECTOR  →','BOARDROOM  →')
  north(-16.5,0,'←  DIRECTOR','ATRIUM  →')
  north(-16.5,9.5,'←  DIRECTOR','ATRIUM  →')
  south(-12,-6,'ELEVATOR  →','MANAGER  →')
  south(-12,5.5,'←  ELEVATOR','←  OPEN OFFICE')
  south(-6,-7.98,'←  ELEVATOR')
  east(-2.35,-4.02,'←  ELEVATOR','MAIN HALL  →')
  west(2.35,-4.02,'ELEVATOR  →','←  MAIN HALL')
  north(-12,7,'←  ELEVATOR','NORTH HALL  →')
  south(-12,20.43,'←  SALES','DIRECTOR  →')
  south(-12,30.2,'←  SALES','DIRECTOR  →')
  south(-2.25,27.88,'←  MAIN HALL','SERVER ROOM  →')
  west(26.35,-9.51,'←  MAIN HALL','←  SERVER ROOM')
  north(16.5,-33.4,'SOUTH HALL  →','DIRECTOR  →')
  south(-16.5,-2.95,'NORTH HALL  →','ELEVATOR  →')
  const cols=Math.ceil(Math.sqrt(legends.length*96/512))
  const atlasWidth=cols*512, atlasHeight=Math.ceil(legends.length/cols)*96
  const scale=Math.min(1,4096/Math.max(atlasWidth,atlasHeight))
  const signs=texture(Math.ceil(atlasWidth*scale),Math.ceil(atlasHeight*scale),(c,w,h)=>{
    c.scale(w/atlasWidth,h/atlasHeight)
    legends.forEach(({label},i)=>{
      const x=i%cols*512,y=Math.floor(i/cols)*96
      c.fillStyle='#152c31';c.fillRect(x,y,512,96)
      c.strokeStyle='#b2b49d';c.lineWidth=2;c.strokeRect(x+6,y+6,500,84)
      c.fillStyle='#d4bd7f';c.fillRect(x+18,y+19,6,57)
      c.font='bold 56px Arial'; c.textAlign='center'
      c.fillStyle='#f4efda';c.fillText(label,x+260,y+67,435)
    })
  })
  const signGeo=new T.BufferGeometry(),positions=[],uv=[]
  legends.forEach(({x,y,z,angle,width,height},i)=>{
    const co=Math.cos(angle),si=Math.sin(angle)
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
      positions.push(x+(a-.5)*width*co,y+(b-.5)*height,z-(a-.5)*width*si)
      uv.push((i%cols*512+2+508*a)/atlasWidth,1-(Math.floor(i/cols)*96+94-92*b)/atlasHeight)
    }
  })
  signGeo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  signGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  signGeo.computeVertexNormals()
  const directory=new T.Mesh(signGeo,new T.MeshLambertMaterial({map:signs,emissiveMap:signs,emissive:0xf2fff0,emissiveIntensity:.008}))
  scene.add(directory)
  const exit=new T.MeshLambertMaterial({color:0x4e0803,emissive:0xb41712,emissiveIntensity:.09})
  for(const x of [-1.48,1.48])put(exit,x,2.42,-11.856,.055,.096,.148)
  for(const {mat,shadow,local,items} of batches.values()){
    const mesh=new T.InstancedMesh(cube,mat,items.length),tint=new T.Color()
    items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,tint.setHex(c))})
    mesh.castShadow=shadow
    mesh.receiveShadow=!mat.transparent
    mesh.matrixAutoUpdate=false
    mesh.computeBoundingSphere()
    if(local)localMeshes.push(mesh)
    scene.add(mesh)
  }
  batches.clear()
  return {boxes,surfaces,update(dt,t,stage) {
    if(camera)for(const mesh of localMeshes){
      const {center,radius}=mesh.boundingSphere
      mesh.visible=center.distanceToSquared(camera.position)<(radius+20)**2
    }
    rainMap.offset.y=(t*.86)%1
    exit.emissiveIntensity=stage>=5?.17:.059+.025*Math.sin(3.25*t)
  }}
}
