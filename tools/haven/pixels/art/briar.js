// Briar. A low fringe set with the sailors’ star and a long braid.
const palette = {
  i:'#171227',a:'#241930',b:'#413055',c:'#584472',d:'#856999',e:'#c792bd',
  r:'#6d3545',s:'#984545',t:'#c46951',u:'#de895c',v:'#f1ae72',j:'#00a487',h:'#ffe4ce',g:'#ffbe36',p:'#ffef82',o:'#a05035',k:'#16484f'
}
const pad=row=>row.padEnd(32,'.')
function cel(y,rows) {
  return Array.from({length:32},(_,i)=>pad(rows[i-y]??''))
}
function expression(base,y,rows) {
  return [...base.slice(0,y),...rows.map(pad),...base.slice(y+rows.length)]
}
const front=cel(9,[
  '.............iiiiii',
  '...........iibcccbbii',
  '..........ibccdddccbi',
  '.........ibdcdeecccdbi',
  '........ibdeccddbbcdcbi',
  '........idccccbbcbbccbi',
  '........icbbccbccbbbcbi',
  '........ibccdccbbbabcbi',
  '........igcccbbaaubabbi',
  '.......igpgccbaatvvvabi',
  '........igcaiiivviiiabi',
  '.......iaigauhkvvkhvabi',
  '......icbiauthjvvjhuabi',
  '.......ibiaistvvvvvtibi',
  '......idcaaituvvvvtibi',
  '.......ibaai.irtvvri.i',
  '......idcbai..irrri',
  '.......ibai',
  '......idcbai',
  '.......ibai',
  '......iopi',
  '.....icai',
  '.....ii'
])
const quarter=cel(9,[
  '.............iiiiii',
  '...........iibcccbbii',
  '..........ibccdddccbi',
  '.........ibdcdeecccdbi',
  '........ibdeccddbbcdcbi',
  '........idccccbbcbbccbi',
  '........icbbccbccbbbcbi',
  '........ibccdccbbbaacbi',
  '........igcccbbaaaubabi',
  '.......igpgccbaaatvvuai',
  '........igbcbaaiiivviii',
  '.......ibigbatvhkvvkhvi',
  '......icbigbatvhjvvjhvi',
  '.......ibiiibastvvvvui',
  '......idcai.iaistvvvui',
  '.......ibai..ii.irtvri',
  '......idcai.....irrri',
  '.......ibai',
  '......idcai',
  '.......ibai',
  '......iopi',
  '.....icai',
  '.....ii'
])
const side=cel(9,[
  '............iiiiii',
  '..........iibcccbbii',
  '.........ibccdddccbi',
  '........ibdcdeecccdbi',
  '.......ibdeccddbbcdcbi',
  '.......idccccbbcbbccbi',
  '.......icbbccbccbbbcbi',
  '.......ibccdccbbbaacbi',
  '.......igcccbbaaaubabi',
  '......igpgccbaaatvubi',
  '.......igibbbaatiiivvi',
  '......icbitcbatuvhkvvi',
  '.......ibaigbatuvhjvvr',
  '......idcaiibatvvvvvi',
  '.......ibai.iaistvvvi',
  '......idcai.ii.irtvri',
  '.......ibai.....irrri',
  '......idcai',
  '.......ibai',
  '......idcai',
  '.......iopi',
  '......ibai',
  '.....ii'
])
const turn=cel(9,[
  '............iiiiii',
  '..........iibcccbbii',
  '.........ibccdddccbi',
  '........ibdcdeecccdbi',
  '.......ibdeccddbbcdcbi',
  '.......idccccbbcbbccbi',
  '.......icbbccbccbbbcbi',
  '.......ibccdccbbbaacbi',
  '........igbcbbccaabbbbi',
  '.......igpgbbcbbabbcbai',
  '.......iigccbaababcabui',
  '......icbibbaabbbbairui',
  '.......ibibbaabaabiitai',
  '......idcibaaiiaiaiibai',
  '.......iabiaiiiaii.iabi',
  '......iabai.iirssi.iiai',
  '......idcai..irri',
  '.......ibai',
  '......idcai',
  '......ipoi',
  '......iabi',
  '.....icbi',
  '.....ii'
])
const back=cel(9,[
  '.............iiiiii',
  '...........iibcccbbii',
  '..........ibccdddccbi',
  '.........ibdcdeecccdbi',
  '........ibdeccddbbcdcbi',
  '........idccccbbcbbccbi',
  '........icbbccbccbbbcbi',
  '........ibccdccbbbabcbi',
  '........igbcbcbcbbacbbi',
  '.......igpgbcbcbabcbabi',
  '........igbbcbbcccaaabi',
  '.......ibgibbbabbaaaai',
  '......icbibbbabbabiaai',
  '.......ibaiiabaaabiaii',
  '......idcaaiiaiaaiiai',
  '.......iaabi.iisrii.i',
  '......idcai...irri',
  '.......ibai',
  '......idcai',
  '......ipoi',
  '......iabi',
  '.....icbi',
  '.....ii'
])
const blinkFront=expression(front,19,[
  '........igcatvuvvuvtabi',
  '.......iaigauiivviivabi',
  '......icbiautuvvvvuuabi'
])
const blinkQuarter=expression(quarter,19,[
  '........igbcbaauvtuvtii',
  '.......ibigbatviivviuvi',
  '......icbigbatvvvvvuuvi'
])
const blinkSide=expression(side,19,[
  '.......igibbbaattuvvvi',
  '......icbitcbatuviivvi',
  '.......ibaigbatuvvuvvr'
])
const braced=expression(side,18,[
  '......igpgccbaaaattvb',
  '.......igibbbaaiiivvvi',
  '......icbitcbatuvhikvi',
  '.......ibaigbatuvvujvr'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide,braced}}
