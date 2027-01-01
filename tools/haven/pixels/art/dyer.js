// Sail dyer. Sea-glass clasp and a salt-white herringbone scarf.
const palette = {
  i:'#170f2b',a:'#27194b',b:'#39296a',c:'#4a44a2',d:'#6465ca',e:'#83acee',
  r:'#893248',s:'#c85a55',t:'#ed825d',u:'#ffaf78',v:'#ffda9f',j:'#9f47ec',h:'#ffefcb',
  g:'#ffcf54',q:'#29acc0',x:'#75ffec',w:'#fffadb',p:'#ce736d',k:'#73467e'
}
const pad=row=>row.padEnd(32,'.')
function cel(y,rows) {
  return Array.from({length:32},(_,i)=>pad(rows[i-y]??''))
}
function expression(base,y,rows) {
  return [...base.slice(0,y),...rows.map(pad),...base.slice(y+rows.length)]
}
const front=cel(6,[
  '.............iiiii',
  '..........iiibccbbiii',
  '.........ibccdcdcccbbi',
  '........ibceddcccbdcbbi',
  '........idecbbccbbcddcbi',
  '........idcabcbcbabbcdci',
  '........icabcccbababbcbi',
  '........iabcdbcauababbbi',
  '........iqbccbatuvbaabbi',
  '........ixbcattuvvbaabbi',
  '.......icqbbttuvvvvaabbi',
  '......iaigattuvvvvvtaabi',
  '.....ia.iastttuvvvvutabi',
  '.....i..iabiiitvvvtiiiai',
  '........ibathjvvvvvjhiai',
  '........iaituvvvvvvvutii',
  '.......iiggtuuvvvvvvutai',
  '......iaiiaitvvvtvvvi.ii',
  '.......i.ii.istvvvvsi',
  '.........i...irsssi',
  '.........kwwpk....kpwwk',
  '..........kpwwpk.kwwpk',
  '...........kkpwwpwwpk',
  '..............kpwpk'
])
const quarter=cel(6,[
  '............iiiiii',
  '..........iibbcccbii',
  '........iibcddcdccbbi',
  '........icdeeddcccdbci',
  '........idcccbccbbbdcbi',
  '........icbbbcbbbabbcbi',
  '........icbbcccbauabbcci',
  '........ibcbccaauuabbbbi',
  '.......iiqbbcatvvvbaabai',
  '......iaxqbbattvvvvaabbi',
  '.....ibigaactttuvvvvaabi',
  '....iai.ibattuvvvvvvuabi',
  '....ii..iaattutvvvvtutai',
  '....i..iiatbiiitvvviitvi',
  '......ii.itsbhijvvvhjvvi',
  '......i..igabtuvvvvvuvvi',
  '........iaxabtuvvvvvvvi',
  '.......iai.abttvvvvtvri',
  '.......i..iaaistvvvvi',
  '..........iai.iirssi',
  '..........iiwp.....kpwwk',
  '...........kpwwpk.kwwpk',
  '............kkpwwpwwpk',
  '...............kpwpk'
])
const side=cel(6,[
  '............iiii',
  '..........iibcccii',
  '........iibbccdcccbi',
  '........icdeeddcccdbi',
  '........idcccbcccbbdbi',
  '........icbbccbbbaabcci',
  '........ibbcccbbuaabbcbi',
  '.......iqbbccbaauvaabbbi',
  '......ixqbbcaattuvvaabbi',
  '.....ibgibcaattuvvvaabai',
  '....iai.ibattuvvvvvabaai',
  '....ii.iiatsutuvvvvaaii',
  '....i..ibaaatsutuvvvuai',
  '......iaistbaivviiitvvvi',
  '......ii.itsbaivvhijvvvi',
  '......i..igbaituvvvuvvuri',
  '........iaxbiituvvvvvvvi',
  '.......ia.iabiistvvvvtri',
  '.......i..ibaiistuvvvi',
  '..........iai..iirssi',
  '..........iiwpk......k',
  '...........kpwwwpk.kwp',
  '.............kkpwwpwp',
  '................kpwk'
])
const turn=cel(6,[
  '............iiii',
  '.........iiibcccii',
  '.......iibcccddccbi',
  '.......icdeedccccdbi',
  '.......iddcccbbccbdci',
  '.......iccbccbcbcbbcbi',
  '.......icbbbbcbbbbccbi',
  '.......iabbccbbabbbcbi',
  '.......iabbccbbabbabbi',
  '......ixabbcbbabbcbabi',
  '.....iaqiabbbaabbbaabi',
  '....iaigiababaibbaabvi',
  '....ii.ibbbbaabbbstbvi',
  '....i.iaaabbbaaiastbvi',
  '......iaabbaaaiaistbvi',
  '.....iiaaaaaaai.iggaui',
  '.....i.iaaaiaiia.ixgai',
  '.......iaiaiiisi..ii.i',
  '.......ii.iiiissi',
  '...........irsssi',
  '.........k.wwk.....kwwwk',
  '..........kppwwwkpwwpk',
  '............kkpwwwpk'
])
const back=cel(6,[
  '..............iiii',
  '...........iiibcccii',
  '.........iibcccdcccbi',
  '........ibccdeeddccdcbi',
  '........icddccbcccbcdcci',
  '........icccbccbbccbbcci',
  '........icbbccbbbccbbbbi',
  '........ibaabbcbaabbcabi',
  '........iaabccbbbaababi',
  '........ibiabccbbaiaiai',
  '.......iaiaaabbbbaiaiai',
  '......iaibaaaxxxqbaiai.i',
  '.....ia.iaiqqxqqiaaii.ii',
  '.....i.iaibbggbbiaii..i',
  '......iaiaicccbbiaii..ii',
  '......ii.iibccbaiai',
  '......i..ibbbbaai.i',
  '.........iaabaaii',
  '.........iiibccbi',
  '...........iccbbi',
  '.........kiaabbai..kpwwk',
  '..........iiiaiikpwwpk',
  '.............ikpwwpk'
])
const blinkFront=expression(front,19,[
  '.....i..iabttutvvvttutai',
  '........ibatuiivvviiuvai',
  '........iaitvvvvvvvvvtii'
])
const blinkQuarter=expression(quarter,19,[
  '....i..iiatbttuvvvvuuvvi',
  '......ii.itsbviivvviivvi',
  '......i..igabtvvvvvvvvvi'
])
const blinkSide=expression(side,19,[
  '......iaistbaivvuvvvvvvi',
  '......ii.itsbaivviiivvvi',
  '......i..igbaituvvvvvvuri'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
