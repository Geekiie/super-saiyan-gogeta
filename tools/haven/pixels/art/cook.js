// Hob • flour-dusted twists, cloud toque and a broad, square smile.
// Eye line (16,20). Warm corner, dark lash and one colored iris pixel.
const palette = {
  i:'#1b1125',a:'#2b1f36',b:'#44304a',c:'#654962',m:'#5f2336',
  r:'#86363c',s:'#bd5843',p:'#db7751',l:'#ffa969',w:'#ffead0',
  v:'#b88775',n:'#f4cc95',t:'#ffe9b8',f:'#fff9e0',J:'#26bba6',
  W:'#fff1d0'
}
const row=s=>s.padEnd(32,'.')
const cel=(hat,lines)=>Array.from({length:32},(_,i)=>row(hat[i]??lines[i-hat.length]??''))
const blink=(face,lids)=>[...face.slice(0,19),...lids.map(row),...face.slice(22)]
const crown=[...Array(2).fill(''),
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
  '........iabbbaaaabbcbai',
]
const front=cel(crown,[
  '........ibaamrrrrmababi',
  '........iabbbsppsbbbaai',
  '........iapssrpprsspsai',
  '........imssiippppiismi',
  '........irasWippppiWsri',
  '.........iaslJplppJlai',
  '..........iasppprppsai',
  '..........iaaabbabbaai',
  '..........iaawwwwwaai',
  '...........iaabrrbai',
  '............iaabbai',
  '.............iaaai',
  '..............iii',
])
const quarter=cel(crown,[
  '.......iacaabarrrrrraai',
  '.......ibcbaabssspbbrai',
  '.......iaaaarssppppsssi',
  '........iasaaiippppiisi',
  '........ibpasWippppiWpi',
  '........iasaslJppplJlpi',
  '.........iabasppsrppsi',
  '..........iaaabbaabbai',
  '...........iaaabwwwai',
  '............iaabrrbai',
  '..............iabbbai',
  '...............iaaai',
  '................iii',
])
const turned=[...Array(2).fill(''),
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
const side=cel(turned,[
  '........iabcbbaaaarrai',
  '.......iabcbbbbaarrrmi',
  '.......icbabbbaaarbbbi',
  '.......ibabbbaaaassrpi',
  '.......iaaaamrasppiipi',
  '........iaaaspasppWipi',
  '........iaaamssppplJlsi',
  '.........iiiiaaaappppri',
  '..........i..iaabbbaai',
  '..............iaawwwai',
  '...............iaarrri',
  '................iabbi',
  '.................iai',
  '..................i',
])
const turn=cel(turned,[
  '........iabcbbaaaaabbai',
  '.......iabcbbbbacbbbaai',
  '.......icbabbbaabbabbai',
  '.......ibabbbaaabaabbi',
  '.......iaaaabaabaabmsi',
  '........iaaababaaiaspi',
  '........iaaaabaiaiamri',
  '.........iiiaaiiaiaai',
  '..........i.ii..i.iai',
  '...................iai',
  '....................ii',
])
const back=cel(turned,[
  '........iabcbbaaaaabbai',
  '.......iabcbbbbacbbbaai',
  '.......icbabbbaabbabbai',
  '.......ibabbbaaabaabbi',
  '.......iaaaabaabaababi',
  '........iaaababaaiaaai',
  '........iaaaabaiaiaai',
  '.........iiiaaiiaiai',
  '..........i.ii..i.i',
])
const blinkFront=blink(front,[
  '........imssppppppppsmi',
  '........irasiippppiisri',
  '.........iaslpplpplpai',
])
const blinkQuarter=blink(quarter,[
  '........iasaappppppppsi',
  '........ibpasiippppiipi',
  '........iasaslppppllppi',
])
const blinkSide=blink(side,[
  '.......iaaaamraspppppi',
  '........iaaaspasppiipi',
  '........iaaamssppplplsi',
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
