// Linn • Paper rose faded by the sun, wheat-blonde curls, a worn plum band.
const palette={
  i:'#231327',h:'#672437',r:'#b55a29',s:'#f39836',t:'#ffc866',u:'#fff0a8',
  a:'#803a3e',b:'#c27958',c:'#e9aa6f',d:'#ffdb91',e:'#fff2c1',
  A:'#5c1741',B:'#a51f51',C:'#ef6381',F:'#fa394c',f:'#ff9290',
  m:'#a74b52',n:'#e68060',o:'#ffae84',p:'#ffd3ad',k:'#382446'
}
const skin='p'
// Chin and temples share the pivot of the full-body sprites. Close the
// eyes with a single two-pixel stroke at the bottom of each iris.
const row=s=>s.padEnd(32,'.')
const cel=(y,lines)=>[...Array(y).fill(''),...lines,...Array(32-y-lines.length).fill('')].map(row)
const blink=(base,near,far)=>{
  const copy=[...base]
  for(let y=19;y<=21;y++) {
    let s=base[y]
    for(const x of far?[near,far]:[near]){
      s=s.slice(0,x)+(y===21?'ii':skin+skin)+s.slice(x+2)
    }
    copy[y]=s
  }
  return copy
}
const crown=[
  '..............iiiii',
  '...........iiieeeddi',
  '..........ieeeeedddcii',
  '.........iedddddedddcci',
  '.........idccccccdddcbi',
  '........idddeeeeeddddci'
]
const front=cel(4,[
  ...crown,
  '......iiFFiCBBBBBBBBBAi',
  '.....iFFffFiAAAAAAAAAAABi',
  '...iiifFeuFCieddddddddddeii',
  '..ieeedFFfBbdccccccccddddddei',
  '..iccbbiAahrrhhhrhhhhabbbcci',
  '....iiihsstttsrssrrrsshi.ii',
  '.......rsttsttttssrssrhi',
  '......hrttssstssrhnhrshi',
  '......isstrsrhnhooonhrshi',
  '......irtshpipppppipphrsi',
  '......isthnpipppppipphsti',
  '......itshrpkpppppkpphsti',
  '......irsthpoppppppohrsri',
  '.......ihrthopppmppphshi',
  '......ihstthhoppppphrshi',
  '......ittshi.hoppph.ihrsi',
  '......irshi...ihhhi..irti',
  '.......hsti...imomi..ihti',
  '......itshi...........ihi',
  '......iri..............i',
  '.......i'
])
const quarter=cel(4,[
  ...crown,
  '........iCBiiFFiBBBBBAi',
  '......iiABiFFffFiAAAAAABi',
  '...iiiddCifFeuFCiedddddddei',
  '..ieedddeddFFfBbdcccccdddddei',
  '..iccbbbbaaiAahrrhhhrhaaabci',
  '....iiihsstttsrssrrrssrhi.ii',
  '.......rsttsssttttssrsshi',
  '......hrttsssttssstsrhsri',
  '......isstrsrsttrhhooohri',
  '......irtshonrspippppippi',
  '......isthnnhrspippppippi',
  '......itshrohrspkppppkppi',
  '......irsthnhhopppppppph',
  '.......ihrshihhoppppmpph',
  '.......istshi.ihoppppphi',
  '......istshi..immhoppphi',
  '......irshi...imomiihihsi',
  '.......hsti...imomi...iri',
  '......itshi............i',
  '......iri',
  '.......i'
])
const side=cel(4,[
  ...crown,
  '........iCBBBBiiFFiBBAi',
  '......iiABAAAiFFffFiAAABi',
  '...iiidddeeeifFeuFCieddddei',
  '..ieedddddddddFFfBbcccdddddei',
  '..iccbbbaahhrriAahrrhhhabbci',
  '....iiihsstttsrssrrrssrhi.ii',
  '.......rsttsssttttssrsshi',
  '......hrttsssttssstsrhsri',
  '......isstrsrstthrsponhri',
  '......irtshonrhshpppippi',
  '......isthnnhrsshpppippi',
  '......itshrohrsthpppkppoi',
  '......irsthnhhrshooppppi',
  '.......ihrshihirhopppmpi',
  '.......istshi.immhoppph',
  '......istshi..imomhppi',
  '......irshi...imomihhi',
  '.......hsti...imomi',
  '......itshi',
  '......iri',
  '.......i'
])
const turn=cel(4,[
  ...crown,
  '........iCBBBBBBBiiFFii',
  '......iiABAAAAAAiFFffFiBi',
  '...iiidddeeeeeeifFeuFCieddi',
  '..ieeddddddddcccccFFfBbddddei',
  '..iccbbbaahhrrrrrhriAahabbci',
  '....iiihsstttsrssrrrssrhi.ii',
  '.......rsttsssttttssrsshi',
  '......hrttsssttssstsrhsri',
  '......isstrsrsttstrrhrsri',
  '......irtsttttssrshotphsi',
  '......isthrssstrrshnnrhsi',
  '......itstssrstsrshnrsthi',
  '......irstthrssrhhrshhshi',
  '.......ihrshhrshihirtsri',
  '.......istshiihimmihrti',
  '......istshi..imomistshi',
  '......irshi...imomiihrsi',
  '.......hsti...imomi.irsi',
  '......itshi...........i',
  '......iri',
  '.......i'
])
const back=cel(4,[
  ...crown,
  '........iCBBBBBBBBBBiiF',
  '......iiABAAAAAAAAAAiFFfi',
  '...iiidddeeeeeeeeeeifFeuFCi',
  '..ieeddddddddcccccccFFfBbddi',
  '..iccbbbaahhrrrrrhrriAahbbci',
  '....iiihsstttsrssrrrsshi.ii',
  '.......rsttsssttttssrshi',
  '......hrttsssttssstsrrshi',
  '......isstrsrsttstrrssrsi',
  '......irtsttttssrsttstshi',
  '......isthrssstrrssrssthi',
  '......itstssrstsrshrssthi',
  '......irstthrssrhhrshhshi',
  '.......ihrshhrshihirtsri',
  '......ihstthhiihiiihrshi',
  '......ittshi..imomiiihrsi',
  '......irshi...imomi..irti',
  '.......hsti...imomi..ihti',
  '......itshi...........ihi',
  '......iri..............i',
  '.......i'
])
const blinkFront=blink(front,12,18)
const blinkQuarter=blink(quarter,16,21)
const blinkSide=blink(side,19)
export default {palette,frames:{front,quarter,side,turn,back,blinkFront,blinkQuarter,blinkSide}}
