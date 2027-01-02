// X is screen right, Y is down. Project the actor's pelvis and shoulders
// along two different axes, then put weight on the planted boot. Opposite
// arms follow the strides unless they are carrying something.
const {sin,cos,abs,max,min,round,PI}=Math
const wearApron = new Set(['dessa','cook','fishmonger','potter','eda'])
const longCoat = new Set(['keeper','pilot','passenger','villager','trader','finch'])
const longSkirt = new Set(['villager','passenger','dyer'])
const basket = new Set(['trader','fishmonger'])
const freeArm = new Set(['villager','tavi','fishmonger','trader','pilot','orro','dessa'])

// A stride starts at heel contact. During support, counter the body's
// translation at a constant rate. During recovery the heel folds behind the
// knee first, then the lower leg extends ahead of the body for the landing.
export function stepAt(cycle,run) {
  const contact=.48-.085*run
  const length=(1.66+.69*run)*40
  const u=max(0,(cycle-contact)/(1-contact))
  const bend=sin(u*PI)
  const swing=u*u*(3-2*u)
  return {
    travel:length*(contact*.5-cycle+swing),
    lift:bend*bend*(7+7*run)*(1+.42*cos(u*PI)),
    toe:sin(2*PI*u)*(.4+.17*run)+.26*bend,
    bend
  }
}

function foot({at,poly:p,line:l,dot:d},pose,sign) {
  const {front:f,side:s,phase,run,stance,hipX,hipY,sit,role}=pose
  const cycle=(phase/(2*PI)+(sign>0?0:.5))%1
  const {travel,lift:rise,toe:angle,bend}=stepAt(cycle,run)
  const far=s>.3?sign===1:travel*f<0
  const keeper=role==='keeper',wide=keeper||role==='trader'||role==='dessa'
  const step=pose.effort
  const stride=travel*step,lift=rise*step
  const stanceWidth=wide?6:longSkirt.has(role)?4:5
  const resting=1-step
  const spread=(stanceWidth*resting+4*step)*abs(f)+s*(wide?5:4)*resting
  const heelX=round(sign*spread+stride*s+sit*(8*s))
  const depth=f*stride*.29-sign*s*resting
  const heelY=round(-3-lift+min(2,max(-4.6,depth)))
  const hip=hipX+sign*(3.5-2.5*s)
  const fold=step*bend*(6+3*run)
  const flex=1.65+fold+.32*lift+sit*8+resting*(sign>0?1.5:-1)
  const kneeX=round((heelX+hip)*.5+s*flex)
  const kneeY=round((hipY+heelY)*.5-lift*.32-sit*5+f*fold*.2)
  at(0,0)
  const stocking=longSkirt.has(role)||role==='potter'||role==='pilot'
  // Taper the breeches to the knee, then leave a break before the boot
  // cuff. Interpolate along the shin so a lifted heel carries its cuff.
  const midX=hip*.33+kneeX*.67,midY=hipY*.33+kneeY*.67
  const hose=far?'black':stocking?'teal1':'edge'
  l('ink',hip,hipY,midX,midY,7)
  l('ink',midX,midY,kneeX,kneeY,5)
  l(hose,hip,hipY,midX,midY,5)
  l(hose,midX,midY,kneeX,kneeY,3)
  l(far?'edge':stocking?'teal2':'wash',hip-1,hipY,midX-1,midY)
  const top=stocking?.38:.18
  const bootX=kneeX+(heelX-kneeX)*top,bootY=kneeY+(heelY-kneeY)*top
  l('ink',kneeX,kneeY,heelX,heelY,5)
  l(hose,kneeX,kneeY,bootX,bootY,3)
  l(far?'bark':'boot',bootX,bootY,heelX,heelY,3)
  l(far?'boot':'leather',bootX-1,bootY,heelX-1,heelY)
  at(bootX,bootY,Math.atan2(kneeX-heelX,max(4,heelY-kneeY))*.68+.08*stance)
  p('ink',-4,-2,4,-2,3,2,0,3,-3,2)
  p('bark',-3,-1,3,-1,2,1,0,2,-2,1)
  l(far?'boot':'leather',-2,-1,2,-1)
  if(!far&&wide&&!keeper){d('brass',-2,-1,2,2);d('gold',-2,-1,2)}
  at(heelX,heelY,s*angle*step)
  const toe=round(4+3*s),turn=s<.3?sign:1
  p('ink',-3*turn,-3,2*turn,-3,3*turn,-1,toe*turn,0,(toe+1)*turn,1,(toe+1)*turn,3,-3*turn,3)
  p(far?'boot':'leather',-2*turn,-2,2*turn,-2,2*turn,-1,toe*turn,1,toe*turn,2,-2*turn,2)
  l(stocking?'trim2':far?'leather':'seam',-2,-2,1,-2)
  l('bark',-2*turn,1,(toe-1)*turn,1)
  if(!far&&f>=0&&!keeper)l('bone',(toe-3)*turn,0,(toe-2)*turn,0)
}

function skirt({at,poly:p,line:l,dot:d},pose) {
  const {role,hipX,hipY,front:f,side:s,swing,run,sit}=pose
  at(hipX,hipY)
  const length=longSkirt.has(role)?20:role==='tavi'?8:longCoat.has(role)?13:wearApron.has(role)?9:7
  const drift=round(2*swing+run*4)
  const end=length-(sit?5:0)
  const train=round(9+6*s*run+1.6*swing)
  if(role==='keeper'){
    const back=7+round(s*(pose.effort+3*run)+swing)
    p('ink',-6,-3,5,-3,8,7,3,8,1,6,-2,9,-back,7)
    p('teal1',-5,-2,5,-2,7,6,3,7,1,5,-2,8,1-back,6)
    p('teal2',-4,-2,4,-2,5,5,1,4,-2,7,3-back,5)
    l('teal3',-3,0,-5,5)
    return
  }
  if(role==='pilot'){
    const tail=train+4+drift
    const reach=round(4+s*3)
    p('ink',-5,-4,5,-4,6,1,9,end-2,5,end,2,6,-4,end,-tail,end-3,-tail+3,end-6,-tail-1,end-7,-7,2)
    p('teal0',-5,-3,5,-3,5,1,8,end-3,5,end-1,2,4,-4,end-1,-tail+2,end-3,-tail+4,end-6,-tail+1,end-7,-6,2)
    p('teal1',-5,-2,5,-2,5,2,7,end-4,5,end-2,3,2,-4,end-2,-tail+4,end-3,-tail+5,end-6,-tail+2,end-7,-6,2)
    p('teal2',-5,-2,2,0,-4,end-5,-tail+2,end-7,-7,3)
    p('teal3',-5,0,-4,2,-9,end-7,-tail+2,end-7)
    p('teal2',4,-1,5,1,8,end-4,6,end-3)
    l('gold',-tail+3,end-4,-5,end-3)
    l('gold',-5,end-3,1,1)
    l('gold',4,2,7,end-4)
    if(f>=0){
      p('bone',-3,0,reach-2,0,reach,end-6,reach-3,end-3,-6,end-5)
      p('shell',-3,0,reach-3,0,reach-2,end-6,-1,end-4,-5,end-6)
      p('ivory',-2,0,1,0,-2,end-6,-4,end-7)
      p('teal2',-6,0,-4,1,-7,end-4,-10,end-4)
      l('teal4',-6,2,-9,end-5)
      l('gold',-6,end-5,-2,end-3)
      l('gold',-2,end-3,reach,end-6)
    }
    return
  }
  p('ink',-5,-3,5,-3,6,1,10,end-2,5,end+1,0,end-2,-5,end+1,-train,end-1,-train-2,end)
  p('teal1',-5,-2,5,-2,5,1,9,end-3,5,end,0,end-3,-5,end,-train,end-2)
  p('teal2',0,0,5,1,8,end-3,5,end-1,3,end-3)
  l('teal3',5,1,8,end-5)
  p('teal2',-5,-2,-1,0,-5,end-2,-train,end-3)
  l('teal3',-6,0,-train,end-4)
  if(longSkirt.has(role)||role==='trader'){
    l('trim3',-train,end-3,-6,end-1)
    l('trim3',-6,end-1,-1,end-4)
    l('trim3',-1,end-4,5,end-1)
    l('trim3',5,end-1,8,end-4)
    d('gold',-6,end-3,2,2);d('gold',4,end-3,2,2)
    if(role==='villager') {
      l('trim2',-6,3,-9,end-6,2)
      l('trim3',-5,4,-8,end-7)
      d('trim4',-8,end-8,2);d('trim4',-7,end-10,2)
    }
  }
  if(role==='finch') {
    // A second, patched layer on the raincoat catches the sea wind.
    p('teal3',-5,-2,1,-1,-1,9,-train+1,end-2)
    l('teal4',-5,2,-train+2,end-3)
    l('teal1',-train+2,end-2,-2,end)
    l('teal4',1,3,3,end-4)
    d('teal1',4,5,3,4); d('teal2',5,6,2,2)
    d('teal4',5,5); d('teal4',4,8)
  }
  if(role==='eda'){
    // Scorched leather split into loops so she can kneel close to the kiln.
    p('ink',-8,-1,7,-1,10,15,5,17,1,12,-2,17,-10,14)
    p('bark',-7,0,6,0,9,14,5,16,1,10,-2,16,-9,13)
    p('leather',-7,1,5,1,7,11,4,10,2,7,-2,12,-7,11)
    p('seam',-6,1,-1,1,-3,7,-7,8)
    l('teal2',-7,10,0,7,2);d('teal1',2,6,3,2);d('teal1',-4,5,2)
    l('gold',-8,11,-3,13);d('brass',4,13,4);d('gold',5,13)
    l('trim2',8,-1,11,10,3);l('trim3',7,0,10,8)
    d('trim4',9,7,3)
  }else if(wearApron.has(role)&&f>=0){
    p('bark',-7,-1,6,-1,9,end+3,-7,end+4)
    p(role==='dessa'?'leather':'bone',-6,0,5,0,8,end+2,-6,end+3)
    p(role==='dessa'?'seam':'shell',-5,0,1,0,1,end+2,-5,end+2)
    l(role==='dessa'?'rope':'ivory',-4,2,-5,end-2)
    l('trim2',-6,end+1,7,end)
    l('trim3',-6,end,2,end-1)
    d('trim1',-3,3,6,4);d('trim4',-3,3,6);d('gold',-1,4,2)
  }
}

function coat({at,poly:p,line:l,dot:d},pose) {
  const {role,sx,sy,swing,hipX,hipY,front:f,side:s}=pose
  const w=round((role==='cook'||role==='trader'?9:longSkirt.has(role)?7:8)-s*2)
  const k=role==='keeper',apron=wearApron.has(role),light=role==='cook'
  const belt=round((role==='cook'||role==='trader'?7:6)-s)
  const pale=light?'shell':'teal3',dark=light?'bone':'teal2',high=light?'ivory':'teal4'
  const length=hipY-sy
  at(sx,sy,Math.atan2(sx-hipX,length))
  if(k){
    // Linen tunic with a broad shadow under the scarf and one side fold.
    p('ink',-w,-2,-3,-4,3,-4,w,-2,w,5,belt,length+1,-belt,length+1,-w,4)
    p('teal1',1-w,-1,-3,-3,3,-3,w-1,-1,w-1,5,belt-1,length,1-belt,length,1-w,4)
    p('teal2',1-w,0,0,2,w-2,0,w-3,6,1,length-1,-belt+2,length-2)
    p('teal3',2-w,0,0,2,2,4,0,7,2-w,4)
    l('teal3',3-w,5,2-belt,11)
    l('teal1',-2,length-4,3,length-6)
    at(hipX,hipY,.08*swing)
    l('ink',1-belt,0,belt-1,0,4)
    l('leather',1-belt,0,belt-1,0,2)
    if(f>=0){d('brass',round(s*3)-1,-1,3,3);d('seam',round(s*3),0)}
    return
  }
  p('ink',-w,-2,-3,-4,3,-4,w,-2,w,5,belt,length,-belt,length,-w,4)
  p(dark,-w+1,-1,-3,-3,3,-3,w-1,-1,w-1,5,belt-1,length,-belt+1,length,-w+1,4)
  p(pale,-w+1,0,-2,-1,2,-3,4,4,0,length-3,-belt+1,length-1)
  p(high,-w,0,-3,-2,1,-1,2,2,-2,4,-5,2,-6,5)
  if(f>=0){
    const spine=round(s*3)
    if(role==='eda'){
      for(const i of [-1,1]){
        l('ink',i*(w-2),0,i*4,6,4)
        l('leather',i*(w-2),0,i*4,6,2)
        d('gold',i*4-1,5,3,2)
      }
      p('bark',-6,5,6,5,7,15,-7,14)
      p('leather',-5,6,5,6,3,11,-6,13)
      d('teal1',-3,9,6,5);d('teal3',-3,9,6,2);d('brass',-1,10,2)
      d('gold',-5,6,2,2);d('gold',4,6,2,2)
    } else if(apron){
      l(role==='dessa'?'boot':'bone',-w+3,0,-3,6,3)
      l(role==='dessa'?'leather':'shell',w-2,0,4,6,3)
      p(role==='dessa'?'leather':'bone',-4+spine,5,5+spine,5,4+spine,13,-5+spine,13)
      p(role==='dessa'?'seam':'ivory',-4+spine,5,1+spine,5,-2+spine,10,-4+spine,11)
      l('brass',-4+spine,5,4+spine,5)
      d('gold',-4+spine,6,2,2)
    } else {
      l('teal0',spine-2,0,spine,12,2)
      l('gold',spine-2,2,spine,12)
      d('gold',spine-3,5);d('gold',spine-2,9)
      l('bark',-w+1,0,w-2,length-1,4)
      l('leather',-w+1,0,w-2,length-1,2)
      l('seam',-w,0,w-3,length-1)
      d('gold',-3,5,3,2);d('ivory',-3,5)
    }
  }else{
    p('teal1',-w,-1,0,-3,w,-1,w-1,5,1,10,-w+1,5)
    p('teal3',-w+1,0,0,0,w-1,0,w-2,3,0,6,-w+2,4)
    l('teal4',-w+1,1,-1,4)
    l('gold',-w+1,5,1,9);l('gold',1,9,w-2,5)
  }
  at(hipX,hipY,.08*swing)
  l('ink',-belt+1,0,belt-1,0,5);l('leather',-belt+1,0,belt-1,0,3)
  l('seam',-belt,-1,belt-1,-1)
  d('brass',-2,-2,5,5);d('gold',-2,-2,4,4);d('teal1',-1,-1,2,2);d('sun',-2,-2)
  if(!apron){
    d('bark',-belt-1,-2,5,6);d('leather',-belt,-1,4,4);d('seam',-belt,-1,4,2)
    d('gold',-belt+2,1);d('sun',-belt+1,1)
  }
}

function ribbons({at,line:l},pose) {
  const {side:s,sx,sy,time,run,effort,phase}=pose
  at(sx-4,sy-1)
  const fly=s*(6+9*effort+9*run)+3
  const end=22
  const path=pose.ribbon??=new Int16Array((end+1)*3)
  for(let j=1;j<=end;j++){
    const u=j/end
    const curve=sin(time*3-j*.23)+effort*.7*sin(phase-j*.22)
    path[j*3]=round(-fly*u+u*(-5+2*curve)-sin(u*PI)*2)
    path[j*3+1]=round(u*(19-run*8-6*s)+curve*u*2+sin(time*5-j*.29)*u)
    path[j*3+2]=curve<-.5?2:curve<-.22?1:0
  }
  // Stroke the entire contour before filling it. In a tight fold each
  // segment would otherwise overwrite the previous one in dark ink.
  for(let pass=0;pass<3;pass++)for(let j=1;j<=end;j++){
    const k=j*3,x=path[k],y=path[k+1],px=path[k-3],py=path[k-2]
    const w=min(4,end-j+1)
    if(pass===0)l('ink',px,py,x,y,w+2)
    else if(pass===1)l('crimson',px,py,x,y,w)
    else {
      l(path[k+2]?'silk':'red',px-.5,py-.5,x-.5,y-.5,max(1,w-1))
      if(path[k+2]===2)l('fire',px-1,py-1,x-1,y-1)
    }
  }
}
function collar({at,line:l,poly:p,dot:d},pose) {
  const {role,sx,sy,hx,hy,front,side,nod}=pose
  // Attach to the same moving anchor used by the stamped head. Paint
  // across the shoulder seam so the collar sits in front of the neck.
  const nape=hy+round(nod*4)+2
  const offset=round(side)
  at(0,0)
  l('ink',sx,sy-2,hx,nape,7)
  l('shade',sx,sy-2,hx,nape,5)
  l('skin',sx+offset,sy-2,hx+offset,nape+2,3)
  at(sx+round(side*1.4),sy-1)
  if(role==='keeper'){
    p('ink',-8,-5,-3,-4,3,-3,6,-5,8,-1,6,2,3,4,-5,3,-8,2)
    p('crimson',-7,-4,-4,-3,3,-2,6,-4,7,-1,6,1,3,3,-5,2,-7,1)
    p('red',-6,-3,-2,-1,6,-3,5,0,2,2,-3,2,-6,1)
    p('silk',-6,-3,-2,-1,4,0,-2,1,-6,0)
    l('fire',-6,-2,-4,-1)
    l('silk',2,1,4,0)
  }else{
    p('trim1',-8,-3,-1,-2,6,-3,8,0,1,5,-7,3)
    p('trim3',-8,-2,-2,0,6,-2,5,0,0,3,-7,1)
    if(front>-.2){d('gold',1,1,3,3);d('ivory',1,1,2)}
  }
}

function arm({at,poly:p,line:l,dot:d},pose,sign,artist) {
  const {side:s,front:f,drive,sx,sy,role,act,work,run,time}=pose
  const k=role==='keeper',far=sign>0&&s>.3
  const tool=sign<0, carry=!k
  const reach=sign*drive
  const slack=1-pose.effort
  const sway=.6*sin(time*2.1+.4)*slack
  const advance=-reach
  const roll=advance*1.9+sway*.65
  const x0=sx+sign*(1.8+5.4*abs(f))+s*roll
  const y0=sy+2-sign*s*.75+sign*(.7*slack-sway*.6)-abs(advance)*1.25+f*reach
  let ex=x0+sign-round(s*reach*6), ey=y0+9+sign*pose.walk
  let x=x0+sign*2-s*reach*11+s*4, y=ey+9-abs(reach)*2
  const swingArm=k||(!tool&&freeArm.has(role)&&(act==='walk'||act==='idle'))
  if(swingArm) {
    // Swing from the shoulder. Let the wrist trail by part of a step,
    // so that the forearm keeps flexing as the upper arm changes direction.
    const upper=-.18-.3*run+advance*(.69+.42*run)-.19*pose.walk*sign
    const lower=upper+(.53+.21*sign)*slack+(.58+.97*run)*pose.effort+.23*sign*pose.walk
    const across=max(0,advance*f)
    const open=abs(f)*(2.55+.65*slack-across)
    ex=x0+s*10*sin(upper)+sign*open
    ey=y0+10*cos(upper)-across
    x=ex+s*(10*sin(lower)+sway)-sign*abs(f)*(.95+across*(4.4+run*2.4)+slack*sway)
    y=ey+10*cos(lower)-across*2
    // Seen head-on, the elbow foreshortens while the fist comes up
    // across the chest. Keep its silhouette clear of the neck scarf.
    if(f>.4 && advance>0){
      const curl=advance*f*f
      ey+=curl*(1+4*run)
      y+=curl*(sy+9-3*run-y)
    }
  }
  if(carry&&!swingArm){
    const u=sign<0?-1:1
    x=sx+u*(9-3*s)+s*9; y=sy+15+u*pose.walk*1.5
    if(role==='pilot') {x-=tool?5:0;y-=tool?1:0}
    if(role==='cook'||role==='dessa'){
      x=sx+u*9+s*5
      const tapping=act==='tap'||act==='chisel'
      y=sy+(tool?tapping?10-work*6:18:14)
      if(tool){ex=x0-2;ey=sy+7}
    }
    if(role==='tavi' && act==='sit'){x=sx+u*6+s*6;y=sy+10}
    if(role==='potter'||role==='passenger') {
      x=sx+u*5+s*8
      y=sy+15+(act==='fold'?sin(time*3)*2:0)
    }
    if(basket.has(role)&&tool){x=sx-11+7*s;y=sy+18}
    if(role==='finch'){
      const pull=act==='work'?5*work:0
      x=sx+(tool?-8+10*s:8+5*s+pull)
      y=sy+(tool?13:11-pull)
      ex=x0+u*3+s*1.5; ey=sy+12
    }
    if(role==='dyer'){
      const lift=act==='fold'||act==='work'?2*sin(time*3):0
      x=sx+(tool?-6+10*s:7+7*s)
      y=sy+(tool?15:11)-lift
      ex=x0+u*2+s*2; ey=sy+12
    }
    if(act==='work'){
      const inspect=max(0,sin(time*2))
      if(role==='potter'||role==='villager') y-=7*inspect
      if(role==='pilot'&&tool) {x-=2*inspect;y-=3*inspect}
      if(role==='tavi'){
        // Pull a strand tight between the ticket and the coil.
        x+=u*4*work
        y-=7*work
      }
      if((role==='trader'||role==='fishmonger')&&!tool) {
        // Weigh a pear or check a catch, then return it to the basket.
        x=sx-8+5*s+inspect*14
        y=sy+12-inspect*13
        ex=x0+3*inspect
      }
      if(role==='orro'&&tool){x+=4*inspect;y-=6*inspect}
    }
  }
  if(!tool && (act==='talk'||act==='wave'||act==='offer')){
    ex=sx+12-s*3;ey=sy+7
    x=sx+15-s*3+sin(time*9)*3
    y=act==='wave'?sy-5:sy+5+sin(time*5)*3
  }
  if(tool&&act==='offer'){
    x=sx-10+s*25;y=sy+7+sin(time*3)
    ex=x0-4+s*9;ey=sy+8
  }
  if(!tool&&act==='listen'){x=sx+9;y=sy-5;ex=sx+13;ey=sy+4}
  if(role==='eda'){
    const shake=act==='work'?sin(time*11):0
    if(act==='offer'){
      // Keep the sieve low in one hand and offer the hot coal on the other.
      x=sx+(tool?-13:15)+s*(tool?4:3)
      y=sy+(tool?16:3+sin(time*3))
      ex=sx+(tool?-12:11)
      ey=sy+(tool?9:12)
    }else if(act==='talk'){
      x=sx+(tool?-13:14)+s*3
      y=sy+(tool?15:5+sin(time*6)*3)
    }else{
      x=sx+sign*11+s*9+shake*3
      y=sy+13+sign*shake*1.6
      ex=x0+sign*4
      ey=sy+7+sign*shake
    }
  }
  if(carry&&!swingArm){
    // Tools set the wrist target. Keep a soft bend in the elbow, projecting
    // it out from the ribs in front view and back behind the hand in profile.
    const loose=act==='walk'||act==='idle'
    if(loose){
      x+=s*(tool&&basket.has(role)?3*advance:1.5*advance)
      y+=.7*pose.stance+.5*sway
    }
    const dx=x-x0,dy=y-y0
    const span=Math.hypot(dx,dy)
    if(span>20){x=x0+dx*20/span;y=y0+dy*20/span}
    const bend=Math.sqrt(max(0,100-.25*span*span))
    const outside=sign*abs(f)-s*.62
    const targetX=(x0+x)/2+outside*bend*.7
    const targetY=(y0+y)/2+bend*(dy<0?.45:.52)
    const blend=loose?1:.52
    ex+=(targetX-ex)*blend
    ey+=(targetY-ey)*blend
  }
  at(0,0)
  l('ink',x0,y0,ex,ey,6);l(far?'teal1':'teal2',x0,y0,ex,ey,4)
  l(far?'teal2':'teal3',x0-1,y0,ex-1,ey,2)
  l('ink',ex,ey,x,y,5)
  l(k?'boot':far?'cheek':'skin',ex,ey,x,y,3)
  l(k?'seam':'light',ex-1,ey,x-1,y)
  if(role==='eda'){
    l('teal1',ex,ey,x,y,4);l('teal2',ex-1,ey,x-1,y,2)
    l('teal3',ex,ey,ex+(x-ex)*.55,ey+(y-ey)*.55)
    d('teal0',(ex+x)/2,(ey+y)/2,2,2)
    d('cheek',(ex+x)/2+1,(ey+y)/2-1)
  }
  // Cuff follows the forearm rather than staying horizontal through the swing.
  const wrist=Math.atan2(ex-x,y-ey)
  at(ex,ey,k?wrist:0)
  if(k){
    p('ink',-3,-2,3,-2,3,1,2,4,-2,4,-3,2)
    p(far?'boot':'leather',-2,-1,2,-1,2,2,0,3,-2,2)
    l(far?'boot':'seam',-2,0,1,0)
  }else{
    p('ink',-3,-3,4,-2,3,3,-3,2)
    p('trim2',-2,-2,3,-1,2,2,-2,1)
    l('trim4',-2,-2,2,-1)
  }
  at(x0,y0,k?Math.atan2(x0-ex,ey-y0)*.65:0)
  if(k){
    p('ink',-4,-1,-2,-4,2,-4,4,-1,3,4,-3,4)
    p('teal2',-3,-1,-2,-3,2,-3,3,-1,3,3,-2,3)
    p('teal3',-3,-1,-2,-3,2,-3,1,0,-3,2)
  }else{
    p('teal2',-3,-2,0,-4,3,-2,3,3,-3,3)
    l('teal3',-3,-2,0,-3,2);d('teal4',-4,-2,2)
  }
  if(carry)artist.drawProp({at,poly:p,line:l,dot:d},pose,{x,y,sign})
  if(k){
    at(x,y,wrist*.65)
    p('ink',-3,-3,2,-3,3,-1,3,2,1,4,-2,3,-3,1)
    p('boot',-2,-2,2,-2,2,1,0,3,-2,2)
    p(far?'boot':'leather',-2,-2,1,-2,1,1,-1,2,-2,1)
    l(far?'leather':'seam',-2,-1,-2,1)
    d('seam',1,1)
    return
  }
  at(x,y)
  p('ink',-3,-2,-1,-3,2,-3,3,-1,3,2,0,3,-3,2)
  if(role==='eda'){
    d('teal2',-2,-1,4,4);d('teal3',-2,-1,4,2)
    d('cheek',-3,-2,5);d(act==='offer'&&!tool?'gold':'skin',-1,-2,3)
    d('teal0',-2,1,3)
  }else{
    p('cheek',-2,-1,-1,-2,2,-2,2,2,-1,3,-2,2)
    p('skin',-2,-1,-1,-2,1,-1,2,2,-1,3,-2,1)
    d('light',-2,-1,2,2)
    d('cheek',1,1)
    d('skin',-2,-2,4)
    if(role==='dyer'){
      d('stain',-2,1,4);d('trace',-2,0,2)
      d('trace',1,-2)
    }
  }
}

export function drawFigure(brush,pose){
  const {side:s,front:f,role,act,phase,time,run,effort,artist,portrait}=pose
  const sit=act==='sit'?1:0
  const impact=act==='tap'||act==='chisel'||act==='work'
  const swing=sin(time*2.6)*.28+effort*sin(phase-.55)*.72
  const drive=cos(phase-.12)*effort
  const walk=sin(phase)*effort
  const stance=sin(phase*2)*effort
  const spring=round(effort*(.5-(1.45+run*.85)*cos(phase*2-.62)))
  const bow=act==='bow'?1.8+sin(time*3):act==='work'&&role==='eda'?1.2+.3*sin(time*5.5):0
  // Let the pelvis settle over the support leg. The ribcage counter-rotates
  // while the head tracks the direction of travel instead of the shoulders.
  const rest=1-effort
  const balance=basket.has(role)?1.6:role==='orro'?1:role==='pilot'?-1:.75
  const hipX=round(abs(f)*(balance*rest+1.6*walk)+s*.7*stance)
  // A longer supporting leg gives the belt room to turn independently
  // of the shoulders. Tavi still sits exactly on his crate.
  const hipY=sit?-17:-(role==='tavi'?30:33)-spring
  const lean=role==='orro'?2:role==='potter'||role==='passenger'?-.8:0
  const sx=hipX+round(s*(effort*1.9+run*3.5+bow*2+lean)-.72*f*drive-.5*walk+
    (.66*sin(time*1.8)-abs(f)*balance*.8)*rest)
  const sy=hipY-17+round(.6*cos(time*2.1)*rest+1.6*bow+.8*stance+run)
  const hx=sx+round(s*(1+run*2)+.5*f*drive+.4*walk)
  const hy=sy-7+round(.38*bow+.6*sit-.55*stance)
  const gaze=act==='listen'?-.14:act==='fold'?.11:act==='talk'?.065*sin(time*7):0
  const nod=.023*stance+.045*drive+.07*run+.08*bow+.12*sit+gaze
  const work=impact ? abs(sin(time*3.15)) : .13+.1*sin(time*2.1)
  Object.assign(pose,{swing,drive,walk,stance,hipX,hipY,sx,sy,hx,hy,nod,work,sit})
  const near=drive*f>s?1:-1
  const keeper=role==='keeper'
  const kitBehind=f>-.1
  if(kitBehind)artist.drawKit(brush,pose)
  if(keeper&&kitBehind)ribbons(brush,pose)
  if(sit&&role==='tavi')artist.drawSeat(brush,pose)
  foot(brush,pose,-near)
  foot(brush,pose,near)
  if(!keeper&&f<-.5)arm(brush,pose,-1,artist)
  const handInFront=f>.4&&(s<=.3||keeper&&drive<-.25||act==='work'&&(role==='trader'||role==='fishmonger'))
  if(!handInFront)arm(brush,pose,1,artist)
  skirt(brush,pose)
  coat(brush,pose)
  if(!kitBehind)artist.drawKit(brush,pose)
  if(handInFront)arm(brush,pose,1,artist)
  if(f>=-.5||keeper)arm(brush,pose,-1,artist)
  collar(brush,pose)
  if(keeper&&pose.relic&&f>=0)pose.clasp(brush,pose.relic,sx+round(3*s)+3,sy+2)
  portrait.drawHead(brush,pose)
  if(keeper&&!kitBehind)ribbons(brush,pose)
}
