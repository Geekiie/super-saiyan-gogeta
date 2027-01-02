const palette={
  rim:'ffe79f', ink:'181229',black:'272037',edge:'472944',wash:'6e4452',
  pewter:'637291',steel:'aec7d9',shine:'fff8d0',blue:'648dad',sky:'78eff0',
  glow:'ebffff',bone:'c99573',shell:'f0d9a4',ivory:'fffad9',sun:'fff4a6',
  gold:'eba94a',brass:'a7562c',patina:'602e34',
  boot:'632f36',leather:'90402b',seam:'bd6334',bark:'422438',
  teal0:'102136',teal1:'153c50',teal2:'16606c',teal3:'2c9291',teal4:'61bda7',
  crimson:'8a1a34',red:'de252a',silk:'ff5330',fire:'ffa641',
  shade:'924552',cheek:'c9705d',skin:'efaa78',light:'ffc897',lip:'8d4846',brow:'381832',
  lash:'24182b',iris:'153549',glint:'16857f',eyeWhite:'ffe4c7',
  hair:'2e1a32',lock:'633242',lustre:'ab5551'
}
export const keeperColors=palette
export const partnerColors={...palette,
  crimson:'481e73',red:'773fbb',silk:'b57bff',fire:'f5b9ff',teal1:'352454',teal2:'643877',
  teal3:'934c95',teal4:'fd93c1',hair:'6d3947',lock:'a85d56',lustre:'ffbb72',sky:'ffa7ee'
}

const {PI,cos,sin,min,max,round,abs}=Math
const unit=x=>max(0,min(1,x))
const mix=(a,b,t)=>a+(b-a)*t
function ease(t){t=unit(t);return t*t*(3-2*t)}

// A single tail trails the knot. At full extension the free end catches
// up a fraction later than the shoulders. Keep it below a partner's eyes.
function ribbons({at,line:l},x,y,t,ready,rush,together) {
  at(x-5,y)
  const span=mix(9,together?18:26,ready)+rush*(together?6:13)
  const path=[]
  for(let i=0;i<=30;i++){
    const u=i/30,phase=t*4-u*4.8
    const depth=sin(phase)
    const dx=-span*u+sin(2*PI*u)*(2-ready)
    const dy=u*(mix(19,11,ready)-rush*11+depth*4)-ready*4*sin(PI*u)
    path.push([dx,min(-y-5,dy),depth])
  }
  for(let pass=0;pass<3;pass++)for(let i=1;i<path.length;i++){
    const [u,v,f]=path[i],[a,b]=path[i-1]
    const w=min(4,path.length-i)
    if(!pass)l('ink',a,b,u,v,w+2)
    else if(pass===1)l('crimson',a,b,u,v,w)
    else l(f<-.45?'silk':'red',a,b-1,u,v-1,max(1,w-1))
  }
}

// Enamel clasps sit on the outer fold of the scarf. Draw them in whole
// pixels in both poses, before stamping the chin and any hanging locks.
export function clasp({at,dot:d},id,x,y){
  at(x,y)
  if(id===1){
    d('ink',-1,-2,3,7);d('ink',-2,0,5,3)
    d('gold',0,-1);d('brass',-1,0,3,3);d('sun',-1,0,2);d('fire',0,1)
    d('crimson',-1,2,3);d('gold',0,3)
  }else if(id===2){
    for(let n=0;n<5;n++)d('ink',1-n,-3+n,3,3)
    d('ink',-1,-2,4,3);d('blue',0,-1,3,2);d('glow',1,-1)
    d('sky',2,-2);d('sky',0,0);d('shine',-1,1);d('steel',-2,2)
  }else if(id===3){
    d('ink',-3,-1,7,3);d('ink',-1,-3,3,7);d('ink',-2,-2,5,5)
    d('brass',-1,-1,3,3);d('gold',-2,0,5);d('gold',0,-2,1,5)
    d('shine',-1,-1,2);d('patina',0,0);d('ivory',1,0)
  }
}

function collar({at,poly:p,line:l,dot:d},x,y,rush) {
  at(x,y-1,.04+rush*.12)
  p('ink',-10,-5,-4,-4,2,-3,7,-4,8,0,5,4,-4,4,-9,2,-11,-1)
  p('crimson',-9,-4,-5,-3,1,-2,6,-3,7,0,4,3,-4,3,-8,1,-10,-1)
  p('red',-9,-3,-5,-3,3,-1,7,-2,5,1,2,2,-5,1,-8,0)
  l('silk',-7,-3,-3,0)
  l('fire',-8,-3,-6,-2)
  l('silk',2,2,6,0)
  d('fire',6,0)
}

function leg({at,line:l,poly:p},hipX,hipY,kneeX,kneeY,heelX,heelY,far,lift) {
  at()
  const thighX=mix(hipX,kneeX,.62),thighY=mix(hipY,kneeY,.62)
  l('ink',hipX,hipY,thighX,thighY,8)
  l('ink',thighX,thighY,kneeX,kneeY,6)
  l(far?'black':'edge',hipX,hipY,thighX,thighY,6)
  l(far?'black':'edge',thighX,thighY,kneeX,kneeY,4)
  l(far?'edge':'wash',hipX-1,hipY,thighX-1,thighY,2)
  l('ink',kneeX,kneeY,heelX,heelY,6)
  l(far?'black':'bark',kneeX,kneeY,heelX,heelY,4)
  l(far?'bark':'boot',kneeX-1,kneeY,heelX-1,heelY,2)
  l(far?'boot':'leather',kneeX-1,kneeY,heelX-1,heelY)
  at(kneeX,kneeY+1,-.25*(heelX-kneeX)/10)
  p('ink',-4,-3,3,-3,4,-1,3,2,0,3,-4,2)
  p('bark',-3,-2,2,-2,3,-1,2,1,0,2,-3,1)
  l(far?'boot':'leather',-3,-1,2,-1,2)
  l(far?'leather':'seam',-3,-2,2,-2)
  at(heelX,heelY,lift)
  p('ink',-3,-4,3,-4,4,-1,7,0,9,2,9,4,-4,4,-4,2,-3,0)
  p(far?'bark':'boot',-2,-3,2,-3,3,0,7,1,8,2,-3,2)
  p(far?'boot':'leather',-2,-3,2,-3,3,0,6,0,7,1,2,1,-2,-1)
  l(far?'leather':'seam',-2,-2,2,-2)
  l('black',0,2,7,2)
}

// A short, untrimmed tunic. Keep the leather belt level with the pelvis
// as the shoulder plane twists and the near leg gathers under the body.
function coat({at,poly:p,line:l,dot:d},hx,hy,sx,sy,ready,fly,twist,t) {
  const tail=round(8+ready+fly*6)
  const hem=round(8-fly*(3+sin(5*t)))
  at(hx,hy)
  p('ink',-6,-4,5,-4,9,6,3,8,-3,8,-tail,hem)
  p('teal1',-5,-3,4,-3,8,5,3,7,-3,7,2-tail,hem-1)
  p('teal2',-1,0,5,0,8,5,3,7,0,7)
  p('teal2',-4,0,-2,0,-5,5,2-tail,hem-1)
  const theta=Math.atan2(sx-hx,hy-sy),top=-Math.hypot(sx-hx,hy-sy)
  const w=round(6+twist)
  at(hx,hy,theta)
  p('ink',-6,2,-w-2,top+5,-5,top-3,5,top-4,w+2,top+4,5,1,2,4)
  p('teal1',-5,1,-w-1,top+5,-4,top-2,4,top-3,w+1,top+4,4,1,2,3)
  p('teal2',-4,top,4,top,w+1,top+4,4,0,-2,-2)
  p('teal3',0,top,4,top,5,top+6,1,top+10)
  l('teal3',1,-4,4,-6)
  at(hx,hy,-.1-.12*twist)
  p('ink',-7,-2,6,-2,7,2,-7,3)
  p('boot',-6,-1,5,-1,6,1,-6,2)
  l('leather',-6,-1,5,-1)
  d('brass',2,-1,3,3);d('gold',2,-1,2)
}

function blade({at,poly:p,line:l,dot:d},x,y,angle,reach) {
  at(x,y,angle)
  const tip=reach
  // Practical straight steel with a short crossguard and wrapped grip.
  p('ink',2,-3,tip-8,-3,tip+2,0,tip-8,3,2,3)
  p('blue',3,-2,tip-8,-2,tip,0,tip-8,2,3,2)
  p('steel',4,-2,tip-8,-2,tip,0,6,1)
  l('glow',5,-2,tip-9,-2)
  l('shine',tip-9,-2,tip,0)
  // Turn the pommel out of the picture plane as the blade dips past
  // the knee. It passes on the far side of the chin in a deep lunge.
  const handle=8-round(3*ease(angle/.45))
  l('ink',-handle,0,5,0,5)
  l('boot',1-handle,0,3,0,3)
  l('steel',-handle,-1,-handle,1,2)
  p('ink',3,-8,7,-7,6,-2,6,3,7,7,3,8,2,4,2,-4)
  l('pewter',4,-6,4,6,2)
  l('steel',3,-6,3,5)
  d('shine',3,-6,2)
}

function hammer({at,poly:p,line:l,dot:d},x,y,angle){
  at(x,y,angle)
  // Rectangular, bevelled iron head. The polished faces catch the swing.
  const handle=14-round(4*ease(angle/.22))
  l('ink',-handle,0,38,0,6)
  l('bark',1-handle,0,37,0,4)
  l('leather',2-handle,-1,34,-1,2)
  l('seam',3-handle,-1,34,-1)
  l('steel',1-handle,-2,1-handle,2,2)
  p('ink',24,-17,27,-20,44,-20,47,-17,47,-10,44,-8,44,8,47,10,47,17,44,20,27,20,24,17,24,10,27,8,27,-8,24,-10)
  p('black',28,-13,43,-13,43,14,28,14)
  p('pewter',28,-10,43,-10,43,2,28,6)
  p('edge',28,-7,43,-7,43,-1,28,4)
  for(const i of [-1,1]){
    p('blue',25,11*i,46,11*i,46,17*i,43,19*i,28,19*i,25,17*i)
    p('steel',25,12*i,46,12*i,45,14*i,25,16*i)
    l('shine',28,18*i,42,18*i)
    l('pewter',28,10*i,43,10*i)
  }
  d('ink',32,-4,7,7);d('brass',33,-3,5,5);d('bone',33,-3,5)
}

function dagger({at,poly:p,line:l,dot:d},x,y,angle,far){
  at(x,y,angle)
  l('ink',-8,0,7,0,5)
  l('boot',-7,0,6,0,3)
  l('steel',-8,-1,-8,1,2)
  p('ink',3,-4,19,-3,26,-5,31,-9,29,-3,25,1,18,4,6,5)
  p('blue',5,-3,20,-2,27,-4,29,-6,26,-1,18,3,7,4)
  p(far?'steel':'glow',7,-3,19,-2,27,-4,19,0,7,2)
  l('shine',21,1,27,-2)
  l('ink',3,-6,4,5,4)
  l('pewter',3,-6,4,5,2)
  l('steel',3,-6,3,-2)
}

// Two projected bones meet below the chord between shoulder and grip.
// At close range some of the bend points out of the sprite plane. Fade
// the projection as the hand crosses the shoulder to avoid a joint flip.
export function elbow(sx,sy,hx,hy,far=false) {
  const dx=hx-sx,dy=hy-sy
  const length=Math.hypot(dx,dy)
  const radius=11.8
  const fold=Math.sqrt(max(0,radius*radius-length*length*.25))
  const k=fold*(far?.72:.94)/max(9,length)
  return {x:sx+dx*.5-dy*k,y:sy+dy*.5+dx*k}
}

function arm({at,line:l,poly:p},sx,sy,hx,hy,far) {
  const {x:ex,y:ey}=elbow(sx,sy,hx,hy,far)
  at()
  l('ink',sx,sy,ex,ey,7)
  l(far?'teal0':'teal1',sx,sy,ex,ey,5)
  l(far?'teal1':'teal2',sx-1,sy,ex-1,ey,3)
  l(far?'teal2':'teal3',sx-2,sy,ex-2,ey)
  l('ink',ex,ey,hx,hy,6)
  l(far?'bark':'boot',ex,ey,hx,hy,4)
  l(far?'boot':'leather',ex,ey-1,hx,hy-1,2)
  l(far?'leather':'seam',ex,ey-1,hx,hy-1)
  const dir=Math.atan2(hy-ey,hx-ex)
  at(ex,ey,dir)
  p('ink',-2,-4,2,-4,3,-2,2,3,-2,3)
  p(far?'bark':'boot',-1,-3,1,-3,2,-2,1,2,-1,2)
  return dir
}

function gauntlet({at,poly:p,line:l},x,y,angle,far) {
  at(x,y,angle)
  p('ink',-4,-4,2,-4,3,-2,3,2,1,4,-4,3)
  p(far?'bark':'boot',-3,-3,1,-3,2,-2,2,2,1,3,-3,2)
  p(far?'boot':'leather',-2,-3,1,-3,2,0,0,1,-2,0)
  l(far?'leather':'seam',-2,-2,1,-2)
}

function sleeve({at,line:l,poly:p},x,y,angle) {
  at(x,y,angle)
  p('ink',-4,-2,-2,-4,2,-4,4,-2,4,2,1,4,-4,3)
  p('teal1',-3,-2,-2,-3,2,-3,3,-2,3,2,1,3,-3,2)
  p('teal2',-3,-2,-2,-3,1,-3,2,-2,1,1,-2,2,-3,1)
  l('teal3',-3,0,-2,-2,2)
}

// Keep the pommel fixed in the hand while the weapon rotates out of
// depth. Foreshorten the shaft more than the hammer's broad iron faces.
function drawFromDepth(brush,reach,width){
  if(reach===1 && width===1)return brush
  const size=v=>max(1,round(v*width))
  return {
    at:brush.at,
    line(c,x,y,u,v,w=1){brush.line(c,x*reach,y*width,u*reach,v*width,size(w))},
    dot(c,x,y,w=1,h=1){brush.dot(c,x*reach,y*width,size(w),size(h))},
    poly(c,...p){
      for(let i=0;i<p.length;i+=2){p[i]*=reach;p[i+1]*=width}
      brush.poly(c,...p)
    }
  }
}

// The sharp edge remains hidden until the drawing hand clears the hip.
function sling({at,line:l},x,y,weapon,pull){
  if(weapon==='daggers'){
    for(const side of [-1,1]) {
      at(x+6*side,y+17,-side*.39)
      l('ink',0,-6+pull*6,0,10,4);l('boot',0,-5+pull*6,0,9,2)
      l('pewter',0,1,0,8)
      l('ink',-2,0,3,0,3);l('steel',-2,0,3,0)
    }
    return
  }
  at(x-5,y+17,.94-pull*.16)
  l('ink',0,-9+pull*9,0,23,5);l('bark',0,-8+pull*8,0,22,3)
  l('pewter',-1,1,-1,21)
  l('ink',-4,0,4,0,3);l('steel',-4,0,4,0)
  l('steel',-1,22,1,22)
}

// Poses author the mechanical differences between attacks. The combat
// clock still supplies aim, point of contact and the lunge along the lane.
// Each row offsets the hip, shoulder, fist, front knee and trailing foot.
const forms=[
  //   hipX, hipY, spine, fistX, fistY, kneeX, kneeY, back, lift, twist
  [       3,    4,     4,    -1,     1,     3,     0,   -4,    0,   -.7], // falling cut
  [       0,   -3,    -3,     2,    -3,    -1,    -5,   -3,    2,    .6], // rising cut
  [       3,    5,     5,     5,    -7,     6,    -1,   -7,    1,    -1], // thrust
  [      -1,    2,     1,     1,    -3,    -1,    -2,    6,    0,   1.5], // return
  [       0,   -1,     2,     1,    -4,    -3,   -11,   -4,   12,    -1], // leap
  [       1,    2,    -4,     2,    -7,     2,    -3,    4,    0,   1.3], // riposte
]
// The Outfitter and live combat use the same guard angle for each grip.
export function restingAngle(weapon,time,remote=false){
  return (weapon==='hammer'?(remote?-1.38:-.63):weapon==='daggers'?.24:remote?-.79:-.43)+.04*sin(time*2.8)
}
export function drawKeeper(brush,pose) {
  const {t,lean,drop,step,wake,arm:armOffset,reach,blink,fall,weapon,attack=0,swing=10}=pose
  const knives=weapon==='daggers',heavy=weapon==='hammer'
  const ready=unit(pose.stance??1), gather=sin(ready*PI)
  const transfer=ease((ready-.2)/.64)
  const uncoil=ease((ready-.34)/.58)
  const scale=pose.reduced?.28:1
  const hit=ready*scale*(1-fall)*ease((swing+.017)/.098)*
    (1-ease((swing-(heavy?.2:knives?.064:.105))/(knives?.21:.265)))
  const dodge=pose.evade?hit:0
  const brace=pose.guard&&!pose.evade?hit:0
  const stumble=pose.miss?hit:0
  const force=pose.guard||pose.miss?0:hit
  // The planted foot, pelvis, shoulder and wrist turn in sequence. The
  // paired finishing stroke already has explicit anchors on its own clock.
  const mobile=Number.isFinite(pose.footTravel)
  const drag=heavy?1.3:knives?.72:1
  const age=swing/drag
  const unwind=mobile?(1-fall)*ready*scale*ease((age-.085)/.095)*(1-ease((age-.18)/.18)):0
  const cut=mobile?force:0
  const follow=pose.guard||pose.miss?0:unwind
  const recoil=mobile&&pose.evade?unwind:0
  const withdrawal=mobile&&!pose.duck?dodge:0
  const duck=mobile&&pose.duck?dodge:0
  const block=mobile?brace:0
  const [offset,sink,spine,reachX,reachY,kneeX,kneeY,trail,lift,twist]=forms[attack]??forms[0]
  const push=unit(step+force*.2)
  const travel=unit(.65*wake+force*.5+.36*follow+withdrawal*.7)
  const spin=twist*force+brace*.8-dodge+follow*.6
  const high=(attack===4 && !heavy)?force:0
  const bx=round(lean*.39*ready+offset*force-4*dodge-3*stumble-2*withdrawal+2*follow-block)
  const by=min(-15,-33+round(drop+gather*2+sink*force+ready*4.35+3*dodge+
    3*withdrawal+2*block+follow*(heavy?3:1)-2*high))
  const bend=lean*ready+spine*force+gather*6+5*fall+stumble*4+
    3*block-5*withdrawal+6*recoil+follow*(attack===1?-4:3)+8*duck
  const sx=bx+round(bend), sy=by-17+round(17*(1-cos(bend*.059)))
  const tilt=Math.atan2(sx-bx,by-sy)
  let farFoot=round(mix(5,11,transfer)+7*push+5*dodge+3*brace-8*high)
  let frontLift=round(5*gather+7*high+5*sin(PI*step))
  let backLift=round(lift*force*(heavy?.2:.75)+2*dodge)
  let rearFoot=round(-5-ready*8-6*push+trail*force-9*dodge+4*stumble-7*fall-8*high)
  if(mobile){
    // One planted heel and one rolling through. The ground anchors
    // reverse on the way back. The knife dash covers a longer stride.
    const x=pose.footTravel,stride=pose.stride,base=stride*Math.floor(x/stride)
    const phase=2*(x-base)/stride,fore=unit(phase),rear=unit(phase-1)
    farFoot=round(10+base+stride*ease(fore)-x)
    rearFoot=round(-11+base+stride*ease(rear)-x)
    // Lift the toe before swinging the foot across the planted ankle.
    // Tuck the leading foot back in the air to keep a bent front knee.
    farFoot-=round(6*high)
    frontLift=round((heavy?6:7)*sin(PI*fore)+9*high)
    backLift=round((heavy?6:7)*sin(PI*rear)+10*high)
  }
  const foreKnee=round((bx+farFoot)*.53+4+ready*3+kneeX*force+3*brace-5*withdrawal+7*high)
  const rearKnee=round((bx+rearFoot)*.54+1-3*ready+2*spin+3*fall+7*withdrawal+2*block)
  leg(brush,bx+3,by,foreKnee,(by-5)*.5+kneeY*force-frontLift*.25-5*fall-3*withdrawal,
    farFoot,-4-frontLift,true,.045*frontLift+.17*high)
  leg(brush,bx-3,by,rearKnee,(by-6)*.5-backLift*.4+2*fall,rearFoot,-4-backLift,false,.049*backLift)

  // A descending blade may graze the paving but never cuts through it.
  // The hammer's outer lip and the curled knife require different bounds.
  const draw=ease((ready-.22)/.65)
  const swingAim=heavy?min(pose.angle,(-sy-26)*.019):pose.angle
  const aim=mix(swingAim,heavy?-.22:knives?.26:.19,fall)
  const angle=mix(knives?-.65:heavy?-.89:-1.16,aim,draw)
  const lip=sin(angle)*(angle<0?24:48)+21*abs(cos(angle))
  const bottom=heavy?lip:knives?31*sin(angle)+4:sin(angle)*(reach+2)
  const preGuard=unit((-angle-.75)*2)
  const extension=heavy?1:knives?2:3
  // The shoulder follows the draw. Turn into long strokes with the
  // torso before the arm reaches full extension, keeping a soft elbow.
  const readyX=14+push*extension+reachX*force+preGuard*(heavy?3:1)+spin*1.4+heavy*1.5+4*dodge+
    3*cut-4*follow+2*block
  const readyY=10+3*ready+armOffset*.69+reachY*force*.6+dodge*3+3*fall+
    6*withdrawal-5*block+follow*(attack===1?-6:2)-cut*3
  const targetX=min(35,sx+mix(-2,readyX,transfer)+12*gather+3*fall)
  const targetY=min(sy+mix(19,readyY,transfer)-12*gather,-Math.ceil(bottom)-(fall?1:3))
  const roll=unit((targetX-sx-12)/12)
  const shoulderX=sx-4+roll*7+spin*.6+3*cut-2*withdrawal
  const shoulderY=sy+3+tilt*2-roll*2
  const dx=targetX-shoulderX,dy=targetY-shoulderY
  const scaleArm=min(1,22.8/max(.001,Math.hypot(dx,dy)))
  const hx=round(shoulderX+dx*scaleArm)
  const hy=round(shoulderY+dy*scaleArm)
  const back=uncoil
  // A two-handed grip closes around the shaft while the pommel is
  // coming forward. The free dagger stays clear of the drawing hand.
  const support=heavy?ease((ready-.18)/.4):0
  const fx=mix(sx+mix(8,knives?18:12,back)-spin*2-3*dodge+push*2-
    (knives?6:13)*cut-4*follow+4*block,hx-8*cos(angle),support)
  const fy=mix(sy+mix(17,knives?4:6,back)+armOffset*.32+4*fall+
    5*cut+4*withdrawal,hy-8*sin(angle),support)
  const offAngle=mix(-.82,-.94-angle*.46+cut*.51-follow*.46,draw)
  const drawn=ease((ready-.20)/.35)
  const grip=ease((ready-.08)/.18)
  const depth=heavy?mix(.5,1,drawn):drawn
  const gear=drawFromDepth(brush,depth,mix(.65,1,drawn))
  const gripX=mix(sx-2,hx,grip),gripY=mix(sy+10,hy,grip)
  if(!heavy && ready<.29) sling(brush,sx,sy,weapon,grip)
  if(knives && drawn>0) dagger(gear,fx,fy,offAngle,true)
  if(heavy && ready<.35) hammer(gear,gripX,gripY,angle)
  const farAngle=arm(brush,sx+4,sy+2,fx,fy,true)
  if(!heavy||ready<.35)gauntlet(brush,fx,fy,farAngle,true)
  ribbons(brush,sx,sy,t,uncoil,travel,pose.together&&!pose.partner)
  coat(brush,bx,by,sx,sy,uncoil,travel,spin,t)
  const headX=sx+round(1+3*push+2*fall+gather*2)
  const headY=sy-8+round(1.2*abs(tilt)+2*fall)
  const nod=tilt*.085+fall*.17+gather*.07
  // Keep the nape joined to the collar through the full lunge.
  brush.at()
  brush.line('ink',sx,sy-1,headX,headY+5,6)
  brush.line('shade',sx,sy-2,headX,headY+5,4)
  brush.line('cheek',sx+1,sy-2,headX+1,headY+5,2)
  collar(brush,sx,sy,travel)
  if(pose.relic)clasp(brush,pose.relic,sx+5,sy+2)
  pose.heads.draw(brush,pose.partner?'partner':'keeper',headX,headY,0,blink,nod,force>.2||brace>.3)
  const nearAngle=arm(brush,shoulderX,shoulderY,hx,hy,false)
  if(heavy && ready>=.35){
    hammer(gear,hx,hy,angle)
    gauntlet(brush,fx,fy,farAngle,true)
  }
  if(!heavy && drawn>0){
    if(knives)dagger(gear,hx,hy,angle,false)
    else blade(gear,hx,hy,angle,reach)
  }
  gauntlet(brush,hx,hy,nearAngle,false)
  sleeve(brush,shoulderX,shoulderY,tilt*.65+spin*.08-roll*.2)
  const u=knives?30:heavy?35:reach-3,v=knives?-8:0
  return {x:gripX+depth*(u*cos(angle)-v*sin(angle)),y:-gripY-depth*(u*sin(angle)+v*cos(angle)),
    gripX,gripY:-gripY,shoulderX,shoulderY,fx,fy,offAngle}
}
