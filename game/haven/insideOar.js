// The Knotted Oar • a retired ferry's galley facing the name wall.
const {sin,cos,PI,abs,hypot,floor,round}=Math,tau=2*PI,pair=[-1,1]
const ink='#22182f',tar='#452134',oak='#7d4339',cedar='#bd6b3c'
const jade='#218786',blue='#133951',brass='#eda345',wheat='#ffd87c',ivory='#fff1cd'
const ruby='#b92732',iron='#394056'

function galley(k) {
  const {box,timber,beam,post,frame,arch,hoop,glow,lamp,jar,light,prop,
    sprite,texture,plaster,rr,pick,masonry,quad,tri,island,animate}=k
  // The hot coals sit behind the grate. Nested flares share the same pivot
  // at the coals and the flame's light stays inside the tiled chimney.
  const stove=-4.9
  frame(stove,0,-4.22,0,1,()=>{
    box(0,1.6,-.15,2.22,3.2,.91,'#b38379',masonry)
    box(0,3.87,-.16,1.69,1.47,.79,'#d99163',masonry)
    box(0,1.05,.384,1.61,1.87,.22,ink)
    arch(0,1.03,.62,.85,.36,brass)
    box(0,.089,.47,2.36,.178,.91,iron,masonry)
    for(let s of pair) {
      for(let j=0;j<4;j++) box(s*.97,.27+j*.45,.64,.345,.42,.527,j%2?'#c68058':'#dc9e77',plaster)
      for(let j=0;j<5;j++){
        const u=.5+j*.123
        box(s*u,.218,.683,.148,.119,.46,pick([ruby,brass,'#eb4c27']))
      }
    }
    for(let i=-4;i<=4;i++){
      box(i*.157,.303,.67,.147,rr(.1,.23),.37,pick(['#ff752a','#ffe45a','#eb441d']))
      box(i*.16,.476,.92,.029,.52,.041,iron)
    }
    box(0,.44,.938,1.53,.061,.07,iron)
    for(let i=-2;i<=2;i++){
      const flame=island('Flame',()=>{
        for(let j=0;j<3;j++) {
          const r=.192-j*.047,h=(1.13-abs(i)*.183)*(.91-.18*j)
          const z=.683+j*.058,x=sin(i)*.17
          const c=['#f3551e','#ffae39','#fff271'][j]
          quad([-r,.019,z],[r,.019,z],[r*.57+.026,h*.56,z],[x-r*.5,h*.72,z],c)
          tri([x-r*.5,h*.72,z],[r*.57+.026,h*.56,z],[x*.58,h,z],c)
          tri([.047,h*.23,z],[r+.088,h*.77,z],[r*.44,h*.19,z],c)
        }
      })
      flame.position.set(i*.253,.294,0)
      animate((t,v)=>{flame.scale.y=v.reduceFlashes?1:.94+.11*sin(t*8+i*2.3)+.04*sin(t*15+i)})
    }
    box(0,2.03,.264,2.41,.127,.95,tar)
    box(0,2.178,.277,2.53,.194,1.01,cedar)
    box(0,2.22,.78,2.5,.056,.066,brass)
    const tiles=texture('Dunlin hearth',80,24,(g,w,h)=>{
      g.fillStyle='#433047';g.fillRect(0,0,w,h)
      for(let i=0;i<5;i++){
        const x=16*i
        g.fillStyle=i%2?jade:ivory;g.fillRect(x+1,1,15,22)
        for(let j=0;j<10;j++){
          const e=round((j>5?10-j:j)*.91)
          g.fillStyle=i%2?ivory:jade
          g.fillRect(x+8-e,5+j,2*e+1,1)
          g.fillRect(x+2+j,17+round(sin(j)),2,1)
        }
      }
    })
    sprite(0,2.696,.331,2.18,.718,tiles)
    for(let i=0;i<3;i++)jar(-.79+.33*i,2.27,.565,rr(.65,1.04),pick([jade,blue,ruby]))
    // Covered stockpot and brass ladle.
    post(.3,.93,.72,.287,.452,iron,.245,9)
    post(.3,.765,.72,.217,.134,oak,.286)
    post(.3,1.18,.72,.295,.088,brass,.082)
    hoop(.3,1.23,.728,.211,.026,iron,11,.03,0,PI)
    beam([.3,1.446,.73],[.3,1.91,.732],.028,iron)
    glow(-.16,.79,1.08,1.72,'#ff7121',1.07)
  })
  const embers=light(-4.99,1.37,-2.96,'#ff6b24',10,5)
  animate((t,v)=>{embers.intensity=v.reduceFlashes?10:10+.64*sin(t*6)+.37*sin(t*11.2)})
  // A narrow serving counter leaves the hook side open for training.
  frame(-4.34,0,-.7,0,1,()=>{
    timber(0,.452,0,4.46,.9,.773,tar)
    for(let i=-7;i<=7;i++){
      timber(i*.297,.5,.394,.287,.782,.093,i%3?jade:blue)
      box(i*.297,.777,.449,.047,.047,.035,'#c8863f')
    }
    for(const y of [.147,.839]){
      timber(0,y,.402,4.55,.107,.121,cedar)
      box(0,y+.009,.467,4.44,.038,.009,brass)
    }
    for(let i=-2;i<=2;i++)timber(0,.97,i*.203,4.66,.157,.199,i%2?'#ba6a46':'#c37e4e')
    for(const x of [-2.19,-.82,1.21,2.19])box(x,.492,.48,.112,.964,.111,tar)
    for(let i=0;i<6;i++)jar(-2+.307*i,1.052,i%2?.13:-.151,rr(.67,1.05),pick([blue,jade,ruby]))
    timber(1.38,1.103,.02,1.19,.108,.667,'#fcd785')
    for(let i=0;i<38;i++) {
      const x=rr(1.1,1.68),z=rr(-.16,.21)
      box(x,1.163+rr(0,.051),z,.103,.096,.107,pick(['#4f943b','#99c23f','#ecd431']))
    }
    box(1.032,1.27,0,.307,.205,.028,'#ffe6bf')
    beam([.933,1.35,.014],[.719,1.422,.014],.067,oak)
    for(let i=0;i<3;i++)cup(k,-.162+.34*i,1.052,.043+sin(i*4)*.22)
  })
  for(let i=0;i<3;i++)prop('barrel',-6.23,0,-3.82+i*.84,1.12,.11*i)
  prop('barrel',-5.62,0,-1.97,1)
  // Jars in two recessed and braced shelves beside the fire.
  for(let j=0;j<3;j++){
    timber(-3,1+j*.812,-4.667,1.42,.094,.468,oak)
    for(let i=0;i<4;i++)jar(-3.5+i*.337,1.054+j*.812,-4.677,rr(.76,1.13),pick([jade,blue,brass,ruby]))
  }
  lamp(-3.09,3.275,-4.02,.87)
}

function cup(k,x,y,z){
  const {post,hoop,beam}=k
  post(x,y+.106,z,.071,.212,ivory,.111)
  post(x,y+.192,z,.113,.038,jade,.118)
  post(x,y+.215,z,.082,.016,tar)
  hoop(x+.1,y+.119,z,.056,.018,brass,8)
  // A loop of boat string through every handle.
  const knot=[x+.123,y+.14,z+.035],tip=[x+.182,y+.044,z+.088]
  beam(knot,tip,.017,ruby)
  beam(tip,[x+.159,y+.068,z-.028],.018,ruby)
  beam([x+.159,y+.068,z-.028],knot,.018,ruby)
}

function lanePlaques(k,ctx) {
  const pad=['LT','LB','RB','RT'],keys=['KeyD','KeyF','KeyJ','KeyK']
  const label=ctx.modules['haven/settings.js']?.legend??(code=>code.replace(/^(Key|Digit)/,''))
  const panels=k.texture('Four hooks',256,48,()=>{})
  const canvas=panels.image,g=canvas.getContext('2d')
  const shown=[]
  k.animate(()=>{
    const bindings=ctx.state?.gamepad?pad:ctx.state?.settings?.haven?.bindings?.[4]??keys
    if(bindings.every((key,i)=>shown[i]===key))return
    shown.length=0
    g.fillStyle=blue
    g.fillRect(0,0,canvas.width,canvas.height)
    for(let i=0;i<4;i++) {
      shown.push(bindings[i])
      const name=label(bindings[i])
      g.fillStyle=ivory;g.font='bold 34px Georgia, serif';g.textAlign='center'
      g.fillText(name==='Space'?'SP':name,i*64+32,36,58)
    }
    panels.needsUpdate=true
  })
  for(let i=0;i<4;i++) {
    const x=(i-1.5)*.872
    k.box(x,1.117,-4.553,.647,.505,.174,brass)
    k.quad([x-.282,.919,-4.457],[x+.282,.919,-4.457],[x+.282,1.316,-4.457],[x-.282,1.316,-4.457],
      ivory,panels,[i/4,0,(i+1)/4,1])
  }
}
function pans(k,ctx) {
  const {box,beam,timber,hoop,lamp,light,quad,tri,glow,texture,sprite}=k
  timber(0,2.17,-4.86,4.36,3.42,.31,blue)
  for(let i=-7;i<=7;i++)timber(i*.279,2.14,-4.682,.271,3.21,.085,i%2?jade:'#196469')
  for(const y of [.67,2.871]) {
    timber(0,y,-4.59,4.35,.19,.154,tar)
    box(0,y+.069,-4.514,4.27,.049,.049,brass)
  }
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.872,r=.377-.028*i,y=2.022+.054*i
    hoop(x,2.69,-4.369,.1,.039,brass,12,.046)
    beam([x,2.746,-4.315],[x,y+r*.64,-4.315],.084,oak,.09)
    box(x,y+r,-4.317,.136,.154,.126,brass)
    beam([x,2.72,-4.351],[x,2.952,-4.647],.048,brass)
    const p=(a,u,z)=>[x+r*u*cos(a),y+r*u*sin(a),z]
    const copper=['#b74927','#ed7235','#d55a2f','#ee8539'][i]
    for(let j=0;j<24;j++){
      const a=tau*j/24,b=tau*(j+1)/24
      const gleam=sin(a*2-.84)
      quad(p(a,1,-4.415),p(b,1,-4.415),p(b,.74,-4.191),p(a,.74,-4.191),
        gleam>.58?'#ffad59':gleam<-.55?'#913d2c':copper)
      tri([x,y,-4.188],p(a,.731,-4.188),p(b,.731,-4.188),gleam>.9?'#ffab56':copper)
    }
    hoop(x,y,-4.417,r,.04,wheat,24)
    hoop(x,y,-4.187,r*.682,.031,brass,20)
    hoop(x,y,-4.184,r*.878,.051,ivory,6,.028,.356*PI,.809*PI)
    box(x,y-.046,-4.166,.091,.091,.04,wheat)
    glow(x,y+.19,-4.138,.49,'#ffb55a',.33)
  }
  lanePlaques(k,ctx)
  // A tarred oar above the training rail with its original lashings.
  for(let s of pair) {
    beam([0,3.437,-4.521],[1.895*s,3.437,-4.521],.112,cedar)
    for(let i=0;i<4;i++)
      beam([s*(.44+i*.055),3.38,-4.47],[s*(.458+i*.055),3.502,-4.47],.033,wheat)
    quad([s*.889,3.381,-4.478],[s*1.774,3.279,-4.478],[s*1.774,3.595,-4.478],[s*.889,3.493,-4.478],brass)
    box(s*1.583,3.437,-4.46,.094,.263,.034,ruby)
    lamp(s*2.22,2.76,-4.18,.77)
  }
  const coin=texture('Half-fare',36,36,(g,w,h)=>{
    for(let y=-18;y<18;y++)for(let x=-18;x<18;x++){
      const d=hypot(x,y)
      if(d>17)continue
      g.fillStyle=d>15?brass:d>13?ink:d>12?ivory:
        (x<(abs(y)<3?4:abs(y)<5?-2:0)&&hypot(x+6,y)>2?ivory:blue)
      g.fillRect(x+18,y+18,1,1)
    }
  })
  sprite(0,3.464,-4.427,.996,.996,coin)
  light(0,2.77,-2.77,'#ffb563',7.2,5)
}

function workBoard(k){
  const {box,frame,beam,timber,prop,sprite,post,texture,light,rr,plaster,lamp}=k
  const board=texture('Halfpenny roll',117,79,(g,w,h)=>{
    const bar=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(x,y,a,b)}
    bar(0,0,w,h,tar);bar(1,1,w-2,h-2,brass);bar(2,2,w-4,h-4,blue)
    bar(5,5,68,68,'#102632')
    // 22 passengers and their pilot. Leave a clean space for card 24.
    for(let i=0;i<23;i++){
      const x=7+(i%3)*22,y=7+floor(i/3)*8
      bar(x,y,20,7,cedar);bar(x,y,19,6,i===22?wheat:'#e0c190')
      bar(x+1,y+2,2,2,ruby)
      for(let j=0;j<7;j++)bar(x+4+j*2,y+round(rr(1,3)),1,2,oak)
    }
    for(let i=0;i<6;i++){
      const x=76+15*(i%2)+round(rr(-2,3)),y=7+21*floor(i/2)+round(rr(-3,3))
      bar(x,y+1,17,21,ink);bar(x,y,16,20,i%2?ivory:'#e8b782')
      bar(x+2,y+4,11,2,oak)
      for(let j=0;j<4;j++)bar(x+3,y+8+2*j,round(rr(6,11)),1,cedar)
      bar(x+6,y+1,3,2,brass);bar(x+10,y+14,4,4,ruby)
    }
  })
  timber(4.61,1.926,-4.754,3.37,2.348,.196,tar)
  sprite(4.61,1.928,-4.649,3.25,2.194,board)
  timber(4.61,3.162,-4.686,3.69,.216,.374,cedar)
  lamp(4.61,3.741,-4.375,.78)
  light(4.51,3.02,-3.351,'#ffb065',6.8,4.7)
  prop('cargo',6.31,0,-3.824,.76,PI/2)
  // Dessa's angled slab and stone dust on the drafting bench.
  frame(6.193,0,-1.089,-PI*.5,1,()=>{
    timber(0,.746,0,2.89,.14,.904,cedar)
    for(const s of pair)for(const z of pair)timber(1.122*s,.356,z*.31,.14,.713,.176,tar)
    box(.215,.924,.02,1.282,.216,.679,'#e9dccf',plaster)
    for(let i=0;i<23;i++) {
      const d=i%8
      for(let j=0;j<3;j++){
        const x=-.335+d*.147+rr(-.01,.01),z=-.23+floor(i/8)*.142+.036*j
        box(x,1.034,z,.041,.007,rr(.028,.036),'#635567')
      }
    }
    beam([-.126,1.058,.19],[.361,1.062,.13],.039,iron)
    box(-.756,.896,.12,.31,.167,.174,iron)
    box(-.756,.899,-.12,.059,.073,.421,oak)
    for(let i=0;i<22;i++)box(rr(-.685,.817),.829,rr(.359,.432),rr(.019,.052),.021,.044,ivory)
    post(1.133,.967,0,.145,.299,blue,.151)
    for(let i=0;i<5;i++)beam([1.133,.981,0],[1.04+i*.06,rr(1.28,1.527),rr(-.148,.15)],.044,i%2?oak:iron)
  })
}

function dinner(k,x,z,yaw) {
  const {timber,box,beam,frame,post,prop,jar,glow,rr,pick}=k
  frame(x,0,z,yaw,1,()=>{
    for(const s of pair) {
      for(const y of [.24,.723])timber(s, y,0,.198,.142,1.13,tar)
      timber(s,.4,0,.197,.801,.281,oak)
      for(const j of pair){
        timber(s,.202,j*.972,.168,.414,.329,tar)
        beam([s,.318,j*.22],[s,.68,j*.451],.094,oak)
      }
      timber(0,.451,s*.972,3.16,.11,.386,cedar)
    }
    timber(0,.362,0,2.358,.168,.12,tar)
    for(let i=-2;i<=2;i++)timber(0,.834,i*.249,3.27,.108,.24,i%2?'#c47e52':'#dea16d')
    for(let i=0;i<3;i++) {
      const x=(i-1)*1.09,z=(i%2?.268:-.268)
      post(x,.922,z,.194,.063,jade,.232,10)
      post(x,.954,z,.198,.013,ivory,.198,10)
      post(x,.981,z,.146,.06,pick([ruby,cedar,brass]),.128,7)
      for(let j=0;j<4;j++)box(x+rr(-.09,.09),1.016,z+rr(-.08,.08),.038,.026,.042,'#96c644')
      cup(k,x+.338,.892,z*.71)
    }
    jar(-.483,.892,.13,.763,blue)
    prop('paper',1.261,.909,.353,.599,1.52)
    for(let i=0;i<2;i++){
      const x=.413+i*.147,z=-.097,h=.292+i*.151
      post(x,.939,z,.097,.094,brass)
      post(x,.944+h*.5,z,.052,h,ivory)
      post(x,1.018+h,z,.049,.169,'#ffdc73',0)
      glow(x,1.011+h,z,.478,'#ffad47',.73)
    }
  })
  k.light(x+.46,1.83,z+.164,'#ffad55',3.9,3.8)
}

export function buildOar(k,ctx) {
  const {windowPane,garland}=k
  galley(k)
  pans(k,ctx)
  workBoard(k)
  dinner(k,-4.34,2.68,-.047)
  dinner(k,4.29,2.45,.072)
  for(const s of pair) {
    windowPane(s*6.713,1.79,-4.746,.345,.926)
    garland([s*7.066,4.16,-3.331],[s*2.24,4.59,-4.257],.721,true)
  }
}
