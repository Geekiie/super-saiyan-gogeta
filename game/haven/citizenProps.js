// Travel kit, workshop tools and offerings on the fish steps.
// All loops draw on the same palette raster as the hands holding them.
export function drawKit({at,poly:p,line:l,dot:d},pose) {
  const {role,weapon,side,front,sx,sy,swing}=pose
  if(role==='dyer'){
    // The herringbone sweeps out from the clasp. Keep adjacent locks
    // attached when the head turns to follow a passing keeper.
    const {hx,hy,nod,time}=pose
    const anchor=front<-.9?2:front<-.3?6:9
    let x=hx-anchor,y=hy+Math.round(nod*4)+(front<-.9?4:-1)
    for(let j=0;j<7;j++){
      at(x,y)
      const curl=j%2?1:-1
      const w=j<4?4:3
      p('ink',-w+1,-2,w-2,-2,w,1,1,5,-2,5,-w,2)
      p('hair',2-w,-1,w-2,-1,w-1,1,0,4,-2,3,1-w,1)
      p('lock',2-w,-1,curl,0,w-2,2,-1,2,1-w,1)
      if(j%2===0)d('lustre',1-w,0,w-2)
      // The tip lags behind the clasp as a gust passes down the braid.
      const wind=Math.sin(time*2.3-j*.55)
      x-=.68+side*.7+.48*j+.65*wind+.81*curl
      y+=4.1-side*.55-.35*j+.26*j*wind
    }
    at(x+1,y-1)
    l('ink',-1,0,3,2,4);l('gold',-1,-1,3,1,2);d('ivory',0,-1,2)
    p('ink',-1,0,-6,3,-10,3,-5,6,-2,6,-3,8,2,4,2,2)
    p('lock',-1,1,-5,4,-2,5,-1,6,1,3)
    d('lustre',-3,3,2)
    return
  }
  if(role==='keeper'){
    // Sling the sword hilt near one shoulder. The hammer sits across the
    // shoulders. The two knives have short sheaths at the hip instead.
    // Carry the pommel behind the nape, leaving the profile unobstructed.
    at(sx-2,sy+10,-.75+.2*side+.05*swing)
    if(weapon==='daggers'){
      for(let i=-1;i<=1;i+=2){
        at(sx+8*i,sy+16,-i*.39)
        l('ink',0,-7,0,12,5);l('brass',0,-6,0,11,3)
        l('teal0',0,2,0,10,2);l('sky',-1,3,-1,8)
        l('gold',-3,0,3,0,2);l('sun',-3,0,-1,0)
        d('sky',-1,-6,2)
      }
      return
    }
    if(weapon==='hammer'){
      l('ink',0,-24,0,23,6)
      l('leather',0,-23,0,22,4)
      for(let i=8;i<22;i+=3)l('seam',-1,i-1,1,i)
      l('gold',-1,21,1,21,2)
      p('ink',-12,-27,12,-27,14,-24,14,-13,11,-10,-12,-10,-14,-13,-14,-25)
      p('pewter',-11,-26,11,-26,13,-24,13,-13,10,-11,-11,-11,-13,-13,-13,-24)
      p('edge',-12,-21,-4,-19,11,-22,12,-15,10,-12,-11,-12)
      p('teal1',-8,-25,9,-25,9,-12,-8,-12)
      p('teal3',-8,-25,9,-25,8,-22,-5,-19)
      for(let i of [-8,8]){
        l('brass',i,-25,i,-12,3);l('gold',i,-25,i,-15)
      }
      p('gold',-6,-19,0,-25,6,-19,0,-13)
      p('teal0',-4,-19,0,-23,4,-19,0,-15)
      d('sky',-1,-20,3,3);d('glow',-1,-20)
      l('steel',-12,-24,12,-24);l('shine',-12,-24,-9,-24)
      return
    }
    l('ink',0,-23,0,27,6);l('boot',0,-22,0,26,4)
    d('gold',-2,-23,5,3);d('sky',-1,-22,3,2);d('glow',-1,-22)
    for(let i=-19;i<-10;i+=3)l('seam',-1,i,1,i+1)
    l('ink',-7,-10,7,-10,4);l('gold',-7,-10,7,-10,2)
    l('sun',-7,-10,-4,-10);d('brass',-3,-11,6,5)
    d('teal1',-2,-10,4,3);d('sky',-1,-10,2,2);d('glow',-1,-10)
    l('teal0',0,-5,0,23,4);l('teal3',-1,-4,-1,22)
    l('gold',-2,-5,2,-5,2);l('gold',-2,22,2,22,2)
    d('gold',-1,25,3,3);d('sun',-1,25)
  }else if(role==='orro'){
    at(sx-side*10,sy+5,.12+.04*swing)
    // Skiff ribs lashed onto the surveyor's pack.
    p('ink',-10,-26,0,-34,10,-27,12,-7,10,10,-8,12,-13,-10)
    p('leather',-9,-25,0,-33,9,-26,11,-7,9,9,-8,11,-12,-10)
    p('seam',-8,-25,0,-32,8,-26,10,-10,6,-13,-2,-11,-10,-6)
    for(const i of [-6,0,6]){
      l('bark',i*.68,-26,i,9,2)
      l('rope',i*.68-1,-27,i-1,8)
    }
    for(const i of [-18,-10,4]){l('ropeLight',-10,i,10,i-3,2);l('brass',-10,i+1,10,i-2)}
    l('ink',-15,-8,-12,17,6);l('ivory',-15,-8,-12,16,4)
    d('bone',-17,-9,5,2);d('ink',-16,-9,3)
    l('trim2',-15,3,-11,3,3)
  }else if(role==='tavi' && (front<.5||side>.4)){
    drawCoil({at,poly:p,line:l,dot:d},sx-6*side,sy+10,.07*swing)
  }
}

export function drawCoil({at,poly:p,line:l,dot:d},x,y,angle){
  at(x,y,angle)
  for(let i=0;i<3;i++){
    const j=i*2
    const points=[-4-j,-5,-1,-9,4+j,-5,6+j,2,4+j,7,0,9,-4-j,6,-6-j,2,-4-j,-5]
    for(const [ink,width,off] of [['ink',4,0],['rope',2,0],['ropeLight',1,-1]])
      for(let k=0;k<16;k+=2)l(ink,points[k],points[k+1]+off,points[k+2],points[k+3]+off,width)
  }
  d('leather',-3,-10,7,6);d('seam',-3,-10,6,3);d('gold',-2,-9,4)
  l('ink',5,3,7,12,3);l('ropeLight',5,3,7,12)
}

// A crate behind Tavi's calves when bringing a letter close to read.
export function drawSeat({at,poly:p,line:l,dot:d},pose) {
  at(-5*pose.side,-1)
  p('ink',-11,-15,-6,-18,11,-18,11,-1,6,1,-11,1)
  d('bark',-10,-14,20,14)
  for(let i=-13;i<-1;i+=4){
    d('leather',-10,i,16,3)
    d('seam',-10,i,16)
    d('boot',7,i,3,3)
    d('brass',7,i,3)
  }
  l('seam',-9,-2,5,-13,2)
  d('rope',-9,-13,2,12)
  d('brass',4,-13,2,12)
  d('gold',-9,-12,2);d('gold',-9,-3,2)
}

function basket({at,poly:p,line:l,dot:d},x,y,fruit,angle) {
  at(x,y,angle)
  p('ink',-9,-1,-7,-6,-4,-9,4,-9,7,-6,9,-1,7,0,4,-5,-4,-5,-7,0)
  l('gold',-7,-2,-4,-7,2);l('rope',-4,-7,4,-7,2);l('rope',4,-7,7,-2,2)
  if(fruit) {
    for(const [a,b] of [[-7,-2],[-1,-3],[5,-1],[8,-3]]) {
      d('brass',a-2,b-1,5,5);d(a===5?'rose':'gold',a-2,b-1,4,4)
      d('sun',a-1,b-1,2);d('green',a,b-3,3,2);d('herb',a+2,b-3)
    }
  }else{
    p('ink',-10,-3,-4,-6,3,-4,8,-2,12,-6,11,1,5,-1,-4,1,-10,0)
    p('blue',-9,-3,-4,-5,5,-2,11,-5,10,-1,5,-1,-3,0,-8,-1)
    l('sky',-7,-3,-4,-4,2);l('ivory',-8,-1,0,-1)
    d('ink',-7,-3,2,2);d('shine',-6,-3)
  }
  p('ink',-11,-1,11,-1,8,9,-8,9)
  p('leather',-10,0,10,0,7,8,-7,8)
  p('seam',-10,0,2,0,-1,7,-7,7)
  for(let i=0;i<3;i++){
    l('rope',-9+i,1+2*i,9-i,1+2*i)
    for(let j=-6+i%2;j<=6;j+=3)d('brass',j,1+2*i)
  }
  l('ropeLight',-9,0,2,0)
}

function sieve({at,poly:p,line:l,dot:d},x,y,time,act) {
  const shake=act==='work'?Math.sin(time*11):0
  const hanging=act==='offer'||act==='talk'
  at(x+(hanging?-2:11),y+(hanging?4:0),hanging?-.24:shake*.14)
  // Copper collar, wire mesh and bits of slag. The tiny ring and a blue
  // bead slide in opposite directions as Eda tips the frame.
  p('ink',-14,-1,-10,-5,9,-5,14,-1,13,5,9,8,-8,8,-13,5)
  p('brass',-13,-1,-9,-4,9,-4,13,-1,12,4,8,7,-8,7,-12,4)
  p('teal0',-12,0,-8,-3,8,-3,12,0,8,4,-8,4)
  for(let u=-8;u<=8;u+=4){
    l('teal3',u-2,-2,u+2,3)
    l('teal2',u+2,-2,u-2,3)
  }
  d('ink',-6,-3,5,4);d('teal2',-5,-3,4,2)
  d('teal4',-5,-3,2);d('teal1',4,0,4,3)
  d('teal3',6,0,3);d('teal1',-3,2,3,2)
  const pos=Math.round(shake*2)
  d('brass',pos,-4,5,5);d('gold',pos,-4,4,4)
  d('teal0',pos+1,-3,2,2);d('sun',pos,-4,2)
  d('glaze',-pos-5,0,3,3);d('glow',-pos-5,0)
  l('rope',-12,2,-8,4,2);l('gold',-8,4,8,4,2)
  l('rope',8,4,12,2,2);l('ivory',-8,4,-2,4)
  for(const u of [-8,-4,0,4,8])d('bark',u,5,2,2)
  if(act==='work')for(let j=0;j<4;j++){
    const age=(time*2.2+j*.26)%1
    d(j===1?'trim3':'teal2',j*4-6+Math.sin(time*5+j),8+age*9,age<.5?2:1)
  }
}

function ember({at,poly:p,line:l,dot:d},x,y,time){
  at(x,y-3)
  const wind=Math.round(2*Math.sin(time*8.4))
  const peak=-15+Math.round(2*Math.sin(time*13))
  p('trim1',-5,-1,-6,-8,-4,-6,-3,-13,0,-10,wind,peak,4,-9,6,-4,4,0)
  p('trim2',-4,-1,-5,-6,-3,-4,-2,-11,0,-8,wind,peak+2,4,-7,5,-3,3,0)
  p('trim3',-3,-1,-3,-5,-1,-4,wind,-10,3,-5,2,-1)
  p('trim4',-2,-1,0,-7,2,-2,1,0)
  d('ivory',-1,-4,2,3)
  l('ink',-4,0,4,0,2);l('trim3',-2,0,2,0)
  for(let j=0;j<3;j++){
    const age=(time*1.65+j/3)%1
    d(age>.72?'trim2':'trim4',3*Math.sin(time*6+j)+age*4,-10-age*11,age>.5?1:2)
  }
}

function net({at,poly:p,line:l,dot:d},x,y,side,time) {
  // Three cork floats pull the top rope taut. Leave holes in the net so
  // the cloth and boots can still be read behind the diamonds.
  at(x,y)
  const width=17-6*side
  const pos=(i,j)=>{
    const sag=Math.sin(i*Math.PI/4)
    return [Math.round(i*width*.25-j*(.22+.17*side)+Math.sin(time*3-j*.7)*j*.23),
      Math.round(sag*(2+.56*j)+j*4-i*.45)]
  }
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){
    const a=pos(i,j),b=pos(i+1,j),c=pos(i,j+1),e=pos(i+1,j+1)
    const knot=[(a[0]+e[0])/2,(a[1]+e[1])/2]
    if(j===3&&i===3)continue
    l('cord',...a,...knot);l('cord',...knot,...e)
    l(j<2?'twine':'cord',...b,...knot);l('cord',...knot,...c)
    if(j===0)l('flax',...a,...b)
  }
  for(let i=0;i<=4;i+=2){
    const [u,v]=pos(i,0)
    p('ink',u-2,v-2,u,v-4,u+3,v-2,u+3,v+2,u,v+3,u-2,v+1)
    d('keel',u-1,v-2,3,4);d('float',u-1,v-2,3,2)
    l('flax',u-1,v,u+1,v);d('ivory',u-1,v-2)
  }
}

function sailcloth({at,poly:p,line:l,dot:d},x,y,side,swing) {
  at(x+5-side*2,y-2,.1*swing-.085)
  p('ink',-10,-3,-8,-8,0,-7,6,-9,12,-6,11,3,9,5,-6,6,-10,3)
  p('warp',-9,-3,-7,-7,0,-6,6,-8,11,-5,10,3,8,4,-6,5,-9,3)
  p('weft',-9,-3,-7,-6,0,-5,6,-7,10,-5,10,1,6,3,-5,4,-9,2)
  p('saffron',-9,-4,-7,-7,1,-6,6,-8,10,-5,6,-5,1,-2,-7,-2)
  l('sail',-7,-6,1,-5);l('sail',2,-5,6,-7)
  l('ivory',-4,-6,-1,-6);l('warp',-4,0,8,-3)
  l('saffron',-5,1,5,-1,2);l('sail',-4,2,2,1)
  // Sailmaker's double stripe and a dog-eared fold slipping from the roll.
  p('ink',2,-5,9,-6,9,4,9,11,5,10,3,12,1,6)
  p('weft',3,-4,8,-5,8,4,8,10,5,9,4,10,2,6)
  p('saffron',3,-4,7,-5,6,2,7,8,4,9,3,4)
  l('sail',3,-4,7,-5);l('ivory',3,4,7,3);l('ivory',4,6,7,5)
  d('stain',5,0,2,2);d('trace',5,0)
  l('bark',-4,-6,-4,4,2);l('ropeLight',-4,-6,-4,3)
}

export function drawProp(brush,pose,hand) {
  const {at,poly:p,line:l,dot:d}=brush
  const {role,act,swing,side,front,time,work}=pose
  const {x,y,sign}=hand
  const tool=sign<0
  if(role==='finch'){
    if(tool){
      net(brush,x,y,side,time)
      if(act==='work'){
        // Follow the thread to the shuttle as the other hand pulls it free.
        at(x,y)
        l('twine',17-6*side,-2,16-5*side+5*work,-2-5*work)
      }
    }
    else if(act==='work'||act==='idle'){
      // Pass the twine through a split wooden shuttle.
      at(x,y,-.3-work*.52)
      p('ink',-2,-7,0,-10,2,-7,2,5,0,7,-2,5)
      l('rope',0,-7,0,5,2);l('flax',0,-7,0,-3)
      d('cord',-1,-5,3,2)
    }
    return
  }
  if(role==='dyer'){
    if(tool)sailcloth(brush,x,y,side,swing)
    return
  }
  if(role==='eda'){
    if(tool)sieve(brush,x,y,time,act)
    else if(act==='offer')ember(brush,x,y,time)
    return
  }
  const wave=act==='wave' || act==='talk'
  if(!tool && wave && role!=='cook')return
  if(role==='tavi'){
    if(act==='sit' && tool){
      at(x+6,y-3,-.2)
      p('ink',-8,-6,6,-5,9,5,-5,6)
      p('shell',-7,-5,5,-4,8,4,-5,5)
      p('paper',-7,-5,5,-4,3,3,-4,4)
      for(let i=0;i<3;i++)l('bone',-4,-3+i*2,i===2?0:4,-2+i*2)
      d('seal',4,1,3,3);d('gold',4,1,2)
    }else if(tool && act!=='sit'){
      // Punch marks and gilded fare on a strip of blue paper.
      at(x,y,-.26+.04*swing)
      p('ink',-4,-8,4,-7,4,4,-4,5)
      d('bone',-3,-7,6,10);d('paper',-3,-7,6,8);d('cobalt',-3,-6,6,2)
      d('gold',-1,-3,3,3);d('sun',-1,-3);d('ink',2,-1)
    }else if(act!=='sit'&&side<.4&&front>0)drawCoil(brush,x+1,y+1,.19*swing)
  }
  if(role==='dessa' && tool) {
    at(x,y,.32-work*1.24)
    l('ink',0,-12,0,4,4);l('seam',0,-12,0,4,2)
    p('ink',-7,-14,5,-14,7,-12,6,-7,-7,-7)
    d('pewter',-6,-13,11,5);d('steel',-6,-13,10,2);d('ivory',-6,-13,4)
    d('brass',-1,-13,3,5);d('gold',-1,-13,3,2)
  } else if(role==='dessa' && !tool){
    at(x,y,-.25)
    l('ink',0,-4,0,8,3);l('steel',0,-4,0,8);d('shine',-1,-4,3,2)
  } else if(role==='cook' && tool){
    at(x,y,.23-work*1.22)
    l('ink',0,-11,0,4,4);l('seam',0,-11,0,4,2)
    p('ink',-3,-8,-4,-13,-2,-17,2,-17,4,-13,2,-8)
    d('rope',-2,-16,5,7);d('ropeLight',-2,-15,2,5);d('brass',0,-15,2,5)
  } else if(role==='cook' && !tool){
    at(x-5,y,-.1)
    l('ink',-6,0,12,0,4);l('brass',-6,0,12,0,2)
    p('ink',-11,-3,7,-3,5,4,1,7,-6,7,-10,4)
    p('leather',-10,-2,6,-2,4,4,0,6,-5,6,-9,3)
    d('gold',-9,-2,15,2);d('ropeLight',-7,-2,6)
    d('seam',-8,0,5,4);d('rope',-7,0,2,3);l('brass',-6,4,1,4)
  } else if(role==='passenger'&&tool){
    at(x+5,y-2,.1*Math.sin(time*3))
    const up=act==='fold'?Math.max(0,Math.sin(time*3))*3:0
    p('ink',-9,-3,0,-1,7,-4,3,3,-6,3)
    p('shell',-8,-2,0,0,6,-3,2,2,-5,2)
    p('ivory',-4,-1,0,-6+up,4,0,-1,1)
    l('trim3',-5,1,3,1)
  } else if(role==='pilot'&&tool){
    at(x,y,.11+swing*.07)
    l('ink',0,-23,0,20,4);l('seam',0,-23,0,20,2)
    l('ropeLight',0,-19,0,-3)
    d('gold',-2,-23,5,2);d('ivory',-2,-23,3)
    p('ink',-2,7,3,7,6,12,5,24,-4,24,-5,13)
    p('trim2',-1,8,2,8,5,13,4,23,-3,23,-4,13)
    l('trim4',-1,11,-1,22,2);l('brass',-3,19,4,19,2)
    l('gold',-3,20,3,20)
  } else if(role==='trader' && tool) {
    basket(brush,x-3,y+3,true,-.09*swing)
  } else if(role==='fishmonger' && tool) {
    basket(brush,x-4,y+1,false,.12*swing)
  } else if((role==='trader'||role==='fishmonger')&&act==='work'){
    at(x,y-3,.13*swing)
    if(role==='trader') {
      d('ink',-4,-5,8,6);d('brass',-3,-5,6,5);d('gold',-3,-5,5,4)
      d('gold',-2,-7,3,3);d('sun',-2,-5,2,2)
      l('bark',0,-8,2,-10,2);d('green',-3,-9,4,2);d('herb',-3,-9,3)
    }else{
      p('ink',-7,-3,-4,-6,4,-4,8,-6,7,0,4,-2,-2,0,-7,-1)
      p('blue',-6,-3,-4,-5,4,-3,7,-5,6,-1,4,-2,-4,-1)
      l('sky',-4,-4,0,-3);d('ivory',-6,-2,6);d('ink',-5,-4)
    }
  } else if(role==='potter' && tool){
    at(x+5,y,.07*swing+(act==='work'?Math.sin(time*2)*.2:0))
    p('ink',-4,-9,5,-9,4,-5,8,-1,8,4,3,8,-4,8,-8,5,-8,-1,-4,-5)
    p('cobalt',-3,-8,4,-8,3,-5,7,-1,7,4,3,7,-4,7,-7,4,-7,-1,-3,-5)
    p('glaze',-3,-4,2,-4,5,0,5,4,0,5,-6,3,-6,-1)
    l('sky',-4,-2,-4,2,2);l('glow',-4,-1,-4,1);d('gold',-3,-8,7,2)
    l('shell',-6,2,6,2)
    for(let i=-4;i<=4;i+=4)d('ivory',i,0,2,2)
  } else if(role==='orro'&&tool){
    at(x,y,.48);l('ink',0,-10,0,4,6);l('bone',0,-10,0,3,4)
    l('paper',-1,-10,-1,2,2);d('seal',-2,-6,5,2)
  } else if(role==='villager'&&tool){
    at(x,y,.17+swing*.16)
    for(let i=-1;i<=1;i++){
      l('green',0,4,i*4,-11+2*i,2)
      d('herb',i*3-1,-6,4,2);d('rose',i*4-2,-12+i*2,5,4)
      d('petal',i*4-1,-13+i*2,3,3);d('gold',i*4,-11+i*2,2)
    }
    d('rope',-3,-2,7,2)
  }
}
