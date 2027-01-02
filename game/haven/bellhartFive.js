// A Bell Beneath the Reeds • five keys. Each cell is one attack on the
// corresponding four-key clock. Digits together are a simultaneous chord.
// The thumb (2) keeps its voice when a phrase or the entire stance changes.
const parts={
  longsword:{
    difficulty:'Tollgate',
    rows:[
      // Brass ticks out of the reeds at 1.504 s. Answer each of the first
      // three bass strokes with a bell, then climb right over the bridge.
      ['2  0 3 2  4 1 2  0 3 2','2  1 4 2  3 0 2  1 4 2'],
      ['0 1 2 3 4 3 1','1 0 2 3 4 3 0'],
      ['4 3 2 1 0 1 3','3 4 2 1 0 1 4'],
      ['0 1 2 3 4 3 1 2  4 3 0 1  2 4 3 0','1 0 2 3 4 3 0 2  3 4 1 0  2 3 4 1'],
      // High sustained pickup at 30.521 s. The thumb rings until the low
      // answer at 31.525 s, then leaves both hands free for the horn reply.
      ['1 4  3 0  1 4  3 2','0 3  4 1  0 3  4 2'],
      ['3 0  1 4','4 1  0 3'],
      ['13 4 0  3 1 2 0 3','04 3 1  4 0 2 1 4'],
      // Hear the middle stroke of each three-three-two group under the
      // returning melody. Keep that displaced pulse through the last parry.
      ['0 2 4  3 2 1  04 2 1  4 2 0','1 2 3  4 2 0  13 2 0  3 2 1'],
      ['4 2 1  0 2 3','3 2 0  1 2 4'],
      ['13 4 2 0  1 4 0 13','04 3 2 1  0 3 1 04']
    ]
  },
  hammer:{
    difficulty:'Bellfounder',
    rows:[
      // Play the weight of the frame drum. The thumb catches one mallet
      // of the jump, and plays the middle pluck of the fiddle response.
      ['2  04 1 3 1  24 3 0 3  12 4 0','2  13 0 4 0  23 4 1 4  02 3 1'],
      ['04 1 2 3  04 13','13 0 2 4  13 04'],
      ['04 3 2 1  04 13','13 4 2 0  13 04'],
      ['04 1 2 3 04 13 2  13 4 23 0  14 2 0 13','13 0 2 4 13 04 2  04 3 24 1  03 2 1 04'],
      ['04 1 1  13 4 4  02 14 14  03 03 2','13 0 0  04 3 3  12 03 03  14 14 2'],
      ['2 04 04  2 13 13','2 13 13  2 04 04'],
      ['04 1 1 2  04 13 0 4 4 3 2','13 0 0 2  13 04 1 3 3 4 2'],
      // A pair of repeated strikes rocks from side to side around a fixed
      // pivot. Open both hands on the snare double and land on three keys.
      ['04 1 1  13 4 4  02 02 3  24 24 0','13 0 0  04 3 3  12 12 4  23 23 1'],
      ['02 02 3  24 24 1','12 12 4  23 23 0'],
      ['024 13 04 04  13 4 0 123','123 04 13 13  04 3 1 024']
    ]
  },
  daggers:{
    difficulty:'Skimming',
    rows:[
      // Answer the sparkling pickup, then slip between hands on the
      // eighth-note ornaments. The blade returns to the center at rest.
      ['2 4 0 3 2 1  4 2 0 3  1 2 4 0','2 3 1 4 2 0  3 2 1 4  0 2 3 1'],
      ['3 0 2 4  1 3 0 4 2','4 1 2 3  0 4 1 3 2'],
      ['1 4 2 0 3  1 4 0 2','0 3 2 1 4  0 3 1 2'],
      ['3 1 4 2 0  3 1 4 2 0  3 1 4 2  0 3 1 4','4 0 3 2 1  4 0 3 2 1  4 0 3 2  1 4 0 3'],
      // The bells come in *between* the horn attacks, every two seconds.
      ['0 2 3 1 4 0  3 2 1 4 0  1 2 3 0 4  1 2 3 0 4','1 2 4 0 3 1  4 2 0 3 1  0 2 4 1 3  0 2 4 1 3'],
      ['4 2 0 3 1  0 2 4 1 3','3 2 1 4 0  1 2 3 0 4'],
      ['1 4 0 2 3  1 4 0 2 3 1 4','0 3 1 2 4  0 3 1 2 4 0 3'],
      ['0 3 2 4 1 3  0 4 2 1 3 0  4 0 2 1 3  4 1 2 3 0 4',
       '1 4 2 3 0 4  1 3 2 0 4 1  3 1 2 0 4  3 0 2 4 1 3'],
      ['1 4 0 3 2 1  3 0 4 1 2 3','0 3 1 4 2 0  4 1 3 0 2 4'],
      ['4 1 3 0 4 2 1 3  0 4 0 13','3 0 4 1 3 2 0 4  1 3 1 04']
    ]
  }
}

function check(ok) {
  if(!ok)throw new RangeError('Expected a four-key Bellhart part.')
}

export function arrangeFive(chart){
  check(chart?.id==='bellhart' && (chart.version===1||chart.version===2) && chart.keys===4 &&
    chart.duration===66000 && chart.finalImpact===(chart.version===2?55012:55034) && !chart.local &&
    typeof chart.weapon==='string' && Object.hasOwn(parts,chart.weapon) &&
    Array.isArray(chart.phrases) && chart.phrases.length===10 &&
    Array.isArray(chart.notes) && chart.notes[0]?.time===(chart.version===2?1512:1504) &&
    chart.notes.at(-1)?.time===chart.finalImpact && Array.isArray(chart.tempoMap))
  const {weapon,seed}=chart
  const generated=seed!=null
  check(generated ? Number.isInteger(seed) && seed>=0 && seed<=0xffffffff &&
    chart.algorithmVersion===1 && chart.practice===true :
    weapon==='longsword' && !chart.practice && chart.algorithmVersion==null)
  const part=parts[weapon]
  // Read the stance from the existing opening stroke. In the first two
  // parts variant B opens on the opposite hand. The daggers always open
  // on the same hand. Reuse the motif choices without rolling a new seed.
  const right=chart.notes[0].lane>=2
  const mirror=right!==(weapon!=='daggers' && chart.phrases[0]?.variant===1)
  const notes=[]
  for(const [i,phrase] of chart.phrases.entries()){
    check(phrase?.first===notes.length && (generated ? phrase.variant===0 || phrase.variant===1 : phrase.variant==null))
    const cells=part.rows[i][generated?phrase.variant:0].split(/ +/)
    for(const cell of cells){
      const first=chart.notes[notes.length]
      check(first && first.time>(notes.at(-1)?.time??-1))
      for(let j=0;j<cell.length;j++){
        const n=chart.notes[notes.length]
        check(n?.time===first.time)
        const lane=mirror ? 4-Number(cell[cell.length-1-j]) : Number(cell[j])
        notes.push({...n,lane})
      }
    }
    check(notes.length===phrase.first+phrase.count)
  }
  check(notes.length===chart.notes.length)
  return {...chart,difficulty:part.difficulty,keys:5,notes,
    phrases:chart.phrases.map(p=>({...p})),tempoMap:chart.tempoMap.map(t=>({...t}))}
}
