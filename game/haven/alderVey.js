// Seen from the Vey lookout. Three banks of hand-placed watch towers sit
// at different depths, with a canal of sky between the lower terraces.
const {PI,sin,cos,abs,floor,round,max,min,sqrt}=Math
const TAU=2*PI
const brass='#d39442',bright='#ffe593',shade='#67403f',bronze='#995436',teal='#215264',indigo='#191b39'
function station(k,t) {
  const {box,beam,quad,post,frame,glow,random,rr}=k
  const x=20,z=-29.8,y=t.ground(x,z)
  random(7552)
  const signals=[]
  for(let i=-10;i<=10;i++) {
    const a=i*.62,u=x+a,v=z-.82+.053*a*a
    const g=t.ground(u,v)
    if (i%4===0) {
      post(u,g+.12,v,.185,1.62,shade,.15,7)
      post(u,g+.86,v,.17,.13,brass,.17,7)
      post(u,g+1,v,.134,.16,teal,.046,7)
    }
    if(i<10){
      const b=a+.62,q=z-.82+.053*b*b
      for (const h of [.28,.69]) beam([u,g+h,v],[u+.62,t.ground(u+.62,q)+h,q],.087,shade)
    }
    if (abs(i)===9) {
      post(u,g+1.48,v,.086,3.52,teal,.062,6)
      for (const h of [1.28,2.76,3.15]) post(u,g+h,v,.112,.12,brass,.1,6)
      post(u,g+3.29,v,.132,.26,bright,.01,6)
      const dir=Math.sign(i)
      const cloth=(X,Y)=>[u+dir*X,g+Y,v+.082]
      for(let j=0;j<8;j++){
        const a=j*.217,b=a+.217
        const upper=d=>3.06-.26*d+.09*sin(4*d)
        const lower=d=>1.54+.5*d+.09*sin(4*d)
        const p=(d,r)=>cloth(d,upper(d)*r+lower(d)*(1-r))
        for (const [lo,hi,col] of [[.94,1,bright],[.59,.94,'#ad343d'],[.46,.59,brass],[.08,.46,'#983748'],[0,.08,shade]])
          quad(p(a,lo),p(b,lo),p(b,hi),p(a,hi),col,null,null,[a*.14,b*.14,b*.14,a*.14])
      }
      const colors=['#46bfd2','#db6f39','#fff0bd']
      const pennant=k.island('Vey · supper signal',()=>{
        for(let j=0;j<3;j++) {
          const a=-.47*j,b=-.47*(j+1)
          const top=2.68-j*.19,low=top-.52
          quad(cloth(a,low),cloth(b,low-.19),cloth(b,top-.19),cloth(a,top),colors[j],null,null,
            [-dir*a*.09,-dir*b*.09,-dir*b*.09,-dir*a*.09])
          quad(cloth(a,low),cloth(b,low-.19),cloth(b,low-.13),cloth(a,low+.06),brass,null,null,
            [-dir*a*.09,-dir*b*.09,-dir*b*.09,-dir*a*.09])
        }
      })
      signals.push(pennant)
      glow(u,g+2.93,v,1.34,'#ffcb63',.38)
    }
  }
  frame(x,y,z,0,1,()=>{
    for (const [height,r,h,col,top] of [
      [-.16,.8,.85,indigo,.67],[.24,.725,.1,brass,.72],[.42,.53,.27,teal,.48],
      [.58,.61,.055,bright,.61],[.65,.61,.11,bronze,.29],[.89,.24,.53,teal,.17],
      [1.08,.28,.17,bright,.23],[1.26,.36,.22,shade,.38],[1.4,.49,.08,brass,.51]
    ]) post(0,height,0,r,h,col,top,14)
    function hoop(r,tilt,col,w,a=0) {
      frame(0,2,0,a,1,()=>{
        const pt=i=>[cos(i*TAU/22)*r,sin(i*TAU/22)*r*cos(tilt),sin(i*TAU/22)*r*sin(tilt)]
        for (let i=0;i<22;i++) beam(pt(i),pt(i+1),w,i%3===0?bright:col)
      })
    }
    hoop(.66,.36,brass,.057)
    hoop(.63,1.31,teal,.087,.24)
    hoop(.61,.53,bronze,.048,1.22)
    beam([-.25,1.23,.21],[.25,2.8,-.21],.073,bronze)
    post(0,2,0,.185,.28,bright,.175,10)
    glow(0,2,.2,1.76,'#ffd771',.87)
    for(let i=0;i<12;i++)frame(0,0,0,i*TAU/12,1,()=>{
      box(0,.422,.515,.083,.21,.052,i%3===0?bright:brass)
    })
  })
  // Chalk survey marks follow the steep northeastern climb.
  for (const [x,z,d] of [[12,-20,.88],[13.6,-21.4,.88],[17,-22.95,1.48],[19.2,-24.8,.19],[19.71,-26.4,.19]]){
    for(let j=0;j<3;j++) {
      const a=x+sin(d)*j*.275,b=z-cos(d)*j*.275
      const length=rr(.56,.83)
      const pt=side=>{
        const u=a+cos(d)*side*length,v=b+sin(d)*side*length
        return [u,t.ground(u,v)+.028,v]
      }
      beam(pt(-1),pt(1),.094,j===0?'#cfad87':'#97856f',.204)
    }
  }
  return (time,{order})=>{
    signals[0].visible=order==='stew'||order==='bread'
    signals[1].visible=order==='pie'||order==='bread'
  }
}

function farWatch(k,t,{THREE:T,keep}) {
  const {box,post,tri,beam,quad,frame,island,texture,rr,pick}=k
  const amber='#ffc76f',eave='#94434a',deep='#343354',clay='#aa6d4f',sky='#97cfce'
  const tileMap=texture('The watch • peacock slate',96,84,c=>{
    k.random(61148)
    for(let j=0;j<7;j++)for(let i=-1;i<9;i++){
      const x=i*12+(j%2?6:0),y=j*12
      c.fillStyle='#192341'
      c.fillRect(x,y,12,12)
      c.fillStyle=pick(['#4878a4','#325678','#4f7289','#426286'])
      c.fillRect(x+1,y,11,10)
      c.fillStyle='#95bcbe'
      c.fillRect(x+2,y+9,9,1)
    }
  })
  const cliffs=texture('Vey • rain-carved chalk',192,256,c=>{
    k.random(1902)
    c.fillStyle='#aea7bc'
    c.fillRect(0,0,192,256)
    for(let i=0;i<740;i++) {
      const x=floor(rr(0,192)),y=floor(rr(0,256)),w=floor(rr(1,9)),h=floor(rr(15,151))
      c.fillStyle=pick(['#24294b49','#455c7241','#1d49482f','#cbc0c652','#fcd3bc42'])
      c.fillRect(x,y,w,h)
      c.fillRect(x,y-256,w,h)
      if(i%7===4) {
        c.fillStyle='#ffebc68a'
        c.fillRect(x,y,w+9,2)
        c.fillStyle='#101641ad'
        c.fillRect(x,y+2,w+9,3)
      }
    }
  })
  const lamplight=texture('Vey • lamplight',128,96,c=>{
    const grad=c.createRadialGradient(61,83,3,66,74,84)
    grad.addColorStop(0,'#ffffc0')
    grad.addColorStop(.4,'#ffcd67')
    grad.addColorStop(1,'#bf4a27')
    c.fillStyle=grad
    c.fillRect(0,0,128,96)
    for(let j=0;j<25;j++) {
      const u=floor(rr(0,127)),v=floor(rr(0,32))
      c.fillStyle=j%2?'#ffde834a':'#90203426'
      c.fillRect(u,v,3,96)
    }
  })
  function child(id) {
    const ink={
      '#':'#211937',h:id?'#7b3d35':'#302038',H:id?'#db7b46':'#5c3249',
      a:id?'#954142':'#235264',b:id?'#e07547':'#377d95',s:'#cf7255',f:'#ffc483',
      w:'#ffffc7',x:'#8d3945',y:'#e6a548',k:'#60568d'
    }
    const rows=[
      '     ######     ',
      '    #bbbbba#    ',
      '   #bbwbbbba#   ',
      '   #aaaayyaa#   ',
      '  #bbbbbbbbba#  ',
      '  #aaaaaaaaaa#  ',
      '   #HH#hHhHH#   ',
      '   #hhffhffh#   ',
      '   #hf#ff#fh#   ',
      '   #sffffffs#   ',
      '    #ssffss#    ',
      '   #yyxxxxxy#   ',
      '   #xxyyyyxx#   ',
      '  #abaxxxaaba#  ',
      '  #bbayxyaabb#  ',
      '  #babxbbybba#  ',
      '  #yaabyybaay#  ',
      '  #ys#byyba#s#  ',
      '   ##abyybaa#   ',
      '    #abyyba#    ',
      '    #yy##yy#    ',
      '    #kk##kk#    ',
      '   #kkk##kkk#   ',
      '   ####  ####   '
    ]
    return texture('Vey • child '+id,16,24,c=>{
      for(const [y,row] of rows.entries())for(let x=0;x<16;x++){
        if(!ink[row[x]])continue
        c.fillStyle=ink[row[x]]
        c.fillRect(x,y,1,1)
      }
    })
  }
  const figures=[child(0),child(1)]
  // The island sits between the two parallax coasts and the walkable
  // ridge. Keep it in the fog pass so it comes into focus at the summit.
  const X=11.5,Z=-55,Y=14.4
  const warm=[],people=[],meals=[]
  const lightbox=(name,draw)=>{
    const group=island(name,draw)
    for (const child of group.children) {
      const mat=keep(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,map:child.material.map,alphaTest:.46}))
      child.material=mat
    }
    return group
  }
  k.random(14771)
  const station=island('House at the far watch',()=>frame(X,Y,Z,0,1,()=>{
    // Split chalk, hung with blue pennants and a weathered wooden gallery.
    for(let i=0;i<11;i++) {
      const a=i*TAU/11,x=3.55*cos(a),z=2.63*sin(a)
      post(x,-8.9,z,rr(.31,1.36),rr(16.45,17.2),pick(['#9a799a','#cda1a3','#809bb4']),rr(1.54,2.4),6,cliffs)
    }
    post(0,-5.86,0,3.1,10.79,'#695e88',4.5,9,cliffs)
    post(0,-.54,0,4.37,.6,'#6a7681',4.13,9)
    box(0,-.18,0,8.2,.38,6.64,deep)
    box(0,.07,0,8.37,.14,6.73,amber)
    box(0,2.1,-.16,6.32,4.12,4.78,'#e5ad7b')
    for(let j=0;j<41;j++){
      const a=j*.277+1.74,x=rr(-1.2,1.2)+3.6*cos(a),z=rr(-.4,.4)+3.29*sin(a)
      const r=rr(.27,.83),h=rr(.17,.57)
      post(x,-.34-h,z,r,h,pick(['#326354','#4b7863','#6f9658']),r*.74,7)
      if(j%2===0) {
        const v=rr(.98,3.91)
        tri([x-r*.39,-.42,z],[x+r*.44,-.42,z],[x+.22,-v,z+.41],'#4c8567')
      }
    }
    for(const sign of [-1,1]) {
      // Two ridgelines project over the children at the shutters.
      for(const [r,h,d] of [[3.66,4,2.99],[1.8,5.31,2.67]]) {
        const xx=v=>r*v*sign
        const A=[0,h+2.47,-d],B=[xx(1),h,-d],C=[xx(1),h,d],D=[0,h+2.47,d]
        quad(B,C,D,A,'#c5c3df',tileMap,[2.64,1.94])
        beam(C,D,.244,eave)
        beam(C.map((v,i)=>i===1?v-.16:v),D.map((v,i)=>i===1?v-.16:v),.092,amber)
        beam(B,C,.217,brass)
        tri([0,h,d-.19],[0,h+2.47,d-.19],[xx(1),h,d-.19],shade)
        beam([0,h+2.09,d+.03],[xx(.84),h,d+.03],.098,clay)
        for(let j=0;j<6;j++) {
          const q=j/6
          beam([xx(q),h+2.47*(1-q),d],[xx(q),h-.14,d],.087,bronze)
        }
      }
      for(const i of [1,2,3])box(i*sign,2.09,2.29,.15,4.04,.17,shade)
      const u=2.52*sign
      box(u,2.3,2.45,.72,2.07,.08,deep)
      box(u,2.21,2.51,.13,2.13,.13,teal)
      for(const h of [1.43,2.29,3.16])box(u,h,2.55,.82,.087,.1,bronze)
      box(1.96*sign,2.39,2.49,.32,2.48,.2,eave)
      for (const h of [1.64,2.29,2.94]) box(1.96*sign,h,2.64,.38,.12,.08,brass)
      box(3.75*sign,.86,2.97,.17,1.63,.22,shade)
      box(3.75*sign,1.69,2.97,.21,.18,.28,amber)
      beam([1.31*sign,-2.62,2.54],[3.72*sign,-.29,2.94],.28,shade)
      for(let j=0;j<3;j++){
        const p=[sign*(j*.46+2.48),-.21,3.36]
        tri(p,[p[0]+.44,p[1],p[2]],[p[0]+.2,-rr(.96,2.52),3.36],j%2?brass:teal)
      }
    }
    for(const h of [.37,1.09,3.64,4.07])box(0,h,2.36,6.74,.163,.112,clay)
    for(let j=0;j<20;j++) {
      const a=j*TAU/20,b=(j+1)*TAU/20
      const p=(a,r,z)=>[sin(a)*r,4.87+cos(a)*r,z]
      tri(p(a,.72,3.1),p(b,.72,3.1),[0,4.87,3.1],teal)
      quad(p(a,.72,3.12),p(b,.72,3.12),p(b,.59,3.12),p(a,.59,3.12),j%2?brass:amber)
      if(j%5===0)tri(p(a,.56,3.13),p(a+.45,.21,3.13),p(a-.45,.21,3.13),amber)
    }
    box(0,4.87,3.14,.17,.17,.035,bright)
    box(0,2.33,2.48,3.58,2.39,.11,deep)
    box(0,1.17,2.57,3.77,.15,.49,brass)
    box(0,3.52,2.57,3.77,.17,.49,teal)
    for (const x of [-2.75,-1.17,1.17,2.75])box(x,.49,3.18,.107,.83,.13,teal)
    for (const h of [.42,.92])box(0,h,3.19,7.64,.094,.134,clay)
    post(0,7.89,.45,.141,3.73,brass,.062,7)
    post(0,9.76,.45,.176,.44,amber,.001,7)
    quad([0,9.62,.46],[-1.72,9.44,.46],[-1.33,9.08,.46],[0,8.71,.46],eave,null,null,[0,.12,.12,0])
    // Stooped flue, with iron bands below the flared lip.
    box(-2.21,5.21,-1,.66,3.49,.76,deep)
    for(const h of [6.11,6.81,7])box(-2.21,h,-1,.83,.13,.91,h===7?brass:bronze)
    post(3.4,1.84,2.72,.125,3.64,bronze,.113,7)
    post(3.4,3.58,2.72,.237,.46,brass,.145)
    warm.push(lightbox('Watch lamps',()=>{
      k.sprite(0,2.29,2.55,3.23,2.23,lamplight)
      for(const s of [-1,1])box(s*2.52,2.27,2.49,.65,1.8,.024,'#ffa348')
    }))
    people.push(lightbox('The caller',()=>k.sprite(-.45,2.14,2.7,1.56,2.34,figures[0])))
    people.push(lightbox('A second helping',()=>k.sprite(.81,1.94,2.7,1.19,1.78,figures[1])))
    for(const dish of ['stew','pie','bread']) {
      meals.push({dish,model:island('Supper • '+dish,()=>{
        const n=dish==='stew'?1:2
        for(let i=0;i<n;i++)frame((i-(n-1)*.5)*.87,1.22,3.03,0,1,()=>{
          post(0,.12,0,.15,.19,sky,.39,8)
          post(0,.24,0,.39,.087,amber,.39,8)
          if(dish==='bread') post(0,.38,0,.33,.24,bright,.23,8)
          else if(dish==='pie')post(0,.37,0,.32,.13,clay,.33,8)
          else post(0,.33,0,.36,.18,teal,.43,8)
        })
      })})
    }
  }))
  // The wrist, sleeve and spoon turn as a single hinge on the left elbow.
  const spoon=island('The supper call',()=>{
    beam([0,0,0],[-.45,.25,0],.21,deep)
    beam([-.45,.27,0],[-.75,.96,0],.077,shade)
    post(-.75,.98,0,.143,.41,teal,.21,7)
  })
  spoon.position.set(X-.86,Y+1.86,Z+2.95)
  const x=20-.62*9,z=-30.62+.053*(x-20)**2
  const start=[x,t.ground(x,z)+3.01,z],end=[X+3.4,Y+3.61,Z+2.72]
  function at(u,sag) {
    const p=start.map((v,i)=>v+(end[i]-v)*u)
    p[1]-=sag*4*u*(1-u)
    return p
  }
  const cable=[3.74,.81].map((sag,i)=>island(i?'Watch line • taut':'Watch line • slack',()=>{
    for(let j=0;j<18;j++)beam(at(j/18,sag),at((j+1)/18,sag),.053,shade)
  }))
  for (let j=0;j<4;j++)post(x,start[1]-.51-j*.154,z,.097,.059,bright,.097)
  const hand=island('The second hand',()=>{
    beam([X+.84,Y+1.17,Z+2.89],[X+.67,Y+1.92,Z+2.89],.235,eave)
    beam([X+.67,Y+1.92,Z+2.89],[X+.39,Y+2.21,Z+2.89],.149,clay)
    beam([X+.39,Y+2.21,Z+2.89],[X+.09,Y+2.16,Z+2.89],.126,'#ffce8b')
  })
  const basket=island('The supper basket',()=>{
    for(const s of [-1,1])beam([0,0,0],[s*.36,-.61,0],.053,shade)
    for(let i=0;i<5;i++)post(0,-1.09+.107*i,0,.34+i*.04,.114,i%2?bronze:brass,.38+i*.04,9)
    post(0,-.62,0,.54,.072,deep,.52,9)
    post(0,-.56,0,.45,.07,eave,.46,9)
    post(0,0,0,.118,.14,amber,.1)
  })
  let progress
  return (time,view)=>{
    const active=!!view.siphon
    for(const piece of warm)piece.visible=active
    people[0].visible=active
    people[1].visible=active&&!!view.order
    spoon.visible=active&&!view.order
    spoon.rotation.z=view.reduceMotion?0:.41*sin(time*7.2)
    hand.visible=active&&!view.order
    hand.position.y=view.reduceMotion?0:.08*sin(time*4)
    people[0].position.y=view.reduceMotion?0:.021*sin(time*3.5)
    people[1].position.y=view.reduceMotion?0:.036*sin(time*3.7)
    for(const {dish,model} of meals) model.visible=view.order===dish
    cable[0].visible=!active
    cable[1].visible=active
    const target=view.served?.81:view.order?.51:.14
    if(!progress || view.reduceMotion)progress={at:time,value:target}
    const dt=min(.1,max(0,time-progress.at))
    progress.at=time
    progress.value+=min(.29*dt,max(-.29*dt,target-progress.value))
    basket.visible=active
    basket.position.set(...at(progress.value,.81))
    basket.rotation.z=view.reduceMotion?0:.097*sin(time*1.69)
    station.visible=Number.isFinite(view.z)&&view.z< -4
    spoon.visible=spoon.visible&&station.visible
    hand.visible=hand.visible&&station.visible
  }
}

function vista(k,{THREE:T,world,keep,uniforms}) {
  const {texture,rr,pick}=k
  const settings=[]
  function panel(id,z,y,w,h,draw,opaque=false) {
    const map=texture('Vey coast · '+id,1792,512,(g,w,h)=>{
      k.random(id*804+152)
      function rect(x,y,u,v,col) {
        g.fillStyle=col
        g.fillRect(floor(x),floor(y),max(1,round(u)),max(1,round(v)))
      }
      function gradient(y,height,stops) {
        const grad=g.createLinearGradient(0,y,0,y+height)
        for(const [i,color] of stops.entries()) grad.addColorStop(i/(stops.length-1),color)
        return grad
      }
      function orb(x,y,r,col) {
        for(let i=-r;i<=r;i++) {
          const d=sqrt(r*r-i*i)
          rect(x-d,y+i,2*d,1,col)
        }
      }
      function glow(x,y,r,col) {
        const grad=g.createRadialGradient(x,y,0,x,y,r)
        grad.addColorStop(0,col)
        grad.addColorStop(1,col.slice(0,7)+'00')
        g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2)
      }
      draw({g,rect,orb,glow,gradient,w,h})
    })
    map.wrapS=T.MirroredRepeatWrapping
    map.wrapT=T.ClampToEdgeWrapping
    map.magFilter=T.NearestFilter
    const mat=keep(new T.MeshBasicMaterial({map,fog:false,alphaTest:opaque?0:.49}))
    mat.onBeforeCompile=shader=>{
      shader.uniforms.skyLight=uniforms.daylight
      shader.uniforms.skyRain=uniforms.rain
      shader.uniforms.skyType={value:id}
      shader.fragmentShader='uniform float skyLight, skyRain, skyType;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',`
        vec3 art=texture2D(map,vMapUv).rgb;
        float night=1.-smoothstep(.09,.69,skyLight);
        float emission=smoothstep(.59,.98,art.r)*smoothstep(.32,.96,art.g);
        vec3 blue=mix(vec3(.013,.022,.078),vec3(.096,.21,.40),art.r);
        blue+=.052*art.rgb;
        if (skyType<1.5) {
          vec2 pt=(vMapUv-vec2(.4805,.578))*vec2(3.5,1.);
          float r=length(pt);
          float moon=1.-smoothstep(.029,.033,r);
          vec2 pix=floor(vMapUv*vec2(1792.,512.));
          float star=fract(52.982*fract(dot(pix,vec2(.06711056,.00583715))));
          blue+=vec3(.39,.75,1.)*(exp(-r*14.)*.41+moon*.76+.68*step(.9982,star)*step(.52,vMapUv.y));
        } else {
          blue+=vec3(1.,.72,.24)*emission*.66;
        }
        outgoingLight=mix(outgoingLight,blue,night);
        outgoingLight=mix(outgoingLight,vec3(.16,.21,.27)*(.51+skyLight),skyRain*.58);
        #include <opaque_fragment>`)
    }
    // Keep the painted horizon in the same place through the climb. A
    // player at either end of the fence can see far below the islands,
    // especially on a vertical display. Extend the sky and sea to the
    // edge of the frustum and mirror the coastline on very wide displays.
    const geo=keep(new T.PlaneGeometry(w*2,opaque?h*3:h))
    const uv=geo.getAttribute('uv')
    for(let i=0;i<uv.count;i++) {
      uv.setXY(i,(uv.getX(i)-.5)*2+.5,opaque?(uv.getY(i)-.5)*3+.5:uv.getY(i))
    }
    const mesh=new T.Mesh(geo,mat)
    mesh.name='Vey coast '+id
    mesh.position.set(20,y,z)
    world.add(mesh)
    settings.push(mat)
  }
  panel(1,-109,6,300,85,({g,rect,orb,glow,gradient,w,h})=>{
    rect(0,0,w,h,gradient(0,303,['#3f5282','#5a8bbd','#9bbcc2','#f5bd86','#ffefb6']))
    rect(0,292,w,220,gradient(292,220,['#fbcc91','#88b7c5','#4d8a9c','#2b5774']))
    for(let i=0;i<130;i++){
      const x=rr(0,w),y=rr(35,258),r=rr(7,44)
      const col=pick(['#ffe7a98b','#c38e9d58','#ffefcd66'])
      for(let j=0;j<7;j++) {
        const p=rr(-1,1),u=rr(.3,1.2)*r
        const X=x+p*r*2
        for(let m=0;m<u*.31;m++){
          const d=sqrt((u*.31)**2-m*m)*2.61
          rect(X-d,y-m,d*2,1,col)
        }
      }
    }
    const x=861,y=216
    glow(x,y,196,'#ffda8ded')
    glow(x,y,79,'#fff791ee')
    orb(x,y,17,'#fffde0')
    for(let j=0;j<600;j++){
      const u=rr(-250,250),v=rr(290,488)
      rect(x+u,v,rr(2,37),rr(1,3),abs(u)<27?'#ffe898db':pick(['#fff1d154','#2f717d33','#ffdcad38']))
    }
  },true)
  function coast(far) {
    return ({g,rect,orb,glow,gradient,w,h})=>{
      const top=far?'#906589':'#424e75',edge=far?'#dd9690':'#518493',sky=far?'#ffc592':'#cdae96'
      const cliff=gradient(142,160,[top,edge,sky])
      const offset=far?.76:0
      for(let i=0;i<w;i+=2) {
        const basin=min(1,abs(i-877)/139)
        const a=1+sin(i*.029+offset)+.46*cos(i*.083+offset)+.24*sin(i*.155)+.08*sin(i*.41)
        const y=(far?214:236)+61*(1-basin)-a*basin*24+rr(-2,2)
        const len=rr(41,78)
        rect(i,y,2,len,cliff)
        if(rr(0,1)<.37) rect(i,y,2,len*.57,'#ffcca936')
        if(rr(0,1)<.28) rect(i,y-rr(2,10),2,14,top)
      }
      // Edges of the inhabited shelves, crowned with towers for the
      // voyage home. The small windows are the same amber as Dunlin.
      function tower(x,y,r,H) {
        rect(x-r,y-H,r*2,H,top)
        rect(x-r,y-H,r*.52,H,edge)
        rect(x-r-2,y-H,r*2+4,4,top)
        for(let j=0;j<r*2;j++)rect(x-r-2+j/2,y-H-j,2*r-j+4,1,top)
        rect(x-1,y-H-2*r-6,1,10,top)
        for (let j=4;j<H-2;j+=8) for(let m=-1;m<=1;m+=2)rect(x+m*r*.48,y-H+j,1,4,'#ffd891')
      }
      for(const [x,y,r] of far?[[636,161,65],[795,171,37],[1064,159,63],[476,202,64],[1370,189,52]]:
        [[681,190,53],[944,199,41],[1133,182,63],[458,182,61],[1344,153,54]]) {
        rect(x-r*.72,y-4,r*1.44,7,top)
        for(let i=-r;i<=r;i+=2) {
          const lip=1-abs(i/r)
          rect(x+i,y+max(0,15-lip*61)+rr(-3,2),2,46+lip*71+7*sin(i*.42)+4*sin(i*2.61),cliff)
          if(i%5===0)rect(x+i,y+7,2,68,'#ffbf9545')
        }
        for(let j=-3;j<=3;j++)tower(x+j*r*.175,y,rr(3,6),rr(7,24)+(j===0?22:0))
        if (r>45) {
          for(let i=-15;i<12;i+=6) {
            rect(x+i,y+4,3,171,'#dde9cd8a')
            rect(x+i+2,y+6,1,151,'#fcedc5cf')
            for (let j=0;j<19;j++) {
              const offset=sin(j*2.62+i)
              rect(x+i+offset*j-4,y+167+j*.81,9+offset*6,2,'#efffeb9d')
            }
          }
        }
      }
      // Narrow high road between islands. Each arch is open to the sea.
      if(!far)for(let i=682;i<944;i+=22) {
        const y=235
        rect(i,y,23,4,top)
        rect(i+9,y+4,3,42,top)
        for(let j=0;j<8;j++)for(const s of [-1,1])rect(i+10+j*s,y+12-sqrt(64-(8-j)**2),2,j<3?8-j*2:2,top)
      }
    }
  }
  panel(2,-88,2,241,69,coast(true))
  panel(3,-69,2,182,52,coast(false))
  const day=new T.Color('#fff1df'),moon=new T.Color('#576998'),wet=new T.Color('#98afb3')
  return ()=>{
    const d=uniforms.daylight.value
    for(const mat of settings)mat.color.lerpColors(moon,day,d).lerp(wet,uniforms.rain.value*d*.8)
  }
}
export function buildVey(k,t,pass) {
  const signal=station(k,t)
  const watch=farWatch(k,t,pass)
  const sky=vista(k,pass)
  return (time,view)=>{
    sky()
    watch(time,view)
    signal(time,view)
  }
}
