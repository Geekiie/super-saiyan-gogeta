// Reedwake Causeway, once the toll gate of the submerged road.
// The fight lives in metres, +Y up. Draw art at ~44 texels/metre on the
// causeway. Distant ridges and clouds are separate, softer painted layers.
const {PI,sin,cos,abs,max,min,floor,hypot,pow}=Math
const tau=2*PI
const clamp=x=>max(0,min(1,x))

export function createCauseway(ctx) {
  const {THREE:T,renderer}=ctx
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(37,1,.05,170)
  const world=new T.Group()
  scene.add(world)
  scene.background=new T.Color('#131735')
  let seed=26153
  function rand(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
  const rr=(a,b)=>a+(b-a)*rand()
  const pick=arr=>arr[floor(rand()*arr.length)]
  const ip=(v,w,t)=>v.map((n,i)=>n+(w[i]-n)*t)
  const resources=new Set(),keep=obj=>(resources.add(obj),obj)
  const clock={value:0}
  // Strike impulses make the old landing answer the player. The two big
  // bells have different weights. Each behaves as a damped pendulum.
  const peal={value:new T.Vector2()},wake={value:0},waveAge={value:8}
  const momentum=new T.Vector2()
  function mesh(geo,mat,root=world) {
    const m=new T.Mesh(keep(geo),keep(mat))
    root.add(m)
    return m
  }
  function plane(w,h,x,y,z,mat) {
    const m=mesh(new T.PlaneGeometry(w,h),mat)
    m.position.set(x,y,z)
    return m
  }
  function canvas(w,h,paint,smooth=false) {
    const layer=document.createElement('canvas')
    layer.width=w;layer.height=h
    // These canvases are authored once, read back and uploaded. Keeping
    // the paint calls on the CPU avoids a GPU readback during hot reload.
    const c=layer.getContext('2d',{willReadFrequently:true})
    c.imageSmoothingEnabled=false
    paint(c,w,h)
    const map=keep(new T.CanvasTexture(layer))
    map.colorSpace=T.SRGBColorSpace
    map.magFilter=smooth?T.LinearFilter:T.NearestFilter
    map.minFilter=T.LinearMipmapLinearFilter
    return map
  }
  const flat=(map,transparent=false)=>new T.MeshBasicMaterial({map,transparent,depthWrite:!transparent})
  function rect(c,x,y,w,h,col) {
    c.fillStyle=col
    c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
  }
  function path(c,pts,col,stroke=0) {
    c.beginPath()
    for (const p of pts)c.lineTo(...p)
    if(stroke) {
      c.strokeStyle=col;c.lineWidth=stroke;c.stroke()
    } else {
      c.closePath();c.fillStyle=col;c.fill()
    }
  }
  function circle(c,x,y,r,col,width=0) {
    c.beginPath();c.arc(x,y,r,0,tau)
    if(width) {c.strokeStyle=col;c.lineWidth=width;c.stroke()}
    else {c.fillStyle=col;c.fill()}
  }
  function fade(c,x,y,r,...cols) {
    const g=c.createRadialGradient(x,y,0,x,y,r)
    cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v))
    rect(c,x-r,y-r,r*2,r*2,g)
  }
  function gradient(c,x,y,xx,yy,...cols) {
    const g=c.createLinearGradient(x,y,xx,yy)
    cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v))
    return g
  }
  function grain(c,w,h,a) {
    const img=c.getImageData(0,0,w,h)
    for(let i=0;i<img.data.length;i+=4) {
      const v=rr(-a,a)
      img.data[i]+=v;img.data[i+1]+=v;img.data[i+2]+=v
    }
    c.putImageData(img,0,0)
  }

  // Layered cloudbanks and the light source share a distant plane. This
  // gives the water a real reflected sky when seen at low angles.
  const sky=canvas(1536,512,(c,w,h)=>{
    const x=766,y=221
    rect(c,0,0,w,h,gradient(c,0,65,0,306,'#433865','#916280','#df837e','#ffae72','#ffdb8f','#fff1a9','#fbc58c'))
    function cloud(cx,cy,r) {
      const puff=[]
      for(let i=0;i<13;i++) {
        const p=rr(-1,1)
        puff.push([cx+p*r*2.4,cy,rr(.16,.57)*r*(1.15-p*p*.55)])
      }
      for(const [offset,color] of [[0,'#ffc989'],[1.55,'#db7772'],[4.8,'#a85873'],[8,'#765473']]){
        for(const [u,v,s] of puff) {
          const rx=s*2.6, ry=s*.64
          for(let dy=-ry;dy<=ry;dy++) {
            const dx=rx*Math.sqrt(max(0,1-dy**2/(ry**2)))
            rect(c,u-dx,v+dy-offset,dx*2,2,color)
          }
        }
      }
    }
    for(let i=0;i<64;i++)cloud(rr(260,1230),rr(73,215),rr(6,38))
    for(let i=0;i<270;i++) {
      const u=rr(290,1210),v=rr(160,285)
      rect(c,u,v,rr(1,85),rr(.5,3),pick(['#ffdcac4a','#ff916844','#fff0b499']))
    }
    fade(c,x,y,230,'#fffad1','#ffe18ac9','#ffbb6766','#ffba5600')
    fade(c,x,y,83,'#ffffea','#ffffc2ed','#ffff8b3b','#ffdb7000')
    circle(c,x,y,23,'#fffde0')
    for(let i=0;i<20;i++)rect(c,x+rr(-86,14),y+rr(-8,33),rr(25,72),rr(.5,1.75),'#ffd595b8')
    grain(c,w,h,2)
  })
  // Carry the dusk gradient all the way to the zenith in tall windows.
  // Also keep the world seed for layout independent of this sky detail.
  const savedSkySeed=seed
  const zenith=canvas(512,256,(c,w,h)=>{
    rect(c,0,0,w,h,gradient(c,0,0,0,h,'#131735','#19193a','#433865'))
    for(let i=0;i<281;i++){
      const x=rr(0,w),y=rr(8,h-8)
      rect(c,x,y,1,1,pick(['#ffe0b45c','#ffaa7547','#ffe1bb59','#fffad998']))
      if(i%8===0)fade(c,x,y,3,'#ffe2ac5c','#ffe7ab00')
    }
  })
  seed=savedSkySeed
  function backdrop(map,w,h,y,z,alphaTest=0) {
    // Extra width is behind the highway, except on ultrawide monitors.
    map.wrapS=T.MirroredRepeatWrapping
    map.repeat.x=2.1
    map.offset.x=-.55
    const mat=flat(map)
    mat.alphaTest=alphaTest
    plane(w*2.1,h,0,y,z,mat)
  }
  backdrop(zenith,246,84,87.8,-114.05)
  backdrop(sky,252,84,3.9,-114)
  // Notches and narrow hanging ridges break up the silhouettes of the
  // terraced islands. Each ridge has its own distance for camera parallax.
  function ridge(z,base,scale,colors) {
    const map=canvas(1232,196,(c,w,h)=>{
      const steps=[]
      const line=x=>base+scale*(abs(x/w-.5)*2.4+.28*sin(x*.025)+.13*sin(x*.082)+.10*cos(.051*x))
      for(let i=0;i<w;i+=3) {
        const y=152-line(i)+rr(-2,2)
        steps.push([i,y])
        rect(c,i,y,4,h,gradient(c,0,y,0,h,colors[0],colors[1]))
        if(rand()<.44)rect(c,i,y,rr(1,4),rr(4,50),'#ffc99230')
        if(i>4 && rand()<.11 && abs(i-w*.5)>60) {
          const v=rr(9,24)
          rect(c,i,y-v,4,v+5,colors[0])
          path(c,[[i-1,y-v],[i+2,y-v*1.7],[i+5,y-v]],colors[0])
        }
      }
      for(let i=0;i<200;i++) {
        const [x,y]=pick(steps)
        rect(c,x,y+rr(5,26),rr(5,18),1,'#ffd7a630')
      }
      fade(c,w/2,125,127,'#ffe99edb','#ffcd811a','#ffd88400')
      // Discard the sun wash outside the silhouette.
      c.globalCompositeOperation='destination-in'
      path(c,[[0,h],...steps,[w,h]],'#fff')
    })
    const W=(12-z)*1.82
    const H=W*196/1232
    backdrop(map,W,H,H*.5-2,z,.48)
  }
  ridge(-86,-2,67,['#c87173','#fbc388'])
  ridge(-58,-4,68,['#795575','#f1a17c'])
  ridge(-41,-12,72,['#45466b','#e08c71'])

  // Static architectural elements use one merged mesh. Every face carries
  // hand-picked pigment, distance haze, mortar grain and local occlusion.
  const rgb=h=>[(h>>16)/255,((h>>8)&255)/255,(h&255)/255]
  const warm=rgb(0xffe099),far=rgb(0xf89876)
  const lightWindows=[]
  function buildSurface(flex=false,resonant=false) {
    const pos=[],col=[],strength=[],ids=[],axes=[]
    let pivot=null
    function vert(p,paint,dim=1,bend=0) {
      pos.push(...p)
      const glow=clamp(1-abs(p[0])/(5-p[2]*.22))
      const fog=clamp((-p[2]-3)/49)
      const blend=pow(fog,.79)*(.51+.33*glow)
      for(let i=0;i<3;i++) {
        const shade=typeof paint==='number'?((paint>>(16-8*i))&255)/255:paint[i]
        const air=far[i]+(warm[i]-far[i])*glow
        const fogged=shade*dim
        col.push(fogged+(air-fogged)*blend)
      }
      if(flex)strength.push(bend)
      if(resonant)axes.push(pivot?.[0]??0,pivot?.[1]??0)
    }
    function quad(p,a,b,d,color,dim=1,bend=0) {
      const n=pos.length/3
      vert(p,color,dim);vert(a,color,dim)
      vert(b,color,dim,bend);vert(d,color,dim,bend)
      ids.push(n,n+1,n+2,n,n+2,n+3)
    }
    function tri(p,a,b,color,dim=1,bend=0,root=0) {
      const n=pos.length/3
      vert(p,color,dim,root);vert(a,color,dim,root);vert(b,color,dim,bend)
      ids.push(n,n+1,n+2)
    }
    function line(a,b,w,c,dim=1,bend=0,root=0) {
      const dx=b[0]-a[0],dy=b[1]-a[1]
      const k=w*.5/(hypot(dx,dy)||.001)
      const edge=(p,d)=>[p[0]+dy*k*d,p[1]-dx*k*d,p[2]]
      quad(edge(a,-1),edge(a,1),edge(b,1),edge(b,-1),c,dim,bend)
      if(flex&&root)strength[strength.length-4]=strength[strength.length-3]=root
    }
    function box(x,y,z,w,h,d,c,k=1) {
      const a=x-w*.5,b=x+w*.5,l=y-h*.5,u=y+h*.5,r=z-d*.5,f=z+d*.5
      const A=[a,l,f],B=[b,l,f],C=[b,u,f],D=[a,u,f],E=[a,l,r],F=[b,l,r],G=[b,u,r],H=[a,u,r]
      quad(A,B,C,D,c,k)
      quad(B,F,G,C,c,k*(x<0?1.24:.76))
      quad(E,A,D,H,c,k*(x>0?1.24:.76))
      quad(D,C,G,H,c,k*1.52)
      quad(E,F,B,A,c,k*.62)
    }
    function done() {
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
      geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
      if(flex)geo.setAttribute('wind',new T.Float32BufferAttribute(strength,1))
      if(resonant)geo.setAttribute('hook',new T.Float32BufferAttribute(axes,2))
      geo.setIndex(ids)
      // The geometry now owns packed typed arrays. Drop the temporary
      // JS builders before constructing the remaining scenery.
      pos.length=col.length=strength.length=ids.length=axes.length=0
      const material=new T.ShaderMaterial({
        uniforms:{clock,peal},side:T.DoubleSide,
        vertexShader:`
          attribute vec3 color;
          ${flex?'attribute float wind;':''}
          ${resonant?'attribute vec2 hook; uniform vec2 peal;':''}
          uniform float clock;
          varying vec3 pigment,point;
          void main(){
            vec3 p=position;
            ${flex?'p.x+=wind*(.72*sin(p.x*1.6+clock*2.3+p.z*1.9)+.27*cos(clock*3.5+p.x*4.));':''}
            ${resonant?`
            if (hook.y>0.) {
              float dir=sign(hook.x);
              float a=(dir<0.?peal.x:peal.y)*dir+.026*sin(clock*2.56+hook.x*1.37);
              p.xy=hook+mat2(cos(a),sin(a),-sin(a),cos(a))*(p.xy-hook);
            }`:''}
            point=position; pigment=color;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          }`,
        fragmentShader:`
          varying vec3 pigment,point;
          float grain(vec3 x) {
            vec3 p=fract(x*.1031);
            p+=dot(p,p.yxz+33.33);
            return fract((p.x+p.y)*p.z);
          }
          void main(){
            vec3 tile=floor(point*vec3(27.,42.,27.));
            float speckle=grain(tile)*.077+grain(floor(tile*.4))*.088;
            float stain=grain(floor(tile*.23)+floor(tile*.57)*.01)*.064;
            vec3 c=pigment*(.86+speckle+stain);
            float sun=max(0.,1.-length((point.xy-vec2(0.,4.8))*vec2(.13,.17)));
            float occlusion=(1.-smoothstep(-1.1,1.23,point.y))*(1.-smoothstep(0.,3.,point.z));
            c=mix(c,c*vec3(.36,.54,.72),occlusion*.85);
            c+=vec3(.14,.085,.023)*sun*sun;
            float light=smoothstep(1.,5.,point.y+point.x*.53);
            c*=mix(vec3(.69,.78,.94),vec3(1.),light);
            c=mix(c,vec3(1.,.72,.54),smoothstep(16.,35.,-point.z)*.17);
            // Window panes carry a little amber light through the haze.
            if (pigment.r>1.35) c=vec3(1.,.78,.39);
            gl_FragColor=vec4(c,1.);
          }`
      })
      mesh(geo,material)
    }
    return {tri,quad,line,box,done,hinge:p=>{pivot=p}}
  }
  const rock=buildSurface(false,true),green=buildSurface(true)
  const {box,quad,line,tri}=rock
  // Reedwake has grown down the salt cliffs. Dwellings hug the cisterns
  // under the belfry, with blue glazed tiles and white-limed walls.
  function roof(x,y,z,w,d,h,color) {
    const L=x-w/2,R=x+w/2,Z=z+d/2
    const left=[L,y,Z],right=[R,y,Z],a=[x,y+h,Z-d*.4],b=[x,y+h,Z-d*.6]
    tri(left,right,a,color,x<0?1:.85)
    quad([L,y,Z-d],left,a,b,color,.8)
    tri(right,[R,y,Z-d],a,color,1.18)
    line(left,a,.06,0xf9c385)
    line(right,a,.06,0xb57165)
    for(let i=1;i<8;i++){
      const t=i/8
      const p=ip(left,a,t),q=ip(right,a,t)
      p[2]+=.012;q[2]+=.012
      line(p,q,.031,0x351f3f)
      line(p,ip(p,q,.36),.027,0xca7b4d)
    }
    box(x,y,z,w,.08,d,0x412943)
  }
  function house(x,y,z,w,h,spire) {
    const plaster=pick([0xfabe80,0xb58562,0xd49e75,0xcf6e52])
    const tile=pick([0x1a294b,0x124963,0x9d302e,0x7b3042,0x862336])
    box(x,y+h/2,z,w,h,w*.84,plaster)
    const n=Math.floor(w*2)
    for(let i=0;i<n;i++) {
      const u=x+(i-(n-1)*.5)*w/n
      box(u,y+h*.67,z+w*.425,.18,.32,.05,0x362342)
      const lit=i===0 || sin(x*6.4)>-.62
      const yy=y+h*.67
      box(u+.02,yy,z+w*.434,.11,.24,.06,lit?[2.4,1,.56]:0x4d3344)
      if(lit)lightWindows.push([u+.02,yy,z+w*.434+.12])
    }
    box(x,y+h*.38,z,w*1.05,.105,w*.9,0x5d3142)
    const front=z+w*.438
    box(x,y+h*.92,front,w*1.01,.069,.1,0x56303c)
    box(x+.13,y+h*.17,front,.31,h*.34,.12,0x362039)
    const awning=spire?0x6a2544:0x924139
    quad([x-w*.48,y+h*.4,front],[x+w*.48,y+h*.4,front],
      [x+w*.54,y+h*.28,front+.29],[x-w*.54,y+h*.28,front+.29],awning)
    for(const side of [-1,1])box(x+w*side*.41,y+h*.49,z+w*.415,.09,h,.07,0x543248)
    roof(x,y+h,z,w*1.32,w,w*(spire?1.6:rr(.48,.9)),tile)
    if(spire) {
      const peak=y+h+w*1.6
      box(x,peak+.43,z,.035,.95,.035,0x7a4947)
      tri([x,peak+.92,z],[x-.78,peak+.62,z],[x,peak+.59,z],0xba4641)
    } else box(x+w*.23,y+h+.5,z,.17,.98,.18,0x563854)
  }
  for(let i=-15;i<=12;i++) {
    const x=i*1.6
    if(abs(x)<4.6)continue
    const d=x<0?1.25:.85
    for(let k=2;k>=0;k--){
      const X=x+rr(-.52,.52),Z=-22-k*4.5+rr(-1.5,1.5)
      const y=(abs(i)-3)*.35*d+k*1.48*d+rr(-.25,.45)-1.1
      box(X,y*.5-1,Z,2.75,y+2,4.85,pick([0x38344e,0x494365,0x2d3954]))
      box(X,y,Z,2.82,.21,5.01,0x6b5657)
      // Timber piles and galleries support the exposed stair of shops.
      for(let j=-1;j<2;j++) {
        const u=X+j*.81,f=Z+2.49
        box(u,y*.5-.51,f,.16,y+1.22,.19,0x3e2f43)
        box(u,y-.25,f,.18,.065,.22,0xb78559)
        line([u,y-.73,f],[u+.51,y-.04,f],.114,0x413249)
      }
      box(X,y+.28,Z+2.41,2.82,.07,.09,0x4f3947)
      for(let j=-3;j<=3;j++)box(X+j*.4,y+.18,Z+2.41,.061,.34,.08,0x533348)
      if(rand()>.13)house(X,y,Z+.76,rr(.84,1.55),rr(1.02,1.95),rand()<.18)
    }
  }
  for(const x of [-8.9,-10.9,9.5]) {
    const y=x>0?4.1:(x<-10?7.4:5.5),z=-30
    box(x,y/2,z,1.74,y,1.74,0x993d36)
    house(x,y,z,2.06,2.66,true)
    box(x,y+.12,z,2.38,.21,2.38,0x2b3751)
  }

  // Reedwake pear trees grow on top of the old timber galleries.
  // Build the entire orchard from one atlas and a single cutout batch.
  const orchardSeed=seed
  const canopy=canvas(384,128,(c,w,h)=>{
    const colors=[
      ['#2a2547','#42354d','#694056','#964f4e','#c56647','#e88850','#ffbd67'],
      ['#2f2a4c','#2d3749','#354f57','#566b59','#8f834a','#b99a49','#edb657'],
      ['#2a2844','#373049','#693355','#8a4056','#cd5440','#e5663e','#f39451']
    ]
    for(let i=0;i<3;i++) {
      const pal=colors[i],x=i*128+63
      path(c,[[x-6,128],[x+1,91],[x-3,61],[x+5,62],[x+5,122],[x+9,128]],pal[1])
      for(let j=0;j<12;j++) {
        const xx=x+rr(-36,36),yy=rr(39,84)
        path(c,[[x+2,106],[xx,yy],[x+6,92]],pal[1])
      }
      for(let j=0;j<64;j++) {
        const dx=rr(-37,37),dy=rr(20,77)+abs(dx)*.29
        const rad=rr(9,18)
        for(let k=0;k<42;k++) {
          const a=rr(0,tau),b=Math.sqrt(rand())
          const u=dx+rad*b*cos(a),v=dy+rad*b*sin(a)
          const n=clamp(.56-.23*b*sin(a)+(44-v)*.006+u*.004+rr(-.14,.1))
          const color=pal[Math.round(n*(pal.length-1))]
          rect(c,x+u,v,rr(2,6),rr(2,5),color)
          rect(c,x+u+1,v-2,2,2,color)
        }
      }
    }
  })
  const treeGeo=new T.BufferGeometry(),tp=[],tu=[],ti=[]
  for(const side of [-1,1])for(let j=0;j<24;j++) {
    const x=side*(4.19+floor(j/2)*1.41+rr(-.29,.68))
    const high=j%2
    const z=(high?-24.94:-19.34)-rr(0,1.65)
    const y=-1.23+(abs(x)-4.2)*.091+high*(side<0?2.35:1.48)
    const r=rr(.51,1.02),h=r*rr(1.92,2.38)
    // Thin stone planters support the pear trees at the edge of the quay.
    box(x,(y-1.38)*.5,z,.68,y+1.38,.62,0x533a51)
    box(x,y,z,.76,.092,.72,0x66454c)
    const u=floor(rand()*3)/3,v=u+1/3
    const n=tp.length/3
    tp.push(x-r,y,z,x+r,y,z,x+r,y+h,z,x-r,y+h,z)
    tu.push(u,.002,v,.002,v,.998,u,.998)
    ti.push(n,n+1,n+2,n,n+2,n+3)
  }
  treeGeo.setAttribute('position',new T.Float32BufferAttribute(tp,3))
  treeGeo.setAttribute('uv',new T.Float32BufferAttribute(tu,2))
  treeGeo.setIndex(ti)
  mesh(treeGeo,new T.MeshBasicMaterial({alphaTest:.47,map:canopy}))
  seed=orchardSeed

  function vine(x,y,z,len,shade=1) {
    const leaf=pick([0x34654f,0x867c38,0x29564b,0xa78139,0x344832])
    let last=[x,y,z]
    const bend=rr(.06,.24),phase=rr(0,7)
    for(let i=1;i<len*15;i++) {
      const d=i/15
      const a=[x+sin(d*3+phase)*bend*d/len,y-d,z+.04*d]
      line(last,a,.017,0x3a2a33)
      const r=rr(.058,.146)*(1.1-d*.44/len)
      const dx=(i%2===1?-1:1)*r
      const tip=[a[0]+dx*1.25,a[1]-r*.93,a[2]+.036]
      const k=rr(.48,1.36)*shade
      green.tri(a,[a[0]+dx*.86,a[1]+.021,a[2]],tip,leaf,k*1.27,.013*d)
      green.tri(a,[a[0]+dx*.2,a[1]-r*.81,a[2]],tip,leaf,k*.91,.013*d)
      if(rand()<.12)green.tri(a,[a[0]+.06,a[1]-.07,a[2]],[a[0]-.034,a[1]-.151,a[2]+.01],0xf69b4d,shade,.018)
      last=a
    }
  }
  // Every bell was cast upside down. The clappers are drops of amber
  // tied to the same rope that once rang the crossing at low tide.
  function bell(x,y,z,r) {
    const profile=[[0,.21],[.11,.42],[.16,.48],[.49,.55],[.75,.71],[.82,.78],[.88,.79],[.9,.74],[.97,.95],[1,.96],[1.05,.73]]
    const bronze=[0x81433d,0xa66238,0xe79045,0x995737,0x6c393a,0xf2a94d,0x513038,0xd97d3a,0xf0ae4a,0x552e33]
    const v=(i,k)=>[x+r*profile[i][1]*cos(k),y-profile[i][0]*r*1.5,z+r*profile[i][1]*sin(k)]
    for(let i=0;i<profile.length-1;i++) {
      for(let b=0;b<16;b++) {
        const a=tau*b/16,c=tau*(b+1)/16
        const k=.57+.32*sin(a)+.42*cos(a)*(x<0?1:-1)
        quad(v(i,a),v(i,c),v(i+1,c),v(i+1,a),bronze[i],k+(b===5?.42:0))
      }
    }
    box(x,y-r*1.64,z,r*.24,r*.46,r*.24,0x4c2c32)
    box(x,y-r*1.87,z,r*.42,r*.26,r*.42,0xfcb556)
    line([x,y,z],[x-.13*r,y+r*.31,z],.15*r,0x462f35)
    line([x-.13*r,y+r*.31,z],[x+.22*r,y,z],.13*r,0xd79640)
  }
  function strand(a,b,count,sag) {
    const pos=t=>{const p=ip(a,b,t);p[1]-=4*sag*t*(1-t);return p}
    for(let i=1;i<=32;i++)line(pos((i-1)/32),pos(i/32),.023,0x3d2d47)
    for(let i=1;i<=count;i++) {
      const p=pos(i/(count+1))
      const l=rr(.11,.32)
      const q=[p[0],p[1]-l,p[2]]
      rock.hinge(p)
      line(p,q,.025,0x512c3b)
      if(i%3===0) {
        const tint=pick([0xcd4b29,0xa34d2a,0xd18738])
        green.tri([p[0]-.116,p[1],p[2]],[p[0]+.116,p[1],p[2]],[p[0]-.061,p[1]-.46,p[2]],tint,1,.085)
      }else bell(...q,rr(.105,.158))
      rock.hinge(null)
    }
  }
  // The upper bridge sweeps away into haze at the north shore, its
  // voussoirs and nested blind arches visible through the main opening.
  const stone=[0x665364,0x674953,0x4b4256,0x73525b,0x5a455b,0x5e4354,0x6c5256]
  function pier(x,z,y,w,d,scale) {
    const start=-1.32
    const n=Math.ceil((y-start)/(.36*scale))
    const h=(y-start)/n
    for(let i=0;i<n;i++){
      const u=start+h*(i+.5)
      const k=i<2?1.18:i===2?1.09:1
      const split=rr(.36,.67)
      const gap=.018*scale
      box(x,u,z,w*k-.04,h,d*k-.07,0x332d3d)
      box(x+(split-1)*w*k*.5,u,z,w*k*split-gap,h-gap,d*k,pick(stone),rr(.78,1))
      box(x+split*w*k*.5,u,z,w*k*(1-split)-gap,h-gap,d*k,pick(stone),rr(.78,1))
      if(i%3===0)box(x,u-h*.5,z,w*k*1.044,.052*scale,d*k*1.06,0x94654d)
    }
    for(const [a,b,k,c] of [[-.27,.13,1.09,0x342837],[-.14,.19,1.21,0x946353],[-.04,.11,1.33,0x624356]])
      box(x,y+a*scale,z,w*k,b*scale,d*k,c)
    for(let i=0;i<11;i++)vine(x+rr(-.61,.61)*w,y+.03,z+d*.68,rr(.18,1.65)*scale,.85)
  }
  function arch(x,z,R,y,s) {
    const n=21,d=1.1*s
    for(let i=0;i<n;i++) {
      const a=PI*i/n,b=PI*(i+1)/n
      for(const [h,k,depth] of [[0,.11,.23],[.11,.23,.15],[.23,.79,.03],[.79,.98,.19]]) {
        const m=i===10?.19:0
        const r=R+(h-m)*s,v=R+k*s
        const point=(rad,ang,dz)=>[x+rad*cos(ang),y+rad*sin(ang),z+dz]
        const dd=d+depth*s+m
        const A=point(r,a,dd),B=point(r,b,dd),C=point(v,b,dd),D=point(v,a,dd)
        const color=h===.23?pick(stone):h===.11?0x382d43:0xa3694d
        quad(A,B,C,D,color,rr(.86,1.1))
        quad(A,B,point(r,b,-d),point(r,a,-d),color,.58)
        line(A,D,.025*s,0x302943,.95)
        if(h===.23 && i%2===0)line(ip(A,B,.12),ip(C,D,.86),.055*s,0xaa7458)
      }
      if(rand()<.7) {
        const angle=rr(a,b)
        vine(x+(R+.51*s)*cos(angle),y+(R+.51*s)*sin(angle),z+d+.31*s,rr(.26,1.62)*s,.81)
      }
    }
  }
  for(const side of [-1,1]) {
    const x=5.74*side
    pier(x,-10.4,1.54,1.72,2.49,1.24)
    for(let i=1;i<=3;i++) {
      const z=-10.4-i*7
      const u=x+side*i*1.6
      pier(u,z,2.96,1.33,1.51,.9)
      arch(u+side*2.96,z,2.42,2.96,.91)
    }
    arch(x+side*4.4,-10.4,3.53,1.54,1.25)
    pier(x+side*8.77,-10.4,1.54,1.72,2.49,1.24)
  }
  arch(0,-10.4,4.87,1.54,1.31)
  for(let i=0;i<22;i++) {
    const x=rr(-6.35,6.35)
    const h=1.58+Math.sqrt(max(0,6.12**2-x*x))
    vine(x,h,-8.7,rr(.18,1.07),.84)
  }
  strand([-5.42,4.18,-8.52],[-.82,6.13,-8.47],11,1.38)
  strand([.98,6.14,-8.48],[5.4,3.51,-8.5],10,.88)
  for(const side of [-1,1]) {
    const x=5.26*side,z=-3.8
    pier(x,z,rr(3.1,3.7),1.08,1.24,1)
    const h=side===1?6.9:4.92
    for(let i=0;i<8;i++){
      const height=(h-3.15)/8
      box(x,3.15+(i+.5)*height,z,1.08,height-.016,1.24,pick(stone))
      box(x-side*.422,3.15+(i+.5)*height,z+.64,.19,height,.16,0x493949)
      box(x-side*.5,3.15+(i+.5)*height,z+.68,.055,height,.11,0xd6934d)
    }
    for(const [y,w,d] of [[h+.04,1.45,.17],[h+.23,1.33,.22],[h+.42,1.09,.13]])
      box(x,y,z,w,d,w,0x885951)
    for(let j=0;j<15;j++)vine(x+rr(-.69,.69),h+.4,z+.96,rr(.33,2.2),1.03)
    const u=x-side*1.16,y=4.13
    box(x-side*.55,y,z+.54,2.04,.17,.18,0x543441)
    line([x,y-.93,z+.54],[u,y,z+.54],.12,0x964834)
    for(let j=0;j<6;j++)box(u-.07+j*.034,y,z+.54,.025,.25,.23,j%2?0xc38947:0x53323f)
    rock.hinge([u,y])
    line([u,y,z+.54],[u,y-.24,z+.54],.035,0x3b3040)
    bell(u,y-.25,z+.54,.29)
    rock.hinge(null)
    if(side>0)strand([u+.2,y,z+.57],[3.54,5.97,-8.11],6,.78)
    for(let j=0;j<10;j++)vine(x+rr(-.67,.67),y-.94,z+.95,rr(.36,2.21),1)
  }

  // A perspective reprojection of a single, static reflection pass saves
  // the second scene render on every combat frame. Rasterize at pixel-art
  // scale. The current and the reflected sun are animated in lake space.
  const waterY=-1.13
  const pitch=9.4*PI/180
  const distance=12.46,drift=.4*Math.tan(camera.fov*PI/360)
  const eyeY=distance*(sin(pitch)+drift*cos(pitch)),eyeZ=distance*(cos(pitch)-drift*sin(pitch))
  const mirror=new T.PerspectiveCamera(52,2,.05,170)
  mirror.position.set(0,2*waterY-eyeY,eyeZ)
  mirror.rotation.x=pitch
  mirror.updateMatrixWorld()
  rock.done();green.done()
  const reflection=keep(new T.WebGLRenderTarget(768,384,{colorSpace:T.SRGBColorSpace}))
  const projection=new T.Matrix4().multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
  if(renderer?.setRenderTarget) {
    const prev=renderer.getRenderTarget()
    try {
      renderer.setRenderTarget(reflection)
      renderer.render(scene,mirror)
    } finally {
      renderer.setRenderTarget(prev)
    }
  }
  const lake=plane(88,88,0,waterY,-32,new T.ShaderMaterial({
    uniforms:{clock,wake,waveAge,photo:{value:reflection.texture},projection:{value:projection},calm:{value:0}},
    vertexShader:`
      varying vec3 p;
      void main(){
        p=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform sampler2D photo;
      uniform mat4 projection;
      uniform float calm;
      uniform float wake,waveAge;
      uniform float clock;
      varying vec3 p;
      float noise(vec2 p){
        vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float smoothed(vec2 p) {
        vec2 grid=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(noise(grid),noise(grid+vec2(1.,0.)),f.x),
                   mix(noise(grid+vec2(0.,1.)),noise(grid+vec2(1.)),f.x),f.y);
      }
      void main(){
        vec2 uv=floor(p.xz*48.)/48.;
        float x=uv.x, z=uv.y;
        float a=smoothed(uv*vec2(.92,4.6)+clock*vec2(.18,-.52));
        float b=smoothed(uv*vec2(2.24,9.64)-clock*vec2(.13,-.81));
        float d=sin(6.8*z+4.*a-clock*.54)*.41;
        float surface=(a-.5)*1.8+(b-.5)*1.32+d;
        float front=length(uv-vec2(0.,-2.))-waveAge*3.6;
        float rippleRing=wake*exp(-front*front*2.7);
        surface+=rippleRing*sin(14.*front)*.69;
        vec4 q=projection*vec4(p,1.);
        vec2 tex=q.xy/q.w*.5+.5+vec2(.003*d,.021*surface);
        vec3 glow=texture2D(photo,tex).rgb;
        vec3 reflected=pow(glow,vec3(.455));
        float deep=smoothstep(1.6,20.,-z);
        float shine=exp(-x*x*.88);
        float band=exp(-x*x*.16);
        vec3 base=mix(vec3(.07,.15,.22),vec3(.04,.40,.48),.53+surface*.14);
        vec3 color=mix(base,reflected,.23+deep*.43+.045*surface);
        color=mix(color,vec3(1.,.59,.24),band*deep*.42);
        color+=vec3(.46,.37,.21)*(shine*.8+band*.5)*(.43+deep*.67)*max(surface+.56,0.);
        color+=vec3(.35,.44,.39)*smoothstep(.99,1.18,surface)*(1.-calm);
        color+=vec3(.48,.38,.23)*smoothstep(.6,.73,surface)*shine*(1.-calm);
        color+=vec3(.91,.62,.28)*rippleRing*smoothstep(-.22,.44,surface)*(1.-calm);
        color=mix(color,vec3(.91,.57,.41),smoothstep(27.,41.,-z)*.76);
        vec3 shaded=mix(vec3(.028,.082,.124),vec3(.08,.224,.259),surface*.21+.5);
        color=mix(shaded,color,smoothstep(-2.,.2,-z));
        float eddy=sin(z*22.+a*4.+surface*2.-clock*.33);
        float ripple=smoothstep(3.8,5.8,z)*smoothstep(.91,1.,eddy);
        color+=vec3(.12,.13,.12)*ripple*max(.18,surface);
        gl_FragColor=vec4(color,1.);
      }`
  }))
  lake.rotation.x=-PI/2

  // The cut stones were inlaid with the same concentric soundings that
  // appear on the bell skirts. Straight edges are broken up by spalling.
  const pave=canvas(1152,224,(c,w,h)=>{
    const base=['#916158','#956352','#a77761','#a06c50','#a16f5f','#bb835b','#896058','#76505a']
    rect(c,0,0,w,h,'#35283d')
    for(let row=0;row<8;row++) {
      const y=row*28
      for(let x=-floor(rr(2,39));x<w;){
        const width=floor(rr(34,68)),height=27
        const r=x+width,b=y+height
        const a=floor(rr(1,6)),d=floor(rr(1,5)),e=floor(rr(1,4))
        const shape=[[x+a,y],[r-d,y],[r-1,y+d],[r-1,b-e],[r-e,b],[x+e,b],[x,b-e],[x,y+a],[x+a,y]]
        path(c,shape,pick(base))
        path(c,shape.slice(2,7),'#3d293f88',1.35)
        path(c,shape.slice(7).concat([shape[1]]),'#ffc4799f',1.3)
        for(let j=0;j<41;j++)rect(c,x+rr(1,width-6),y+rr(2,height-4),rr(1,6),rr(1,4),pick(['#58284428','#f5b87c20','#3a264026']))
        if(rand()<.36){
          const v=x+rr(8,width-7)
          const crack=[[v,y],[v+4,y+5],[v+2,y+6],[v+rr(-6,7),y+rr(10,24)]]
          path(c,crack,'#4a2c4688',1.4)
        }
        x=r
      }
    }
    for(const y of [25,199]){
      rect(c,0,y-4,w,9,'#4f3140ac')
      for(let x=0;x<w;x+=24) {
        path(c,[[x,y],[x+12,y-3],[x+24,y],[x+12,y+3],[x,y]],'#ffc877b0',1.5)
        rect(c,x+11,y-1,2,2,'#ffd883')
      }
    }
    c.save()
    c.translate(w/2,h/2)
    for(const r of [83,78,65,24,17]) {
      circle(c,0,0,r,'#74413fa3',r===78?12:4)
      circle(c,0,0,r,'#ffc675a8',1.5)
    }
    for(let i=0;i<32;i++){
      c.rotate(tau/32)
      path(c,[[0,82],[-4,77],[0,72],[4,77]],'#edaa65')
      if(i%4===0)path(c,[[0,65],[-6,32],[0,26],[6,32],[0,65]],'#ffce7994',2)
    }
    c.restore()
    for(let i=0;i<6400;i++)rect(c,rr(0,w),rr(0,h),rr(1,4),rr(.6,1.5),pick(['#4a203628','#ffe9ae4d']))
    // Dappled, long cast shadows of branches crossing the path.
    for(let i=0;i<1900;i++) {
      let x=rr(-w/2,w/2),y=rr(0,h)
      if(abs(x) < 157+sin(y/30)*52+rr(-27,42))continue
      rect(c,w/2+x,y,rr(1,13),rr(1,18),'#261e3a36')
    }
    rect(c,0,0,w,h,gradient(c,0,0,0,h,'#ffdd8e76','#ffcc6809','#a8696a03','#2a213860'))
    rect(c,0,0,w,h,gradient(c,295,0,850,0,'#1c1a39b5','#211e3500','#ffe79e4f','#48283e0a','#1c1a39b5'))
    for(let i=0;i<560;i++) {
      const x=rr(0,w),y=rr(0,h)
      if(abs(x-w/2)<190&&abs(y-h/2)<68)continue
      rect(c,x,y+2,rr(1,5),rr(1,3),'#41284088')
      rect(c,x,y,rr(1,4),rr(1,2),pick(['#ffcd66','#7d8037','#ee8343','#9d6540']))
    }
    grain(c,w,h,10)
  })
  pave.wrapS=T.MirroredRepeatWrapping
  pave.repeat.x=1.75
  pave.offset.x=-.375
  const lane=plane(42,4.66,0,-.009,0,flat(pave))
  lane.rotation.x=-PI/2
  const ledge=buildSurface(),blades=buildSurface(true)
  for(let j=0;j<4;j++)for(let i=-12;i<=9;i++) {
    const x=i+j%2*.51
    ledge.box(x,-.19-j*.36,2.205,.993,.354,rr(.2,.25),pick(stone),j===0?.82:.53)
    if(j===0)ledge.box(x,-.07,2.281,.989,.105,.159,0x8c5855,.74)
  }
  for(const x of [-17,14.5])ledge.box(x,-.61,2.196,10,1.2,.18,0x332942)
  function reeds(x,y,z,h,tint,stalks=8) {
    for(let i=0;i<stalks;i++) {
      const u=x+rr(-.21,.21)*h,v=z+rr(-.115,.115)
      const b=rr(.35,1.1)*h,dx=rr(-.46,.48)*h
      const width=rr(.019,.08)*h
      const col=pick([0x2f392f,0xb29932,0x5c7c41,0x293a38,0x918231,0x8b993e,0x43513e,0x333241])
      const A=[u,y,v],B=[u+dx*.3,y+b*.58,v],C=[u+dx,y+b,v]
      const L=[u-width,y,v],M=[B[0]-width*.6,B[1],v]
      blades.quad(A,L,M,B,col,tint,.019*h)
      blades.tri(B,M,C,col,tint*1.14,.049*h,.019*h)
      if(i%7!==0)continue
      const a=[u+dx*.48,y+h*1.16,v+.017],q=[u+dx*.65,y+h*1.36,v+.017]
      blades.line(A,a,.013*h,0x957330,tint,.034*h)
      blades.line(a,q,.044*h,0xde8e36,tint,.072*h,.034*h)
      blades.line([a[0]-.012*h,a[1],a[2]+.006],q,.017*h,0xffdf74,tint,.072*h,.034*h)
    }
  }
  for(let i=0;i<160;i++) {
    const x=rr(-10,7),z=rr(-2.46,-2.02)
    if(abs(x)<3.32&&rand()<.78)continue
    const h=abs(x)<3.3?rr(.07,.19):rr(.16,.82)
    reeds(x,-.045,z,h,.95,10)
    if(rand()<.24&&abs(x)>3.32)ledge.box(x,.04,z,rr(.16,.55),rr(.09,h*.68),rr(.15,.4),pick(stone))
  }
  for(const side of [-1,1]) {
    for(let i=0;i<62;i++) {
      const x=side*rr(2.72,5.58)
      const z=rr(2.25,4.51)
      const h=rr(.27,.58)*min(2,(abs(x)-2.19)*1.72)
      reeds(x,-1.15,z,h+.64,z<3?.84:.47,10)
    }
  }
  for(let i=0;i<44;i++)reeds(rr(-4.2,4.2),-1.15,rr(2.5,3.16),rr(.32,.84),.64)
  // An empty landing, with rope to the side and a broken ferry chain
  // hanging over the water. Salt scuffs the wood under each brass eye.
  function mooring(x,z,h) {
    const base=-1.2
    ledge.box(x,(h+base)/2,z,.225,h-base,.228,0x603442)
    for(let j=-3;j<=3;j++){
      const u=x+j*.029
      ledge.box(u,(h+base)/2,z+.114,.018,h-base,.009,j%3?0x512b36:0x9a4d43)
    }
    for(const [d,r,l,c] of [[.01,.27,.062,0xaa583c],[.06,.29,.028,0xe6a956],[.11,.244,.06,0x4a3033],
        [.16,.27,.026,0xb96840],[.42,.252,.043,0x482938],[.47,.27,.049,0xcc7f4d]]) {
      ledge.box(x,h-d,z,r,l,r,c)
    }
    function at(a){return [x+.08*cos(a),h-.225+.091*sin(a),z+.15]}
    for(let i=0;i<16;i++)ledge.line(at(tau*i/16),at(tau*(i+1)/16),.021,0xfab15d,i<8?.74:1.32)
    for(let j=0;j<22;j++){
      const q=j*11.288
      const u=x+.079*cos(q),v=h-.35+.033*sin(q*.65)
      ledge.line([u-.016,v,z+.122],[u+.014,v+.005,z+.122],.007,j%3?0xe5a371:0xecc9a2)
    }
    for(let i=0;i<3;i++)ledge.box(x,h-.56-i*.051,z,.256,.045,.264,0xb96a3b)
    return [x,h-.56,z+.026]
  }
  function wornRope(start,end,sag) {
    let last=start
    for(let i=1;i<=36;i++){
      const t=i/36
      const p=ip(start,end,t)
      p[1]-=sag*4*t*(1-t)
      ledge.line(last,p,.036,i%3?0xb77a4f:0x724442)
      last=p
    }
  }
  function ferryChain(start,side) {
    const n=side<0?17:12
    for(let j=0;j<n;j++) {
      const t=j/n
      const x=start[0]-side*j*.098,y=start[1]+.28-.91*t*(2.-t),z=start[2]+.12
      const angle=Math.atan2(-1.82*(1-t),-side*.098*n)
      const link=a=>{
        const u=.086*cos(a),v=(j%2===0?.022:.057)*sin(a)
        return [x+u*cos(angle)-v*sin(angle),y+u*sin(angle)+v*cos(angle),z]
      }
      for(let i=0;i<10;i++){
        if(j===n-1 && (i===0||i===9))continue
        const a=tau*i/10,b=tau*(i+1)/10
        const p=link(a),q=link(b)
        ledge.line(p,q,.026,0x492838)
        if(p[1]>y)ledge.line([p[0],p[1]+.007,z+.003],[q[0],q[1]+.007,z+.003],.009,0xee8840)
      }
    }
  }
  for(const side of [-1,1]) {
    const a=mooring(side*3.78,-2.52,.86),b=mooring(side*5.45,-2.59,.62)
    wornRope(a,b,.38)
    const first=mooring(side*2.57,2.81,.11),last=mooring(side*3.61,2.95,.27)
    wornRope(first,last,.31)
    ferryChain(first,side)
    // Milkweed leans over the warm stone lip. The tiny flowers catch
    // more direct light than the reeds growing in its shadow.
    for(let k=0;k<42;k++){
      const x=side*rr(2.58,5.14),z=rr(2.4,3.15)
      const h=rr(-.48,.38)
      const p=[x,h,z],t=[x+rr(-.13,.16),h+.16,z+.04]
      blades.line([x-.03,-1.15,z],p,.012,0x616737,1.2,.017)
      blades.line(p,t,.013,0xabb15e,1.2,.026,.017)
      const tint=pick([0xff8747,0xf8c057,0xdb5540,0xffdea6])
      for(let j=0;j<5;j++) {
        const a=j*tau/5,r=rr(.017,.037)
        const u=t[0]+r*cos(a),v=t[1]+r*sin(a)
        blades.tri(t,[u-r*.57,v-r*.22,t[2]],[u+r*.51,v+r*.58,t[2]],tint,rr(.58,1.38),.026,.026)
      }
    }
  }
  // Lilies and fallen leaves are mostly seen in tall windows. They also
  // give the reflected sky a physical waterline in the foreground.
  function lily(x,z,r,flower) {
    const u=rr(0,tau),y=waterY+rr(.004,.012)
    const at=a=>[x+r*cos(a),y,z+r*sin(a)]
    const tint=pick([0x268078,0x35494d,0x234942,0x467363,0x848843])
    for(let i=1;i<12;i++) {
      const a=u+tau*i/12
      ledge.tri([x,y+.002,z],at(a),at(a+tau/12),tint,rr(.69,1.09))
      if(!flower)continue
      const l=rr(.24,.61)
      const b=[x+r*l*cos(a),y+.06,z+r*l*sin(a)]
      blades.tri([x-.025,y,z],[x+.025,y,z],b,i%3?0xffac76:0xe8dfb2,1,.006)
    }
  }
  for(let i=0;i<52;i++) {
    const x=rr(-4.8,3.8),z=rr(3.14,7.89)
    if(abs(x)<.88 && rand()<.88)continue
    lily(x,z,rr(.065,.157),rand()<.24)
  }
  // Set an independent seed for the remaining, non-terrain effects.
  seed=973454
  ledge.done();blades.done()


  // Warm air caught in the arches. Glancing light fades before the lane
  // to keep close attacks and the silhouettes of both actors readable.
  const shafts=canvas(960,540,(c,w,h)=>{
    fade(c,480,114,302,'#ffd2768c','#fe91553c','#fe7c2900')
    for(let i=0;i<37;i++) {
      const x=rr(20,875)
      const width=rr(9,87)
      path(c,[[479,107],[480,111],[x+width,h],[x,h]],'#ffc87520')
    }
    c.globalCompositeOperation='destination-in'
    rect(c,0,0,w,h,gradient(c,0,100,0,510,'#fff','#ffffffc9','#ffffff70','#fff0'))
  },true)
  const rays=plane(13.28,7.47,0,2.28,-2.86,new T.MeshBasicMaterial({
    map:shafts,transparent:true,blending:T.AdditiveBlending,depthWrite:false
  }))
  const moteGeometry=keep(new T.BufferGeometry())
  const lanterns=keep(new T.BufferGeometry())
  lanterns.setAttribute('position',new T.Float32BufferAttribute(lightWindows.flat(),3))
  const lamp=canvas(64,64,c=>fade(c,32,32,32,'#ffe788b8','#ff872876','#ff77252a','#ff6c2300'),true)
  const windows=new T.Points(lanterns,keep(new T.PointsMaterial({
    color:0xffc67a,map:lamp,size:1.61,transparent:true,depthWrite:false,blending:T.AdditiveBlending
  })))
  world.add(windows)
  const dust=[]
  for(let i=0;i<295;i++)dust.push(rr(-6.4,5.37),rr(-.34,6),rr(-7,3.2))
  moteGeometry.setAttribute('position',new T.Float32BufferAttribute(dust,3))
  const motes=new T.Points(moteGeometry,keep(new T.ShaderMaterial({
    uniforms:{clock,scale:{value:1},activity:{value:1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float clock,scale,activity;
      varying float alpha;
      void main(){
        vec3 p=position;
        float seed=p.x*7.+p.z*9.;
        p.x+=sin(seed+clock*.5)*.25;
        p.y+=sin(p.x+clock*.68)*.16;
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=scale*(1.5+.64*sin(seed))*27./-eye.z;
        alpha=activity*(.55+.45*sin(clock*1.7+seed));
      }`,
    fragmentShader:`
      varying float alpha;
      void main(){
        float d=length(gl_PointCoord-.5);
        gl_FragColor=vec4(1.,.78,.29,(1.-smoothstep(.11,.5,d))*alpha);
      }`
  })))
  world.add(motes)

  // Out of focus branches crop the composition only at the near corners.
  // Paint first, then filter the texture once at setup.
  const woven=canvas(312,268,(c,w,h)=>{
    const leaf=(x,y,size,a,tint)=>{
      c.save()
      c.translate(x,y);c.rotate(a)
      path(c,[[0,0],[size*.23,size*.17],[size*.57,size*.25],[size,.04*size],
        [size*.74,-.11*size],[size*.34,-.23*size],[size*.19,-.11*size]],tint)
      path(c,[[0,0],[size*.23,size*.17],[size*.57,size*.25],[size,.04*size],[.4*size,-.04*size]],'#060e1c69')
      c.restore()
    }
    function branch(x,y,l,a,depth=0) {
      const u=x+l*cos(a),v=y+l*sin(a)
      path(c,[[x,y],[u,v]],'#172338',max(1,l*.097))
      for(let i=2;i<15;i++) {
        const d=i/15
        const X=x+(u-x)*d,Y=y+(v-y)*d
        const angle=a+rr(.22,1.3)*(i%2===0?-1:1)
        if(i%5===0&&depth<2)branch(X,Y,l*rr(.34,.71),angle,depth+1)
        const tint=depth===2?pick(['#295256','#a77841','#584631','#866336','#47443e']):pick(['#151839','#172438','#172d39','#323439'])
        leaf(X,Y,rr(24,41)-depth*6,angle,tint)
        if(rand()<.16&&depth===2)circle(c,X,Y,rr(1,4),'#d27748')
      }
    }
    for(let i=0;i<5;i++)branch(rr(-39,32),rr(151,312),rr(87,162),rr(-1.2,.24))
    // A small lens blur softens the silhouettes without blurring the game.
    const copy=document.createElement('canvas')
    copy.width=w;copy.height=h;copy.getContext('2d').drawImage(c.canvas,0,0)
    c.clearRect(0,0,w,h)
    c.filter='blur(1.65px)'
    c.drawImage(copy,0,0)
  },true)
  const fringe=[]
  const nearLeaves=flat(woven,true)
  for(const [x,y,z,s,f] of [[-2.05,1.08,5.47,3.19,1],[2.17,1.04,5.47,3.34,-1],[-1.9,4.22,5.53,2.69,1],[1.95,4.17,5.53,2.81,-1]]){
    const m=plane(s,s*.86,x,y,z,nearLeaves)
    m.scale.x=f
    m.scale.y=y>3?-1:1
    fringe.push({m,x})
  }
  function focusUpdate(ratio) {
    nearLeaves.opacity=clamp((ratio-1.21)*2.86)
    for(let i=0;i<fringe.length;i++) {
      const {m,x}=fringe[i]
      m.visible=nearLeaves.opacity>0
      m.position.x=x*max(1,ratio/1.74)
      m.rotation.z=.021*sin(clock.value*1.3+i)
    }
  }
  const key=new T.DirectionalLight(0xffdda6,2.75)
  key.position.set(-6,11,-9)
  world.add(key,new T.HemisphereLight(0xfff5f0,0xad7c84,1.85))
  const size=new T.Vector2(1280,720)
  let lastImpact=0
  function answer(dt,strike) {
    if(strike>lastImpact+.021){
      momentum.x+=strike*3.8
      momentum.y+=strike*4.3
      if(strike>.56||waveAge.value>.29){
        waveAge.value=0
        wake.value=strike*.83
      }
    }
    lastImpact=strike
    const k=min(.055,dt)
    waveAge.value+=k
    wake.value*=Math.exp(-k*1.8)
    const bell=peal.value
    momentum.x=(momentum.x-bell.x*k*43)*Math.exp(-k*3.77)
    momentum.y=(momentum.y-bell.y*k*57)*Math.exp(-k*3.42)
    bell.addScaledVector(momentum,k)
    bell.clampScalar(-.4,.4)
  }
  function update(dt=0,t=0,view={}) {
    const reduce=!!(view.reduceMotion||view.reducedMotion)
    const flashSafe=view.reduceFlashes||view.flashes===false
    const shake=reduce?0:clamp(view.shake||0)
    const activity=clamp(view.backgroundActivity??1)
    if(renderer?.getDrawingBufferSize)renderer.getDrawingBufferSize(size)
    const aspect=max(1,size.x)/max(1,size.y)
    focusUpdate(aspect)
    answer(dt,activity*shake)
    clock.value+=min(.12,dt)*activity*(reduce ? .18 : 1)
    lake.material.uniforms.calm.value=reduce||flashSafe?1:0
    rays.material.opacity=.74+.05*sin(clock.value*1.5)
    motes.material.uniforms.scale.value=min(size.x/1350,size.y/900)
    motes.material.uniforms.activity.value=activity*(flashSafe ? .34 : 1)
    const pan=reduce?0:.044*activity
    camera.aspect=aspect
    camera.zoom=min(1,aspect/1.64)*(1+(reduce?0:clamp(view.zoom||0)*.12))
    camera.position.set(pan*sin(t*.47)+shake*.054*sin(t*73),eyeY+pan*.6*sin(t*.6)+shake*.044*cos(t*81),eyeZ)
    camera.rotation.x=-pitch
    camera.updateProjectionMatrix()
    // Off-axis view preserves parallel screen-facing character planes.
    camera.projectionMatrix.elements[8]=-.33
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld()
  }
  update(0,0)
  function dispose(){
    scene.remove(world)
    world.clear()
    for(const r of resources)r.dispose()
    resources.clear()
  }
  return {scene,camera,update,dispose}
}
