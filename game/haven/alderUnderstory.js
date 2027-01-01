// The forest floor is darkest in the wet gullies. On either side of the
// trail the charcoal burners leave banked willow branches over the roots.
const {cos,sin,PI,hypot,abs,floor,min,max,round}=Math
const TAU=2*PI
function paint(kit) {
  const {rr,pick,random}=kit
  return kit.texture('Alder fronds and water mint',512,256,c=>{
    random(501)
    function dot(x,y,col,w=1,h=1) {c.fillStyle=col;c.fillRect(round(x),round(y),w,h)}
    const deep=['#102d3b','#16333b','#145048','#3a794a','#719844','#b9bc55','#e7e282']
    const tea=['#122946','#1e464b','#206250','#448a5f','#98b357','#cfc956','#ffdf72']
    const light=['#43393a','#734330','#a75545','#ce7144','#cf743f','#edac56','#ffe68d']
    for(let j=0;j<8;j++) {
      const x=j%4*128+64,y=62+(j>>2)*64
      const col=j===6?light:j%2?tea:deep
      for(let i=0;i<300;i++) {
        const a=rr(-54,54)
        const h=rr(3,25)*(1.-a*a/3500),b=rr(-1,1)*6
        for(let q=0;q<h;q++){
          const u=x+a+b*q*q/(h*h)
          const tint=max(0,min(6,floor(1.6+q/h*4+rr(-1.6,.72))))
          dot(u,y-q,col[tint],q>h*.8?1:2)
        }
      }
      for(let i=0;i<29;i++) {
        const a=rr(-48,48),h=rr(16,46)*(1-a*a/3800)
        const bend=rr(-6,6)
        for(let q=0;q<h;q++) {
          const u=x+a+bend*q*q/(h*h)
          dot(u,y-q,col[floor(1+q*4/h)])
          if(q<h*.85 && q>9 && q%5===0) {
            const d=q%10===0?-1:1
            for(let b=0;b<6;b++)dot(u+b*d,y-q-b*.75,col[b>3?4:3],1,3)
          }
          if(q>=h-1) {
            const hue=j>4?'#ffce6e':j%2?'#fffbd1':'#c4eae0'
            dot(u-2,y-q-1,'#656079',6,4)
            dot(u-1,y-q-4,hue,4,6)
            dot(u-3,y-q-2,hue,8,3)
            dot(u-1,y-q-2,'#ffb744',3,3)
          }
        }
      }
    }
    // Rosettes with the long midvein and small opposing leaflets of
    // black-stemmed ferns. The folded centre stays cooler than the tips.
    for(let i=0;i<4;i++) {
      const x=64+i*128,y=251,col=i%2?deep:tea
      for(let a=0;a<27;a++) {
        const dx=rr(-57,57)
        const h=rr(25,85)*(.98-abs(dx)/110),phase=rr(-.16,.16)
        const seg=max(20,floor(hypot(h,dx)))
        for(let j=0;j<seg;j++) {
          const q=j/seg
          const u=x+dx*q,v=y-h*q*(1.67-.69*q)+phase*q*q*55
          const tilt=dx/seg
          const tint=min(6,1+floor(q*3.74)+floor(a*.071))
          if(j%4===0)for(const s of [-1,1]){
            const len=3+5*sin(PI*q)
            for(let b=0;b<len;b++){
              const hue=min(6,tint+(s<0?1:0))
              dot(u+b*tilt*.74+s*b*.79,v-b*.81+s*b*tilt*.81,col[hue],2,2)
            }
          }
          dot(u,v,col[tint-1])
        }
      }
    }
  })
}
function roadDistance(routes) {
  const lines=[]
  for(const path of routes) for(let i=1;i<path.length;i++) {
    const [a,b]=path[i-1],[u,v]=path[i],dx=u-a,dz=v-b
    lines.push({a,b,dx,dz,n:1/(dx*dx+dz*dz)})
  }
  return (x,z)=>{
    let d=1e4
    for(let i=0;i<lines.length;i++) {
      const {a,b,dx,dz,n}=lines[i]
      const p=min(1,max(0,((x-a)*dx+(z-b)*dz)*n))
      d=min(d,(x-a-p*dx)**2+(z-b-p*dz)**2)
    }
    return Math.sqrt(d)
  }
}
function hedge(k,t,map) {
  const {rr,pick,quad,random}=k
  random(345410)
  const along=roadDistance(t.routes)
  const tints=['#bfd4b4','#94b6a3','#e3dc95','#efcca3','#f4d786','#cddea3']
  for(let i=0;i<12900;i++) {
    let x,z
    if(i<7200) {
      x=rr(-41,41);z=rr(-33,35)
    } else if (i<9900) {
      const tree=pick(t.trees),angle=rr(0,TAU),r=rr(.38,3.2)
      x=tree.x+sin(angle)*r;z=tree.z+cos(angle)*r
    } else {
      z=rr(-33,35)
      x=t.stream(z)+(i%2?1:-1)*(t.width(z)+rr(.32,1.42))
    }
    if (x< -19&&z< -10.5 || (x< -13&&x> -28&&z>2&&z<11&&rr(0,1)<.97)) continue
    if(t.crossings.some(b=>abs(z-b.z)<b.half+.21&&abs(x-t.stream(z))<5.1)) continue
    const shore=abs(x-t.stream(z))-t.width(z)
    const near=along(x,z)
    if (shore<.19 || near<.75) continue
    const y=t.profile(x,z),a=rr(-.72,.72),brush=near>1.67&&rr(0,1)>.72
    const f=shore<1.9
    const size=rr(.48,1)*(near<1.3?.82:1)*(brush?1.03:1)
    const w=(brush?.6:.72)*size,h=(brush?1.15:1.01)*size
    const dx=w*cos(a),dz=w*sin(a)
    const upper=brush?0:rr(0,1)>.54?.5:.75
    const left=floor(rr(0,4))*.25
    const uv=[left+.002,upper+.004,left+.248,upper+(brush?.496:.246)]
    const y1=min(y+.18,t.profile(x-dx,z-dz))-.066
    const y2=min(y+.18,t.profile(x+dx,z+dz))-.066
    const tint=f?pick(['#e5fff0','#d2e4df','#d2f5bd']):pick(tints)
    const lean=h*.46
    quad([x-dx,y1,z-dz],[x+dx,y2,z+dz],[x+dx,y2+h,z+dz-lean],[x-dx,y1+h,z-dz-lean],tint,map,uv,.047)
  }
}

function spurs(k,t,plants) {
  const {texture,quad,tri,rr,pick}=k
  const limestone=texture('Alder chalk · marl',192,168,(c,w,h)=>{
    c.fillStyle='#766572'
    c.fillRect(0,0,w,h)
    for(let j=0;j<12;j++) {
      const y=j*14
      c.fillStyle=pick(['#655566','#726068','#887669','#605769','#746472','#7c7772'])
      c.fillRect(0,y,w,14)
      c.fillStyle='#c9af9d77';c.fillRect(0,y,w,1)
      c.fillStyle='#231d3344';c.fillRect(0,y+13,w,1)
    }
    for(let j=0;j<5000;j++) {
      c.fillStyle=pick(['#33354124','#a5995d32','#41404e3b','#ffd89b24','#26213916'])
      c.fillRect(rr(0,w),rr(0,h),rr(2,20),rr(1,5))
    }
  })
  const greens=['#466c51','#446957','#58794a','#4a6547','#3e7658']
  const moss=texture('Gorse and catkins',128,96,(c,w,h)=>{
    c.fillStyle='#455e42';c.fillRect(0,0,w,h)
    for(let j=0;j<3000;j++) {
      c.fillStyle=pick(['#334c50','#736939','#61914a','#286857','#99ae51','#4e8561','#537952'])
      c.fillRect(rr(0,w),rr(0,h),rr(1,5),rr(1,4))
    }
  })
  const rock=(x,z,r,h)=>{
    const y=t.profile(x,z)-max(1,r*.6)-1
    h+=.93
    const taper=rr(.64,.96)
    const slope=rr(.045,.2)
    const a=rr(0,TAU)
    const pt=(i,u,d)=>[x+r*sin(a+i*TAU/7)*u,y+h*d+r*slope*cos(a+i*TAU/7),z+r*cos(a+i*TAU/7)*u]
    const hue=pick(greens)
    for(let j=0;j<7;j++){
      if(z< -34) {
        const deep=i=>{
          const [u,v,w]=pt(i,1,0)
          return [u,v-26,w]
        }
        quad(deep(j),deep(j+1),pt(j+1,1,0),pt(j,1,0),'#687887',limestone,[r*.25,4])
      }
      quad(pt(j,1,0),pt(j+1,1,0),pt(j+1,taper,.89),pt(j,taper,.89),pick(['#89a1b5','#9198a8','#8d8396']),limestone,[r*.25,h*.21])
      quad(pt(j,taper,.89),pt(j+1,taper,.89),pt(j+1,taper*.83,.99),pt(j,taper*.83,.99),'#cbcee2',moss)
      tri(pt(j,taper*.83,.99),pt(j+1,taper*.83,.99),[x,y+h,z],'#eef1d2',moss)
      if(r>1.5) {
        const [u,v,w]=pt(j,taper*.985,.925)
        const s=rr(.65,1.3),m=floor(rr(0,4))*.25,l=rr(1.2,3)
        const uv=[m+.003,.002,m+.247,.494]
        const dx=sin(a+j*TAU/7),dz=cos(a+j*TAU/7)
        quad([u-dz*s,v,w+dx*s],[u+dz*s,v,w-dx*s],[u+dz*s,v+s*1.48,w-dx*s],[u-dz*s,v+s*1.48,w+dx*s],'#c0dad4',plants,uv,.022)
        quad([u-dz*s,v,w+dx*s],[u+dz*s,v,w-dx*s],[u+dz*s+dx*.47,v-l,w-dx*s+dz*.47],[u-dz*s+dx*.47,v-l,w+dx*s+dz*.47],hue,plants,uv,.026)
      }
    }
  }
  k.random(7173)
  // Narrow bands of chalk outcrop outside the travelled boundary hide
  // the terrain seam even from a very wide viewport.
  for(const dir of [-1,1]) {
    for(let i=-36;i<38;i+=1.78) {
      const x=dir*(38.27+rr(0,1.6)),r=rr(2.65,3.56)
      const low=dir===1&&i< -24
      rock(x,i,r,low?rr(3,6):rr(4,9.5))
      rock(x+dir*rr(4,7),i,rr(4,6),low?rr(5,9):rr(10,18))
    }
  }
  for(let x=-40;x<40;x+=1.6) {
    if (x<11||x>29) {
      const far=x>4
      rock(x,-36,rr(2.8,4.1),far?rr(.8,2.4):rr(4.5,7.5))
      rock(x,-40,rr(3.5,5.1),far?rr(1.1,2.8):rr(7,14.1))
    }
  }
  for(let x=-37;x<-18;x+=1.9) {
    rock(x,rr(-26,-22),rr(3.1,4.3),rr(8.1,13.5))
    rock(x,rr(-30,-27),rr(4.1,6.3),rr(14,19))
  }
  for(const side of [-1,1]){
    for(let i=-28;i<=20;i+=2.8) {
      if(t.crossings.some(b=>abs(i-b.z)<b.half+1.8)) continue
      const x=t.stream(i)+side*(t.width(i)-.71)
      rock(x,i,rr(.38,.96),rr(.86,1.65))
    }
  }
}
// On the old road the path runs out at a shelf of black reeds. Leave the
// votive lights sheltered by an upturned skiff. The paper birds are folded
// from the same stock as the slip on the gong in the Singing Seam.
function shrine(kit,t) {
  const {frame,beam,post,box,glow,quad,tri,rr,pick}=kit
  const charcoal='#211e34',plum='#512e39',clay='#803a34',lime='#c9b193',
    tea='#417b75',fired='#b96739',brass='#e69b41',honey='#ffde7d',salt='#fff2bf'
  kit.random(6102)
  function reed(x,y,z,h,s) {
    beam([x,y,z],[x+s,y+h,z],.029,charcoal)
    beam([x+s,y+h,z],[x+s*1.2,y+h+.24,z],.086,charcoal)
    beam([x+s*1.2,y+h+.24,z],[x+s*1.29,y+h+.30,z],.032,honey)
    for (const dir of [-1,1]) {
      const u=h*dir
      tri([x,y,z+.034],[x+u*.175,y+.53,z],[x+u*.28,y+h*.86,z-.16],tea)
      tri([x+u*.175,y+.53,z],[x+u*.28,y+h*.86,z-.16],[x+u*.3,y+h*.64,z-.02],charcoal)
    }
  }
  function bird(x,y,z,angle,size) {
    frame(x,y,z,angle,size,()=>{
      const a=[-.4,.08,0],b=[.36,.02,0],n=[-.52,.56,0]
      tri(a,b,n,'#70aec3')
      tri(n,[-.69,.49,0],[-.46,.4,.04],salt)
      tri(a,b,[.7,.41,0],'#3996c3')
      for (const d of [-1,1]) {
        const u=[.11,.32,.19*d],tip=[.25,.55,.67*d]
        tri(a,b,u,'#addede')
        tri(a,u,tip,'#d0e7df')
        tri(u,b,tip,'#5cb8e8')
      }
    })
  }
  function lantern(u,v,w,scale=1) {
    frame(u,v,w,0,scale,()=>{
      for (const [h,r,H,col,a] of [[.09,.26,.16,plum,.28],[.18,.25,.08,brass,.25],
        [.44,.19,.46,honey,.24],[.66,.24,.12,brass,.33],[.79,.34,.18,tea,.096],
        [.94,.075,.14,brass,.018]]) post(0,h,0,r,H,col,a,8)
      for(const d of [-1,1])beam([d*.135,.18,.14],[d*.17,.63,.17],.028,plum)
      glow(0,.45,.2,1.93,'#ffb251',.74)
    })
  }
  const x=-11,z=-20.3,y=t.profile(x,z)
  frame(x,y,z,0,1,()=>{
    box(0,-.19,0,2.46,.85,1.46,'#493b42')
    box(0,.22,0,2.62,.18,1.54,lime)
    box(0,.37,0,2.32,.2,1.45,plum)
    box(0,.46,0,2.44,.087,1.47,fired)
    for(let i=-5;i<=5;i++){
      const a=i*.18,top=1.31-.38*a*a
      box(a,.46+top*.5,-.54,.174,top,.1,i%2===0?clay:plum)
    }
    for(const s of [-1,1]){
      post(s*1.05,1.08,0,.125,1.32,clay,.11,7)
      for (const h of [.62,1.37,1.58])post(s*1.05,h,0,.14,.067,brass,.137,7)
      lantern(s*.92,.49,.43,.62)
      for(let i=0;i<6;i++)reed(s*.68,.47,rr(-.52,-.18),rr(.48,.93),rr(-.17,.2))
      for(let i=0;i<5;i++){
        const a=i*.3,b=a+.3
        const pt=(r,z)=>[s*r,1.64+.54*(1-r/1.5)**2,z]
        quad(pt(a,.69),pt(b,.69),pt(b,-.81),pt(a,-.81),i%2===0?'#316768':tea)
        beam(pt(a,.68),pt(b,.68),.103,honey)
        beam(pt(a,.03),pt(b,.03),.081,plum)
      }
    }
    beam([0,2.16,.79],[0,2.16,-.79],.145,brass)
    post(0,.55,.42,.22,.21,tea,.31,10)
    post(0,.655,.42,.324,.031,lime,.31,10)
    post(0,.675,.42,.261,.017,charcoal,.26,10)
    bird(-.17,.65,-.02,.61,1.03)
    bird(.46,.51,.14,-.28,.47)
  })
  // Threshold of the road back to Wick End.
  for(const dir of [-1,1]) {
    const x=-8+dir*2.05,z=29.56,y=t.profile(x,z)
    post(x,y+.04,z,.47,1.21,plum,.39,7)
    post(x,y+.66,z,.47,.21,lime,.47,7)
    post(x,y+.89,z,.29,.34,tea,.24,7)
    lantern(x,y+1,z,1.42)
    for(let i=0;i<6;i++)reed(x+rr(-.41,.47),y,z-.17,rr(.62,1.39),rr(.21,.56)*dir)
    for(let i=0;i<4;i++){
      const u=x+dir*rr(-.6,.69),v=z+rr(-.27,.61)
      post(u,t.profile(u,v),v,.22,.24,pick([plum,clay,fired]),.16,7)
    }
  }
}
export function buildUnderstory(k,t) {
  const plants=paint(k)
  hedge(k,t,plants)
  spurs(k,t,plants)
  shrine(k,t)
}
