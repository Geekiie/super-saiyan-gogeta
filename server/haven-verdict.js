import { chart as song } from '../game/haven/bellhart.js'
import { arrange, weapons, algorithmVersion } from '../game/haven/quantum.js'
import { createJudge } from '../game/haven/timing.js'

const integer = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi
const key = slot => 'haven-inputs-' + slot
const cache = new Map()

// A descriptor, never client-provided notes, selects a chart. Both
// arrangements belong to the same recording and musical timeline.
export function selection(chart) {
  if (!chart || ['id','version','keys','duration'].some(k => chart[k] !== song[k]) ||
      chart.local || chart.modifiers != null) return
  const { weapon = song.weapon, seed = null, algorithmVersion: algorithm = null } = chart
  if (seed === null) {
    if (weapon !== song.weapon || algorithm !== null) return
  } else if (!weapons.includes(weapon) || !integer(seed, 0, 0xffffffff) || algorithm !== algorithmVersion) {
    return
  }
  return { weapon, seed }
}

export function scoreFor({ weapon, seed }) {
  if (seed === null) return song
  const id = weapon + '/' + seed
  if (!cache.has(id)) {
    if (cache.size >= 16) cache.delete(cache.keys().next().value)
    cache.set(id, arrange(song, { weapon, seed }))
  }
  return cache.get(id)
}

// No input history is retained after the verdict. At most two short,
// room-local journals can exist. During hibernation the alarm erases an
// unfinished upload, including a client that stops without disconnecting.
export function discardInputs(storage, expiredAt = Infinity) {
  if (!storage) return
  for (const slot of [0, 1]) {
    const journal = storage.kv.get(key(slot))
    if (journal && journal.expires <= expiredAt) storage.kv.delete(key(slot))
  }
}

function matches(record, chart) {
  const expected = createJudge(chart)
  expected.finish()
  const { inputs, ...fields } = expected.replay()
  return record && Object.keys(fields).every(k =>
    JSON.stringify(fields[k]) === JSON.stringify(record[k]))
}

// One packed integer per edge. The low three bits describe lane and edge
// direction. The rest is an offset in microseconds, including the count-in.
// 2048 inputs allow over six times the longest 4K Bellhart perfect replay.
function append(journal, msg, elapsed) {
  if (msg.offset !== journal.edges.length || !Array.isArray(msg.edges) ||
      msg.edges.length !== Math.min(32, journal.total - msg.offset)) return false
  for (const edge of msg.edges) {
    if (!integer(edge, 0, 0x7fffffff)) return false
    const us = (edge >>> 3) - 6000000
    const lane = (edge >>> 1) & 3, down = edge & 1
    if (us < journal.last || us > Math.min(song.duration, elapsed + 500) * 1000 ||
        ((journal.held >> lane) & 1) === down) return false
    journal.held ^= 1 << lane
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
  const judge = createJudge(chart)
  for (const edge of journal.edges) {
    const time = ((edge >>> 3) - 6000000) / 1000
    const lane = (edge >>> 1) & 3
    if (edge & 1) judge.press(lane, time)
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
    for (const [ws, player, self, partner] of [[socket, p, a, b], [peer, other, b, a]]) {
      const { token } = player.haven
      delete player.haven
      ws.serializeAttachment(player)
      const data = result.verified
        ? { ...result, personal: self.personal, partner: partner.personal } : result
      send(ws, { type: 'haven', op: 'verdict', token, result: data })
    }
  }
  const fail = () => settle({ verified:false, reason:'Could not verify duet inputs.' })
  if (!storage || elapsed < song.finalImpact - 500 || mine.complete) return
  let journal
  if (msg.op === 'submit') {
    if (mine.upload || !integer(msg.total, 0, 2048) || !matches(msg.meta, scoreFor(mine.selection))) {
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
    if (!journal || journal.start !== mine.start || !append(journal, msg, elapsed)) return fail()
  }
  mine.complete = journal.edges.length === journal.total
  if (mine.complete && theirs.complete) {
    const previous = storage.kv.get(key(other.slot))
    if (!previous || previous.start !== mine.start || previous.edges.length !== previous.total) return fail()
    const a = evaluate(mine, journal), b = evaluate(theirs, previous)
    return settle(combine(a, b), a, b)
  }
  storage.kv.put(key(p.slot), journal)
  socket.serializeAttachment(p)
}
