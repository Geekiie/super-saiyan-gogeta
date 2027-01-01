// Seen from the Vey lookout. Three banks of hand-placed watch towers sit
// at different depths, with a canal of sky between the lower terraces.
const {PI,sin,cos,abs,floor,round,max,min,sqrt}=Math
const TAU=2*PI
const brass='#d39442',bright='#ffe593',shade='#67403f',bronze='#995436',teal='#215264',indigo='#191b39'
function station(k,t) {
  const {box,beam,quad,post,frame,glow,random,rr}=k
  const x=20,z=-29.8,y=t.ground(x,z)
  random(7552)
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
  station(k,t)
  return vista(k,pass)
}
