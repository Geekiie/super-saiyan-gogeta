// When the River Held Its Breath · Undertow · Longsword, four keys
// The Dredger, below the Dry Bell. One 4/4 bar every 5/3 seconds.
// Integer milliseconds on the original 48 kHz master. Rests carry
// across phrases, including the pause in the middle of the score.
const notes=[],phrases=[]
const tap=(time,lane)=>({time,lane})
const hold=(time,end,lane)=>({time,end,lane})
const pair=(time,a,b)=>[tap(time,a),tap(time,b)]
function phrase(start,name,voice,defense,...bars){
  const first=notes.length
  for(const note of bars.flat(2))notes.push({...note,defense})
  phrases.push({start,name,voice,defense,first,count:notes.length-first})
}

// Wait a bar for the horn. Each returning three-stroke cell starts with
// the string, lifts on the rim, then drops into the heavy drum.
phrase(0, 'Below the sill', 'Horn and drum', false,
  [tap(1675,1), tap(1884,2), tap(2092,3), tap(2509,1), tap(2926,2)],
  [tap(3335,3), tap(3551,1), tap(3760,2), tap(4175,0), tap(4592,1)],
  [tap(5008,0), tap(5217,2), tap(5425,1), tap(5842,3), tap(6259,2)]
)

phrase(6675, 'The second horn', 'Horn response', true,
  [tap(6675,0), tap(6884,1), tap(7093,2), tap(7508,3), tap(7924,1)],
  [tap(8341,3), tap(8550,2), tap(8759,0), tap(9175,1), tap(9593,3)],
  [tap(10008,0), tap(10217,1), tap(10426,2), tap(10842,3), tap(11259,1)],
  [tap(11675,2), tap(11884,0), tap(12093,1), tap(12508,3), tap(12925,2)]
)

// The bow takes over. First learn its four strokes without the brass,
// then catch both hands together as the orchestra opens out.
phrase(13336, 'Into the race', 'String ostinato', false,
  [tap(13336,0), tap(13561,1), tap(13753,2), tap(13963,3), tap(14168,1), tap(14587,0)],
  [tap(15003,2), tap(15214,3), tap(15421,1), tap(15630,0), tap(15835,2), tap(16253,3)],
  [tap(16672,0), tap(16876,1), tap(17086,2), tap(17294,3), tap(17502,1), tap(17918,0)],
  [tap(18335,2), tap(18757,1), tap(18961,3), tap(19168,2), tap(19376,0), tap(19585,1), tap(19793,2)]
)

phrase(20002, 'Iron shoals', 'Strings and struck bronze', false,
  [pair(20002,0,3), tap(20419,1), tap(20626,2), tap(20835,3), tap(21044,1), tap(21251,2), tap(21460,0)],
  [tap(21669,3), tap(22086,2), tap(22294,1), tap(22502,0), tap(22710,2), tap(22919,1)],
  [pair(23335,0,3), tap(23753,1), tap(23960,2), tap(24169,3), tap(24377,1), tap(24586,2), tap(24795,0)],
  [tap(25002,3), tap(25420,2), tap(25626,1), pair(25835,0,3), tap(26043,2), tap(26252,1), tap(26460,3)]
)

// The shovel pushes back through the same ascending figure. Wait for
// the gong at the end of the fourth bar before the counterstroke.
phrase(26668, 'Shovel and spine', 'Low brass and strings', true,
  [pair(26668,1,2), tap(27085,3), tap(27293,1), tap(27501,0), tap(27710,2), tap(27918,1), tap(28128,3)],
  [tap(28334,0), tap(28752,1), tap(28960,2), tap(29168,3), tap(29378,1), tap(29585,2), tap(29793,0)],
  [tap(30001,3), tap(30210,2), tap(30418,1), tap(30628,0), tap(30834,2), tap(31043,3), tap(31252,1), tap(31460,2)],
  [tap(31668,0), tap(31875,3), tap(32084,1), tap(32293,2), pair(32501,0,3), tap(32711,1), tap(32918,2), tap(33127,3)]
)

phrase(33334, 'The mill answers', 'High brass and strings', false,
  [pair(33334,1,2), tap(33752,0), tap(33961,3), tap(34167,2), tap(34377,1), tap(34585,0), tap(34794,2)],
  [tap(35001,3), tap(35210,1), tap(35418,2), tap(35627,0), tap(35834,3), tap(36044,1), tap(36252,2), tap(36460,0)],
  [pair(36667,1,2), tap(37085,3), tap(37293,0), tap(37501,1), tap(37710,2), tap(37918,3), tap(38127,1)],
  [tap(38335,0), tap(38541,2), tap(38751,1), tap(38959,3), tap(39168,0), tap(39379,2), tap(39585,1), tap(39793,3)]
)

// Stay on the quavers until the little upward flick of the last bow.
// The very last drum hit belongs to the next phrase.
phrase(40001, 'The last tooth', 'String climb and tutti', true,
  [pair(40001,1,2), tap(40212,3), tap(40418,1), tap(40626,0), tap(40834,2), tap(41043,1), tap(41252,3), tap(41461,2)],
  [tap(41668,0), tap(41875,1), tap(42084,2), tap(42295,3), tap(42501,1), tap(42710,2), pair(42918,0,3), tap(43127,1)],
  [tap(43335,3), tap(43542,2), tap(43752,0), tap(43961,1), tap(44168,3), tap(44376,2), tap(44585,1), tap(44793,0)],
  [tap(45001,2), tap(45212,3), tap(45418,0), tap(45626,1), tap(45835,3), tap(46044,0), tap(46149,2), tap(46251,1), tap(46464,3)]
)

// The pulse continues under the cor anglais. Here the reed leads the
// beat. Follow the changes of pitch and hold until the player breathes.
phrase(46669, 'Out of the deep', 'Cor anglais', false,
  [pair(46669,1,2), tap(47075,0), tap(47580,1), tap(48175,2)],
  [hold(48410,49505,3), tap(49815,0)],
  [hold(50070,50805,2), tap(50955,1), tap(51575,0)],
  [tap(51750,1), hold(52580,52910,2)]
)

phrase(53344, 'A voice through chalk', 'Cor anglais response', true,
  [hold(53840,54905,0), tap(54255,2)],
  [tap(55070,3), tap(55355,2), tap(55690,1), tap(55895,0), tap(56170,2), tap(56360,1)],
  [hold(56695,57585,0)],
  [tap(58425,2), hold(59245,59875,3)]
)

// Let the surface settle. Listen for the low swelling string, then
// keep one finger down until the bass rises back into the light.
phrase(60025, 'A held breath', 'Double bass swell', true,
  [hold(63500,66315,1)]
)

phrase(66684, 'First light', 'Reed and plucked bass', false,
  [tap(66684,0), tap(67120,1), tap(67540,2), tap(68175,3)],
  [hold(68375,69110,2), tap(68855,0), tap(69353,1), tap(69673,3)],
  [hold(70035,70770,2), tap(71001,0)],
  [tap(71725,1), tap(72265,3), tap(72555,2), tap(73010,1)]
)

// Five times across the next three phrases the drums answer in the
// same short-short-long figure. The third sound is on the last offbeat.
phrase(73314, 'Count the clappers', 'Drum and reed', false,
  [hold(73475,74630,0), tap(74210,2), tap(74900,3)],
  [tap(75340,2), tap(75625,1), pair(75831,0,3), tap(76040,1), tap(76457,2)],
  [hold(76690,77575,0), tap(77935,3)],
  [tap(78395,1), pair(79164,0,3), tap(79372,1), tap(79788,2)]
)

phrase(80018, 'Reel in the line', 'Low strings and drum', true,
  [hold(80035,80875,0), tap(81190,3)],
  [tap(81705,1), tap(82135,2), pair(82497,0,3), tap(82705,1), tap(83123,2)],
  [tap(83400,0), tap(83885,2), tap(84240,1), tap(84580,3)],
  [tap(85065,1), tap(85455,2), pair(85831,0,3), tap(86040,1), tap(86456,2)]
)

phrase(86680, 'On the third knock', 'Rising orchestra', false,
  [tap(86710,0), tap(87130,2), tap(87570,1), tap(87890,3)],
  [tap(88335,1), tap(88765,2), pair(89166,0,3), tap(89374,1), tap(89789,2)],
  [tap(89998,0), hold(89998,91234,3), tap(90920,1)],
  [pair(91665,1,2), tap(92499,0), tap(92718,2), tap(92925,0), tap(93128,3)]
)

// The pickup is a sixteenth early. The second time around, the
// pickup comes on the other side of the bar line. Keep the horns apart
// from the descending violin figure.
phrase(93232, 'Daybreak at the gate', 'Horns and high strings', false,
  [pair(93232,1,2), tap(93753,0), tap(93959,1), tap(94166,2), tap(94792,3)],
  [tap(94999,0), tap(95432,1), tap(95833,2), tap(96042,3), tap(96251,1), tap(96458,0)],
  [pair(96666,1,2), tap(97292,3), tap(97499,2), tap(97917,1), tap(98127,3)],
  [tap(98333,0), tap(98544,1), tap(98751,2), tap(98961,3), tap(99166,1), tap(99375,3), tap(99480,0), tap(99587,2), tap(99792,1)]
)

phrase(100001, 'The chain drum', 'Fiddle over brass', true,
  [pair(100001,0,3), tap(100209,2), tap(100419,0), tap(100625,1), tap(100833,3), tap(101042,2), tap(101251,0), tap(101460,1)],
  [tap(101665,3), tap(101877,1), tap(102084,2), tap(102291,0), tap(102500,3), tap(102711,1), tap(102916,2), tap(103124,0)],
  [pair(103332,1,2), tap(103543,0), tap(103745,3), tap(103959,1), tap(104167,2), tap(104376,0), tap(104481,3), tap(104583,1), tap(104688,2), tap(104792,0)],
  [tap(105000,3), tap(105207,1), tap(105417,2), tap(105625,0), tap(105833,3), tap(106042,1), tap(106147,2), tap(106251,0), tap(106458,3)]
)

phrase(106694, 'Twenty-three aboard', 'Horn fanfare', false,
  [tap(106772,1), tap(106875,2), tap(107085,0), tap(107292,1), tap(107503,2), tap(108185,3)],
  [tap(108365,0), tap(108800,1), tap(109376,3), tap(109481,2), tap(109584,1), tap(109792,0)],
  [hold(110000,110800,1), tap(110000,2), tap(110378,3), tap(111250,0), tap(111460,3)],
  [tap(111667,0), tap(111878,1), tap(112076,2), tap(112293,3), tap(112500,1), tap(112710,3), tap(112814,0), tap(112917,2), tap(113125,1)]
)

// The string climb breaks off for the last brass chord. Let it ring.
phrase(113333, 'Unship the chain', 'Full orchestra', false,
  [pair(113333,0,3), tap(113542,2), tap(113750,0), tap(113959,1), tap(114168,3), tap(114375,2), tap(114584,0), tap(114792,1)],
  [tap(115001,3), tap(115210,1), tap(115417,2), tap(115626,0), tap(115832,3), tap(116042,1), tap(116147,2), tap(116250,0), tap(116458,3)],
  [pair(116667,1,2), tap(116874,0), tap(117084,3), tap(117292,1), tap(117500,2), tap(117710,0), tap(117814,3), tap(117918,1), tap(118023,2), tap(118126,0)],
  [tap(118333,3), tap(118542,1), tap(118750,2), tap(119166,0), tap(119375,1), tap(119583,3), tap(119791,2), pair(119999,0,3)]
)

export const chart={
  id:'dredger', version:1, keys:4, duration:129000,
  title:'When the River Held Its Breath', artist:'Rhythm Haven', difficulty:'Undertow',
  weapon:'longsword', staminaRatio:.8, bpm:144, beatMs:60000/144, offset:0,
  tempoMap:[{time:0,bpm:144,meter:4,beatLength:60000/144,inherited:false}],
  finalImpact:119999, phrases, notes
}
