// Indexed pixel cels share an eye-line anchor in walking, close-up and
// combat poses. Compile each drawing to opaque runs once per installed atlas.
const cache=new WeakMap()
function compile({palette,frames}) {
  const colors={}
  for(const [index,hex] of Object.entries(palette)){
    const n=parseInt(hex.slice(1),16)
    colors[index]=(0xff000000|(n&255)<<16|(n&65280)|n>>16)>>>0
  }
  return Object.fromEntries(Object.entries(frames).map(([name,rows])=>{
    const runs=[]
    rows.forEach((row,y)=>{
      for(let x=0;x<row.length;){
        const start=x,key=row[x++]
        while(row[x]===key)x++
        if(key!=='.')runs.push(start-16,y-20,x-start,colors[key])
      }
    })
    return [name,runs]
  }))
}
const lids={front:'blinkFront',quarter:'blinkQuarter',side:'blinkSide'}
export function createHeads({sources}) {
  const saved=cache.get(sources)
  if(saved && saved.data===sources['haven/heads.json'])return saved
  const data=sources['haven/heads.json']
  const art=JSON.parse(data)
  const cast=Object.fromEntries(Object.entries(art).map(([role,head])=>[role,compile(head)]))
  function draw(brush,role,x,y,front,blink,nod=0,braced=false) {
    const frame=front>.92?'front':front>.38?'quarter':front>-.38?'side':front>-.92?'turn':'back'
    const poses=cast[role]
    const name=blink?lids[frame]:braced?'braced':frame
    brush.stamp(poses[name]??poses[frame],x,y+Math.round(nod*4))
  }
  function costume(role,colors) {
    const base=art[role]??art.keeper
    const poses=compile({frames:base.frames,palette:{...base.palette,...colors}})
    return {draw(brush,id,x,y,front,blink,nod=0,braced=false){
      const frame=front>.92?'front':front>.38?'quarter':front>-.38?'side':front>-.92?'turn':'back'
      const name=blink?lids[frame]:braced?'braced':frame
      brush.stamp(poses[name]??poses[frame],x,y+Math.round(nod*4))
    }}
  }
  const atlas={draw,data,costume}
  cache.set(sources,atlas)
  return atlas
}
