import { encounter, firstEdition } from '../game/haven/catalog.js'
import { selection, scoreFor, discardInputs, submitInputs } from './haven-verdict.js'
import { canOffer, cancelRecovery, resumeDuet } from './haven-reconnect.js'
import { createDunlinTerrain } from '../game/haven/dunlin.js'
import { createInteriorTerrain } from '../game/haven/interiors.js'
import { createAlderTerrain } from '../game/haven/alder.js'
import { validLook } from '../game/haven/appearance.js'
import { createLatchTerrain } from '../game/haven/latchSurvey.js'
import { createResonatorTerrain } from '../game/haven/resonator.js'
import { createDryTerrain } from '../game/haven/dry.js'
import { createDrumTerrain } from '../game/haven/drum.js'
import { performanceEvent } from './haven-presence.js'
import { relayProfile } from '../game/haven/callingCard.js'

const districts={dunlin:createDunlinTerrain(),tavern:createInteriorTerrain('tavern'),mill:createInteriorTerrain('mill'),
  drum:createDrumTerrain(),latch:createLatchTerrain(),alder:createAlderTerrain(),dry:createDryTerrain(),resonator:createResonatorTerrain()}
const travelWeapons=new Set(['longsword','hammer','daggers'])
// Presence only. Never use poses for rewards, story decisions or scoring.
function travel(socket,p,peer,msg,now,send) {
  if (p.world!=='haven' || p.travelAt>now+120 || peer?.deserializeAttachment()?.world!=='haven') return
  const {zone,x,z,yaw,speed,weapon}=msg
  if (zone!=='away' && !Object.hasOwn(districts,zone)) return
  const data={type:'haven',op:'travel',zone}
  if (zone!=='away') {
    if (![x,z,yaw,speed].every(Number.isFinite) || Math.abs(yaw)>Math.PI+.001 ||
        speed<0 || speed>5.61 || !travelWeapons.has(weapon)) return
    if (!districts[zone].walkable(x,z)) return
    Object.assign(data,{x,z,yaw,speed,weapon})
    if(validLook(msg.look))data.look=msg.look
    if(integer(msg.relic,1,3))data.relic=msg.relic
  }
  p.travelAt=Math.max(p.travelAt||0,now)+50
  socket.serializeAttachment(p)
  send(peer,data)
}

// Official rounds always use the bundled chart. Private practice has a
// separate consent path, with no file transfers or competitive outcomes.
const grades = new Set(['perfect', 'great', 'good', 'miss'])
const integer = (n, min, max) => Number.isInteger(n) && n >= min && n <= max
const live = (p, now) => p?.haven?.expires > now ? p.haven : null
// Original room snapshots stored only the opening score's weapon and seed.
const songOf = choice => choice && (choice.id === undefined && choice.version === undefined
  ? firstEdition : encounter(choice.id, choice.version))
const nonce = () => Array.from(crypto.getRandomValues(new Uint8Array(16)),
  b => b.toString(16).padStart(2, '0')).join('')

function practiceShape(msg) {
  const { keys, duration, count } = msg
  if (integer(keys, 4, 7) && integer(duration, 1000, 1801000) && integer(count, 1, 50000)) {
    return { keys, duration, count }
  }
}

// A practice visual is deliberately coarse. Do not transmit note indices,
// release timing, combo, filenames, stable song IDs or proof to the partner.
function practiceVisual(event, chart) {
  const { lane, grade, defense } = event ?? {}
  if (integer(lane, 0, chart.keys - 1) && grades.has(grade) && typeof defense === 'boolean') {
    return { lane, grade, defense }
  }
}

// Only these cosmetic fields are relayed. Results, damage and rewards
// must never be calculated from an unverified peer's judgement packets.
function visual(event, round, now) {
  const { index, lane, grade, defense, combo, phase } = event ?? {}
  const song = songOf(round.selection)
  const chart = scoreFor(round.selection)
  if (!song || !chart || !integer(index, 0, chart.notes.length - 1) || !grades.has(grade) ||
      typeof defense !== 'boolean' ||
      !integer(combo, 0, chart.notes.length + song.releases[chart.weapon])) return
  const note = chart.notes[index]
  const release = phase === 'release'
  if (lane !== note.lane || (release && !note.end) ||
      (!release && phase !== undefined && phase !== (note.end ? 'head' : 'tap'))) return
  // Broad plausibility guard only. Allow calibration, early releases, frame
  // stalls and network jitter. Each head and tail can animate at most once.
  const key = index * 2 + Number(release)
  const elapsed = now - round.start
  if (elapsed < note.time - 500 || elapsed > (release ? note.end : note.time) + 2500) return
  // Two bits per head keep long scores inside a socket attachment. A
  // Bellhart round underway during deployment can still have a seen list.
  const words = round.played ??= [], word = key >>> 5, mask = 1 << (key & 31)
  if (words[word] & mask || round.seen?.includes(key)) return
  words[word] = (words[word] | mask) >>> 0
  return { index, lane, grade, defense, combo, ...(phase && { phase }) }
}

// Both attachments survive hibernation. Expiry is checked on use, so the
// room doesn't have to wake for an abandoned invite or the end of a song.
export function handleHaven(socket, p, peer, msg, now, send, storage) {
  if (msg.type !== 'haven') return
  const { op, token } = msg
  if (op==='travel') return travel(socket,p,peer,msg,now,send)
  if (op==='profile') return relayProfile(socket,p,peer,msg,now,send)
  if (op==='performance') return performanceEvent(socket,p,peer,msg,now,send)
  if (op === 'ping') {
    if (!Number.isFinite(msg.stamp) || p.probeAt > now + 300) return
    p.probeAt = Math.max(p.probeAt || 0, now) + 100
    socket.serializeAttachment(p)
    return send(socket, { type: 'haven', op: 'pong', stamp: msg.stamp, now })
  }
  const mine = live(p, now)
  if (op === 'decline') {
    const other = peer?.deserializeAttachment()
    const theirs = live(other, now)
    if (mine || !theirs?.offer || theirs.offer !== msg.offer) return
    delete other.haven
    peer.serializeAttachment(other)
    return send(peer, { type: 'haven', op: 'reject', token: theirs.token, reason: 'declined' })
  }
  if (!Number.isSafeInteger(token) || token < 1) return
  if (op === 'resume') return resumeDuet(socket, p, peer, msg, now, send, storage)
  if (op === 'submit' || op === 'edges') {
    if (mine?.token !== token || !mine.start || mine.practice || !mine.selection) return
    const other = peer?.deserializeAttachment()
    if (live(other, now)?.start !== mine.start || !other.haven.selection ||
        songOf(mine.selection) !== songOf(other.haven.selection)) return
    return submitInputs(socket, p, peer, other, msg, now, send, storage)
  }
  if (op === 'strike') {
    if (!peer || mine?.token !== token || !mine.start || mine.start > now ||
        mine.visualAt > now + 250 ||
        !integer(msg.seq, mine.seq + 1, mine.practice ? 2 * mine.practice.count : 4096)) return
    const event = mine.practice ? practiceVisual(msg.event, mine.practice) : visual(msg.event, mine, now)
    if (!event) return
    const theirs = live(peer.deserializeAttachment(), now)
    if (theirs?.start !== mine.start || songOf(mine.selection) !== songOf(theirs.selection)) return
    mine.seq = msg.seq
    mine.visualAt = Math.max(mine.visualAt || 0, now) + 16
    socket.serializeAttachment(p)
    return send(peer, { type: 'haven', op, token: theirs.token, event })
  }
  if (op === 'cancel') {
    if (!mine) return cancelRecovery(socket, p, peer, msg, now, send, storage)
    if (msg.resumeKey !== undefined && mine.resumeKey !== msg.resumeKey) return
    if (mine?.token !== token) return
    delete p.haven
    socket.serializeAttachment(p)
    const other = peer?.deserializeAttachment()
    const theirs = live(other, now)
    if (mine.upload || theirs?.upload) discardInputs(storage)
    if ((mine.start && theirs?.start === mine.start) ||
        (mine.challenge && theirs?.challenge === mine.challenge)) {
      delete other.haven
      peer.serializeAttachment(other)
      // Either client may reach the results screen a frame earlier. After
      // the final hit window, don't report that normal exit as abandonment.
      const last = mine.practice ? mine.practice.duration - 1000 : songOf(mine.selection)?.finalImpact
      const finished = mine.start && now >= mine.start + last + 500
      send(peer, { type: 'haven', op: finished ? 'finish' : 'cancel', token: theirs.token })
    } else if (mine.offer && peer) {
      send(peer, { type: 'haven', op: 'withdraw', offer: mine.offer })
    }
    return
  }
  if (op !== 'ready' && op !== 'proof') return
  const other = peer?.deserializeAttachment()
  const theirs = live(other, now)
  const reject = reason => send(socket, { type: 'haven', op: 'reject', token, reason })
  function clearBoth(reason) {
    delete p.haven
    delete other.haven
    socket.serializeAttachment(p)
    peer.serializeAttachment(other)
    reject(reason)
    send(peer, { type: 'haven', op: 'reject', token: theirs.token, reason })
  }
  function startRound(practice, arrangement) {
    const start = now + 4000
    const expires = start + (practice?.duration ?? songOf(arrangement).duration)
    const reconnect = !practice && msg.reconnect === 1 && theirs.reconnect === 1
    // Erase the capability even if neither player submits a journal.
    if (reconnect) storage?.setAlarm(expires)
    const seats = [[socket, p, token, arrangement, theirs.selection], [peer, other, theirs.token, theirs.selection, arrangement]]
    for (const [ws, player, attempt, chosen, partner] of seats) {
      player.haven = { token: attempt, start, expires, seq: 0, ...(practice ? { practice } : { selection:chosen }) }
      if (reconnect) player.haven.resumeKey = nonce()
      ws.serializeAttachment(player)
      send(ws, { type: 'haven', op: 'start', token: attempt, start, partnerWeapon:partner?.weapon,
        ...(reconnect && {resumeKey:player.haven.resumeKey}),
        ...(chosen?.keys === 5 && {keys:5}),
        ...(chosen?.arts && {arts:chosen.arts}),
        ...(chosen?.relic && {relic:chosen.relic}),
        ...(!practice && { id:arrangement.id, version:arrangement.version }) })
    }
  }
  if (op === 'proof') {
    if (mine?.token !== token || !mine.challenge || mine.proof ||
        theirs?.challenge !== mine.challenge) return
    const shape = practiceShape(msg)
    if (!shape || msg.arts !== undefined || msg.relic !== undefined || msg.chart?.relic !== undefined ||
        typeof msg.proof !== 'string' || !/^[0-9a-f]{64}$/.test(msg.proof)) {
      return clearBoth('proof')
    }
    if (!theirs.proof) {
      mine.proof = msg.proof
      mine.shape = shape
      return socket.serializeAttachment(p)
    }
    if (theirs.proof !== msg.proof || Object.keys(shape).some(k => theirs.shape[k] !== shape[k])) {
      return clearBoth('mismatch')
    }
    return startRound(shape)
  }
  if (p.consentAt > now + 1000) return
  p.consentAt = Math.max(p.consentAt || 0, now) + 250
  socket.serializeAttachment(p)
  if (mine) return reject('busy')
  const practice = msg.practice === 1
  // Bind each guest's own build at consent. Of four available techniques
  // at most three can be equipped. Guest unlocks confer no ranked credit.
  const {arts, relic} = msg
  if (msg.chart?.arts !== undefined || msg.chart?.relic !== undefined ||
      (arts !== undefined && (practice || !integer(arts,1,14))) ||
      (relic !== undefined && (practice || !integer(relic,1,3))))
    return reject('chart')
  const song = !practice && encounter(msg.chart?.id, msg.chart?.version)
  const part = song && selection(msg.chart, song)
  const chosen = part ? { id:song.id, version:song.version, ...part, ...(arts && {arts}), ...(relic && {relic}) } : null
  if (practice ? msg.chart !== undefined :
      msg.practice !== undefined || !chosen) return reject('chart')
  if (other?.world !== 'haven') return reject('offline')
  if (theirs && !theirs.offer) return reject('busy')
  if (msg.offer !== undefined && msg.offer !== theirs?.offer) return reject('expired')
  if (!theirs) {
    if (!canOffer(storage, now)) return reject('busy')
    const expires = now + 60000, offer = nonce()
    delete p.confirmedResume
    p.haven = { token, expires, offer, practice, selection:chosen }
    if (!practice && msg.reconnect === 1) p.haven.reconnect = 1
    socket.serializeAttachment(p)
    send(socket, { type: 'haven', op: 'waiting', token, expires })
    return send(peer, { type: 'haven', op: 'invite', expires, offer, practice,
      ...(!practice && { id:song.id, version:song.version }) })
  }
  if (theirs.practice !== practice) return clearBoth('mode')
  if (!practice) {
    if (songOf(theirs.selection) !== song) return clearBoth('encounter')
    return startRound(null, chosen)
  }
  // Both users have now opted in. Keep the first answer only until the
  // matching attempt resolves. A retry receives an unrelated challenge.
  const challenge = nonce(), expires = now + 10000
  for (const [ws, player, attempt] of [[socket, p, token], [peer, other, theirs.token]]) {
    player.haven = { token: attempt, expires, challenge }
    ws.serializeAttachment(player)
    send(ws, { type: 'haven', op: 'challenge', token: attempt, challenge, expires })
  }
}
