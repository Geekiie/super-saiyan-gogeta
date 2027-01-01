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

const paint={map,antler,chalk,ticket,palm}
export function createPlates({THREE,modules},canvas) {
  const c=canvas.getContext('2d')
  const {createRaster}=modules['haven/spriteRaster.js']
  const {hartColors,drawBellhart}=modules['haven/spriteBellhart.js']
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
    landscape(tools(g),mode)
    foreground(tools(h),mode)
    const boat=mode==='boat',charge=mode==='charge',shadow=mode==='shadow'
    const kind=boat?'boat':shadow?'shadow':'stag'
    if (!raster.has(kind)) {
      const colors=boat?ferryColors:shadow?dipPalette:hartColors
      const sheet=createRaster(THREE,216,180,boat?108:117,boat?137:146,colors)
      const image=new ImageData(new Uint8ClampedArray(sheet.texture.image.data.buffer),216,180)
      raster.set(kind,{sheet,image,figure:layer().getContext('2d')})
    }
    const {sheet,image,figure}=raster.get(kind)
    function draw(t) {
      if (boat) sheet.draw(drawFerry,t)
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
