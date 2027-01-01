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
  '..............ii',
  '............iibbi',
  '..........iiibcdcbi',
  '.........ibbcccbabcbi',
  '........ibcccddbbcdcbii',
  '......iibdeecbcdcbbccbi',
  '......ibcccbcdedbbabccbi',
  '.....ibbbccdccbbdcbabbii',
  '.......ibcccbbccbbaabbi',
  '......ibbbabbccaattabi',
  '........iaabstacbtttubi',
  '.........istiiiaviiitsi',
  '.........itbuhkvvkhvbti',
  '.........isbahjvvjhvasi',
  '..........iatuvvvvvtai',
  '...........iituvvvuii',
  '.............irtvvri',
  '..............irrri'
])
const quarter=cel(8,[
  '..............ii',
  '............iibbi',
  '..........iiibcdcbi',
  '.........ibbcccbabcbi',
  '.......iibcccddbbcdcbii',
  '......ibcdeecbcdcbbccbi',
  '.....ibcccbcdedbbabcbi',
  '....iabbbcddccbdcbbabi',
  '.......icccbbccbbcaabi',
  '.....iibbabcccbaatuabi',
  '........iaabcaastuutbi',
  '.........iubaaiiivviii',
  '.........itubavhkvvkhi',
  '.........isgbavhjvvjvi',
  '..........iabatvvvvui',
  '...........iaistuvui',
  '............ii.irvri',
  '...............irri'
])
const side=cel(8,[
  '.............ii',
  '...........iibbi',
  '.........iiibcdcbi',
  '........ibbcccbabcbi',
  '......iibcccddbbcdcbi',
  '.....ibcdeecbcdcbbccbi',
  '....ibcccbcdedbbabcbi',
  '.....iabbcdccbbdccbbbi',
  '......icccbcccbbcbaabi',
  '.....ibbbbccbbaattabi',
  '.......iaabcaabatuubi',
  '.........iutbaatiiiui',
  '.........ituabatvhkvi',
  '.........isgbatuvhjvr',
  '..........iabatvvvvui',
  '...........iaistvvui',
  '............ii.itvri',
  '...............irri'
])
const turn=cel(8,[
  '.............ii',
  '...........iibbi',
  '.........iiibcdcbi',
  '........ibbcccbabcbi',
  '......iibcccddbbcdcbi',
  '.....ibcdeecbcdcbbccbi',
  '....ibcccbcdedbbabcbi',
  '.....iabbcdccbbdccbbbi',
  '......ibccbcccbccbbabi',
  '.....ibbbbccbbccabbbi',
  '.......iaabbbabcbaabbi',
  '.......ibaabbabbbauabi',
  '......iiabbabaabaisuti',
  '........iabbbaaaaitbti',
  '.........iaabbbaaigai',
  '..........iaibaaaiii',
  '...........i.iirssi',
  '..............irssi'
])
const back=cel(8,[
  '................ii',
  '..............icbii',
  '...........iibcdcbi',
  '.........ibbbaccbbcii',
  '........ibcdcbbddcccbi',
  '.......ibccbbcdcbceedbii',
  '......ibccbabbecccbbcbi',
  '.....iibbabcdbbccdbbbbi',
  '.......ibbabbbccbbccbii',
  '.......ibbbabbccbabbabi',
  '........ibbaabbbabbabai',
  '........iaabcbaababaabii',
  '.........iabbabbabbbai',
  '........iiaabbaaabbaai',
  '..........iabaabbbaai',
  '...........iaiabbaii',
  '............i.irssri',
  '..............irssi'
])
const blinkFront=expression(front,19,[
  '.........isttuuavuuttsi',
  '.........itbuiivviivbti',
  '.........isbauvvvvuvasi'
])
const blinkQuarter=expression(quarter,19,[
  '.........iubaatuuvvuti',
  '.........itubaviivviui',
  '.........isgbavuvvvvui'
])
const blinkSide=expression(side,19,[
  '.........iutbaattuvui',
  '.........ituabatviivi',
  '.........isgbatuvvuvr'
])
const braced=expression(side,19,[
  '.........iutbaaaiiiti',
  '.........ituabatvhivi',
  '.........isgbatuvhjvr'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide,braced}}
