// Tavi • copper fringe under an indigo cap with his half fare pinned to it.
// Eye line (16,20). Warm corner, dark lash and one colored iris pixel.
const palette = {
  i:'#21172e',a:'#2a2751',b:'#393e73',c:'#535991',d:'#8092c5',
  e:'#c3dcf6',G:'#a85228',g:'#ffb038',Y:'#ffef9c',h:'#551d34',
  r:'#912337',s:'#cc3f24',t:'#f06e2c',u:'#ffab50',m:'#962f40',
  n:'#d76250',o:'#f99a6e',p:'#ffcd94',q:'#ffe1b1',J:'#119d94',
  W:'#fff1d0'
}
const row=s=>s.padEnd(32,'.')
const cel=(hat,lines)=>Array.from({length:32},(_,i)=>row(hat[i]??lines[i-hat.length]??''))
const blink=(face,lids)=>[...face.slice(0,19),...lids.map(row),...face.slice(22)]
const crown=[...Array(5).fill(''),
  '.............iiiiii',
  '...........iicccccbii',
  '.........iidddddccbbbi',
  '........icdccccbbbbbbai',
  '.......icdcbbbbcccbbbai',
]
const front=cel(crown,[
  '.......ibbbccdddddcccabi',
  '.......icdedccccbbbbbbai',
  '.......iaaciiiaaaaaaaai',
  '.......iaaiYggGihhrsshi',
  '........ihiGGihsstsshri',
  '.......ihrshisstsshrshi',
  '......ihstussstrhnphshi',
  '........hrtrsrhnopqrhri',
  '.......ihrhhrooppqorohi',
  '.......ihsnpiiqqqqiipoi',
  '.......ihpnoWiqqqqiWpoi',
  '........hrnopJpqqqJppi',
  '........irhoqqqqqqqpoi',
  '.......ihrimopqqnqqpi',
  '........ihi.imopqqpi',
  '.........i....impqi',
  '...............iii',
])
const quarter=cel(crown,[
  '.......ibbccdddddddccbi',
  '.......icdeddcccccbbbai',
  '.......iaacccciiiaaaaai',
  '.......iaabbbiYggGhhhii',
  '.......iaaaaiigGGisttri',
  '........iiissthhihussrhi',
  '.......ihstuttssstshphi',
  '......ihsstssrhrhopppi',
  '........hrrhhrhnopqori',
  '.......ihrnoriiqqqqiipi',
  '.......ihropnWiqqqqiWpi',
  '........hrnohpJqpqqJppi',
  '........ihrhmopqqqqqqi',
  '.......ihrhihmopqqnqpi',
  '........ihi...imopqpi',
  '.........i......impi',
  '.................ii',
])
const turned=[...Array(5).fill(''),
  '.............iiiiii',
  '...........iicccccbii',
  '.........iidddddccbbbi',
  '........icdccccbbbbbbai',
  '.......icdcbbbbcccbbbai',
]
const side=cel(turned,[
  '.......ibbccddddddeccbi',
  '.......icdedcccciibbbai',
  '.......iaaccccbiYgGiaai',
  '.......iaabbbaaigGihhii',
  '.......iaaaaaaiihhhssrhi',
  '........iiiiihssstussrhi',
  '.......ihstuttssssssrhi',
  '......ihsstsstssrrhopi',
  '........hrrhhrrhnorqpi',
  '.......ihrnorhshqiiiqqi',
  '.......ihropnhrhopWiqqi',
  '........hrnohhoppqpJqqm',
  '........ihrhmhopqqqqqi',
  '.......ihrhihiimopqnpi',
  '........ihi.....imqpi',
  '.........i.......impi',
  '..................ii',
])
const turn=cel(turned,[
  '.......ibbccdddddddccbi',
  '.......icdeddcccccbbbai',
  '.......iaaccccbbbbiiiai',
  '.......iaabbbaaaaaYggGi',
  '.......iaaaaaaaaaagGGii',
  '........iiiiiihsshihhhi',
  '.......ihstuttssstussrhi',
  '......ihsstssttusssrshi',
  '........hrstrsttssrhhhi',
  '.......ihsrrssrrshrponi',
  '.......ihrrrrshrrrhnphi',
  '........hrhrhrrhhrhoopi',
  '.......ihrhrhhhrhhiimoi',
  '......ihshhihiihi....i',
  '........ih..i',
  '.........i',
])
const back=cel(turned,[
  '.......ibbbccbbbcccbbbi',
  '.......icddcccccccbccci',
  '.......ieeeddddddddddci',
  '.......iabccccccccccbbi',
  '.......iaaaaaaaaaaaaaai',
  '........iiiiiiiiiiiiii',
  '.......ihssttssttttssrhi',
  '......ihstuuttttsssttrhi',
  '........hrsstttussrhhhi',
  '.......ihsrrssttssrsrhhi',
  '.......ihrrrrstrssrhrrhi',
  '........hrhrhrrhhrhrhhi',
  '.......ihrhrhhhrhhirshhi',
  '......ihshhihiihrhiihshi',
  '........ih..i..ihi...ii',
  '.........i......i',
])
const blinkFront=blink(front,[
  '.......ihsnpppqqqqpppoi',
  '.......ihpnoiiqqqqiipoi',
  '........hrnopqpqqqpqpi',
])
const blinkQuarter=blink(quarter,[
  '.......ihrnorppqqqqpppi',
  '.......ihropniiqqqqiipi',
  '........hrnohpqqpqqpqpi',
])
const blinkSide=blink(side,[
  '.......ihrnorhshqippqqi',
  '.......ihropnhrhopiiqqi',
  '........hrnohhoppqpqqqm',
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
