// Hob. A cloud of flour, a tucked knot of twists and a broad grin.
// The gaze stays at y=20 through every turn. All five cels share the keeper eye line.
const palette = {
  i:'#1b1023',a:'#2d1b29',b:'#49303b',c:'#684147',
  r:'#60253a',s:'#8e3d37',t:'#b9603c',u:'#dd8650',v:'#f7a565',
  k:'#203142',j:'#0dae95',h:'#ffe2ac',w:'#fff8db',m:'#e35a4e',
  d:'#95625e',e:'#bf8c75',n:'#facc9c',y:'#ffe6b9',f:'#fff7e0'
}
const pad=row=>row.padEnd(32,'.')
function cel(y,rows) {
  return Array.from({length:32},(_,i)=>pad(rows[i-y]??''))
}
function blink(base,lids) {
  return [...base.slice(0,19),...lids.map(pad),...base.slice(22)]
}
const front=cel(3,[
  '.............iiiiii',
  '..........iiifffffyii',
  '........iiffffnfffyyfii',
  '.......ifffyfyffffyfffyi',
  '......iyffynfyyffyyfffyni',
  '......ifffynfyfffynffyyni',
  '......iyfyynyyffyynyyynni',
  '.......inynenyyyynenynni',
  '........ienndnnnndnnnei',
  '........idennnyynnneedi',
  '........inyyfffffffffyni',
  '........ienyyyffffyyynei',
  '........idebaassrssaabi',
  '........iabsttuuuuttabi',
  '........iabsttuuuuuutbi',
  '........ibasbbtuvutbbsi',
  '........iatuiiivuiiitui',
  '........ibtbuhkvvkhvbti',
  '.........isbthjuvjhvbsi',
  '.........iabbuabbbauubi',
  '..........ibbawwwwaabi',
  '...........ibbammmabi',
  '...........iabcbccbai',
  '............iaabbabai',
  '..............iaaai',
  '...............iii'
])
const quarter=cel(3,[
  '............iiiiii',
  '.........iiifffffyii',
  '.......iiffffnfffyyfii',
  '......ifffyfyffffyfffyi',
  '.....iyffynfyyffyyfffyni',
  '.....ifffynfyfffynffyyni',
  '.....iyfyynyyffyynyyynni',
  '......inynenyyyynenynni',
  '.......ienndnnnndnnnei',
  '.......idennnyyyyyynei',
  '.......inyyffffffffyni',
  '.......ienyyyynnneeai',
  '.......idneeabrrrssii',
  '.......idebabrssttuti',
  '.......iabbbasuuuvvui',
  '.......iabasrrbbvuubbi',
  '.......ibatubaiiivviii',
  '......iabsttbavhkvvkhi',
  '......ibbausbavhjvvjvi',
  '.....iabbcbbibuvbaabai',
  '......iaabbibbbiwwwwai',
  '......ibii.iabcbammmai',
  '.......i...iabbcbcabi',
  '............iaabbbai',
  '..............iaaaai',
  '...............iii'
])
const side=cel(3,[
  '............iiiiii',
  '.........iiifffffyii',
  '.......iiffffnfffyyfii',
  '......ifffyfyffffyfffyi',
  '.....iyffynfyyffyyfffyni',
  '.....ifffynfyfffynffyyni',
  '.....iyfyynyyffyynyyynni',
  '......inynenyyyynenynni',
  '.......ienndnnnndnnnei',
  '.......idennnyyyyyynei',
  '.......inyyffffffffyni',
  '.......ienyyyynnneeai',
  '.......idneeabrrrssii',
  '.......idebabrssttuti',
  '.......iabbbasuuuvvui',
  '.......iabasrabbbtuui',
  '.......ibttbaattiiiui',
  '......ibtustbatuvhkvi',
  '......ibbutrbatuvhjvr',
  '.....iabcbbabbcuvabai',
  '.....iabbiaabbbaawwwi',
  '.....ibi.iabbbassmmmi',
  '......i...ibabbcbcbai',
  '............iaabbbabi',
  '..............iaaaai',
  '................iii'
])
const turn=cel(3,[
  '............iiiiii',
  '.........iiifffffyii',
  '.......iiffffnfffyyfii',
  '......ifffyfyffffyfffyi',
  '.....iyffynfyyffyyfffyni',
  '.....ifffynfyfffynffyyni',
  '.....iyfyynyyffyynyyynni',
  '......inynenyyyynenynni',
  '.......ienndnnnndnnnei',
  '.......idennnyyyyyynei',
  '.......inyyffffffffyni',
  '.......ienyyyynnneeai',
  '.......idneeabbbbbaai',
  '.......idebaabbaaabbi',
  '.......iabbbbaccbbaai',
  '.......iababbcbbababai',
  '.......iabbcbaaaabstbi',
  '......ibbcbbbbaabtuui',
  '......iabbbaabbaassti',
  '......iabcaabbairrabbi',
  '.......iaabbbbaissiabi',
  '........ibiiaaairssiai',
  '.........i..ii..irrii'
])
const back=cel(3,[
  '.............iiiiii',
  '..........iiifffffyii',
  '........iiffffnfffyyfii',
  '.......ifffyfyffffyfffyi',
  '......iyffynfyyffyyfffyni',
  '......ifffynfyfffynffyyni',
  '......iyfyynyyffyynyyynni',
  '.......inynenyyyynenynni',
  '........ienndnnnndnnnei',
  '........idennnyynnneedi',
  '........inyyfffffffffyni',
  '........ienyyyffffyyynei',
  '........ideeededddddedi',
  '........iabbbbaabbabbai',
  '........iabbbabbcbabbai',
  '........iabcabaabbabaai',
  '........iabbbbbcbbabbai',
  '.........iabbabaababai',
  '..........iabbbabbbai',
  '...........iabcbbdbai',
  '...........ibbabbcbbi',
  '...........iabcbbaabi',
  '............iaabaabi',
  '.............iaaibi',
  '.............ibi.i',
  '..............i'
])
const blinkFront=blink(front,[
  '........iatutuuvvuuttui',
  '........ibtbuiivviivbti',
  '.........isbtuvvvvuvbsi'
])
const blinkQuarter=blink(quarter,[
  '.......ibatubatuuvvuti',
  '......iabsttbaviivviui',
  '......ibbausbavuvvvvui'
])
const blinkSide=blink(side,[
  '.......ibttbaatttuvui',
  '......ibtustbatuviivi',
  '......ibbutrbatuvvuvr'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
