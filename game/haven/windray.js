// A Net Full of Stars · Crosswind · Longsword, four keys
// The Windray over Latch. The meter is 4/4, with one bar every 1,500 ms.
// The printed times follow the players' attacks on the stereo master.
// Each array is one bar, except for the last chord on the next downbeat.
const notes=[], phrases=[]
const tap=(time,lane)=>({time,lane})
const hold=(time,end,lane)=>({time,end,lane})
const pair=(time,a,b)=>[tap(time,a),tap(time,b)]
function phrase(start,name,voice,defense,...bars) {
  const first=notes.length
  for(const note of bars.flat(2)) notes.push({...note,defense})
  phrases.push({start,name,voice,defense,first,count:notes.length-first})
}

// Listen to the four clipped strings. Play their echo, then pick out the
// first, third and last splash of each dulcimer roll.
phrase(0, 'A tug on the line', 'Plucked strings and dulcimer', false,
  [tap(1501,1), tap(1686,2), tap(1876,0), tap(2063,1)],
  [tap(2998,3), tap(3186,1), tap(3372,2)],
  [tap(4499,0), tap(4685,2), tap(4873,1)]
)

// A five-note ascent returns twice per strain. Follow the high flourish
// back down, then use the same physical shape in each new gust.
phrase(5996, 'Taking the wind', 'Solo fiddle', false,
  [tap(5996,0), tap(6372,1), tap(6556,2), tap(6749,3), tap(7129,1)],
  [tap(7495,3), tap(8052,1), tap(8249,2), tap(8629,0)],
  [tap(9001,0), tap(9372,1), tap(9564,2), tap(9754,3), tap(10128,1)],
  [tap(10501,3), tap(10873,1), tap(11251,2), tap(11628,0)]
)

// The ray counters with a descending reply. Leave room to breathe
// after the low note before taking up the original fiddle figure.
phrase(11995, 'The first dive', 'Fiddle reply', true,
  [tap(11995,3), tap(12378,2), tap(12566,1), tap(12748,0), tap(13126,2)],
  [tap(13499,3), tap(13871,1), tap(14250,2), tap(14623,0)],
  [tap(14997,1), tap(15563,3), tap(15755,2), tap(16127,0)],
  [tap(16500,1), tap(16873,2), tap(17250,3), tap(17627,1)]
)

phrase(18011, 'Catch the updraft', 'Fiddle and frame drum', false,
  [tap(18011,0), tap(18382,1), tap(18555,2), tap(18754,3), tap(19121,1)],
  [tap(19503,3), tap(20056,1), tap(20253,2), tap(20628,0), tap(20812,2)],
  [tap(21004,0), tap(21378,1), tap(21553,2), tap(21743,3), tap(22121,1)],
  [tap(22500,3), tap(22882,1), tap(23255,2), tap(23627,0), tap(23815,1)]
)

// The first open jump catches the heavy low accent. Keep the hands
// separate through the quicker runs that follow.
phrase(24007, 'Glass floats', 'Low strings and dulcimer', false,
  [pair(24007,0,3), tap(24378,1), tap(24566,3), tap(24757,2), tap(24932,1), tap(25123,0)],
  [tap(25502,3), tap(25875,2), tap(26255,1), tap(26624,2), tap(26814,0)],
  [tap(27001,1), tap(27565,3), tap(27752,2), tap(27933,1), tap(28122,0), tap(28314,2)],
  [tap(28496,1), tap(28876,2), tap(29066,0), tap(29253,3), tap(29632,1)]
)

// Flute solo. The red sustains follow the high A, the answering high
// B-flat, and the long low D. Release onto the answering plucks.
phrase(30002, 'Under the silk', 'Flute over plucked strings', true,
  [hold(30002,30748,3)],
  [tap(31501,1), tap(31683,2), hold(32260,32629,3)],
  [hold(33016,34125,0)],
  [tap(34503,3), tap(34878,2), tap(35252,1), tap(35434,0), tap(35625,1)]
)

// Continue guarding. The last held tone leaves a free hand to parry
// a plucked accent on the other side of the keyboard.
phrase(36001, 'Shadow on the watch', 'Flute and viola', true,
  [tap(36001,0), tap(36184,1), hold(36756,37129,2)],
  [tap(37505,1), hold(38253,38630,3)],
  [tap(39005,2), hold(39376,40879,0), tap(39748,3)],
  [tap(41258,1), tap(41630,0)]
)

// The refrain grows a bass octave on both downbeats. Retain the
// original five-note ascent after adding the extra finger.
phrase(42005, 'A net full of stars', 'Strings and hand drum', false,
  [pair(42005,0,3), tap(42371,1), tap(42571,2), tap(42752,3), tap(43132,1)],
  [tap(43499,3), tap(43880,0), tap(44065,1), tap(44254,2), tap(44625,0), tap(44809,1)],
  [pair(44996,0,3), tap(45374,1), tap(45561,2), tap(45759,3), tap(46131,2)],
  [tap(46503,3), tap(46874,0), tap(47063,1), tap(47247,2), tap(47620,0)]
)

phrase(48006, 'Trailing sparks', 'High strings', false,
  [tap(48006,3), tap(48384,2), tap(48561,3), tap(48750,2), tap(48930,1), tap(49123,0), tap(49311,1)],
  [tap(49498,3), tap(49871,1), tap(50252,2), tap(50626,0)],
  [tap(50993,1), tap(51561,3), tap(51757,2), tap(51943,1), tap(52126,0), tap(52308,2)],
  [tap(52499,1), tap(52881,2), tap(53260,3), tap(53626,1)]
)

phrase(54003, 'The shoal turns', 'Fiddle and flute', false,
  [pair(54003,0,3), tap(54384,1), tap(54568,2), tap(54750,3), tap(55122,1)],
  [tap(55505,3), tap(55874,1), tap(56250,3), tap(56440,2), tap(56624,0), tap(56814,1)],
  [pair(57001,0,3), tap(57371,1), tap(57565,2), tap(57754,3), tap(58131,1)],
  [tap(58501,3), tap(58880,0), tap(59062,1), tap(59246,2), tap(59443,1), tap(59625,0), tap(59809,2)]
)

// The answer breaks away from its earlier cadence as the strings fall
// through the last two bars. Finish guarding on the low note.
phrase(59996, 'One last dive', 'Cello under rising strings', true,
  [tap(59996,3), tap(60374,2), tap(60561,3), tap(60748,2), tap(60935,1), tap(61129,0), tap(61310,1)],
  [tap(61493,3), tap(61869,1), tap(62051,0), tap(62248,2), tap(62623,1)],
  [tap(63003,3), tap(63552,2), tap(63752,1), tap(64118,0), tap(64304,2)],
  [tap(64497,1), tap(64869,3), tap(65248,2), tap(65627,0), tap(65811,1)]
)

// Let the run gather speed, pause through the sparkle and cut the net
// with a single two-handed accent. Only the hall rings after it.
phrase(65992, 'Skyward', 'High flute and tutti', false,
  [tap(65992,2), tap(66375,0), tap(66559,1), tap(66744,2), tap(66938,0), tap(67119,1), tap(67308,2)],
  [tap(67502,3), tap(67689,1), tap(67870,2), tap(68063,0), tap(68249,1), tap(68617,3)],
  [pair(69007,0,3)]
)

export const chart={
  id:'windray', version:1, keys:4, duration:79000,
  title:'A Net Full of Stars', artist:'Rhythm Haven', difficulty:'Crosswind',
  weapon:'longsword', staminaRatio:.76, bpm:160, beatMs:375, offset:0,
  tempoMap:[{time:0,bpm:160,meter:4,beatLength:375,inherited:false}],
  finalImpact:69007, phrases, notes
}
