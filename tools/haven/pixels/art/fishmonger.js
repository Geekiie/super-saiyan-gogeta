// Sella • brass drops, copper curls and the tide motif on her indigo kerchief.
// Indexed pixels. Keep the eye at row 20 and the final chin pixel at row 25.
const palette = {
  i:'#1c142a',a:'#47203a',b:'#722a36',c:'#9f3438',d:'#d64c3c',e:'#f68551',
  r:'#923a49',s:'#c1574c',t:'#f88e65',u:'#ffba89',v:'#ffdaab',h:'#fff1cb',k:'#531b3a',j:'#c33146',
  q:'#292048',m:'#393864',n:'#515794',p:'#7889be',w:'#ffc894',y:'#ffe3b3',g:'#e69b30',f:'#ffea83'
}
const row=s=>s.padEnd(32,'.')
const cel=(top,rows)=>Array.from({length:32},(_,y)=>row(rows[y-top]??''))
const blink=(pose,rows)=>[...pose.slice(0,19),...rows.map(row),...pose.slice(22)]
const front=cel(8,[
  '.............iiiiii',
  '...........iimnnnpii',
  '.........iimnppnnnmmi',
  '........imnpnnnmmnnmmi',
  '........inpnnmmmmqqqqmi',
  '.......immmnmqqqibccbbi',
  '.......innmqibbccddccbi',
  '.......inmqibccddccbabbi',
  '.......imwibcddccbbatcbi',
  '.......iqyicccbbatvuubbi',
  '........iwbbaasttttuabi',
  '........ibcaiiivviiiabi',
  '........iutbuhkvvkhvbti',
  '........igbaahjvvjhvagi',
  '........ifiaitvvvvvuifi',
  '.........i..istuvvvuii',
  '.............irtvvri',
  '..............irrri'
])
const quarter=cel(8,[
  '............iiiiii',
  '..........iimnnnpnii',
  '.........imnppnnmmmmi',
  '........imnpnnnmmnnnmi',
  '.......inpnnnmmmqqqmmi',
  '......imnnnmqqqibccbi',
  '.....innwwmqibccdccbbi',
  '.....imwmwqibcddcbabbi',
  '.....imnwqibddccbatabi',
  '......iqwnibccbbatvubi',
  '.......iyqibbbaasttubi',
  '......imqiutbaiiivviii',
  '.....innqitubavhkvvkhi',
  '....immqiagcbavhjvvjvi',
  '....iiqmqifibastvvvui',
  '......inqiiibaistvui',
  '.....imnqi.ibi.irvri',
  '.....imqi..ii..irri',
  '.....iqi',
  '.....ii'
])
const side=cel(8,[
  '............iiiiii',
  '..........iimnnnpnii',
  '.........imnppnnnnmmi',
  '........imnpnnnmmnnmmi',
  '.......inpnnnmmmqqqmmi',
  '......imnnnmqqqibccbi',
  '.....imnnwwmqibccdccbi',
  '....inmmwmqmibcddcbbi',
  '....immmnwmibddccbtbi',
  '.....iqmwnibccbbaatbi',
  '......iqyqibbbaastubi',
  '.....imqaiutbaatiiiui',
  '....innmqitubbatvhkvi',
  '...immmqisgcbatuvhjvr',
  '...iiqnqibfibatvvvvui',
  '.....imqi.iibaituvui',
  '....innqi.iiai.itvri',
  '....imqi..ii...irri',
  '....iqi',
  '....ii'
])
const turn=cel(8,[
  '............iiiiii',
  '..........iimnnnpnii',
  '.........imnppnnnnmmi',
  '........imnpnnnmmnnmmi',
  '.......inpnnnmmmnnmmbi',
  '......imnnnnnmmmnnmbbi',
  '......imnmmmnnnmmnwwbi',
  '......innnnmmmmmmwmwbi',
  '......immmmmmqqqmnwbbi',
  '.......iqqqqnnqqmwnibbi',
  '.......innnnmqmmyqiccbi',
  '......impnmqmqqiaabcti',
  '.....innmmqmmqqiaabtui',
  '....immmqmmnmiiaaaigi',
  '....iiqnqimmiibaaaifi',
  '......imqiinqiiatiii',
  '.....innqiinqiirssi',
  '.....imqi..ii..irsi',
  '.....iqi',
  '.....ii'
])
const back=cel(8,[
  '.............iiiiii',
  '...........iimnnnpii',
  '.........iimnppnnnmmi',
  '........imnpnnnmmnnmmi',
  '........inpnnnmmmnmmnmi',
  '.......imnnnnnnnmmmnnmi',
  '.......immmnnnnmmmmnnmi',
  '.......inmmmnnnnmmnmqqi',
  '.......iqnnmnnmmmmnnnqi',
  '........iqnnmmmmmmnnqqi',
  '........immqnnnnnnqqmmi',
  '........iqmnnqqqqnnmmqi',
  '.........iqmmmnnnnnmqi',
  '.........iqqnnqnmmqqqi',
  '.........inmmiaaiinnmi',
  '........imnqiaaaaiqmni',
  '.......immqi.iissi.immi',
  '.......imqi...irri..iqi',
  '.......iqii.........ii',
  '.......ii'
])
const blinkFront=blink(front,[
  '........ibcatuuvvuutabi',
  '........iutbuiivviivbti',
  '........igbaauvvvvuvagi'
])
const blinkQuarter=blink(quarter,[
  '......imqiutbatuuvvuti',
  '.....innqitubaviivviui',
  '....immqiagcbavuvvvvui'
])
const blinkSide=blink(side,[
  '.....imqaiutbaattuvui',
  '....innmqitubbatviivi',
  '...immmqisgcbatuvvuvr'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
