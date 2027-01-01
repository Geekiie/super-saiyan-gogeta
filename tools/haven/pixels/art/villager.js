// Mile. Walnut plaits tied in saffron. A fresh primrose from the mill.
const palette = {
  i:'#190e24',n:'#38182f',a:'#602137',b:'#973335',c:'#ce5038',d:'#fe9365',
  s:'#be5b43',f:'#e89465',p:'#913c46',m:'#77243e',r:'#88313c',t:'#fa4052',l:'#ff9990',g:'#ffb434',e:'#fff298',j:'#8250da',h:'#fff1d0',k:'#411946',u:'#d88660',v:'#f1ae80'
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
  '..........nnnbcccannn',
  '.........nbcddccbbbbbn',
  '.........nccbgggeggbbn',
  '........ncggbbbbbbaagn',
  '.......inrgbccdbbbaabgn',
  '......inltlbddcbbbabani',
  '......nletlbbbcbcbbabai',
  '......nltgrbbcbccabbabi',
  '.......nrrrabccbaabcabi',
  '........nnnabcbanaasabi',
  '........iaabansuvupabi',
  '........iabnastuuuubai',
  '........iabniiivviiibai',
  '.......insnbuhkvvkhvasi',
  '.......inbsbahjvvjhvabi',
  '......inabniasvvvvvuaai',
  '.....icbaaniistuvvvuinabi',
  '.....inabani.irtvvri.iaabi',
  '....ibcbani...irrri..iaabi',
  '....inaabni..........ibcbi',
  '.....icbbai..........iaani',
  '.....inaai............inbi',
  '......nabi............igi',
  '......igi..............i',
  '.......i'
])
const quarter=cel(6,[
  '..............nnnnn',
  '...........nnnbcccannn',
  '..........nbcddccbbbbbn',
  '..........nbcbcbggeeegn',
  '.........ncbbgggbbbaagni',
  '........ncbnrgbbcbbbaabi',
  '.......ncbbltlnbdcbbbabi',
  '.......nbanetltbbcbccbbi',
  '.......nbantgrrbbbcaabbi',
  '.......naaabrabccbbabbi',
  '.......iabannabcbanpabi',
  '.......ibbaabbansuvubi',
  '.......iabbbaaastuvvai',
  '.......inasnbaiiivviii',
  '.......inabsnavhkvvkhi',
  '.......iabpsbavhjvvjvini',
  '......inabcaiasvvvvuinbi',
  '.....inabcbiiistuvuiabbi',
  '.....inabbi....irtvrinbai',
  '....inabani....irriinabi',
  '....inacbbi........inbi',
  '.....inaani.........igi',
  '......icbni',
  '......inani',
  '.......igi',
  '........i'
])
const side=cel(6,[
  '.............nnnnn',
  '..........nnnbccbbann',
  '.........nbcdddccbbbbn',
  '.........ncbcccbbggegn',
  '........ncbbbbgggbaaagn',
  '.......inabbnrgabcbbban',
  '.......ncbbgnltlnddcbbni',
  '.......nbanletltbbcbcbbi',
  '.......nbantgrrbbbcaabi',
  '.......naaanrabccbaabi',
  '.......nabannabcbanbi',
  '.......naababbbapvubi',
  '.......iabbbabaatvvbi',
  '.......iabansbaniiiui',
  '.......iabansuabvhkvi',
  '.......iabaamanavhjvr',
  '......inacbaiautvvvui',
  '.....ibbbcbi.istvvui',
  '.....inaabni...itvri',
  '.....inbcbi....irri',
  '.....inaani',
  '.....incbbi',
  '......iaani',
  '......inabi',
  '.......igi',
  '........i'
])
const turn=cel(6,[
  '.............nnnnn',
  '..........nnnbccbbann',
  '.........nbcdddccbbbbn',
  '.........ncbcccbbcbbbn',
  '........ncbbbbabbggeeai',
  '.......inabbbabggbbaagi',
  '.......ncbbbbggnraababi',
  '.......nbabbbbnltncbbni',
  '.......nbaabbrlettbbbai',
  '.......nabbbalgrrbabaai',
  '.......nababbanrrbaaai',
  '.......iaababbbabanbai',
  '.......iabbbabaaaubai',
  '.......iabaanaabasvbi',
  '.......iabanaabanpsi',
  '.......iabaanaabbnii',
  '......inacbaainacbni',
  '.....ibbbabniiabbani',
  '.....inaabni.inaabbi',
  '.....inbcbi...iaabni',
  '.....inaani...inabbi',
  '.....incbbi....inabi',
  '......iaani......igi',
  '......inabi.......i',
  '.......igi',
  '........i'
])
const back=cel(6,[
  '.............nnnnnn',
  '..........nnnbccbbann',
  '.........nbcdddccbbbbn',
  '.........ncbcccbbcbbbn',
  '........ncbbbbabbccbbai',
  '.......inabbbabbbbbaabi',
  '......inltlabbnabbbabni',
  '......nletlbbbnabaabbai',
  '......nltgrbbbnabbabaai',
  '.......nrrrbcbnabccbabi',
  '........naabbanaabbaani',
  '........nabbbanabbaaabi',
  '........inaaaanabaaabni',
  '.......inaabaanaaabaani',
  '.......inabaniaaainaabni',
  '......inbcbniiaaiinacbbi',
  '......iaaaai..ippiinaabi',
  '.....icbbani.......nbcbi',
  '.....inaabni.......iaani',
  '.....inbcbi........inabi',
  '.....inaani.........nabi',
  '......icbbi..........igi',
  '......inabi...........i',
  '.......igi',
  '........i'
])
const blinkFront=expression(front,19,[
  '........iabntuuvvuutbai',
  '.......insnbuiivviivasi',
  '.......inbsbauvvvvuvabi'
])
const blinkQuarter=expression(quarter,19,[
  '.......inasnbatuuvvuti',
  '.......inabsnaviivviui',
  '.......iabpsbavuvvvvuini'
])
const blinkSide=expression(side,19,[
  '.......iabansbantuvui',
  '.......iabansuabviivi',
  '.......iabaamanavvuvr'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
