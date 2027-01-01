// Reedwake works in dyed wool, pitch and warm chalk. The keeper's ink,
// edge lighting and travelling colors come straight from the fight rig.
const cloth = {
  oilskin:['31223b','7c3d2a','c88431','f7b83c','ffea87'],
  tidepool:['14142c','232049','2d456a','4783a0','9ae0d8'],
  madder:['34152e','62132a','a12428','e64626','ff9e4c'],
  salt:['2f214d','6c4179','cb707a','ffd399','fffada'],
  saffron:['42243b','80412c','c27132','eb9c3f','ffdf81'],
  dye:['171633','282453','424784','6874a3','97b5d1'],
  moss:['1b2030','2f423a','5e723c','8f9c50','d0d281'],
  copper:['331a33','701e3d','973942','ca583e','ff9e55'],
  lagoon:['102435','1d4955','29757c','52ad9b','92e0b5'],
  plum:['281a37','4b254c','8a4264','b36472','f89b93'],
  tar:['181829','2e2e42','464a5d','64707c','aab9bb'],
  clinker:['151526','292438','413447','665369','99828a'],
  marigold:['512037','951f27','eb4522','ff9626','ffe466'],
  flax:['422538','7b4542','bd7961','edbe81','fff0bf']
}
const complexion = {
  // Hair shadow, half tone, midtone, light, blush, mouth.
  amber:['924552','c9705d','efaa78','ffc897','ed9284','8d4846'],
  ochre:['773846','ad5f52','d88961','f2ae7e','d87263','733245'],
  umber:['52283d','85443e','ac6552','e69770','b6534b','572436'],
  rose:['a75858','d27e6a','efaa82','ffd1a0','f39788','a14a4d']
}
const locks = {
  inkblue:['27194b','4a44a2','83acee'],
  strawberry:['783548','b74c3b','f48148'],
  silver:['584c63','958190','e5c7ac'],
  walnut:['482339','753935','b36241'],
  golden:['8c4239','d78239','ffcd5f'],
  blueblack:['231c37','39324e','626487'],
  mahogany:['46203d','7b303f','ba574f']
}
// The two sets of cloth ramps correspond to the garment and its facing.
// Accessories and work clothes give each silhouette a different contour.
const cast = {
  finch:['oilskin','madder','umber','blueblack'],
  dyer:['tidepool','salt','amber','inkblue'],
  tavi:['saffron','dye','amber','strawberry'],
  dessa:['plum','copper','ochre','mahogany'],
  cook:['moss','saffron','umber','blueblack'],
  pilot:['dye','flax','ochre','silver'],
  fishmonger:['lagoon','dye','rose','walnut'],
  trader:['copper','lagoon','ochre','blueblack'],
  passenger:['dye','plum','rose','golden'],
  potter:['moss','flax','amber','strawberry'],
  orro:['tar','moss','amber','golden'],
  villager:['plum','saffron','umber','walnut'],
  eda:['clinker','marigold','ochre','silver']
}
export function colors(keeperColors,role) {
  const palette={...keeperColors,rope:'df9a51',ropeLight:'ffe398',chalk:'fff4da',paper:'fffadf',
    glaze:'64c9c8',cobalt:'294878',seal:'e64d30',herb:'7bbb67',green:'348355',
    petal:'fea387',rose:'ee4361',trim0:'6a2638',trim1:keeperColors.crimson,
    trim2:keeperColors.red,trim3:keeperColors.silk,trim4:keeperColors.fire,
    lash:'221527',iris:'153549',glint:'16857f',eyeWhite:'ffe4c7'}
  const style = cast[role]
  if(role==='dyer')Object.assign(palette,{
    stain:'52346b',trace:'6649a5',warp:'892e29',weft:'de5824',saffron:'ff9a27',sail:'ffdb64'})
  if(role==='finch')Object.assign(palette,{
    cord:'537277',twine:'9cbdaf',float:'fa532e',keel:'7d231e',flax:'ffe29a'})
  const tones=complexion[style?.[2]]??complexion.amber
  ;[palette.shade,palette.cheek,palette.skin,palette.light,palette.flush,palette.lip]=tones
  if (!Array.isArray(style)) return palette
  const [primary, facing,, hair] = style
  if (['eda','cook','villager','orro','pilot','fishmonger'].includes(role)){
    palette.iris='451b2a';palette.glint='94321e'
  }
  ;[palette.hair,palette.lock,palette.lustre]=locks[hair]
  cloth[primary].forEach((c,i)=>palette['teal'+i]=c)
  cloth[facing].forEach((c,i)=>palette['trim'+i]=c)
  return palette
}

export function drawHead(brush,{role,partner,hx,hy,front,nod,blink,heads}) {
  heads.draw(brush,partner?'partner':role,hx,hy,front,blink,nod)
}
