// Glasshouse keeper • small garnet knot and a loose temple lock.
const palette = {
  i:'#1a0f25',a:'#480f30',b:'#81102a',c:'#c7202b',d:'#e3392b',e:'#fe6e37',f:'#ffb04e',
  r:'#993544',s:'#cf5243',t:'#e8835e',u:'#ffad7b',v:'#ffd8a7',g:'#ffd43e',p:'#6134a2',m:'#da74ec',j:'#943033',h:'#fff0cf'
}
const pad=row=>row.padEnd(32,'.')
function cel(y,rows) {
  return Array.from({length:32},(_,i)=>pad(rows[i-y]??''))
}
function expression(base,y,rows) {
  return [...base.slice(0,y),...rows.map(pad),...base.slice(y+rows.length)]
}
const front=cel(6,[
  '..........iii',
  '.........ibcci.iiiii',
  '.........ibaibcddcccbi',
  '.........ipbcdeedddccbi',
  '........ibcdfeeddcdcddbi',
  '.......ibdfecccddbbccdcbi',
  '.......icdccbcdcbabccbcbi',
  '.......icccbcdcbbaabccabi',
  '.......ibcbccbbatbuabbbai',
  '.......ibbcccbaatvbaabbai',
  '......ibbbcbatttvvvaabbai',
  '......ibabbattuvvvvvutabi',
  '......ibabastutvvvvutvabi',
  '......iaibaiiiuvvvuiiiabi',
  '......iaibathijvvvjihvabi',
  '......iaibatvvvvvvvvvvabi',
  '.....ia.igbatvvvvvvvviibi',
  '.....i..iiaiitvvtvvvi.iai',
  '.........iai.istvvvi..ii',
  '.........ii...irtti',
  '........i',
  '.'
])
const quarter=cel(6,[
  '.......iiii',
  '......ibccci...iiii',
  '......icddcbiibcddcbii',
  '......ibaapibcdeeddccbi',
  '.......ipmibdfeedccddcbi',
  '.......ipibdecccddbccdcbi',
  '.......iibdccbcddbbcdddbi',
  '.......ibdcccdcbabbbccabi',
  '.......ibbccdcbaauabcbabi',
  '......ibbbccbbaatuvabbai',
  '......ibccbbaastuvvvababi',
  '.....iabcbbaattuvvvvvaai',
  '.....iabbbatsttuvvvvtvai',
  '.....iaiaasbiiivvvviivvi',
  '......iiirtsbhijvvvhjvvi',
  '......i..irgbtvuvvvvuvvi',
  '.........iigbtvvvvvvvvi',
  '.........iaibatuvvtvvi',
  '........iai.iaitvvvvi',
  '........ii..iaissiri',
  '............i',
  '.'
])
const side=cel(6,[
  '......iiii',
  '.....ibccbi...iiii',
  '.....icddcbiibcddcbii',
  '.....ibaapibcdeeddccbi',
  '......ipmibdfeedccddcbi',
  '.....impiibdecccddbccdcbi',
  '.....iaibdccbcddbbcddcbi',
  '.....ibdcccdcbabbbccbcbi',
  '.....ibbccdcbaauabcbabbi',
  '.....ibbcccbbaatuvabcibai',
  '.....ibccbbastuvvvabbaai',
  '.....ibcbbattuvvvvvaaii',
  '....iabbbatsstuvvvvvavi',
  '....iaiaasbaivvviiitvvvi',
  '.....iiirtsbaivvvhijvvvi',
  '.....i..irgbaitvvvvvvvuri',
  '........iigbaivvvvvvvvvi',
  '........iaibaisuvvvvtvi',
  '.......iai.ibaisruvvvi',
  '.......ii..iai..irssi',
  '..........ii',
  '.'
])
const turn=cel(6,[
  '..........iii',
  '........iibcci.iiii',
  '.......ibcdcbibcddcbii',
  '.......iccbapcdeeddccbi',
  '.......ibbpmibdeedcddcbi',
  '......iaiipibdecccddbccbi',
  '......aibibdccbcddbbdcbi',
  '.....ibbiibdcccdcbabbcbi',
  '.....ibbaibbccdcbaabbabi',
  '....ibbaibbbcccbbabcbibi',
  '....iaaiibbccbbabbbaaiai',
  '....iaaiibccbbabbbaabivi',
  '...iai.iibbbaabbaaiaaivi',
  '...ii..ibbaaabbaaistbavi',
  '.......ibaiaabbaaiitbiui',
  '......iaaiaaabbai.igbivi',
  '......iai.iaaaii..igbii',
  '......ii...iaai...iiib',
  '............iiissai..i',
  '.............irsssi',
  '.',
  '.'
])
const back=cel(6,[
  '............iiiii',
  '...........ibcccci',
  '..........ibcddedcbi',
  '..........icdeeddcbi',
  '.........ibbccccccbbii',
  '........ibcabbbbbbaccbi',
  '.......ibcapmmmmmmabccbi',
  '.......icbipppppppiabdbi',
  '.......ibibcdddcccbiibbi',
  '.......ibicdeedddcbiibbi',
  '.......iaideedcccbbiiaai',
  '.......iaicccdcccbbiaiai',
  '.......iaibcdcbbbaaiiaai',
  '.......iaibccbbbbaaiiaai',
  '.......iaibccbbbaai.iiai',
  '.......iiibbbabbaai.iiai',
  '.......i.ibbbaaaai..i.ii',
  '........ibbaaaabi',
  '........ibaaaaiiisi',
  '.......iaaaiiirsssi',
  '.......iai',
  '......ii'
])
const blinkFront=expression(front,19,[
  '......iaibatvvvvvvvvvvabi',
  '......iaibatiivvvviivvabi',
  '......iaibatuvvvvvvvvvabi'
])
const blinkQuarter=expression(quarter,19,[
  '.....iaiaasbatvvvvvvvvvi',
  '......iiirtsatiivvviivvi',
  '......i..irgbtvvvvvvvvvi'
])
const blinkSide=expression(side,19,[
  '....iaiaasbaivvvvvvvvvvi',
  '.....iiirtsbaivvviiivvvi',
  '.....i..irgbaitvvvvvvvuri'
])
const braced=expression(side,18,[
  '....iabbbatsrruuvvvvavi',
  '....iaiaasbaivvviitvvvvi',
  '.....iiirtsbaivvvhiivvvi',
  '.....i..irgbaitvvvvjvvuri'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide,braced}}
