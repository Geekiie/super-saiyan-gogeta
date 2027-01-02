// Reedwake Causeway, the Latch lookout and the chain drum. The animation clock controls only visuals. Every
// judgement spawns an impact immediately, even during a dense handstream.
const {sin,cos,PI,exp,pow,min,max}=Math
const clamp=x=>max(0,min(1,x))
const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
const mix=(a,b,r)=>a+(b-a)*r
const PPM=36

export function createDuellists(ctx,scene,camera,encounter='bellhart') {
  const {THREE:T,modules}=ctx
  const heads=modules['haven/headAtlas.js'].createHeads(ctx)
  const {createRaster}=modules['haven/spriteRaster.js']
  const {drawKeeper,keeperColors,partnerColors,restingAngle}=modules['haven/spriteKeeper.js']
  const windray=encounter==='windray'
  const dredger=encounter==='dredger'
  const opponent=modules[dredger?'haven/spriteDredger.js':windray?'haven/spriteWindray.js':'haven/spriteBellhart.js']
  const colors=dredger?opponent.dredgerColors:windray?opponent.windrayColors:opponent.hartColors
  const group=new T.Group()
  group.name=dredger?'Bell keepers and Dredger':windray?'Bell keepers and Windray':'Bell keepers and Bellhart'
  scene.add(group)
  const resources=new Set()
  function own(resource){resources.add(resource);return resource}
  function mesh(geo,material) {
    const m=new T.Mesh(own(geo),own(material))
    group.add(m)
    return m
  }
  function haloMap() {
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=64
    const c=canvas.getContext('2d')
    const g=c.createRadialGradient(32,32,0,32,32,32)
    for(const [stop,col] of [[0,'#fff'],[.24,'#ffffffa0'],[.59,'#ffffff38'],[1,'#ffffff00']])g.addColorStop(stop,col)
    c.fillStyle=g
    c.fillRect(0,0,64,64)
    return own(new T.CanvasTexture(canvas))
  }
  const halo=haloMap()
  function makeActor(id,palette,artist,w,h,ox,oy,r,z,shadowWidth) {
    const sheet=createRaster(T,w,h,ox,oy,palette)
    const map=own(sheet.texture)
    const rect=new T.PlaneGeometry(w/PPM,h/PPM)
    rect.translate((w*.5-ox)/PPM,(oy-h*.5)/PPM,0)
    const material=new T.MeshLambertMaterial({map,alphaTest:.5,
      // Preserve the authored palette against the low sunset, while a
      // fraction of reflected light binds it to the causeway lighting.
      color:new T.Color(.34,.34,.34),emissive:new T.Color(.78,.76,.8),emissiveMap:map,
      side:T.DoubleSide,fog:false})
    const sprite=mesh(rect,material)
    sprite.name=id
    sprite.receiveShadow=true
    sprite.scale.setScalar(r)
    const ground=mesh(new T.PlaneGeometry(shadowWidth,.88),
      new T.MeshBasicMaterial({map:halo,color:0x28162e,transparent:true,opacity:.78,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}))
    ground.rotation.x=-PI/2
    ground.renderOrder=2
    // Project the actual cutout onto the paved surface. This works in the
    // streamed background pass as well as on systems without shadow maps.
    const projection=rect.clone().applyMatrix4(new T.Matrix4().set(
      1,.24,0,0, 0,0,1,0, 0,.52,0,0, 0,0,0,1))
    const cast=mesh(projection,new T.MeshBasicMaterial({map,color:0x241735,opacity:.4,
      side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true}))
    cast.scale.setScalar(r)
    cast.renderOrder=1
    const ghost=mesh(rect,new T.MeshBasicMaterial({map,color:0x5be6f9,transparent:true,opacity:0,depthWrite:false,fog:false}))
    ghost.scale.copy(sprite.scale)
    ghost.renderOrder=3
    ghost.visible=false
    return {sprite,ground,ghost,cast,z,r,elapsed:10,defense:false,miss:false,hurt:0,
      channel:r,texture:map,
      x:0,move:0,strike:0,frame:-1,angle:-.48,held:new Map(),weapon:'longsword',
      changeLook(look){
        if(look===this.look)return
        const style=look&&modules['haven/appearance.js']?.resolveLook(ctx,look)
        sheet.recolor(style?.palette??palette)
        this.head=style?.heads
        this.look=look
        this.frame=-1
      },
      paint(pose) {
        if(this.head)pose.heads=this.head
        pose.relic=this.relic
        return sheet.draw(artist,pose)
      }}
  }
  const keeper=makeActor('Keeper',keeperColors,drawKeeper,168,130,76,116,1,.06,1.96)
  const ally=makeActor('Partner',partnerColors,drawKeeper,168,130,76,116,.98,-1.65,1.87)
  const foe=dredger?makeActor('Dredger',colors,opponent.drawDredger,208,170,106,155,1,-.06,4.5):
    makeActor(windray?'Windray':'Bellhart',colors,
    windray?opponent.drawWindray:opponent.drawBellhart,166,164,94,151,1,-.06,3.38)
  const prop=makeActor(dredger?'Sun link':windray?'Torn net':'Ferry bell',colors,
    dredger?opponent.drawLink:windray?opponent.drawTornNet:opponent.drawLooseBell,32,32,16,16,1,.12,.71)
  const hart=dredger||windray?null:foe,bell=hart&&prop
  prop.ground.scale.y=.5
  // The ferry surfaces only on a winning Full Combo. A reflected cutout
  // fits over the causeway's static water capture without another pass.
  let hull,ferry,mirror,drawFerry
  if(hart) {
    const art=modules['haven/spriteFerry.js']
    drawFerry=art.drawFerry
    hull=createRaster(T,136,88,68,84,art.ferryColors)
    ferry=mesh(new T.PlaneGeometry(5.44,3.52).translate(0,1.6,0),
      new T.MeshBasicMaterial({map:own(hull.texture),transparent:true,depthWrite:false,fog:false}))
    mirror=mesh(new T.PlaneGeometry(5.7,10,1,36).translate(0,-5,0),
      new T.MeshBasicMaterial({map:hull.texture,transparent:true,depthWrite:false,
        side:T.DoubleSide,forceSinglePass:true,fog:false,color:0x70dacf}))
    mirror.rotation.x=-PI/2
    const waterUV=mirror.geometry.getAttribute('uv')
    for(let i=0;i<waterUV.count;i++)waterUV.setY(i,1-waterUV.getY(i))
    ferry.name='The Halfpenny'
    ferry.renderOrder=1
    ferry.visible=mirror.visible=false
  }
  const impacts=[]
  let time=0,finishAge=0,ending=null,lastPhase='',reduced=false,quiet=false
  let lastHit=10,dive=10,nextFrame=0,fullCombo=false,stance=1,linked=false
  const attacks=[
    {load:-1.44,follow:.51,arm:1,curve:-.52,reach:49,depth:1.46,press:4}, // cut
    {load:.56,follow:-1.25,arm:-6,curve:.73,reach:48,depth:1.44,press:-3}, // rising
    {load:-.68,follow:-.19,arm:-2,curve:.02,reach:53,depth:1.72,press:3}, // thrust
    {load:.5,follow:-.74,arm:-4,curve:.52,reach:49,depth:1.31,press:1}, // return
    {load:-1.45,follow:.49,arm:-2,curve:-.27,reach:51,depth:1.5,press:2}, // airborne
    {load:.31,follow:-1.15,arm:-7,curve:.64,reach:49,depth:1.64,press:-1}, // riposte
  ]
  // Alternate rising and descending cuts. The previous swing's follow-
  // through becomes the start pose for the next, even at high densities.
  function choose(o,lane) {
    if(o.defense && !o.miss)return 5
    const next=(o.strike+(lane??0)*2)%attacks.length
    return next===o.attack?(next+1)%attacks.length:next
  }
  function poseActor(o,x,y,motion,pose,flash=0){
    o.sprite.visible=o.ground.visible=o.cast.visible=true
    o.sprite.position.set(x,y+.018,o.z)
    o.sprite.quaternion.copy(camera.quaternion)
    o.ground.position.set(x,.017,o.z+.03)
    o.ground.material.opacity=.71-.33*clamp(y)
    o.ground.scale.set(1+y*.2,1+y*.33,1)
    o.cast.position.set(x+y*.24,.004,o.z+.52*y)
    o.cast.material.opacity=.39-.14*clamp(y)
    if(o===keeper||o===ally||o===hart)flash*=intensity
    o.sprite.material.emissive.setRGB(.78+.68*flash,.76+.47*flash,.8+.16*flash)
    if(o.frame!==nextFrame || o.elapsed===0 || (pose.footTravel!=null && Math.abs(pose.footTravel-(o.plantedAt??0))>.85)) {
      o.plantedAt=pose.footTravel
      o.tip=o.paint(pose)
      o.frame=nextFrame
    }
    const trail=intensity>0 && !reduced && Math.abs(motion)>.03
    o.ghost.visible=trail
    if(trail) {
      o.ghost.position.set(x-motion,y+.015,o.z-.08)
      o.ghost.quaternion.copy(camera.quaternion)
      o.ghost.material.opacity=clamp(Math.abs(motion)*1.26)*.35*intensity
    }
    o.x=x
  }
  // Shards, stars and pinprick glints share one dynamic draw.
  const geo=new T.BufferGeometry()
  const pos=new T.BufferAttribute(new Float32Array(24000*3),3).setUsage(T.DynamicDrawUsage)
  const tint=new T.BufferAttribute(new Float32Array(24000*4),4).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',pos);geo.setAttribute('color',tint)
  const light=mesh(geo,new T.MeshBasicMaterial({transparent:true,depthWrite:false,
    side:T.DoubleSide,vertexColors:true,forceSinglePass:true,fog:false}))
  light.frustumCulled=false
  light.renderOrder=5
  const color=n=>new T.Color(n)
  const aqua=color(0x6fffe4),ice=color(0x40baf9),gold=color(0xffb736),red=color(0xff5538)
  const ember=color(0xff7142),white=color(0xfff7da),violet=color(0xcbb5ff)
  // The batch is shared. Switch opacity at each owner boundary so one
  // player's preference never alters another's simulation or input.
  let count=0,personal=1,party=1,enemy=1,intensity=1
  function point(x,y,z,c,alpha) {
    if(intensity)solidPoint(x,y,z,c,alpha*intensity)
  }
  function solidPoint(x,y,z,c,alpha) {
    if(count>=pos.count)return
    pos.setXYZ(count,x,y,z)
    tint.setXYZW(count++,c.r,c.g,c.b,clamp(alpha))
  }
  function lozenge(x,y,z,angle,len,width,c,alpha=1) {
    if(intensity)solidLozenge(x,y,z,angle,len,width,c,alpha*intensity)
  }
  function solidLozenge(x,y,z,angle,len,width,c,alpha=1) {
    const dx=cos(angle),dy=sin(angle)
    const ax=x-dx*len,ay=y-dy*len,bx=x+dx*len,by=y+dy*len
    for(const sign of [-1,1]) {
      solidPoint(ax,ay,z,c,alpha*.32)
      solidPoint(bx,by,z,c,alpha)
      solidPoint(x+dy*width*sign,y-dx*width*sign,z,c,alpha)
    }
  }
  function gleam(x,y,z,s,c,alpha=1){
    lozenge(x,y,z,0,s*.8,s*.15,c,alpha)
    lozenge(x,y,z,PI*.5,s,s*.14,c,alpha)
    lozenge(x,y,z,0,s*.32,s*.24,white,alpha)
  }
  function sweep(x,y,z,angle,span,r,w,c,opacity) {
    for(let i=0;i<24;i++){
      const a=i/24,b=(i+1)/24
      const ax=cos(angle+a*span),ay=sin(angle+a*span)
      const bx=cos(angle+b*span),by=sin(angle+b*span)
      const u=r-w*sin(a*PI),v=r-w*sin(b*PI)
      point(x+ax*r,y+ay*r,z,c,opacity)
      point(x+ax*u,y+ay*u,z,c,opacity*.07)
      point(x+bx*r,y+by*r,z,c,opacity)
      point(x+bx*r,y+by*r,z,c,opacity)
      point(x+ax*u,y+ay*u,z,c,opacity*.07)
      point(x+bx*v,y+by*v,z,c,opacity*.07)
    }
  }
  const rig={T,camera,foe,prop,own,mesh,halo,createRaster,poseActor,point,solidPoint,solidLozenge,lozenge,gleam,sweep}
  const flight=dredger?modules['haven/dredgerEffects.js'].createBreach(rig):
    windray?modules['haven/rayEffects.js'].createFlight(rig):null
  const lights=Array.from({length:hart?3:0},()=> {
    const mat=own(new T.SpriteMaterial({map:halo,color:0x52f4dd,transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending}))
    const sprite=new T.Sprite(mat)
    sprite.renderOrder=4;group.add(sprite)
    return sprite
  })
  function spirits(){
    for(let j=0;j<lights.length;j++) {
      const rate=reduced?.12:1
      const a=time*rate*(1.02+j*.18)+j*2
      const x=hart.x+cos(a)*(1.44+j*.13)
      const y=1.63+.65*j+sin(a*1.5)*.18
      const z=hart.z+sin(a)*.53
      const radius=.094+.022*sin(a*2)
      const alpha=ending==='rescue'?1-ease(finishAge-.44):
        ending==='retreat'?1-ease((finishAge-.8)/1.35):1
      const sprite=lights[j]
      sprite.position.set(x,y,z)
      sprite.scale.setScalar(radius*5.5)
      sprite.material.opacity=alpha*.72*enemy
      sprite.visible=enemy>0
      gleam(x,y,z,radius,aqua,alpha)
      for(let i=1;i<6;i++)lozenge(
        hart.x+cos(a-i*.022)*(1.44+j*.13),y+.03*i+sin(i*.6+a)*.034,z,-a*.25,
        .023,.018,aqua,alpha*(1-i/6))
    }
  }
  function strike(event) {
    if(ending!=null)return
    const o=event.remote?ally:keeper
    const miss=event.grade==='miss'
    if(event.phase==='head' && !miss)o.held.set(event.lane,!!event.defense)
    else o.held.delete(event.lane)
    // Multiple notes in one chord add sparks without restarting a swing.
    const chord=o.elapsed<.068 && o.defense===!!event.defense && o.miss===miss
    if(!chord) {
      for(const old of impacts)if(old.remote===!!event.remote)old.replaced=true
      o.previousGrip=o.tip&&Math.atan2(o.tip.gripY-o.tip.y,o.tip.x-o.tip.gripX)
      o.attack=choose(o,event.lane)
      // A partner has no local preview of incoming notes. Let the hammer's
      // first weight shift carry it upwards once, even in a long roll.
      const weight=o.elapsed>.42&&event.remote&&o.weapon==='hammer'
      o.strike++
      o.dodge=!!event.defense && o.strike%3!==1
      // A high leap clears the antlers. On the return stroke the keeper
      // slips under them. A fast follow-up never cancels a jump in flight.
      o.duck=o.dodge&&o.strike%3===0
      if(!miss&&!reduced&&(o.vaultAge??1)>=(o.flightTime??0)) {
        const leap=!event.defense&&o.attack===4&&o.weapon!=='hammer'
        const spring=o.dodge&&!o.duck
        if(spring||leap||weight&&!event.defense) {
          o.vaultAge=0
          o.flightTime=spring?.30:leap?.26:.23
          o.apex=spring?.65:leap?.72:.44
        }
      }
      o.from=o.angle
      o.elapsed=0
      o.defense=!!event.defense
      o.miss=miss
      o.hurt=o.miss && o.defense?1:0
      if(o.defense){
        if(dive>.085)foe.sweep=o.duck
        dive=0
      }
      if(!o.miss && !o.defense)lastHit=0
    }
    const phase=event.lane+o.strike*1.61
    impacts.push({age:0,phase,miss,defense:o.defense,evade:o.dodge&&!miss,chord,
      remote:!!event.remote,weapon:o.weapon,direction:o.strike%2?1:-1,
      perfect:event.grade==='perfect',attack:o.attack,angle:attacks[o.attack].curve,
      ghost:event.ghost,bonus:event.bonus})
    if(impacts.length>14)impacts.shift()
  }
  function finish(won,survived=false,duet) {
    ending=won?'rescue':survived?'retreat':'defeat'
    // Only the accepted joint result can award the shared crossing. A
    // partner's presence or a local full combo isn't a duet verdict.
    linked=won && duet?.paired===true
    fullCombo=linked && duet.fullCombo===true
    finishAge=0
    keeper.held.clear()
    ally.held.clear()
    if(linked){
      for(const o of [keeper,ally]){
        o.from=o.angle
        o.launch=o.move
        o.attack=o===keeper?1:4
        o.defense=o.dodge=o.miss=false
        o.elapsed=o.hurt=0
      }
      dive=lastHit=10
    }else if(won){
      keeper.from=keeper.angle
      keeper.attack=1
      keeper.defense=keeper.miss=false
      keeper.elapsed=0
      keeper.hurt=0
      dive=lastHit=10
    }
  }
  // A bowed note keeps drawing a bright thread between blade and brass.
  // Key releases and broken holds both cut their own thread immediately.
  function sustain(o,x,y) {
    if(!o.tip)return
    const {x:ox,y:oy,z:oz}=edgePose(o)
    for(const [lane,guard] of o.held) {
      const ink=guard?gold:o===ally?violet:aqua
      const dx=flight?.knot.x??foe.x-.94,dy=(flight?.knot.y??1.21)+.09*lane,dz=foe.z+.17
      let px=ox,py=oy,pz=oz
      for(let j=1;j<=20;j++){
        const u=j/20,wave=sin(PI*u)
        const tx=mix(ox,dx,u),tz=mix(oz,dz,u)
        const ty=mix(oy,dy,u)+wave*(guard?-.33:.31)+(reduced?0:wave*sin(time*9-u*9+lane)*.04)
        point(px,py+.013,pz,ink,.95)
        point(px,py-.013,pz,ink,.49)
        point(tx,ty+.013,tz,ink,.95)
        point(tx,ty+.013,tz,ink,.95)
        point(px,py-.013,pz,ink,.49)
        point(tx,ty-.013,tz,ink,.49)
        if(!reduced && (Math.floor(time*31)+lane)%20===j-1)gleam(tx,ty,tz,.091,white)
        px=tx;py=ty;pz=tz
      }
      gleam(dx,dy,dz,.11,ink)
      gleam(ox,oy,oz,.15,ink)
    }
  }
  // One planted rising cut and a descending cut from the far rank.
  // The two tips meet on the buckle at 180 ms, then hang for 47 ms.
  // The partner springs back first to clear the near shoulder.
  function jointCut(o,dt,far,rest) {
    const t=finishAge,knives=o.weapon==='daggers',heavy=o.weapon==='hammer'
    const power=reduced?.22:1
    const set=ease(t/.081)
    const strike=ease((t-.076)/.104)
    const arrive=ease((t-(far?.017:.051))/(far?.163:.129))
    const depart=far?ease((t-.227)/.27):ease((t-.39)/.47)
    const thrust=arrive*(1-depart)
    const land=far?ease((t-.474)/.058)*(1-ease((t-.532)/.16)):0
    // Use a ballistic arc either side of the held contact pose. Decouple
    // height from forward travel so the landing has weight.
    const flight=t<.18?clamp((.18-t)/.163):clamp((t-.227)/.27)
    const jump=far&&!reduced?1-flight*flight:0
    // Offsets include the different grips on the rasterized weapons
    // and the pitch of the camera. Keep the near foot on the ground.
    const target=far?(knives?2.38:heavy?2.25:1.82)-(rest+3.53):(knives?1.23:heavy?.91:.5)
    const y=jump*(knives?1.19:heavy?1.415:1.44)
    o.z+=power*thrust*(far?1.07:-.17)
    o.move=mix(o.launch,target*power,arrive)*(1-depart)
    const x=rest+o.move
    const ready=(heavy?(far?-1.14:-.63):knives?.24:far?-.79:-.43)+.04*sin(time*2.8)
    const aim=far?.08:knives||heavy?-1.07:-.86
    const load=mix(o.from,far?-.89:.35,set)
    const follow=mix(aim,far?.41:-1.36,ease((t-.224)/.114))
    const release=ease((t-(far?.33:.385))/(far?.35:.45))
    const angle=mix(mix(load,follow,strike),ready,release)
    o.angle=reduced?mix(mix(o.from,ready,set),angle,power):angle
    const accent=power*(1-release)
    const pose={
      heads,partner:far,stance,attack:o.attack,swing:max(-.02,t-.075),
      guard:false,evade:false,reduced,miss:false,fall:0,
      t:time*(reduced?.4:1)+(far?2:0),blink:false,
      lean:2+power*thrust*(far?3:4),
      drop:1.25*sin(time*3.5+(far?2:0))*(1-thrust)+
        power*(land*7+set*(1-strike)*4+thrust*(far?4:heavy?-4:knives?-1:3)),
      wake:power*thrust,step:power*thrust,arm:(far?3:knives?-21:-15)*strike*accent,
      angle:o.angle,reach:49+4*accent,together:true,weapon:o.weapon
    }
    poseActor(o,x,y,0,pose)
    ribbon(o,far,true)
    if(far && !quiet && t>=.497 && t<.71){
      const u=(t-.497)/.213
      for(let i=0;i<7;i++){
        const d=(i%2?1:-1)*(.24+u*(.38+.11*i))
        const h=(.07+.046*(i%3))*4*u*(1-u)
        lozenge(x+d,.04+h,o.z+.13,d*(1-2*u),.1,.016,i%2?violet:gold,1-u)
      }
    }
    o.elapsed+=dt
  }
  function animateKeeper(o,dt,view,remote) {
    const palette=view.spectating && !remote?ally.texture:o.texture
    if(o.sprite.material.map!==palette){
      o.sprite.material.map=o.sprite.material.emissiveMap=o.cast.material.map=o.ghost.material.map=palette
      o.frame=-1
    }
    const relic=remote||view.spectating?view.partnerRelic:view.relic
    if(o.relic!==relic){o.relic=relic;o.frame=-1}
    const weapon=(remote && view.partnerWeapon)||view.weapon||'longsword'
    if(weapon!==o.weapon) {
      o.weapon=weapon
      o.frame=-1
    }
    if(o.stroke)o.stroke.visible=false
    if(view.idle || remote&&(!view.peer || view.reconnecting)){
      if(remote && view.reconnecting){
        // Preserve the duet framing while the second seat reconnects.
        // Return to guard instead of reviving an interrupted strike.
        o.elapsed=o.vaultAge=10
        o.hurt=o.move=0
        o.dodge=o.miss=o.defense=false
        o.frame=-1
      }
      o.sprite.visible=o.ground.visible=o.cast.visible=o.ghost.visible=false
      o.held.clear()
      return
    }
    o.r=mix(.897,o.channel,stance)
    for (const piece of [o.sprite,o.cast,o.ghost]) piece.scale.setScalar(o.r)
    // Start the second keeper on the far edge of the watch, clear of
    // the local silhouette while the camera swings down from above.
    const rest=remote?mix(-3.27,flight?-3.73:-3.53,stance):(view.peer?mix(-2,-1.79,stance):-2)
    o.z=remote?mix(-1.28,-1.65,stance):(view.peer?mix(.06,.49,stance):.06)
    if(linked && finishAge<.9)return jointCut(o,dt,remote,rest)
    const e=o.elapsed
    const action=attacks[o.attack??0]
    const knives=weapon==='daggers',heavy=weapon==='hammer'
    const fall=ending==='defeat'?ease(finishAge*2.9):0
    const final=ending==='rescue' && !remote && !linked
    const anticipation=!remote && !reduced && ending===null && view.upcoming && view.upcoming.inMs>=-130 ?
      1-ease(view.upcoming.inMs/235):0
    const recovery=1-ease((e-(heavy?.18:knives?.07:.105))/(knives?.2:.26))
    const power=reduced?.28:1
    const burst=recovery*power
    const incoming=!!view.upcoming?.defense
    const guard=o.defense && !o.miss
    const evade=guard && o.dodge
    const low=evade&&o.duck
    const bounce=ease((e-.058)/.093)*(1-ease((e-.151)/.155))
    const target=fall?0:o.miss?-.47:o.defense?(low?.23:evade?-.71:.24-.31*bounce):
      action.depth+(knives?.45:heavy?.16:0)-bounce*(heavy?.1:knives?.34:.19)
    // A gathered step rolls off the rear toe. The leading heel plants
    // before the blade completes its follow-through.
    const lead=anticipation*(1-ease((.29-e)/.17))
    const coil=lead*(1-lead)*4
    const preStep=anticipation*(incoming?-.05:knives?1.35:1.07)-coil*.34
    const leap=flight?(knives?1.6:heavy?1.27:1.25):(knives?1.44:1.18)
    // With different arrangements the rear player can lunge while the
    // lead is holding still. Keep both profiles clear at that crossing.
    const line=remote?min(target,.53+keeper.move*.64):target
    const goal=final?leap*power*(1-ease((e-.28)/.42)):
      mix(preStep,line,1-ease((e-(heavy?.16:evade?.14:.102))/(knives?.19:.27)))*power
    const old=o.move
    // Bound the root's maximum stride per second, particularly on an
    // unexpected strike. The arm and impact still answer immediately.
    const stride=knives?36:30
    const maxStep=stride*o.r/PPM*dt*(evade?14:remote?10:12)
    const push=(goal-old)*(1-exp(-dt*(e<.1?37:21)))
    // The rescue is an authored aerial cut with its own timing. The
    // blade must reach the tether at the exact frame the net comes free.
    o.move=final?mix(old,goal,1-exp(-dt*(e<.1?39:17))):old+min(maxStep,max(-maxStep,push))
    const move=o.move
    const travel=clamp(move/1.18)
    if(remote&&!ending)o.z-=.69*travel
    const overhead=remote&&heavy&&!o.defense&&!o.miss
    const recoil=heavy&&e<.32?ease((e-.06)/.12)*(1-ease((e-.19)/.14)):0
    const angle=low?.32:evade?-1.21+.73*bounce:guard?-1.41+.28*bounce:o.miss?.56:overhead?-.88-.31*recoil:
      heavy?.24-.58*recoil:knives?(o.strike%2?-1.16+.48*bounce:.54-.41*bounce):
      action.follow+(action.follow<0?.23:-.22)*bounce
    const ready=fall?.38:restingAngle(weapon,time,remote)
    const prep=incoming?-1.03:heavy?-1.35:knives?(o.strike%2?-.83:.45):attacks[choose(o,view.upcoming?.lane??0)].load
    const drive=guard||o.miss?ease((e+.025)/.102):ease((e+.037)/(heavy?.128:knives?.078:.106))
    const follow=mix(o.from??ready,angle,drive)
    o.angle=mix(mix(ready,prep,anticipation),follow,recovery)
    o.angle=mix(o.angle,.43,fall)
    if(final){
      // Hold the hooked edge on the float until it drops, allowing
      // the contact pose to survive a low refresh rate.
      const up=mix(.49,-1.37,ease((e-.06)/(flight?.108:.123)))
      o.angle=mix(up,-.24,ease((e-.27)/.39))
    }
    const bob=sin(time*3.5+(remote?2:0))
    const height=flight?(knives?.49:heavy?.35:.08):(knives?.8:.51)
    const age=o.vaultAge??1
    o.vaultAge=age+dt
    const u=clamp(age/(o.flightTime||1))
    const vault=reduced?0:(o.apex||0)*4*u*(1-u)
    const landing=age-(o.flightTime||0)
    const settle=reduced||!o.apex?0:ease((landing+.026)/.057)*(1-ease((landing-.031)/.098))
    const y=final?height*power*sin(PI*clamp(finishAge/.45)):
      vault*(1-fall)
    if(!ending&&!remote&&!reduced)o.z+=.23*vault+.19*burst*low
    const x=rest+move
    const compress=guard?(low?8:evade?-1:4):heavy?6:action.press
    const lean=2+travel*5.5+burst*(low?4:evade?-8:guard?-4:o.miss?-7:0)-lead*2.8
    const pose={
      heads,partner:remote||view.spectating,
      stance,attack:o.attack??0,swing:e,guard,evade,duck:low,reduced,miss:o.miss,
      t:time*(reduced?.4:1)+(remote?2:0),blink:fall>.5||(time+1.1+(remote?1.9:0))%4.1<.083,
      lean:final?2+travel*6:mix(lean,8,fall),
      drop:final?bob*1.25+travel*(heavy?6:3):mix(min(8,bob*1.15+compress*burst+settle*5+coil*4+lead*1.75),13,fall),
      wake:travel+burst*.4+vault*.54,step:travel,arm:(overhead?-24:guard?low?1:-11:action.arm)*burst-5*lead+fall*5,
      footTravel:!ending&&!reduced&&stance>.98?move*PPM/o.r:undefined,stride,
      angle:o.angle,reach:mix(49,action.reach,burst),fall,together:view.peer,weapon
    }
    poseActor(o,x,y,dt?Math.sign(move-old)*min(.36,Math.abs(move-old)/dt*.036):0,pose,quiet?0:o.hurt*burst)
    if(!reduced&&!ending&&o.apex&&landing>=0&&landing<.165){
      const v=landing/.165
      for(let i=0;i<8;i++){
        const sign=i%2?1:-1
        const d=.24+(.43+.082*i)*v
        const h=.035+(.04+.032*(i%4))*4*v*(1-v)
        lozenge(x+sign*d,h,o.z+.07,sign*.35*(1-2*v),.105*(1-v),.023,
          i%3===0?gold:white,(1-v)*.76)
      }
    }
    if (view.spectating&&!remote) o.tip=ally.paint(pose)
    ribbon(o,remote,final)
    if(o.held.size)sustain(o,x,y)
    else if(!quiet && Math.abs(bob)>.7 && !burst && !fall && o.tip) {
      const tip=edgePose(o)
      gleam(tip.x,tip.y,tip.z,.072,white,(Math.abs(bob)-.7)*2.8)
    }
    o.elapsed+=dt
  }
  function edgePose(o) {
    const k=o.r/PPM,pitch=camera.rotation.x
    const {x,y}=o.tip
    return {x:o.x+x*k,y:o.sprite.position.y+y*k*cos(pitch),z:o.z+.075+y*k*sin(pitch)}
  }
  // A separate pixel cel just behind each fighter stops a smear painting
  // over the face or leaking into the shadow. Keep the drawing on the
  // weapon's pixel grid even as the camera pitches and the keeper lunges.
  const inks={
    longsword:['18328e','125bea','249aff','82efff','e9ffff'],
    hammer:['89213f','e7481a','ff962a','ffdc53','ffffd3'],
    daggers:['074f88','008ca8','05dccc','81ffed','f6fffa'],
    partner:['4b2389','7545da','b78cff','ffc5fb','fffadc'],
  }
  function makeStroke(o) {
    const w=240,h=166,px=90,py=144
    const sheet=createRaster(T,w,h,px,py,{})
    const stroke=mesh(new T.PlaneGeometry(w/PPM,h/PPM).translate((w/2-px)/PPM,(py-h/2)/PPM,-.065),
      new T.MeshBasicMaterial({map:own(sheet.texture),transparent:true,depthWrite:false,fog:false}))
    stroke.name=o.sprite.name+' stroke'
    stroke.renderOrder=3
    stroke.sheet=sheet
    return stroke
  }
  function ribbon(o,remote,finish){
    if(reduced||!intensity||!o.tip||o.miss||o.defense||ending&&!finish)return
    const heavy=o.weapon==='hammer',short=o.weapon==='daggers'
    const age=o.elapsed-(finish?.075:0)
    const life=finish?.34:heavy?.244:short?.159:.211
    if(age<0||age>=life)return
    const stroke=o.stroke??=makeStroke(o)
    const key=remote?'partner':heavy?'hammer':short?'daggers':'longsword'
    if(stroke.ink!==key){
      const [shade,dark,mid,rim,hot]=inks[key]
      stroke.sheet.recolor({shade,dark,mid,rim,hot})
      stroke.ink=key
      stroke.pose=null
    }
    const step=Math.floor(age*48)
    if(stroke.pose!==o.tip||stroke.step!==step||stroke.finish!==finish){
      stroke.pose=o.tip
      stroke.step=step
      stroke.finish=finish
      stroke.sheet.draw(drawStroke,{o,finish,remote,heavy,short,progress:age/life})
    }
    stroke.visible=true
    stroke.scale.copy(o.sprite.scale)
    stroke.quaternion.copy(o.sprite.quaternion)
    stroke.position.copy(o.sprite.position)
    stroke.material.opacity=intensity*(quiet?.26:remote?.79:.9)*(1-ease((age/life-.39)/.61))
  }
  function drawStroke({at,poly,line,dot},{o,finish,remote,heavy,short,progress}){
    const {x,y,gripX:gx,gripY,fx,fy,offAngle,shoulderX:sx,shoulderY:sy}=o.tip
    const gy=-gripY
    const angle=Math.atan2(-y-gy,x-gx)
    const spread=.38+.62*ease((progress+.08)/.41)
    const split=ease((progress-.38)/.62)
    const strength=(finish?1.23:1)*spread*(1-.62*split)
    // Draw a pointed streak between two moving features. Leave narrow
    // slots between the fastest lines so the underlying pose reads.
    function streak(px,py,dx,dy,w,ink,edge){
      at(px,py,Math.atan2(dy,dx))
      const d=Math.hypot(dx,dy)
      poly(ink,0,0,d*.31,-w*.54,d,-w*.26,d*.61,w*.39,d*.36,w*.52)
      if(edge)line(edge,1,0,d*.67,0,w>6?2:1)
    }
    const reach=short?32:heavy?49:Math.hypot(x-gx,-y-gy)+5
    if(!finish&&!heavy&&!short&&o.attack===2){
      // Thrust. Stretch the point into a lance with parallel slips of
      // reflected steel above and below it.
      const dx=cos(angle),dy=sin(angle)
      const tip=reach+26*strength
      for(let i=-2;i<=2;i++){
        const u=tip-(i?12+Math.abs(i)*8:0)
        const v=i*(6+6*split)
        const len=(i?53+8*i:90)*spread
        streak(gx+u*dx-v*dy,gy+u*dy+v*dx,-len*dx,-len*dy,(i?5:22)*strength,
          i?'mid':'dark',i?'rim':'hot')
      }
    }else{
      // The leading edge stays locked to the painted weapon tip. Beyond
      // the hand, three displaced blade impressions fan out into a hooked
      // crescent. Follow the actual loaded angle where possible, extending
      // short rotations for side-on strikes and rapid changes of hand.
      function cut(cx,cy,theta,r,dir,off){
        const loaded=finish?remote?-.89:.38:o.previousGrip??0
        const rotation=dir*(theta-loaded)
        const arc=spread*min(2.52,max(off?1.58:heavy?1.6:short?1.7:finish?2.1:1.87,rotation+.35))
        const width=(heavy?23:off?8:short?12:17)*strength
        const drift=(off?9:heavy?15:short?19:16)*spread
        const tail=split*.42
        // An upward cut skims the stones before it rises. Foreshorten the
        // part of the curve moving toward the ground into the depth axis.
        const floor=y=>y< -16?y:-1-15*exp(-(y+16)/15)
        const pt=(u,d=0)=>{
          const a=theta-dir*arc*u
          const v=r+d+sin(PI*u)*(finish?16:short?8:11)*strength
          return [cx+cos(a)*v-drift*u,floor(cy+sin(a)*v+u*(dir>0?-7:6))]
        }
        at()
        function arcBand(ink,start,end,outer,inner){
          const p=[]
          for(let i=0;i<=18;i++){
            const t=i/18,u=mix(start,end,t)
            p.push(...pt(u,width*outer*(1-t*t)))
          }
          for(let i=17;i>=0;i--){
            const t=i/18,u=mix(start,end,t)
            // Two long tongues on the inside curve.
            const tooth=i===9||i===14?.57:1
            p.push(...pt(u,width*inner*(1-t*t)*tooth))
          }
          poly(ink,...p)
        }
        // Ghost blades sit inside the outer cut like animation multiples.
        for(let i=3;i>0;i--){
          const u=tail+i*.2*(1-tail),a=theta-dir*arc*u
          const [tx,ty]=pt(u)
          const dx=cos(a),dy=sin(a)
          const delta=cx-drift*u-tx,fall=cy-ty
          const len=1-i*.048
          streak(tx,ty,delta*len,fall*len,(heavy?13:6)*strength,'dark','rim')
          if(heavy){
            at(tx-dx*8,ty-dy*8,a)
            poly('mid',-6,-10,3,-9,5,-7,5,9,-5,9)
            line('rim',3,-9,3,9,2)
          }else if(!off){
            at(tx+delta*len,ty+fall*len,a)
            line('mid',0,-4,0,4)
            line('rim',0,-3,0,1)
          }
        }
        at()
        arcBand('shade',tail,1.03,.57,-1.14)
        arcBand('dark',tail,.99,.47,-.97)
        arcBand('mid',tail,.94,.42,-.58)
        arcBand('rim',tail,.90,.34,-.21)
        arcBand('hot',tail,.79,.22,-.05)
        arcBand('mid',tail+.13,1.07,.95,.78)
        arcBand('rim',tail+.07,.74,-.88,-1.04)
        for(let i=0;i<(off?4:9);i++){
          const u=.08+i*.097+.07*split
          const d=(i%3===0?-1:1)*(width+4+(i%4)*2+split*7)
          line(i%2?'mid':'rim',...pt(u,d),...pt(u+.046,d+1),i%3?1:2)
          dot('hot',...pt(u,d),2,1)
        }
      }
      const dir=finish?remote?1:-1:heavy?1:short?o.strike%2?-1:1:o.attack===0||o.attack===4?1:-1
      if(short)cut(fx,fy,offAngle-.26,30,-dir,true)
      cut(gx,gy,angle,reach,dir,false)
    }
    // Stretch the accelerating forearm and shoulder backwards off the
    // blade. A pair of thin broken contours carries the coat with it.
    const drag=strength*(short?58:47)
    streak(gx,gy,-drag,sy-gy+6,10*strength,'dark','mid')
    streak(sx+4,sy+2,-drag,2,4*strength,'mid','rim')
    streak(sx-1,sy+10,-drag*.73,4,3*strength,'mid')
    streak(sx-6,sy+15,-drag*.74,7,3*strength,'dark','mid')
    streak(sx-8,sy+18,-drag*.47,3,2*strength,'rim')
  }
  function animateBell(){
    if(ending!=='rescue' || finishAge<.18) {
      bell.sprite.visible=bell.ground.visible=bell.cast.visible=false
      return
    }
    const t=finishAge-.18
    // The first descending bell rings off the paving, then settles.
    const y=t<.61?2.14*(1-(t/.61)**2):t<.91?.34*sin(PI*(t-.61)/.30):
      t<1.07?.08*sin(PI*(t-.91)/.16):0
    const angle=(reduced?.08:.58)*cos(17*t)*(1-ease((t-.72)/.45))
    poseActor(bell,.28+.48*ease(t/1.1),y,0,{angle})
    bell.ground.scale.y=.48
    bell.ground.material.opacity=.65*(1-clamp(y*2))
  }
  // Paint an extra cel on the enemy's pixel grid. Keep it separate from
  // the cutout so the streaks cast no shadow and never paint over a face.
  // One sheet serves all three enemies, including the long fluke stroke.
  const smearWidth=274,smearHeight=206,sx=110,sy=184
  const smearInk=hart?['692440','dd4b27','ff9225','ffe582','fffedf']:
    windray?['20236b','1462a5','05d9cf','85ffe6','faffd9']:
      ['642036','c83b2c','ff7712','ffd84f','fff6ce']
  const swath=createRaster(T,smearWidth,smearHeight,sx,sy,{
    rim:smearInk[3],shade:smearInk[0],dark:smearInk[1],mid:smearInk[2],hot:smearInk[4]})
  const smear=mesh(new T.PlaneGeometry(smearWidth/PPM,smearHeight/PPM)
    .translate((smearWidth/2-sx)/PPM,(sy-smearHeight/2)/PPM,-.067),
    new T.MeshBasicMaterial({map:own(swath.texture),transparent:true,depthWrite:false,fog:false}))
  smear.name='Enemy attack smear'
  smear.visible=false
  smear.renderOrder=3
  function drawRush({at,poly,line,dot},age){
    const span=.28+.72*ease((age+.127)/.161)
    const scatter=ease((age+.014)/.21)
    // Split the contours into broken speed lines after contact.
    function quill(tip,dx,dy,bend,w,delay=0){
      const stretch=max(.08,span-delay*.24)
      const rise=(dy-18*scatter)*stretch,run=dx*stretch
      const width=w*stretch*(1-.79*scatter)
      const length=Math.hypot(run,rise)
      const u=-rise/length,v=run/length
      at(tip.x,tip.y)
      function pt(t,d=0){
        const h=4*t*(1-t)*bend*stretch+width*d
        return [Math.round(t*run+u*h),Math.round(t*rise+v*h)]
      }
      function blade(ink,a,b,edge,size){
        const vertices=[]
        for(let i=0;i<=8;i++){
          const t=i/8
          vertices.push(...pt(mix(a,b,t),edge+size*t*(1-t)*1.4))
        }
        for(let i=7;i>0;i--){
          const t=i/8
          vertices.push(...pt(mix(a,b,t),edge-size*t*(1-t)*(i===5?1.2:2.7)))
        }
        poly(ink,...vertices)
      }
      const split=.49*scatter
      blade('shade',-.065+split,.98,.12,.97)
      blade('dark',-.026+split,.91,.11,.81)
      blade('mid',split,.83,.18,.62)
      blade('rim',split,.76,.24,.39)
      blade('hot',split,.56,.28,.21)
      blade('rim',.17+split,.78,-.64,.18)
      blade('mid',.23+split,1.03,-.76,.24)
      blade('hot',.29+split,.84,-.75,.13)
      blade('mid',.25+split,.82,1.02,.24)
      // Advance the flecks along the edge at a stable rate.
      for(let i=0;i<4;i++){
        const t=.08+.168*i+.4*scatter+.09*delay
        const d=(i%2?-1:1)*(1.2+.1*i+scatter)
        line(i%2?'rim':'mid',...pt(t,d),...pt(t+.07,d-.16))
        dot('hot',...pt(t,d),2,1)
      }
    }
    const a=foe.tip
    if(hart){
      quill(a.flank,84,-8,-6,7)
      quill(a.brow,69,-54,-17,13,.23)
      quill(a.crown,91,-25,-10,12,.44)
      quill(a.tip,72,-5,-1,7,.81)
    }else if(windray){
      quill(a.eyes,100,-49,-11,15)
      quill(a.far,75,-39,-9,11,.57)
      quill(a.wing,62,-78,13,16,.3)
    }else{
      quill(a.tail,63,-29,-15,12,.44)
      quill(a.nose,77,-64,-25,17)
      quill(a.wing,50,-18,9,8,.33)
    }
  }
  let lastSmear=-1
  function attackSmear(dt,view){
    smear.visible=false
    if(!enemy||quiet||view.idle||ending||!foe.sprite.visible||!foe.tip)return
    // At high density, let contact win over the next windup. A warning
    // may be a little late while the judgement window is still open.
    const warning=view.upcoming?.defense?-view.upcoming.inMs/1000:-1
    const impact=dive-dt
    const windup=ease((warning+.128)/.113)*(1-ease(warning/.15))
    const after=1-ease((impact-.048)/.168)
    const age=after>=windup?impact:warning
    const strength=max(after,windup)*(1-clamp(view.still??0))
    if(strength<=.01)return
    if(lastSmear!==foe.frame || age===0){
      swath.draw(drawRush,age)
      lastSmear=foe.frame
    }
    smear.visible=true
    smear.material.opacity=enemy*.96*strength
    smear.position.copy(foe.sprite.position)
    smear.quaternion.copy(foe.sprite.quaternion)
  }
  function animateHart(dt,upcoming){
    const t=ending==='rescue'?finishAge:0
    // With stamina remaining, the hart keeps the chain and retreats
    // facing the standing keeper. Reverse its gait for the backsteps.
    const retreat=ending==='retreat'
    const back=retreat?ease((finishAge-.37)/2.1):0
    const trot=retreat&&!reduced?ease((finishAge-.31)/.43):0
    const freed=t>=.18
    const escape=retreat?back:ease((t-1.24)/1.32)
    const bow=ease((t-.48)/.32)*(1-ease((t-.96)/.31))
    const run=retreat?trot*.52:reduced?0:ease((t-1.22)/.23)
    const gait=retreat?-(finishAge-.35)*9.5:(t-1.27)*13
    // When motion is reduced, dissolve the stag in place after its bow.
    // A full-width leap would cross the keeper and the note highway.
    const dissolve=reduced && escape>0
    const material=hart.sprite.material
    if(material.transparent!==dissolve){
      material.transparent=dissolve
      material.depthWrite=!dissolve
      material.alphaTest=dissolve?.005:.5
      material.needsUpdate=true
    }
    material.opacity=dissolve?1-escape:1
    animateBell()
    if(escape===1){
      hart.sprite.visible=hart.ground.visible=hart.cast.visible=hart.ghost.visible=false
      return
    }
    // Rock back on the haunches, kick off, then follow the antlers past
    // the mark. Only the judgement supplies contact and recoil. If a
    // peer has no preview of this swing the same stride limit applies.
    const warning=ending===null && upcoming?.defense && upcoming.inMs>=-130
    const lead=warning?1-ease((upcoming.inMs-40)/278):0
    const charge=warning?1-ease(upcoming.inMs/152):0
    const strength=reduced?.32:1
    const brace=lead*(1-charge)*strength*ease((dive-.175)/.14)
    const strike=max(charge*.85,1-ease((dive-.088)/.29))*strength
    const headbutt=strike*(hart.sweep?.79+.21*ease((dive-.11)/.14):1)
    const freeLift=freed?sin(PI*clamp((t-.18)/.46)):0
    const flinch=1-ease(lastHit/.32)
    const hurt=(flinch+freeLift*.76)*(reduced?.28:1)
    // A stagger starts in the neck. Weight then travels back to the
    // hind feet before the forelegs hit the stones on the next beat.
    const recoil=flinch*ease((lastHit+.015)/.086)*strength
    const stagger=sin(PI*clamp((lastHit-.032)/.203))*strength
    const step=headbutt+hurt*.25-brace*.27
    const target=-1.72*strike+.26*brace+.41*recoil+.18*freeLift*strength
    const old=hart.move
    const maxStride=dt*(strike>.16?17:10)
    hart.move+=max(-maxStride,min(maxStride,(target-old)*(1-exp(-dt*32))))
    const gather=1-stance,stomp=sin(stance*PI)
    const dip=headbutt*.92-brace*.25-hurt*.24+bow*.28-trot*.09+gather*.52-stomp*.21
    const advance=dt?(hart.move-old)/dt:0
    const pace=reduced||ending?0:clamp(Math.abs(advance)/15)
    const pose={t:time*(reduced?.32:1),dip:max(-.33,min(.95,dip)),freed,brace,strike,reduced,
      step:step+stomp*.31,rear:min(.8,hurt*.43+recoil*.3+brace*.45+stomp*.18),fall:bow*.3,
      run:run+.39*pace,gait:ending?gait:-hart.move*3.35,
      blink:bow>.48 || (time+2.8)%5.6<.09}
    hart.z=-.06-(reduced?0:retreat?.63*back:.94*ease((t-1.22)/.46))
    const leap=run*(retreat?.057:.21)*(1+sin(gait))+.145*stagger+.105*brace
    const travel=reduced?0:escape*(retreat?6.8:-11)
    poseActor(hart,2+hart.move+travel+gather*.32,leap,advance*.022,pose,quiet?0:hurt*(1-ease(lastHit/.15)))
    if(!ending&&!reduced&&intensity){
      // Shed amber from the tines on the downswing, and frost from the
      // shoulder on impact. Keep the trails behind the foreground keeper.
      const x=hart.x,z=hart.z-.21
      if(strike>.05)for(let i=0;i<5;i++){
        const v=(i+1)/6
        const a=.39+v*.22
        const length=(.22+.22*sin(v*PI))*strike
        lozenge(x-.95+v*.72,1.72+v*.49+.63*(1-strike),z,a,length,.024,gold,strike*.82)
      }
      if(lastHit<.24)for(let i=0;i<9;i++){
        const u=lastHit/.24,v=i/8
        const a=-.55+v*1.68
        const d=.38+(1-(1-u)**3)*(.53+.21*sin(i*2.1))
        lozenge(x-.93+cos(a)*d,1.38+sin(a)*d-.28*u*u,z,a,.19*(1-u),.027,
          i%3?aqua:white,.86*(1-u))
      }
    }
    hart.cast.material.opacity*=material.opacity
    hart.ground.material.opacity*=material.opacity
    lastHit+=dt;dive+=dt
  }
  function crossing(){
    ferry.visible=mirror.visible=fullCombo && finishAge>.8 && finishAge<3.65
    if(!ferry.visible)return
    const t=finishAge-.8
    const u=ease(t/2.24)
    const appear=ease((t-.37)/.78)*(1-ease((t-2.05)/.8))
    const x=reduced?.43:mix(-.8,.88,u)
    const z=-16
    const y=-1.13+(reduced?0:.023*sin(t*4.5))
    ferry.position.set(x,y,z)
    ferry.material.opacity=appear*(quiet?.81:.94)
    mirror.position.set(x,-1.115,z)
    mirror.material.opacity=appear*.41
    const surface=mirror.geometry.getAttribute('position')
    for(let i=0;i<surface.count;i+=2){
      const v=i/(surface.count-2)
      const warp=.2*v*sin(v*55+(reduced?0:6*t))
      const half=2.74+.37*v
      surface.setX(i,warp-half)
      surface.setX(i+1,warp+half)
    }
    surface.needsUpdate=true
    const frame=reduced?0:Math.floor(t*10)
    if(ferry.userData.frame!==frame){
      hull.draw(drawFerry,frame*.1)
      ferry.userData.frame=frame
    }
    // Loose lights return to the canopy line, one for every soul aboard.
    // With motion reduced, fade the lit ferry into place without flight.
    if(reduced)return
    for(let i=0;i<23;i++) {
      const s=i/22
      const a=(t-.23*s)/(.98+.27*sin(PI*s))
      if(a<=0 || a>=1.13)continue
      const v=ease(a),lift=sin(PI*v)
      const endX=x+.04*mix(-48,42,s)
      const endY=y+.04*(28+4*s-4*sin(PI*s))
      const px=mix(.57,endX,v)+(s-.5)*3.9*lift
      const py=mix(.19,endY,v)+(1.2+.53*sin(1.7*i))*lift
      const pz=mix(.15,z+.09,v)
      const alpha=ease(a/.23)*(1-ease((a-.88)/.25))
      gleam(px,py,pz,.102+v*.028,i%2?gold:aqua,alpha)
      if(!quiet)lozenge(px,py-.04,pz,PI*.5,.18*lift,.025,white,alpha)
    }
  }
  // The four seals follow the feet. Their motion comes from song time so
  // pausing, frame stalls and replays all leave the same visible signature.
  function seal({active,start,time,until}){
    const t=(time-start)/1000
    const strength=min(ease(t/.17),ease((until-time)/460))*(quiet?.56:.89)
    const x=keeper.x,y=keeper.sprite.position.y+.09,z=keeper.z
    const ink=[aqua,ice,ember,gold][active]
    const clock=reduced?0:t
    if(!quiet&&t<.48){
      const a=ease(t/.48)
      for(let i=0;i<8;i++){
        const w=i*PI*.25+.52*a
        const d=.38+.64*a
        lozenge(x+d*cos(w),y+.1+.29*a,z+d*sin(w),w,.14,.043,ink,(1-a)*strength)
      }
    }
    for(let i=0;i<6;i++){
      const p=i*PI/3
      const a=p+(active===2?clock*3.6:clock*1.26)
      const px=x+cos(a)*.64,pz=z+sin(a)*.48
      if(active===0){
        // A string of paired lights follows the keeper like a second shadow.
        const h=.23+.15*sin(a*2)
        gleam(px,y+h,pz,.082,aqua,strength)
        lozenge(px+.09*sin(a),y+h-.03,pz,.34*cos(a),.14,.024,aqua,strength*.63)
      }else if(active===1){
        const u=(i*.381+clock*.48)%1
        const k=strength*sin(PI*u)
        for(let d=0;d<3;d++)lozenge(px,y+u*.85,pz,p+d*PI/3,.099,.022,d?ice:white,k)
      }else if(active===2){
        // Shorten the winding hands until the extra work begins at 700ms.
        const r=quiet?1:ease(t/.7)
        lozenge(px,y+.12,pz,.84,.19-.08*r,.043,ember,strength)
        lozenge(px-.12,y+.11,pz,.84,.09,.023,gold,strength*r)
      }else{
        const h=.14+.08*sin(a*2)
        lozenge(px,y+h,pz,PI*.5,.128,.039,gold,strength)
        lozenge(px,y+h-.04,pz,0,.081,.021,white,strength)
      }
    }
  }
  // The keeper on the far side strikes from outside melee reach. A
  // pair of compression waves travels from the hammer to the creature's
  // moving bell, knot or chain. Keep it behind the near keeper throughout.
  function hammerWave(o,age) {
    if(age>=.18||!o.tip||ending!=null)return
    const tip=edgePose(o)
    const pitch=camera.rotation.x,h=hart?.tip?.chime
    if(!flight&&!h)return
    const tx=flight?.knot.x??hart.x+h.x*hart.r/PPM
    const ty=flight?.knot.y??hart.sprite.position.y-h.y*hart.r/PPM*cos(pitch)
    const tz=flight?.knot.z??hart.z-h.y*hart.r/PPM*sin(pitch)+.07
    const fade=1-ease((age-.07)/.11)
    const separation=tx-tip.x
    if(separation<.24)return
    const a=Math.atan2(ty-tip.y,separation)
    if(!reduced)for(let i=0;i<2;i++){
      const u=(age+.012-i*.032)/.119
      if(u<=0||u>=1)continue
      const x=mix(tip.x,tx,u),y=mix(tip.y,ty,u),z=mix(tip.z,tz,u)
      const r=.33+u*.31,opacity=sin(PI*u)*fade*(quiet?.48:.9)
      const cx=x-cos(a)*r,cy=y-sin(a)*r
      sweep(cx,cy,z,a-.69,1.38,r,.09,i?violet:gold,opacity)
      sweep(cx,cy,z,a-.53,1.06,r+.008,.022,white,opacity)
    }
    if(!quiet)gleam(tx,ty,tz,.18+.094*sin(age*30),gold,fade)
  }
  // A moving stroke leaves the light on the edge until it reaches the
  // creature. The last glint hangs in space while the weapon follows through.
  function bladeContact(e,actor,age) {
    const sign=e.direction
    const windup=e.attack===2?.065:.052
    if(!e.connected) {
      const tip=edgePose(actor)
      const tx=foe.x-(dredger?1.22:windray?.79:.92)
      const head=foe.sprite.position.y+(dredger?1.65:windray?1.38:1.32)
      const separation=Math.hypot(tip.x-tx,(tip.y-head)*.68)
      if(separation<.55||age>=windup) {
        e.connected=true
        // Foreshortened sweeps that fall short leave wisps at the tip.
        // Only actual close passes produce a second contact star.
        e.star=separation<.79&&!e.chord
      }
      e.contact={x:tip.x,y:tip.y,z:tip.z}
    }
    if(!e.star||quiet||e.replaced||age>.21)return
    const {x,y,z}=e.contact
    const v=clamp(age/.21),open=ease(v*1.75),energy=(1-v*v)*(e.perfect?1:.65)
    const angle=sign*.98
    const radius=.16+.71*open
    for(const side of [-1,1]){
      const a=angle+(side<0?PI:0)
      lozenge(x+cos(a)*radius*.46,y+sin(a)*radius*.46,z,a,radius*.74,.047*(1-v),white,energy)
      sweep(x,y,z,a+.21+open*.2,1.33,radius,.082*(1-v),ice,energy)
    }
    gleam(x,y,z,.27*energy,white,energy)
  }
  // The foot pushes dust in the opposite direction from the dash.
  // The low, broken crescents stay on the plane of the cobbles.
  function heelWake(e,actor,age){
    if(age>.285||e.chord||e.miss||reduced||quiet||e.defense&&!e.evade)return
    const sign=e.evade?1:-1
    e.foot??={x:actor.x+sign*.32,z:actor.z}
    const {x,z}=e.foot
    const p=clamp(age/.285),u=1-(1-p)**2,alpha=(1-p)*(e.remote?.36:.68)
    const dust=e.remote?violet:e.evade?gold:e.weapon==='hammer'?ember:aqua
    for(let j=0;j<7;j++){
      const seed=Math.sin(19*j+e.phase)
      const d=.25+.095*j+.12*seed
      const h=(.08+.085*(seed+1))*4*p*(1-p)
      lozenge(x+sign*d*u,.038+h,z+.17*seed,sign*.36*(1-2*p),.04+.085*(1-p),.017,
        j%3?dust:white,alpha)
    }
    for(let i=0;i<14;i++){
      const a=(i/14-.5)*PI*1.1,b=a+PI*1.1/14
      const r=.13+.67*u,inner=r-.087*(1-p)
      const tip=(t,d,f)=>point(x+sign*cos(t)*d,.032,z+sin(t)*d*.48,dust,f*alpha*cos(t*.84))
      tip(a,r,1);tip(a,inner,0);tip(b,r,1)
      tip(a,inner,0);tip(b,inner,0);tip(b,r,1)
    }
  }
  function effects(dt){
    if(!flight){spirits();crossing()}
    for(let j=impacts.length-1;j>=0;j--){
      const e=impacts[j],age=e.age
      e.age+=dt
      if(age>.45){impacts.splice(j,1);continue}
      intensity=e.remote?party:personal
      if(age>.37&&!e.ghost)continue
      if(!intensity)continue
      // Place each spark once on the *rendered* edge. A dodge brushes
      // the paving under the rear heel. No collision spark in empty air.
      const actor=e.remote?ally:keeper
      heelWake(e,actor,age)
      if(!e.contact){
        const ax=actor.x,ay=actor.sprite.position.y
        const tip=actor.tip&&edgePose(actor)
        const gap=e.chord?.12*sin(e.phase):0
        e.contact=e.evade?{x:ax-.3,y:.09,z:actor.z+.16}:
          e.miss?{x:ax+.3,y:ay+.84,z:actor.z+.15}:
          {x:(tip?.x??ax+.9)+gap,y:(tip?.y??ay+1)+gap,z:tip?.z??actor.z+.07}
        e.heading=-actor.angle
      }
      if(!e.miss&&!e.defense&&!e.replaced&&actor.tip&&!e.remote&&e.weapon==='longsword'&&!reduced)
        bladeContact(e,actor,age)
      let {x,y,z}=e.contact
      const {phase}=e
      if((e.remote||e.weapon==='daggers')&&e.weapon!=='hammer'&&!e.miss&&!e.defense&&actor.tip&&!e.replaced){
        // Follow a quick step until the far hand reaches extension.
        if(age<.09)Object.assign(e.contact,edgePose(actor))
        x=e.contact.x;y=e.contact.y;z=e.contact.z
      }
      if(e.weapon==='hammer'&&!e.miss&&!e.defense&&actor.tip&&!e.replaced){
        // Weight carries the head through impact. Keep the short shock ring
        // attached until the shaft recoils, then let it expand on its own.
        if(e.remote&&!e.chord)hammerWave(actor,age)
        if(age<.095)Object.assign(e.contact,edgePose(actor))
        x=e.contact.x;y=e.contact.y;z=e.contact.z
      }
      const fade=(1-ease(age/(e.weapon==='daggers'?.155:.23)))*(e.replaced?.15:1)
      const tint=e.ghost?aqua:e.miss?red:e.defense?gold:e.bonus?ember:e.remote?violet:
        e.weapon==='hammer'?ember:e.weapon==='daggers'?aqua:ice
      const span=e.remote?(e.weapon==='daggers'?.47:.62):1
      const r=span*(reduced?.43:1)
      if(e.ghost){
        const u=ease(age/.45)
        for(let i=0;i<4;i++) {
          const a=i*PI/2+u
          sweep(x,y,z,a,1.36,r*(.28+u*.64),.08,aqua,1-u)
        }
      }else if(e.bonus&&e.defense&&!e.chord&&!quiet){
        const target=flight?.knot
        const dx=(target?.x??foe.x-.78)-x,dy=(target?.y??1.17)-y
        const u=ease(age/.2)
        const heading=Math.atan2(dy,dx),tip=x+dx*u,lift=y+dy*u
        const trail=min(.9,Math.hypot(dx,dy)*u*.5)
        lozenge(tip-cos(heading)*trail,lift-sin(heading)*trail,z,heading,trail,.054,gold,fade)
        gleam(tip,lift,z,.17,gold,fade)
      }
      if(!e.chord && !e.miss){
        const u=ease(age/.29)
        if(e.evade){
          for(const sign of [-1,1]){
            const lift=sign>0?.14:.047
            lozenge(x+u*.31,y+lift*u,z,lift,.26*r,.025*r,gold,fade)
          }
        }else if(e.defense) {
          sweep(x-.49*r,y,z,-.94+u*.16,1.88-u*.3,(.51+u*.14)*r,.08,tint,fade)
          sweep(x-.49*r,y,z,-.72,1.48,(.5+u*.13)*r,.027,white,fade)
        }else if(e.weapon==='daggers'){
          // One hooked crescent at a time, reversing on alternate hands.
          const sign=e.direction
          const a=sign*(-.52+u*.54)
          sweep(x-.49*r,y,z,a,sign*.97,.58*r,.079*r,tint,fade)
          sweep(x-.49*r,y,z,a,sign*.93,.59*r,.021*r,white,fade)
        }else if(e.weapon==='hammer'){
          for(let i=0;i<6;i++) {
            const rad=(.35+u*.64)*r
            sweep(x,y,z,i*PI/3+u*.22,.92,rad,rad*.38,i%2?gold:ember,fade)
            sweep(x,y,z,i*PI/3+u*.22,.92,rad+.04,.06,white,fade)
          }
          lozenge(x,y,z,PI*.5,.94*r,.2*r,gold,fade)
        }else if(e.attack===2) {
          const a=e.heading,dx=cos(a),dy=sin(a)
          const len=.55*r
          lozenge(x+dx*.14,y+dy*.14,z,a,len,.078*r,tint,fade)
          lozenge(x+dx*.16,y+dy*.16,z,a,len*1.21,.024*r,white,fade)
          lozenge(x-dy*.105,y+dx*.105,z,a,len*.83,.019*r,aqua,fade)
        }else if(reduced){
          const up=e.angle>0
          const a=(up?-.55:-.7)+e.angle*.34+u*(up?.55:-.19)
          const cx=x-1.49*r,cy=y+(up?.05:.15)
          sweep(cx,cy,z,a,1.69-u*.43,1.72*r,.38*r,tint,fade*.91)
          sweep(cx,cy,z,a,1.69-u*.43,1.76*r,.11*r,white,fade)
          sweep(cx,cy,z,a-.04,1.31-u*.28,1.82*r,.042*r,aqua,fade)
        }
      }
      const n=e.chord||e.evade?4:e.weapon==='daggers'?6:e.perfect?10:7
      const drift=(e.replaced?.23:1)*(e.evade?.4:1)
      for(let i=0;i<n;i++){
        const a=phase+i*2.39,u=clamp(age*(3.35+.65*cos(i*3)))
        if(u>=1)continue
        const d=(.073+(1-pow(1-u,2))*(.28+.53*(.5+.5*sin(i*1.4))))*r
        lozenge(x+cos(a)*d,y+sin(a)*d-1.9*age*age,z,a,.137*r*(1-u),.025*r,i%3===0?white:tint,drift*(1-u))
      }
      if(!quiet) {
        const flash=(1-ease(age/.116))*(e.replaced||e.evade?0:1)
        const size=(e.chord?.16:e.weapon==='daggers'?.205:.31)*r*flash
        if(size>0){
          gleam(x,y,z,size,e.miss?ember:tint,flash)
          lozenge(x,y,z,e.angle-.8,1.39*size,.027*r,white,flash)
        }
      }
    }
    intensity=linked?(personal+party)/2:personal
    if(!flight && ending==='rescue' && finishAge<1.87){
      const k=max(0,finishAge-.15),u=ease(k/.41),v=1-ease((k-.2)/1.35)
      const x=.32,y=2.36
      const r=reduced?.44:1
      // The expanding halo passes behind the closer keeper's eyes.
      const haloZ=linked?-.32:.74,haloY=linked?y-.2:y
      for(let i=0;i<3;i++) {
        sweep(x,haloY,haloZ,i*PI*.66+u*2.2,1.8,(.1+u*1.48)*r,.145,i===1?aqua:gold,v)
      }
      if(linked && k>0) {
        // Cross the two colored strokes on the buckle, short of either
        // face. Let the bell drop cleanly through the gap afterwards.
        const cut=1-ease((k-.09)/.32)
        const reach=r*(.21+.74*ease(k/.11))
        for(const sign of [-1,1]){
          intensity=sign<0?party:personal
          const angle=sign*.82
          lozenge(x,y,.77,angle,reach,.088,sign<0?violet:aqua,cut)
          if(!quiet)lozenge(x,y,.78,angle,reach*.91,.026,white,cut)
        }
        intensity=(personal+party)/2
        if(!quiet)gleam(x,y,.79,.49,gold,cut)
      }else if(k>0){
        const flare=1-ease(k/.45)
        if(!quiet) {
          lozenge(x,y,.77,.82,3.26*ease(k/.14),.085,white,flare)
          gleam(x,y,.78,.71,gold,flare)
        }
        sweep(-.69,1.8,.77,-.22+u*.94,1.82,1.51,.32,aqua,flare)
        sweep(-.69,1.8,.77,-.22+u*.94,1.82,1.55,.1,white,flare)
      }
      for(let i=0;i<36;i++){
        const a=2.4*i,d=r*(1.04+.9*sin(i*7))*u
        gleam(x+d*cos(a),haloY+d*sin(a)*.86+.32*k,haloZ+.04,.12,i%3===0?aqua:i%3===1?white:gold,v)
      }
      if(k>.64){
        const age=k-.64
        for(let i=0;i<16;i++){
          const a=i*PI/15,d=r*(.37+.93*age)
          lozenge(.57+d*cos(a),.04+.48*d*sin(a),.51,a,.14,.027,gold,1-ease(age/.42))
        }
      }
    }
    geo.setDrawRange(0,count)
    if(count){
      pos.clearUpdateRanges();pos.addUpdateRange(0,count*3);pos.needsUpdate=true
      tint.clearUpdateRanges();tint.addUpdateRange(0,count*4);tint.needsUpdate=true
    }
  }
  function reset() {
    ending=null;linked=fullCombo=false;finishAge=0;impacts.length=0
    lastHit=dive=10
    flight?.reset()
    for(const o of [keeper,ally,foe]) {
      o.move=o.hurt=o.strike=0
      o.vaultAge=1
      o.flightTime=o.apex=0
      o.duck=o.sweep=false
      o.held.clear()
      o.previousGrip=null
      if(o.stroke)o.stroke.visible=false
      o.attack=undefined
      o.defense=o.miss=o.dodge=false
      o.elapsed=10
      o.frame=-1
    }
  }
  function update(dt,t,view={}) {
    keeper.changeLook(view.look)
    ally.changeLook(view.partnerLook)
    if((view.phase!==lastPhase && (view.phase==='ready'||view.phase==='intro')) ||
      (ending!==null && view.phase==='playing' && (view.phase!==lastPhase || t<time-.25)))reset()
    lastPhase=view.phase
    group.position.set(view.origin?.x??0,view.origin?.y??0,view.origin?.z??0)
    group.visible=view.visible!==false
    if(!group.visible)return
    stance=clamp(view.stance??1)
    reduced=!!view.reduceMotion
    if(ending==='rescue' && !linked && view.fullCombo)fullCombo=true
    quiet=reduced || view.reduceFlashes || view.flashes===false
    time=t
    nextFrame=Math.floor(t*(reduced?20:48))
    count=0
    party=view.reconnecting?0:clamp(view.partyFx??1)
    personal=view.spectating?party:clamp(view.personalFx??1)
    enemy=clamp(view.enemyFx??1)
    intensity=enemy
    if(flight) {
      flight.update(dt,{ending,finishAge,fullCombo,linked,reduced,quiet,stance,lastHit,dive,upcoming:view.upcoming,
        enemyFx:enemy,liberated:view.liberated,brood:view.brood,still:view.still,fury:view.fury,songMs:view.songMs})
      lastHit+=dt
      dive+=dt
    }
    intensity=personal
    animateKeeper(keeper,dt,view,false)
    intensity=party
    animateKeeper(ally,dt,view,true)
    intensity=enemy
    if(!flight)animateHart(dt,view.upcoming)
    attackSmear(dt,view)
    intensity=personal
    if(view.art&&!view.idle&&ending===null)seal(view.art)
    intensity=enemy
    effects(dt)
    if(ending!==null)finishAge+=dt
  }
  function dispose(){
    group.removeFromParent()
    for(const resource of resources)resource.dispose()
    resources.clear()
  }
  // Expose only the visual state of the ending to the moving gate. A
  // verified pair must earn its shared reveal together in finish().
  function coda(){return {win:ending==='rescue',fullCombo,age:finishAge}}
  return {update,strike,finish,reset,dispose,coda}
}
