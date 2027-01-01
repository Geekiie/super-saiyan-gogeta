// The ferry's maintenance works. Everything the player needs to read is
// repeated in shapes, including the notes and the high-water mark.
const {PI,sin,cos,min,max,hypot,abs,round,floor}=Math
const tau=PI*2,both=[-1,1]
const iron='#202336',tar='#483139',cedar='#964b39',earth='#62332b',red='#c23e2a'
const gold='#d88a43',sun='#ffbf53',shine='#ffe9a2',chalk='#fff5cc'
const well='#213447',patina='#327c77',jade='#4fae94',pearl='#b5ffe1',foam='#4ceddf'
const sat=v=>min(1,max(0,v))

function enamel(kit) {
  const colours='- 1f2033 412636 9d482c e89534 ffc05a fff2b2 13344a 21525e 45867a a8e4b0 41cece 8cfff8 ffffe6 c94224'.split(' ')
  function plate(name,w,h,draw) {
    return kit.texture('Dry Bell · '+name,w,h,g=>{
      let current=0
      const line=(x,y,width,c)=>{
        if(!c)return
        if(c!==current)g.fillStyle='#'+colours[current=c]
        g.fillRect(x,y,width,1)
      }
      draw(line,(x,y,c)=>line(x,y,1,c))
    })
  }
  const patina=plate('Patina',72,52,(line,pixel)=>{
    for(let y=0;y<52;y++)line(0,y,72,13)
    for(let i=0;i<220;i++){
      const x=floor(kit.rr(0,72)),y=floor(kit.rr(0,52))
      const c=kit.pick([6,10,10,10,9]),l=floor(kit.rr(1,8))
      line(x,y,l,c)
      if(i%7===0)line(x-1,y+1,l+3,10)
      if(i%5===0)pixel(x,y+2,9)
    }
  })
  // Upper and lower borders carry alternating lengths of the two mooring
  // ropes. The same bronze plaques identify the bell and the sight glass.
  const marks=[]
  for(let n=0;n<=4;n++)marks.push(plate('Cloisonne '+n,40,40,(line,pixel)=>{
    for(let y=0;y<40;y++)for(let x=0;x<40;x++){
      const u=x-19.5,v=y-19.5,a=abs(u),b=abs(v),d=a+b
      let c=d>20?0:d>18?1:d>16?x+y<40?6:4:d>15?3:d>13?1:v<0?8:7
      if(d<13) {
        if(n===0) {
          if(v<2?a<=(v+10)*.51:hypot(a,v-2)<6.8)c=a>4.7?9:11
          if(v>1&&v<5&&a>2&&u<0)c=13
        }else if(n===4) {
          if(a<4+floor((v+6)*.19)&&v>=-6&&v<4)c=u>=2?4:5
          if(a<7&&v>=3&&v<5 || a<1.5&&b>=6&&b<9 || u<0&&u>=-3&&v>-5&&v<1)c=6
        }else for(let i=0;i<n;i++){
          const r=abs(u-(i-(n-1)/2)*7)+b*.54
          if(r<3.3)c=v<0?6:4
          if(r<1.5)c=13
        }
      }
      pixel(x,y,c)
    }
  }))
  const band=plate('Double braid',128,28,(line,pixel)=>{
    for(let y=0;y<28;y++)for(let x=0;x<128;x++){
      const v=y-13.5,w=abs(v),s=5*sin(tau*x/32)
      let c=w>=12?3:w>=11?6:w>=9?4:w>=8?2:7
      if(abs(v-s)<2)c=abs(v-s)<1?10:9
      if(abs(v+s)<2)c=v+s<0?6:4
      if(w<2&&abs(s)>4.5)c=6
      pixel(x,y,c)
    }
  })
  const strip=plate('Salt line',128,30,(line,pixel)=>{
    for(let x=0;x<128;x++) {
      const top=3+round(sin(tau*3*x/128)+sin(tau*x/128))
      const base=20+round(2.5*cos(tau*x/32))+floor(kit.rr(-1,3))
      for(let y=0;y<30;y++) {
        let c=y<top||y>base?9:y<7?10:y<17?13:10
        if(y===5||y===18)c=6
        if(x%16<=1&&y>=9&&y<16)c=7
        if(y>=base&&kit.rr(0,1)<.39)c=10
        pixel(x,y,c)
      }
    }
  })
  return {patina,marks,band,strip}
}

// Rings lie on the axle plane. Build an actual annulus, with a dark inner
// return and a raised outer edge, instead of a stack of intersecting planks.
function rim(k,x,y,z,r,w,d,c,tex,from=0,to=tau,count=32,repeat=1) {
  const p=(a,t,u)=>[x+t*cos(a),y+t*sin(a),z+u]
  for(let i=0;i<count;i++) {
    const a=from+(to-from)*i/count,b=from+(to-from)*(i+1)/count
    const back=-d/2,face=d/2
    const A=p(a,r,face),B=p(a,r+w,face),C=p(b,r+w,face),D=p(b,r,face)
    const E=p(a,r,back),F=p(a,r+w,back),G=p(b,r+w,back),H=p(b,r,back)
    k.quad(A,B,C,D,c,tex,tex?[0,i*repeat/count,1,(i+1)*repeat/count]:null)
    k.quad(H,G,F,E,c)
    k.quad(E,A,D,H,c)
    k.quad(B,F,G,C,c)
    if(to-from<tau-.0001){
      if(i===0)k.quad(E,F,B,A,c)
      if(i===count-1)k.quad(D,C,G,H,c)
    }
  }
}

function truss(k,x,z,w,h) {
  const {box,post,beam,grain}=k
  for(const s of both){
    const a=x+s*w
    post(a,.03,z,.31,1.21,iron,.238,10)
    box(a,h*.5,z,.264,h,.249,cedar,grain)
    box(a,h*.5,z+.13,.103,h,.037,earth)
    for(const b of [.64,h-.39,h]){
      box(a,b,z,.34,.152,.33,well)
      box(a,b+.041,z,.347,.032,.341,gold)
      box(a,b-.019,z+.163,.05,.057,.04,sun)
    }
    beam([a,h-.81,z],[a-s*.67,h-.09,z],.157,earth,.191,grain)
    post(a,h+.24,z,.152,.32,gold,.02)
    const u=a+s*.27
    for(let j=0;j<3;j++)box(u+j*s*.11,h+.104+j*.048,z,.21,.056,.47,gold)
  }
  box(x,h-.078,z,w*2+.66,.245,.328,earth,grain)
  box(x,h+.049,z,w*2+.82,.114,.44,well)
  box(x,h+.121,z,w*2+.77,.04,.42,sun)
  box(x,h-.168,z+.17,w*2+.66,.044,.054,gold)
}

function pennant(k,x,y,z,h,scale=1) {
  const {quad,tri,beam}=k
  beam([x-.236*scale,y,z],[x+.236*scale,y,z],.052,earth)
  const p=(u,f)=>[x+u*scale,y-h*f,z+.09*f+.09*sin(f*PI)]
  for(const s of both)for(let n=0;n<5;n++){
    const u=s*.18,a=n*.17,b=a+.17
    quad(p(0,b),p(u,b),p(u,a),p(0,a),n===1||n===4?sun:s<0?'#f36f21':red,null,null,[b*.045,b*.045,a*.045,a*.045])
    if(n===4)tri(p(0,b),p(u,b),p(u,1),red,null,null,.036)
  }
  for(const s of both)tri(p(0,.42),p(0,.7),p(s*.109,.55),shine,null,null,.017)
}

function sprocket(k,x,y,z,r) {
  const {beam,box}=k
  rim(k,x,y,z,r*.71,.21*r,r*.38,iron,null,0,tau,18)
  rim(k,x,y,z+r*.207,r*.67,.104*r,r*.097,gold,null,0,tau,18)
  for(let i=0;i<12;i++) {
    const P=s=>[x+r*s*cos(tau*i/12),y+r*s*sin(tau*i/12),z]
    beam(P(.84),P(1),.19*r,cedar,.33*r)
    if(!(i%2))beam(P(.09),P(.71),.13*r,gold,.15*r)
  }
  box(x,y,z,.44*r,.44*r,.62*r,tar)
  box(x,y,z+.34*r,.217*r,.217*r,.12*r,shine)
}

function landing(k,z0,z1,w) {
  const {box,post,beam,glow}=k
  const x=w-.5,z=z1-.12
  for(const s of both) {
    const a=x*s
    for(const u of [z,z0+.51]){
      const rope=u===z?.091:.065
      post(a,3.81,u,rope,9.7,earth)
      for(let i=0;i<3;i++)post(a,.58+.119*i,u,rope+.036,.092,i%2?earth:gold)
      post(a,.15,u,.183,.62,well,.16,10)
      post(a,.4,u,.19,.082,sun)
      post(a,-.09,u,.31,.24,iron)
      if(u===z)continue
      post(a,1.38,u,.122,.31,shine,.127)
      post(a,1.193,u,.198,.09,tar)
      post(a,1.616,u,.234,.17,gold,.09)
      glow(a,1.37,u,1.09,'#ff8b2e')
    }
    sprocket(k,a,.85,z,.59)
    box(a,.252,z,.742,.284,.65,iron)
    beam([a,.71,z],[a+s*.47,.084,z],.095,gold,.23)
    pennant(k,a-.21*s,2.786,z+.09,1.28)
  }
  box(0,.279,z,x*2,.34,.291,earth,k.grain)
  box(0,.44,z,x*2,.073,.318,gold)
  for(const s of both)for(let i=0;i<3;i++) {
    const u=s*(1.42+.23*i)
    box(u,.32,z,.139,.405,.37,patina)
    box(u,.35,z+.193,.064,.062,.033,sun)
  }
  rim(k,0,.47,z+.126,.26,.08,.08,sun,null,0,tau,14)
  for(let i=0;i<3;i++)beam([-.146,.4+i*.072,z+.128],[.146,.4+i*.072,z+.128],.04,shine)
}

function pointer(k,x,y,z,s,n) {
  const {box,tri,sprite}=k
  const u=x+s*.41
  box(u,y,z,.91,.426,.082,well)
  for(const d of both)box(u,y+d*.233,z,.91,.055,.099,gold)
  tri([x+s*1.24,y,z+.037],[x+s*.839,y+.39,z+.037],[x+s*.839,y-.39,z+.037],sun)
  tri([x+s*1.114,y,z+.047],[x+s*.833,y+.25,z+.047],[x+s*.833,y-.25,z+.047],red)
  sprite(u,y,z+.064,.718,.718,k.marks[n])
}
function signs(k) {
  for(const s of both) {
    // Keep the central landing clear even with both signs extended.
    const x=s*1.94
    k.post(x,.606,.127,.092,1.46,earth)
    k.post(x,1.28,.127,.118,.062,sun)
    k.post(x,1.453,.127,.101,.282,gold,.01)
    k.post(x,.023,.127,.211,.17,well,.14)
    pointer(k,x,1.034,.192,s,s===1?4:0)
  }
}

function gauge(k,x,z) {
  const {post,box,beam,island,sprite,marks,glow}=k
  truss(k,x,z-.27,2.34,3.1)
  for(const s of both){
    const a=x+s*1.87
    pennant(k,a,2.58,z-.137,1.436)
    post(a,.073,z-.08,.23,1.61,iron,.176,10)
    post(a,.864,z-.08,.24,.098,gold)
    post(a,1.211,z-.08,.29,.806,patina,.121,12)
    post(a,1.653,z-.08,.15,.079,gold)
    box(a,1.7,z-.286,.192,.147,.548,earth)
  }
  // Open sight-glass. Mineral deposits under the second line meet the
  // float exactly when the counterweight is full enough to answer.
  box(x,1.295,z-.079,2.7,3.25,.446,well)
  box(x,1.396,z+.173,2.52,2.89,.079,iron)
  box(x,1.073,z+.246,1.399,1.942,.104,'#103044')
  box(x,.202,z+.307,2.32,.259,.29,patina,k.grain)
  box(x,.334,z+.307,2.428,.036,.314,sun)
  const high=1.47
  for(const s of both){
    const u=x+s*.81
    box(u,1.123,z+.344,.22,1.79,.137,gold)
    box(u+s*.236,high,z+.294,.423,.138,.12,chalk)
    box(u+s*.236,high-.072,z+.314,.42,.02,.14,jade)
    for(let n=1;n<=3;n++) {
      const y=.39+.54*n
      box(u,y,z+.418,.26,.061,.045,n===2?chalk:sun)
      for(let j=0;j<n;j++)box(u+s*(.183+.087*j),y,z+.366,.046,.11,.052,n===2?iron:gold)
    }
  }
  const liquid=island('Counterweight gauge',()=>{
    box(0,.5,0,1.386,1,.102,'#1aa3aa')
    for(let i=0;i<18;i++)box(k.rr(-.57,.57),k.rr(.03,.99),.058,k.rr(.019,.16),.013,.018,foam)
    box(0,.98,.078,1.397,.04,.08,pearl)
  })
  liquid.position.set(x,.35,z+.37)
  const answer=island('III · I · II',()=>{
    for(const [i,n] of [3,1,2].entries())sprite(x+(i-1)*.76,2.483,z+.49,.80,.80,marks[n])
  })
  for(const s of both) {
    beam([x+s*1.29,2.153,z+.273],[x+s*1.29,2.827,z+.273],.084,gold)
    for(const y of [2.123,2.86])box(x,y,z+.29,2.67,.073,.096,gold)
    glow(x+s*1.1,2.966,z+.2,.83,'#ffa53c',.59)
  }
  let h
  return (t,v,dt)=>{
    const target=v.load??0
    h=h==null||v.reduceMotion?target:h+(target-h)*(1-Math.exp(-dt*9))
    liquid.scale.y=.04+h*.54
    answer.visible=target===2&&abs(h-target)<.12
  }
}

function bellRack(k,x,z) {
  const {box,post,island,frame,sprite,marks,glow}=k
  truss(k,x,z,2.64,3.49)
  const chimes=[]
  for(const s of both)pennant(k,x+s*2.39,2.545,z+.135,1.69)
  for(let i=0;i<3;i++) {
    const u=x+(i-1)*1.54
    box(u,3.47,z,.248,.385,.492,iron)
    box(u,3.55,z,.264,.082,.521,gold)
    const bell=island('Marked bell '+(i+1),()=>{
      post(0,-.248,0,.062,.652,iron)
      rim(k,0,-.49,0,.118,.052,.05,gold,null,0,tau,12)
      frame(0,-.63,0,0,1.07-i*.127,()=>{
        // Cast rim and flared skirt around a free-hanging tongue.
        for(const [y,h,r,u,c] of [
          [0,.104,.142,.065,gold],[-.114,.168,.376,.137,gold],
          [-.208,.094,.376,.391,sun],[-.336,.224,.401,.361,patina],
          [-.626,.401,.491,.376,jade],[-.814,.143,.533,.46,gold],
          [-.955,.208,.641,.501,patina],[-1.071,.077,.668,.652,iron],
          [-1.142,.085,.702,.642,gold],[-1.197,.038,.706,.686,shine],
          [-1.284,.203,.065,.075,earth],[-1.405,.162,.112,.063,sun],
          [-1.532,.124,.024,.114,gold]
        ])post(0,y,0,r,h,c,u,16)
        for(let j=0;j<12;j++)post(.54*sin(j*tau/12),-.911,.54*cos(j*tau/12),.023,.106,sun,.022,5)
        sprite(0,-.62,.495,.637,.637,marks[i+1])
      })
    })
    bell.position.set(u,3.342,z)
    const rope=island('Clapper '+(i+1),()=>{
      post(u,.304,z,.019,.74,earth)
      post(u,.145,z,.175,.23,gold,.084)
      post(u,.025,z,.211,.068,well)
      post(u,.994,z,.042,.751+i*.199,sun)
      post(u,.56,z,.096,.32,red)
      post(u,.638,z,.099,.039,shine)
    })
    const lamps=[]
    for(const child of bell.children)if(!child.material.map){
      child.material=k.keep(child.material.clone())
      child.material.emissive.set('#ffae34')
      lamps.push(child.material)
    }
    glow(u,3.242,z+.29,1.36,'#ff8f29',.54)
    chimes.push({bell,rope,lamps})
  }
  return (t,v)=>{
    for(let i=0;i<3;i++){
      const c=chimes[i]
      const on=v.peal===i+1
      if(on&&!c.was)c.at=t
      c.was=on
      const age=c.at==null?99:max(0,t-c.at)
      const a=(v.reduceMotion?0:1)*Math.exp(-age*3.4)
      c.bell.rotation.x=a*sin(age*16)*.49
      c.bell.rotation.z=a*sin(age*12)*.12
      c.rope.position.y=-a*.314
      for(const m of c.lamps)m.emissiveIntensity=(on?.31:0)+(v.reduceFlashes?.13:.45)*sat(1-age*2.2)
    }
  }
}

// The horseshoe links run vertically below the tread. Their broad forged
// eyes surround a line of narrow boards, with a brass key down the centre.
function linkway(k,plan) {
  const {box,post,beam,island}=k
  const {z0,z1}=plan.find(p=>p.id==='chain')
  const span=(z1-z0)/4
  for(const z of [z0,z1])for(const s of both) {
    post(s*1.646,-.947,z,.236,2.83,well,.172,10)
    post(s*1.646,.49,z,.219,.088,gold)
    post(s*1.646,.608,z,.135,.16,shine,.036)
    k.glow(s*1.646,.608,z,1.08,'#ff9933',.63)
  }
  const bridge=island('The ferry chain',()=>{
    for(let j=0;j<4;j++) {
      const z=z0+(j+.5)*span
      for(const s of both) {
        const end=(a,v)=>[v*cos(a),-.043,z+s*(.292+v*sin(a))]
        for(let i=0;i<12;i++) {
          const a=i*PI/12,b=a+PI/12
          const p=end(a,1.04),q=end(b,1.04)
          const c=i%3===1?gold:'#a96337'
          beam(p,q,.206,c,.239,k.grain)
          const u=end(a,1.111),v=end(b,1.111)
          u[1]=v[1]=.081
          beam(u,v,.034,sun,.037)
          if(i===3||i===8)post(p[0],.089,p[2],.053,.051,shine,.045,6)
        }
        box(1.04*s,-.043,z,.233,.21,.587,gold)
        box(s*1.111,.068,z,.042,.046,.606,sun)
        box(s*1.302,-.112,z,.252,.182,span-.015,well,k.grain)
        box(s*1.41,.007,z,.046,.066,span-.021,jade)
        for(let i=0;i<5;i++){
          const u=z-span*.5+span*(i+.5)/5
          post(s*1.3,.007,u,.038,.064,gold,.031,6)
        }
        // Hampered links along a central keel.
        for(let i=0;i<9;i++){
          const a=i*PI/9,b=a+PI/9
          const pt=u=>[s*.032,-.606+.434*sin(u),z+.96*cos(u)]
          beam(pt(a),pt(b),.213,iron,.24,k.grain)
        }
      }
      for(let i=0;i<7;i++){
        const u=z+span*(i-3)/7
        box(0,-.101,u,1.42,.121,span/7-.046,i===3?gold:i%2?cedar:earth,k.grain)
        box(0,-.042,u,.78,.061,.086,i===3?shine:gold)
        for(const s of both)post(.633*s,-.034,u,.031,.035,sun,.031,6)
      }
      for(const s of both)for(let i=0;i<3;i++){
        const u=z-span*.5+(i+1)*span/4
        beam([s*.412,.011,u+.093],[0,.011,u-.144],.069,i===1?shine:gold,.038)
      }
    }
  })
  return (t,v)=>{bridge.position.y=-2.32*(1-sat(v.bridge??0))}
}

// Bourdon on a pair of trunnions. A white tide band is visible through
// the cutaway ribs and travels around the axle as the barrel turns.
function casting(k,z) {
  const {box,beam,quad,island,tri,frame}=k
  const y=3.4,r=4.48,n=48
  for(const s of both) {
    const u=s*5.325
    box(u,1.957,z-.65,.548,5.315,1.57,well,k.grain)
    box(u,4.46,z-.65,.752,.282,1.847,patina,k.grain)
    box(u,4.635,z-.65,.793,.081,1.921,gold)
    for(const h of [.22,3.447]){
      box(u,h,z-.65,.654,.306,1.73,earth)
      box(u,h+.086,z-.65,.686,.063,1.786,sun)
    }
    beam([u+.412*s,.038,z+.94],[u,2.677,z-.19],.257,earth,.32)
    pennant(k,u,4.216,z+.324,1.344,1.26)
    sprocket(k,u-.17*s,1.42,z+.387,.735)
  }
  const drum=island('The Dry Bell · cast barrel',()=>{
    for(const b of [0,-3.735]){
      rim(k,0,0,b,4.03,.494,.26,patina,null,0,tau,n)
      rim(k,0,0,b+.121,4.01,.087,.178,gold,null,0,tau,n)
      rim(k,0,0,b+.202,4.108,.051,.069,shine,null,0,tau,n)
      rim(k,0,0,b+.154,4.386,.12,.101,gold,null,0,tau,n)
    }
    for(let i=0;i<n;i++) {
      const a=i*tau/n,b=(i+1)*tau/n,m=(a+b)/2
      const p=(a,r,z)=>[r*cos(a),r*sin(a),z]
      const A=(r,z)=>p(a,r,z),B=(r,z)=>p(b,r,z)
      const goldEdge=i%2?gold:sun
      // Ropework recessed into the lip of the mould.
      quad(A(4.16,.172),A(4.38,.172),B(4.38,.172),B(4.16,.172),chalk,k.band,[i/8,0,(i+1)/8,1])
      if(i%2===0){
        const c=p(m,4.493,.015),d=p(m,4.762,.015)
        beam(c,d,.26,goldEdge,.307)
      }
      if(i%3===0){
        beam(A(4.11,-.04),A(4.11,-3.704),.165,well,.227,k.grain)
        beam(A(4.22,-.044),A(4.22,-3.694),.058,gold,.132)
        const l=A(4.146,.265),u=A(4.396,.265)
        beam(l,u,.09,iron,.103)
        beam(A(4.215,.318),A(4.345,.318),.069,shine,.09)
      }
      if(abs(sin(m))<.785){
        quad(A(r,-.102),B(r,-.102),B(r,-3.71),A(r,-3.71),i%3===0?patina:jade,k.grain,[.4,2])
        quad(A(4.01,-2.661),B(4.01,-2.661),B(4.01,-3.642),A(4.01,-3.642),chalk,k.strip,[i/6,0,(i+1)/6,1])
      }
      if(sin(m)>.418) {
        // Chalk witness mark above the dry side of the gate.
        quad(A(3.914,.205),A(4.01,.205),B(4.01,.205),B(3.914,.205),chalk)
        quad(A(3.926,.2),B(3.926,.2),B(3.926,-1.02),A(3.926,-1.02),chalk,k.strip,[i/6,0,(i+1)/6,1])
      }
    }
    // At rest a sickle of bronze crosses the foot of the stair.
    for(let i=-7;i<=7;i++){
      const x=i*.338
      const edge=-Math.sqrt(4.2*4.2-x*x)
      const top=-1.956+.178*(i%2===0)
      box(x,(edge+top)/2,0,.113,top-edge,.219,well,k.grain)
      box(x,top,.017,.176,.123,.285,gold)
    }
    for(const h of [-2.21,-2.87]) {
      box(0,h,.062,5.77,.219,.212,earth,k.grain)
      box(0,h+.074,.173,5.751,.06,.05,sun)
      for(let j=-5;j<=5;j++)box(j*.50,h-.016,.197,.066,.065,.04,gold)
    }
    rim(k,0,-2.41,.244,.438,.127,.11,gold,null,0,tau,24)
    for(let i=0;i<8;i++) {
      const a=tau*i/8
      tri([0,-2.41,.325],[.26*cos(a-.33),-2.41+.26*sin(a-.33),.325],
        [.413*cos(a),-2.41+.413*sin(a),.325],sun)
    }
  })
  drum.position.set(0,y,z)
  // Cut a section through the casting as the observer enters. Keep the
  // real shadow and expose the low waterline until the last stair.
  for(const child of drum.children){
    const base=child.material
    const mat=child.material=k.keep(base.clone())
    mat.customProgramCacheKey=()=>base.customProgramCacheKey()+'-casting'
    mat.onBeforeCompile=(shader,renderer)=>{
      base.onBeforeCompile(shader,renderer)
      shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        float section=clamp(.643*(-rhPlayer.z-16.6),0.,1.);
        float height=8.65-5.55*section-2.79*clamp(.51*(-rhPlayer.z-19.25),0.,1.);
        if(rhWorld.y>height) discard;`)
    }
  }
  return (t,v)=>{drum.rotation.z=PI*sat(v.turn??0)}
}

function counterweight(k,x,z,s) {
  const {box,post,island,beam,sprite}=k
  // The two levers work against each other. Filling the caisson tensions
  // its rope, lights its mark and pulls the heavy bucket down.
  const a=x+s*.571
  box(a,1.55,z,.286,4.882,.31,earth,k.grain)
  beam([a,2.525,z],[x+s*1.674,3.483,z],.217,tar,.192)
  box(x+s*1.009,3.491,z,2.004,.246,.362,well)
  box(x+s*1.009,3.614,z,2.021,.055,.38,gold)
  for(const y of [.255,.563,1.378,2.91,3.82])box(a,y,z,.406,.118,.399,gold)
  const bucketX=x+s*1.461
  const reel=island('Pawl',()=>sprocket(k,0,0,0,.439))
  reel.position.set(bucketX,3.407,z+.263)
  const bucket=island('Water caisson',()=>{
    post(0,-.606,0,.56,1.056,patina,.538,12,k.grain)
    for(const y of [-1.1,-.94,-.28,-.073])post(0,y,0,.584,.079,y<-.1?gold:sun,.584,12)
    for(const u of both)beam([u*.537,-.119,0],[0,.382,0],.041,iron)
    post(0,-.05,0,.488,.047,well,.488,12)
    sprite(0,-.58,.589,.803,.803,k.marks[0])
  })
  const line=island('Suspension line',()=>post(0,-.5,0,.034,1,gold))
  const water=island('Water in caisson',()=>post(0,-.014,0,.487,.035,foam,.487,12))
  line.position.set(bucketX,3.426,z+.24)
  const lever=island('Sluice lever',()=>{
    box(0,.359,0,.062,.722,.093,iron)
    box(0,.726,0,.192,.232,.189,red)
    box(0,.71,0,.211,.066,.207,shine)
  })
  lever.position.set(x,.59,z+.22)
  box(x,.302,z,.37,.62,.364,earth,k.grain)
  rim(k,x,.59,z+.21,.183,.101,.165,gold,null,0,tau,16)
  const lit=island('Ballast indicator',()=>sprite(x,.365,z+.369,.375,.375,k.marks[0]))
  let fill
  return (t,v,dt)=>{
    const loaded=!!(s<0?v.left:v.right)
    fill=fill==null||v.reduceMotion?+loaded:fill+(+loaded-fill)*(1-Math.exp(-dt*4))
    const top=2.091-2.083*fill
    bucket.position.set(bucketX,top,z+.24)
    water.visible=fill>.01
    water.position.copy(bucket.position)
    water.scale.x=water.scale.z=Math.sqrt(fill)
    line.scale.y=3.426-top-.37
    reel.rotation.z=-s*5*fill
    lever.rotation.z=s*(fill-.5)*1.596
    lit.visible=loaded
  }
}

function altar(k,z,h) {
  const {post,box,tri,beam,glow,island}=k
  const y=h+1.616
  for(const s of both) {
    const x=2.125*s
    post(x,h+.693,z,.289,2.524,well,.215,10,k.grain)
    for(const b of [.077,.194,1.671,1.967])post(x,h+b,z,.31,.111,gold)
    post(x,h+2.366,z,.204,.791,sun,.044)
    pennant(k,x,h+1.846,z+.365,1.332,1.17)
    post(x,h+2.79,z,.106,.243,shine,.016)
    glow(x,h+2.72,z,1.434,'#ffc95a')
    beam([x,h+1.172,z],[s*.34,h+.294,z],.185,patina,.271,k.grain)
    // Wheat ears, both cupped inward towards the sun.
    for(let j=0;j<3;j++) {
      const X=(1.12+j*.266)*s
      const H=1.793-j*.196,U=s*(j-1)*.239
      const p=(v,u)=>[X+U*v+u,h+.442+H*v,z+.101]
      beam(p(0,0),p(1.141,0),.033,sun)
      for(let i=0;i<6;i++) {
        const d=i%2?s:-s,t=.431+i*.097
        tri(p(t,0),p(t+.089,d*.121),p(t+.185,d*.138),i%2?gold:shine)
        tri(p(t,0),p(t+.185,d*.138),p(t+.094,d*.015),sun)
      }
    }
  }
  for(const [r,c] of [[.42,earth],[.551,gold],[.61,sun],[.76,patina],[.885,shine]])
    rim(k,0,y,z,r,.074,.18,c)
  for(let i=0;i<20;i++) {
    const p=(r,j=0)=>[r*cos((i+j)*tau/20),y+r*sin((i+j)*tau/20),z+.042]
    tri(p(.94,-.41),p(i%2?1.037:1.304),p(.94,.41),i%2?gold:sun)
    tri(p(.44,-.55),p(0),p(.44,.55),i%2?red:gold)
    beam(p(.679),p(.771),.031,gold,.117)
  }
  const dawn=island('Answer from above',()=>{
    for(let i=0;i<24;i++) {
      const p=n=>[.439*cos(n*tau/24),y+.439*sin(n*tau/24),z+.116]
      tri(p(i),p(i+1),[0,y,z+.117],i%2?shine:chalk)
    }
  })
  for(const o of dawn.children){
    o.material=k.keep(o.material.clone())
    o.material.emissive.set('#ffc85b')
    o.material.emissiveIntensity=.71
  }
  box(0,h+.192,z+.39,3.978,.378,1.22,well,k.grain)
  box(0,h+.39,z+.39,4.059,.127,1.29,gold)
  box(0,h+.446,z+.39,3.654,.127,1.154,patina,k.grain)
  box(0,h+.516,z+.401,3.38,.023,.839,'#1ca4ac')
  for(let i=0;i<25;i++) {
    box(k.rr(-1.446,1.446),h+.531,z+k.rr(.039,.782),k.rr(.063,.359),.009,.024,k.pick([jade,pearl,foam]))
  }
  return (t,v)=>{dawn.visible=!!v.answered}
}

export function drawWorks(kit,T,keep,stage,plan) {
  const k={...kit,keep,...enamel(kit)}
  k.grain=k.patina
  const part=id=>plan.find(p=>p.id===id)
  const lift=part('lift'),intake=part('intake'),drum=part('drum'),gate=part('gate')
  landing(k,lift.z0,lift.z1,lift.x1)
  signs(k)
  const update=[
    gauge(k,-14,intake.z0+.214),bellRack(k,14,drum.z0+.12),
    linkway(k,plan),casting(k,part('casting').z0+.13),
    ...both.map(s=>counterweight(k,5.345*s,-13,s)),altar(k,gate.z0+.302,gate.y)
  ]
  let prev
  return (t,view)=>{
    const dt=prev==null?0:max(0,min(.1,t-prev))
    prev=t
    for(const step of update)step(t,view,dt)
  }
}
