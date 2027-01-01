// The intake spoons are tied to the hoop that once held the kiln together.
// The cracked shell on the other side of the yard shows what the hoop was for.
const {PI,sin,cos,abs,hypot,round,floor,min,max}=Math
const turn=2*PI
const white='#ffffff',soot='#211c2b',pitch='#352437',scoria='#502e37',clinker='#864033'
const cedar='#aa5a39',beech='#e29c59',rush='#ffeead',patina='#387875'
const amber='#f39034',copper='#b26134',flax='#f5c969',whet='#ffedaa',cold='#26394c'

function surfaces({texture,rr,pick}) {
  const tile=(id,w,h,paint)=>texture('burner-'+id,w,h,c=>{
    const block=(x,y,width,height,ink)=>{
      c.fillStyle=ink
      c.fillRect(round(x),round(y),round(width),round(height))
    }
    paint(block,w,h)
  })
  const firebrick=tile('clinker',192,160,(p,w,h)=>{
    p(0,0,w,h,'#592e36')
    for(let y=0;y<h;y+=8) {
      for(let x=-(y%16?8:0);x<w;x+=16) {
        const faces=['#a35438','#cc6644','#b15746','#af6544','#b84f31','#c6714b','#bb6041','#914440']
        const color=pick(faces)
        p(x,y,15,7,color)
        p(x+1,y,13,1,'#ffcc775a')
        p(x,y+1,1,4,'#ffba6742')
        p(x+1,y+6,13,1,'#4f243644')
        if(rr(0,1)<.33) p(x+rr(0,10),y+5,4,2,'#2a1a3b57')
        if(rr(0,1)<.08) p(x+rr(0,12),y,2,2,'#523446')
        if(rr(0,1)<.2) p(x+rr(1,10),y+rr(1,4),5,1,'#fee09942')
        for(let j=0;j<7;j++) p(x+rr(0,14),y+rr(0,6),rr(.6,3),1,pick(['#fff5c31a','#320b312b','#341e2e27']))
      }
    }
    for(let j=0;j<42;j++) {
      const x=rr(0,w),y=rr(0,h)
      for(let i=0;i<18;i++) p(x+rr(-7,7),y+rr(-5,5),rr(2,5),rr(1,4),'#20102517')
    }
  })
  const ware=tile('wear',64,64,p=>{
    p(0,0,64,64,'#f3e8de')
    for(let j=0;j<320;j++) {
      p(rr(0,64),rr(0,64),rr(1,8),rr(1,2),pick(['#a5859757','#ffc9946f','#fff7da97','#793e562b']))
    }
    for(let j=0;j<6;j++) {
      const x=rr(0,64),y=rr(0,64)
      p(x,y,4,2,'#947e89')
      p(x,y+2,5,1,'#fffef3')
    }
  })
  // Three colours of lichen. The rusty red dots are fruiting bodies.
  const moss=tile('moss',72,56,p=>{
    for(let n=0;n<55;n++) {
      const a=rr(0,turn),r=rr(.16,.91)
      const x=36+29*r*cos(a),y=28+20*r*sin(a)
      for(let j=0;j<13;j++) {
        const u=x+rr(-6,6),v=y+rr(-5,5)
        p(u-1,v-1,5,5,'#2c3430')
        p(u,v,4,3,pick(['#476240','#81923e','#6d833c','#688355']))
        p(u,v-1,3,1,pick(['#93af59','#b7c25a','#eed35e','#75a463']))
        if(rr(0,1)<.03) p(u,v-1,2,2,'#ef732f')
      }
    }
  })
  const wicker=tile('wicker',32,16,p=>{
    p(0,0,32,16,'#643332')
    for(let v=0;v<16;v+=4) for(let u=0;u<32;u+=4) {
      const layer=(u+v)%8
      p(u,v,3,3,layer?beech:'#ac613b')
      p(u,v+1,3,1,layer?'#ffdd8b':'#d78543')
      p(u,v+3,3,1,'#58343a')
    }
  })
  return {firebrick,ware,moss,wicker}
}

const around=(angle,y,r)=>[sin(angle)*r,y,cos(angle)*r]
// Use continuous vertical UVs along each burnt course. Vary the number
// of repeats around the dome as its circumference narrows.
function lathe(kit,profile,count=32) {
  let v=0
  for(let k=1;k<profile.length;k++) {
    const [y,r,color,map,arc]=profile[k-1],[Y,R]=profile[k]
    const V=v+hypot(Y-y,R-r)*36/(map?.image.height||36)
    const reps=map?max(1,round(PI*(r+R)*36/map.image.width)):1
    for(let i=0;i<count;i++) {
      const a=turn*i/count,b=turn*(i+1)/count
      if(arc && !arc(i,count)) continue
      kit.quad(around(a,y,r),around(b,y,r),around(b,Y,R),around(a,Y,R),color,map,[reps*i/count,v,reps*(i+1)/count,V])
    }
    v=V
  }
}

// The pressure gauge is a glazed eye. Each point is expressed in its
// own plane, pitched forward along the slope of the dome.
function gauge(kit) {
  const {quad,tri,beam,glow}=kit
  const pt=(x,y,d)=>[x,3.33+.797*y+.604*d,2.234-.604*y+.797*d]
  const polar=(a,r,d)=>pt(r*sin(a),r*cos(a),d)
  const levels=[
    [1.02,-.33,scoria],[1.026,.025,copper],[.976,.085,flax],[.926,.097,amber],
    [.878,.115,patina],[.78,.144,cold],[.737,.12,pitch],[.615,.124,amber],
    [.573,.188,whet],[.536,.19,copper],[.487,.138,'#163041'],[.423,.148,'#3d9b91'],
    [.369,.157,'#1f6869'],[.234,.194,pitch],[.172,.195,soot]
  ]
  for(let i=0;i<40;i++) {
    const a=turn*i/40,b=a+turn/40
    for(let j=0;j<levels.length-1;j++) {
      const [r,d,col]=levels[j],[R,D]=levels[j+1]
      const ink=j===11&&i%2?'#fcb149':col
      quad(polar(a,r,d),polar(b,r,d),polar(b,R,D),polar(a,R,D),ink)
    }
    tri(polar(a,.172,.195),polar(b,.172,.195),pt(0,0,.22),soot)
    if(i%2===0) {
      const p=(dx,r)=>polar(a+dx,r,.17)
      quad(p(-.018,.86),p(.018,.86),p(.018,.776),p(-.018,.776),i%4?amber:whet)
      if(i%4===0) {
        const q=(dx,r)=>polar(a+dx,r,.19)
        quad(q(0,.77),q(.048,.706),q(0,.648),q(-.048,.706),flax)
      }
    }
  }
  for(const side of [-1,1]) {
    for(let j=-3;j<=3;j++) {
      const a=side*PI/2+j*.216, reach=abs(j)===3?.022:[.555,.303,.202][abs(j)]
      tri(polar(a-.085,.996,.045),polar(a+.085,.996,.045),polar(a,1.016+reach,-.027),copper)
      tri(polar(a,.995,.077),polar(a-.065,1,.064),polar(a,1.015+reach,-.013),flax)
    }
  }
  beam(pt(-.098,.18,.267),pt(-.173,.217,.257),.072,'#ffffeb')
  tri(pt(.03,.193,.26),pt(.079,.222,.254),pt(.057,.263,.26),rush)
  glow(0,3.43,2.48,.96,'#69fbe1',.16)
}

// The loading arch has depth, a soot-darkened tapered throat and an iron
// slide gate. The clear floor below the gate holds the last, spent charge.
function hatch(kit,m) {
  const {quad,tri,box,beam,rr,pick}=kit
  // Return bricks close the triangular reveals beside the keystone.
  box(0,1.66,2.245,2.151,1.179,.273,white,m.firebrick)
  const p=(a,r,z)=>[r*cos(a),1.11+r*sin(a),z]
  const arch=[cold,clinker,'#ac5944',copper,'#ad654b']
  for(let i=0;i<15;i++) {
    const a=i*PI/15,b=(i+1)*PI/15
    quad(p(a,.869,2.773),p(b,.869,2.773),p(b,.82,2.419),p(a,.82,2.419),scoria,m.ware)
    tri([0,1.11,2.419],p(a,.824,2.419),p(b,.824,2.419),soot)
    const z=2.91+rr(0,.06),h=i===7?1.32:1.207+rr(-.028,.045)
    quad(p(a,.86,z),p(b,.86,z),p(b,h,z),p(a,h,z),i===7?amber:pick(arch),m.ware)
    quad(p(a,.86,z),p(a,h,z),p(a,h,2.18),p(a,.86,2.18),scoria)
    quad(p(a,h,z),p(b,h,z),p(b,h,2.18),p(a,h,2.18),i===7?flax:pick(arch),m.ware)
    quad(p(a,.86,z),p(b,.86,z),p(b,.86,2.274),p(a,.86,2.274),pitch)
    quad(p(a,.861,z+.022),p(b,.861,z+.022),p(b,.934,z+.022),p(a,.934,z+.022),i%3===1?amber:copper)
  }
  box(0,.478,2.385,1.776,1.293,.069,soot)
  for(const side of [-1,1]) {
    for(let k=0;k<5;k++) {
      box(side*1.032,.972-k*.274,2.562,.355,.264,.741+rr(0,.042),pick(arch),m.ware)
    }
    box(side*.899,.5,2.967,.075,1.208,.067,copper)
    box(side*.788,.49,2.746,.071,1.348,.12,cold)
    for(const y of [.155,.628,1.026]) box(side*.898,y,3.008,.067,.067,.057,flax)
  }
  for(let i=-3;i<=3;i++) {
    const x=i*.184,top=1.082+Math.sqrt(.775**2-x*x)
    beam([x,top,2.686],[x,1.101,2.686],.057,cold)
    tri([x-.055,1.106,2.702],[x+.055,1.106,2.702],[x,.982,2.702],cold)
  }
  box(0,1.188,2.716,1.636,.126,.104,cold)
  box(0,1.246,2.779,1.635,.033,.038,copper)
  box(0,.042,2.612,1.69,.129,.88,'#5e5360',m.ware)
  for(let n=0;n<38;n++) {
    const x=rr(-.72,.72),r=rr(.055,.136),y=.098+r*.97+max(0,.127-abs(x)*.21)
    const z=rr(2.468,2.821)
    kit.frame(x,y,z,rr(0,PI),r,()=>{
      box(0,-.356,0,1.54,1.56,1.233,pick([pitch,soot,cold,'#33273b']),m.ware)
      quad([-.68,.43,.516],[.36,.43,.516],[.612,.43,-.26],[-.108,.43,-.519],n%4?'#595268':'#7f777f')
    })
  }
}

function band(kit,y,r,count) {
  lathe(kit,[[y-.08,r-.06,pitch],[y-.061,r+.028,patina],[y+.079,r+.028,amber],[y+.115,r-.066]],48)
  for(let j=0;j<count;j++) {
    const a=j*turn/count
    kit.frame(...around(a,y,r+.031),a,1,()=>{
      kit.box(0,0,0,.093,.112,.05,copper)
      kit.box(0,.016,.033,.059,.056,.034,flax)
    })
  }
}

function cowl(kit,m) {
  const {beam,post,frame,box}=kit
  lathe(kit,[[4.62,.846,clinker,m.ware],[4.716,.964,copper],[4.823,.956,flax],
    [4.875,.891,white,m.firebrick],[5.06,.799,cold],[5.34,.653,soot],[5.777,.678]],24)
  for(let j=0;j<12;j++) {
    const a=turn*j/12
    frame(...around(a,5.394,.711),a,1,()=>{
      box(0,0,0,.121,.71,.16,patina)
      box(0,0,.091,.037,.571,.026,flax)
    })
  }
  lathe(kit,[[5.518,.68,pitch],[5.597,1.073,copper],[5.683,1.099,whet],[5.75,.937,patina,m.ware],
    [5.88,.609,'#366467',m.ware],[6.132,.179,amber],[6.21,.073]],24)
  for(let j=0;j<12;j++) {
    const angle=turn*j/12
    const point=(h,r)=>around(angle,h,r)
    beam(point(5.687,1.09),point(5.914,.602),.05,amber)
    beam(point(5.914,.602),point(6.139,.191),.045,copper)
  }
  post(0,6.376,0,.033,.659,copper,.032,6)
  post(0,6.545,0,.115,.215,amber,.009,6)
}

// A hammered swallow on the chimney indicates which way the smoke blew.
function vane(kit) {
  const {beam,tri,quad}=kit
  beam([-.863,6.356,0],[.891,6.356,0],.045,flax)
  tri([-.95,6.356,0],[-.705,6.487,0],[-.705,6.213,0],amber)
  quad([.69,6.335,0],[1.015,6.143,0],[.987,6.564,0],[.695,6.422,0],copper)
  for(const d of [-1,1]) {
    const p=(x,y,z=0)=>[x,y+6.423,z*d]
    tri(p(-.44,.351),p(.431,.664,.108),p(.076,.31,.135),patina)
    tri(p(-.44,.351),p(.146,.362,.132),p(.612,.282),amber)
    tri(p(-.44,.351),p(-.218,.173),p(.156,.339,.128),copper)
    tri(p(-.441,.352),p(-.671,.305),p(-.328,.25),flax)
    tri(p(-.247,.368),p(-.064,.765,.294),p(.085,.355,.08),amber)
    tri(p(-.247,.368),p(-.354,.683,.17),p(-.073,.326,.046),whet)
  }
  beam([-.198,6.65,0],[-.16,6.373,0],.04,copper)
}

// Spoons are tied by the ends of their handles. The line and bowl share
// bend values at the knot so the spoons never separate in a gust.
function spoons(kit) {
  const {beam,quad,box,frame}=kit
  for(const side of [-1,1]) {
    frame(...around(side*.726,2.419,2.89),side*.625,1,()=>{
      for(const x of [-.473,.473]) {
        beam([x,.04,-.488],[x,.015,.061],.055,cold)
        beam([x,-.131,-.356],[x,.015,.061],.035,copper)
        box(x,.054,.015,.084,.103,.072,flax)
      }
      for(let i=0;i<8;i++) {
        const at=k=>[(k-4)*.119,.021-sin(k*PI/8)*.099,.01]
        beam(at(i),at(i+1),.018,amber)
        if(i%2||i===0)continue
        frame(...at(i),i===4?-.245:.115,1,()=>{
          const dark=i===(side===1?6:4)
          const wood=dark?'#9a5438':rush
          const point=(x,y,z=0)=>[x,-y,z]
          const strip=(y,w,Y,W,d,D,col)=>{
            quad(point(-w,y,d),point(w,y,d),point(W,Y,D),point(-W,Y,D),col,null,null,
              [.046*y,.046*y,.046*Y,.046*Y])
          }
          const drop=i===4?.407:i===2?.231:.322
          strip(0,.012,drop,.012,0,0,copper)
          strip(drop,.044,drop+.058,.03,0,0,wood)
          strip(drop+.057,.03,drop+.446,.019,0,0,wood)
          strip(drop+.126,.031,drop+.174,.03,.005,.005,patina)
          strip(drop+.396,.026,drop+.457,.089,0,.023,wood)
          strip(drop+.457,.089,drop+.596,.104,.023,.036,wood)
          strip(drop+.596,.104,drop+.658,.049,.036,.071,wood)
          strip(drop+.443,.021,drop+.521,.063,.042,.055,dark?pitch:beech)
          strip(drop+.521,.063,drop+.591,.026,.055,.064,dark?pitch:beech)
        })
      }
    })
  }
}

function kiln(kit,m) {
  const {quad,sprite,frame,rr}=kit
  const closed=(i,n)=>i>=3&&i<n-3
  const courses=[[-.382,2.81,'#73606c',m.firebrick,closed],[.183,2.859,'#b4a2a8',m.firebrick,closed],
    [.712,2.815,'#e7d5c7',m.firebrick,closed],[1.482,2.761,white,m.firebrick,closed],
    [2.082,2.679,white,m.firebrick],[2.555,2.528,'#d8c4b7',m.firebrick],
    [3.165,2.24,'#f2e2dd',m.firebrick],[3.628,1.887,white,m.firebrick],
    [4.023,1.45,'#d8c7b8',m.firebrick],[4.441,.98,'#b7a2a0',m.firebrick],[4.67,.863]]
  lathe(kit,courses,48)
  hatch(kit,m)
  band(kit,2.535,2.563,24)
  band(kit,4.207,1.286,15)
  for(let i=2;i<19;i++) {
    const a=i*turn/20
    frame(...around(a,1.679,2.789),a,1,()=>{
      kit.box(0,0,0,.307,.414,.121,clinker,m.ware)
      kit.box(0,-.018,.069,.234,.335,.039,pitch)
      kit.box(0,.222,.033,.382,.093,.19,copper)
      kit.box(0,.283,.031,.339,.029,.171,flax)
      for(const j of [-1,0,1]) kit.box(0,j*.068,.093,.237,.029,.025,cold)
    })
  }
  // Interpolate the brick profile for the moss. Each patch turns with
  // the dome so its upper corners cannot hang out over the eaves.
  const radius=y=>{
    const j=courses.findIndex(([h])=>h>=y)
    if(j<0)return .863
    const [a,r]=courses[j-1],[b,s]=courses[j]
    return r+(s-r)*(y-a)/(b-a)
  }
  for(const [theta,elevation,spread] of [[1.016,.45,.49],[-1.923,.84,.88],[-.695,.66,.24],[2.571,.35,.51],[.409,1.051,.11]]) {
    for(let j=0;j<19;j++) {
      const angle=theta+rr(-spread,spread),h=elevation+rr(-.267,.247)
      const height=2.073+2.573*sin(h),r=radius(height)
      const scale=rr(.24,.547),offset=rr(.019,.051)
      const pt=(s,t)=>{
        const y=height+scale*.63*cos(h)*t
        return around(angle+s*.79*scale/r,y,radius(y)+offset)
      }
      for(const a of [-1,0]) for(const b of [-1,0])
        quad(pt(a,b),pt(a+1,b),pt(a+1,b+1),pt(a,b+1),white,m.moss,[(a+1)*.5,(b+1)*.5,(a+2)*.5,(b+2)*.5])
    }
  }
  for(let n=0;n<29;n++) {
    const angle=rr(.51,turn-.57)
    frame(...around(angle,.163,2.821),angle,1,()=>sprite(0,0,.015,.899,.613,m.moss))
  }
  gauge(kit)
  spoons(kit)
  cowl(kit,m)
}

function wheel(kit,m,x,y,z,r) {
  const {quad,beam,box,tri}=kit
  const p=(a,R,d)=>[x+r*R*sin(a),y+r*R*cos(a),z+d]
  const profile=[[.79,-.077,scoria],[1,-.077,cold],[1,.077,copper],[.974,.092,amber],[.916,.094,cedar],[.79,.085,pitch],[.79,-.077]]
  for(let i=0;i<24;i++) {
    const a=turn*i/24,b=turn*(i+1)/24
    for(let j=1;j<profile.length;j++) {
      const [R,d,ink]=profile[j-1],[S,e]=profile[j]
      quad(p(a,R,d),p(b,R,d),p(b,S,e),p(a,S,e),ink)
    }
    if(i%3===0) {
      beam(p(a,.118,.012),p(a,.881,.012),.069,beech,.067,m.ware)
      tri(p(a-.082,.26,.129),p(a+.082,.26,.129),p(a,.87,.075),cedar)
      box(...p(a,.883,.102),.034,.036,.018,whet)
    }
    quad(p(a,.21,-.141),p(b,.21,-.141),p(b,.21,.14),p(a,.21,.14),copper)
    tri(p(a,.21,.14),p(b,.21,.14),p(a,0,.14),flax)
  }
  box(x,y,z+.157,.102,.102,.054,cold)
}

function basket(kit,m,col) {
  const {frame,rr,quad,tri,pick}=kit
  lathe(kit,[[0,.271,clinker],[.055,.288,white,m.wicker],[.398,.371,beech],[.429,.391,copper],
    [.457,.38,flax],[.481,.349,scoria],[.392,.305]],12)
  for(let j=0;j<12;j++) {
    const a=j*turn/12,b=(j+1)*turn/12
    quad(around(a,.052,.297),around(a+.067,.052,.297),around(a+.069,.421,.379),around(a,.421,.379),beech)
    tri(around(a,.387,.332),around(b,.387,.332),[0,.387,0],scoria)
  }
  for(let j=0;j<11;j++) {
    const [x,y,z]=around(j*turn/(j<7?7:4),j<7?.342:.468,j<7?.235:.138)
    frame(x,y,z,rr(-1.4,1.48),rr(.842,1.088),()=>{
      const fruit=pick(col)
      lathe(kit,[[0,.067,fruit],[.092,.116,fruit],[.162,.094,fruit],[.234,.041,flax],[.239,.001]],6)
      tri([-.061,.098,.096],[-.048,.152,.089],[-.068,.152,.084],rush)
      tri([0,.187,0],[.041,.297,.025],[.022,.191,.046],pitch)
      tri([.013,.239,.02],[.098,.295,-.076],[.078,.239,.032],'#708d3c')
    })
  }
}

function cart(kit,m) {
  const {box,beam,frame,quad,tri}=kit
  const timber=(x,y,z,w,h,d,col)=>box(x,y,z,w,h,d,col,m.ware)
  timber(0,.679,0,2.449,.153,1.164,scoria)
  timber(0,.834,0,2.207,.207,1.088,clinker)
  timber(0,.613,0,.134,.147,1.837,cold)
  for(const side of [-1,1]) {
    frame(0,0,0,side===1?0:PI,1,()=>{
      wheel(kit,m,0,.624,.767,.635)
      for(let i=0;i<4;i++) {
        timber(0,.777+i*.121,.565+i*.018,2.344,.111,.089,i%2===1?cedar:beech)
        timber(1.116,.777+i*.121,0,.137,.111,1.221,i%2===1?beech:cedar)
      }
      box(0,1.213,.62,2.388,.046,.156,copper)
      for(const j of [-1,1]) {
        const x=j*1.016
        beam([x,.57,.617],[x,1.252,.699],.099,scoria,.107,m.ware)
        box(x,1.263,.701,.112,.053,.146,flax)
        for(const y of [.711,1.102]) box(x,y,.751,.055,.053,.026,amber)
      }
      // Dropped props keep the wagon bed level on the ash yard.
      beam([-1.068,.719,.482],[-1.291,-.046,.472],.089,cedar,.142,m.ware)
      timber(-1.285,.033,.468,.219,.128,.232,cold)
    })
  }
  const colours=[['#ef9335','#f8c249'],['#d94434','#ff993f'],['#d1db4f','#aebf36']]
  for(const i of [-1,0,1]) {
    frame(.707*i,.931,i===0?.121:-.11,i*.36,.95,()=>basket(kit,m,colours[1+i]))
  }
  // A patched indigo tarpaulin hanging loose over the starboard side.
  for(let j=0;j<7;j++) {
    const fold=i=>{
      const x=.576+i*.108
      return [[x,1.261,.327],[x,1.285+(i%2)*.021,.631],
        [x,.744+(i*.078),.742+cos(i)*.034]]
    }
    const a=fold(j),b=fold(j+1)
    const col=j===1||j===6?flax:j%2?patina:'#234956'
    quad(a[0],b[0],b[1],a[1],col)
    quad(a[1],b[1],b[2],a[2],col,null,null,.014)
    if(j%3===0) tri(a[2],b[2],[a[2][0]+.05,a[2][1]-.07,.759],flax,null,null,[.014,.014,.017])
  }
}

function ruin(kit,m) {
  const {rr,pick,box,tri,quad,frame,beam,sprite}=kit
  const count=36
  const rim=Array.from({length:count},(_,i)=>{
    const a=turn*i/count
    const sag=1.38-1.35*cos(a)+.392*sin(a*4)+.165*cos(a*9)
    return .373+.211*floor(max(0,sag+rr(-.164,.212))/.211)
  })
  for(let i=0;i<count;i++) {
    const a=turn*i/count,b=turn*(i+1)/count
    const h=rim[i],H=rim[(i+1)%count]
    const radius=2.47-.207*max(0,h-1.836)
    const R=radius-.427
    const above=pick([clinker,copper,'#c77445',scoria])
    const uv=[i/12,0,(i+1)/12,(h+.354)*36/160]
    const outer=(ang,k)=>around(ang,k,k>0?radius:2.47)
    const inner=(ang,k)=>around(ang,k,k>0?R:2.037)
    quad(outer(a,-.354),outer(b,-.354),outer(b,h),outer(a,h),'#cca2a4',m.firebrick,uv)
    quad(inner(b,-.354),inner(a,-.354),inner(a,h),inner(b,h),'#65425d',m.firebrick,uv)
    quad(outer(a,h),outer(b,h),inner(b,h),inner(a,h),above,m.ware)
    if(h!==H) {
      const ridge=k=>around(b,k,2.47-.207*max(0,k-1.836))
      const under=k=>around(b,k,2.043-.207*max(0,k-1.836))
      quad(ridge(h),ridge(H),under(H),under(h),clinker,m.ware)
    }
    if(h>1.12) {
      quad(around(a,.664,2.5),around(b,.664,2.5),around(b,.732,2.5),around(a,.732,2.5),patina)
      quad(around(a,.732,2.5),around(b,.732,2.5),around(b,.757,2.5),around(a,.757,2.5),amber)
    }
    if(i%4!==0) frame(...around((a+b)*.5,h+.019,radius-.191),a,1,()=>{
      quad([-.51,0,.398],[.538,0,.358],[.47,0,-.369],[-.544,0,-.427],white,m.moss)
      sprite(0,-.148,.239,.966,.623,m.moss)
      if(h>1.3) sprite(0,-.34,-.22,.723,1.078,m.moss)
    })
    tri([0,.029,0],inner(a,.034),inner(b,.034),cold,m.ware)
  }
  // Two broken iron hoops point down into a dry midden. Elder polypores
  // have taken root in its load of half-burned alder.
  for(const side of [-1,1]) {
    for(let i=0;i<8;i++) {
      const end=j=>[side*(1.65-.164*j),1.733-.231*j,-.859+.21*j+sin(.35*j)*.44]
      beam(end(i),end(i+1),.088,cold,.13)
    }
  }
  for(let j=0;j<17;j++) {
    const a=rr(-.574,.518),z=rr(-1.017,.824),x=rr(-.845,.793)
    const radius=rr(.083,.236),y=.176+.033*j
    const p=(s,r)=>[x+s*.88,y+(s+1)*r,z+s*a]
    beam(p(-1,.02),p(1,.058),radius*1.618,pick([soot,cold,scoria]),radius*1.657,m.ware)
    box(...p(1,.056),.041,radius*1.456,radius*1.411,clinker)
  }
  for(let i=0;i<27;i++) {
    const [x,y,z]=around(rr(0,turn),rr(.085,.149),rr(1.366,1.852))
    frame(x,y,z,rr(0,PI),rr(.709,1.104),()=>{
      box(0,0,0,.42,.21,.235,pick([clinker,pitch,copper]),m.ware)
      if(i%3===1) quad([-.42,.126,.38],[.38,.126,.38],[.38,.126,-.38],[-.42,.126,-.38],white,m.moss)
    })
  }
  for(let i=0;i<19;i++) {
    frame(...around(rr(-1.04,1.05),.166,rr(.763,1.366)),rr(-.381,.434),rr(.628,1.628),()=>{
      lathe(kit,[[-.251,.059,'#784349'],[.342,.045,'#b16f4c'],[.493,.036,'#ffe09e'],[.424,.155,clinker],
        [.475,.161,'#e26e30'],[.577,.103,amber],[.609,.002]],7)
      box(-.065,.578,.056,.057,.025,.051,rush)
    })
  }
}

// A chipped spoke wheel, its iron axle and six copper nails are being
// consumed by the damp. This was once the other half of the ash wagon.
function fallenWheel(kit,m) {
  const {quad,beam,box}=kit
  const pt=(a,r,d)=>[sin(a)*r,d+cos(a)*r*.059,cos(a)*r]
  for(let i=0;i<21;i++) {
    const a=i*turn/24,b=(i+1)*turn/24
    if(i===8 || i===9) continue
    quad(pt(a,.461,.09),pt(b,.461,.09),pt(b,.59,.09),pt(a,.59,.09),i%3?cedar:clinker,m.ware)
    quad(pt(a,.59,.09),pt(b,.59,.09),pt(b,.59,0),pt(a,.59,0),cold)
    quad(pt(a,.55,.103),pt(b,.55,.103),pt(b,.59,.103),pt(a,.59,.103),copper)
    quad(pt(a,.461,.09),pt(b,.461,.09),pt(b,.461,0),pt(a,.461,0),pitch)
    if (i%3===0) {
      if(i!==15) beam(pt(a,.025,.046),pt(a,.483,.046),.048,beech,.047,m.ware)
      box(...pt(a,.524,.116),.037,.023,.037,amber)
    }
  }
  kit.post(0,.101,0,.099,.202,cold,.094,8)
  kit.post(0,.205,0,.072,.044,clinker,.042,8)
}

function lamp(kit) {
  const {post,beam,glow}=kit
  post(0,.362,0,.074,.811,scoria,.056,7)
  lathe(kit,[[.701,.115,copper],[.782,.177,amber],[.854,.184,'#ffac47'],
    [.937,.214,'#ffedac'],[1.169,.217,amber],[1.234,.154,pitch],
    [1.251,.261,patina],[1.327,.177,flax],[1.348,.111,amber],[1.387,.023]],8)
  for(let j=0;j<4;j++){
    const a=(j+.5)*turn/4
    beam(around(a,.843,.198),around(a,1.25,.243),.034,cold)
  }
  for(let j=-4;j<4;j++) {
    const p=i=>[.108*sin(i*.393),1.35+.172*cos(i*.393),0]
    beam(p(j),p(j+1),.026,copper)
  }
  glow(0,1.047,.233,1.587,'#ffb044',.893)
  glow(0,1.056,.228,3.124,'#f3701c',.384)
}

function yard(kit,t,m) {
  const {quad,tri,box,beam,frame,rr,pick}=kit
  const at=(x,z,yaw,s,draw)=>frame(x,t.ground(x,z),z,yaw,s,draw)
  at(-28.22,6.698,-.288,.951,()=>fallenWheel(kit,m))
  // The lantern marks where Eda left her poker and ash shovel.
  at(-17.913,8.525,.273,.835,()=>lamp(kit))
  at(-22.148,8.541,-.785,1,()=>{
    for(const s of [-1,1]) {
      const end=(k,dh=0,dc=0)=>[.213*k*s+dc,1.921*k+.122+dh,.132-.552*k]
      beam(end(.026),end(.489),.057,cold)
      beam(end(.41),end(.991),.064,cedar,.064,m.ware)
      beam(end(.419),end(.478),.088,copper)
      beam(end(.939),end(.986),.096,beech)
      if(s===1) {
        const a=end(.189,0,-.122),b=end(.189,0,.122),c=end(0,-.111,.188),d=end(0,-.111,-.188)
        quad(a,b,c,d,'#474356',m.ware)
        quad(end(.031,-.107,-.178),end(.031,-.107,.178),c,d,'#a18270')
      } else {
        beam(end(-.017),end(.013,-.063,-.121),.054,cold)
        beam(end(.013,-.063,-.121),end(.058,-.033,-.141),.052,cold)
      }
    }
  })
  // A thin spill of charcoal and clinker gets caught in the wheel ruts.
  for(const [x,z,h,w,n] of [[-20,9.786,.296,1.045,57],[-28,6.927,.457,.939,25],[-26.432,6.617,.285,.536,30],[-17.367,7.854,.579,.54,37],[-16.011,8.25,.363,.469,31]]){
    for(let i=0;i<n;i++) {
      const a=rr(0,turn),f=rr(.22,1.51)
      at(x+w*cos(a)*f,z+h*sin(a)*f,a,rr(.02,.099),()=>{
        const col=pick([pitch,cold,'#281732',scoria,'#323347','#625877'])
        const p=[-.771,.25,.413],q=[.606,.367,.384],r=[.533,.319,-.702],s=[-.493,.207,-.53],c=[.182,.62,-.02]
        tri(p,q,c,col)
        tri(q,r,c,col)
        tri(r,s,c,i%7?'#514852':copper)
        tri(s,p,c,col)
        quad(p,q,[.561,-.14,.334],[-.768,-.14,.395],pitch)
      })
    }
  }
  // The kiln worker has counted five wagons on the exposed southern sill.
  at(-18.409,8.841,.583,1,()=>{
    box(0,.56,0,.703,.472,.142,pitch,m.ware)
    for(let i=0;i<4;i++) {
      const x=(i-1.5)*.118
      beam([x,.414,.101],[x-.038,.734,.101],.033,rush)
    }
    beam([-.276,.417,.117],[.246,.684,.117],.035,rush)
  })
}

export function buildKilns(kit,terrain) {
  kit.random(78644)
  const m=surfaces(kit)
  kit.frame(-20,terrain.ground(-20,6.5),6.5,0,1,()=>kiln(kit,m))
  kit.frame(-27,terrain.ground(-27,4),4,.269,1,()=>ruin(kit,m))
  kit.frame(-15,terrain.ground(-15,7),7,.037,1,()=>cart(kit,m))
  yard(kit,terrain,m)
  const swallow=kit.island('Eda’s weather vane',()=>vane(kit))
  swallow.position.set(-20,terrain.ground(-20,6.5),6.5)
  return (time,view)=>{
    const gust=sin(time*.593+.34*sin(time*1.715))+.27*sin(time*2.243)
    swallow.rotation.y=view.reduceMotion?-.19:-.19+(.285+.143*(view.rain||0))*gust
  }
}
