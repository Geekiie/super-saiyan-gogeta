// Finch, net mender. A brass tooth and a float pin on his watch cap.
const palette = {
  i:'#171326',a:'#282039',b:'#514051',c:'#99767c',
  o:'#530f2c',m:'#942030',n:'#cc3026',e:'#ef5630',f:'#ff9955',
  r:'#59263a',s:'#8b453d',t:'#b96047',u:'#de855b',v:'#f3ac6b',j:'#0ab194',h:'#ffe2af',g:'#ffca42',q:'#44d4bf'
}
const pad=row=>row.padEnd(32,'.')
function cel(y,rows) {
  return Array.from({length:32},(_,i)=>pad(rows[i-y]??''))
}
function expression(base,y,rows) {
  return [...base.slice(0,y),...rows.map(pad),...base.slice(y+rows.length)]
}
const front=cel(6,[
  '...........iiiiiiii',
  '..........imeenneenii',
  '.........imnfffnneeeni',
  '........imneeenennmnmni',
  '........imnennnennmmnmi',
  '........iooooooooooommi',
  '........imnneneenneenomi',
  '........infenffnfenfneni',
  '........iqennennennnmnmi',
  '........iqnnmmnnmmnmmomi',
  '........iabbrssssttrbai',
  '........iabtutuuuvvutbii',
  '........itbrssutuutsrbti',
  '........isriiituutiiitsi',
  '........irtshjuuuvvjhsti',
  '.........isttuutvuuuuti',
  '..........istuuustuuuti',
  '..........iassstrghusi',
  '...........iasuttssuai',
  '............ibssuutsbi',
  '.............iabttbai',
  '...............iii'
])
const quarter=cel(6,[
  '.........iiiiiiii',
  '........imneeeeeni',
  '........imeeffneenii',
  '........innenneeeenmi',
  '.......imnnennnnnnnmmi',
  '.......iooooooooooomi',
  '.......inneneenneennomi',
  '.......infeenffnfenfnei',
  '.......inennnnennennnmi',
  '.......imneqtmmnmmnmmmi',
  '.......iaabaoooorrssrsi',
  '.......iabbbbrssstuuvui',
  '........iatsbrrttuuvvusi',
  '........istubiiituviiuti',
  '........irsbthijuvuhjuti',
  '.........igatttuuuuvuutri',
  '.........iiastuuuuuttuti',
  '..........iasuttstighui',
  '...........ibasutttsssi',
  '.............iabtuuusi',
  '..............iiabbbbi',
  '.................iii'
])
const side=cel(6,[
  '.........iiiiii',
  '.........imeeennii',
  '........imeeffneeeni',
  '.......iimneenneeenmi',
  '.......imnnenennnnnmmi',
  '.......iooooooooooooi',
  '.......imnneneenneenmi',
  '.......ienfeenffnfenni',
  '.......inennennnenenmi',
  '.......iomnnmeqmmmnmmi',
  '.......iabcbbooorrssri',
  '.......iabbabbssstuuvui',
  '.......iasttsbrrttuvvui',
  '.......ibstusbttiiituui',
  '.......iarsbbstuhijtuui',
  '........iigtasuttuuuvuuri',
  '........iiaiasuttuuvuti',
  '..........iabsuttutsigi',
  '...........iabsuuttsrti',
  '............iaabsuttusi',
  '..............iiabbtbi',
  '.................iiii'
])
const turn=cel(6,[
  '.........iiiiii',
  '.........imeeennii',
  '........imeeffneeeni',
  '.......iimneenneeenmi',
  '.......imnnenennnnnmmi',
  '.......iooooooooooooi',
  '.......imnneneenneenmi',
  '.......ienfeenffnfenni',
  '.......inennennnenenmi',
  '.......iomnnmeqmmmnmmi',
  '.......iaabbababcboori',
  '.......iabbbbabbabbssti',
  '.......iaabbabaabbstbui',
  '.......iababbbaabastbui',
  '.......iaaaabaabarsbbti',
  '........iababaiaigusti',
  '........iiaiaiistituai',
  '..........iiirssstiiai',
  '............irssssi.i',
  '.............irssi'
])
const back=cel(6,[
  '...........iiiiiiii',
  '..........imeenneenii',
  '.........imnfffnneeeni',
  '........imneeenennmnmni',
  '........imnennnennmmnmi',
  '........iooooooooooommi',
  '........imnneneenneenomi',
  '........infenffnfenfneni',
  '........imennennennnmnmi',
  '........imnnmmnnmmnmmomi',
  '........iaabbbooobabbaai',
  '........iabbbabbabbbabai',
  '........iababbabbbaabaai',
  '........iabaabaabababbai',
  '........iaaabaabaababaai',
  '........iiaaaaabaaaabaai',
  '..........iaiiaiaiaiaii',
  '..........ii.irssssiii',
  '.............irssssi',
  '.............irsssi'
])
const blinkFront=expression(front,19,[
  '........isrttttuutttttsi',
  '........irsuiiuuvuuiiusi'
])
const blinkQuarter=expression(quarter,19,[
  '........istubtttuvuuutti',
  '........irsbtuiiuvuiiuti'
])
const blinkSide=expression(side,19,[
  '.......ibstusbttuuutuui',
  '.......iarsbbstuiiituui'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
