// Bram. A ruby pin above the fold, malachite brocade, a gold ear cuff and a pointed beard.
// The gaze stays at y=20 through every turn. All five cels share the keeper eye line.
const palette = {
  i:'#191426',a:'#2b1d30',b:'#493040',c:'#754952',
  r:'#632438',s:'#90403d',t:'#b85d42',u:'#dc8156',v:'#f8a967',
  k:'#2f3154',j:'#238bbc',h:'#ffeac5',
  q:'#103344',x:'#185869',n:'#22897f',y:'#56c895',f:'#98efb9',
  g:'#db8734',d:'#ffd366',p:'#fb3866'
}
const pad=row=>row.padEnd(32,'.')
function cel(y,rows) {
  return Array.from({length:32},(_,i)=>pad(rows[i-y]??''))
}
function blink(base,lids) {
  return [...base.slice(0,19),...lids.map(pad),...base.slice(22)]
}
const front=cel(6,[
  '.............iiiiii',
  '...........iinnyyyynni',
  '..........inyyffyynnxni',
  '.........iyyffynnxxnynni',
  '........iyyynnxggggxnnni',
  '........ixnnxxgdppgxynni',
  '........ixnyyygdppgyynni',
  '........inyyynxgdgxnnyyi',
  '........iynngggqgqggnxni',
  '........iqqxxaaggaaaxxxi',
  '........ixaabrsdgsraaxi',
  '........iabssttuuvvtsai',
  '........ibasbbtuvubbasi',
  '........iatuiiivviiitui',
  '........iatbuhkvvkhvbti',
  '........igsauhjuvjhuagi',
  '........idiabtuuvvutadi',
  '.........iiaatrrrsutaii',
  '..........iabstuuutbai',
  '...........iabbutbbai',
  '............iaabbbai',
  '..............iaaai',
  '...............iai',
  '................i'
])
const quarter=cel(6,[
  '............iiiiiii',
  '..........iinnyyyynni',
  '.........inyyffyynxxni',
  '........iyyfynnxxnyyni',
  '.......ixyynnxynggggni',
  '.......ixynxnxngdppgni',
  '.......ixnnyyxngdppgni',
  '.......inyynnnxgggynxi',
  '.......iynngggxggdgxqi',
  '.......iqqxxaabssgdabi',
  '.......ixabbaasttugbi',
  '.......iabaatsuuuvtbi',
  '.......ibbattrbbtuubi',
  '.......ibatubaiiivviii',
  '.......ibatubavhkvvkhi',
  '.......iasgdbavhjvvjvi',
  '......ixnadgbtuvvvvui',
  '......inxigabsurrrtui',
  '......iyxi.iabstutui',
  '......ini...iabbabbi',
  '.......i......iabbai',
  '...............iaabi',
  '................iai',
  '.................i'
])
const side=cel(6,[
  '............iiiiiii',
  '..........iinnyyyynni',
  '.........inyyffyynxxni',
  '........iyyfynnxxnyyni',
  '.......ixyynnxnnygggni',
  '.......ixynxnggygdppgi',
  '.......ixnnyygnygdppgi',
  '.......inyynnndxxngdgi',
  '.......ixnngggxnxqgdxi',
  '.......iqqxxaabstgdi',
  '.......ixabbaassttgi',
  '.......iabaatsuuuvui',
  '.......ibbatrabbvubi',
  '.......iabtubaatiiiui',
  '......ixatubbaatvhkvi',
  '......ixagdbaatuvhjvr',
  '.....iynadgbatuvvvui',
  '.....inxigabatuurrui',
  '.....iyxi..iabsuutui',
  '.....ini....iabbbabi',
  '......i......iaabbai',
  '...............iaabi',
  '................iai',
  '.................i'
])
const turn=cel(6,[
  '............iiiiiii',
  '..........iinnyyyynni',
  '.........inyyffyynxxni',
  '........iyyfynnxxnyyni',
  '.......ixyynnxnnnyynni',
  '.......ixynxnggnyyynni',
  '.......ixnnyygynnyynni',
  '.......inyynnndggxxnni',
  '.......ixnngggxnxgxqxi',
  '.......iqqxngaaabgabai',
  '.......ixabbaabbabbi',
  '.......iabaabbcbbabi',
  '.......ibbbaabaababi',
  '.......iababbbaastbi',
  '.......ixabbabaabtui',
  '.......ixnxbabiaagdi',
  '......inyxnaxxxiigdi',
  '......ixynxiirstiii',
  '......inyxi.irrri',
  '.......ixxi',
  '.......ini',
  '........i'
])
const back=cel(6,[
  '.............iiiiii',
  '...........iinnyyyynni',
  '..........inyyffyynnxni',
  '.........iyyffynnxxnynni',
  '........ixyynnxxnxngynni',
  '........ixnxnnggnngnynni',
  '........ixnyyynggnnyynni',
  '........inyyynnnggnnyyni',
  '........ixnngggxnxgggnxi',
  '........iqqxxaaxxxaxxxi',
  '........ixabbbbbbbbbaxi',
  '........iabbbcabbbcbabi',
  '........iabbbbabbbbabai',
  '........iaababxxaabbaai',
  '........igiaaianxiaiigi',
  '........idi.ianyxi.iidi',
  '.........i..ixyxxi..i',
  '...........inyxnii',
  '...........ixynxi',
  '..........inyyxi',
  '..........ixnni',
  '...........iii'
])
const blinkFront=blink(front,[
  '........iatutuuvvuuttui',
  '........iatbuiivviivbti',
  '........igsauuvvvvuuagi'
])
const blinkQuarter=blink(quarter,[
  '.......ibatubatuuvvuti',
  '.......ibatubaviivviui',
  '.......iasgdbavuvvvvui'
])
const blinkSide=blink(side,[
  '.......iabtubaattuvui',
  '......ixatubbaatviivi',
  '......ixagdbaatuvvuvr'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
