// Kettle has one tipped ear, a white blaze, and a token on a green collar.
// The gait alternates diagonal paws. At rest his tail keeps sweeping.
export function drawSpaniel({at,poly:p,line:l,dot:d},pose){
  const {side:s,front:f,act,phase,time,effort,run,blink}=pose
  const {sin,cos,round,max}=Math
  const sniff=act==='sniff',sit=act==='sit',alert=act==='listen'||act==='wave'
  // Shift from scenting the ground to listening, with pauses to keep
  // Kettle recognisable from upstream when the gate hides his muzzle.
  const lower=sniff?Math.min(1,max(0,.85+sin(time*2.3))):0
  const bob=effort*sin(phase*2)*2
  const y=round(-11+bob+(sit?3:0)-lower*1.5)
  const wag=sin(time*(alert?12:7)+sin(phase)*.22)
  const hip=-round(8*s)
  function tail(){
    at(hip,y)
    const tipX=round(-11*s+wag*7), tipY=round(-9-f*3+wag*3-lower*2)
    const curveX=tipX*.55,curveY=tipY*.3
    for(const [ink,n] of [['ink',6],['leather',4],['seam',2]]){
      l(ink,0,0,curveX,curveY,n);l(ink,curveX,curveY,tipX,tipY,n)
    }
    l('ivory',tipX,tipY,tipX+1,tipY+3,3)
  }
  function leg(x,lead,z){
    const offset=lead*z
    const step=cos(phase)*effort*offset
    const lift=max(0,-sin(phase)*effort*offset)
    const a=x+z*(3-s*1.6)
    const px=round(a+step*s*(6+run*3))
    const py=round(-2+lead*f*1.8-z*s*.8-lift*4)
    const joint=px-lead*2
    for(const [ink,w] of [['ink',6],[z>0?'boot':'seam',4]]){
      l(ink,a,y,joint,y+4,w)
      l(ink,joint,y+4,px,py,w-1)
    }
    d('ink',px-2,py-1,6,3);d(z>0?'bone':'shell',px-1,py-1,4,2);d('ivory',px+1,py-1)
  }
  at()
  if(f>=0)tail()
  at()
  for(const lead of [-1,1])leg(round(7*s)*lead,lead,1)
  for(const lead of f>=0?[-1,1]:[1,-1])leg(round(7*s)*lead,lead,-1)
  const w=round(6+s*7)
  at(0,y)
  p('ink',-w,-1,1-w,-6,-w+5,-8,w-3,-8,w,-4,w+1,1,w-2,6,3,5,0,4,-w+3,6,-w,4)
  p('boot',1-w,-1,2-w,-6,5-w,-7,w-3,-7,w-1,-4,w,1,w-2,5,1,3,3-w,5,1-w,2)
  p('leather',1-w,-1,4-w,-7,w-4,-7,w-2,-3,w-2,1,5,3,2,1,0,3,2-w,2)
  p('seam',1-w,-2,4-w,-7,w-4,-7,w-3,-3,w-8,-1,1,-3,-3,-2)
  l('rope',3-w,-5,1,-6,2);d('ropeLight',4-w,-6,2)
  if(f>=0){
    p('bone',w-8,-4,w-1,-4,w,2,w-5,7,w-7,4,w-8,5)
    l('ivory',w-5,-1,w-5,4,3)
  }
  const x=round(s*(10+lower*4))
  const neckY=round(y-3+lower*3-(sit?4:0))
  at(x,neckY)
  l('ink',-6,-1,5,0,4);l('green',-6,-1,5,0,2);d('herb',-5,-2,4)
  d('brass',1,1,3,3);d('sun',1,1,2,2)
  const neutral=neckY-6+sin(time*3)*.55-(alert?2:0)
  const headY=neutral+lower*((-9+sin(time*11))-neutral)*(f<0?s*.75:1)
  at(x,headY,alert?.24:sniff?s*.25*lower:sin(phase)*effort*.09)
  p('ink',-9,-1,-6,-7,0,-9,6,-7,8,-4,9,3,4,7,-4,7,-8,3)
  p('seam',-8,-1,-5,-6,0,-8,6,-6,7,-4,8,2,3,6,-3,6,-7,3)
  p('rope',-7,-2,-5,-6,-1,-7,5,-6,3,-2,-2,-3)
  d('ropeLight',-4,-6,4)
  if(f>=-.2){
    const muzzle=round(6*s)
    p('ivory',muzzle-4,-7,muzzle,-6,muzzle-1,-1,muzzle+2,2,muzzle+2,5,muzzle-3,5,muzzle-3,0)
    d('ink',muzzle-4,1,9,6);d('shell',muzzle-3,1,7,5);d('ivory',muzzle-3,1,7,3)
    d('ink',muzzle-1,1,4,3);d('pewter',muzzle,1,2)
    if(!sniff&&act!=='listen'){
      d('bark',muzzle-2,5,5,4);d('rose',muzzle-1,5,3,4);d('petal',muzzle-1,5,2)
    }
    for(const sign of s>.95?[1]:[-1,1]){
      const u=round(sign*3.5+1.5*s)-1
      d('ink',u,-3,3,blink?1:4)
      if(!blink){d('sun',u,-3);d('ivory',u+1,-2)}
      d('shell',u,-5,3)
    }
  }
  for(const z of s>.95?[-1]:[1,-1]){
    at(x+z*9+s*2,headY-4+z*s,sin(phase)*.26*effort-z*.18+(alert&&z<0?.65:0))
    p('ink',-2,-2,3,-1,5,4,3,11,-1,13,-4,10,-4,4)
    p('boot',-1,-1,2,0,4,4,2,11,-1,12,-3,10,-3,4)
    l('leather',-1,1,-2,8,2);l('seam',-1,1,-2,4)
    if(z<0)l('shell',-1,10,2,9,2)
  }
  if(f<0){
    at(hip,y)
    p('ink',-6,-2,0,-4,5,-3,7,1,5,6,-4,6,-7,1)
    p('leather',-5,-2,0,-3,5,-2,6,1,4,5,-4,5,-6,1)
    p('seam',-4,-2,0,-3,4,-2,3,0,-3,1)
    l('green',-5,-4,5,-5,2)
    l('herb',-4,-4,0,-4)
    tail()
  }
}
