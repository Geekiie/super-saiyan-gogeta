// Latch. Fishers build the ridge of a house like the keel of an overturned
// boat. At the seaward door a hinged stair rides on two cork floats.
const {sin,cos,PI,abs,round,floor,max,min,hypot}=Math
const ends=[-1,1],white='#ffffff',salt='#fff1c9',linen='#ecd3ab'
const midnight='#191b32',tar='#32233a',oak='#693b39',wood='#995b43',bark='#442b39'
const brass='#bc723f',wax='#ffbf5b',candle='#ffda82',paint='#f8e7a3',coral='#c83937'
const bilge='#1a3642',green='#327372',mint='#81b99a',rope='#bf9263'
const schemes=[
  {eave:3.3,pitch:.89,wall:salt,boards:'#357477',roof:'#598fa4',flag:'#fa522b'},
  {eave:3.56,pitch:.76,wall:'#fbe0b4',boards:'#538778',roof:'#d27b51',flag:'#ed4626'},
  {eave:4.73,pitch:.81,wall:'#e7d1ac',boards:'#315365',roof:'#439581',flag:'#ff962f'},
  {eave:3.24,pitch:1.02,wall:'#ffedca',boards:'#4b8e7c',roof:'#736888',flag:'#f77229'}
]

// Draw each surface in whole texels. Neutral scales take their house colour
// from the mesh, so all of the roofs share one material and one draw call.
function makeMaps(k){
  const draw=(name,w,h,paint)=>{
    return k.texture('Latch / '+name,w,h,g=>{
      let state=15919+w*h
      const r=(u=1)=>u*((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
      const ink=(x,y,u,v,c)=>{
        g.fillStyle=c
        g.fillRect(round(x),round(y),round(u),round(v))
      }
      paint(ink,r,w,h)
    })
  }
  const glaze=draw('Storm tiles',168,144,(p,r,w,h)=>{
    const grey=v=>'rgb('+[v,v,v].map(n=>round(n)).join(',')+')'
    p(0,0,w,h,'#353049')
    const toes=[3,6,8,9,9,10,10,10,10,9,9,8,6,3]
    // Wrap the same tile across a horizontal seam.
    for(let j=16;j>=-1;j--)for(let i=0;i<12;i++){
      const core=i*14+7*(j&1),y=j*9
      const v=173+r(43)+23*sin(i*PI/4+j*PI/8)*cos(j*PI/4)
      const chip=r()<.23?2+floor(r(9)):0
      for(let n=0;n<14;n++){
        const x=(core+n)%w,t=toes[n]
        p(x,y-1,1,t+5,'#675977')
        p(x,y-2,1,t+3,grey(v*(n<2?.75:n>=12?.71:.87)))
        p(x,y+1,1,t-1,grey(v*(n<6?1.02:.96)))
        p(x,y+t-1,1,1,grey(n<7?v+27:v-4))
        if(n===chip&&chip)p(x,y+t-3,2,3,'#594659aa')
        if(n===3||n===9)p(x,y+3,1,3,'#f9fff632')
      }
    }
    for(let i=0;i<440;i++)p(r(w),r(h),1+r(2),1,i%3?'#efe7d638':'#32234340')
    // Salt and lichen collect where the water drops off a broken tile.
    for(let i=0;i<14;i++){
      const x=15+r(w-30),y=6+floor(r(14))*9
      for(let j=0;j<31;j++){
        const u=x+sin(j)*r(12),v=y+cos(j)*r(5)
        p(u,v,1+r(4),1+r(2),j%3?'#c2b87259':'#46786764')
      }
    }
  })
  const timber=draw('Cedar',108,108,(p,r,w,h)=>{
    for(let y=0;y<h;y+=9){
      p(0,y,w,9,'#6d6275')
      p(0,y,w,8,r()<.5?'#fdedd6':'#e6dfd6')
      p(0,y,w,1,'#fffbda')
      for(let i=0;i<22;i++)p(r(w),y+1+r(5),3+r(25),1,i%3?'#67547932':'#ffefdb77')
      const x=r(w-11)
      p(x,y+2,7,3,'#73597b58')
      p(x+2,y+2,4,2,'#ecd9bd88')
      p(x+2,y+3,3,1,'#66414b73')
    }
  })
  const chalk=draw('Saltwash',112,84,(p,r,w,h)=>{
    p(0,0,w,h,'#faf3ec')
    for(let i=0;i<190;i++){
      const x=r(w),y=r(h)
      p(x,y,r(13),1+r(3),'#8b536e12')
      p(x,y,r(5),1,'#ffffeb6d')
    }
    for(let i=0;i<290;i++)p(r(w),r(h),1+r(2),1,'#96595c33')
  })
  const rig=draw('Gaff net',96,76,(p,r,w,h)=>{
    // Weighted centre. At the sides the slack net gathers into narrow
    // pleats. Each strand passes under one knot and over the next.
    for(let x=0;x<w;x++){
      const t=x/(w-1),pull=sin(PI*t)
      const y=3+floor(13*pull),len=42+floor(12*pull)
      for(let j=0;j<len;j++){
        const s=round(96*(t*.77+.23*t*t)),a=(s+j)%10,b=(100+s-j)%10
        if(a<2||b===0)p(x,y+j,1,1,a===0?rope:a===1?bark:'#d1b486')
        if(!a&&!b)p(x,y+j,2,2,'#fff3c7')
      }
      p(x,y-1,1,4,bark)
      p(x,y-1,1,2,'#f3bb79')
      p(x,y+len-1,1,2,bark)
      if(x%12===3)p(x-1,y+len,3,4,midnight)
    }
    for(let x=4;x<w-2;x+=11){
      const y=round(3+13*sin(PI*x/(w-1)))
      p(x-3,y-3,6,7,tar)
      p(x-2,y-3,4,6,x%2?coral:'#d68835')
      p(x-2,y-2,4,1,paint)
    }
  })
  const crest=draw('Leaping mullet',50,42,(p,r,w,h)=>{
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=i-24,y=j-20
      const d=hypot(x,y)
      if(d>20)continue
      let c=d>19?midnight:d>17?(x+y>0?brass:wax):d>15?tar:bilge
      if(d<14&&y>4&&(y+2*round(sin(x*.48)))%4===0)c='#8cddc1'
      p(i,j,1,1,c)
    }
    const fish=[
      '...................aa.....',
      '.................aaac.....',
      '...........aaaaaaacc......',
      '.........aaaccccca........',
      '.......acccccccccca....cca',
      '.....acccccccccccccaaacca.',
      '....accaccbbccccccccccca..',
      '...acccbaacbbbbccccccca...',
      '..accccaaccbbbbbbbbccca...',
      '.acccccccbbbbbbbaaaaacca..',
      '...aaaabbbbbaaaa.....acca.',
      '......aaaaaa..aaa......aca',
      '...............aaa........'
    ]
    const ramp={a:'#e69c48',b:'#faca69',c:'#fff6c3'}
    fish.forEach((line,j)=>[...line].forEach((c,i)=>{if(c!=='.')p(10+i,10+j,1,1,ramp[c])}))
    p(16,16,2,2,midnight)
  })
  const cloth=draw('Reef points',72,64,(p,r,w,h)=>{
    p(0,0,w,h,'#fff4d8')
    for(let y=0;y<h;y++){
      const side=y<34?0:round((y-34)*.26)
      p(0,y,1+side,1,'#5b2746')
      p(4+side,y,2,1,'#955657')
      p(w-2-side,y,2,1,'#5b2746')
      p(w-6-side,y,2,1,'#955657')
    }
    for(let x=0;x<w;x+=18){
      p(x+7,0,4,h,'#5628462b')
      p(x+11,0,3,h,'#74364320')
    }
    for(let i=0;i<170;i++)p(r(w),r(h),2,1,'#76332b2b')
    p(0,h-8,w,2,'#a66d57')
    p(0,h-4,w,1,'#712f52')
  })
  const bloom=draw('Sea thrift',72,52,(p,r,w,h)=>{
    const leaf=['#316457','#51803f','#406647','#708d3f']
    const tuft=(x,y,s,c)=>{
      p(x-s,y,s*2,s+1,'#23383f')
      p(x-s+1,y,s*2-2,s,c)
      p(x-s*.5,y-1,s,1,'#a5b953')
    }
    for(let i=0;i<19;i++){
      const x=6+i*3.34,y=6+r(11),len=4+r(5)+(i%3?2:10)
      for(let j=0;j<len;j++){
        const u=x+2.18*sin(i+j*.76),v=y+j*1.84
        tuft(u,v,j<6?4:3,leaf[(i+3*j)%4])
      }
    }
    for(let j=0;j<38;j++){
      const x=5+r(62),y=1+r(15),v=j%6
      p(x-3,y+1,7,4,'#682039')
      p(x-2,y,5,4,v<3?'#ed4344':v<5?'#fb7232':'#ffdc96')
      p(x-1,y,3,1,'#ffbb5a')
      if(!v)p(x-1,y+1,2,2,'#fff3c7')
    }
  })
  const string=draw('Strung fish',72,51,(p,r,w,h)=>{
    for(let i=0;i<5;i++){
      const x=7+14*i,y=3+round(r(5)+4*sin(i/4*PI))
      p(x-1,0,2,y+10,rope)
      for(let j=0;j<35;j++){
        const a=round(max(4*sin((j-5)/30*PI),4.75-j*.53))
        const u=x+round(j/13*(i%2?1:-1))
        p(u-a-1,y+j,a*2+3,2,tar)
        p(u-a,y+j,a*2+1,1,j>7?i%2?'#9ebbc3':'#ddaf6c':'#778199')
        if(a>1&&j>4)p(u-1,y+j,2,1,'#ede6b7')
      }
      p(x+1+(i%2?2:-2),y+28,2,2,midnight)
      p(x-2,y+7,5,2,coral)
      p(x-2,y+10,6,1,wax)
    }
  })
  const mat=draw('Stepped kelp weave',128,66,(p,r,w,h)=>{
    p(2,1,w-4,h-2,midnight)
    p(3,2,w-6,h-4,green)
    p(5,4,w-10,h-8,rope)
    p(7,6,w-14,h-12,bilge)
    for(let i=0;i<w;i+=2){
      const u=abs(i-64)
      p(i,8+abs(i%8-4),2,2,brass)
      p(i,h-10-abs(i%8-4),2,2,brass)
      for(const q of ends){
        if(u<=21)p(i,32+q*(21-u),3,3,mint)
        if(u<=16)p(i,32+q*(16-u),3,3,wax)
        if(u<11)p(i,32+q*(11-u),2,2,green)
        if(u>=21&&u<=50)p(i,31+q*abs(u-35),2,2,rope)
        if(u>=26&&u<=44)p(i,31+q*abs(u-35),2,2,coral)
        if(u>=31&&u<=40)p(i,31+q*abs(u-35),2,2,brass)
      }
    }
    for(let i=0;i<600;i++)p(r(w),r(h),2,1,'#ffe8ac14')
    for(let j=4;j<h-4;j+=3)for(const x of [0,124])p(x,j,4,1,linen)
  })
  return {timber,chalk,glaze,rig,crest,cloth,bloom,string,mat}
}

function landing(k,h,m,updates){
  const {box,beam,post,frame,island}=k
  const a=h.w/2,b=h.d/2,depth=h.base+1.33
  // Piles are driven in pairs. A green copper band marks the highest
  // recorded tide. Spliced knees, through-bolts and the floor tie them.
  box(0,-.159,0,h.w,.314,h.d,wood,m.timber)
  // When the camera peers past the cottage the roof and walls are cut
  // above the floor. Leave a framed deck and a handwoven kelp mat.
  const rug=min(1.78,h.w*.32,h.d*.375),t=rug*.493
  k.quad([-rug,.012,t],[rug,.012,t],[rug,.012,-t],[-rug,.012,-t],white,m.mat)
  for(const q of ends){
    box(0,-.014,q*(b-.324),h.w-.301,.043,.139,bark)
    box(q*(a-.211),-.011,0,.134,.042,h.d-.318,oak)
    for(const s of ends)box(q*(a-.212),.008,s*(b-.319),.093,.026,.092,brass)
  }
  for(const s of ends){
    const z=(b-.24)*s
    box(0,-.37,z,h.w,.19,.32,bark)
    for(const q of ends){
      const x=q*(a-.35)
      post(x,-depth/2-.039,z,.207,depth,tar,.17,8,m.timber)
      const mark=-h.base-.065
      post(x,mark,z,.203,.204,green,.206,8)
      post(x,mark+.101,z,.211,.043,mint,.206,8)
      post(x,-.53,z,.21,.126,brass,.217,8)
      beam([x,-1.17,z],[x-1.18*q,-.34,z],.16,oak,.165)
      beam([x,-1.16,z],[x,-.31,z-1.37*s],.151,oak)
      box(x,-.53,z+.219,.09,.09,.05,wax)
      if(depth>4){
        beam([x,-.56,z+.12],[-x,-depth+.76,z+.12],.16,wood)
        beam([x,-.57,z],[x,-depth+.76,-z],.16,wood)
      }
    }
  }
  const x=0,y=-.03,z=-b-.09
  if(h.base>2)return
  const length=h.base+.91
  // Set the pivot precisely on the pair of brass trunnions. The child
  // vertices are already in world coordinates when DunlinKit flushes.
  for(const q of ends){
    box(q*.83,.033,z+.11,.19,.18,.42,bark)
    box(q*.83,.044,z,.206,.207,.18,brass)
    box(q*.83,.061,z,.09,.21,.14,wax)
  }
  const stair=island('Cork landing',()=>{
    frame(x,y,z,0,1,()=>{
      for(const s of ends){
        box(.69*s,-length*.5,0,.142,length+.16,.13,oak)
        box(.69*s,-length*.5,.065,.094,length+.11,.029,brass)
        for(const t of [.07,.87])box(.68*s,-length*t,0,.158,.096,.163,bilge)
        post(.66*s,-length,0,.17,.42,green,.17,8)
        post(.66*s,-length,0,.178,.106,linen,.178,8)
      }
      for(let n=0;n<7;n++)box(0,-n*length/7,0,1.4,.081,.23,n?wood:wax)
    })
  })
  stair.position.set(h.x+x,h.base+y,h.z+z)
  for(const child of stair.children)child.position.sub(stair.position)
  updates.push((t,v)=>{
    const top=h.base+y+.7-.6*(v.tide??.5)
    const swell=v.reduceMotion?0:.022*sin(1.54*t+h.seed)
    stair.rotation.x=Math.acos(min(1,(top+swell)/length))
  })
}

function shutteredWindow(k,m,x,y,z,w,wall,shutters=true,style=0){
  const {box,beam,glow}=k
  // A saltwashed reveal, a table and a linen shade behind the jamb.
  // Each sits at a different depth. The ochre interior stays legible
  // through the diamond tracery as the camera moves past the window.
  const a=w*.5
  box(x,y,z+.032,w+.16,1.5,.106,tar)
  box(x,y,z+.09,w,1.34,.025,style===3?'#fa9b36':'#ffb14a')
  box(x,y+.28,z+.112,w-.08,.53,.017,style===1?paint:candle)
  box(x,y+.489,z+.135,w-.124,.168,.011,'#ffefb0')
  for(const q of ends){
    box(x+q*(a-.035),y,z+.186,.086,1.34,.178,wall)
    box(x+q*(a-.042),y,z+.284,.098,1.46,.1,bark)
    box(x,y+q*.636,z+.185,w,.072,.17,q===1?oak:salt)
    box(x,y+q*.69,z+.274,w+.19,.102,.21,bark)
    if(shutters){
      const mid=x+q*(a+.194)
      box(mid,y,z+.194,.323,1.396,.115,green,m.timber)
      for(const b of ends)box(mid,y+b*.43,z+.272,.342,.056,.043,mint)
      beam([mid-.119,y-.436,z+.277],[mid+.119,y+.436,z+.277],.051,bilge)
    }
  }
  if(style===1||style===3){
    for(const t of ends){
      const v=x+t*a
      k.tri([v,y+.592,z+.144],[v,y-.49,z+.153],[v-t*a*.83,y+.592,z+.161],style===1?salt:coral)
      k.tri([v,y-.57,z+.162],[v,y-.09,z+.162],[v-t*a*.38,y-.57,z+.183],style===1?linen:coral)
    }
  }else{
    box(x-.17*w,y-.427,z+.152,.19,.287,.074,oak)
    box(x-.17*w,y-.261,z+.154,.125,.104,.08,wood)
    box(x+.167*w,y-.502,z+.161,.18,.149,.097,tar)
  }
  box(x,y,z+.305,.059,1.29,.075,tar)
  box(x,y+.104,z+.3,w,.057,.072,tar)
  box(x,y-.61,z+.31,w+.16,.058,.227,brass)
  if(style===2)box(x,y-.267,z+.313,w,.048,.072,tar)
  else if(style!==1)for(const s of ends){
    beam([x,y+.585,z+.31],[x+s*(a-.033),y+.104,z+.31],.034,oak)
    beam([x,y-.48,z+.31],[x+s*(a-.033),y+.104,z+.31],.034,oak)
  }
  glow(x,y,z+.38,1.23,'#ff9730',.23)
}

function moonLight(k,x,y,z){
  const {post,box,glow}=k
  post(x,y+.416,z,.032,.399,bilge,.03,5)
  post(x,y+.215,z,.192,.128,green,.061,7)
  post(x,y+.145,z,.197,.069,bark,.211,7)
  post(x,y,z,.132,.247,'#ffb13e',.153,7)
  post(x,y-.167,z,.115,.104,brass,.171,7)
  box(x-.013,y,z+.139,.065,.173,.046,salt)
  post(x,y-.245,z,.025,.133,tar,.027,5)
  post(x,y-.318,z,.058,.074,wax,.041,5)
  glow(x,y,z+.159,1.11,'#ffab41',.7)
}

function windShade(k,m,x,y,z,width,tint){
  const {box,beam,quad}=k
  const W=width/2
  box(x,y,z,width+.12,.073,.075,wood)
  box(x,y-.43,z+.618,width+.18,.052,.064,bark)
  for(const s of ends){
    const u=x+s*(W-.05)
    beam([u,y-.87,z],[u,y-.41,z+.647],.055,brass)
    box(x+s*(W+.089),y-.43,z+.621,.081,.117,.103,wax)
  }
  const n=round(width/.45)
  for(let j=0;j<n;j++){
    const l=x-W+width*j/n,r=l+width/n
    const c=j===0||j===n-1?linen:tint
    const P=(u,s)=>[u,y-.43*s-.068*sin(s*PI),z+.597*s]
    for(let i=0;i<3;i++){
      const a=i/3,b=(i+1)/3
      quad(P(l,b),P(r,b),P(r,a),P(l,a),c,m.cloth,[0,.3+(1-b)*.7,1,.3+(1-a)*.7])
    }
    const f=z+.66,g=y-.429,d=.226+(j%2)*.088
    quad([l+.01,g-d,f+.043],[r-.01,g-d,f+.043],[r,g,f],[l,g,f],c,m.cloth,[0,0,1,.29],[.045,.045,0,0])
  }
}

function landingDoor(k,m,x,z,s){
  const {box,beam,post,glow}=k
  box(x,1.208,z+.042,1.55,2.416,.121,bark)
  box(x,1.04,z+.123,1.21,2.006,.067,bilge)
  for(let i=0;i<7;i++){
    const u=x+(i-3)*.157
    box(u,1.08,z+.179,.148,1.932,.08,i%3?s.boards:green)
    box(u-.054,1.08,z+.222,.016,1.792,.013,mint)
  }
  for(const t of ends){
    box(x+t*.663,1.12,z+.157,.109,2.24,.195,oak)
    box(x+t*.66,.204,z+.176,.138,.402,.204,brass)
    box(x+t*.66,.364,z+.178,.154,.051,.225,wax)
    box(x,1+t*.69,z+.247,1.156,.148,.069,bilge)
    box(x+.45*t,1+t*.69,z+.291,.077,.073,.035,wax)
  }
  beam([x-.543,.299,z+.217],[x+.527,1.671,z+.217],.132,bilge,.069)
  box(x-.374,.984,z+.27,.138,.271,.081,tar)
  box(x-.372,.987,z+.345,.096,.112,.103,wax)
  box(x,2.18,z+.111,1.21,.224,.054,candle)
  for(let j=-2;j<3;j++)box(x+j*.211,2.18,z+.179,.051,.248,.087,bark)
  box(x,2.355,z+.138,1.77,.138,.332,wood)
  for(let j=0;j<3;j++)box(x,.155-j*.061,z+.29+j*.245,1.874+j*.09,.16,.375,j?wood:brass,m.timber)
  for(const t of ends){
    const u=x+t*1.037
    post(u,1.382,z+.477,.082,2.73,bark,.085,6)
    post(u,.225,z+.477,.12,.446,green,.118,6)
    post(u,.461,z+.477,.133,.054,mint,.132,6)
    beam([u,1.8,z+.477],[u,2.52,z+.88],.091,bark)
  }
  box(x,2.54,z+.747,2.329,.106,.126,bark)
  glow(x,2.171,z+.28,.78,'#ffa442',.16)
}

// Four courses of differing slope over a barrel-vaulted attic. The last
// course sweeps back up at the eaves. Each end finishes in a carved prow.
function roof(k,m,a,b,rise,s,small=false){
  const {box,beam,quad,tri,sprite,post}=k
  const r=a+(small?.121:.38),reach=b+(small?.201:.407)
  const steps=[[0,1],[.39,.511],[.71,.167],[.88,.038],[1,.019]]
  const lift=small?.13:.255
  function pt(q,i,v){
    const [x,y]=steps[i]
    return [q*r*x,rise*y+lift*(.81+.19*x)*v**4,reach*v]
  }
  const bands=[-1,-.78,-.46,.46,.78,1]
  let lo=0
  for(let j=steps.length-1;j>0;j--){
    const hi=lo+hypot((steps[j][1]-steps[j-1][1])*rise,(steps[j][0]-steps[j-1][0])*r)/4
    for(const q of ends)for(let i=1;i<bands.length;i++){
      const v=bands[i-1],u=bands[i]
      const p0=pt(q,j,v),p1=pt(q,j,u)
      quad(p0,p1,pt(q,j-1,u),pt(q,j-1,v),s.roof,m.glaze,[v*reach/4.67,lo,u*reach/4.67,hi])
      if(j===steps.length-1){
        beam(p0,p1,small?.116:.193,tar)
        const lip=p=>[p[0]+q*.078,p[1]+.056,p[2]]
        beam(lip(p0),lip(p1),.049,brass)
      }
    }
    lo=hi
  }
  for(let i=1;i<bands.length;i++){
    const v=pt(1,0,bands[i-1]),u=pt(1,0,bands[i])
    beam(v,u,small?.138:.266,bilge)
    const cap=p=>[p[0],p[1]+(small?.077:.136),p[2]]
    beam(cap(v),cap(u),small?.051:.098,brass)
  }
  for(const sign of ends){
    const z=sign*b
    const center=[0,-.065,z]
    for(const q of ends){
      for(let j=1;j<steps.length;j++){
        const A=pt(q,j-1,sign),B=pt(q,j,sign)
        const tuck=P=>[P[0],P[1]-.131,z]
        tri(center,tuck(B),tuck(A),s.boards,m.timber,[.31,.54])
        beam(A,B,small?.113:.197,bark)
        const line=P=>[P[0],P[1]+.033,P[2]+sign*(small?.061:.107)]
        beam(line(A),line(B),small?.034:.063,wax)
      }
      const toe=pt(q,steps.length-1,sign)
      const spur=[toe[0]+q*(small?.044:.135),toe[1]+(small?.144:.303),toe[2]]
      beam(toe,spur,small?.086:.16,oak)
      box(...spur,.13,.126,.142,brass)
    }
    box(0,-.01,z,a*2,.096,.135,bark)
    box(0,rise*.455,z,.118,rise,.148,tar)
    if(small){
      sprite(0,rise*.42,z+sign*.082,.642,.56,m.crest)
    }else{
      const width=min(.94,a*.41)
      for(const q of ends){
        beam([q*a*.579,0,z+.092*sign],[q*.096,rise*.612,z+.092*sign],.096,bark)
        beam([0,rise+.18,sign*reach],[q*.297,rise+.68,sign*reach],.105,green)
        box(q*.287,rise+.671,sign*reach,.128,.12,.146,wax)
      }
      post(0,rise+.427,sign*reach,.084,.564,oak,.061,6)
      post(0,rise+.74,sign*reach,.122,.216,brass,.01,6)
      sprite(0,rise*.389,z+sign*.177,width*1.13,width,m.crest)
    }
  }
}

function chimney(k,m,h,x,y,z){
  const {box,post}=k
  box(x,y-1.47,z,.524,2.94,.562,'#d5aa85',m.chalk)
  for(const v of [0,.24,.7,1.36])box(x,y-v,z,.629,.117,.672,bark)
  for(const q of ends){
    post(x+.134*q,y+.194,z,.113,.343,oak,.115,7)
    post(x+.134*q,y+.361,z,.154,.084,brass,.156,7)
    post(x+.134*q,y+.406,z,.104,.024,midnight,.105,7)
  }
  h.chimneys.push([x,y+.453,z])
}

function sillGarden(k,m,x,y,z,width){
  const {box,sprite}=k
  const w=min(1.53,width+.14)
  box(x,y-.139,z,w,.213,.302,oak,m.timber)
  box(x,y-.069,z,w+.032,.066,.358,wood)
  for(const s of ends)box(x+s*w*.322,y-.133,z,.049,.247,.375,bilge)
  sprite(x,y-.179,z+.205,w+.082,.985,m.bloom,white,.019)
}

// Pilchards curing above the double doors, indigo and persimmon cloth
// drying above the dyer's bench. Hinge iron repeats the rooftop fork.
function dyer(k,m,x,y,z,wide){
  const {box,beam,quad}=k
  const tints=['#de4d27','#84416b','#3e577b','#ed822d']
  box(x,y,z,wide+.24,.093,.085,wood)
  for(const q of ends){
    beam([x+q*wide*.49,y-.426,z-.334],[x+q*wide*.49,y,z],.047,brass)
    box(x+q*wide*.49,y,z-.187,.063,.076,.491,bark)
  }
  for(let i=0;i<4;i++){
    const u=x-wide*.5+wide*(i+.07)/4
    const v=u+wide*.858/4,t=y-.789-.3*sin(i*3.93)
    quad([u,t,z+.084],[v,t,z+.084],[v,y,z+.041],[u,y,z+.041],tints[i],m.cloth,null,[.083,.083,0,0])
    box(u+.053,y,z+.048,.047,.113,.063,wax)
  }
}

function hangingCatch(k,m,x,y,z,width){
  const {sprite,box,beam}=k
  box(x,y,z,width+.13,.057,.074,oak)
  for(const s of ends)beam([x+s*.4*width,y-.217,z-.31],[x+s*.4*width,y,z],.045,bark)
  sprite(x,y-.441,z+.034,width,.914,m.string,white,.033)
}

function loftRail(k,m,x,y,z,w){
  const {box,beam}=k
  box(x,y,z,w,.118,.581,oak,m.timber)
  box(x,y+.643,z+.257,w+.049,.066,.078,brass)
  const n=round(w/.33)
  for(let j=0;j<=n;j++){
    const u=x+(.941*w)*(j/n-.5)
    box(u,y+.339,z+.251,.058,.652,.073,bilge)
  }
  for(const j of [-.41,0,.41]){
    const u=x+j*w
    beam([u,y-.368,z-.245],[u,y-.044,z+.26],.09,bark)
    box(u,y+.308,z+.251,.123,.793,.123,green)
    box(u,y+.72,z+.251,.142,.079,.134,wax)
  }
}

function waterDoor(k,m,wide,s){
  const {box,beam,sprite}=k
  box(0,1.151,.094,1.671,2.31,.147,tar)
  for(const q of ends){
    box(q*.367,1.092,.174,.705,2.117,.086,s.boards,m.timber)
    beam([q*.672,.221,.241],[q*.084,1.9,.241],.088,bilge,.058)
    box(q*.081,.933,.292,.08,.221,.065,brass)
    for(const v of [.261,1.949])box(q*.627,v,.246,.351,.077,.065,bark)
  }
  box(0,.073,.233,1.792,.121,.294,wood)
  box(0,2.362,.162,1.813,.121,.339,oak)
  const rack=wide-.888
  box(-.87-rack*.5,2.264,.146,rack*.85,.075,.082,wood)
  sprite(-.87-rack*.5,1.425,.159,rack*.851,1.726,m.rig,white,.009)
  const u=.87+rack*.49
  box(u,1.684,.036,rack*.672,1.063,.11,bilge,m.timber)
  for(const q of ends)box(u+q*rack*.18,1.697,.116,.076,1.051,.073,brass)
  box(u,1.126,.111,rack*.728,.103,.25,oak)
}

function signal(k,m,rise,tint){
  const {post,quad}=k
  post(0,rise+.636,0,.054,1.412,oak,.035,6)
  post(0,rise+1.382,0,.091,.197,wax,.01,6)
  // Two ribbons run downwind from the fixed top of a signal mast.
  for(const [length,drop,c] of [[1.4,0,tint],[.858,.283,linen]]){
    const p=(u,d)=>[u*length,rise+1.318-.164*sin(3.5*u)-drop-d*(1-.713*u),.116*sin(8*u)]
    for(let j=0;j<7;j++){
      const u=j/7,v=(j+1)/7
      quad(p(u,.194),p(v,.194),p(v,0),p(u,0),c,m.cloth,[u,0,v,1],[.11*u,.11*v,.11*v,.11*u])
    }
  }
}

function house(k,m,h,updates){
  const {box,frame,beam,sprite}=k
  const {w,d,style}=h,s=schemes[style],a=w/2,b=d/2
  const front=b-.91,back=-b+.38,x=(style===3?.146:style===1?-.137:0)*w
  const wide=a-.23,top=s.eave,tall=style===2
  const high=h.base>2,dye=style===3&&!high,catchHouse=style===1&&w>6.5
  landing(k,h,m,updates)
  // No underside on the shell. The landing is also the exposed floor.
  const zMid=(front+back)/2
  const wall=(half,z)=>{
    k.quad([-half,0,z],[half,0,z],[half,top,z],[-half,top,z],s.wall,m.chalk,
      [half*72/m.chalk.image.width,top*36/m.chalk.image.height])
  }
  for(const q of ends){
    frame(0,0,zMid,q<0?PI:0,1,()=>wall(wide,(front-back)/2))
    frame(0,0,zMid,q*PI/2,1,()=>wall((front-back)/2,wide))
  }
  box(0,top-.021,zMid,wide*2,.046,front-back,bark,m.timber)
  for(const z of [front,back])for(const sign of ends){
    const t=z===front?1:-1
    const u=wide*sign
    box(u,top/2,z,.183,top,.208,tar)
    box(u,top/2,z+.12*t,.061,top,.052,brass)
    beam([u,top-.95,z+.12*t],[u-sign*.79,top-.099,z+.12*t],.126,oak)
  }
  for(const y of [.42,top-.154,...(tall?[2.68]:[])]){
    box(0,y,(front+back)/2,w-.236,.236,front-back+.193,bark,m.timber)
    box(0,y+.12,(front+back)/2,w-.19,.052,front-back+.227,brass)
  }
  landingDoor(k,m,x,front,s)
  if(!high)frame(0,0,back,PI,1,()=>waterDoor(k,m,wide,s))
  for(const q of ends){
    const room=wide-q*x-1.16
    const u=x+q*(1.078+room*.5)
    const breadth=min(1.37,room-.26)
    if(room>.93){
      if(dye)dyer(k,m,u,2.863,front+.391,room-.19)
      if(dye||catchHouse&&q>0){
        box(u,1.153,front+.068,room*.83,1.173,.138,bilge,m.timber)
        box(u,.714,front+.323,room*.87,.183,.542,oak,m.timber)
        for(let i=0;i<5;i++){
          const t=u+(i-2)*room*.143,clay=catchHouse?wood:i%2?green:wood
          k.post(t,.945,front+.41,.141,.304,clay,.14,7)
          k.post(t,1.093,front+.41,.151,.049,brass,.157,7)
          k.post(t,1.127,front+.41,.132,.027,catchHouse?[linen,rope,paint,linen,rope][i]:[coral,mint,paint,'#ac4d82',wax][i],.133,7)
        }
        if(catchHouse)hangingCatch(k,m,u,2.392,front+.542,room*.69)
      }else{
        shutteredWindow(k,m,u,1.435,front,breadth,s.wall,room>1.82,style)
        if(q<0||high||style===1)sillGarden(k,m,u,.798,front+.479,breadth)
      }
    }
    if(tall){
      shutteredWindow(k,m,q*wide*.56,3.74,front,1.15,s.wall,true,1)
      sillGarden(k,m,q*wide*.56,3.16,front+.582,1.21)
    }
    frame(q*wide,0,(front+back)/2,q*PI/2,1,()=>{
      if(q>0&&style===1||q<0&&style===3){
        const w=min(2.51,front-back-.21)
        box(0,2.422,.163,w,.097,.084,wood)
        box(0,1.523,.098,w-.143,1.629,.157,s.boards,m.timber)
        sprite(0,1.513,.208,w,1.849,m.rig,white,.019)
      }else{
        shutteredWindow(k,m,0,1.404,0,min(1.2,(front-back)*.34),s.wall,true,2)
      }
      if(tall)shutteredWindow(k,m,0,3.741,0,1.28,s.wall,true,1)
    })
  }
  if(tall){
    loftRail(k,m,0,2.839,front+.46,w-.67)
    dyer(k,m,0,4.421,front+.195,1.14)
  }
  windShade(k,m,x,tall?2.734:2.98,front+.212,2.377,high?green:s.flag)
  moonLight(k,x-.881,1.947,front+.756)
  if(tall||dye)moonLight(k,x+.881,1.947,front+.756)
  const across=style===1||style===2
  const rise=(across?b:wide)*s.pitch
  if(across){
    frame(0,top,(front+back)/2,PI/2,1,()=>roof(k,m,(front-back)/2+.42,wide,rise,s))
    const width=style===1?1.25:1.09
    frame(x,top-.063,front+.014,0,1,()=>roof(k,m,width,.8,1.37,s,true))
  }else{
    frame(0,top,(front+back)/2,0,1,()=>roof(k,m,wide,(front-back)/2+.375,rise,s))
  }
  if(high&&style===0||tall)frame(0,top,(front+back)/2,0,1,()=>signal(k,m,rise,s.flag))
  if(h.seed%3!==0)chimney(k,m,h,(across?.6:-.49)*wide,top+rise+.17,-b*.43)
}

export function buildHouses(k,terrain,pass){
  const maps=makeMaps(k),updates=[]
  const houses=terrain.houses.map(item=>{
    const s=schemes[item.style]
    const h={...item,y:item.base,h:s.eave+item.w*.5*s.pitch,chimneys:[]}
    k.building(h,()=>k.frame(h.x,h.y,h.z,0,1,()=>house(k,maps,h,updates)))
    return h
  })
  function update(t,view={}){
    for(const f of updates)f(t,view)
  }
  update.houses=houses
  return update
}
