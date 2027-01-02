// The Dredger. The sun wheel is sunk in the oldest plate of its cuirass.
// All drawings use the keeper's 36 px/m grid. Poses are sampled at the
// published encounter time so the same call can animate a spectator.
export const dredgerColors={
  ink:'130f29',slate:'242344',navy:'243960',blue:'406189',haze:'7396b2',
  shell:'a4c3d1',bone:'e4e6dc',ivory:'fff6d5',snow:'fffff4',
  moss:'10344e',kelp:'115060',patina:'147778',lagoon:'30a196',
  jade:'69ddbd',aqua:'28ffe0',glow:'d5ffef',
  wine:'512039',rust:'8d3831',clay:'cf5d32',copper:'e88a35',
  gold:'ffbd45',rim:'ffea9a',scarlet:'d93139',poppy:'ff6142',
  coral:'ff9670'
}
const {sin,cos,round,min,max,PI}=Math
const unit=x=>max(0,min(1,x))
const tau=2*PI
// The tail takes six quarter notes for a cycle against the four-beat
// meter. Every three bars the flukes and the drum come back together.
const stroke=tau*144/(60*6)
const pt=(x,y)=>({x:round(x),y:round(y)})

// Each grey iron shackle has one hot edge. The last enamelled pin is
// used twice, in the cheek chain and as a separate actor after the cut.
export function drawLink({at,poly:p,line:l,dot:d},{x=0,y=0,angle=0,open=true}={}){
  at(x,y,angle)
  p('ink',-8,-4,-3,-9,3,-9,8,-4,8,3,3,9,-3,9,-8,4)
  p('rust',-7,-3,-3,-8,3,-8,7,-3,7,3,3,8,-3,8,-7,3)
  p('gold',-7,-3,-3,-8,2,-8,7,-3,6,0,0,5,-6,2)
  l('rim',-6,-4,-2,-8)
  l('snow',-3,-7,2,-7)
  l('copper',4,5,6,2)
  p('ink',-5,-2,-2,-6,2,-6,6,-2,5,2,1,6,-2,6,-5,2)
  p('scarlet',-4,-2,-1,-5,1,-5,5,-1,1,5,-1,5,-4,1)
  p('poppy',-4,-1,-1,-5,1,-5,2,-1,-1,3)
  l('coral',-3,-2,-1,-4)
  l('rim',0,-3,0,2)
  d('ivory',-1,-1,3)
  d('snow',0,-1)
  l('gold',-2,6,2,6)
  if(open){
    l('ink',1,2,6,4,2)
    l('ink',5,4,8,2,2)
    d('rim',3,2)
    d('scarlet',4,5,2)
  }
}

// Eight tides cast in brass. The sun is ringed with water, separated by
// two toothed races. Expose the ivory under the little triangles in turn.
function sunrise({at,poly:p,dot:d,line:l},x,y,clock,free,fury){
  at(x,y)
  const hot=free>.55
  function disk(r,fill){
    for(let y=-r;y<=r;y++){
      const x=round(Math.sqrt((r+.24)**2-y*y))
      d(fill,-x,y,x*2+1)
    }
  }
  disk(21,'ink')
  disk(19,'rust')
  disk(18,'gold')
  disk(17,'clay')
  disk(16,'wine')
  disk(15,'ink')
  disk(14,'moss')
  disk(13,'kelp')
  for(let i=0;i<8;i++){
    const a=tau*i/8,hi=i>=4||i===3
    at(x,y,a)
    p('ink',17,-4,21,-4,26,0,21,4,17,4,19,0)
    p('copper',18,-3,21,-3,25,0,21,3,18,3,20,0)
    l(hi?'rim':'gold',19,-3,24,0)
    d('rust',21,0)
    l(hi?'snow':'rim',16,-3,16,2)
    if(hi)l('rim',17,-3,17,2)
    d('ink',18,0)
    d(hi?'snow':'gold',17,0)
    at(x,y,a+PI/8)
    d('jade',13,-2,1,3)
    d('lagoon',12,2)
    d('rust',19,0)
  }
  for(let i=0;i<8;i++){
    const a=tau*i/8+clock
    at(x,y,a)
    p('ink',4,-4,14,0,4,4)
    p('clay',4,-3,13,0,4,3)
    p(hot?'glow':'gold',4,-3,13,0,5,1)
    l(hot?'snow':'rim',7,-2,12,0)
  }
  at(x,y)
  disk(7,'rust')
  disk(6,'gold')
  disk(5,'ink')
  disk(4,hot?'aqua':fury>.65?'scarlet':'poppy')
  disk(3,hot?'glow':fury>.65?'poppy':'gold')
  disk(2,hot?'snow':'rim')
  d('snow',-1,-2,2)
  d('snow',-2,-1)
  l('ivory',-13,-13,-9,-16)
  l('ivory',-8,-16,-4,-18)
  d('rim',-15,-10)
  d('rim',-16,-9)
  d('gold',11,14,2)
}

// Caudal muscle. The rear half of the spine turns through a narrowing
// bend. The upper lobe folds back towards the bow like a high pennant.
function caudal(brush,wheel,t,power,charge,sink,rise,hit,brace,follow){
  const {at,poly:p,line:l,dot:d}=brush
  const sweep=sin(stroke*t-.8-.72*brace+follow)*power
  const beat=sin(stroke*t-1.8-.9*brace+.76*follow)*power
  const tail=pt(56+7*sweep-10*charge+5*hit+4*brace-5*follow,
    -94+6*beat+11*sink+7*hit-4*rise+14*brace+10*follow-4*charge)
  const x=tail.x,y=tail.y
  const h=wheel.y+4
  const q=round(46+6*sweep-4*sink-7*charge+4*brace)
  const tip=pt(x-40+7*beat+10*sink-7*rise,max(-142,y-30-6*charge+5*beat-10*rise))
  const end=pt(min(92,x+28+5*beat-4*charge),max(-137,y-38+3*sweep+6*charge+3*sink))
  at()
  // The rays branch below the trailing filament. Negative space between
  // the lobes remains open even when the body contracts.
  const X=tip.x,Y=tip.y,A=end.x,B=end.y
  p('ink',x-7,y+6,x-16,y-1,x-30,y-4,X+4,Y+13,X,Y+5,X+2,Y+8,X-1,Y,X+12,Y+8,x-13,y-25,x-3,y-21,x+4,y-14,x+12,y-15,A-4,B+11,A,B,A+2,B+13,A-2,B+25,x+17,y+1,x+9,y+10)
  p('patina',x-6,y+5,x-15,y-3,x-30,y-6,X+6,Y+13,X+3,Y+7,X+11,Y+15,X+2,Y+4,X+13,Y+10,x-13,y-23,x-2,y-19,x+4,y-11,x+12,y-13,A-4,B+13,A-1,B+5,A,B+13,A-3,B+23,x+16,y,x+8,y+9)
  p('jade',X+4,Y+6,X+12,Y+10,x-13,y-23,x-4,y-19,x+2,y-12,x-1,y-14,x-12,y-16,X+19,Y+13)
  p('lagoon',x-6,y-9,x-21,y-14,X+13,Y+14,X+7,Y+10,X+9,Y+17,x-29,y-7,x-15,y-4)
  p('kelp',x-8,y+2,x-17,y-3,x-26,y-6,x-12,y-5,x-22,y-11,x-10,y-8,x-16,y-13,x-6,y-10,x-3,y-16,x+2,y-7,x+7,y-10,x+16,y-13,x+13,y-8,A-4,B+21,x+13,y-2,x+14,y,x+8,y+4)
  p('jade',x+5,y-7,A-8,B+18,A-3,B+11,A-2,B+17,A-6,B+22)
  p('bone',x-8,y-2,x-16,y-2,x-28,y-5,X+7,Y+15,x-26,y-9,x-11,y-7)
  p('ivory',x-5,y-2,x-26,y-6,X+6,Y+14,x-27,y-7,x-14,y-5)
  p('shell',x+5,y+5,x+15,y-4,A-1,B+16,A-2,B+22,x+15,y+2,x+11,y+7)
  l('ivory',x+11,y+4,A-2,B+20,2)
  l('gold',x+5,y-3,A-2,B+13)
  l('rim',x+8,y-6,A-5,B+17)
  l('gold',x-2,y-5,x-13,y-14,2)
  l('rim',x-11,y-13,X+13,Y+14)
  l('glow',X+9,Y+9,x-15,y-21)
  l('moss',x-7,y-8,x-23,y-14)
  l('aqua',x-17,y-12,x-26,y-15)
  // Tidal eye set in the fork, with four little shimmer points aft.
  const cx=round((x*2+X)*.333)-3,cy=round((y+Y)*.5)+1
  at(cx,cy)
  p('moss',-7,-1,-1,-5,7,1,0,5)
  p('rim',-6,-1,-1,-4,6,1,0,4)
  p('clay',-4,-1,-1,-3,5,1,0,3)
  p('wine',-2,-1,0,-2,3,1,0,2)
  d('ivory',-1,-1,2,2)
  d('gold',-7,-3)
  d('ivory',5,-2)
  d('ivory',8,1)
  at()
  // Stiff outer filament. A vermilion fringe shows which way the fluke is banking.
  l('ink',x-1,y-17,x-8,y-27,3)
  l('ink',x-8,y-27,x-21+round(beat*6),Y-1,3)
  l('scarlet',x-1,y-17,x-8,y-27)
  l('poppy',x-8,y-27,x-21+round(beat*6),Y-1)
  d('rim',x-7,y-26)
  l('navy',A,B+2,A+1,B+10)
  l('gold',A-2,B+10,A+2,B+5)
  d('ivory',A+1,B+5)
  l('jade',A-1,B+12,A-3,B+19)
  l('moss',A-6,B+17,A-10,B+25)
  // The tail bends in three parts, with yaw delayed at the fork.
  const a=q+18
  p('ink',8,h-18,q-4,h-10,q+3,h-13,x-5,y+10,x-9,y+1,x-4,y-5,x+6,y-7,x+12,y-4,x+17,y+6,a+9,h-11,a+4,h+2,q+10,h+13,q-1,h+17,15,h+16)
  // The trailing edge can be thinner than one pixel when the fluke
  // folds into the body. Keep its tip joined to the collar.
  l('ink',x+11,y-4,x+16,y+5,2)
  l('ink',a+8,h-11,a+3,h+1,2)
  l('ink',x+16,y+5,a+8,h-11,2)
  p('blue',9,h-15,q-3,h-9,q+4,h-12,x-3,y+11,x-7,y+1,x-3,y-4,x+5,y-5,x+10,y-3,x+15,y+7,a+7,h-11,a+3,h+1,q+9,h+12,q-1,h+15,15,h+14)
  p('shell',9,h-15,q-3,h-9,q+4,h-12,x-3,y+11,x-6,y+2,x+1,y-4,x+9,y-1,x+13,y+7,a+4,h-12,a,h-1,q+7,h+9,q,h+12,15,h+12)
  p('ivory',8,h-16,q-3,h-9,q+4,h-12,x-3,y+11,x-6,y+2,x+1,y-4,x+7,y+1,x+6,y+10,q+13,h-7,q+4,h+3,q,h+5,15,h+8)
  p('bone',q,h+4,q+8,h-2,x+6,y+11,x+10,y+5,a+2,h-13,a-2,h-5,q+7,h+5,q-2,h+9,20,h+9)
  p('kelp',19,h-4,q+6,h-6,x+1,y+15,x-2,y+5,x+8,y+2,x+9,y+16,a-1,h-9,q+9,h-3,q+3,h,19,h+6)
  p('patina',23,h-3,q+5,h-3,x+5,y+15,x+3,y+4,x+8,y+4,x+8,y+16,a-2,h-9,q+8,h-3,q+3,h,23,h+4)
  // Flared scutes over the lateral line.
  function ridge(u,v,b,r){
    at(u,v,r)
    p('slate',-8,2,-3,-b,7,-b-3,4,-1,0,3)
    p('shell',-7,1,-2,-b+1,6,-b-2,3,-2,0,2)
    p('ivory',-7,1,-2,-b+1,6,-b-2,0,-2)
    l('snow',-2,-b,3,-b-1)
    l('clay',-1,1,3,-2)
    d('gold',-2,0,2)
  }
  ridge(q+1,h-6,9,-.15)
  ridge(q+8,h-13,7,-.65)
  ridge(x+2,y+14,6,-1)
  at(x+5,y+1,-.48+.22*sweep)
  p('ink',-12,-4,12,-4,13,4,0,8,-13,5)
  p('rust',-11,-3,11,-3,12,3,0,7,-12,4)
  p('gold',-11,-2,11,-3,11,0,0,5,-12,1)
  l('rim',-10,-2,10,-3)
  p('ink',-4,1,0,-4,5,1,0,6)
  p('patina',-3,1,0,-3,4,1,0,5)
  d('aqua',-1,0,3,3)
  d('snow',0,0)
  return tail
}

// The plated dorsal fin opens like a fan when the drum starts turning.
function cuirass(brush,w,t,swim,rush,sink,lift,brace){
  const {at,poly:p,line:l,dot:d}=brush
  const x=w.x,y=w.y
  const gust=round(4*sin(t*stroke)*swim+10*rush-4*lift-9*brace)
  const spread=round(9*sink+9*rush-7*lift-9*brace)
  at(x,y)
  const top=-48+spread
  p('ink',-31,-15,-22,-29,-16,-31,-9,top+7,7+gust,top,4+gust,top+7,
    19+gust,top+3,17+gust,top+9,34+gust,top+7,28+gust,top+16,44+gust,top+16,32,-14,40,-11,17,3)
  p('rust',-25,-16,-21,-27,-15,-29,-8,top+9,4+gust,top+3,1+gust,top+10,
    16+gust,top+6,13+gust,top+12,31+gust,top+9,24+gust,top+18,40+gust,top+17,30,-15,35,-11,15,1)
  p('scarlet',-20,-20,-8,top+10,3+gust,top+4,1+gust,top+11,
    15+gust,top+6,11+gust,top+12,30+gust,top+10,22+gust,top+18,38+gust,top+18,28,-15,12,-6)
  p('poppy',-14,-27,-7,top+10,2+gust,top+5,-3+gust,top+13,14+gust,top+8,9+gust,top+16,25+gust,top+11,18+gust,top+19,33+gust,top+20,21,-20,13,-25,3,-24)
  for(const [i,j,ax,ay]of [[-14,-24,5,3],[-7,-23,17,6],[4,-20,31,9],[17,-17,40,18]]){
    l('wine',i,j,ax+gust,top+ay,3)
    l('gold',i,j,ax+gust,top+ay)
    l('rim',i-1,j-2,ax+gust-2,top+ay+3)
  }
  // Far pectoral fin, swept under the hull.
  at(x-25,y+10,.22*sin(3*t)*swim-.65*rush+.38*brace)
  p('ink',-4,0,16,2,22,24,16,21,22,32,2,24,-8,30,-5,19,-12,22)
  p('blue',-4,1,13,3,19,21,13,18,18,30,3,22,-6,27,-2,18,-10,20)
  p('kelp',-2,6,9,6,10,15,15,26,9,21,4,18,-4,24,0,14,-7,18)
  l('lagoon',0,9,-4,23)
  l('gold',2,12,12,24)
  at(x,y)
  // Bone belly and the silhouette of the brass drum.
  p('ink',-45,-3,-38,-22,-21,-31,1,-27,18,-29,35,-19,45,-12,45,17,31,20,16,26,-6,29,-13,26,-23,27,-39,18)
  p('blue',-44,-3,-36,-22,-21,-29,1,-25,17,-27,36,-17,42,-11,44,14,31,18,15,24,-5,28,-19,25,-36,18)
  p('shell',-42,-3,-36,-21,-22,-28,2,-24,13,-26,31,-14,42,-11,43,12,31,16,16,22,-7,25,-19,22,-35,15)
  p('bone',-42,4,-27,-18,5,-19,30,-9,43,-1,43,7,31,14,16,20,-3,21,-26,17)
  p('ivory',-22,7,12,-8,38,-9,43,4,18,14,-18,17)
  for(let i=0;i<5;i++){
    const u=22+i*4
    l('haze',u,12,u+1,16-i*.6)
    l('ivory',u+1,11,u+3,14-i*.6)
  }
  // The tassets start at the rear so the forward plates overlap them.
  function plate(u,v,b,a){
    at(x+u,y+v,a)
    p('ink',-7,-b,-3,-b-5,8,-b-7,6,-b+1,10,-b+7,8,2,4,7,8,10,0,11,-7,5)
    p('moss',-6,-b,-2,-b-4,6,-b-5,5,-b,8,-b+8,7,1,2,7,5,9,0,10,-5,5)
    p('patina',-5,-b+3,1,-b,6,-b+6,4,1,1,5,-5,2)
    p('lagoon',-4,-b+3,1,-b+1,6,-b+6,3,-b+6,2,-b+10,-4,-b+9)
    p('bone',-6,-b,-2,-b-4,6,-b-6,1,-b,-3,-b+3)
    l('rim',-4,-b+1,1,-b-3)
    l('clay',0,-b+1,6,-b+8,2)
    l('gold',1,-b+1,7,-b+7)
    l('copper',7,-b+8,5,2)
    l('gold',4,2,0,6)
    d('jade',0,-b+6,2,2)
    d('glow',0,-b+6)
    p('ink',-3,0,0,-3,3,0,0,3)
    d('gold',-1,-1,2,2)
    d('rim',-1,-1)
  }
  plate(35,-3,11,-.14)
  plate(26,-4,15,-.21)
  plate(16,-3,20,-.29)
  plate(-11,-4,20,-.08)
  plate(-21,-2,24,.13)
  // Below the bronze housing, a dark ring of scalloped enamel keeps the
  // gear teeth legible against pale ribs and the gilt edge of the sails.
  at(x,y)
  p('navy',-22,-8,-15,-21,-3,-26,14,-22,22,-12,27,1,22,14,12,23,-1,27,-17,23,-26,8)
  p('patina',-21,-7,-14,-20,-3,-24,13,-21,21,-11,25,1,20,13,11,21,-1,25,-17,21,-24,8)
  p('kelp',-20,-6,-14,-19,-2,-23,13,-20,20,-11,24,1,19,12,10,20,-2,23,-18,19,-23,7)
  // Continue the scutes over the caudal bend. Keep the belly seam pale.
  p('blue',34,15,40,10,46,8,52,5,46,15,35,17)
  p('shell',37,10,45,5,54,2,45,13,37,15)
  p('bone',34,10,41,5,49,5,44,10,35,13)
  l('ivory',35,9,43,6)
  l('ivory',40,7,48,5)
  l('haze',42,10,46,8)
  l('haze',44,13,48,10)
  for(const [u,v] of [[36,8],[41,5],[46,3],[50,0]]){
    d('lagoon',u-1,v,3)
    d('kelp',u,v+1)
    d('jade',u,v-1)
  }
}

// The pupil stays on its target as the forehead dips. Keep these
// cel clusters fixed on the grid even when the brow plates rotate.
const enamel={i:'ink',b:'blue',t:'patina',k:'moss',c:'jade',a:'aqua',h:'glow',w:'snow'}
const openEye=[
  '.........iiicc',
  '.......iicaa..',
  '..iiicaaaii...',
  '.iccwwakaai...',
  '.itawwakka....',
  '..itakkawa....',
  '..itaaakci....',
  '...itaaai.....',
  '....icc.......'
]
const shutEye=[
  '..............',
  '..............',
  '..............',
  '..............',
  '..........ic..',
  '.......ibbc...',
  '.iibbbbcc.....',
  '....iii.......',
  '..............'
]
function lens({at,dot},eye,closed){
  at(eye.x-6,eye.y-5)
  const art=closed?shutEye:openEye
  for(let y=0;y<art.length;y++)for(let x=0;x<art[y].length;x++){
    const pigment=enamel[art[y][x]]
    if(pigment)dot(pigment,x,y)
  }
}

// The projecting shovel is one rigid plate. Its four sensory barbels
// trail independently under the bill, upstream of the hinged mouth.
function face(brush,eye,t,energy,aim,effort,blink,loose,heat){
  const {at,poly:p,line:l,dot:d}=brush
  const a=-.23*aim-.16*effort+.07*loose
  const home=(u,v)=>pt(eye.x+cos(a)*u-sin(a)*v,eye.y+sin(a)*u+cos(a)*v)
  const nose=home(-26,16)
  const knot=home(3,18)
  const gape=round(11*effort)
  for(let i=0;i<4;i++){
    const far=i<2,short=i%2
    const {x,y}=home(-23+short*5+(far?3:0),20)
    at(x,y)
    const phase=t*2.67-i*.73
    const sway=sin(phase)*energy
    const reach=sin(phase-.58)*energy
    const u=round((far?8:-4)+3*sway+6*effort)
    const length=min(-y-3,(short?14:25)+(far?-4:1)+2*sway+effort)
    const v=round((far?18:9)+5*reach+13*effort)
    const lip=round(length*.5)
    const thread=[0,-3,0,4,u,lip,u+3,round(length*.77),v-3,length-1,
      v+5,length+1,v+13,length-2,v+15,length-6]
    for(let pass=0;pass<2;pass++){
      for(let j=0;j<14;j+=2){
        const ink=far?'haze':j>=10?'jade':j<6?'ivory':'gold'
        l(pass?ink:'ink',thread[j],thread[j+1],thread[j+2],thread[j+3],pass?1:j<10?3:2)
      }
    }
    d(far?'lagoon':'aqua',v+15,length-7,1,2)
  }
  // Soft gular plates fold as the downward-facing jaw opens.
  at(eye.x,eye.y,a)
  p('ink',-15,15,-11,23+gape,2,29+gape,17,28,27,21,25,9)
  p('wine',-12,17,-10,22+gape,0,25+gape,14,24,15,15)
  p('scarlet',-8,20,-6,21+gape,2,24+gape,7,21)
  p('haze',-10,23+gape,2,24+gape,16,19,27,11,27,20,15,27,2,27+gape)
  p('bone',-10,22+gape,0,23+gape,17,18,13,23,1,26+gape)
  l('ivory',-11,22+gape,-1,23+gape)
  // Cranial shield, bony scooped nose, four radiating lines to the gill.
  p('ink',-28,14,-24,12,-16,8,-10,1,-9,-4,-1,-13,10,-19,29,-23,41,-17,46,-5,42,10,33,19,22,23,17,20,10,23,3,19,-4,20,-8,19,-15,22,-25,21,-29,18)
  p('blue',-27,15,-17,10,-10,2,-8,-4,0,-12,10,-17,30,-20,43,-7,39,10,29,17,21,21,15,18,10,21,3,17,-6,18,-14,20,-25,20,-28,17)
  p('shell',-27,15,-16,9,-10,3,-8,-3,0,-11,11,-16,28,-19,38,-10,35,9,24,15,22,13,14,18,12,15,6,18,-3,14,-12,17,-25,19)
  p('bone',-27,15,-16,10,-8,2,2,-8,19,-12,29,-13,26,-2,18,11,12,15,3,13,1,10,-10,13,-18,17,-25,18)
  p('ivory',-24,14,-16,10,-7,2,-2,1,3,8,0,11,-8,10,-15,14,-19,16,-26,16)
  p('snow',-24,14,-16,10,-10,4,-8,6,-14,11)
  l('navy',-27,17,-19,17)
  l('blue',-18,17,-11,14)
  l('slate',-18,14,-14,13)
  d('haze',-18,15,2)
  d('snow',-18,12,2)
  l('rust',-8,18,-3,17)
  l('ink',-3,17,2,14)
  l('ink',1,14,4,14)
  d('ivory',2,15,4)
  // Cheek slash. The high reflected light along the lid survives a blink.
  p('slate',-10,4,-8,-4,0,-11,18,-15,11,-8,19,-8,11,-1,4,2,1,7,-3,6,-7,9,-5,5)
  p('kelp',-9,3,-7,-4,3,-9,13,-12,8,-6,13,-6,7,-2,1,2,-4,4)
  p('ink',-7,-4,-2,-4,5,-8,9,-7,7,-3,5,-2,1,5,-3,5,-6,1)
  lens(brush,eye,blink)
  at(eye.x,eye.y,a)
  l('lagoon',3,6,10,1,2)
  l('jade',6,4,9,2)
  d('jade',12,0,2)
  p('snow',5,8,13,2,22,-5,17,5,10,10)
  l('haze',9,12,17,6)
  l('blue',13,13,18,10)
  d('ivory',12,8,3)
  // Bronze brow sweeps up into an ivory horn, inset with a cut stone.
  p('ink',-13,3,-10,-7,0,-16,7,-17,13,-24,29,-30,23,-22,13,-16,10,-11,3,-9,-3,-5,-8,-5)
  l('ink',-12,1,-8,-1,2)
  p('clay',-12,0,-9,-7,1,-15,10,-15,8,-11,2,-10,-4,-6,-9,-6)
  p('gold',-10,-3,-9,-6,0,-14,7,-15,1,-12,-3,-8,-8,-7)
  l('ivory',-9,-6,-4,-11)
  p('bone',5,-16,14,-23,26,-28,21,-22,13,-18,9,-13)
  l('snow',12,-21,25,-27)
  l('copper',9,-14,16,-20)
  l('navy',8,-15,12,-18,2)
  p('ink',-3,-12,2,-17,7,-14,2,-9)
  p('lagoon',-2,-12,2,-16,6,-14,2,-10)
  p('aqua',0,-13,2,-16,3,-13,2,-11)
  d('snow',1,-14,2)
  // Three cheek scutes overlap the hinge in decreasing size.
  for(let i=0;i<3;i++){
    const s=home(15+i,-7+i*8)
    at(s.x,s.y,a+.18*i-.18*effort+energy*.08*sin(stroke*t-i*.66))
    const len=22-2*i
    p('navy',0,4,7,-6,len,-11,len-4,-2,9,5,4,6)
    p('haze',1,4,8,-5,len-2,-9,len-5,-3,8,4)
    p('bone',2,3,9,-5,len-2,-9,len-8,-3,8,2)
    l('ivory',4,1,len-3,-8,2)
    l(heat>.7?'poppy':'gold',5,4,13,0)
    d('rim',12,0)
  }
  return {knot,nose}
}

// A fan of ray bones. Their roots move together while the narrow ends
// and the two loose threads follow the previous stroke.
function silk({at,poly:p,line:l,dot:d},wheel,t,swim,rush,sink,rise,brace,follow){
  const x=wheel.x-19,y=wheel.y+12
  const sway=sin(t*stroke)*swim
  const lag=sin(t*stroke-.7)*swim
  const span=round(56+8*lag+9*rush-5*sink+5*rise-13*brace-9*follow)
  const down=round(min(-y-4,39+5*sway-14*rush-15*sink+8*rise+7*brace+8*follow))
  at(x,y)
  const m=round(down*.76)
  // Two filaments sweep past the breastplate, lifting clear of the
  // water late in the stroke. Keep space between the two plumes.
  const fly=round(5*lag-7*rush+5*follow)
  const end=span+24
  const hem=min(-y-3,down+4)
  const plume=[17,16,span-6,m+4,span+8,hem,end-4,hem-4+min(fly,1),end+2,hem-12+fly]
  const reed=[19,14,span-4,m-6,span+6,m-9,end-7,m-8+fly,end-3,m-11+fly]
  for(const line of [reed,plume]){
    for(let pass=0;pass<3;pass++){
      for(let j=0;j<8;j+=2){
        const color=pass===0?'ink':pass===1?(line===reed?'lagoon':'scarlet'):(line===reed?'jade':'gold')
        const off=pass===2?-1:0
        const width=max(1,(j<4?6:j===4?5:3)-2*pass)
        l(color,line[j],line[j+1]+off,line[j+2],line[j+3]+off,width)
      }
    }
  }
  p('ink',-5,-4,1,-6,13,-1,19,7,31,12,span-7,m-9,span,m-14,span-5,m-2,
    span+6,m+1,span-3,m+4,span,down,span-19,down-1,span-30,m+3,span-30,m+9,13,m+1,4,m+2,-2,14)
  p('moss',-4,-3,1,-5,12,0,18,8,30,14,span-7,m-7,span-3,m-10,span-7,m-1,
    span+2,m+1,span-5,m+4,span-2,down-1,span-18,down-3,span-31,m+1,span-31,m+7,12,m-1,5,m,-1,14)
  p('patina',0,0,12,2,19,12,31,16,span-7,m-6,span-12,m,span-6,m,span-16,m+3,
    span-8,down-3,span-21,down-5,span-35,m,span-34,m+4,10,m-5,6,m-3,1,13)
  p('lagoon',2,5,11,6,23,m-8,span-19,m-5,span-26,m-1,span-19,m+1,span-32,m-1,9,m-8,6,m-10)
  p('bone',-4,2,3,14,10,m-3,17,m-1,span-32,m+5,13,m,5,m+1)
  p('shell',17,m-3,span-13,down-5,span-2,down-2,span-17,down-2)
  l('ivory',5,m-1,span-32,m+6,2)
  l('ivory',span-16,down-2,span-2,down-1)
  l('gold',0,4,13,m-9,2)
  l('rim',13,m-9,span-14,down-6)
  l('copper',2,0,26,m-12,2)
  l('gold',26,m-12,span-8,m-4)
  l('glow',21,m-11,30,m-9)
  l('jade',9,7,22,m-9)
  l('jade',span-11,down-4,span-6,down-3)
  p('ink',-8,-4,-2,-10,5,-9,14,0,11,9,2,15,-7,6)
  p('clay',-7,-4,-2,-9,5,-8,13,0,10,8,2,13,-6,5)
  p('rim',-6,-4,-1,-8,5,-7,12,0,8,7,1,11,-6,4)
  p('kelp',-5,-4,0,-7,4,-6,10,0,7,6,1,9,-5,3)
  p('lagoon',-4,-4,0,-6,4,-5,8,0,5,4,1,6,-4,2)
  p('moss',-2,0,1,-3,5,0,1,4)
  d('jade',0,-1,3,3)
  d('snow',0,-1,2)
  // Scalloped gilt studs and single-pixel point reflections.
  l('rim',-3,1,1,6)
  l('gold',4,6,8,1)
  d('glow',-3,-4,2)
  d('ivory',-6,4,2)
  d('ivory',7,-4,2)
  return pt(x+end+2,y+hem-12+fly)
}

function fetter(brush,knot,eye,w,t,swim){
  const {at,poly:p,line:l}=brush
  const loop=(x,y,a,n)=>{
    at(x,y,a)
    if(n%2){
      l('ink',-4,0,4,0,5)
      l('blue',-4,0,4,0,3)
      l('shell',-3,-1,2,-1)
    }else{
      p('ink',-7,-2,-4,-5,4,-5,7,-2,7,2,4,5,-4,5,-7,2)
      p('blue',-6,-2,-4,-4,4,-4,6,-2,6,2,4,4,-4,4,-6,2)
      p('slate',-4,-2,4,-2,4,2,-4,2)
      l('shell',-4,-3,3,-3)
      l('haze',-4,3,1,3)
      l('snow',-4,-3,-2,-3)
    }
  }
  const ax=eye.x+27,ay=eye.y-19,bx=w.x-26,by=w.y+10
  const top=knot.x+17
  for(let k=0;k<=5;k++){
    const f=k/5
    loop(round(ax+(top-ax)*f+3*sin(f*PI)),round(ay+(by-ay)*f),1.72,k)
  }
  for(let k=1;k<4;k++){
    const f=k/4
    loop(round(knot.x+(bx-knot.x)*f),round(knot.y+(by-knot.y)*f+5*sin(PI*f)),.3*cos(PI*f)-.11,k)
  }
  drawLink(brush,{...knot,angle:.12*sin(stroke*t)*swim,open:false})
}

export function drawDredger(brush,pose={}){
  const rush=unit(pose.attack??0),hit=unit(pose.hurt??0),heat=unit(pose.fury??0)
  const sink=unit(pose.sink??0),rise=unit(pose.free??pose.release??(pose.freed?1:0))
  const aim=max(-1,min(1,pose.tilt??0))
  const swim=pose.reduced?0:1-unit(pose.still??0)
  const t=pose.t??pose.time??0
  const brace=unit(pose.brace??0),follow=unit(pose.follow??0)
  const bob=3*swim*sin(stroke*t)
  const eye=pt(-53+9*hit-5*rush+2*rise+7*brace,-65+bob+18*sink+6*aim-9*rise-8*hit-8*brace-5*follow+3*rush)
  const wheel=pt(5*hit-6*rush+4*brace,-62+bob+9*sink-3*rise+aim+3*rush-3*brace)
  const tail=caudal(brush,wheel,t,swim,rush,sink,rise,hit,brace,follow)
  cuirass(brush,wheel,t,swim,rush,sink,rise,brace)
  const {knot,nose}=face(brush,eye,t,swim,aim,rush,pose.blink,rise,heat)
  sunrise(brush,wheel.x,wheel.y,.21*sin(t*.75)*swim+heat*.6+rise*1.3+.72*rush-.38*brace-.27*hit,rise,heat)
  const wing=silk(brush,wheel,t,swim,rush,sink,rise,brace,follow)
  if(!pose.freed)fetter(brush,knot,eye,wheel,t,swim)
  return {knot,eyes:eye,nose,wing,wheel,tail}
}
