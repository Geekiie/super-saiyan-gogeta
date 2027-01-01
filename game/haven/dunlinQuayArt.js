// The call hangs from the seaward side of the original ferry pilings.
// All fittings are beyond the walkable edge. Only the local keeper's
// commission is visible. The slot left empty is a beat of silence.
const {PI,sin,cos,min,exp}=Math
const pitch='#261d33',oak='#80433a',bronze='#a55a2e',gold='#efaa3b',glint='#ffe69a'
const braid='#1e4b62',linen='#fff6da',white='#ffffff'
const pier=12.4
const points=[-1.47,-.61,.61,1.47]
function height(dx){
  const t=Math.abs(dx)/2
  return 1.07+.32*t-.65*t*(1-t)
}

// A little blue ferry under a seal. Rows are independent of the screen
// resolution. Each stamp shares the same plate, with a different fold.
function ticketFace(kit,blue){
  return kit.texture(blue?'quay-bank-near':'quay-bank-far',18,18,c=>{
    const ink={o:'#202845',n:'#164c76',a:'#2686ad',p:'#78d6de',h:'#fffcee',
      s:'#d6c5a9',i:'#ffedc6',m:'#9e4744',r:'#ea6243',y:'#ffbf50'}
    if(blue)Object.assign(ink,{a:'#2885bd',p:'#9ce8f4',h:'#95fbfa',s:'#368ace',i:'#59cbea',n:'#143a6e'})
    const rows=[
      '..oooonnnnnnoooo..',
      '.onnpppnnnnaaaann.',
      '.oapihhhhhhhhhhan.',
      '.ophiisssoossihan.',
      '.ophhiiihpphhiian.',
      '.ophiihhpnahhiian.',
      '.ophihhnnnnnhihan.',
      '.ophinnaaaannihan.',
      '.ophinpiiiipnihan.',
      '.opnnnnnnnnnnnnan.',
      '.onhnoooooooonhan.',
      '.onoaiiiiiiiiohan.',
      '.onihhhipppihisan.',
      '.onihsiyrryishsan.',
      '.onsihimrymihssan.',
      '.onssshimmihsssno.',
      '.oonnaaaaaaannnno.',
      '..oooooooooooooo..'
    ]
    for(const [y,row] of rows.entries())for(let x=0;x<row.length;x++){
      if(row[x]==='.')continue
      c.fillStyle=ink[row[x]]
      c.fillRect(x,y,1,1)
    }
  })
}
function ticket(kit,i){
  const {quad,beam,tri}=kit
  const dy=(i%3)*.026
  beam([0,0,0],[0,-.157-dy,-.051],.038,linen)
  // Hang the two banks back to back from a single knot. Tip the cards
  // toward the water so the ink stays legible beneath a low sun.
  for(const near of [false,true]){
    const s=(i===2?-1:1)*(near?1:-1)
    const corner=(u,v)=>[u*.261+s*(.016+.084*v),-.122-v*.54-dy+s*u*.042,-.074+.184*v+(near?.04:0)]
    quad(corner(-1,1),corner(1,1),corner(1,0),corner(-1,0),white,ticketFace(kit,i===2?!near:near))
    if(near)tri([.23,-.159-dy+s*.041,-.009],[.256,-.322-dy+s*.041,.041],[.103,-.167-dy+s*.022,-.006],i?linen:'#95dfdf')
  }
  const h=-.133-dy
  for(const sign of [-1,1]){
    beam([0,h,-.012],[.126*sign,h+.067,-.04],.029,'#57d8de')
    beam([.126*sign,h+.067,-.04],[.07*sign,h-.041,0],.025,braid)
  }
  kit.box(0,h,-.008,.082,.093,.062,'#85f0e9')
}

function chime(kit,i){
  const {quad,tri,post,beam}=kit
  const drop=[.025,0,.071,0][i]
  const at=(a,y,r)=>[sin(a)*r,y-drop,r*cos(a)]
  const rings=[[0,.04,oak],[-.154,.041,pitch],[-.17,.132,gold],[-.215,.16,bronze],
    [-.239,.164,glint],[-.27,.173,gold],[-.424,.203,bronze],[-.49,.257,gold],
    [-.517,.269,glint],[-.546,.274,pitch],[-.582,.26,bronze],[-.582,.226,pitch],[-.395,.155]]
  for(let n=0;n<10;n++){
    const a=(n-.5)*PI/5,b=a+PI/5
    for(let j=1;j<rings.length;j++){
      const [y,r,c]=rings[j-1],[v,s]=rings[j]
      const hue=j===6 ? [gold,bronze,'#803b29',gold,bronze,gold,gold,bronze,gold,glint][n] : c
      quad(at(a,v,s),at(b,v,s),at(b,y,r),at(a,y,r),hue)
    }
  }
  if(drop)beam([0,0,0],[0,-drop,0],.044,bronze)
  const diamond=(r,z,ink)=>{
    const y=-.36-drop
    tri([0,y-r,z+.021],[r*.87,y,z],[0,y+r,z-.02],ink)
    tri([0,y-r,z+.021],[0,y+r,z-.02],[-r*.87,y,z],ink)
  }
  diamond(.103,.183,'#733326')
  diamond(.066,.192,braid)
  diamond(.029,.204,glint)
  beam([0,-.445-drop,0],[0,-.653-drop,.145],.047,pitch)
  post(0,-.646-drop,.145,.059,.078,gold,.068)
  post(0,-.697-drop,.145,.023,.05,bronze,.059)
}

function rest(kit){
  const a=[0,-.05,0],b=[0,-.408,.036]
  for(const sign of [-1,1]){
    const c=[.147*sign,-.245,.018]
    kit.beam(a,c,.041,linen)
    kit.beam(b,c,.039,gold)
  }
  kit.beam([0,0,0],a,.042,bronze)
}

// Three incised groups of eight, the last one shy. The blank at the
// eastern end belongs to the passenger who stayed behind.
function slate(kit,x,y,z,k){
  const map=kit.texture('quay-twenty-three',144,21,c=>{
    const fill=(x,y,w,h,hue)=>{c.fillStyle=hue;c.fillRect(x,y,w,h)}
    fill(0,0,144,21,'#392734')
    fill(1,1,142,18,'#618293')
    fill(2,2,140,17,'#334660')
    fill(2,3,140,15,'#283550')
    fill(4,4,136,13,'#354662')
    for(let i=0;i<23;i++){
      const u=9+(i%8)*5+Math.floor(i/8)*44
      const v=6+Number(i%5===3)
      fill(u-1,v-1,4,10,'#1a2541')
      fill(u,v,2,8,i%4===0?glint:'#efa451')
      fill(u,v,1,6,'#fff7c9')
      fill(u+2,v+6,1,2,'#fff7c9')
    }
    for(const u of [4,48,92,137]){
      fill(u,3,2,15,bronze)
      fill(u,3,2,2,glint)
      fill(u,16,2,2,gold)
    }
  })
  kit.frame(x,y,z,0,k,()=>{
    kit.box(0,0,-.085,3.97,.55,.193,pitch)
    const p=(u,v)=>[u*1.965,v*.262,.104-v*.075]
    kit.quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),white,map)
    for(const s of [-1,1]){
      kit.box(0,.276*s,.105-s*.075,4,.042,.07,s>0?glint:bronze)
      kit.box(s*1.973,0,.044,.063,.61,.266,bronze)
    }
  })
}

function fittings(kit,slab){
  const {beam,post,box}=kit
  const thread=slab?gold:'#64c7d7'
  for(const side of [-1,1]){
    const x=pier+2*side
    post(x,.963,17,.126,.778,oak,.092)
    for(const h of [.69,1.29,1.44])post(x,h,17,.142,.08,bronze,.141)
    post(x,1.524,17,.143,.131,thread,.025,6)
    beam([x,1.371,17],[x,1.391,17.29],.079,bronze)
    for(let i=0;i<10;i++){
      const point=v=>[pier+2*side*v,height(2*v),17.28]
      const a=point(i/10),b=point((i+1)/10)
      beam(a,b,.053,pitch)
      beam([a[0],a[1]+.02,17.297],[b[0],b[1]+.02,17.297],.034,thread)
    }
  }
  box(pier,1.022,17.196,.144,.101,.208,bronze)
  if(slab){
    slate(kit,pier,-.078,17.321,1)
    // Fastened to the starboard hull of the Knotted Oar, below its
    // windows. Keep Dessa's path clear and both slab marks identical.
    slate(kit,-13.43,.673,.309,.544)
  }
}

// A doubled strip of saffron from the too-long sleeve. Give its tails
// separate creases and hems. The loop stays fast on the old bollard.
function thread(kit){
  const {quad,beam}=kit
  for(let i=0;i<10;i++){
    const p=a=>[.211*sin(a),.04*cos(a*2),.212*cos(a)-.242]
    beam(p(i*PI/5),p((i+1)*PI/5),.066,glint)
  }
  for(const side of [-1,1]){
    const p=(i,edge)=>{
      const f=i/10
      return [side*(f*.257+.049*sin(f*PI*2))+.071*edge*(1-.28*f),
        -.71*f+.074*sin(f*PI*2+side*.4)+edge*.029+.12*f*side,.033+f*.18]
    }
    for(let i=0;i<10;i++){
      const a=p(i,-1),b=p(i+1,-1),c=p(i+1,1),d=p(i,1)
      quad(a,b,c,d,i===8?bronze:i<5?'#ffbc1d':glint)
      beam(d,c,.019,linen)
    }
    beam([0,0,0],[.197*side,.093,.026],.063,glint)
    beam([.197*side,.093,.026],[.199*side,-.05,.041],.055,gold)
    beam([.199*side,-.05,.041],[0,0,0],.059,'#ffdb4e')
  }
  kit.box(0,.01,.03,.144,.133,.117,'#fff487')
}
function prepare(kit,slab){
  const pieces=[]
  const root=kit.island(slab?'Roll of households':'Tavi’s height string',()=>{
    fittings(kit,slab)
    for(const [i,dx] of points.entries()){
      const knot=kit.island('Beat '+(i+1),()=>{
        if(i===1)rest(kit)
        else if(slab)chime(kit,i)
        else ticket(kit,i)
      })
      knot.position.set(pier+dx,height(dx),17.288)
      // Tint only these vertices. The town shares its daylight material.
      const ink=knot.children.map(mesh=>{
        const colour=mesh.geometry.getAttribute('color')
        return {colour,base:colour.array.slice(),paper:!!mesh.material.map}
      })
      pieces.push({knot,ink})
    }
  },{cutaway:false})
  root.visible=false
  return {root,pieces}
}
function pulse(piece,v){
  if(v===piece.value)return
  piece.value=v
  for(const {colour,base,paper} of piece.ink){
    for(let i=0;i<base.length;i+=3){
      colour.array[i]=base[i]+v*(paper?3.6:1)
      colour.array[i+1]=base[i+1]+v*(paper?4.4:.91)
      colour.array[i+2]=base[i+2]+v*(paper?4.9:.48)
    }
    colour.needsUpdate=true
  }
}
export function createQuayArt(kit) {
  const line=prepare(kit,false),slab=prepare(kit,true)
  const saffron=kit.island('A thread from a coat',()=>thread(kit),{cutaway:false})
  saffron.position.set(12.48,.98,17.202)
  saffron.visible=false
  let clock=0,worn=false
  return (dt,t,view)=>{
    line.root.visible=view.signal==='line'
    slab.root.visible=view.signal==='slab'
    const current=line.root.visible?line:slab.root.visible?slab:null
    if(!current){saffron.visible=worn=false;return}
    const still=view.reduceMotion||view.reducedMotion
    const dim=still||view.reduceFlashes||view.flashes===false
    if(!still)clock+=min(.1,dt)
    const {event,index,age=0}=view.boarding??{}
    const arrival=event==='answer'&&!worn&&!still
    saffron.visible=!!view.answered&&(!arrival||age>0)
    if(saffron.visible){
      // An encore keeps the first length of thread on the mooring.
      const tail=arrival?min(1,age/.7):1
      saffron.scale.y=.045+.955*tail*(2-tail)
      saffron.rotation.z=still?0:.052*sin(clock*1.96)+.29*(1-tail)
      if(tail===1)worn=true
    }else worn=false
    for(const [i,piece] of current.pieces.entries()){
      const strike=event==='answer'&&age<0&&i===3?age+.5:
        event==='listen'||event==='answer'?age-i*.5:
        (event==='tap'||event==='rest')&&index===i?age:Infinity
      const when=strike>=0&&strike<.5?strike:-1
      const hit=when>=0?(1-when*2)**2:0
      const wave=when>=0?exp(-when*5)*sin(when*PI*4):0
      const slip=event==='slip'&&age>=0&&age<.4?sin(age*PI*10)*(1-age/.4):0
      const idle=sin(clock*1.56+i*4)*.019
      piece.knot.rotation.z=still?0:idle+(i===1?0:.48*wave)+.075*slip
      const night=1-(view.daylight??1)*(1-.73*(view.rain??0))
      pulse(piece,(dim?.37:1.37)*hit+(current===line?.034+.167*night:.068*night))
    }
  }
}
