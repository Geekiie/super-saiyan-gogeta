// Compact cosmetic preferences only. No identity, simulation or rewards.
export const defaultLook='000000'
export const validLook=look=>typeof look==='string' && /^[0-3][0-7]{5}$/.test(look)

export const cuts=['Windswept','Topknot','Gale','Briar']
const cels=['keeper','partner','gale','briar']
function dyes(keys,items){
  return items.map(([name,tones])=>{
    const ramp=tones.split(' ')
    return {name,hex:'#'+ramp[keys==='kj'?1:Math.ceil(ramp.length/2)],
      colors:Object.fromEntries([...keys].map((k,i)=>[k,ramp[i]]))}
  })
}
export const swatches=[
  dyes('abcdef',[
    ['Garnet','2a1732 501e36 902539 d53a32 ff7640 ffa460'],
    ['Poppy','480f30 81102a c7202b e3392b fe6e37 ffb04e'],
    ['Silver','372d51 625d89 979bbb c4d7e0 fffdf0 ffffff'],
    ['Ink','110f24 201c37 383558 5c5979 8e95b5 b3c1d6'],
    ['Walnut','2f1524 522330 834034 b15b3a e88f52 fbc877'],
    ['Flax','61212f 9b4e31 d88436 ffb74b ffe288 fff2bb'],
    ['Tide','0a1c37 103751 135765 248c8c 5ad5c5 a3ffd7'],
    ['Aster','2e173e 5d2558 923c78 bf6394 ff99b4 ffc5c6']
  ]),
  dyes('rstuv',[
    ['Apricot','943a43 cf5c4f f18b5f ffb682 ffdaa4'],
    ['Porcelain','ad5055 e57960 ffa47c ffceab ffe7c3'],
    ['Rose','9a4147 ce5d5e ec8572 ffa68b ffc7a0'],
    ['Ochre','833046 a74845 d1704d ed995d f2b977'],
    ['Copper','6a273e 944140 b35c46 d5845b eea874'],
    ['Sienna','552032 73303b 924437 b46343 de895e'],
    ['Umber','411b31 5c2531 763435 9b4939 bf714d'],
    ['Ebony','31162a 461c2b 5b292e 793834 9a543c']
  ]),
  dyes('kj',[
    ['Lagoon','123553 009ca3'],['Iris','3a234d 7651db'],['Lake','16336e 2999fa'],
    ['Pine','0c412f 269954'],['Honey','7c3627 f29f17'],['Cinder','701431 e02b2c'],
    ['Storm','323c55 83a3bf'],['Chestnut','492033 a75024']
  ]),
  dyes('abcde',[
    ['Estuary','102136 153c50 16606c 2c9291 61bda7'],['Violet','211637 352454 643877 934c95 fd93c1'],
    ['Navy','151b31 23315e 31468a 496fb6 70bffe'],['Wine','38172b 69162d 9e2137 d23c43 fd8664'],
    ['Olive','1a2423 293f32 4b6031 79913d bcc961'],['Saffron','422030 803223 b85e22 ef942a ffdb66'],
    ['Ash','161425 242138 373348 56556d 9094a6'],['Ivory','473140 866361 c39476 f2d6a9 fff9e1']
  ]),
  dyes('abcd',[
    ['Crimson','8a1a34 de252a ff5330 ffa641'],['Lilac','481e73 773fbb b57bff f5b9ff'],
    ['Sapphire','16296e 2953b7 569afa 80ecff'],['Jade','124441 08776a 0ec39c 85ffd4'],
    ['Gold','aa471e e99011 ffca32 fff190'],['Peony','932656 ce347a f874a8 ffc8b5'],
    ['Obsidian','1a112a 30213e 543856 8d687f'],['Cloud','725767 b39288 e9cdbd fff9e8']
  ])
]
const cache=new WeakMap()
export function resolveLook(ctx,look) {
  if(!validLook(look))return null
  const atlas=ctx.modules['haven/headAtlas.js'].createHeads(ctx)
  let book=cache.get(atlas)
  if(!book)cache.set(atlas,book=new Map())
  if(book.has(look))return book.get(look)
  const [shape,...indices]=[...look].map(Number)
  const [hair,skin,eyes,coat,scarf]=swatches.map((options,i)=>options[indices[i]].colors)
  const color=ctx.modules['haven/citizenPortrait.js'].colors(ctx.modules['haven/spriteKeeper.js'].keeperColors,'keeper')
  const palette={...color,shade:skin.r,cheek:skin.s,skin:skin.t,light:skin.v,flush:skin.u,
    teal0:coat.a,teal1:coat.b,teal2:coat.c,teal3:coat.d,teal4:coat.e,
    crimson:scarf.a,red:scarf.b,silk:scarf.c,fire:scarf.d,
    trim1:scarf.a,trim2:scarf.b,trim3:scarf.c,trim4:scarf.d}
  const face=Object.fromEntries(Object.entries({...hair,...skin,...eyes}).map(([k,v])=>[k,'#'+v]))
  // The two-pixel chestnut iris needs a darker lower accent beside the
  // warm cheek highlight. Keep the lid, iris and sclera on the same cells.
  if(indices[1]>=6 && indices[2]===7)Object.assign(face,{k:'#2f1823',j:'#632527',h:'#efc7ac'})
  const result={palette,heads:atlas.costume(cels[shape],face)}
  if(book.size>=36)book.delete(book.keys().next().value)
  book.set(look,result)
  return result
}
