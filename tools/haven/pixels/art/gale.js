// Gale. Windward chalk quills and a cropped temple.
const palette = {
  i:'#171328',a:'#372d51',b:'#625d89',c:'#979bbb',d:'#c4d7e0',e:'#fffdf0',
  r:'#813749',s:'#bd5649',t:'#ea8359',u:'#f7ae77',v:'#ffda9f',j:'#008aba',h:'#fff4dc',g:'#f5ba49',k:'#144165'
}
const pad=row=>row.padEnd(32,'.')
function cel(y,rows) {
  return Array.from({length:32},(_,i)=>pad(rows[i-y]??''))
}
function expression(base,y,rows) {
  return [...base.slice(0,y),...rows.map(pad),...base.slice(y+rows.length)]
}
const front=cel(7,[
  '............ii...i',
  '............ibi.ibi',
  '..........i.icdiddii',
  '.........ibicdeddcbi',
  '..........icdedcddccii',
  '.........ibdeedbdedcbi',
  '........iicddccbdcddcbii',
  '........ibcdccdcbbcccbi',
  '.......iicdcbdcbaaabcbi',
  '........ibcbccbacbaabcbi',
  '.......ibabdcbaattabcbai',
  '.........ibbaabttvvatbi',
  '.........istiiivviiibti',
  '.........irauhkvvkhvuti',
  '.........igtuhjvvjhvuti',
  '..........iistuvvvvti',
  '...........irtuvvvusi',
  '............iirtvvri',
  '..............irrri'
])
const quarter=cel(7,[
  '...........ii...i',
  '...........ibi.ibi',
  '.........i.icdiddii',
  '........ibicdeddcbi',
  '.........icdedcddccii',
  '........ibdeedbdedccbi',
  '.......iicddccbdcddcbii',
  '........ibcdccdcbbcccbi',
  '.......iicdcbdcbaaabcbi',
  '.......ibcbcccbcaaabci',
  '......ibabdcbbbatvacbii',
  '........iabbbbaattvvabi',
  '.........istbaaiiivviiui',
  '.........irtabtvhkvvkhvi',
  '..........igbatvhjvvjhvi',
  '..........iiaaituvvvvvui',
  '...........ii.istuvvvti',
  '..............iirtvvri',
  '................irrri'
])
const side=cel(7,[
  '..........ii...i',
  '..........ibi.ibi',
  '........i.icdiddii',
  '.......ibicdeddcbi',
  '........icdedcddccii',
  '.......ibdeedbdedccbi',
  '......iicddccbdcddcbii',
  '.......ibcdccdcbbcccbi',
  '......iicdcbdcbaaabcbi',
  '.......ibcbcccbcaaabci',
  '......ibabcdccbbatabcii',
  '.......iababbcbaatuabi',
  '.......iiastbbaaiiivvi',
  '........iirtbatuvhkvvi',
  '........iigabatuvhjvvr',
  '.........iiibatvvvvvvi',
  '...........iaiistuvvvi',
  '............ii.irtvvri',
  '................irrri'
])
const turn=cel(7,[
  '..........ii...i',
  '..........ibi.ibi',
  '........i.icdiddii',
  '.......ibicdeddcbi',
  '........icdedcddccii',
  '.......ibdeedbdedccbi',
  '......iicddccbdcddcbii',
  '.......ibcdccdcbbcccbi',
  '......iicdcbdcbaaabcbi',
  '.......ibcbcccbcaaabci',
  '......ibabcdccbbbaabcii',
  '.......iababbcbaaacabi',
  '.......iiabbbaabbbabti',
  '........iiaabaabbbaisti',
  '........iiaabbbaabaiuti',
  '..........iabaabaaigiti',
  '...........iiaiiaaiii',
  '.............iirsti',
  '..............irsri'
])
const back=cel(7,[
  '............ii...i',
  '............ibi.ibi',
  '..........i.icdiddii',
  '.........ibicdeddcbi',
  '..........icdedcddccii',
  '.........ibdeedbdedcbi',
  '........iicddccbdcddcbii',
  '........ibcdccdcbbcccbi',
  '.......iicdcbdcbbcccbbi',
  '........ibcbccabcbacbci',
  '.......ibabccbbbabbcbai',
  '........iabbbbaabbbabi',
  '.........iabbbaabbbaai',
  '.........iiababbbaabbi',
  '..........iaabaabaabii',
  '...........iiaabaabai',
  '............iaiaaaii',
  '.............iiirsi',
  '..............irssi'
])
const blinkFront=expression(front,19,[
  '.........isttvuvvuvtbti',
  '.........irauiivviivuti',
  '.........igtuuvvvvuvuti'
])
const blinkQuarter=expression(quarter,19,[
  '.........istbaatvtuvtuui',
  '.........irtabtviivuivvi',
  '..........igbatvvvvvvuvi'
])
const blinkSide=expression(side,19,[
  '.......iiastbbaatuvvvi',
  '........iirtbatuviivvi',
  '........iigabatuvvuvvr'
])
const braced=expression(side,18,[
  '.......iababbcbaattvbi',
  '.......iiastbbaiiivvvi',
  '........iirtbatuvhikvi',
  '........iigabatuvvujvr'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide,braced}}
