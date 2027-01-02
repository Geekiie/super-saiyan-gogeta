// Finch. A cork float pinned to his watch cap, a brass tooth and a nick across his cheek.
// The gaze stays at y=20 through every turn. All five cels share the keeper eye line.
const palette = {
  i:'#171326',a:'#282039',b:'#514051',c:'#99767c',
  o:'#530f2c',m:'#942030',n:'#cc3026',e:'#ef5630',f:'#ff9955',
  r:'#59263a',s:'#8b453d',t:'#b96047',u:'#de855b',v:'#f3ac6b',
  k:'#0b383b',j:'#0ab194',h:'#ffe2af',g:'#ffca42',q:'#44d4bf',w:'#ffecbe'
}
const pad=row=>row.padEnd(32,'.')
function cel(y,rows) {
  return Array.from({length:32},(_,i)=>pad(rows[i-y]??''))
}
function blink(base,lids) {
  return [...base.slice(0,19),...lids.map(pad),...base.slice(22)]
}
const front=cel(7,[
  '.............iiiiii',
  '...........iimnnneeni',
  '..........imeeffeenemi',
  '.........imneeenemmnemi',
  '.........ineeenmmoooomi',
  '........imomoomnneeneemi',
  '........iqnenefneeeneeni',
  '........iqnenennennmnemi',
  '........imnemnemmnmoobi',
  '........immmmoobstbabi',
  '........iabbastuvbuabi',
  '........ibasbbtuvtabbbi',
  '........iatuiiivviiitsi',
  '........iatbuhkvvkhvbti',
  '........iasbuhjvvjhvasi',
  '........ibtuhttuvvvuti',
  '.........iaturrwgbruti',
  '..........iartutustui',
  '...........iabsuttbi',
  '............iabbbai',
  '..............iiii'
])
const quarter=cel(7,[
  '............iiiiii',
  '..........iineeenmii',
  '.........ineeeffneenmi',
  '........imeefneeeennmi',
  '........ineennnommmomi',
  '.......imoomenneenfeeni',
  '.......imnneefneemnommi',
  '.......inmenenennmnmmi',
  '.......iqnenmmoaabbbi',
  '.......iqmmobaassbabi',
  '.......iaabbstuvvaabi',
  '.......iabaasbbtvuabi',
  '.......ibatubaiiivviii',
  '.......ibatubavhkvvkhi',
  '.......iasgbbavhjvvjvi',
  '.......ibauthtuvvvvui',
  '.........iastuvrwgrui',
  '..........iabtrstuti',
  '............ibstutbi',
  '..............iabbi',
  '...............iii'
])
const side=cel(7,[
  '............iiiiii',
  '..........iineeenmii',
  '.........ineeeffneenmi',
  '........imeefneeeennmi',
  '........ineennnommmomi',
  '.......imoomenneenfeeni',
  '.......imnneefneemnommi',
  '.......innenennnmnmmi',
  '.......inenmqobbbabi',
  '.......immqqbabsbabi',
  '.......iababrstuvabi',
  '.......ibbaastbbtuubi',
  '.......iabtubaatiiiui',
  '.......iastuabatvhkvi',
  '.......ibsgbaatuvhjvr',
  '.......ibauthttuvvvui',
  '.........iastuvrwgri',
  '..........iabstusrui',
  '............iibsstbi',
  '..............iabbi',
  '...............iii'
])
const turn=cel(7,[
  '............iiiiii',
  '..........iineeenmii',
  '.........ineeeffneenmi',
  '........imeefneeeennmi',
  '........ineennnommmomi',
  '.......imoomenneenfeeni',
  '.......imnneefneemnommi',
  '.......inmenenemmqqmmi',
  '.......inmenmmmnmbabi',
  '.......imnmmnmmoaabi',
  '.......iaabbbbcbbbai',
  '.......iabbbcbcbaabi',
  '.......iabbbcabaatbi',
  '......iabbbcabaibtubi',
  '.......iabbabbaaigsbi',
  '.......iababbairstai',
  '.........ibaiirsstii',
  '..........ii.irsssi',
  '..............irri'
])
const back=cel(7,[
  '.............iiiiii',
  '...........iimnnneeni',
  '..........imeeffeenemi',
  '.........imneeenemmnemi',
  '.........ineeenmmoooomi',
  '........imomoomnneeneemi',
  '........imnenefneeeneeni',
  '........imnenennennmnemi',
  '........imnemnenmnmmomi',
  '........immmmmoobbbabi',
  '........iabbabaabbabbi',
  '........ibbbccbabbbbbi',
  '.........iabbbbbccbbai',
  '.........ibbbaabbbaabi',
  '.........ibabbbabbbaai',
  '..........iabaaaabbai',
  '..........iibaiiaaibi',
  '............iirssrii',
  '..............irri'
])
const blinkFront=blink(front,[
  '........iatutuuvvuuttsi',
  '........iatbuiivviivbti',
  '........iasbuuvvvvuvasi'
])
const blinkQuarter=blink(quarter,[
  '.......ibatubatuuvvuti',
  '.......ibatubaviivviui',
  '.......iasgbbavuvvvvui'
])
const blinkSide=blink(side,[
  '.......iabtubaattuvui',
  '.......iastuabatviivi',
  '.......ibsgbaatuvvuvr'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
