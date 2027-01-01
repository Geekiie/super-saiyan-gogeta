// node tools/haven/analyze_balance.js [runs per timing band] [stamina ratio]
// Sensitivity test for the real encounter judge, not a player skill model.
// Independent timing errors omit learning, fatigue, reading errors and bias.
import assert from 'node:assert/strict'
import {chart} from '../../game/haven/bellhart.js'
import {createJudge, createPlayback} from '../../game/haven/timing.js'

const runs = Number(process.argv[2] ?? 150)
const staminaRatio = Number(process.argv[3] ?? chart.staminaRatio ?? .8)
assert.ok(Number.isInteger(runs) && runs > 0 && runs <= 10000, 'Expected 1 to 10000 trials per band')
assert.ok(staminaRatio >= .5 && staminaRatio <= 1, 'Expected stamina ratio between .5 and 1')
const encounter = {...chart, staminaRatio}

// Fixed seed so different balance settings face identical input streams.
let seed = 38571
function random() {
  seed = (Math.imul(seed,1664525)+1013904223) >>> 0
  return seed / 4294967296
}
function jitter(sigma) {
  return sigma * Math.sqrt(-2*Math.log(1-random())) * Math.cos(2*Math.PI*random())
}
function trial(sigma, fps) {
  const input = chart.notes.flatMap(({time,end,lane}) => {
    // Limit outliers to the neighborhood of their intended onset. Keep
    // the same physical tap length on an early or late keystroke.
    const at = time + Math.max(-200, Math.min(200, jitter(sigma)))
    return [[at,lane,1], [end ? end+jitter(sigma) : at+68,lane,0]]
  }).sort((a,b)=>a[0]-b[0])
  const live = createJudge(encounter)
  for (const [time,lane,down] of input) {
    if (down) live.press(lane,time)
    else live.release(lane,time)
  }
  const stats = live.finish()
  const replay = createPlayback(encounter, live.replay())
  for (let t=0; t<chart.duration; t+=1000/fps) replay.advance(t)
  assert.deepEqual(replay.finish(), stats)
  assert.deepEqual(replay.events, live.events)
  return stats
}

const bands = [8,20,30,40,50,60,80]
const percent = value => (100*value/runs).toFixed(1)+'%'
console.log(chart.title, '·', runs, 'simulations per band · stamina ratio', staminaRatio)
console.table(bands.map(sigma=>{
  let accuracy=0, misses=0, combos=0, wins=0, deaths=0
  for (let i=0; i<runs; i++) {
    const stats = trial(sigma, i%4===0 ? 30 : 144)
    accuracy+=stats.accuracy
    misses+=stats.misses
    combos+=Number(stats.fullCombo)
    wins+=Number(stats.hp>0 && stats.stamina===0)
    deaths+=Number(stats.hp===0)
  }
  return {'Timing SD (ms)':sigma, 'Mean accuracy':percent(accuracy),
    'Mean misses':(misses/runs).toFixed(2), 'Full combo':percent(combos),
    'Victory':percent(wins), 'Survived, foe escaped':percent(runs-deaths-wins),
    'Death':percent(deaths)}
}))
console.log('Replays verified:', bands.length*runs)
