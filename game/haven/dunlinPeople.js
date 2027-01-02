// Art and animation for Dunlin. Simulation and dialogue supply positions,
// actions and facing, so the same figures work in a party or an interior.
const {PI,sin,cos,round,min,max,abs,exp}=Math
const scale=36
const local='@keeper', guest='@partner'
const roles=new Set(['pilot','dessa','cook','dog','tavi','trader','fishmonger','potter','passenger','orro','villager','eda','finch','dyer'])
const scales={keeper:1.72*scale/69,dog:.94,tavi:.82,cook:.95,trader:.93,passenger:.86,fishmonger:.9,pilot:.86,finch:.95,dyer:.9}
const byName={inga:'pilot',hob:'cook',kettle:'dog',bram:'trader',sella:'fishmonger',perrin:'potter',linn:'passenger',mile:'villager'}
function style(actor) {
  const id=String(actor.id).toLowerCase()
  const role=String(actor.role).toLowerCase()
  return roles.has(id)?id:roles.has(role)?role:Object.hasOwn(byName,id)?byName[id]:'villager'
}
function stagger(id) {
  let x=13
  for(let i=0;i<id.length;i++)x=(Math.imul(16777619,x)^id.charCodeAt(i))>>>0
  return (x%1967)/307
}

export function createPeople(ctx,scene,camera) {
  const {THREE:T,modules}=ctx
  const heads=modules['haven/headAtlas.js'].createHeads(ctx)
  const {keeperColors,partnerColors,clasp}=modules['haven/spriteKeeper.js']
  const {createRaster}=modules['haven/spriteRaster.js']
  const {drawFigure}=modules['haven/citizenFigure.js']
  const {drawSpaniel}=modules['haven/citizenSpaniel.js']
  const portrait=modules['haven/citizenPortrait.js'],artist=modules['haven/citizenProps.js']
  const actors=new Map(), group=new T.Group()
  group.name='Keepers and people of Dunlin'
  scene.add(group)

  // Feather a foot contact patch along walkable slopes. The actual cutout
  // casts a second, long shadow from the sun through the scene shadow map.
  const alpha=new Uint8Array(32*32*4)
  for(let i=0;i<1024;i++) {
    const x=(i%32-15.5)/15.5,y=((i>>5)-15.5)/15.5
    alpha.fill(255,4*i,4*i+3)
    alpha[i*4+3]=round(255*max(0,1-x*x-y*y)**2)
  }
  const ramp=new T.DataTexture(alpha,32,32)
  ramp.magFilter=T.LinearFilter
  ramp.needsUpdate=true
  const shadow=new T.MeshBasicMaterial({map:ramp,color:0x261627,transparent:true,opacity:.64,
    depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  const plane=new T.PlaneGeometry(1,1).rotateX(-PI/2)
  const width=112,height=96,ox=56,oy=86
  const sheetPlane=new T.PlaneGeometry(width/scale,height/scale)
  sheetPlane.translate(0,(oy-height*.5)/scale,0)
  const matrix=new T.Matrix4(),frustum=new T.Frustum(),bound=new T.Sphere(new T.Vector3(),1.48)
  const aim=new T.Vector3(),up=new T.Vector3(0,1,0)
  const euler=new T.Euler(0,0,0,'YXZ')
  const keeper={value:new T.Vector3()},tint=new T.Color(),visitorFade={value:0}
  let cycle=0

  function foreground(shader) {
    // Players can walk through each other. Use the same stipple as the
    // rooftops, confined to a small oval over the local face and torso.
    // The depth pass still casts the real, fully opaque silhouette.
    shader.uniforms.rhKeeper=keeper
    shader.uniforms.rhVisitorFade=visitorFade
    shader.fragmentShader='uniform vec3 rhKeeper; uniform float rhVisitorFade;\n'+shader.fragmentShader.replace(
      '#include <alphatest_fragment>',`
      #include <alphatest_fragment>
      if(rhVisitorFade>0.0 && fract(dot(floor(gl_FragCoord.xy),vec2(.5,.25))) < rhVisitorFade) discard;
      if (vViewPosition.z < rhKeeper.z) {
        vec2 p = vViewPosition.xy - rhKeeper.xy * vViewPosition.z / rhKeeper.z;
        float fade = 1. - smoothstep(.25,.49,length(p*vec2(1.,.71)));
        float grain = fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
        if(grain < .73*fade) discard;
      }`)
  }

  function add(id,role,look) {
    const style=look&&modules['haven/appearance.js']?.resolveLook(ctx,look)
    const cloth=style?.palette??portrait.colors(id===guest?partnerColors:keeperColors,role)
    const sheet=createRaster(T,width,height,ox,oy,cloth)
    const image=sheet.texture
    const shade=new T.MeshLambertMaterial({map:image,emissiveMap:image,alphaTest:.5,
      color:new T.Color(.42,.42,.42),emissive:new T.Color(.66,.65,.68),
      side:T.DoubleSide,shadowSide:T.DoubleSide})
    if(id===local) {
      // At a shared spawn the two meshes can be exactly coplanar.
      shade.polygonOffset=true
      shade.polygonOffsetUnits=-4
    }else shade.onBeforeCompile=foreground
    const sprite=new T.Mesh(sheetPlane,shade)
    sprite.name='Dunlin · '+id
    sprite.castShadow=sprite.receiveShadow=true
    const foot=new T.Mesh(plane,shadow)
    foot.name=sprite.name+' · contact'
    foot.renderOrder=2
    group.add(sprite,foot)
    const seed=stagger(String(id))
    const pose={role,artist,clasp,portrait,heads:style?.heads??heads,partner:id===guest,front:1,side:0,act:'idle',time:seed,phase:0,effort:0,run:0}
    const actor={id,look,role,sprite,foot,sheet,pose,draw:role==='dog'?drawSpaniel:drawFigure,
      seed,frame:-1,cycle,ax:Infinity,az:Infinity,dir:0}
    actors.set(id,actor)
    return actor
  }
  function remove(o) {
    o.sprite.removeFromParent()
    o.foot.removeFromParent()
    o.sprite.material.dispose()
    o.sheet.texture.dispose()
    actors.delete(o.id)
  }
  function place(actor,id,role,dt,t,view) {
    if (!actor || !Number.isFinite(actor.x) || !Number.isFinite(actor.z)) return
    let o=actors.get(id)
    const look=id===local?view.look:id===guest?view.partnerLook:undefined
    if(o && (o.role!==role||o.look!==look)) {remove(o);o=null}
    const x=actor.x,z=actor.z,y=actor.y??view.ground?.(x,z)??0
    if(!Number.isFinite(y))return
    bound.center.set(x,y+.87,z)
    if(!frustum.intersectsSphere(bound)){
      if(o){o.sprite.visible=o.foot.visible=false;o.cycle=cycle}
      return
    }
    o??=add(id,role,look)
    const {pose,sprite,foot}=o
    o.cycle=cycle
    sprite.visible=foot.visible=true
    sprite.position.set(x,y+.034,z)
    sprite.material.emissive.copy(tint)
    // Partially tilt toward the lens. Retain height in world space so the
    // sun can cast the figure onto the paving without squashing the shadow.
    sprite.rotation.set(euler.x*.37,euler.y,0,'YXZ')
    const size=scales[role]??.92
    const pitch=cos(.63*euler.x)
    const yaw=(Number.isFinite(actor.yaw)?actor.yaw:0)-euler.y
    const dir=round(yaw*4/PI)&7
    const mirror=dir>4
    sprite.scale.set(mirror?-size:size,size/max(.82,pitch),1)
    foot.position.set(x,y+.025,z)
    foot.scale.set(role==='dog'?1.05:1.26,1,.74)
    if(view.ground && (abs(o.ax-x)+abs(o.az-z)>.04)) {
      const g=view.ground
      const dx=g(x-.18,z)-g(x+.18,z),dz=g(x,z-.18)-g(x,z+.18)
      if(Number.isFinite(dx+dz)&&abs(dx)+abs(dz)<.5){
        aim.set(dx,.36,dz).normalize()
        foot.quaternion.setFromUnitVectors(up,aim)
      }else foot.quaternion.identity()
      o.ax=x;o.az=z
    }
    const v=min(9,max(0,actor.speed||0)),dog=role==='dog',reduce=view.reduceMotion
    const run=min(1,max(0,(v-3)/2.4))
    // A short, slow step still needs a full weight transfer. Scale cadence
    // and reach together for the townsfolk walking at roughly 1 metre/sec.
    const target=dog?min(1,v*.58):min(1,Math.sqrt(v/2.45))
    const follow=o.frame===-1?1:1-exp(-dt*20)
    pose.effort+=(target-pose.effort)*follow
    pose.run+=(run-pose.run)*follow
    const stride=dog ? .98+run*.66 : (1.66+run*.69)*max(.42,target)*size/scales.keeper
    pose.phase=(pose.phase+dt*v*2*PI/stride)%(2*PI)
    const idle=pose.effort<.02
    const act=actor.action||'idle'
    const weapon=actor.weapon||'longsword'
    if(idle&&v===0)pose.run=pose.effort=0
    const frame=idle&&reduce?-2:Math.floor((t+o.seed)*(idle?15:reduce?16:role==='keeper'?60:30))
    const relic=id===local?view.relic:id===guest?view.partnerRelic:0
    if(o.frame===frame&&pose.relic===relic && dir===o.dir && pose.act===act && pose.weapon===weapon&&pose.reduce===reduce)return
    pose.relic=relic
    o.frame=frame;o.dir=dir
    const time=t+o.seed
    pose.time=reduce?o.seed:time
    pose.side=dir%4===0?0:abs(sin(dir*PI/4))
    pose.front=dir%4===2?0:cos(dir*PI/4)
    pose.act=act
    pose.reduce=reduce
    pose.weapon=weapon
    pose.blink=!reduce&&(time%(3.6+o.seed*.3)<.14)
    pose.talk=!reduce&&act==='talk'&&sin(time*17)>.2
    o.sheet.draw(o.draw,pose)
  }
  function update(dt,t,view) {
    visitorFade.value=view.visitorFade??0
    camera.updateMatrixWorld()
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(matrix)
    euler.setFromQuaternion(camera.quaternion,'YXZ')
    const day=min(1,max(0,view.daylight??1)),rain=min(1,max(0,view.rain??0))
    tint.setRGB(.32+.34*day-.10*rain,.39+.26*day-.07*rain,.58+.10*day-.025*rain)
    cycle++
    dt=min(.1,max(0,dt))
    place(view.player,local,'keeper',dt,t,view)
    const hero=actors.get(local)
    if(hero?.cycle===cycle&&hero.sprite.visible){
      keeper.value.copy(hero.sprite.position)
      keeper.value.y+=1.31
      keeper.value.z-=.30
      keeper.value.applyMatrix4(camera.matrixWorldInverse).negate()
    }else keeper.value.set(0,0,-1)
    if(view.partner)place(view.partner,guest,'keeper',dt,t,view)
    for(const npc of view.npcs??[])if(npc)place(npc,npc.id,style(npc),dt,t,view)
    for(const o of actors.values())if(o.cycle!==cycle) remove(o)
  }
  function dispose() {
    for(const o of actors.values())remove(o)
    group.removeFromParent()
    plane.dispose()
    sheetPlane.dispose()
    ramp.dispose()
    shadow.dispose()
  }
  return {update,dispose}
}
