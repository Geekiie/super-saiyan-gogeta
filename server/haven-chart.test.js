import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chart} from '../game/haven/bellhart.js'
import {createJudge, createPlayback} from '../game/haven/timing.js'

const {notes, phrases, duration, finalImpact, offset, beatMs} = chart
const instants = [...new Set(notes.flatMap(n => n.end ? [n.time,n.end] : [n.time]))]
const phraseNotes = ({first,count}) => notes.slice(first,first+count)

test('The packaged soundtrack still covers the 66 s chart with no trimmed tail', () => {
  const path = new URL('../game/haven/music/bellhart.json', import.meta.url)
  const song = JSON.parse(readFileSync(path, 'utf8'))
  assert.equal(song.title, chart.title)
  assert.equal(song.duration, duration)
  const bytes = Buffer.from(song.ogg, 'base64')
  assert.equal(bytes.indexOf('OggS'), 0)
  const format = bytes.indexOf('vorbis')
  assert.ok(format > 0)
  const sampleRate = bytes.readUInt32LE(format+11)
  assert.equal(sampleRate, 48000)
  // Vorbis granule positions count decoded samples per channel.
  const page = bytes.lastIndexOf('OggS')
  assert.ok((bytes[page+5] & 4) !== 0, 'last page must signal end of stream')
  const samples = Number(bytes.readBigUInt64LE(page+6))
  assert.equal(samples * 1000 / sampleRate, duration)
})

test('Bellhart follows the original recording from first toll through the last chord', () => {
  assert.equal(chart.id, 'bellhart')
  assert.equal(chart.keys, 4)
  assert.equal(duration, 66000)
  assert.equal(beatMs, 60000 / chart.bpm)
  assert.deepEqual(chart.tempoMap, [{time:12, bpm:120, beatLength:500, meter:4, inherited:false}])
  assert.equal(instants[0], 1504)
  assert.equal(instants.at(-1), finalImpact)
  assert.equal(finalImpact, 55034)
  assert.equal(instants.length, 92)
  // The actual player attacks land on the recorded transients, which
  // drift up to 53 ms away from a mechanical eighth-note grid.
  for (const time of instants) {
    const subdivision = (time-offset) / (beatMs/2)
    assert.ok(Math.abs(subdivision-Math.round(subdivision)) * (beatMs/2) <= 60, String(time))
  }
})

test('Prelude progresses from single key attacks to isolated sustains and two-hand chords', () => {
  assert.equal(notes.length, 90)
  const hands = [0,0]
  const last = Array(chart.keys).fill(-Infinity)
  const chordTimes = []
  for (const [i,n] of notes.entries()) {
    assert.ok(Number.isInteger(n.lane) && n.lane >= 0 && n.lane < chart.keys)
    assert.ok(Number.isInteger(n.time) && n.time > 0 && n.time < duration)
    assert.ok(n.time - last[n.lane] >= 450, 'no repeated finger inside 450 ms')
    const previous = notes[i-1]
    if (previous && previous.time === n.time) {
      assert.ok(previous.lane < 2 && n.lane >= 2)
      assert.ok(!previous.end && !n.end)
      assert.equal(previous.defense, n.defense)
      chordTimes.push(n.time)
    }
    if (n.end) {
      assert.ok(Number.isInteger(n.end) && n.end-n.time >= 700 && n.end-n.time <= 1050)
      assert.ok(notes[i+1].time-n.end >= 450, 'allow time to reset after a hold')
    }
    last[n.lane] = n.end ?? n.time
    hands[n.lane < 2 ? 0 : 1] += n.end ? 2 : 1
  }
  assert.deepEqual(hands,[49,47])
  assert.deepEqual(chordTimes,[35999,43996,51995,finalImpact])
  assert.deepEqual(notes.filter(n=>n.end).map(n=>n.end),[24766,26765,28770,31525,32741,34752])
  for (let i=1; i<instants.length; i++) {
    const gap = instants[i] - instants[i-1]
    assert.ok(gap >= (instants[i] < 39757 ? 450 : 235) && gap <= 1050, String(instants[i]))
  }
})

test('Each answer has a full phrase of authored defensive notes and a clear entry', () => {
  let next = 0
  for (const [i,p] of phrases.entries()) {
    const group = phraseNotes(p)
    assert.equal(p.first, next)
    next += p.count
    assert.equal(group.length, p.count)
    assert.equal(p.start, i ? group[0].time : 0)
    const until = phrases[i+1]?.start ?? duration
    assert.ok(group.every(n => n.defense === p.defense && (n.end ?? n.time) < until))
    if (p.defense) {
      assert.ok(p.start - (notes[p.first-1].end ?? notes[p.first-1].time) >= 450)
      assert.ok(until - p.start >= 3900)
    }
  }
  assert.equal(next, notes.length)
  assert.deepEqual(phrases.filter(p=>p.defense).map(p=>p.start),[12020,32009,48028])
  const lanes = p => phraseNotes(p).map(n=>n.lane)
  const call = lanes(phrases[1])
  assert.deepEqual(lanes(phrases[2]),call.map(lane=>3-lane))
  assert.deepEqual(lanes(phrases[3]).slice(0,call.length),call)
})

test('Playing the complete Prelude scores all holds and chords identically through frame drops', () => {
  const original = createJudge(chart)
  // Send the two edges of every physical key stroke, including each
  // chord member, in order. A tap is physically held for 65 ms.
  const input = notes.flatMap(({lane,time,end}) => [
    {action:'press', lane, time},
    {action:'release', lane, time:end ?? time+65},
  ]).sort((a,b)=>a.time-b.time)
  for (const {action,lane,time} of input) original[action](lane,time)
  const stats = original.finish()
  assert.equal(stats.misses, 0)
  assert.equal(stats.accuracy, 1)
  assert.equal(stats.maxCombo, 96)
  assert.equal(stats.stamina, 0)
  assert.equal(stats.fullCombo, true)
  assert.equal(original.events.filter(e=>e.defense).length, 19)
  assert.equal(original.events.at(-1).target, finalImpact)
  const record = JSON.parse(JSON.stringify(original.replay()))
  for (const fps of [24,60,144,240]) {
    const playback = createPlayback(chart, record)
    for (let time=-3000; time<duration; time+=1000/fps) {
      // Skip a hold release and a chord on separate render stalls.
      if (time > 24500 && time < 24900 || time > 35750 && time < 36150) continue
      playback.advance(time)
    }
    assert.deepEqual(playback.finish(), stats)
    assert.deepEqual(playback.events, original.events)
  }
})

test('The first encounter permits recovery without inflating timing grades or full combos', () => {
  // Three missed accents and a consistent 35 ms delay on every hit.
  // Victory should still require the player to recover initiative.
  function attempt(arrangement) {
    const judge = createJudge(arrangement)
    for (const [index,n] of notes.entries()) {
      if ([9,39,69].includes(index)) continue
      judge.press(n.lane,n.time+35)
      judge.release(n.lane,(n.end ?? n.time+65)+35)
    }
    return judge.finish()
  }
  const prelude = attempt(chart)
  const standard = attempt({...chart,staminaRatio:.8})
  assert.equal(prelude.stamina, 0)
  assert.ok(standard.stamina > 0)
  assert.equal(prelude.accuracy, standard.accuracy)
  assert.equal(prelude.misses, 3)
  assert.equal(prelude.fullCombo, false)
  assert.equal(prelude.counts.perfect, 0)
  assert.equal(prelude.hp, 100)
})
