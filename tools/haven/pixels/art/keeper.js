// The bell keeper • sea-glass stud, burnt umber forelock. The light
// travels from the west ridge to the outer edge of the bangs as he turns.
const palette = {
  i:'#181326',a:'#2a1930',b:'#482338',c:'#703044',d:'#a74643',e:'#ee8652',
  r:'#853c47',s:'#cc6756',t:'#ef9a70',u:'#ffbf89',v:'#ffdbac',
  w:'#fff2da',j:'#124356',k:'#21aa98',g:'#ffb332',h:'#fff4a1'
}
const row=s=>s.padEnd(32,'.')
const cel=rows=>[...Array(4).fill(''),...rows,...Array(28-rows.length).fill('')].map(row)
const expression=(face,y,rows)=>[...face.slice(0,y),...rows.map(row),...face.slice(y+rows.length)]
const front=cel([
  '...............ii',
  '..........ii...iciii',
  '..........icii.ibccciiiii',
  '.......iiiibbbcbbbbcbbai',
  '......iccbbcccccbbbbbbaiii',
  '.....ibcddccbbbccbbccbcbbai',
  '...iibcdeccbbbcbabccddccabi',
  '.....icdcbbbacbaabbcbbcbbai',
  '....icccbbbacbaaaabbbbbbaai',
  '...icbbbaabcbbaaaabbaaabbaii',
  '.....ibaaabbbaabiaabaiaabbi',
  '.....iaaabbaaabistaaisiabai',
  '....iaaabbaaabistutiasiiabi',
  '....iaaabiaaistuuuvtiirsiai',
  '.....iaaisibrrtuuuuurrssiai',
  '.....iratuiiiiauuuuiiiiutri',
  '.....irtstwwjjuuvvuwjjwttsi',
  '......isrtuwjkuuvvuwjkutri',
  '......iihstttuuuuuuuuttsi',
  '.......igsuuuuuuvvuuuuui',
  '.......ikirtuuuuusuuuti',
  '.........iirtuuuvvuutri',
  '............irstuuutsi',
  '..............irrrri'
])
const quarter=cel([
  '.............ii',
  '........ii...iciii',
  '........icii.ibcccii....ii',
  '....ii...ibbcbbccccbiiiicii',
  '.....icccbbcccbccccbbcccbai',
  '.....icddcccbbbbcccbbbbbai',
  '....iiideccbbbbbcbbbccbbbaii',
  '...ibccdcbbbbbabbabccdcccbbai',
  '..iccbccbbbbaabbaabbbbbcbabi',
  '.....iccbbbaabbbaabbbbbabaabi',
  '....ibbbaaaabbaaaabbaabaaabi',
  '...iabaaaabbaaaaabiaiaaiaai',
  '.....iaaaabaaaaabistuiabiti',
  '.....iaaabaaaiabistuuuiairsi',
  '....iaaaarsiaairrsuuuuusrsi',
  '.....iaaisuitaiiiiiuuuuuiii',
  '......iairstisuwwjjuuuvuwji',
  '......iaaisrituwwjkuuvvuwki',
  '.....iaaaaihstttttuuuuuuuti',
  '.......iaiigstuuuuuuuvuuui',
  '.......ii.iktstuuuuuusuuti',
  '...........iiistuuuuuvvti',
  '..............irsttuuusi',
  '................irrrrri'
])
const side=cel([
  '...........ii',
  '......i....icii',
  '......iiiiiibcciii.....i',
  '......ibbbbcbbcccciiiiici',
  '.......ibbccccccccbbccbai',
  '....iiicddcbbbbccbbbbbbaai',
  '...ibcdeecbbbabbbbcccbbbaii',
  '....ibddcbbbaabbabccddcccbbai',
  '.....icccbbbaabaaaabbbbbbbai',
  '..iiicccbbbaabbbaaabbbbaabbi',
  '...icbbbaaaabbaaaaabbiaababi',
  '....ibaaaaabaaaaaabissiabai',
  '.....iaaabaaaaiaabistutiai',
  '...iiaaabaaaaaaibistuuutii',
  '....iaaaaaarsiaaisrrrtuuti',
  '.....iaaairstuiaisiiiiiuui',
  '.....iaaaairtsiaituwwjjuui',
  '....iaaaaaaisriituuwwjkuui',
  '......iaaaiiihstttttuuuuvti',
  '......iaai.irgstuuuuuuuuui',
  '.......ii..irktstuuuuuussi',
  '............iiirstuuuuuui',
  '...............irttuuuusi',
  '.................irrrrri'
])
const turn=cel([
  '..........ii',
  '.....ii...icii',
  '......iciiibcciii......ii',
  '......ibbbbbccccciiiiiici',
  '.......ibbcccccccbbcccbai',
  '....iiicddcbbbbcccbbbbbaai',
  '...iccdedcbbbbbbccbbccccbaii',
  '....ibddcbbbbbabbabccddcccbbai',
  '.....icccbbbbabbaaabbbbbccbi',
  '..iiicccbbbaabbbaabbbbbbaabi',
  '...iccbbbbaabbbaaabbbbaiaabi',
  '....ibbbaaaabbaaaabbbaaiaai',
  '.....iaaaabbaaaaabbaaaaibai',
  '....iaaaabbaaiaabbaaaaitai',
  '...iaaaabbbaaabaaaarsiiuti',
  '.....iaabbbaaaaaairsttiuti',
  '.....iaaaaaaiaaaaairtsitui',
  '....iaaaaabaaiaaaaaisritui',
  '......iaaabbaiaaaaaiiihsti',
  '......iaaiaaaiaaaai.irgti',
  '.......ii.iaaaiaai..ikti',
  '...........iaaiii....ii',
  '............iii'
])
const back=cel([
  '..............ii',
  '.........ii..iici',
  '.........iciibccii....i',
  '......iiiibbbccccciiiici',
  '.....icbbbbcccccccbcccbai',
  '.....iccdcccbbbbccbbbbbaai',
  '....icdeedcbbbbbbbbbccbbaii',
  '...ibcddcbbbbbbbabbccddccbbai',
  '....icccbbbbbbaabbaaabbbccbi',
  '...icccbbbbaaaabbbaabbbbbaai',
  '....icbbbaaaabbbbaaaabbbbaabi',
  '.....ibbaaaabbbbaaaaabbbaai',
  '....ibbaaaabbbbaaaaabbbaabi',
  '.....iaaaabbaabaaaabbbaaaai',
  '....iaaaabbaaiaaabbaaaaabbi',
  '.....iaabbaaiaaabbaaaiaaai',
  '.....iaaaaaiaaabbaiaaiaaai',
  '....iaaaaaaiaaabaaiaaaiaaai',
  '......iaaiaiaaaaaaiaaaiaai',
  '......iaaiaaaiaaaiaaai.ii',
  '.......iiiaaaiaaiaaai',
  '..........iiaaiiaaii',
  '............ii..ii'
])
const blinkFront=expression(front,19,[
  '.....iratuttttuuuuuutttutri',
  '.....irtstuuuuuuvvuuuuuttsi',
  '......isrtuiiiuuvvuiiiutri'
])
const blinkQuarter=expression(quarter,19,[
  '.....iaaisuitasttttuuuuutti',
  '......iairstisuuuuuuvuuuuui',
  '......iaaisrituuiiiuuvvuiii'
])
const blinkSide=expression(side,19,[
  '.....iaaairstuiaistttttuui',
  '.....iaaaairtsiaituuuuuuui',
  '....iaaaaaaisriituuiiiiuui'
])
const braced=expression(side,18,[
  '....iaaaaaarsiaaiiiistuuti',
  '.....iaaairstuiaistiiiiuui',
  '.....iaaaairtsiaituwwjjuui',
  '....iaaaaaaisriituuuwjkuui'
])
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide,braced}}
