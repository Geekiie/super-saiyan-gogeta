// Bell keeper. Inked eyes on a six-pixel pitch, windswept garnet forelock.
const palette = {
  i:'#170f24',a:'#2a1732',b:'#501e36',c:'#902539',d:'#d53a32',e:'#ff7640',
  r:'#943a43',s:'#cf5c4f',t:'#f18b5f',u:'#ffb682',v:'#ffdaa4',g:'#ffbb41',q:'#16bca6'
}
const pad=row=>row.padEnd(32,'.')
function cel(y,rows) {
  return Array.from({length:32},(_,i)=>pad(rows[i-y]??''))
}
function expression(base,y,rows) {
  return [...base.slice(0,y),...rows.map(pad),...base.slice(y+rows.length)]
}
const front=cel(7,[
  '..............i',
  '........ii....ibii...ii',
  '.........icciiccciiibi',
  '.......iiiibcccddccbbbi',
  '........ibcdedccccbdcbii',
  '......ibcdecccbbcbccdcbbi',
  '....iiibccbbabcbbbabbccbi',
  '.......ibbbabcbbaaabbabbi',
  '......ibbabbbbaavbaababi',
  '....iiaabbbbaatvvaaaiaai',
  '.......iaabaatuvvvaavtai',
  '.......iaaaitsuvvvtvvtai',
  '........isiutiivvvviitsi',
  '.........istvivvvvvivvi',
  '..........itvivvvvvivvi',
  '...........itvvvvvvvvi',
  '............rtvvuvvvi',
  '.............rsvvvri',
  '..............irrri',
  '..............irtvi',
  '..............irssi'
])
const quarter=cel(7,[
  '.............i',
  '........ii...ibii....i',
  '.........ibciiccciiibi',
  '......iiiibccccddccbbiii',
  '.......ibcddeddcccbdccbi',
  '......ibcdeccbcbccbccddbi',
  '....iibcccbbacbbabbabccbi',
  '......icbbaacbbbaabbbabbi',
  '.....ibbbaabbbaautabbaaabi',
  '......iabbbbbaatuvtaaiabi',
  '....iiiaaabaaasuvvvaaiii',
  '.......iaaiatsrtuvvavvri',
  '.......iairsvtiivvviivvi',
  '........iarsavvivvvvivvi',
  '........iaigtvvivvvvivvi',
  '.........iiqisuvvvvvvvi',
  '...........i.irtvvvvvri',
  '..............irsuvvri',
  '..............istirri',
  '..............irtvi',
  '..............irssi'
])
const side=cel(7,[
  '............i',
  '.......ii...ibii....i',
  '........ibbiicccciibi',
  '.....iiiibcccddcccbbiii',
  '......ibcddeddccbbbdcbi',
  '.....ibcdeccbbccbbccddbi',
  '...iibcccbbaacbbaabbbccbi',
  '.....icbbbabcbbaabbbabbi',
  '....ibbaabbcbbaatuabbabai',
  '..iiiaaabcbbaastuuvabiaai',
  '.....iaabbbaarttuuvabivi',
  '....iaaabaairrtssuuvaavi',
  '...iiaaiarstaivvviivvvvi',
  '......iaistratvvvviuvvvi',
  '.....iaaiisgiitvvvivvvuri',
  '.....ii..iiq.iruvvvvvvvi',
  '...........i.irtvvvvvvi',
  '.............iistruvvi',
  '..............itsirri',
  '..............irtti',
  '..............irssi'
])
const turn=cel(7,[
  '...........i',
  '......ii...ibii....i',
  '.......ibbiicccciibi',
  '....iiiibcccddcccbbiii',
  '.....ibcddeddccbbbdcbi',
  '....ibcdeccbbccbbccddbi',
  '..iibcccbbaacbbaabbbccbi',
  '....icbbbabcbbaabbbabbi',
  '...ibbaabbcbbaabbbababai',
  '..iiaaabcbbaabbbaabaiaai',
  '....iaabbbaabbaaabbaiui',
  '...iaaabaabbaaaaiaaaiui',
  '..iiaaaabbaaaiiiairsiui',
  '.....iaaabbaiaaaistiaui',
  '....iaaiaaaiaaaiaisiati',
  '....ii.iaaiaaaii.igi.i',
  '.......iiaaiiaai.iqi',
  '.........ii..iissi.i',
  '.............isssi',
  '.............irsti',
  '.............irssi'
])
const back=cel(7,[
  '...............i',
  '..........i..iibi...ii',
  '..........ibiccciibci',
  '.......iiibbbcdcccbciii',
  '........ibcddcccccdddbbi',
  '.......ibcdedccbcccdedcbi',
  '.....iibccdcbbabbabbcccbi',
  '.......icbbbaacbbbaabbbbi',
  '......ibbbaabccbbaabbabbi',
  '.....iiaabbbcbbaabaabaabi',
  '.......iaabbbbaabbbaaabai',
  '......iaabaaabbbaaaiaiaai',
  '.....iiaaabbaaaiaaaiaaaai',
  '........iaaaaiaaiaaaiaaai',
  '.......iaiaaaiaaaiai.iaai',
  '.......ii.iaiaiaaiai..ii',
  '..........iiiaiissi',
  '.............iissi',
  '.............irssi',
  '.............irssi',
  '.............irssi'
])
const blinkFront=expression(front,19,[
  '........isiutvvvvvvvutsi',
  '.........istviivvvviivi',
  '..........itvvvvvvvvvvi'
])
const blinkQuarter=expression(quarter,19,[
  '.......iairsvtuvvvvvvvvi',
  '........iarsaviivvviivvi',
  '........iaigtvvvvvvvvvvi'
])
const blinkSide=expression(side,19,[
  '...iiaaiarstaivvuvvvvvvi',
  '......iaistratvvviiivvvi',
  '.....iaaiisgiitvvvvvvvuri'
])
const braced=expression(side,18,[
  '....iaaabaairrrsttuvaavi',
  '...iiaaiarstaivviiivvvvi',
  '......iaistratvvvviuvvvi',
  '.....iaaiisgiitvvvivvvuri'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide,braced}}
