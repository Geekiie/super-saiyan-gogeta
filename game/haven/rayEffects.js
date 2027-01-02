// Latch • the Windray. All coordinates are relative to the center of
// the lookout deck. Only the public pose clock drives this animation.
const {sin,cos,PI,exp,min,max}=Math
const clamp=t=>min(1,max(0,t))
const ease=t=>(t=clamp(t),t*t*(3-2*t))
const mix=(x,y,t)=>x+(y-x)*t

// Young windrays have a single bright lantern under each fin. The little
// diamond sails lift in sequence and the filament trails the downstroke.
const lanterns={rim:'fff8bc',border:'1c2143',deep:'194670',sky:'39adc3',flash:'86ffe6',
  silk:'f4ffeb',ochre:'d34635',flame:'ff9154',gold:'ffe974'}
function drawYoung({at,poly:p,line:l,dot:d},t){
  at(0,0,-.17+.09*cos(t))
  const up=sin(t),far=-9-6*up,near=4-9*up
  const tail=4*sin(t-1),end=5*sin(t-1.8)
  l('border',4,1,13,tail,2)
  l('border',13,tail,21,end,2)
  l('gold',5,1,13,tail);l('flash',13,tail,21,end)
  d('silk',20,end,2)
  p('border',-9,-1,-1,far-1,4,far-1,7,-4,10,-1,5,2,-4,3)
  p('deep',-8,-1,0,far,3,far,6,-4,8,-1,-4,1)
  l('flash',-8,-1,0,far)
  p('sky',-5,-2,1,far+2,3,far+2,4,-3,6,-1,-3,0)
  l('gold',2,far+1,3,far+5)
  p('border',-14,-2,-8,-3,-5,-5,1,-5,7,-2,11,0,3,4,-7,5,-12,2)
  p('sky',-13,-1,-8,-2,-5,-4,1,-4,9,0,3,3,-7,4,-11,2)
  p('silk',-12,0,-6,1,6,1,2,3,-7,4,-11,2)
  d('border',-9,-2,3,2);d('gold',-9,-2)
  l('flash',-5,-4,2,-3)
  p('border',-5,-1,0,-4,6,-2,11,near,15,near+3,6,near+2,0,near+4)
  p('deep',-4,0,0,-3,5,-1,11,near+1,6,near+1,1,near+3)
  p('sky',-4,-1,0,-3,5,-1,7,near,2,near+2)
  l('flash',-4,0,0,near+2)
  l('ochre',1,-2,5,near,2);l('flame',2,-2,6,near)
  d('gold',4,near-1,3,2);d('silk',4,near-1)
}

export function createFlight({T,camera,foe,prop,own,mesh,halo,createRaster,
  poseActor,point,solidPoint=point,lozenge,gleam,sweep}) {
  const jade=new T.Color(0x72fff0),blue=new T.Color(0x0b91cb),cream=new T.Color(0xfff6c8)
  const gold=new T.Color(0xffb837),chili=new T.Color(0xe14a35),violet=new T.Color(0xf3a5ff)
  const tar=new T.Color(0x59233d),braid=new T.Color(0xb54b2d)
  const knot={x:.94,y:1.42,z:.2},tip={x:2,y:2,z:0}
  const cut={x:.32,y:2.36,z:.77}
  const step=1/36
  const wake=[]
  let time=0,thrust=0,hurt=0,fx=1
  let lastWing=-1,lastHitAge=10,detached=false
  // Keep the mother and each of her companions on their own depth planes.
  // One atlas of authored poses is shared by the whole school.
  let shoal
  function hatch(){
    const frames=Array.from({length:14},(_,i)=>{
      const cel=createRaster(T,44,42,18,21,lanterns)
      cel.draw(drawYoung,2*PI*i/14)
      return own(cel.texture)
    })
    const sail=new T.PlaneGeometry(44*step,42*step)
    const glow=new T.PlaneGeometry(1.9,1.9)
    return Array.from({length:7},(_,i)=>{
      const fish=mesh(sail,new T.MeshBasicMaterial({map:frames[0],transparent:true,
        alphaTest:.03,depthWrite:false,fog:false}))
      fish.name='Lantern ray '+(i+1)
      fish.renderOrder=3
      const light=mesh(glow,new T.MeshBasicMaterial({map:halo,transparent:true,depthWrite:false,
        fog:false,color:i%2?gold:jade,blending:T.AdditiveBlending}))
      light.renderOrder=2
      return {fish,light,frames}
    })
  }
  function school(t,full,reduced,quiet){
    const visible=full && t>.76 && t<3.5
    if(!visible){
      if(shoal)for(const {fish,light} of shoal)fish.visible=light.visible=false
      return
    }
    shoal??=hatch()
    // Split around the deck, then follow the released mother upwind.
    // The rear line travels higher and farther over the water.
    for(const [i,{fish,light,frames}] of shoal.entries()){
      const a=(t-.76-.083*i)/1.72
      fish.visible=a>0&&a<1.16
      light.visible=fish.visible&&fx>0
      if(!fish.visible)continue
      const near=i%2
      const u=reduced?.54:ease(a),alpha=ease(a/.18)*(1-ease((a-.76)/.4))
      const spread=(i-3)*.65
      const phase=i*3.1+t*(reduced?0:7.4)
      const arc=sin(PI*u)
      const x=reduced?spread-.77:mix(2.15+spread*.82,-4.12+spread*.71,u)+arc*spread*.55
      const y=reduced?2.3+near*.97+.055*i:
        mix(.36+.11*i,3.15,u)+arc*(1.09-1.18*near+.13*sin(phase))
      const z=-1.82-3*(1-near)-u*9.6
      const size=(near?1.05:.97)*(i===3?1.17:.97)
      const frame=Math.floor(((phase/(2*PI))%1)*frames.length)
      fish.material.map=frames[frame]
      fish.material.opacity=alpha
      fish.position.set(x,y,z)
      fish.quaternion.copy(camera.quaternion)
      fish.scale.setScalar(size)
      light.material.opacity=fx*alpha*(quiet?.22:.51)
      light.position.set(x,y,z-.04)
      light.quaternion.copy(camera.quaternion)
      light.scale.setScalar(size)
      if(!quiet&&fx){
        gleam(x+.38*size,y-.02,z+.03,.085,cream,alpha)
        for(let j=0;j<6;j++)lozenge(x+(.56+.11*j)*size,y-.05-.08*j,z,
          -.54,.135-.013*j,.029,j%2?cream:jade,alpha*(1-j/6))
      }
    }
  }
  // Follow a point on the actual billboard, including the camera's pitch
  // as the view descends from overhead into the fight.
  function anchor(target,p){
    const dy=-p.y*step,pitch=camera.rotation.x
    target.x=foe.x+p.x*step
    target.y=foe.sprite.position.y+dy*cos(pitch)
    target.z=foe.z+dy*sin(pitch)+.035
  }
  function strip(a,b,w,v,c,alpha,emit=point){
    const angle=Math.atan2(b.y-a.y,b.x-a.x)
    const x=sin(angle),y=-cos(angle)
    const at=(p,r,opacity)=>emit(p.x+x*r,p.y+y*r,p.z,c,opacity)
    at(a,w,alpha);at(a,-w,alpha);at(b,v,alpha)
    at(b,v,alpha);at(a,-w,alpha);at(b,-v,alpha)
  }
  // Run the mooring thread through the brass eye of the deck inlay.
  // Its length pays out as the ray banks, then coils back onto the deck.
  function tether(end,fall,alpha,reduced){
    let p=end
    for(let j=1;j<=20;j++){
      const u=j/20,wave=sin(PI*u)
      const slack=(.19+.11*thrust)*wave
      const bend=reduced?0:fall*wave
      const q={
        x:mix(end.x,0,u)+slack+.29*bend*sin(u*9+time*3),
        y:max(.077,mix(end.y,.078,u)-slack*(1-fall)+.29*bend),
        z:mix(end.z,1.23,u)+.25*wave+.12*bend*cos(u*11+time*3)}
      // The cord is a physical part of the net. Only its glints are FX.
      strip(p,q,.027,.027,tar,alpha,solidPoint)
      strip(p,q,.014,.014,j%3===1?braid:gold,alpha,solidPoint)
      if(fx&&!reduced&&j%5===1)lozenge(q.x,q.y,q.z+.01,.71,.045,.018,cream,alpha*.93)
      p=q
    }
  }
  function freeLine(t,reduced,quiet){
    const u=clamp((t-.18)/.66),fall=ease(u),rest=t-.84
    const bounce=rest>0?.074*sin(PI*clamp(rest/.17)):0
    const x=mix(cut.x,.73,fall)
    const y=.154+(cut.y-.154)*(1-u*u)+bounce
    const z=mix(cut.z,1.01,fall)
    prop.z=z
    poseActor(prop,x,y,0,{angle:reduced?.08:sin(u*PI)*2.8+.27*u,settle:fall})
    prop.ground.scale.y=.45
    prop.ground.material.opacity=.53*clamp(1-y)
    tether({x,y,z},sin(PI*fall),1,reduced)
    if(fx&&rest>0&&rest<.55&&!quiet){
      for(let i=0;i<12;i++){
        const r=rest/.55,a=i*2.4,d=(.31+.047*i)*r
        gleam(x+cos(a)*d,.09+(.15+.22*(i%2))*sin(r*PI),z+sin(a)*d,.059,i%2?chili:jade,1-r)
      }
    }
  }
  function unbraid(t,linked,reduced,quiet){
    const age=t-.15
    if(age<0||age>1.3)return
    const {x,y,z}=cut
    const open=ease(age/.19),fade=1-ease((age-.1)/.36)
    const r=reduced?.38:1
    // The strand unravels into two opposing trails. In a duet, each
    // keeper carries one of those trails on their own cutting edge.
    for(const sign of [-1,1]){
      const ink=sign<0?(linked?violet:chili):jade
      const end=ease(age/.98)
      const angle=linked?sign*.82:.81
      lozenge(x,y,z,angle,(linked?1.06:1.26)*r*open,.099,ink,fade)
      if(!quiet)lozenge(x,y,z+.01,angle,(linked?1.22:1.42)*r*open,.025,cream,fade)
      const unwind=1-ease((age-.22)/.77)
      let a={x,y,z}
      for(let j=1;j<=24;j++){
        const u=j/24,span=(1-u)*1.3
        const spin=3.8*end+7.2*u
        const b={
          x:x+sign*r*(u*1.49+sin(spin)*u*span)*open,
          y:y+r*(sin(u*PI)*cos(spin)*.67+sign*u*.86)*open+.73*end,
          z:z-.6*u+.13*sign*sin(spin)*u}
        const w=.044*r*(1-u*.72)
        strip(a,b,w,w,ink,unwind)
        if(!quiet&&j%5===0)gleam(b.x,b.y,b.z,.077,cream,unwind)
        a=b
      }
    }
    if(!quiet)gleam(x,y,z+.05,.53,gold,fade)
  }
  function trail(dt,active,quiet,reduced){
    if(reduced||!fx){wake.length=0;lastWing=-1;return}
    for(const p of wake)p.age+=dt
    if(active&&lastWing!==foe.frame){
      wake.push({...tip,age:0})
      lastWing=foe.frame
    }
    while(wake.length&&(wake[0].age>.21||wake.length>12))wake.shift()
    for(let i=1;i<wake.length;i++){
      const a=wake[i-1],b=wake[i]
      if(Math.abs(b.x-a.x)+Math.abs(b.y-a.y)>.74)continue
      const u=1-a.age/.21
      strip(a,b,.083*u,.12*u,blue,.62*u)
      strip(a,b,.028*u,.031*u,quiet?jade:cream,.91*u)
      if(!quiet && i%3===0)gleam(a.x,a.y+.076,a.z,.063,cream,u)
    }
  }
  function hide(o){o.sprite.visible=o.ground.visible=o.cast.visible=o.ghost.visible=false}
  function reset(){
    thrust=hurt=0
    lastWing=-1
    lastHitAge=10
    detached=false
    wake.length=0
    hide(prop)
    school(0,false)
  }
  // On subsequent visits the family rides the updraft above the net loft.
  // Only replaying the encounter brings back the tether.
  function follow(phase,reduced,quiet){
    shoal??=hatch()
    for(const [i,{fish,light,frames}] of shoal.entries()){
      if(i>=3){fish.visible=light.visible=false;continue}
      const p=phase-.64*i
      const d=reduced?.06:1
      const x=1.3+i*1.16+d*.85*cos(p*.56)
      const y=2.66+.36*i+d*(.58*sin(p*.83)+.10*cos(3*p))
      const z=-3.55-.63*i+d*1.15*cos(p*.83)
      fish.visible=true
      light.visible=fx>0
      fish.material.map=frames[Math.floor((2*phase+3*i)*2.3)%frames.length]
      fish.material.opacity=1
      fish.position.set(x,y,z)
      fish.quaternion.copy(camera.quaternion)
      fish.scale.setScalar(.94)
      light.material.opacity=fx*(quiet?.12:.26)
      light.position.set(x,y,z-.04)
      light.quaternion.copy(camera.quaternion)
      light.scale.setScalar(.84)
    }
  }
  function update(dt,{ending,finishAge,fullCombo,linked,reduced,quiet,stance,lastHit,dive,upcoming,liberated,brood,enemyFx}){
    // The batch already scales emitted particles. Only mesh lights and
    // the material hit flash need their own intensity here.
    fx=Number.isFinite(enemyFx)?clamp(enemyFx):1
    time+=dt
    const won=ending==='rescue',retreat=ending==='retreat'
    const t=won?finishAge:0
    const cutNow=!!liberated || t>=.18
    // Supersede the pose cadence on the exact cut, even at 240 Hz.
    // The three floats must leave the net on the frame they start falling.
    if(cutNow!==detached){
      detached=cutNow
      foe.frame=prop.frame=-1
    }
    if(cutNow&&!liberated)freeLine(t,reduced,quiet)
    else hide(prop)
    if(liberated&&brood)follow(time*(reduced?.28:1.12),reduced,quiet)
    else school(t,won&&fullCombo,reduced,quiet)
    if(fx)unbraid(t,linked,reduced,quiet)
    if(t>3.2||retreat&&finishAge>2.45){hide(foe);return}
    const lead=!ending&&upcoming?.defense&&upcoming.inMs>=-120?1-ease(upcoming.inMs/300):0
    const press=!ending?(1-ease((dive-.08)/.32)):0
    // Bank upwind first. Fold the wings only in the last 130 ms, then
    // carry the momentum into a climbing turn as the keeper recovers.
    const cast=ease((lead-.51)/.49)
    const windup=sin(PI*lead)*(1-press)
    const attack=max(cast,press)
    const strength=reduced?.17:1
    thrust=mix(thrust,attack,1-exp(-dt*(attack>thrust?36:21)))
    if(lastHitAge>lastHit)hurt=.86
    lastHitAge=lastHit
    hurt*=exp(-dt*10)
    const hit=hurt*strength
    const phase=time*(reduced?.82:3.82)
    const rest=1-stance
    const ready=sin(PI*stance)
    const reach=thrust*strength
    const wind=sin(phase)*.118
    const beat=windup*strength
    const flare=!reduced&&!ending?sin(PI*clamp((dive-.15)/.42))*(1-lead):0
    const stagger=!reduced&&!ending?sin(PI*clamp(lastHit/.35))*(1-thrust):0
    const turn=sin(phase-.24)
    const bank=(turn*.29-.05+thrust*.59-hurt*.5)*strength-.52*beat+.4*flare
    // The rising tips lead the body. The stern curls up as the nose
    // dives toward the keeper, then rebounds above the taut line.
    const soar=liberated?strength:0
    const x=2+.16*rest+(.16*cos(phase*.51)-thrust*1.55+.26*hurt)*strength+
      .29*beat+.15*stagger+.11*flare+soar*.94*cos(time*.62)
    const y=.19+strength*(wind+.21*ready)+.2*hit+.53*beat-.13*reach+.39*flare+
      .13*stagger+soar*(.45+.31*sin(time*.93))
    const z=-.06+strength*(.2*turn+.21*reach)-.36*beat-.45*flare-soar*(1.4+.69*sin(time*.62))
    const gather=won?ease(t/.18):0
    const snap=ease((t-.19)/.31)
    const lift=ease((t-.89)/2.1)
    const arc=sin(lift*PI)
    const bow=ease((t-.48)/.32)*(1-ease((t-.83)/.42))
    const escape=retreat?ease((finishAge-.24)/2.14):lift
    // The two blades converge at the same screen point as the knot.
    // Project its height through the billboard, allowing for the
    // perspective difference between the far wing and near weapon.
    const pitch=camera.rotation.x
    const knotY=48*step
    const focusX=.348+38*step
    const focusY=2.205-knotY*cos(pitch)-.018
    // The sun sits just below the vitals. Let her shrink into the
    // distance by carrying the flight upstage and under the horizon.
    const surge=reduced?0:retreat?escape*3.75:-lift*7.21-.55*arc
    const sail=reduced?0:retreat?escape*.7:.83*lift+.19*arc
    const center=mix(x,focusX+.38*snap,gather)+surge
    const altitude=mix(y,focusY-.51*snap-.18*bow,gather)+sail
    const depth=mix(z,-.06,gather)-(reduced?0:escape*(retreat?3:14))
    const amplitude=reduced?.17:.46
    const wing=clamp((.075+sin(phase+.68)*amplitude+.86*beat-.92*reach+.48*hit+.7*flare)*.5+.5)*2-1
    const kick=sin(PI*snap)
    const current=sin(t*6.2+.8)
    const swim=mix(wing,.4+strength*(-1.08*kick+.33*bow+current*lift*.61),gather)
    const roll=mix(bank,strength*(-.32*snap+.61*arc),gather)
    const tilt=mix((.11*sin(phase)+.86*thrust-.56*hurt-.41*beat-.38*flare)*strength,
      (.44*bow-.39*kick-.71*arc)*strength,gather)
    const pose={t:time,time,reduced,wing:swim,tilt,bank:roll,attack:reach*(1-gather),hurt:hit*(1-gather),
      brace:beat*(1-gather),flare,
      free:liberated?1:snap,bind:liberated?0:1-snap,run:escape,freed:cutNow,blink:bow>.69||(time+1.4)%5.7<.096}
    const old=foe.x
    foe.z=depth
    const motion=(reach>.22||lift>0)&&old?max(-.14,min(.14,center-old)):0
    poseActor(foe,center,altitude,motion,pose,quiet?0:hit*.72*fx)
    const alpha=1-ease((escape-.61)/.39)
    const material=foe.sprite.material
    const fading=alpha<1
    if(material.transparent!==fading){
      material.transparent=fading
      material.depthWrite=!fading
      material.alphaTest=fading?.005:.5
      material.needsUpdate=true
    }
    material.opacity=alpha
    const shadow=(1-ease(escape*2.7))*alpha
    foe.cast.material.opacity*=shadow*.81
    foe.ground.material.opacity*=shadow*.64
    foe.ghost.material.opacity*=alpha
    anchor(knot,foe.tip?.knot??{x:-38,y:-48})
    anchor(tip,foe.tip?.wing??{x:0,y:-72})
    if(!cutNow)tether(knot,0,shadow,reduced)
    trail(dt,reach>.14||lift>.015||hit>.21,quiet,reduced)
    if(fx&&reach>.14&&!quiet){
      const fade=(1-ease((dive-.05)/.25))*reach
      for(let i=0;i<3;i++)sweep(.48,1.73,.38,-2.93+i*.32,.89,
        1.13+i*.12,.058,i===1?cream:jade,fade*.8)
    }
  }
  return {knot,update,reset}
}
