// Interiors share the quay's indexed mesh batches, timber scale, freight and
// hardware. The building has no camera-facing wall above the threshold.
const {floor,ceil,round,abs,max,min,sin,cos,PI,hypot}=Math
const pair=[-1,1], tau=2*PI
const ink='#261b31',tar='#422739',oak='#87442f',cedar='#bd7045',copper='#d78a48'
const jade='#277979',blue='#1b485d',brass='#e6a755',wheat='#ffd689',ivory='#fff1c7'

function finishes({texture,pick,rr}) {
  const grain=texture('River cedar',96,64,(g,w,h)=>{
    g.fillStyle='#f2e8de';g.fillRect(0,0,w,h)
    for(let j=0;j<184;j++){
      const x=floor(rr(0,w)),y=floor(rr(0,h))
      g.fillStyle=pick(['#5d2d4530','#42183928','#fffddd','#fee5c7'])
      for(const u of [x,x-w]){
        g.fillRect(u,y,round(rr(4,33)),1)
        if(j%8===0)g.fillRect(u+6,y+1,11,1)
      }
    }
    for(const [x,y] of [[13,14],[68,49],[45,29]]) {
      g.fillStyle='#c7a49f';g.fillRect(x-5,y-1,12,2);g.fillRect(x-9,y,18,1)
      g.fillStyle='#955c68';g.fillRect(x-3,y-1,7,1)
      g.fillStyle='#fff4d9';g.fillRect(x-3,y-2,6,1)
    }
  })
  const plaster=texture('Isle chalk',88,80,(g,w,h)=>{
    g.fillStyle='#f7f4ee';g.fillRect(0,0,w,h)
    for(let j=0;j<630;j++){
      g.fillStyle=j%2?'#39164514':'#ffffdc70'
      g.fillRect(floor(rr(0,w)),floor(rr(0,h)),j%9?1:6,j%7?1:3)
    }
  })
  const masonry=texture('Wharf brick',108,72,(g,w,h)=>{
    g.fillStyle='#685265';g.fillRect(0,0,w,h)
    for(let y=0;y<h;y+=9)for(let x=-9*(y%2);x<w;x+=18) {
      g.fillStyle=pick(['#c7abaf','#d0bbba','#f7eae1','#e2d3cf','#dfc9c0'])
      g.fillRect(x,y,17,8)
      g.fillStyle='#fffcdd88';g.fillRect(x+1,y,15,1)
      g.fillStyle='#4f2e4f57';g.fillRect(x+1,y+7,16,1)
      for(let i=0;i<9;i++)g.fillRect(round(x+rr(1,16)),round(y+rr(1,7)),1,1)
    }
  })
  return {grain,plaster,masonry}
}

// Keep the woven border, the piles of flour and the soft contact shadows on
// the same pixel grid as the planks. The open lane runs from door to hearth.
function boards(kit,plan,mill) {
  const {texture,rr,pick}=kit
  const {half,back,front,fixtures}=plan
  return texture(plan.name+' floor',round(72*half),round(36*(front-back)),(g,w,h)=>{
    function rect(x,y,a,b,c){
      g.fillStyle=c;g.fillRect(floor(x),floor(y),ceil(a),ceil(b))
    }
    rect(0,0,w,h,'#45283b')
    for(let j=0;j<h;j+=11){
      for(let u=floor(rr(-124,0));u<w;){
        const l=floor(rr(70,143)),spalt=floor(rr(9,l-11))
        rect(u,j,l-1,10,pick(mill?['#be8065','#be8b69','#dead7e','#d58f67','#db9f72']:
          ['#bf7450','#a56048','#ac6952','#c78456','#b2654b','#c67048']))
        rect(u+1,j,l-3,1,'#ffe5a046');rect(u+1,j+8,l-2,2,'#4523383c')
        for(let i=0;i<32;i++){
          const x=floor(rr(1,l-2))
          rect(x+u,rr(1,10)+j,min(l-x-1,rr(1,16)),1,i%3?'#49203528':'#ffd3882b')
        }
        for(const x of [u+2,u+l-4])for(const y of [2,7]) {
          rect(x+1,j+y+1,1,1,'#f6b372');rect(x,j+y,1,1,'#472338')
        }
        const k=u+spalt
        rect(k-7,j+4,16,1,'#5a243948');rect(k-3,j+3,8,3,'#51243e4a');rect(k-2,j+5,6,1,'#f5b366aa')
        u+=l
      }
    }
    if(!mill){
      // Two lengths cut from the same sail. A mirrored stitch forms a rope
      // border. At each crossing the thread turns into a half-coin.
      const mid=floor(w*.5)
      for(let i=0;i<2;i++){
        const y0=i?h-98:6,y1=i?h:104,r=i?37:80
        rect(mid-r-2,y0+2,r*2+4,y1-y0,'#361c31')
        rect(mid-r,y0,2*r,y1-y0,'#481c33')
        for(let y=y0;y<y1;y++) for(let x=-r;x<r;x++){
          const a=abs(x),edge=min(r-a,y-y0,y1-y)
          const diag=(x+400+y)%24, cross=(y+400-x)%24
          const diamonds=min(diag,24-diag)+min(cross,24-cross)
          let c=edge===2||edge===11?'#f2ae60':edge<2||edge===5?'#571832':
            edge<10 ? (min(diag,cross)<4?'#fbca70':'#be4a2d'):
            diamonds<5?'#9e3137':diamonds<8?'#b44638':diamonds>22?'#5a1b32':'#86233b'
          rect(mid+x,y,1,1,c)
          if((x+y)%3===0)rect(mid+x,y,1,1,'#3d164333')
        }
        for(let s=-r;s<r;s+=3)rect(mid+s,i?y0-3:y1,1,rr(2,6),'#ffda8f')
        if(!i) for(let y=-35;y<=35;y++)for(let x=-35;x<=35;x++){
          const d=hypot(x,y)
          if(d>34)continue
          const k=floor((Math.atan2(y,x)+PI)*24/PI)
          const c=d>32||d>25&&d<27?'#f7c473':d>28?(k%2?'#992d36':'#dc7c48'):
            d<21&&x<(abs(y)<4?6:abs(y)<9?-2:0)&&hypot(x+10,y)>3?'#ffc974':'#1a4c5b'
          rect(mid+x,y+55,1,1,c)
        }
      }
    } else {
      // Sweep marks through the flour catch the sunlight by the millstone.
      for(let i=0;i<2600;i++){
        const t=rr(0,tau),r=rr(0,58)
        const x=w*.5-22+cos(t)*r,y=110+sin(t)*r*.65
        if(sin(.28*r+.34*t)<.18&&rr(0,1)>.35)continue
        rect(x,y,rr(.4,2),1,'#fffce4a3')
      }
    }
    g.shadowColor='#1e1631';g.shadowBlur=26
    for(const [x,z,rx,rz] of fixtures){
      const a=w*.5+(x-rx)*36,b=(z-rz-back)*36
      g.fillStyle='#24132875';g.fillRect(a+5,b+5,rx*72-10,rz*72-10)
    }
    g.shadowBlur=0
    for(let i=0;i<51;i++){
      g.strokeStyle=i<18?'#25133110':'#28153304'
      g.strokeRect(i+.5,i+.5,w-i*2-1,h-i*2-1)
    }
  })
}

export function createWorkshop(ctx,room,kit,plan,keep,uniforms,mill) {
  const {THREE:T}=ctx
  const {half,front,back}=plan
  const {texture,sprite,box,beam,tri,post,quad,frame,glow,rr,pick}=kit
  const {daylight,clock,scale}=uniforms
  const {grain,plaster,masonry}=finishes(kit)
  const paint=mill?'#a8362f':jade,trim=mill?'#6a2530':blue
  const motion=[],lights=[],wells=[]
  function timber(x,y,z,w,h,d,c=oak){box(x,y,z,w,h,d,c,grain)}
  function prop(name,x,y,z,k=1,yaw=0){
    frame(x,y,z,yaw,k,()=>ctx.modules['haven/dunlinProps.js'].prop(kit,{type:name}))
  }
  function light(x,y,z,color,power,reach=6){
    const l=new T.PointLight(color,power,reach,2)
    l.position.set(x,y,z)
    room.add(l)
    return l
  }
  function lamp(x,y,z,k=1,top=4.62){
    if(top>y+.52*k)beam([x,top,z],[x,y+.48*k,z],.038,tar)
    frame(x,y,z,0,k,()=>{
      for(const s of pair) {
        post(0,s*.34,0,.214,.08,tar,.214,8)
        post(0,s*.29,0,.19,.042,brass,.194,8)
        post(0,s*.209,0,.202,.143,s===1?'#ffcf61':'#fc7334',.185,8)
        post(0,s*.13,0,.22,.025,copper,.219,8)
      }
      post(0,0,0,.197,.267,'#ffed69',.21,8)
      post(0,.453,0,.28,.18,copper,.044,8)
      post(0,-.454,0,.045,.164,oak,.15,8)
      post(0,-.569,0,.066,.137,brass,.037,6)
      for(let i=0;i<6;i++){
        const a=i*tau/6
        beam([sin(a)*.194,-.3,cos(a)*.194],[sin(a)*.206,.3,cos(a)*.206],.026,oak)
      }
      glow(0,.04,.202,1.49,'#ff9f30',.82)
      glow(0,.025,.23,.52,'#fff9b4',.83)
    })
  }
  function hoop(x,y,z,r,thick,col,n=24,d=thick,begin=0,end=tau){
    const at=u=>[x+r*cos(u),y+r*sin(u),z]
    for(let i=0;i<n;i++)beam(at(begin+(end-begin)*i/n),at(begin+(end-begin)*(i+1)/n),thick,col,d)
  }
  function jar(x,y,z,k=1,c=jade){
    frame(x,y,z,0,k,()=>{
      post(0,.116,0,.119,.232,c,.17)
      post(0,.241,0,.172,.031,wheat,.167)
      post(0,.315,0,.167,.124,c,.063)
      post(0,.457,0,.063,.162,c)
      post(0,.558,0,.075,.042,brass)
      post(0,.58,0,.048,.045,oak)
    })
  }
  function arch(x,y,z,r,depth,accent){
    for(const s of pair) {
      timber(x+s*r,y/2,z,.215,y,depth,tar)
      box(x+s*r,y,z,.34,.114,depth+.04,accent)
    }
    hoop(x,y,z,r,.225,tar,18,depth,0,PI)
    hoop(x,y,z+depth*.5,r-.062,.05,accent,18,.06,0,PI)
    box(x,r+y,z+.025,.22,.37,depth+.056,accent)
  }
  const windows=[]
  function windowPane(x,y,z,r,h) {
    // The tint of the leaded glass follows exterior weather and time.
    const glass=texture('Bottle glass',52,74,(g,w,h)=>{
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const d=hypot(x-25.5,max(0,26-y))
        if(d>26)continue
        const s=x+112+y,t=y+112-x
        const tone=(floor(s/13)+floor(t/13)*3)%5
        const pane=['#81cfc6','#a4f7de','#ffdfa5','#b8ede4','#93d8e8'][tone]
        g.fillStyle=(!((s%13)*(t%13))||x===25||x===26)?'#1c3147':
          (d>22?brass:pane)
        g.fillRect(x,y,1,1)
        if(y>45&&d<22&&y%5===0){
          g.fillStyle='#fafed96c';g.fillRect(x,y,1,1)
        }
      }
    })
    const pane=kit.island('Milk glass',()=>sprite(x,y+(h+r)*.5,z,2*r,h+r,glass))
    windows.push(pane)
    arch(x,y+h,z+.052,r+.068,.196,copper)
    timber(x,y-.039,z+.05,2*r+.59,.125,.34,cedar)
    box(x,y+h,z+.075,r*2,.079,.09,tar)
    box(x,y+h*.5,z+.075,.067,h,.09,tar)
    wells.push([x,y+h,z+.11,r])
  }
  function garland(a,b,sag,flags=false) {
    const node=i=>[a[0]+(b[0]-a[0])*i/16,a[1]+(b[1]-a[1])*i/16-sin(i*PI/16)*sag,a[2]+(b[2]-a[2])*i/16]
    for(let i=0;i<16;i++){
      const p=node(i),q=node(i+1)
      beam(p,q,.038,copper)
      if(flags&&i%2===1){
        const tip=node(i+.5)
        tip[1]-=rr(.19,.38)
        tri(p,q,tip,pick([wheat,paint,'#dc4936',ivory]))
      }
    }
  }
  function buildShell() {
    const deck=boards(kit,plan,mill)
    quad([-half,0,front],[half,0,front],[half,0,back],[-half,0,back],ivory,deck)
    timber(0,-.31,(front+back)*.5,2*half+.36,.6,front-back+.35,tar)
    box(0,-.65,0,2*half+.72,.25,front-back+.69,ink)
    box(0,-.2,front+.19,2*half,.069,.06,copper)
    box(0,2.67,back-.17,half*2+.58,5.35,.33,mill?'#dcc4ab':'#b76144',mill?plaster:grain)
    for(const s of pair){
      // Following the rising gunwale keeps the near wall below eye level.
      const x=s*half
      for(let j=0;j<15;j++) {
        const y=.17+j*.334,edge=front-min(front-back-.17,max(0,j-1)*(mill?1.26:1.04))
        timber(x,y,(edge+back)*.5,.35,.331,edge-back,j===2?paint:j===3?trim:j%2?oak:tar)
        if(j===2||j===5||j===11)box(x-s*.18,y+.155,(edge+back)*.5,.059,.057,edge-back,brass)
      }
      for(let i=0;i<5;i++){
        const z=back+.21+(front-back-.4)*i*.25
        const h=max(.9,min(4.92,.87+(front-z)*(mill?.28:.34)))
        timber(x-s*.183,h*.5,z,.33,h,.311,trim)
        for(const k of [.24,h-.12])box(x-s*.183,k,z,.36,.121,.35,copper)
        if(i<4)beam([x-s*.21,h-.22,z],[x-s*.21,max(.7,h-.87),z+2.3],.157,cedar)
      }
      const w=half-1.21
      timber(s*(1.21+w*.5),.197,front,w,.42,.28,trim)
      box(s*(1.21+w*.5),.43,front,w,.079,.34,cedar)
      for(let i=0;i<7;i++){
        const x=s*(1.21+i*w/6)
        timber(x,.28,front,.18,.572,.362,tar)
        box(x,.574,front,.236,.065,.404,copper)
      }
      for(let i=0;i<4;i++) {
        const x=s*(1.18+.05*i)
        box(x,.08-.103*i,front+.12+i*.28,.113,.144,.286,copper)
      }
      lamp(s*(half-.53),2.36,-1.87,.81,3.09)
    }
    for(let i=0;i<4;i++){
      const y=.027-.103*i,z=front+.031+i*.28
      timber(0,y-.08,z,2.33+i*.11,.157,.295,i?tar:cedar)
      box(0,y-.023,z+.133,2.19+i*.1,.049,.054,i?oak:brass)
    }
    for(const s of pair) beam([0,.057,front+.14],[s*.363,.057,front-.276],.064,wheat,.048)
    for(let i=0;i<3;i++)timber(0,4.39+i*.42,back+.087,2*half,.401,.18,i===0?trim:tar)
    for(let i=-3;i<=3;i++){
      const x=i*(half-.19)/3
      timber(x,2.435,back+.139,.261,4.871,.32,tar)
      for(const s of pair) {
        if(abs(i+s)>3)continue
        beam([x,3.41,back+.153],[x+s*1.01,4.49,back+.153],.167,oak,.32,grain)
      }
      box(x,4.476,back+.18,.381,.142,.389,copper)
    }
    timber(0,4.52,back+.299,2*half+.52,.34,.56,tar)
    box(0,4.37,back+.56,2*half+.53,.059,.105,brass)
    box(0,.72,back+.028,2*half,1.45,.161,mill?'#cba189':trim,mill?masonry:grain)
    timber(0,1.455,back+.108,2*half,.142,.14,cedar)
  }
  buildShell()

  // Thin, irregular shafts across the dustier side of the light. Depth
  // testing anchors them behind the player and at each sill.
  function shafts() {
    const mat=keep(new T.ShaderMaterial({
      uniforms:{sun:daylight},transparent:true,depthWrite:false,side:T.DoubleSide,
      blending:T.AdditiveBlending,
      vertexShader:`
        varying vec2 v;
        void main() { v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
      `,
      fragmentShader:`
        varying vec2 v;
        uniform float sun;
        void main() {
          float side=smoothstep(0.,.28,v.x)*smoothstep(0.,.36,1.-v.x);
          float ray=.6+.23*sin(v.x*37.)+.06*sin(v.x*157.);
          vec3 col=mix(vec3(.24,.55,1.),vec3(1.,.92,.68),sun);
          gl_FragColor=vec4(col,side*ray*pow(v.y,1.6)*(.11+.27*sun));
        }
      `
    }))
    for(const [x,y,z,r] of wells) {
      const geom=keep(new T.PlaneGeometry(1,1))
      const p=geom.attributes.position
      for(let i=0;i<4;i++){
        const d=1-geom.attributes.uv.getY(i),u=p.getX(i)
        p.setXYZ(i,x+r*u*(2.5+d)+d*2.16,y+r*.44-d*(y+r*.44),z+d*4)
      }
      room.add(new T.Mesh(geom,mat))
    }
    const dust=keep(new T.BufferGeometry())
    const pos=[]
    for(let i=0;i<208;i++)pos.push(rr(-half,half),rr(.23,3.6),rr(back,front))
    dust.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    const mica=keep(new T.ShaderMaterial({
      uniforms:{t:clock,pixels:scale},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`
        uniform float t,pixels;
        varying float alpha;
        void main() {
          vec3 p=position;
          p.x+=sin(position.y*9.+t*.62)*.17;
          p.y+=cos(position.z+t*.4)*.22;
          alpha=.11+.32*pow(.5+.5*cos(t*1.7+position.x*2.6+position.y),4.);
          vec4 mv=modelViewMatrix*vec4(p,1.);
          gl_PointSize=clamp(.012*pixels/-mv.z,1.,4.);
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:'varying float alpha;void main(){gl_FragColor=vec4(1.,.87,.57,alpha);}'
    }))
    const dustCloud=new T.Points(dust,mica)
    room.add(dustCloud)
    motion.push((_,view)=>{dustCloud.visible=!view.reduceMotion&&!view.reduceFlashes})
  }
  function lightRoom(){
    const sky=new T.HemisphereLight('#dbedff','#9382ae',1.32)
    const sun=new T.DirectionalLight(mill?'#fff3d2':'#f6d2b6',1.72)
    sun.position.set(-3,8,-3.6)
    sun.target.position.set(1.2,0,1.5)
    sun.castShadow=true
    Object.assign(sun.shadow.camera,{left:-9,right:9,bottom:-9,top:9,near:.12,far:26})
    sun.shadow.mapSize.set(1536,1536)
    sun.shadow.normalBias=.018
    sun.shadow.bias=-.00016
    lights.push(sun)
    const spot=new T.SpotLight(mill?'#ffeab9':'#ffbe71',69,13,.83,.78,1.73)
    spot.position.set(.37,5.93,.64)
    spot.target.position.set(-.83,0,-2)
    room.add(spot,spot.target,sun,sun.target,sky)
    for(const group of windows)group.traverse(o=>{
      if(!o.isMesh)return
      const m=o.material
      o.castShadow=false
      m.emissiveMap=m.map
      m.emissive.set('#ededff')
      motion.push((_,view,d)=>{m.emissiveIntensity=.23+.71*d})
    })
    shafts()
    motion.push((_,view,d)=>{
      sun.intensity=.21+(mill?1.55:.84)*d
      sky.intensity=.73+d*.36
      spot.intensity=52+(1-d)*16
    })
  }
  return {...kit,keep,T,room,plan,grain,plaster,masonry,clock,lightRoom,prop,light,
    timber,jar,hoop,lamp,arch,windowPane,garland,animate:fn=>motion.push(fn),
    backdrop:new T.Color(0x100e1b),
    update(view){for(const fn of motion)fn(clock.value,view,daylight.value)},
    dispose(){for(const l of lights)l.shadow.dispose()}
  }
}
