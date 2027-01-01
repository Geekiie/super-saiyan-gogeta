// A page grows from the keeper's own footsteps. Paper coordinates are
// integer pixels, four to a metre. The saved survey never includes names,
// quest flags, objectives, or positions obtained over the network.
const {abs,round,floor,min,max,hypot}=Math
const districts={
  dunlin:{name:'Dunlin',x:-37,z:-27,w:94,h:51,road:'Lower town'},
  alder:{name:'Alder Run',x:-40,z:-38,w:80,h:73,road:'Kiln road'}
}
const indoor={mill:'mill',tavern:'tavern',resonator:'wick'}
const scale=4
const known=(o,k)=>Object.hasOwn(o,k)
const clamp=(v,l,h)=>min(h,max(l,v))
const metres=({w,h})=>w*h
const bits64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
function encode(points) {
  let result=''
  for (const packed of points) result+=bits64[packed]
  // Most new maps have an untouched southern margin.
  return result.replace(/A+$/,'')
}
function decode(count,code) {
  const points=new Uint8Array(Math.ceil(count/6))
  if(typeof code==='string' && code.length<=points.length && !/[^A-Za-z0-9_-]/.test(code)){
    for(let i=0;i<code.length;i++) points[i]=bits64.indexOf(code[i])
    if(count%6) points[points.length-1]&=(1<<(count%6))-1
  }
  return points
}
const aliases={eda:'Kiln yard'}
const sheets=Object.keys(districts)
export function createSurvey(terrains,{saved,onSave}={}) {
  const pages={}
  let keeper,previous
  for(const zone of sheets) {
    const page=districts[zone]
    const n=metres(page)
    const points=decode(n,saved?.version===1?saved[zone]:null)
    pages[zone]={...page,zone,points,seen:points.some(Boolean),code:encode(points)}
  }
  function snapshot() {
    const result={version:1}
    for(const zone of sheets) if(pages[zone].seen) result[zone]=pages[zone].code
    return result
  }
  function visit(zone,x,z) {
    if(!Number.isFinite(x)||!Number.isFinite(z)) return false
    const room=known(indoor,zone)?zone:null
    if(room) {
      const door=terrains.dunlin.landmarks.find(point=>point.id===indoor[room])
      if(!door) return false
      zone='dunlin'
      x=door.x
      z=door.z
    }
    if(!known(pages,zone))return false
    const page=pages[zone],u=round(x)-page.x,v=round(z)-page.z
    if(u<0 || u>=page.w || v<0 || v>=page.h) return false
    const index=v*page.w+u
    if(keeper?.zone===zone && keeper.room===room && previous===index) {
      keeper.x=x;keeper.z=z
      return false
    }
    previous=index
    keeper={zone,room,x,z}
    const key=floor(index/6),mask=1<<(index%6)
    if(page.points[key]&mask)return false
    page.points[key]|=mask
    page.seen=true
    page.code=page.code.slice(0,key).padEnd(key,'A')+bits64[page.points[key]]+page.code.slice(key+1)
    onSave?.(snapshot())
    return true
  }
  function read(zone) {
    if(!known(pages,zone) || !pages[zone].seen)return null
    const page=pages[zone]
    const width=page.w*scale,height=page.h*scale
    let x0=width,y0=height,x1=0,y1=0
    const strokes=[]
    const X=x=>round((x-page.x)*scale),Y=z=>round((z-page.z)*scale)
    for(let i=0;i<metres(page);i++) if(page.points[floor(i/6)] & (1<<(i%6))) {
      const x=(i%page.w)*scale,y=floor(i/page.w)*scale
      strokes.push({x,y})
      x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y)
    }
    const landmarks=terrains[zone].landmarks.map(({id,name,x,z})=>({
      id,name:aliases[id]??name,x:X(x),y:Y(z)
    })).filter(mark=>strokes.some(p=>dist2(p.x-mark.x,p.y-mark.y)<=36*36))
    const here=keeper?.zone===zone?{room:keeper.room,x:X(keeper.x),y:Y(keeper.z)}:null
    return {zone,width,height,x0,x1,y0,y1,strokes,landmarks,here,X,Y}
  }
  return {visit,snapshot,read,get current(){return keeper?.zone},
    get visited(){return sheets.filter(zone=>pages[zone].seen)}}
}
const dist2=(x,y)=>x*x+y*y

// Cel ink ramps. The three roof colors identify tile, green copper and
// thatch. Shadow is reserved for overhanging eaves and cut banks.
const ink={
  i:'362d39',a:'614344',b:'865544',c:'af7151',d:'e0a75d',e:'ffd88a',f:'fff0bc',
  r:'9a392b',s:'bc4e34',t:'e7753c',u:'fa9e52',w:'fcd987',
  h:'213e43',j:'245755',k:'32786a',l:'5a9980',m:'a3c18d',n:'d4dc92',
  A:'46553f',B:'607344',C:'8a9646',D:'b4b653',E:'dbce68',F:'f6df80',
  o:'8c7456',p:'aa8d64',q:'c7a875',v:'ddb778',x:'ebc983',y:'efd59b',z:'ffe6aa',
  H:'396376',J:'467e88',K:'58979d',L:'70b4ab',M:'9bcfc0',N:'d5e7c9',
  V:'997051',W:'c6905f',X:'ecbb74',Y:'f8d298',Z:'fff1cf'
}
const palette=Object.values(ink).map(value=>parseInt(value,16))
const color=Object.fromEntries(Object.keys(ink).map((name,index)=>[name,index]))
function raster(w,h) {
  const art=new Uint8Array(w*h)
  function span(x,y,len,index) {
    x=round(x);y=round(y)
    if(y<0||y>=h||x>=w||x+len<1)return
    art.fill(color[index],y*w+max(x,0),y*w+min(w,x+len))
  }
  function rect(x,y,width,height,index) {
    for(let j=0;j<height;j++)span(x,y+j,width,index)
  }
  function stroke(x,y,u,v,index,r=0) {
    const steps=max(1,abs(u-x),abs(v-y))
    for(let i=0;i<=steps;i++) {
      const xx=round(x+(u-x)*i/steps),yy=round(y+(v-y)*i/steps)
      if(!r) span(xx,yy,1,index)
      else for(let j=-r;j<=r;j++){
        const len=round(Math.sqrt(r*r-j*j))
        span(xx-len,yy+j,2*len+1,index)
      }
    }
  }
  function stamp(x,y,rows,ramp={},flip=false) {
    const width=max(...rows.map(row=>row.length))
    const left=round(x-width/2),top=round(y-rows.length+1)
    for(let v=0;v<rows.length;v++) {
      const row=rows[v]
      for(let u=0;u<row.length;u++)if(row[u]!=='.'){
        const key=row[u]
        span(left+(flip?width-1-u:u),top+v,1,ramp[key]??key)
      }
    }
  }
  return {w,h,art,span,rect,stroke,stamp}
}

// Drawn from the front, with the north wall folded down behind the eaves.
// All stamps are registered on their bottom middle pixel.
const cottage=[
  '.........aa',
  '....aaaaayb',
  '...cuuttaysb',
  '..cuttsstttsa',
  '..ctttsuuussa',
  '.btsstttstssra',
  'arrrrrrrrrrrrra',
  '.accddccccccba',
  '.azzzzxzazzxqa',
  '.azHHzxzabzxqa',
  '.azjjxaxaiixqa',
  '.aqqqqaaaaqqba',
  '.baaaaaaaaaab']
const tower=[
  '......a',
  '......astts',
  '......arss',
  '......a',
  '.....hnh',
  '....hmkkh',
  '....jlkjh',
  '...hmlkjjh',
  '...jllkkhh',
  '..hmmlkjjjh',
  '..jlklkjkjh',
  '.hkkkkkjjjhh',
  '.hhhhhhhhhhh',
  '..azfefzxqba',
  '..azhjhjhppa',
  '..azhhhhhopa',
  '.afeezzzzzqqa',
  '..abxccddoba',
  '..azffxyzqoa',
  '..azfeaxzqoa',
  '..azffaxzqoa',
  '..azyzzzxpba',
  '.abxxqxqqppaa',
  '.azzyzeexxopa',
  '.azfzhhjjxqpa',
  '.azzyhhiixqpa',
  '.afffhhiipppa',
  '.aaaaaaaaaaaa']
const mill=[
  '....aa.........aa',
  '....za.........zb',
  '....xaaaaaaaabbxb',
  '...budtttssssttsba',
  '..buttsutttttttssra',
  '..bustttttssttssssra',
  '.attttsutttsutsssrra',
  'assssssssssssssrrrraa',
  'aaaaaaaaaaaaaaaaaaaaa',
  '.aceeeeeedecdcdddbba',
  '.azfyyxfyyxzyyaxppba',
  '.azyijxyijxyijaxppba',
  '.azfhhxfhhxzhhaxppba',
  '.abdddddddddddddbcba',
  '.ayfzyxzfzzzyzaxopba',
  '.ayhhzxaabbaxiaxppba',
  '.azyaxxiaiiiihaxppba',
  '.azyaxhiaiiiihaxopba',
  '.aaaaaaaaaaaaaaaaaaa']
const wheel=[
  '....aaaaa',
  '..aaddddbaa',
  '.adbd.a.bcca',
  '.adb.ba.a.ba',
  'ad..bbabb..ba',
  'ad..baeba..ba',
  'adddbezebccba',
  'ad..baeba..ba',
  'ac..bbaob..ba',
  '.abb.ba.abba',
  '.acba.a.aaca',
  '..aabbbbbaa',
  '....aaaaa']
const tavern=[
  '...............a',
  '..............aha',
  '.....aa......hamha.....aa',
  '.....zb.....hamklha....zb',
  '...aaebaaaaahmlkkjhaaaaeba',
  '..bkmbblllhmmlkkkjjhllbbmha',
  '..bmlmmlkhmmlkajkjjjhlmllha',
  '.bkkllkkhmmlaiiiajjjjhkjkjha',
  '.bllllkhmlkazezeeaijjjhllkja',
  'akllkkhmlkaezzzxxeaijjhkkkjha',
  'hkkkkhmkjadxxaiaxxdaijjhjkjjh',
  'hhhhhhhhajxxxhihxxdaihhhhhhhh',
  '.acddccdaaccccccccaadcddccca',
  '.affzyzxaeeeeeeeeeeaxyzffxpa',
  '.azhhzxxasssstststtaxyzjjxpa',
  '.azijzxxarrrssssssraxyzhhxpa',
  '.aceeexxaccccccccccaeeeexdba',
  '.azzyzzxazezaaaaazeaxzyzzxpa',
  '.azyjhxxazhxiaiiihxaxiiqzxpa',
  '.azfhhyxazhxhaiiihxaxhhqzxpa',
  '.appppppaphqhaiiihpappqqpoba',
  '.aaaaaaadaaaaiiiiaaadaaaaaaa']
const market=[
  '......a',
  '......auuu',
  '......ars',
  '..aaaacaaaaa',
  '.axfttexzttra',
  '.azzttezzttra',
  'azzuttezfttrra',
  'affssffsstfssa',
  '.aa..aa..aaaa',
  '.a..........a',
  '.aeryyttrEEca',
  'acddddddcddcba',
  '.aabababababa',
  '.aaaaaaaaaaaa']
const pear=[
  '.....BBBA',
  '...BDEECCB',
  '..BDFEEDDBAA',
  '.BCEDDEBEEDBA',
  '.BDuEECBBDCCA',
  'ACDrtBBDDDrtBA',
  'ABDCBBCEEBrCCA',
  'ACBDDEDFEBBBAA',
  '.ABCEECBCBBAA',
  '..ABBCCCBABA',
  '....AABaaa',
  '......bb',
  '......ac',
  '.....aaba']
const alder=[
  '......AHH',
  '....ABDmCHH',
  '...ADmnnBCCH',
  '..ABBCCBBCCCH',
  '..ABCDmCCCBBA',
  '.ABDnEDCCBBBBA',
  'ABDmDCCBllCBBAA',
  'ABCBDDBllmBBABA',
  'ABBBCBBDDBBBBAA',
  '.AABBBBABBABAA',
  '...AAHBAAAAHA',
  '.....AAaaA',
  '.......bc',
  '.......ab',
  '......abb']
const pine=[
  '....A',
  '....B',
  '...AmA',
  '...lCA',
  '..AmCBA',
  '..llBkA',
  '..AAABh',
  '..BmlBA',
  '.ABllkhA',
  '.AmCBBBA',
  'ACBBABhhA',
  'AABAABhAA',
  '..ABBBA',
  '...abba']
const fir=[
  '...A',
  '..ACA',
  '..ABA',
  '.ACCBA',
  '.ABBAA',
  'ABCCBBA',
  'AABAABA',
  '...b']
const launch=[
  '.......i',
  '.......ii',
  '......afib',
  '......afiy',
  '.....affiyy',
  '.....afziyx',
  '....affzixxx',
  '...afffyixxxb',
  '..ayffzyivvvvb',
  '..aaaaaaaaaaab',
  '.......i',
  'aadddddieeeeddaa',
  '.abbbbbbbbbbbba',
  '..aaaaaaaaaaaa',
  '.....NNNLLLM']
const skiff=[
  '..aa',
  '.aeca',
  'adcqpa',
  'abdbba',
  'adppba',
  'addcba',
  'aabbaa',
  '.abba',
  '.aaa']
const kiln=[
  '....aiia',
  '....acba',
  '....baxa',
  '...aabbba',
  '..abcbccba',
  '.aebccddcba',
  '.aecccccbba',
  'aedddcccobba',
  'aebbaaapdpba',
  'abbaaiaaaaaa',
  '.baaiiiaaba',
  '..aaaaaaaa']
const cave=[
  '............aaa',
  '...........aYWWa',
  '..........aZZYXWa',
  '.......aaaZYXaaWWaa',
  '......aZYXXWZaaaooWa',
  '....aaZZYXWYYWaaopoWa',
  '...aZZYXWoaaiiaaopoWa',
  '..aZZYXXoaaiiiiiapooWa',
  '.aYYXXooaaiiiiiiiapooWa',
  'aYYXWooaaiiiiiiiiiapoooa',
  'aXXWooaaiiiiiiiiiiiapooa',
  '.aaaabbaaiiiiiiiiiiaaaa',
  '....aazzzziiiiffzaa']
const peak=[
  '..........a',
  '.........aYa',
  '........aZZva',
  '.......afZvaa',
  '......aZZXvaoa',
  '.....aZYXvaXpoa',
  '....aYXYXaWpaooa',
  '....aYXZXXaoopoa',
  '...aXpYXXaaopaooa',
  '..aXYpYXaWWoWoaooa',
  '..aoYXoaooooWoaooa',
  '.apYXXoWWooopWaoooa',
  'aYXYXWVooaoopoaooooa',
  '.aXWWoVVoaVaVVooaaa',
  '..aaaaaaa.......a']
const watch=[
  '.........arsrr',
  '.........assts',
  '.........ar',
  '........hnh',
  '.......hlmkh',
  '......hmklkjh',
  '.....hmllkkjjh',
  '....hmllkkjjjh',
  '...hmllkkjjjjjh',
  '..hmmmmllllkkjjh',
  '.hhhhhhhhhhhhhhhh',
  '..ayfxzfzhzyyxpa',
  '..aefhxhxxhihxpa',
  '..ahhhahhhhhhhaa',
  '.aeeddddddeddedda',
  '..abbaascssrbbba',
  '....a..b..b..a',
  '...abb.b..b.bba']
const signal=[
  '.....aa',
  '....azza',
  '....axda',
  '....iaai',
  '...haZZah',
  '..aamlljaa',
  '.aezzzzxxba',
  'adbaaaaiibca',
  '.aiaeffeaia',
  '.aiadccaaia',
  '.aiariiiaia',
  '.aaaiiiaaaa']

const roofs=[{},{r:'h',s:'k',t:'l',u:'m'},{r:'b',s:'d',t:'e',u:'f'}]
// Static paper fibre and the speckled wash on the tide flats share one
// fixed grain so turning a page never rearranges the illustration.
function grain(x,y) {
  const key=Math.imul(x,347)+Math.imul(y,6271)
  const value=Math.imul(key^(key>>>17),0x45d9f3b)
  const mixed=Math.imul(value^(value>>>13),0x45d9f3b)
  return (mixed^(mixed>>>16))&255
}
function washes(page,terrain) {
  const {width:w,height:h,zone,X,Y}=page
  const sheet=districts[zone],town=zone==='dunlin'
  const layer=raster(w,h),{art,span}=layer
  for(let v=0;v<h;v++){
    const z=sheet.z+v/scale
    const center=town?0:terrain.stream(z)
    const half=town?4.2:terrain.width(z)
    for(let u=0;u<w;u++){
      const x=sheet.x+u/scale
      const d=abs(x-center)-half
      const shore=town?min(31.25-abs(x),d,z+19.4,16.5-z):d
      const n=grain(u,v)
      let key
      if(shore<0){
        const depth=-shore*4
        key=depth<1.1?'N':depth<3?'M':depth<5?'L':depth<9?'K':'J'
        if(n>246) key=depth>6?'L':'N'
      }else if(shore<.52)key='o'
      else if(shore<1)key='z'
      else if(town && z>=12.2)key=v%4===0?'o':v%4===1?'v':'p'
      else if(town && abs(x)<16.7)key=n<25?'q':n<51?'y':'v'
      else if(town)key=n<20?'n':n<62?'C':'D'
      else {
        const contour=terrain.profile(x,z)
        const delta=terrain.profile(x,z+.35)-contour
        key=delta<-.22?'o':delta<-.14?'p':contour>8?'q':contour>6?'D':
          contour>3?'C':abs(x+19)<7&&abs(z-9)<5?'q':'D'
        if(n<30)key=key==='D'?'E':key==='C'?'D':key==='o'?'p':'y'
      }
      art[v*w+u]=color[key]
    }
  }
  for(let v=2;v<h-2;v+=2) for(let u=4;u<w-6;u++){
    const n=grain(u,v+700),key=art[v*w+u]
    if(n<8 && (key===color.J || key===color.K)){
      span(u,v,3+n%3,n%2?'M':'L')
      if(n===4)span(u-2,v+1,2,'K')
    }
    if(n<4 && (key===color.C || key===color.D)) {
      span(u-1,v,4,'C');span(u,v-1,1,'B');span(u+2,v-1,1,'C')
    }
  }
  function roads(routes,r) {
    for(const [tint,radius] of [['p',r+1],['z',r],['y',r-1]])for(const route of routes){
      for(let i=1;i<route.length;i++)layer.stroke(X(route[i-1][0]),Y(route[i-1][1]),X(route[i][0]),Y(route[i][1]),tint,radius)
    }
  }
  function bridge(mx,mz,half,length) {
    const x=X(mx)-length,y=Y(mz)-half
    layer.rect(x,y,2*length+1,2*half+4,'a')
    for(let i=0;i<=length*2;i++)layer.rect(x+i,y+1,1,2*half-1,['W','Y','X','X'][i%4])
    for(const v of [y,y+2*half]){
      span(x,v,2*length+1,'a')
      span(x,v-1,2*length+1,'e')
      for(let i=0;i<=4;i++) {
        const p=x+round(i*length*.5)
        layer.rect(p-1,v-3,3,5,'a');span(p,v-2,1,'f')
      }
    }
  }
  if(town){
    roads([
      [[-28,-10],[6,-10],[8,-5],[19,-5],[19,-10],[29,-10]],
      [[-22,5],[28,5],[32,6]],
      [[-6,-17],[-6,14]],[[6,-17],[6,13],[13,13]],
      [[-23.5,-10],[-23.5,8],[-14,9],[-6,9]], [[-16,0],[-16,6]],
      [[14,-6],[14,5]], [[20,-10],[20,6],[20,10]],
      [[28,-10],[25,-6],[25,-4]]
    ],4)
    roads([[[31,6],[45,6]]],6)
    bridge(0,5,7,18)
    bridge(0,-10,6,18)
    bridge(32.75,6,5,8)
    const {rect}=layer
    // The upstream lock is a closed pair of gates, never a third bridge.
    const gx=X(0),gy=Y(-18)
    for(const side of [-1,1]){
      for(let i=0;i<17;i++) {
        const top=gy+floor(i/4)
        rect(gx+side*i,top,1,6,i%3===0?'a':'b')
        span(gx+side*i,top,1,'d')
      }
      rect(gx+side*16-2,gy,5,12,'a')
      rect(gx+side*16-1,gy+1,3,9,'o')
      span(gx+side*16-1,gy+1,3,'f')
    }
    // Staggered parapets and four bells above the Reedwake crossing.
    rect(X(35),Y(2.5),65,29,'o')
    rect(X(35),Y(2.5),65,26,'x')
    rect(X(35),Y(4.8),65,10,'z')
    for(const z of [2.5,8.75]) for(const x of [35,40,46,51]){
      rect(X(x)-2,Y(z)-6,5,9,'a')
      rect(X(x)-1,Y(z)-5,3,6,'q')
      span(X(x)-2,Y(z)-5,5,'z')
    }
  } else {
    roads(terrain.routes,3)
    for(const cut of terrain.crossings)bridge(terrain.stream(cut.z),cut.z,round(4*cut.half),20)
  }
  return layer
}

// Landmarks sit on the same coordinates as the walking world. Only a
// discovered landmark may supply its unique drawing or its name.
function flourish(layer,page,terrain) {
  const {X,Y,zone,landmarks}=page
  const seen=id=>landmarks.some(point=>point.id===id)
  const art=[]
  function place(x,z,sprite,ramp,flip) {art.push({x:X(x),y:Y(z),sprite,ramp,flip})}
  if(zone==='dunlin'){
    for(const [x,z,r] of [
      [-26.8,0,0],[-26.6,6,1],[-26,-15,2],[-9.65,-16,0],[-24,15,2],
      [9.7,-16,1],[16,-16,0],[24,-14,2],[29,-13,0],[29,3,1],[10,2,0],[24,15,0]
    ])place(x,z,cottage,roofs[r])
    for(const [x,z] of [[-30,-6],[-25,-6],[-22,12],[-28,10],[-21,-14],[-12,-12],[15,11],
      [19,12],[17,15],[21,-4],[29,-3],[-10,1],[-26,14],[-19,2],[-8,-3]])place(x,z,pear)
    if(seen('orchard'))for(const x of [22,25.5])for(const z of [-1,2])place(x,z,pear)
    if(seen('tower'))place(-17,-15,tower)
    if(seen('tavern'))place(-16,1,tavern)
    if(seen('mill')){place(14,-6,mill);place(10.5,-5,wheel)}
    if(seen('market')){place(-16,8,market);place(-12,8,market,roofs[1])}
    if(seen('ferry'))place(12,19,launch)
    if(seen('causeway'))place(43,5,signal)
    if(seen('tavi')){place(-2.6,10,skiff);place(-2.5,14,skiff)}
    for(const [x,z] of [[-19,20],[2,-3],[19,19]])place(x,z,skiff)
  }else{
    for(const {x,z,type,size} of terrain.trees){
      if(type==='snag'||type==='spoons')continue
      place(x,z,size<5.7?fir:type==='pine'?pine:alder,{},x>0)
    }
    for(const [x,z] of [[-30,-23],[-26,-22],[-24,-24],[-18,-29],[4,-26],
      [7,-28],[10,-25],[24,-26],[29,-24],[31,-22],[29,-17],[30,-12]])place(x,z,peak)
    if(seen('kiln'))place(-20,11,kiln)
    if(seen('seam'))place(-25,-13,cave)
    if(seen('eyrie'))place(20,-28,watch)
    if(seen('spoons'))place(12,14,alder,{B:'k',C:'l',D:'E',m:'z',n:'Z'})
    if(seen('sluice'))place(6,-5,signal)
    // Bell aqueduct above the orchard road.
    for(let x=-30;x<=30;x+=12){
      const u=X(x),v=Y(-8)
      layer.rect(u-2,v-9,5,11,'o')
      layer.rect(u-2,v-10,3,11,'q')
      if(x<30) {
        layer.rect(u,v-11,49,3,'o')
        layer.span(u,v-11,49,'z')
        for(let i=0;i<5;i++)for(const side of [-1,1])
          layer.span(u+(side<0?48-i:i),v-8,1,'o')
      }
    }
  }
  for(const {x,y,sprite,ramp,flip} of art.sort((a,b)=>a.y-b.y)){
    const shade=floor(sprite.length*.31)
    layer.span(x-shade,y+1,shade*2+3,'o')
    layer.stamp(x,y,sprite,ramp,flip)
  }
}

// Circular brush with a stippled edge. Apply maximum coverage instead of
// compositing the same stroke more than once when retracing a busy road.
const radius=48
const brush=Array.from({length:2*radius+1},(_,i)=>{
  const y=i-radius,r=floor(Math.sqrt(radius*radius-y*y))
  return {y,r,row:Uint8Array.from({length:2*r+1},(_,j)=>
    clamp(round((radius-hypot(j-r,y))*15),0,255))}
})
export function paintSurvey(page,terrain) {
  const {width:w,height:h,strokes}=page
  const layer=washes(page,terrain)
  flourish(layer,page,terrain)
  const wash=new Uint8Array(w*h)
  for(const dot of strokes)for(const {y,r,row} of brush){
    const v=dot.y+y
    if(v<0||v>=h) continue
    const left=dot.x-r,start=max(0,-left),end=min(row.length,w-left)
    let p=v*w+left+start
    for(let i=start;i<end;i++,p++)if(row[i]>wash[p])wash[p]=row[i]
  }
  return {wash,art:layer.art}
}

function chart(canvas,page,painted) {
  const {width:w,height:h,x0,x1,y0,y1}=page
  const W=canvas.clientWidth,H=canvas.clientHeight
  // Fit the discovered ground with a margin around the edges, keeping all
  // labels anchored to the same pixels when the window changes shape.
  const zoom=min(W/(x1-x0+112),H/(y1-y0+116))
  if(!zoom)return null
  const width=canvas.width=round(W/zoom),height=canvas.height=round(H/zoom)
  const left=round((x0+x1-width)/2),top=round((y0+y1-height)/2)
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(width,height)
  const {wash,art}=painted
  for(let j=0,p=0;j<height;j++)for(let i=0;i<width;i++){
    const u=left+i,v=top+j,local=u>=0&&u<w&&v>=0&&v<h
    const n=grain(830+u,190+v),index=v*w+u
    const fleck=grain(floor((u+n%3+800)/4),floor((v+600)/3))
    const border=min(u,v,w-1-u,h-1-v)
    let alpha=local?min(wash[index],border*13):0
    if(alpha>0&&alpha<255)alpha=clamp(round(alpha+(n-125)*.32+(fleck-125)*.28),0,255)
    if(local&&border<4)alpha*=border*.25
    const rgb=local?palette[art[index]]:0
    const grid=(u%32===0||v%32===0)&&n>60
    const cross=(u%32===0&&abs(v%32)<=1)||(v%32===0&&abs(u%32)<=1)
    const edge=max(0,7-min(i,j,width-1-i,height-1-j))
    const tone=(n-128)*.05+(fleck-128)*.035-(cross?30:grid?17:0)-edge*3
    const fade=alpha/255,back=1-fade
    image.data[p++]=((rgb>>16)&255)*fade+(239+tone)*back
    image.data[p++]=((rgb>>8)&255)*fade+(214+tone)*back
    image.data[p++]=(rgb&255)*fade+(165+tone)*back
    image.data[p++]=255
  }
  ctx.putImageData(image,0,0)
  return ({x,y})=>({x:(x-left+.5)*W/width,y:(y-top+.5)*H/height})
}

function namePlaces(frame,page,project) {
  const {landmarks,here}=page
  const available=frame.querySelector('.rf-names'),dot=frame.querySelector('.rf-you')
  const width=frame.clientWidth,height=frame.clientHeight
  available.replaceChildren()
  const pixel=project({x:1,y:0}).x-project({x:0,y:0}).x
  const bar=frame.querySelector('.rf-scale')
  const metres=pixel<1.7?20:pixel<4?10:5
  bar.style.width=pixel*scale*metres+'px'
  bar.textContent=metres+' m'
  const busy=[{x:width-41,y:45,dx:45,dy:50},
    {x:bar.offsetLeft+bar.offsetWidth/2,y:bar.offsetTop+bar.offsetHeight/2,dx:bar.offsetWidth/2+6,dy:bar.offsetHeight/2+5}]
  dot.hidden=!here
  if(here){
    const {x,y}=project(here)
    dot.style.left=x+'px';dot.style.top=y+'px'
    busy.push({x,y,dx:19,dy:19})
  }
  const priority=['tavern','mill','tower','ferry','causeway','wick','market','orchard','kiln','seam','sluice','eyrie','spoons','exit']
  const order=id=>priority.includes(id)?priority.indexOf(id):priority.length
  // Place the names of larger districts first. At phone sizes the complete
  // field index remains available to assistive technology.
  for(const item of [...landmarks].sort((a,b)=>order(a.id)-order(b.id))){
    if(pixel<1.3&&['market','dessa','latch','wick','lock','tavi','orchard','eda'].includes(item.id))continue
    if(pixel<2.5&&landmarks.length>6&&['dessa','tavi','eda'].includes(item.id))continue
    const anchor=project(item)
    const step=({ferry:24,market:5,wick:2,lock:4,eda:4})[item.id]??1
    const label=document.createElement('span')
    label.textContent=item.name
    available.append(label)
    const dx=label.offsetWidth/2,dy=label.offsetHeight/2
    let placed=false
    for(const rise of [0,1,-1]) {
      const x=clamp(anchor.x,dx+10,width-dx-10)
      const y=anchor.y+step*pixel+dy+4+rise*(dy*2+6)
      if(y-dy<8||y+dy>height-8||x-dx<8)continue
      if(busy.some(box=>abs(box.x-x)<box.dx+dx+5&&abs(box.y-y)<box.dy+dy+4))continue
      busy.push({x,y,dx,dy})
      label.style.left=x+'px';label.style.top=y+'px'
      placed=true
      break
    }
    if(!placed)label.remove()
  }
}
function rose(canvas){
  const face=raster(43,43),mid=21
  const {span,stroke}=face
  face.art.fill(255)
  for(let y=-20;y<=20;y++)for(let x=-20;x<=20;x++){
    const r=hypot(x,y)
    if(abs(r-15)<.42 || abs(r-12)<.46)span(x+mid,y+mid,1,'b')
    if(r>15&&r<=17&&(x%4===0||y%4===0))span(x+mid,y+mid,1,'c')
  }
  stroke(9,9,33,33,'b')
  stroke(9,33,33,9,'b')
  for(let i=-20;i<=20;i++){
    const d=floor((20-abs(i))*.24)
    for(let k=-d;k<=d;k++){
      const edge=d===abs(k)
      span(mid+i,mid+k,1,edge?'i':k<0?'Z':'b')
      span(mid+k,mid+i,1,edge?'i':i<0?k<0?'t':'r':k<0?'b':'Z')
    }
  }
  face.rect(19,19,5,5,'i');face.rect(20,20,3,3,'f')
  const context=canvas.getContext('2d')
  face.art.forEach((key,id)=>{
    if(key===255)return
    context.fillStyle='#'+palette[key].toString(16)
    context.fillRect(id%43,floor(id/43),1,1)
  })
}
export function createFolio(ctx,container,options) {
  const terrains={
    dunlin:ctx.modules['haven/dunlin.js'].createDunlinTerrain(),
    alder:ctx.modules['haven/alder.js'].createAlderTerrain()
  }
  const survey=createSurvey(terrains,options)
  const style=document.createElement('style'),book=document.createElement('dialog')
  style.textContent=ctx.sources['haven/folio.css']
  book.className='rh-folio'
  book.setAttribute('aria-label','Field atlas')
  book.innerHTML=`<div class="rf-cover">
    <strong>Field atlas</strong><span>Reedwake</span>
    <button type="button" class="rf-labels" aria-pressed="true" aria-label="Show place names">Names <kbd>L</kbd></button>
    <button type="button" class="rf-close">Close <kbd>Esc</kbd></button>
    </div>
    <div class="rf-page">
      <div class="rf-banner">
        <h2 aria-live="polite"></h2>
        <div class="rf-index"></div>
      </div>
      <div class="rf-map">
        <canvas class="rf-image" role="img"></canvas>
        <div class="rf-names" aria-hidden="true"></div>
        <div class="rf-you" aria-hidden="true" hidden></div>
        <div class="rf-scale" aria-hidden="true"></div>
        <div class="rf-compass" aria-hidden="true">N<canvas width="43" height="43"></canvas></div>
        <i></i><i></i><i></i><i></i>
      </div>
    </div>
    <div class="rf-turn">
      <span class="rf-location"></span>
      <div class="rf-sheets" role="group" aria-label="Visited districts"></div>
      <span class="rf-hint"></span>
    </div>`
  const find=sel=>book.querySelector(sel)
  const canvas=find('.rf-image'),frame=find('.rf-map'),tabs=find('.rf-sheets')
  const hint=find('.rf-hint'),location=find('.rf-location'),exit=find('.rf-close')
  const labels=find('.rf-labels'),names=find('.rf-names')
  rose(find('.rf-compass canvas'))
  let page,painted,restore,disposed=false
  function toggleNames(){
    names.hidden=!names.hidden
    labels.setAttribute('aria-pressed',String(!names.hidden))
    if(!names.hidden&&page)render()
  }
  function render() {
    if(!book.open||!page)return
    const project=chart(canvas,page,painted)
    if(project)namePlaces(frame,page,project)
  }
  const resize=new ResizeObserver(render)
  function controls(gamepad){
    exit.querySelector('kbd').textContent=gamepad?'B':'Esc'
    labels.querySelector('kbd').textContent=gamepad?'Y':'L'
    hint.textContent=tabs.childElementCount>1?(gamepad?'LB   /   RB    Turn page':'←   →    Turn page'):'Explore to fill the atlas'
  }
  function show(zone){
    if(page?.zone===zone)return
    page=survey.read(zone)
    if(!page)return
    painted=paintSurvey(page,terrains[zone])
    const name=districts[zone].name
    find('h2').textContent=name
    find('.rf-index').textContent=districts[zone].road
    const places=page.landmarks.map(p=>p.name)
    location.textContent=page.here?.room==='resonator'?'Under Wick End':page.here?.room?terrains.dunlin.landmarks.find(p=>p.id===page.here.room)?.name:
      page.here?'You are here':survey.current?'You are in '+districts[survey.current].name:'Visited ground'
    location.classList.toggle('rf-here',!!page.here)
    canvas.setAttribute('aria-label',[name,location.textContent,...places].join('. '))
    for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.dataset.sheet===zone))
    render()
  }
  function open(zone){
    if(disposed||book.open||!survey.visited.length)return
    restore=document.activeElement
    tabs.replaceChildren()
    for(const sheet of survey.visited){
      const button=document.createElement('button')
      button.type='button'
      button.dataset.sheet=sheet
      button.textContent=districts[sheet].name
      button.onclick=()=>show(sheet)
      tabs.append(button)
    }
    tabs.hidden=tabs.childElementCount===1
    controls(ctx.state.gamepad)
    book.classList.toggle('rf-still',!!ctx.state.settings?.haven?.reduceMotion)
    book.showModal()
    show(survey.visited.includes(zone)?zone:survey.current??survey.visited[0])
    resize.observe(frame)
    exit.focus({preventScroll:true})
  }
  function close(){
    if(!book.open)return
    resize.disconnect()
    book.close()
    page=painted=null
    if(restore?.isConnected)restore.focus({preventScroll:true})
    restore=null
  }
  function turn(dir){
    const pages=survey.visited
    if(pages.length<2)return
    const i=pages.indexOf(page.zone)
    show(pages[(i+dir+pages.length)%pages.length])
    if(tabs.contains(document.activeElement))find('[aria-pressed="true"]').focus({preventScroll:true})
  }
  function pad(buttons,prev,dir){
    if(!book.open)return
    const hit=i=>buttons[i]&&!prev[i]
    if(hit(1)||hit(2))return close()
    if(hit(3))toggleNames()
    else if(hit(4)||hit(14)||dir<0)turn(-1)
    else if(hit(5)||hit(15)||dir>0)turn(1)
    else if(hit(0))return close()
    else return
    controls(true)
  }
  exit.onclick=close
  labels.onclick=toggleNames
  book.oncancel=e=>{e.preventDefault();close()}
  book.onkeydown=e=>{
    if(e.metaKey||e.altKey||e.ctrlKey)return
    const action={Escape:close,KeyM:close,KeyL:toggleNames,ArrowLeft:()=>turn(-1),ArrowRight:()=>turn(1),
      Home:()=>show(survey.visited[0]),End:()=>show(survey.visited.at(-1))}[e.code]
    if(!action)return
    e.preventDefault()
    e.stopPropagation()
    if(!e.repeat){controls(false);action()}
  }
  container.append(style,book)
  return {open,close,pad,visit:survey.visit,get isOpen(){return book.open},
    dispose(){close();disposed=true;book.remove();style.remove()}}
}
