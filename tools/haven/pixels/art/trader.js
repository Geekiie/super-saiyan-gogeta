// Bram • malachite wrap, gold ear cuffs and a pointed beard.
// Anchor (16,20). The hat and faces share a pixel grid across the eyelid cels.
const palette = {
  i:'#191426',a:'#2b203a',b:'#44304a',c:'#735269',m:'#753342',
  r:'#b4564c',s:'#d57a56',p:'#f0a26c',l:'#ffc780',x:'#1c1324',
  y:'#144054',q:'#14364c',v:'#145568',
  n:'#198982',t:'#61d7a4',f:'#c0ffd6',g:'#dc8234',h:'#ffd366',
  k:'#fb3866',j:'#862140'
}
const empty='.'.repeat(32)
const pad=row=>row.padEnd(32,'.')
const cel=(crown,rows)=>[...crown,...rows,...Array(32-crown.length-rows.length).fill(empty)].map(pad)
const blink=(face,rows)=>[...face.slice(0,18),...rows.map(pad),...face.slice(18+rows.length)]
const hat=[
  empty,
  empty,
  empty,
  empty,
  empty,
  '.............iiiiii',
  '...........iittfftnnii',
  '.........iittffttnnnnni',
  '........itffttnnvvnnttni',
  '.......ittnnnnnvggvnnttni',
  '.......innnnvnvghhgvnnnvi',
  '......ivnnntttngkjgnvvvni',
  '......intttttnvghhgvnttni',
  '......itfttnnnnvggvntffni',
  '......innnnvvvqggggqnnnvi',
  '......ivvvqgggaaaagggqvvi',
]
const angled=[
  empty,
  empty,
  empty,
  empty,
  empty,
  '............iiiiii',
  '..........iiftttnnii',
  '........iittffttnnnnii',
  '.......itfftnnnnnnnntni',
  '......itttnnnnvvnnnvvggi',
  '......innnvnnnttttnvghhi',
  '.....invnnttfftttnnghkgi',
  '.....ivnnttttnnnnvvvghhi',
  '.....intttnnnvnvqqqqggvi',
  '.....innnvvvvqqqgghhggvi',
  '......ivvqgggggaaaarrri',
]
const front=cel(hat,[
  '.......iqghaamrrrrmaahgqi',
  '.......ibaxxrsppppsrxxabi',
  '.......iaasssppppppsssaai',
  '.......imassxxpppppxxsami',
  '.......irpaspxpppppxpsapi',
  '........iaaspypllppypsai',
  '........ighaspprrppsahgi',
  '........igiabappppabaigi',
  '.........i.iaaspmmpsaii',
  '............iaspppsai',
  '.............iabbbaai',
  '..............iaaaai',
  '...............iiii',
  empty,
])
const quarter=cel(hat,[
  '......iqghabbaarrrrrraai',
  '......iacbbaaxxrppsprxxi',
  '.......iabbasssppppssspi',
  '.......iamaabsxxppppxxsi',
  '.......ispaasppxppppxppi',
  '.......imraasppyppplyppi',
  '........ighiaspppprpppsi',
  '........igiiaasppppppai',
  '.........i..iaasppmpsai',
  '.............iaasspsai',
  '..............iaabbai',
  '...............iaaai',
  '................iii',
  empty,
])
const side=cel(angled,[
  '.......iabccbbbaarrrrri',
  '......iabcbbccbaaaxxxri',
  '......ibbbbaabbaarssppi',
  '......ibaabmrpaasppxxpi',
  '.......iaaaspsaaspppxpi',
  '.......iaaaamsaaspppypli',
  '........iaaihgiasppppsi',
  '.........iiigiiaaspppsi',
  '............i..iaaspmmi',
  '................iaaspsi',
  '.................iabbai',
  '..................iaai',
  '...................ii',
  empty,
])
const turn=cel(angled,[
  '......iabcccbbbbaacbbbi',
  '......iabbcccbbbacaabbi',
  '......ibbbbaabbbbababai',
  '......iabaababaaabaarpi',
  '.......iaaaabaaabaapsri',
  '.......iaaaaabaaabaamri',
  '........iaaiabaaabighai',
  '.........ii.iaiaiiigiai',
  '............ii.i..iiiai',
  '....................ii',
])
const back=cel(angled,[
  '......iabcccbbbbaacbbbi',
  '......iabbcccbbbacaabbi',
  '......ibbbbaabbbbababai',
  '......iabaababaaabaaabi',
  '.......iaaaabaaabaaabai',
  '.......iaaaaabaaabaaai',
  '........iaaiabaaabaai',
  '.........ii.iaiaiiiai',
  '............ii.i...i',
])
const blinkFront=blink(front,[
  '.......iaasssppppppsssaai',
  '.......imasspppppppppsami',
  '.......irpasxxpppppxxsapi',
  '........iaaspppllppppsai',
])
const blinkQuarter=blink(quarter,[
  '.......iabbasssppppssspi',
  '.......iamaabsppppppppsi',
  '.......ispaaspxxppppxxpi',
  '.......imraaspppppplpppi',
])
const blinkSide=blink(side,[
  '......ibbbbaabbaarssppi',
  '......ibaabmrpaaspppppi',
  '.......iaaaspsaasppxxpi',
  '.......iaaaamsaaspppppli',
])
export default {palette, frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
