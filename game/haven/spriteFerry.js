// The Halfpenny. Each opening serves a whole bench. Each pearl on
// the rigging is one of the twenty-three names on the manifest.
export const ferryColors={
  ink:'172a49',base:'253964',wood:'32616a',rail:'45a597',jade:'4cdccc',
  foam:'cefff0',rim:'fff4b8',glow:'fff5c9',amber:'ffb53c',brass:'c48644',
  shade:'237281',canvas:'87e1d2',silk:'e9f8d5',coral:'e55539',rose:'aa3c52'
}

export function drawFerry({at,poly:p,dot:d,line:l},t) {
  at()
  const sway=Math.round(1.5*Math.sin(t*3.6))
  // Slant a triangular sail above the canvas-covered seats.
  l('ink',-6,-9,-13,-78,3)
  l('brass',-7,-13,-14,-78)
  l('ink',-40,-23,17,-77,2)
  l('glow',-40,-24,17,-78)
  l('wood',-14,-76,-50,-20)
  l('wood',-13,-76,35,-27)
  l('foam',16,-76,46,-20)
  l('ink',-5,-54,14,-72,2)
  p('ink',-32,-27,15,-73,14,-61,15,-50,20,-40,30,-30)
  p('shade',-30,-28,14,-71,12,-58,14,-50,18,-40,28,-31)
  p('rail',-29,-29,12,-68,9,-56,13,-42,20,-32)
  p('canvas',-24,-34,11,-66,9,-59,8,-53,9,-47,15,-34)
  p('silk',-19,-40,9,-65,6,-55,7,-48,10,-42)
  l('glow',-26,-34,17,-36)
  l('glow',-30,-30,19,-32)
  // Twin green eddies curl around a cut copper coin.
  p('shade',-12,-40,-6,-48,2,-50,8,-47,10,-42,6,-39,1,-38,-4,-39,2,-41,4,-45,-2,-46,-7,-44)
  p('jade',-12,-41,-7,-46,0,-49,5,-47,0,-47,-6,-45)
  d('brass',-4,-45,6,5);d('amber',-3,-45,4,4);d('glow',-3,-44,2,2)
  d('glow',-15,-81,4,3);d('jade',-14,-82,2,2)
  p('rose',-14,-78,-27,-80,-34,-79,-44,-74+sway,-31,-75+sway,-24,-73,-14,-74)
  p('coral',-14,-78,-25,-79,-33,-78,-42,-75+sway,-31,-76+sway,-22,-75,-14,-76)
  l('glow',-16,-78,-27,-80)
  // Lamp line along the canopy. The lightest colors follow the water.
  l('ink',-48,-12,-48,-27,2)
  l('ink',42,-15,42,-31,2)
  l('foam',43,-18,43,-30)
  for(let i=0;i<23;i++) {
    const u=i/22
    const x=Math.round(-48+90*u),y=Math.round(-28-4*u+4*Math.sin(Math.PI*u))
    d('brass',x-2,y+1,4)
    d('glow',x,y,2,2)
  }
  p('ink',-43,-17,-36,-24,21,-25,31,-18,31,-9,-41,-10)
  p('base',-40,-18,-34,-23,20,-23,28,-18,28,-10,-39,-10)
  p('rail',-42,-18,-35,-23,20,-24,26,-19)
  p('jade',-32,-23,20,-24,23,-22,-31,-21)
  l('brass',-42,-17,31,-18,2)
  l('foam',-43,-18,30,-19)
  for(let j=0;j<8;j++){
    const x=-37+j*8
    d('ink',x-1,-17,8,10);d('brass',x,-16,5,6)
    d('amber',x,-16,4,4);d('glow',x+1,-15,3,3)
    d('rail',x+6,-16,1,6)
  }
  // Raised heron figurehead, with a bronze bell in its beak.
  p('ink',30,-10,41,-14,49,-17,50,-22,48,-29,51,-34,58,-34,63,-31,57,-29,54,-29,57,-23,57,-16,53,-10)
  p('rail',36,-11,51,-18,51,-23,49,-29,52,-33,57,-33,61,-31,53,-30,55,-23,55,-18,50,-11)
  l('foam',51,-26,50,-30,2)
  l('foam',52,-33,56,-33,2)
  d('ink',55,-32,2,2)
  d('glow',57,-32,5)
  l('amber',49,-13,54,-19)
  d('wood',61,-31,1,7)
  d('brass',59,-25,5,5);d('glow',60,-24,3,3);d('amber',58,-20,7)
  p('ink',-61,-18,-47,-13,-31,-11,20,-11,41,-14,57,-19,51,-8,42,-2,30,0,-37,0,-50,-4)
  p('wood',-59,-16,-41,-10,25,-10,54,-17,49,-9,41,-4,30,-2,-36,-2,-49,-5)
  p('base',-52,-11,-36,-7,28,-7,49,-13,39,-6,30,-3,-38,-3,-48,-6)
  l('jade',-58,-16,-40,-10)
  l('jade',-40,-10,25,-10)
  l('jade',25,-10,53,-17)
  l('brass',-49,-8,31,-8)
  l('brass',31,-8,47,-13)
  l('rail',-30,-3,31,-3)
  for(let j=-29;j<34;j+=7)d('amber',j,-6,2,1)
  for(const x of [-49,-33,27,41]){
    l('ink',x,-10,x-4,0,2)
    l('amber',x,-11,x-5,-1)
  }
  for(let i=0;i<17;i++) {
    const a=6.23*i+t*2
    const x=-57+7*i+Math.round(2*Math.sin(a))
    d(i%3?'foam':'jade',x,i%3-1,4+(i*7)%9)
  }
}
