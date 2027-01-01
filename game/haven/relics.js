// Original indexed artwork. Each character is one opaque pixel, except the
// transparent dot. Keep the glint on the upper left across all three cuts.
export const relics=[
  null,
  {name:'Felt Clapper',enemy:'bellhart',hue:'#ffbc81',
    description:'Missed guards cost 1 less HP. Guards deal 25% less damage.',
    lore:'Nera wrapped the clapper in velvet so the hart could sleep.'},
  {name:'Sail Needle',enemy:'windray',hue:'#9deafa',
    description:'Perfect strikes deal 10% more damage. Other strikes deal 20% less.',
    lore:'Finch threaded a pearl on the last red cord from the net.'},
  {name:'Sun Ratchet',enemy:'dredger',hue:'#ffcd60',
    description:'Guards deal 50% more damage. Missed guards cost 1 extra HP.',
    lore:'A tooth from the Chain Drum, worn smooth on both sides.'}
]

const cuts=[null,
  {ink:{
    k:'#18132a',a:'#532238',b:'#884032',c:'#ad5f39',d:'#dc8832',
    e:'#ffbb47',f:'#fede88',g:'#ffefa9',h:'#fffcec',i:'#deb987',
    j:'#96533f',s:'#41152f',m:'#7c183b',r:'#c72d49',p:'#f45452',
    w:'#ff9899',t:'#35bfd6'
  },rows:[
    '................................',
    '......................kkkkk.....',
    '.............kk......kheeedk....',
    '............kifk....khgcbbadk...',
    '.........k..kifk...kkgk..kbck...',
    '........kik..kfgkk.kifk..kbdk...',
    '........khik.kfhigkgikdkkbek....',
    '.........khijkkifjjifkdcbbk.....',
    '..........khijjjfifgdddabk......',
    '........k..khijfkghgckkkk.......',
    '.......khikkhffkgttkkrprkkk.....',
    '........kkhiifkfhttrmkrrrprkk...',
    '..........kkjfkfttmkmrrrrwpppk..',
    '...........kfgkkrrmrk..kkrrrppk.',
    '..........kghgckkrrmk.....krmmk.',
    '........kkkdhecbkkrmk......kssk.',
    '.......kkeeddcbk.krmk......kkk..',
    '......kghheegckkkprmk...........',
    '.....kghhhfkprk.kprmk...........',
    '.....khhgfpprrmkkkrpprkk........',
    '....khgfprrrmsmk.kkrrwppmkk.....',
    '....kfhprrmmsskek..krppmprrkk...',
    '....kwprmmmskkgfdk..kmrrmmrmmk..',
    '....krmmsskkkegeek...kmmkkkkssk.',
    '....kmsskkkdegfddk...kkk....kk..',
    '....kskkkeecdhedck..............',
    '.....kdeebcdeedkk...............',
    '......kdddceedkk................',
    '.......kddcdckk.................',
    '........kkkkkk..................',
    '................................',
    '................................'
  ]},
  {ink:{
    k:'#18132a',b:'#324b8d',c:'#4687ba',d:'#6ec8e2',e:'#9ff1fa',
    f:'#d5f8f3',g:'#fdfbec',h:'#fffffe',p:'#ff5051',w:'#ffac7f',
    r:'#d52c55',m:'#8c2041',o:'#c97949',n:'#774240',y:'#ffca5e',
    l:'#ffe6a1',q:'#fff7c8'
  },rows:[
    '................................',
    '..........................kkk...',
    '.........................kehhk..',
    '...........kkkkkkkkkkkkkgffebk..',
    '.........kkkrpppprrpprkghdkcbk..',
    '.......kkpkfkprrmmmmmmrpprkkbk..',
    '.....kkpwpkfkmkk......kgkpwpkbk.',
    '....kppprmkek........kghdkkrpk..',
    '...kprrmkkyonk......kghddkcbk...',
    '...kprmk.kyonkk....kghddcbk.....',
    '...kpmkkkoylnnk...kghgecbk......',
    '...kprkkkyolqyonkkghgecbk.......',
    '....krmkkoyyoookkghgecbk........',
    '....krkkeghgeeckghgecbk.........',
    '.....kkghhhedckghgecbk..........',
    '.....kkhhgfedkgheecbk...........',
    '....kkghgfedkhhfecbkrppkkkk.....',
    '....kkggffdkghfdcbkmpprrppkk....',
    '....kkffedkggedcbkkmrrrwpppk....',
    '.....kkedkfggecbk...kkkkmrrpk...',
    '.....kkdkhgecbk.........kprmk...',
    '.......kggecbk..........krrmk...',
    '......kfgdbk............kprmk...',
    '.....kfgdbk............kprrmk...',
    '....kfgdbk............kprrmk....',
    '...kgebk.............kprrmk.....',
    '..kgdbk.............kpprmk......',
    '.kgdk............kkkwprmmk......',
    '.kgk.........kkkprrrmkkk........',
    '.kk......kkkrrmmmkkk............',
    '................................',
    '................................'
  ]},
  {ink:{
    k:'#151328',a:'#492035',b:'#773233',c:'#ac4930',d:'#d66b29',
    e:'#f29329',f:'#ffbd31',g:'#ffde6d',h:'#fffee8',r:'#ff3e17',
    m:'#c03723',o:'#ffefa1',t:'#38b1a8',q:'#7afbe4'
  },rows:[
    '................................',
    '..............kkkkkkk...........',
    '..............kghhgdk...........',
    '..............kfgedak...........',
    '........kk....kefcbak...kkk.....',
    '.......kgfkkkkegdcbaakkkkgfk....',
    '......kghgkkdfgggggfedkkfeefk...',
    '.....kghgkeggfedccbbatqkfeebk...',
    '.....kggdefegfedbbaabctkecbbk...',
    '......kdogdcaaakgkkabcecebak....',
    '......kgecak.kgok.kaabddeakk....',
    '.....kcedak..kgfk..kabeedakk....',
    '..kkkgoeak..efgfgf..kabcdeakkk..',
    '.kghgdfdak.egooogff.kaabcakghfk.',
    '.khhfdebakggohgfeefgkkabcakgdek.',
    '.khgfdcbfeghoferrfoggfkabcbfedk.',
    '.kggdccbfdggferremgoffkabcbfddk.',
    '.kddbcdbakeggerrrmfgfkabcabdcbk.',
    '..kkkafdak.kdrrmmok.kabceabakk..',
    '.....kcfbabk.errek.kaabedakkk...',
    '......kdhgbak.kgk.kaabdeakkk....',
    '......khqtebakgggkaabdeackk.....',
    '.....kkeatcdbdcggcbfecabghfk....',
    '....kheecakcdeefeeeebakeffck....',
    '.....khgeekkaaccccbkakaceebk....',
    '......kecak..kdccbkkk.kbdck.....',
    '.......kkkk.kdeecbk....kkk......',
    '............kfgecbk.............',
    '............keddcbk.............',
    '............kccbbak.............',
    '............kkkkkkk.............',
    '................................'
  ]}
]

export function drawRelic(canvas,id){
  canvas.width=canvas.height=32
  const cut=cuts[id]
  if(!cut)return canvas
  const g=canvas.getContext('2d')
  for(const [y,row] of cut.rows.entries())for(let x=0;x<row.length;x++){
    if(row[x]==='.')continue
    g.fillStyle=cut.ink[row[x]]
    g.fillRect(x,y,1,1)
  }
  return canvas
}
