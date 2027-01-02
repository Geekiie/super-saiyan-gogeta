export const hartColors={
  rim:'ffed9f',ink:'191932',dark:'242541',indigo:'323961',shadow:'50557a',cold:'7898ad',
  dusk:'b9c5cf',snow:'efeee3',fur:'fffadd',light:'ffffff',cream:'ffdfa5',
  fire:'ffd169',coin:'ec9637',copper:'ae5431',umber:'71302c',
  night:'14213a',aqua:'3eafbe',jade:'5ef6e4',glow:'deffff'
}

function bell({at,poly:p,line:l,dot:d},x,y,angle) {
  at(x,y,angle)
  l('ink',0,-2,0,1,3)
  d('coin',0,-2)
  p('ink',-2,0,2,0,3,2,3,5,5,6,5,8,2,8,1,10,-1,10,-2,8,-5,8,-5,6,-3,5,-3,2)
  p('copper',-2,1,2,1,2,5,4,7,-4,7,-2,5)
  d('coin',-2,2,3,3)
  d('cream',-2,2,1,2)
  d('fire',-3,6,6)
  d('coin',0,8)
}

export function drawLooseBell(brush,pose){
  const {at,poly:p,line:l,dot:d}=brush
  at(pose.x??0,pose.y??-4,pose.angle)
  l('ink',-1,-6,-1,-1,2)
  l('coin',-1,-6,-1,-1)
  l('ink',-2,-3,1,-3)
  p('ink',-3,1,-2,-1,2,-1,3,1,4,5,6,6,6,8,-6,8,-6,6,-4,5)
  p('copper',-2,1,2,1,3,5,5,7,-5,7,-3,5)
  p('coin',-2,1,1,1,1,6,-4,6,-2,5)
  d('cream',-2,2,1,3)
  d('jade',-1,4,4)
  d('fire',-4,6,8)
  d('cream',-4,6,3)
}

function crown(brush,x,y,a,b,t,far,freed) {
  // Base at the brow, rising in a lyre shape. The first fork sweeps forward.
  const {at,poly:p,line:l,dot:d}=brush
  at(x,y,a)
  const low=far?'umber':'copper',mid=far?'copper':'coin',high=far?'coin':'fire'
  function branch(...points) {
    for(let i=0;i<points.length-4;i+=3){
      const [ax,ay,w,bx,by,r]=points.slice(i,i+6)
      const dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy),u=dy/len*.5,v=-dx/len*.5
      p('ink',ax-u*(w+2),ay-v*(w+2),bx-u*(r+1),by-v*(r+1),bx+u*(r+1),by+v*(r+1),ax+u*(w+2),ay+v*(w+2))
      p(low,ax-u*w,ay-v*w,bx-u*r,by-v*r,bx+u*r,by+v*r,ax+u*w,ay+v*w)
      l(mid,ax,ay,bx,by,w>=5?3:w>=3?2:1)
      l(high,ax-Math.floor(w*.32),ay,bx-Math.floor(r*.32),by)
      if(w>2)d('cream',ax-1,ay-1)
    }
  }
  if(far){
    branch(0,1,5,-5,-8,4,-16,-16,3,-18,-23,2,-17,-29,1)
    branch(-13,-14,3,-21,-15,2,-27,-21,1)
    branch(-16,-17,3,-12,-24,2,-12,-36,1)
    branch(-12,-25,2,-6,-30,1,-5,-34,1)
    branch(-4,-6,3,-1,-16,2,-4,-23,1)
    branch(-3,-8,3,5,-11,2,8,-18,1)
  }else{
    branch(0,1,6,4,-10,6,15,-15,6,25,-16,4,34,-24,4,35,-33,3,32,-40,1)
    branch(5,-9,4,3,-17,4,5,-28,2,9,-35,1)
    branch(4,-20,3,-2,-24,2,-4,-32,1)
    branch(13,-14,4,14,-25,3,11,-30,1)
    branch(14,-21,3,20,-27,2,21,-33,1)
    branch(25,-16,4,25,-24,3,29,-29,2,27,-37,1)
    branch(33,-23,4,43,-25,3,49,-32,1)
    branch(41,-25,2,42,-33,2,40,-39,1)
    branch(21,-15,3,31,-14,2,39,-19,1)
    l('cream',6,-12,15,-16)
    l('fire',16,-16,23,-17)
    d('glow',4,-11,2,2)
    l('indigo',0,-2,5,-1,2)
    l('fire',1,-4,6,-3)
  }
  // Pendants hang in world-down even while the head dives.
  function hang(u,v,len,seed){
    const ax=x+u*Math.cos(a)-v*Math.sin(a),ay=y+u*Math.sin(a)+v*Math.cos(a)
    const twist=.18*Math.sin(t*2.7+seed)+b
    at(ax,ay,twist)
    if(far){
      // Old ferry chain tangled in the forward tine.
      for(let j=1;j<(freed?5:len);j+=4){
        d('ink',-1,j,3,5)
        d('coin',-1,j,2)
        d('fire',-1,j+1,1,2)
        d('copper',1,j+2)
        d('aqua',0,j+3)
      }
      if(freed)return
      drawLooseBell(brush,{x:ax-Math.sin(twist)*len,y:ay+Math.cos(twist)*len,angle:twist})
      return
    }
    l('umber',0,0,0,len)
    d('fire',0,2)
    d('jade',-1,len-4,3,2)
    bell(brush,ax-Math.sin(twist)*len,ay+Math.cos(twist)*len,twist)
  }
  if(far)hang(-21,-16,13,2)
  else {
    hang(18,-15,9,1)
    hang(42,-25,8,4)
  }
}

function leg({at,line:l,poly:p,dot:d},x,y,kx,ky,hx,hy,tx,ty,far,hind,curl) {
  const fur=far?'shadow':'snow',half=far?'indigo':'cold',shine=far?'cold':'fur'
  at()
  // Upper haunch, hock, elongated cannon and cloven hoof.
  const w=hind?8:6
  p('ink',x-w,y,kx-4,ky,kx-2,ky+4,hx+4,hy+3,kx+6,ky-1,x+w,y)
  p(half,x-w+1,y,kx-3,ky,kx-2,ky+2,hx+3,hy+2,kx+5,ky-1,x+w-1,y)
  p(fur,x-w+2,y,kx-2,ky,kx-1,ky+2,hx,hy,kx+2,ky-2,x+w-4,y)
  l('ink',kx+1,ky,hx,hy,7)
  l(half,kx+1,ky,hx,hy,5)
  l(fur,kx-1,ky,hx-1,hy,3)
  l(shine,kx-2,ky,hx-2,hy)
  l('ink',hx,hy,tx,ty,6)
  l(far?'dark':'indigo',hx,hy,tx,ty,4)
  l(far?'indigo':'aqua',hx-1,hy,tx-1,ty,1)
  at(hx,hy)
  p('ink',-3,-4,4,-4,6,2,3,1,4,6,-1,3,-4,0)
  p(far?'dark':'indigo',-2,-3,3,-3,4,1,1,0,2,4,-2,1)
  l(far?'copper':'coin',-3,-2,3,-2,2)
  d(far?'coin':'cream',-2,-2,3)
  d(far?'aqua':'jade',0,1)
  at(tx,ty,-curl)
  p('ink',-2,-1,3,-1,3,3,1,3,1,5,-7,5,-6,3)
  p('indigo',-1,0,2,0,0,4,-5,4)
  l(far?'shadow':'coin',-3,1,1,1)
  d(far?'aqua':'jade',-5,3,2)
}

function hartHead(brush,x,y,a,dip,t,blink,freed,swing){
  const {at,poly:p,line:l,dot:d}=brush
  crown(brush,x-7,y-7,a*.72,swing+.17*dip,t,true,freed)
  at(x,y,a)
  p('ink',-11,-3,-18,-9,-21,-14,-12,-13,-5,-8,-4,-4)
  p('cold',-10,-5,-17,-10,-19,-13,-12,-12,-6,-8)
  p('indigo',-11,-7,-17,-12,-12,-11,-8,-8)
  // Jaw drops toward the velvet black muzzle.
  p('ink',8,-8,10,1,8,8,3,11,-3,11,-9,17,-16,18,-20,14,-19,10,-14,4,-13,-3,-7,-10,0,-11)
  p('cold',8,-6,8,2,6,7,1,10,-4,10,-10,16,-15,17,-18,14,-17,10,-12,4,-12,-3,-7,-8,0,-10)
  p('dusk',5,-7,6,0,3,6,-4,8,-12,14,-17,12,-12,4,-11,-4,-6,-8)
  p('fur',-12,-2,-6,-8,-1,-8,3,-3,0,2,-8,6,-15,13,-18,12,-12,4)
  p('light',-10,-2,-7,-6,-4,-4,-6,0,-9,2)
  p('night',-13,1,-5,-1,0,-4,-3,4,-4,7,-11,10,-8,6,-11,5)
  p('aqua',-12,1,-5,0,-2,-2,-5,3,-10,4)
  if(!blink){
    l('glow',-10,2,-5,1,2)
    d('jade',-11,2)
    l('jade',-8,5,-7,7)
  } else l('ink',-11,2,-5,1,2)
  l('coin',-12,0,-5,-2)
  l('cream',-8,-2,-3,-4)
  p('night',-19,11,-14,12,-15,16,-18,16,-19,14)
  d('cold',-18,12,3)
  l('ink',-16,16,-10,13)
  l('cream',-15,10,-12,6)
  p('snow',4,-4,11,-2,16,5,8,2,13,8,1,4,4,9,-4,8)
  p('ink',4,-6,10,-12,20,-13,17,-7,11,-3,5,-1)
  p('fur',5,-5,11,-11,18,-12,15,-7,8,-3)
  p('shadow',7,-4,11,-9,16,-10,14,-7,9,-4)
  l('aqua',11,-7,14,-8)
  d('fire',12,-5,2,2)
  // Bronze brow plate and inlaid eye.
  p('umber',-8,-8,-3,-12,3,-9,-3,-3)
  p('coin',-7,-8,-3,-11,1,-9,-3,-4)
  d('jade',-5,-9,3,3)
  d('glow',-5,-9)
  crown(brush,x-1,y-8,a*.85,swing-.17*dip,t,false)
}

export function drawBellhart(brush,pose){
  const {at,poly:p,line:l,dot:d}=brush
  const {t,dip=0,step=0,rear=0,fall=0,blink,run=0,gait=0}=pose
  const {sin,cos,max,min,round}=Math
  const energy=pose.reduced?0:1,brace=(pose.brace??0)*energy,strike=(pose.strike??0)*energy
  const rock=run*sin(gait-.55)
  const arch=.29*rear-.11*strike-.08*brace+.1*rock
  const shift=round(5*brace-5*strike+6*rear-2*rock)
  const y=-49+round(sin(t*1.94)-rear*9+fall*16+8*brace+3*strike-3*rock)
  // Rotate the entire rib cage around the sternum. Keep the bases of
  // the limbs, tail and neck on it while the hooves press into the deck.
  const px=(u,v)=>shift+u*cos(arch)-v*sin(arch)
  const py=(u,v)=>y+v*cos(arch)+u*sin(arch)
  const flick=.14*sin(t*2.7)+.09*sin(t*4.9+.7)
  // Long haired tail split into three plumes, blowing up behind the croup.
  at(px(26,0),py(26,0),flick-.58*rear+.62*brace-.42*strike+.34*run*sin(gait-.91))
  p('ink',-3,-6,6,-11,16,-12,24,-16,22,-9,30,-12,24,-4,26,-1,18,4,8,7,3,13,-3,6)
  p('cold',-1,-5,6,-10,16,-11,22,-14,19,-8,27,-10,21,-3,24,-2,17,3,5,6,3,10,-1,5)
  p('snow',0,-5,7,-9,16,-10,21,-13,16,-6,25,-9,15,0,10,1,11,4,1,4)
  p('fur',2,-6,8,-9,17,-10,12,-7,18,-7,5,-3)
  p('aqua',3,0,9,-4,8,-2,16,-4,10,0,12,1,5,4)
  l('jade',6,2,10,0)
  const kneel=fall*12+brace*5
  const hind=(x,k,h,u,far,phase)=>{
    const sweep=run*sin(gait+phase),fold=run*max(0,-cos(gait+phase))
    const push=far?strike:.52*strike
    leg(brush,px(x,3),py(x,3),k+shift+10*sweep-10*fold-6*brace+7*push,-33+kneel-7*fold,
      h+16*sweep-6*fold+7*push+3*brace,-23+kneel-7*fold+4*push,
      min(63,u+21*sweep+11*push),-5-15*fold,far,true,.89*fold)
  }
  const front=(x,k,h,u,far,phase)=>{
    const sweep=run*sin(gait+phase),fold=run*max(0,-cos(gait+phase))
    const tuck=rear*(far?.61:1)
    const reach=(far?.24:1)*strike
    const paw=far?brace*.13:brace
    leg(brush,px(x,3),py(x,3),k+shift+7*sweep-8*reach-4*fold,-36+(y+49)*.59-5*fold-8*tuck,
      h+16*sweep-12*fold-16*tuck-9*reach-6*paw,-23+kneel-9*fold-15*tuck-5*paw,
      u+23*sweep-10*reach+5*paw,-5-24*tuck-17*fold-12*paw,far,false,.92*tuck+.65*fold+.75*paw)
  }
  hind(24,23,35,40,true,Math.PI+.54)
  front(-18,-14,-10+step*5,-7+step*8,true,.85)
  front(-24,-27,-30-step*6,-34-step*10,false,0)
  hind(20,14,25,23+step*5,false,Math.PI-.37)
  at(shift,y,arch)
  // Athletic torso. The dark lower markings continue down the cannons.
  p('ink',-34,-12,-21,-19,-11,-14,0,-12,15,-14,26,-14,34,-11,38,-5,37,6,30,15,23,18,14,17,9,12,0,14,-7,17,-16,17,-20,20,-28,17,-32,11,-35,7)
  p('cold',-33,-11,-21,-18,-12,-13,0,-11,16,-13,25,-13,33,-10,37,-5,36,5,30,14,23,16,15,15,10,10,0,13,-8,15,-16,15,-20,18,-27,15,-31,10,-34,7)
  p('dusk',-30,-8,-21,-16,-12,-12,2,-10,15,-13,25,-13,32,-9,35,-5,34,4,30,11,25,13,17,12,12,8,-3,11,-10,14,-19,12,-23,14,-29,9)
  p('snow',-29,-6,-22,-15,-13,-12,0,-10,16,-12,26,-12,31,-9,33,-5,31,2,26,7,22,6,18,8,17,4,9,6,0,4,-3,7,-9,6,-18,11,-25,7)
  p('fur',-24,-10,-4,-10,10,-10,20,-12,26,-11,30,-9,27,-4,23,-5,17,-3,16,-5,9,-2,2,-4,0,-1,-13,0)
  p('cream',-21,-16,-7,-12,2,-10,-5,-10,-13,-11,-18,-13)
  // Velvet saddle markings run into a small illuminated star chart.
  p('indigo',7,-6,11,-9,19,-10,25,-8,24,-4,31,-7,27,-1,23,0,26,2,17,4,12,1,6,2,10,-3,4,-4)
  p('shadow',8,-5,14,-8,21,-7,18,-5,25,-6,21,-2,22,1,15,1)
  l('aqua',11,-4,16,-2)
  l('aqua',16,-2,21,-5)
  l('aqua',21,-5,26,-3)
  for(const [u,v] of [[10,-4],[16,-2],[21,-5],[26,-3],[5,-1],[28,-6]]){
    d('jade',u-1,v,3);d('jade',u,v-1,1,3);d('glow',u,v)
  }
  for(const [u,v] of [[0,2],[-5,6],[-9,3],[25,7],[29,4],[31,1],[-15,9],[6,7],[10,6]]){
    d('light',u,v,2);d('cold',u+1,v+1)
  }
  p('indigo',-19,-7,-11,-1,-14,2,-8,2,-13,8,-19,9,-24,7,-25,-1)
  p('shadow',-19,-6,-14,-1,-16,1,-12,3,-18,6,-21,4)
  p('coin',-21,-2,-17,-6,-14,-2,-17,3)
  d('cream',-18,-3,2,2)
  // Curve the neck into a mane of overlapping ivory and sea-glass feathers.
  const neck=-dip*.67+rear*.19-fall*.48+arch-.17*strike+.09*brace
  const nx=px(-21,-6),ny=py(-21,-6)
  const hx=max(-46,round(nx-11*cos(neck)+15*sin(neck)-3*dip))
  const hy=max(-85,round(ny-14*cos(neck)-11*sin(neck)+7*dip+fall*7+1.6*rock))
  at(nx,ny,neck)
  p('ink',-19,-24,-9,-28,-1,-24,2,-20,13,-17,9,-14,19,-11,16,-7,21,-3,14,-2,16,3,7,3,6,13,-4,16,-3,21,-12,17,-14,21,-20,11,-22,0)
  p('cold',-18,-23,-9,-27,-2,-22,0,-18,11,-16,7,-13,16,-11,14,-7,19,-4,12,-3,13,1,5,1,5,11,-6,15,-5,19,-13,14,-14,18,-18,9,-21,-1)
  p('dusk',-18,-22,-10,-26,-3,-22,1,-18,8,-16,3,-15,14,-10,10,-7,15,-4,10,-3,6,-5,5,6,0,10,1,6,-6,13,-8,9,-14,16,-15,8,-17,10,-20,-6)
  p('snow',-16,-23,-10,-25,0,-20,6,-17,-1,-18,10,-11,3,-11,12,-5,4,-7,5,-1,-2,-3,-3,3,-9,2,-12,11,-15,3,-18,7,-19,-12)
  p('fur',-16,-21,-11,-25,-1,-19,-8,-20,5,-13,-3,-14,5,-8,-3,-10,0,-5,-10,-7,-13,5,-17,0)
  p('night',-19,-15,-13,-9,-4,-5,3,-6,0,-2,6,1,-4,1,-3,4,-12,1,-14,6,-17,-1,-20,-1)
  p('indigo',-18,-11,-14,-7,-7,-4,0,-3,-6,-1,-15,-4,-16,1,-19,-3)
  l('aqua',-18,-7,-12,-1,2)
  l('jade',-15,-9,-11,-6)
  l('copper',-20,-2,-11,6,3)
  l('copper',-11,6,-1,-1,3)
  l('fire',-20,-3,-11,5)
  l('coin',-11,5,1,-2)
  l('cream',-5,1,-3,-1)
  d('jade',-8,2,2,2)
  const swing=.56*brace-.54*strike+.44*rear+.41*run*sin(gait-1.04)
  const angle=.12*sin(t*2.8)-.29*dip+swing
  const bx=nx-11*cos(neck)-7*sin(neck),by=ny+7*cos(neck)-11*sin(neck)
  bell(brush,bx,by,angle)
  const pitch=-.09-dip*.65+rear*.43+.12*rock-.2*strike
  hartHead(brush,hx,hy,pitch,dip,t,blink,pose.freed,swing)
  // Match the actual fork endpoints even when the head drops for a low sweep.
  const tine=(u,v,far=false)=>{
    const a=pitch*(far?.72:.85)
    return {x:hx-(far?7:1)+u*cos(a)-v*sin(a),y:hy-(far?7:8)+u*sin(a)+v*cos(a)}
  }
  return {chime:{x:bx-5*sin(angle),y:by+5*cos(angle)},
    brow:tine(-27,-21,true),crown:tine(9,-35),tip:tine(32,-40),
    flank:{x:px(25,0),y:py(25,0)}}
}
