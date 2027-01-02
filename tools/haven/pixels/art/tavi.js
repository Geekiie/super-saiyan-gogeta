// Tavi • copper fringe, indigo cap and his half fare pinned to the band.
const palette = {
  i:'#1b132b',a:'#461732',b:'#832030',c:'#c1342b',d:'#eb5831',e:'#ff9248',
  r:'#9d3b47',s:'#d35745',t:'#ef895f',u:'#ffba81',v:'#ffdda7',h:'#fff0d3',k:'#163448',j:'#0f8e83',g:'#ffab3a',
  A:'#231f40',B:'#393767',C:'#536094',D:'#97b2d9',G:'#aa522c',Y:'#ffef95'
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
  '...........iiBCCCCCii',
  '.........iiBCDDDCCCCBii',
  '........iBBCDDBCCCBCBBBi',
  '........iBCDDCBCCBBCBBBi',
  '.......iBCCCBAAAAAAABBAi',
  '.......iBBAGGBCCDDCCBBAi',
  '.......iABYgGCCBBBBCCAAi',
  '........igGABAAAAAAABai',
  '........iGabcddbbcbdcci',
  '.......ibbcddccbcctbdbi',
  '.......ibccbastuabttbbi',
  '........iasaiiivviiiasi',
  '........iatbuhkvvkhvbti',
  '........iasbahjvvjhvasi',
  '..........iatuvvvvvtai',
  '...........iituvvvuii',
  '.............irtvvri',
  '..............irrri'
])
const quarter=cel(7,[
  '............iiiiii',
  '..........iiBCCCCCii',
  '........iiBCDDDCCCCBii',
  '.......iBBCDDCCBCCBBBi',
  '.......iBCDDCBCCBBCBBBi',
  '.......iBCCCCBBBAAAABBi',
  '.......iBBBBAgGGBCCDDCCBi',
  '.......iBBBAiYggBCBBBBBAAi',
  '.......iABAAigGibbaaaaai',
  '........iAaiccddcbcdcbi',
  '.......iabcdeddbacbtbi',
  '......ibcddcbasttuutbi',
  '.......iaiubaaiiivviii',
  '.......ibitubavhkvvkhi',
  '.......ibissbavhjvvjvi',
  '.......ibaiabatvvvvui',
  '...........iaistuvui',
  '............ii.irvri',
  '...............irri'
])
const side=cel(7,[
  '............iiiiii',
  '..........iiBCCCCCii',
  '........iiBCDDDCCCCBii',
  '.......iBBCDDCCBCCBBBi',
  '.......iBCDDCBCCBBCBBBi',
  '.......iBCCCCBBBAAAABBi',
  '.......iBBBBAAAgGABCCDDCBi',
  '.......iBBBBBAiYggBBCBBBBAi',
  '.......iABBBBAigGibbaaaai',
  '........iAAABabccddcbbi',
  '.......iabccddccdbbtsbi',
  '......ibcddcbatsutubi',
  '.......iaiutbaatiiiui',
  '.......ibituabatvhkvi',
  '.......ibissbatuvhjvr',
  '.......ibaiabatvvvvui',
  '...........iaistvvui',
  '............ii.itvri',
  '...............irri'
])
const turn=cel(7,[
  '............iiiiii',
  '..........iiBCCCCCii',
  '........iiBCDDDCCCCBii',
  '.......iBBCDDCCBCCBBBi',
  '.......iBCDDCBCCBBCBBBi',
  '.......iBCCCCBBBAAAABBi',
  '.......iBBBBBBAAAAgGABi',
  '.......iBBBBBAAAAiYggAi',
  '.......iABBBBBBAAigGiAi',
  '........iAAAABAAAAbabi',
  '.......iabccddccdbcdbi',
  '......ibcddcbbcbcbabbi',
  '.......iabbcbabcbatbi',
  '.......ibbaaabcaisui',
  '........iabcbabaaisi',
  '.........iabbaaabai',
  '..........iaiabaabi',
  '...........i.iirsti',
  '..............irssi'
])
const back=cel(7,[
  '.............iiiiii',
  '...........iiBCCCCCii',
  '.........iiBCDDDCCCCBii',
  '........iBBCDDBCCCBCBBBi',
  '........iBCDDCBCCBBCBBBi',
  '.......iBCCCBBBBBBBBBBAi',
  '.......iBBBBBBBBBBBCBBi',
  '.......iABBBBBBBBBBBBBi',
  '........iABAAAAAAAAABBi',
  '........iAAabbbabbaaAAi',
  '........iabcdeedccbcdbi',
  '........icddbccddcbccbi',
  '........iabbbcbbcbabbbi',
  '........iabcababbbcbabi',
  '.........iabbbbaaabbai',
  '..........iaabaabbbaai',
  '...........iaiabbbaai',
  '............iiirssri',
  '..............irssi'
])
const blinkFront=blink(front,[
  '........iasatuuvvuutasi',
  '........iatbuiivviivbti',
  '........iasbauvvvvuvasi'
])
const blinkQuarter=blink(quarter,[
  '.......iaiubaatuuvvuti',
  '.......ibitubaviivviui',
  '.......ibissbavuvvvvui'
])
const blinkSide=blink(side,[
  '.......iaiutbaattuvui',
  '.......ibituabatviivi',
  '.......ibissbatuvvuvr'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
