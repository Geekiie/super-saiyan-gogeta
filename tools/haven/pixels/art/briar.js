// Briar. A low fringe set with the sailors’ star and a long braid.
const palette = {
  i:'#171227',a:'#241930',b:'#413055',c:'#584472',d:'#856999',e:'#c792bd',
  r:'#6d3545',s:'#984545',t:'#c46951',u:'#de895c',v:'#f1ae72',j:'#00a487',h:'#ffe4ce',g:'#ffbe36',p:'#ffef82',o:'#a05035',k:'#16484f'
}
const pad=row=>row.padEnd(32,'.')
function cel(y,rows) {
  return Array.from({length:32},(_,i)=>pad(rows[i-y]??''))
}
function expression(base,y,rows) {
  return [...base.slice(0,y),...rows.map(pad),...base.slice(y+rows.length)]
}
const front=cel(9,[
  '.............iiiiii',
  '...........iibcccbbii',
  '..........ibcccddccbi',
  '.........ibdcccbbcbdcbi',
  '........ibccdecdcbbcdbi',
  '........icccbdccbddccbi',
  '........iccbbccbbccbcbi',
  '........igbcbabcbbbcbgi',
  '.......igpgbaatbcbaagpgi',
  '........igbbattabatuagbi',
  '........ibcaiiivviiiacbi',
  '........iabauhkvvkhvabai',
  '........ibbathjvvjhvabbi',
  '.......icbiattvvvvvtaibci',
  '........ibiiituvvvuiiibi',
  '.........ii..irtvvri..ii',
  '..............irrri'
])
const quarter=cel(9,[
  '.............iiiiii',
  '...........iibcccbbii',
  '..........ibcccddccbi',
  '.........ibdcccbbcbdcbi',
  '........ibccdecdcbbcdbi',
  '........icccbdccbddccbi',
  '........iccbbccbbccbcbi',
  '........ibcbgbbabcbcbai',
  '........ibbgpgbtacbbabi',
  '........iabigibtuatvubi',
  '........ibatbaiiivviii',
  '........iittbavhkvvkhi',
  '.........ibcbavhjvvjvi',
  '.........iabatvvvvvui',
  '.........icbaiistvui',
  '........ibai..irtvri',
  '........icbai..irri',
  '.......idcai',
  '........ibai',
  '........icbi',
  '........iogi',
  '........ibai',
  '.........ii'
])
const side=cel(9,[
  '............iiiiii',
  '..........iibcccbbii',
  '.........ibcccddccbi',
  '........ibdcccbbcbdcbi',
  '.......ibccdecdcbbcdbi',
  '.......icccbdccbddccbi',
  '.......iccbbccbbccbcbi',
  '.......ibcbbgbbabcbabi',
  '.......ibcbgpgbtacbabi',
  '.......iabbbgaatutvubi',
  '........ibutbaatiiiui',
  '........iatubbatvhkvi',
  '........iatcbatuvhjvr',
  '........icbiabtuvvvui',
  '.......ibaiiaistvvui',
  '.......icbaii.irtvri',
  '......ibcai...iirri',
  '......idcbi',
  '.......ibai',
  '......idcai',
  '.......iogi',
  '.......ibai',
  '........ii'
])
const turn=cel(9,[
  '............iiiiii',
  '..........iibcccbbii',
  '.........ibcccddccbi',
  '........ibdcccbbcbdcbi',
  '.......ibccdecdcbbcdbi',
  '.......icccbdccbddccbi',
  '.......iccbbccbbccbcbi',
  '.......ibcbbbcbbcbcbgi',
  '.......ibcbcbbacbbbgpgi',
  '.......iabbbccbabcbcgi',
  '........iabbbcabbbatbi',
  '.........iaababbabaitci',
  '.........ibababaiairabi',
  '..........icbaiabii.ibi',
  '.........ibbciirtui.iabi',
  '.........icbaai.iri..ii',
  '..........ibcbai',
  '.........idcai',
  '..........ibai',
  '.........idcai',
  '..........iogi',
  '..........ibai',
  '...........ii'
])
const back=cel(9,[
  '.............iiiiii',
  '...........iibcccbbii',
  '..........ibcccddccbi',
  '.........ibdcccbbcbdcbi',
  '........ibccdecdcbbcdbi',
  '........icccbdccbddccbi',
  '........iccbbccbbccbcbi',
  '........igbcbcbbbbbccgi',
  '........ipbcbbacbbabcpi',
  '........igacbcbbaabcagi',
  '........iabcbbaaabbbbai',
  '.........iaabbaababbai',
  '..........ibaabbaaaabi',
  '..........ibiaacbaaibi',
  '..........ii.iabbai.ii',
  '.............idcbai',
  '..............ibaai',
  '.............idcbai',
  '..............ibaai',
  '..............icbai',
  '..............iggoi',
  '..............ibcbi',
  '...............iai'
])
const blinkFront=expression(front,19,[
  '........ibcatuuvvuutacbi',
  '........iabauiivviivabai',
  '........ibbatuvvvvuvabbi'
])
const blinkQuarter=expression(quarter,19,[
  '........ibatbatuuvvuti',
  '........iittbaviivviui',
  '.........ibcbavuvvvvui'
])
const blinkSide=expression(side,19,[
  '........ibutbaattuvui',
  '........iatubbatviivi',
  '........iatcbatuvvuvr'
])
const braced=expression(side,19,[
  '........ibutbaaaiiiti',
  '........iatubbatvhivi',
  '........iatcbatuvhjvr'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide,braced}}
