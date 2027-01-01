// Eda • copper pin, silver plait and the colors of the kiln in her kerchief.
// Eye line (16,20). Warm corner, dark lash and one colored iris pixel.
const palette = {
  i:'#1c142a',n:'#4b2337',a:'#57415c',b:'#886e86',c:'#b99da6',
  d:'#e3c8bb',e:'#fff1cc',r:'#a4112c',t:'#e63224',l:'#ff7f27',
  g:'#ffcd4d',v:'#b45322',s:'#e18a69',p:'#ad514d',f:'#ffbc87',
  h:'#ffdca2',m:'#8b3843',J:'#386cbb',W:'#fff1d0'
}
const row=s=>s.padEnd(32,'.')
const cel=(hat,lines)=>Array.from({length:32},(_,i)=>row(hat[i]??lines[i-hat.length]??''))
const blink=(face,lids)=>[...face.slice(0,19),...lids.map(row),...face.slice(22)]
const crown=[...Array(6).fill(''),
  '.............nnnnn',
  '...........nnttlttnn',
  '.........nnllgglttttn',
  '.....nn.nllgltttrttlltn',
  '....nltnngltrrttlgglttn',
  '....nltvgttttllgllttrtn',
  '.....nrvevtlgllttrrrrni',
  '....nrlvgvltrrrrnnaabai',
  '....ntlvgnrrnnbcedccaabi',
  '....nrtngnnbccddbanaacbi',
]
const front=cel(crown,[
  '....nrtniabccbcbaassacbi',
  '.......iabcbaapssfffpsi',
  '.......iacbabssffffbsai',
  '.......ibaasiiffffiisai',
  '........iaffWiffffiWfai',
  '........iafshJffffJhsai',
  '.........igsffffffffgi',
  '.......icbaasfffmffsi',
  '.......iabcinsffffsn',
  '......iabdai..nsfsn',
  '......icbbai...iii',
  '......iabcai',
  '.....iabcbi',
  '.....ibdbai',
  '......iaai',
  '......iai',
])
const quarter=cel(crown,[
  '....nrtniabcdccbaassacbi',
  '.......iabccbbaassfpsai',
  '.......iaacbabpsfffsbai',
  '.......ibaabaiifsffiifi',
  '........inasaWiffffiWfi',
  '........iafpahJffffJhsi',
  '.........igaasffffffsi',
  '.......icbaaisffffmfsi',
  '.......iabci.npsfffsi',
  '......iabdai...nsfsi',
  '......icbbai....iii',
  '......iabcai',
  '.....iabcbi',
  '.....ibdbai',
  '......iaai',
  '......iai',
])
const turned=[...Array(6).fill(''),
  '............nnnnn',
  '.........nnntllttnn',
  '........ntllgltttttn',
  '.......nlgglttrrttlltn',
  '......ntllttrttllggltn',
  '......nltrrttlggllttrn',
  '.....nnttlggltttrrrrni',
  '....ntlttrgvtrrnnbccbi',
  '....nrttrvgvnabcdedcbi',
  '.....nrtvnnabdeedcbaabi',
]
const side=cel(turned,[
  '....nrttgabcccbbaanpabi',
  '....nrtnacccbaapssssbi',
  '.......iabbbbasfffbfsi',
  '.......ibaafsasffsiifi',
  '.......iaaafsbafffWifi',
  '.......iabiniabfffhJhsm',
  '........ibigiasffffffi',
  '.......iabci.iapsffmsi',
  '......iabdai...npsfsi',
  '......icbbai.....nfsi',
  '......iabcai......ii',
  '.....iabcbi',
  '.....ibdbai',
  '......iaai',
  '......iai',
])
const turn=cel(turned,[
  '....nrttgabcccbbaanpabi',
  '....nrtnacccbaabccdcbi',
  '....nn.iabbbbaccbbbabi',
  '.......ibaabbcbabapfbi',
  '.......iaaabcaabaiafsi',
  '.......iabinaaiaiaipni',
  '........ibigiaiiaigi',
  '.......iabci..i.i.ii',
  '......iabdai',
  '......icbbai',
  '......iabcai',
  '.....iabcbi',
  '.....ibdbai',
  '......iaai',
  '......iai',
])
const back=cel(turned,[
  '....nrttgabcccbbaanbabi',
  '....nrtnacccbaabccdcbi',
  '....nn.iabbbbaccbbbabi',
  '.......ibaabbcbabacbbi',
  '.......iaaabcaabaiaabi',
  '.......iabinaaiaiaiai',
  '........ibigiaiiaiii',
  '.......iabci..i.i.i',
  '......iabdai',
  '......icbbai',
  '......iabcai',
  '.....iabcbi',
  '.....ibdbai',
  '......iaai',
  '......iai',
])
const blinkFront=blink(front,[
  '.......ibaasssffffsssai',
  '........iaffiiffffiifai',
  '........iafshfffffhfsai',
])
const blinkQuarter=blink(quarter,[
  '.......ibaabassfsffssfi',
  '........inasaiiffffiifi',
  '........iafpahfffffhfsi',
])
const blinkSide=blink(side,[
  '.......ibaafsasffsssfi',
  '.......iaaafsbafffiifi',
  '.......iabiniabfffhfhsm',
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
