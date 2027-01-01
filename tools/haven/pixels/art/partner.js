// The glasshouse keeper. Full swept fringe, temple lock and knotted silk.
const palette = {
  i:'#1a0f25',a:'#480f30',b:'#81102a',c:'#c7202b',d:'#e3392b',e:'#fe6e37',f:'#ffb04e',
  r:'#993544',s:'#cf5243',t:'#e8835e',u:'#ffad7b',v:'#ffd8a7',g:'#ffd43e',p:'#6134a2',m:'#da74ec',j:'#6747d9',h:'#fff0cf',k:'#3a234d'
}
const pad=row=>row.padEnd(32,'.')
function cel(y,rows) {
  return Array.from({length:32},(_,i)=>pad(rows[i-y]??''))
}
function expression(base,y,rows) {
  return [...base.slice(0,y),...rows.map(pad),...base.slice(y+rows.length)]
}
const front=cel(6,[
  '..............iiii',
  '.............idecbi',
  '.............icdcbai',
  '..............icbai',
  '.............igmmgii',
  '..........ibccddddcbi',
  '.........ibcdeedcbdcbi',
  '.........idefdcccbcdci',
  '........ibdcccbbbbcddbi',
  '........icccbdcbbabccbi',
  '........icbbdcbbbatacbi',
  '........ibbccaabtuvatbi',
  '........ibccbaatvuvvubi',
  '........ibcaiiivviiiabi',
  '........ibbauhkvvkhvabi',
  '........ibbathjvvjhuabi',
  '........ibaisuvvvvvtibi',
  '.........ibaituvvvvsibi',
  '.........iai.irtvvri.ai',
  '..........i...irrri..i'
])
const quarter=cel(6,[
  '............iiii',
  '...........idecbi',
  '...........icdcbai',
  '............icbai',
  '...........igmmgii',
  '..........ibccddcccbi',
  '.........ibcdeedccdcbi',
  '.........icdefccbccdcbi',
  '........ibddcccbbbcddbi',
  '........icccbdcbbabccbi',
  '........icbbdccbbaabcbi',
  '........ibbcccbbbatvabi',
  '.........iaccbaastuvvai',
  '.........iscbaaiiivviii',
  '.........irbatvhkvvkhvi',
  '.........igbatvhjvvjhvi',
  '.........igbatsuvvvvui',
  '..........iaistuvvvuvi',
  '..........iai.iruvvri',
  '...........i...irrri'
])
const side=cel(6,[
  '..........iiii',
  '.........idecbi',
  '.........icdcbai',
  '..........icbai',
  '.........igmmgii',
  '........ibccdcccbi',
  '.......ibcdddccbccdbi',
  '.......icdeedcccbdccbi',
  '......ibdefdccbbcbdcbi',
  '......iccccdccbabbcdci',
  '......icbbbccbbbaabcbi',
  '.......ibabcdbbaaattbi',
  '.......iaacdbbaaatvvbi',
  '........istcbataiiivvi',
  '........irtcbatuvhkvvi',
  '.........igcbatuvhjvvr',
  '.........igcbatuvvvvvi',
  '..........iaistuvvvui',
  '..........iai.irtvvri',
  '...........i...irrri'
])
const turn=cel(6,[
  '...........iiii',
  '..........idecbi',
  '..........icdcbai',
  '...........icbai',
  '..........igmmgii',
  '.........ibcccddccbi',
  '........ibdeddcdcddci',
  '.......ibdeccbcccbdcbi',
  '.......ibdccbccbbccdbi',
  '.......ibcccdbbbabccbi',
  '.......icbbdcbbabbcbbi',
  '.......ibbaababbabcdbi',
  '........ibaabbaabbccbi',
  '........ibaaaabaaicbti',
  '.........ibaiaaiistbai',
  '..........iaaaaiirgbai',
  '...........iaaaaiigbai',
  '............iiaati.iai',
  '.............irssi.ii',
  '.............irrri'
])
const back=cel(6,[
  '..............iiii',
  '.............idecbi',
  '.............icdcbai',
  '..............icbai',
  '.............igmmgii',
  '..........ibccddddccbi',
  '.........ibdecddccddcbi',
  '.........icddccbbccdcci',
  '.........ibccbcddcbccbi',
  '.........ibccbbccbbccbi',
  '.........ibbcbbcbabcbbi',
  '.........iabbbbaabbbbai',
  '..........ibbbaaaabbbi',
  '..........iaabbaabbabi',
  '...........iibbaabbii',
  '............iiaabbii',
  '.............iaaabi',
  '.............iirsti',
  '..............irsi',
  '..............irri'
])
const blinkFront=expression(front,19,[
  '........ibcatvuvvuvtabi',
  '........ibbauiivviivabi',
  '........ibbatuvvvvuuabi'
])
const blinkQuarter=expression(quarter,19,[
  '.........iscbaauvtuvtii',
  '.........irbatviivviuvi',
  '.........igbatvvvvvuuvi'
])
const blinkSide=expression(side,19,[
  '........istcbatatuvvvi',
  '........irtcbatuviivvi',
  '.........igcbatuvvuvvr'
])
const braced=expression(side,18,[
  '.......iaacdbbaaattvbi',
  '........istcbaaiiivvvi',
  '........irtcbatuvhikvi',
  '.........igcbatuvvujvr'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide,braced}}
