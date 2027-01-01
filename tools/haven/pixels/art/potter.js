// Perrin • fired-clay curls, turquoise beads and a gilt pin in a striped wrap.
// Indexed pixels. Keep the eye at row 20 and the final chin pixel at row 25.
const palette = {
  i:'#231027',a:'#531533',b:'#8a1d34',c:'#bf302b',d:'#e54b2a',e:'#ff9150',
  r:'#953839',s:'#db6251',t:'#f58f60',u:'#ffaf77',v:'#ffcd94',h:'#fff1cb',k:'#083046',j:'#008b79',
  o:'#ac4721',y:'#ef752e',g:'#ffb44a',w:'#ffe6b0',n:'#197078',m:'#55c4b1',p:'#bcfff1'
}
const row=s=>s.padEnd(32,'.')
const cel=(top,rows)=>Array.from({length:32},(_,y)=>row(rows[y-top]??''))
const blink=(pose,rows)=>[...pose.slice(0,19),...rows.map(row),...pose.slice(22)]
const front=cel(5,[
  '...........iiii',
  '..........icdcbi.ii',
  '.........ibdecbiigi',
  '........ibcdccbgobi',
  '........ibcbbaoyywwbi',
  '........iabbywwyyyooyi',
  '........ibywwyyyowwwbbi',
  '.......ibywyyowwwobcbbi',
  '.......igyyowwwobcddcbi',
  '.......ioyowwobcdddcbbi',
  '.......iapmwbcddecbbabi',
  '.......iynnibddcbbabtbi',
  '.......iymmbbcbaatvuubi',
  '........igobbaastttuabi',
  '........ibcaiiivviiiabi',
  '........iutbuhkvvkhvbti',
  '........igbaahjvvjhvagi',
  '........iabiitvvvvvuibi',
  '........ibiiistuvvvuibi',
  '........ibi..irtvvri.bi',
  '.........i....irrri..i'
])
const quarter=cel(5,[
  '.........iiii',
  '........icdcbi.ii',
  '.......ibdecbaigi',
  '......ibcbccbbgoiii',
  '......ibcbbayyywwbyi',
  '......iabboyywwyowyi',
  '......iabygywwygwwabi',
  '......ibbyywgyywgbcdbi',
  '......iabywgyyobcdccbi',
  '......iaywgyyowbcddcbi',
  '......ibpmyyowbddccabi',
  '.....ibinnyobcccbbatbi',
  '....ibiimmbccbbatvuubi',
  '....ii.igybbaatsttuabi',
  '.....ibioiutbaiiivviii',
  '....ibabaitubavhkvvkhi',
  '....ibcaisgcbavhjvvjvi',
  '.....ibaiigbiastvvvui',
  '.....iibaaiibaistvui',
  '.......ii..iai.irvri',
  '............ii.irri'
])
const side=cel(5,[
  '........iiii',
  '.......icdcbi.ii',
  '......ibdecbaigi',
  '.....ibcbccbbgoiii',
  '.....ibcbbayyywwbyi',
  '.....iabboyywwyowyi',
  '.....iabygywwygwwabi',
  '.....ibbyywgyywgbcdbi',
  '.....iabywgyyobcdccbi',
  '.....iaywgyyowbcddcbi',
  '.....ibpmyyowbddccabi',
  '....ibinnyobcccbbatbi',
  '...ibiimmbccbbatvuubi',
  '...ii.igybbaatstttubi',
  '....ibioiiutbaatiiiui',
  '...ibabaiitubbatvhkvi',
  '...ibcaaisgcbatuvhjvr',
  '....ibaiiigibatvvvvui',
  '....iibaaiibaiituvui',
  '......ii..iai..itvri',
  '...........ii..irri'
])
const turn=cel(5,[
  '.........iiii',
  '........icdcbi.ii',
  '.......ibdecbaigi',
  '......ibcbccbbgoiii',
  '......ibcbbayyywwbyi',
  '......iabboyywwyowyi',
  '......iabygywwygwwabi',
  '......ibbyywgyywgbcdbi',
  '......iabywgyyobcdccbi',
  '......iaywgyyowbcddcbi',
  '......iapmyyowbddccabi',
  '.....ibinnyobcccbbabbi',
  '....ibiimmbccbbabcabbi',
  '....ii.igybbbabcbabaai',
  '.....ibioiababbabastbi',
  '....ibabaiibabbaaistbi',
  '....ibcaaiiabbbaaaigbi',
  '.....ibaiiibaaaaiibai',
  '.....iibaiiiaaatiiibi',
  '.......ii....irssiii',
  '..............irsri'
])
const back=cel(5,[
  '................iiii',
  '............ii.ibcdci',
  '............igiibcedbi',
  '...........iigobccdcbi',
  '..........ibywwyyobcbi',
  '.........igyoyywwyybbi',
  '........iowwoyyywwyabbi',
  '........ibowwwoyyywwybi',
  '........ibboowwwoyyybbi',
  '........ibccccbowwwoyyi',
  '........iabbbbccbowpmyi',
  '.......ibaddccbbbonnnyi',
  '.......ibbccbbaabccmmbi',
  '.......iabbcbaacbbbyybi',
  '.......iacbaabccbaabibi',
  '........iabbccbbbaaaibi',
  '........iabbbbaabaiaibi',
  '.......ibaaiiaabaaaiibi',
  '.......iabi.iaaaaiaibi',
  '........ii....issi.ii',
  '..............irri'
])
const blinkFront=blink(front,[
  '........ibcatuuvvuutabi',
  '........iutbuiivviivbti',
  '........igbaauvvvvuvagi'
])
const blinkQuarter=blink(quarter,[
  '.....ibioiutbatuuvvuti',
  '....ibabaitubaviivviui',
  '....ibcaisgcbavuvvvvui'
])
const blinkSide=blink(side,[
  '....ibioiiutbaattuvui',
  '...ibabaiitubbatviivi',
  '...ibcaaisgcbatuvvuvr'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
