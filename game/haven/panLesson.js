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
function skillet(k,lane,labels) {
  const {T,keep,hoop,beam,box,quad,tri}=k
  const x=(lane-1.5)*.872,r=.377-.028*lane,y=-.668+.054*lane
  const copper=['#b84b2c','#e1723c','#cb5936','#ec883b'][lane]
  beam([x,2.72,-4.351],[x,2.952,-4.647],.048,brass)
  box(x,1.117,-4.553,.657,.502,.174,brass)
  quad([x-.3,.912,-4.457],[x+.3,.912,-4.457],[x+.3,1.322,-4.457],[x-.3,1.322,-4.457],
    '#ffffff',labels,[lane/4,0,(lane+1)/4,1])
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
  pan.position.set(x,2.69,-4.369)
  const size=r*1.30
  const mark=new T.Mesh(keep(new T.PlaneGeometry(size,size)),
    keep(new T.MeshBasicMaterial({map:stamp(k,'strike'),alphaTest:.45})))
  mark.position.set(0,y,.218)
  mark.visible=false
  pan.add(mark)
  const ring=new T.Mesh(keep(new T.RingGeometry(r*.732,r*.833,32)),
    keep(new T.MeshBasicMaterial({transparent:true,depthWrite:false})))
  ring.position.set(0,y,.206)
  ring.visible=false
  pan.add(ring)
  return {pan,ring,mark,age:Infinity,key:'',state:'',ink:''}
}

export function mountPans(k,ctx) {
  const labels=k.texture('Four hooks',128,22,()=>{})
  const g=labels.image.getContext('2d')
  const lanes=keys.map((_,i)=>skillet(k,i,labels))
  const legend=ctx.modules['haven/settings.js'].legend
  let blend=0,gesture='idle',reaction=0,reduce=false,practising=false
  function reset() {
    gesture='idle'
    reaction=0
    for(const p of lanes){
      p.pan.rotation.set(0,0,0)
      p.age=Infinity
      p.ring.visible=p.mark.visible=p.held=p.fresh=false
    }
  }
  function hit(event) {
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
      npcs:npcs.map(p=>p.id==='cook'?{...p,yaw:.84,action:reduce?'idle':reaction?gesture:'tap'}:p)
    }
  }
  function update(dt,view,camera) {
    const lesson=view.lesson,active=!!lesson?.active
    if(practising&&!active)reset()
    practising=active
    const settings=ctx.state?.settings?.haven??{}
    const bindings=lesson?.labels??(ctx.state?.gamepad?pad:settings.bindings?.[4]??keys)
    const next=active?lesson.upcoming:null
    reduce=!!(view.reduceMotion || lesson?.reduceMotion)
    const flashes=!(view.reduceFlashes || lesson?.reduceFlashes)
    const step=lesson?.paused?0:min(.1,max(0,dt))
    reaction=max(0,reaction-step)
    for(const [i,p] of lanes.entries()){
      if(!p.fresh)p.age+=step
      p.fresh=false
      const preview=next?.lane===i && next.inMs<760
      const justHit=active && p.age<.38
      const held=active && p.held
      const state=held?'held':justHit?p.miss?'miss':'hit':preview?'cue':''
      const guard=justHit||held?p.guard:next?.defense
      const ink=!state?'':guard?settings.colorblind?'#ffbf45':settings.defenseColor??'#ff766c':
        settings.colorblind?'#61dcff':settings.offenseColor??'#51ceff'
      const key=bindings[i]??keys[i]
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
        keycap(g,i,face,!lit&&state==='hit'?'cue':state,'#'+tint.getHexString())
        labels.needsUpdate=true
      }
      // Limit the backswing to the half-hand of clearance behind the hook.
      const sway=active&&!reduce&&p.age<1.24?p.power*exp(-4.7*p.age)*sin(.13+15*p.age):0
      p.pan.rotation.set(-.36*sway,(i%2?1:-1)*.19*sway,(i<2?-1:1)*.136*sway)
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
