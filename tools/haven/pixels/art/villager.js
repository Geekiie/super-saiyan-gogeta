// Mile • Walnut plaits tied in saffron. Primrose picked at the mill.
const palette={
  i:'#190e24',n:'#38182f',a:'#602137',b:'#973335',c:'#ce5038',
  d:'#fe9365',s:'#be5b43',f:'#e89465',p:'#913c46',
  m:'#77243e',r:'#b41e47',t:'#fa4052',l:'#ff9990',
  g:'#ffb434',e:'#fff298'
}
const skin='f'
// Chin and temples share the pivot of the full-body sprites. Close the
// eyes with a single two-pixel stroke at the bottom of each iris.
const row=s=>s.padEnd(32,'.')
const cel=(y,lines)=>[...Array(y).fill(''),...lines,...Array(32-y-lines.length).fill('')].map(row)
const blink=(base,near,far)=>{
  const copy=[...base]
  for(let y=19;y<=21;y++) {
    let s=base[y]
    for(const x of far?[near,far]:[near]){
      s=s.slice(0,x)+(y===21?'ii':skin+skin)+s.slice(x+2)
    }
    copy[y]=s
  }
  return copy
}

const front=cel(6,[
  '.............nnnnn',
  '..........nnnbcccannn',
  '.........nbcddccbbbbbn',
  '........ncbcbgggeeggbbn',
  '.......ncgggbbbbbbbaagn',
  '......inrgabccdbbbbaabgn',
  '.....inltlnbddcbbcbabani',
  '.....nletltbbbcbcdbbabai',
  '.....nltgrrbbcbccbabbabi',
  '......nrrrnabcbcbnaaaabi',
  '.......nnnabcbbanpaanabi',
  '.......nabbannsfffpnaabi',
  '.......nabpnpsffffffpsai',
  '.......inansifffffiffani',
  '......insnffifffffifffni',
  '......innpsfnfffffnffsni',
  '.....inabnpsfffffffffnai',
  '.....icbaanisfffmffsnabbi',
  '.....iaaaani.npsffsninabni',
  '....ibcbban...nsfsn.inaabi',
  '....inaabni...innni..ncbbi',
  '.....icbbni...ipspi..iaani',
  '.....inaai............nabi',
  '......nabi............igi',
  '......igi..............i',
  '.......i'
])
const quarter=cel(6,[
  '..............nnnnn',
  '...........nnnbcccannn',
  '..........nbcddccbbbbbn',
  '.........ncbcbcbgggeeegn',
  '........ncbbbgggbbbbaagni',
  '.......ncbbnrgbbccbbbaabi',
  '......ncbbnltlnbddcbbbabi',
  '......nbanletltbbbcbccbbi',
  '......nbanltgrrbbcbcaabbi',
  '......naaannrnabcbcbbaaai',
  '......nabaannabcbbanpaabi',
  '......naabbabbbannsfffpsi',
  '......inabababansssfffpni',
  '......inanssnaffiffffiffi',
  '......inabfsnaffiffffiffi',
  '......iabpssnaffnffffnffi',
  '.....inabcbannpsfffffffn',
  '.....inacbni..npsfffmffn',
  '.....inaaabi..ipnpsffsn',
  '....inabban...ipsnsfsnni',
  '....inacbbi...ipspnnnibi',
  '.....inaani...ipspi..inbi',
  '......icbni...........igi',
  '......inani............i',
  '.......igi',
  '........i'
])
const side=cel(6,[
  '.............nnnnn',
  '..........nnnbccbbann',
  '.........nbcdddccbbbbn',
  '........ncbbcccbbgggegn',
  '.......ncbbbbbgggbbaaagn',
  '......inabbbnrgabccbbban',
  '......ncbbagnltlnbddcbbni',
  '......nbanrletltbbbcbcbbi',
  '......nbanltgrrbbcbcaabi',
  '......naaannrnabcbcbbaai',
  '......nabaannabcbbanpnn',
  '......naabbabbbabbanfsn',
  '......inababbabaanaffsn',
  '......inabbanssanbffifn',
  '......inabaanfsnanffifn',
  '......iabaaansfnasffnfsn',
  '.....inacbbaannnpsffffn',
  '.....ibbbabni.ipnpsffmn',
  '.....inaabni..ipppnpsfn',
  '.....inbcbi...ipspnsfn',
  '.....inaani...ipspinn',
  '.....incbbi...ipspi',
  '......iaani',
  '......inabi',
  '.......igi',
  '........i'
])
const turn=cel(6,[
  '.............nnnnn',
  '..........nnnbccbbann',
  '.........nbcdddccbbbbn',
  '........ncbbcccbbbcbbbn',
  '.......ncbbbbbabbgggeeai',
  '......inabbbbabgggbbaagi',
  '......ncbbabbggnrgaababi',
  '......nbabbbbbnltlncbbni',
  '......nbaabbbrletltbbbai',
  '......nabbbbalgrrrbabaai',
  '......nabaabbanrrnbaaai',
  '......naabbabbbabbanpai',
  '......inababbabaanaffni',
  '......inabbaanaaanpssni',
  '......inabaanaabannpni',
  '......iabaaanaabbanii',
  '.....inacbbaainacbbni',
  '.....ibbbabniiabbbani',
  '.....inaabni..inaabbi',
  '.....inbcbi...ipaabani',
  '.....inaani...ipnabcbi',
  '.....incbbi...ipinaani',
  '......iaani......inbi',
  '......inabi.......igi',
  '.......igi',
  '........i'
])
const back=cel(6,[
  '.............nnnnnn',
  '..........nnnbccbbann',
  '.........nbcdddccbbbbn',
  '........ncbbcccbbbcbbbn',
  '.......ncbbbbbabbcccbbai',
  '......inabbbbabbbcbbaabi',
  '.....inltlnabbnababbabni',
  '.....nletltbbbnabaaabbai',
  '.....nltgrrbbbnabbbabaai',
  '......nrrrbbcbnabbccbabi',
  '.......naaabbanaabbbaani',
  '.......nababbanabbbaaabi',
  '.......inabaaanabbaaabni',
  '......inaabbaanaaaabaani',
  '......inabaaniaaaninaabni',
  '.....inbcbbni.iii.inacbbi',
  '.....iaaaani..ipppiinaabi',
  '.....icbbani..ipppi.nbcbi',
  '.....inaabni..ipppi.iaani',
  '.....inbcbi...ipspi.inabi',
  '.....inaani...ipspi..nabi',
  '......icbi....ipspi..igi',
  '......inbi............i',
  '......igi',
  '.......i'
])
const blinkFront=blink(front,12,18)
const blinkQuarter=blink(quarter,16,21)
const blinkSide=blink(side,19)
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
