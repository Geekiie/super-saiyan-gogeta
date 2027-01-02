// A Bell Beneath the Reeds · Prelude · Longsword, four keys
// Time zero is the first sample of the 66 s master. The grid describes
// meter. The actual notes follow recorded attacks, including the pull
// ahead of the second fiddle entrance and the offbeat bells in the coda.
const tap = (time, lane) => ({time, lane})
const hold = (time, end, lane) => ({time, lane, end})
const pair = (time, left, right) => [tap(time,left),tap(time,right)]
const notes = []
const phrases = []

function phrase(start, name, voice, defense, ...bars) {
  const first = notes.length
  for (const note of bars.flat(2)) notes.push({...note, defense})
  phrases.push({start, name, voice, defense, first, count:notes.length-first})
}

// Four bars of drums and bells. Let the player hear a complete drum/bell
// exchange before joining. Introduce one hand at a time, then widen.
phrase(0, 'The first toll', 'Frame drum and handbell', false,
  [tap(1504,1)],
  [tap(2012,2), tap(2522,1), tap(3520,2)],
  [tap(4013,0), tap(4524,2), tap(5526,1)],
  [tap(6049,3), tap(6525,1), tap(7518,2)]
)

// The rising gesture belongs to the keeper. The stag answers in reverse,
// leaving a short breath before each change of initiative.
phrase(8024, 'Across the water', 'Solo fiddle', false,
  [tap(8024,0), tap(8517,1), tap(9026,2), tap(9506,3)],
  [tap(10018,2), tap(10520,1), tap(11044,0)]
)
phrase(12020, 'Antlers lowered', 'Fiddle response', true,
  [tap(12020,3), tap(12537,2), tap(13025,1), tap(13523,0)],
  [tap(14045,1), tap(14532,2), tap(15024,3)]
)

// Return the same finger pattern on the repeated melodic pickup. Walk
// the two inner lanes through the extra bell accents in the answer.
phrase(15959, 'Second crossing', 'Fiddle and bells', false,
  [tap(15959,0), tap(16472,1), tap(17029,2), tap(17535,3)],
  [tap(18021,2), tap(18551,1), tap(19062,0), tap(19543,2)],
  [tap(20014,1), tap(20519,2), tap(21038,3), tap(21512,1)],
  [tap(22023,2), tap(22526,1), tap(23030,0), tap(23518,3)]
)

// A bowed tone runs to the bright offbeat. Releases have their own
// audible accents and initially occupy the hands alone.
phrase(24021, 'Brass on the wind', 'Horn and bowed strings', false,
  [hold(24021,24766,1), tap(25513,3)],
  [hold(26032,26765,2), tap(27524,0)],
  [hold(28026,28770,1), tap(29547,3)],
  [tap(30020,2), hold(30521,31525,0)]
)
phrase(32009, 'The hart returns', 'Horn response', true,
  [hold(32009,32741,2), tap(33497,0)],
  [hold(34000,34752,1), tap(35515,3)]
)

// Two hands strike the first heavy downbeat. The following snare
// pickup introduces a single pair of alternating eighth notes.
phrase(35999, 'Whitewater', 'Drum and strings', false,
  [pair(35999,1,2), tap(36774,3), tap(37525,0)],
  [tap(38031,2), tap(38522,1), tap(39015,3), tap(39511,0), tap(39757,2)]
)

// The melody returns over the displaced three-three-two pulse. Keep
// the hands apart on the chords and mirror the last two answers.
phrase(40003, 'A bell beneath the reeds', 'Full ensemble', false,
  [tap(40003,0), tap(40761,1), tap(41529,3)],
  [tap(42003,2), tap(42792,1), tap(43529,0)],
  [pair(43996,0,3), tap(44766,2), tap(45510,1)],
  [tap(46020,3), tap(46778,2), tap(47502,0)]
)
phrase(48028, 'Last parry', 'Brass and bells', true,
  [tap(48028,3), tap(48785,1), tap(49276,2)],
  [tap(50004,0), tap(50773,2), tap(51269,1)]
)
phrase(51995, 'Unbound', 'Orchestral cadence', false,
  [pair(51995,1,2), tap(52765,3), tap(53269,0), tap(53520,2)],
  [tap(53998,1), tap(54499,3), tap(54769,0), pair(55034,1,2)]
)

export const firstEdition = {
  id:'bellhart', version:1, keys:4, duration:66000,
  title:'A Bell Beneath the Reeds', artist:'Rhythm Haven', difficulty:'Prelude',
  // Keep the first encounter forgiving without altering timing grades.
  weapon:'longsword', staminaRatio:.70, bpm:120, beatMs:500, offset:12,
  tempoMap:[{time:12, bpm:120, meter:4, beatLength:500, inherited:false}],
  finalImpact:55034, phrases, notes
}

// Edition 2 keeps the fingerings but follows the recorded band's straight
// eighths. Keep the first edition intact for rooms already playing at deploy.
const onBeat=t=>12+250*Math.round((t-12)/250)
export const chart={
  ...firstEdition,version:2,
  notes:notes.map(n=>({...n,time:onBeat(n.time),...(n.end!=null&&{end:onBeat(n.end)})})),
  phrases:phrases.map(p=>({...p,start:p.start===0?0:onBeat(p.start)})),
  finalImpact:onBeat(firstEdition.finalImpact)
}
