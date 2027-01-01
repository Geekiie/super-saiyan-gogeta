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
  '.............iiii',
  '............ibddcbi',
  '............icdedbi',
  '............ipmmmmi',
  '...........ibcddcbbii',
  '..........ibdeeddccdbi',
  '.........ibddccdcabccbi',
  '.........icdcbbcbabbcbi',
  '........ibdccbcatbababi',
  '........icccbbaavtabbbi',
  '........ibbcbaatvvvabbi',
  '........ibbbattvvvvvabi',
  '........ibabaatutvvutbi',
  '........ibaaiiivvviiiai',
  '........ibathhkvvvkhvbi',
  '........ibatuvjvvvjuvai',
  '.........iatvvvvvvvvii',
  '.........iaitvvvtvvvi',
  '.........ia.istvvvvi',
  '.........ii..iirtti',
  '.'
])
const quarter=cel(6,[
  '...........iiii',
  '..........ibddcbi',
  '..........icdedbi',
  '..........ipmmpicci',
  '..........ibcdeedccbi',
  '.........ibdeecddccdbi',
  '.........icdcccbcbbccbi',
  '........ibdccbccabbcbbi',
  '........icccbcbatuababbi',
  '........icbcbaatuuvabbi',
  '........ibbbaattuvvvabi',
  '........iabattuvvvvvvai',
  '........iaatsttuvvvuavi',
  '........iarbaiiivvviivi',
  '........iitsbahhkvvkhvi',
  '.........irgbatvjvvjuvi',
  '.........iigbatuvvvvvi',
  '..........iibatvvvvtvi',
  '...........iaistvvvvi',
  '...........ii.iirssi',
  '.'
])
const side=cel(6,[
  '.........iiii',
  '........ibddcbi',
  '........icdedbi',
  '........ipmmpiccci',
  '........ibcdeeedccbi',
  '........ibdedccdccdbi',
  '.......ibdcccbcbabcdbi',
  '.......icdccbcbabbccbi',
  '.......ibdccbcbatabcbbi',
  '.......ibccbbaatuvabbai',
  '.......ibbbaattuvvvaabi',
  '.......iabbaatuuvvvvaai',
  '.......iaaaitstuvvvvabi',
  '.......iaistsaivviiivvi',
  '........iairtaivvvhkvvi',
  '........i.irgbatvvvjvvri',
  '..........igbaivvvvvvvi',
  '..........iibaistvvvti',
  '...........ia.iisuvvi',
  '...........ii...irsi',
  '.'
])
const turn=cel(6,[
  '..........iiii',
  '.........ibddcbi',
  '.........icdedbi',
  '.........ipmmpiccii',
  '.........ibccdeeddcbi',
  '........ibdeecddccdcbi',
  '........icddccbbdccdbi',
  '.......ibcdcbbccabbcbi',
  '.......icccbbcbbaabbbi',
  '.......ibccbcbbbababbbi',
  '.......ibbcbbbbbbabaabi',
  '.......ibbbabbbbaaaibi',
  '.......iabbaaabbaaiaibi',
  '.......iaaabaabaaistii',
  '........iaaiaaiaaiisbi',
  '........iaaiaaiai.igi',
  '.........i.iaaii..igi',
  '............iai....ii',
  '.............iissi',
  '.............irssi'
])
const back=cel(6,[
  '.............iiii',
  '............ibddcbi',
  '............icdedbi',
  '............ipmmpbi',
  '...........ibcddccbi',
  '..........ibddddcdcbi',
  '.........ibdecddccdcbi',
  '.........icdcccbbcdcbi',
  '........ibccbcbbbcccbbi',
  '........icbcbbabbbccbbi',
  '........ibbbbbabbabbbbi',
  '........ibbaabbbbababbi',
  '........iaabbabbaaaabai',
  '........iaabaaaabbaaiai',
  '.........iaiaaiaaaaiii',
  '.........ii.iiaaiiai.i',
  '.............iaiaii',
  '.............iiisi',
  '.............iissi',
  '.............irssi',
  '.',
  '.'
])
const blinkFront=expression(front,19,[
  '........ibaatutvvvuttai',
  '........ibathiivvviivbi',
  '........ibatuvvvvvvuvai'
])
const blinkQuarter=expression(quarter,19,[
  '........iarbaauvvvvvuvi',
  '........iitsbatiivviivi',
  '.........irgbatvvvvvuvi'
])
const blinkSide=expression(side,19,[
  '.......iaistsaivvvvvvvi',
  '........iairtaivviiivvi',
  '........i.irgbatvvvvvvri'
])
const braced=expression(side,18,[
  '.......iaaaitstuvvvvabi',
  '.......iaistsaiviiitvvi',
  '........iairtaivvhikvvi',
  '........i.irgbatvvvjvvri'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide,braced}}
