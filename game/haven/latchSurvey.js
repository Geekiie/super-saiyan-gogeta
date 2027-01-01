// Latch · Final spur of the east aqueduct. The old stone road disappears
// into a raft of repaired landings. X is east and -Z is out to sea.
const spawn={x:-27,z:9,yaw:Math.PI/2}
const landmarks=[
  ['exit','Dunlin',-30,9],['skiff','Public skiff',-15,-11],
  ['gantry','Net gantry',-11,7],['arch','Disused bridge',0,-6],
  ['loft','Signal loft',23,-9],['ledge','Hidden ledge',8,-10.5],
  ['finch','Finch',-13,-6],['dyer','Sail dyer',9,10],
  ['windray','The Windray',23,-16]
].map(([id,name,x,z])=>({id,name,x,z}))
const trail=[[2,-3.5],[11,-3.5],[11,-10.5],[8,-10.5]]
const routes=[
  [[-30,9],[-21,9],[-15,9],[-11,8],[-5,9],[0,9],[9,10],[19,9],[22,7],[28,7]],
  [[-15,9],[-15,1],[-15,-3.5],[-13,-6],[-15,-11]],
  [[-15,-3.5],[-21,-4.5],[-27,-5]],
  [[-15,-3.5],[0,-3.5],[0,-6]],[[0,9],[0,-3.5]],
  [[19,9],[19,-3],[20,-8],[23,-9],[26.5,-8],[28,-3],[28,7]],
  [[20,-8],[19.5,-11],[19.5,-15],[22,-18],[23,-16],[26.5,-15],[26.5,-8]],
  [[-12,8],[-12,21.5],[0,21.5],[13,21.5],[13,9]],
  [[0,9],[0,21.5]]
]
const houses=[
  [-26,5,7.5,5,1.2,1],[-7,5,6,4.5,1.2,0],[7,5,6.5,4,1.2,3],
  [-7,20.5,6.5,4.5,1.2,2],[8,20.5,6,4.5,1.2,1],
  [14.5,-6.5,5.5,5,3.6,3],[30.5,-6.5,5,4.5,3.6,0]
].map(([x,front,w,d,base,style],i)=>({x,z:front-d/2,w,d,base,style,seed:10831+i*379}))

// Decks have disjoint interiors, with joins on a half-metre snap grid.
// Each pair of bounds is west, east, seaward, shoreward. Base is the
// walking height at the south end, end the height at the north.
const plan=[
  [-32,-18,5,13,'stone'],[-18,-3,5,13],[-3,12,5,13],[12,23,5,13,'stone'],
  [23,31,5,9],[-18,-12,-14,5],[-29,-22,-7,-3],[-22,-18,-6,-3],
  [-12,-3,-5,-2],[-3,3,-8,5],[3,12,-4.5,-2.5,'trail'],
  [10,12,-11.5,-4.5,'trail'],[7,10,-11.5,-9.5,'trail'],
  [17,21,-1,5,'stair',1.2,3.6],[26,30,-1,5,'stair',1.2,3.6],
  [13.5,32,-6.5,-1,'stone',3.6],[17.5,28,-13,-6.5,'stone',3.6],
  // Two runs of oak stop short of the broken aqueduct. Keep a clear
  // floor for the flying net and the second keeper behind the first.
  [17.5,29.5,-20,-13,'plank',3.6],
  [-14,-10.5,13,23],[-2,2,13,20.5],[11.5,15,13,23],[-10.5,11.5,20.5,23]
]
const decks=plan.map(([x0,x1,z0,z1,kind='plank',base=1.2,end=base])=>({
  x:(x0+x1)/2,z:(z0+z1)/2,w:x1-x0,d:z1-z0,kind,base,end,x0,x1,z0,z1
}))

// Sight-line through the broken span must remain open for the reflected
// letters. These foundations also place foam rings in the water pass.
const bridge=[-18,-12,-6,6,12,16]
const ways=[
  [-22,6.25,['<Dunlin','>Skiff','>Loft']],[-12.8,-1.1,['<Skiff','>Bridge','<Lookout']],
  [-1.7,5.8,['<Skiff','>Loft','<Arch']],[15.6,6.1,['<Arch','>Loft','<Dunlin']],
  [21.9,-2.2,['<Dunlin','>Loft','>Watch']]
].map(([x,z,text])=>({x,z,text}))
const loads=[
  ['cargo',-30.3,5.94,.96,.18],['barrel',-29.25,5.94,.86,-.02],
  ['fish',-22.8,11.79,.91,-.067],['crate',-20.5,11.99,.92,.3],
  ['lantern',-20.1,5.38,.94,0],['mooring',-17.48,-8.18,.94,0],
  ['cargo',-16.78,-6.85,.85,-.18],['barrel',-17.16,-5.97,.8,.34],
  ['lantern',-3.62,5.87,.84,0],['barrel',-4.35,5.85,.97,.17],
  ['cargo',-7.47,12.27,.84,-.04],['crate',-5.98,12.31,.91,-.28],
  ['pots',5.14,5.94,.92,.014],['lantern',3.32,5.69,.92,0],
  ['cargo',13.31,5.79,.97,.24],['lantern',14.68,5.41,.85,3.14],
  ['cargo',21.76,12.16,.96,.055],['barrel',20.47,12.23,.96,-.03],
  ['lantern',22.55,10.04,.97,3.14],
  ['cargo',16.24,-5.75,.92,.03],['barrel',17.47,-5.75,.91,-.18],
  ['lantern',27.91,-5.73,.79,0],['crate',28.56,-5.74,.87,-.15],
  ['cargo',28.46,-18.03,.86,-.24],['crate',28.68,-17.07,1,.23],
  ['mooring',18.04,-19.31,1,.13],['mooring',-23.03,-6.42,1,.04],
  ['barrel',-28.31,-3.68,.95,.02],['crate',-27.53,-3.74,.86,.27],
  ['lantern',-28.51,-6.43,.84,0],
  ['lantern',-13.45,18.1,.8,0],['cargo',14.04,21.81,.88,.05],
  ['lantern',-1.58,14.92,.77,0],['lantern',1.58,14.92,.77,3.14]
].map(([type,x,z,size,yaw])=>({type,x,z,size,yaw}))
const grid=new Uint8Array(128*94)
for(const [index,{x0,x1,z0,z1}] of decks.entries()) {
  for(let z=z0;z<z1;z+=.5)grid.fill(index+1,(z+24)*256+(x0+32)*2,(z+24)*256+(x1+32)*2)
}
function at(x,z) {
  if(!(x>=-32&&x<32&&z>=-24&&z<23))return 0
  return grid[Math.floor((z+24)*2)*128+Math.floor((x+32)*2)]
}
function height(d,z){return d.base+(d.end-d.base)*(d.z1-z)/d.d}
function ground(x,z){
  const i=at(x,z)
  return i?height(decks[i-1],z):-.7
}
// Split exposed edges into spans. Borders shared by two decks are always
// open. The eye, the ladder landing and the skiff berth have no rope rail.
function shore() {
  const rims=[],piers=[]
  for(const deck of decks){
    const {x0,x1,z0,z1}=deck
    for(const side of [-1,1])for(const along of [true,false]){
      const axis=along?(side<0?z0:z1):(side<0?x0:x1)
      const a=along?x0:z0,b=along?x1:z1
      const point=u=>along?[u,axis]:[axis,u]
      const open=u=>along?
        (axis===-8&&Math.abs(u)<2.5)||(axis===-14&&u>-17&&u< -13)||
        (side<0&&houses.some(h=>h.z+h.d/2===axis&&Math.abs(h.x-u)<h.w/2+.15)):
        (axis===-18&&u> -11.5&&u< -8.5)||(axis===-32&&u>7&&u<11)
      let run=null
      for(let i=a;i<b;i+=.5){
        const [x,z]=point(i+.25)
        const gap=open(i+.25)
        if(at(x+(along?0:side*.25),z+(along?side*.25:0))){run=null;continue}
        if(!run||run.gap!==gap){
          run={deck,along,axis,side,from:i,to:i+.5,gap}
          rims.push(run)
        }else run.to+=.5
      }
    }
  }
  for(const edge of rims) {
    const {along,axis,side,from,to,deck}=edge
    if(deck.kind==='stone')continue
    const n=edge.gap?1:Math.max(1,Math.ceil((to-from)/3.1))
    for(let i=0;i<=n;i++) {
      const q=from+.16+(to-from-.32)*i/n
      const x=along?q:axis-.16*side,z=along?axis-.16*side:q
      if(!piers.some(p=>Math.hypot(x-p.x,z-p.z)<.37))
        piers.push({x,z,r:deck.kind==='trail'?.105:.16,y:height(deck,z)})
    }
  }
  for (const x of bridge)piers.push({x,z:-15,r:.92,arch:true})
  return {rims,piers}
}
const {rims,piers}=shore()

export function createLatchTerrain() {
  const blocks=[]
  function block(x,z,rx,rz,circle=false){blocks.push({x,z,rx:rx+.29,rz:rz+.29,circle})}
  for(const p of houses)block(p.x,p.z+.075,p.w/2,p.d/2+.075)
  for(const p of ways)block(p.x,p.z,.12,.12,true)
  for(const p of loads) {
    const [rx,rz,circle]=p.type==='cargo'?[.77,.48]:p.type==='barrel'?[.37,.37,true]:
      p.type==='crate'?[.4,.4]:p.type==='lantern'||p.type==='mooring'?[.15,.15,true]:[1.62,.81]
    block(p.x,p.z,rx*p.size,rz*p.size,circle)
  }
  for(const x of [-13.65,-8.35])block(x,5.78,.23,.23,true)
  block(23,-11.65,2.95,1.32)
  block(28.48,-19.14,.22,.85)
  block(8.69,-11.36,.31,.31,true)
  for(const z of [7.3,10.7])block(-32.16,z,.48,.49)
  for(const x of [-18,-12])block(x,-15,.84,1.21)
  function solid(x,z){
    for (const o of blocks) {
      const dx=Math.abs(x-o.x),dz=Math.abs(z-o.z)
      if(dx<o.rx&&dz<o.rz&&(!o.circle||dx*dx+dz*dz<o.rx*o.rx))return o
    }
  }
  function circleAt(x,z){
    const o=solid(x,z)
    return o?.circle?o:null
  }
  function walkable(x,z){
    // Samples straddle the joins between planks and masonry. Testing one
    // shrunken rectangle at a time would create cracks at every join.
    if(!Number.isFinite(x)||!Number.isFinite(z)||!at(x,z))return false
    const r=.39
    return !!(at(x-r,z-r)&&at(x+r,z-r)&&at(x-r,z+r)&&at(x+r,z+r)&&!solid(x,z))
  }
  return {spawn:{...spawn},landmarks:landmarks.map(p=>({...p})),walkable,ground,circleAt,
    decks,houses,ways,piers,bridge,rims,routes,trail,loads}
}
