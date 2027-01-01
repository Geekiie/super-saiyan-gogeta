// One ribbon mesh per occupied doorway. Building the strands in spinning
// order lets us reveal the web without uploading new geometry every frame.
export function createSilk(T,scene) {
  const active=new Map()
  const silk={
    color:0xc1d3d5, specular:0xcaf6ff, shininess:55,
    transparent:true, opacity:.32, depthWrite:false, side:T.DoubleSide,
    forceSinglePass:true, vertexColors:true
  }

  function spin({x,z,vertical}) {
    let seed=(Math.round(x*100)*73856093 ^ Math.round(z*100)*19349663)>>>0
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
    const vertices=[],colors=[],indices=[]
    function strand(a,b,r,sag,n) {
      const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
      const bow=(rand()-.5)*sag
      for(let i=0;i<=n;i++){
        const t=i/n,arc=4*t*(1-t)
        const u=a[0]+dx*t,v=a[1]+dy*t-sag*arc,w=a[2]+dz*t+bow*arc
        const slope=dy-4*sag*(1-2*t)
        const half=r*(.84+rand()*.32)/Math.max(.001,Math.hypot(dx,slope))
        const k=vertices.length/3, tint=.48+rand()*.52
        vertices.push(u-slope*half,v+dx*half,w,u+slope*half,v-dx*half,w)
        for(let j=0;j<6;j++) colors.push(tint)
        if(i)indices.push(k-2,k-1,k,k,k-1,k+1)
      }
    }
    const left=()=>[-1.06,.1+2.23*rand(),.17*rand()-.085]
    const right=()=>[1.06,.1+2.23*rand(),.17*rand()-.085]
    const top=()=>[2*rand()-1,2.4,.17*rand()-.085]
    const hub=[rand()-.5,1.2+.64*rand(),.12*(rand()-.5)]
    // Tension lines to the jambs, with a few loose ends hanging below.
    for(let i=0;i<7;i++) strand(left(),right(),.003,.04+.28*rand(),15)
    for(let i=0;i<5;i++) strand(top(),i%2?left():right(),.002,.08+.3*rand(),11)
    const spokes=[]
    for(let i=0;i<17;i++){
      const angle=(i+.45*rand())*Math.PI*2/17
      const dx=Math.cos(angle),dy=Math.sin(angle)
      const radius=Math.min(((dx>0?1.06:-1.06)-hub[0])/dx,
        ((dy>0?2.4:.06)-hub[1])/dy)
      const dz=.12*rand()-.06, sag=.023*radius
      const at=t=>[hub[0]+dx*radius*t,hub[1]+dy*radius*t-sag*4*t*(1-t),hub[2]+dz*t]
      spokes.push(at)
      strand(hub,at(1),.0024,sag,10)
    }
    // The tightening spiral meets each spoke at its actual sagging height.
    let last
    for(let i=0;i<143;i++){
      const p=spokes[i%spokes.length](.86-i*.0056+.04*rand())
      if(last && rand()>.14) strand(last,p,.0016,.009+.023*rand(),4)
      last=p
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    const mesh=new T.Mesh(geometry,new T.MeshPhongMaterial(silk))
    mesh.scale.x=1.36
    mesh.rotation.y=vertical?-Math.PI/2:0
    mesh.position.set(x,0,z)
    mesh.receiveShadow=true
    scene.add(mesh)
    return mesh
  }
  function update(dt,t,webs=[]) {
    for(const mesh of active.values()) mesh.visible=false
    for(const web of webs) {
      const {x,z,vertical,age}=web
      const key=x+','+z+','+vertical
      let mesh=active.get(key)
      if(!mesh) active.set(key,mesh=spin(web))
      mesh.visible=true
      const g=mesh.geometry
      g.setDrawRange(0,6*Math.floor(g.index.count*Math.max(0,Math.min(1,age))/6))
    }
    for(const [key,mesh] of active) if(!mesh.visible){
      scene.remove(mesh)
      mesh.geometry.dispose()
      mesh.material.dispose()
      active.delete(key)
    }
  }
  return {update}
}
