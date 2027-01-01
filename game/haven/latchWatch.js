// Latch · sea watch. The crew lays a damaged casting net over the
// inlaid lines to find the broken mesh. A ray spreads across the knot.
const {abs,sin,cos,PI,hypot,round,floor,atan2}=Math
const wax='#f8ce82',tar='#3c2834',teal='#165063',green='#268682',ivory='#ffe4ae'

export function paintWatch(g,cx,cy,scale) {
  let seed=47
  const wet=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  g.save()
  g.translate(cx,cy)
  // Draw in one-pixel runs. Gaps in the boards and salt scars show
  // through the dye, even where the brass corners were replaced.
  function dot(x,y,c,w=1,h=1){
    g.fillStyle=c
    g.fillRect(round(x),round(y),w,h)
  }
  const radius=scale*2.61
  for(let y=-98;y<=98;y++)for(let x=-188;x<=188;x++){
    const u=abs(x),v=abs(y)
    const d=hypot(u,v),angle=atan2(v,u)
    const a=angle*32/PI
    const q=abs(a-round(a))
    let color
    if(d<radius+1 && d>radius-2)color=tar
    else if(d>=radius-11&&d<=radius-2) {
      color=d>=radius-4||d<=radius-10?wax:teal
      if(q<.077)color=tar
      if(q>.31&&abs(d-(radius-7))<1.4)color=ivory
    }else if(d<=radius-12&&d>=radius-14)color=wax
    else if(d<radius-14){
      const rs=abs(8*angle/PI-round(8*angle/PI))
      if(d<=74 && d>49 && rs<(75-d)*.013)color=green
      if(d<=75 && d>53 && rs<(75-d)*.005)color=wax
      if(d>53&&d<56||d>46&&d<48)color=teal
    }else if(v<26&&u>=89&&u<184){
      const wing=abs(v-(182-u)*.231)
      if(wing<1.58)color=wax
      if(wing>=1.58&&wing<4.5)color=teal
      if(abs(u-128)+v<8)color=ivory
      if(abs(u-128)+v<5)color=green
    }
    if(!color)continue
    if((x+198)%9===0||wet()<.1)continue
    g.globalAlpha=.54+.38*wet()
    dot(x,y,color)
  }
  // Shape the paired fins of the watch's seal, then lay white curls
  // into the wings and set the eyes with polished nail heads.
  g.globalAlpha=.89
  for(let j=0;j<57;j++){
    const t=j/56
    const top=round(-29+19*sin(t*PI*.74)-21*t**4)
    const depth=round((1-t)**.76*(46+6*cos(t*PI)))
    for(const side of [-1,1]){
      const x=j*side
      dot(x,top-2,tar,1,depth+5)
      dot(x,top-1,wax,1,depth+2)
      if(depth>3)dot(x,top+1,teal,1,depth-2)
      if(depth>9)dot(x,top+3,green,1,round(depth*.42))
      if(depth>7)dot(x,top+3,ivory)
      if(j%6===1&&j>7&&depth>6)dot(x,top+depth*.58,wax,2,2)
      if(j<14)dot(x,top-5+j*.22,wax,1,4)
      if(j>6&&j<11)dot(x,-19,ivory,1,4)
      if(j>4&&j<12)dot(x,top-7,wax,1,4)
    }
  }
  for(let i=0;i<56;i++){
    const x=round(.17*i*sin(i*.136))
    dot(x-2,18+i,tar,5,2)
    dot(x-1,17+i,wax,3,2)
  }
  for(let y=-22;y<=19;y++){
    const a=abs(y)
    const d=round((1-a/23)*8)
    dot(-d,y,ivory,2*d+1,1)
    if(d>3)dot(2-d,y,teal,2*d-3,1)
  }
  for(let i=0;i<230;i++){
    const x=round(wet()*110)-55,y=round(wet()*62)-40
    g.globalAlpha=.18+.37*wet()
    dot(x,y,wet()<.68?'#834738':'#e9b27e',1,2+floor(wet()*8))
  }
  g.restore()
}

// Bottles blown into a rope cage. The coral floats are used to mark a
// tear. A thumb of the original green glass pokes through the binding.
function float(k,x,y,z,r,coral) {
  const {post,beam,glow}=k
  const tint=coral?['#932832','#dd4831','#ff9954','#ffde76']:['#183450','#14767a','#32c6bd','#8efce4']
  post(x,y+r*.81,z,.38*r,.56*r,tar)
  for(const [i,r0,r1] of [[0,.32,.89],[1,.89,1],[2,1,.88],[3,.88,.39]]){
    post(x,y+(i-1.5)*.44*r,z,r*r0,.45*r,tint[i],r*r1)
  }
  beam([x-.47*r,y+.51*r,z+.81*r],[x-.19*r,y+.58*r,z+.81*r],r*.18,ivory)
  for(const s of [-1,1]){
    beam([x+s*r*.23,y+r*.97,z+.3*r],[x+s*.89*r,y,z+.5*r],.019,tar)
    beam([x+s*.89*r,y,z+.5*r],[x+s*.32*r,y-r*.9,z+.23*r],.019,tar)
    post(x,y+r*.93*s,z,r*.42,r*.22,wax)
  }
  post(x,y-.28*r,z,r,.13*r,tar)
  glow(x,y+.1*r,z+.87*r,r*6,tint[2],.53)
}

export function buildWatch(k,{timber}){
  const {post,beam,quad,tri}=k,pine='#925442',iron='#263346',bronze='#b97644'
  const brass='#de9154',cord='#d8ac74'
  // The running line passes through the deck eye on the painted tail.
  post(23,3.617,-14.77,.145,.033,iron,.124,12)
  for(const dx of [-.103,.103])post(23+dx,3.635,-14.77,.017,.02,wax,.012,6)
  const eye=n=>[23+.078*cos(n*PI/8),3.625+.083*sin(n*PI/8),-14.77]
  for(let j=0;j<8;j++)beam(eye(j),eye(j+1),.032,j<6?wax:bronze)
  // Keep all lines on the far edge. The lower string broke away from
  // its winch, leaving three bright floats caught on the standing part.
  for(const side of [-1,1]){
    const right=side>0,x=right?28.43:17.85,z=-19.77
    const top=right?7.74:7.21
    post(x,5,z,.178,top-2.8,'#e7d6cc',.13,8,timber)
    post(x,top-.25,z,.13,.91,pine,.1)
    for(const y of [3.83,4.36,5.27,top-.54,top-.23]){
      post(x,y,z,.205,.126,iron)
      post(x,y+.081,z,.203,.055,brass)
      post(x,y-.09,z,.2,.038,cord)
    }
    post(x,top+.16,z,.187,.15,brass,.06)
    post(x,top+.24,z,.058,.17,ivory,.01)
    // An iron shoe braces both uprights from the exposed side.
    beam([x,5.25,z],[x+side*.33,3.4,z+2.65],.12,pine,.16,timber)
    beam([x,4.01,z],[x+side*.21,3.43,z+1.59],.053,bronze)
    const reach=right?1.51:1.14
    const tip=[x-side*reach,top-.12,z+.04]
    beam([x+side*.55,top-.47,z],tip,.143,pine)
    beam([x,top-1.36,z],[x-side*.99,top-.23,z],.114,teal)
    beam([x,top+.03,z],tip,.04,cord)
    const hook=[tip[0],top-.39,z]
    post(tip[0],top-.16,z,.082,.36,iron)
    post(...hook,.114,.13,brass)
    // Pull the torn mesh up like a sail. Individual squares taper and
    // wrinkle toward the last fastened corner of each panel.
    const topLine=u=>[x+side*(.34-u*(reach+.22)),top-.39-.45*sin(PI*u),z+.19]
    function point(i,j){
      const u=i/6,v=j/9
      const [a,b,c]=topLine(u)
      return [a+side*(.83*v*u+.19*v*v),b-(1.91-.64*u)*v,c+.14*sin(PI*v)+v*.21]
    }
    for(let i=0;i<=6;i++)for(let j=0;j<=9;j++){
      if(j>9-(i%3===0?0:i+1))continue
      const a=point(i,j)
      if((i===0||i===6)&&j<9)beam(a,point(i,j+1),.028,cord)
      if(i<6){
        beam(a,point(i+1,j+1),j===0?.027:.016,j===0?cord:bronze)
        if(j>0)beam(point(i+1,j),point(i,j+1),.017,i%2?cord:'#95794f')
      }
      if(j===0&&i<6)beam(a,point(i+1,0),.046,tar)
    }
    beam(hook,point(6,0),.047,cord)
    for(const [i,j,r] of [[0,6,.123],[2,1,.114],[3,9,.164],[6,6,.119]]){
      float(k,...point(i,j),r,i===3||i===2&&right)
    }
    // Torn upper cheeks of the sail still fly off the head. Breeze
    // flexes the torn canvas itself. Lashings stay pinned to the pole.
    const X=x+side*.02,Y=top-.345,Z=z+.14
    const A=[X,Y+.41,Z],B=[X,Y,Z],C=[X+.65,Y+.045,Z+.12],D=[X+.65,Y+.38,Z+.12]
    quad(B,C,D,A,'#be3425',null,null,[0,.042,.042,0])
    tri(D,C,[X+1.41,Y+.12,Z+.24],right?ivory:'#b03322',null,null,[.042,.042,.14])
    tri([X+.35,Y+.29,Z+.07],[X+.35,Y+.12,Z+.07],[X+.59,Y+.2,Z+.13],ivory,null,null,.032)
    if(right){
      const r=.28,Y=4.92
      for(let i=0;i<14;i++){
        const at=n=>[x+r*cos(n*PI/7),Y+r*sin(n*PI/7),z+.26]
        beam(at(i),at(i+1),.061,bronze)
        if(i%2===0)beam([x,Y,z+.26],at(i),.036,iron)
      }
      beam([x,Y,z],[x,Y,z+.36],.113,brass)
    }
  }
}
