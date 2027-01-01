// Eda. Weighted copper clasp over a faded silver plait and a kiln-coloured kerchief.
const palette = {
  i:'#1c142a',n:'#4b2337',a:'#57415c',b:'#886e86',c:'#b99da6',d:'#e3c8bb',
  e:'#fff1cc',r:'#a4112c',t:'#e63224',l:'#ff7f27',g:'#ffcd4d',z:'#b45322',s:'#e18a69',p:'#ad514d',f:'#ffbc87',h:'#ffdca2',m:'#8b3843',J:'#386cbb',W:'#fff1d0',
  k:'#56253e',j:'#386cbb',u:'#f0a26d',v:'#ffd69c'
}
const pad=row=>row.padEnd(32,'.')
function cel(y,rows) {
  return Array.from({length:32},(_,i)=>pad(rows[i-y]??''))
}
function expression(base,y,rows) {
  return [...base.slice(0,y),...rows.map(pad),...base.slice(y+rows.length)]
}
const front=cel(6,[
  '.............nnnnn',
  '...........nnttlttnn',
  '.........nnllgglttttn',
  '.....nn.nllgltttrttlltn',
  '....nltnngltrrttlgglttn',
  '....nltzgttttllgllttrtn',
  '.....nrzeztlgllttrrrrni',
  '....nrlzgzltrrrrnnaabai',
  '....ntlzgnrrnnbcedccaabi',
  '....nrtngnabccdddbacbcbi',
  '.....nrniabcdcbaaspabcbi',
  '.......iabcbaapsvhhabci',
  '........iabassuuvhuubai',
  '.........ibaiiivviiiasi',
  '.........ipahWkvvkWvbsi',
  '.........ipashjvvjhhsai',
  '.........igauuvvvvvuugi',
  '.......ibcaituvvsmui',
  '.......icbaiisuvvsi',
  '......ibcbi...innni',
  '......iabbi',
  '.....ibcbi',
  '.....icbai',
  '......ibbi',
  '......iai',
  '.......i'
])
const quarter=cel(6,[
  '.............nnnnn',
  '...........nnttlttnn',
  '.........nnllgglttttn',
  '.....nn.nllgltttrttlltn',
  '....nltnngltrrttlgglttn',
  '....nltzgttttllgllttrtn',
  '.....nrzeztlgllttrrrrni',
  '....nrlzgzltrrrrnnaabai',
  '....ntlzgnrrnnbcedccaabi',
  '....nrtngnabccdddbacbcbi',
  '.....nrniabcddcbaaspbbi',
  '.......iabccbaapshvhbi',
  '.......iaacbapsshvhvai',
  '........ibssbaiiivviii',
  '.........ivspbhWkvvkWi',
  '.........iphgbhWjvvjhi',
  '.........ibagsuvvvvui',
  '........ibbaiisuvmsi',
  '.......icbbi...isvsi',
  '.......ibai....inni',
  '......icbbi',
  '......ibai',
  '.....icbbi',
  '.....ibai',
  '......iai',
  '.......i'
])
const side=cel(6,[
  '............nnnnn',
  '.........nnntllttnn',
  '........ntllgltttttn',
  '.......nlgglttrrttlltn',
  '......ntllttrttllggltn',
  '......nltrrttlggllttrn',
  '.....nnttlggltttrrrrni',
  '.....nrlttrgztrrnnbcbi',
  '....nrttrzgznaabcdedcbi',
  '.....nrtzgnabdeeddcbabi',
  '.....nrtnabcccdbbaaaai',
  '.......iccdccbaapsvbi',
  '.......ibcbbaapsvhvsi',
  '........ibshbaasiiisi',
  '........iasspbahhWkhi',
  '........iaphgsahhWjhp',
  '........ibagauuvvvvui',
  '.......ibcbi.iasvumi',
  '......icbbi....isvsi',
  '......ibai.....inni',
  '.....icbbi',
  '.....ibai',
  '......icbi',
  '......iai',
  '.......i'
])
const turn=cel(6,[
  '............nnnnn',
  '.........nnntllttnn',
  '........ntllgltttttn',
  '.......nlgglttrrttlltn',
  '......ntllttrttllggltn',
  '......nltrrttlggllttrn',
  '.....nnttlggltttrrrrni',
  '.....nrlttrgztrrnnbcbi',
  '....nrttrzgznaabcdedcbi',
  '.....nrtzgnabdeeddcbabi',
  '.....nrtnabcccdbbaaaai',
  '......niacdccbaabdcbbi',
  '.......iabcbaabccdbai',
  '.......ibabbcbababshi',
  '........ibaabcbabisui',
  '........iabaabbbaisgi',
  '.......ibcbiabbbaiii',
  '.......icbbiiiaai',
  '......ibcbi..insi',
  '......iabbi...ini',
  '.......ibcbi',
  '.......icbai',
  '........ibbi',
  '........iai',
  '.........i'
])
const back=cel(6,[
  '............nnnnn',
  '.........nnntllttnn',
  '........ntllgltttttn',
  '.......nlgglttrrttlltn',
  '......ntllttrttllggltn',
  '......nltrrttlggllttrn',
  '.....nnttlggltttrrrrni',
  '.....nrltzgggltttrrrni',
  '.....nrtzgrrrnnnbcbcbi',
  '.....nrtngnnbccdddcabi',
  '......nrniabccdbbccbbi',
  '........iabccbbabcccbai',
  '........iabbbaabbccbbai',
  '.........iabbabccbbbai',
  '..........ibbaabbbabi',
  '...........iabbbaabi',
  '............iabbabi',
  '.............ibcbi',
  '..............icbbi',
  '..............iaabi',
  '.............ibcbi',
  '..............icbai',
  '..............ibbi',
  '...............iai',
  '................i'
])
const blinkFront=expression(front,19,[
  '.........ibatuuvvuutasi',
  '.........ipahiivviivbsi',
  '.........ipasuvvvvuhsai'
])
const blinkQuarter=expression(quarter,19,[
  '........ibssbatuuvvuti',
  '.........ivspbhiivviui',
  '.........iphgbhuvvvvui'
])
const blinkSide=expression(side,19,[
  '........ibshbaastuvsi',
  '........iasspbahhiihi',
  '........iaphgsahhvuhp'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
