// Bell keeper. Inked eyes on a six-pixel pitch, windswept garnet forelock.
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
const front=cel(7,[
  '..............i',
  '...........i..ibi...i',
  '...........iciicciibi',
  '.........iiibcccddccbi',
  '.........ibcdeccbdccbi',
  '........ibcdccbbccdcbbi',
  '......iibccbabcbbabccbi',
  '........ibbabcbaabbabbi',
  '.......ibaabbbaavatabbi',
  '......iaabbbatvvaaiaabi',
  '.........iaaatuvvvabvai',
  '.........iaittuvvvutvai',
  '.........isiiiuvvviiiui',
  '..........ithkvvvvkhvvi',
  '..........itujvvuvjvvi',
  '...........itvvvvvvvi',
  '............rtvvtvvvi',
  '.............rsvvvsi',
  '..............irssi'
])
const quarter=cel(7,[
  '.............i',
  '..........i..ibi...i',
  '..........ibiiccciibii',
  '.......iiiibcccddcccbi',
  '.........ibcdedccbdcbi',
  '........ibcdecbcbcccdbi',
  '.......ibccbbacbbabbcbi',
  '........ibbaccbbaabbabi',
  '.......ibbabbbaautabbaai',
  '........iabbbatuvtaaiabi',
  '......iiaabaabtuvvaaiii',
  '.........iaitstuuvvavvi',
  '.........irsiiivvviiivi',
  '.........iatsvhkvvvhkvi',
  '.........iigtuvjvvvujvi',
  '..........iqisuvvvvvvi',
  '.............irtvvvtvi',
  '..............irsuvvi',
  '...............iirsi'
])
const side=cel(7,[
  '............i',
  '..........i.ibii....i',
  '..........ibiccciibi',
  '.......iiiibccddccbbii',
  '.........ibcdedcbbbdcbi',
  '........ibcdccbbcbccdbi',
  '......iibccbbaacbaabbbi',
  '........ibbbabcbbaababi',
  '.......ibabbcbbaatuabbai',
  '......iaaabcbbaastuvabi',
  '........iaabbarttuvabii',
  '.......iaabaarttuuuvaai',
  '......iiaarstaivviiivvi',
  '.........istratvvvhkvvi',
  '........iiaigittvvvjvvri',
  '........i.iqiiruvvvvvvi',
  '..............irtvvvti',
  '...............isuvvi',
  '................irsi'
])
const turn=cel(7,[
  '.............i',
  '..........i..ibii..i',
  '..........ibiccciibi',
  '........iiibccddccbbii',
  '.........ibcdedcbbbdcbi',
  '........ibcdccbbcbccdbi',
  '......iibccbbaacbaabbbi',
  '........ibbbabcbbaababi',
  '.......ibabbcbbaabbabbai',
  '......iaaabcbbaabbbaiai',
  '........iaabbabaabaiui',
  '.......iaabaabaaiiaaui',
  '......iiaabaaaiiairivi',
  '.........iabbaiaistivi',
  '........iaiaaaiaisiati',
  '........iiiaaaii.igi',
  '..........iiaai..iqi',
  '.............iissi',
  '.............issi'
])
const back=cel(7,[
  '...............i',
  '...........i.iibi..i',
  '...........ibicciibi',
  '........iiibbbcdccciii',
  '.........ibcdcccccddbi',
  '........ibcdeccbcccdcbi',
  '.......ibccdcbbabbaccbi',
  '........icbbaacbbaabbbi',
  '.......ibbaabccbbaabbbi',
  '......iiaabbcbbaabaabi',
  '........iaabbbaabbaaabi',
  '.......iaababbbaaaiaai',
  '......iiaabbaaaiaaaaai',
  '.........iaaaiaaiaaiai',
  '........iaiaaiaaiai.ai',
  '........iii.iaiaiai.i',
  '...........iiaiissi',
  '.............iissi',
  '.............irssi'
])
const blinkFront=expression(front,19,[
  '.........istuvvvvvuutsi',
  '..........itiivvvvviivi',
  '..........ituvvvvvuvvi'
])
const blinkQuarter=expression(quarter,19,[
  '.........irsvutvvvvuvvi',
  '.........iatsviivvviivi',
  '.........iigtuvvvvvvuvi'
])
const blinkSide=expression(side,19,[
  '......iiaarstaivvvvuvvi',
  '.........istratvviiivvi',
  '........iiaigittvvuvvvri'
])
const braced=expression(side,18,[
  '.......iaabaarsttuuvabi',
  '......iiaarstaiviiitvvi',
  '.........istratvvhikvvi',
  '........iiaigittvvvjvvri'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide,braced}}
