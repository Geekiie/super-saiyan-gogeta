// The bell keeper. Parted locks and a brass loop at the ear.
const palette = {
  i:'#170f24',a:'#2a1732',b:'#501e36',c:'#902539',d:'#d53a32',e:'#ff7640',
  r:'#943a43',s:'#cf5c4f',t:'#f18b5f',u:'#ffb682',v:'#ffdaa4',g:'#ffbb41',q:'#16bca6',j:'#058596',h:'#fff1d0',k:'#123553'
}
const pad=row=>row.padEnd(32,'.')
function cel(y,rows) {
  return Array.from({length:32},(_,i)=>pad(rows[i-y]??''))
}
function expression(base,y,rows) {
  return [...base.slice(0,y),...rows.map(pad),...base.slice(y+rows.length)]
}
const front=cel(8,[
  '............i..ii',
  '...........ibiidci',
  '.........iibcdcddcbi',
  '........ibccdedddcccbi',
  '........ibcdeecbcdcdbi',
  '.......ibdedcccbbcdcci',
  '.......idcccccbcbabcbi',
  '......iibccbcbbacbbbii',
  '.......ibbbccccaabbabi',
  '.......iaabcbcatbataabi',
  '........iabbbatvvattbbi',
  '.........itaiiivviiibti',
  '.........irauhkvvkhvuti',
  '.........igtuhjvvjhvuti',
  '..........iqstvvvvvuti',
  '...........istuvvvuti',
  '............iirtvvri',
  '..............irrri'
])
const quarter=cel(8,[
  '............i..ii',
  '...........ibiidci',
  '.........iibcdcddcbi',
  '........ibccdedddcccbi',
  '........ibcdeecbcdcdbi',
  '.......ibdedcccbbcdcci',
  '.......idcccccbcbabcbi',
  '......iibccbcbbacbbbii',
  '.......ibbbccccaabbabbi',
  '......iiaabcbccatbaabbi',
  '........iaabcbaattuvabi',
  '.........istbaaiiivviiui',
  '.........irtbatvhkvvkhvi',
  '..........igbatvhjvvjhvi',
  '..........iqiaituvvvvui',
  '...........ii.istuvvti',
  '..............iirtvri',
  '................irri'
])
const side=cel(8,[
  '............i..ii',
  '..........iibiiicbi',
  '.........iabccdcdcbii',
  '........iabccddddccbbi',
  '........ibcdeecbcdcdbi',
  '.......ibdedcccbbcdcci',
  '......iibccccbcbabcbi',
  '.......ibccbcbbacbbcbi',
  '......iabbbccbcbaabbii',
  '........iabbccbbbatabi',
  '.......iababbcbaatuai',
  '.......iiastbbaaiiivvi',
  '........iirtbatuvhkvvi',
  '........iigqbatuvhjvvr',
  '..........iibatvvvvvvi',
  '...........iaiistuvvvi',
  '............ii.irtvvri',
  '................irrri'
])
const turn=cel(8,[
  '...........i..ii',
  '.........iibiiicbi',
  '........iabccdcdcbii',
  '.......iabccddddccbbi',
  '.......ibcdeecbcdccbi',
  '......ibdedcccbbcdccbi',
  '......iiccccbcbabccbi',
  '.......ibccbcbbcabbbcbii',
  '......ibabbcbccbaabccbi',
  '........iabbdcbbbaabbai',
  '.......iababbcbabaabbai',
  '.......iiabbabbbabiaavi',
  '........iiabbaabiaibasi',
  '........iaibbaaaiaigtvi',
  '..........iiabaaaiiiqsi',
  '...........iaiaiaii.ii',
  '............i.irsti',
  '..............irssi'
])
const back=cel(8,[
  '.............i..ii',
  '..........iiibiiicbi',
  '.........iabbccdcdcbii',
  '........iabccddddccbbi',
  '........ibcdeedccccddbi',
  '.......ibddccbcccbccdbi',
  '.......icccbcccbbccbcbi',
  '......iibccbcbabcbbcbii',
  '.......icbccbabababbcbi',
  '.......iabbcbbaabbabbai',
  '.......iiabbbabbaababaai',
  '........iabbbaabbbabbai',
  '........iaababbaabbbaai',
  '.........iiaabaaabbaaai',
  '..........iaaiabaaiiai',
  '...........ii.iaaai.ii',
  '..............iirti',
  '..............irssi'
])
const blinkFront=expression(front,19,[
  '.........itatvuvvuvtbti',
  '.........irauiivviivabi',
  '.........igtuuvvvvuvuti'
])
const blinkQuarter=expression(quarter,19,[
  '.........istbaatvtuvtuui',
  '.........irtbatviivuivvi',
  '..........igbatvvvvvvuvi'
])
const blinkSide=expression(side,19,[
  '.......iiastbbaatuvvvi',
  '........iirtbatuviivvi',
  '........iigqbatuvvuvvr'
])
const braced=expression(side,18,[
  '.......iababbcbaattvb',
  '.......iiastbbaiiivvvi',
  '........iirtbatuvhikvi',
  '........iigqbatuvvujvr'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide,braced}}
