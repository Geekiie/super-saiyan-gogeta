// Indexed pixels. Each row is aligned to the same head pivot (16,20).
const palette = {
  i:'#1a1429', a:'#282038', b:'#443853', c:'#69597b', m:'#733245',
  r:'#a85647', s:'#d17e51', p:'#e79962', l:'#ffbf89', x:'#1c1324',
  y:'#1e353d', z:'#175360', w:'#ffddb7', q:'#17374b', v:'#1d5861',
  n:'#21807b', t:'#5fc595', f:'#9ce2b7', g:'#dc8234', h:'#ffd366',
  k:'#fb3866', j:'#862140'
}
const empty = '.'.repeat(32)

const front = [
  ...Array(3).fill(empty),
  '.............iiiiii.............',
  '..........iiittttnnii...........',
  '.........ittfffttttnnii.........',
  '.......iittffttnnnnttnni........',
  '......itffttnnvggvnnttnni.......',
  '.....ittttnnnvghhgvnnttnni......',
  '.....itnnnnnvghkkhgvnnnvvvi.....',
  '....innnnnnvvghkjhgvvvqqqvi.....',
  '....ivvnnntttvghhgvntttnnvi.....',
  '....innnttffttvggvnttffftni.....',
  '....intfftttnnnvvnnnnnntnvi.....',
  '....itttnnnvvvqggqvvvnnvqvi.....',
  '....innnvvqgggaaaagggqvvqqi.....',
  '....ivqgggaaarrrrrraaagggvi.....',
  '.....iaaaxxxxrrrrrrxxxxaaai.....',
  '.....iaarssppppppppppssraai.....',
  '.....imassxxxxppppxxxxssami.....',
  '.....irsaswyyppppppyywsasri.....',
  '.....irrpswzzppllppzzwsprri.....',
  '......ighiasppprrpppsaihgi......',
  '.......giabaassppssaabaig.......',
  '........iaaaappmmppaaaai........',
  '.........iaaasppppsaaai.........',
  '..........iaaaabbaaaai..........',
  '...........iaabbbbaai...........',
  '.............iaaaai.............',
  '..............iiii..............',
  ...Array(2).fill(empty)
]
const blinkFront = [
  ...front.slice(0,19),
  '.....imasspppppppppppsssami.....',
  '.....irsasxxxxppppxxxxsasri.....',
  '.....irrpspppppllpppppsprri.....',
  ...front.slice(22)
]

const quarter = [
  ...Array(3).fill(empty),
  '............iiiiii..............',
  '.........iiiftttnnii............',
  '.......iifftttttttnnii..........',
  '......itfffttnnnnnntnni.........',
  '.....itffttnnnnvvggvnnti........',
  '....itttnnnnvvvvghhgvnnti.......',
  '....itnnnnvvvnnghkkhgvntni......',
  '...innnnvnnntttghkjhgvvnvi......',
  '...ivvnnnttttffvghhgvvnvi.......',
  '...innnttffftttnvggvnnttni......',
  '...intfftttnnnnnnvvnnnvvni......',
  '...itttnnnnvvnnqqggqvvvvvi......',
  '...innnnvvvvqqgggaagggqqqi......',
  '...ivvqqggggaaaaarrrrraavi......',
  '....iqaaaabbarxxxrrrxxxrai......',
  '....iaabbbaarrssspppppsssi......',
  '....iabbaaasrxxxxxppppxxxi......',
  '....iaarsaasppwyypppppwyyi......',
  '....iaamraasppwzzppplpwzzi......',
  '.....iaighasppppppprrpppsi......',
  '......iagiiaasssppppppssi.......',
  '.......iiiaaaaapppmmpppai.......',
  '.........iaaaaasspppsaai........',
  '..........iaaaaaabbaaaai........',
  '............iaaaabbbaai.........',
  '..............iaaaaaai..........',
  '...............iiiiii...........',
  ...Array(2).fill(empty)
]
const blinkQuarter = [
  ...quarter.slice(0,19),
  '....iabbaaasrpppppppppppsi......',
  '....iaarsaaspxxxxpppppxxxi......',
  '....iaamraaspppppppplppppi......',
  ...quarter.slice(22)
]

const side = [
  ...Array(3).fill(empty),
  '...........iiiiii...............',
  '........iiitttttnii.............',
  '......iiffttttnnnnnii...........',
  '.....itfftttnnnnnnnnni..........',
  '....itfttnnnvvnnnnvnngi.........',
  '...itttnnnvnnnttttnnghgi........',
  '...itnnvvnntttffttnghkhgi.......',
  '..innvnnnttffttttnnghjhgi.......',
  '..ivnnntttttnnnnnnvnghgi........',
  '..innntttnnnnnnvvvvvggni........',
  '..intttnnnnvvvvqqqqqqgni........',
  '..innnnvvvvqqqqggggggvvi........',
  '..invvvqqggggggaaaaarri.........',
  '..iqqggggaaabbbaaarrrri.........',
  '...iiabbbbbbbbbaaaarxxxi........',
  '....iabbccbbbaaaarrssppi........',
  '....iaabbbbaarraasrxxxxi........',
  '....iaabaaaarsprasspwyyi........',
  '....iaaabaaaarrsasppwzzpi.......',
  '.....iaaaaaaaghiaaspppllli......',
  '......iaaaaiigiaasssspppi.......',
  '.......iiii..iiiaaaaasmpi.......',
  '................iaaaasppi.......',
  '.................iabbaaai.......',
  '..................iabbaai.......',
  '...................iaaai........',
  '....................iii.........',
  ...Array(2).fill(empty)
]
const blinkSide = [
  ...side.slice(0,19),
  '....iaabbbbaarraasrppppi........',
  '....iaabaaaarsprasspxxxi........',
  '....iaaabaaaarrsasppppppi.......',
  ...side.slice(22)
]

const turn = [
  ...Array(3).fill(empty),
  '............iiiiii..............',
  '.........iiifttttnii............',
  '.......iifftttttnnnnii..........',
  '......itffttttnnnnnnnni.........',
  '.....itfftnnnnnvvnnnnnni........',
  '....itttnnnnvvvnnntttnni........',
  '....ittnnvvvnnttfftttnnni.......',
  '...innnvvnnttffttttnnnnvi.......',
  '...ivvnntttttttnnnnnnvvvi.......',
  '...inntttttnnnnnvvvvvvvvi.......',
  '...intttnnnnvvvvvvqqqqqqi.......',
  '...innnnvvvvqqqqgggggggqi.......',
  '...invvvqqggggggaaaabbbai.......',
  '...iqqggggaabbbbbbcccbbai.......',
  '....iabbbcccccbbbbbbbbbai.......',
  '....iabbccbbbbbbaaaaaaabi.......',
  '....iaabbbbaaaaaaaaarraai.......',
  '....iaabaaaaaaaabaaarspri.......',
  '.....iaaabaaaaabaaaarrsai.......',
  '......iaaaabaaabaaaaghiai.......',
  '.......iaaaiaaaaaiiigiiai.......',
  '........iii.iiiii...iiai........',
  '.....................iai........',
  '......................i.........',
  ...Array(5).fill(empty)
]

const back = [
  ...Array(3).fill(empty),
  '.............iiiiii.............',
  '..........iiittttnnii...........',
  '.........ittfffttttnnii.........',
  '.......iittffttnnnnttnni........',
  '......itffttnnnnnnnnttnni.......',
  '.....ittttnnnnnvvvnnnttnni......',
  '.....itnnnvvvvvnnnvvvnnvvvi.....',
  '....innvvvnntttfffttnvvvnni.....',
  '....ivvnntttttttttttttnnvvi.....',
  '....inntttttnnnnnnnnntttnni.....',
  '....intttnnnnvvvvvvvnnnnnvi.....',
  '....innnnvvvvqqqqqqqvvvnnvi.....',
  '....invvvqqgggggggggggqqvvi.....',
  '....iqqggggaaabbbbbbaaaggqi.....',
  '.....iaaabbbccbbbbccbbbaai......',
  '.....iabbccbbbbaabbccbbbai......',
  '.....iabbbbbbaabaabbbbbbai......',
  '.....iaaabbaaabaabaabaabai......',
  '......iaabaaaabaabaaaabai.......',
  '......iaaaabaaaaaabaaabai.......',
  '.......iaaaiaaaaiaaaiaai........',
  '........iii.iiiiiiii.ii.........',
  ...Array(7).fill(empty)
]

export default {palette, frames:{front, quarter, side, turn, back, blinkFront, blinkQuarter, blinkSide}}
