// The Vey works were built as soundings as well as a watercourse. Glazed
// teeth count the water marks. The central span still carries its great bell.
const {abs,sin,cos,PI,round,floor,min,max}=Math
const tau=PI*2
const shadow='#30243b',oxide='#724041',copper='#ae623d',bronze='#824739'
const amber='#e89e46',gold='#ffd279',light='#fff3c0',salt='#a6f1cd'
const white='#ffffff',ink='#25243d',glaze='#31767a',blue='#215060'

function pigments({texture,rr,random,pick}) {
  function stamp(id,w,h,fn) {
    return texture('vey-'+id,w,h,c=>{
      random(85711+w*643+h*127)
      const rect=(x,y,W,H,paint)=>{
        c.fillStyle=paint
        c.fillRect(floor(x),floor(y),round(W),round(H))
      }
      const spot=(x,y,k)=>rect(x,y,1,1,k)
      fn(rect,spot,w,h)
    })
  }
  function wear(rect,w,h,amount=1) {
    for(let i=0;i<w*h*.23*amount;i++) {
      const a=rr(0,10)
      rect(rr(0,w),rr(0,h),rr(1,2.7),1,a>8?'#fff6d96e':a>5?'#8a787b4d':'#34173418')
    }
    // Powdered lichen pools in little shelves in the porous rock.
    for(let i=0;i<w*h*.0023*amount;i++) {
      const x=rr(0,w),y=rr(0,h)
      for(let j=0;j<13;j++) {
        const a=x+rr(-6,6),b=y+rr(-3,3)
        rect(a-1,b-1,rr(2,4),rr(1,3),pick(['#9b965639','#38525245','#fffedf40']))
      }
    }
  }
  const stone=stamp('quarry',128,90,(rect,dot,w,h)=>{
    rect(0,0,w,h,'#68525b')
    for(let j=0;j<6;j++) for(let i=0;i<5;i++){
      const y=j*15,x=i*32-(j%2)*16
      const shade=pick(['#edd2b3','#efddca','#dcc8bc','#dac6b3','#f0d4b6','#ebd0bc'])
      rect(x+1,y+1,31,14,shade)
      rect(x+1,y+1,30,1,'#ffefcb')
      rect(x+1,y+1,1,13,'#fae7c6')
      rect(x+31,y+1,1,13,'#8e747667')
      rect(x+2,y+13,29,2,'#96767555')
      rect(x+rr(0,20),y+2,rr(5,16),rr(2,5),'#fff4cd30')
      rect(x+rr(0,20),y+10,rr(6,12),rr(1,3),'#8d7f8052')
      for(let k=0;k<5;k++) {
        const l=x+rr(0,31),b=y+rr(0,1)
        rect(l,b,rr(1,3),rr(1,2),'#56465340')
        if(!k) rect(x+28,y+12,3,rr(1,4),'#68495470')
      }
    }
    wear(rect,w,h)
  })
  const chalk=stamp('chalk',48,48,(rect,dot,w,h)=>{
    rect(0,0,w,h,'#f8e4ca')
    for(let j=0;j<140;j++) rect(rr(0,w),rr(0,h),rr(1,8),rr(1,2),pick(['#89767436','#c1a28233','#fff9dd99']))
    wear(rect,w,h,1.6)
  })
  const wedge=stamp('wedge',34,31,(rect,dot,w,h)=>{
    rect(0,0,w,h,'#745963')
    rect(1,1,w-2,h-2,'#e8d6be')
    rect(1,1,w-4,2,'#fff1cb')
    rect(1,1,1,h-2,'#fee7cc')
    rect(w-3,3,1,h-4,'#ad8a78')
    rect(1,h-5,w-2,4,'#b49a8a')
    rect(1,h-2,w-2,1,'#74606a')
    for(let i=0;i<4;i++) rect(rr(1,w-5),1,rr(1,4),rr(1,4),'#91737588')
    wear(rect,w,h)
  })
  // The half-coin motif used on reed ferries began as a gauge mark.
  const current=stamp('half-fares',72,21,(rect,dot,w,h)=>{
    rect(0,0,w,h,ink)
    rect(0,1,w,h-2,'#688aa1')
    rect(0,2,w,h-4,'#225a78')
    for(let x=0;x<w;x++){
      if(x%6===0) rect(x,1,1,h-2,'#172f5955')
      if(x%4!==3) dot(x,1,light)
      if(x%4<2) dot(x,h-2,amber)
      const a=abs(x%36-18)
      const y=round(4.5*sin(tau*(x-9)/36))
      rect(x,11+y,1,2,'#1b314c')
      rect(x,9+y,1,2,'#59d4dc')
      rect(x,9+y,1,1,'#b9f1da')
      if(a<=5) {
        const r=Math.sqrt(25-a*a)
        rect(x,9-r,1,max(1,r+1),gold)
        rect(x,10-r,1,max(1,r-1),amber)
        if(a<3) rect(x,9,1,1,light)
      }
      if(a>15) rect(x,12,1,2,glaze)
      if(a===0) rect(x,6,1,4,light)
    }
    wear(rect,w,h,.46)
  })
  const seal=stamp('seal',64,64,(rect,dot,w,h)=>{
    for(let i=0;i<w;i++)for(let j=0;j<h;j++){
      const x=i-31.5,y=j-31.5,r=Math.hypot(x,y)
      if(r>31) continue
      const th=Math.atan2(x,y)
      const h=sin(24*th)
      let k=r>29?shadow:r>27?bronze:r>26?light:r>24?amber:r>21?(h>.52?gold:copper):
        r>20?gold:r>18?ink:r>15?blue:glaze
      if (r<19) {
        if (abs(x)<12 && y<4 && x*x/130+(y-4)**2/111<1) k=gold
        if (abs(x)<14 && abs(y-3)<1.1) k=amber
        if (abs(x)<2 && abs(y-8)<2) k=gold
        if (abs(x+5)<1.2 && y<1 && y>-4) k=light
        if (abs(y-11+abs(x)*.5)<1) k=salt
        if (abs(x)<2 && y<-6&&y>-11) k=amber
      }
      dot(i,j,k)
      if (r<26 && sin(th*2-.8)>.62) dot(i,j,'#ffe1a32a')
      if(rr(0,1)<.11) dot(i,j,'#43244d29')
    }
  })
  // One orthogonal mortar grid over the spandrel. Each step is cropped
  // just inside the laid keys to avoid fan-shaped courses at the spring.
  const spandrel=stamp('spandrel',390,168,(r,dot,w,h)=>{
    const colors=['#d0baa6','#e5ccae','#eed3b0','#dcc6b9','#ceb6a4','#eacfb4','#d5b9a5']
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const u=(i-w/2)*2/w,v=(h-j)/h
      const d=Math.sqrt(u*u+v*v*1.08)
      if (d<.977) continue
      const x=(i+floor(j/13)%2*14)%28,y=j%13
      const base=colors[(floor((i+floor(j/13)%2*14)/28)*11+floor(j/13)*19)%colors.length]
      dot(i,j,y===0||x===0?'#765563':y===1||x===1?'#f7e4c9':y>10?'#b59888':base)
      if(d<1.045||j<7||abs(u)>.95) dot(i,j,'#2b1a459b')
      else if(d<1.09||j<11||abs(u)>.91) dot(i,j,'#321c432e')
      if(rr(0,1)>.8)dot(i,j,pick(['#ffe7ba52','#aa8b8130','#3c214128']))
    }
    for(let i=0;i<w;i++) {
      if(abs(i-w/2)<116 && rr(0,1)<.78) continue
      const L=rr(1,54)
      for(let j=0;j<L;j++) {
        const u=(i-w/2)*2/w,v=(h-j)/h
        if(u*u+v*v*1.08<1) break
        if(rr(0,1)<.92) dot(i,j,j<9?'#41334055':'#48345115')
      }
    }
  })
  const weeds=[0,1,2].map(i=>stamp('creeper'+i,56,96,(r,dot,w,h)=>{
    for(let n=0;n<7;n++){
      let x=rr(7,w-7),y=rr(0,6)
      const l=n===0?93:rr(19,74),seed=rr(0,tau)
      for(;y<l;y++){
        x+=.67*sin(y*.16+seed)
        const p=x<6?6:x>w-6?w-6:x
        r(p,y,1,2,'#493a3d')
        if (rr(0,1)<.48 || y+5>l) continue
        const a=y%2?1:-1
        const k=pick(['#253f3e','#3e674b','#747c37','#7c8e42','#565d37','#6c8432'])
        r(p+(a<0?-5:1),y,5,4,'#223739')
        r(p+(a<0?-5:1),y-1,5,3,k)
        r(p+a*3,y+3,2,2,'#3b4a33')
        r(p+a*3,y-2,2,2,pick(['#d5bc55','#9cb84f','#84a641','#497247']))
        if(i===1 && y<33 && n%4===0)r(p-1,y,2,2,'#ffd167')
        if(i===0&&rr(0,1)<.1)r(p+a*2,y+1,2,2,'#fa8756')
      }
    }
  }))
  const moss=stamp('marsh-moss',64,32,(r,dot,w,h)=>{
    for(let i=0;i<180;i++){
      const x=rr(-2,w+2),y=rr(13,21)+sin(x*.15)*rr(3,9)
      for(let j=0;j<7;j++){
        const a=x+rr(-3,3),b=y+rr(-2,2)
        r(a,b,rr(2,5),rr(3,7),pick(['#203839','#314646','#243336']))
        r(a,b,rr(2,4),rr(1,3),pick(['#437442','#687c39','#866a39','#376142']))
        if(rr(0,1)<.45) r(a,b-1,rr(1,3),1,pick(['#e6c250','#b8b544','#8c9f33']))
      }
    }
  })
  const water=stamp('water',192,64,(r,dot,w,h)=>{
    for(let x=0;x<w;x++)for(let y=0;y<h;y++){
      const d=min(y,h-1-y)
      const tide=sin(tau*(x/w*5+y/h))+cos(tau*x/w*7+y*.45)
      const out=d<2?'#211f39':d<6?'#13425a':d<10?'#276779':tide>.9?'#4dabc0':tide>-.2?'#377d9c':'#316e85'
      dot(x,y,out)
    }
    for(let i=0;i<270;i++){
      const y=rr(4,h-5),x=rr(0,w)
      r(x,y,rr(2,14),1,pick(['#08395261','#efe49e55','#8be6d477']))
      if(!floor(rr(0,26)))r(x,y,rr(4,9),1,salt)
    }
  })
  return {chalk,stone,wedge,current,seal,weeds,water,spandrel,moss}
}

export function buildAqueduct(kit,terrain) {
  const {box,quad,tri,beam,post,sprite,glow,frame,island,rr,pick,random}=kit
  const {stone,chalk,wedge,current,seal,weeds,water,spandrel,moss}=pigments(kit)
  const curves=[],drops=[],clappers=[]
  const side=[-1,1],spring=6.33
  const centerZ=-8
  // The water channel continues for another half bay at each end,
  // entering a gallery cut through the ridge.
  for (const s of side) {
    const x=57*s
    box(x,4,centerZ,6,15,2.48,'#887783',stone)
    box(x,11.42,centerZ,6,.27,3,'#baa493',chalk)
    box(x,11.52,centerZ,6,.8,2.7,'#928186',stone)
    box(x,12,centerZ,6,.15,2.84,'#d6bda2',chalk)
  }
  // Draw local to one span. The deck and shell share spring positions but
  // the exposed courses break independently around the keystone.
  function arch(x,far) {
    frame(x,0,centerZ,0,1,()=>{
      const point=(a,r,h,z)=>[r*cos(a),spring+h*sin(a),z]
      const n=21
      for(const s of side){
        const z=1.22*s
        quad([-5.4,spring,z],[5.4,spring,z],[5.4,11,z],[-5.4,11,z],white,spandrel)
        for(const x of [-4.83,4.83]){
          if (far || s<0) continue
          box(x,10.22,z+.036,.36,1.28,.093,'#735963',chalk)
          box(x,10.19,z+.09,.223,1.09,.04,ink)
          box(x,10.29,z+.126,.053,.86,.06,bronze)
          box(x,9.62,z+.094,.51,.105,.21,'#d4ab82',chalk)
        }
      }
      for(let j=0;j<n;j++) {
        const a=j*PI/n,b=(j+1)*PI/n
        const color=pick(['#aba3ad','#c2bab2','#cec3b6','#b9aab7','#cebcac'])
        const crown=j===(n-1)/2
        const outer=1.29+(crown ? .12 : rr(-.018,.024))
        const h=crown?3.49:3.65
        const inner=[point(a,4.65,h,outer),point(b,4.65,h,outer)]
        const back=[point(a,4.65,h,-outer),point(b,4.65,h,-outer)]
        const cap=[point(a,5.4,4.49,outer),point(b,5.4,4.49,outer)]
        const skirt=[point(a,5.4,4.49,-outer),point(b,5.4,4.49,-outer)]
        quad(inner[1],inner[0],back[0],back[1],'#817988',wedge,[1,3])
        quad(inner[0],inner[1],cap[1],cap[0],crown?'#ecbd86':color,wedge)
        quad(back[1],back[0],skirt[0],skirt[1],color,wedge)
        for(const s of side) {
          const left=point(b,4.65,h,outer*s),right=point(a,4.65,h,outer*s)
          const rimL=point(b,4.82,h+.18,outer*s+s*.025),rimR=point(a,4.82,h+.18,outer*s+s*.025)
          quad(left,right,rimR,rimL,crown?gold:'#ad856c')
          const topA=point(a,5.4,4.49,1.23*s),topB=point(b,5.4,4.49,1.23*s)
          if(!far) {
            quad(topB,topA,point(a,5.4,4.49,outer*s),point(b,5.4,4.49,outer*s),'#77636a')
            if(s>0) {
              const A=point(a,5.16,4.25,outer+.009),B=point(b,5.16,4.25,outer+.009)
              quad(B,A,point(a,5.26,4.35,outer+.009),point(b,5.26,4.35,outer+.009),
                j%3===0?amber:'#987574')
            }
          }
        }
        if(!far) {
          for(const u of crown?[a,b]:[a]){
            quad(point(u,4.65,h,outer),point(u,4.65,h,-outer),
              point(u,5.4,4.49,-outer),point(u,5.4,4.49,outer),'#665363')
          }
        }
      }
      box(0,11.12,0,12,.4,2.78,'#ceaea5',chalk)
      box(0,11.375,0,12,.25,2.68,'#655362')
      for(const s of side){
        box(0,11.53,s*1.19,12,.8,.39,'#8a7c81',stone)
        box(0,12,s*1.19,12,.15,.53,'#d3c1ae',chalk)
        if(far&&s<0)continue
        const z=s*1.411
        quad([-6,11.26,z],[6,11.26,z],[6,11.88,z],[-6,11.88,z],white,current,[6,1])
        box(0,11.24,z,12,.08,.085,amber)
        box(0,11.92,z,12,.065,.09,'#c69455')
      }
      quad([-6,11.75,1.04],[6,11.75,1.04],[6,11.75,-1.04],[-6,11.75,-1.04],white,water,[2,1])
      if (far) return
      for(let j=0;j<6;j++) {
        const u=rr(-5.6,5.6),length=rr(.6,3.2)
        ivy(u,12.07,1.53,length)
        if (j%2===1) sprite(u,12.08,1.54,1.04,.44,moss)
      }
      for(let j=0;j<6;j++) {
        const a=rr(.15,.85)*PI
        const [u,y]=point(a,4.66,3.65,0)
        if (abs(u)>.72) ivy(u,y+.19,1.45,rr(.4,1.8))
      }
      // Back-and-forth echo of the bell ropes in the causeway.
      if(abs(x)<=24) hanging(x)
    })
  }
  function ivy(x,y,z,h) {
    const w=h*.46+rr(.07,.42)
    quad([x-w*.5,y-h,z],[x+w*.5,y-h,z],[x+w*.5,y,z],[x-w*.5,y,z],white,pick(weeds),null,[.049,.049,0,0])
  }
  function hanging(x) {
    const great=x===0||x===-12
    // Left to right, the three working bells are Stone, Water and Spark.
    const r=x===-12 ? 1.08 : x===0 ? .9 : x===12 ? .66 : .45
    const drop=great?1.32:1.04
    const y=9.86-drop,z=.93
    box(0,9.76,z,.58,.2,.86,'#583750')
    box(0,9.64,z,.43,.1,.63,amber)
    post(0,9.74-drop*.48,z,.055,drop,shadow)
    box(0,9.49,1.17,.109,.38,.55,bronze)
    box(0,9.31,1.39,.47,.074,.108,copper)
    for(let j=0;j<3;j++) post(0,y+.12+j*.12,z,.079,.05,amber)
    const bell=island('Vey bronze • '+x,()=>{
      frame(0,y,z,0,r,()=>{
        const profile=[[.07,.2,bronze],[-.12,.31,amber],[-.19,.44,gold],[-.26,.46,copper],
          [-.38,.48,bronze],[-.42,.5,amber],[-.45,.484,copper],[-.92,.58,copper],
          [-1.04,.62,shadow],[-1.07,.63,amber],[-1.12,.65,bronze],
          [-1.15,.69,amber],[-1.24,.7,copper],[-1.31,.77,gold],[-1.41,.86,amber],
          [-1.45,.87,'#61333a'],[-1.52,.83,bronze],[-1.48,.72,shadow],[-1.26,.53,oxide]]
        const slices=great?24:16
        for(let i=0;i<slices;i++) {
          const a=i*tau/slices,b=(i+1)*tau/slices
          const p=(y,r,a)=>[r*sin(a),y,r*cos(a)]
          for(let j=1;j<profile.length;j++){
            const [y0,r0,k]=profile[j-1],[y1,r1]=profile[j]
            // Broad amber flank and narrow reflected rim on hand-rubbed metal.
            const u=(i+.5)/slices, side=sin(tau*u)
            let c=k
            if(j>=2&&j<16) {
              const shine=abs(u-.91)<.05
              const edge=abs(u-.192)<.04
              if(k===gold||k===amber){
                if(shine) c=k===gold?light:gold
                if(side>.23) c=k===gold?amber:copper
              } else if(k!==shadow) {
                if(shine) c='#e29551'
                else if(side<-.31) c='#aa5632'
                else if(abs(u-.12)<.064) c='#542b39'
                else c='#894139'
                if(edge)c='#ad6648'
              }
            }
            quad(p(y1,r1,a),p(y1,r1,b),p(y0,r0,b),p(y0,r0,a),c)
          }
          if(i%2===0){
            const mid=(a+b)*.5
            const gem=x===-12?'#ca663c':x===0?'#51b1c8':amber
            quad(p(-.66,.545,a),p(-.88,.584,mid),p(-.66,.545,b),p(-.49,.51,mid),gem)
            tri(p(-.66,.565,a),p(-.88,.602,mid),p(-.49,.525,mid),gold)
          }
        }
        box(0,-1.65,0,.095,.87,.095,oxide)
        post(0,-2,0,.16,.22,amber,.045,8)
        post(0,-2.2,0,.02,.18,light,.16,8)
      })
    })
    hinge(bell,x,y,centerZ+z)
    curves.push({bell,x,r})
    for(const s of side) {
      const sample=t=>[s*(.15+4.49*t),9.31-t*2.2-sin(PI*t)*.83,1.39]
      box(s*.187,9.31,1.41,.072,.102,.12,amber)
      box(s*4.64,7.11,1.296,.17,.19,.315,bronze)
      box(s*4.64,7.11,1.452,.095,.103,.065,gold)
      for(let i=0;i<10;i++){
        const a=sample(i*.1),b=sample(i*.1+.1)
        const [u,v,w]=b
        quad(a,b,[u,v-.036,w],[a[0],a[1]-.036,w],oxide)
        if(i===0||i===9||rr(0,1)<.21)continue
        const k=rr(.18,.41)
        const c=pick(['#b75034','#a73735','#2f7d86',blue,'#eaac55'])
        tri([u-.09,v+.02,w],[u+.09,v-.065,w],[u-.05,v-k,w+.12],c,null,null,.066)
      }
    }
  }
  function pier(x,far) {
    const y=terrain.ground(x,centerZ),base=min(y+.34,4.35)
    frame(x,0,centerZ,0,1,()=>{
      box(0,(spring+.1+base)/2,0,2.6,spring+.1-base,2.48,'#b6b2ad',stone)
      box(0,base-.59,0,3.12,1.3,3.02,'#8a8189',stone)
      box(0,base+.095,0,3.01,.19,2.92,'#c4beb2',chalk)
      box(0,base+.255,0,2.83,.17,2.78,'#827585',chalk)
      box(0,spring-.42,0,2.87,.27,2.69,'#a78979',chalk)
      box(0,spring-.205,0,3.09,.15,2.89,'#91716e',chalk)
      box(0,spring-.075,0,3.1,.12,2.99,'#d3beb0',chalk)
      box(0,(11+spring)/2,0,1.22,11-spring,2.46,'#ada2a4',stone)
      box(0,8.4,0,1.02,4.34,2.65,'#b7acb1',stone)
      box(0,11.35,0,1.3,1.52,2.9,'#baa39b',stone)
      box(0,12.15,0,1.42,.21,3.04,'#c9bda5',chalk)
      if(far)return
      for(const s of side){
        for(const a of side){
          box(1.083*s,(spring-.36+base)/2,a*1.285,.29,spring-.82-base,.27,'#c8bcb6',stone)
          box(.49*s,8.4,a*1.33,.14,4.1,.15,'#877064',chalk)
        }
        box(0,spring-.47,s*1.348,2.8,.23,.08,blue)
        box(0,spring-.51,s*1.4,2.86,.041,.06,amber)
        box(0,8.33,s*1.352,.81,3.99,.07,blue)
        box(0,8.33,s*1.394,.61,3.99,.04,glaze)
        box(0,8.56,s*1.42,.055,3.95,.05,amber)
        box(0,9.55,s*1.412,1.17,.09,.06,copper)
        sprite(0,8.59,s*1.49,1.85,1.85,seal)
      }
      if (x!==6) {
        if(x<0) sprite(0,4.34,1.26,1.21,1.21,seal,'#b49c82')
        for(let i=0;i<4;i++)ivy(rr(-1.12,1.12),5.78,1.32,rr(.4,2.14))
        for (const s of side) {
          sprite(s*.85,base+.15,1.539,1.42,.48,moss)
          sprite(s*1.57,base+.15,.64,1.58,.43,moss,white,0,PI*.5)
        }
      }
      for(let i=0;i<7;i++) {
        const u=rr(-1.43,1.43)
        ivy(u,spring+.025,1.53,rr(.44,1.63))
        ivy(u*.51,12.29,1.57,rr(.44,1.93))
        if(i%2===0) sprite(u*.63,spring+.01,1.55,1.3,.41,moss)
      }
    })
  }
  function hinge(group,x,y,z) {
    for (const mesh of group.children) mesh.position.set(-x,-y,-z)
    group.position.set(x,y,z)
  }
  // Miniature bells on the capstan remain legible when a full-sized one
  // is out of frame. A raised amber key gives a motion-free strike cue.
  function rack(h) {
    box(0,3.29,1.426,1.65,.83,.18,blue)
    for(const s of side) {
      beam([s*.84,3.61,1.66],[0,3.84,1.66],.078,bronze,.27)
      beam([s*.82,3.66,1.68],[0,3.895,1.68],.031,amber,.26)
      box(s*.79,3.21,1.62,.064,.81,.09,copper)
    }
    box(0,3.552,1.67,1.64,.075,.2,amber)
    // A shared mechanical hammer rises above the key that was hit. Keep
    // this readable with the bells stationary or the audio muted.
    tongue=island('Bell siphon • hammer',()=>{
      box(0,3.93,1.93,.048,.46,.08,bronze)
      quad([-.15,4.15,1.95],[0,3.93,1.95],[.15,4.15,1.95],[0,4.31,1.95],shadow)
      quad([-.12,4.15,1.96],[0,3.98,1.96],[.12,4.15,1.96],[0,4.27,1.96],gold)
      quad([-.058,4.15,1.97],[0,4.07,1.97],[.058,4.15,1.97],[0,4.20,1.97],white)
      post(0,3.684,1.93,.12,.109,light,.084)
    })
    tongue.visible=false
    for(const s of [-1,0,1]) {
      const x=s*.5,key=2+s,y=3.54,z=1.693
      const rim=s<0?'#e56c41':s===0?'#64d9eb':gold
      const bell=island('Bell siphon • key '+key,()=>{
        frame(x,y,z,0,.91-.19*s,()=>{
          box(0,-.081,0,.042,.17,.068,bronze)
          post(0,-.187,0,.13,.113,copper,.046,8)
          post(0,-.326,0,.161,.198,rim,.117,8)
          post(0,-.415,0,.194,.072,gold,.16,8)
          post(0,-.487,0,.065,.085,copper,.035,8)
        })
      })
      hinge(bell,x+6,h+y,centerZ+z)
      clappers.push({id:key,bell,at:-Infinity})
    }
  }
  let wheel,grate,tongue
  function siphon() {
    // The brass wheel sits in a pair of guides. A copper standpipe beside
    // it drips into the drain at the foot of the plinth.
    const h=terrain.ground(6,-6.16)
    frame(6,h,centerZ,0,1,()=>{
      const axis=1.61
      box(0,1.27,1.485,1.81,2.86,.26,'#442331')
      box(0,1.31,1.64,1.62,2.42,.1,blue)
      for(let i=-3;i<=3;i++) box(i*.22,1.31,1.69,.032,2.42,.053,'#408586')
      const z=1.733
      quad([-.84,.12,z],[.84,.12,z],[.84,.66,z],[-.84,.66,z],salt,water)
      grate=island('Bell siphon • sliding grate',()=>{
        box(0,.41,1.77,1.69,.47,.054,ink)
        for(let i=-5;i<=5;i++) {
          box(i*.143,.4,1.8,.046,.46,.042,i%2?bronze:copper)
          box(i*.143,.57,1.825,.035,.09,.027,amber)
        }
      })
      box(0,.66,1.777,1.71,.076,.17,copper)
      box(0,.15,1.777,1.71,.076,.17,bronze)
      for(const s of side) {
        box(.93*s,1.31,1.69,.145,2.8,.22,bronze)
        post(.93*s,2.82,1.69,.109,.25,amber,.072)
        post(.93*s,3.023,1.69,.174,.19,'#ffdb81',.126)
        post(.93*s,3.15,1.69,.183,.12,copper,.07)
        post(.93*s,3.22,1.69,.064,.11,gold,.035)
        glow(.93*s,3.016,1.84,1.21,'#ffc374',.38)
        for(let j=0;j<6;j++) box(.93*s,.14+j*.45,1.69,.19,.065,.26,j%2?amber:copper)
      }
      box(0,2.68,1.68,2.04,.15,.36,copper)
      box(0,2.79,1.68,2.12,.08,.42,'#78443e',chalk)
      box(0,2.84,1.68,1.81,.053,.37,amber)
      box(0,2.68,1.88,1.67,.03,.024,gold)
      rack(h)
      wheel=island('Bell siphon • capstan',()=>{
        const at=(i,r,z)=>[r*cos(i),axis+r*sin(i),z]
        for(let j=0;j<24;j++){
          const a=j*tau/24,b=(j+1)*tau/24
          for(const [r,k,z,w] of [[.756,bronze,1.8,.124],[.762,amber,1.87,.058],[.72,gold,1.88,.018]]) {
            quad(at(a,r,z),at(b,r,z),at(b,r-w,z),at(a,r-w,z),k)
          }
          if(j%3===0) {
            beam(at(a,.11,1.84),at(a,.69,1.84),.077,copper)
            beam(at(a,.57,1.84),at(a,.92,1.84),.072,amber)
            beam(at(a,.9,1.84),at(a,.97,1.84),.1,gold)
          }
        }
        box(.61,axis-.61,1.947,.111,.111,.245,amber)
        box(.61,axis-.61,2.06,.15,.15,.091,light)
      })
      hinge(wheel,6,h+axis,centerZ+1.84)
      sprite(0,axis,1.91,.71,.71,seal)
      glow(0,axis,1.94,1.15,'#ffb85a',.34)
      const line=-1.21
      post(line,3.1,1.44,.094,2.46,copper)
      for(let i=0;i<4;i++)post(line,2.06+i*.51,1.44,.125,.085,bronze)
      post(line,2,1.62,.108,.56,glaze)
      box(line,2.25,1.52,.22,.2,.41,bronze)
      post(line,1.69,1.62,.127,.13,amber)
      post(line,.31,1.58,.23,.66,ink,.15)
      post(line,.5,1.58,.26,.36,blue,.28)
      post(line,.69,1.58,.29,.09,copper)
      post(line,.746,1.58,.236,.028,'#6fcbce')
      for(let j=0;j<2;j++) {
        const g=island('Chalk drip',()=>box(line+(j-1)*.036,1.59,1.636,.045,.113,.043,j?white:salt))
        drops.push(g)
      }
    })
  }
  random(554913)
  for(let x=-54;x<=54;x+=12) pier(x,abs(x)>30)
  for(let x=-48;x<=48;x+=12) arch(x,abs(x)>36)
  siphon()
  // The latch remembers its state across arrival, camera changes and
  // hot installation. Only an actual change rings the mass of bronze.
  let latch,started=-Infinity,from=0,turn=0,last=0,stroke
  return function soundings(time,view={}) {
    if(!Number.isFinite(time))return
    if (view.siphon!==undefined && latch!==!!view.siphon) {
      from=turn
      started=latch===undefined?-Infinity:time
      latch=!!view.siphon
    }
    if(view.reduceMotion) started=-Infinity
    const age=time-started
    const t=min(1,max(0,age/.95))
    const progress=t*t*(3-2*t)
    turn=from+((latch?1:0)-from)*progress
    wheel.rotation.z=turn*PI*.91
    // Drive straight into the socket in the limestone sill, clear of the
    // rotating brass handles. Water shows through the vacated opening.
    grate.position.y=-turn*.45
    const signal=view.signal??0
    tongue.visible=Number.isInteger(signal)&&signal>=1&&signal<=3
    if (tongue.visible) tongue.position.x=(signal-2)*.5
    for (const key of clappers) {
      const held=key.id===signal
      if(view.reduceMotion) key.at=-Infinity
      else if(held&&(signal!==last||stroke!==view.signalAt)) key.at=time
      const age=time-key.at
      const strike=age<1.5?sin(15*age)*Math.exp(-3.35*age):0
      key.bell.rotation.z=view.reduceMotion?0:.87*strike
      key.bell.scale.setScalar(held?1.21:1)
      key.bell.position.z=centerZ+(held?1.96:1.693)
    }
    last=signal
    stroke=view.signalAt
    const wind=.043+.045*(view.rain??0)
    for (const {bell,x,r} of curves) {
      const phase=time*1.33/Math.sqrt(r)+x
      const delay=age-.32-abs(x)/36
      const impulse=delay>0&&delay<6?sin(delay*4.9/Math.sqrt(r))*Math.exp(-.85*delay):0
      const since=time-(clappers[1+x/12]?.at??-Infinity)
      const peal=since>=0&&since<4?sin(since*6.5/Math.sqrt(r))*Math.exp(-1.48*since):0
      bell.rotation.z=view.reduceMotion?0:wind*(sin(phase)+.2*cos(phase*2.4))+
        (latch ? .5 : -.32)*impulse*r+.53*peal
    }
    water.offset.x=(time*.079)%1
    for (const [i,g] of drops.entries()) {
      const p=((time*1.73+i*.41)%1)
      g.visible=!view.reduceMotion&&p<.72
      g.position.y=-1.51*p*p
    }
  }
}
