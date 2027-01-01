// Orro • Corn-yellow forelock and a pair of sea-glass goggles.
const palette={
  i:'#180f23',n:'#542133',a:'#a63d27',b:'#e86e24',c:'#ffae33',
  d:'#ffdb5c',e:'#fff7aa',p:'#c9634c',s:'#f4a977',f:'#ffd3ac',
  m:'#a04847',g:'#19284a',t:'#117599',l:'#66e6de',w:'#fffcfa'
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
  '.............n......n',
  '........n..nndnn..ncn',
  '.........nndeeeddndcn',
  '.......nncddeedcccbcnnn',
  '........ncdccbbbbbcccn',
  '......innnnnnnnbnnnnnni',
  '......ininddddninddddni',
  '......iaindwlgnindwlgni',
  '.....nnccngttgnincgttni',
  '......ncdnbccbnbbnbccni',
  '.....nccddcbbcdcbccbban',
  '.....innbcbbcbbcnppnbbni',
  '......nbcaancbpnsffpnan',
  '......inanfsifffffiffsn',
  '.......nsnffifffffifffn',
  '.......npsffnfffffnffsn',
  '........inpffffffffffn',
  '..........npsffmfffsn',
  '...........npffffffn',
  '............npsffsn',
  '..............innni',
  '..............ipspi'
])
const quarter=cel(6,[
  '..............n......n',
  '.........n..nndnn..ncn',
  '..........nndeeeddndcn',
  '........nncddeedcccbcnnn',
  '.........ncdccbbbbbcccn',
  '........nnninnnnnnbnnnni',
  '.......ncaniiddddnnidddni',
  '......inaaaindwlgnindwgni',
  '.....nnccbbbngttgnincgtni',
  '......ncddcnbbccbnbnbccni',
  '.....nccddcdccbbcbcccbban',
  '.....innbccddbbcbbcnpnbbn',
  '......nbcaccanacbpnsffpan',
  '......inanfsnansiffffiffn',
  '......iabspsnaffiffffiffn',
  '.......nappsnsffnffffnfsn',
  '......ininnannpffffffffn',
  '..........in..npsfffmffn',
  '..............ipnpsffsn',
  '..............ipsnpssn',
  '..............ipspnnn',
  '..............ipspi'
])
const side=cel(6,[
  '.............n......n',
  '........n..nndnn..ncn',
  '.........nndeeeddndcn',
  '.......nncddeedcccbcnnn',
  '........ncdccbbbbbcccn',
  '.......ncbbbbbbbinnnnni',
  '......ncbiiiiiiiinddddni',
  '.......iaaaabbbbindwlgni',
  '.....ninncccbbbnnngttgni',
  '......ncddcbbcccbnbccbn',
  '.....nccddcdccddccbcbban',
  '.....innbccddbbcbbcbanan',
  '......nbcaccanacbbcnppn',
  '.....inabbanfsnacbsfifn',
  '......nabaanpsnancffifn',
  '.....inabbanpsansfffnfsn',
  '......inanaiinnpsfffffsn',
  '......ini.in..inpsfffmn',
  '..............ipnpsffn',
  '..............ipspnpsn',
  '..............ipspnnn',
  '..............ipspi'
])
const turn=cel(6,[
  '.............n......n',
  '........n..nndnn..ncn',
  '.........nndeeeddndcn',
  '.......nncddeedcccbcnnn',
  '........ncdccbbbbbcccn',
  '.......ncbbbbbbbccbbnni',
  '......ncbiiiiiiiiiiindni',
  '.......iaaaabbbbnncindli',
  '.....ninncccbbbnccnnicgi',
  '......ncddcbbcccbnbccbn',
  '.....nccddcdccddccbcbban',
  '.....innbccddbbcbbcbanan',
  '......nbcaccanacbbnpsnn',
  '.....inabbanabcbbanfsnn',
  '......nabaanacbbanapsn',
  '.....inabbanacbananpsn',
  '......inanaiinaininnn',
  '......ini.in.iiaaai',
  '..............ipppi',
  '..............ipspi',
  '..............ipspi',
  '..............ipspi'
])
const back=cel(6,[
  '...........n......n',
  '...........ncn..nndnn..n',
  '...........ncdnddeeeddn',
  '.........nncbbcceedddcnn',
  '..........nccbbbbbcccdn',
  '........ncbbbbbbbbbbccbn',
  '.......nbiininnnnniiiinbn',
  '.......naabbbnddnbbbbban',
  '......ninnnnnbddnnnnnnnni',
  '.......ncddcbbcccbccddbn',
  '......nccddcdcbbccdcddcbn',
  '......innbccbbccbbcccbnni',
  '.......nbcabcbbcabccbabn',
  '......inabbanabbcbanabbni',
  '.......nabaanacbbanabban',
  '......inabbanacbananabani',
  '.......inanaiinaininnnan',
  '.......ini.in.iaaai..ini',
  '..............ipppi',
  '..............ipspi',
  '..............ipspi',
  '..............ipspi'
])
const blinkFront=blink(front,12,18)
const blinkQuarter=blink(quarter,16,21)
const blinkSide=blink(side,19)
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
