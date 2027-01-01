// X is screen right, Y is down. Project the actor's pelvis and shoulders
// along two different axes, then put weight on the planted boot. Opposite
// arms follow the strides unless they are carrying something.
const {sin,cos,abs,max,min,round,PI}=Math
const wearApron = new Set(['dessa','cook','fishmonger','potter','eda'])
const longCoat = new Set(['keeper','pilot','passenger','villager','trader'])

function foot({at,poly:p,line:l,dot:d},pose,sign) {
  const {front:f,side:s,drive,walk,run,stance,hipX,hipY,sit,role}=pose
  const far=s>.3?sign===1:sign*drive*f<-.15
  // A planted boot travels back relative to the body. Match the middle of
  // that stroke to the metres per step used by the travelling pose clock.
  const stride=drive*sign*(11+4.5*run), lift=max(0,-sign*walk)*(6+6*run)
  const wide=role==='keeper'||role==='trader'||role==='dessa'
  const step=pose.effort
  const stanceWidth=wide?7:role==='passenger'||role==='villager'?4:5
  const spread=stanceWidth*(1-s)+s*(wide?5:3)*(1-step)
  const heelX=round(sign*spread+stride*s+sit*(8*s))
  const heelY=min(-3,round(-3-lift+f*stride*.36-sign*s))
  const kneeX=round((heelX+hipX+sign*(4-3*s))*.5+s*(1.2+lift*.91+sit*8))
  const kneeY=round((hipY+heelY)*.5-lift*.34-sit*5)
  const hip=hipX+sign*(4-3*s)
  at(0,0)
  const stocking=role==='passenger'||role==='villager'||role==='potter'||role==='pilot'
  l('ink',hip,hipY,kneeX,kneeY,wide?9:7)
  l(far?'black':stocking?'teal1':'edge',hip,hipY,kneeX,kneeY,wide?7:5)
  l(far?'edge':stocking?'teal2':'wash',hip-1,hipY,kneeX-1,kneeY,2)
  l('ink',kneeX,kneeY,heelX,heelY,7)
  l(far?'black':'bark',kneeX,kneeY,heelX,heelY,5)
  l(far?'bark':'boot',kneeX-1,kneeY,heelX-1,heelY,3)
  l(far?'boot':'leather',kneeX-1,kneeY,heelX-1,heelY)
  at(kneeX,kneeY+(stocking?5:2),.14*stance)
  p('ink',-5,-2,4,-2,4,3,0,4,-4,3)
  p('bark',-4,-1,3,-1,3,2,0,3,-3,2)
  l(far?'boot':'leather',-3,-1,3,-1,2)
  if(!far&&wide){d('brass',-2,0,2,2);d('gold',-2,0,2)}
  at(heelX,heelY,s*(.033*lift-.16*sign*drive*(1-abs(walk))))
  const toe=round(4+3*s)
  if(sign<0&&s<.3)at(heelX-1,heelY)
  p('ink',-4,-3,2,-3,4,-1,toe-1,-1,toe+1,1,toe+1,3,-4,3)
  p(far?'boot':'leather',-3,-2,2,-2,3,-1,toe,0,toe,2,-3,2)
  if(stocking)l('trim2',-2,-2,2,-2,2)
  l(far?'leather':'seam',-3,-2,1,-2)
  l('bark',-3,1,toe-1,1)
  if(!far&&f>=0)d('bone',toe-3,0,2)
}

function skirt({at,poly:p,line:l,dot:d},pose) {
  const {role,hipX,hipY,front:f,side:s,swing,run,sit}=pose
  at(hipX,hipY)
  const length=role==='villager'||role==='passenger'?18:role==='tavi'?9:longCoat.has(role)?14:wearApron.has(role)?10:7
  const drift=round(2*swing+run*4)
  const end=length-(sit?5:0)
  const train=round(10+6*s*run+1.6*swing)
  if(role==='keeper'||role==='pilot'){
    const tail=train+8+drift
    const reach=round(5+s*4)
    p('ink',-7,-7,7,-7,8,1,11,end-3,6,end+1,2,5,-5,end,-tail,end-4,-tail+4,end-7,-tail-2,end-8)
    p('teal0',-6,-6,6,-6,7,1,10,end-4,6,end,2,2,-6,end-1,-tail+2,end-4,-tail+5,end-7,-tail,end-8)
    p('teal1',-6,-4,6,-4,7,2,9,end-4,6,end-1,3,2,-4,end-2,-tail+4,end-4,-tail+7,end-7,-tail+1,end-8)
    p('teal2',-6,-3,2,-1,-4,end-5,-tail+3,end-8,-10,2)
    p('teal3',-7,-2,-4,1,-11,end-8,-tail+3,end-8)
    p('teal2',4,-1,7,1,10,end-5,7,end-3)
    l('gold',-tail+3,end-5,-6,end-3)
    l('gold',-6,end-3,1,1)
    l('gold',5,2,9,end-4)
    if(f>=0){
      p('bone',-4,0,reach-2,0,reach,end-6,reach-4,end-3,-8,end-5)
      p('shell',-4,0,reach-3,0,reach-3,end-6,-2,end-4,-7,end-6)
      p('ivory',-3,0,0,0,-3,end-6,-6,end-7)
      p('teal2',-8,0,-5,1,-9,end-5,-13,end-4)
      l('teal4',-7,2,-12,end-5)
      l('gold',-8,end-5,-3,end-3)
      l('gold',-3,end-3,reach,end-6)
    }
    return
  }
  p('ink',-7,-7,7,-7,8,1,12,end-2,5,end+1,0,end-2,-6,end+1,-train,end-1,-train-3,end)
  p('teal1',-6,-6,6,-6,7,1,11,end-3,5,end,0,end-3,-6,end,-train-1,end-2)
  p('teal2',0,-3,5,-3,10,end-3,6,end-1,4,end-3)
  l('teal3',6,1,9,end-5)
  p('teal2',-6,-3,-1,0,-5,end-2,-train,end-3)
  l('teal3',-7,0,-train,end-4,2)
  if(role==='passenger'||role==='villager'||role==='trader'){
    l('trim3',-train,end-3,-6,end-1)
    l('trim3',-6,end-1,-1,end-4)
    l('trim3',-1,end-4,5,end-1)
    l('trim3',5,end-1,10,end-4)
    d('gold',-6,end-3,2,2);d('gold',4,end-3,2,2)
    if(role==='villager') {
      l('trim2',-8,3,-11,end-6,2)
      l('trim3',-7,4,-10,end-7)
      d('trim4',-9,end-8,2);d('trim4',-8,end-10,2)
    }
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
  const {role,sx,sy,swing,hipX,hipY,front:f,side:s,drive}=pose
  const w=round((role==='cook'||role==='trader'?11:role==='passenger'||role==='villager'?8:9)-s*2)
  const k=role==='keeper',apron=wearApron.has(role),light=k||role==='cook'
  const pale=light?'shell':'teal3',dark=light?'bone':'teal2',high=light?'ivory':'teal4'
  const length=hipY-sy
  at(sx,sy)
  d('ink',-4,-7,9,9)
  d('shade',-3,-6,7,7)
  d('skin',-1,-5,4,5)
  at(sx,sy,.05*drive-.18*s*pose.run)
  p('ink',-w,-2,-4,-5,4,-5,w,-2,w+1,4,w-2,length+1,0,length+3,-w+1,length+1,-w-1,4)
  p(dark,-w+1,-1,-4,-4,3,-4,w-1,-1,w,4,w-3,length,0,length+2,-w+2,length,-w,4)
  p(pale,-w,0,-2,-1,2,-3,5,4,0,length-3,-w+2,length-1)
  p(high,-w,0,-3,-2,1,-1,2,2,-2,4,-5,2,-6,5)
  if(f>=0){
    const spine=round(s*5)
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
  l('ink',-w+2,0,w-2,0,5);l('leather',-w+2,0,w-2,0,3)
  l('seam',-w,-1,w-2,-1)
  d('brass',-2,-2,5,5);d('gold',-2,-2,4,4);d('teal1',-1,-1,2,2);d('sun',-2,-2)
  if(!apron){
    d('bark',-w-1,-2,6,7);d('leather',-w,-1,5,5);d('seam',-w,-1,5,2)
    d('gold',-w+2,1);d('sun',-w+1,1)
  }
}

function ribbons({at,line:l},pose) {
  const {side:s,sx,sy,time,run}=pose
  at(sx-3,sy-1)
  const fly=s*(8+18*run)+5
  const path=pose.ribbon??=new Int16Array(36*3)
  for(let n=0;n<2;n++){
    const end=n?29:35
    for(let j=1;j<=end;j++){
      const u=j/end
      const curve=sin(time*4-j*.17+n*2)
      path[j*3]=round(-(n?.85:1)*fly*u+u*((n?8:-8)+4*curve)+sin(u*PI*2)*3)
      path[j*3+1]=round(u*((n?19:29)-run*11-8*s)+curve*u*4+sin(time*5-j*.29)*u*1.5)
      path[j*3+2]=curve<-.5?2:curve<-.22?1:0
    }
    // Stroke the entire contour before filling it. In a tight fold each
    // segment would otherwise overwrite the previous one in dark ink.
    for(let pass=0;pass<3;pass++)for(let j=1;j<=end;j++){
      const k=j*3,x=path[k],y=path[k+1],px=path[k-3],py=path[k-2]
      const w=min(n?5:4,end-j+2)
      if(pass===0)l('ink',px,py,x,y,w+2)
      else if(pass===1)l('crimson',px,py,x,y,w)
      else {
        l(path[k+2]?'silk':'red',px-.5,py-.5,x-.5,y-.5,w-1)
        if(path[k+2]===2)l('fire',px-1,py-1,x-1,y-1)
      }
    }
    for(let j=end-7;j<=end-4;j+=3){
      const x=path[j*3],y=path[j*3+1]
      l('gold',x-1,y-1,x+1,y+1)
    }
  }
}
function collar({at,line:l,poly:p,dot:d},pose) {
  const {role,sx,sy,front}=pose
  at(sx,sy)
  if(role==='keeper'){
    p('ink',-10,-5,-3,-4,3,-3,7,-5,10,-1,8,3,3,5,-5,4,-10,2)
    p('crimson',-9,-4,-4,-3,3,-2,7,-4,9,-1,7,2,3,4,-5,3,-9,1)
    p('red',-8,-3,-2,-1,7,-3,6,0,2,3,-3,3,-7,2)
    p('silk',-8,-3,-2,-1,5,0,-2,2,-7,1)
    l('fire',-7,-2,-4,-1)
    l('silk',2,2,5,1)
    d('gold',6,-2,2,3);d('sun',6,-2,2)
  }else{
    p('trim1',-8,-3,-1,-1,6,-3,8,0,1,4,-7,2)
    p('trim3',-8,-2,-2,0,6,-2,5,0,0,2,-7,1)
    if(front>-.2){d('gold',1,1,3,3);d('ivory',1,1,2)}
  }
}

function arm({at,poly:p,line:l,dot:d},pose,sign,artist) {
  const {side:s,front:f,drive,sx,sy,role,act,work,run,time}=pose
  const k=role==='keeper',far=sign>0&&s>.3
  const tool=sign<0, carry=!k
  const reach=sign*drive
  const x0=sx+sign*(8-5*s), y0=sy+2-sign*s+f*reach
  let ex=x0+sign*2-round(s*reach*6)-s*run*5, ey=y0+8+sign*pose.walk
  let x=x0+sign*3-s*reach*(11+run*3)+s*4, y=ey+8-run*5-abs(reach)*2
  if(k) {
    const forward=max(0,-f*reach)
    const slack=1-pose.effort
    ex+=sign*(slack*1.5-forward*2)
    x-=sign*forward*(4+run*3)
    x+=sign*slack*(3-5*s)+slack*1.5
    y+=slack*(sign>0?.3:1.5)
    ey-=forward*2
    y-=forward*7
  }
  if(carry){
    const u=sign<0?-1:1
    x=sx+u*(9-3*s)+s*9; y=sy+15+u*pose.walk*1.5
    if(!tool&&['villager','tavi','fishmonger','trader','pilot','orro'].includes(role)){
      x=sx+12+s*2
      y=sy+19+pose.walk*2
      ex=x0+2
      ey=sy+11
    }
    if(role==='pilot') {x-=tool?5:0;y-=tool?1:0}
    if(role==='cook'||role==='dessa'){
      x=sx+u*9+s*5
      y=sy+(tool?10-work*6:14)
      if(tool){ex=x0-2;ey=sy+7}
    }
    if(role==='tavi' && act==='sit'){x=sx+u*6+s*6;y=sy+10}
    if(role==='potter'||role==='passenger') {
      x=sx+u*5+s*8
      y=sy+15+(act==='fold'?sin(time*3)*2:0)
    }
    if((role==='trader'||role==='fishmonger')&&tool){x=sx-11+3*s;y=sy+17}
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
  at(0,0)
  l('ink',x0,y0,ex,ey,8);l(far?'teal1':'teal2',x0,y0,ex,ey,6)
  l(far?'teal2':'teal3',x0-1,y0,ex-1,ey,2)
  l('ink',ex,ey,x,y,6)
  l(k?'boot':far?'cheek':'skin',ex,ey,x,y,4)
  l(k?'seam':'light',ex-1,ey,x-1,y)
  if(role==='eda'){
    l('teal1',ex,ey,x,y,4);l('teal2',ex-1,ey,x-1,y,2)
    l('teal3',ex,ey,ex+(x-ex)*.55,ey+(y-ey)*.55)
    d('teal0',(ex+x)/2,(ey+y)/2,2,2)
    d('cheek',(ex+x)/2+1,(ey+y)/2-1)
  }
  at(ex,ey)
  p('ink',-4,-3,4,-2,4,3,-3,2)
  p(k?'leather':'trim2',-3,-2,3,-1,3,2,-3,1)
  l(k?'gold':'trim4',-3,-2,2,-1)
  at(x0,y0)
  if(k){
    p('ink',-6,-2,-3,-6,3,-6,6,-3,6,3,2,5,-6,4)
    p('bone',-5,-1,-2,-5,3,-5,5,-2,5,2,2,4,-5,3)
    p('shell',-5,-2,-2,-5,3,-5,4,-1,-2,1,-5,0)
    p('ivory',-4,-3,-2,-5,2,-4,-2,-1,-5,-1)
    l('gold',-5,2,3,3);d('brass',-3,1,2,2);d('sun',-3,1)
    d('brass',1,2,2,2);d('gold',1,2)
  }else{
    p('teal2',-4,-2,0,-4,4,-2,4,3,-4,3)
    l('teal3',-3,-2,0,-3,2);d('teal4',-4,-2,2)
  }
  if(carry)artist.drawProp({at,poly:p,line:l,dot:d},pose,{x,y,sign})
  at(x,y)
  p('ink',-3,-2,-1,-3,2,-3,3,-1,3,3,0,4,-3,3)
  if(role==='eda'){
    d('teal2',-2,-1,4,4);d('teal3',-2,-1,4,2)
    d('cheek',-3,-2,5);d(act==='offer'&&!tool?'gold':'skin',-1,-2,3)
    d('teal0',-2,1,3)
  }else{
    p(k?'boot':'cheek',-2,-1,-1,-2,2,-2,2,2,-1,3,-2,2)
    p(k?'leather':'skin',-2,-1,-1,-2,1,-1,2,2,-1,3,-2,1)
    d(k?'seam':'light',-2,-1,2,2)
    d(k?'brass':'cheek',1,1)
    d(k?'gold':'skin',-2,-2,4)
  }
}

export function drawFigure(brush,pose){
  const {side:s,front:f,role,act,phase,time,run,effort,artist,portrait}=pose
  const sit=act==='sit'?1:0
  const impact=act==='tap'||act==='chisel'||act==='work'
  const swing=sin(time*3)*.43+effort*sin(phase)*.57
  const drive=cos(phase)*effort
  const walk=sin(phase)*effort
  const stance=sin(phase*2)*effort
  const spring=round((walk*walk)*(2+run*2))
  const bow=act==='bow'?1.8+sin(time*3):act==='work'&&role==='eda'?1.2+.3*sin(time*5.5):0
  const hipX=round(drive*(1-s)*1.2)
  const hipY=-28-spring+round(11*sit)
  const tilt=role==='keeper'||role==='passenger'?1:role==='trader'||role==='cook'?-1:0
  const sx=hipX+round(s*(effort*2+run*3+bow*2)+tilt*(1-effort))
  const sy=hipY-16+round(.6*cos(time*3)+1.6*bow)
  const hx=sx+round(s*(1+run*3))
  const hy=sy-11+round(.65*bow+1.2*sit)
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
  const handInFront=f>.4&&(s<=.3||act==='work'&&(role==='trader'||role==='fishmonger'))
  if(!handInFront)arm(brush,pose,1,artist)
  skirt(brush,pose)
  coat(brush,pose)
  if(!kitBehind)artist.drawKit(brush,pose)
  if(handInFront)arm(brush,pose,1,artist)
  if(f>=-.5||keeper)arm(brush,pose,-1,artist)
  collar(brush,pose)
  portrait.drawHead(brush,pose)
  if(keeper&&!kitBehind)ribbons(brush,pose)
}
