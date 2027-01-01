// Linn. A wind-bent brim, a paper rose and honey-colored ringlets.
const palette = {
  i:'#231327',z:'#672437',r:'#b55a29',s:'#f39836',y:'#ffc866',w:'#fff0a8',
  a:'#803a3e',b:'#c27958',c:'#e9aa6f',d:'#ffdb91',e:'#fff2c1',A:'#5c1741',B:'#a51f51',C:'#ef6381',F:'#fa394c',f:'#ff9290',m:'#a74b52',n:'#e68060',o:'#ffae84',p:'#ffd3ad',k:'#243163',j:'#3477b6',h:'#fff1d0',t:'#f29768',u:'#ffbc90',v:'#ffe1b7',g:'#ffd257'
}
const pad=row=>row.padEnd(32,'.')
function cel(y,rows) {
  return Array.from({length:32},(_,i)=>pad(rows[i-y]??''))
}
function expression(base,y,rows) {
  return [...base.slice(0,y),...rows.map(pad),...base.slice(y+rows.length)]
}
const front=cel(4,[
  '..............iiiii',
  '...........iiieeeddi',
  '..........ieeeeedddcii',
  '.........iedddddedddcci',
  '.........idccccccdddcbi',
  '........idddeeeeeddddci',
  '......iiFFiCBBBBBBBBBAi',
  '.....iFFffFiAAAAAAAAAAABi',
  '...iiifFewFCieddddddddddeii',
  '..ieeedFFfBbdccccccccddddddei',
  '..iccbbiAazrrzzzrzzzzabbbcci',
  '.....iiizsrrrssrzzrsrzziii',
  '.......izywyyyyssryyssi',
  '.......isyysrrstuvubysi',
  '.......isyrztttuuvubsyi',
  '.......irszziiivviiizri',
  '.......iyzstuhkvvkhvsyi',
  '.......isiysahjvvjhvzyi',
  '......iysizrtuvvvuvtiysi',
  '......iyrziistuuvvviiwsi',
  '.......isyri.irtvvri.isyi',
  '.......iywsi..irrri..isri',
  '......iysrzi........iyszi',
  '.......iszi..........iri',
  '........ii............i'
])
const quarter=cel(4,[
  '..............iiiii',
  '...........iiieeeddi',
  '..........ieeeeedddcii',
  '.........iedddddedddcci',
  '.........idccccccdddcbi',
  '........idddeeeeeddddci',
  '........iBBiiFFiBBBBBAi',
  '......iiAAiFFffFiAAAAAABi',
  '...iiidddifFewFCiedddddddei',
  '..ieedddeddFFfBbdcccccdddddei',
  '..iccbbbbaaiAazrrzzzrzaaabci',
  '.....iiizsrrrssrzzrsrzziii',
  '........isywyysryssyszi',
  '.......iyyysrssttuvbysi',
  '.......isyysratttuvvzi',
  '.......irsstysiiivviii',
  '......iysituzrvhkvvkhi',
  '......irsiuyzrvhjvvjvi',
  '.......iysiyzruvvvvui',
  '.......iryiigistuvui',
  '......iyszi....irvri',
  '......irsyi....irri',
  '.......iwyi',
  '.......iszi',
  '........ii'
])
const side=cel(4,[
  '..............iiiii',
  '...........iiieeeddi',
  '..........ieeeeedddcii',
  '.........iedddddedddcci',
  '.........idccccccdddcbi',
  '........idddeeeeeddddci',
  '........iBBBBBiiFFiBBAi',
  '......iiABAAAiFFffFiAAABi',
  '...iiidddeeeifFewFCieddddei',
  '..ieedddddddddFFfBbcccdddddei',
  '..iccbbbaazzrriAazrrzzzabbci',
  '.....iiizsrrrssrzzrsrzziii',
  '.......izywyyyrrsssyzi',
  '.......isyysrryytuvri',
  '......irsyyyysrttuuri',
  '......izyysrtzriiiiui',
  '.....iysrituzsszvhkvi',
  '.....izysiuyssztvhjvr',
  '.....irysiyzzttuvvvui',
  '......iszi.i.iistvui',
  '.....iyysi.....itvri',
  '....irywsi.....irri',
  '....iiryii',
  '......iii'
])
const turn=cel(4,[
  '..............iiiii',
  '...........iiieeeddi',
  '..........ieeeeedddcii',
  '.........iedddddedddcci',
  '.........idccccccdddcbi',
  '........idddeeeeeddddci',
  '........iBBBBBBBBiiFFii',
  '......iiABAAAAAAiFFffFiBi',
  '...iiidddeeeeeeifFewFCieddi',
  '..ieeddddddddcccccFFfBbddddei',
  '..iccbbbaazzrrrrrzriAazabbci',
  '.....iiizsrrrssrzzrsrzziii',
  '.......izywyyyyssrsyysi',
  '.......isyysrrsyysrsyri',
  '......irsyyyysrsrzryyzi',
  '......izyysrzzrsysrusri',
  '.....irsyiyyssysrritsyi',
  '.....isyziyrsrysrzigysi',
  '......iysi.rsrzzrziirsyi',
  '......iwsi.iizyzi..irwsi',
  '.....irsyi...irsi..iysri',
  '......iyyi....izi...isysi',
  '.......isi..........iiii',
  '.......ii'
])
const back=cel(4,[
  '..............iiiii',
  '...........iiieeeddi',
  '..........ieeeeedddcii',
  '.........iedddddedddcci',
  '.........idccccccdddcbi',
  '........idddeeeeeddddci',
  '........iBBBBBBBBBBBiiFi',
  '......iiABAAAAAAAAAAiFFfi',
  '...iiidddeeeeeeeeeeifFewFCi',
  '..ieeddddddddcccccccFFfBbddi',
  '..iccbbbaazzrrrrrzrriAazbbci',
  '.....iiizsrrrssrzzrsrzziii',
  '.......izywyyyysyrywysi',
  '.......isyysrrsyysrrsyi',
  '......irsyyyysrsrzrysyri',
  '......izyysrrzrsysrssrzi',
  '.....irsyiyyssysryysssyi',
  '.....isyziyrsrysrsryiryi',
  '......iysizyyrzzrysiisyi',
  '......iwsi.iizyzii.iysi',
  '.....irsyi...izzi..iryysi',
  '......iyyi....izi...iyswyi',
  '.......isi..........iirsi',
  '.......ii............iii'
])
const blinkFront=expression(front,19,[
  '.......irszztuuvvuutzri',
  '.......iyzstuiivviivsyi',
  '.......isiysauvvvvuvzyi'
])
const blinkQuarter=expression(quarter,19,[
  '.......irsstystuuvvuti',
  '......iysituzrviivviui',
  '......irsiuyzrvuvvvvui'
])
const blinkSide=expression(side,19,[
  '......izyysrtzrituvui',
  '.....iysrituzsszviivi',
  '.....izysiuyssztvvuvr'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
