// A score is a sequence of authored fingerings. The sampler chooses whole
// phrases before play. Each weapon has one attack clock across all seeds.
// Each space-separated cell consumes an attack or release from the score.
// Digits together form a chord. "~" releases the previous note, "-" rests.
// For overlapping parts, suffix lane digits with [ to hold or ] to lift.
// "0[3 1 02" is invalid as lane 0 is still held. "0[3 1 0]2" works.
export const weapons = Object.freeze(['longsword','hammer','daggers'])
export const algorithmVersion = 1

// Additional attacks were selected by ear and measured on the 48 kHz master.
// The base chart already contains the six bowed releases. Those become
// separate drum or bell attacks in the percussion and treble arrangements.
const scores = {
  longsword: {
    difficulty:'Prelude',
    layers:['Frame drum and handbell','Solo fiddle','Fiddle response','Fiddle and bells',
      'Horn and bowed strings','Horn response','Drum and strings','Full ensemble',
      'Brass and bells','Orchestral cadence'],
    extras:{},
    patterns:[
      ['1  2 0 3  1 3 0  2 0 3', '2  0 3 1  2 1 3  0 2 0'],
      ['0 1 2 3  2 1 0', '0 2 1 3  1 2 0'],
      ['3 2 1 0  1 2 3', '3 1 2 0  2 1 3'],
      ['0 1 2 3  2 1 0 2  1 2 3 1  2 1 0 3', '0 2 1 3  1 2 0 3  2 1 3 2  0 1 2 0'],
      ['1 ~ 3  2 ~ 0  1 ~ 3  2 0 ~', '0 ~ 2  3 ~ 1  0 ~ 2  3 1 ~'],
      ['2 ~ 0  1 ~ 3', '3 ~ 1  0 ~ 2'],
      ['12 3 0  2 1 3 0 2', '03 1 2  0 3 1 0 3'],
      ['0 1 3  2 1 0  03 2 1  3 2 0', '1 3 2  0 2 3  12 0 3  1 0 2'],
      ['3 1 2  0 2 1', '2 0 3  1 3 0'],
      ['12 3 0 2  1 3 0 12', '03 2 1 3  0 2 1 03']
    ]
  },
  hammer: {
    difficulty:'Anvil',
    limits:{minFingerGap:225,maxJack:2},
    layers:['Frame drum','Low strings','Low string response','Drum and low strings',
      'Bass accents','Drum response','Snare pickup','Drum and brass',
      'Brass response','Tutti strikes'],
    // Low pizzicato between the bells. The short snare doubles at 37–39 s
    // introduce deliberate repeated fingers before the last pair of blows.
    extras:{0:[3034,5025],6:[37015,38759,39248]},
    patterns:[
      ['1  03 2 3 2  03 1 0 1  12 3 0', '2  12 3 2 3  12 0 1 0  03 2 1'],
      ['03 1 2 1  03 - 03', '12 0 3 0  12 - 12'],
      ['03 2 1 2  03 - 03', '12 3 0 3  12 - 12'],
      ['03 1 2 1  03 - 03 2  12 3 12 0  03 0 3 12', '12 0 3 0  12 - 12 3  03 1 03 1  12 2 0 03'],
      ['03 1 1  12 3 3  03 12 12  03 03 2', '12 0 0  03 2 2  12 03 03  12 12 1'],
      ['2 03 03  1 12 12', '3 12 12  0 03 03'],
      ['03 1 1 2  03 12 0 3 3 1 2', '12 0 0 3  12 03 1 2 2 0 2'],
      ['03 1 1  12 3 3  03 03 2  12 12 0', '13 0 0  02 3 3  12 12 0  03 03 2'],
      ['03 03 1  12 12 3', '02 02 1  13 13 2'],
      ['013 12 03 03  12 2 1 023', '023 03 12 12  03 1 2 013']
    ]
  },
  daggers: {
    difficulty:'Quickstep',
    layers:['Handbell pickups','Fiddle ornaments','Fiddle response','High strings',
      'Bell runs','Bell response','Snare roll','High fiddle and bells',
      'Upper strings','Rapid cadence'],
    // Hear the rising bell subdivision through the sustained horns, then
    // follow the returning fiddle between the heavier three-three-two hits.
    extras:{
      0:[3034,3773,5025,7757],1:[10274,11532],2:[13784,15510],3:[16220,19761],
      4:[24508,24999,25262,26515,27015,28531,29021,30774,31025],
      5:[32488,32986,34515,35012],6:[36528,37015,38759,39248],
      7:[40511,41264,41753,42544,43029,43287,44504,45277,46509,47017,47259],
      8:[48511,49022,49563,50524,51013,51516],9:[52269,52551,53013,53794]
    },
    patterns:[
      ['1  3 0 2 1 3  0 2 1 3  0 2 1 3', '0  2 1 3 1 2  0 3 1 2  0 2 1 3'],
      ['0 2 1 3  1 2 0 3 1', '1 3 0 2  0 3 1 2 0'],
      ['3 1 2 0 3  1 3 0 2', '2 0 3 1 2  0 2 1 3'],
      ['0 2 1 3 1  2 0 3 1 2  0 3 1 3  0 2 1 3', '1 3 0 2 0  3 1 2 0 2  1 2 0 3  1 3 0 2'],
      ['0 2 1 3 0 2  1 3 0 2 1  3 1 2 0 3  1 3 0 2 1', '1 3 0 2 1 3  0 2 1 3 0  2 0 3 1 2  0 2 1 3 0'],
      ['3 1 2 0 3  1 3 0 2 1', '2 0 3 1 2  0 2 1 3 0'],
      ['0 2 1 3 0  2 1 3 0 3 1 2', '1 3 0 2 1  3 0 2 1 2 0 3'],
      ['0 2 1 3 1 2  0 3 1 2 0 3  1 2 0 3 1  3 0 2 1 3 0',
       '1 3 0 2 0 3  1 2 0 3 1 2  0 3 1 2 0  2 1 3 0 2 1'],
      ['3 0 2 1 3 0  2 1 3 0 2 1', '2 1 3 0 2 1  3 0 2 1 3 0'],
      ['3 1 2 0 3 1 2 0  2 1 3 12', '2 0 3 1 2 0 3 1  3 0 2 03']
    ]
  }
}

// Across the water, Antlers lowered and Second crossing share a choice.
// This keeps the call, its reflected answer and the reprise connected.
// Eight authored decisions plus a mirrored stance yield 512 paths.
const bellhart = {
  id:'bellhart', version:1, keys:4, scores,
  motifs:[0,1,1,1,2,3,4,5,6,7], mirror:true,
  limits:{minFingerGap:400,minGap:200,maxChord:3,peakNps:6,maxJack:0,
    peakStrain:2.1,handImbalance:.08,maxLaneShare:.35}
}

// Keep the original additions available for in-flight and saved v1 rounds.
// All three weapon arrangements use the same eighth-note grid in edition 2.
const steadyHart={...bellhart,version:2,scores:Object.fromEntries(
  Object.entries(scores).map(([name,part])=>[name,{...part,extras:Object.fromEntries(
    Object.entries(part.extras).map(([section,marks])=>[section,marks.map(t=>12+250*Math.round((t-12)/250))])
  )}])
)}

// A Net Full of Stars. Two related themes return above a changing
// bass part. Preserve their connection, and let the last dive depart
// from both themes when the orchestra descends into the final run.
const windrayScores = {
  longsword: {
    difficulty:'Crosswind',
    // The four statements of the ascent use the same turn of the wrist.
    patterns:[
      ['1 2 0 1  3 1 2  0 2 1',
       '2 3 0 2  3 0 1  0 3 2'],
      ['0 1 2 3 1  3 1 2 0  0 1 2 3 1  3 1 2 0',
       '0 2 1 3 1  3 0 2 1  0 2 1 3 1  3 0 2 1'],
      ['3 2 1 0 2  3 1 2 0  1 3 2 0  1 2 3 1',
       '3 1 2 0 1  2 0 3 1  2 3 1 0  2 1 3 0'],
      ['0 1 2 3 1  3 1 2 0 2  0 1 2 3 1  3 1 2 0 1',
       '0 2 1 3 1  3 0 2 1 2  0 2 1 3 1  3 0 2 0 1'],
      ['03 1 3 2 1 0  3 2 1 2 0  1 3 2 1 0 2  1 2 0 3 1',
       '03 2 3 1 2 0  2 1 3 1 0  2 3 1 2 0 1  2 1 3 2 0'],
      ['3 ~  1 2 3 ~  0 ~  3 2 1 0 1',
       '2 ~  0 1 3 ~  1 ~  2 1 0 3 2'],
      ['0 1 2 ~  1 3 ~  2 0[ 3  0] 1 0',
       '1 2 3 ~  0 2 ~  1 3[ 0  3] 1 0'],
      ['03 1 2 3 1  3 0 1 2 0 1  03 1 2 3 2  3 0 1 2 0',
       '03 2 1 3 1  3 1 0 2 0 1  03 2 1 3 2  3 1 0 2 1'],
      ['3 2 3 2 1 0 1  3 1 2 0  1 3 2 1 0 2  1 2 3 1',
       '3 1 3 1 2 0 1  2 0 3 1  2 3 1 2 0 1  2 1 3 0'],
      ['03 1 2 3 1  3 1 3 2 0 1  03 1 2 3 1  3 0 1 2 1 0 2',
       '03 2 1 3 1  3 0 3 2 0 1  03 2 1 3 1  3 1 0 2 1 0 2'],
      ['3 2 3 2 1 0 1  3 1 0 2 1  3 2 1 0 2  1 3 2 0 1',
       '3 1 3 1 2 0 1  2 0 1 3 0  3 1 2 0 1  3 2 1 2 3'],
      ['2 0 1 2 0 1 2  3 1 2 0 1 3  03',
       '0 1 2 3 0 2 1  3 0 1 2 1 3  12']
    ]
  },
  hammer: {
    difficulty:'Breakwater',
    limits:{minFingerGap:180,maxChord:3,maxJack:2,peakNps:9,peakStrain:2.65},
    layers:['Inside the floats','Frame drum','Bowed bass','Low drum and octave',
      'Low strings and snare','Muffled drum','Bow strikes','Frame drum reprise',
      'Bowed bass reprise','Downbeat and rim','Bass cadence','Drum and tutti'],
    // Play the low drum. Collect each quick pair on one finger, then
    // double the answering bass string with the other hand. Rest through
    // most of the delicate plucked line under the flute.
    extras:{
      1:[8814,11057],
      2:[13308,14802,15373],
      3:[19879],
      4:[26073,27378],
      5:[31313,32830],
      8:[51378],
      9:[56065],
      10:[60184,63187,63369]
    },
    patterns:[
      ['12 - 3 1  03 - 03  12 - 12',
       '03 - 0 2  12 - 12  03 - 03'],
      ['03 1 - 12 3  03 - 12 0 3  12 0 - 03 2  12 3 3 12 03',
       '12 0 - 03 2  12 - 03 1 2  03 1 - 12 3  03 2 2 03 12'],
      ['03 1 - 12 2 0  12 2 03 12 3  12 0 0 - 12  2 1 03 2',
       '12 3 - 03 0 2  03 1 12 03 1  03 2 2 - 03  1 2 03 1'],
      ['03 1 - 12 3  03 1 - 12 0 0  12 0 - 03 2  12 3 03 1 -',
       '12 0 - 03 2  12 0 - 03 1 1  03 1 - 12 3  03 2 12 0 -'],
      ['12 0 0 12 - 2  03 1 1 03 12 -  03 1 1 03 - 12 -  03 12 - 03 2',
       '03 1 1 03 - 3  12 0 0 12 03 -  12 2 2 03 - 12 -  12 03 - 12 3'],
      ['03 - 1  2 - 12 - 3  0 -  12 03 1 1 2',
       '12 - 2  1 - 03 - 0  3 -  03 12 2 2 1'],
      ['12 - 03 1  2 03 1  03 2 12  12 2 0',
       '03 - 12 0  3 12 0  12 3 03  03 3 1'],
      ['03 1 - 12 3  03 2 2 03 1 -  12 0 - 03 2  12 3 3 12 03',
       '12 0 - 03 2  12 3 3 12 0 -  03 1 - 12 3  03 2 2 03 12'],
      ['03 1 - 12 - 2 -  03 2 03 03  12 0 0 12 - 03 -  2 1 03 2',
       '12 3 - 03 - 0 -  12 1 12 12  03 2 2 03 - 12 -  1 2 03 1'],
      ['03 1 - 12 3  03 2 2 03 - 12 -  12 0 - 03 2  12 3 3 12 - 03 -',
       '12 0 - 03 2  12 1 1 03 - 12 -  03 1 - 12 3  03 2 2 03 - 12 -'],
      ['12 3 0 - 03 - 1 -  12 3 3 12 03  03 1 2 - 12 03 -  1 1 12 3 -',
       '03 1 2 - 12 - 3 -  03 1 1 03 12  12 3 0 - 03 12 -  2 2 03 0 -'],
      ['03 1 1 2 - 03 -  12 - 03 03 12 3  012',
       '12 3 3 0 - 12 -  03 - 12 12 03 0  123']
    ]
  },
  daggers: {
    difficulty:'Spindrift',
    limits:{minGap:90,peakStrain:2.3},
    layers:['Pizzicato and rolls','Fiddle ornaments','Upper fiddle reply','Fiddle and snare',
      'Dulcimer and strings','Treble plucks','Answering plucks','High strings and rim',
      'Flute ornaments','Violin and reed','High fiddle cascade','Flute flourish'],
    // Trace both five-stroke dulcimer rolls within the opening seconds.
    // High strings follow, trading hands at the eighth-note pulse,
    // with breathing space at phrase endings and beneath the flute.
    extras:{
      0:[3093,3280,4592,4781],
      1:[6939,7312,7877,8434,8814,9188,9931,10314,10681,11057,11437,11805],
      2:[12194,12933,13308,13684,14064,14436,14802,15373,15939,16308],
      3:[18936,19305,19879,20440,21192,21934,22322,22691,23065,23440],
      4:[24181,25308,26073,26437,27193,27378,29445],
      5:[30192,31123,31313,31872,32830,33380,33757,34311,34685,35057,35817],
      6:[36376,37875,38436,38808,39185,39935,40122,40310,40505,40686,41065,41444],
      7:[42182,42946,43319,44438,45184,45938,46316,46692,47447,47810],
      8:[48190,49685,50058,50439,50810,51183,51378,52688],
      9:[54192,54941,55310,56065,57191,57937,58307,58684],
      10:[60184,61691,62803,63187,63369,64680,65059],
      11:[66190,68442,68807]
    },
    patterns:[
      ['1 2 0 3  0 2 1 3 0  3 1 2 0 3',
       '0 3 1 2  1 3 0 2 1  2 0 3 1 2'],
      ['0 2 1 3 1 2 0  3 1 2 0 2 1 3  0 3 0 2 1 3 1 2  0 3 1 2 1 3 0 2',
       '1 3 0 2 0 3 1  2 0 3 1 3 0 2  1 2 1 3 0 2 0 3  1 2 0 3 0 2 1 3'],
      ['1 3 1 2 0 3 0 2  1 3 0 2 1 2 0 3  1 2 0 3 1 3 0  2 1 3 0',
       '0 2 1 3 0 2 0 3  0 3 1 2 0 3 1 3  0 2 1 3 0 2 1  3 1 2 0'],
      ['0 2 1 3 1 2 0  3 1 2 0 2 1 3  0 3 0 2 1 3 1 2  0 2 1 3 1 2 0 3',
       '1 3 0 2 0 3 1  2 0 3 1 3 0 2  1 2 1 3 0 2 0 3  1 3 0 2 0 3 1 2'],
      ['1 3 1 2 0 3 0 2  1 3 0 2 1 3 0  2 1 3 0 3 1 2 0  2 1 3 0 2 1',
       '1 2 0 3 1 3 0 2  0 2 1 3 1 2 0  3 0 2 1 2 0 3 1  3 0 3 1 2 0'],
      ['3 1 2 0 3  1 2 0 3 0 2  1 3 0 2 1  3 1 2 0 2 1 3 0',
       '2 0 3 1 2  0 3 1 2 1 3  0 2 1 3 0  2 0 3 1 3 0 2 1'],
      ['2 1 3 0 2  0 2 1 3 0 3  1 3 0 2 1 2 0  3 0 2 1 3 1 2',
       '3 0 2 1 3  1 3 0 2 1 2  0 2 1 3 0 3 1  2 1 3 0 2 0 3'],
      ['0 3 0 2 1 3 1 2  0 3 1 2 0 2 1  3 0 3 1 2 0 2 1  3 0 2 1 2 0 3 1',
       '1 2 1 3 0 2 0 3  1 2 0 3 1 3 0  2 1 2 0 3 1 3 0  2 1 3 0 3 1 2 0'],
      ['3 1 3 0 2 1 2 0  3 1 2 0 3 0 2 1  3 0 2 1 3 1 2 0  3 1 2 0 2',
       '2 1 3 0 2 1 2 0  2 0 3 1 2 1 3 0  2 1 3 0 2 0 3 1  3 0 2 1 3'],
      ['0 3 0 2 1 3 1 2  0 3 1 2 0 2 1  3 0 3 1 2 0 2 1  3 0 2 1 3 0 3 1',
       '1 2 1 3 0 2 0 3  1 2 0 3 1 3 0  2 1 2 0 3 1 3 0  2 1 3 0 2 1 2 0'],
      ['3 1 3 0 2 1 2 0  3 1 2 0 2 1 3  1 3 0 2 1 3 0  2 0 3 1 2 0 3',
       '2 0 2 1 3 0 3 1  2 0 3 1 3 0 2  0 2 1 3 0 2 1  3 1 2 0 3 1 2'],
      ['0 2 1 3 0 2 1 3  1 2 0 3 0 2 1 3  12',
       '1 3 0 2 1 3 0 2  0 3 1 2 1 3 0 2  03']
    ]
  }
}
const windray = {
  id:'windray', version:1, keys:4, scores:windrayScores,
  motifs:[0,1,2,1,3,4,5,1,2,1,6,7], mirror:true,
  limits:{minFingerGap:340,minGap:170,maxChord:2,peakNps:7,maxJack:0,
    peakStrain:2.25,handImbalance:.06,maxLaneShare:.33}
}

// The Dredger. Each cell addresses the union of score attacks and releases
// plus the selected instrument's measured pickups. Both voices leave the
// breath at 60 s open. Link the two brass calls to their final responses.
const dredger={
  id:'dredger',version:1,keys:4,mirror:true,
  motifs:[0,0,1,1,2,2,2,3,3,4,4,5,5,5,6,7,6,7],
  limits:{minFingerGap:410,minGap:95,maxChord:2,peakNps:7,maxJack:0,
    peakStrain:2.1,handImbalance:.04,maxLaneShare:.29},
  scores:{
    longsword:{
      difficulty:'Undertow',
      patterns:[
        ['1 2 3 1 2  3 1 2 0 1  0 2 1 3 2',
         '0 1 2 0 3  2 1 3 0 2  1 3 0 2 1'],
        ['0 1 2 3 1  3 2 0 1 3  0 1 2 3 1  2 0 1 3 2',
         '0 2 1 3 0  3 1 2 0 3  0 2 1 3 0  3 1 2 0 2'],
        ['0 1 2 3 1 0  2 3 1 0 2 3  0 1 2 3 1 0  2 1 3 2 0 1 2',
         '0 2 1 3 0 1  3 1 2 0 3 2  0 2 1 3 0 1  3 0 2 1 3 0 2'],
        ['03 1 2 3 1 2 0  3 2 1 0 2 1  03 1 2 3 1 2 0  3 2 1 03 2 1 3',
         '03 1 3 2 0 3 1  2 0 3 1 0 2  03 1 3 2 0 3 1  2 0 1 03 2 0 3'],
        ['12 3 1 0 2 1 3  0 1 2 3 1 2 0  3 2 1 0 2 3 1 2  0 3 1 2 03 1 2 3',
         '12 0 2 3 1 0 2  1 3 0 2 1 3 0  2 1 3 0 2 1 3 0  2 1 3 2 03 1 0 3'],
        ['12 0 3 2 1 0 2  3 1 2 0 3 1 2 0  12 3 0 1 2 3 1  0 2 1 3 0 2 1 3',
         '12 3 0 1 3 2 0  1 3 0 2 1 3 2 0  12 3 0 2 1 3 0  2 0 3 1 2 0 1 3'],
        ['12 3 1 0 2 1 3 2  0 1 2 3 1 2 03 1  3 2 0 1 3 2 1 0  2 3 0 1 3 0 2 1 3',
         '12 0 2 3 1 0 2 3  1 0 3 2 0 1 03 2  0 3 1 2 0 3 2 1  3 2 1 0 2 3 1 0 3'],
        ['12 0 1 2  3 ~ 0  2 ~ 1 0  1 2 ~',
         '12 3 2 1  0 ~ 3  1 ~ 2 3  0 1 ~'],
        ['0[ 2 0]  3 2 1 0 2 1  0 ~  2 3 ~',
         '1[ 3 1]  2 3 0 1 3 0  1 ~  3 2 ~'],
        ['1 ~',
         '0 ~'],
        ['0 1 2 3  2[ 0 2] 1 3  2 ~ 0  1 3 2 1',
         '2 0 3 1  3[ 1 3] 0 2  1 ~ 3  0 2 1 3'],
        ['0[ 2 0] 3  2 1 03 1 2  0 ~ 3  1 03 1 2',
         '1[ 3 1] 2  0 3 12 0 3  1 ~ 2  3 12 0 3'],
        ['0 ~ 3  1 2 03 1 2  0 2 1 3  1 2 03 1 2',
         '1 ~ 2  3 0 12 0 3  1 3 0 2  3 0 12 0 3'],
        ['0 2 1 3  1 2 03 1 2  03[ 1 3]  12 0 2 0 3',
         '1 3 0 2  3 0 12 0 3  12[ 0 2]  03 1 2 0 3'],
        ['12 0 1 2 3  0 1 2 3 1 0  12 3 2 1 3  0 1 2 3 1 3 0 2 1',
         '12 0 2 1 3  1 0 3 1 2 0  12 3 1 2 0  3 1 0 2 1 0 3 2 1'],
        ['03 2 0 1 3 2 0 1  3 1 2 0 3 1 2 0  12 0 3 1 2 0 3 1 2 0  3 1 2 0 3 1 2 0 3',
         '03 1 3 0 2 1 3 0  2 3 1 0 2 3 1 0  12 3 0 2 1 3 0 2 1 3  0 2 1 3 0 2 1 3 0'],
        ['1 2 0 1 2 3  0 1 3 2 1 0  1[2 3 1] 0 3  0 1 2 3 1 3 0 2 1',
         '1 2 0 3 1 2  0 2 1 3 0 2  0[3 1 0] 2 0  3 1 0 2 1 0 3 2 1'],
        ['03 2 0 1 3 2 0 1  3 1 2 0 3 1 2 0 3  12 0 3 1 2 0 3 1 2 0  3 1 2 0 1 3 2 03',
         '03 1 3 0 2 1 3 0  2 3 1 0 2 3 1 0 3  12 3 0 2 1 3 0 2 1 3  0 2 1 3 0 2 1 03']
      ]
    },
    hammer:{
      difficulty:'Pile Driver',
      layers:[
        'Kettle drum','Second drum','Low strings','Struck bronze',
        'Trombone pairs','Horns and drum','Low brass stabs',
        'Reed accents','Reed answer','Bass bookends','Plucked bass',
        'Bass drum','Bronze and drum','Tutti knocks',
        'Horns','Chain drum','Returning horns','Final tutti'
      ],
      limits:{minFingerGap:180,maxChord:3,maxJack:2,peakNps:11,peakStrain:2.8},
      extras:{
        4:[26881,28543],
        5:[33541,36879],
        10:[67688,71305,73118],
        11:[76247,79599],
        12:[82917,86222],
        13:[89602],
        14:[94377,95203,97728],
        16:[108560,111063]
      },
      patterns:[
        ['0 12 3 03 1  3 12 0 03 2  0 12 3 03 1',
         '1 03 2 12 3  2 03 1 12 0  1 03 2 12 3'],
        ['0 12 3 03 1  3 12 0 03 2  0 12 3 03 1  3 12 0 03 2',
         '1 03 2 12 3  2 03 1 12 0  1 03 2 12 3  2 03 1 12 0'],
        ['03 1 1 - 12 3  03 2 2 - 12 0  03 1 1 - 12 3  03 1 1 03 2 2 1',
         '12 0 0 - 03 2  12 3 3 - 03 1  12 0 0 - 03 2  12 0 0 12 3 3 0'],
        ['03 1 - 12 3 3 1  03 2 - 03 1 12  03 1 - 12 3 3 1  03 2 - 03 1 12 03',
         '12 0 - 03 2 2 0  12 3 - 12 0 03  12 0 - 03 2 2 0  12 3 - 12 0 03 12'],
        ['12 0 0 - 12 - 03 1  03 2 2 - 03 - 12 12  03 1 1 - 03 - 12 3  12 3 3 - 12 - 03 03',
         '03 1 1 - 03 - 12 0  12 3 3 - 12 - 03 03  12 0 0 - 12 - 03 2  03 2 2 - 03 - 12 12'],
        ['12 0 0 - 12 - 03 1  03 2 2 - 03 - 12 12  03 1 1 - 03 - 12 12  03 2 2 - 03 - 12 12',
         '03 1 1 - 03 - 12 0  12 3 3 - 12 - 03 03  12 0 0 - 12 - 03 03  12 3 3 - 12 - 03 03'],
        ['03 1 1 - 03 1 03 12  03 2 2 - 03 1 03 03  12 3 3 - 12 0 03 1  03 1 1 - 03 2 - 03 12',
         '12 0 0 - 12 0 12 03  12 3 3 - 12 0 12 12  03 2 2 - 03 1 12 0  12 0 0 - 12 3 - 12 03'],
        ['03 2 - 0  3 1 -  03 1 - 3  0 2 1',
         '03 1 - 3  0 2 -  12 3 - 0  3 1 2'],
        ['0 2 -  03 1 - 2 - 0  12 3  0 12 3',
         '3 1 -  03 2 - 1 - 3  12 0  3 12 0'],
        ['12 03',
         '03 12'],
        ['03 1 - 2 0  3 1 - 03 1  2 - 03 0  12 3 - 1 2',
         '03 2 - 1 3  0 2 - 03 2  1 - 03 3  12 0 - 2 1'],
        ['03 1 2 -  03 2 12 03 1 03  12 0 3  12 03 12 3 12',
         '12 0 3 -  12 3 03 12 0 12  03 1 2  03 12 03 2 03'],
        ['03 1 2  03 2 12 03 1 03  12 0 3 -  12 0 03 12 3 12',
         '12 0 3  12 3 03 12 0 12  03 1 2 -  03 1 12 03 2 03'],
        ['03 2 1 3  12 0 03 12 3 12  03 1 3  012 03 1 1 3',
         '12 3 0 2  03 1 12 03 2 03  12 0 2  013 12 0 0 3'],
        ['12 - 0 12 3 1  03 2 2 03 1 03 12  03 1 03 - 2 2  03 1 1 - 03 2 - 12 03',
         '12 - 0 12 3 1  12 3 3 12 0 12 03  12 0 12 - 3 3  12 0 0 - 12 3 - 03 12'],
        ['12 3 3 - 12 0 0 2  03 1 1 - 03 2 03 12  03 1 1 - 03 2 - 12 - 03  12 0 03 1 12 0 - 03 12',
         '03 2 2 - 03 1 1 3  12 0 0 - 12 3 12 03  12 0 0 - 12 3 - 03 - 12  03 1 12 0 03 1 - 12 03'],
        ['03 - 2 2 03 3  12 3 0 12 - 03 12  03 1 03 2 12 03  12 3 3 - 12 0 - 03 12',
         '12 - 3 3 12 2  03 2 1 03 - 12 03  12 0 12 3 03 12  03 2 2 - 03 1 - 12 03'],
        ['03 1 1 - 03 2 2 1  03 2 2 - 03 1 - 12 03  12 0 0 - 12 3 - 03 - 12  03 1 1 03 12 12 03 012',
         '12 0 0 - 12 3 3 0  12 3 3 - 12 0 - 03 12  03 1 1 - 03 2 - 12 - 03  12 0 0 12 03 03 12 013']
      ]
    },
    daggers:{
      difficulty:'Riptide',
      layers:[
        'Horn pickups','Horn echoes','High strings','Fiddle run',
        'String pickups','Upper strings','Violin climb',
        'Cor anglais','Cor anglais answer','Bass swell','Reed ornaments',
        'Reed and violin','Running strings','Clapper echoes',
        'Violin pickups','Fiddle run','Violin answer','String climb'
      ],
      limits:{minFingerGap:305,peakNps:10,peakStrain:2.45},
      extras:{
        0:[2785,3090,4800],
        1:[8095,8985,9390,9815],
        2:[14377,14795,16062,16474,17725,18126,18544],
        3:[20212,21878,23546,25211,26148,26564],
        4:[26881,26981,28543,28856,29690,29899,30316,30523,31981,32190],
        5:[33541,33857,34482,34690,35523,35732,36564,36879,37189,38023,38232,39690,39899],
        6:[40314,40523,41151,41565,41982,42190,42815,43024,43647,43858,44482,44690,45314,45524,45732,45943,46354],
        10:[67800,70415,71365,72040],
        11:[73795,74370,76247,76855,77205,78625,79599],
        12:[80505,81440,82917,83600,84365,85275,86222],
        13:[86935,87340,88532,88905,89602,90285,92284],
        14:[93855,94273,94377,95105,95203,96148,96852,97064,97728,98023,98648,98858,99273,99688],
        15:[100314,100523,100940,101146,101771,101981,102190,102604,102815,103440,103649,104063,104274,104897,105106,105315,105521,105938,106563],
        16:[106983,107398,107900,108560,109140,110628,111147,112173,112602],
        17:[113647,113856,114278,114481,115105,115939,116772,117188,117605,118231,118854]
      },
      patterns:[
        ['0 2 1 3 0 2 1  3 1 2 0 3 1  2 0 3 1 2',
         '1 3 0 2 0 3 1  2 0 3 1 2 1  3 0 2 1 3'],
        ['0 2 1 3 1 2  0 2 1 3 1 2 0 3  1 3 0 2 1  2 0 3 1 3',
         '1 3 0 2 0 3  1 3 0 2 0 3 1 2  0 2 1 3 0  3 1 2 0 2'],
        ['0 2 1 3 1 2 0 3  1 3 0 2 0 3 1 2  0 2 1 3 1 2 0 3  1 2 0 3 0 2 1 3',
         '1 2 0 3 0 2 1 3  0 3 1 2 1 3 0 2  1 2 0 3 0 2 1 3  0 2 1 3 1 2 0 3'],
        ['0 2 1 3 0 3 1 2  0 3 1 2 0 2 1  3 1 2 0 3 0 2 1  3 0 2 1 3 0 2 1 3 1',
         '1 2 0 3 1 3 0 2  1 3 0 2 1 2 0  3 0 2 1 3 1 2 0  3 1 2 0 3 1 2 0 3 0'],
        ['2 0 3 1 3 0 2 1 2  0 3 1 2 0 3 1 2 0 3 1  2 0 3 1 2 0 3 1 3 0  2 0 3 1 2 0 3 1 2 0',
         '2 0 3 1 2 0 3 1 3  0 2 1 3 0 2 1 3 0 2 1  3 0 2 1 3 0 2 1 2 0  3 0 2 1 3 0 2 1 3 0'],
        ['3 1 2 0 3 1 2 0 3 1 2  0 3 1 2 0 3 1 2 0 3 1  2 0 3 1 2 0 3 1 2 0 3  1 2 0 3 1 2 0 3 1 2',
         '2 1 3 0 2 1 3 0 2 1 3  0 2 1 3 0 2 1 3 0 2 1  3 0 2 1 3 0 2 1 3 0 2  1 3 0 2 1 3 0 2 1 3'],
        ['0 3 1 2 0 3 1 2 0 3 1 2  0 2 1 3 0 2 1 3 0 2 1 3  0 3 1 2 0 3 1 2 0 3 1 2  0 2 1 3 0 2 1 3 0 2 1 3 0 2',
         '0 2 1 3 0 2 1 3 0 2 1 3  0 3 1 2 0 3 1 2 0 3 1 2  0 2 1 3 0 2 1 3 0 2 1 3  0 3 1 2 0 3 1 2 0 3 1 2 0 3'],
        ['0 2 1 3  0 2 1  3 1 2 0  3 0 2',
         '1 2 0 3  1 2 0  3 0 2 1  3 1 2'],
        ['0 2 1  3 1 2 0 3 1  2 0  3 1 2',
         '1 2 0  3 0 2 1 3 0  2 1  3 0 2'],
        ['1 ~',
         '0 ~'],
        ['0 2 1 3 0  3 1 2 0 3  1 2 0 3 1  2 0 3 1 2',
         '0 3 1 2 0  2 1 3 0 2  1 3 0 2 1  3 0 2 1 3'],
        ['0 2 1 3 0 2  1 3 0 2 1 3  0 2 1 3 0  2 0 3 1 2 0',
         '1 3 0 2 1 3  0 2 1 3 0 2  1 3 0 2 1  3 1 2 0 3 1'],
        ['3 1 2 0 3  1 2 0 3 1 2  0 3 1 2 0 3  1 2 0 3 1 2 0',
         '3 0 2 1 3  0 2 1 3 0 2  1 3 0 2 1 3  0 2 1 3 0 2 1'],
        ['3 1 2 0 3 1  2 0 3 1 2 0 3 1  2 0 3 1  2 0 3 1 2 0',
         '2 0 3 1 2 0  3 1 2 0 3 1 2 0  3 1 2 0  3 1 2 0 3 1'],
        ['3 1 2 0 3 1 2 0  3 1 2 0 3 1 2 0 3  1 2 0 3 1 2 0 3 1  2 0 3 1 2 0 3 1 2 0 3 1 2',
         '2 1 3 0 2 1 3 0  2 1 3 0 2 1 3 0 2  1 3 0 2 1 3 0 2 1  3 0 2 1 3 0 2 1 3 0 2 1 3'],
        ['0 3 1 2 0 3 1 2 0 3 1 2  0 2 1 3 0 2 1 3 0 2 1 3 0  2 1 3 0 2 1 3 0 2 1 3 0 2 1 3  0 2 1 3 0 2 1 3 0 2 1 3 0 2',
         '1 3 0 2 1 3 0 2 1 3 0 2  1 2 0 3 1 2 0 3 1 2 0 3 1  2 0 3 1 2 0 3 1 2 0 3 1 2 0 3  1 2 0 3 1 2 0 3 1 2 0 3 1 2'],
        ['1 3 0 2 1 3 0 2 1  3 1 2 0 3 1 2 0  3 0 2 1 3 0 2  1 3 0 2 1 3 0 2 1 3 0',
         '1 2 0 3 1 2 0 3 1  2 1 3 0 2 1 3 0  2 0 3 1 2 0 3  1 2 0 3 1 2 0 3 1 2 0'],
        ['2 0 3 1 2 0 3 1 2 0 3 1  2 1 3 0 2 1 3 0 2 1 3  0 2 1 3 0 2 1 3 0 2 1 3 0 2  1 3 0 2 1 3 0 2 03',
         '2 1 3 0 2 1 3 0 2 1 3 0  2 0 3 1 2 0 3 1 2 0 3  1 2 0 3 1 2 0 3 1 2 0 3 1 2  0 3 1 2 0 3 1 2 13']
      ]
    }
  }
}

// Integer-only, one bit per motif. The odd multiplier permutes the first
// nine bits so shorter recipes can be audited by enumerating 0..511.
// Longer songs draw subsequent words from a deterministic 32-bit LCG.
function decisions(seed,last) {
  const words=[]
  for (let i=0;i<=last;i+=9) {
    const folded=seed ^ (seed>>>9) ^ (seed>>>18) ^ (seed>>>27)
    const word=(folded*313+101)&511
    words.push(word ^ (word>>>5))
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
  }
  return index=>(words[Math.floor(index/9)]>>>(index%9))&1
}

function check(ok,reason) {
  if (!ok) throw new RangeError(reason)
}

export function arrange(chart,{weapon='longsword',seed=0}={}) {
  check(weapons.includes(weapon),'Choose a supported weapon.')
  if(chart?.id==='dredger') {
    check(chart.version===1 && chart.keys===4 && chart.duration===129000 &&
      chart.weapon==='longsword' && chart.notes?.length===408 && chart.phrases?.length===dredger.motifs.length &&
      chart.finalImpact===119999 && chart.finalImpact===chart.notes.at(-1)?.time && !chart.practice && !chart.local,
      'Use the original four-key Dredger chart for this arrangement.')
    return compileArrangement(chart,dredger,{weapon,seed})
  }
  if(chart?.id==='windray') {
    check(chart.version===1 && chart.keys===4 && chart.duration===79000 &&
      chart.weapon==='longsword' && chart.notes?.length===214 && chart.phrases?.length===windray.motifs.length &&
      chart.finalImpact===69007 && chart.finalImpact===chart.notes.at(-1)?.time && !chart.practice && !chart.local,
      'Use the original four-key Windray chart for this arrangement.')
    return compileArrangement(chart,windray,{weapon,seed})
  }
  check(chart?.id==='bellhart' && (chart.version===1||chart.version===2) && chart.keys===4 && chart.duration===66000 &&
    chart.weapon==='longsword' && chart.notes?.length===90 && chart.phrases?.length===bellhart.motifs.length &&
    chart.finalImpact===chart.notes.at(-1)?.time && !chart.practice && !chart.local,
    'Use the original four-key Bellhart chart for this arrangement.')
  return compileArrangement(chart,chart.version===2?steadyHart:bellhart,{weapon,seed})
}

// These are authoring limits for practice. A mapper can set a song-wide
// budget and narrower or wider constraints for each weapon.
const defaults={minFingerGap:105,minGap:40,maxChord:7,peakNps:20,maxJack:4,
  peakStrain:4,handImbalance:.4,maxLaneShare:.5}
function limitsFor(recipe,score) {
  const limits={...defaults,...recipe.limits,...score.limits}
  for (const [key,value] of Object.entries(limits)) {
    check(Object.hasOwn(defaults,key) && Number.isFinite(value) && value>=0,
      'Invalid practice limit '+key+'.')
    if (key==='handImbalance' || key==='maxLaneShare') check(value<=1,'Use a ratio from zero to one.')
  }
  return limits
}

function cellsFor(options,variant,keys) {
  const paths=Array.isArray(options)?options:[options]
  check(paths.length===1 || paths.length===2,'Write one or two fingerings per phrase.')
  const rows=Array.from(paths,path=>{
    check(typeof path==='string' && path.trim(),'Missing fingering.')
    const cells=path.trim().split(/\s+/)
    const held=new Map(), rhythm=[], actions=[]
    for (const [i,cell] of cells.entries()) {
      const row=[]
      actions.push(row)
      if (cell==='-') {rhythm.push('-');continue}
      if (cell==='~') {
        check(i>0 && /^\d$/.test(cells[i-1]),'A release must follow a single press.')
        actions[i-1][0].tail=i
        rhythm.push('~')
        continue
      }
      let previous=-1, heads=0
      const releases=[]
      for (let j=0;j<cell.length;j++) {
        const lane=Number(cell[j])
        check(lane<keys && lane>previous,'Use distinct ascending lane digits within the key count.')
        previous=lane
        if (cell[j+1]===']') {
          j++
          const head=held.get(lane)
          check(head,'Release an active hold in the same lane.')
          head.tail=i
          held.delete(lane)
          releases.push(head.start)
          continue
        }
        check(!held.has(lane),'A press overlaps a held lane.')
        const action={start:i,lane}
        if (cell[j+1]==='[') {
          j++
          heads++
          held.set(lane,action)
        }
        row.push(action)
      }
      rhythm.push([row.length,heads,...releases.sort((a,b)=>a-b)].join(','))
    }
    check(!held.size,'Release every held lane before the phrase ends.')
    return {actions,rhythm:rhythm.join('|')}
  })
  check(rows.length===1 || rows[0].rhythm===rows[1].rhythm,
    'Keep chord sizes, holds and rests identical across variants.')
  return (rows[variant]??rows[0]).actions
}

// Compile the entire chart before playback, never one phrase at a time.
// A JSON recipe binds to chart id, version and key count. Each phrase has
// a motif index and one fixed fingering or two alternatives. Reuse an index
// to link the decisions of a call and response. See bellhart above.
export function compileArrangement(chart,recipe,{weapon=chart?.weapon,seed=0}={}) {
  check(Number.isInteger(seed) && seed>=0 && seed<=0xffffffff,'Seed must be an unsigned 32-bit integer.')
  check(typeof chart?.id==='string' && !!chart.id && chart.id===recipe?.id &&
    Number.isSafeInteger(chart.version) && chart.version>0 && chart.version===recipe.version &&
    chart.keys===recipe.keys && chart.algorithmVersion==null && chart.seed==null,
    'Use the original chart and version for this recipe.')
  check(typeof weapon==='string' && !!weapon && recipe.scores && Object.hasOwn(recipe.scores,weapon),
    'Choose a supported weapon.')
  const source=analyze(chart)
  check(source.valid,source.errors[0])
  const {motifs}=recipe, score=recipe.scores[weapon]
  check(Array.isArray(chart.phrases) && Array.isArray(motifs) && motifs.length>0 &&
    motifs.length<=5000 && chart.phrases.length===motifs.length &&
    Array.isArray(score?.patterns) && score.patterns.length===motifs.length &&
    Array.from(motifs).every(m=>Number.isInteger(m) && m>=0 && m<5000),
    'Assign a motif and fingering to every phrase.')
  check(Number.isFinite(chart.duration) && Array.isArray(chart.tempoMap) && chart.tempoMap.length,
    'Use a timed chart with a tempo map.')
  const limits=limitsFor(recipe,score)
  const mirrorBit=Math.max(...motifs)+1
  const pick=decisions(seed,mirrorBit)
  const mirrored=recipe.mirror && pick(mirrorBit)
  const notes=[], phrases=[]
  let next=0, finalImpact=0
  for (const [index,phrase] of chart.phrases.entries()) {
    check(phrase && phrase.first===next && Number.isInteger(phrase.count) && phrase.count>0,
      'Invalid phrase boundaries.')
    const {first,count,start}=phrase
    const defense=!!phrase.defense
    next+=count
    const until=chart.phrases[index+1]?.start??chart.duration
    const extra=score.extras?.[index]??[]
    check(Array.isArray(extra) && extra.every(t=>Number.isFinite(t) && t>=start && t<until),
      'Additional attacks must be inside the phrase.')
    const anchors=new Set(extra)
    for (const n of chart.notes.slice(first,first+count)) {
      check(!!n.defense===defense,'Defense changes must coincide with phrase boundaries.')
      anchors.add(n.time)
      if (n.end!=null) anchors.add(n.end)
    }
    const times=[...anchors].sort((a,b)=>a-b)
    const options=score.patterns[index]
    const variant=Array.isArray(options) && options.length===2 ? pick(motifs[index]) : 0
    const cells=cellsFor(options,variant,chart.keys)
    check(cells.length===times.length && Number.isFinite(start) && (index || start===0) &&
      times[0]>=start && times.at(-1)<until,
      'The attacks in '+phrase.name+' have changed. Review the arrangement.')
    const offset=notes.length
    for (const [i,row] of cells.entries()) {
      const time=times[i]
      // Emit chords in ascending lane order, including after reflection.
      if (mirrored) row.reverse()
      for (const {lane,tail} of row) {
        const note={time,lane:mirrored ? chart.keys-1-lane : lane,defense}
        if (tail!=null) note.end=times[tail]
        finalImpact=Math.max(finalImpact,note.end??time)
        notes.push(note)
      }
    }
    check(notes.length>offset,'Each playable phrase needs at least one note.')
    phrases.push({...phrase,first:offset,count:notes.length-offset,variant,voice:score.layers?.[index]??phrase.voice})
  }
  check(next===chart.notes.length,'Incomplete score.')
  const result={...chart,phrases,notes,weapon,seed,algorithmVersion,practice:true,finalImpact,
    difficulty:score.difficulty??chart.difficulty,tempoMap:chart.tempoMap.map(point=>({...point}))}
  const {valid,errors,metrics:m}=analyze(result)
  check(valid,errors[0])
  const [left,right]=m.handLoads
  const within={
    minFingerGap:(m.minFingerGap??Infinity)>=limits.minFingerGap,
    minGap:(m.minGap??Infinity)>=limits.minGap,
    maxChord:m.maxChord<=limits.maxChord,
    peakNps:m.peakNps<=limits.peakNps,
    maxJack:m.maxJack<=limits.maxJack,
    peakStrain:m.peakStrain<=limits.peakStrain,
    handImbalance:Math.abs(left-right)<=limits.handImbalance*m.judgements,
    maxLaneShare:m.laneLoads.every(n=>n<=limits.maxLaneShare*m.judgements)
  }
  for (const [key,ok] of Object.entries(within))
    check(ok,'This path exceeds the practice limits for '+key+'.')
  return result
}

// Consecutive tap rows up to 300 ms apart can form a short repeat here.
// Count every repeated pair separately. 01 -> 012 -> 12 repeats two
// different chords, while only the middle finger plays a three-note jack.
// Release-only rows don't interrupt a run, but a hold head never extends it.
function trackRepeats(keys,metrics) {
  const lengths=new Uint32Array(1<<keys), starts=new Float64Array(1<<keys)
  let previous=0, priorTime=-Infinity
  return (time,mask)=>{
    const overlap=Math.round((time-priorTime)*1000)<=300000 ? mask&previous : 0
    function extend(bits,chord) {
      if ((bits&overlap)!==bits) {
        lengths[bits]=1
        starts[bits]=time
        return
      }
      const count=++lengths[bits]
      if (chord && count>metrics.maxChordJack) {
        metrics.maxChordJack=count
        metrics.chordJackAt=starts[bits]
      } else if (!chord && count>metrics.maxJack) {
        metrics.maxJack=count
        metrics.jackAt=starts[bits]
      }
    }
    for (let a=mask;a;a&=a-1) {
      const lane=a&-a
      extend(lane,false)
      for (let b=a&(a-1);b;b&=b-1) extend(lane|(b&-b),true)
    }
    previous=mask
    priorTime=time
  }
}

// Used by practice generation and the editor. Structural errors would make
// the chart ambiguous to the judgement engine. Warnings call for a mapper's
// review. A difficult song can intentionally contain fast repeated fingers.
export function analyze(chart) {
  const errors=[], warnings=[]
  const keys=Number.isInteger(chart?.keys) && chart.keys>=4 && chart.keys<=7 ? chart.keys : 0
  const count=()=>Array(keys).fill(0)
  const metrics={presses:0,holds:0,releases:0,judgements:0,chords:0,maxChord:0,
    maxJack:0,jackAt:null,maxChordJack:0,chordJackAt:null,
    peakNps:0,peakNpsAt:null,sustainedNps:0,sustainedAt:null,
    peakStrain:0,peakStrainAt:null,peakLane:null,
    minGap:null,minFingerGap:null,laneLoads:count(),handLoads:[0,0],strain:[]}
  const result=()=>({valid:!errors.length,errors,warnings,metrics})
  if (!keys) errors.push('Use four to seven lanes.')
  if (!chart?.notes?.length || !Array.isArray(chart.notes)) errors.push('Add at least one note.')
  const validTime=value=>Number.isFinite(value) && value>=0 && value<1e10
  if (chart?.duration!=null && !validTime(chart.duration)) errors.push('Invalid duration.')
  if (errors.length) return result()

  const quantize=value=>Math.round(value*1000)/1000
  const duration=chart.duration==null ? Infinity : quantize(chart.duration)
  const edges=[], last=count().fill(-Infinity)
  const track=trackRepeats(keys,metrics)
  let previous=-1, chord=0, shortHolds=0, tight=0, mask=0
  for (const [i,n] of chart.notes.entries()) {
    if (errors.length>=12) break
    const label='Note '+(i+1)
    if (!Number.isInteger(n?.lane) || n.lane<0 || n.lane>=keys) {
      errors.push(label+' is outside the lanes.')
      continue
    }
    const {lane}=n
    if (!validTime(n.time) || (n.end!=null && !validTime(n.end))) {
      errors.push(label+' has an invalid time.')
      continue
    }
    const t=quantize(n.time), end=n.end==null ? null : quantize(n.end)
    if (end!=null && end<=t) errors.push(label+' needs a positive hold duration.')
    if ((end??t)>duration) errors.push(label+' extends past the chart.')
    if (t<previous) errors.push(label+' is out of time order.')
    if (last[lane]>=t) errors.push(label+' overlaps another note in lane '+(lane+1)+'.')
    if (n.defense!=null && typeof n.defense!=='boolean') errors.push(label+' has an invalid combat state.')
    if (last[lane]>=0) {
      const gap=quantize(t-last[lane])
      if (gap<105) tight++
      metrics.minFingerGap=Math.min(metrics.minFingerGap??Infinity,gap)
    }
    last[lane]=end??t
    if (t!==previous && previous>=0) {
      track(previous,mask)
      mask=0
    }
    if (end==null) mask|=1<<lane
    chord=t===previous ? chord+1 : 1
    if (chord===2) metrics.chords++
    metrics.maxChord=Math.max(metrics.maxChord,chord)
    previous=t
    edges.push({t,lane,release:false})
    if (end!=null) {
      metrics.holds++
      if (end-t<90) shortHolds++
      edges.push({t:end,lane,release:true})
    }
  }
  if (errors.length) return result()
  track(previous,mask)
  metrics.presses=chart.notes.length
  metrics.releases=metrics.holds
  metrics.judgements=edges.length

  // Score press and release work per finger, with a 500 ms half-life.
  // Record second-by-second *peaks*, including the busiest subdivision.
  // Empty seconds between distant notes can be inferred from the time.
  const effort=count(), time=count()
  let left=0, sustained=0, lastTime=-1, bin
  edges.sort((a,b)=>a.t-b.t || a.lane-b.lane)
  for (const [i,{t,lane,release}] of edges.entries()) {
    if (t>lastTime && lastTime>=0) metrics.minGap=Math.min(metrics.minGap??Infinity,quantize(t-lastTime))
    lastTime=t
    // Sliding windows are half-open. Keep the earliest peak on ties.
    while (quantize(t-edges[left].t)>=1000) left++
    while (quantize(t-edges[sustained].t)>=4000) sustained++
    if (i-left+1>metrics.peakNps) {
      metrics.peakNps=i-left+1
      metrics.peakNpsAt=edges[left].t
    }
    if (i-sustained+1>metrics.sustainedNps*4) {
      metrics.sustainedNps=(i-sustained+1)/4
      metrics.sustainedAt=edges[sustained].t
    }
    metrics.laneLoads[lane]++
    const h=Math.sign(lane-(keys-1)/2)
    metrics.handLoads[0]+=(1-h)/2
    metrics.handLoads[1]+=(1+h)/2
    const second=Math.floor(t/1000)*1000
    if (bin?.time!==second) {
      bin={time:second,lanes:count(),peakTimes:count().fill(null),inputs:0}
      metrics.strain.push(bin)
    }
    bin.inputs++
    effort[lane]=effort[lane]*2**((time[lane]-t)/500)+(release ? .7 : 1)
    time[lane]=t
    const load=quantize(effort[lane])
    if (load>bin.lanes[lane]) {
      bin.lanes[lane]=load
      bin.peakTimes[lane]=t
    }
    if (load>metrics.peakStrain) {
      metrics.peakStrain=load
      metrics.peakStrainAt=t
      metrics.peakLane=lane
    }
  }
  const [l,r]=metrics.handLoads
  if (tight) warnings.push(tight+' same-lane gaps below 105 ms.')
  if (shortHolds) warnings.push(shortHolds+' holds shorter than 90 ms.')
  if (metrics.maxChordJack>=3) warnings.push('Repeated chord ×'+metrics.maxChordJack+' at '+metrics.chordJackAt+' ms.')
  else if (metrics.maxJack>=5) warnings.push('Repeated finger ×'+metrics.maxJack+' at '+metrics.jackAt+' ms.')
  if (metrics.peakNps>=8 && metrics.peakNps>=2*metrics.sustainedNps)
    warnings.push('Abrupt rise to '+metrics.peakNps+' inputs/s at '+metrics.peakNpsAt+' ms.')
  if (metrics.minGap!=null && metrics.minGap<25)
    warnings.push('Check near-simultaneous notes for unintended split chords.')
  if (metrics.judgements>=20 && Math.abs(l-r)>.2*metrics.judgements)
    warnings.push('One hand takes more than 60% of the inputs.')
  return result()
}
