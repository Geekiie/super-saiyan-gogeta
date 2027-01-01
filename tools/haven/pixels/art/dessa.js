// Dessa • a quarry ribbon wrapped twice and a pair of sea-glass drops.
// Eye line (16,20). Warm corner, dark lash and one colored iris pixel.
const palette = {
  i:'#1d1228',h:'#36172d',r:'#5a1d38',s:'#85233d',t:'#a73c47',
  u:'#cb6055',a:'#78233b',b:'#be3737',c:'#ed583a',d:'#ff9760',
  G:'#bc6b2e',g:'#ffb94c',Y:'#fff0a9',V:'#228687',v:'#6fede0',
  m:'#642035',n:'#a34745',o:'#d66e4b',p:'#f39762',q:'#ffbb8a',
  J:'#109991',W:'#fff1d0'
}
const row=s=>s.padEnd(32,'.')
const cel=(hat,lines)=>Array.from({length:32},(_,i)=>row(hat[i]??lines[i-hat.length]??''))
const blink=(face,lids)=>[...face.slice(0,19),...lids.map(row),...face.slice(22)]
const crown=[...Array(5).fill(''),
  '..............iiiii',
  '............iistuutsi',
  '...........irttsssrrhi',
  '..........iirssrrrhii',
  '..........iriiiiiiihh',
  '.........irsstttsrssri',
  '........istttutssrstthi',
  '.......iirtstssrrhrsshi',
]
const front=cel(crown,[
  '.....ibiGcisrrhhiiihrhhi',
  '.....idbYbihhicccccbbi',
  '......ibgcYidccbbbbaabi',
  '.......iGGgbbbaahrsshhi',
  '.......ihhrhrsshnophrhi',
  '.......ihrrhsonpqqosohi',
  '.......ihonhiiqpqqiiohi',
  '.......ihnnhWiqqqqiWohi',
  '.......iihgipJpqqqJpGhi',
  '........ivVihopqqqqpVvi',
  '........iVviimopnqqiVvi',
  '.........ii..imoppi.ii',
  '...............impi',
  '................ii',
])
const quarter=cel(crown,[
  '.......ihrrssrhihhhrrhi',
  '......icbihhrhiGciihhhi',
  '......ibGdciiYgbiYgicci',
  '.......ibbGYgbcccbbaahhi',
  '.......ihrhgGhrsrrnophi',
  '.......ihrhnoshrnopqspi',
  '.......ihrhoniiqqqqiipi',
  '.......ihrhnnWiqqqqiWpi',
  '........ihhgGpJqpqqJppi',
  '.........ivVihopqqqqqi',
  '.........iVviimopqqnpi',
  '..........ii...imoppi',
  '................impi',
  '.................ii',
])
const turned=[...Array(5).fill(''),
  '..............iiiii',
  '............iistuutsi',
  '...........irttsssrrhi',
  '..........iirssrrrhii',
  '..........iriiiiiiihh',
  '.........irsstttsrssri',
  '........istttutssrstthi',
  '.......iirtstssrrhrsshi',
]
const side=cel(turned,[
  '.......ihrrssrhGcirrrhi',
  '......icbihhrigbiihrrhi',
  '......ibGdciiYgiccccbbi',
  '.......ibbGYgbbbaahrshi',
  '.......ihrhgGhrssrhophi',
  '.......ihrhnorhhrnsppi',
  '.......ihrhopnhhopiiqi',
  '.......ihrhnnhhopqWiqi',
  '........ihhgGhhopppJqqm',
  '.........ivVihmopqqqqi',
  '.........iVvi.imopqnpi',
  '..........ii....moppi',
  '.................impi',
  '..................ii',
])
const turn=cel(turned,[
  '.......ihrrssrhhhrriihi',
  '.......ibcirrrrhhiYgGhi',
  '.......igGcciiiiigcbihi',
  '.......iGgbccccccbGgihi',
  '........ihabbbbbbhhrrhi',
  '........ihrhaahrsstsrhi',
  '........ihrrrsshhnhrshi',
  '........ihssttshnoonhhi',
  '.........irrssrhopnnhhi',
  '..........hrrhhhhgGhoi',
  '..........iihi...ivVii',
  '.................iVvi',
  '..................ii',
])
const back=cel(turned,[
  '.......ihrrssrhhhrrssri',
  '.......ibirssssrrrhhrci',
  '.......icciihrhrhhhiigi',
  '.......igGcciiiiiiccbGi',
  '.......iGgbcccddcccbbbi',
  '........ihbbbbbbbbahhi',
  '........ihrhaaahrrsrhi',
  '........ihrrrsstssrrhi',
  '........ihsstrhrhrrhhi',
  '.........iihhhiihiigi',
  '.......ivVi..ii.ii.ivVi',
  '.......iVvi........iVvi',
  '........ii..........ii',
])
const blinkFront=blink(front,[
  '.......ihonhppqpqqppohi',
  '.......ihnnhiiqqqqiiohi',
  '.......iihgipqpqqqpqGhi',
])
const blinkQuarter=blink(quarter,[
  '.......ihrhonppqqqqpppi',
  '.......ihrhnniiqqqqiipi',
  '........ihhgGpqqpqqpqpi',
])
const blinkSide=blink(side,[
  '.......ihrhopnhhopppqi',
  '.......ihrhnnhhopqiiqi',
  '........ihhgGhhopppqqqm',
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
