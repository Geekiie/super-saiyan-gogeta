// Sella • starry indigo kerchief, a copper side fringe and twin drops of brass.
// Anchor (16,20). The hat and faces share a pixel grid across the eyelid cels.
const palette = {
  i:'#21182d',a:'#432037',b:'#71303a',c:'#9f493c',d:'#db7550',
  e:'#fda371',m:'#99424a',r:'#ed877b',s:'#f4af87',p:'#ffd0a5',
  l:'#ffe4c0',x:'#261329',y:'#792037',
  q:'#29204e',v:'#414384',n:'#5973af',t:'#85cee8',f:'#ffefad',g:'#e99032'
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
  empty,
  empty,
  '.............iiiiiii',
  '...........iintttnnvii',
  '.........iintttnnnnnvvi',
  '........inttnnnfnnnnnvvi',
  '.......intnnnnnnvvvvvvvvi',
  '.......infvvvvvvvvnnvvqqvi',
  '......invnnvvvfqqqaabbai',
  '......ivvvvnqqaabccddcbai',
]
const angled=[
  empty,
  empty,
  empty,
  empty,
  empty,
  empty,
  empty,
  '............iiiiiii',
  '.........iiinttnnnni',
  '........iintttnnnnnvi',
  '.......intttnnnfnnnnvi',
  '......intnnnnnnnnvvvvvi',
  '.....innnnfnvvvvvvvvvvvi',
  '.....invnnnnnvvnnvvqqqai',
  '.....ivvvvnfnvvqaabccbai',
]
const front=cel(hat,[
  '......iqqvqaabcdccbbbaabi',
  '.......iabbcedbbbaappabai',
  '.......ibcccbaamspppsmbai',
  '.......iacbaaspmspppsmsai',
  '.......ibassxxpppppxxsabi',
  '.......imsappxpppppxppami',
  '.......ipsappypppppyppasi',
  '........iamspppplpppsami',
  '........igimspppppppsigi',
  '........ifi.imsppmpsiifi',
  '.........i...imssppmi.i',
  '...............iii',
])
const quarter=cel(hat,[
  '......ivvqaaabcdddcbbabai',
  '.......iqabbcedcbbbassabi',
  '.......iabcccbbaaaspplbai',
  '.......ibccbbaamspppppsi',
  '.......imcbassxxppppxxpi',
  '.......ispbasppxppppxppi',
  '.......imrbasppyppppypsi',
  '........igiaaspppplppsi',
  '........ifiiassppppppmi',
  '.........i...imssppmpsi',
  '...............imsspsi',
  '.................iiii',
])
const side=cel(angled,[
  '.....iqqvqqqaabbcddccbai',
  '......iaabbbccdecccbbabi',
  '......iabcccbbccbaassbi',
  '.....iibcccbbbaasppppsi',
  '....iqibcbaababsppxxppi',
  '....ivibasmsabaspppxppi',
  '....iqiiapsmabaspppyplsi',
  '.....iiiaagiabaspppplsi',
  '......i..ifiiasppppppmi',
  '..........i...imspppmsi',
  '................imsspm',
  '..................iii',
])
const turn=cel(angled,[
  '.....iqqqaabcddddccbbai',
  '......iaacccddcbbbaaabi',
  '......ivqabbccaababcbai',
  '.....ivvnqaabaabcccbaai',
  '....ivnvqqibbbccbaasbai',
  '....ivnvqiabbbbaapsbai',
  '....ivvqqibabbbaarsbai',
  '.....iqqiaaabaaigimai',
  '......ii.iaaaaiifi.i',
  '..........iiiiiigi',
  '...............ii',
])
const back=cel(angled,[
  '......iqqqaaabbbbbaqqqai',
  '......iqvvnnnvvqqqbbcai',
  '......iabqvnnvvnvvqqabai',
  '.......iaabnvqqqnvniabi',
  '.......iaivnvvqaqvnviai',
  '.......iivnvqiaaiqvvqii',
  '.......ivvqiaaaaiqvvvqi',
  '......ivvqiiiaaaaaiqvvi',
  '......iqi..iiaiaaii.iqi',
  '......ii....ii.ii....ii',
])
const blinkFront=blink(front,[
  '.......iacbaaspmspppsmsai',
  '.......ibasspppppppppsabi',
  '.......imsapxxpppppxxpami',
  '.......ipsapppppppppppasi',
])
const blinkQuarter=blink(quarter,[
  '.......ibccbbaamspppppsi',
  '.......imcbasspppppppppi',
  '.......ispbaspxxppppxxpi',
  '.......imrbaspppppppppsi',
])
const blinkSide=blink(side,[
  '.....iibcccbbbaasppppsi',
  '....iqibcbaababsppppppi',
  '....ivibasmsabasppxxppi',
  '....iqiiapsmabasppppppsi',
])
export default {palette, frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
