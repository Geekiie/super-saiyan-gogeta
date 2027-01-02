// The Windray of Latch. All geometry, pigments and joints live on the native
// keeper grid (36 pixels/metre). The disc has a dark dorsal face and a white
// belly. A crescent and a glint like a compass mark each pectoral fin.
export const windrayColors={
  rim:'fff0aa',ink:'121631',deep:'182850',blue:'235b91',pool:'174576',
  teal:'077d93',sea:'0aaab0',foam:'2bdbca',jade:'93ffe2',mist:'c1fff1',
  pearl:'fffadc',light:'ffffff',ice:'77cde0',coral:'bf4164',
  wine:'59233d',rust:'b54b2d',ruby:'dc384b',red:'ff6644',apricot:'ffa974',
  gold:'ffb837',flax:'ffea9b'
}
const {sin,cos,round,min,max,PI}=Math
const unit=n=>min(1,max(0,n))
const clamp=n=>max(-1,min(1,n))
const mix=(a,b,f)=>a+(b-a)*f

// A little cluster of glass fishing floats knotted around a cut length of
// hawser. Use the same painting for the tether and the piece that falls.
export function drawTornNet({at,line:l,poly:p,dot:d},{x=0,y=0,angle=0}={}){
  at(x,y,angle)
  l('ink',2,-7,-5,6,3)
  l('ink',1,-3,7,2,3)
  l('ink',-5,4,-7,8,2)
  l('ink',-5,4,-3,8,2)
  l('gold',-4,4,-7,8)
  l('gold',-5,4,-3,7)
  l('rust',2,-7,-5,5)
  l('gold',1,-7,-5,4)
  l('gold',1,-3,7,2)
  function glass(u,v,low,mid,high){
    at(x+cos(angle)*u-sin(angle)*v,y+sin(angle)*u+cos(angle)*v)
    p('ink',-2,-3,2,-3,4,-1,4,2,2,4,-2,4,-3,2,-3,-1)
    d(low,-2,-1,5,4)
    d(mid,-1,-2,3,4)
    d(mid,-2,-1,2,2)
    d(high,-2,-1,3,1)
    d('light',-1,-2,1,2)
    d(high,1,2)
  }
  glass(5,2,'deep','blue','ice')
  glass(-4,2,'pool','sea','jade')
  glass(0,-2,'wine','ruby','apricot')
  at(x,y,angle)
  l('ink',-2,-6,3,-5,3)
  l('gold',-2,-6,3,-5)
  l('flax',-2,-6,0,-6)
}

// The whip and its two flag-like membranes respond to a traveling wave.
// The bends start behind the last rib. The end keeps traveling as she turns.
function train(brush,t,tilt,wing,run,free,attack,brace,hurt,flare){
  const {at,line:l,dot:d,poly:p}=brush
  const phase=t*3.82+.8*attack-.55*brace
  const base=-58
  const y=f=>base+round(-tilt*(5+f*7)+(-6-8*free)*f+
    (2+12*f)*sin(phase-5*f)+8*f*wing+5*run*f-
    19*attack*f*f+9*brace*f+11*flare*f*f+hurt*12*sin(f*PI))
  at()
  function ribbon(dx,offset,curve,low,high){
    const x=s=>round(19+dx*s)
    const v=s=>round(y(s)-offset*s+curve*sin(PI*s)-curve*.42*sin(phase*.5)*s)
    for(let i=0;i<3;i++){
      const color=['ink',low,high][i]
      for(let k=0;k<12;k++){
        const a=k/12,b=(k+1)/12
        const w=round((1-a)*3+3*sin(PI*(a**3)))+2
        if(i===2&&k===11)break
        l(color,x(a),v(a)-(i===2?1:0),x(b),v(b)-(i===2?1:0),i===2?1:max(1,w-i*2))
      }
    }
  }
  ribbon(42,-10,-5,'blue','foam')
  ribbon(46,9,8,'ruby','apricot')
  for(let i=0;i<2;i++)for(let k=0;k<12;k++){
    const a=k/12,b=(k+1)/12
    l(i?'jade':'ink',18+48*a,y(a),18+48*b,y(b),max(1,round(5-3*a)-i*2))
  }
  const end=y(1)
  p('ink',58,end-1,63,end-3,68,end,62,end+4,58,end+2)
  p('gold',59,end,63,end-2,66,end,62,end+2)
  d('pearl',62,end-1,2)
}

// Each sail is drawn in a local coordinate frame. U runs from the thick
// anterior edge to the trailing fringe. V runs from the shoulder to the tip.
// A rippling trailing edge carries the compass marking through a bank.
function sail(brush,head,t,wing,bank,tilt,far,free,sweep){
  const {at,line:l,poly:p,dot:d}=brush
  const up=far?unit(.61+.48*wing+.22*bank):unit(.25+.75*wing-.34*bank)
  const height=far?-29-32*up:43-96*up*up
  const lag=sin(t*3.82-(far?.28:1.03))
  const tipX=far?-36-10*up+7*lag+24*sweep:21+25*sin(up*PI)+5*lag+13*sweep
  const tipY=height+3*lag+tilt*(far?6:-4)
  const rootX=far?-32:-17
  const rootY=far?-7:-3
  const inner=far?'pool':'blue'
  const underside=!far&&tipY<rootY
  const radius=clamp((tipY-rootY)/20)
  const crease=lag*(far?3:6)-3*wing-2*free+(far?-8:6)*sweep
  // Sweep chordwise and along the fin separately. The raised fin's shoulder
  // leads the tip, but the free edge still trails in the previous current.
  function point(u,v){
    const a=v*.01,b=u*.01,hump=4*a*(1-a)
    const span=mix(rootX,tipX,a)+hump*(far?-7:mix(-8,-11,up))
    const wide=(1-a)*(far?56:42)+hump*(far?7:10)
    const x=span+wide*b
    const y=mix(rootY,tipY,a)+hump*crease-(1-a)*radius*(far?-3:10)*b
    return [round(x),round(y-tilt*x*.19*(1-a))]
  }
  function paint(color,...path){
    const pts=[]
    for(let k=0;k<path.length;k+=2)pts.push(...point(path[k],path[k+1]))
    p(color,...pts)
  }
  function trace(color,...path){
    let a=point(path[0],path[1])
    for(let k=2;k<path.length;k+=2){
      const b=point(path[k],path[k+1])
      l(color,...a,...b)
      a=b
    }
  }
  at(head.x,head.y)
  const shape=[0,0,0,23,-2,49,0,67,1,89,0,100,76,82,80,69,96,63,88,52,96,43,91,40,101,28,92,25,100,9,100,0]
  paint('ink',...shape)
  trace('ink',...shape)
  paint(underside?'teal':inner,3,1,3,21,2,49,6,70,11,86,6,96,67,81,75,68,91,63,82,52,
    92,43,86,40,95,29,86,25,96,9,95,1)
  // Pools of blue and green run from the centre of each ray to its edge.
  paint(far?'teal':underside?'foam':'sea',7,6,10,40,12,67,16,88,67,80,60,73,74,60,64,57,77,48,75,41,84,31,68,28,87,13,59,14,47,4)
  paint(far?'sea':underside?'jade':'foam',24,17,25,50,20,68,28,84,43,75,67,66,58,65,67,56,43,51,79,37,65,35,77,22,55,27,45,11)
  paint(far?'foam':underside?'mist':'jade',22,40,19,68,27,79,38,71,54,64,37,63,55,55)
  paint(far?'foam':'jade',65,17,78,14,56,26,33,33,53,23,39,23)
  paint(far?'teal':'pool',6,15,18,38,28,24,42,15,29,15,24,8)
  // A fine line of light along the first ray and scattered broken bars.
  paint('deep',0,0,1,21,4,69,0,99,30,72,19,29,32,6)
  // Four pearl bars, visible from below on the upsweep.
  if(underside){
    paint('ice',22,52,10,71,32,85,47,71,25,65)
    for(const [u,v] of [[48,20],[57,19],[66,18],[74,16]])trace('pearl',u-12,v-7,u,v,u+3,v+6)
  }
  trace('gold',7,5,5,27,6,53,9,69,19,83)
  trace('pearl',6,12,6,27,9,44)
  trace('ice',15,6,16,24,14,39)
  trace('jade',80,16,72,23,48,27)
  trace('mist',76,13,62,18)
  trace('blue',44,38,68,33,78,27)
  trace('mist',67,32,82,31)
  trace('ice',52,44,82,39)
  trace('jade',44,58,78,49)
  trace('deep',57,60,80,57)
  trace('jade',57,69,77,63)
  trace('teal',51,70,57,76,52,81)
  const [cx,cy]=point(47,46)
  // Warp the crescent and star with the same ribs as the membrane.
  function spot(color,...path){
    const points=[]
    for(let k=0;k<path.length;k+=2){
      const x=path[k],y=path[k+1]
      points.push(...point(47+2.7*x+(far?1.35:-1.26)*y,46+(far?1.58:1.34)*y))
    }
    p(color,...points)
  }
  if(far||Math.abs(tipY-rootY)>8){
    spot('ink',-12,-14,-7,-10,1,-11,8,-8,10,-2,8,5,1,11,-4,16,-9,10,-11,2)
    spot('coral',-10,-12,-6,-8,1,-10,7,-6,9,-1,6,5,-1,10,-4,14,-8,9,-10,2)
    spot('red',-10,-11,-4,-7,2,-9,7,-5,4,0,-7,8,-9,5)
    spot('apricot',-9,-9,-4,-6,3,-8,-4,-3,-8,0)
    spot('deep',-6,-3,-1,-7,4,-6,8,-1,7,4,0,10,-3,11,-7,4)
    spot('blue',-5,-1,0,-5,4,-4,5,2,-3,7)
    spot('sea',-2,-3,3,-3,4,1,-2,4)
    spot('flax',0,-8,2,-1,8,0,1,2,-1,9,-2,2,-7,0,-2,-1)
    d('light',cx-1,cy,2)
  }
  for(const [u,v,w] of [[11,19,1],[17,25,2],[13,34,1],[13,65,1],[35,73,2],[36,82,1],[39,90,1],[80,36,1],[81,43,1],[79,47,1]]){
    const [x,y]=point(u,v)
    d('mist',x,y,w,w)
  }
  trace('mist',33,13,36,13,35,17)
  trace('flax',34,10,34,19)
  trace('flax',28,14,39,14)
  paint('deep',15,87,0,100,72,82,57,80,38,83)
  paint('ruby',15,88,0,99,64,83,52,83,32,87)
  trace('apricot',11,94,38,87,52,85)
  const [x,y]=point(0,100)
  return {x:x+head.x,y:y+head.y}
}

function mantle(brush,head,tilt,t,blink,attack){
  const {at,line:l,dot:d,poly:p}=brush
  // Body and eye markings always resolve to whole pixels, even on the
  // steepest plunge. Tilt moves the column through the point of contact.
  const pitch=round(tilt*9)
  const beak=head.x-34,high=head.y+pitch
  at(head.x,head.y,-tilt*.24)
  // Ray's dorsal spine, pelvic fins and shallow caudal notch.
  p('ink',-40,-3,-34,-11,-17,-16,-3,-15,14,-9,24,-7,29,-13,29,-6,36,1,25,4,13,11,-8,17,-19,17,-33,12,-42,6)
  p('pool',-39,-3,-33,-10,-16,-15,-2,-14,13,-8,24,-6,28,-11,28,-5,33,0,24,3,13,10,-8,15,-18,16,-32,11,-40,5)
  p('teal',-36,-4,-31,-10,-18,-13,-4,-13,10,-8,3,-7,21,-4,32,0,23,2,-3,4,-24,10,-38,5)
  p('foam',-31,-9,-21,-12,-13,-13,-5,-11,-15,-10,-24,-6,-31,-4)
  p('jade',-23,-11,-15,-13,-10,-12,-16,-11,-22,-8)
  p('deep',12,-7,20,-11,23,-14,23,-9,29,-6,23,-3,20,-4)
  l('sea',16,-7,21,-10)
  l('ice',21,-10,23,-8)
  p('deep',6,3,24,0,33,5,27,7,21,6,23,10,15,9,9,11)
  p('teal',13,4,25,2,30,5,24,5,19,4,20,7,14,7)
  l('jade',14,5,24,3)
  // Ribbed porcelain belly.
  p('ice',-39,1,-30,2,-24,8,-16,8,-12,5,-5,6,9,1,28,2,12,10,-8,16,-19,16,-31,12,-39,7)
  p('mist',-38,3,-30,5,-25,9,-15,10,-10,7,10,4,16,5,0,11,-7,13,-16,15,-31,11,-38,6)
  p('pearl',-38,3,-32,4,-29,7,-19,10,-8,10,-11,12,-3,11,-16,14,-27,12,-36,7)
  for(let k=0;k<4;k++){
    const x=-25+k*3
    l('blue',x,9,x+2,11)
    l('deep',x+2,11,x+3,13)
    d('light',x,11)
  }
  // The far cephalic fin curls upward. Latch sailors see its pale
  // lining first when a school breaks the clouds.
  const open=round(1+sin(t*3.82)+4*attack)
  at(beak,high)
  p('ink',-1,-6,-9,-8,-17,-14-open,-21,-15-open,-19,-8-open,-14,-3,-6,0)
  p('blue',-2,-6,-9,-7,-18,-13-open,-20,-14-open,-18,-8-open,-14,-4,-5,-1)
  p('jade',-4,-6,-10,-6,-17,-10-open,-17,-8-open,-13,-5,-8,-3)
  l('gold',-19,-13-open,-17,-10-open)
  l('pearl',-17,-10-open,-11,-7)
  // Mouth, roll of the leading edge and the dark streak around the eye.
  p('ink',-9,1,-7,-5,1,-11,9,-13,18,-11,20,-1,15,7,7,9,-2,9,-8,6)
  p('blue',-8,1,-6,-5,1,-10,10,-12,17,-11,20,-1,15,5,7,8,-2,8,-7,5)
  p('teal',-6,-1,-4,-6,2,-10,10,-11,17,-10,8,-7,5,-4,-2,-3)
  p('sea',-4,-4,0,-8,8,-11,13,-10,7,-8,4,-6)
  p('jade',0,-7,5,-10,9,-10,5,-8,3,-6)
  p('deep',-7,1,-5,-2,-1,-5,8,-5,19,-9,13,1,9,4,-1,5)
  p('ink',-8,2,-4,1,-1,-4,5,-4,11,-6,7,1,3,4,-2,6)
  if(!blink){
    p('rust',-2,-3,4,-3,6,-4,5,0,1,3,-2,1)
    p('gold',-2,-2,4,-2,3,1,1,2,-2,1)
    d('ink',0,-2,2,3)
    d('light',-1,-2,2)
    d('flax',2,0)
  }else l('flax',-2,0,4,-1)
  l('pearl',-3,-3,1,-5)
  l('gold',2,-5,6,-5)
  l('flax',7,-5,12,-7)
  l('sea',9,1,15,-5,2)
  l('jade',11,1,15,-3)
  d('mist',16,-6,2)
  d('mist',8,3)
  p('mist',-7,4,-3,4,2,5,9,4,15,5,16,8,10,10,2,9,-5,8)
  l('ink',-8,4,-2,5)
  l('deep',-2,5,6,5)
  l('pearl',-5,6,4,7)
  // The near cephalic fin floats independently and opens in the dive.
  at(beak,high-1+round(attack*3),attack*.18)
  p('ink',12,1,2,3,-3,2,-11,4,-19,2,-25,-2,-21,5,-16,9,-10,11,0,10,10,6)
  p('teal',10,2,2,4,-3,3,-11,5,-18,3,-22,0,-20,5,-15,8,-10,10,0,9,9,6)
  p('foam',8,3,4,5,-9,7,-14,6,-17,4,-11,5,-3,3,2,4)
  p('mist',8,4,4,7,-6,9,-13,8,-17,7,-19,4,-12,7,-5,7)
  l('flax',-21,2,-18,5)
  l('gold',-17,6,-11,8)
  l('pearl',-9,8,-4,8)
  d('deep',6,4,2)
  return {x:beak+1,y:high}
}

function catchline(brush,knot,eyes,tilt,t,bind){
  const {at,line:l,dot:d}=brush
  const ex=eyes.x,ey=eyes.y
  const x=knot.x,y=knot.y
  at()
  const ax=ex+18,ay=ey-10-round(tilt*5)
  const bx=ex+24,by=ey+13-round(tilt*4)
  const cx=x+8,cy=y+9+round((1-bind)*4*sin(t*3))
  function cord(u,v,r,s){
    l('ink',u,v,r,s,3)
    l('gold',u,v,r,s)
  }
  cord(ax,ay,ax-2,ey+1)
  cord(ax-2,ey+1,x,y)
  cord(x,y,cx,cy)
  cord(cx,cy,bx,by)
  cord(ax,ay,bx,by)
  // Leave four roomy diamonds of clear water between the wet strands.
  for(let j=1;j<4;j++){
    const a=j*.25
    const topX=round(mix(x,ax-2,a)),topY=round(mix(y,ey+1,a))
    const tipX=round(mix(cx,bx,a)),tipY=round(mix(cy,by,a))
    l('wine',topX,topY,tipX,tipY)
    l('gold',topX+1,topY,tipX+1,tipY)
    if(j<3)l('rust',topX+6,topY-2,tipX-6,tipY-1)
  }
  d('flax',ax,ay,1,4)
  d('flax',x+5,y-3,2)
  drawTornNet(brush,{x,y,angle:.12*sin(t*2.13)+tilt*.25})
}

export function drawWindray(brush,pose={}){
  const {t=pose.time??0,blink=false,freed=false,run=0,free=freed?1:0,bind=1}=pose
  const time=pose.reduced?t*.215:t
  const wing=clamp(pose.wing??.35*sin(time*3.82))
  const bank=clamp(pose.bank??.16*cos(time*3.82))
  const tilt=clamp(pose.tilt??pose.dip??0)
  const attack=unit(pose.attack??pose.step??0)
  const hurt=unit(pose.hurt??0),brace=unit(pose.brace??0),flare=unit(pose.flare??0)
  const sweep=attack-.52*brace-.39*flare-.62*hurt
  const head={x:round(-3*tilt-6*sweep),y:-58+round(3*attack-4*hurt-3*brace)}
  const knot={x:head.x-38,y:head.y+10+round(tilt*9)}
  train(brush,time,tilt,wing,run,free,attack,brace,hurt,flare)
  const far=sail(brush,head,time,wing,bank,tilt,true,free,sweep)
  const eyes=mantle(brush,head,tilt,time,blink,attack)
  const tip=sail(brush,head,time,wing,bank,tilt,false,free,sweep)
  if(!freed)catchline(brush,knot,eyes,tilt,time,bind)
  return {knot,eyes,wing:tip,far}
}
