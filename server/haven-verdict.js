import { chart as opening,firstEdition } from '../game/haven/bellhart.js'
import { arrangeFive } from '../game/haven/bellhartFive.js'
import { chart as windray } from '../game/haven/windray.js'
import { chart as dredger } from '../game/haven/dredger.js'
import { arrange } from '../game/haven/quantum.js'
import { createJudge } from '../game/haven/timing.js'
import { discardInputs, inputKey as key, saveReceipts } from './haven-reconnect.js'

const integer = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi
const cache = new Map()
const songs = [opening, firstEdition, windray, dredger]

export { selection } from '../game/haven/catalog.js'

export function scoreFor({ id, version, weapon, seed, keys = 4 }) {
  const song = id === undefined && version === undefined ? opening :
    songs.find(chart => chart.id === id && chart.version === version)
  if (!song || (keys !== 4 && !(keys === 5 && song.id === 'bellhart'))) return
  if (seed === null && keys === 4) return song
  const key = [song.id, song.version, keys, weapon, seed].join('/')
  if (!cache.has(key)) {
    if (cache.size >= 16) cache.delete(cache.keys().next().value)
    const part = seed === null ? song : arrange(song, { weapon, seed })
    cache.set(key, keys === 5 ? arrangeFive(part) : part)
  }
  return cache.get(key)
}

// No input history is retained after the verdict. At most two short,
// room-local journals can exist. During hibernation the alarm erases an
// unfinished upload, including a client that stops without disconnecting.
export { discardInputs }

function matches(record, chart, {arts,relic}) {
  const expected = createJudge(chart,{arts,relic})
  expected.finish()
  const { inputs, ...fields } = expected.replay()
  return record && Object.keys(record).length === Object.keys(fields).length && Object.keys(fields).every(k =>
    JSON.stringify(fields[k]) === JSON.stringify(record[k]))
}

// The trusted seat selection decides the codec even for mixed-width pairs.
// Decode casts to the same signed slots as the original timing journal.
function decode(edge, keys) {
  if (keys === 5) {
    // 0–9 are press/release pairs. 10–13 are the four technique slots.
    const code = edge & 15
    if (code >= 14) return
    const us = (edge >>> 4) - 6000000
    return code < 10 ? [us, code >>> 1, code & 1] : [us, 9 - code, 1]
  }
  // Preserve the original four-key layout for existing room attachments.
  const us = ((edge & 0x7fffffff) >>> 3) - 6000000
  const lane = (edge >>> 1) & 3
  return [us, edge >= 0x80000000 ? -1 - lane : lane, edge & 1]
}
function append(journal, msg, elapsed, song, arts) {
  if (msg.offset !== journal.edges.length || !Array.isArray(msg.edges) ||
      msg.edges.length !== Math.min(32, journal.total - msg.offset)) return false
  for (const edge of msg.edges) {
    if (!integer(edge, 0, 0xffffffff)) return false
    const sample = decode(edge, song.keys)
    if (!sample) return false
    const [us,lane,down] = sample
    if (us < journal.last || us > Math.min(song.duration, elapsed + 500) * 1000) return false
    if (lane < 0) {
      // At the same instant the judge orders a cast before every lane.
      if (!down || !(arts & (1 << (-1-lane))) || us === journal.last || us < 0 || us >= song.finalImpact * 1000) return false
    } else {
      if (((journal.held >> lane) & 1) === down) return false
      journal.held ^= 1 << lane
    }
    journal.last = us
  }
  const next = new Uint32Array(journal.edges.length + msg.edges.length)
  next.set(journal.edges)
  next.set(msg.edges, journal.edges.length)
  journal.edges = next
  return true
}

function evaluate(round, journal) {
  const chart = scoreFor(round.selection)
  if (!chart) return
  const {arts,relic} = round.selection
  const judge = createJudge(chart,{arts,relic})
  for (const edge of journal.edges) {
    const sample = decode(edge, chart.keys)
    if (!sample) return
    const [us,lane,down] = sample
    const time = us / 1000
    if (lane < 0) {
      // The same chronological judge enforces SP, overlapping effects,
      // ghost consumption and cooldowns across the whole input journal.
      if (!judge.cast(-1-lane, time)) return
    } else if (down) judge.press(lane, time)
    else judge.release(lane, time)
  }
  const { score, accuracy, hp, stamina, fullCombo } = judge.finish()
  const hits = new Map()
  for (const event of judge.events) {
    if (event.grade === 'miss') continue
    // A chord counts as one shared musical accent. Keep individual timings
    // so a second hand can still line up with the other player's strike.
    if (!hits.has(event.target)) hits.set(event.target, [])
    hits.get(event.target).push(event.time)
  }
  // Equal targets, independent of arrangement density. A strong player can
  // cover up to one quarter of the other's share, never the entire song.
  const contribution = Math.min(1.25, judge.work / judge.staminaTarget)
  const personal = { weapon: chart.weapon, score, accuracy, hp, stamina, fullCombo, contribution }
  if (chart.keys === 5) personal.keys = 5
  return { personal, hits }
}

function combine(a, b) {
  let synchronized = 0
  for (const [target, times] of a.hits) {
    const other = b.hits.get(target)
    if (other && times.some(t => other.some(u => Math.abs(t - u) <= 50))) synchronized++
  }
  const remaining = 1 - (a.personal.contribution + b.personal.contribution) / 2
  const stamina = remaining <= 0 ? 0 : Math.max(.01, Math.round(remaining * 10000) / 100)
  const victory = stamina === 0 && a.personal.hp > 0 && b.personal.hp > 0
  return { verified: true, victory, stamina, synchronized }
}

// Replay-verification checks the submitted edges under server rules. It
// cannot certify who physically pressed the keys. Do not award ranked points.
export function submitInputs(socket, p, peer, other, msg, now, send, storage) {
  const mine = p.haven, theirs = other.haven, elapsed = now - mine.start
  function settle(result, a, b) {
    discardInputs(storage)
    const receipts = []
    for (const [ws, player, self, partner] of [[socket, p, a, b], [peer, other, b, a]]) {
      const { token, resumeKey } = player.haven
      delete player.haven
      ws.serializeAttachment(player)
      const data = result.verified
        ? { ...result, personal: self.personal, partner: partner.personal } : result
      if (result.verified && resumeKey) receipts[player.slot] = { token, resumeKey, result:data }
      send(ws, { type: 'haven', op: 'verdict', token, result: data })
    }
    if (receipts[0] && receipts[1]) saveReceipts(storage, receipts, mine.expires)
  }
  const fail = () => settle({ verified:false, reason:'Could not verify duet inputs.' })
  const song = scoreFor(mine.selection)
  if (!song) return fail()
  if (!storage || elapsed < song.finalImpact - 500 || mine.complete) return
  // Only the replay header can echo the relic chosen at consent. No chunk
  // or alternate top-level field can supply a second choice.
  if (msg.relic !== undefined || (msg.op === 'edges' && msg.meta?.relic !== undefined)) return fail()
  let journal
  if (msg.op === 'submit') {
    if (mine.upload || !integer(msg.total, 0, 2048) || !matches(msg.meta, song, mine.selection)) {
      return fail()
    }
    journal = {
      start: mine.start, expires: mine.expires, total: msg.total,
      edges: new Uint32Array(), last: -6000000, held: 0
    }
    mine.upload = true
    storage.setAlarm(mine.expires)
  } else {
    if (!mine.upload) return
    journal = storage.kv.get(key(p.slot))
    if (!journal || journal.start !== mine.start || !append(journal, msg, elapsed, song, mine.selection.arts)) return fail()
  }
  mine.complete = journal.edges.length === journal.total
  if (mine.complete && theirs.complete) {
    const previous = storage.kv.get(key(other.slot))
    if (!previous || previous.start !== mine.start || previous.edges.length !== previous.total) return fail()
    const a = evaluate(mine, journal), b = evaluate(theirs, previous)
    if (!a || !b) return fail()
    return settle(combine(a, b), a, b)
  }
  storage.kv.put(key(p.slot), journal)
  socket.serializeAttachment(p)
}
