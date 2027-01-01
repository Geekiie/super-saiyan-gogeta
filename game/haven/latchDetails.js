// Latch · boatyard measures in a few places. The nails at the ledge
// and the middle row at the gantry carry the same call.
const {abs,cos,sin,PI,max,min,round,hypot}=Math
const tar='#201c30',iron='#303144',oak='#60353a',cedar='#a35b3c',rush='#d19060'
const sea='#145363',green='#288387',wax='#fff0b4',cotton='#ffdea2'
const bronze='#ad5b2c',brass='#f8a647',lamp='#ffdb7a',scarlet='#d72d35',rhine='#853030'
const sides=[-1,1],white='#ffffff'

function surfaces(k) {
  const {texture,rr,pick}=k
  const timber=texture('Latch · turned ash',32,64,g=>{
    g.fillStyle='#eebd92'
    g.fillRect(0,0,32,64)
    for(let i=0;i<132;i++){
      const x=rr(0,32)|0,y=rr(0,64)|0,len=rr(4,39)|0
      g.fillStyle=pick(['#fff0a899','#9316322f','#39102929','#69293955'])
      g.fillRect(x,y,1,len)
      g.fillRect(x,y-64,1,len)
    }
    for(let i=0;i<4;i++){
      g.fillStyle='#48243999';g.fillRect(i*8,0,1,64)
      g.fillStyle='#ffecc4aa';g.fillRect(i*8+1,0,1,64)
    }
  })
  const canvas=texture('Latch · caulked sail',36,64,g=>{
    g.fillStyle='#fae2c0';g.fillRect(0,0,36,64)
    for(let i=0;i<190;i++){
      g.fillStyle=i%2?'#7b284121':'#ffffb974'
      g.fillRect(rr(0,36)|0,rr(0,64)|0,rr(1,3)|0,rr(1,4)|0)
    }
    g.fillStyle='#33152780';g.fillRect(0,0,1,64)
    for(let i=0;i<64;i+=4){
      g.fillStyle='#803745aa';g.fillRect(2,i,1,2)
      g.fillStyle='#fffbe4';g.fillRect(3,i,1,2)
    }
  })
  const mesh=texture('Latch · mesh and spindle',24,24,g=>{
    for(let i=0;i<24;i++){
      for(const x of [i,23-i]){
        g.fillStyle='#693838';g.fillRect(x-1,i,3,1)
        g.fillStyle='#e8a260';g.fillRect(x,i,1,1)
      }
    }
    for(const x of [0,12,24])for(const y of [0,12,24]){
      g.fillStyle='#6c3937';g.fillRect(x-2,y-2,4,4)
      g.fillStyle='#f9cc83';g.fillRect(x-1,y-2,3,2)
    }
  })
  return {timber,canvas,mesh}
}

function lampAt({post,beam,glow},x,y,z,r) {
  post(x,y,z,r,.34,lamp,r*.82,6)
  for(let n=0;n<6;n++){
    const a=PI*n/3,u=cos(a)*r,v=sin(a)*r
    beam([x+u,y-.17,z+v],[x+.82*u,y+.17,z+.82*v],.025,oak)
  }
  post(x,y-.21,z,r,.1,bronze,r*1.13,6)
  post(x,y-.28,z,r*.33,.09,tar,r*.69,6)
  post(x,y+.24,z,r*1.4,.17,sea,r*.45,6)
  post(x,y+.17,z,r*1.46,.04,brass,r*1.46,6)
  glow(x,y,z+.1,r*10,'#ffb146',.53)
}

// A pair of half-hitches suspends each row of floats just above the
// keeper's head. A patch of darker net makes the intervals legible.
function rack(k,{timber,mesh}) {
  const {post,beam,box,quad}=k
  k.frame(-11,1.2,5.78,0,1,()=>{
    for(const side of sides){
      const x=side*2.65
      post(x,1.99,0,.21,4.1,oak,.16,8,timber)
      for(const y of [.17,.35,1.32,2.6,3.39,3.85]){
        post(x,y,0,.228,.13,y>2?bronze:iron)
        post(x,y+.046,0,.235,.034,y>2?brass:rush)
      }
      for(let n=0;n<5;n++)post(x,.72+n*.074,0,.22,.068,n%2?'#ab6d50':rush)
      post(x,4.08,0,.23,.16,sea,.11)
      post(x,4.25,0,.12,.18,brass,.01)
      beam([x,2.68,0],[side*1.89,3.61,0],.16,cedar,.15,timber)
      lampAt(k,x,2.21,.32,.175)
      beam([x,2.78,0],[x,2.78,.32],.09,tar)
      beam([x,2.78,.32],[x,2.4,.32],.049,tar)
    }
    box(0,3.64,0,6,.27,.3,cedar,timber)
    box(0,3.79,0,6.1,.07,.32,sea)
    box(0,3.53,.16,5.92,.037,.026,rush)
    for(let i=-11;i<=11;i++){
      const x=i*.2
      const sag=.11*cos(x*5)+.27*(1-x*x/5)
      const pt=(v,h)=>[v,3.53-h*(.97+sag),-.04+h*(.06*cos(v*3))]
      quad(pt(x,1),pt(x+.2,1),pt(x+.2,0),pt(x,0),white,mesh,[i*.4,0,(i+1)*.4,2.2])
      if(i%2===0)post(...pt(x,1),.055,.14,iron,.067,6)
    }
    const codes=[[-.5,.25,.51],[-.5,-.24,.51],[-.26,0,.26]]
    for(const [i,offsets] of codes.entries()){
      const x=(i-1)*1.54
      nameplate(k,i,x,3.224,.219)
      const y=u=>2.24+.4*u*u
      for(const side of sides){
        const a=x+.65*side
        beam([a,3.71,.16],[a,y(.65),.29],.043,rush)
        box(a,3.69,0,.084,.3,.384,brass)
        post(a,y(.65),.29,.057,.15,bronze)
      }
      for(let j=-6;j<6;j++){
        const a=j*.108,b=a+.108
        beam([x+a,y(a),.29],[x+b,y(b),.29],.055,cotton)
      }
      for(const a of offsets){
        const h=y(a),z=.304
        for(const [v,r,d,col,top] of [
          [-.105,.049,.078,bronze,.107],[-.039,.107,.073,scarlet,.111],
          [.023,.111,.065,wax,.11],[.09,.11,.082,brass,.046]
        ])post(x+a,h+v,z,r,d,col,top,7)
      }
    }
  })
}

const east=[
  '#####..###...####.#####',
  '#.....#...#.#.......#..',
  '#.....#...#.#.......#..',
  '####..#####..###....#..',
  '#.....#...#.....#...#..',
  '#.....#...#.....#...#..',
  '#####.#...#.####....#..'
]

// The carved directions run along the soffit. A tide pools below it.
// Ripple the whole reflected stroke in narrow strips and preserve its
// pixel step at low resolutions. No CSS text or floating UI on the water.
function inscription(k,{THREE:T,keep,world}) {
  const lettering=k.texture('Latch · under the arch',112,36,g=>{
    for(const [y,row] of east.entries())for(const [x,c] of [...row].entries())if(c==='#'){
      g.fillStyle='#123247';g.fillRect(8+x*4,2+y*4,8,8)
    }
    for(const [y,row] of east.entries())for(const [x,c] of [...row].entries())if(c==='#'){
      g.fillStyle='#ffee9a';g.fillRect(10+x*4,4+y*4,4,4)
      g.fillStyle='#fffdee';g.fillRect(10+x*4,4+y*4,4,1)
    }
  })
  lettering.minFilter=T.NearestFilter
  const mat=keep(new T.ShaderMaterial({
    uniforms:{script:{value:lettering},phase:{value:0},opacity:{value:1}},
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 mark;
      void main(){mark=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 mark;
      uniform sampler2D script;
      uniform float phase,opacity;
      void main(){
        float y=floor(mark.y*57.);
        float dx=.007*sin(y*.5+phase*2.)+.004*cos(y*2.-phase*1.7);
        vec4 a=texture2D(script,mark+vec2(dx,0.));
        float wave=.74+.26*sin(y*1.7-phase*1.9);
        gl_FragColor=vec4(a.rgb,opacity*wave*a.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  const stone=new T.Mesh(keep(new T.PlaneGeometry(6.6,3.4)),mat)
  stone.name='Four letters on the ebb'
  stone.userData.skipMirror=true
  stone.rotation.x=-PI*.5
  stone.renderOrder=1
  world.add(stone)
  return (t,{tide,x,z,reduceMotion,reduceFlashes},level)=>{
    // Only the middle pier has a good angle on the reflected carving.
    const angle=min(1,max(0,(8-hypot(x,z+6))*.25))
    stone.visible=tide<.54&&angle>0
    stone.position.set(0,level+.023,-14.32)
    mat.uniforms.opacity.value=angle*min(1,max(0,(.54-tide)/.11))
    mat.uniforms.phase.value=reduceMotion||reduceFlashes?0:t
  }
}

// A boot holds a thumbnail of sky in its toe, with a broken print at
// the arch of the foot. Make mirrored impressions, toe to the next pier.
function shoal(k,{trail},{timber}) {
  const {quad,post,box,frame,beam}=k
  const print=k.texture('Latch · wet boot',10,17,g=>{
    const marks=['...tttt...','..tsaaat..','.tbaaaabt.','.taassaat.','.taaaaabt.',
      '.tbaaaabt.','..tbaaabt.','..tbbaat..','...tttt...','..........',
      '..tttttt..','..tbbaat..','..tbbbat..','..tbbbat..','...tbbt...','....tt....']
    const color={t:'#171531',b:'#243352',a:'#37738a',s:'#a7e6d4'}
    for(const [y,row] of marks.entries())for(const [x,key] of [...row].entries()){
      if(key!=='.'){g.fillStyle=color[key];g.fillRect(x,y,1,1)}
    }
  })
  const trailMark=k.island('Footprints among the weeds',()=>{
    let foot=1
    for(let i=1;i<trail.length;i++){
      const [x,z]=trail[i-1],dx=trail[i][0]-x,dz=trail[i][1]-z
      const steps=round(hypot(dx,dz)/.57)
      for(let j=0;j<steps;j++){
        const u=j/steps
        frame(x+dx*u,1.216,z+dz*u,Math.atan2(-dx,-dz)-foot*.089,1,()=>{
          const point=(a,b)=>[(.175+a)*foot,0,b]
          quad(point(-.15,.21),point(.15,.21),point(.15,-.21),point(-.15,-.21),white,print)
        })
        foot=-foot
      }
    }
  })
  trailMark.userData.skipMirror=true
  trailMark.traverse(o=>{o.castShadow=false})
  // Fix the answering board outside the north rail. Keep it visible
  // beside the keeper when they stand on the last print.
  const x=8.69,z=-11.36
  frame(x,1.2,z,0,1,()=>{
    post(0,-.05,0,.29,3.07,oak,.245,10,timber)
    for(const y of [.02,.61,1.04,1.24])post(0,y,0,.308,.109,y>.9?bronze:tar)
    for(let i=0;i<5;i++)post(0,.27+i*.06,0,.301,.056,i%2?rush:cedar)
    frame(.23,.24,0,0,1,()=>{
      box(0,1.17,.07,1.31,.35,.485,iron,timber)
      box(0,1.35,.07,1.36,.082,.5,green)
      box(0,1.11,.307,1.35,.036,.025,brass)
      for(const s of sides){
        box(.595*s,1.23,.065,.071,.426,.547,bronze)
        box(.595*s,1.452,.065,.054,.025,.554,brass)
        beam([-.23+.03*s,.49,0],[.49*s,1.12,0],.123,oak)
      }
    })
  })
  const heads=[-.42,-.184,.414].map(u=>k.island('Singing nail',()=>{
    frame(x+u+.23,2.95,z+.107,0,1,()=>{
      post(0,-.142,0,.061,.43,iron)
      post(0,-.08,0,.104,.115,bronze,.109)
      post(0,-.024,0,.103,.045,brass,.081)
      post(0,0,0,.078,.014,lamp,.072)
    })
  }))
  const beats=[0,.22,.92]
  return ({knockAge=Infinity,trailVisible,reduceMotion})=>{
    trailMark.visible=!!trailVisible
    for(let j=0;j<heads.length;j++){
      const age=knockAge-beats[j]
      heads[j].position.y=age>=0&&age<.21&&!reduceMotion ? .24*sin(PI*age/.21):0
    }
  }
}

// The public boat has a shallow draught and a much higher stem than the
// fishing boats. Lay each strip of the hull along the same set of ribs.
function passage(k,{timber,canvas}) {
  const {island,frame,post,box,quad,beam,tri}=k
  const frames=[[-3.13,.046,1.27],[-2.82,.43,1.03],[-2.35,.87,.84],[-1.66,1.17,.71],
    [-.95,1.338,.65],[-.2,1.402,.62],[.54,1.4,.64],[1.14,1.32,.69],[1.93,1.152,.77],
    [2.58,.896,.91],[3.12,.61,1.06]]
  const launch=island('Latch · Dunlin mail boat',()=>{
    for(const s of sides){
      const strakes=[tar,rhine,cotton,sea,green,brass,sea,oak,rush,brass,oak,cedar,oak]
      let last
      for(const [z,w,y] of frames){
        const p=(u,v)=>[s*u*w,v,z]
        const rib=[p(.49,-.44),p(.81,-.02),p(.86,.06),p(.893,.105),p(.935,.293),
          p(.967,.43),p(.988,.482),p(.99,y-.117),p(1.015,y-.062),p(1.015,y),p(.981,y+.009),
          p(.901,y),p(.864,y-.081),p(.737,.083)]
        if(last)for(let n=0;n<strakes.length;n++){
          quad(last[n],rib[n],rib[n+1],last[n+1],strakes[n],n>9?timber:null,[.73,.29])
        }
        last=rib
        beam(rib[12],rib[13],.073,cedar)
        beam(p(.78,.08),p(.78,.3),.073,bronze)
      }
      for(let n=1;n<frames.length;n++){
        const at=(i,d,h)=>[s*frames[i][1]*d,h,frames[i][0]]
        for(let j=0;j<4;j++){
          const a=j*.185,b=a+.182
          quad(at(n-1,a,.086),at(n,a,.086),at(n,b,.086),at(n-1,b,.086),
            j%2?cedar:rush,timber,[.47,1])
        }
      }
      for(const z of [-1.46,-.45,.58,1.46]){
        const width=z< -1?1.07:1.19
        beam([s*width,.49,z],[s*.79,.09,z],.104,oak)
        if(s===1){
          box(0,.48,z,2*width,.093,.361,rush,timber)
          box(0,.434,z+.181,2*width,.111,.043,cedar)
          for(const u of sides)post(u*(width-.162),.535,z,.039,.018,brass,.04,6)
        }
      }
      // Oars stowed along the gunwale, under a pair of tied leathers.
      beam([s*.96,.86,-2.09],[s*1.12,.812,1.55],.076,rush)
      beam([s*.96,.86,-2.10],[s*.849,.95,-2.59],.155,sea,.048)
      beam([s*.887,.92,-2.37],[s*.865,.95,-2.48],.168,brass,.049)
      for(const z of [-.71,.41]){
        box(s*1.22,.728,z,.51,.065,.12,bronze)
        box(s*(1.052+z*.05),.84,z,.14,.135,.129,oak)
        box(s*(1.052+z*.05),.84,z,.152,.146,.048,cotton)
      }
      for(const z of [.87,2.45]){
        post(s*.83,1.499,z,.057,1.702,cedar)
        for(const y of [.87,1.94,2.25])post(s*.83,y,z,.079,.103,brass)
        beam([s*.83,1.94,z],[s*.34,2.285,z],.053,rush)
      }
      const P=(u,v)=>[s*(1.14-.16*v)*u,2.495-.65*u*u+.065*sin(PI*v),.65+2.05*v]
      for(let n=0;n<6;n++)for(let j=0;j<7;j++){
        const a=n/6,b=a+1/6,c=j/7,d=c+1/7
        const tone=n===5?(j%2?brass:cotton):j===0||j===6?rhine:n===4?cotton:scarlet
        quad(P(a,c),P(b,c),P(b,d),P(a,d),tone,canvas,[.41,.49])
        if(!j)beam(P(a,0),P(b,0),.051,cotton)
        if(n===5){
          const center=P(1,(c+d)/2)
          center[1]-=.17
          tri(P(1,c),P(1,d),center,tone)
        }
      }
    }
    for(const [z,w,y] of [frames[0],frames.at(-1)]){
      const n=z<0?-1:1
      for(const [a,b,h,top,color] of [[-.35,.24,.6,.91,tar],[.24,y-.19,.91,.99,green],[y-.19,y,.99,1.018,oak]]){
        quad([-w*h,a,z],[w*h,a,z],[w*top,b,z],[ -w*top,b,z],color)
      }
      box(0,y,z,2*w,.068,.117,brass)
      beam([0,.33,z],[0,y+.421,z+n*.083],.139,cedar)
      post(0,y+.457,z+n*.083,.112,.18,brass,.013,7)
    }
    // A stoppered kettle knocked to one side to leave a dry seat.
    frame(-.4,.546,.57,0,1,()=>{
      post(0,.087,0,.141,.139,iron,.193,9)
      post(0,.19,0,.193,.112,bronze,.114,9)
      post(0,.244,0,.134,.028,tar)
      post(0,.294,0,.045,.066,brass)
      beam([.1,.103,0],[.261,.234,0],.059,bronze)
      for(let i=0;i<8;i++){
        const pt=n=>[.168*cos(n*PI/8),.168+.266*sin(n*PI/8),0]
        beam(pt(i),pt(i+1),.024,tar)
      }
    })
    for(let j=0;j<4;j++){
      const p=n=>[.33+(.17+.052*j)*cos(n*PI/8),.57,-.46+(.069+.025*j)*sin(n*PI/8)]
      for(let n=0;n<16;n++)beam(p(n),p(n+1),.044,n%3?rush:cotton)
    }
    // Hanging boat lamp at the prow.
    post(0,1.44,-2.19,.07,2.08,sea,.047)
    beam([-.52,2.36,-2.19],[.55,2.36,-2.19],.082,cedar)
    beam([-.4,2.36,-2.19],[-.4,2.11,-2.19],.029,bronze)
    post(0,2.53,-2.19,.102,.154,brass,.021,7)
    for(const s of sides)beam([0,2.37,-2.2],[s*1.16,.7,-1.4],.021,rush)
    // The kit's pooled lamp map is in world coordinates. The kettle
    // boat moves in local space and keeps its own glowing wick.
    lampAt({...k,glow(){}},-.4,1.83,-2.19,.139)
  })
  launch.position.set(-19.8,0,-10.7)
  return (t,level,quiet)=>{
    launch.position.y=level+(quiet?0:.031*sin(t*1.59))
    launch.rotation.x=quiet?0:.013*sin(t*1.06)
    launch.rotation.z=quiet?0:.026*sin(t*1.41+.55)
  }
}

const hornLetters={
  B:[6,5,6,5,6],D:[6,5,5,5,6],E:[7,4,6,4,7],G:[7,4,5,5,7],
  H:[5,5,7,5,5],I:[7,2,2,2,7],L:[4,4,4,4,7],M:[17,27,21,17,17],
  N:[9,13,15,11,9],O:[7,5,5,5,7],R:[6,5,6,5,5],T:[7,2,2,2,2],
  U:[5,5,5,5,7],W:[17,17,21,21,10]
}
function nameplate(k,n,x,y,z) {
  const labels=k.texture('Latch · the three boats',34,27,g=>{
    for(const [j,name] of ['GUDGEON','THIMBLE','WREN'].entries()){
      g.fillStyle=oak
      g.fillRect(0,j*9,34,9)
      g.fillStyle='#ffe19a'
      g.fillRect(1,j*9+1,32,7)
      g.fillStyle=tar
      const run=Array.from(name,ch=>[hornLetters[ch],ch==='N'?4:ch==='W'||ch==='M'?5:3])
      let start=17-(run.reduce((n,[,w])=>n+w+1,0)>>1)
      for(const [glyph,w] of run){
        for(const [dy,row] of glyph.entries())for(let dx=0;dx<w;dx++){
          if((1<<(w-1-dx))&row)g.fillRect(start+dx,j*9+dy+2,1,1)
        }
        start+=w+1
      }
    }
  })
  const X=x-.616,Z=z+.108
  k.quad([X,y-.082,Z],[x+.616,y-.082,Z],[x+.616,y+.118,z],[X,y+.118,z],
    white,labels,[0,(2-n)/3,1,(3-n)/3])
}

// The pulley lines repeat the same spacing the player saw on the
// lower gantry. The bells are fixed, but either pennant can be hauled.
function watch(k,{timber,canvas}) {
  const {island,frame,post,box,beam,quad,texture}=k
  const slate=texture('Latch · scalloped bottle glass',64,64,g=>{
    g.fillStyle=tar;g.fillRect(0,0,64,64)
    for(let row=-1;row<=4;row++)for(let i=-1;i<5;i++){
      const x=i*16+8*(row%2),y=row*16
      const col=k.pick(['#1e4e57','#1f4360','#305262','#245164','#3f6777'])
      for(let h=0;h<15;h++){
        const d=max(0,4-h)
        g.fillStyle=h<3?'#437e82':col
        g.fillRect(x+d,y+h,15-2*d,1)
      }
      g.fillStyle='#b6d79c84';g.fillRect(x+2,y+3,4,1)
      g.fillStyle='#1c253f70';g.fillRect(x+13,y+5,2,9)
    }
  })
  const loft=island('Latch · signal loft',()=>{
    k.building({x:23,z:-11.65,w:6,d:2.73,h:6.88},()=>{
      frame(23,3.6,-11.65,0,1,()=>{
        box(0,.19,0,5.86,.38,2.58,'#774947',timber)
        box(0,.42,0,5.96,.087,2.64,rush,timber)
        box(0,.31,1.301,5.84,.052,.061,brass)
        box(0,1.94,-1.11,5.21,3.1,.128,sea,timber)
        box(0,1.32,-1.019,5.21,1.32,.081,oak,timber)
        for(const s of sides){
          for(const z of [-1.08,1.05]){
            const x=s*2.54
            post(x,1.98,z,.192,3.43,oak,.158,8,timber)
            for(const y of [.54,.82,2.66,3.37]){
              post(x,y,z,.216,.133,bronze,.219)
              post(x,y+.053,z,.226,.036,brass)
            }
            beam([x,2.6,z],[s*1.68,3.46,z],.162,cedar,.18,timber)
          }
          box(2.53*s,.947,0,.12,1.02,1.98,green,timber)
          box(2.53*s,1.47,0,.186,.082,1.98,brass)
          for(let j=-2;j<=2;j++)post(2.53*s,2.27,j*.39,.041,1.68,sea,.047,5)
          // Luminous amber panes in the back of the watch.
          box(s*1.56,2.232,-.992,.93,1.56,.083,tar)
          for(let a=0;a<2;a++)for(let b=0;b<3;b++){
            box(s*(1.359+a*.398),1.766+b*.46,-.934,.349,.402,.055,b===2?lamp:'#ed8643')
          }
          box(s*1.66,.92,.665,.97,.93,.65,oak,timber)
          box(s*1.66,1.394,.665,1.09,.07,.726,cedar,timber)
          box(s*1.66,1.146,1.002,.151,.239,.03,brass)
          lampAt(k,s*2.524,2.4,1.384,.217)
          beam([s*2.524,2.7,1.384],[s*2.524,3.03,1.15],.046,iron)
          box(s*1.89,2.82,.88,.49,.47,.162,sea)
          for(let i=0;i<5;i++){
            const v=3.11+.212*i
            post(s*1.89,v,.883,.105,.192,bronze,.078,7)
          }
        }
        box(0,3.305,1.077,5.89,.299,.286,sea,timber)
        box(0,3.405,1.238,5.92,.056,.061,brass)
        for(const [i,x] of [-1.42,0,1.42].entries()){
          const a=x*.87
          beam([x,3.184,.718],[a,1.237,1.02],.049,rush)
          beam([x+.07,3.184,.718],[a+.09,1.25,1.04],.028,cotton)
          post(a,1.274,1.043,.113,.212,i===1?brass:green,.083,6)
          post(a,1.031,1.043,.048,.247,i===1?lamp:cotton,.077,7)
          box(x,1.76,1.055,1.34,.299,.092,oak)
          nameplate(k,i,x,1.755,1.113)
        }
        // Hammered brass bell with an inlaid dark wave around its waist.
        post(0,3.083,1.236,.143,.49,iron,.098,8)
        for(const [y,r,h,top,c] of [
          [2.35,.087,.164,.068,iron],[2.451,.49,.058,.475,bronze],
          [2.512,.461,.064,.41,lamp],[2.579,.41,.076,.314,bronze],
          [2.758,.32,.295,.249,brass],[2.748,.314,.075,.308,green],
          [2.945,.249,.08,.168,bronze],[2.996,.171,.054,.141,lamp]
        ])post(0,y,1.3,r,h,c,top,14)
        // Two cambers meet under a brass ridge roll. A small upturn on
        // each end carries water away from the pulleys.
        box(0,3.52,0,6.08,.202,2.96,tar)
        for(const s of sides){
          const section=(x,v)=>[x,4.69+max(0,abs(x)-2.24)**2*.23-1.12*v**.79,s*1.69*v]
          for(let i=-8;i<8;i++){
            const x=i*.4
            for(let j=0;j<4;j++){
              const v=j*.25
              quad(section(x,v+.25),section(x+.4,v+.25),section(x+.4,v),section(x,v),
                white,slate,[i*.25,1-(j+1)*.29,(i+1)*.25,1-j*.29])
              if(i===-8||i===7){
                const u=i===-8?x:x+.4
                beam(section(u,v),section(u,v+.25),.115,bronze)
              }
            }
            beam(section(x,1),section(x+.4,1),.089,iron)
            beam(section(x,.006),section(x+.4,.006),.131,brass)
          }
          const end=s*3.18
          post(end,4.941,0,.121,.299,bronze,.085,6)
          post(end,5.173,0,.151,.214,brass,.012,5)
          beam([s*.35,4.77,0],[s*2.43,4.17,1.057],.046,rush)
          beam([0,6.337,-.04],[s*2.43,4.17,1.057],.026,cotton)
        }
        post(0,5.73,-.077,.107,2.62,cedar,.073,8,timber)
        for(const v of [4.826,5.05,6.756,6.953])post(0,v,-.077,.129,.074,brass)
        post(0,7.15,-.077,.139,.296,brass,.022,5)
        // Watch sheet, mitten, inkstone, and a roll of linen.
        box(1.7,1.449,.64,.579,.018,.51,wax)
        for(let j=0;j<5;j++)box(1.68,1.464,.477+j*.067,.293+.032*(j%3),.011,.023,sea)
        box(1.28,1.493,.89,.163,.129,.16,iron)
        beam([1.28,1.549,.89],[1.45,1.971,.85],.023,rush)
        box(-1.71,1.489,.638,.724,.134,.51,rhine,canvas)
        box(-1.58,1.587,.648,.54,.085,.4,wax,canvas)
        box(-1.69,1.673,.66,.138,.093,.256,scarlet)
        box(-1.778,1.688,.616,.094,.051,.087,scarlet)
      })
    })
  })
  const colors=[['#ffb519','#ee7431','#fff898'],['#ce2444','#851431','#ff9a57']]
  const flags=colors.map(([body,shade,trim],index)=>island(index?'Quiet steps':'Market call',()=>{
    frame(23,3.6,-11.65,0,1,()=>{
      for(let i=0;i<16;i++){
        const point=(u,v)=>{
          const tip=u>12?1-(u-12)*.175:1
          return [.067+u*.188,6.055+(.5-v)*1.326*tip+.121*sin(u*.52)-.029*u,-.055+.175*sin(u*.806)]
        }
        for(const [a,b,c] of [[0,.068,trim],[.068,.16,shade],[.16,.84,body],[.84,.932,shade],[.932,1,trim]]){
          quad(point(i,a),point(i+1,a),point(i+1,b),point(i,b),c,canvas,[i/6,a,(i+1)/6,b],
            [i/86,(i+1)/86,(i+1)/86,i/86])
        }
      }
    })
  }))
  return (t,v)=>{
    const front=!(v.z< -12.55&&v.x>17.3)
    loft.visible=front
    for(const [i,o] of flags.entries()){
      o.visible=front&&v.pennant===i+1
      o.position.y=v.reduceMotion?0:.052*sin(t*1.37)
    }
  }
}

// The chosen welcome is still visible on the public jetty afterwards.
// Each sailcloth square has its own hem and a spray of sewn flowers.
function welcome(k,{mesh}) {
  const {island,texture,quad,tri,beam,post}=k
  const sail=texture('Latch · best sailcloth',96,480,g=>{
    const rect=(color,...r)=>{g.fillStyle=color;g.fillRect(...r)}
    for(let j=0;j<5;j++){
      const y=96*j,edge=j%2?rhine:bronze
      const petal=[scarlet,green,'#424483',sea,rhine][j]
      rect(edge,0,y,96,96)
      rect(j%2?'#ffd871':'#ffb233',2,y+2,92,92)
      for(const a of [5,90]){
        rect(edge,a,y+4,1,88)
        rect(edge,4,y+a,88,1)
        for(let u=3;u<96;u+=5){
          rect(wax,a+1,y+u,2,3)
          rect(wax,u,y+a+1,3,2)
        }
      }
      for(const s of sides){
        const x=s>0?0:95
        for(let p=0;p<6;p++){
          const u=x+s*(13+p%3*11),v=y+(s>0?13:64)+(p/3|0)*16+p%3*2
          rect(sea,u,v,1,12)
          rect(sea,u+1,v+6,3,2)
          rect(sea,u-3,v+9,3,2)
          rect(petal,u-2,v-4,5,9)
          rect(petal,u-4,v-2,9,5)
          rect(wax,u-1,v-1,3,3)
        }
      }
    }
    for(let n=0;n<29;n++){
      const u=round(44+sin(n*.6)*17+n%2*8),v=8+n*15
      rect('#71313095',u,v,4,5)
      rect('#71313095',u+1,v-2,3,2)
      for(let j=0;j<3;j++)rect('#71313095',u-1+j*2,v+6,j?1:2,1)
    }
  })
  const carpet=island('Every sail in Latch',()=>{
    quad([-15.95,1.218,-2.5],[-14.05,1.218,-2.5],[-14.05,1.218,-12],[-15.95,1.218,-12],white,sail)
  })
  carpet.traverse(o=>{o.castShadow=false})
  const curtains=island('Finch’s private landing',()=>{
    for(const side of sides){
      const x=-15+3.08*side
      for(const z of [-13,-6]){
        post(x,2.61,z,.074,3.19,oak,.063)
        post(x,4.23,z,.098,.134,brass,.051)
        for(let j=0;j<3;j++)post(x,3.98+j*.057,z,.101,.05,cotton)
      }
      // Draw the seaward edge clear of the gangway and the pilot.
      const top=z=>4.06-.24*sin((z+13)*PI/7)
      const low=z=>side<0?2.37+1.02*sin((z+13)*PI/7):1.49
      const edge=(z,y)=>[x+.083*sin(z*7),y,z]
      for(let j=0;j<28;j++){
        const a=-13+j*.25,b=a+.25
        const A=edge(a,top(a)),B=edge(b,top(b))
        beam(A,B,.041,cotton)
        quad(edge(a,low(a)),edge(b,low(b)),B,A,white,mesh,[j*.5,0,(j+1)*.5,4])
        if(j%2===0){
          const c=a+.5
          tri(A,edge(c,top(c)),edge(b,top(b)-.419),j%4?rhine:scarlet)
          beam(A,edge(b,top(b)-.419),.028,brass)
          beam(edge(b,top(b)-.419),edge(c,top(c)),.028,brass)
        }
        if(j%3===1)post(...edge(a,low(a)),.049,.117,bronze,.055,5)
      }
    }
  })
  return flag=>{
    carpet.visible=flag===1
    curtains.visible=flag===2
  }
}

export function buildDetails(k,terrain,pass) {
  k.random(718396)
  const swatch=surfaces(k)
  rack(k,swatch)
  const read=inscription(k,pass)
  const call=shoal(k,terrain,swatch)
  const boat=passage(k,swatch)
  const mast=watch(k,swatch)
  const landing=welcome(k,swatch)
  return (t,view)=>{
    const level=-.7+.6*view.tide
    read(t,view,level)
    call(view)
    boat(t,level,view.reduceMotion)
    mast(t,view)
    landing(view.pennant)
  }
}
