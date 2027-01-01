// Painted plates for the keeper's field book, 216 by 180. The live figures
// use the same pose renderer and 36-pixel metric as the duel. Washes, woodcuts
// and rubbings use a small set of earth pigments laid directly on the paper.
const ink='#49322a',brown='#794333',sienna='#ac5731',light='#fff1b9',sand='#ddb574'
const sea='#28535a',blue='#437980',aqua='#86b0a3',sky='#afc7ac',red='#9a3927',gold='#ec9e42'
const {cos,sin,round,PI}=Math

function tools(c) {
  let seed=1930261
  function random() {seed=Math.imul(16807,seed)>>>0;return seed/4294967296}
  function box(color,x,y,w=1,h=1) {
    c.fillStyle=color
    c.fillRect(round(x),round(y),round(w),round(h))
  }
  function stroke(color,...pts) {
    for (let i=0;i+3<pts.length;i+=2) {
      const x=pts[i],y=pts[i+1],u=pts[i+2]-x,v=pts[i+3]-y,n=Math.max(1,Math.ceil(Math.max(Math.abs(u),Math.abs(v))))
      for(let j=0;j<=n;j++) box(color,x+u*j/n,y+v*j/n)
    }
  }
  function shape(color,...pts) {
    c.beginPath()
    c.moveTo(pts[0],pts[1])
    for(let i=2;i<pts.length;i+=2) c.lineTo(pts[i],pts[i+1])
    c.closePath()
    c.fillStyle=color
    c.fill()
  }
  function oval(color,x,y,w,h=w,fill=true) {
    c.beginPath()
    c.ellipse(x,y,w,h,0,0,2*PI)
    if (fill) {c.fillStyle=color;c.fill()}
    else {c.strokeStyle=color;c.stroke()}
  }
  function star(x,y,r,color=gold) {
    box(color,x-r,y,2*r+1)
    box(color,x,y-r,1,2*r+1)
    box(light,x,y)
  }
  function text(str,x,y,pigment=ink,style='italic 10px Georgia') {
    c.font=style
    c.fillStyle=pigment
    c.textAlign='center'
    c.fillText(str,x,y)
  }
  function pin(x,y) {
    oval(red,x,y,4)
    box(light,x-1,y-1,2,2)
    oval(red,x,y,6,6,false)
  }
  function reeds(x,y,h,lean,color) {
    for (let i=0;i<5;i++) {
      const v=x+lean*(i+1)*1.5,t=y-h*(.2+random()*.6)
      stroke(color,x,y,x+lean*2,y-4,v,t)
      if (i%3===0) box(i?red:brown,v-1,t-5,2,6)
    }
    stroke(color,x,y,x,y-h)
    box(brown,x-1,y-h-5,3,8)
    box(gold,x,y-h-4,1,3)
  }
  function copper(x,y,w) {
    // Small cast bell. Thin ascending stripes on the skirt catch the light.
    c.save();c.translate(x,y);c.scale(w/12,w/12)
    oval(ink,0,0,2,2,false)
    shape(ink,-7,11,-7,9,-5,7,-4,1,4,1,5,7,7,9,7,11)
    shape(sienna,-6,9,-4,7,-3,2,3,2,4,7,6,9)
    shape(gold,-4,8,-2,2,0,2,0,8)
    box(light,-2,3,1,3);box(sand,-4,7,8);box(gold,-6,9,12)
    box(ink,-1,11,2,2)
    c.restore()
  }
  return {c,random,box,stroke,shape,oval,star,text,pin,reeds,copper}
}

function landscape({c,oval,stroke,star,shape,box,random},mode) {
  const boat=mode==='boat',night=mode==='shadow'||boat
  const base=night?sea:blue
  oval('#99633f88',108,87,84,82,false)
  oval(night?'#596f7c':sand,108,87,81)
  c.save()
  c.beginPath();c.arc(108,87,81,0,2*PI);c.clip()
  for(let i=0;i<90;i++) {
    box(night?'#fff6ba24':'#fff4bd88',random()*200,random()*105,random()*35+1)
    if(night && i%6===0)star(random()*200,random()*96,1,light)
  }
  const sun=boat?108:134
  oval(night?'#deddb9':'#fce294',sun,65,36)
  oval(night?'#fff5c7':'#fff1bc',sun,65,32)
  oval('#f7eac399',sun,65,43,43,false)
  for (let i=0;i<70;i++) {
    const x=random()*210,y=63+random()*40
    box(night?'#f7eac355':'#dca26f7e',x,y,random()*28+2)
    box('#fff5c666',x+4,y+1,random()*15)
  }
  shape(night?'#8f9992':'#c58a68',22,88,50,58,70,65,85,84,94,79,104,84,128,72,151,78,185,37,194,55,194,124,21,124)
  shape(night?'#556279':'#aa7563',23,53,46,78,55,73,72,96,89,87,117,108,181,72,190,60,191,113,22,113)
  // A continuous arch line descends to the marsh.
  for(let i=0;i<9;i++) {
    const x=i*19+19,y=88-i
    box('#524856',x,y,19,4)
    box('#524856',x+14,y+4,5,34)
    for(let j=0;j<5;j++) {
      box('#524856',x,y+4+j,5-j)
      box('#524856',x+9+j,y+4+j,5-j)
    }
    box('#f9c676',x,y-1,19)
    box(ink,x+13,y-4,6,5)
  }
  for(const side of [-1,1]) for(let i=0;i<20;i++) {
    const x=108+side*(35+random()*57),h=random()*21
    box(base,x,102-h,4+random()*9,h+14)
    shape(base,x-3,102-h,x+4,95-h,x+12,102-h)
    box(sand,x+1,104-h,2,3)
    box(gold,x+5,104-h,2,3)
  }
  box(base,17,112,180,68)
  for(let i=0;i<450;i++) {
    const x=random()*190,y=111+random()*66
    const color=Math.abs(x-sun)<random()*46?random()>.55?sand:light:random()>.5?aqua:sky
    box(color+'99',x,y,random()*11,1)
  }
  if (boat) {
    for (let side of [-1,1]) {
      c.save()
      c.translate(108,0);c.scale(side,1)
      shape('#2e3b4f',0,3,90,3,90,116,70,116,66,70,61,49,47,39,28,32,0,27)
      stroke(sand,0,23,28,28,48,35,60,44,68,58,73,109)
      stroke(brown,0,19,28,24,48,31,60,40,72,58,76,109)
      for(let j=0;j<7;j++) box(sand,73+random()*5,55+7*j,4,1)
      c.restore()
    }
  }
  c.restore()
  for(let side of [-1,1]) {
    c.save();c.translate(108,0);c.scale(side,1)
    for(let i=0;i<3;i++) {
      const x=70+i*8,y=50+i*4
      stroke(ink,x-2,y,x,y-4,x+3,y)
    }
    c.restore()
  }
  star(108,5,4,sienna)
  star(23,85,3,brown);star(193,85,3,brown)
}

function foreground({c,box,reeds,random,star},mode) {
  const boat=mode==='boat'
  for(let i=0;i<2;i++) {
    const x=i?163:45,side=i?1:-1
    for(let j=0;j<65;j++) box(j%4===0?blue:sea,x+side*random()*28-9,140+random()*12,random()*15)
    for(let j=0;j<5;j++) {
      const u=x+side*(j*5+1),v=141+random()*10
      reeds(u,v,(boat?30:18)+random()*29,side*(j%2?1:-1),j%2?ink:sea)
    }
    for(let j=0;j<16;j++) box(light,x+side*random()*28-5,144+random()*7,random()*7)
    star(x+side*21,88,2,sienna)
    star(x+side*30,77,1,sienna)
  }
  for(let i=0;i<40;i++) {
    const x=52+random()*107
    box([aqua,light,sand,'#8b6345'][i%4],x,144+random()*14,2+random()*7)
  }
}

function map({c,box,stroke,oval,text,shape,random,pin,star,reeds}) {
  // North at top. House marks and the bridges are measured against Dunlin.
  const x=v=>99+2.9*v,z=v=>85+3.2*v
  const paper='#f8eac9'
  for(let i=0;i<160;i++) {
    const x=10+random()*196,y=11+random()*161
    box('#8564422d',x,y,2+random()*3)
  }
  for (const side of [0,1]) {
    c.save()
    c.translate(108,90)
    c.rotate(side*PI)
    stroke('#8a5235bb',-104,-60,-104,-83,79,-83)
    stroke('#8a5235bb',96,-83,104,-83,104,60)
    star(-104,-83,2,sienna)
    stroke(sienna,-104,-72,-93,-83)
    stroke(sienna,-104,-65,-86,-83)
    c.restore()
  }
  const riverPath=[x(-4),z(-22),x(4),z(-22),x(4),z(15),x(16),z(17),x(24),z(25),x(-15),z(25),x(-12),z(19),x(-4),z(16)]
  shape(aqua,...riverPath)
  stroke(blue,...riverPath,riverPath[0],riverPath[1])
  for(let j=0;j<76;j++) box(j%2?blue:paper,90+random()*12,20+random()*143,random()*6)
  for(let j=0;j<64;j++) box(j%2?blue:paper,66+random()*73,145+random()*17,random()*8)
  function bridge(v) {
    const u=z(v)
    box(ink,83,u-4,33,9)
    box(sand,84,u-3,31,7)
    for(let j=0;j<8;j++)box('#986f41',85+j*4,u-3,1,7)
  }
  bridge(-10);bridge(5)
  for(let i=0;i<3;i++) {
    const tint=i===0?'#94714e9e':paper
    stroke(tint,17,54+i,81,54+i)
    stroke(tint,120,54+i,169,54+i,179,65+i,179,79+i)
    stroke(tint,55+i,49,55+i,122,61+i,126,76+i,126)
    stroke(tint,65+i,42,68+i,90)
    stroke(tint,121+i,120,121+i,42)
  }
  function building(dx,dz,w,h) {
    const left=round(x(dx)-w*.5),top=round(z(dz)-h*.5)
    box(ink,left,top,w+1,h+1)
    box(sienna,left+1,top+1,w-1,h-1)
    box(sand,left+1,top+1,w-1,Math.floor(h*.5))
    stroke(brown,left+1,top+1,left+3,top+h*.5,left+w-3,top+h*.5,left+w-1,top+1)
    box(light,left+2,top+1,w-4)
  }
  for(const [dx,dz,w,h] of [[-16,-3.5,26,15],[-17,-18,13,11],[-26,-16,13,11],[-26,-9,10,11],[-27,-3,12,13],
    [-26,4,13,12],[-25,13,13,12],[15,-10.5,16,12],[11,-17,10,9],[19,-17,10,9],[23,-16,9,8],
    [9,0,10,11],[28,0,12,12],[24,13,12,12]]) building(dx,dz,w,h)
  for(const [dx,dz] of [[-9,-17],[-20,6],[-18,5],[-18,2],[-8,-9],[17,10],[20,12],[20,-3],[25,-5],[20,1],[24,1],[22,-4],[-12,-18],[-20,-18]]) {
    const a=x(dx),b=z(dz)
    oval(sea,a,b,3,4);oval('#779266',a-1,b-1,2,3);box(ink,a,b+4,1,2)
  }
  for(let i=0;i<22;i++) box(red,83+i*4,102,3,2)
  stroke(red,82,102,79,104,79,110)
  pin(79,111);pin(168,103)
  function banner(label,x,y,w){
    box('#81502e51',x-w/2+1,y-9,w,14)
    box(paper,x-w/2,y-10,w,14)
    box('#805540',x-w/2,y-10,w)
    box('#805540',x-w/2,y+4,w)
    text(label,x,y,ink,'italic 10px Georgia')
  }
  banner('Fish steps',58,126,50)
  banner('Causeway',168,91,49)
  text('Dunlin',34,161,sea,'italic 14px Georgia')
  reeds(180,154,17,-1,sea)
  reeds(187,155,26,1,sea)
  stroke(blue,169,155,194,155)
  oval(ink,193,31,9,9,false)
  star(193,31,13,brown)
  shape(red,189,33,193,18,197,33)
  text('N',193,15,red,'bold 9px Georgia')
  for(let j=0;j<3;j++)stroke(brown,125+j,123,126+j,133,131+j,139)
}

function antler({c,box,stroke,shape,oval,text,copper,random}) {
  oval('#81572e50',95,85,68,68,false)
  oval('#81572e45',95,85,63,63,false)
  function fork(pts) {
    // Outer silhouette, ochre through bronze on the near edge.
    for(let j=0;j<pts.length-5;j+=3) {
      const [x,y,w,u,v,r]=pts.slice(j,j+6)
      const d=Math.hypot(u-x,v-y),a=(v-y)/d,b=(x-u)/d
      for(let k=0;k<3;k++) {
        const l=[-1,-.8,-.75][k],h=[1,.82,-.25][k]
        shape([ink,sienna,gold][k],x+l*a*w,y+l*b*w,u+l*a*r,v+l*b*r,u+h*a*r,v+h*b*r,x+h*a*w,y+h*b*w)
      }
      stroke(sand,x-.5*a*w,y-.5*b*w,u-.5*a*r,v-.5*b*r)
      for(let t=.05;t<.98;t+=.16) {
        const n=(1-t)*w+t*r,cx=(1-t)*x+t*u,cy=(1-t)*y+t*v
        stroke('#67291caa',cx+a*n*.7,cy+b*n*.7,cx+a*n*.4+random()*2,cy+b*n*.4+random()*2)
      }
    }
  }
  fork([36,133,9,52,92,7,48,56,6,38,42,4,39,13,0])
  fork([46,49,4,58,32,3,59,19,0])
  fork([47,85,5,25,71,4,15,51,0])
  fork([36,133,10,66,103,9,105,86,8,135,56,6,145,31,4,141,10,0])
  fork([68,102,7,80,72,6,78,48,5,89,22,0])
  fork([81,69,4,99,49,4,105,30,0])
  fork([126,65,5,151,55,4,161,39,0])
  fork([107,84,6,132,82,4,155,70,0])
  oval(ink,37,135,10,7)
  oval(sand,37,135,8,5)
  for(let j=0;j<20;j++)box(sienna,32+random()*10,132+random()*6)
  stroke(brown,89,86,94,101,94,114)
  copper(94,116,23)
  for(let i=0;i<2;i++) {
    c.save();c.translate(175+i*11,124);c.rotate(i?.2:-.2)
    oval('#895730',0,0,5,12)
    oval('#492f25',1,2,4,9)
    oval(brown,0,16,2,3)
    c.restore()
  }
  stroke('#84573699',68,141,74,134,80,138)
  text('i.',27,150)
  text('ii.',165,115)
  text('Field rubbings',112,168,sea,'italic 12px Georgia')
}

function chalk({c,stroke,shape,box,oval,text,random}) {
  const trace=[0,0,6,-4,15,1,25,-8,30,-7,37,1,44,-1,50,-6,55,1]
  oval('#70411f66',61,87,46,46,false)
  shape(ink,16,97,31,80,43,33,77,33,91,80,106,97,106,118,16,118)
  shape(sienna,20,97,34,80,45,35,73,35,87,80,102,97)
  shape(gold,25,96,37,81,46,36,53,36,50,78,47,96)
  stroke(light,41,76,47,41,50,38)
  oval(ink,61,32,17,7);oval(sand,61,32,14,5)
  for (let i=0;i<2;i++) {
    oval(ink,61,22-i*11,5,8,false)
    box(sienna,61,18-i*11,1,9)
  }
  oval(ink,61,108,47,20)
  oval(gold,61,108,45,18)
  oval(brown,61,108,43,16)
  oval('#322f39',60,110,41,14)
  box(brown,56,108,9,17)
  oval(ink,61,126,10,9);oval(sienna,61,125,7,7);oval(sand,57,121,3)
  box(ink,126,32,70,94)
  box('#9e7054',128,33,66,91)
  for(let i=0;i<56;i++) {
    const x=131+random()*59,y=32+random()*73
    stroke(i%2?'#422a3488':'#e5ab805e',x,y,x-1,y+6,x+2,y+17)
  }
  for(const x of [136,184]) {
    oval(ink,x,40,4);oval(sand,x-1,39,1)
  }
  box('#254354bd',127,84,68,41)
  for(let i=0;i<22;i++)box(aqua,127+random()*61,84+random()*36,6)
  for(const x of [32,132]) {
    c.save();c.translate(x,108)
    stroke('#7a9b91',...trace)
    c.translate(0,-1);stroke(light,...trace)
    c.restore()
  }
  text('Bell',60,151)
  text('Dock',160,151)
  stroke('#8b3a29cc',108,107,123,107,119,103)
  stroke(red,123,107,119,111)
}

function ticket({c,box,stroke,oval,text,star,random}) {
  c.save()
  c.translate(115,85)
  c.rotate(-.14)
  box('#68452d40',-74,-42,156,88)
  box('#b07649',-76,-45,153,86)
  box('#f1d795',-75,-44,151,84)
  for(let i=0;i<5;i++) {
    box('#a360397c',-69,-36+i,139)
    box('#a360397c',-69,29+i,139)
  }
  text('HALFPENNY',1,-21,brown,'bold 11px Georgia')
  text('Nº 24',38,14,ink,'italic 23px Georgia')
  for (let i=0;i<6;i++) box('#91521a7f',-66,-14+i*7,60+random()*5)
  box(sienna,4,-14,1,40)
  c.restore()
  for (const side of [-1,1]) {
    c.save()
    c.translate(71+side*5,107-side*3)
    c.rotate(.14)
    c.beginPath()
    c.moveTo(0,-42);c.lineTo(side*50,-42);c.lineTo(side*50,42);c.lineTo(0,42)
    c.lineTo(0,4);c.lineTo(10,8);c.lineTo(10,-8);c.lineTo(0,-4);c.closePath();c.clip()
    for(const [r,color] of [[41,ink],[39,sienna],[37,sand],[35,gold],[32,brown],[30,'#c7843d']])oval(color,0,0,r)
    for(let i=0;i<30;i++) box(light,34*cos(i*PI/15),34*sin(i*PI/15),1,2)
    oval(sand,0,0,24,24,false)
    text('24',0,8,brown,'bold 25px Georgia')
    text('24',-1,7,light,'bold 25px Georgia')
    star(0,-16,3,brown);star(0,14,3,brown)
    c.restore()
  }
  text('A return fare',109,166,sea,'italic 12px Georgia')
}

function palm({c,box,stroke,shape,oval,text,random}) {
  // Nera drew this in the margins. The antlers are still in velvet.
  c.save()
  c.translate(108,92)
  c.rotate(-.068)
  box('#835a3a42',-93,-69,193,143)
  shape('#f1d69f',-97,-72,94,-72,94,66,67,63,62,66,-90,67,-97,59)
  stroke('#75391962',-96,-72,94,-72,94,66,66,63,63,66,-89,66)
  for(let i=0;i<15;i++)box('#84664621',-94,-64+i*9,183)
  for(let i=0;i<3;i++)box('#84664621',-57+i*42,-72,1,137)
  for(let i=0;i<34;i++)box('#a37b5361',-88+random()*40,-69+random()*112,2+random()*6)
  // A small boy, a storm cap and rolled-up sleeves.
  shape('#d29855',-64,6,-57,-1,-47,-3,-40,2,-36,23,-57,26,-67,20)
  shape('#4c4b5a',-61,-3,-63,-20,-54,-27,-45,-25,-38,-15,-41,-3,-46,0)
  oval('#e9ae75',-50,-14,12,13)
  stroke(ink,-61,-3,-67,3,-69,19,-55,22,-35,23,-39,5,-45,0,-40,-2,-38,-9,-35,-12,-38,-15,-41,-20)
  shape(sienna,-61,-9,-49,-19,-44,-20,-48,-17,-45,-20,-40,-18,-43,-23,-60,-20)
  stroke(ink,-42,-12,-39,-12)
  box(brown,-42,-6,3)
  oval(ink,-62,-31,4);oval('#4e5e74',-53,-22,15,11)
  shape('#3b4456',-68,-21,-39,-26,-34,-21,-64,-15)
  stroke(ink,-68,-21,-39,-26,-34,-21,-64,-15,-68,-21)
  for(let i=0;i<7;i++)stroke('#e1b375',-64+i*4,-21-i*.6,-62+i*4,-18-i*.6)
  shape('#534350',-62,22,-39,23,-37,43,-44,46,-50,31,-57,44,-65,42)
  shape(brown,-66,40,-55,41,-55,48,-49,50,-49,53,-66,53)
  shape(brown,-46,40,-36,41,-34,47,-28,48,-28,51,-45,51)
  shape(sand,-56,10,-52,2,-28,9,-19,4,-17,10,-27,17)
  stroke(ink,-53,1,-28,9,-17,4,-15,11,-27,18,-55,11)
  stroke(brown,-29,8,-25,17,-23,14,-27,8)
  shape('#e9ae75',-20,5,-14,3,-9,4,2,2,2,6,-15,10)
  stroke(ink,-19,5,-10,4,1,2,2,5,-15,10)
  box(light,-10,2,7,2)
  // Spotted fawn and its low, questioning nose.
  const body=[-4,1,6,-17,15,-21,34,-15,61,-16,70,-9,80,-14,76,-5,70,-3,68,10,75,25,74,45,68,45,68,26,55,18,48,8,39,10,27,7,25,23,18,45,12,45,17,24,17,5,10,-9,2,3]
  shape('#f2e1b6',...body);stroke(ink,...body,-4,1)
  stroke(brown,26,8,31,25,28,44,33,44,37,23,34,9)
  stroke(ink,52,14,51,26,57,43,61,43,58,24,61,20)
  shape('#c39566',20,-17,39,-12,63,-14,69,-7,63,1,46,-3,31,0)
  stroke(ink,-3,2,3,-13,5,-22,12,-29,8,-19,17,-20,28,-23,21,-16,13,-15,8,-6,2,3)
  stroke(brown,11,-20,8,-36,4,-39,3,-47)
  stroke(brown,10,-31,13,-39,12,-46)
  stroke(sienna,13,-21,17,-35,26,-42,25,-49)
  stroke(sienna,17,-34,17,-42,20,-49)
  box(ink,-4,0,5,3);box(ink,4,-10,3,2)
  for(let i=0;i<17;i++)box(light,26+random()*36,-11+random()*9,2)
  for(let i=0;i<38;i++)box('#89613f9a',-81+random()*153,47+random()*6,random()*12)
  text('Tavi',-52,-46,red,'italic 13px Georgia')
  stroke(red,-45,-45,-35,-40,-34,-35)
  text('N.',75,60,brown,'italic 13px Georgia')
  c.restore()
}

// The sea watch uses flat blocks of ink on a one-pixel grid. Intersecting
// whole rows with the edges keeps the paper visible between loose stitches.
function prints(g) {
  const {box,stroke,star}=g
  function cut(tone,...vertices){
    const y=vertices.filter((v,i)=>i%2)
    const end=round(Math.max(...y))
    for(let j=round(Math.min(...y));j<end;j++){
      const at=j+.5,edges=[]
      for(let i=0,p=vertices.length-2;i<vertices.length;p=i,i+=2){
        const a=vertices[i+1],b=vertices[p+1]
        if((a>at)!==(b>at))
          edges.push(round(vertices[i]+(at-a)*(vertices[p]-vertices[i])/(b-a)))
      }
      edges.sort((a,b)=>a-b)
      for(let k=0;k<edges.length;k+=2)box(tone,edges[k],j,edges[k+1]-edges[k])
    }
  }
  function disc(tone,x,y,w,h=w){
    for(let j=-h;j<=h;j++){
      const dx=round(w*Math.sqrt(1-j*j/(h*h)))
      box(tone,x-dx,y+j,2*dx+1)
    }
  }
  function glint(x,y,r,color){
    for(let i=-r;i<=r;i++){
      const w=round(.7*r*(1-Math.abs(i/r))**4)
      box(color,x-w,y+i,2*w+1)
    }
    star(x,y,Math.max(1,Math.floor(r/2)),light)
  }
  function littleRay(x,y,n,tilt=0,pale=false) {
    const dot=(u,v)=>[round(x+n*(u-v*tilt)),round(y+n*(v+u*tilt))]
    function part(color,...pairs) {
      const points=[]
      for(let i=0;i<pairs.length;i+=2)points.push(...dot(pairs[i],pairs[i+1]))
      cut(color,...points)
    }
    const line=pale?'#20536a':'#162e4c',wing=pale?'#fff1b9':'#328c94'
    stroke(line,...dot(4,0),...dot(16,0),...dot(22,-2),...dot(26,-6))
    part(line,-11,-5,-5,-4,3,-7,13,-6,8,-4,6,0,8,4,13,6,3,7,-5,4,-11,5,-8,2,-8,-2)
    part(line,-6,-3,4,-13,12,-17,6,-9,6,-3)
    part(line,-6,3,5,14,12,17,6,9,6,3)
    part(wing,-8,0,-6,-3,8,-14,4,-7,4,-3,9,-5,5,0,3,7,7,13,-6,3)
    part(pale?'#f8b850':'#7addbd',-7,0,1,-7,3,-4,1,0,4,9)
    for(const dy of [-1,1]){
      stroke(pale?'#e69a58':'#d64539',...dot(-3,dy*4),...dot(1,dy*6),...dot(4,dy*10))
      const [a,b]=dot(-6,dy)
      box(light,a,b)
    }
  }
  return {...g,cut,disc,glint,littleRay}
}

function headland({box,stroke,disc,cut,random,glint,littleRay},mode){
  const night=mode==='wind-shadow'||mode==='school',dusk=mode==='swoop'
  const seaLine=115
  disc('#ad754e',108,88,84)
  disc('#ffefc6',108,88,83)
  // Paint the circular sky as horizontal strokes. Keep a two-pixel rim.
  const skyColors=night?['#182543','#24405c','#385675','#497885','#739f97','#e5ba7b']:
    dusk?['#5a536e','#93728a','#be8183','#e99b72','#f8bf82','#ffdc8b']:
    ['#367584','#4a9199','#75aba7','#abc8b9','#ebd39e','#ffe4a3']
  const dark=night?'#163449':dusk?'#4c4055':'#21495b'
  const seaInk=night?'#225063':dusk?'#706075':'#367888'
  for(let i=-81;i<=81;i++){
    const dx=round(Math.sqrt(81**2-i*i))
    const band=Math.floor((i+81)/19)
    box(i+88<seaLine?skyColors[band]:seaInk,108-dx,i+88,dx*2+1)
  }
  const sun=night?97:134,level=night?60:70
  disc('#ffd489',sun,level,night?32:28)
  disc('#fff2c3',sun,level,night?30:26)
  for(let i=0;i<135;i++){
    const y=round(12+random()*99),width=round((random()+.15)*(y/5))
    const w=Math.sqrt(79**2-(y-88)**2)-width
    const x=round(108+(random()-.5)*2*w)
    if(night&&y<64&&Math.abs(x-sun)>31){
      if(i%9===0)glint(x,y,2,sand)
      else box(light,x,y)
    }else if(y>level-8 || !night)box(i%2?'#fee29b88':'#f6edc250',x,y,width)
  }
  for(let i=0;i<195;i++){
    const y=round(seaLine+random()*52),w=Math.sqrt(80**2-(y-88)**2)
    const x=round(108+(random()-.5)*2*w)
    const reflects=Math.abs(x-sun)<6+random()*16
    box(reflects?(i%2?sand:light):(i%3===0?aqua:dark),x,y,Math.min(1+round(random()*9),108+round(w)-x))
  }
  // Stacks and the folded paper sails of the wind road.
  for(const [x,y,w] of [[146,88,8],[125,98,12],[78,103,7],[91,107,9],[65,105,9]]){
    cut(night?'#3d586a':'#7b8283',x-w,115,x-w+3,y+4,x-2,y,x+w-3,y+3,x+w,115)
    cut(night?'#2c4b5e':'#68707b',x-1,y+2,x+w-3,y+3,x+w,115,x,115)
    box(light,x-3,y+2,1,8)
  }
  function mill(x,y,n,phase){
    const toe=117-y
    cut(dark,x-18,120,x-12,114,x+12,114,x+18,119,x+15,121,x-18,121)
    box('#7c8261',x-13,114,26,2)
    cut(dark,x-7,114,x-3,y,x-6,y,x,y-8,x+6,y,x+3,y,x+7,114)
    cut(night?'#515572':'#b27857',x-4,114,x-2,y,x+2,y,x+2,114)
    box(light,x-2,y+round(toe*.55),2,3)
    for(let i=0;i<4;i++){
      const a=i*PI/2+phase
      const p=(u,v)=>[x+round(cos(a)*u-sin(a)*v),y+round(sin(a)*u+cos(a)*v)]
      stroke(dark,...p(0,0),...p(n,0))
      cut(dark,...p(6,0),...p(n,0),...p(n,-5),...p(7,-3))
      stroke(night?sand:light,...p(8,-2),...p(n-2,-3))
    }
    disc(gold,x,y,2)
    box(ink,x,y)
    for(let j=0;j<7;j++)box(night?dark:blue,x-10+j*3,120,1,4+random()*6)
    box(dark,x-11,117,28)
  }
  mill(43,105,12,.6)
  mill(168,101,12,-.52)
  for(let side of [-1,1]){
    const x=108+side*84
    glint(x,88,5,brown)
    for(let j=0;j<3;j++)stroke(dark,x-6*side-j*9,50+j*4,x-9*side-j*9,47+j*4,x-13*side-j*9,50+j*4)
  }
  if(mode==='swoop'){
    for(let i=0;i<=48;i++){
      const u=i/48
      const x=169-118*u,y=35+85*sin(PI*u)
      box(light,x,y,2)
      if(i%9===0)glint(x,y,3,light)
    }
  }
  if(mode==='school'){
    for(const [x,y,n,a] of [[76,44,1.37,-.18],[101,69,1.05,.15],[139,80,.87,.32],[127,103,.69,.58],[102,119,.56,.7]])
      littleRay(x,y,n,a,true)
  }
}

function moorings({box,stroke,random,glint,disc},mode){
  const school=mode==='school'
  for(let i=0;i<28;i++)box('#265367',28+random()*33,140+random()*9,1+random()*16)
  for(const [x,y] of [[21,105],[185,123],[194,114]]){
    box('#342d3d',x,y,8,150-y)
    box('#965441',x+1,y+1,3,147-y)
    box('#e29b5e',x+1,y+2,1,144-y)
    box(ink,x-1,y,10,3)
    box(sand,x,y,7)
    for(let k=0;k<3;k++)stroke(k===1?sand:brown,x-1,y+6+k*2,x+8,y+8+k*2)
  }
  const rope=school?[[25,115,49,130,74,136,95,132],[112,136,157,138,188,131]]:[[25,115,47,133,77,145,125,149,161,142,188,131]]
  for(const points of rope){
    for(let j=0;j<3;j++)stroke([ink,sienna,red][j],...points.map((v,i)=>v+(i%2?j:0)))
    for(let i=0;i<points.length;i+=2){
      const x=points[i],y=points[i+1]+1
      disc(ink,x,y,3)
      disc(i%4===0?'#3ca099':'#da593f',x,y,2)
      box(light,x-1,y-1,2)
      if(i===4)glint(x-1,y-1,3,light)
    }
  }
  if(school){
    stroke(red,95,133,101,129,102,126)
    stroke(red,112,136,106,136,105,133)
    glint(104,129,5,gold)
  }
}

function watch(g) {
  const {box,stroke,random,pin,text,glint,cut}=prints(g)
  // x = 104+3x, y = 84+3z. Mark the same two stairs, the return skiff
  // and the path behind the loft that opens onto the observation deck.
  box('#b4c5a9',10,24,196,135)
  for(let j=0;j<550;j++){
    const x=10+random()*188,y=24+random()*135
    box(j%3?'#59807870':'#fff5bd90',x,y,2+random()*6)
  }
  for(let i=0;i<2;i++){
    box(i?sea:sienna,8+i,21+i,200-i*2)
    box(i?sea:sienna,8+i,161-i,200-i*2)
    box(i?sea:sienna,8+i,21+i,1,140-i*2)
    box(i?sea:sienna,207-i,21+i,1,140-i*2)
  }
  for(const x of [8,207])for(const y of [21,161])glint(x,y,4,sienna)
  for(const [x0,x1,z0,z1] of [
    [-31,31,5,13],[-15,-13,-13,6],[-28,-12,-6,-3],[-13,9,-5,-3],[-2,2,-8,6],
    [14,32,-7,-1],[18,29,-19,-5],[-12,-10,12,22],[-1,1,12,22],[12,14,12,22],[-10,12,21,22]
  ]){
    const x=104+3*x0,y=84+3*z0,w=3*(x1-x0),h=3*(z1-z0)
    box(sea,x-1,y-1,w+2,h+2)
    box('#edd39b',x,y,w,h)
    for(let j=3;j<w;j+=3)box('#af754733',x+j,y,1,h)
  }
  for(const x of [155,182]){
    box(brown,x,81,13,20)
    for(let i=0;i<7;i++)box(sand,x+1,82+i*3,11,2)
  }
  function roof(x,y,w,h,tone){
    box(ink,x,y,w,h)
    box(tone,x+1,y+1,w-2,h-2)
    box(sand,x+1,y+1,w-2,3)
    stroke(ink,x,y,x+3,y+4,x+w-4,y+4,x+w-1,y)
    box(light,x+4,y+3,w-8)
  }
  for(const x of [17,76,115])roof(x,86,19,13,brown)
  for(const x of [76,115])roof(x,132,19,13,brown)
  for(const x of [139,187])roof(x,51,16,14,sea)
  roof(163,46,20,10,blue)
  cut(ink,40,53,44,45,49,45,53,53,48,62,45,62)
  box(sienna,44,48,6,8);box(light,45,48,2,5)
  for(let j=0;j<28;j++)box(red,22+5*j,109,3,2)
  for(let j=0;j<14;j++)box(red,161,44+j*5,2,3)
  stroke(red,156,109,161,109,161,106)
  stroke(red,161,41,161,36,173,36)
  pin(20,109)
  pin(173,36)
  box('#f6e7c9',20,63,33,13)
  text('Skiff',36,73)
  box('#f6e7c9',29,114,41,13)
  text('Dunlin',49,124)
  box('#f6e7c9',113,29,40,13)
  text('Watch',133,39)
  stroke(ink,153,36,158,36)
  box('#f6e7c9',142,116,56,13)
  text('East stair',170,126)
  text('Latch',108,15,sea,'italic 14px Georgia')
  text('N',29,39,red,'bold 10px Georgia')
  cut(red,29,41,24,56,29,52,34,56)
  text('The salt road',108,174,brown,'italic 11px Georgia')
}

function wing(g){
  const {box,stroke,cut,disc,glint,text,random}=prints(g)
  const navy='#122842',jade='#63c5ae',peacock='#0e676d',cream='#ffefbd'
  // A detached wing study. Three broad ribs carry the eyespot,
  // the red crescent and the trailing white diamonds.
  disc('#b0814d',92,81,70)
  disc('#efd69d',92,81,69)
  disc('#d4a667',92,81,63)
  disc('#ecd29c',92,81,62)
  const edge=[16,124,48,99,85,47,129,18,170,8,139,41,127,81,123,122,99,147,40,136,16,124]
  cut(navy,...edge)
  cut(peacock,25,123,49,103,90,49,131,21,161,11,136,41,123,80,120,120,97,143,41,133)
  cut(jade,27,124,81,70,89,61,110,38,144,21,133,39,113,51,94,88,101,139,69,136)
  cut(blue,32,126,57,106,73,96,96,135,51,132)
  for(let i=0;i<10;i++){
    const y=126-i*10,x=37+i*12
    stroke('#347e7b',x,y,Math.min(118,x+19),y-7)
  }
  stroke(cream,35,118,52,102,91,49,131,22,157,13)
  for(let i=0;i<14;i++){
    const x=68+random()*24,y=112+random()*17
    stroke(peacock,x,y,x+3,y+3)
  }
  disc(navy,94,83,26)
  disc('#306a82',94,83,23)
  disc('#173357',94,83,20)
  disc(navy,94,83,14)
  const flare=[85,49,99,46,112,50,123,61,128,79,125,95,108,111,118,93,118,75,112,63,101,55]
  cut('#cb3d38',...flare)
  stroke('#ff975b',85,49,99,46,112,50,122,61,127,79,124,94)
  cut(gold,94,61,98,77,110,83,98,88,94,105,90,88,76,83,90,77)
  glint(94,83,13,cream)
  for(const [x,y,n] of [[83,108,4],[71,116,3],[59,120,2],[48,122,1],[110,45,3],[125,36,2]])
    glint(x,y,n,cream)
  stroke(brown,129,80,170,65,170,55)
  text('i.',172,49,red,'italic 13px Georgia')
  for(const [r,t] of [[34,brown],[33,light],[30,navy],[28,blue],[24,peacock]])disc(t,161,119,r)
  cut(navy,134,121,144,109,160,103,175,107,187,124,173,133,155,134,143,129)
  cut(cream,140,117,153,109,170,110,181,124,160,130,149,128)
  disc(brown,160,119,11);disc(gold,160,119,9)
  disc(ink,161,118,5,8)
  box(cream,155,112,4,3)
  box(cream,154,116)
  stroke(jade,141,129,152,136,172,134,183,125)
  text('ii.',190,86,red,'italic 13px Georgia')
  text('i.  Wing',58,164,sea,'italic 12px Georgia')
  text('ii.  Eye',161,164,sea,'italic 12px Georgia')
}

function floats(g){
  const {box,stroke,disc,glint,text,random}=prints(g)
  for(let j=0;j<13;j++){
    const x=11+j*16
    for(const d of [-1,1]){
      if(j===7&&d===-1 || j===8&&d===1)continue
      let last=null
      for(let y=22;y<137;y+=12){
        const xx=x+d*((y-22)/1.5)
        if(xx<9||xx>207||y>100&&Math.abs(xx-108)<(y-100)*2.2)break
        const yy=y+round(10*sin(PI*(xx-9)/198))
        if(last)stroke('#91542c8c',...last,xx,yy)
        if(d===1)box(brown,xx-1,yy-1,3,2)
        last=[xx,yy]
      }
    }
  }
  for(let y=-3;y<4;y++)stroke([ink,brown,red,sienna,gold,red,ink][y+3],6,20+y,53,29+y,104,32+y,163,27+y,210,17+y)
  for(let i=0;i<42;i++){
    const x=8+i*5,y=round(19+13*sin(PI*(x-4)/209))
    stroke(brown,x-1,y+1,x+1,y-2)
  }
  function globe(x,y,palette){
    const [deep,mid,bright,shine]=palette
    for(let k=0;k<6;k++)stroke(k<2?brown:k===3?light:gold,x+k-3,29,x+k-3,y-22)
    for(let j=0;j<3;j++){
      box(ink,x-7,y-32+j*3,15,3)
      box(sand,x-6,y-32+j*3,13,2)
    }
    disc(ink,x,y,29)
    disc(deep,x,y,27)
    disc(mid,x-2,y-3,23)
    disc(bright,x-4,y-7,19)
    disc(mid,x+5,y-1,16)
    disc(shine,x-9,y-14,7,5)
    for(let i=0;i<39;i++){
      const a=random()*PI*2,r=random()*23
      box(i%3?bright:shine,x+cos(a)*r,y+sin(a)*r)
    }
    stroke(shine,x+20,y-8,x+23,y+3,x+19,y+11)
    for(const sign of [-1,1])for(let i=0;i<3;i++){
      const p=(n,h)=>[x+sign*(n+i),y+h]
      stroke([ink,sand,brown][i],...p(0,-27),...p(12,-13),...p(20,0),...p(12,14),...p(0,27))
    }
    for(let i=0;i<3;i++)stroke([ink,gold,brown][i],x-27,y-3+i,x-21,y+i,x,y+4+i,x+21,y+i,x+27,y-3+i)
    for(let k=-1;k<=1;k++){
      disc(brown,x+k*20,y+(k?2:5),3)
      box(sand,x+k*20-2,y+(k?0:3),3,2)
    }
    glint(x-10,y-14,5,light)
    box(shine,x-5,y-16,2,2)
  }
  globe(43,68,['#782737','#b64435','#ee7852','#ffe3ac'])
  globe(174,67,['#1f254c','#2c4d8a','#5996ca','#c0fafa'])
  globe(108,97,['#15404c','#187779','#45cdb0','#bdffe0'])
  stroke(red,107,125,97,134,76,139,75,145,86,149,103,143)
  stroke(red,135,136,125,134,118,139,117,143,107,149)
  stroke(brown,103,143,106,141,108,144)
  text('The slipping thread',108,168,sea,'italic 13px Georgia')
}

function wake(g) {
  const {box,stroke,cut,disc,glint,text,random}=prints(g)
  for(const [x,y,r] of [[147,102,55],[74,80,47],[103,87,61]]){
    disc('#916132',x,y,r)
    disc('#fbe8b5',x,y,r-1)
    disc('#6cafa6',x,y,r-4)
  }
  disc('#6cafa6',106,90,51)
  disc('#6cafa6',129,100,48)
  for(let j=0;j<115;j++){
    const x=50+random()*120,y=62+random()*60
    box(j%3?blue:sky,x,y,3+random()*12)
  }
  function ring(x,y,r,col){
    for(let j=0;j<r*5;j++){
      const a=2*PI*j/(r*5)
      box(col,x+cos(a)*r,y+.45*sin(a)*r)
    }
  }
  for(const r of [9,15,24,39,62])ring(81,92,r,light)
  for(const r of [14,26,42,55])ring(157,125,r,blue)
  cut(ink,9,64,31,70,84,68,116,58,110,74,96,84,30,85,17,78)
  cut(red,13,68,37,74,84,72,111,62,105,74,95,81,31,82,18,77)
  stroke(light,20,74,55,79,90,76,107,70)
  box(ink,63,7,3,61)
  stroke(brown,63,10,20,67)
  stroke(ink,65,9,107,61)
  cut(ink,61,8,59,62,15,63,40,42)
  cut(light,58,17,56,59,21,60,44,41)
  cut(sienna,69,21,98,56,73,61)
  stroke(sand,66,13,79,11,91,16,87,21,68,19)
  cut(red,64,6,79,5,91,11,74,12,65,14)
  for(let i=0;i<3;i++)box(sand,36+i*8,65,5,5)
  stroke(ink,58,64,83,92)
  stroke(brown,65,69,83,93)
  glint(82,94,5,light)
  box(ink,138,86,38,44)
  box('#7c463a',140,88,34,41)
  for(let j=0;j<9;j++)box(j%2?sienna:brown,143+j*3,89,2,30+random()*10)
  disc(ink,157,84,19,10);disc(sand,157,84,17,8)
  for(const x of [146,153,167]){
    box(ink,x-2,76,4,9)
    disc(brown,x,75,4,3)
    box(gold,x-2,73,4,2)
    box(light,x-1,73)
  }
  for(let i=0;i<3;i++)stroke(i%2?sand:ink,137,94+i*3,149,97+i*3,162,97+i*3,175,94+i*3)
  ring(158,130,25,light)
  text('Thimble',156,29,sea,'italic 14px Georgia')
  text('i.  ii.       iii.',174,41,ink,'italic 11px Georgia')
  text('iv.',70,157,red,'italic 16px Georgia')
  stroke(red,80,152,93,137,103,134)
  glint(107,131,4,light)
}

function stitch(g) {
  const {box,stroke,random,glint}=prints(g)
  const cream='#f9e7ba',linen='#edd298',flax='#d3ae73'
  // Two strips of cloth, matching embroidered rays and indigo flowers.
  for(const [x,y,w,h] of [[15,13,183,88],[41,108,139,50]]){
    box('#ac734c66',x+2,y+4,w,h)
    box(flax,x-1,y-1,w+2,h+2)
    box(linen,x,y,w,h)
    for(let i=0;i<h;i+=3)box(cream,x,y+i,w)
    for(let i=0;i<w;i+=3)box('#fff8d888',x+i,y,1,h)
    for(let i=0;i<w;i+=4)for(const sign of [0,1]){
      const a=x+i,b=y+h*sign
      box(i%3?cream:flax,a,b-(1-sign)*random()*4,2,1+random()*5)
      box(red,a+1,b+(sign?-5:4),2)
    }
    for(let i=0;i<h;i+=4){
      box(brown,x+4,y+i,1,2)
      box(brown,x+w-5,y+i,1,2)
    }
  }
  function seam(color,x,y,n){
    if(n<4){
      box(color,x,y,n,n)
      box(cream,x,y)
      return
    }
    stroke(color,x,y,x+n-2,y+n-2)
    stroke(color,x,y+n-2,x+n-2,y)
    box(color,x+1,y,1,3)
    box('#fffacd66',x+1,y)
  }
  const skyBlue='#386585',night='#183e58',mint='#3f9f98'
  const motif=[
    '.................bbb........',
    '..............bbbgb.........',
    '............bbgggb..........',
    '..........bbgggbb...........',
    '..b.....bbgrrgbb............',
    '...bb.bbgrrrrbb.............',
    '...bgggbboobgb..............',
    '....bgggbbbggb.............b',
    '....borggggggbb..........bb.',
    '....bgggggggbbbbbbbbbbbbb...',
    '....borggggggbb.............',
    '....bgggbbbggb..............',
    '...bgggbboobgb..............',
    '...bb.bbgrrrrbb.............',
    '..b.....bbgrrgbb............',
    '..........bbgggbb...........',
    '............bbgggb..........',
    '..............bbbgb.........',
    '.................bbb........'
  ]
  for(const [n,x,y] of [[4,41,19],[2,81,114]])motif.forEach((row,i)=>{
    for(let j=0;j<row.length;j++)if(row[j]!=='.')seam(({b:night,r:red,o:sienna,g:mint})[row[j]],x+j*n,y+i*n,n)
  })
  for(const [x,y] of [[33,35],[173,36],[177,81],[36,78],[59,132],[161,130]]){
    for(let j=0;j<8;j++){
      const a=PI*j/4
      seam(j%2?skyBlue:sea,x+round(5*cos(a)),y+round(5*sin(a)),4)
    }
    seam(gold,x,y,4)
  }
  stroke(red,160,151,175,160,196,164,199,156,195,153,175,160,162,171,132,170)
  stroke(ink,132,170,88,162)
  glint(89,162,3,light)
}

// The Dry Bell. Sun shutters, chalk bands and links recur in the keeper's
// mechanical sketches, pool studies and the worn watch bill.
const deep='#192839',teal='#155865',jade='#2d908a',foam='#84c9af',brass='#bd7539'
function shutters(g,x,y,r,n,open){
  const {disc,cut,stroke,box,glint}=g
  for(const [color,width] of [[ink,r+3],[brass,r+2],[gold,r],[deep,r-2],[teal,r-4]])
    disc(color,x,y,width)
  if(open){
    disc('#ffbb54',x,y,r-6)
    disc('#ffdc72',x,y,r-9)
    disc('#fff9c5',x,y,r-10)
  }
  for(let i=0;i<n;i++){
    const a=PI*2*i/n,b=a+PI*2/n
    const p=(d,t=a)=>[x+round(d*cos(t)),y+round(d*sin(t))]
    const point=p(r*(open?.7:.17),b+.12)
    cut(ink,...p(r-2),...p(r-2,b),...point,...p(r*.7,a+.14))
    cut(i%2?sienna:brass,...p(r-4),...p(r-4,b),...point,...p(r*.7,a+.15))
    stroke(gold,...p(r-3),...p(r*.7,a+.12),...point)
    stroke(sand,...p(r-1),...p(r-1,b))
    box(light,...p(r+1),2,2)
  }
  if(!open){
    disc(ink,x,y,6);disc(gold,x,y,5);disc(red,x,y,3)
    glint(x,y,3,light)
  }
}

function chain(g,x,y,s,n){
  const {box,disc}=g
  for(let j=0;j<n;j++){
    const xx=x+round(j*s),yy=y+j*9
    if(j%2){
      box(deep,xx-2,yy-7,5,15)
      box(brass,xx-1,yy-5,2,11);box(sand,xx-1,yy-4,1,7)
    }else{
      disc(deep,xx,yy,5,7);disc(brass,xx,yy,4,6)
      disc(deep,xx,yy,2,4)
      box(sand,xx-4,yy-2,1,5);box(light,xx-3,yy-4,1,2)
      box(teal,xx+2,yy+4,2,2)
    }
  }
}
function pool(g){
  const {box,stroke,disc,cut,random,glint}=g
  // The fish turns towards the empty shaft, seen from below. Reflections
  // break at the lip and a few bars of copper light reach the pool bed.
  disc(deep,108,90,87);disc(gold,108,90,85);disc(teal,108,90,83)
  for(let i=-80;i<=80;i++){
    const w=round(Math.sqrt(80**2-i*i))
    const band=Math.floor((80+i)/20)
    box([foam,jade,'#217d7b','#166775',teal,'#174457','#1b3552','#1c2846',deep][band],108-w,90+i,w*2+1)
  }
  for(let i=0;i<120;i++){
    const h=round(random()*28),w=round(Math.sqrt(80**2-(h-80)**2))
    box(i%3?foam:light,108+(random()-.5)*w*1.7,h+11,2+random()*12)
  }
  for(const [x,w,drift] of [[91,3,-42],[99,11,-33],[111,6,-20],[118,3,-8],[136,2,10]])
    cut('#ffc87766',x,25,x+w,25,x+w+drift,148,x+drift-9,148)
  chain(g,162,29,.45,13)
  chain(g,54,27,-1,10)
  for(const [x,y,r] of [[74,47,4],[69,57,1],[46,74,2],[38,68,1],[82,66,2],
                         [134,32,2],[139,48,4],[158,99,3],[169,105,1],[124,57,2]]){
    disc(jade,x,y,r)
    if(r>1)disc(teal,x,y,r-1)
    stroke(light,x-r,y-1,x-1,y-r)
    box(foam,x+1,y+r)
  }
  for(const [x,y] of [[89,20],[99,26],[55,41],[162,50]])glint(x,y,4,light)
}
function vault(g,mode) {
  if(mode==='upstream')return pool(g)
  const {box,stroke,disc,cut,glint,random}=g
  const dusk=mode==='silt-shadow'
  for(const [r,color]of [[87,ink],[85,gold],[83,deep],[79,teal],[77,sand],[75,deep]]){
    disc(color,108,92,r)
    box(color,108-r,92,r*2+1,67)
  }
  for(let j=0;j<=20;j++){
    const a=PI*j/20
    const p=r=>[108+round(r*cos(a)),92-round(r*sin(a))]
    stroke(ink,...p(76),...p(86))
    box(j%2?light:sand,...p(82),2,2)
  }
  const bands=dusk?['#794352','#ae603f','#e49251','#f6bc62','#fce491','#ffd277','#b76042']:
    [deep,'#193b4b','#184b58',teal,'#166e73','#378682','#225959']
  for(let i=-73;i<=62;i++){
    const w=i<0?round(Math.sqrt(73*73-i*i)):73
    box(bands[Math.floor((i+73)/20)],108-w,92+i,2*w+1)
  }
  shutters(g,108,60,34,12,dusk)
  for(const [x,w] of [[90,8],[98,19],[120,3],[125,4]])
    cut('#ffd89033',x,59,x+w,59,x+w-27,144,x-41,144)
  for(let j=0;j<122;j++){
    const x=round(43+random()*128),y=round(26+random()*115)
    if((x-108)**2+(y-92)**2>67**2)continue
    box(j%4?light:'#fff6d064',x,y)
  }
  for(const sign of [-1,1]){
    const x=sign<0?18:177
    box(deep,x,89,22,67);box(blue,x+3,91,16,61)
    box(ink,x+6,91,11,61);box(sienna,x+8,91,9,61)
    box(gold,x+14,91,2,61)
    for(const y of [85,91,136,143]){
      box(ink,x-3,y,28,6);box(brass,x-2,y+1,26,3);box(sand,x,y+1,22)
    }
    chain(g,108+sign*57,53,0,11)
    glint(x+10,89,4,sand)
  }
  box(deep,14,148,188,15)
  for(let i=0;i<225;i++){
    const x=round(14+random()*179),y=round(149+random()*12)
    box(i%3?teal:jade,x,y,1+random()*8)
  }
}
function eddies(g){
  const {box,glint,random}=g
  for(let i=0;i<145;i++){
    const x=round(3+random()*196),y=round(151+random()*15)
    box([deep,sea,jade,foam,light][i%5],x,y,1+random()*14)
  }
  for(const [x,y]of [[24,141],[52,157],[100,164],[145,151],[179,159],[191,137]])glint(x,y,4,light)
}

function cistern(base){
  const g=prints(base),{box,stroke,text,pin,disc,cut,random}=g
  box(ink,9,6,198,165);box(teal,10,7,196,163)
  for(let i=0;i<900;i++)box(i%3?'#297580':'#143d50',12+random()*185,8+random()*160,1+random()*8)
  // The east and west stations sit at the height of the nave. The short
  // dotted rectangle is the chain itself.
  for(const [x,y,w,h]of [[90,12,36,24],[101,35,14,13],[86,47,44,26],[102,75,12,23],
                          [88,99,40,24],[42,107,46,10],[128,107,46,10],
                          [27,97,27,29],[162,97,27,29],[101,123,14,13],[96,136,24,22]]){
    box(ink,x-1,y-1,w+2,h+2);box(sand,x,y,w,h);box('#f5d99d',x+1,y+1,w-2,h-2)
    for(let j=1;j<h-1;j+=3)box('#bc855944',x+1,y+j,w-2)
  }
  for(let i=0;i<5;i++)box(brown,101,35+i*2,14)
  for(let i=0;i<5;i++)box(blue,102,77+i*4,12,2)
  for(const [x,y]of [[108,148],[40,108],[175,108],[94,58],[122,58]])pin(x,y)
  disc(ink,108,23,10);disc(brass,108,23,8)
  for(let i=0;i<8;i++)stroke(light,108,23,108+8*cos(i*PI/4),23+8*sin(i*PI/4))
  disc(light,108,23,3)
  text('Sun wheel',48,28,light,'italic 13px Georgia')
  text('Casting',160,62,light,'italic 13px Georgia')
  text('Intake',39,91,light,'italic 13px Georgia')
  text('Bells',177,91,light,'italic 13px Georgia')
  text('Lift',139,152,light,'italic 13px Georgia')
  stroke(sand,79,24,89,24);stroke(sand,131,59,137,59);stroke(sand,121,148,126,148)
  text('N',181,26,light,'bold 10px Georgia')
  cut(gold,181,29,175,43,181,40,187,43)
  for(const x of [14,201])for(const y of [11,165])g.glint(x,y,3,gold)
}

function scute(base){
  const g=prints(base),{box,disc,cut,stroke,text,random}=g
  disc(sienna,93,79,69);disc(light,93,79,68);disc(teal,93,79,66)
  for(let i=0;i<285;i++){
    const x=round(30+random()*124),y=round(18+random()*122)
    if((x-93)**2+(y-79)**2<61**2)box(i%2?blue:jade,x,y,2)
  }
  const shield=[-66,37,-40,11,14,-54,41,-72,43,-35,61,12,57,35,29,53,-4,56,-40,42]
  function plate(tone,n,shift){
    cut(tone,...shield.map((v,i)=>85+v*n+(i%2?shift:0)))
  }
  plate(deep,1.03,4);plate(sienna,1.01,1);plate('#fbecbf',1,0)
  cut('#d4ad7e',126,15,129,51,146,97,142,120,114,138,81,141)
  for(let j=0;j<13;j++){
    const r=13-j,x=round(90+r*4)
    stroke(j%3?brass:brown,67-r*3,118-r*.4,91-r*.9,128+r*.8,x,122-r*.2,96+r*3.5,109-r*2)
    stroke('#fffbe6',86,105-r*4,89+r*2,112-r*6,94+r*2.3,97-r*6)
  }
  stroke(brass,63,127,94,83,125,16)
  stroke(light,65,127,96,83,126,16)
  stroke(jade,169,151,163,133,173,111,165,82,183,47)
  for(let j=0;j<7;j++){
    const y=137-j*14,x=169+4*sin(j*2),d=j%2?1:-1
    cut(teal,x,y,x+12*d,y-4,x+24*d,y-17,x+22*d,y-7,x+11*d,y)
    stroke(jade,x,y,x+16*d,y-8)
    disc(sienna,x-7*d,y-4,3);disc(gold,x-7*d,y-5,2)
  }
  text('xiii.',45,146,red,'italic 14px Georgia')
  stroke(red,59,141,71,135,77,135)
  text('Isle chalk and bone',108,169,sea,'italic 13px Georgia')
}

function pawl(base){
  const g=prints(base),{disc,box,stroke,cut,text,glint}=g
  const x=79,y=84
  // The displaced tooth interrupts a continuous ring of verdigris.
  for(let j=1;j<16;j++){
    const a=PI*j/8
    const p=(f,w)=>[x+round(f*cos(a)-w*sin(a)),y+round(f*sin(a)+w*cos(a))]
    for(const [tone,pad]of [[ink,0],[teal,2],[jade,5]]){
      cut(tone,...p(54,-9),...p(72-pad,-8+pad),...p(72-pad,8-pad),...p(54,9))
    }
    stroke(sand,...p(70,-6),...p(68,-6),...p(64,-7))
    box(foam,...p(68,4),2,1)
  }
  for(const [tone,r]of [[ink,58],[brass,56],[teal,52],[gold,48],[deep,47],[sand,40],[ink,38]])disc(tone,x,y,r)
  for(let i=0;i<8;i++){
    const a=i*PI/4
    const p=(r,d=0)=>[x+r*cos(a)-d*sin(a),y+r*sin(a)+d*cos(a)]
    cut(sienna,...p(16,-7),...p(38,-10),...p(38,9),...p(16,6))
    stroke(sand,...p(16,4),...p(38,5))
    disc(sand,...p(44),2)
  }
  shutters(g,x,y,20,6,false)
  const link=(x,y,r)=>{
    for(const [n,col]of [[0,deep],[2,blue],[4,foam],[6,deep],[8,'#eddfb5']]){
      disc(col,x,y+r,16-n)
      disc(col,x,y-r,16-n)
      box(col,x-16+n,y-r,33-2*n,2*r)
    }
  }
  link(171,41,20);link(171,126,14)
  box(deep,164,50,14,76);box(blue,166,52,10,72);box(aqua,172,54,3,65)
  for(const [tone,pad]of [[ink,0],[sienna,2],[gold,6]]){
    cut(tone,130,78+pad,162,67+pad,175-pad,78,168-pad,102-pad,127,94-pad)
  }
  stroke(light,131,80,162,70,172,79)
  stroke(light,132,92,166,100,171,83)
  disc(ink,159,85,7);disc(gold,159,85,5)
  box(red,155,84,9,2)
  glint(166,99,6,light)
  stroke(red,170,101,195,112,206,112)
  text('i.',201,106,red,'italic 14px Georgia')
  text('The drum',79,173,ink,'italic 12px Georgia')
  text('i.  Tooth',171,173,ink,'italic 12px Georgia')
}

function grist(base){
  const g=prints(base),{box,stroke,cut,disc,random,glint}=g
  disc(brown,112,86,79);disc(light,112,86,77);disc(sand,112,86,75)
  for(let dy=-73;dy<74;dy++){
    const w=round(Math.sqrt(73**2-dy*dy))
    box(dy< -42?blue:dy< -25?aqua:dy<0?'#cbd2a4':dy<35?'#cb8d4c':teal,112-w,86+dy,2*w+1)
  }
  disc('#ffcf72',132,51,18);disc('#fffada',132,51,14)
  for(let i=0;i<50;i++){
    const x=61+random()*78,y=37+random()*38
    box('#ffe7b882',x,y,3+random()*21)
  }
  cut('#618075',42,81,63,59,99,82,165,58,183,81,180,94,39,94)
  for(let i=0;i<186;i++){
    const x=42+random()*135,y=92+random()*27
    stroke(i%3===0?sienna:gold,x,y,x+2,y-11)
    box(i%2?sand:light,x+1,y-11,2,4)
  }
  for(let i=0;i<155;i++){
    const y=124+random()*33,z=Math.sqrt(72**2-(y-86)**2)
    box(i%3?aqua:blue,106+(random()-.5)*z*1.8,y,2+random()*10)
  }
  box(ink,55,66,66,57);box('#ffdf9b',58,68,60,52)
  cut(ink,46,68,72,27,104,27,130,68,126,73,45,73)
  cut('#a63b2b',52,67,74,30,102,30,124,68)
  for(let i=0;i<8;i++)stroke(i===0?light:brass,73-i*3,31+i*5,102+i*3,31+i*5)
  cut(ink,45,71,72,26,97,71)
  cut('#f9cc82',50,69,72,34,92,69)
  for(const x of [59,72,84,101,116])box(brown,x,71,3,50)
  box(brown,54,96,67,3)
  box(ink,66,54,11,14);box(light,68,56,3,10);box(sand,73,56,2,10)
  for(const x of [63,77,93]){
    box(ink,x,80,6,12);box(gold,x+1,81,4,10)
  }
  box(ink,65,103,15,20);box(sienna,67,105,10,16)
  box(gold,74,113,2,2)
  for(const [t,r]of [[deep,36],[brass,33],[ink,30],[gold,28],[teal,26]])disc(t,133,100,r)
  for(let i=0;i<14;i++){
    const a=i*PI/7+.15,p=(d,w=0)=>[133+d*cos(a)-w*sin(a),100+d*sin(a)+w*cos(a)]
    cut(ink,...p(0,-1),...p(35,-3),...p(35,3),...p(0,1))
    stroke(sand,...p(0),...p(35))
    cut(ink,...p(32,-6),...p(40,-4),...p(40,5),...p(32,6))
    cut(brass,...p(35,-4),...p(39,-3),...p(39,4),...p(35,4))
    stroke(gold,...p(40,-3),...p(40,4))
    box(light,...p(30),2,2)
  }
  disc(ink,133,100,7);disc(gold,133,100,5);disc(red,133,100,3)
  for(let i=0;i<5;i++)box(i%2?light:foam,107+random()*14,134+i*2,26+random()*18)
  glint(140,139,6,light)
  for(let j=0;j<3;j++){
    const x=j*10+16,y=j%2?65:87
    stroke(brown,x+26,168,x+16,114,x,y,x-2,y-30)
    for(let i=0;i<8;i++){
      const a=x+round(.22*i),b=y-i*5,d=i%2?1:-1
      stroke(sienna,a,b,a+d*7,b-19)
      cut(brass,a,b,a+7*d,b-12,a+7*d,b-4,a+3*d,b+2)
      stroke(light,a+d,b,a+5*d,b-6)
    }
  }
}

function daywheel(base){
  const g=prints(base),{box,disc,cut,stroke,glint,random}=g
  disc(brown,108,82,79);disc(sand,108,82,78)
  disc(deep,108,82,75);disc(teal,108,82,69)
  shutters(g,108,72,60,12,true)
  for(let j=0;j<16;j++){
    const a=j*PI/8
    const p=(r,t=a)=>[108+r*cos(t),72+r*sin(t)]
    cut('#ffd07888',108,72,...p(73),...p(73,a+.07))
    stroke(light,...p(32),...p(57))
  }
  for(let i=0;i<34;i++){
    const w=87-i*2
    box(i%3===2?jade:teal,108-w,132+i,w*2)
    box(i%3?gold:light,108-round(random()*10)-i*.33,132+i,round(random()*20+i*.5))
    for(let k=0;k<7;k++)box(k%2?blue:foam,105+(random()*2-1)*w,132+i,2+random()*9)
  }
  for(let i=0;i<30;i++){
    const x=35+random()*150,y=26+random()*120
    if(Math.hypot(x-108,y-72)>48)glint(x,y,2,light)
  }
  glint(126,141,5,light);glint(106,160,7,light)
}

function nightshift(base){
  const g=prints(base),{box,stroke,cut,random,text,disc}=g
  const paper='#f9ebc4'
  box('#a97841aa',16,17,184,139)
  box(sand,14,14,184,139);box(paper,15,15,182,137)
  for(let i=0;i<17;i++)box('#adab8b55',15,20+i*8,182)
  for(let j=0;j<5;j++)box('#ac633f20',23+j*34,15,1,136)
  for(const x of [14,196])for(let i=0;i<12;i++)box(paper,x,15+i*12,3,5)
  box('#ce985488',105,14,3,139);box(light,107,14,1,139)
  function child(tone,...pts){
    for(let i=0;i<6;i++)stroke(tone,...pts.map(v=>v+round(random()*2-1)))
  }
  child('#206875bb',29,70,52,48,93,43,134,53,151,61,177,43,171,69,184,86,151,75,113,87,62,88,38,83,29,70)
  child('#206875aa',114,48,132,30,131,54,113,45)
  child('#206875bb',85,80,115,96,118,87,107,77)
  child('#206875bb',37,80,28,95,35,90)
  child('#206875bb',48,82,40,100)
  for(let j=0;j<6;j++)child('#db8121bb',55+j*14,71,61+j*14,57,67+j*14,71)
  disc('#266270',44,67,5);disc(light,42,65,2)
  child(red,65,31,71,39,80,31,85,36,93,30)
  child('#24859899',23,100,31,109,45,104,61,109,73,103,94,114,109,107,123,113,147,105,163,110,187,105)
  cut(sienna,63,132,86,122,109,129,125,119,121,133,128,141,108,136,85,142)
  cut(gold,70,132,87,124,110,131,123,123,119,132,123,138,109,134,84,139)
  box(ink,79,130,3,3);box(light,83,129,11,1)
  stroke(red,98,137,99,120,91,116,86,111,80,108,76,99,79,92,91,90,96,86,100,76)
  stroke(red,98,137,93,134,94,127,97,126,99,130,101,126,106,125,105,131,98,135)
  for(let i=0;i<385;i++){
    const x=16+random()*177,y=16+random()*135
    box('#f9e7beaa',x,y,1+random()*4)
  }
  text('T.',177,143,blue,'italic 17px Georgia')
  text('Night watch',108,170,brown,'italic 12px Georgia')
}

const paint={map,antler,chalk,ticket,palm,watch,wing,floats,wake,'cross-stitch':stitch,
  cistern,scute,pawl,grist,daywheel,nightshift}
export function createPlates({THREE,modules},canvas) {
  const c=canvas.getContext('2d')
  const {createRaster}=modules['haven/spriteRaster.js']
  const {hartColors,drawBellhart}=modules['haven/spriteBellhart.js']
  const {windrayColors,drawWindray}=modules['haven/spriteWindray.js']
  const dipPalette=Object.fromEntries(Object.keys(hartColors).map(k=>[k,'201b23']))
  const {drawFerry,ferryColors}=modules['haven/spriteFerry.js']
  const raster=new Map()
  const layer=()=>Object.assign(document.createElement('canvas'),{width:canvas.width,height:canvas.height})
  const back=layer(),front=layer()
  let frame,last=0
  function stop(){cancelAnimationFrame(frame)}
  function view(mode,animate) {
    stop()
    const g=back.getContext('2d'),h=front.getContext('2d')
    c.clearRect(0,0,216,180)
    if (paint[mode]) return paint[mode](tools(c))
    g.clearRect(0,0,216,180)
    h.clearRect(0,0,216,180)
    const wind=mode==='windray'||mode==='wind-shadow'||mode==='swoop'||mode==='school'
    const boss=mode==='dredger'||mode==='silt-shadow'||mode==='upstream'
    if(boss){
      vault(prints(tools(g)),mode)
      eddies(prints(tools(h)))
    }else if(wind){
      headland(prints(tools(g)),mode)
      moorings(prints(tools(h)),mode)
      if(mode==='school'){
        c.drawImage(back,0,0)
        c.drawImage(front,0,0)
        return
      }
    }else{
      landscape(tools(g),mode)
      foreground(tools(h),mode)
    }
    const boat=mode==='boat',charge=mode==='charge',shadow=mode==='shadow'||mode==='wind-shadow'||mode==='silt-shadow'
    const kind=shadow?mode:boss?'dredger':wind?'windray':boat?'boat':'stag'
    if (!raster.has(kind)) {
      const palette=boss?modules['haven/spriteDredger.js'].dredgerColors:wind?windrayColors:boat?ferryColors:hartColors
      const colors=!shadow?palette:kind==='shadow'?dipPalette:Object.fromEntries(Object.keys(palette).map(k=>[k,'161724']))
      const sheet=createRaster(THREE,216,180,boss?108:wind?98:boat?108:117,boss?155:wind?127:boat?137:146,colors)
      const image=new ImageData(new Uint8ClampedArray(sheet.texture.image.data.buffer),216,180)
      raster.set(kind,{sheet,image,figure:layer().getContext('2d')})
    }
    const {sheet,image,figure}=raster.get(kind)
    function draw(t) {
      if (boss) {
        const up=mode==='upstream'
        sheet.draw(modules['haven/spriteDredger.js'].drawDredger,
          {t,attack:up?.65:0,tilt:up?-.9:0,fury:up?.4:0,blink:animate&&t%4.12<.1})
      }
      else if (boat) sheet.draw(drawFerry,t)
      else if (wind) {
        const dive=mode==='swoop'
        sheet.draw(drawWindray,{t,wing:(dive?-.63:.35)+.29*sin(2.1*t),bank:dive?.5:.13,
          tilt:dive?.78:.06,attack:dive?1:0,blink:animate&&t%4.12<.1})
      }
      else sheet.draw(drawBellhart,{t,dip:charge?.68+.07*sin(t*2.9):.034+.035*sin(t*1.85),
        step:charge?.8:.2,rear:charge?.3:0,fall:0,run:charge?.36:0,gait:1.3,
        blink:animate && t%4.12<.1})
      figure.putImageData(image,0,0)
      c.clearRect(0,0,216,180)
      c.drawImage(back,0,0)
      c.drawImage(figure.canvas,0,0)
      c.drawImage(front,0,0)
    }
    function tick(now) {
      if (now-last>75) {draw(now*.001);last=now}
      frame=requestAnimationFrame(tick)
    }
    draw(.5)
    if (animate && !shadow) frame=requestAnimationFrame(tick)
  }
  function dispose() {
    stop()
    for(const {sheet} of raster.values()) sheet.texture.dispose()
    raster.clear()
  }
  return {view,stop,dispose}
}
