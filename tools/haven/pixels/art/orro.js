// Orro • salt-bleached spurs of hair and a pair of sea-glass goggles.
const palette = {
  i:'#1b1328',a:'#532233',b:'#8f3c25',c:'#c96927',d:'#ffac3d',e:'#ffe37a',
  r:'#933c49',s:'#c65d4b',t:'#f08d63',u:'#ffbb89',v:'#ffdaac',h:'#fff4da',k:'#1c2b55',j:'#2867bd',g:'#ffd458',
  N:'#3a2031',L:'#793d2e',M:'#bc6c33',G:'#ffbf4b',D:'#1e2344',S:'#39375e',B:'#6689a8',W:'#ecfce8'
}
const pad=row=>row.padEnd(32,'.')
function cel(y,rows) {
  return Array.from({length:32},(_,i)=>pad(rows[i-y]??''))
}
function blink(base,lids) {
  return [...base.slice(0,19),...lids.map(pad),...base.slice(22)]
}
const front=cel(6,[
  '..........ii',
  '..........ibdcbi',
  '........ibccceedbi',
  '........ibddeeedcbii',
  '.......iibddccdedcbi',
  '......icddNNNNbNNNNbbi',
  '.......icNGGGGNNGGGGNi',
  '.......iNGWBSMLLGWBSGNi',
  '.......iNMSDDGLNGSDDMNi',
  '......ibcNGMMNNNNGMMNci',
  '.......icbaNacdeccbNabi',
  '.......ibddcbddcbtcbbi',
  '........ibbastuabttubi',
  '.........isaiiivviiiasi',
  '.........itbuhkvvkhvbti',
  '.........isbahjvvjhvasi',
  '..........iatuvvvvvtai',
  '...........iituvvvuii',
  '.............irtvvri',
  '..............irrri'
])
const quarter=cel(6,[
  '.........ii',
  '.........ibdcbi',
  '.......ibccceedbi',
  '.......ibddeeecdcbi',
  '.....iibddccdeedcbi',
  '....icdcccbNNNNNbNNNi',
  '.....ibdcbaNGGGGGNGGNi',
  '......ibabaNGWBSSGLWBGi',
  '......icbNLNMSSDDNLDSNi',
  '......icdbMNLGGGMNNGNi',
  '.....icdcbaNNNNcddcNai',
  '......icddddcbatdccbci',
  '.......icbbcbbstuutubi',
  '.......ibiubaaiiivviii',
  '.......iaitubavhkvvkhi',
  '........iisgbavhjvvjvi',
  '........iaiabatvvvvui',
  '...........iaistuvui',
  '............ii.irvri',
  '...............irri'
])
const side=cel(6,[
  '.........ii',
  '.........ibdcbi',
  '.......ibccceedbi',
  '.......ibddeeecdcbi',
  '.....iibddccdeedcbi',
  '....icdcccccdNNNNNbi',
  '.....ibdccbbbaNGGGGNi',
  '......ibabaaNLGWBBSSNi',
  '......icbLMNNNMSDDGNi',
  '......icdbMNNLLMGGMbi',
  '.....icdcbaNLNNNccdbi',
  '......icddddccbatdcbi',
  '.......icbbcbbsatuubi',
  '.......ibiutbaatiiiui',
  '.......iaituabatvhkvi',
  '........iisgbatuvhjvr',
  '........iaiabatvvvvui',
  '...........iaistvvui',
  '............ii.itvri',
  '...............irri'
])
const turn=cel(6,[
  '.........ii',
  '.........ibdcbi',
  '.......ibccceedbi',
  '.......ibddeeecdcbi',
  '.....iibddccdeedcbi',
  '....icdccccccbbccdbi',
  '.....ibdccbbbbaaaNNGLi',
  '......ibabaNNNLLLNNGSi',
  '......icbNLLNNNNNLMGDi',
  '......icdbNNNcbdbNNGi',
  '.....icdcbaNdbbcbbaNi',
  '......icddddccbcbbabi',
  '.......icbbcbbccaabbi',
  '.......iabbcbababatbi',
  '.......iabbcabaabisti',
  '........iabbbaaaisgi',
  '.........iaabbbaaaii',
  '..........iaibaaabii',
  '...........i.iirssi',
  '..............irssi'
])
const back=cel(6,[
  '.................ii',
  '..............iibdbi',
  '............ibdeecdbbi',
  '..........iibceeedddbi',
  '..........icdeeddccddbi',
  '.........icddbddccddcdbi',
  '........iccbbccbbcccbbi',
  '........iNNNNNNNNNNNNNi',
  '........iLLLLGGLLLLLLNi',
  '.........iNNNMMLNNNNNNi',
  '........ibbbbacNbccbbbi',
  '.........ibbcccdccbbcci',
  '........ibccbccbbcbbbbi',
  '.........iabbcccbabcbbi',
  '........iaababbcbbbbai',
  '..........iababbabbai',
  '...........iabaabbaai',
  '............iaiabbaii',
  '.............iirssri',
  '..............irssi'
])
const blinkFront=blink(front,[
  '.........isatuuvvuutasi',
  '.........itbuiivviivbti',
  '.........isbauvvvvuvasi'
])
const blinkQuarter=blink(quarter,[
  '.......ibiubaatuuvvuti',
  '.......iaitubaviivviui',
  '........iisgbavuvvvvui'
])
const blinkSide=blink(side,[
  '.......ibiutbaattuvui',
  '.......iaituabatviivi',
  '........iisgbatuvvuvr'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
