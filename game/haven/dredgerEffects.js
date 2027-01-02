// When the River Held Its Breath · The Chain Drum
// The waterline, deck edge and destination are shared with the lock.
// Emit into the same depth-tested batch as the weapons. The water catches
// the reflection, and the dry deck cuts the wave off at its actual shore.
const {sin,cos,PI,min,max,exp,hypot}=Math
const tau=PI*2,water=-.1,px=1/36
const clamp=x=>min(1,max(0,x))
const ease=x=>(x=clamp(x),x*x*(3-2*x))
const mix=(a,b,u)=>a+(b-a)*u
const seal={x:.6,y:2.68,z:-9.4}
const strike=.18,landing=.84,answer=2.65
const palette=[0x19203d,0x1c566f,0x209f9b,0x58eed6,0xb5fff2,0xfffee0,
  0xb66632,0xffb234,0xffe07b,0xfa7259,0xb793ff]

function hide(o){o.sprite.visible=o.ghost.visible=o.ground.visible=o.cast.visible=false}
function fade(o,alpha){
  const material=o.sprite.material
  const fading=alpha<1
  if(material.transparent!==fading){
    material.transparent=fading
    material.depthWrite=!fading
    material.alphaTest=fading?.005:.5
    material.needsUpdate=true
  }
  material.opacity=alpha
  o.ghost.material.opacity*=alpha
  if(!alpha)hide(o)
}

export function createBreach({T,camera,foe,prop,mesh,halo,poseActor,point,solidPoint=point,
  lozenge,solidLozenge=lozenge,gleam,sweep}){
  const [ink,deep,teal,jade,ice,cream,bronze,gold,honey,red,violet]=palette.map(v=>new T.Color(v))
  const knot={x:.91,y:1.34,z:.1},wave={},eye={},hub={},nose={},tail={}
  const cut={x:.32,y:2.36,z:.77}
  let clock=0,thrust=0,hurt=0,previous=10,loose=false
  let reduced=false,quiet=false,fx=1
  function bloom(name,color){
    const lamp=mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
      map:halo,color,blending:T.AdditiveBlending,transparent:true,depthWrite:false,fog:false}))
    lamp.name=name
    lamp.renderOrder=4
    lamp.visible=false
    return lamp
  }
  const pupil=bloom('Dredger · pilot light',jade)
  const engine=bloom('Dredger · sun wheel',gold)
  const key=bloom('Dredger · answering spark',honey)
  const foam=bloom('Dredger · wake',teal)
  function glow(lamp,p,width,alpha){
    lamp.visible=fx*alpha>.001
    if(!lamp.visible)return
    lamp.position.copy(p)
    lamp.quaternion.copy(camera.quaternion)
    lamp.scale.setScalar(width)
    lamp.material.opacity=fx*clamp(alpha)*(quiet?.34:1)
  }
  // Recompute from the *drawn* frame. The animation samples integral cells
  // at 48 Hz, and the camera and the water move on every rendered frame.
  function anchor(dst,cell){
    const pitch=camera.rotation.x,dy=-cell.y*px
    dst.x=foe.x+cell.x*px
    dst.y=foe.sprite.position.y+dy*cos(pitch)
    dst.z=foe.z+dy*sin(pitch)+.048
  }
  function band(x,y,z,X,Y,Z,w,h,col,alpha,emit=point){
    const inv=1/(hypot(Y-y,X-x)||1)
    const dx=(Y-y)*inv,dy=(x-X)*inv
    emit(x+w*dx,y+w*dy,z,col,alpha)
    emit(x-w*dx,y-w*dy,z,col,alpha)
    emit(X+h*dx,Y+h*dy,Z,col,alpha)
    emit(X+h*dx,Y+h*dy,Z,col,alpha)
    emit(x-w*dx,y-w*dy,z,col,alpha)
    emit(X-h*dx,Y-h*dy,Z,col,alpha)
  }
  // Join the enameled shackle to the submerged drum. Foreshorten every
  // other link. The highlights stay on the left edge as the chain twists.
  function chain(x,y,z,heat,open,alpha){
    if(alpha<=0)return
    const dest=1.28
    const links=max(2,Math.round(hypot(dest-x,y+.13,z-.92)*3.85))
    let a=x,b=y,c=z
    for(let i=1;i<=links;i++){
      const t=i/links,k=sin(t*PI)
      const u=mix(x,dest,t)+(.16+.2*open)*k
      const v=mix(y,water-.095,t)-.085*k
      const w=mix(z,.92,t)+.18*k
      const across=i%2===0,metal=heat>.5?bronze:deep
      const dx=(u-a)*.13,dy=(v-b)*.13
      const r=across?.084:.057
      // The chain itself connects the visible shackle and wheel even
      // when the player has disabled spray, halos and metallic glints.
      band(a-dx,b-dy,c,u+dx,v+dy,w,r,r,ink,alpha,solidPoint)
      band(a,b,c+.005,u,v,w+.005,r-.023,r-.023,metal,alpha,solidPoint)
      band(a-.026,b,c+.01,u-.026,v,w+.01,.014,.014,across?honey:ice,alpha,solidPoint)
      if(across){
        band(a+dx,b+dy,c+.015,u-dx,v-dy,w+.015,.022,.022,ink,alpha,solidPoint)
        if(fx)lozenge(a,b,c+.018,.1,.055,.021,gold,alpha)
      }
      a=u;b=v;c=w
    }
  }
  // Broken specular lines travel along a shallow ellipse on the water.
  // Use two depths on each crest so the rear wave disappears behind the fish.
  function ripple(x,z,r,h,phase,alpha,bright=false){
    if(alpha<=0||r<.03)return
    const n=56,base=water+.027
    for(let i=0;i<n;i++){
      const a=tau*i/n,b=tau*(i+1)/n
      const beat=sin(a*5+phase)+.63*cos(a*11+phase*.73)
      if(beat<-.93)continue
      const c=cos(a),s=sin(a),C=cos(b),S=sin(b)
      const rx=r*1.39,rz=r*.84
      const hx=h*(.76+.17*beat),rim=beat>.74?(bright?cream:ice):bright?gold:jade
      const A=x+rx*c,B=z+rz*s,E=x+rx*C,F=z+rz*S
      const U=A-c*hx*1.63,V=B-s*hx*1.63
      const M=E-C*hx*1.63,N=F-S*hx*1.63
      point(A,base,B,rim,alpha);point(U,base,V,teal,alpha*.12);point(E,base,F,rim,alpha)
      point(E,base,F,rim,alpha);point(U,base,V,teal,alpha*.12);point(M,base,N,teal,alpha*.12)
      if(beat>.34)band(A,base+.01,B,E,base+.01,F,hx*.12,hx*.11,rim,alpha*.83)
    }
  }
  // A crest breaks into a fan of curled points, then into falling droplets.
  // Each one takes a ballistic arc from the water back to the same height.
  function spray(x,z,t,size,hot=false){
    if(!fx||reduced||t<=0||t>1.3)return
    const life=t/(.59+.31*size)
    const count=15+Math.round(23*size)
    for(let i=0;i<count;i++){
      const a=2.39996*i,c=cos(a),s=sin(a),h=.55+.43*cos(19*i)
      const u=life/(.72+.61*h)
      if(u>=1)continue
      const lift=4*u*(1-u)
      const r=.17+(1.44+.8*h)*u*size
      const xx=x+1.34*r*c,zz=z+.86*r*s
      if(xx<.69)continue
      const yy=water+.046+(.33+.92*h)*lift*size
      const theta=Math.atan2((1-2*u)*1.34,c)
      const width=(.013+.03*(1-u))*size
      const len=(.08+.2*h*(1-u))*size
      const col=hot&&i%4===0?gold:i%3===1?ice:jade
      const alpha=(1-ease((u-.53)/.47))*(quiet?.44:1)
      lozenge(xx,yy,zz,theta,len,width,col,alpha)
      if(!quiet&&i%3===0)gleam(xx,yy,zz+.023,.047*size,cream,alpha)
    }
    ripple(x,z,.18+life*size*2.26,.18*size,t*2.4,1-ease(life),hot)
  }
  // The crest on the turning wheel appears reflected in the held water
  // during the solo reed. The five low drum calls progressively relight it.
  function dial(still,fury,beat,roll){
    const power=max(still,fury*.7,roll)
    if(!fx||power<.02)return
    const z=hub.z-.88
    const r=1.94+.16*still+(reduced?0:.08*beat)
    const alpha=(quiet?.29:.72)*power
    const phase=reduced?0:clock*.093
    for(let i=0;i<16;i++){
      const a=i*PI/8+phase,b=a+.304
      const x=hub.x+cos(a)*r,y=hub.y+sin(a)*r
      const X=hub.x+cos(b)*r,Y=hub.y+sin(b)*r
      const col=i%4===0?honey:still>.6?jade:gold
      band(x,y,z,X,Y,z,.011,.006,col,alpha)
      const high=i%4===0
      lozenge(x,y,z,a,high?.22:.092,high?.05:.031,col,alpha)
      if(high)lozenge(x,y,z+.003,a,.096,.029,ink,alpha)
      if(!quiet)lozenge(x+.27*cos(a),y+.27*sin(a),z,a,.045,.026,ice,alpha)
    }
  }
  function breath(still,ms,beat){
    if(!fx||still<.01||reduced)return
    const hush=ease((ms-59750)/770)
    const stirring=ease((ms-63500)/2770)
    for(let i=0;i<34;i++){
      const n=i*2.39996
      const angle=clock*.421+n+.44*stirring
      const h=.5+.5*cos(n*2.06)
      const r=(1.81+.52*h)*(1+.14*stirring)
      const x=hub.x+r*cos(angle)
      const z=hub.z+r*sin(angle)*.85
      const y=.13+h*(2.32+.77*stirring)+.25*sin(angle*2)
      const alpha=still*(.35+.22*hush+.25*stirring)*(quiet?.46:1)
      const len=.051+.052*h
      if(z>hub.z&&y>.79&&y<2.77&&x<hub.x+.5)continue
      const w=.032+.016*h
      lozenge(x,y,z,1.57,len,w,stirring>.65?honey:jade,alpha)
      lozenge(x-.007,y+.012,z+.01,1.57,len*.59,w*.41,cream,alpha)
    }
    if(ms>=63500&&ms<66684){
      const p=ease((ms-63500)/2815),alpha=(1-ease((ms-66315)/369))*(quiet?.32:.8)
      for(let j=0;j<2;j++){
        const a=PI*j+.17
        const r=.72+.029*beat
        sweep(hub.x,hub.y,hub.z+.17,a,PI*p,r,.081,honey,alpha)
        const tip=a+PI*p
        gleam(hub.x+r*cos(tip),hub.y+r*sin(tip),hub.z+.18,.15,cream,alpha)
      }
    }
  }
  function breakTooth(t,linked){
    const k=t-strike
    if(!fx||k<0||k>.88)return
    const alpha=1-ease((k-.13)/.52),burst=ease(k/.26)
    const width=(reduced?.28:1)*(.45+.97*burst)
    for(const sign of [-1,1]){
      const angle=sign*.82,col=sign>0?jade:linked?violet:gold
      lozenge(cut.x,cut.y,cut.z,angle,width,.086,col,alpha)
      if(!quiet)lozenge(cut.x,cut.y,cut.z+.01,angle,width*1.12,.026,cream,alpha)
    }
    if(reduced)return
    const u=ease(k/.58)
    for(let i=0;i<12;i++){
      const angle=PI*i/6
      const x=cut.x+.79*cos(angle)*u,y=cut.y+.79*sin(angle)*u
      const col=i%2===0?gold:jade
      const mul=quiet?.37:1
      sweep(x,y,cut.z-.21,angle-.193+.3*u,.36,.27+.63*u,.092,col,alpha*mul)
      if(!quiet)gleam(x+.73*u*cos(angle),y+.73*u*sin(angle),cut.z,.085,honey,alpha)
    }
    // Iron links skitter out through the spray. Dark centers keep the
    // silhouette legible over both the bright wheel and the dark lock.
    for(let i=0;i<8;i++){
      const a=i*2.4,f=k/(.54+.043*i)
      if(f<0||f>=1)continue
      const x=mix(cut.x+.32+.072*i,1.85+1.21*cos(a),f)
      const y=water+(2.27+.41*sin(a))*(1-f*f)+.84*f*(1-f)
      const z=mix(.42,.34+sin(a)*1.1,f)
      const angle=f*(7+i)+i
      const alpha=1-ease((f-.7)/.3)
      lozenge(x,y,z,angle,.14,.09,ink,alpha)
      lozenge(x,y,z+.012,angle,.119,.067,i%2?honey:teal,alpha)
      lozenge(x,y,z+.021,angle,.068,.032,ink,alpha)
    }
  }
  // A single drop of sunlight caught in the enamel falls into the wheel's
  // reflection, then climbs the wrong way toward the sun in the lock.
  // When players turn the light down, show the return as one tiny bead.
  function bead(p,alpha){
    if(fx>=1||alpha<=0)return
    const opacity=alpha*(1-fx)
    // A dark facet lets the bead cross the sunlit spokes of the wheel.
    solidLozenge(p.x,p.y,p.z,1.57,.18,.137,ink,opacity)
    solidLozenge(p.x,p.y,p.z+.005,1.57,.139,.096,gold,opacity)
    solidLozenge(p.x-.017,p.y+.028,p.z+.01,1.57,.079,.051,cream,opacity*(quiet?.55:1))
  }
  function returnLight(t,full){
    const u=clamp((t-landing)/(answer-landing))
    const a=clamp((t-strike)/(landing-strike))
    const end=t-answer
    if(t<strike||end>1.28){key.visible=false;return}
    const rest=1-ease((t-.34)/.63)
    const x=mix(cut.x,1.73,ease(a)),y=.066+(cut.y-.018-.066)*(1-a*a)
    const z=mix(cut.z,1.04,ease(a))
    if(t<landing||reduced&&rest>0){
      prop.z=reduced?cut.z:z
      poseActor(prop,reduced?cut.x:x,reduced?cut.y-.018:y,0,{angle:reduced?0:a*PI*1.72,open:true})
      prop.ground.visible=prop.cast.visible=false
      fade(prop,reduced?rest:1)
      glow(key,prop.sprite.position,.92,.59*rest)
      if(!reduced)chain(x,y,z,1,sin(PI*a),1-ease((a-.26)/.63))
    }else hide(prop)
    if(t<landing)return
    spray(1.73,1.04,t-landing,1.08,true)
    const alpha=1-ease(end/.84)
    if(reduced){
      bead(seal,alpha*ease(u))
      glow(key,seal,2.6,.72*ease(u)*alpha)
      if(fx)gleam(seal.x,seal.y,seal.z,.49,honey,alpha*ease(u))
      return
    }
    function path(u,side){
      const spin=sin(PI*u)
      const twist=5.7*u
      const s=ease(u)
      return {
        x:mix(x,seal.x,s)+spin*(.75+side*.57*cos(twist)),
        y:mix(y,seal.y,s)+spin*(1.78+side*.66*sin(twist)),
        z:mix(z,seal.z,s)+spin*side*.63*cos(twist)}
    }
    // Each stroke leaves its own filament in a joint performance. The
    // two ends converge exactly at the bronze seal.
    const tip=path(u,0)
    bead(tip,alpha)
    key.material.color.copy(honey)
    glow(key,tip,1.23+.74*ease(u),.89*alpha)
    const wake=1-ease(end/.54)
    if(fx&&wake>0){
      for(const side of [-1,1]){
        const ink=side<0?jade:gold
        let p=path(u,side)
        gleam(p.x,p.y,p.z,.17+u*.12,ink,wake)
        for(let i=1;i<=27;i++){
          const ratio=1-i/27
          const q=path(max(0,u-.54*(1-ratio)),side)
          const width=ratio*.055
          band(p.x,p.y,p.z,q.x,q.y,q.z,width,width*.89,ink,wake*ratio)
          if(!quiet&&i%4===0)gleam(q.x,q.y,q.z,.086,cream,wake*ratio)
          p=q
        }
      }
      gleam(tip.x,tip.y,tip.z,.32,cream,wake)
    }
    if(!fx||end<0)return
    // At the answer keep the light local to the wheel's brass teeth.
    const beat=ease(end/.87)
    for(let j=0;j<8;j++){
      const a=j*PI/4+.24*beat,col=j%2===0?honey:full?jade:gold
      sweep(seal.x,seal.y,seal.z,a,.58,beat*3.22,.049+(1-beat)*.28,col,alpha*(quiet?.36:.81))
      gleam(seal.x+cos(a)*beat*3.25,seal.y+sin(a)*beat*3.25,seal.z,.16,col,alpha)
    }
  }
  // A flour-white grain turns over in an up-current. Each is composed
  // of a husk, a warm lit edge and a single awn pointing into the water.
  function barley(t,full,brood){
    if(!full&&!brood||!brood&&t<2.68)return
    const count=brood||reduced?12:53
    for(let i=0;i<count;i++){
      // Keep a handful of physical grains. They distinguish a full
      // rescue on the deck and still mark the passage on a return visit.
      const keep=i%(count===12?3:6)===0
      if(!fx&&!keep)continue
      const grain=keep?solidLozenge:lozenge
      const j=i*2.39996,s=sin(j*.4),a=cos(j)
      const u=brood?(reduced?.52:(clock*.18+i*.618)%1):(t-2.68-i*.019)/(2.5+.44*cos(j))
      if(u<0||u>1)continue
      const r=reduced?.58:ease(u)
      const fade=ease(u/.23)*(1-ease((u-.67)/.33))
      const span=sin(r*PI)
      const x=1.13+(1+s)*1.31+.47*a*span
      const y=water+.08+r*(3.1+s*1.34)
      const z=brood?-1.3-.84*a:mix(.12+.92*a,seal.z+.7,r)
      const angle=1.56+.72*a+.52*sin(r*5+j)
      const h=.093+.031*s
      const alpha=fade*(quiet?.49:.93)
      grain(x,y,z,angle,h,.043,gold,alpha)
      grain(x-.008,y+.017,z+.008,angle,h*.86,.021,cream,alpha)
      const dx=cos(angle)*h*1.8,dy=sin(angle)*h*1.8
      grain(x+dx,y+dy,z,angle,h*.91,.008,honey,alpha)
    }
  }

  function reset(){
    clock=thrust=hurt=0
    previous=10
    loose=false
    hide(prop)
    for(const o of [pupil,engine,key,foam])o.visible=false
  }
  function update(dt,view){
    const {ending,finishAge:age,fullCombo,linked,stance,lastHit,dive,upcoming,liberated,brood}=view
    reduced=!!view.reduced
    quiet=!!view.quiet
    // Shared particles are scaled once by the duellists' batch. Mesh
    // lights and the sprite flash are independent of the pose clock.
    fx=Number.isFinite(view.enemyFx)?clamp(view.enemyFx):1
    const won=ending==='rescue',lost=ending==='defeat',retreat=ending==='retreat'
    const t=won?age:0
    const ms=Number.isFinite(view.songMs)?view.songMs:0
    const still=ending?0:clamp(view.still??0),fury=ending?0:clamp(view.fury??0)
    const breathHold=still*ease((ms-59750)/780)*(1-ease((ms-66315)/366))
    const strength=(reduced?.16:1)*(1-.79*still)
    clock+=dt*(reduced?0:1-breathHold)
    const beat=ms>0?(1+cos(tau*.0024*ms))*.5:0
    let roll=0
    if(ms>=75831&&ms<93333){
      for(const attack of [75831,79164,82497,85831,89166,89998,91665])
        if(ms>=attack)roll=max(roll,1-ease((ms-attack)/680))
    }
    const lead=!ending&&upcoming?.defense&&upcoming.inMs>=-90?1-ease(upcoming.inMs/286):0
    const press=!ending?1-ease((dive-.071)/.28):0
    // Settle back onto the tail before the shovel comes forward. Let
    // the fluke follow through after impact, even as the head rises.
    const push=sin(PI*lead)*(1-press)*strength
    const follow=ending||reduced?0:sin(PI*clamp((dive-.09)/.46))*(1-lead)*(1-still)
    const drive=max(ease((lead-.39)/.61),press)
    thrust=mix(thrust,drive,1-exp(-dt*(drive>thrust?31:18)))
    if(previous>lastHit)hurt=1
    previous=lastHit
    hurt*=exp(-dt*11)
    const attack=thrust*strength,hit=hurt*strength
    const freed=!!liberated||t>=strike
    const focus=won?ease(t/strike):0
    const recoil=ease((t-.235)/.26)
    const arc=clamp((t-.92)/1.25),leap=4*arc*(1-arc)
    const swim=ease((t-1.38)/.81)
    const plunge=ease((t-1.75)/.7)
    const backing=retreat?ease((age-.44)/1.71):0
    const sink=lost?ease((age-.42)/1.38):max(backing,plunge)
    const escape=retreat?ease((age-.88)/1.39):plunge
    const alpha=1-ease((escape-(reduced?0:.74))/(reduced?1:.26))
    const snap=sin(recoil*PI)
    const pressure=attack*(.84+.19*fury)
    const current=sin(clock*1.52)
    const offset=liberated?.52*strength*cos(clock*.77):0
    const x=2.18+strength*(.1*current+.35*hurt+.16*(1-stance))-pressure+offset+.29*push+.12*follow
    const y=.027+.12*strength*current+hit*.2-.13*attack+.25*strength*sin(stance*PI)+.37*push+.23*follow
    const z=-.17+.085*current*strength-.52*offset+.18*attack-.28*push-.2*follow
    const pitch=camera.rotation.x
    const anchorY=2.205-47*px*cos(pitch)-.018
    const anchorX=.348+50*px
    const jump=reduced?0:leap
    const hand=reduced?x:mix(x,anchorX+.47*recoil-.92*jump,focus)
    const back=reduced?0:1.5*backing+1.7*swim
    const depth=reduced?z:mix(z,-.06,focus)-2.27*backing-3.42*swim-.94*jump
    const loft=reduced?y:mix(y,anchorY*(1-recoil)+.21*snap+.99*jump,focus)
    const height=loft-(reduced?0:escape*4.38+.35*lost*sink)
    const pose={
      t:clock,attack:attack*(1-focus),hurt:hit*(1-focus),fury,still:max(still,focus*(1-recoil)),
      brace:push*(1-focus),follow,
      tilt:mix(.66*attack-.46*hit-.51*push-.27*follow,.26*swim-.5*jump,focus),
      freed,free:liberated?1:recoil,sink:reduced?0:sink,
      blink:!reduced&&((clock+2.84)%5.43<.091&&breathHold<.5||lost&&age>.51&&age<1.27),reduced}
    hide(prop)
    if(loose!==freed){
      loose=freed
      foe.frame=prop.frame=-1
    }
    key.visible=pupil.visible=foam.visible=engine.visible=false
    if(alpha>0){
      const delta=hand+back-foe.x
      const motion=!reduced&&!quiet&&Math.abs(delta)<.14&&(attack>.23||jump>.1)?delta:0
      foe.z=depth
      poseActor(foe,hand+back,height,motion,pose,quiet?0:.49*hit*fx)
      foe.cast.visible=false
      foe.ground.position.y=water+.014
      foe.ground.material.opacity=alpha*.47*clamp(1-height)
      fade(foe,alpha)
      anchor(knot,foe.tip.knot)
      anchor(eye,foe.tip.eyes)
      anchor(nose,foe.tip.nose)
      anchor(hub,foe.tip.wheel)
      anchor(tail,foe.tip.tail)
      glow(pupil,eye,.57+.15*fury,.47*alpha)
      glow(engine,hub,1.63+.45*roll,.27*alpha*(1+.59*fury+.44*beat))
      if(!freed)chain(knot.x,knot.y,knot.z,fury,0,alpha)
      dial(still,fury,beat,roll)
      breath(still,ms,beat)
      if(fx&&!quiet&&attack>.1){
        const a=attack*(1-ease(dive/.35))
        const tone=fury>.5?red:jade
        for(let i=0;i<3;i++)sweep(nose.x+.56,nose.y+.27,nose.z+.12,2.62+.045*i,1.22,
          .53+.13*i,.069,i===1?cream:tone,.84*a)
      }
      if(fx&&!quiet&&jump>.05)gleam(tail.x,tail.y,tail.z,.27,honey,jump)
      if(!reduced){
        wave.x=foe.x;wave.y=.04;wave.z=depth
        glow(foam,wave,1.71,.21*alpha*(1-still))
        foam.scale.x=3.88
        foam.scale.y=.55
      }
    }else hide(foe)
    const intensity=(1-still)*alpha
    if(fx&&!reduced&&intensity>.01){
      if(!ending&&dive<.48&&still<.6)spray(1.21,depth,dive,.61+.18*fury,fury>.5)
      for(let i=0;i<3;i++){
        const u=(clock*.48+.3333*i)%1
        ripple(foe.x,depth,.36+u*1.48,.085+attack*.05,clock+i*3,
          intensity*(1-u)*(.47+.37*attack),fury>.5&&i===1)
      }
    }
    if(won){
      // In low motion keep the cut and the loose enamel on the cheek.
      // Lifting the fish to the two airborne weapon tips would make it
      // jump almost a metre in 180 ms while the keepers stood still.
      cut.x=reduced?knot.x:.32
      cut.y=reduced?knot.y:2.36
      cut.z=reduced?knot.z+.05:.77
      breakTooth(t,linked)
      returnLight(t,fullCombo)
      spray(2.16,-.43,t-.94,1.36)
      spray(3.16,-3.31,t-2.04,1.65,true)
    }else if(retreat)spray(3.32,-2.37,age-1.39,1.33)
    barley(t,won&&fullCombo,liberated&&brood)
  }
  return {knot,update,reset}
}
