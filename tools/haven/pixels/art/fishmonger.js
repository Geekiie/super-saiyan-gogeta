// Indexed pixels. Each row is aligned to the same head pivot (16,20).
const palette = {
  i:'#21182d', a:'#432037', b:'#71303a', c:'#9f493c', d:'#db7550',
  e:'#eda071', m:'#99424a', r:'#f38c78', s:'#f3af84', p:'#ffcca1',
  l:'#ffdcac', x:'#311423', y:'#692333', z:'#bc5131', w:'#ffeed2',
  q:'#2c2854', v:'#464987', n:'#6173ac', t:'#a1d4e2', f:'#ffedbc',
  g:'#e99032'
}
const empty = '.'.repeat(32)

const front = [
  ...Array(6).fill(empty),
  '............iiiiiiii............',
  '..........iinnnnnnvvii..........',
  '........inntttnnnnnnvvii........',
  '.......inttnnnnnnfnnvvvvii......',
  '......intnnfvvvvnnnnvvvvvvi.....',
  '.....innnnnnvnnvvvvvvvqqqvi.....',
  '.....innvvvnnnvvvqqqqqaaaai.....',
  '....ivvvvvvfvvqqaaabcccbbaai....',
  '....ivnvvvvqqqabcddccbbbbaai....',
  '....iqqqqaaabcddeccbbasmbaai....',
  '.....iaabcdbbcccbbaasppsaabi....',
  '.....iabcccbbaammssppmmsabi.....',
  '.....iabcbaassppppppppppsai.....',
  '.....iabcasxxxxppppxxxxpsai.....',
  '.....iasbaswyysppppsyywpsbi.....',
  '.....imscaswyyppppppyywpsmi.....',
  '.....imscasrzzppplppzzrrsmi.....',
  '.....iifbasppppppppppppsgi......',
  '.....igiiaspppppppmpppsiifi.....',
  '.....ii.iaasppppmmpppsi.igi.....',
  '.........iaimssppppssi...i......',
  '..........ii.iimmmmii...........',
  ...Array(4).fill(empty)
]
const blinkFront = [
  ...front.slice(0,19),
  '.....iabcaspppppppppppppsai.....',
  '.....iasbaspppppppppppppsbi.....',
  '.....imscasxxxxppppxxxxpsmi.....',
  '.....imscasrrsppplpppsrrsmi.....',
  ...front.slice(23)
]

const quarter = [
  ...Array(6).fill(empty),
  '...........iiiiiiii.............',
  '.........iinnnnnnvvii...........',
  '.......iinntttnnnnnvvi..........',
  '......intttnnnnnfnnnvvii........',
  '.....intnnnnnnnnnnnnvvvvi.......',
  '....innnfvvvvvvvvvnnnvvvvi......',
  '....innnnnvvvvvvvvvvvvqqqii.....',
  '...ivnvvvvnfnvvvqqqqqaabbaii....',
  '...ivvvvvvvvvqqaaabccdccbaai....',
  '...iqqqqvvvqaabccddeccbbabai....',
  '....iabaaaaabcddcccbbbaabai.....',
  '....iabbccbbcccbbbaaspmmsai.....',
  '....iaabcccbbbbaaspppppppi......',
  '....iaabcbbaspxxxxppppxxxi......',
  '.....imsbbaspwwyypppppyysi......',
  '.....imscbaspwwyypppppyypi......',
  '.....iamcbasprrzzppplpzzpi......',
  '.....iafibasppppppppppppsi......',
  '.....igiiiaspppppppppmppsi......',
  '.....ii...imsppppppmmppsi.......',
  '...........iimssppppppsi........',
  '..............iimmmmmmi.........',
  ...Array(4).fill(empty)
]
const blinkQuarter = [
  ...quarter.slice(0,19),
  '....iaabcbbasppppppppppppi......',
  '.....imsbbasppppppppppppsi......',
  '.....imscbaspxxxxpppppxxxi......',
  '.....iamcbasprrpsppplprrpi......',
  ...quarter.slice(23)
]

const side = [
  ...Array(6).fill(empty),
  '...........iiiiiii..............',
  '........iiinnnnnnvii............',
  '......iinnttttnnnnvvii..........',
  '.....inntttnnnnnnnnnvvi.........',
  '....inttnnnnfvvvvvnnnvvi........',
  '....innnvvvvvvvvvvnnvvvi........',
  '...ivnvnnnnnvvvvvvvvvvvii.......',
  '...ivvvvnfnvvvqqqqqqqqqaii......',
  '...ivvvvvvvvqaaabccccdcbai......',
  '...iqqqqqqqaabbccddcccbaai......',
  '....iaaabbbbccccdcccbbaasi......',
  '....iabbcbbcccccbbbaaspmmi......',
  '...iiabcccccbbbbaaspppppi.......',
  '...iqiabccbbaassbaspxxxxi.......',
  '..ivqiabbbbaimspbaspwyyppi......',
  '..ivqiaabbaaimmsbaspwyypsi......',
  '..iqiaaabbaaamsbasprrzzplsi.....',
  '...iqiiiaaaaifibasppppppsi......',
  '....iqi..iiigiiispppppmmi.......',
  '....ii.....ii..imspppppsi.......',
  '................iimssppsi.......',
  '...................immmi........',
  ...Array(4).fill(empty)
]
const blinkSide = [
  ...side.slice(0,19),
  '...iqiabccbbaassbaspppppi.......',
  '..ivqiabbbbaimspbasppppppi......',
  '..ivqiaabbaaimmsbaspxxxxsi......',
  '..iqiaaabbaaamsbasrrsppplsi.....',
  ...side.slice(23)
]

const turn = [
  ...Array(6).fill(empty),
  '............iiiiii..............',
  '.........iiitnnnnnii............',
  '.......iintttnnnnnnvii..........',
  '......intttnnnnnnfnnvvi.........',
  '.....itnnnfvnnnnnnnnnvvi........',
  '....innvvnnnnnvvvvvvvvvvi.......',
  '....innnnnnvvvvvvnfnvvvvi.......',
  '....ivvfvvvvvvvnvvvvvvvvi.......',
  '....ivvvnnvvvvvvvvvvvvvqi.......',
  '....iqvvvnnvvvvqqqqqqqaai.......',
  '.....iqvqqvqqqaaabbccccbai......',
  '.....iqqqqaaabbccddccbbai.......',
  '....ivnnvqaabcddcccbbbaai.......',
  '...ivnvqvvqibccccbbbaassai......',
  '..ivnvvqvqiabcbbbaaampsbai......',
  '..ivvqqvqiaabbbaaaimmsbai.......',
  '...iqiinviaaaabbaaamcbasi.......',
  '.....ivvqiiaaaaaaaifibasi.......',
  '.....ivqi..iiiaaaigiimsi........',
  '......ii......iiigi..ii.........',
  ...Array(6).fill(empty)
]

const back = [
  ...Array(6).fill(empty),
  '............iiiiiiii............',
  '..........iitnnnnnnvii..........',
  '........iintttnnfnnnvvii........',
  '.......inttnnnnnnnnnnnvvi.......',
  '......intnfvvnnnnnnnnvvvvi......',
  '.....ivnnnnnnvvvvvvvvvnnvvi.....',
  '.....ivnvvvvvvvvvvnnfvvvvvi.....',
  '.....ivvvvvvnfnvvvvvvvqqvvi.....',
  '.....iqvvvvnnnvvvvvvvqqvvqi.....',
  '.....iqvvvqqvvvqqqqvqqvvqqi.....',
  '......iqvvvvqqvvvqqqvvvqqi......',
  '......iaqvvvqqnnnvqqvvqqai......',
  '......ibbaaqnvnvvvqqaaabbi......',
  '......ibbbivnvqqvvqqibcbbi......',
  '......iabivnvviivnvvqibbai......',
  '......iaivnvvqiainvvvqiaai......',
  '......iivvvqqiaaaiqvvvqii.......',
  '.......ivqqiiaaaaaiiqqvi........',
  '.......iqi..iaaaaaai..ii........',
  '............iiiiiiii............',
  ...Array(6).fill(empty)
]

export default {palette, frames:{front, quarter, side, turn, back, blinkFront, blinkQuarter, blinkSide}}
