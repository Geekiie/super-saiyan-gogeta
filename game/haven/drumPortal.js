// The receiving end of the two-shore lock. A covered aperture divides
// into opposed shutters. The long chain need only move one link per tooth.
const {sin,cos,max,min,abs,round,floor,hypot,atan2,sqrt,PI}=Math
const cx=.6,cy=2.68,cz=-9.4,tau=PI*2,sides=[-1,1]
const ink='#152337',bronze='#8e4d3c',iron='#293048',jade='#2b6869',copper='#ce7b37',ochre='#ecac56',
  gold='#ffd282',shine='#fff2ae',mint='#94f4ce',light='#fff6ca',chalk='#6c8992'
function enamel(k,name,w,h,colors,draw){
  const palette=colors.split(' ').map(c=>'#'+c)
  return k.texture('Lock • '+name,w,h,g=>{
    function block(x,y,width,height,c){g.fillStyle=palette[c];g.fillRect(round(x),round(y),round(width),round(height))}
    function line(x,y,a,b,c){
      const n=max(1,round(max(abs(a-x),abs(b-y))))
      for(let i=0;i<=n;i++)block(x+(a-x)*i/n,y+(b-y)*i/n,1,1,c)
    }
    draw(block,line)
  })
}
function opening(k,T,world,u,keep){
  // Near and far swathes are drawn on one real pixel grid. A separately
  // hinged wheel turns across the reflection in the opening below it.
  const W=288,H=288
  const map=enamel(k,'Gatesend',W,H,
    '5a6083 a28196 dd8b84 fbb172 ffd876 fff6bc ffffe9 ac685e 855061 5e354b 643744 923f33 bc5641 d59240 ecaf36 523633 314347 687441 9a9940 bccb72 eedd9b 193949 296264 4a907e',
    (rect,line)=>{
      const {rr,pick}=k
      const dot=(x,y,c)=>rect(x,y,1,1,c)
      for(let i=0;i<154;i++){
        const c=i<45?0:i<59?1:i<83?2:i<101?3:i<120?4:5
        rect(0,i,W,1,c)
        if(i%9===0&&i>69)for(let j=0;j<15;j++)rect(rr(0,W),i+rr(-2,2),rr(2,24),1,c-1)
      }
      for(let i=0;i<43;i++){
        const x=rr(-30,W),y=rr(53,119),b=rr(8,49)
        rect(x,y,b,1,4)
        rect(x+4,y-2,b*.5,2,3)
        rect(x-2,y+1,b+7,1,5)
      }
      for(let i=-21;i<=21;i++){
        const r=round(sqrt(448-i*i))
        rect(113-r,122+i,2*r,1,6)
      }
      for(let i=0;i<W;i++){
        const y=round(140+5*sin(i*.053)+5*cos(i*.079+1.9)+1.5*cos(i*.17))
        rect(i,y,1,35,2)
        rect(i,149+6*sin(i*.041)+2*sin(i*.127),1,26,7)
        rect(i,157+4*cos(i*.053),1,28,17)
      }
      for(let j=0;j<120;j++){
        const x=rr(0,W),y=rr(148,164),r=rr(2,6)
        rect(x,y-r,r*1.6,r*2.4,7)
        dot(x+1,y-r-1,8)
      }
      // Barley fields lead down the bank to the water.
      for(let i=0;i<W;i++){
        const edge=169+7*sin(i*.021+.5)
        rect(i,edge,1,H-160,14)
        rect(i,edge-2,1,3,4)
        rect(i,edge+7,1,2,13)
        rect(i,edge+10,1,3,18)
        rect(i,edge+21,1,2,15)
        rect(i,edge+24,1,11,17)
      }
      for(let j=0;j<1200;j++)rect(rr(0,W),rr(173,210),rr(1,4),1,pick([4,17,18,5,13]))
      for(let j=0;j<19;j++){
        const x=rr(35,243),y=rr(146,167)
        if(abs(x-115)<26||abs(x-179)<42)continue
        const r=rr(4,7)
        rect(x-1,y,2,14,9)
        for(let v=0;v<26;v++){
          const d=r*(.71+.29*sin(v*.51))*sin(v*PI/26)
          rect(x-d,y-17+v,d*2,1,16);rect(x-.98*d,y-17+v,d*.65,1,17)
        }
      }
      // Mill resting on the chalk sill. The windows are lit on arrival.
      rect(155,123,44,75,7)
      rect(156,127,22,66,20)
      rect(179,126,21,66,8)
      rect(181,129,17,61,13)
      rect(153,121,11,74,10)
      rect(154,121,6,72,7)
      for(let y=0;y<28;y++){
        const r=round(.74*y)
        rect(170-r,102+y,r*2+5,1,10)
        rect(171-r,103+y,r+1,1,12)
        rect(170-r,102+y,2,1,4)
        if(y%6===0)rect(171-r,103+y,r,1,11)
      }
      rect(178,101,18,18,9)
      rect(181,99,12,20,7)
      rect(184,94,5,7,10)
      rect(169,106,27,9,12)
      for(const y of [132,154,179]){
        rect(151,y,49,3,9)
        rect(156,y+1,23,1,13)
        for(const x of [164,182,191]){
          rect(x,y+5,5,10,9)
          rect(x+1,y+6,3,7,x===182?4:5)
          rect(x,y+9,5,1,9)
        }
      }
      for(const x of [160,176,197])rect(x,129,3,64,10)
      rect(117,175,31,5,12)
      for(let i=0;i<33;i++)rect(116+i,180,1,25,pick([21,22,23,5,20]))
      for(let i=0;i<65;i++){
        const y=200+i
        let w=min(W,47+i*2+4*sin(i*.45))
        rect(141-w,y,w*2,1,i<6?23:i<9?21:22)
        for(let j=0;j<6;j++)rect(rr(141-w,141+w),y,rr(2,12),1,pick([21,22,23,20,5]))
        rect(112+rr(-9,2),y,rr(4,17),1,pick([5,4,20]))
      }
      for(let i=0;i<37;i++){
        const x=rr(30,225),y=rr(70,128)
        if(i%6!==0)continue
        line(x-2,y,x,y+2,8);line(x,y+2,x+3,y,8)
      }
      // The miller waits on the far bank. A length of line rests in
      // her left hand, the other end already out over the stream.
      const skirt=[
        '    oooo        ',
        '   orrrroo      ',
        '  ogggggGro     ',
        '  oGogooorrro   ',
        '  oggoorrrooto  ',
        '   ggooorro  oo ',
        '    ogtooo      ',
        '   owwwwto      ',
        '  otowgttto     ',
        ' otobwbstto     ',
        'ggobbbbbggo     ',
        '   oggggbo      ',
        '   owwgtbo      ',
        '   owggtbbo     ',
        '  owgggtbbo     ',
        '  obtttsbbbo    ',
        ' obbbsbsbbbo    ',
        ' oosssbsbbbbo   ',
        '  ogggggggggo   ',
        '   oo  ooo      ',
        '  ooo   ooo     '
      ]
      const thread={o:21,r:11,g:4,G:5,w:6,t:13,b:22,s:23}
      for(let i=0;i<5;i++)rect(199+i,197+i,28-i*2,1,i===0?20:i===4?9:17)
      for(let j=0;j<skirt.length;j++)for(let i=0;i<skirt[j].length;i++){
        const c=thread[skirt[j][i]]
        if(c!==undefined)dot(i+204,j+176,c)
      }
      for(let i=0;i<18;i++){
        const x=204-i,y=186+round(.061*i*i)
        line(x,y,x-1,186+round(.061*(i+1)**2),15)
        dot(x,y-1,5)
      }
      for(let a=0;a<2*PI;a+=.04){
        const x=214+6*cos(a),y=193+7*sin(a)
        dot(x,y,15);dot(x,y-1,4)
      }
    })
  const view=keep(new T.MeshBasicMaterial({map,fog:false}))
  const vista=new T.Mesh(keep(new T.PlaneGeometry(9.8,9.8)),view)
  vista.position.set(cx,cy,cz-2.24)
  vista.name='A mill on the second shore'
  world.add(vista)
  const mill=k.island('Gatesend wheel',()=>{
    for(let i=0;i<24;i++){
      const a=tau*i/24,b=tau*(i+1)/24
      const point=(angle,r,z)=>[cos(angle)*r,sin(angle)*r,z]
      k.beam(point(a,.72,0),point(b,.72,0),.11,bronze,.17)
      k.beam(point(a,.75,.097),point(b,.75,.097),.035,gold)
      k.beam(point(a,.67,0),point(a,.89,0),.095,iron,.16)
      if(i%3===0)k.beam([0,0,0],point(a,.74,0),.086,ink,.06)
    }
    k.box(0,0,.115,.26,.26,.15,bronze)
    k.box(0,0,.225,.13,.13,.09,shine)
  })
  mill.position.set(cx+.59,cy-1.08,cz-1.86)
  return t=>{
    vista.visible=mill.visible=u.answer.value>.0001
    mill.rotation.z=-t*.46
  }
}
function tile(k){
  const w=256
  return enamel(k,'Twin keys',w,w,
    '121e31 21283a 302a3a 562937 a35231 d98537 f2bf5d fbe6a0 103849 1a535a 186968 39857b 4aa58d 86cc98 bceab5 fff8cf',
    (rect,line)=>{
      for(let i=-128;i<128;i++)for(let j=-128;j<128;j++){
        const r=hypot(i,j)
        if(r>127)continue
        const a=atan2(i,-j),p=a*24/PI,q=abs(p-round(p))
        const light=sin(a+3.35)+.26*sin(r*.23-a*3)
        const g=light<-.3?4:light<.6?5:6
        let c=0
        if(r>123)c=g
        else if(r>118)c=r>121?2:1
        else if(r>103)c=abs(r-110)+q*12<5?g:abs(r-110)+q*12<6?3:9
        else if(r>98)c=r>101?6:4
        else if(r>92)c=r>96?1:g
        else if(r>45){
          const wave=r+sin(a*9)*5
          const tri=abs(cos(a*6))
          c=q*r<7?0:wave>80?10:wave>66?9:8
          if(tri>.95&&q>.1)c=11
          if(r<84-q*36&&q<.36)c=12
          if(r<71-q*44&&q<.19)c=13
          if(r>81&&r<84)c=g
          if(r<60)c=11
          if(r<57)c=1
          if(r<54)c=g
          if(r<49)c=3
        }else if(r>42)c=7
        else if(r>24)c=cos(14*a)>0&&r<26+abs(sin(7*a))*14?g:8
        else if(r>20)c=3
        else if(r>17)c=6
        else if(r>13)c=7
        else if(r>10)c=4
        else c=15
        rect(i+128,j+128,1,1,c)
      }
      for(const side of sides){
        const x=128+side*7
        line(x,19,x,237,2)
        line(x-side*2,20,x-side*2,236,7)
      }
      line(127,0,127,255,0)
      line(128,0,128,255,0)
    })
}
function ring(k,x,y,z,r,w,d,front,side,m,n=60){
  for(let i=0;i<n;i++){
    const pt=(j,t,q)=>[x+t*cos(j*tau/n),y+t*sin(j*tau/n),z+q]
    const a=pt(i,r,0),b=pt(i,r+w,0),c=pt(i+1,r+w,0),e=pt(i+1,r,0)
    k.quad(a,b,c,e,front,m,[w*.5,r*PI/n])
    k.quad(e,pt(i+1,r,-d),pt(i,r,-d),a,side)
    k.quad(b,pt(i,r+w,-d),pt(i+1,r+w,-d),c,side)
    if(d>.2)k.quad(pt(i,r,-d),pt(i+1,r,-d),pt(i+1,r+w,-d),pt(i,r+w,-d),side)
  }
}
function rim(k,m){
  const {alloy}=m
  ring(k,0,0,0,3.49,.61,.69,iron,jade,alloy)
  ring(k,0,0,.04,3.49,.073,.15,gold,bronze)
  ring(k,0,0,.09,3.62,.06,.24,bronze,ink)
  ring(k,0,0,.05,3.94,.13,.19,ochre,bronze,alloy)
  for(let i=0;i<36;i++){
    const a=tau*i/36,p=(r,s,z)=>[r*cos(a)-s*sin(a),r*sin(a)+s*cos(a),z]
    const tail=i%3===0
    const spike=tail?4.64:4.19
    const span=tail?.34:.21
    k.quad(p(4,-span,-.12),p(spike,-.1,-.12),p(spike,.1,-.12),p(4,span,-.12),copper,alloy)
    k.beam(p(4.02,-span,.05),p(spike,0,.05),.085,ochre,.17)
    k.beam(p(4.02,span,.05),p(spike,0,.05),.085,bronze,.17)
    k.beam(p(3.57,0,.042),p(3.82,-.16,.043),.032,gold)
    k.beam(p(3.57,0,.042),p(3.82,.16,.043),.032,gold)
    k.beam(p(3.82,.16,.043),p(4,0,.043),.037,copper)
    k.beam(p(3.82,-.16,.043),p(4,0,.043),.037,copper)
    k.quad(p(3.69,0,.052),p(3.82,-.1,.052),p(3.95,0,.052),p(3.82,.1,.052),tail?mint:jade)
  }
}
function chain(k,x,z,steps){
  for(let i=0;i<steps;i++){
    const v=.62*i
    if(i%2===1){
      k.box(x,v,z,.126,.87,.36,bronze)
      k.box(x-.046,v,z+.19,.023,.81,.035,ochre)
    }else for(const s of sides){
      k.box(x+s*.15,v,z,.105,.53,.14,copper)
      k.box(x+s*.15+.027,v,z+.073,.027,.51,.017,gold)
      k.beam([x+s*.15,v+.26,z],[x,v+.405,z],.1,copper,.125)
      k.beam([x+s*.15,v-.26,z],[x,v-.405,z],.1,bronze,.125)
    }
  }
}
export function drawPortal(k,m,T,world,u,keep){
  const back=opening(k,T,world,u,keep)
  const art=tile(k)
  const wheel=k.island('Brass capstan',()=>rim(k,m))
  wheel.position.set(cx,cy,cz)
  const doors=sides.map(s=>{
    // The face is one copper mosaic, split cleanly down its centre.
    const door=k.island('Sun shutter',()=>{
      const a=s<0?-3.8:0,b=s<0?0:3.8
      k.quad([a,-3.8,0],[b,-3.8,0],[b,3.8,0],[a,3.8,0], '#ffffff',art,s<0?[0,0,.5,1]:[.5,0,1,1])
      k.box(s*.038,0,-.064,.081,7.61,.119,ink)
    })
    return door
  })
  const chains=sides.map(s=>k.island('Brass chain',()=>chain(k,cx+s*4.43,cz+.42,25)))
  // Keep moving shutters within the stone housing. The parts of the
  // landscape outside the aperture are covered by the receiving lock wall.
  for(const s of sides){
    for(let i=0;i<36;i++){
      const a=PI*i/36,b=PI*(i+1)/36
      const point=(t,r,z)=>[cx+s*sin(t)*r,cy+cos(t)*r,cz+z]
      const A=point(a,3.94,-.76),B=point(b,3.94,-.76)
      const outer=p=>[cx+s*8.66,p[1],p[2]]
      k.quad(A,B,outer(B),outer(A),chalk,m.chalk,[2.4,.35])
    }
    k.box(cx+s*4.2,cy+5.86,cz-1.26,8.4,3.865,.86,ink,m.chalk)
    k.box(cx+s*4.72,cy,cz-.58,.13,8.73,.78,jade)
    k.glow(cx+s*4.32,cy+.35,cz+.61,2.42,'#f28336',.57)
  }
  return (t,turn,reveal,reduced)=>{
    wheel.rotation.z=.22+turn*tau/6
    for(let i=0;i<2;i++){
      const s=sides[i]
      doors[i].position.set(cx+s*(3.86*reveal),cy,cz-1.03)
      chains[i].position.y=-5.14+s*turn*3.72
    }
    back(t)
  }
}
