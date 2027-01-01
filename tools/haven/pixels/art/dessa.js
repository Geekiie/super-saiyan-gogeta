// Dessa • saffron ribbon across the bun and a pair of sea-glass drops.
// Indexed pixels. Keep the eye at row 20 and the final chin pixel at row 25.
const palette = {
  i:'#1d1026',a:'#36142d',b:'#551732',c:'#852342',d:'#a6394d',e:'#d85a5a',
  r:'#792538',s:'#a64645',t:'#cf674c',u:'#ee8f5b',v:'#ffba85',h:'#ffe4ba',k:'#123842',j:'#169c8a',
  o:'#9e3730',y:'#ec6c29',g:'#ffb543',q:'#146178',m:'#26b7ac',p:'#87fff0'
}
const row=s=>s.padEnd(32,'.')
const cel=(top,rows)=>Array.from({length:32},(_,y)=>row(rows[y-top]??''))
const blink=(pose,rows)=>[...pose.slice(0,19),...rows.map(row),...pose.slice(22)]
const front=cel(5,[
  '..............iiii',
  '............iibccdi',
  '...........ibcddbcbi',
  '..........ibcdcbacbi',
  '..........iaabcbaabi',
  '..........ibbyggyoobi',
  '..........ibogycdddcbi',
  '.........ibycddccbbdbi',
  '........ibcdcbbcdcbabi',
  '........iccbbcdecbacbi',
  '.......ibbbcdccbtabcbi',
  '.......icddccbaavutbbi',
  '.......ibcbaaatttvuabbi',
  '........iababasttttubbi',
  '.........iabiiivviiibai',
  '.........itbuhkvvkhvbti',
  '........iagbahjvvjhvbgai',
  '........ipmiitvvvvvuimpi',
  '........imqiistuvvvuiqmi',
  '.........ii..irtvvri.ii',
  '..............irrri'
])
const quarter=cel(5,[
  '..........iiii',
  '........iibccdbi',
  '.......ibcddbcbi',
  '......ibcdcbacbii',
  '......ibcbbaabgbi',
  '......iabbbaoygdcbi',
  '......iaaboygcbdddbi',
  '.......iboygbcccddcbi',
  '.......ibygcddcccbabbi',
  '.......iobbbccddcbacbi',
  '.......iyabccddccbatbi',
  '......igyicdddcbbatvbi',
  '.....igyoibbcbaattvubi',
  '....iyoiabbabastttuabi',
  '.....iiiyiutbaiiivviii',
  '......igyitubavhkvvkhi',
  '.....iyoiigcbavhjvvjvi',
  '.....ioi.ipmiastvvvui',
  '......i..imqiaistvui',
  '..........ii...irvri',
  '...............irri'
])
const side=cel(5,[
  '.........iiii',
  '.......iibccdbi',
  '......ibcddbcbi',
  '.....ibcdcbacbii',
  '.....ibcbbaabgbi',
  '.....iabbbaoygdcbi',
  '.....iaaboygcbdddbi',
  '......iboygbcccddcbi',
  '......ibygcddcccbabbi',
  '......iobbbccddcbacbi',
  '......iyabcdcccbatabi',
  '.....igyicdddcbbatvai',
  '....igyoibbcbaattuabi',
  '...iyoiaabbabastttubi',
  '....iiigaiutbaatiiiui',
  '.....igyaitubbatvhkvi',
  '....iyoaiagcbatuvhjvr',
  '....ioi.ipmibatvvvvui',
  '.....ii.imqiiaituvui',
  '.........ii....itvri',
  '...............irri'
])
const turn=cel(5,[
  '..........iiii',
  '........iibccdbi',
  '.......ibcddbcbi',
  '......ibcdcbacbii',
  '......ibcbbaabgbi',
  '......iabbbaoygdcbi',
  '......iaaboygcbdddbi',
  '.......iboygbcccddcbi',
  '.......ibygcddcccbabbi',
  '.......iobbbccddcbacbi',
  '......iygabcccddcbabbi',
  '......igyibccdccbbacbi',
  '.....igyoibbcbaababbbi',
  '....iyyiaabbabbabcbbai',
  '.....iiigaaabbbabastbi',
  '......igyaibabbaaatubi',
  '.....igybiiabbbaaaigbi',
  '.....iyoi.iibaaaaiipmi',
  '......ii....iiaatiimqi',
  '..............irssiii',
  '..............irsri'
])
const back=cel(5,[
  '..............iiii',
  '............iibccdbi',
  '...........ibcddbcbi',
  '..........ibcdcbacbi',
  '.........ibcbbaccbabi',
  '.........ibcdccbbabbi',
  '........iibddcbacdbii',
  '........ibbbccdcbabbi',
  '........icbaacccccobbi',
  '.......ibbabbbabbogygi',
  '.......ibgyooyygggoabi',
  '.......iyoygyoobbababi',
  '.......igobabbaaccbaai',
  '......igyibabcbbcbcbai',
  '......iyoibcbbabbccbai',
  '......iyoiabbbabaaatai',
  '......iiaigaaabbaaagi',
  '........ipmiaaabaaipmi',
  '........imqiiiaiiiimqi',
  '.........ii..issi..ii',
  '..............irri'
])
const blinkFront=blink(front,[
  '.........iabtuuvvuutbai',
  '.........itbuiivviivbti',
  '........iagbauvvvvuvbgai'
])
const blinkQuarter=blink(quarter,[
  '.....iiiyiutbatuuvvuti',
  '......igyitubaviivviui',
  '.....iyoiigcbavuvvvvui'
])
const blinkSide=blink(side,[
  '....iiigaiutbaattuvui',
  '.....igyaitubbatviivi',
  '....iyoaiagcbatuvvuvr'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
