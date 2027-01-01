// Sea-green slate and chased brass from the lower lock. Two fish mark
// the headwater. The bell landing points downriver, toward the exit.
const {PI,sin,cos,max,min,abs,floor,round,hypot,atan2}=Math
const ink='#192238',sea='#24575b',verdigris='#438d88',rock='#6b848b',gold='#de9450',
  bronze='#8a5036',light='#ffd488',white='#ffffff',sides=[-1,1]
function paint(kit,name,w,h,tones,painter){
  const table=tones.split(' ').map(v=>v==='-'?[0,0,0,0]:[0,2,4].map(i=>parseInt(v.slice(i,i+2),16)).concat(255))
  return kit.texture('Drum • '+name,w,h,g=>{
    const image=g.createImageData(w,h)
    const pix=(x,y,c)=>{if(x>=0&&x<w&&y>=0&&y<h)image.data.set(table[c],(x+y*w)*4)}
    const run=(x,y,n,c)=>{for(let i=0;i<n;i++)pix(x+i,y,c)}
    const line=(x,y,u,v,c)=>{
      const n=max(1,abs(x-u),abs(y-v))
      for(let i=0;i<=n;i++)pix(round(x+(u-x)*i/n),round(y+(v-y)*i/n),c)
    }
    painter(pix,run,line)
    g.putImageData(image,0,0)
  })
}
function plates(k){
  const {rr,pick}=k,ri=(a,b)=>floor(rr(a,b))
  const chalk=paint(k,'Striated chalk',144,120,
    '303949 535566 838a93 a5a9af bdc3c0 d4d3ca e3e3db f4ead4 fff3d7',(_,run,line)=>{
      for(let j=0;j<5;j++)for(let i=-1;i<4;i++){
        const x=i*36+(j%2)*18,y=j*24,c=pick([3,4,4,5,6]),nick=ri(1,6)
        for(let row=1;row<24;row++){
          const a=max(0,nick-row),b=max(0,row-21)
          run(x+a+1,y+row,35-a-b,row===23?1:row===1?7:row>20?c-1:c)
          run(x+1+a,y+row,1,2)
        }
        run(x+nick+1,y+2,ri(6,26),8)
        for(let n=0;n<22;n++)run(x+ri(3,29),y+ri(3,22),ri(2,7),c+ri(-2,2))
        if(rr(0,1)<.28){
          const a=x+ri(9,29)
          line(a,y,a-5,y+8,1)
          line(a-5,y+8,a-3,y+11,2)
          line(a-3,y+11,a-7,y+16,2)
        }
      }
    })
  const floorMap=paint(k,'Pearl tiles',144,144,
    '1d253c 34314a 313d52 35495b 425866 526976 637e86 879695 bcb3a3 dec9b2 ede2c2 222f43 234455 346368 48867f 72bba2 9f664b f4ba6b', (pix,run)=>{
      for(let y=0;y<144;y+=36)for(let x=0;x<144;x+=36){
        const c=ri(4,7)
        for(let v=1;v<=35;v++){
          const inset=max(0,abs(v-18)-12)
          run(x+inset+1,v+y,35-2*inset,v===1?8:v===35?2:c)
          pix(x+inset+1,y+v,v<18?9:7)
          pix(x+35-inset,y+v,2)
          if(v%6===5)run(x+ri(5,22),y+v,ri(4,10),c-1)
        }
        for(let m=0;m<33;m++)run(x+ri(3,29),y+ri(4,33),ri(1,6),c+pick([-1,1,2]))
        for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
          const d=abs(i)+abs(j)
          if(d<=6)pix((x+i+144)%144,(y+j+144)%144,d===6?1:d===5?13:d===4?14:d>=2?16:17)
        }
      }
    })
  const alloy=paint(k,'Worn brass',72,72,'bf9084 d9b295 e4c4a6 efd4ad f7e3c2 fff7d7 887278 7a8d82',(pix,run)=>{
    for(let y=0;y<72;y++)run(0,y,72,4)
    for(let i=0;i<250;i++){
      const x=ri(-2,71),y=ri(0,72)
      run(x,y,ri(1,9),pick([1,2,3,5]))
      if(i%13===0){
        run(x-3,y,7,0)
        run(x-1,y-1,4,6)
        run(x,y-3,3,7)
      }
    }
  })
  const drape=paint(k,'Down-river oars',48,144,'- 441934 6c203b 97243b b82c41 da4140 ef5b4c 924335 f59145 fbc260 fff7b6',(pix,run,line)=>{
    for(let i=1;i<47;i++)for(let j=0;j<141;j++){
      const fold=sin(i*.48+.33*cos(j*.117))
      const end=140-j-abs(i-24)-((i===16||i===17)?10:0)
      if(end<0)continue
      const edge=min(i,47-i)
      pix(i,j,edge===1||j<4?1:edge<=3||edge===6||end<4||j===7?fold<0?7:9:
        fold<-.83?2:fold<-.15?3:fold<.64?4:fold<.91?5:6)
    }
    for(let y=28;y<99;y++){
      const r=abs(y-63)
      if(r<9){
        const n=round(Math.sqrt(81-r*r))
        run(24-n,y,n*2+1,r>7?8:10)
      }
      for(const s of sides){
        const x=24+s*floor(16*sin(PI*(y-28)/70))
        run(x-1,y,2,9)
      }
    }
    for(const s of sides)for(let i=0;i<4;i++)for(let j=0;j<3;j++){
      line(24,98-6*i+j,24+s*(4+2*i),92-6*i+j,9)
      line(24,28+6*i+j,24+s*(4+2*i),34+6*i+j,9)
    }
    for(let i=0;i<=12;i++){
      const r=floor(i<8?i*.63:4-.26*(i-8)*(i-8))
      run(24-r,i+56,2*r+1,1)
      if(r>1)run(24-r+1,i+56,r,7)
    }
    line(22,64,23,61,10)
    for(let i=0;i<3;i++)run(9,107+i*3,30,8)
  })
  const kelp=paint(k,'Falling moss',48,90,'- 112634 16444c 22665a 3e8a62 5fb786 96cf94 f5ce69',(pix,run,line)=>{
    for(let j=0;j<10;j++){
      let x=ri(0,48),h=ri(25,82)
      for(let y=0;y<h;y+=4){
        const u=x
        x+=ri(-2,3)
        line(u,y,x,y+5,2)
        const s=pick(sides),n=ri(3,7)
        for(let i=0;i<n;i++){
          const v=y+floor(i*.5)
          pix(x+s*i,v,1)
          pix(x+s*i,v-1,3)
          pix(x+s*i,v-2,4)
          if(i>3)pix(x+s*i,v-3,y%20===0?7:5)
        }
      }
    }
    for(let j=0;j<73;j++){
      const x=ri(0,44),y=ri(0,16)
      run(x,y,ri(1,6),ri(2,5))
      run(x,y-1,ri(2,5),ri(4,7))
    }
  })
  const emblem=(name,bell)=>paint(k,name,216,216,
    '- 132139 222e44 303e55 304f5d 165164 2a7875 51a198 9dc9aa abbeb0 f9e69a dca052 a35d3d 72363a',(pix,run,line)=>{
      for(let y=-108;y<108;y++)for(let x=-108;x<108;x++){
        const r=hypot(x,y),a=atan2(x,-y),p=a*12/PI,t=abs(p-round(p))
        if(r>=107)continue
        const bright=sin(a-.5)>0?11:10
        let c=r>105?1:r>103?bright:r>100?12:r>98?1:4
        if(r<98)c=t<.041?1:abs(r-90)+15*t<4?bright:r>95?6:7+round(sin(a*12))
        if(r<83)c=r>80?1:r>78?11:r>76?12:3
        if(r<76&&t<.02)c=5
        const u=abs(x)
        if(!bell&&u<13&&r<73){
          if(u<2)c=12
          if(r>54&&r<71&&abs(r-62)+u*1.2<9)c=11
          const q=u+abs(y)*.62
          if(q<12)c=q>10?10:q>7?12:q>5?1:6
        }
        if(bell&&r<74){
          const wave=round(3*cos(.21*x)),rise=abs(u-48)+.25*abs(y)
          if(rise<6&&y<20&&y>-26)c=7
          if(rise<2&&y<20&&y>-30)c=10
          if(y>26&&y<45&&r<71)c=(y-wave)%8<3?7:4
          if(u<30&&abs(y-56+u*.49)<6)c=abs(y-56+u*.49)>3?12:10
          if(abs(hypot(x,y+41)-8)<4||hypot(x,y-14)<10)c=12
          if(abs(hypot(x,y+41)-8)<2||hypot(x,y-12)<8)c=10
          if(y>-37&&y<=12){
            const width=y<-14?Math.sqrt(576-(y+13)**2):25+max(0,y+8)**2*.029
            if(u<width)c=y>=5||y<=-30?11:y>=2||y<=-27||u>width-4?12:
              x<-12?10:x<-4?11:x>17?12:11
          }
          if(abs(y+6)+u<10)c=abs(y+6)+u<6?7:1
          if(y>12&&y<=18&&u<37)c=y<16?10:12
        }
        pix(x+108,y+108,c)
      }
      if(bell)return
      // Cut each silhouette from contiguous bands of tesserae, then set
      // the fins, curved gill plates, ridge scutes and the inset eye.
      for(const s of sides){
        const X=x=>108+s*x,Y=y=>108+s*y
        const path=(color,...points)=>{
          for(let i=2;i<points.length;i+=2)
            line(X(points[i-2]),Y(points[i-1]),X(points[i]),Y(points[i+1]),color)
        }
        const shape=(color,...points)=>{
          const ys=points.filter((_,i)=>i%2)
          for(let y=min(...ys);y<=max(...ys);y++){
            const scan=[]
            for(let i=0;i<points.length;i+=2){
              const j=(i+2)%points.length
              const y1=points[i+1],y2=points[j+1]
              if((y<y1)===(y<y2))continue
              scan.push(round(points[i]+(points[j]-points[i])*(y-y1)/(y2-y1)))
            }
            scan.sort((a,b)=>a-b)
            for(let i=0;i+1<scan.length;i+=2)run(min(X(scan[i]),X(scan[i+1])),Y(y),scan[i+1]-scan[i]+1,color)
          }
          path(1,...points,points[0],points[1])
        }
        shape(7,34,-22,21,-16,15,-3,20,7,23,-3,34,-10)
        shape(6,51,-18,63,-14,68,-4,66,11,55,2,49,-7)
        shape(8,29,29,37,32,48,39,57,42,46,47,38,47,31,43,24,55,8,61,17,47)
        path(5,15,56,26,42,31,38,43,43,49,44)
        shape(7,25,-61,39,-51,48,-41,54,-27,56,-10,52,3,39,20,32,31,31,39,25,42,
          24,34,26,21,30,8,30,-4,26,-21,27,-41)
        shape(8,25,-61,42,-45,48,-31,46,-17,42,2,28,33,26,35,31,10,31,-9,26,-21,27,-41)
        shape(6,27,-44,37,-35,34,-46,28,-55)
        shape(7,48,-27,53,-23,56,-18,56,-10,53,0,50,4,47,6,41,-3)
        path(10,26,-60,28,-43,27,-26,31,-13,33,1,29,22)
        path(5,28,-25,38,-22,45,-24,49,-29,48,-23,41,-20,31,-21)
        path(10,34,-18,41,-18,45,-20)
        path(10,48,-39,55,-22,57,-11,55,-3)
        for(const [x,y]of [[40,-13],[42,-5],[41,3],[37,11],[33,19],[29,27]]){
          shape(11,x-3,y-3,x+3,y-3,x,y+4)
          path(10,x-2,y-2,x,y+2)
        }
        for(const [x,y]of [[52,-18],[54,-12],[53,-6],[51,0],[48,6],[43,12],[38,18]])
          path(10,x-1,y-1,x,y+2,x+2,y-1)
        shape(1,32,-39,36,-40,40,-37,39,-34,35,-32,32,-34)
        run(X(36)-2,Y(-36),5,11)
        run(X(36)-2,Y(-37),4,10)
        path(1,35,-36,36,-35)
        path(11,27,-40,21,-34,21,-28)
      }
    })
  const medallion=emblem('Fish with two shores',false),bell=emblem('Call of the headwater',true)
  return {chalk,floorMap,alloy,drape,kelp,medallion,bell}
}
function landing(k,p,{floorMap,alloy,medallion,bell},i){
  const {x0,x1,z0,z1}=p,x=(x0+x1)*.5,z=(z0+z1)*.5,w=x1-x0,d=z1-z0
  const {box,post,quad,beam}=k
  box(x,-.44,z,w,.85,d,sea,alloy)
  box(x,-.065,z,w+.04,.07,d+.02,gold)
  quad([x0,0,z1],[x1,0,z1],[x1,0,z0],[x0,0,z0],white,floorMap,[w/4,d/4])
  for(const s of sides){
    const u=x+s*(w/2-.21),v=z+s*(d/2-.21)
    box(u,.004,z,.41,.008,d,ink)
    box(x,.004,v,w-.84,.008,.41,ink)
    for(const gap of [.042,.17,.38]){
      box(x+s*(w/2-gap),.01,z,.033,.006,d,gap===.17?verdigris:gold)
      box(x,.01,z+s*(d/2-gap),w-.81,.006,.033,gap===.17?verdigris:gold)
    }
    const n=round(d)
    for(let q=0;q<n;q++){
      const f=z0+(q+.5)*d/n
      post(u,.017,f,.14,.007,bronze,.14,4)
      post(u,.022,f,.09,.007,light,.09,4)
    }
    for(const a of sides){
      const X=x+s*(w/2-.69),Z=z+a*(d/2-.69)
      post(X,.013,Z,.28,.011,ink,.28,8)
      post(X,.021,Z,.19,.011,gold,.19,8)
      post(X,.031,Z,.12,.01,sea,.12,4)
      beam([X,.021,Z],[X-s*.79,.021,Z],.019,bronze,.027)
      beam([X,.021,Z],[X,.021,Z-a*.79],.019,bronze,.027)
    }
  }
  if(i===1){
    for(let n=0;n<7;n++)for(const s of sides){
      beam([x,.025,z0+.28+n*.6],[x+s*.53,.025,z0+.48+n*.6],.016,gold,.084)
      const a=x+s*1.23,b=z0+.34+n*.6
      box(a,.051,b,.182,.104,.26,bronze,alloy)
      box(a,.103,b,.132,.032,.21,gold)
      post(a,.124,b,.069,.038,sea,.047,6)
    }
  }else{
    const r=i===0?2.78:1.98
    quad([x-r,.027,z+r],[x+r,.027,z+r],[x+r,.027,z-r],[x-r,.027,z-r],white,i===0?medallion:bell)
  }
}
function pier(k,m,x,z,h,r,flag=true){
  const {box,post,sprite,beam,glow}=k,{chalk,drape,kelp,alloy}=m
  post(x,h/2-1,z,.94*r,h+2,rock,.76*r,8,chalk)
  for(const [y,f,b,c] of [[.18,1.29,.61,sea],[.47,1.21,.14,bronze],[.62,1.17,.16,rock],
    [.74,1.02,.065,gold],[h-.84,1.08,.21,ink],[h-.64,1.19,.21,sea],[h-.41,1.32,.27,rock],
    [h-.22,1.45,.1,gold],[h,1.5,.33,sea]]){
    box(x,y,z,f*r*1.8,b,f*r*1.8,c,c===gold||c===bronze?alloy:chalk)
  }
  for(const s of sides){
    const u=x+s*.68*r
    post(u,h*.48,z+.57*r,.174*r,h-1.61,verdigris,.15*r,8,chalk)
    post(u,h-.99,z+.57*r,.22*r,.16,gold,.26*r,6)
    post(u,.96,z+.57*r,.26*r,.33,bronze,.17*r,6)
    beam([u,h-1.24,z],[x+1.34*s*r,h-.28,z],.14,sea,.74*r,chalk)
    sprite(x+s*1.06*r,h-.75,z+r*1.43,1.02,1.82,kelp)
  }
  if(!flag)return
  const len=min(h-2.5,4.24),w=len/3
  sprite(x,h-.93-len/2,z+r*1.22,w,len,drape,white,.018)
  beam([x-.76*w,h-.93,z+r*1.22],[x+.76*w,h-.93,z+r*1.22],.067,gold)
  const y=h-.93-len+.09,t=z+r*1.25
  box(x,y-.12,t,.55,.3,.52,ink)
  post(x,y+.12,t,.27,.18,bronze,.19)
  post(x,y+.37,t,.155,.38,light,.17,6)
  post(x,y+.65,t,.27,.18,sea,.045)
  glow(x,y+.42,t+.06,2.83,'#ff9d38',1.03)
}
function arc(k,m,x,y,z,r,thickness,shade,sign){
  const {quad}=k
  for(let i=0;i<21;i++){
    const a=PI*(i+.034)/21,b=PI*(i+.966)/21,R=r+thickness*(i===10?1.54:1)
    const q=(t,d,h)=>[x+d*cos(t),y+sign*d*sin(t),z+h]
    quad(q(a,r,0),q(b,r,0),q(b,R,0),q(a,R,0),i===10?gold:shade,m.chalk,[.41,.19])
    quad(q(a,r,0),q(b,r,0),q(b,r,-.98),q(a,r,-.98),sea,m.chalk)
    quad(q(a,R,0),q(b,R,0),q(b,R,-.98),q(a,R,-.98),shade,m.chalk)
    quad(q(a,r,0),q(a,R,0),q(a,R,-.98),q(a,r,-.98),ink)
    quad(q(b,r,0),q(b,R,0),q(b,R,-.98),q(b,r,-.98),ink)
    for(const [d,c] of [[r+.04,bronze],[R-.03,gold]])
      k.beam(q(a,d,.036),q(b,d,.036),.064,c,.084)
  }
}

export function drawLandings(k,decks){
  const m=plates(k)
  decks.forEach((p,i)=>landing(k,p,m,i))
  const {box,beam,post,glow,rr,sprite}=k
  for(const s of sides){
    for(const [i,d]of decks.entries()){
      if(!i)continue
      const x=s<0?d.x0+.12:d.x1-.12,n=i===2?3:2
      let previous
      for(let j=0;j<=n;j++){
        const z=d.z0+.1+j*(d.z1-d.z0-.2)/n
        post(x,.177,z,.136,.343,sea,.105)
        post(x,.329,z,.122,.06,gold,.107)
        post(x,.372,z,.104,.05,bronze,.062)
        if(j)for(let i=0;i<7;i++){
          const pt=q=>[x,.287-.122*sin(PI*q),previous+(z-previous)*q]
          beam(pt(i/7),pt((i+1)/7),.034,i%2===1?gold:bronze)
        }
        previous=z
        if(i===2&&j===0)glow(x,.36,z,1.64,'#fca241',.55)
      }
    }
    const x=.6+s*5.55
    pier(k,m,x,-8.69,7.25,1.04)
    for(const [a,b,c]of [[4.51,.42,rock],[4.28,.14,bronze],[4.15,.096,sea]]){
      if(s<0)arc(k,m,.6,2.68,-9.92,a,b,c,1)
    }
    for(let row=0;row<3;row++){
      const z=-11.48-row*4.75
      for(let i=0;i<4;i++){
        const x=.6+s*(8.84+5.53*i),h=3.83+row*1.95
        arc(k,m,x,h,z,2.49,.26,rock,-1)
        if(!row)arc(k,m,x,h+.37,z,2.49,.26,rock,1)
        box(x+s*2.77,h-1,z-.38,.56,2*h+2,.94,sea,m.chalk)
        for(let n=-2;n<=2;n++){
          const u=x+.98*n
          box(u,h-1.6,z-.49,.1,h+4,.09,verdigris)
          sprite(u,h-2.31,z+.09,1.05,rr(.71,2.83),m.kelp)
        }
        glow(x,1.34,z-.85,5.3,'#16dbbf',.54)
      }
    }
    pier(k,m,.6+s*8.7,-4.94,7.2,.79)
    pier(k,m,-2+s*10.2,.62,6.1,.79)
    pier(k,m,-3+s*12.1,6.13,4.62,1)
    for(const u of [4.17,7.31,9.63]){
      const x=-3+s*(u+4.45),z=u+2
      // Broken piers looking down the lock, kept outside the combat lens.
      post(x,.19,z,.89,2.19,sea,.8,8,m.chalk)
      post(x,1.26,z,.94,.16,bronze,1.01,8,m.alloy)
      post(x,1.36,z,1.01,.063,gold,1.01,8,m.alloy)
      post(x,1.43,z,.92,.105,ink,.92,8,m.chalk)
      post(x,1.57,z,.78,.26,rock,.69,8,m.chalk)
      post(x,1.7,z,.48,.072,sea,.38,8,m.chalk)
      post(x,1.8,z,.31,.16,bronze,.24,8,m.alloy)
      for(const u of sides){
        beam([x+u*.31,1.88,z],[x+u*.39,2.14,z],.132,sea,.25,m.alloy)
        beam([x+u*.39,2.14,z],[x,2.32,z],.122,gold,.25,m.alloy)
        sprite(x+u*.48,1.17,z+.78,.62,1.2,m.kelp)
      }
      sprite(x,.84,z+1.07,1.26,1.22,m.kelp)
    }
    for(let i=0;i<22;i++){
      const x=.6+s*rr(15,25),z=rr(-24,14)
      post(x,1,z,rr(2.1,3.48),rr(7,26),k.pick([ink,sea,rock]),rr(.6,1.41),6,m.chalk)
    }
    for(let i=0;i<12;i++){
      const x=.6+s*(6.2+.48*i)
      beam([x,6.9,-7.96],[x+s*.13,6.41,-8.29],.086,bronze,.31)
      sprite(x,6.54,-7.8,1.16,rr(.78,1.83),m.kelp)
    }
    box(.6+s*9,7.01,-8.51,7,.26,1.1,rock,m.chalk)
  }
  return m
}
export function drawShafts(k,T,world,u,keep){
  // Rays pass down between two runs of beams, casting narrow ribbons
  // between the long shafts. Keep their brightest edges off the action.
  const pos=[],uv=[],color=[],idx=[],motes=[],heat=[]
  for(const [x,z,w,b,dx] of [[-7.8,-10,1.22,0,4],[-4.9,-5,2.36,0,5.3],
     [-1.24,-9,1.45,1,2.35],[3.22,-8.4,1.62,0,3.15],[-14,-7.3,2.6,0,5.5],
     [-7.7,2,1.97,0,4.7],[2.2,3.5,1.78,0,4.71],[-8.8,8,2.25,0,4.7]]){
    const h=b?7.82:10.2
    for(const [off,f,g] of [[0,1,.39],[.82,.146,.24],[-.6,.24,.18],[-.22,.07,.23],[-1.18,.16,.16]]){
      const n=pos.length/3
      for(const v of [0,1])for(const r of [-1,1]){
        pos.push(x+v*dx+w*off+w*r*f*(.73+v*.41),h-(h+.5)*v,z+v*4.16)
        uv.push(r,v)
        color.push(b,g)
      }
      idx.push(n,n+2,n+1,n+1,n+2,n+3)
    }
    for(let j=0;j<135;j++){
      const v=k.rr(.18,1)
      motes.push(x+v*dx+k.rr(-w,w),h-(h-.22)*v,z+v*4.16+k.rr(-.8,.8))
      heat.push(b)
    }
  }
  function grid(data){
    const geo=keep(new T.BufferGeometry())
    geo.setAttribute('position',new T.Float32BufferAttribute(data,3))
    return geo
  }
  const planes=grid(pos)
  planes.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  planes.setAttribute('warm',new T.Float32BufferAttribute(color,2))
  planes.setIndex(idx)
  const ray=keep(new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,depthWrite:false,
    transparent:true,blending:T.AdditiveBlending,
    vertexShader:`attribute vec2 warm;varying vec2 tint,p;
      void main(){
        p=uv;tint=warm;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 tint,p;uniform float clock,still,fury,answer,fight;
      void main(){
        float light=tint.y*pow(1.-min(abs(p.x),1.),1.67)*smoothstep(.01,.29,p.y);
        light*=1.-smoothstep(.61,1.,p.y);
        float bands=sin(p.x*71.+clock*.26)*.14+sin(p.x*54.-.48*clock)*.18+sin(p.x*13.+.31*clock)*.26;
        float warm=tint.x;
        vec3 radiance=mix(vec3(.27,.89,1.),vec3(1.,.69,.24),warm);
        float fade=mix(.9+.18*still-.19*fight,.63+.86*answer+.27*fury,warm);
        gl_FragColor=vec4(radiance,light*(.81+bands)*fade);
      }`
  }))
  ray.forceSinglePass=true
  const shaft=new T.Mesh(planes,ray)
  shaft.renderOrder=-2
  world.add(shaft)
  const snow=grid(motes)
  snow.setAttribute('heat',new T.Float32BufferAttribute(heat,1))
  const powder=keep(new T.ShaderMaterial({uniforms:u,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`attribute float heat;uniform float scale,clock,answer,fight,activity;varying vec4 c;
      void main(){
        vec3 p=position;
        float phase=clock*.92+78.*position.x;
        p.y+=sin(phase)*.28;p.x+=cos(phase*.64)*.35;
        vec4 v=modelViewMatrix*vec4(p,1.);
        c=vec4(mix(vec3(.67,.89,1.),vec3(1.,.79,.46),heat),
          (.32+.26*cos(phase*.9)+.16*heat*answer)*(1.-.47*fight)*activity);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(scale*(.006+.006*heat)/-v.z,1.,3.);
      }`,
    fragmentShader:`varying vec4 c; void main(){gl_FragColor=c;}`
  }))
  const silt=new T.Points(snow,powder)
  world.add(silt)
  return (t,reduced,quiet)=>{silt.visible=!reduced&&!quiet&&u.activity.value>0}
}
