// Orro • Corn-yellow forelock and a pair of sea-glass goggles.
// Eye line (16,20). Warm corner, dark lash and one colored iris pixel.
const palette = {
  i:'#180f23',n:'#542133',a:'#a63d27',b:'#e86e24',c:'#ffae33',
  d:'#ffdb5c',e:'#fff7aa',p:'#c9634c',s:'#f4a977',f:'#ffd3ac',
  m:'#a04847',g:'#19284a',t:'#117599',l:'#66e6de',w:'#fffcfa',
  J:'#128caa',W:'#fff1d0'
}
const row=s=>s.padEnd(32,'.')
const cel=(hat,lines)=>Array.from({length:32},(_,i)=>row(hat[i]??lines[i-hat.length]??''))
const blink=(face,lids)=>[...face.slice(0,19),...lids.map(row),...face.slice(22)]
const crown=Array(6).fill('')
const front=cel(crown,[
  '.............n......n',
  '........n..nndnn..ncn',
  '.........nndeeeddndcn',
  '.......nncddeedcccbcnnn',
  '........ncdccbbbbbcccn',
  '.......innnnnnnbnnnnnni',
  '.......iniddddninddddni',
  '.......iaidwlgnindwlgni',
  '......nnccgttgnincgttni',
  '.......ncdbccbnbbnbccni',
  '......nccdcbbcdcbccbban',
  '......innbbbcbbcnppnbni',
  '.......nbcanabpnsffanan',
  '.......inafsiiffffiifsn',
  '........nsffWiffffiWffn',
  '........npffsJffffJsfsi',
  '.........inpfffffffffn',
  '..........npsffmfffsn',
  '...........npffffffn',
  '............npsffsn',
  '..............innni',
])
const quarter=cel(crown,[
  '..............n......n',
  '.........n..nndnn..ncn',
  '..........nndeeeddndcn',
  '........nncddeedcccbcnnn',
  '.........ncdccbbbbbcccn',
  '.........nninnnnnbnnnni',
  '........ncniidddnnidddni',
  '.......inaaindwlnindwgni',
  '......nnccbbngttnincgtni',
  '.......ncdcnbbccnbnbccni',
  '......nccdcdccbbbcccbban',
  '......innbcddbbcbcnpnbn',
  '.......nbcccaaacpnsfaan',
  '.......inafsniiffffiifn',
  '.......iabpsnWiffffiWfn',
  '........napsnsJffffJssn',
  '.......ininannpffffffn',
  '..........in..npsffmfn',
  '...............npsffn',
  '................npsn',
  '.................nn',
])
const turned=Array(6).fill('')
const side=cel(turned,[
  '.............n......n',
  '........n..nndnn..ncn',
  '.........nndeeeddndcn',
  '.......nncddeedcccbcnnn',
  '........ncdccbbbbbcccn',
  '........ncbbbbbbinnnnni',
  '.......ncbiiiiiiinddddni',
  '........iaaabbbbindwlgni',
  '......ninnccbbbnnngttgni',
  '.......ncdcbbcccbnbccbn',
  '......nccdcdccddccbcbban',
  '......innbcddbbcbbcbanan',
  '.......nbcccanacbbanppn',
  '......inabanfsnacbiiffn',
  '.......nabanpsnancWiffn',
  '......inabanpsansfsJffsm',
  '.......inaaiinnpsffffsn',
  '.......iniin...npsffmn',
  '................npsfn',
  '.................npsn',
  '..................nn',
])
const turn=cel(turned,[
  '.............n......n',
  '........n..nndnn..ncn',
  '.........nndeeeddndcn',
  '.......nncddeedcccbcnnn',
  '........ncdccbbbbbcccn',
  '........ncbbbbbbccbbnni',
  '.......ncbiiiiiiiiiindni',
  '........iaaabbbbnncindli',
  '......ninnccbbbnccnnicgi',
  '.......ncdcbbcccbnbccbn',
  '......nccdcdccddccbcbban',
  '......innbcddbbcbbcbanan',
  '.......nbcccanacbbnpsnn',
  '......inabanabcbbanfsnn',
  '.......nabanacbbanapsn',
  '......inabanacbananpsn',
  '.......inaaiinaininnn',
  '.......iniin.iiaaai',
])
const back=cel(turned,[
  '...........n......n',
  '...........ncn..nndnn..n',
  '...........ncdnddeeeddn',
  '.........nncbbcceedddcnn',
  '..........nccbbbbbcccdn',
  '.........nbbbbbbbbbbccbn',
  '........nbininnnnniiiinbn',
  '........nabbbnddnbbbbban',
  '.......ninnnnbddnnnnnnnni',
  '........ncdcbbcccbccddbn',
  '.......nccdcdcbbccdcddcbn',
  '.......innccbbccbbcccbnni',
  '........nbabcbbcabccbabn',
  '.......inabanabbcbanabbni',
  '........naaanacbbanabban',
  '.......inabanacbananabani',
  '........innaiinaininnnan',
  '........in.in.iaaai..ini',
])
const blinkFront=blink(front,[
  '.......inafsssffffssfsn',
  '........nsffiiffffiiffn',
  '........npffsfffffsffsi',
])
const blinkQuarter=blink(quarter,[
  '.......inafsnssffffssfn',
  '.......iabpsniiffffiifn',
  '........napsnsfffffsfsn',
])
const blinkSide=blink(side,[
  '......inabanfsnacbssffn',
  '.......nabanpsnanciiffn',
  '......inabanpsansfsfffsm',
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
