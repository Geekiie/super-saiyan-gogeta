// Glasshouse keeper • small garnet knot and a loose temple lock.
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
  '.............iiiii',
  '............ibdfeci',
  '............icdcdbi',
  '...........igmpmmbi',
  '..........ibbcddccbii',
  '.........ibdefdccdcdbi',
  '.........icdeccdbbbccbi',
  '........ibdcbbcdbabcbbi',
  '........iccbacbtbaabbbi',
  '........ibcbabcattuabbi',
  '........ibbabautvvvabbi',
  '........ibaaatutvvvtabi',
  '........ibaatuutvvutvai',
  '........ibatiiivvviiiai',
  '........ibauvhkvvvkhubi',
  '.........iatvujvvvjuvai',
  '.........iatvvvvvvvtiai',
  '.........iiitvvvtvviii',
  '............istvvvvi',
  '..............irtti',
  '.'
])
const quarter=cel(6,[
  '...........iiiii',
  '..........ibdfeci',
  '..........icdcdbi',
  '.........ibgmmpicii',
  '..........ibcddedccbi',
  '.........ibdefcddcccbi',
  '.........icdeccbcbbdcbi',
  '........ibdccbccbaabcbi',
  '........icccbccbuatbabi',
  '........ibcbaacbautbabi',
  '........ibbabattuvvtabi',
  '........iaabattuvvvvabi',
  '........iaitabtuvvvvvai',
  '.........irsbaiiivviiti',
  '.........irtbahhkvvkhvi',
  '.........irgbatujvvjuvi',
  '..........igbatuvvvvvi',
  '..........iiatuvvvvtvi',
  '...........iaistvvvvi',
  '...........ii.iirssi',
  '.'
])
const side=cel(6,[
  '.........iiiii',
  '........ibdfeci',
  '........icdcdbi',
  '........impmgicii',
  '.......ibcdeeedccbi',
  '.......ibdedccdefcbi',
  '.......icccbdccbecdbi',
  '.......ibdcbcbbccabcbi',
  '.......ibccbcbbaacbabi',
  '.......ibbcbaattvababi',
  '........ibbaattuvvaabi',
  '........iabbaatuuvvvai',
  '........iairbatutvvvvi',
  '........iaistbavviiivvi',
  '.........iirtbavvvhkvvi',
  '..........irgbatvvvjvtri',
  '..........iigbatuvvvvvi',
  '...........iaaistvvvti',
  '...........ii.iisuvvi',
  '...........ii...irsi',
  '.'
])
const turn=cel(6,[
  '..........iiiii',
  '.........ibdfeci',
  '.........icdcdbi',
  '.........impmgiccii',
  '........ibccdeeddccbi',
  '........ibdecccddedcbi',
  '.......ibdccbccbdeccbi',
  '.......icccbcbbccbbcbi',
  '.......ibcbcbbbabcbbbi',
  '.......ibcbbbabbabbabbi',
  '........ibbabbbabbaaabi',
  '........ibaabbabbaaaabi',
  '........iaabaaabbaaiaii',
  '.........iaaabaaaisraii',
  '.........iaaiaaaaiitbi',
  '..........i.iaaaiiigi',
  '............iaaisiigi',
  '.............iissi.ii',
  '.............iissi',
  '.............irssi'
])
const back=cel(6,[
  '.............iiiii',
  '............ibdfeci',
  '............icdcdbi',
  '............impmpgi',
  '...........ibcdddcbii',
  '..........ibdecddcedbi',
  '.........ibdeccbcddcbi',
  '.........iccbcccbbcccbi',
  '........ibcbcbabbcbbcbi',
  '........ibccbabbbabbbbi',
  '........ibbaababbaababi',
  '.........iababaabbaabai',
  '.........iaaabaaababai',
  '..........iaaaaabaaaii',
  '..........iiaiaaaiai',
  '...........i.iaaii.i',
  '.............iaaii',
  '..............iisi',
  '.............iissi',
  '.............irssi',
  '.',
  '.'
])
const blinkFront=expression(front,19,[
  '........ibatutuvvvutvai',
  '........ibauviivvviivbi',
  '.........iatvvvvvvvuvai'
])
const blinkQuarter=expression(quarter,19,[
  '.........irsbaauvvvuvti',
  '.........irtbatiivviivi',
  '.........irgbatuvvvvvvi'
])
const blinkSide=expression(side,19,[
  '........iaistbavvvvvvvi',
  '.........iirtbavviiivvi',
  '..........irgbatvvvvvtri'
])
const braced=expression(side,18,[
  '........iairbatutvvvvi',
  '........iaistbaviiitvvi',
  '.........iirtbavvhikvvi',
  '..........irgbatvvvjvtri'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide,braced}}
