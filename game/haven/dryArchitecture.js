// The Dry Bell • The maintenance crew laid down a tide gauge in the floor.
// Brass ticks and inlaid waves continue from one chamber to the next.
// All textile, shell and tile patterns use an indexed pixel grid at 36 px/m.
const {sin,cos,PI,atan2,hypot,min,max,abs,round,floor,ceil}=Math
const sides=[-1,1],white='#ffffff',ink='#192033',gold='#e3a351',edge='#ffe196',
  brass='#9d6441',sea='#275962',ember='#ffcf77'
function plate(k,id,w,h,colors,draw){
  const ramp=colors.split(' ').map(c=>c==='-'?[0,0,0,0]:[0,2,4].map(i=>parseInt(c.slice(i,i+2),16)).concat(255))
  return k.texture('Shaft • '+id,w,h,g=>{
    const grid=new Uint8Array(w*h)
    function put(x,y,c){if(x>=0&&x<w&&y>=0&&y<h)grid[y*w+x]=c}
    function line(x,y,u,v,c){
      const n=max(1,abs(x-u),abs(y-v))
      for(let i=0;i<=n;i++)put(round(x+(u-x)*i/n),round(y+(v-y)*i/n),c)
    }
    function run(x,y,n,c){for(let i=0;i<n;i++)put(x+i,y,c)}
    draw(put,line,run)
    const image=g.createImageData(w,h)
    for(let i=0;i<w*h;i++)image.data.set(ramp[grid[i]],i*4)
    g.putImageData(image,0,0)
  })
}
function plates(k){
  const {rr,pick}=k,rand=(a,b)=>floor(rr(a,b))
  const rock=plate(k,'Isle chalk',144,96,'282c46 444761 5b667e 70818e 849299 8f9fa4 9fb4b3 b8c8bd c9d9cd ededda',
    (put,line,run)=>{
      for(let y=0;y<96;y+=16)for(let x=-18*(y/16%2);x<144;x+=36){
        const v=pick([4,5,5,5,6,6,7]),nick=rand(1,6)
        for(let i=1;i<16;i++){
          const cut=max(0,nick+i-15)
          run(x+1,y+i,35-cut,i===1?8:i===15?2:v)
          put(x+1,y+i,3)
          put(x+35-cut,y+i,2)
          if(cut)put(x+34-cut,y+i,v+1)
        }
        run(x+3,y+1,rand(6,24),9)
        run(x+6,y+14,rand(14,28),v-2)
        for(let i=0;i<14;i++)run(x+rand(2,29),y+rand(2,13),rand(1,7),pick([v-1,v+1]))
        if(rr(0,1)<.26){
          const u=x+rand(4,26)
          line(u,y+1,u+6,y+6,2)
          line(u+6,y+6,u+4,y+10,2)
          line(u+1,y+1,u+7,y+6,7)
        }
      }
    })
  const alloy=plate(k,'Bell metal',72,72,'d7baa1 bc9987 976a65 65485a 8a8983 648686 3e696e ede0ae fff1ca',
    (put,line,run)=>{
      for(let i=0;i<310;i++){
        const x=rand(0,72),y=rand(0,72),n=rand(1,8),tone=pick([1,1,1,1,2,7,7,8])
        run(x,y,n,tone)
        if(i%4===0)run(x-2,y-1,n+3,tone===2?1:tone)
      }
      for(const [x,y] of [[13,28],[43,55],[52,19],[18,62]]){
        for(let i=0;i<22;i++){
          const u=x+rand(-9,10),v=y+rand(-5,6)
          line(u,v,u,v+rand(0,8),pick([1,2,4,4,5,6]))
        }
      }
    })
  const tile=plate(k,'Hammered paving',144,144,'273042 394359 556773 718587 8e9d97 a1ada1 b4bcab c1c6b1 d2d4b9 d9dec7 e8deb9 f9efcf 446460 48766d 558f7b 9c714a dfa054 ffe197',
    (put,line,run)=>{
      for(let y=0;y<144;y+=24)for(let x=0;x<144;x+=24){
        const v=pick([4,5,5,6,6,7,7,7,8])
        for(let i=1;i<24;i++){
          const clip=max(0,abs(i-12)-8)
          run(x+1+clip,y+i,23-clip*2,i===1?10:i===23?2:v)
          put(x+1+clip,y+i,i<12?10:2)
          put(x+23-clip,y+i,3)
        }
        for(let i=0;i<19;i++){
          const u=x+rand(2,18),t=y+rand(3,22)
          run(u,t,rand(1,5),pick([v-1,v+1,v-1,9]))
          if(i%6===0)run(u,t-1,2,v-2)
        }
        const brass=(x+y)%72===0
        for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
          const r=abs(i)+abs(j)
          if(r<5)put((x+i+144)%144,(y+j+144)%144,
            r===4?1:r===3?brass?15:12:r===2?brass?16:13:brass?17:14)
        }
      }
    })
  const falling=plate(k,'Signal flags',42,108,'- 491d39 85213e ad2545 d94152 f25a53 9f493b d38c52 efbd69 fde7a6 245263 368b89',
    (put,line,run)=>{
      for(let x=0;x<42;x++){
        const dx=abs(x-20.5),hem=104-floor(dx*.87)-(x===7||x===25?8:x===8||x===26?4:0)
        for(let y=0;y<hem;y++){
          const d=hem-y
          const folded=sin(x*.48+y*.037)+cos(.63*x-y*.043)
          put(x,y,dx>20||y<3?1:dx>18||d<4||d===8||y===7||y===8?folded<0?7:8:
            folded<-.9?2:folded<-.1?3:folded<1?4:5)
        }
      }
      for(let i=0;i<=12;i++){
        const y=40+i,w=3+round(6*(i/12)**2)
        run(21-w,y,2*w+1,i===10?6:8)
        run(21-w,y,2,9)
        run(20+w,y,2,7)
      }
      run(10,53,23,9);run(18,54,7,7);run(20,55,3,8)
      for(const s of sides){
        for(let i=0;i<3;i++){
          line(21,17+i,21+14*s,44+i,8)
          line(21+s*14,48+i,21,72+i,8)
        }
        line(21,29,21+s*4,34,9)
        line(21,39,21+s*4,34,9)
      }
      run(20,77,3,9)
    })
  const kelp=plate(k,'Streamers',42,72,'- 102837 174855 1b6265 308577 57a780 93cba1 e1dfae ffb775',
    (put,line,run)=>{
      for(const [u,len] of [[7,42],[11,33],[17,70],[20,47],[28,26],[34,55]]){
        let x=u
        for(let y=2;y<len;y+=4){
          const p=x
          x+=rand(-2,3)
          line(p,y-2,x,y+2,1)
          const dir=rand(0,2)?1:-1,l=rand(3,7)
          for(let i=0;i<l;i++){
            const a=x+dir*i,b=y+floor(.24*i)
            put(a,b-1,4);put(a,b,3);put(a,b+1,2)
            if(i===l-2&&y%12===2)put(a,b-1,8)
          }
        }
      }
      for(let i=0;i<62;i++){
        const x=rand(0,38),y=rand(1,12)
        run(x,y,rand(2,5),rand(2,6))
        run(x,y-1,2,rand(4,8))
      }
    })
  return {rock,alloy,tile,kelp,falling}
}
// Three ripples below a rowing bell. Sixteen rays on the rim, one for
// each stroke of the pumps. Quarter marks stand out in warm brass.
function compass(k){
  const colors='- 181c33 373046 624051 94594b c37e4d eab660 ffe497 fff8cf 113b50 195564 207273 358e83 63b292 b5deaf'
  return plate(k,'Keeper’s bell',216,216,colors,(put,line,run)=>{
    for(let y=0;y<216;y++)for(let x=0;x<216;x++){
      const u=x-108,v=y-108,r=hypot(u,v)
      const a=atan2(u,-v),phase=16*a/PI,t=abs(phase-round(phase))
      const s=abs(u),lobe=sin(a*8),light=sin(a*13.5+r*.15)
      let c=0
      if(r>107.5)continue
      if(r>105)c=1
      else if(r>102)c=v<0?7:5
      else if(r>97)c=t<.2?7:3
      else if(r>94)c=1
      else if(r>90)c=light<.1?5:6
      else if(r>75){
        const b=abs(r-82.5)
        const diamond=b+12*t
        c=diamond<2?8:diamond<4?5:diamond<5.2?2:round(phase)%2===0?10:11
        if(abs(r-82-4*lobe)<1)c=7
      }else if(r>73)c=6
      else if(r>70)c=1
      else{
        c=light>.6?11:light>-.23?10:9
        const spine=abs(cos(a*4))*r
        if(spine<1.5&&r>48)c=13
        if(r>64&&t<.18)c=7
        if(v>17){
          const wave=v-2.8*cos(u*.16)
          if(wave>23&&wave<53&&wave%10<3)c=wave%10<1?14:12
        }else if(v>=-31){
          if(abs(v+26)+.5*abs(s-41)<7)c=7
          if(abs(v+3)+.5*abs(s-47)<4)c=6
        }
      }
      put(x,y,c)
    }
    for(let y=-7;y<=11;y++)for(let x=-8;x<=8;x++)if(hypot(x,y)<7){
      put(108+x,65+y,5);put(108+x,128+y,6)
    }
    for(let j=0;j<54;j++){
      const a=round(j<11?17*Math.sqrt(1-((j-11)/11)**2):17+13*((j-11)/43)**3)
      const y=71+j
      run(107-a,y,2*a+3,2)
      run(108-a,y,2*a+1,j<3||j===12||j===47?7:j===10||j===49?4:5)
      run(108-a,y,round(.53*a),6)
      if(j>7&&j<43)run(111-a,y,3,8)
      run(108+round(.55*a),y,round(.37*a),4)
    }
    for(let y=-13;y<=13;y++)for(let x=-10;x<=10;x++){
      const d=abs(x)*1.3+abs(y)
      if(d<=13)put(x+108,y+101,d<5?14:d<10?10:7)
    }
    run(74,122,69,7);run(73,123,71,6);run(73,124,71,4);run(73,125,71,2)
  })
}

// The winter sun over the far wheel. The leading branches like the ribs
// of a barley ear. Tiny panes near the horizon show two sailing vessels.
function windowPlate(k){
  return plate(k,'The barley landing',252,252,
    '- 172138 503143 91483c ce6341 f89b4b fbd75d fff5a2 ffffd9 183854 1b6378 29908f 53b8a1 99dca5 7c3148 d54946',
    (put,line,run)=>{
      for(let y=0;y<252;y++)for(let x=0;x<252;x++){
        const u=x-126,v=y-126,r=hypot(u,v),s=abs(u)
        if(r>125)continue
        const sun=hypot(u,v-1),a=atan2(u,v-1),t=12*a/PI,f=abs(t-round(t))
        const panel=f*sun*.2618
        let c=0
        if(r>122)c=1
        else if(r>119)c=7
        else if(r>115)c=2
        else if(r>101)c=panel<2||abs(r-109)<1.3?1:sin(a*36)<-.1?9:12
        else if(r>96)c=r>99?1:6
        else if(r>93)c=1
        else if(v>21){
          const arc=v+7*cos((s-v*.13)*.074)
          const n=floor(arc/14)
          c=arc%14<2?1:(s+v)%31<2?9:n%2===0?11:10
          if(s<44-v*.32&&v%10<6&&c!==1)c=v%10<2?7:5
        }else if(sun<19)c=8
        else if(sun<22)c=2
        else if(sun<28)c=6
        else if(sun<31)c=2
        else if(panel<1.2)c=1
        else if(floor(t+.5)%2===0)c=sun<77-f*78?7:sun<79-f*78?2:4
        else if(abs(sun-64)<1.6)c=2
        else c=sun<52?5:sun<64?4:r<79?15:14
        if(abs(v-21)<2&&r<93)c=1
        put(x,y,c)
      }
      for(const u of [64,175]){
        const y=u===64?155:165
        line(u,y,u,y-36,1)
        for(let i=0;i<22;i++)run(u+2,y-27+i,1+floor(i*.62),i===21?1:7)
        for(let i=0;i<4;i++)run(u-12+i,y+i,29-2*i,1)
      }
    })
}
function disc(k,x,y,z,r,map){
  k.quad([x-r,y,z+r],[x+r,y,z+r],[x+r,y,z-r],[x-r,y,z-r],white,map)
}
// Frayed wool with ears of barley and little white oars. The keeper is
// already standing on the field in the window before reaching the altar.
function aisle(k,x,y,z){
  const map=plate(k,'Winter barley',126,216,
    '- 411630 6f1b39 8d253f b33649 d04a50 b87242 e1a552 f9d278 fde9b2',
    (put,line,run)=>{
      for(let i=0;i<126;i++)for(let j=0;j<216;j++){
        const a=min(i,125-i),b=min(j,215-j)
        let c=3
        if(b<4)c=i%3===0||b<2&&i%5===0?0:7
        else if(a===0||b===4)c=1
        else if(a===2||a===18||b===7||b===12)c=7
        else if(a===5||a===16)c=6
        else if(a<18||b<15)c=2
        else if(j%21===0)c=4
        put(i,j,c)
      }
      for(let j=18;j<207;j+=16)for(const s of sides){
        const u=s<0?10:115
        for(let t=-5;t<=5;t++){
          const r=4-floor(abs(t)*.8)
          run(u-r,j+t,r*2+1,abs(t)<3?8:6)
        }
        put(u,j,1)
      }
      for(const v of [50,108,166])for(const s of sides){
        const u=63+s*25
        line(u,v+20,u,v-11,6)
        for(let i=0;i<4;i++)for(const d of sides){
          const a=v+11-i*6
          for(let n=1;n<7;n++){
            put(u+n*d,a-n,8)
            put(u+n*d,a-n-1,7)
            put(u+n*d,a-n-2,6)
          }
        }
        line(u,v-18,u,v-12,9)
        line(63+s*15,v-21,63-s*15,v+21,6)
        for(let n=0;n<4;n++)line(63+s*(7+n),v-14,63+s*(14+n),v-23,7)
      }
    })
  k.quad([x-1.75,y,z+3],[x+1.75,y,z+3],[x+1.75,y,z-3],[x-1.75,y,z-3],white,map)
}
function sigil(k,x,z,east){
  const plateMap=plate(k,east?'Hammers':'Water',128,128,
    '- 141c35 42334a 815035 b46d40 e6a55a ffdc93 143651 155567 228489 5ac0b6 c3ffde',
    (put,line,run)=>{
      for(let u=-64;u<64;u++)for(let v=-64;v<64;v++){
        const r=hypot(u,v)
        if(r>63)continue
        const ring=r>61?1:r>58?5:r>54?2:r>52?6:0
        let c=east?2:7
        if(east){
          const t=atan2(u,-v)*1.5/PI
          const l=(t-round(t))*PI/1.5
          const d=hypot(sin(l)*r,cos(l)*r-30)
          c=d<6?6:d<8?3:d<12?5:d<14?1:d<16?4:c
          if(r<9)c=r<5?1:5
        }else{
          if(v>21){
            const y=v+4.1*cos(u*.16)
            c=y%10<3?10:8
          }else if(v>=-34){
            const d=v<-6?(.67*(v+34)):Math.sqrt(max(0,361-(v+2)**2))
            if(abs(u)<d)c=u<-d+.3*d?11:u<.44*d?10:9
          }
        }
        put(64+u,64+v,ring||c)
      }
    })
  disc(k,x,.014,z,1.71,plateMap)
}
function footing(k,p){
  const {x0:a,x1:b,z0:c,z1:d,y,id}=p
  const {box,post,beam,quad,tile,rock,alloy,kelp,sprite,rr}=k
  const x=(a+b)*.5,z=(c+d)*.5,w=b-a,h=d-c
  if(id==='chain')return
  if(id==='stair'){
    const n=12
    for(let i=0;i<n;i++){
      const y=2*(i+.5)/n,z=d-h*(i+.5)/n
      box(x,y-.155,z,w,.31,h/n+.006,'#e2d3c1',rock)
      box(x,y-.034,z+h/(2*n),w,.052,.045,i%3?brass:gold)
    }
    for(const u of [a,b]){
      beam([u,2,c],[u,0,d],.22,sea,.27,rock)
      beam([u,2.13,c],[u,.13,d],.04,gold,.13)
    }
    return
  }
  const arm=id==='west'||id==='east',walk=arm||id==='throat',lift=id==='lift'
  box(x,y-.29,z,w-.021,.55,h-.021,ink,rock)
  box(x,y-.128,z,w-.012,.232,h-.012,sea,rock)
  box(x,y-.18,z,w+.04,.047,h+.04,brass)
  box(x,y-.236,z,w+.025,.035,h+.025,gold)
  box(x,y-.052,z,w,.072,h,'#a68761',alloy)
  const tone={gate:'#e5c8b8',drum:'#f7ceae',intake:'#b3cade',casting:'#cbbcb2'}
  quad([a,y,d],[b,y,d],[b,y,c],[a,y,c],lift?'#c38a63':walk?'#d5c5ae':tone[id]||white,
    lift?alloy:tile,[w/(lift?2:4),h/(lift?2:4)])
  if(id==='gate')aisle(k,x,y+.018,z)
  if(id==='drum'||id==='intake')sigil(k,x,z+1,id==='drum')
  if(walk){
    const n=round(max(w,h)*2.5)
    for(let i=0;i<n;i++){
      const X=arm?a+(i+.5)*w/n:x,Z=arm?z:c+(i+.5)*h/n
      box(X,y+.003,Z,arm?.018:w-.48,.004,arm?h-.48:.018,ink)
      for(const s of sides){
        const u=arm?X:x+s*(w/2-.41),v=arm?z+s*(h/2-.41):Z
        box(u,y+.009,v,.062,.011,.062,i%3?brass:gold)
      }
    }
    for(const s of sides){
      box(arm?x:x+s*.86,y+.008,arm?z+s*.86:z,arm?w:.045,.008,arm?.045:h,brass)
      for(const f of sides){
        beam([x+f*.21,.018,z+s*.35],[x+f*.57,.018,z],.026,gold,.1)
        const pt=t=>arm?[x+f*w*t,z+s*1.23]:[x+s*1.32,z+f*h*t]
        const [u,v]=pt(.41),[U,V]=pt(.21)
        post(u,-1.16,v,.27,1.53,ink,.24,7,rock)
        post(u,-.95,v,.31,.12,brass,.3)
        beam([u,-1.26,v],[U,-.4,V],.19,sea,.19,rock)
      }
    }
  }else{
    if(id==='nave')disc(k,x,y+.011,z+.28,2.74,k.seal)
    if(lift){
      for(const [r,paint] of [[2.27,brass],[2.17,gold],[2.11,sea],[2.05,edge],[1.92,'#18354b']]){
        post(x,y+.005+.041*(2.28-r),z,r,.008,paint,r,32)
      }
      disc(k,x,y+.028,z,1.96,k.seal)
    }
    if(!lift)for(const u of [a+.79,b-.79])for(const v of [c+.79,d-.79]){
      const sig=u<x?1:-1,to=v<z?1:-1
      post(u,y+.01,v,.29,.009,sea,.29,8)
      post(u,y+.016,v,.21,.014,gold,.21,8)
      post(u,y+.025,v,.13,.014,ink,.13,4)
      box(u+.62*sig,y+.006,v,.68,.01,.065,sea)
      box(u,y+.006,v+.62*to,.065,.01,.68,sea)
    }
    if(id==='casting'||id==='gate'||id==='drum'||id==='intake'){
      for(const s of sides){
        const u=x+s*min(2.15,w*.26)
        box(u,y+.009,z,.28,.012,h-.9,sea)
        box(u,y+.018,z,.11,.012,h-.9,brass)
        for(let i=0;i<h-1;i++){
          post(u,y+.032,c+1+i,.145,.014,ink,.145,4)
          post(u,y+.044,c+1+i,.09,.014,edge,.09,4)
        }
      }
    }
  }
  for(const s of sides){
    const u=x+s*(w/2-.145),v=z+s*(h/2-.145)
    box(u,y+.009,z,.28,.012,h,sea,rock)
    box(x,y+.012,v,w-.58,.011,.28,sea,rock)
    for(const gap of [.04,.27]){
      box(x+s*(w/2-gap),y+.021,z,.04,.01,h,gold)
      box(x,y+.021,z+s*(h/2-gap),w-.58,.01,.04,gold)
    }
    if(!lift&&!walk){
      for(const j of sides){
        const z1=z+j*(h/2-.51),x1=x+s*(w/2-.51)
        post(x1,y/2-.95,z1,.53,y+1.2,ink,.42,8,rock)
        post(x1,y-.55,z1,.47,.38,sea,.68,8,rock)
        post(x1,y-.68,z1,.56,.071,brass,.56,8)
      }
      for(let i=0;i<4;i++){
        const u=x+s*rr(w*.23,w*.43),v=d+.038
        sprite(u,y-.45,v,rr(.6,1.17),rr(.55,1),kelp)
      }
    }
  }
}
function railing(k,a,b,light=false){
  const {post,beam,glow}=k
  const n=ceil(hypot(a[0]-b[0],a[2]-b[2])/1.85)
  let last
  for(let i=0;i<=n;i++){
    const [x,y,z]=a.map((v,j)=>v+i/n*(b[j]-v))
    post(x,y+.08,z,.155,.16,sea,.125)
    post(x,y+.34,z,.059,.48,ink,.05,5)
    post(x,y+.53,z,.098,.086,brass,.115)
    post(x,y+.603,z,.101,.064,gold,.042)
    if(light&&(i===0||i===n)){
      post(x,y+.749,z,.119,.277,ember,.138)
      post(x,y+.947,z,.19,.123,sea,.026)
      post(x,y+1.023,z,.061,.09,gold,.02)
      glow(x,y+.738,z,1.85,'#ff913c',.9)
    }
    if(i>0){
      const [u,,v]=last
      const middle=[(u+x)/2,y+.34,(v+z)/2]
      beam([u,y+.51,v],middle,.028,brass)
      beam(middle,[x,y+.51,z],.028,gold)
    }
    last=[x,y,z]
  }
}
function rails(k){
  for(const s of sides){
    const along=(x,a,b,lit=false,y=0)=>railing(k,[x*s,y,a],[x*s,y,b],lit)
    const across=(z,a,b,lit=false,y=0)=>railing(k,[a*s,y,z],[b*s,y,z],lit)
    along(2.87,11.36,16.88)
    along(1.49,7.25,10.84)
    across(6.86,1.95,4.81,true)
    across(.17,1.91,4.82)
    across(2.13,5.16,10.84,true)
    across(4.87,5.16,10.84)
    across(6.83,11.28,16.85)
    along(16.85,-.63,6.42,true)
    along(5.86,-10.94,-8.57)
    across(-8.16,1.86,5.84,true)
    across(-21.16,2.38,4.82,true,2)
    along(4.82,-27.74,-21.6,false,2)
  }
}
// A stone archivolt. Back each joint with a darker inner course, and
// carry the fluted vertical mouldings right around the shaft opening.
function arch(k,x,y,z,r,w,d,paint,pieces=21){
  const {quad,rock}=k
  for(let i=0;i<pieces;i++){
    const a=(i+.023)*PI/pieces,b=(i+.977)*PI/pieces
    const key=i*2===pieces-1
    const v=key?r+w*1.45:r+w
    const pt=(t,q,h)=>[x+cos(t)*q,y+sin(t)*q,z+h]
    const A=pt(a,r,0),B=pt(b,r,0),C=pt(b,v,0),D=pt(a,v,0)
    const E=pt(a,r,-d),F=pt(b,r,-d),G=pt(b,v,-d),H=pt(a,v,-d)
    quad(A,D,C,B,key?gold:paint,rock,[w/4,r*PI/pieces/2.67])
    quad(A,B,F,E,sea)
    quad(D,H,G,C,paint)
    quad(A,E,H,D,ink)
    quad(B,C,G,F,ink)
  }
}
function pillar(k,x,z,h,r,flags){
  const {box,beam,post,rock,glow,falling,sprite,kelp}=k
  box(x,h*.5-.8,z,r*1.63,h+1.7,r*1.63,'#435473',rock)
  post(x,-.92,z,r*1.42,1.14,sea,r*1.23,8,rock)
  for(const [b,width,thick,paint] of [[-.32,2.54,.21,brass],[-.11,2.42,.25,ink],
    [.14,2.28,.27,'#65828b'],[.33,2.03,.074,gold],[h-.49,2.14,.13,sea],
    [h-.36,2.23,.08,brass],[h-.2,2.35,.23,'#659596'],[h,2.66,.13,ink],[h+.102,2.7,.045,gold]]){
    box(x,b,z,width*r,thick,width*r,paint,rock)
  }
  for(const s of sides){
    const u=x+s*r*.65
    post(u,h*.5-.064,z+.81*r,.145,h-.79,'#8ba4ab',.138,7,rock)
    post(u,.54,z+.81*r,.22,.27,sea,.17)
    post(u,h-.6,z+.81*r,.17,.27,brass,.23)
    beam([u,h-.61,z],[x+s*1.24*r,h-.09,z],.16,'#7b8190',r*1.45,rock)
  }
  const f=z+1.09*r
  if(flags){
    const len=min(h-1.8,3.54)
    sprite(x,h-.69-len*.5,f,len*.38,len,falling)
    beam([x-r,h-.65,f],[x+r,h-.65,f],.057,gold)
  }
  box(x,1.14,f,.49,.31,.51,sea)
  post(x,1.37,f,.248,.19,brass,.167)
  post(x,1.72,f,.153,.53,ember,.21,6)
  post(x,2.036,f,.29,.18,'#264950',.101,6)
  post(x,2.18,f,.083,.16,gold,.04)
  glow(x,1.74,f+.173,2.88,'#ff9e3b',.96)
  for(const s of sides)sprite(x+s*.93*r,h-.55,z+r*1.39,.89,1.38,kelp)
}
function belfry(k){
  const {box,beam,glow,sprite,kelp,rock,rr}=k
  const z=-30.75,y=4.77
  box(0,y,z-.77,22,15,1.24,'#213651',rock)
  sprite(0,y,z+.09,6.64,6.64,windowPlate(k))
  for(let i=0;i<32;i++){
    const a=i*PI/16,b=(i+1)*PI/16
    const p=(t,r,h)=>[r*cos(t),y+r*sin(t),z+h]
    beam(p(a,3.37,.14),p(b,3.37,.14),.146,brass,.18)
    beam(p(a,3.55,.14),p(b,3.55,.14),.08,gold,.12)
    if(i%2===0){
      const q=p(a,3.87,.121)
      beam(p(a-.074,3.557,.15),q,.113,sea)
      beam(p(a+.074,3.557,.15),q,.113,sea)
      beam(p(a,3.39,.22),q,.049,edge)
    }
  }
  arch(k,0,y,z+.17,3.98,.47,.46,'#768893')
  glow(0,y,z+.26,9.5,'#ff8933',.62)
  glow(0,y,z+.25,3.15,'#ffaf4e',1.8)
  for(const s of sides){
    pillar(k,s*4.82,z+.19,7,.76,true)
    pillar(k,s*8.45,z+.55,5.61,.66,false)
    const u=s*6.7
    arch(k,u,4.56,z+.48,1.31,.22,.34,sea)
    for(let i=-4;i<=4;i++){
      box(u+i*.27,2.09,z+.068,.19,5.28,.081,'#2c766e')
      if(i%2===0)box(u+i*.27,2.09,z+.12,.035,5.28,.041,gold)
    }
    for(let j=0;j<10;j++)sprite(u+rr(-1,1),4.9,z+.62,1,rr(.86,2.34),kelp)
  }
}
function outerWalls(k){
  const {box,post,beam,glow,rr,pick,rock,sprite,kelp}=k
  // The side galleries are open to the water at their feet. Behind them
  // one can just make out the much narrower arches of an older waterway.
  for(const s of sides){
    for(const x of [8,17.87,21.7])pillar(k,x*s,-4.42,6.96,.91,x!==8)
    const x=13*s
    arch(k,x,1.82,-4.24,3.96,.59,1.04,'#859399')
    arch(k,x,1.82,-4.04,3.71,.16,.9,brass)
    arch(k,x,1.82,-4.018,3.61,.089,.83,sea)
    box(x,6.91,-4.63,10,.36,1.13,ink,rock)
    for(let i=-4;i<=4;i++)beam([x+i,6.82,-4.59],[x+i*.75,6.14,-4.59],.135,brass,.81)
    for(const col of [9.4,12.8,16.2,19.6]){
      const u=col*s
      box(u,4.37,-8.47,.64,12.4,.93,'#314958',rock)
      box(u,2.29,-8.47,.83,.25,1.13,'#807861')
      arch(k,u+1.7*s,2.29,-8.07,1.39,.3,.8,'#53606c',13)
      for(let j=0;j<4;j++)sprite(u+rr(-.64,.64),1.93,-7.7,.79,rr(.79,1.67),kelp)
      for(let i=0;i<5;i++){
        const v=u+s*(.63+i*.49)
        box(v,1.12,-9.48,.166,5.17,.11,'#42656f')
      }
      glow(u+s*1.76,1.15,-8.86,6,'#28acca',.85)
    }
    for(let i=0;i<16;i++){
      const u=x+rr(-5,5)
      sprite(u,6.5,-4,1.06,rr(.65,2.36),kelp)
    }
    // Collapse toward the centre shaft. Leave daylight around the
    // hanging counterweights and a view straight down the chain.
    for(const [u,v,h] of [[6.37,-2.13,3.12],[5.1,-5.28,1.84],
      [19.83,1.24,4.8],[20.43,6.5,8.63],[4.73,12.65,4.79],
      [8.2,8.84,1.82],[8.23,-17.76,6.72],[8.57,-24.11,5.84]]){
      pillar(k,u*s,v,h,.68,h>4.1)
    }
    for(let i=0;i<58;i++){
      const v=rr(-32,18),u=s*(v<-10?rr(13,17):v>10?rr(9,17):rr(22,25))
      const h=v>10?rr(2.2,2.98):rr(3,16),r=rr(.8,2)
      post(u,h*.5-2,v,r*1.8,h,pick(['#263555','#3e4866','#253f51']),r*.71,6,rock)
      if(i%3===0)post(u,h*.5-1.91,v,r*.87,h,'#5e8a8d',r*.36,5,rock)
    }
  }
}
export function drawArchitecture(kit,T,keep,stage,plan){
  const k={...kit,...plates(kit),seal:compass(kit)}
  for(const p of plan)footing(k,p)
  rails(k)
  outerWalls(k)
  belfry(k)
}
