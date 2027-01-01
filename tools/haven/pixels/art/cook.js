// Hob • flour-dusted twists, cloud toque and a broad, square smile.
// Anchor (16,20). The hat and faces share a pixel grid across the eyelid cels.
const palette = {
  i:'#1b1125', a:'#2b1f36', b:'#44304a', c:'#654962',
  m:'#5f2336', r:'#86363c', s:'#bd5843', p:'#db7751', l:'#ffa969',
  x:'#250e22', w:'#ffead0',
  v:'#b88775', n:'#f4cc95', t:'#ffe9b8', f:'#fff9e0'
}
const empty='.'.repeat(32)
const pad=row=>row.padEnd(32,'.')
const cel=(crown,rows)=>[...crown,...rows,...Array(32-crown.length-rows.length).fill(empty)].map(pad)
const blink=(face,rows)=>[...face.slice(0,18),...rows.map(pad),...face.slice(18+rows.length)]
const hat=[
  empty,
  empty,
  '...............iiii',
  '............iiiffffii',
  '........iiifffffffttii',
  '.......iffffftffffftffii',
  '......ifffffftffffttfffti',
  '.....iffffffttfffftntftti',
  '.....ifttffntfffttnttttni',
  '......itttntnnttttnttnvi',
  '.......inttnnnttnntnnvi',
  '........ivnnvvvvvvnnvvi',
  '........inttttfffffttni',
  '........itfffffffffttni',
  '........ivnttttttttnnvi',
]
const angled=[
  empty,
  empty,
  '.............iiii',
  '..........iiiffffii',
  '......iiiffffffffttii',
  '.....iffffftffffftffiii',
  '....ifffffftffffttffftti',
  '....ifttffttfffftntfttti',
  '....itttfntfffttnttttni',
  '.....itttntnnttttnttnvi',
  '......inttnnnttnntnnvi',
  '.......ivnnvvvvvvnnvvi',
  '.......inttttfffffttni',
  '.......itfffffffffttni',
  '.......ivnttttttttnnvi',
]
const front=cel(hat,[
  '.......iacbbbaaaaabbcbai',
  '.......ibbaamrrrrrmababi',
  '.......iaaxxxspppsxxxaai',
  '.......iaspssrppprsspsai',
  '.......imassxxpppppxxsmi',
  '.......irpaspxpppppxpsri',
  '........imaspspplppssami',
  '.........iasppprrpppsai',
  '.........iaabbaaaabbaai',
  '..........iaawwwwwwaai',
  '...........iaabrrbaai',
  '............iaabbbai',
  '.............iaaaai',
  '..............iiii',
])
const quarter=cel(hat,[
  '.......iacbbbaaaaabbcbai',
  '......iaccaabaarrrrrraai',
  '......ibcbbaaxxssspxxrai',
  '......iaabaarsrsppppsssi',
  '.......iamsaasxxppppxxpi',
  '.......ibspasppxppppxppi',
  '.......iamsaspspppplpspi',
  '........iaabaspppsrppsi',
  '.........iaaaabbbaabbai',
  '..........iaaabbawwwwai',
  '...........iaaabaarrbai',
  '.............iaaabbbai',
  '...............iaaaai',
  '.................iii',
])
const side=cel(angled,[
  '.......iabbcbbaaaaarrai',
  '......iabccbbbabaarrrmi',
  '......icbbabbbbaaarxxxi',
  '......ibaabbbaaaaassrpi',
  '......iaabaamrsasppxxpi',
  '.......iabaaspraspppxpi',
  '.......iaaaamsaspppsplsi',
  '........iaiiaaaaappppri',
  '.........ii.iaaabbbaaai',
  '.............iaaaawwwi',
  '..............iaaaarri',
  '................iabbai',
  '.................iaaai',
  '...................ii',
])
const turn=cel(angled,[
  '.......iabbcbbaaaaaabbai',
  '......iabccbbbabacbbbaai',
  '......icbbabbbbaabbabbai',
  '......ibaabbbabaabaabbi',
  '......iaabaabaaabaabmsi',
  '.......iabaabaabaaiaspi',
  '.......iabaaabaaiaiamri',
  '........iaiiaaaiiaiaai',
  '.........ii.iii..i.iai',
  '...................iai',
  '....................ii',
])
const back=cel(angled,[
  '.......iabbcbbaaaaaabbai',
  '......iabccbbbabacbbbaai',
  '......icbbabbbbaabbabbai',
  '......ibaabbbabaabaabbi',
  '......iaabaabaaabaababi',
  '.......iabaabaabaaiaaai',
  '.......iabaaabaaiaiaai',
  '........iaiiaaaiiaiai',
  '.........ii.iii..i.i',
])
const blinkFront=blink(front,[
  '.......iaspssrppprsspsai',
  '.......imasspppppppppsmi',
  '.......irpasxxpppppxxsri',
  '........imaspppplpppsami',
])
const blinkQuarter=blink(quarter,[
  '......iaabaarsrsppppsssi',
  '.......iamsaaspppppppppi',
  '.......ibspaspxxppppxxpi',
  '.......iamsaspppppplpppi',
])
const blinkSide=blink(side,[
  '......ibaabbbaaaaassrpi',
  '......iaabaamrsaspppppi',
  '.......iabaasprasppxxpi',
  '.......iabaaamsaspppplsi',
])
export default {palette, frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
