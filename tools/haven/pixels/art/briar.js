// Briar. A sailor’s star carries the braid around from the left temple.
const palette={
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
const front=cel(8,[
  '..............iiii',
  '............iibccbiii',
  '..........iibccdbbdcbi',
  '.........ibcdddbbbccbi',
  '........ibdeecbcdcedcbi',
  '........idcccbbcbcbccbi',
  '........iccbccbbabcbbci',
  '........ibcccbbababbabi',
  '........ibcccbbataacbai',
  '........igbccbaavvuubbi',
  '.......igpgcbatuvvutbai',
  '........igbaiitvvvtiibi',
  '........ibathkvvvvkhvbi',
  '.......iciatujvvvvjvbai',
  '......icbiatvvvvvvvibbi',
  '.......ibaaitvvvuvviai',
  '......idcaai.isuvvi.ii',
  '.......ibai...irri..i',
  '......idcbai',
  '.......ibai',
  '......icbai',
  '......ipoi',
  '.....icbi',
  '.....ii'
])
const quarter=cel(8,[
  '..............iiii',
  '............iibccbiii',
  '..........iibccdbbdcbi',
  '.........ibcdddbbbccbi',
  '........ibdeecbcdcedcbi',
  '........idcccbbcbcbccbi',
  '........iccbccbbabcbbci',
  '........ibcccbbababbabi',
  '........ibcccbbatvubabi',
  '........igbcbbaavvvubai',
  '.......igpgbatauvvvtbai',
  '........igbaiiivvviiuvi',
  '.......ibigathkvvvhkvvi',
  '......icbiatuvjvvvvjvi',
  '.......ibaaituvvvvvvvi',
  '......idcaaiituvvvuvvi',
  '.......ibai..istuvvvi',
  '......idcai...irrsi',
  '.......ibai',
  '......idcai',
  '......ipoi',
  '......iabi',
  '.....icbi',
  '.....ii'
])
const side=cel(8,[
  '..............iiii',
  '............iibccbiii',
  '..........iibccdbbdcbi',
  '.........ibcdddbbbccbi',
  '........ibdeecbcdcedcbi',
  '........idcccbbcbcbccbi',
  '........iccbccbbabcbbci',
  '........ibcccbbababbabi',
  '........ibcccbattvabbai',
  '........igbcbastvvvuabi',
  '.......igpgbattatuvubai',
  '.......iigbatbaaiiivuvi',
  '......icbiasubavvhkvvvi',
  '.......ibaiisbatuvjvvvui',
  '......idcaiigbatvvvvvvi',
  '.......ibai.iiaitvvvuvi',
  '......icbai..i.isuvvvi',
  '......idcai.....irssi',
  '.......ibai',
  '......idcai',
  '......ipoi',
  '......iabi',
  '.....icbi',
  '.....ii'
])
const turn=cel(8,[
  '..............iiii',
  '............iibccbiii',
  '..........iibccdbbdcbi',
  '.........ibcdddbbbccbi',
  '........ibdeecbcdcedcbi',
  '........idcccbbcbcbccbi',
  '........iccbccbbabcbbci',
  '........ibcccbbababbabi',
  '........ibcccbbcabbbbai',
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
const back=cel(8,[
  '..............iiii',
  '............iibccbiii',
  '..........iibccdbbdcbi',
  '.........ibcdddbbbccbi',
  '........ibdeecbcdcedcbi',
  '........idcccbbcbcbccbi',
  '........iccbccbbabcbbci',
  '........ibcccbbababbabi',
  '........ibccbbbcbbabcbi',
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
  '........igbatuvvvvvutbi',
  '........ibatiivvvviivbi',
  '.......iciatuvvvvvuvbai'
])
const blinkQuarter=expression(quarter,19,[
  '........igbatuvvvvvvuvi',
  '.......ibigatiivvviivvi',
  '......icbiatuvvvvvvvvi'
])
const blinkSide=expression(side,19,[
  '.......iigbatbaauvvvuvi',
  '......icbiasubavviiivvi',
  '.......ibaiisbatuvvvvvui'
])
const braced=expression(side,18,[
  '.......igpgbatastrvubai',
  '.......iigbatbaaiitivvi',
  '......icbiasubavvhikvvi',
  '.......ibaiisbatuvvjvvui'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide,braced}}
