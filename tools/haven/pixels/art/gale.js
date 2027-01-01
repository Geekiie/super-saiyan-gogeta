// Gale. Three windblown, lightning-white quills above the ear.
const palette={
  i:'#171328',a:'#372d51',b:'#625d89',c:'#979bbb',d:'#c4d7e0',e:'#fffdf0',
  r:'#813749',s:'#bd5649',t:'#ea8359',u:'#f7ae77',v:'#ffda9f',j:'#008aba',h:'#fff4dc',g:'#f5ba49',k:'#144165'
}
const pad=row=>row.padEnd(32,'.')
function cel(y,rows) {
  return Array.from({length:32},(_,i)=>pad(rows[i-y]??''))
}
function expression(base,y,rows) {
  return [...base.slice(0,y),...rows.map(pad),...base.slice(y+rows.length)]
}
const front=cel(6,[
  '...........i',
  '............ibii..ii',
  '........ii..icdciibi',
  '.........ibicddedcbi.ii',
  '..........icdedddcbbcbi',
  '........iibdedccdcbdcbi',
  '.........ibeeedcceecdci',
  '........iicdcbdcdcddcbbi',
  '..........icbcdcbccdcabi',
  '.........ibbcdcbbcdbbiai',
  '........iabcdcbaacbbtai',
  '.........ibbcbatuavuabi',
  '.........iabstuvvtvuuti',
  '.........istiiuvvvuiiti',
  '..........iuhkvvvvkhvvi',
  '..........igtjvvvvjuvi',
  '...........ituvvvvvvvi',
  '............itvvuvvvi',
  '.............isuvvvi',
  '..............irri'
])
const quarter=cel(6,[
  '..........i',
  '...........ibii..ii',
  '........i..icdciibi',
  '.........ibcddedcbi.ii',
  '.........icdedddcbccbi',
  '........ibdedccdcbdcbi',
  '.........ibeedcceecdci',
  '........icdcbdcdcddcbbi',
  '.........icbcdcbccdcabi',
  '........ibbcdbabacddcbai',
  '.........ibccbbstatvbai',
  '........iabcbastuvavubi',
  '.........iaarstuvvtvutvi',
  '.........iasaiiivvviivvi',
  '..........isuuhkvvvhkvvi',
  '..........iiguvjvvvvjvvi',
  '...........iiituvvvvvvi',
  '..............isuvvuvvi',
  '...............isuvvvi',
  '................irssi'
])
const side=cel(6,[
  '..........i',
  '...........ibii..ii',
  '........i..icdciibi',
  '.........ibcddedcbi.ii',
  '.........icdedddcbccbi',
  '........ibdedccdcbdcbi',
  '.........ibeedcceecdci',
  '........icdcbdcdcddcbbi',
  '.........icbcdcbccdcabi',
  '........ibbcdcbbbcbbcbai',
  '.........ibcbaacbubacbii',
  '........iabbbaabauvuabi',
  '.........iarrsbattuvvai',
  '.........iasubaviiivuvi',
  '..........iirbavvhkvvvi',
  '.........iaigiatuvjvvvui',
  '.........i.ii.isuvvvvvi',
  '...............irstvuti',
  '................irsuvi',
  '.................irri'
])
const turn=cel(6,[
  '..........i',
  '...........ibii..ii',
  '........i..icdciibi',
  '.........ibcddedcbi.ii',
  '.........icdedddcbccbi',
  '........ibdedccdcbdcbi',
  '.........ibeedcceecdci',
  '........icdcbdcdcddcbbi',
  '.........icbcdcbccdcabi',
  '........ibbcdcbbbcbbcbai',
  '.........ibcbaacbcbacbii',
  '.........iaacbbcbbaiaiai',
  '........iaaabbbbaiaisiui',
  '.........iaababcaiisbiui',
  '..........iabbbaaiitbiui',
  '.........iiaaiabiaigbiti',
  '.........iiaiaaiai.iiaii',
  '...........ii.iaiiriaii',
  '..............iirssi',
  '...............irri'
])
const back=cel(6,[
  '...........i',
  '............ibii..ii',
  '........ii..icdciibi',
  '.........ibicddedcbi.ii',
  '..........icdedddcbbcbi',
  '........iibdedccdcbdcbi',
  '.........ibeeedcceecdci',
  '........iicdcbdcdcddcbbi',
  '..........icbcdcbccdcabi',
  '.........ibbcdbabacdbiai',
  '........iaabcbbabcbbdbai',
  '.........iaibbabccabcaii',
  '.........iaiababcabbbai',
  '.........iiiaabbaaabbai',
  '..........iibbaiaabaiai',
  '..........iaaiaaiaba.ii',
  '..........ii.iiaiaiai',
  '..............iiiraii',
  '..............irssi',
  '...............iri'
])
const blinkFront=expression(front,19,[
  '.........istuvvvvvvvuti',
  '..........iuiivvvviivvi',
  '..........igtuvvvvvvui'
])
const blinkQuarter=expression(quarter,19,[
  '.........iasatvvvvvvvvvi',
  '..........isuuiivvviivvi',
  '..........iiguvvvvvvvuvi'
])
const blinkSide=expression(side,19,[
  '.........iasubavvuvvuvi',
  '..........iirbavviiivvi',
  '.........iaigiatuvvvvvui'
])
const braced=expression(side,18,[
  '.........iarrsbasstvvai',
  '.........iasubaviitvuvi',
  '..........iirbavvhikvvi',
  '.........iaigiatuvvjvvui'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide,braced}}
