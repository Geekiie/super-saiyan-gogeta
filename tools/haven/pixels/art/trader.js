// Bram • malachite wrap, gold ear cuffs and a pointed beard.
// Eye line (16,20). Warm corner, dark lash and one colored iris pixel.
const palette = {
  i:'#191426',a:'#2b203a',b:'#44304a',c:'#735269',m:'#753342',
  r:'#b4564c',s:'#d57a56',p:'#f0a26c',l:'#ffc780',x:'#1c1324',
  q:'#14364c',v:'#145568',n:'#198982',t:'#61d7a4',f:'#c0ffd6',
  g:'#dc8234',h:'#ffd366',k:'#fb3866',J:'#13679e',W:'#fff1d0'
}
const row=s=>s.padEnd(32,'.')
const cel=(hat,lines)=>Array.from({length:32},(_,i)=>row(hat[i]??lines[i-hat.length]??''))
const blink=(face,lids)=>[...face.slice(0,19),...lids.map(row),...face.slice(22)]
const crown=[...Array(5).fill(''),
  '.............iiiiii',
  '...........iittfftnnii',
  '.........iittffttnnnnni',
  '........itffttnnvvnnttni',
  '.......ittnnnnnvggvnnttni',
  '........innnvnvghgvnnnvi',
  '.......ivnntttngkgnvvvni',
  '.......inttttnvghgvnttni',
  '.......itftnnnnvgvntffni',
  '.......innnvvvqgggqnnnvi',
  '.......ivvvgggaaagggqvvi',
]
const front=cel(crown,[
  '........iqgaamrrrmaahgqi',
  '........ibaxxrsppsrxxai',
  '........iaasspppppssaai',
  '........imasiippppiismi',
  '........irpsWippppiWspi',
  '.........iaslJpllpJlai',
  '.........igaspprrpsahi',
  '........igiabappppabigi',
  '.........i.iaaspmmpsai',
  '............iaspppsai',
  '.............iabbaai',
  '..............iaaai',
  '...............iiii',
])
const quarter=cel(crown,[
  '.......iqghbbaarrrrraai',
  '.......iacbaaxxrpsprxxi',
  '........iabassspppssspi',
  '........iamabiippppiisi',
  '........ispasWippppiWpi',
  '........imraslJppplJlpi',
  '.........igiasppprppsi',
  '........igiiaaspppppai',
  '.........i..iaasppmpsi',
  '.............iaasspsi',
  '..............iaabai',
  '...............iaai',
  '................iii',
])
const turned=[...Array(5).fill(''),
  '............iiiiii',
  '..........iiftttnnii',
  '........iittffttnnnnii',
  '.......itfftnnnnnnnntni',
  '......itttnnnnvvnnnvvggi',
  '.......innnnnntttnvghhi',
  '......invnntfftttnghkgi',
  '......ivnntttnnnnvvghhi',
  '......intttnnvnvqqqggvi',
  '......innnvvvqqqghhggvi',
  '.......ivvqggggaaarrri',
]
const side=cel(turned,[
  '........iabcbbbaarrrri',
  '.......iabcbccbaaxxxri',
  '.......ibbbaabbaassppi',
  '.......ibaamrpaaspiippi',
  '........iaaspsaaspWippi',
  '........iaaamsaasplJplm',
  '.........iaihgiaspppsi',
  '.........iiigiiaasppsi',
  '............i..iaaspmi',
  '................iaaspi',
  '.................iabi',
  '..................ii',
  '...................ii',
])
const turn=cel(turned,[
  '.......iabccbbbbacbbbi',
  '.......iabbccbbbaaabbi',
  '.......ibbbaabbbbbabai',
  '.......iabababaaaaarpi',
  '........iaaabaaabapsri',
  '........iaaaabaaaaamri',
  '.........iaiabaaaighai',
  '.........ii.iaiaiiigiai',
  '............ii.i..iiiai',
  '....................ii',
])
const back=cel(turned,[
  '.......iabccbbbbacbbbi',
  '.......iabbccbbbaaabbi',
  '.......ibbbaabbbbbabai',
  '.......iabababaaaaaabi',
  '........iaaabaaabaabai',
  '........iaaaabaaaaaai',
  '.........iaiabaaaaai',
  '.........ii.iaiaiiiai',
  '............ii.i...i',
])
const blinkFront=blink(front,[
  '........imasppppppppsmi',
  '........irpsiippppiispi',
  '.........iaslppllplpai',
])
const blinkQuarter=blink(quarter,[
  '........iamabppppppppsi',
  '........ispasiippppiipi',
  '........imraslppppllppi',
])
const blinkSide=blink(side,[
  '.......ibaamrpaaspppppi',
  '........iaaspsaaspiippi',
  '........iaaamsaasplpplm',
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
