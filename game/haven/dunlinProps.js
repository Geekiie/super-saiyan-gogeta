// Dunlin's quay. The town kit has already moved and rotated the local
// frame to the placement. The front of a stall is +Z. The canal flows -Z.
const tau = 2 * Math.PI
const tar = '#352437', walnut = '#633b3d', oak = '#965538', pine = '#c8834c'
const worn = '#e3aa69', rope = '#e8bb78', brass = '#e89b44', glint = '#ffe49c'
const chalk = '#fff0c3', jade = '#278389', teal = '#15505c', iron = '#364058'
const rust = '#bd3e32', ochre = '#dd8137', moss = '#728a44', wine = '#882e3f'
const white = '#ffffff'
const trades = {
  fish: {cloth:'#278795',edge:'#13465c',thread:'#78debc'},
  pear: {cloth:'#d54832',edge:'#822b40',thread:'#ff9849'},
  pots: {cloth:'#407592',edge:'#303c6c',thread:'#7bd2dc'},
  bread:{cloth:'#dd8135',edge:'#942d39',thread:'#ffbc52'},
}

// These maps are shared by the entire quay. Pigment streaks, slubs and
// chipped lettering stay in the material, leaving geometry for silhouettes.
function oakGrain(kit) {
  return kit.texture('quay-spalt',64,64,c=>{
    c.fillStyle='#eddfd8'
    c.fillRect(0,0,64,64)
    for (let i=0;i<148;i++) {
      const u=i*37%64,v=(29*i+Math.floor(i/8))%64
      c.fillStyle=['#fff7ec','#b7959a','#fff9eb','#cfb4bd','#fbe7da'][i%5]
      for (const dx of [0,-64]) {
        c.fillRect(u+dx,v,2+i*23%18,1)
        if (i%6===2) c.fillRect(u+dx+7,v-1,6,1)
      }
    }
    for (const [x,y] of [[11,15],[36,40],[43,7],[4,53],[25,31],[51,58]]) {
      c.fillStyle='#fff5dd'
      c.fillRect(x,y+1,8,1)
      c.fillStyle='#bb9895'
      c.fillRect(x,y,5,1)
      c.fillRect(x+1,y-1,2,3)
      c.fillStyle='#ddbdaf'
      c.fillRect(x+6,y,2,1)
    }
  })
}
function sailcloth(kit) {
  return kit.texture('quay-twill',16,48,(c,w,h)=>{
    c.fillStyle='#fffbee'
    c.fillRect(0,0,w,h)
    for (let v=0;v<h;v++) {
      c.fillStyle=v%6===0?'#e8dcdc':'#f9ede1'
      for (let u=0;u<16;u+=4) c.fillRect((u+v)%16,v,2,1)
    }
    c.fillStyle='#e4d3d5'
    c.fillRect(0,0,1,h)
    c.fillRect(13,0,1,h)
    c.fillStyle='#d0b9ba'
    c.fillRect(14,0,2,h)
    c.fillStyle='#fff9e9'
    for (let i=0;i<h;i+=3) c.fillRect(14,i,1,1)
  })
}
function fishnet(kit) {
  return kit.texture('quay-weave',16,16,c=>{
    for (const dir of [1,-1]) {
      for(let y=0;y<16;y++) for (const dx of [0,8]) {
        const x=(16+dir*y+dx)%16
        c.fillStyle='#623934'
        c.fillRect(x,y+1,1,1)
        c.fillStyle=y%4===0?'#ffdc97':'#cf9257'
        c.fillRect(x,y,y%4===0?2:1,1)
      }
    }
  })
}

// Laid out in loose turns like the cork lines at the fish steps. Save the
// raised strands for the moorings where the player sees them in profile.
function coil(kit,x,y,z,r) {
  const map=kit.texture('quay-twine',32,32,c=>{
    const pixels=['#47303c','#936045','#efb26a','#fede8d','#b97147','#58353b']
    for(let i=0;i<32;i++) for(let j=0;j<32;j++) {
      const u=i-15.5,v=j-16.5
      const a=Math.atan2(u,v)
      const d=Math.hypot(u,v)-Math.cos(a*2)*.892-a*3.1/tau
      if(d<4||d>15)continue
      const n=Math.floor(6*(d/3.1%1))
      c.fillStyle=pixels[Math.sin(a*19+d*1.33)>.64?Math.max(0,n-1):n]
      c.fillRect(i,j,1,1)
    }
  })
  kit.quad([x-r,y,z+r],[x+r,y,z+r],[x+r,y,z-r],[x-r,y,z-r],white,map)
}

// Carved, block-painted silhouettes on the linen hanging off every counter.
// Each is readable even if the player cannot read the town's signs.
function badge(kit,trade) {
  return kit.texture('quay-'+trade,32,24,c=>{
    const {edge,cloth}=trades[trade]
    const block=(col,x,y,w,h)=>{ c.fillStyle=col; c.fillRect(x,y,w,h) }
    for (let i=0;i<4;i++) {
      const color=[edge,brass,chalk,edge][i]
      block(color,4+i,i,24-2*i,24-2*i)
      block(color,i,4+i,32-2*i,16-2*i)
      block(color,2+i,2+i,28-2*i,20-2*i)
    }
    block(cloth,4,5,24,14)
    block(cloth,6,4,20,16)
    if(trade==='fish') {
      block(chalk,9,10,14,4); block(chalk,12,9,9,7)
      block(chalk,14,7,5,10); block(chalk,16,6,3,2)
      block(chalk,21,11,5,3); block(chalk,24,9,2,7)
      block(edge,12,10,2,2); block(edge,16,11,1,3)
      block(glint,19,11,2,1)
    } else if (trade==='pear') {
      block(chalk,16,5,1,5); block(chalk,17,6,4,2)
      block(glint,19,5,3,2); block(chalk,14,9,4,8)
      block(chalk,13,11,6,7); block(chalk,11,13,10,4)
      block(brass,18,14,2,2); block(brass,15,16,3,1)
    } else if (trade==='pots') {
      block(chalk,12,6,8,1); block(chalk,13,7,6,9)
      block(chalk,11,10,10,6); block(chalk,10,11,12,3)
      block(chalk,12,14,8,3); block(chalk,11,17,10,1)
      block(cloth,11,12,10,1); block(cloth,14,7,4,1)
      block(glint,8,9,6,1); block(glint,8,10,1,3)
    } else {
      block(chalk,15,6,2,12)
      for (let i=0;i<3;i++) for (const sign of [-1,1]) {
        block(chalk,sign<0?12:17,9+3*i,3,2)
        block(glint,sign<0?10:19,8+3*i,3,1)
      }
    }
  })
}

function circle(x,y,z,a,r,d=r) {
  return [x+Math.sin(a)*r,y,z+Math.cos(a)*d]
}

// A profile is a list of [height, radius, finish of the band above].
// Returning the rim into the mouth lets a pot cast a shadow inside itself.
function turn(kit,x,y,z,profile,n=8,stretch=1,finish) {
  let below
  for (const [dy,r,color] of profile) {
    const ring=Array.from({length:n},(_,j)=>circle(x,y+dy,z,tau*(j+.5)/n,r,r*stretch))
    if (below) {
      for(let j=0;j<n;j++) {
        const k=(j+1)%n
        const pigment=Array.isArray(below.color)?below.color[j%below.color.length]:below.color
        if (!r) kit.tri(below.ring[j],below.ring[k],ring[k],pigment)
        else if (!below.r) kit.tri(below.ring[j],ring[k],ring[j],pigment)
        else kit.quad(below.ring[j],below.ring[k],ring[k],ring[j],pigment,finish,
          finish?[j*5/64,below.dy*.54,(j+1)*5/64,dy*.54]:null)
      }
    }
    below={ring,r,color,dy}
  }
}

function keg(kit) {
  const {quad,tri}=kit
  const planks=[oak,pine,'#a0633b',pine,'#b97847','#9b563f']
  turn(kit,0,0,0,[[0,.31,planks],[.46,.37,planks],[.91,.31]],12,1,oakGrain(kit))
  for (const h of [.09,.75,.872]) {
    const r=.38-Math.abs(h-.43)*.13
    const strip=[[h,r,iron],[h+.048,r,'#7e7665']]
    if(h>.8) strip.push([h+.053,r-.029])
    turn(kit,0,0,0,strip,12)
  }
  for (let i=0;i<12;i++) {
    const a=circle(0,.913,0,tau*(i+.5)/12,.312)
    const b=circle(0,.913,0,tau*(i+1.5)/12,.312)
    tri([0,.913,0],a,b,walnut)
  }
  for (let j=-2;j<=2;j++) {
    const z=j*.108, far=z+Math.sign(j||1)*.05
    const dx=Math.sqrt(.299**2-far**2)
    quad([-dx,.92,z+.05],[dx,.92,z+.05],[dx,.92,z-.05],[-dx,.92,z-.05],j%2?pine:worn)
  }
  turn(kit,.11,.918,.086,[[0,.043,walnut],[.027,.04,oak],[.027,0]],6)
}
function freight(kit) {
  const {box,beam,quad}=kit,grain=oakGrain(kit)
  box(0,.36,0,.717,.659,.643,oak,grain)
  for (let i=-1;i<=1;i++) {
    for (const s of [-1,1]) {
      const a=.273+i*.192,b=a+.177,z=s*.333
      quad([-.344,a,z],[.344,a,z],[.344,b,z],[-.344,b,z],i?pine:worn,grain,[.39,.1])
    }
    const x=i*.22
    quad([x-.106,.697,.299],[x+.106,.697,.299],[x+.106,.697,-.299],[x-.106,.697,-.299],
         worn,grain,[.123,.336])
  }
  for(const s of [-1,1]) {
    for (const j of [-1,1]) box(j*.352,.36,s*.306,.063,.688,.071,worn,grain)
    for (const h of [.042,.662]) box(0,h,s*.326,.76,.08,.044,walnut)
  }
  beam([-.295,.09,.35],[.295,.61,.35],.079,worn,.031,grain)
  beam([-.324,.035,-.181],[-.324,.68,-.181],.039,rope)
}
function load(kit) {
  const {frame,quad}=kit
  frame(-.39,0,0,-.06,.97,()=>keg(kit))
  frame(.344,0,.05,.09,.94,()=>freight(kit))
  frame(.299,.668,.014,-.12,.74,()=>freight(kit))
  coil(kit,.297,1.213,.014,.218)
  const map=fishnet(kit)
  const left=[-.67,.93,.3],right=[.55,1.21,.295]
  quad([-.58,.072,.431],[.69,.05,.414],right,left,white,map,[5,3])
  quad(left,right,[.6,1.24,-.14],[-.675,.942,-.24],white,map,[5,1])
}

function mooring(kit) {
  const {post,quad}=kit
  turn(kit,0,0,0,[[-.68,.17,[walnut,tar,walnut]],[.38,.141,[oak,walnut]],[.76,.157,iron],
    [.866,.165,brass],[.899,.16,pine],[.923,0]],8)
  // One continuous wrap. Offset the outside edge to catch the light.
  for (let i=0;i<27;i++) {
    const y=.464+i*.008, a=tau*i/9, b=a+tau/9
    quad(circle(0,y,0,a,.164),circle(0,y+.009,0,b,.164),
         circle(0,y+.045,0,b,.17),circle(0,y+.035,0,a,.17),'#b87842')
    quad(circle(0,y+.035,0,a,.17),circle(0,y+.045,0,b,.17),
         circle(0,y+.07,0,b,.164),circle(0,y+.062,0,a,.164),rope)
  }
  post(0,.93,0,.086,.017,walnut,.086,7)
}

// Keep the counter beyond the lip of the cloth so produce peeks out even
// under the town's steep camera. The two awning pitches share one ridge.
function stall(kit,trade) {
  const {quad,tri,box,beam,post,sprite,frame,rr,pick}=kit
  const {cloth,edge,thread}=trades[trade]
  const grain=oakGrain(kit),weave=sailcloth(kit)
  const timber=(x,y,z,w,h,d,c=walnut)=>box(x,y,z,w,h,d,c,grain)
  const l=-1.68, w=3.36/9
  // Tie legs to the transverse beams, cap the corners with brass ferrules.
  for (const s of [-1,1]) {
    const x=s*1.474
    for (const z of [-.703,.488]) {
      timber(x,1.128,z,.105,2.256,.113,oak)
      timber(x,-.011,z,.148,.664,.148)
      box(x,2.124,z,.134,.053,.141,brass)
      beam([x,1.829,z],[x-s*.384,2.224,z],.079,walnut)
    }
    beam([x,2.181,-.709],[x,2.601,-.187],.086,oak)
    beam([x,2.601,-.187],[x,2.151,.562],.086,oak)
    post(x,2.781,-.184,.052,.203,brass,.019,5)
    box(0,2.162,s*.603-.109,3.09,.088,.101,tar)
  }
  function clothCorner(u,row) {
    // A shallow scallop along every bolt catches the hem's shadow.
    const sag=.102*Math.sin(Math.PI*u/9)
    const ridge=[[2.29,-.873],[2.425,-.56],[2.778,-.183],[2.454,.183],[2.307,.59]]
    const [height,z]=ridge[row]
    return [l+w*u,height-sag,z]
  }
  for(let i=0;i<9;i++) {
    const dye=i%2?chalk:cloth
    for (let row=0;row<4;row++) {
      const a=clothCorner(i,row),b=clothCorner(i+1,row)
      const d=clothCorner(i,row+1),c=clothCorner(i+1,row+1)
      quad(d,c,b,a,dye,weave,[1,.47])
    }
    const a=clothCorner(i,4),b=clothCorner(i+1,4)
    const hem=(f,h,dz=0)=>[a[0]+f*w,a[1]+f*(b[1]-a[1])-h,.59+h*.169+dz]
    const u=hem(0,.148),v=hem(1,.148),v2=hem(.817,.232),u2=hem(.183,.232)
    quad(u,v,b,a,dye,weave,[1,.172],[.018,.018,0,0])
    quad(u2,v2,v,u,dye,undefined,null,[.03,.03,.018,.018])
    quad(hem(.192,.239,.004),hem(.808,.239,.004),hem(.888,.194,.004),hem(.11,.194,.004),
         i%2?brass:edge,undefined,null,[.03,.03,.024,.024])
    if (i%2===0) {
      quad(hem(.5,.173,.004),hem(.596,.118,.004),hem(.5,.072,.004),hem(.404,.118,.004),
           glint,undefined,null,[.022,.014,.009,.014])
    }
    // Loom-woven arrows and a cord along the eave, visible from the quay.
    const top=(f,dz)=>[a[0]+f*w,a[1]+f*(b[1]-a[1])+.008+dz*.361,.59-dz]
    quad(top(0,.031),top(1,.031),top(1,.068),top(0,.068),i%2?thread:edge)
    quad(top(.5,.048),top(.699,.156),top(.5,.26),top(.301,.156),i%2?cloth:glint)
  }
  for(const s of [-1,1]) {
    const x=1.681*s
    const top=i=>clothCorner(s<0?0:9,i)
    const a=top(0),b=top(4)
    for (let i=0;i<4;i++) tri([x,2.177,-.19],top(i),top(i+1),edge)
    tri([x,2.177,-.19],a,[x,2.164,a[2]],edge)
    tri([x,2.177,-.19],b,[x,2.164,b[2]],edge)
    const cordX=x*.96
    beam([cordX,2.277,.567],[cordX,1.932,.567],.021,rope)
    post(cordX,1.89,.567,.045,.125,brass,.032,5)
    post(cordX,1.777,.567,.063,.108,edge,.019,5)
  }
  timber(0,.238,.28,2.933,.995,.86)
  timber(0,-.126,.707,2.96,.282,.037,tar)
  for (let i=0;i<5;i++) timber(0,.094+i*.136,.716,2.96,.128,.043,i%2?oak:'#83513e')
  for (let s=-1;s<=1;s++) timber(s*1.41,.369,.743,.094,.713,.052,worn)
  timber(0,.749,.315,3.13,.104,1.033,pine)
  box(0,.792,.845,3.166,.049,.045,worn)
  box(0,.661,.769,3.08,.048,.06,tar)
  // A patterned bunting with shop seal, worn fringe and hanging cords.
  const lower=(x,y)=>[x,y,.853]
  quad(lower(-.393,.25),lower(.393,.25),lower(.393,.812),lower(-.393,.812),edge,weave,[2,.45])
  tri(lower(-.393,.25),lower(.393,.25),lower(0,.134),edge)
  for (const s of [-1,1]) box(.355*s,.523,.856,.033,.566,.013,thread)
  sprite(0,.512,.871,.618,.468,badge(kit,trade))
  for (const s of [-1,1]) {
    const point=(t,down=0)=>[s*(.38+t*1.065),.689-Math.sin(t*Math.PI)*.092-down,.81]
    for(let k=0;k<7;k++) {
      const a=k/7,b=(k+1)/7
      quad(point(a,.022),point(b,.022),point(b),point(a),rope)
      if (k%2===0) tri(point(a),point(b),point((a+b)/2,.156),k===2?chalk:thread,undefined,null,.036)
    }
  }
  // A rear half-curtain frames the produce and shadows the supply shelf.
  timber(0,1.899,-.705,2.96,.068,.082)
  for(let i=0;i<7;i++) {
    const x0=-1.435+i*.41,x1=x0+.41
    const bottom=x=>[x,1.337+.126*Math.cos(x*3.77),-.627]
    const top=x=>[x,1.911,-.698]
    quad(bottom(x0),bottom(x1),top(x1),top(x0),i%2?cloth:edge,weave,[1,.426],[.046,.046,0,0])
    const rim=x=>[x,bottom(x)[1]+.05,-.626]
    quad(bottom(x0),bottom(x1),rim(x1),rim(x0),i%2?brass:thread,undefined,null,[.046,.046,.042,.042])
  }

  const tray=(cx,width)=>{
    timber(cx,.853,.479,width,.093,.594,walnut)
    for (const s of [-1,1]) {
      timber(cx,.931,.498+.27*s,width,.107,.043,pine)
      timber(cx+s*width*.473,.931,.498,.046,.112,.557,oak)
    }
    box(cx,.981,.775,width,.023,.038,worn)
    box(cx,.931,.797,.161,.092,.019,glint)
  }

  if(trade==='pear') {
    for (const s of [-1,0,1]) {
      tray(.958*s,.915)
      for (let i=0;i<9;i++) {
        const x=.958*s+(i%3-1)*.242+rr(-.03,.03)
        const z=i<6?i<3?.62:.36:.481
        frame(x,i<6?.908:1.07,z,rr(-1.5,1.5),rr(.925,1.11),()=>{
          const skin=s===-1?pick(['#ffc53d','#f39d24']):s===1?pick(['#cee353','#a7bb48']):pick(['#e8582f','#ff913a'])
          turn(kit,0,0,0,[[0,.065,skin],[.083,.134,skin],[.147,.107,skin],[.228,.053,glint],[.234,0]],5)
          tri([-.062,.129,.101],[-.051,.156,.083],[-.071,.154,.082],chalk)
          tri([-.034,.227,0],[.008,.3,-.055],[.124,.274,-.044],moss)
          tri([0,.194,0],[.011,.297,.02],[.021,.194,.03],walnut)
        })
      }
    }
  } else if(trade==='fish') {
    for(const s of [-1,1]) tray(s*.715,1.386)
    // Silver fresh fish lie on reed mats beside ready-to-wrap eels.
    for(let i=0;i<5;i++) {
      const x=-1.244+i*.267
      frame(x,.999,.508,rr(.12,.35),rr(.919,1.044),()=>{
        const mid=i%2?'#71bfc7':'#a8d8c4'
        const neck=[0,.044,.183],tail=[0,-.019,-.146]
        const side=[-.084,.038,.047],other=[.084,.038,.047]
        const dorsal=[0,.115,.064]
        for (const p of [side,other]) {
          tri(neck,p,dorsal,mid)
          tri(dorsal,p,tail,p===side?chalk:jade)
          tri(neck,p,tail,teal)
        }
        for (const s of [-1,1]) tri([0,.037,-.076],[s*.084,.018,-.241],[0,.018,-.193],'#70bcb2')
        tri([-.061,.08,.038],[0,.164,0],[.013,.056,-.072],teal)
        box(0,.086,.145,.035,.027,.029,tar)
      })
    }
    for(let j=0;j<4;j++) {
      const p=(k,dx=0,dy=0)=>[.164+k*.227,1.01+Math.sin(k*2.15+j)*.018+dy,
        .298+j*.126+Math.sin(j+1.14*k)*.045+dx]
      for(let k=0;k<5;k++) {
        beam(p(k),p(k+1),k===4?.048:.093,j%2?ochre:oak,.066)
        quad(p(k,-.02,.036),p(k+1,-.02,.036),p(k+1,.02,.036),p(k,.02,.036),worn)
      }
    }
    timber(.63,1.857,.024,1.483,.066,.088)
    for (const s of [-1,1]) beam([.601+s*.621,2.34,.021],[.618+s*.615,1.84,.021],.022,rope)
    for(let i=0;i<6;i++) {
      const x=.058+i*.223,base=1.808,dy=rr(.111,.174)
      const eel=i%2?ochre:'#b05b36'
      beam([x,base+.078,0],[x+.054*Math.sin(i),base-.057,.018],.021,glint)
      box(x+.054*Math.sin(i),base-.022,.018,.088,.108,.086,ochre)
      for(let j=0;j<4;j++) {
        const n=x+.054*Math.sin(j*1.51+i),m=x+.054*Math.sin((j+1)*1.51+i)
        const y=base-j*dy
        beam([n,y,.018],[m,y-dy,.018],j===3?.047:.075,eel)
        quad([m-.025,y-dy,.063],[m-.004,y-dy,.063],[n-.004,y,.063],[n-.025,y,.063],j===3?oak:worn)
      }
    }
    quad([-1.422,.644,.083],[-.796,.971,.147],[-.341,1.636,.186],[-1.407,1.976,.259],white,fishnet(kit),[3,4])
    frame(-1.249,0,-.413,0,.87,()=>keg(kit))
  } else if(trade==='pots') {
    // Glazed pitchers. The two-tone handles have a hole for a boat-string.
    for (let i=0;i<9;i++) {
      const x=i<5?(i-2)*.559:(i-6.5)*.558
      frame(x,.804,i<5?.119:.594,rr(-.52,.52),i<5?rr(.94,1.13):rr(.72,.88),()=>{
        const glaze=pick([jade,teal,'#c5553e',wine,pine])
        turn(kit,0,0,0,[[0,.144,glaze],[.166,.255,glaze],[.274,.247,chalk],
          [.321,.233,glaze],[.409,.132,glaze],[.507,.128,worn],
          [.53,.158,chalk],[.53,.107,tar],[.478,.091,tar],[.478,0]],8)
        for(const s of [-1,1]) {
          const a=[.145*s,.424,0],b=[.321*s,.396,0],d=[.236*s,.189,0],e=[.352*s,.278,0]
          const rim=p=>[p[0]-.043*s,p[1]-.026,0]
          quad(a,b,rim(b),rim(a),ochre)
          quad(b,e,rim(e),rim(b),glaze)
          quad(e,d,rim(d),rim(e),glaze)
        }
      })
    }
  } else {
    for(const s of [-1,1]) {
      tray(.718*s,1.372)
      for(let i=0;i<7;i++) {
        const x=s*.716+((i<4?i:i-3.5)-1.5)*.301
        frame(x,i<4?.921:1.098,.501,rr(-.209,.209),rr(.88,1.093),()=>{
          const crust=pick(['#e98b33','#c9742a','#ffaf47'])
          turn(kit,0,0,0,[[0,.121,crust],[.081,.137,crust],[.163,.114,'#ffbb53'],[.186,.09,'#ffc36b'],[.19,0]],8,2.141)
          for (let j=-1;j<=1;j++) {
            const z=j*.095
            tri([-.081,.184,z-.047],[.079,.185,z+.022],[.026,.197,z+.061],oak)
            tri([-.079,.187,z-.058],[.077,.188,z+.008],[.026,.2,z+.039],chalk)
          }
        })
      }
    }
    timber(0,1.048,-.462,2.813,.086,.369,pine)
    for (let i=0;i<9;i++) {
      const x=-1.148+i*.281
      turn(kit,x,1.091,-.445,[[0,.082,pick([wine,teal,ochre])],[.251,.121,brass],
        [.31,.047,moss],[.363,.037,pine],[.403,0]],5)
    }
    for(const s of [-1,1]) timber(1.341*s,.556,-.467,.079,1.094,.17,oak)
  }
}

function lantern(kit) {
  const {post,box,beam,glow}=kit
  box(0,1.424,0,.143,2.853,.143,walnut,oakGrain(kit))
  box(0,.198,0,.232,.672,.232,iron)
  for (const y of [.134,.52,2.705]) box(0,y,0,.266,.063,.265,brass)
  beam([.044,2.085,0],[.547,2.681,0],.073,oak)
  box(.226,2.787,0,1.076,.113,.149,tar)
  post(0,2.94,0,.126,.206,brass,.012,5)
  box(.654,2.671,0,.032,.249,.029,rope)
  // A bamboo hoop under each fold of paper, warm core peeking through.
  turn(kit,.654,1.812,0,[[0,.072,tar],[.081,.114,rust],[.172,.201,'#ffb33c'],
    [.293,.255,'#ffdd76'],[.483,.251,'#fff4aa'],[.615,.207,'#ffa53c'],
    [.703,.137,iron],[.766,.155,brass],[.781,0]],8)
  post(.654,1.758,0,.045,.133,rust,.02,5)
  for(const y of [1.971,2.385]) {
    const r=y<2?.209:.228
    turn(kit,.654,y,0,[[0,r,oak],[.024,r]],8)
  }
  glow(.654,2.196,.128,1.12,'#ffc05e',.63)
}

// A five-pixel cap height stays sharp on the signposts at walking distance.
const glyphs={
 A:'25755',B:'65656',C:'34443',D:'65556',E:'74647',F:'74644',G:'34553',
 H:'55755',I:'72227',J:'71152',K:'55655',L:'44447',M:'57755',N:'57775',
 O:'25552',P:'65644',Q:'25573',R:'65655',S:'34216',T:'72222',U:'55557',
 V:'55552',W:'55775',X:'55255',Y:'55222',Z:'71247',' ':'00000'
}
function label(c,name,x,y,col) {
  x=Math.round(x-name.length*2)
  c.fillStyle=col
  for(const glyph of name.toUpperCase()) {
    const lines=glyphs[glyph]||glyphs[' ']
    for(let j=0;j<5;j++) for(let i=0;i<3;i++) if(lines[j]&(4>>i)) c.fillRect(x+i,y+j,1,1)
    x+=4
  }
}
function signPost(kit,text) {
  const {post,box,quad,texture}=kit
  const boards=['<Wick End','>Latch','>Ferry'].map((fallback,i)=>{
    const raw=(Array.isArray(text)?text[i]:i?'':text)||fallback
    return [raw.startsWith('<')?-1:raw.startsWith('>')?1:i?1:-1,raw.replace(/^[<>]/,'').slice(0,10)]
  })
  // The three labels live in one material. Pitch the lettering back
  // slightly so it faces the player's eye. A board behind each
  // painted face gives these cutouts thickness from the path above.
  const faces=texture('quay-way-'+JSON.stringify(boards),54,42,c=>{
    for(const [i,[dir,name]] of boards.entries()) {
      const y=i*14
      for(let j=0;j<11;j++) {
        const ext=5-Math.abs(5-j),x=dir>0?4:5-ext
        c.fillStyle=j===0?glint:j===10?tar:oak
        c.fillRect(x,y+j,44+ext,1)
        if(j<2||j>8) continue
        c.fillStyle=[teal,walnut,wine][i]
        c.fillRect(x+1,y+j,42+ext,1)
      }
      label(c,name,27-dir,y+3,chalk)
      c.fillStyle=glint
      if (name.length<10) c.fillRect(dir<0?46:6,y+5,2,1)
      // The black rush is the kilners' road mark.
      if (name.toLowerCase().startsWith('wick')) {
        c.fillStyle='#211429'
        c.fillRect(42,y+4,2,4)
        c.fillRect(42,y+7,1,3)
      }
    }
  })
  box(0,1.226,0,.173,2.45,.162,oak,oakGrain(kit))
  box(0,.2,0,.238,.702,.218,iron)
  for (const h of [.21,.513,1.066,2.378]) box(0,h,0,.257,.053,.239,brass)
  post(0,2.509,0,.149,.156,brass,.021,5)
  for (let i=0;i<3;i++) box(0,2.163-i*.465,.112,1.374,.294,.12,walnut)
  quad([-.893,.952,.293],[.893,.952,.293],[.893,2.352,.179],[-.893,2.352,.179],white,faces)
}

function tablet(kit,oar) {
  const {post,sprite,box,texture}=kit
  const sign=texture(oar?'quay-knotted':'quay-brass',64,48,c=>{
    for(let y=0;y<48;y++) {
      for (const [rx,ry,col] of [[32,24,tar],[31,23,brass],[30,22,glint],[29,21,oak],[28,20,oar?teal:'#d89c4d']]) {
        const w=Math.round(rx*Math.sqrt(Math.max(0,1-((y-23.5)/ry)**2)))
        c.fillStyle=col
        c.fillRect(32-w,y,2*w,1)
      }
    }
    if (!oar) {
      label(c,'LATCH',32,8,tar)
      label(c,'FARES',32,15,tar)
      for(const s of [-1,1]) {
        c.fillStyle=walnut
        c.fillRect(31+s*20,18,2,2)
        for(let i=0;i<6;i++) {
          c.fillStyle=i===5?'#ac6b32':oak
          c.fillRect(26+(s<0?-11:11),23+i*2,11-i%3,1)
        }
        c.fillStyle=glint
        c.fillRect(31+s*20,17,2,1)
        c.fillRect(18,21,28,1)
      }
      // An empty half-fare cut into the polished board. Its notched tab
      // matches the token on the tavern gable and the one Tavi carries.
      for(let j=-6;j<=6;j++) {
        const w=Math.floor(Math.sqrt(40-j*j)),x=34+(Math.abs(j)<2?2:0)
        c.fillStyle=glint
        c.fillRect(33-w,32+j,w+3,1)
        c.fillStyle=tar
        c.fillRect(33-w,31+j,x-33+w,1)
      }
      c.fillStyle=brass
      c.fillRect(29,30,2,2)
      return
    }
    for(const s of [-1,1]) {
      c.fillStyle=glint
      for(let i=0;i<18;i++) {
        const x=32+s*(i-9)
        c.fillRect(x-1,i+6,2,2)
        if(i>10) c.fillRect(x-2,i+6,4,4)
      }
      c.fillRect(31+s*16,18,2,2)
      c.fillStyle=chalk
      c.fillRect(31+s*21,23,2,2)
      for (let x=0;x<13;x++) c.fillRect(32+s*x,36+Math.round(1.15*Math.sin(x)),1,1)
    }
    for (const r of [4,3,2]) {
      c.fillStyle=[tar,glint,brass][r-2]
      c.beginPath();c.arc(32,15,r,0,tau);c.fill()
    }
    label(c,'KNOTTED OAR',32,28,chalk)
  })
  for(const s of [-1,1]) {
    const x=s*(oar?.776:.521)
    box(x,oar?1.388:.601,0,.111,oar?2.775:1.197,.154,walnut,oakGrain(kit))
    box(x,.161,0,.157,.507,.224,iron)
    box(x,.398,0,.174,.058,.231,brass)
    if (oar) {
      post(x,2.816,0,.116,.239,brass,.013,6)
      box(s*.415,2.497,0,.038,.339,.052,brass)
    }
  }
  if(oar) box(0,2.689,0,1.821,.135,.168,oak)
  sprite(0,oar?1.949:1.096,.09,1.45,1.09,sign)
}

function prices(kit) {
  const {box,beam,quad,tri,frame}=kit
  const grain=oakGrain(kit)
  const x0=-.483,x1=.483
  const board=kit.texture('quay-tide-marks',42,35,c=>{
    c.fillStyle='#1c3240'
    c.fillRect(0,0,42,35)
    for (let i=0;i<28;i++) {
      c.fillStyle=i%2?'#273a45':'#2e4351'
      c.fillRect((i*17)%42,i*11%34,4+i%9,1)
    }
    for (const [i,name] of ['PEAR','EEL','LOAF'].entries()) {
      const y=i*7+3
      label(c,name,11,y,chalk)
      c.fillStyle=glint
      for (let j=0;j<[2,4,1][i];j++) c.fillRect(21+j*2,y,1,5)
    }
    // Yesterday's tide has washed off the chalk below this line.
    c.fillStyle='#334855'
    c.fillRect(0,27,42,8)
    for(let i=0;i<42;i++) {
      c.fillStyle='#8bb9ab'
      c.fillRect(i,25+Math.round(Math.sin(i)),1,1)
      c.fillStyle='#617788'
      if(i%6<3)c.fillRect(i,27+Math.round(Math.sin(i)),1,1)
    }
    c.fillStyle=tar
    c.fillRect(31,9,10,17)
    c.fillStyle=chalk
    c.fillRect(30,8,10,17)
    c.fillStyle=oak
    for(let j=0;j<4;j++) c.fillRect(31,13+j*3,6-j%3,1)
    c.fillStyle=rust
    c.fillRect(34,7,3,3)
  })
  frame(0,0,.061,.031,.86,()=>freight(kit))
  for (const s of [-1,1]) {
    beam([s*.363,.211,-.218],[s*.363,1.47,-.371],.084,oak,.09,grain)
    beam([s*.475,.631,-.119],[s*.475,1.43,-.264],.057,worn,.088,grain)
  }
  box(0,.635,-.113,.994,.076,.08,oak,grain)
  box(0,1.446,-.261,1.026,.082,.101,pine,grain)
  quad([x0,.641,-.134],[x1,.641,-.134],[x1,1.416,-.265],[x0,1.416,-.265],white,board)
  box(0,.624,.16,.778,.056,.413,walnut,grain)
  box(0,.685,.359,.769,.085,.034,worn,grain)
  for (let i=0;i<6;i++) {
    const x=(i%3-1)*.234,z=i>2?.231:.051
    const skin=i%2?'#e7a62b':'#c7bc47'
    turn(kit,x,.643,z,[[0,.049,skin],[.079,.126,skin],[.202,.063,glint],[.215,0]],6)
    tri([x,.843,z],[x+.02,.919,z],[x-.086,.898,z-.03],moss)
  }
}

// A keel-shaped nameboard mounted flush to the sill above the barge door.
// Centred on its anchor, unlike the freestanding sign on the path below.
function emblem(kit) {
  const {box,beam,sprite}=kit
  const face=kit.texture('quay-sill',88,20,c=>{
    const letter={
      K:[17,18,20,24,20,18,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],
      T:[31,4,4,4,4,4,4],E:[31,16,16,30,16,16,31],D:[30,17,17,17,17,17,30],
      A:[14,17,17,31,17,17,17],R:[30,17,17,30,20,18,17]
    }
    for(let i=0;i<88;i++) {
      const end=Math.min(i,87-i)
      const inset=Math.max(0,4-Math.floor(end*.55))+
        Math.max(0,2-Math.floor(end/11))
      for(const [j,color] of [tar,brass,glint,oak,'#173144',teal].entries()) {
        c.fillStyle=color
        const h=20-2*(j+inset)
        if(h>0)c.fillRect(i,j+inset,1,h)
      }
    }
    for(const s of [-1,1]) {
      c.fillStyle=glint
      c.fillRect(43+s*36,8,2,3)
      c.fillStyle=chalk
      c.fillRect(42+s*36,9,4,1)
    }
    const word='KNOTTED OAR'
    for(const [offset,col] of [[1,tar],[0,'#ffdc87']]) {
      c.fillStyle=col
      for (let k=0;k<word.length;k++) {
        const run=letter[word[k]]
        if(!run)continue
        for(let j=0;j<7;j++) for(let i=0;i<5;i++) {
          if(run[j]&(16>>i)) c.fillRect(12+i+6*k,6+j+offset,1,1)
        }
      }
    }
  })
  box(0,0,-.048,2.655,.368,.075,tar,oakGrain(kit))
  for (const s of [-1,1]) {
    beam([s*1.13,-.159,-.047],[s*1.573,-.012,-.047],.07,walnut)
    beam([s*1.13,.159,-.047],[s*1.573,.012,-.047],.07,walnut)
  }
  sprite(0,0,0,3.214,.769,face)
}

// Halfpenny's older cousins. Stations follow the rising keel and the
// gunwale separately to give the bow and stern different silhouettes.
function skiff(kit,seed) {
  const {quad,box,beam,tri,frame}=kit
  const grain=oakGrain(kit)
  const [paint,shadow]=[[jade,teal],[rust,wine],['#52649c','#253b60']][Math.abs(seed%3)]
  const hull=[
    [-2.218,.041,.811],[-1.91,.361,.654],[-1.511,.6,.547],
    [-1.036,.758,.486],[-.43,.846,.456],[.25,.837,.454],
    [.89,.781,.479],[1.512,.616,.541],[1.917,.437,.612],[2.147,.295,.675]
  ]
  function bent([z,w,h],side) {
    const v=(width,y)=>[side*width*w,y,z]
    return [
      v(.59,-.24),v(.827,.034),v(.865,.085),v(.936,h*.528),
      v(.971,h*.629),v(.957,h*.644),v(.994,h-.087),v(1.02,h-.058),
      v(1.02,h),v(.885,h),v(.885,h-.097),v(.744,.129)
    ]
  }
  const strips=[tar,chalk,shadow,paint,glint,paint,walnut,oak,paint,oak,pine]
  for (const side of [-1,1]) {
    let prev
    for(const station of hull) {
      const p=bent(station,side)
      if(prev) for (let i=0;i<strips.length;i++) {
        quad(prev[i],p[i],p[i+1],prev[i+1],strips[i],i>6?grain:undefined,[.28,.17])
      }
      if (prev) {
        const arc=(section,d)=>[section[8][0]+d*(section[9][0]-section[8][0]),section[8][1]+.003,section[8][2]]
        quad(arc(prev,.03),arc(p,.03),arc(p,.242),arc(prev,.242),glint)
      }
      prev=p
    }
  }
  const align=(station,s,w,y)=>[s*w*station[1],y,station[0]]
  for (let i=1;i<hull.length;i++) {
    const a=hull[i-1],b=hull[i]
    for(let n=-3;n<4;n++) {
      const point=(a,k)=>align(a,1,.223*k,.129)
      quad(point(b,n-.48),point(b,n+.48),point(a,n+.48),point(a,n-.48),
           n%2?oak:pine,grain,[.28,.15])
    }
    quad(align(a,-1,.6,-.232),align(a,1,.6,-.232),align(b,1,.6,-.232),align(b,-1,.6,-.232),tar)
  }
  for(const end of [hull[0],hull[hull.length-1]]) {
    const l=bent(end,-1),r=bent(end,1)
    for (let i=0;i<8;i++) quad(l[i],r[i],r[i+1],l[i+1],strips[i])
    beam(l[8],r[8],.088,brass)
  }
  for(const [w,h,z] of [[1.166,.398,-1.179],[1.488,.377,.096],[1.174,.406,1.257]]) {
    box(0,h,z,w,.074,.293,pine,grain)
    box(0,h-.071,z,w*.987,.073,.231,walnut)
    for(const s of [-1,1]) {
      box(s*w*.42,h+.038,z,.06,.013,.269,brass)
      beam([s*w*.412,.106,z],[s*w*.526,h,z],.082,oak)
    }
  }
  // Rubbed brass oarlocks and paddles tucked across the benches.
  for (const s of [-1,1]) {
    const x=s*.801
    box(x,.476,-.201,.13,.084,.118,brass)
    for(const k of [-1,1]) box(x+.05*k,.536,-.201,.031,.097,.106,iron)
    frame(.325*s,.469,.015,.097*s,1,()=>{
      beam([0,0,-1.418],[0,0,.619],.054,worn)
      beam([0,0,-1.29],[0,0,-1.124],.062,walnut)
      const rim=(w,z,dy)=>[w,dy,z]
      for(const k of [-1,1]) {
        const e=z=>.136*k*(z>.86?1:.223)
        for (const [z,Z,c] of [[.612,.919,oak],[.919,1.281,paint],[1.281,1.333,brass],[1.333,1.526,shadow]]) {
          quad(rim(e(z),z,.008),rim(e(Z),Z,.008),rim(0,Z,.041),rim(0,z,.041),c)
        }
      }
    })
  }
  // Bow finial carved like a reedbird. Weather strips stream from its neck.
  beam([0,.493,-2.018],[0,.986,-2.203],.109,walnut)
  beam([0,.936,-2.192],[0,1.097,-2.108],.121,brass)
  beam([0,1.092,-2.11],[0,1.137,-2.267],.101,glint)
  tri([0,1.119,-2.2],[0,1.182,-2.249],[0,1.092,-2.388],brass)
  for(const s of [-1,1]) {
    const x=s*.061
    box(x,1.106,-2.175,.021,.032,.033,tar)
    quad([x,.781,-2.195],[x,.819,-2.155],[x,.667,-1.856],[x,.608,-1.778],
         s<0?rust:brass,undefined,null,.089)
    const a=bent(hull[1],s),b=bent(hull[2],s)
    beam(a[9],b[11],.04,rope)
  }
  coil(kit,.058,.14,.802,.311)
  if (seed%2) frame(.06,.135,-1.588,.01,.694,()=>keg(kit))
  else frame(0,.135,-1.517,.023,.791,()=>freight(kit))
  // Floating corks keep a net from sinking under its own weight.
  const net=fishnet(kit)
  for(const s of [-1,1]) {
    const corner=(f,g)=>[s*f,.515-.338*g,1.327+.457*g]
    quad(corner(.42,1),corner(0,1),corner(0,0),corner(.477,0),white,net,[1.75,2])
    for(const i of [1,3]) box(i*.125*s,.523,1.33,.107,.073,.081,i===1?rust:rope)
  }
}

function noteBoat(kit) {
  const {tri,quad}=kit
  // Opposing folds with a tiny vermilion company stamp on the paper.
  const nose=[0,.144,-.339],tail=[0,.14,.315],pleat=[0,.239,-.034]
  for(const s of [-1,1]) {
    const p=[s*.112,.087,-.061],q=[s*.106,.084,.088]
    const l=[s*.078,-.021,-.137],r=[s*.071,-.021,.136]
    const paper=s<0?chalk:'#fff8de'
    tri(l,p,nose,paper)
    quad(l,r,q,p,paper)
    tri(r,tail,q,paper)
    tri(p,nose,pleat,'#dfbb97')
    tri(pleat,tail,q,'#edcb92')
    tri(p,q,pleat,paper)
    quad([s*.112,.026,-.035],[s*.113,.026,.026],[s*.118,.071,.026],[s*.118,.071,-.035],rust)
  }
}

// Sheaves are mounted on the X axis. A stepped brass ring, dark grooves
// and spokes on both sides make the two wheels readable in silhouette.
function sheave(kit,y,z,r) {
  const {quad,tri,box}=kit
  for(const s of [-1,1]) {
    const off=(u,scale,x=.072)=>[x*s,y+Math.sin(u)*r*scale,z+Math.cos(u)*r*scale]
    for(let j=0;j<12;j++) {
      const u=tau*j/12,v=tau*(j+1)/12
      quad(off(u,.813),off(v,.813),off(v,1),off(u,1),brass)
      quad(off(u,1),off(v,1),off(v,1,0),off(u,1,0),iron)
      quad(off(u,.813),off(v,.813),off(v,.813,0),off(u,.813,0),walnut)
      if (j%2===0) tri(off(u+.081,.818),off(v-.076,.818),off(u,0),worn)
    }
  }
  box(0,y,z,.637,.119,.119,iron)
  for (const s of [-1,1]) box(s*.315,y,z,.055,.144,.145,brass)
}
function crane(kit) {
  const {beam,box,quad,post,tri}=kit
  const map=oakGrain(kit)
  const brace=(a,b,w,c=oak,d=w)=>beam(a,b,w,c,d,map)
  box(0,1.849,0,.341,3.696,.33,oak,map)
  box(0,.089,0,1.177,.192,1.119,iron)
  for(const y of [.276,1.231,2.774,3.512]) box(0,y,0,.48,.147,.476,iron)
  for(const y of [.39,1.18,3.591]) box(0,y,0,.448,.056,.452,brass)
  post(0,3.749,0,.273,.218,brass,.049,6)
  for(const s of [-1,1]) {
    for (const j of [-1,1]) {
      brace([s*.465,.136,j*.435],[s*.091,1.218,j*.077],.157,walnut)
      box(s*.464,.21,j*.447,.201,.115,.204,brass)
    }
    const x=s*.177
    brace([x,1.211,0],[x,2.688,2.204],.104,pine,.141)
    brace([x,2.165,-.565],[x,3.144,3.766],.143,oak,.211)
    brace([x,2.261,-.573],[x,3.236,3.748],.068,pine,.067)
    beam([x,2.164,0],[x,2.685,2.053],.066,iron)
    beam([x*.6,3.478,-.166],[x*.8,3.196,3.324],.035,rope)
    box(x,2.346,.158,.171,.307,.136,iron)
    box(x,2.823,2.279,.218,.349,.143,iron)
    box(x,3.083,3.463,.183,.315,.092,brass)
  }
  for (const z of [.624,1.624,2.641,3.486]) box(0,2.283+.227*z,z,.441,.102,.092,walnut)
  sheave(kit,1.661,.246,.489)
  sheave(kit,3.21,3.616,.268)
  beam([0,1.817,.715],[0,3.443,3.511],.039,rope)
  beam([0,3.213,3.884],[0,1.665,3.884],.042,rope)
  box(.386,1.493,.246,.085,.401,.091,iron)
  box(.523,1.328,.246,.297,.083,.091,pine)
  // Lobster pot. The dark inner hoop remains visible through the cane.
  const z=3.883
  const net=fishnet(kit)
  for (const h of [.307,.367,.849,.936]) {
    const r=h>.8?.385:.498
    turn(kit,0,h,z,[[0,r,walnut],[.034,r+.007,pine],[.056,r-.023]],10)
  }
  for(let j=0;j<10;j++) {
    const u=tau*j/10,v=tau*(j+1)/10
    const knot=(a,h,r)=>circle(0,h,z,a,r)
    const a=knot(u,.331,.474),b=knot(v,.331,.474)
    const c=knot(v,.956,.372),d=knot(u,.956,.372)
    quad(a,b,c,d,white,net,[1.14,2.71])
    quad(d,c,knot(v,.684,.13),knot(u,.684,.13),white,net,[1,1.5])
    tri(a,b,[0,.331,z],walnut)
    beam(a,d,.028,oak)
    if (j%2===0) beam(d,[0,1.68,z],.022,rope)
  }
  post(0,1.658,z,.095,.134,iron,.049,7)
  post(0,1.762,z,.069,.091,brass,.05,7)
}

export function prop(kit,{type,text,seed=0}) {
  if (Object.hasOwn(trades,type)) return stall(kit,type)
  switch (type) {
    case 'barrel': return keg(kit)
    case 'crate': return freight(kit)
    case 'cargo': return load(kit)
    case 'mooring': return mooring(kit)
    case 'lantern': return lantern(kit)
    case 'sign': return signPost(kit,text)
    case 'plaque': return tablet(kit,false)
    case 'oar': return tablet(kit,true)
    case 'emblem': return emblem(kit)
    case 'prices': return prices(kit)
    case 'boat': return skiff(kit,seed)
    case 'paper': return noteBoat(kit)
    case 'crane': return crane(kit)
  }
}
