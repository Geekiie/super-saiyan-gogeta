// The upper lip of Reedwake's flooded basin. The west and east ridges fall
// into a saddle beneath the last light. The camera can descend from Dunlin
// to the waterline without moving or repainting the distant scenery.
const {abs,ceil,floor,min,max,sin,cos,sqrt,round}=Math
const width=1536

function brush(c,seed) {
  function random(a=0,b=1) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return a+(b-a)*seed/4294967296
  }
  function box(x,y,w,h,col) {
    c.fillStyle=col
    c.fillRect(round(x),round(y),round(w),round(h))
  }
  return {random,box}
}

// Pigment mask. Red is cloud density, green is fire along the lower
// edge, and blue is starlight behind the clouds. The sun and its halo
// stay fixed while the cloud banks travel east.
function cloudbank(c,w,h) {
  const {random,box}=brush(c,87364)
  box(0,0,w,h,'#000000')
  for(let i=0;i<1100;i++){
    const x=random(0,w),y=random(0,h-22)
    if(i%43===0){
      box(x-1,y,3,1,'#00006c')
      box(x,y-1,1,3,'#00006c')
    }
    box(x,y,1,1,'rgb(0,0,'+floor(random(55,245))+')')
  }
  // Each mass is painted from the ground up. Several tiers of scallops
  // overlap, leaving small irregular bands of salmon and reflected light.
  function bank(x,y,r,weight) {
    const line=[]
    for(let i=0;i<24;i++){
      const a=random(-1,1)
      const b=1-a*a
      line.push([x+a*r*3.2,y-r*b*random(.03,.56),r*random(.19,.84)*(.21+b),random(.53,1.05)])
    }
    for(const [shift,ink] of [
      [0,'#02f700'],[.07,'#45ac00'],[.13,'#826700'],[.24,'#ba3600'],[.33,'#dd1000']
    ]){
      c.globalAlpha=weight
      for(const [cx,cy,s,tilt] of line){
        const k=s*(1-shift*.35)
        const v=max(1,round(k*tilt*.76))
        for(let row=-v;row<=v;row++){
          const u=1.67*k*sqrt(max(0,1-row*row/(v*v)))
          box(cx-u+row*.4,cy+row-r*shift,2*u,1,ink)
        }
      }
    }
    c.globalAlpha=1
  }
  for(let i=0;i<47;i++)bank(random(0,w),random(139,348),random(3,38),random(.53,.92))
  for(const [x,y,r] of [[460,345,32],[604,304,31],[702,343,11],[856,320,15],[937,337,22],[1005,317,39]])
    bank(x,y,r,.96)
  for(let i=0;i<173;i++){
    const x=random(0,w),y=random(282,414)
    box(x,y,random(4,67),1,i%3?'#02ec0041':'#f05c0023')
  }
}

// Each 2D island is carried on its own plane. In the ridge mask red
// records the chalk and slope light, green the dark facets and blue the
// lamps of the upper gate. This keeps their luminance independent at dusk.
function ridge(c,w,h,level) {
  const {random,box}=brush(c,1879+level*71)
  const heights=[
    [103,147,83,109,124,96,141,78,119,92,89,36,20,18,28,63,42,87,136,92,101,130,64,121,138],
    [84,114,70,82,78,119,88,76,95,65,42,37,16,10,54,27,56,81,76,113,64,111,91,71,114],
    [97,66,41,80,70,59,107,69,58,30,49,9,3,2,9,45,52,49,62,79,92,68,91,64,59]
  ][level]
  const top=new Int16Array(w)
  for(let i=0;i<w;i++){
    const a=i/64,j=floor(a),t=a-j
    const y=(1-t)*heights[j]+t*heights[j+1]
    const small=sin(i*.086+level)*4+cos(i*.033+level)*5+sin(i*.37)*1.78
    top[i]=h-9-round(max(1,y+min(y*.03,1)*(small+random(-1.4,1.4))))
  }
  for(let x=0;x<w;x++){
    const y=top[x]
    const edge=x<w/2?1:-1
    // Broken warm cap and vertical faces of the limestone beds.
    const sun=max(0,min(1,((top[x+edge*11]??y)-y)*.07+.39))
    const light=floor((104+random(-10,17))*sun)
    const k=round(random(9,48)*(1+sun))
    box(x,y,1,h-y,'rgb('+light+',0,0)')
    box(x,y,1,2,'#c10a00')
    box(x,y+2,1,k,'rgb('+min(252,light+41)+',0,0)')
    if(random()<.16)box(x,y+random(6,28),1,random(9,44),'#00a4004b')
  }
  for(let i=0;i<630;i++){
    const x=floor(random(0,w)),y=top[x]
    box(x,y+random(10,62),random(2,10),1,i%2?'#fe21003d':'#002c001f')
  }
  function spire(x,base,size,lit) {
    const y=base-size
    const a=max(2,floor(size*.136))
    box(x-a,y,2*a,ceil(size)+1,'#007100')
    const side=x<w*.5?1:-1
    box(x+(side>0?a-1:-a),y,1,size,'#c60000')
    box(x-a-1,y+3,2*a+2,1,'#002700')
    for(let b=0;b<size*.6;b++) {
      const d=max(0,round((a+1)*(1-b/(size*.6))))
      box(x-d,y-b,2*d+1,1,'#008a00')
    }
    if(lit) {
      box(x-1,y+1,2,2,'#e000ff')
      for(let i=7;i<size-1;i+=5)box(x-1,y+i,1,2,'#6a0084')
    }
    if(size>20)box(x,y-size*.6-3,1,6,'#ac0000')
  }
  if(level===1) {
    // A chain of lookout towers follows the shelf, ending at the pass.
    for(const x of [302,417,511,582,638,677,856,916,1033,1118,1280]){
      const size=random(12,25)
      spire(x,top[x]+4,size,true)
      spire(x+7,top[x+7]+2,size*.7,false)
    }
  }
  if(level===2){
    for(let i=0;i<570;i++) {
      const x=floor(random(10,w-10))
      if(abs(x-w/2)<88)continue
      const y=top[x]+1
      for(let j=0,r=random(4,16);j<r;j++){
        const d=floor((r-j)*.176)
        box(x-d,y-j,1+2*d,1,'#009000')
      }
    }
    for(const x of [568,649,911,977,1085]) {
      for(let i=-15;i<=15;i+=5)spire(x+i,top[x+i]+3,random(5,11),true)
      spire(x,top[x]+5,random(20,29),true)
    }
  }
}

// All calculations here use the display palette, matching the lake's
// custom shader. No scene fog on these layers. The valley floor already
// fades into the same haze as the far edge of the water.
const vertexShader=`
  varying vec2 tex;
  varying vec3 p;
  void main(){
    tex=uv;
    p=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`
const fragmentShader=`
  varying vec2 tex;
  varying vec3 p;
  uniform sampler2D paint;
  uniform float daylight,rain,clock,layer;
  uniform vec3 mist;
  void main(){
    float day=smoothstep(.05,.93,daylight);
    float dusk=4.*day*(1.-day);
    vec2 sight=(p.xy-vec2(43.,3.65))*128./(18.-p.z);
    vec2 r=sight-vec2(0.,3.8);
    float radius=length(r);
    float falloff=1.-smoothstep(.0,47.,radius);
    vec3 storm=mix(vec3(.16,.21,.38),vec3(.55,.66,.78),day);
    vec3 ray=mix(vec3(.44,.82,1.),vec3(1.,.85,.5),day);
    vec3 col;
    if(layer<.5){
      // Wrap twice for mirrored tiles. A fixed wind prevents an abrupt
      // jump when a shower starts after a long play session.
      float cloudShift=mod(clock*.00031,2.);
      vec2 sky=vec2((p.x-43.)/228.+.5,(p.y+6.)/66.5);
      // Anchor the pixel grid to the sky as the painted mass moves
      // through it. Bilinear sampling of the pigment softens subpixel
      // motion without blurring the outlines of the island silhouettes.
      vec2 grid=vec2(1536.,448.);
      vec2 drift=(floor(sky*grid)+.5)/grid-vec2(cloudShift,0.);
      vec3 mask=texture2D(paint,drift).rgb;
      float stars=texture2D(paint,sky+vec2(.5*floor(sky.y),0.)).b*(1.-mask.r);
      float h=max(0.,p.y);
      float upper=smoothstep(12.,63.,h);
      float lower=smoothstep(.0,28.,h);
      vec3 noon=mix(vec3(1.,.812,.51),vec3(.852,.475,.493),lower);
      noon=mix(noon,vec3(.193,.19,.39),upper);
      vec3 eve=mix(vec3(.37,.49,.70),vec3(.1,.117,.292),lower);
      eve=mix(eve,vec3(.04,.042,.13),upper);
      col=mix(eve,noon,day)+dusk*vec3(.21,.051,.041)*(1.-upper);
      col=mix(col,storm*(1.-.64*upper),rain*.8);
      col+=stars*(1.-day)*(1.-rain)*vec3(.72,.93,1.);
      float cloud=1.-smoothstep(33.,58.,h);
      vec3 shadow=mix(vec3(.09,.121,.275),vec3(.37,.249,.404),day);
      col=mix(col,mix(shadow,storm*.62,rain*.72),mask.r*cloud*(.65+.15*rain));
      col+=mask.g*cloud*ray*(.42-.28*rain)*(.24+.76*day);
      col+=falloff*falloff*ray*vec3(.34,.24,.26)*(1.-.91*rain)*(.54+.46*day);
      col+=ray*.31*exp(-.145*radius)*(1.-.85*rain);
      float disc=1.-smoothstep(3.53,3.69,radius);
      vec2 lunar=floor(r*5.)*.2;
      float shadows=1.-smoothstep(1.25,1.47,length(lunar-vec2(-1.8,.7)));
      shadows+=1.-smoothstep(.76,.92,length(lunar-vec2(-.3,1.32)));
      shadows+=1.-smoothstep(.55,.7,length(lunar-vec2(-1.44,-1.1)));
      shadows+=1.-smoothstep(.5,.64,length(lunar-vec2(1.31,-1.74)));
      vec3 moon=vec3(.865,.974,1.)-min(1.,shadows)*vec3(.127,.064,.021);
      vec3 sun=vec3(1.,1.,.957)+vec3(.0,.0,.03)*r.y;
      float veil=mask.r*(1.-smoothstep(.0,6.,abs(r.y+1.5)));
      col=mix(col,mix(moon,sun,day),disc*(1.-.88*rain)*(1.-.22*veil));
    }else {
      vec4 ink=texture2D(paint,tex);
      if(ink.a<.47) discard;
      float far=1.-(layer-1.)*.5;
      float fog=1.-smoothstep(-2.,7.+5.*far,p.y);
      vec3 peak=mix(vec3(.25,.218,.384),vec3(.81,.424,.468),far);
      vec3 night=mix(vec3(.07,.081,.185),vec3(.21,.259,.456),far);
      vec3 base=mix(vec3(.24,.332,.519),vec3(.902,.597,.482),day);
      col=mix(night,peak,day)+dusk*vec3(.114,.066,.098);
      col+=ray*(ink.r*.24-ink.g*.16);
      col=mix(col,base,.65*fog);
      col=mix(col,storm,rain*(.18+.38*far+.18*fog));
      col+=ray*falloff*falloff*(.22+.36*far)*(.53+.47*day)*(1.-.65*rain);
      col+=ink.b*vec3(.89,.55,.239)*(1.-day*.85)*(1.-.57*rain);
    }
    float shore=smoothstep(-1.2,2.8,p.y);
    // Blend cliffs into the lake fog at steep viewing angles. High
    // streets can look over the roofline during the camera transition.
    float steep=smoothstep(5.,14.,cameraPosition.y);
    gl_FragColor=vec4(mix(mist,col,shore*(1.-steep)),1.);
  }`

export function createDunlinSky({THREE:T},scene,keep,{daylight,rain,clock}){
  const mist={value:new T.Color()}
  function sheet(z,layer){
    const el=document.createElement('canvas')
    el.width=width
    el.height=layer?208:448
    const c=el.getContext('2d',{willReadFrequently:true})
    if(layer)ridge(c,el.width,el.height,layer-1)
    else cloudbank(c,el.width,el.height)
    const map=keep(new T.CanvasTexture(el))
    map.magFilter=layer?T.NearestFilter:T.LinearFilter
    map.minFilter=T.LinearMipmapLinearFilter
    map.wrapS=map.wrapT=T.MirroredRepeatWrapping
    const material=keep(new T.ShaderMaterial({
      uniforms:{daylight,rain,clock,mist,layer:{value:layer},paint:{value:map}},
      vertexShader,fragmentShader
    }))
    const w=(18-z)*1.78,h=layer?w*el.height/width:240
    const geo=keep(new T.PlaneGeometry(w*3,h))
    const uv=geo.getAttribute('uv')
    for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*3-1)
    const mesh=new T.Mesh(geo,material)
    mesh.position.set(43,h*.5-(layer?2.3:6),z)
    mesh.name=layer?'Reedwake cliff '+layer:'Reedwake sky'
    scene.add(mesh)
  }
  sheet(-110,0)
  sheet(-94,1)
  sheet(-71,2)
  sheet(-48,3)
  return function update(){
    const fog=scene.fog??scene.parent?.fog
    if(fog)mist.value.copyLinearToSRGB(fog.color)
  }
}
