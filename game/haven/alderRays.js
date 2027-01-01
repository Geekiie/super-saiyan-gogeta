// Light pierced by moving branches. Ribbons of dust are rooted in actual
// gaps in the canopy. The opaque pass cuts each one at the ground and
// timbers. Twilit beams are faint and cooler than the water.
export function buildRays(k,t,{THREE:T,world,keep,uniforms}) {
  const seeds=[
    [-15,12.7,3.1],[-11.2,9,2.8],[-10.1,18.8,2.1],[-8,21,2.8],[-5.5,23,1.21],
    [-23.5,9.3,2.4],[-18,-.4,2.4],[-24,2,2.3],[-12,-14,2.7],
    [-4.7,1.6,2.7],[4.1,7.9,1.44],[0,14.3,3.3],
    [7,16,2.1],[10,12.9,1.85],[15,12.2,3.21],[14,-.3,3.01],
    [23,7,1.72],[21,-15,2.76],[13,-17,2.11],[30,5,3.41],[26,12,3.1],
    [9.8,-10.8,2.1],[29.4,-4.7,2.3],[-29,18.1,4.1],[-22.6,24,2.64],
    [10.6,23,1.52],[16.4,24,2.3],[21,18,1.81],[-30,5,2.7]
  ]
  const positions=[],idx=[],uv=[],phase=[]
  k.random(470)
  for(const [x,z,width] of seeds) {
    const y=t.ground(x,z)
    const u=positions.length/3,n=k.rr(0,41)
    for (const a of [0,1]) for(const b of [-1,1]) {
      const h=a*14-1
      positions.push(x-h*.68+b*width*(1-.39*a),y+h,z-h*.35)
      uv.push(b,a)
      phase.push(n)
    }
    idx.push(u,u+1,u+3,u,u+3,u+2)
  }
  const geo=keep(new T.BufferGeometry())
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('phase',new T.Float32BufferAttribute(phase,1))
  geo.setIndex(idx)
  const mat=keep(new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    uniforms:{...uniforms,quiet:{value:1}},
    vertexShader:`
      varying vec2 loc;
      varying vec3 world;
      varying float seed;
      attribute float phase;
      void main() {
        loc=uv;
        world=position;
        seed=phase;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 loc;
      varying vec3 world;
      varying float seed;
      uniform vec3 player;
      uniform float clock,daylight,rain,quiet;
      void main() {
        float x=loc.x,y=loc.y;
        float depth=length(world.xz-player.xz);
        vec3 d=world-player;
        float beam=exp(-5.*x*x)*(1.-smoothstep(.62,.96,y))*smoothstep(.0,.23,y);
        float drift=quiet*clock;
        float pattern=.62+.16*sin(18.*x+seed+drift*.58)+.14*cos(45.*x-seed*.9-drift*.21)+
          .08*sin(53.*x+seed*.37+drift*.74);
        float core=1.-smoothstep(.025,.113,abs(x+.31+.018*sin(seed+drift*.47)));
        float point=exp(-42.*pow(abs(.24-x),1.21));
        float haze=(.93+.07*sin(drift*.48+seed))*(1.-rain*.89);
        float fade=1.-smoothstep(15.,27.,depth);
        if(d.z>0.) fade*=smoothstep(1.65,3.8,length(vec2(d.x,d.y-d.z*.83-.89)));
        vec3 tint=mix(vec3(.4,.61,.98),vec3(1.,.87,.52),daylight);
        gl_FragColor=vec4(tint,haze*fade*beam*(.36*pattern+.061*core+.09*point)*(.36+daylight*.64));
      }`
  }))
  mat.forceSinglePass=true
  const rays=new T.Mesh(geo,mat)
  rays.name='Between the alders'
  rays.renderOrder=2
  world.add(rays)
  return (time,view)=>{
    mat.uniforms.quiet.value=view.reduceMotion||view.reduceFlashes?0:1
  }
}
