// Use the same symbols as the highway, including remapped punctuation.
const symbols = {
  Space:'SP', Semicolon:';', Quote:"'", Comma:',', Period:'.', Slash:'/',
  Backslash:'\\', Backquote:String.fromCharCode(96), Minus:'−', Equal:'=',
  BracketLeft:'[', BracketRight:']', ArrowLeft:'←', ArrowRight:'→',
  ArrowUp:'↑', ArrowDown:'↓', IntlBackslash:'<>', IntlRo:'Ro', IntlYen:'¥',
  NumpadAdd:'N+', NumpadSubtract:'N−', NumpadMultiply:'N×', NumpadDivide:'N÷', NumpadDecimal:'N.'
}
function key(keys,lane) {
  const code = keys?.[lane] || ['D','F','J','K'][lane]
  return symbols[code] ?? code.replace(/^(Key|Digit)/,'').replace('Numpad','N')
}

// A sparse response to the opening of the Prelude. Follow the recorded
// transients even if the master gets retimed. No separate clock or scoring.
export function lesson(chart) {
  if (chart?.id !== 'bellhart' || chart.local || chart.keys !== 4 || !(chart.notes?.length >= 17))
    throw Error('Choose the four-key Bellhart Prelude for this lesson.')
  const source = chart.notes
  const tap = (index,defense=false)=>({time:source[index].time,lane:source[index].lane,defense})
  const notes = [
    // Inner fingers alternate with time to read the next instruction.
    tap(0), tap(3),
    // Hold from one bell to the next, releasing on the matching accent.
    {...tap(6),end:source[8].time},
    // The fiddle calls for two outer guards and one answering strike.
    tap(10,true), tap(13,true), tap(16)
  ]
  return {
    ...chart, practice:true, tutorial:true, difficulty:'First steps',
    notes, finalImpact:notes.at(-1).time, duration:12000,
    phrases:[
      {name:'First strikes',start:0,first:0,count:2,defense:false},
      {name:'Hold and release',start:notes[2].time,first:2,count:1,defense:false},
      {name:'Guard',start:notes[3].time,first:3,count:2,defense:true},
      {name:'Answer',start:notes[5].time,first:5,count:1,defense:false}
    ]
  }
}

// Read the actual judgement state. A late input, pause, retry or replay can
// change the next cue without waiting for a timer. Symbols work in every palette.
export function hint(chart,judge,timeMs,keys) {
  if (!chart?.tutorial) return ''
  if (timeMs < 0)
    return 'Left hand  '+key(keys,0)+' '+key(keys,1)+'   ·   Right hand  '+key(keys,2)+' '+key(keys,3)
  const {notes} = chart
  const last = judge.events.at(-1)
  const missed = last?.grade === 'miss'
  for (let i=0;i<notes.length;i++) {
    const state = judge.status(i)
    if (state !== 'pending' && state !== 'held') continue
    const n = notes[i], label = key(keys,n.lane)
    if (state === 'held') return 'Release '+label+' as the tail hits the line.'
    const guard = judge.defense(i)
    if (n.end) return guard ? 'Guard · Hold '+label+' until the tail.' : 'Hold '+label+' when the long note lands.'
    if (guard) {
      if (last?.reason === 'early-release') return 'Released early · Tap '+label+' to guard.'
      if (last?.damageTaken) return 'Lost '+last.damageTaken+' HP · Tap '+label+' to guard.'
      if (missed) return 'Missed strike · Tap '+label+' to guard.'
      if (i===3) return 'Guard · Tap '+label+' as the shield lands.'
      if (i===5) return 'Guard again · Tap '+label+' on the line.'
      return 'Guard with '+label+'. A miss costs HP.'
    }
    if (i===0) return 'Tap '+label+' as the sword hits the line.'
    if (i===1) return 'Tap '+label+' to strike. Miss? Guard next.'
    return 'Tap '+label+' to strike again.'
  }
  if (last?.damageTaken) return 'Missed guard · Lost '+last.damageTaken+' HP.'
  if (missed) return 'A missed strike puts you on guard.'
  if (judge.stats.fullCombo) return 'Full combo · Ready for the Prelude.'
  return 'Lesson complete · Keep following the beat.'
}
