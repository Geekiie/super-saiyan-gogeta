// Sail dyer. Indigo fringe, sea-glass clasp and a salt-white neckerchief.
const palette = {
  i:'#170f2b',a:'#27194b',b:'#39296a',c:'#4a44a2',d:'#6465ca',e:'#83acee',
  r:'#893248',s:'#c85a55',t:'#ed825d',u:'#ffaf78',v:'#ffda9f',j:'#9f47ec',h:'#ffefcb',g:'#ffcf54',q:'#29acc0',x:'#75ffec',w:'#fffadb',p:'#ce736d',l:'#73467e',k:'#352042'
}
const pad=row=>row.padEnd(32,'.')
function cel(y,rows) {
  return Array.from({length:32},(_,i)=>pad(rows[i-y]??''))
}
function expression(base,y,rows) {
  return [...base.slice(0,y),...rows.map(pad),...base.slice(y+rows.length)]
}
const front=cel(8,[
  '.............iiiiii',
  '...........iibcccbbi',
  '.........iibccdddcbbi',
  '........ibccdddcbbccbi',
  '........icdeedcbaccdci',
  '.......ibddccbabcbbdcbii',
  '......ibcccbbabcbaabcdbi',
  '.....ibbbbabcccbaaabbbi',
  '.......iabbcccbattuabbi',
  '......iggcccbbatvvuabbi',
  '......ixqbaabstttuubai',
  '......iabbsaiiivviiibbi',
  '.....icbaitbuhkvvkhvbbi',
  '.....iabiigbahjvvjhvaai',
  '....iccbi.iatvvvvvvuti',
  '....ibbai..istuvvvvui',
  '.....icbi....irtvvri',
  '.....ibbi.....irrri',
  '.....iai..lwwpl...lpwwl',
  '......i....lpwwplpwpll',
  '............llpwwwll',
  '..............lpwl'
])
const quarter=cel(8,[
  '............iiiiii',
  '..........iibcccbbii',
  '........iibccdddccbi',
  '.......ibccdddcbaccbi',
  '.......icdeedcbabbcbi',
  '......ibddccbabccbdcbi',
  '.....ibbcbbabcccbbbdcbi',
  '....ibbaabccddcbatabbbi',
  '......iabccdcbaatuvabbi',
  '.....iggxccbaaatuuvvabi',
  '.....ixqibbaastttuvubi',
  '....ibbaiastbaiiivviii',
  '....icbi.iutbavhkvvkhi',
  '...ibcbi.isgbavhjvvjvi',
  '...iabbi..igastvvvvui',
  '....icbi...iaistvvui',
  '....ibai....i.irtvri',
  '....iai........irri',
  '.....i....lwwpl....lpwl',
  '...........lpwwplpwpll',
  '.............lpwwwpl',
  '...............lpwl'
])
const side=cel(8,[
  '...........iiiiii',
  '.........iibcccbbii',
  '.......iibccdddccbi',
  '......ibccdddcbbccbi',
  '......icdeedcbbcbdcbi',
  '.....ibddccbabcccbdcbi',
  '....ibccbbabcccbbabdbi',
  '...ibbaabccddcbataabbi',
  '.....iabccdcbaatuvubi',
  '.....iggxccbaatuvuubi',
  '....ibxqibbaasatutvai',
  '....icbaiiutbaatiiiui',
  '...ibcbi.itubbatvhkvi',
  '...icbbi.isgbatuvhjvr',
  '....icbi..igaattvvvui',
  '....ibai...i.iistvui',
  '....iai........itvri',
  '.....i.........irri',
  '...........lwwpl..lpwl',
  '............lpwwplwwl',
  '..............llpwwl',
  '................lpl'
])
const turn=cel(8,[
  '............iiiiii',
  '..........iibcccbbii',
  '........iibccdddccbi',
  '.......ibccdddcbaccbi',
  '.......icdeedcbabbcbi',
  '......ibddccbabccbdcbi',
  '.....ibccbbabcccbbbdcbi',
  '....ibbaabccddcbababdbi',
  '......iabccdcbaaabbcbi',
  '.......iabccbaabbbabbi',
  '........ibbbaabaabbabi',
  '........iggxbaabbabati',
  '.......ixxqiaabbabistbi',
  '.......icbbaiaaabaaigai',
  '......ibcbai.iaaai.iii',
  '......icbai..iiabsi',
  '.......icbi...iissi',
  '.......ibai...irri',
  '.......iailwwpl..lpwwwl',
  '........i..lpwwplpwwpl',
  '.............llpwwpl',
  '...............lpl'
])
const back=cel(8,[
  '.............iiiiii',
  '...........iibcccbbii',
  '.........iibccddcccbbi',
  '........ibccdddcbcccbi',
  '........icdeedcbaccdci',
  '.......ibddccbabcbbdcbii',
  '......ibcccbbabccabbcdbi',
  '.....ibbbbabcccbabbcbbi',
  '.......iabbcccbabbbabbi',
  '......ibbbcbbbaabbbabbi',
  '........iabbbaaabbbaai',
  '........iabbaaabbbbaai',
  '.........iaabgxxgbaai',
  '..........iiaxqqxaii',
  '...........ibccabi',
  '............ibbabi',
  '............iccbai',
  '.............ibbai',
  '.........lwwpibbaipwwl',
  '..........lpwibbaiwpl',
  '............lpiaippl',
  '..............lil'
])
const blinkFront=expression(front,19,[
  '......iabbsatuuvvuutbbi',
  '.....icbaitbuiivviivbbi',
  '.....iabiigbauvvvvuvaai'
])
const blinkQuarter=expression(quarter,19,[
  '....ibbaiastbatuuvvuti',
  '....icbi.iutbaviivviui',
  '...ibcbi.isgbavuvvvvui'
])
const blinkSide=expression(side,19,[
  '....icbaiiutbaattuvui',
  '...ibcbi.itubbatviivi',
  '...icbbi.isgbatuvvuvr'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
