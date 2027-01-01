// Sella • starry indigo kerchief, a copper side fringe and twin drops of brass.
// Eye line (16,20). Warm corner, dark lash and one colored iris pixel.
const palette = {
  i:'#21182d',a:'#432037',b:'#71303a',c:'#9f493c',d:'#db7550',
  e:'#fda371',m:'#99424a',r:'#ed877b',s:'#f4af87',p:'#ffd0a5',
  l:'#ffe4c0',q:'#29204e',v:'#414384',n:'#5973af',t:'#85cee8',
  f:'#ffefad',g:'#e99032',J:'#c12e57',W:'#fff1d0'
}
const row=s=>s.padEnd(32,'.')
const cel=(hat,lines)=>Array.from({length:32},(_,i)=>row(hat[i]??lines[i-hat.length]??''))
const blink=(face,lids)=>[...face.slice(0,19),...lids.map(row),...face.slice(22)]
const crown=[...Array(7).fill(''),
  '.............iiiiii',
  '...........iintttnvii',
  '..........intttnnnnvvi',
  '.........intnnnfnnnnvvi',
  '........intnnnnnvvvvvvvi',
  '........infvvvvvvnnvvqqvi',
  '.......invnvvvfqqaabbai',
  '.......ivvvnqqaabcddcbai',
]
const front=cel(crown,[
  '.......iqqvaabcdcbbbaabi',
  '........iabcedbbbappabai',
  '........ibccbaamsppsbai',
  '........iacaaspmsppasai',
  '........ibasiippppiisai',
  '........imspWippppiWpmi',
  '........ipsplJppppJlpai',
  '.........iaspppplppsai',
  '........igimspppppsigi',
  '........ifi.imsrpsiifi',
  '.........i...imspmi.i',
  '..............iii',
])
const quarter=cel(crown,[
  '.......ivvqaabcddcbbabai',
  '........iqabcedcbbassabi',
  '........iabccbbaaspplai',
  '........ibcbbaamspppasi',
  '........imcasiippppiipi',
  '........ispasWippppiWpi',
  '........imraslJppppJlsi',
  '.........igaasppplppsi',
  '........ifiiasspppprmi',
  '.........i...imssppsi',
  '...............imspi',
  '................iii',
])
const turned=[...Array(7).fill(''),
  '............iiiiiii',
  '..........iinttnnnni',
  '.........intttnnnnnvi',
  '........inttnnnfnnnnvi',
  '.......intnnnnnnnvvvvvi',
  '......innnfnvvvvvvvvvvvi',
  '......invnnnnvvnnvvqqqai',
  '......ivvvnfnvvqaabccbai',
]
const side=cel(turned,[
  '......iqqvqqaabbcddccbai',
  '.......iaabbccdecccbbabi',
  '.......iabccbbccbaassbi',
  '......iibccbbbaaspappsi',
  '.....iqibcaababsppiippi',
  '.....ivibamsabasppWippi',
  '.....iqiiasmabaspplJplsm',
  '......iiiagiabaspppplsi',
  '......i..ifiiasppppsmi',
  '..........i...imsppmi',
  '................imspm',
  '.................iii',
])
const turn=cel(turned,[
  '......iqqqabcddddccbbai',
  '.......iaaccddcbbbaaabi',
  '.......ivqbbccaababcbai',
  '......ivvnaabaabcccbaai',
  '.....ivnvqibbbccbaasbai',
  '.....ivnvqabbbbaapsbai',
  '.....ivvqqbabbbaarsbai',
  '......iqqiaabaaigimai',
  '......ii.iaaaaiifi.i',
  '..........iiiiiigi',
  '...............ii',
])
const back=cel(turned,[
  '.......iqqaaabbbbbaqqqai',
  '.......iqvnnnvvqqqbbcai',
  '.......iabvnnvvnvvqqabai',
  '........iabnvqqqnvniabi',
  '........iavnvvqaqvnviai',
  '........iinvqiaaiqvvqii',
  '........ivqiaaaaiqvvvqi',
  '.......ivviiiaaaaaiqvvi',
  '......iqi..iiaiaaii.iqi',
  '......ii....ii.ii....ii',
])
const blinkFront=blink(front,[
  '........ibasppppppppsai',
  '........imspiippppiipmi',
  '........ipsplppppplppai',
])
const blinkQuarter=blink(quarter,[
  '........imcaspppppppppi',
  '........ispasiippppiipi',
  '........imraslppppplpsi',
])
const blinkSide=blink(side,[
  '.....iqibcaababsppppppi',
  '.....ivibamsabasppiippi',
  '.....iqiiasmabaspplpplsm',
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
