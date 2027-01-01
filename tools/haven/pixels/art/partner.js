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
  '................',
  '..............iii',
  '............iibcdbi',
  '...........ibdccbbi',
  '...........iabgmgabi',
  '..........iibgccdgbi',
  '.........iibddccdccbii',
  '.........ibdecbdedccbi',
  '........icccbdccbaccbi',
  '........iccdecbbaabcbi',
  '.......iccdcccbbaatbbi',
  '......ibbcbbaatvvtabbi',
  '........ibaabastttuuabi',
  '.........iaaiiivviiibai',
  '.........isbuhkvvkhvbti',
  '.........isbahjvvjhvasi',
  '.........ibaitvvvvvutbi',
  '........ibi.istuvvvuiibi',
  '........iai..irtvvri.iai',
  '.........i....irrri...i'
])
const quarter=cel(6,[
  '.............',
  '...........iiii',
  '..........ibcdcbi',
  '.........ibdecbbii',
  '.........icbbcbggici',
  '.........ibaggibcdccbi',
  '.........ibcddccbdcdcbi',
  '........ibdeccdeddccbi',
  '........iccccdccbabcbi',
  '........ibccdecbbabbcbi',
  '........ibcdccbbaatuabi',
  '.......iccccbbatvvtabi',
  '.......iibbabasstvuabi',
  '.........iutbaiiivviii',
  '.........itubavhkvvkhi',
  '.........iscbavhjvvjvi',
  '..........ibbastvvvui',
  '..........ibaiistvui',
  '.........iai...irvri',
  '.........i.....irri'
])
const side=cel(6,[
  '............',
  '..........iiii',
  '.........ibcdcbi',
  '........ibdecbbii',
  '........icbbcbggici',
  '........ibaggibcdccbi',
  '........ibcddccbdcdcbi',
  '........icdeccdecbccbi',
  '.......ibcccdccbabccbi',
  '.......icccdecbbaabcbi',
  '.......ibcdccbbabtubi',
  '........icccbbbatvubi',
  '........ibbaasatutvai',
  '.........iutbaatiiiui',
  '.........itubbatvhkvi',
  '.........iscbatuvhjvr',
  '..........ibbatvvvvui',
  '..........ibaiituvui',
  '.........iai...itvri',
  '.........i.....irri'
])
const turn=cel(6,[
  '............',
  '...........iiii',
  '..........ibcdcbi',
  '.........ibdecbbii',
  '.........icbbcbggici',
  '.........ibaggibcdccbi',
  '..........ibcddccbddcbi',
  '.........icdeccdecbccbi',
  '........ibcccdccbabccbi',
  '........icccdecbbabccbi',
  '........ibcdcbbbabcdbbi',
  '........ibccbcbbabccbi',
  '.........ibbaabcabbabi',
  '.........iaabbaaabauci',
  '..........ibbbabaistbbi',
  '...........iaabbaaisabi',
  '............iaaabaaiibi',
  '.............iiaati..ibi',
  '..............irssi..iai',
  '..............irsri...i'
])
const back=cel(6,[
  '................',
  '..............iii',
  '............iibcdbi',
  '...........ibdcccbi',
  '...........iabgmgabi',
  '..........iibgccdgbi',
  '..........icdedcccddbi',
  '.........ibdccbcbbccdbi',
  '........ibdcbccdcbbccbi',
  '........icccbdccdcbbcci',
  '........ibbccbdcbccbcbi',
  '.........ibbbccbbccabi',
  '.........iabbcbbbababi',
  '.........ibaaabbbababi',
  '.........iatuabbbaauti',
  '..........icbaabbaaibi',
  '.........ibaiiaaaaaiabi',
  '........ibi..iiaai..ibi',
  '........iai..iissi..iai',
  '.........i....irri....i'
])
const blinkFront=expression(front,19,[
  '.........iaatuuvvuutbai',
  '.........isbuiivviivbti',
  '.........isbauvvvvuvasi'
])
const blinkQuarter=expression(quarter,19,[
  '.........iutbatuuvvuti',
  '.........itubaviivviui',
  '.........iscbavuvvvvui'
])
const blinkSide=expression(side,19,[
  '.........iutbaattuvui',
  '.........itubbatviivi',
  '.........iscbatuvvuvr'
])
const braced=expression(side,19,[
  '.........iutbaaaiiiti',
  '.........itubbatvhivi',
  '.........iscbatuvhjvr'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide,braced}}
