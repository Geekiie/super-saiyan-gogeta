// The lower piers of Dunlin. Local +Z is the entrance, Y=0 is the
// threshold. All four building types use the town's shared mesh builder.
// Textures are painted once per town. Each stamp has its own random stream
// so first-use order has no effect on house placement or neighboring props.
const { PI, sin, cos, min, max, abs, hypot, ceil, floor, round }=Math
const tau=2*PI
const pairs=[-1,1]
const ivory='#ffefbd', honey='#ffba5b', flame='#ff723b', brass='#d59647'
const ink='#241d34', under='#39253c', sill='#743f3b', cedar='#b76a42'
const canvas='#f3d59a', jade='#277570', pine='#204255', salt='#98dcb5'
const brick='#cb4947', ochre='#e59a45', indigo='#454571'

function stream(seed) {
  let r=seed>>>0
  return (n=1)=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296)*n
}

function materials(kit) {
  const {texture}=kit
  function paint(id,w,h,work) {
    return texture('ship-'+id,w,h,c=>{
      const random=stream(8112+w*31+h)
      const rect=(x,y,a,b,color)=>{
        c.fillStyle=color
        c.fillRect(round(x),round(y),round(a),round(b))
      }
      const gray=n=>{
        n=min(255,max(0,round(n)))
        return 'rgb('+n+','+n+','+n+')'
      }
      const scatter=(n,a,b)=>{
        for(let i=0;i<n;i++) rect(random(w),random(h),1+random(a),1+random(b),i%3?'#2d174b18':'#fff7bb32')
      }
      const choose=colors=>colors[floor(random(colors.length))]
      work({w,h,random,rect,gray,scatter,choose})
    })
  }
  // Approximately 36 source pixels per metre. All seams are drawn into
  // the source so a whole roof can be lit and batched in a few triangles.
  const scales=paint('tiles',144,144,({w,h,random:r,rect,gray,scatter})=>{
    rect(0,0,w,h,'#4a4267')
    for(let row=h/9+1;row>=-1;row--) for(let j=-1;j<=w/12;j++) {
      const x=j*12+(row&1)*6,y=row*9
      const v=min(255,187+r(58)+23*sin(x*.076+y*.051)*cos(y*.047))
      rect(x,y,12,10,gray(v*.44))
      rect(x+1,y+10,10,2,gray(v*.49))
      rect(x+3,y+12,6,1,gray(v*.51))
      rect(x+1,y,11,9,gray(v*.92))
      rect(x+2,y+9,9,1,gray(v*.96))
      rect(x+3,y+10,7,1,gray(v))
      rect(x+1,y,2,8,gray(v))
      rect(x+9,y,2,8,gray(v*.82))
      rect(x+2+r(6),y+4+r(3),1+r(3),1,'#fff7c93b')
      if(r()<.12) rect(x+4,y+8,2,3,gray(v*.58))
    }
    scatter(1300,2,1)
  })
  // The damp banks carry the same yellow-green stonecrop on stone, old
  // clay and plaster. The cutout follows a roof plane or a wall edge.
  const stonecrop=paint('stonecrop',64,64,({random:r,rect,choose})=>{
    for(let i=0;i<34;i++) {
      const x=32+sin(i*1.8)*r(24),y=31+cos(i*1.37)*r(23)
      const size=4+r(6)
      for(let j=0;j<23;j++) {
        const a=x+cos(j)*r(size),b=y+sin(j)*r(size*.78),k=1+r(4)
        rect(a-1,b-1,k+1,k+3,'#1d3434')
        rect(a,b,k,k,choose(['#568043','#355e46','#747e39','#a6a338','#7c9141']))
        rect(a,b-1,k-1,1,j%5?'#b6c14a':'#f0cc68')
        if(r()<.042) rect(a,b,2,2,'#ffe391')
      }
    }
  })
  const swallow=paint('keeper',42,88,({w,h,rect,random:r})=>{
    for(let i=0;i<w;i++) {
      const s=i<21?i:w-1-i
      const end=h-21+s-floor(3*r())
      rect(i,0,1,end,s===0?ink:pine)
      if(s===2||s===3) rect(i,0,1,end-1,honey)
      if(s>4&&s<15) rect(i,2,1,end-7,'#5ea29033')
      rect(i,end-6,1,2,brass)
      rect(i,end-4,1,1,ivory)
      rect(i,4,1,2,brass)
    }
    // A single bell above the chalk current.
    for(let i=-10;i<=10;i++) {
      rect(20+i,30+i*i*.058,2,22-i*i*.056,honey)
      if(abs(i)>8)rect(20+i,30+i*i*.058,2,15, jade)
      rect(20+i,58+i*.53,2,2,ivory)
      rect(20-i,58+i*.53,2,2,ivory)
    }
    rect(19,26,4,4,ivory)
    rect(15,34,3,12,ivory)
    rect(9,46,24,2,jade)
    rect(8,50,26,2,ivory)
    rect(19,52,4,4,brass)
    rect(19,14,4,3,ivory)
    rect(20,11,2,9,ivory)
  })
  const wood=paint('wood',128,128,({w,h,random:r,rect,gray,scatter})=>{
    rect(0,0,w,h,'#f0d9c4')
    for(let y=0;y<h;y+=8) {
      const v=188+r(64)
      rect(0,y,w,7,gray(v))
      rect(0,y,w,1,'#fff2c85a')
      rect(0,y+7,w,1,'#31234a99')
      for(let i=0;i<22;i++) rect(r(w),y+1+r(5),3+r(20),1,i%3?'#41294c26':'#fde5a84a')
      const x=r(w)
      rect(x,y+3,7,2,'#5130435d')
      rect(x+2,y+3,3,1,'#fff0d559')
    }
    scatter(490,2,0)
  })
  const stone=paint('stone',144,144,({w,h,random:r,rect,gray,scatter})=>{
    rect(0,0,w,h,'#756787')
    for(let row=0;row<h/12;row++) for(let i=-1;i<w/24+1;i++){
      const x=i*24+(row&1)*12,y=row*12,v=190+r(64)
      rect(x,y,23,11,gray(v*.77))
      rect(x,y,22,10,gray(v))
      rect(x+1,y,20,1,'#fff9d983')
      rect(x+3,y+1,13,1,'#fbffe54b')
      rect(x+1,y+9,6+r(12),1,'#5c43674f')
      for(let k=0;k<6;k++) rect(x+r(19),y+r(8),1+r(4),1+r(3),'#3e285219')
    }
    scatter(2200,1,0)
  })
  const plaster=paint('stucco',96,96,({w,h,random:r,rect,gray,scatter})=>{
    rect(0,0,w,h,'#fff8e9')
    for(let i=0;i<120;i++) {
      const x=r(w),y=r(h)
      rect(x,y,2+r(11),r(4),'#a7767420')
      rect(x+r(2),y,2+r(4),2,'#563a5910')
      if(i%6===0) rect(x,y+1,2+r(5),1,gray(207))
    }
    scatter(1040,1,0)
  })
  const panes=paint('smallLights',40,48,({w,h,random:r,rect,choose})=>{
    rect(0,0,w,h,'#532134')
    for(let k=0;k<4;k++) for(let j=0;j<4;j++) {
      const x=k*10,y=j*12
      rect(x+1,y+1,9,11,choose(['#ffac49','#ffdf78','#ffbd55','#ffae49','#ff8936']))
      rect(x+1,y+2,8,4,'#fff9c987')
      rect(x+1,y+9,8,2,'#ad422650')
      rect(x+3+r(4),y+3,1,5,'#fffcd86e')
    }
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
      if(!(x%20) || !(y%24))rect(x,y,1,1,'#39223f')
    }
  })
  // One stamped spray of geraniums growing in a window box, sparse at
  // the hem. At night the lighter petals catch the adjacent window.
  const greens=paint('geranium',64,36,({w,h,random:r,rect,choose})=>{
    for(let i=0;i<15;i++) {
      const x=i*4+3,y=r(4)+3,count=1+r(9)
      for(let j=count;j>=0;j--) {
        const u=x+sin(j)*1.4,v=y+j*2.96
        rect(u,v,1,4,'#3f493a')
        rect(u-2,v,4,4,'#1f3b3f')
        rect(u-1,v,3,3,choose(['#5f8140','#397053','#8fa53d']))
        if(!(i%3))rect(u-2,v,2,2,'#acbf48')
      }
    }
    for(let i=0;i<24;i++){
      const x=r(w),y=r(11)
      rect(x-2,y+2,5,4,'#872b3c')
      rect(x-2,y+1,5,3,choose(['#e04035','#fe7450','#fff0af','#ffab52']))
      rect(x-1,y,3,2,'#ffc278')
    }
  })
  const coin=paint('escutcheon',64,64,({w,h,rect})=>{
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
      const dx=x-31.5,dy=y-31.5,r=hypot(dx,dy)
      if(r>31)continue
      let tint=dx+dy<0?ivory:brass
      if(r>29.5||r>22&&r<24) tint=under
      else if(r>25&&r<27) tint=cedar
      else if(r<21) tint=pine
      if(r<18 && dx < (abs(dy)<5?6:abs(dy)<8?-2:0)) tint=dy<0?ivory:honey
      if(hypot(dx+9,dy)<3)tint=pine
      rect(x,y,1,1,tint)
    }
    for(let i=0;i<12;i++){
      const angle=i*tau/12
      rect(31+26*cos(angle),31+26*sin(angle),2,2,ivory)
    }
  })
  return {scales,stone,wood,plaster,panes,greens,coin,stonecrop,swallow}
}

export function buildHouse(kit,options) {
  const {w,d,h,style='house',seed=0,far=false,trade}=options
  const {box,beam,quad,tri,post,sprite,glow,frame}=kit
  const {scales,stone,wood,plaster,panes,greens,coin,stonecrop,swallow}=materials(kit)
  const tavern=style==='tavern',mill=style==='mill',tower=style==='tower'
  const variant=Math.abs(Math.trunc(seed))
  const random=stream(variant*7919+7)
  const roof=options.roof??(tavern?'#269590':tower?'#147483':
    ['#ce4738','#b03a37','#b73641','#d5693e','#ad4349','#e26c41'][variant%6])
  const wall=options.wall??(mill?'#cf4936':tavern?'#ffe0a8':
    ['#ffc188','#e8d1b6','#f0ab6d','#ffde98','#f3c2a5'][variant%5])
  const trim=options.trim??(tavern?'#214751':mill?'#882e32':
    ['#683b3d','#513143','#713331','#5c3746'][variant%4])
  const face=d*.5,half=w*.5,plinth=tavern?1.07:mill?.81:.64
  const floors=h>=4.35?2:1,split=floors===2?max(2.32,h*.51):h
  const skew=(variant%2?1:-1)
  const roofRise=min(3.45,max(1.48,d*.49))
  const line=(a,b,s,c,depth=s)=>beam(a,b,s,c,depth)
  function pane(x,y,z,width,height,lit=true) {
    box(x,y,z,width+.14,height+.14,.12,ink)
    sprite(x,y,z+.065,width,height,panes,lit?'#ffffff':'#566095')
    if(!far){
      for(const side of pairs) box(x+side*(width*.5+.03),y,z+.07,.075,height+.12,.07,cedar)
      box(x,y+height*.5+.045,z+.09,width+.27,.1,.16,trim)
      box(x,y-height*.5-.061,z+.13,width+.22,.13,.31,trim)
      box(x,y-height*.5-.013,z+.22,width+.22,.047,.16,brass)
      if(lit)glow(x,y,z+.19,width*.91,'#ff8c29',.19)
    }
  }
  function shutters(x,y,z,width,height,only=0) {
    for(const s of pairs) {
      if(only&&s!==only)continue
      const u=x+s*(width*.5+.22),color=tavern?jade:variant%3?trim:pine
      box(u,y,z,.29,height,.08,color,wood)
      for(const sy of pairs)box(u,y+sy*height*.36,z+.04,.32,.053,.05,brass)
      line([u-.118,y-height*.35,z+.045],[u+.118,y+height*.35,z+.045],.04,cedar)
    }
  }
  function planter(x,y,z,width) {
    box(x,y,z,width,.2,.28,under)
    box(x,y+.05,z+.12,width+.06,.16,.1,cedar,wood)
    for(const s of pairs)box(x+s*width*.4,y,z+.17,.065,.21,.03,brass)
    sprite(x,y-.03,z+.226,width*1.14,.66,greens,'#fff2cb',.021)
    sprite(x,y+.13,z+.095,width*.83,.56,greens,'#ffebc4',.03)
  }
  function lantern(x,y,z,r) {
    post(x,y,z,r*.83,r*1.68,'#ffbb52',r,6)
    for(const side of pairs) {
      post(x,y+side*r*.8,z,r*1.09,r*.24,ink,r*1.09,6)
      post(x,y+side*r*.55,z,r*1.02,r*.11,honey,r*.95,6)
    }
    post(x,y+r*1.25,z,r*1.38,r*.65,brass,r*.21,6)
    box(x,y,z+r*.94,r*.36,r*1.1,r*.14,ivory)
    glow(x,y,z+.16,r*3.7,'#ffac45',.62)
  }
  function standard(x,y,z,length) {
    box(x,y,z,length*.66,.072,.066,brass)
    for(const s of pairs) {
      box(x+s*length*.226,y+.052,z-.11,.055,.107,.303,trim)
      box(x+s*length*.322,y,z,.121,.128,.115,honey)
    }
    quad([x-length*.235,y-length,z+.072],[x+length*.235,y-length,z+.072],
      [x+length*.235,y,z],[x-length*.235,y,z],'#ffffff',swallow,[1,1],[.094,.095,0,0])
  }
  function washing(y,z,length) {
    const n=ceil(length/.66)
    const onLine=(k,v=0,b=0)=>[length*(k-.5),y-.245*sin(k*PI)-v,z+.2+.18*sin(k*PI)+b]
    for(const k of [0,1]) {
      line(onLine(k,0,-.4),onLine(k),.085,sill)
      box(...onLine(k),.12,.13,.11,brass)
    }
    for(let i=0;i<n;i++) {
      const u=(i+.5)/n
      line(onLine(i/n),onLine((i+1)/n),.027,under)
      if((variant+i)%7===0)continue
      const half=((i+variant)%3?.166:.253)/length
      const size=.38+random(.57)
      const paint=[canvas,indigo,brick,salt,ivory,ochre][(variant+i)%6]
      for(let k=-2;k<2;k++) {
        const p=(s,v)=>onLine(u+s*half*.5,size*v,.017*sin(s*2.06)+v*.12)
        const cloth=k%2===0?paint:[ivory,pine,flame,jade,canvas,honey][(variant+i)%6]
        quad(p(k,1),p(k+1,1),p(k+1,0),p(k,0),cloth,plaster,[.055,.32],[.094,.094,0,0])
      }
      for(const s of pairs)box(...onLine(u+s*half*.79,.026,.029),.026,.091,.04,brass)
    }
  }
  function trail(x,y,z,height,width) {
    for(let i=0;i<4;i++) {
      const c=1-i*.14,v=height*.22*i
      sprite(x+sin(i*2)*.12,y-v,z+i*.008,width*c,height*.52*c,stonecrop,i===0?'#fff5dc':'#cfe5a5',.012)
    }
  }
  function pennant(x,y,z,s,color=brick) {
    const p=(dx,dy)=>[x+s*dx,y+s*dy,z+s*.12*sin(3*dx)]
    quad(p(0,-.48),p(.81,-.56),p(.81,-.06),p(0,0),color,undefined,[1,1],.036)
    tri(p(.8,-.54),p(1.42,-.63),p(.81,-.29),color,undefined,[1,1],.04)
    tri(p(.81,-.32),p(1.62,-.04),p(.81,-.06),color,undefined,[1,1],.04)
    line(p(0,0),p(.8,-.06),.025,brass)
    box(x+s*.39,y-s*.27,z+s*.15,.17*s,.18*s,.03,ivory)
  }
  function chimney(x,y,z,width,height) {
    box(x,y+.5*height,z,width,height,width*.82,'#ad7164',stone)
    box(x,y+height-.22,z,width+.04,.07,width*.89,trim)
    box(x,y+height-.05,z,width+.16,.17,width*.82+.16,'#edb48a',stone)
    box(x,y+height+.04,z,width-.14,.02,width*.82-.13,ink)
    if(far)return
    for(let i=-1;i<=1;i+=2){
      post(x+i*width*.25,y+height+.17,z,width*.15,.27,sill,width*.18,6)
      post(x+i*width*.25,y+height+.31,z,width*.19,.06,under,width*.19,6)
      options.chimneys?.push([x+i*width*.25,y+height+.34,z])
    }
  }
  function door(width,height,z) {
    const top=height-width*.5
    box(0,top*.5,z+.057,width+.23,top,.17,under)
    const stain=tavern?pine:mill?sill:[jade,sill,brick,indigo,pine][variant%5]
    box(0,top*.5,z+.145,width,top,.08,stain,wood)
    for(let i=0;i<12;i++) {
      const a=PI*i/12,b=PI*(i+1)/12
      const p=(t,k=1,dz=.116)=>[width*.5*cos(t)*k,top+width*.5*sin(t)*k,z+dz]
      tri([0,top-.02,z+.11],p(a),p(b),ink)
      line(p(a,1.03,.133),p(b,1.03,.133),.14,trim,.2)
      line(p(a,.91,.219),p(b,.91,.219),.045,brass)
      if(i%2===0) line([0,top,z+.156],p(a,.88,.156),.038,cedar,.05)
      if(i%2===1)tri([0,top,z+.132],p(a,.86,.133),p(b,.86,.133),honey)
    }
    for(let i=-3;i<=3;i++) box(i*width*.127,top*.5,z+.193,.024,top,.03,under)
    for(const side of pairs) {
      const u=side*(width*.5+.082)
      box(u,top*.5,z+.132,.17,top,.24,trim)
      box(u,top*.49,z+.26,.05,top,.04,cedar)
      for(const ratio of [.23,.76]) {
        const y=top*ratio
        box(side*width*.32,y,z+.23,width*.42,.09,.06,ink)
        for(let i=1;i<=2;i++)box(side*width*i*.184,y,z+.266,.046,.046,.026,brass)
      }
      box(u,.17,z+.132,.27,.35,.32,'#a67860',stone)
      box(u,top,z+.15,.26,.125,.32,brass)
    }
    box(0,top,z+.21,width,.09,.14,trim)
    box(0,.06,z+.2,width+.28,.128,.47,cedar,wood)
    if(tavern) sprite(0,top*.62,z+.278,.64,.64,coin)
    else {
      box(width*.29,top*.58,z+.238,.132,.179,.106,brass)
      box(width*.29,top*.59,z+.294,.066,.082,.073,ivory)
    }
  }

  // A swept eave on the outer third of the slope and a straight ridge.
  // Main tiles always run down the pitch. The cross gables rotate this
  // section 90 degrees about their own local origin.
  function gable(x,y,z,width,depth,rise,c,detail=true) {
    const a=width*.5,b=depth*.5,apron=.16
    const crease=.23,hip=.16
    const uv=[width*.25,depth*.18]
    box(x,y-.085,z,width-.25,.162,depth-.275,trim,wood)
    for(const s of pairs) {
      const edge=[x-a,y,z+s*b],end=[x+a,y,z+s*b]
      const ridge=[x-a,y+rise,z],cap=[x+a,y+rise,z]
      const v=[x-a,y+rise*hip,z+s*b*(1-crease)],u=[x+a,y+rise*hip,z+s*b*(1-crease)]
      if(detail) {
        quad(edge,end,u,v,c,scales,[width*.25,hypot(crease*b,hip*rise)*.25])
        quad(v,u,cap,ridge,c,scales,[width*.25,hypot((1-crease)*b,(1-hip)*rise)*.25])
        line(v,u,.052,sill)
        if(s>0&&width>=4.6&&depth>=4) {
          // Set patches into the lower course under each drip line. Keep
          // the middle bare where the steeper dormers drain.
          for(const side of pairs) {
            const nx=1+floor(random(3))
            for(let i=0;i<nx;i++) {
              const dz=.23*b,r=i+.3+random(.62),w=min(.4+random(1.16),width*.19)
              const xx=x+side*(a-max(w*.52,.435+r*.487))
              const p=(u,k)=>[xx+w*u,y+k*rise*hip+.011+i*.005,z+b-dz*k]
              const low=.02+random(.24),high=.48+random(.49)
              quad(p(-.5,low),p(.5,low),p(.5,high),p(-.5,high),'#dddeaa',stonecrop)
            }
          }
        }
        for(const side of pairs) {
          const p=[x+side*(a-apron),y,z+s*b]
          const q=[x+side*(a-apron),v[1],v[2]]
          const r=[x+side*(a-apron),y+rise,z]
          const o=[r[0],y,z]
          tri(o,p,q,wall,plaster)
          tri(o,q,r,wall,plaster)
          line(p,q,.17,trim)
          line(q,r,.17,trim)
          const off=([i,j,k])=>[i+side*.14,j+.036,k]
          line(off(p),off(q),.064,brass)
          line(off(q),off(r),.064,brass)
        }
      } else {
        quad(edge,end,cap,ridge,c,scales,uv)
        for(const side of pairs) {
          const k=x+side*(a-apron)
          tri([k,y,z],[k,y,z+s*b],[k,y+rise,z],wall,plaster)
        }
      }
      box(x,y-.05,z+s*(b-.035),width+.05,.17,.19,trim)
      if(detail) box(x,y+.023,z+s*(b+.044),width+.07,.05,.081,cedar)
      if(detail) {
        const n=max(4,round(width/.69))
        for(let i=1;i<n;i++){
          const xo=x+width*(i/n-.5)
          box(xo,y-.127,z+s*(b-.24),.1,.14,.54,i%2?trim:sill)
        }
      }
    }
    box(x,y+rise,z,width+.21,.17,.22,sill)
    if(detail) {
      box(x,y+rise+.092,z,width+.25,.056,.14,brass)
      for(const side of pairs) {
        const u=x+side*(a+.07)
        post(u,y+rise+.14,z,.112,.34,trim,.082,6)
        post(u,y+rise+.37,z,.082,.22,brass,.019,6)
      }
    }
  }

  function dormer(x,y,z,width,height,depth) {
    box(x,y+.2,z-depth*.39,width*.96,.82,depth*.8,wall,plaster)
    for(const s of pairs) {
      box(x+s*width*.46,y+.33,z,.094,.67,.15,sill)
      line([x+s*width*.5,y+.61,z],[x,y+height,z],.087,sill)
    }
    frame(x,y+.675,z-depth*.474,PI*.5,1,()=>gable(0,0,0,depth+.22,width+.23,height-.675,roof,false))
    pane(x,y+.312,z+.078,width*.62,.506,true)
    box(x,y-.097,z+.03,width+.08,.1,.18,brass)
  }
  function landing(x,y,z,length,color=trim) {
    box(x,y,z+.32,length,.13,.75,under)
    box(x,y+.041,z+.32,length+.08,.094,.76,cedar,wood)
    box(x,y+.66,z+.69,length,.095,.11,color)
    box(x,y+.71,z+.69,length+.09,.047,.138,brass)
    const n=ceil(length/.225)
    for(let i=0;i<=n;i++){
      const dx=length*(i/n-.5)
      const post=i===0||i===n||i===round(n*.5)
      box(x+dx,y+.38,z+.69,post?.104:.049,post?.85:.61,.087,color)
      if (post) {
        line([x+dx,y-.47,z],[x+dx,y,z+.56],.119,sill)
        box(x+dx,y+.79,z+.69,.14,.08,.13,brass)
      }
    }
    for(const s of pairs)box(x+s*length*.5,y+.67,z+.32,.096,.1,.7,color)
  }
  function house() {
    // Red tile eaves, tarred lower boards, mortised upper jetties and a
    // level of fresh black tar which commemorates the last great flood.
    box(0,h*.5,0,w,h,d,wall,plaster)
    box(0,plinth*.5-.11,0,w+.084,plinth+.23,d+.07,'#97847a',stone)
    box(0,plinth,0,w+.11,.093,d+.136,sill)
    box(0,h-.11,0,w+.15,.188,d+.152,trim)
    box(0,2.16,0,w+.065,.083,d+.074,ink)
    if(floors>1) {
      box(0,split,0,w+.23,.24,d+.23,trim)
      box(0,split+.128,0,w+.29,.068,d+.29,cedar)
    }
    const depth=face+.056
    for(const s of pairs) {
      for(const z of [-face,face])box(s*(half-.055),h*.5,z,.215,h,.223,trim)
      box(s*(half-.054),.56,face+.082,.266,1.18,.26,sill,wood)
      box(s*(half-.05),2.16,face+.13,.226,.115,.101,ink)
      if(floors>1) {
        const u=s*half
        line([u-s*.16,split,depth],[u-s*min(1.22,half*.43),h-.12,depth],.132,trim)
      }
      box(s*.89,h*.5,depth,.135,h,.15,trim)
      if(!far) {
        const width=min(.94,(half-1.17)*.69)
        const xo=s*(half*.5+.43)
        const lit=random()>.28
        pane(xo,1.42,depth+.025,width,1.065,lit)
        if(half>2.69)shutters(xo,1.42,depth+.025,width,1.065)
        if(variant%3||s===1)planter(xo,.792,depth+.154,width+.089)
        if(variant%3!==1&&s===skew)trail(s*(half-.1),h-.37,depth+.253,h*.61,.99)
        if(floors>1){
          const tall=min(1.38,(h-split)*.56)
          pane(xo,split+(h-split)*.52,depth+.11,width*.92,tall,!lit||variant%2)
          if(variant%3===1)planter(xo,split+(h-split)*.52-tall*.5-.11,depth+.203,width+.12)
        }
        frame(s*half,0,0,s*PI/2,1,()=>{
          box(0,h*.5,0,.147,h,.123,trim)
          for(const sx of pairs) {
            const u=d*sx*.237
            pane(u,1.48,.032,.76,.92,variant%3>0&&sx===s)
            if(floors>1) line([0,h-.14,.03],[u*1.82,split,.03],.147,trim)
          }
          box(0,h+roofRise*.47,.251,.15,roofRise*.94,.15,trim)
          for(const k of pairs) {
            line([k*d*.33,h,.251],[0,h+roofRise*.47,.251],.124,trim)
          }
          if(s===1&&floors===2&&variant%2===0) washing(h-.39,.2,d*.81)
          if(variant%4>0)trail(-face*.876,h-.243,.177,h*.55,1.39)
        })
      }
    }
    if(far) {
      for(let i=0;i<5;i++)sprite((i-2)*w*.187,h*.63,face+.096,.48,.85,panes,i===2?'#a6a6d6':'#ffca87')
      box(0,1,face+.102,1.05,2,.19,trim)
      gable(0,h,0,w+.64,d+.65,roofRise,roof,false)
      if(variant%3===1)chimney(-half*.59,h,face*.23,.54,roofRise+1)
      return
    }
    door(1.21,2.07,face+.055)
    if(floors>1) {
      pane(0,split+(h-split)*.48,depth+.073,1.09,min(1.47,(h-split)*.66))
      landing(0,split+.105,depth+.09,min(3.77,w*.52))
      if(variant%3===1) washing(split+.956,depth+.692,min(3.6,w*.5))
      for(const s of pairs) {
        line([s*.82,split-.42,depth],[s*.82,split,depth+.64],.149,trim)
        line([s*1.55,split,depth],[s*.92,split+.61,depth],.103,sill)
      }
    } else {
      box(0,2.23,depth+.21,1.98,.19,.63,trim,wood)
      quad([-1.12,2.264,depth+.65],[1.12,2.264,depth+.65],[.87,2.56,depth],[-.87,2.56,depth],roof,scales,[.6,.2])
      box(0,2.25,depth+.65,2.3,.09,.08,brass)
    }
    if(variant%2===0)lantern(-.91,1.82,depth+.32,.129)
    gable(0,h,0,w+.8,d+.88,roofRise,roof)
    if(floors===1&&variant%4===3&&trade!=='pear') washing(h-.17,depth+.246,w*.59)
    const proj=variant%4
    if(proj===0||proj===1) {
      const n=proj===1&&half>3?2:1
      for(let i=0;i<n;i++){
        const u=n===1?0:(i?1:-1)*w*.236
        dormer(u,h+roofRise*.26,face*.85,min(1.8,w*.35),1.42,d*.4)
      }
    }else if(proj===2){
      // The high loft faces the street and gives the roofline a second rhythm.
      const length=w*.43,ht=roofRise*.76
      frame(-half*.13,h,face*.54,PI*.5,1,()=>gable(0,0,0,d*.52+.45,length,ht,roof))
      pane(-half*.13,h+ht*.32,face*.54+d*.26+.138,.721,min(.62,ht*.37))
    }
    if(trade==='potter')kiln()
    else if(variant%5!==1)chimney(skew*half*.58,h,-face*.36,.64,roofRise+.82)
    if(trade==='fish')fishery()
    if(trade==='pear')pearPress()
    if(trade==='hoist')loft()
  }

  // Roof signs precede the shops in the player's view. All suspended loads
  // and canopies remain above a keeper's head outside the building line.
  function kiln() {
    const x=-w*.28,z=.42,top=h+roofRise+1.69
    const tube=(y,height,r,neck,c,tex)=>post(x,top+y-height*.5,z,r,height,c,neck,8,tex)
    tube(-1.32,2.96,1.33,.61,'#bb6852',stone)
    tube(0,1.38,.612,.458,'#efac74',stone)
    for(const [y,r] of [[-1.83,.8],[-1.28,.693],[-.48,.569],[-.03,.625]]) {
      tube(y,.124,r,r,trim)
      tube(y+.033,.05,r+.01,r+.01,brass)
    }
    tube(.044,.021,.433,.433,ink)
    options.chimneys?.push([x,top+.05,z])
    for(const s of pairs) {
      const y=split+.19,z=face+.369
      const middle=s*w*.361
      box(middle,y,z,1.203,.115,.54,trim,wood)
      for(let i=-1;i<=1;i++){
        const u=middle+i*.36,k=i+1,ink=[jade,sill,brick][s<0?k:2-k]
        const height=i===0?.511:.361
        const neck=y+.044+height
        post(u,y+.044+height*.282,z,.092,height*.564,ink,.18,6)
        post(u,neck-height*.21,z,.18,height*.42,ink,.096,6)
        post(u,neck,z,.113,.076,honey,.119,6)
        post(u,neck+.04,z,.092,.012,under,.092,6)
        post(u,neck-height*.38,z,.177,.037,ivory,.157,6)
      }
    }
  }

  function fishery() {
    const y=h+roofRise+.738,x=half*.548
    post(x,y-.164,0,.059,1.397,trim,.045,7)
    post(x,y-.215,0,.168,.257,brass,.084,7)
    // The smokehouse's brass weather vane. The fish points at open water.
    const fish=kit.texture('ship-dace',50,24,(ctx,W,H)=>{
      for(let i=0;i<W;i++){
        const y=i>37?(i-37)*.81+1:8*sin(PI*i/40)**.67
        const a=i>37?max(0,i-43):0
        for(let j=ceil(-y);j<y;j++){
          if(abs(j)<a)continue
          let c=abs(j)>y-.98?sill:j<-4?honey:j>2?cedar:brass
          if(i>18&&i<33&&!(i%4)&&j>0&&j<6)c=honey
          if(hypot(i-8,j+1)<=1.9)c=ink
          if(i===9&&j===-2)c=ivory
          if(i<20&&i>12&&j<-3&&j>-(i-8))c=honey
          ctx.fillStyle=c
          ctx.fillRect(i,j+H*.5,1,1)
        }
      }
    })
    sprite(x,y+.166,.09,1.586,.761,fish)
    // Drying rack with individual, blue-silver smoked fish and corks.
    const span=w*.928,depth=face+.78,hook=h-.332
    box(0,hook,depth,span,.083,.089,trim)
    for(const s of pairs)line([s*span*.48,h-.121,face],[s*span*.48,hook,depth],.093,sill)
    for(let i=0;i<10;i++) {
      const xx=(i-4.5)*span*.092
      if(abs(xx)<1.05) continue
      const yy=hook-.25-random(.133)
      box(xx,(yy+hook)*.5,depth,.024,hook-yy,.018,brass)
      box(xx,hook-.061,depth,.099,.117,.106,i%2?brick:honey)
      const p=(u,v)=>[xx-u+.09*v,yy-v,depth]
      quad(p(.077,.355),p(-.091,.355),p(-.036,.03),p(.035,.03),i%2?jade:pine)
      tri(p(-.091,.355),p(.077,.355),p(-.01,.461),salt)
      tri(p(-.088,-.045),p(.087,-.045),p(.01,.135),pine)
      line(p(.016,.107),p(.052,.334),.024,ivory)
    }
  }

  function pearPress() {
    const n=11,span=w*.91,z=face+.177,y=h-.34
    for(const s of pairs) {
      line([s*span*.476,y-.57,z],[s*span*.476,y-.19,z+.86],.065,sill)
    }
    for(let i=0;i<n;i++) {
      const u=span*(i/n-.5),v=u+span/n
      const c=i%2?'#e8b064':jade
      quad([u,y-.251,z+.95],[v,y-.251,z+.95],[v,y,z],[u,y,z],c,plaster,[.16,.35])
      quad([u,y-.396,z+.95],[v,y-.396,z+.95],[v,y-.251,z+.95],[u,y-.251,z+.95],c)
      tri([u,y-.396,z+.95],[v,y-.396,z+.95],[(u+v)*.5,y-.456,z+.95],c)
    }
    // Two halves of the pressed fruit mark the cider house.
    const x=0,top=h+roofRise*.428
    for(const s of pairs) {
      line([s*.844,h-.038,face+.41],[s*.844,top,face+.41],.117,trim)
      line([0,top+.36,face+.286],[s*.844,top-.24,face+.41],.154,trim)
    }
    post(x,top-.647,z+.326,.193,.257,ochre,.395,9)
    post(x,top-.335,z+.326,.395,.368,ochre,.179,9)
    post(x,top-.064,z+.326,.179,.175,honey,.133,9)
    line([0,top,z+.326],[.13,top+.402,z+.331],.093,trim)
    quad([.035,top+.226,z+.412],[.286,top+.369,z+.412],[.639,top+.349,z+.412],[.354,top+.139,z+.412],'#83b744')
  }

  function loft() {
    // Waterside cargo loft. A projecting twin gallows lifts bales into the
    // upper gallery. A rope returns to the open loft behind the hook.
    const z=face+.546,y=h+roofRise*.42
    for(const s of pairs) {
      const x=s*.34
      box(x,h+.126,z,.207,1.992,.227,trim,wood)
      box(x,y,z+.8,.196,.184,2.735,trim)
      line([x,h-.046,z],[x,y,z+1.641],.144,sill)
      for(const u of [.208,1.46,2.017])box(x,y,z+u,.229,.218,.134,brass)
      box(x,y-.083,z+1.816,.267,.244,.238,brass)
    }
    box(0,y,z+1.816,.969,.234,.12,trim)
    const width=.88,base=y-1.995
    box(0,base+.316,z+1.813,width,.649,width,canvas,wood)
    for(const s of pairs) {
      box(.281*s,base+.316,z+1.813,.069,.702,width+.024,sill)
      box(0,base+.316,z+1.813+.251*s,width+.026,.689,.066,sill)
      line([.281*s,base+.674,z+1.813],[0,y-.878,z+1.813],.053,brass)
    }
    line([0,y-.878,z+1.813],[0,y,z+1.813],.049,under)
    line([0,y+.09,z+1.813],[0,y+.242,z-.458],.049,sill)
    box(0,y-.873,z+1.813,.149,.151,.149,brass)
  }

  function signboard(x,y,z,r) {
    // Paired rowing blades with a matching half-fare between them.
    for(const s of pairs) {
      const p=(u,v,offset=0)=>[x+r*s*(u*.72+v*.69),y+r*(u*.69-v*.72),z+r*(s*.052+offset)]
      line(p(-1.68,0),p(1.23,0),r*.092,cedar,r*.108)
      line(p(-1.65,0,.061),p(1.61,0,.061),r*.04,honey)
      quad(p(.74,-.105),p(1.49,-.21),p(1.49,.21),p(.74,.105),brass)
      quad(p(1.49,-.21),p(1.75,-.112),p(1.75,.112),p(1.49,.21),ivory)
      quad(p(1.28,-.168,.023),p(1.43,-.194,.023),p(1.43,.194,.023),p(1.28,.168,.023),flame)
      line(p(-1.64,-.123),p(-1.64,.123),r*.122,honey)
    }
    sprite(x,y,z+r*.188,r*1.47,r*1.47,coin)
  }
  function mast(x,y,z,height,lean,side) {
    const p=(k,a=0,b=0)=>[x+k*lean+a,y+k*height,z+b]
    line(p(0),p(1),.154,trim)
    line(p(0,.044,.056),p(1,.044,.056),.054,cedar)
    line(p(.75,-1.54),p(.75,1.54),.083,brass)
    for(const s of pairs) {
      line(p(.878),p(.75,s*1.54),.033,trim)
      line(p(.75,s*1.54),p(.282,s*1.21,1.12),.043,under)
    }
    const [xx,yy]=p(.62)
    // Crow's nest used as a lookout when the lower barge crossed the
    // estuary. The tar bucket and rope ladder are still kept in place.
    post(xx,yy,z,.32,.48,cedar,.57,9,wood)
    for(let i=0;i<9;i++) {
      const a=i*tau/9
      line([xx+.31*cos(a),yy-.23,z+.31*sin(a)],[xx+.58*cos(a),yy+.32,z+.58*sin(a)],.069,sill)
    }
    post(xx,yy+.24,z,.63,.097,brass,.61,9)
    post(xx,yy+.3,z,.52,.054,ink,.52,9)
    const u=p(.995)
    pennant(...u,1.24,side===1?brick:flame)
    box(...p(1.012),.18,.16,.16,honey)
  }
  function barge() {
    // Two clinker-built hulls out of service. Their raised ends are the
    // bases of the projecting window galleries, now tied together by a
    // broad painted sill. The old external keel is still visible below.
    box(0,h*.5,-.18,w-.26,h,d-.36,wall,plaster)
    box(0,split*.5,-.04,w-.465,split,d-.18,trim,wood)
    box(0,.25,0,w-.32,.56,d,'#826466',stone)
    box(0,1.28,-.03,w-.55,2.35,d+.023,sill,wood)
    const fore=face-.06
    for(const s of pairs) {
      const bow=(u,k)=>[s*(1.34+u*(half-1.27)+k*.1),.08+.78*k+u*u*(.28+.36*k),fore+(.18+.17*k)*(1-u*u)+.03*u]
      for(let j=0;j<6;j++) {
        const a=j/6,b=(j+1)/6
        for(let k=0;k<5;k++) {
          const lo=k*.2,hi=lo+.197
          quad(bow(a,lo),bow(b,lo),bow(b,hi),bow(a,hi),[under,sill,pine,jade,cedar][k],wood,[.24,.12])
          line(bow(a,hi),bow(b,hi),.034,k===4?honey:trim)
        }
        if(j>0)line(bow(a,0),bow(a,1.06),.085,trim,.119)
      }
      const u=s*(half-.08)
      box(u,1.61,fore-.08,.29,3.34,.44,trim,wood)
      for(const level of [.22,1.4,2.38,3.09])box(u,level,fore-.074,.355,.116,.475,brass)
      for(let i=0;i<3;i++){
        const xx=s*(2.005+1.246*i)
        const z=fore+.089
        pane(xx,1.68,z,1.01,1.11,i!==2)
        if(i===2)shutters(xx,1.68,z,.91,1.11,s)
        box(s*(2.65+1.245*i),1.66,z,.131,1.78,.2,trim)
      }
      const bay=s*3.53
      box(bay,split+1.15,fore-.045,3.91,2.38,.64,wall,plaster)
      box(bay,split-.067,fore+.14,4.22,.35,.88,jade,wood)
      box(bay,split+.06,fore+.14,4.25,.07,.93,brass)
      for(let i=-1;i<=1;i++){
        const xx=bay+1.16*i
        line([xx,split-.71,fore],[xx,split,fore+.73],.133,trim)
        pane(xx,split+1.22,fore+.34,.891,1.41,i!==s)
        if(i===-1||i===1)planter(xx,split+.62,fore+.57,1.08)
      }
      landing(bay,split+.13,fore+.28,3.79,trim)
      for(const dir of pairs) {
        const xx=bay+dir*1.91
        box(xx,split+1.26,fore+.31,.18,2.46,.15,trim)
        line([xx,split+2.28,fore+.34],[xx-dir*.81,split+2.68,fore+.38],.123,trim)
      }
      for(let i=0;i<4;i++){
        const p=i=>[s*(.17+1.33*i),2.445+.06*i*i,fore+.92-.02*i]
        line(p(i),p(i+1),.032,ink)
        if(i>=1)lantern(...p(i).map((v,j)=>v-(j===1?.23:0)),.174)
      }
      standard(s*5.47,h-.26,fore+.701,1.67)
      trail(s*5.38,2.764,fore+.607,1.56,.76)
      frame(s*(half-.09),0,-.16,s*PI*.5,1,()=>{
        for(const k of [-1,0,1]) {
          const u=k*d*.294
          box(u,split,.04,.17,2*split-.15,.22,trim)
          if(k!==1) for(const yy of [1.58,split+1.27])pane(u+d*.145,yy,.084,1.1,1.23,k>0||yy<2)
        }
        box(0,split,.07,d-.23,.22,.17,sill)
        box(0,h,.084,d-.18,.21,.14,cedar)
        box(0,h+roofRise*.47,.242,.18,roofRise*.94,.154,trim)
        for(const side of pairs) {
          line([side*d*.38,h,.242],[0,h+roofRise*.45,.242],.169,trim)
        }
      })
    }
    box(0,1.28,face-.016,2.71,2.56,.441,wall,plaster)
    door(1.81,2.39,face+.147)
    for(const s of pairs) {
      box(1.29*s,h*.49,face+.171,.232,h,.33,trim)
      box(1.29*s,1.73,face+.348,.263,.084,.121,brass)
      box(1.29*s,2.26,face+.348,.263,.101,.121,brass)
      lantern(1.23*s,1.81,face+.481,.214)
      line([s*1.31,2.19,face+.051],[s*1.34,2.63,face+.85],.109,trim)
    }
    box(0,2.602,face+.537,3.57,.21,1.11,under,wood)
    box(0,2.715,face+.984,3.62,.08,.216,brass)
    box(0,2.44,face+.901,3.65,.109,.32,jade)
    // The old ship's bell hung under this high pitched centre gable.
    box(0,h-.01,0,w,.21,d+.26,trim)
    gable(0,h,0,w+.61,d+1.56,roofRise,roof)
    frame(0,h-.13,face*.579,PI/2,1,()=>gable(0,0,0,face+1.69,4.26,3.04,roof))
    const bowZ=face*1.079+.685
    box(0,4.024,face+.31,2.72,2.89,1.03,wall,plaster)
    box(0,4.297,bowZ-.129,2.74,2.68,.154,trim,wood)
    box(0,4.304,bowZ-.047,2.49,2.49,.094,pine)
    signboard(0,4.32,bowZ+.102,.978)
    for(const s of pairs) {
      box(s*1.46,4.08,bowZ-.155,.23,2.83,.368,trim)
      line([s*1.85,5.24,bowZ],[0,7.978,bowZ],.183,trim)
      line([s*1.82,5.234,bowZ+.076],[0,8.06,bowZ+.076],.084,brass)
      line([s*1.359,5.323,bowZ],[0,6.848,bowZ],.144,trim)
    }
    pane(0,6.203,bowZ+.04,.789,.848,true)
    chimney(-half*.51,h+.18,-face*.33,.883,roofRise+1.25)
    mast(half*.69,h+1.208,.1,5.185,.543,1)
    for(const s of pairs) dormer(s*3.622,h+.644,face*1.045,1.68,1.636,2.65)
  }

  function windmill() {
    box(0,h*.5,0,w,h,d,wall,wood)
    box(0,.41,0,w+.13,.855,d+.14,'#b08675',stone)
    box(0,.859,0,w+.26,.156,d+.26,trim)
    for(const s of pairs) {
      const x=s*(half-.1)
      for(const z of [-face,face]) {
        box(x,h*.5,z,.253,h,.23,trim)
        box(x,1.03,z,.334,2.083,.336,'#91695b',stone)
      }
      line([x,2.08,face+.05],[s*1.12,.82,face+.05],.158,trim)
      line([x,split+.14,face+.05],[s*1.1,h-.12,face+.05],.174,trim)
      box(s*1.102,h*.5,face+.119,.238,h,.195,trim)
      pane(s*2.56,1.861,face+.18,1.328,1.392)
      shutters(s*2.56,1.861,face+.18,1.328,1.392)
      pane(s*2.56,split+1.04,face+.129,1.071,1.14,s<0)
      frame(x,0,0,s*PI*.5,1,()=>{
        box(0,h*.5,.168,.23,h,.19,trim)
        for(const k of pairs){
          line([0,split,.148],[k*face,h,.148],.191,sill)
          pane(k*face*.54,1.55,.176,1.21,1.2,k>0)
        }
      })
    }
    box(0,split,0,w+.43,.23,d+.4,trim)
    box(0,split+.137,0,w+.457,.057,d+.48,brass)
    gable(0,h,0,w+.87,d+.92,roofRise,roof)
    frame(0,h,face*.51,PI/2,1,()=>gable(0,0,0,d*.55+.4,w*.879,3.826,roof))
    const z=face+.41
    box(0,h+.08,z-.206,w*.758,.216,.552,trim)
    for(const s of pairs) {
      line([s*w*.377,h,z],[0,h+3.463,z],.144,trim)
      line([s*w*.345,h,z],[0,h+3.07,z],.097,canvas)
      box(s*.443,3.682,z-.243,.81,1.859,.212,ochre,wood)
      box(s*.443,3.682,z-.118,.652,1.65,.054,cedar)
      for(const k of pairs) line([s*.739,3.682-k*.769,z-.064],[s*.14,3.682+k*.769,z-.064],.07,honey)
      box(s*.9,3.682,z-.112,.13,1.99,.177,sill)
    }
    door(1.56,2.244,face+.109)
    landing(0,split+.02,z-.192,2.65)
    lantern(-1.124,1.888,face+.433,.167)
    box(0,h+1.13,z-.28,.48,2.25,.492,trim)
    pane(0,h+.662,z+.117,.631,.98,true)
    const hub=[0,h+1.691,z+.62],length=4.35
    box(hub[0],hub[1],z+.138,.449,.449,1.144,trim)
    kit.spin(hub,-.032,()=>{
      for(let i=0;i<4;i++){
        const angle=PI*.168+i*PI*.5
        const p=(u,v=0,k=0)=>[hub[0]+u*cos(angle)-v*sin(angle),hub[1]+u*sin(angle)+v*cos(angle),hub[2]+k]
        beam(p(.17),p(length),.134,sill,.158)
        beam(p(.17,0,.079),p(length,0,.079),.052,brass,.041)
        for(let k=0;k<=9;k++){
          const u=1.02+k*.349
          line(p(u,-.11),p(u,.815),.047,trim)
        }
        line(p(1.02,.758),p(length-.16,.758),.073,trim)
        for(let k=0;k<3;k++){
          const u=1.023+1.047*k
          // Three independent, laced panels leave slits of sky between them.
          quad(p(u,.052,-.067),p(u+.991,.052,-.067),p(u+.991,.699,-.067),p(u,.699,-.067),k===2?ochre:ivory,plaster)
          quad(p(u,.47,.033),p(u+.99,.47,.033),p(u+.99,.561,.033),p(u,.561,.033),k===2?brick:canvas)
        }
      }
      box(...hub,.59,.59,.34,trim)
      box(hub[0],hub[1],hub[2]+.184,.424,.424,.086,brass)
      box(hub[0],hub[1],hub[2]+.233,.221,.221,.137,ivory)
    })
  }

  function windlass() {
    const upper=h-3.35
    const axle=2.64+(upper-2.64)*.486
    box(0,upper*.5,0,w-.37,upper,d-.37,'#cab0a3',stone)
    for(const s of pairs) for(const k of pairs) {
      const x=s*(half-.154),z=k*(face-.154)
      box(x,upper*.49,z,.482,upper,.482,'#e0b887',stone)
      for(let y=.425;y<upper-.15;y+=.824) box(x,y,z,.499,.088,.499,'#a47c71')
      box(x,.425,z,.681,.884,.681,'#9f7064',stone)
      box(x,upper+1.63,z,.329,3.55,.329,trim,wood)
      for(const t of [.133,.468,2.965])box(x,upper+t,z,.47,.253,.47,brass)
      line([x,h-1.29,z],[x-s*1.04,h-.16,z],.223,trim)
      line([x,h-1.29,z],[x,h-.16,z-k*1.04],.223,trim)
    }
    for(const y of [1.036,2.653,upper-.711,upper,h-.16]) {
      box(0,y,0,w+.225,.214,d+.225,'#85676b',stone)
      box(0,y+.13,0,w+.36,.076,d+.36,'#f4c083')
    }
    box(0,upper+.196,0,w-.203,.071,d-.221,sill,wood)
    for(const s of pairs) {
      box(s*1.716,upper+.224,0,.117,.071,d-.221,under)
      box(0,upper+.224,s*1.531,w-.28,.071,.091,under)
    }
    for(const s of pairs) {
      frame(s*(half-.161),0,0,s*PI*.5,1,()=>{
        for(const k of pairs) {
          pane(k*.881,axle,.062,.427,1.741,true)
          box(k*.908,1.506,.05,.657,2.999,.591,'#bd9283',stone)
        }
        landing(0,upper+.024,0,w-.06)
      })
      box(s*1.569,axle,face-.081,.47,upper-3.51,.56,'#efc59a',stone)
      standard(s*1.713,upper-.824,face+.489,1.83)
      trail(s*2.225,2.672,face+.315,2.56,1.23)
      lantern(s*1.131,1.865,face+.13,.197)
    }
    door(1.47,2.243,face+.1)
    landing(0,upper-.104,face-.02,w+.19)
    // A high brass winding gear and hanging line, visible from the stairs.
    const gear=(r,t,z)=>[r*cos(t),axle+r*sin(t),face+z]
    for(let j=0;j<32;j++){
      const a=tau*j/32,b=tau*(j+1)/32
      for(const [lo,hi,c,z] of [[.15,.98,pine,.061],[.98,1.13,under,.092],[1.13,1.239,brass,.122]]){
        quad(gear(lo,a,z),gear(hi,a,z),gear(hi,b,z),gear(lo,b,z),c)
      }
      if(j%2===0) {
        quad(gear(.862,a,.168),gear(1.334,a,.168),gear(1.334,b,.168),gear(.86,b,.168),honey)
        line(gear(.272,a,.108),gear(.916,a,.109),.056,brass)
        box(...gear(1.055,(a+b)*.5,.186),.071,.073,.069,sill)
      }else{
        box(...gear(1.168,(a+b)*.5,.153),.052,.049,.049,ivory)
      }
    }
    sprite(0,axle,face+.244,.86,.86,coin)
    for(const s of pairs) {
      line([s*1.19,axle,face+.141],[s*1.21,upper-.122,face+.276],.049,trim)
      box(s*1.149,upper-.533,face+.294,.296,.44,.36,cedar)
    }
    // The bell tapers through bronze bands of differing thickness.
    const y=h-.387,z=face-.537
    box(0,h-.229,z,4.73,.278,.371,trim)
    for(const s of pairs) box(s*.437,h-.283,z,.086,.307,.426,brass)
    const bell=[[0,.312,ink],[.125,.69,brass],[.37,.761,cedar],
      [.412,.774,honey],[.513,.79,brass],[1.051,.851,'#ae6434'],[1.161,.841,honey],
      [1.235,.906,sill],[1.324,.954,cedar],[1.551,1.082,brass],[1.694,1.233,honey],
      [1.72,1.249,ivory],[1.779,1.217,sill]]
    for(let i=1;i<bell.length;i++){
      const [a,lo]=bell[i-1],[b,hi,c]=bell[i]
      post(0,y-(a+b)*.5,z,hi,b-a,c,lo,16)
    }
    // A ring of beaten copper watermarks around the old casting.
    for(let i=0;i<16;i++) {
      frame(0,y-.78,z,(i+.5)*PI/8,1,()=>{
        quad([0,-.221,.833],[.124,0,.82],[0,.221,.782],[-.124,0,.82],brass)
        quad([0,-.114,.84],[.068,0,.824],[0,.114,.812],[-.068,0,.824],sill)
        box(0,0,.833,.069,.064,.047,honey)
      })
    }
    post(0,y-1.98,z,.111,.571,sill,.11,8)
    post(0,y-2.178,z,.207,.222,brass,.162,8)
    glow(0,y-1.42,z+1.04,2.364,'#ffbd58',.13)
    const apex=h+3.316
    for(const s of pairs) for(const axis of [0,1]) {
      frame(0,h,0,(axis*2+(s<0?1:0))*PI*.5,1,()=>{
        const a=half+.74,b=half-.12,t=.58
        const p=[-a,0,a],q=[a,0,a],u=[b,.707,b],v=[-b,.707,b]
        quad(p,q,u,v,roof,scales,[a*.5,.28])
        quad(v,u,[t,3.316,t],[-t,3.316,t],roof,scales,[.935,.794])
        box(0,-.023,a,2*a,.151,.132,trim)
        line(q,u,.155,honey)
        line(u,[t,3.316,t],.151,brass)
      })
    }
    box(0,apex,0,1.441,.182,1.441,trim)
    post(0,apex+.264,0,.781,.455,brass,.121,8)
    post(0,apex+1.017,0,.076,2.165,trim,.041,7)
    pennant(0,apex+1.916,0,1.965,brick)
  }
  if(tavern)barge()
  else if(tower)windlass()
  else if(mill)windmill()
  else house()
}
