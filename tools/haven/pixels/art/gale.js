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
const front=cel(8,[
  '.............iiii',
  '...........iibccdi',
  '.........iibcddebabci',
  '.........ibcddeedddbbi',
  '.......iibddddccdeedbi',
  '......icdeecbdddccdcbi',
  '.....ibddccbceecbdccbbi',
  '.......ibccdcbbddcbacdbi',
  '.......ibbdcbbabcdbbabi',
  '......iiccbatutbcattbi',
  '........ibabatvtabttubi',
  '.........isaiiivviiiasi',
  '.........itbuhkvvkhvbti',
  '.........isbahjvvjhvasi',
  '..........iatuvvvvvtai',
  '...........iituvvvuii',
  '.............irtvvri',
  '..............irrri'
])
const quarter=cel(8,[
  '............iiii',
  '..........iibccdi',
  '........iibcddebabci',
  '........ibcddeedccbi',
  '.......ibddddccdeedbi',
  '.....iibdeecbdddccdcbi',
  '....ibdddccbcddbcccbi',
  '.....iibccddbbcccbacbi',
  '......icddccbabccbaacbi',
  '.....icbccbbacbattuabi',
  '.......ibabbbastuutubi',
  '.........iubaaiiivviii',
  '.........itubavhkvvkhi',
  '.........isgbavhjvvjvi',
  '..........iabatvvvvui',
  '...........iaistuvui',
  '............ii.irvri',
  '...............irri'
])
const side=cel(8,[
  '............iiii',
  '..........iibccdi',
  '........iibcddebabci',
  '........ibcddeedccbi',
  '.......ibddddccdeedbi',
  '.....iibdeecbdddccdcbi',
  '....ibdddccbcddbcccbi',
  '.....iibccddbbcccbacbi',
  '......icddccbabccbaacbi',
  '.....icbccbbacbattuabi',
  '.......ibabbbastuutubi',
  '.........iutbaatiiiui',
  '.........ituabatvhkvi',
  '.........isgbatuvhjvr',
  '..........iabatvvvvui',
  '...........iaistvvui',
  '............ii.itvri',
  '...............irri'
])
const turn=cel(8,[
  '............iiii',
  '..........iibccdi',
  '........iibcddebabci',
  '........ibcddeedccbi',
  '.......ibddddccdeedbi',
  '.....iibdeecbdddccdcbi',
  '....ibdddccbcddbcccbi',
  '.....iibccddbbcccbacbi',
  '......icddccbabccbaacbi',
  '.....icbccbabcbabaaci',
  '.......ibabbbabcbcbaabi',
  '.......iiabcbaabcbatbi',
  '.......ibbbbaabcaisui',
  '.........iabcabaaisgi',
  '..........iabaabaaii',
  '...........ibiiaabi',
  '...........ii.iirsti',
  '..............irssi'
])
const back=cel(8,[
  '..............iiii',
  '.............ibccci',
  '............ibdddcbi',
  '..........iicdddeedbi',
  '.........ibdeeddcdddcbi',
  '........icdeedccbccddcbi',
  '.......ibddccbdccbbcdccbi',
  '......ibcccbdcccdcbcccbi',
  '.......iibbbccbbcccbbbbi',
  '.........iabbccbbccbbbbi',
  '........iabccbbbcbbbbai',
  '..........ibbabbaabbbai',
  '.........iiaabbabbbbi',
  '...........ibaabaabai',
  '...........iaabbabii',
  '............iaiabaai',
  '.............iiirssi',
  '..............irssi'
])
const blinkFront=expression(front,19,[
  '.........isatuuvvuutasi',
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
