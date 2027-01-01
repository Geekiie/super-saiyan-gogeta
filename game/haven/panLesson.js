// Each skillet hangs by its own eye on Hob's existing rail. Responses use
// judgements and the chart cursor, never a second metronome or input path.
const {sin,cos,PI,min,max,exp}=Math
const brass='#eaa148',wheat='#ffd87c',ivory='#fff1cd',tar='#452134'
const pad=['LT','LB','RB','RT'],keys=['KeyD','KeyF','KeyJ','KeyK']
const point={x:1.48,z:-1.36}

// Seven rows, high bit on the left. Keep the keycaps on the same pixel
// grid whether painted with a letter, controller shoulder or numpad key.
const caps={
  A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[15,16,16,16,16,16,15],
  D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],
  G:[15,16,16,23,17,17,15],H:[17,17,17,31,17,17,17],I:[31,4,4,4,4,4,31],
  J:[31,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],
  M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],
  P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],
  S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],
  V:[17,17,17,17,10,10,4],W:[17,17,17,21,21,27,17],X:[17,17,10,4,10,17,17],
  Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
  0:[14,17,19,21,25,17,14],1:[4,12,4,4,4,4,14],2:[14,17,1,2,4,8,31],
  3:[30,1,1,14,1,1,30],4:[2,6,10,18,31,2,2],5:[31,16,16,30,1,1,30],
  6:[14,16,16,30,17,17,14],7:[31,1,2,4,8,8,8],8:[14,17,17,14,17,17,14],
  9:[14,17,17,15,1,1,14],
  '←':[0,4,8,31,8,4,0],'→':[0,4,2,31,2,4,0],'↑':[0,4,14,21,4,4,0],'↓':[0,4,4,21,14,4,0],
  '−':[0,0,0,31,0,0,0],'=':[0,0,31,0,31,0,0],'[':[14,8,8,8,8,8,14],']':[14,2,2,2,2,2,14],
  '\\':[0,16,8,4,2,1,0],'/':[0,1,2,4,8,16,0],';':[0,6,6,0,6,2,4],"'":[6,6,2,4,0,0,0],
  ',':[0,0,0,0,6,2,4],'.':[0,0,0,0,0,6,6],'<':[0,2,4,8,4,2,0],'>':[0,8,4,2,4,8,0],
  '¥':[17,10,4,31,4,31,4],'+':[0,4,4,31,4,4,0],'×':[0,17,10,4,10,17,0],'÷':[0,4,0,31,0,4,0],
  [String.fromCharCode(96)]:[12,12,4,2,0,0,0]
}
function keycap(g,lane,key,state,ink) {
  const start=lane*32
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(start+x,y,w,h)}
  const dark='#102539',hit=state==='held'||state==='hit'
  rect(0,0,32,22,dark)
  const rim=state==='miss'?'#ce8761':state?ink:'#2e6072'
  rect(1,1,30,20,rim)
  rect(2,2,28,18,hit?ink:'#153a50')
  if(!state)for(const x of [2,28])rect(x,10,2,2,wheat)
  if(!key) {
    // Hob's stamped brass pin. The bell hangs between four little pans.
    const badge=[
      '..........gg..........',
      '.........g..g.........',
      '.........effe.........',
      '........gfffee........',
      '...g...gfffeeeb...g...',
      '...e...gfeeeebb...e...',
      '.gffb..gebbbbbb..gffb.',
      '.feeb..gffffeeb..feeb.',
      '..bb..gfeeeeeebb..bb..',
      '.....gfefeeeeebbb.....',
      '..g..gggfffffffee..g..',
      '..e..bbbbbbbbbbbb..e..',
      'gffb......gg......gffb',
      'feeb......ee......feeb',
      '.bb................bb.']
    const die={g:ivory,f:wheat,e:brass,b:'#ab4429'}
    badge.forEach((row,y)=>{
      for(let x=0;x<row.length;x++)if(row[x]!=='.')rect(5+x,3+y,1,1,die[row[x]])
    })
    return
  }
  let x=17-key.length*6
  for (const char of key) {
    const rows=caps[char]??caps[lane+1]
    for(let row=0;row<7;row++)for(let i=0;i<5;i++)if(rows[row] & (16>>i))
      rect(x+i*2,4+row*2,2,2,hit?dark:ivory)
    x+=12
  }
  if(state==='held')rect(5,19,22,1,dark)
}
const stamps={
  strike:[7,9,19,38,76,152,1328,992,448,880,1656,3072,2048],
  guard:[64,496,4094,4034,4034,4034,4034,1988,1988,968,464,224,64],
  miss:[0,0,1542,1806,924,504,240,504,924,1806,1542,0,0],
  held:[0,0,496,496,96,96,96,96,96,496,496,0,0]
}
function stamp(k,name) {
  return k.texture('Pan stamp '+name,19,19,g=>{
    const rows=stamps[name]
    g.fillStyle=name==='miss'?'#592238':'#152536'
    for(let j=-9;j<=9;j++)for(let i=-9;i<=9;i++)
      if(i*i+j*j<=87)g.fillRect(9+i,9+j,1,1)
    g.fillStyle='#fff2c4'
    for(let j=0;j<13;j++)for(let i=0;i<13;i++)
      if(rows[j]&(4096>>i))g.fillRect(i+3,j+3,1,1)
  })
}
function hanger(k,lane,labels,bell=false) {
  // The original four pans slide apart on the rail. Their signs and
  // hooks move with them. The bell uses the last cell of the same atlas.
  const {box,quad,beam}=k
  return k.island('Hook '+(lane+1),()=>{
    beam([0,2.72,bell?-4.141:-4.351],[0,2.952,-4.647],.048,brass)
    box(0,1.117,-4.553,.657,.502,.174,bell?ivory:brass)
    quad([-.3,.912,-4.457],[.3,.912,-4.457],[.3,1.322,-4.457],[-.3,1.322,-4.457],
      '#ffffff',labels,[lane/5,0,(lane+1)/5,1])
  })
}
function skillet(k,lane,labels) {
  const {hoop,beam,box,quad,tri}=k
  const r=.377-.028*lane,y=-.668+.054*lane
  const copper=['#b84b2c','#e1723c','#cb5936','#ec883b'][lane]
  const hook=hanger(k,lane,labels)
  const pan=k.island('Skillet '+(lane+1),()=>{
    hoop(0,0,0,.1,.039,brass,12,.046)
    beam([0,.056,.054],[0,y+r*.64,.054],.085,tar,.09)
    box(0,y+r,.052,.136,.154,.126,brass)
    const p=(a,u,z)=>[r*u*cos(a),y+r*u*sin(a),z]
    for(let j=0;j<24;j++){
      const a=PI*j/12,b=PI*(j+1)/12
      const gleam=sin(a*2-.84)
      quad(p(a,1,-.046),p(b,1,-.046),p(b,.74,.178),p(a,.74,.178),
        gleam>.58?'#ffad59':gleam<-.55?'#913d2c':copper)
      tri([0,y,.181],p(a,.731,.181),p(b,.731,.181),gleam>.9?'#e88641':copper)
    }
    hoop(0,y,-.048,r,.04,wheat,24)
    hoop(0,y,.182,r*.682,.031,brass,20)
    hoop(0,y,.185,r*.878,.051,ivory,6,.028,.356*PI,.809*PI)
    // Punch marks on the underside are the pan number, low to high.
    for(let i=0;i<=lane;i++)box((i-lane/2)*.059,y-r*.385,.19,.031,.031,.018,wheat)
    hoop(0,y+.012,.19,r*.168,.024,wheat,4,.018)
  })
  pan.position.set(0,2.69,-4.369)
  return {hook,lane,...response(k,pan,y,r,.218)}
}

function shipbell(k,labels) {
  const {hoop,beam,box,quad,post}=k
  const hook=hanger(k,4,labels,true)
  // Cast the flare and the waist from a profile. Two narrow rolled bands
  // and an alternating bright/dark lip pick up the light as the bell tilts.
  const bell=k.island('Ship bell',()=>{
    hoop(0,0,0,.097,.035,wheat,12,.053)
    box(0,-.115,0,.17,.10,.156,tar)
    post(0,-.161,0,.121,.048,ivory,.096,12)
    const bronze=['#84422b','#af5e27','#e89431','#ffcb58','#ffe889']
    const edge=['#ac572a','#e19439','#fcbc4d','#ffdf80','#fffad3']
    const profile=[
      [.338,-.795,bronze],[.338,-.776,edge],[.35,-.751,bronze],[.35,-.727,edge],
      [.313,-.704,bronze],[.274,-.636,edge],[.261,-.608,bronze],[.259,-.594,tar],
      [.253,-.578,edge],[.248,-.553,bronze],[.211,-.322,edge],[.214,-.293,tar],
      [.208,-.278,edge],[.197,-.25,bronze],[.151,-.205,edge],[.096,-.176,edge],[0,-.168]]
    const p=([r,y],a)=>[r*sin(a),y,r*cos(a)]
    for(let i=0;i<20;i++) {
      const a=i*PI/10,b=(i+1)*PI/10
      const tone=[2,1,0,1,2,2,1,0,2,3,2,1,2,3,4,2,1,3,4,3][i]
      for(let j=1;j<profile.length;j++){
        const lower=profile[j-1],upper=profile[j],ink=lower[2]
        quad(p(lower,a),p(lower,b),p(upper,b),p(upper,a),ink===tar?tar:ink[tone])
      }
    }
    hoop(0,-.433,.235,.083,.016,tar,4)
    hoop(0,-.433,.237,.059,.026,ivory,4)
    post(0,-.754,0,.31,.018,tar,.31,20)
  })
  bell.position.set(0,2.69,-4.158)
  const clapper=k.island('Bell tongue',()=>{
    beam([0,0,0],[0,-.44,0],.041,tar)
    post(0,-.431,0,.085,.067,brass,.061)
    post(0,-.478,0,.051,.032,ivory,.085)
    beam([0,-.49,0],[0,-.548,0],.045,'#b12136')
    post(0,-.586,0,.057,.092,'#e54a33',.017,6)
  })
  clapper.position.y=-.456
  bell.add(clapper)
  return {lane:4,hook,clapper,...response(k,bell,-.426,.281,.302)}
}

function response(k,pan,y,r,z) {
  const {T,keep}=k
  const size=r*1.30
  const mark=new T.Mesh(keep(new T.PlaneGeometry(size,size)),
    keep(new T.MeshBasicMaterial({map:stamp(k,'strike'),alphaTest:.45})))
  mark.position.set(0,y,z)
  mark.visible=false
  pan.add(mark)
  const ring=new T.Mesh(keep(new T.RingGeometry(r*.732,r*.833,32)),
    keep(new T.MeshBasicMaterial({transparent:true,depthWrite:false})))
  ring.position.set(0,y,z-.012)
  ring.visible=false
  pan.add(ring)
  return {pan,ring,mark,age:Infinity,key:'',state:'',ink:''}
}

// The Oar keeps a rank pennant wound around the training rail. The broken
// edge of its field is the same half-fare stamped on Dunlin's passenger tokens.
function pennant(k) {
  const {T,keep,box,beam,hoop}=k
  const cloth=k.texture('First watch silk',55,70,g=>{
    const dyes={
      a:'#29172a',b:'#693132',c:'#9e4a26',d:'#cf6c28',e:'#ffb23f',f:'#ffd670',g:'#fff1af',
      h:'#0d2633',i:'#124055',j:'#166676',k:'#30a49d',l:'#8fe7bb',
      p:'#5e1330',q:'#831832',r:'#ad1c36',s:'#d63036',t:'#eb5233'
    }
    const put=(x,y,d)=>{g.fillStyle=dyes[d];g.fillRect(x,y,1,1)}
    const sew=(x,y,pattern,flip=false)=>pattern.forEach((row,j)=>{
      for(let i=0;i<row.length;i++)if(row[i]!=='.')put(x+(flip?-i:i),y+j,row[i])
    })
    // A silver lining, two selvages and a plaited gold thread around the hem.
    for(let x=0;x<55;x++)for(let y=0;y<70;y++) {
      const dx=Math.abs(x-27),edge=27-dx
      const hem=69-Math.floor(dx*.53)-y
      if(hem<0)continue
      const yarn=(x+y*2)%3,fold=(x+1)%15
      const c=edge===0||hem===0?'a':hem===1?'c':hem<4?'f':hem===4?'q':hem===6?'e':
        edge===1?'e':edge===2||edge===6?'b':edge===3||edge===5?y%5<2?'e':'r':edge===4?y%5>1?'f':'q':
        y<3?'p':y===3||y===6?'d':y===5?'f':fold<3?'q':fold<6?'r':fold<10&&yarn?'s':'r'
      put(x,y,c)
    }
    const oar=['...ef','...ef','...ef','..cffc','..dffe','..dfge','..dfge','..dfge','..dffe','..ceec']
    for(const side of [1,-1]){
      for(let i=0;i<24;i++) {
        const x=27+(i-12)*side
        put(x,52-i,'b');put(x,51-i,'f')
      }
      for(let j=0;j<oar.length;j++)
        sew(27+side*(14-j),49+j,[oar[j]],side<0)
      for(const y of [9,33,44])sew(27+side*16,y,['..e','..f','.efe','..f','..e'],side<0)
    }
    // Deep teal cloth with a serrated bronze left half and a sunlit rim.
    for(let y=-17;y<=17;y++)for(let x=-17;x<=17;x++){
      const d=Math.hypot(x,y)
      if(d>17.3)continue
      const upper=(y+.4*x)<0,west=x<(Math.abs(y)<3?3:Math.abs(y)<6?-2:0)
      put(27+x,29+y,d>16.4?'a':d>15?upper?'g':'d':d>14?upper?'e':'c':d>13?'b':
        d>12?upper?'a':'f':west?upper?'f':'e':upper?'i':'j')
    }
    // The letter sits on a punched navy escutcheon over the two halves.
    sew(19,19,[
      '.aaaaaaaaaaaaaaa',
      'ahhhhhhhhhhhhhhha',
      'ahgggggggggggggha',
      'ahgfffffffffffgha',
      'ahgffeeeeeeeffgha',
      '.ahgfffdhhhagfgha',
      '..agfffdhaa.aaaaa',
      '..agfffdha.aaa',
      '..agfffdhaaifha',
      '..agfffffffffha',
      '..agfffffffeeha',
      '..agfffecccfcha',
      '..agfffdhaaaaa',
      '..agfffdha',
      '..agfffdha',
      '..agfffdha',
      '.ahgfffdhaa',
      'ahgfffffegha',
      'aheeeeeeecba',
      '.aaaaaaaaaa'])
    sew(24,50,['...f','..ege','.egfge','egfafge','.egfge','..ege','...f'])
    sew(23,57,['f.......f','.ee...ee','...fff','....g'])
  })
  cloth.wrapT=T.ClampToEdgeWrapping
  const rail=k.island('First watch',()=>{
    box(0,0,0,1.94,.077,.077,tar)
    for(const s of [-1,1]){
      box(.94*s,0,0,.163,.14,.105,brass)
      box(.92*s,0,.04,.044,.16,.06,ivory)
      beam([.76*s,0,0],[.76*s,.038,-.766],.042,brass)
      hoop(.76*s,-.039,.025,.072,.029,wheat,10)
    }
  })
  rail.position.set(0,2.913,-3.787)
  rail.visible=false
  const mesh=keep(new T.PlaneGeometry(1.75,2.23,16,24))
  const sail=new T.Mesh(mesh,keep(new T.MeshLambertMaterial({map:cloth,alphaTest:.5,side:T.DoubleSide})))
  sail.name='Pennant'
  rail.add(sail)
  const {position,uv}=mesh.attributes
  const initial=uv.array.slice()
  // Lay out the cloth downwards as it feeds from the spool. Keep the weave
  // at a fixed scale so the stitched crest is never stretched vertically.
  let age=0
  return (awarded,step,reduce)=>{
    rail.visible=!!awarded
    if(!awarded){age=0;return}
    if(age===2)return
    age=reduce?2:min(2,age+step)
    const length=min(1,age/.61)
    const opened=length*length*(3-2*length)
    const drag=reduce?0:Math.sin(age*9)*exp(-age*2.2)
    const ripple=reduce?0:exp(-age*3.5)
    for(let i=0;i<position.count;i++){
      const u=initial[i*2],v=initial[i*2+1]
      const drop=(1-v)*opened
      const pleat=.021*sin(u*PI*7)
      const billow=.20*ripple*sin(drop*PI*4-10*age)*min(1,drop*5)+.24*drag*drop
      position.setXYZ(i,1.75*(u-.5),-.028-drop*2.23,pleat+billow)
      uv.setY(i,1-drop)
    }
    uv.needsUpdate=position.needsUpdate=true
    mesh.computeVertexNormals()
    mesh.computeBoundingSphere()
  }
}

export function mountPans(k,ctx) {
  const labels=k.texture('Oar keys',160,22,()=>{})
  const g=labels.image.getContext('2d')
  const pans=keys.map((_,i)=>skillet(k,i,labels))
  const bell=shipbell(k,labels)
  const unfurl=pennant(k)
  const rail=[pans[0],pans[1],bell,pans[2],pans[3]]
  const pending=[]
  let lanes=pans
  const legend=ctx.modules['haven/settings.js'].legend
  let blend=0,gesture='idle',reaction=0,reduce=false,practising=false,celebrating=false
  function reset() {
    unfurl(false)
    celebrating=false
    gesture='idle'
    reaction=0
    pending.length=0
    bell.clapper.rotation.x=bell.clapper.rotation.z=0
    for(const p of rail){
      p.pan.rotation.set(0,0,0)
      p.age=Infinity
      p.ring.visible=p.mark.visible=p.held=p.fresh=false
    }
  }
  function hit(event) {
    // The judge can emit an edge before the first frame of a new part.
    pending.push(event)
  }
  function strike(event){
    const p=lanes[event.lane]
    if(!p)return
    p.age=0
    p.fresh=true
    p.miss=event.grade==='miss'
    p.held=!p.miss && event.phase==='head'
    p.guard=event.defense
    p.power=p.miss?0:event.phase==='release'?.78:event.grade==='perfect'?1:.87
    if(!p.miss || !reaction)gesture=p.miss?'listen':event.defense?'offer':'wave'
    reaction=.35
  }
  function pose(player,npcs=[]) {
    return {
      player:{...player,yaw:-1.9,action:!reduce&&reaction>.16&&gesture==='wave'?'bow':'idle'},
      npcs:npcs.map(p=>p.id==='cook'?{...p,yaw:.84,action:reduce?'idle':celebrating?'offer':reaction?gesture:'tap'}:p)
    }
  }
  function update(dt,view,camera) {
    const lesson=view.lesson,active=!!lesson?.active
    if(practising&&!active)reset()
    practising=active
    const settings=ctx.state?.settings?.haven??{}
    const five=active && lesson.trial && (lesson.rehearsal||lesson.labels?.length===5)
    lanes=five?rail:pans
    const bindings=lesson?.labels??(ctx.state?.gamepad?five?['LT','LB','A','RB','RT']:pad:
      settings.bindings?.[five?5:4]??keys)
    bell.pan.visible=bell.hook.visible=!!five
    if(active)for(const event of pending)strike(event)
    pending.length=0
    const next=active?lesson.upcoming:null
    reduce=!!(view.reduceMotion || lesson?.reduceMotion)
    const flashes=!(view.reduceFlashes || lesson?.reduceFlashes)
    const step=lesson?.paused?0:min(.1,max(0,dt))
    celebrating=active&&lesson.trial&&!five&&lesson.passed
    unfurl(celebrating,step,reduce)
    reaction=max(0,reaction-step)
    for(const [i,p] of lanes.entries()){
      p.hook.position.x=p.pan.position.x=five?(i-2)*.789:(i-1.5)*.872
      if(!p.fresh)p.age+=step
      p.fresh=false
      const preview=next?.lane===i && next.inMs<760
      const justHit=active && p.age<.38
      const held=active && p.held
      const state=celebrating?'':held?'held':justHit?p.miss?'miss':'hit':preview?'cue':''
      const guard=justHit||held?p.guard:next?.defense
      const ink=!state?'':guard?settings.colorblind?'#ffbf45':settings.defenseColor??'#ff766c':
        settings.colorblind?'#61dcff':settings.offenseColor??'#51ceff'
      const key=celebrating?'':bindings[i]??keys[i]
      const lit=flashes||held
      if(p.key!==key || p.state!==state || p.ink!==ink || p.lit!==lit) {
        p.key=key;p.ink=ink;p.state=state
        p.lit=lit
        const tint=p.ring.material.color
        if(state) {
          tint.set(state==='miss'?'#e4a778':ink)
          // Preserve the hue of custom colours, even ink on ink.
          if(max(tint.r,tint.g,tint.b)<.34)tint.addScalar(.34)
        }
        const face=legend(key).toUpperCase().replace('SPACE','SP')
        keycap(g,p.lane,face,!lit&&state==='hit'?'cue':state,'#'+tint.getHexString())
        labels.needsUpdate=true
      }
      // Limit the backswing to the half-hand of clearance behind the hook.
      const sway=active&&!reduce&&p.age<1.24?p.power*exp(-4.7*p.age)*sin(.13+15*p.age):0
      if(p===bell) {
        // A taut rope keeps the mouth forward until release. The heavy
        // bronze swings slowly while the striker keeps moving inside it.
        const moving=active&&!reduce&&Number.isFinite(p.age)
        const pull=moving&&held?.32*(1-exp(-12*p.age)):0
        const arc=moving?p.power*exp(-3.4*p.age)*sin(.23+13*p.age):0
        p.pan.rotation.set(-pull-.61*Math.abs(arc),.08*arc,.082*arc)
        p.clapper.rotation.x=moving?.34*p.power*exp(-2.9*p.age)*sin(22*p.age)-pull*.8:0
        p.clapper.rotation.z=-.26*arc
      }else p.pan.rotation.set(-.36*sway,(p.lane%2?1:-1)*.19*sway,(p.lane<2?-1:1)*.136*sway)
      p.ring.visible=p.mark.visible=!!state
      if(state) {
        const glyph=state==='miss'?'miss':held?'held':guard?'guard':'strike'
        if(p.glyph!==glyph) {
          p.mark.material.map=stamp(k,glyph)
          p.glyph=glyph
        }
        const flare=justHit && !p.miss && flashes?max(0,1-p.age/.35):0
        p.ring.material.opacity=state==='cue'?.65:1
        p.ring.scale.setScalar(1+(reduce?0:flare*.58))
      }
    }
    // A retry starts a new musical count-in without relocating the camera.
    blend=active?reduce?1:min(1,max(blend,(lesson.elapsed??1)/.8)):reduce?0:max(0,blend-step/.55)
    if(!blend)return
    const progress=blend*blend*(3-2*blend)
    const pitch=.405,d=15.25
    const {position:v}=camera
    v.x+=(-.53-v.x)*progress
    v.y+=(1.38+sin(pitch)*d-v.y)*progress
    v.z+=(-2.82+cos(pitch)*d-v.z)*progress
    camera.rotation.x+=(-pitch-camera.rotation.x)*progress
    const extra=max(0,(settings.laneWidth??.81)-1)
    camera.zoom+=(min(1,camera.aspect/(1.69+.55*extra))-camera.zoom)*progress
  }
  // Offset the projection without turning the billboard silhouettes. The same
  // camera is passed to the roster, so contact shadows and culling still agree.
  function lens(camera) {
    if(!blend)return
    camera.projectionMatrix.elements[8]=-.387*blend*blend*(3-2*blend)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  }
  return {point,pose,hit,reset,update,lens}
}
