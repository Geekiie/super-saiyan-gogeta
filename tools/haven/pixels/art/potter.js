// Perrin • Turquoise bead and a gilt pin in a clay-stained wrap.
const palette={
  i:'#201329',a:'#5c1736',b:'#942032',c:'#c73428',d:'#f64d27',e:'#ff9758',
  m:'#9a413e',r:'#da6c4c',s:'#fa9970',p:'#ffbb87',l:'#ffdbab',x:'#14223d',
  v:'#b56340',n:'#eea552',t:'#ffdc92',f:'#fff3bc',g:'#da7223',
  h:'#ffbe41',k:'#33626b',j:'#55b8bc',u:'#affadd'
}
const skin='l'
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

const front=cel(3,[
  '..........iiii.....i',
  '........iicddcii..ihi',
  '.......icdeeddcbihgi',
  '.......idcbccbhhgai',
  '.......icbbbhhgaaii',
  '........iaabaaccddcii',
  '.........icdeeeeddccbi',
  '........icddccccbbbabbi',
  '.......icccbaavvnnntttvi',
  '......ibaakjjntffftnnvbi',
  '......iavnkujftttvvbcdci',
  '......inttkjkvvbcdeedcbi',
  '......ivvghgbcdddddcbasi',
  '......ibcddcddccbbaaspai',
  '......icddccbbamssppmbai',
  '......ibccbaassplllpsrai',
  '......iabcapilllllilplai',
  '.......irbalilllllilllmi',
  '.......imbapxlllllxllmai',
  '.......ibaimslllllllpmi',
  '......iaai.imsllrrllmi',
  '......iii...imsllllmi',
  '.............impslmi',
  '..............immmi',
  '..............imsmi'
])
const quarter=cel(3,[
  '........iiii.....i',
  '......iicddcii..ihi',
  '.....icdeeddcbihgi',
  '.....idcbccbhhgai',
  '.....icbbbhhgaaiiii',
  '......iaabaaccdddccii',
  '........icddeeeeddccbi',
  '.......icdddccccbbbabbi',
  '......icccccbaavvnnnttvi',
  '.....ibbaavvkjjntffftnvi',
  '.....iavvnttkujfttnvbcci',
  '.....inttfftkjkvvbccdcbi',
  '.....ivttnvghgbcddeddcbai',
  '.....ivvvbccddcddccbbaasi',
  '.....ibcddcccdcbbaampprai',
  '.....iabccbbcbasspplllrai',
  '.....iabrssbcaslillllilli',
  '......iamrpbcaslillllilli',
  '......iaimbcaislxllllxlli',
  '.......i.aibaisllllllllmi',
  '..........ibaimsllllmlli',
  '.........icaimrslllllmi',
  '.........iaii.imslllmi',
  '........ii....imsmmmi',
  '..............imsmi'
])
const side=cel(3,[
  '.......iiii.....i',
  '.....iicddcii..ihi',
  '....icdeeddcbihgi',
  '....idcbccbhhgai',
  '....icbbbhhgaaiiii',
  '.....iaabaaccdddcci',
  '.......icddeeeeddccbi',
  '......icdddccccbbbabbi',
  '.....icccccbaavvnnnttvi',
  '....ibbaavvvnnttffkjjvi',
  '....iavvnttffftttnkujbi',
  '....inttffttnvvbcckjkci',
  '....ivttnvvbcddeedghgbai',
  '....ivvvbccddccbbbabccai',
  '....ibcddcccbbbaabssbbai',
  '....iabccbbcbbassspppsai',
  '....iabcddbrsaisplllili',
  '.....iabbarsraisllllili',
  '.....iabaarrmbailpllxlpi',
  '......iaaaarrcaisllllli',
  '.......iabbabcaislllmli',
  '........iaai.icaimpslli',
  '.........ii..ibaimpsli',
  '............iaaismmmi',
  '..............imsmi'
])
const turn=cel(3,[
  '.......iiii.....i',
  '.....iicddcii..ihi',
  '....icdeeddcbihgi',
  '....idcbccbhhgai',
  '....icbbbhhgaaiiii',
  '.....iaabaaccdddcci',
  '.......icddeeeeddccbi',
  '......icdddccccbbbabbi',
  '.....icccccbaavvnnnttvi',
  '.....ibaavvnnnttfffftvi',
  '.....iavvnttfffttnnvbci',
  '.....itfftttnnvvbccddci',
  '.....ittnnvvbbccdeddcbi',
  '.....ivbbcccddeeddccbcai',
  '.....ibcdddeedddcccbabai',
  '.....ibcdddcccbaarsacbai',
  '......ibcbbbcbbaarsprbai',
  '......ibbbabbbaaarrmrbai',
  '.......iaabbbbaaiiaarbcai',
  '.......iaaaaaaiimiaabbcai',
  '........iaiaiiimmmiiaabi',
  '.........i.i..immmi.iai',
  '..............imsmi.ii',
  '..............imsmi',
  '..............imsmi'
])
const back=cel(3,[
  '...............iiii',
  '..........ihi.icddcii',
  '..........ighibcdeeddi',
  '...........iighhbcddci',
  '.............iaaghhbbi',
  '............iicccbaai',
  '..........icdddeeccbi',
  '.........ibccdddeedci',
  '.......ivaabbbccdddcbi',
  '......ivftnnvvabbcccbi',
  '......inttfftnvvvbbavi',
  '......ivvnttffttntttfi',
  '......ibcvvnnttfftntvi',
  '......icddccbbvvnnnvvi',
  '......ibcddeedccbbbcci',
  '......ibcccdddeedddcbi',
  '......iabbccccddccccbi',
  '.......iabbcbbbccbaai',
  '........iabbbbbbaaabi',
  '.........iaabbbbaabi',
  '..........iaaabbaai',
  '...........iaiaaiai',
  '............i.iaaai',
  '..............imsmi',
  '..............imsmi'
])
const blinkFront=blink(front,12,18)
const blinkQuarter=blink(quarter,16,21)
const blinkSide=blink(side,19)
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
