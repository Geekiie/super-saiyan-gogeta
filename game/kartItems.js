// All pickup art is local to the circuit. A single instanced draw per shape
// serves every racer, lane and pickup burst on the track.
export function createKartItems(T,scene,track,boxes) {
  const {PI,sin,cos,max,min}=Math, tau=2*PI, h=PI/2
  const ink=0x141739,blue=0x2752ff,cyan=0x2efbff,gold=0xffc117,pink=0xff34b0,white=0xffffff
  const colors=[cyan,white,gold,pink,blue]
  const basic=new T.MeshBasicMaterial()
  const enamel=new T.MeshPhongMaterial({vertexColors:true,emissive:0x151125,shininess:45,specular:0x604867})
  const dummy=new T.Object3D(),color=new T.Color(),batches=[]
  // Draw each effect in road-local coordinates. Precompute the stationary
  // pickup frames and reuse a single temporary matrix for moving effects.
  const moving=new T.Matrix4(),orientation=new T.Euler()
  let surface=moving
  function frame({dist,side,air=0},matrix=moving) {
    const {x,y=0,z,yaw=0,pitch=0,roll=0}=track.at(dist,side)
    return matrix.makeRotationFromEuler(orientation.set(pitch,yaw,roll,'YXZ')).setPosition(x,y+air,z)
  }
  const pickups=boxes.map(box=>({frame:frame(box,new T.Matrix4()),hidden:box.hidden,age:1}))
  function batch(geometry,capacity,material=basic) {
    const mesh=new T.InstancedMesh(geometry,material,max(1,capacity))
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.count=0
    batches.push(mesh)
    scene.add(mesh)
    return (tint,x,y,z,sx=1,sy=sx,sz=sx,yaw=0,pitch=0,roll=0)=>{
      if(mesh.count>=capacity || sx<=0) return
      dummy.position.set(x,y,z)
      dummy.rotation.set(pitch,yaw,roll,'YXZ')
      dummy.scale.set(sx,sy,sz)
      dummy.updateMatrix()
      mesh.setMatrixAt(mesh.count,dummy.matrix.premultiply(surface))
      mesh.setColorAt(mesh.count++,color.setHex(tint))
    }
  }
  function badge(points,depth) {
    const path=new T.Shape()
    points.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y))
    path.closePath()
    return new T.ExtrudeGeometry(path,{depth,bevelSegments:1,bevelThickness:.008,bevelSize:.009})
  }
  function model(draw) {
    const vertices=[],normals=[],rgb=[],indices=[]
    function add(shape,c,x,y,z,yaw=0,pitch=0,roll=0) {
      dummy.position.set(x,y,z)
      dummy.rotation.set(pitch,yaw,roll,'YXZ')
      dummy.scale.setScalar(1)
      dummy.updateMatrix()
      shape.applyMatrix4(dummy.matrix)
      const start=vertices.length/3
      vertices.push(...shape.attributes.position.array)
      normals.push(...shape.attributes.normal.array)
      color.setHex(c)
      for(let i=0;i<shape.attributes.position.count;i++)rgb.push(color.r,color.g,color.b)
      if(shape.index)for(const j of shape.index.array)indices.push(start+j)
      else for(let j=start;j<vertices.length/3;j++)indices.push(j)
      shape.dispose()
    }
    draw(add,(c,y,top,base,height)=>add(new T.CylinderGeometry(top,base,height,16),c,0,y,0))
    const geo=new T.BufferGeometry()
    for(const [key,data] of Object.entries({position:vertices,normal:normals,color:rgb}))
      geo.setAttribute(key,new T.Float32BufferAttribute(data,3))
    geo.setIndex(indices)
    return geo
  }
  // An electric cell has four enamel faces so its white flash stays legible
  // as it turns. Thick end caps carry the yellow and magenta lane colors.
  const cell=batch(model((add,lathe)=>{
    lathe(blue,0,.515,.515,.86)
    for(const side of [-1,1]) {
      lathe(ink,side*.435,.588,.588,.104)
      lathe(cyan,side*.405,.594,.594,.036)
      lathe(side>0?gold:pink,side*.52,side>0?.446:.575,side>0?.575:.446,.102)
      lathe(ink,side*.574,.353,.353,.03)
      lathe(cyan,side*.595,.236,.236,.018)
    }
    for(let j=0;j<4;j++) {
      const yaw=j*h, s=sin(yaw),c=cos(yaw)
      const flash=[[-.04,.337],[.18,.337],[.025,.074],[.218,.074],
        [-.112,-.34],[-.043,-.061],[-.206,-.061]]
      for(const [tint,scale,d] of [[ink,1.18,.512],[white,1,.558]]) {
        add(badge(flash.map(([x,y])=>[x*scale,y*scale]),.034),tint,d*s,0,d*c,yaw)
      }
      const corner=yaw+PI/4
      add(new T.BoxGeometry(.074,.794,.059),cyan,.515*sin(corner),0,.515*cos(corner),corner)
    }
  }),boxes.length,enamel)
  const mine=batch(model((add,lathe)=>{
    lathe(ink,.122,.64,.72,.19)
    lathe(0xff1b41,.239,.535,.644,.137)
    lathe(ink,.332,.407,.479,.086)
    lathe(0xff2344,.416,.31,.366,.127)
    for(let i=0;i<8;i++) {
      const a=i*PI/4
      add(new T.BoxGeometry(.211,.092,.165),gold,.6*sin(a),.187,.6*cos(a),a,0,.22)
    }
  }),32,enamel)
  const shell=batch(model((add,lathe)=>{
    lathe(ink,.23,.72,.53,.18)
    lathe(gold,.35,.74,.74,.13)
    add(new T.SphereGeometry(.68,20,10,0,tau,0,h).scale(1,.83,1),0x094954,0,.4,0)
    for(let i=0;i<8;i++){
      const a=i*PI/4
      add(new T.CylinderGeometry(.208,.23,.07,6),i%2?0x31e699:0x15b594,
        .525*sin(a),.744,.525*cos(a),a,.81)
    }
    lathe(0x73ffd0,.949,.238,.30,.078)
  }),8,enamel)
  const star=batch(badge(Array.from({length:10},(_,i)=>{
    const r=i%2?.49:1
    return [sin(i*PI/5)*r,cos(i*PI/5)*r]
  }),.22),24)
  const diamond=batch(new T.OctahedronGeometry(1),boxes.length*20+120)
  const ring=batch(new T.TorusGeometry(1,.034,5,44),boxes.length*2+80)
  const shadow=batch(new T.CircleGeometry(1,22),boxes.length+32,
    new T.MeshBasicMaterial({transparent:true,opacity:.34,depthWrite:false}))
  const arc=batch(new T.BoxGeometry(),1024)
  const glow=batch(new T.SphereGeometry(1,32,18),boxes.length+12,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 normalEye,eye,tint;
      void main(){
        vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
        normalEye=normalMatrix*mat3(instanceMatrix)*normal;
        eye=-p.xyz;
        tint=instanceColor;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 normalEye,eye,tint;
      void main(){
        float rim=1.-abs(dot(normalize(normalEye),normalize(eye)));
        float shine=pow(rim,2.3);
        gl_FragColor=vec4(mix(tint,vec3(1.),shine),.08+.8*shine);
        #include <colorspace_fragment>
      }`
  }))
  function update(dt,t,racers=[],mines=[],pulses=[],shells=[]) {
    for(const mesh of batches)mesh.count=0
    for(let i=0;i<pickups.length;i++) {
      const p=pickups[i],phase=t*3.7+i*2.1
      surface=p.frame
      const y=1.07+.116*sin(phase)
      if(boxes[i].hidden && !p.hidden)p.age=0
      p.hidden=boxes[i].hidden
      if(!p.hidden) {
        cell(white,0,y,0,1,1,1,2.27*t+i*.43,.104*sin(phase),.12*cos(phase))
        shadow(ink,0,.044,0,.66,.66,1,0,-h)
        ring(cyan,0,.056,0,.544,.544,.544,0,h)
        glow(cyan,0,y,0,.754,.826,.754)
        ring(gold,0,y,0,.806,.806,.806,phase*.55,h+.51)
        for(let j=0;j<3;j++) {
          const a=phase+j*tau/3, size=.047+.035*sin(phase*3+j)
          diamond(j?white:gold,.86*cos(a),y+.61*sin(a*2),.86*sin(a),size,size*2.23,size,a)
        }
      }
      if(p.age<.56) {
        const k=p.age/.56,fade=1-k
        const r=.65+2.2*(1-fade**3)
        if(k<.68)ring(white,0,.12+k,0,r,r,r,0,h)
        for(let j=0;j<18;j++){
          const a=j*2.4, len=r*(.71+.34*sin(j*76)),size=fade*(.115+.043*cos(j*37))
          diamond(colors[j%5],len*cos(a),1+k*(4+3*sin(j*63))-3*k*k,len*sin(a),
            size,size*1.98,size*.74,a+9*k,12*k,2*a)
        }
        p.age+=dt
      }
    }
    for(const k of racers) {
      if(!k || !(k.shield>0 || k.stun>0)) continue
      surface=frame(k)
      if(k.shield>0) {
        const tint=k.shield<1 && sin(t*26)>0?gold:cyan
        const r=1.64+.046*sin(t*9)
        glow(tint,0,.86,0,r,r*.86,r)
        for(let j=0;j<2;j++)ring(j?white:tint,0,.84,0,r*.985,r*.985,r*.42,
          t*2.1+PI*j,h+.458)
      }
      if(k.stun>0) {
        for(let i=0;i<5;i++) {
          const a=t*7+i*tau/5
          star(i%2?white:gold,.762*cos(a),1.98+.187*sin(a*2),.762*sin(a),
            .225,.225,.225,0,0,a)
        }
      }
    }
    for(const s of shells) {
      surface=frame(s)
      shell(white,0,.06,0,1,1,1,t*21)
      shadow(ink,0,.045,0,.76,.76,1,0,-h)
      for(let j=1;j<=7;j++){
        const size=(8-j)*.032
        diamond(j%2?0x46ffad:gold,.14*sin(t*30-j),.43,s.dir*j*.62,size,size,size*2.2)
      }
    }
    for(const m of mines) {
      surface=frame(m)
      const blink=sin(t*21)>0
      mine(white,0,0,0,1,1,1,t*2.6)
      ring(blink?0xff304a:gold,0,.066,0,.846,.846,.846,0,h)
      diamond(blink?white:0xff1235,0,.537,0,.238,.153,.238,t*3)
    }
    for(const pulse of pulses) {
      surface=frame(pulse)
      const r=pulse.radius
      if(!(r>0))continue
      ring(blue,0,.172,0,r,r,.5,0,h)
      ring(white,0,.24,0,r*.973,r*.973,.46,0,h)
      ring(cyan,0,.18,0,r*.899,r*.899,.44,0,h)
      let px=r,pz=0
      for(let j=1;j<=64;j++) {
        const a=j*tau/64,side=j%2?.14+.069*sin(t*39+j*74):0
        const nx=r*(1+side)*cos(a),nz=r*(1+side)*sin(a)
        const dx=nx-px,dz=nz-pz
        arc(j%3?cyan:white,(px+nx)/2,.41,(pz+nz)/2,.092,.136,Math.hypot(dx,dz)+.04,Math.atan2(dx,dz))
        px=nx;pz=nz
      }
    }
    for(const mesh of batches) {
      mesh.visible=mesh.count>0
      if(!mesh.visible) continue
      mesh.instanceMatrix.needsUpdate=true
      mesh.instanceColor.needsUpdate=true
    }
  }
  return {update}
}
