// Inga • a tarred skiff cap with a compass pin, gold studs and a short silver braid.
const palette = {
  i:'#171328',a:'#544058',b:'#87748c',c:'#beacb2',d:'#e3d2c6',e:'#fff4d9',
  r:'#7d3144',s:'#a84a47',t:'#d9785b',u:'#ec9e6c',v:'#ffd09a',h:'#fff4da',k:'#183052',j:'#3a75bc',g:'#ffbc55',
  A:'#1f1c40',B:'#29315a',C:'#434d7e',D:'#7582a1',G:'#95572c',Y:'#ffef95'
}
const pad=row=>row.padEnd(32,'.')
function cel(y,rows) {
  return Array.from({length:32},(_,i)=>pad(rows[i-y]??''))
}
function blink(base,lids) {
  return [...base.slice(0,19),...lids.map(pad),...base.slice(22)]
}
const front=cel(6,[
  '.............iiiiiii',
  '..........iiiBCCCCBii',
  '........iiBCDDCgBBBBBi',
  '.......iBCCDCBgYgBBBBi',
  '......iBCCCBBABgBABBBAi',
  '......iBBBAGGgGggGGAAAi',
  '.......iAAgYGBBBBAAGYgi',
  '........igGBCCCDDDCCBGi',
  '........iBBAAAAAABBAAAi',
  '........ibbccddeccbbbai',
  '........icdddecbacdcdbi',
  '........ibcccbattucadbi',
  '........ibbaatutvutaabi',
  '........iasaiiivviiiasi',
  '........iatbuhkvvkhvbti',
  '........ibagahjvvjhvagi',
  '.......icbiatuvvvvvtai',
  '.......idcaiituvvvuii',
  '.......ibcai.irtvvri',
  '........ibci..irrri',
  '........igi',
  '........ibi',
  '.........i'
])
const quarter=cel(6,[
  '.............iiiiii',
  '..........iiiBCCCBii',
  '........iiBCDDCCCBgBi',
  '.......iBCCDCBBBgYgBi',
  '......iBCCCBBAAAAgABBi',
  '......iBBBAAAAAGgggGAi',
  '.......iAAAGgYYggGAAGgi',
  '........iBAgGAABBCCCDDCBi',
  '........ibbaabBAAAAAABBAi',
  '........icdcdebcdeecbbi',
  '.......iccdddeccbbdcbi',
  '.......ibccdcbaattutbi',
  '.......ibbbaaastuutubi',
  '......ibaiubaaiiivviii',
  '.....ibcbitubavhkvvkhi',
  '.....icbbisgbavhjvvjvi',
  '.....ibcbiiabatvvvvui',
  '......idcaiiaistuvui',
  '......icbai.ii.irvri',
  '.......ibci....irri',
  '.......igi',
  '.......ibi',
  '........i'
])
const side=cel(6,[
  '.............iiiiii',
  '..........iiiBCCCBii',
  '........iiBCDDCCCCBBi',
  '.......iBCCDCBBBBBBgBi',
  '......iBCCCBBBAABBgYAi',
  '......iBBBAABBBBAAgGAi',
  '.......iAABBAAGggggGABi',
  '........iaABBgGGBBCCCDDDBi',
  '........icbbbABBAAAAABBBAi',
  '.......ibcdddecdeeecbbai',
  '.......iccdddeccbbdcbi',
  '.......ibccdcbaattuaci',
  '.......ibbbaaastutubi',
  '......ibaiutbaatiiiui',
  '.....ibcbituabatvhkvi',
  '.....icbbisgbatuvhjvr',
  '.....ibcbiiabatvvvvui',
  '......idcaiiaistvvui',
  '......icbai.ii.itvri',
  '.......ibci....irri',
  '.......igi',
  '.......ibi',
  '........i'
])
const turn=cel(6,[
  '.............iiiiii',
  '..........iiiBCCCBii',
  '........iiBCDDCCCCBBi',
  '.......iBCCDCBBBBBBBBi',
  '......iBCCCBBAAAAAABAAi',
  '......iBBBAABBBBAAAAAAi',
  '.......iAABBAABBBAAAGgi',
  '........iABBBAAABAggGBAi',
  '........ibbaAABBBBAgAAAi',
  '........icdcdebcdeecbbai',
  '.......iccdddeccbbbdcbi',
  '.......ibccdcbaabbacdbi',
  '......ibbbbaacdcbaabbi',
  '.....ibbdebabccbaauci',
  '.....icdcbaccbaaaisti',
  '.....ibcbabccbaaaisgi',
  '......iacbacaaabbbai',
  '.......iicbaabbbai',
  '.........icbaiirssi',
  '.........ibdi.irssi',
  '..........igi',
  '..........ibi',
  '...........i'
])
const back=cel(6,[
  '.............iiiiiii',
  '..........iiiBCCCCBii',
  '........iiBCDDCCCBBCCi',
  '.......iBCCDCBBBBBBBBi',
  '......iBCCCBBBBBBBABBAi',
  '......iBBBAABBBBAAAAAAi',
  '.......iAAABBBBBBBBBBAi',
  '........iABBBBBCBBBBBBi',
  '........ibbaAAABBBAAAbi',
  '........ibbcdddeccbbcbi',
  '........icdddebcddecdci',
  '........ibcccbccdcbcdbi',
  '........ibbbcccdbabbbai',
  '.........iabcbcdbaabbi',
  '.........iabbabcbababi',
  '..........igabccbaigi',
  '............ibdcbi',
  '.............ibcdbi',
  '.............ibcbi',
  '............ibdci',
  '.............ibci',
  '..............igi',
  '..............ibi',
  '...............i'
])
const blinkFront=blink(front,[
  '........iasatuuvvuutasi',
  '........iatbuiivviivbti',
  '........ibagauvvvvuvagi'
])
const blinkQuarter=blink(quarter,[
  '......ibaiubaatuuvvuti',
  '.....ibcbitubaviivviui',
  '.....icbbisgbavuvvvvui'
])
const blinkSide=blink(side,[
  '......ibaiutbaattuvui',
  '.....ibcbituabatviivi',
  '.....icbbisgbatuvvuvr'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
