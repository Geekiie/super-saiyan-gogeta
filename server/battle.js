import { DurableObject } from 'cloudflare:workers'
import { profiles, kiCost, recharge } from '../game/blasts.js'
import { handleHaven } from './haven.js'
import { discardInputs } from './haven-verdict.js'
import { discardRecovery, recoveryDeadline, suspendDuet } from './haven-reconnect.js'

const allowed = /^(?:null|https:\/\/geekiie\.github\.io|https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?)$/
const moves = new Set(Object.keys(profiles))
const beams = new Set([...moves].filter(kind => kind !== 'ki' && kind !== 'punch'))
const encoder = new TextEncoder()

// Project regeneration when a balance is needed. No per-frame writes or
// recurring alarms are necessary while a player is waiting for Ki.
function balance(p, now) {
  if (!p || p.ki == null) return 100
  return Math.min(100, recharge(p.ki, Math.max(0, now - p.regenAt) / 1000))
}

function afford(p, kind, level, now, spend) {
  const cost = kiCost(kind, level)
  const available = balance(p, now)
  if (cost > available) return false
  if (spend && cost > 0) {
    p.ki = available - cost
    p.regenAt = now + 1000
  }
  return true
}

export default {
  fetch(request, env) {
    const origin = request.headers.get('Origin')
    if (origin && !allowed.test(origin)) return new Response('Forbidden', { status: 403 })
    const match = /^\/v1\/([A-Z0-9]{6})\/[01]$/.exec(new URL(request.url).pathname)
    if (!match || request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return new Response('Super Saiyan Gogeta battle service', { status: match ? 426 : 404 })
    }
    return env.BATTLES.getByName(match[1]).fetch(request)
  }
}

function readPose(input, night=false) {
  const { x, y, z, yaw, pitch, speed, grounded, flying } = input || {}
  if (![x,y,z,yaw,pitch,speed].every(Number.isFinite) ||
      (night ? Math.abs(x)>36 || Math.abs(z)>24 : x*x+z*z>324) || y < 0 || y > 20 ||
      Math.abs(yaw) > 6.284 || Math.abs(pitch) > 1.571 || speed < 0 || speed > 30 ||
      typeof grounded !== 'boolean' || typeof flying !== 'boolean') return null
  return { x, y, z, yaw, pitch, speed, grounded, flying }
}

const beamRadius = level => level === 10 ? 3 : .45 + (level - 1) * .13

// Use the frozen launch axes, including when either player is airborne.
function meetingTime(first, second) {
  const a = first.beam.launch ?? first.pose, b = second.beam.launch ?? second.pose
  const dx = b.x-a.x, dy = b.y-a.y, dz = b.z-a.z
  const distance = Math.hypot(dx, dy, dz)
  if (distance < .1 || distance > 50) return false
  if (first.beam.landed || second.beam.landed) return false
  function ray({ yaw, pitch }, sign, radius) {
    const x = -Math.sin(yaw)*Math.cos(pitch), y = Math.sin(pitch), z = -Math.cos(yaw)*Math.cos(pitch)
    const forward = sign*(x*dx + y*dy + z*dz)/distance
    // Check each shot's own miss distance at the opponent. A large beam
    // can't turn the other fighter's stray shot into a counter.
    const miss=distance*Math.sqrt(Math.max(0,1-forward*forward))
    if (forward < .9 || miss > radius+.28) return null
    return { x, y, z, t: distance/(2*forward) }
  }
  const u = ray(a, 1, beamRadius(first.beam.level)), v = ray(b, -1, beamRadius(second.beam.level))
  if (!u || !v || u.x*v.x + u.y*v.y + u.z*v.z > -.8) return false
  const radii = beamRadius(first.beam.level) + beamRadius(second.beam.level)
  if (Math.hypot(dx + v.x*v.t - u.x*u.t, dy + v.y*v.t - u.y*u.t, dz + v.z*v.t - u.z*u.t) > radii) return false

  // Credit up to 400 ms of the earlier beam's travel. This lets a later
  // counter meet an advancing beam before it reaches the midpoint.
  const startA = first.beam.firedAt ?? first.attackAt
  const startB = second.beam.firedAt ?? second.attackAt
  const start = Math.max(startA, startB)
  const speedA = profiles[first.kind].speed * distance / (2*u.t)
  const speedB = profiles[second.kind].speed * distance / (2*v.t)
  const lead = (speedA * Math.min(400, start-startA) + speedB * Math.min(400, start-startB)) / 1000
  return Math.ceil(start + 100 + 1000 * Math.max(0, distance - radii - lead) / (speedA + speedB))
}

function send(socket, packet) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(packet))
}

const grid = () => ({ ready: [false, false], start: 0, winner: null })
const racePacket = race => ({ type: 'race', ...race, now: Date.now() })

function readKart(data) {
  const { start, dist, side, speed, angle, steer, drift, boost } = data || {}
  if (![start, dist, side, speed, angle, steer].every(Number.isFinite) ||
      dist < 0 || dist > 10000 || Math.abs(side) > 9 || speed < 0 || speed > 80 ||
      Math.abs(angle) > 2 || Math.abs(steer) > 1 ||
      typeof drift !== 'boolean' || typeof boost !== 'boolean') return null
  const packet={ start, dist, side, speed, angle, steer, drift, boost }
  if (Number.isFinite(data.air) && data.air>=0 && data.air<=10) packet.air=data.air
  return packet
}

export class Battle extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
  }

  player(slot) {
    return this.ctx.getWebSockets(String(slot)).find(ws => ws.readyState === WebSocket.OPEN)
  }

  fetch(request) {
    const slot = Number(new URL(request.url).pathname.at(-1))
    if (this.player(slot)) return new Response('Battle slot in use', { status: 409 })
    const [client, socket] = Object.values(new WebSocketPair())
    this.ctx.acceptWebSocket(socket, [String(slot)])
    const peer = this.player(1-slot)
    const other = peer?.deserializeAttachment()
    // An unset world is the original arena. Preserve its initial wire protocol.
    // If both links dropped, restore the world only. Each guest still
    // needs their private key to claim the round at this seat.
    const world = other ? other.world : recoveryDeadline(this.ctx.storage, Date.now()) ? 'haven' : undefined
    socket.serializeAttachment({ slot, rate: 0, attackAt: 0, hitAt: 0, hp: 100, world })
    send(socket, { type: 'ready', peer: !!peer })
    send(peer, { type: 'peer', online: true })
    if (world) send(socket, { type: 'world', world })
    if (world === 'kart') this.race(grid())
    if (other?.pose) send(socket, { type: 'pose', ...other.pose })
    this.health()
    return new Response(null, { status: 101, webSocket: client })
  }

  broadcast(packet) {
    for (const socket of this.ctx.getWebSockets()) send(socket, packet)
  }

  // Store the same starting clock and result on both live attachments.
  race(race) {
    const players = [0, 1].map(slot => {
      const ws = this.player(slot)
      const p = ws?.deserializeAttachment()
      return p && { ws, p }
    })
    if (!race.start && players.every((entry, slot) => !entry || race.ready[slot])) {
      race.start = Date.now() + 3000
    }
    const packet = racePacket(race)
    for (const { ws, p } of players.filter(Boolean)) {
      ws.serializeAttachment({ ...p, race, kartAt: 0, extrasAt: 0 })
      send(ws, packet)
    }
  }

  kart(socket, p, peer, msg, now) {
    const race = p.race ?? grid()
    if (msg.type === 'kartReady') {
      const next = race.winner === null ? race : grid()
      if (next.start || next.ready[p.slot]) return
      next.ready[p.slot] = true
      return this.race(next)
    }
    if (!race.start || now < race.start || race.winner !== null) return
    if (msg.type !== 'kart' && msg.start !== race.start) return
    const host = p.slot === 0 || !peer
    if (msg.type === 'kartFinish') {
      const winner = msg.winner === undefined ? p.slot : msg.winner
      if (winner !== p.slot && !(host && Number.isInteger(winner) && winner >= 2 && winner <= 5)) return
      return this.race({ ...race, winner })
    }
    if (msg.type === 'kartUse' && !host) {
      return send(peer, { type: 'kartUse', start: race.start, ...(msg.back===true?{back:true}:{}) })
    }
    if (msg.type === 'kartExtras') {
      if (!host || !peer || !msg.data || typeof msg.data !== 'object' || Array.isArray(msg.data) ||
          p.extrasAt > now + 200) return
      // CPU and pickup updates have a separate 15 Hz budget from driver telemetry.
      p.extrasAt = Math.max(now, p.extrasAt || 0) + 1000 / 15
      socket.serializeAttachment(p)
      return send(peer, { type: 'kartExtras', start: race.start, data: msg.data })
    }
    if (msg.type !== 'kart' || !peer || p.kartAt > now + 450) return
    const data = readKart(msg.data)
    if (!data || data.start !== race.start) return
    p.kartAt = Math.max(now, p.kartAt || 0) + 50
    socket.serializeAttachment(p)
    send(peer, { type: 'kart', data })
  }

  changeWorld(world) {
    // Replace both players' combat state together, retaining the room and
    // signaling rate limits. Old projectiles and alarms must not cross worlds.
    discardRecovery(this.ctx.storage)
    let stop = false
    for (const socket of this.ctx.getWebSockets()) {
      const p = socket.deserializeAttachment()
      if (!p || socket.readyState !== WebSocket.OPEN) continue
      if (p.haven?.upload) discardInputs(this.ctx.storage)
      if (p.beam || p.clash) stop = true
      socket.serializeAttachment({
        slot: p.slot, world, synced: p.synced, signalAt: p.signalAt, nightAt: p.nightAt,
        rate: 0, attackAt: 0, hitAt: 0, hp: 100
      })
    }
    this.schedule()
    if (stop) this.broadcast({ type: 'stop' })
    this.broadcast({ type: 'world', world })
    if (world === 'kart') this.race(grid())
    this.health()
  }

  health() {
    const now = Date.now()
    const players = [0, 1].map(slot => this.player(slot)?.deserializeAttachment())
    this.broadcast({
      type: 'health', hp: players.map(p => p?.hp ?? 100),
      guard: players.map(p => !!p?.guard),
      ki: players.map(p => balance(p, now)),
      delay: players.map(p => Math.max(0, (p?.regenAt || 0) - now)),
      respawn: players.map(p => Math.max(0, (p?.respawn || 0) - now))
    })
  }

  damage(socket, amount, now, hit) {
    const target = socket?.deserializeAttachment()
    if (!target || target.hp === 0 || target.shield > now || !this.player(1-target.slot)) return
    if (target.guard) {
      amount = Math.ceil(amount / 5)
      if (hit) hit.blocked = true
    }
    target.hp = Math.max(0, (target.hp ?? 100) - amount)
    if (hit) send(socket, hit)
    if (!target.hp) {
      target.guard = false
      target.respawn = now + 3500
      if (target.beam) send(this.player(1-target.slot), { type: 'stop' })
      target.beam = target.clash = null
      target.punchAt = target.kiAt = 0
    }
    socket.serializeAttachment(target)
    if (!target.hp) this.schedule()
    this.health()
  }

  // Beam timers and clash scores live on the sockets so hibernation doesn't
  // reset a match. The only clock shared by the players is the room alarm.
  schedule(deadline = Infinity) {
    const now = Date.now()
    for (const socket of this.ctx.getWebSockets()) {
      const player = socket.deserializeAttachment()
      if (player?.beam?.firing) deadline = Math.min(deadline, player.beam.expires)
      if (player?.respawn) deadline = Math.min(deadline, player.respawn)
      if ((player?.haven?.resumeKey || player?.haven?.upload) && player.haven.expires > now)
        deadline = Math.min(deadline, player.haven.expires)
    }
    this.deadline = deadline
    if (deadline < Infinity) this.ctx.storage.setAlarm(deadline)
    else this.ctx.storage.deleteAlarm()
  }

  checkClash(a, b, now) {
    if (!a?.beam?.firing || !b?.beam?.firing || a.hp === 0 || b.hp === 0 ||
        a.beam.expires <= now || b.beam.expires <= now) return
    const arrives = meetingTime(a, b)
    if (!arrives || arrives >= Math.min(a.beam.expires, b.beam.expires)) return
    if (arrives > now) {
      if (!this.deadline || this.deadline > arrives) {
        this.deadline = arrives
        this.ctx.storage.setAlarm(arrives)
      }
      return
    }
    for (const socket of this.ctx.getWebSockets()) {
      const player = socket.deserializeAttachment()
      if (!player) continue
      // Store tenths so opposing fractional taps can cancel exactly.
      const bonus = player.kind === 'galick' ? 2 : player.kind === 'kame' ? 1 : 0
      const weight = 10 + (player.beam.level - 1) + bonus
      player.beam = null
      player.clash = { count: 0, weight, last: 0, key: '' }
      socket.serializeAttachment(player)
    }
    this.schedule()
    this.broadcast({ type: 'clash', score: 0 })
  }

  finish() {
    const a = this.player(0)?.deserializeAttachment().clash
    const b = this.player(1)?.deserializeAttachment().clash
    if (!a || !b) return
    for (const socket of this.ctx.getWebSockets()) {
      const player = socket.deserializeAttachment()
      if (!player) continue
      player.clash = null
      socket.serializeAttachment(player)
    }
    const winner = a.count === b.count ? null : a.count > b.count ? 0 : 1
    this.broadcast({ type: 'result', winner })
    if (winner !== null) this.damage(this.player(1-winner), 35, Date.now())
    this.schedule()
  }

  webSocketMessage(socket, text) {
    if (typeof text !== 'string' || text.length > 192064) return socket.close(4000, 'Invalid packet')
    const p = socket.deserializeAttachment()
    if (!p) return
    let msg
    try { msg = JSON.parse(text) } catch { return socket.close(4000, 'Invalid JSON') }
    if (!msg || typeof msg.type !== 'string') return
    const now = Date.now()
    const peer = this.player(1-p.slot)
    if (msg.type === 'syncHealth') {
      if (p.synced > now - 1000) return
      p.synced = now
      socket.serializeAttachment(p)
      if (p.world) send(socket, { type: 'world', world: p.world })
      if (p.world === 'kart') send(socket, racePacket(p.race ?? grid()))
      return this.health()
    }
    if (msg.type === 'night') {
      if (p.world !== 'night' || !peer || peer.deserializeAttachment()?.world !== 'night' ||
          !msg.data || typeof msg.data !== 'object' || Array.isArray(msg.data) ||
          text.length > 2048 || encoder.encode(text).length > 2048 || p.nightAt > now + 450) return
      // Ten packets of jitter allowance at a sustained 20 updates per second.
      p.nightAt = Math.max(now, p.nightAt || 0) + 50
      socket.serializeAttachment(p)
      return send(peer, { type: 'night', data: msg.data })
    }
    if (msg.type === 'rtc') {
      if (!peer || typeof msg.data !== 'string' || msg.data.length > 32000 || p.signalAt > now + 2000) return
      p.signalAt = Math.max(now, p.signalAt || 0) + 100
      socket.serializeAttachment(p)
      return send(peer, { type: 'rtc', data: msg.data })
    }
    // Oversized duet submissions are ignored without taking down the
    // room socket. Legitimate headers and 32-edge chunks fit in 512 bytes.
    if (msg.type === 'haven' && (text.length > 512 || encoder.encode(text).length > 512)) return
    if (msg.type === 'kartExtras') {
      if (p.world !== 'kart' || text.length > 4600 || encoder.encode(text).length > 4600) return
    } else if (text.length > 512) return socket.close(4000, 'Invalid packet')
    if (msg.type === 'world') {
      if (['night', 'arena', 'kart', 'haven'].includes(msg.world) && msg.world !== (p.world || 'arena')) {
        this.changeWorld(msg.world)
      }
      return
    }
    if (p.world === 'haven') return handleHaven(socket, p, peer, msg, now, send, this.ctx.storage)
    if (p.world === 'kart') return this.kart(socket, p, peer, msg, now)
    if (p.world === 'night' && msg.type !== 'pose') return
    if (p.hp === 0) return
    if (p.clash) {
      const { key } = msg
      if (msg.type !== 'mash' || (key !== 'a' && key !== 'd') ||
          key === p.clash.key || now - p.clash.last < 50) return
      const other = peer?.deserializeAttachment().clash
      if (!other) return
      p.clash.key = key
      p.clash.last = now
      p.clash.count += p.clash.weight
      socket.serializeAttachment(p)
      const delta = (p.clash.count - other.count) * (p.slot ? -1 : 1)
      const score = Math.max(-12, Math.min(12, delta / 10))
      this.broadcast({ type: 'score', score })
      if (Math.abs(score) >= 12) this.finish()
      return
    }

    if (msg.type === 'guard') {
      if (typeof msg.active !== 'boolean' || (msg.active && p.beam) || !!p.guard === msg.active) return
      p.guard = msg.active
      socket.serializeAttachment(p)
      this.health()
    } else if (msg.type === 'pose') {
      const pose = readPose(msg,p.world==='night')
      if (!pose || p.rate > now + 200) return
      p.rate = Math.max(now, p.rate) + 40
      p.pose = pose
      socket.serializeAttachment(p)
      send(peer, { type: 'pose', ...pose })
      if (p.beam?.firing) this.checkClash(p, peer?.deserializeAttachment(), now)
    } else if (msg.type === 'attack') {
      const { kind, side } = msg
      const pose = readPose(msg.pose)
      if (p.guard || !pose || !moves.has(kind) || (side !== 1 && side !== -1) || now - p.attackAt < 80) return
      if (!afford(p, kind, 1, now, !beams.has(kind))) {
        send(socket, { type: 'empty' })
        return this.health()
      }
      p.pose = pose
      p.attackAt = now
      p.kind = kind
      if (kind === 'ki') p.kiAt = now
      if (kind === 'punch') p.punchAt = now
      const wasBeam = p.beam
      p.beam = beams.has(kind) ? { firing: false, started: now } : null
      socket.serializeAttachment(p)
      send(peer, { type: 'attack', kind, side, pose })
      if (!p.beam && kiCost(kind, 1) > 0) this.health()
      if (p.beam || wasBeam) this.schedule()
    } else if (msg.type === 'fire' && p.beam && !p.beam.firing) {
      // A charge can be held indefinitely. The safety timeout starts at release.
      const allowed = 1 + Math.floor((now - (p.beam.started ?? now) + 150) / 500)
      const level = Number.isInteger(msg.level) ? Math.max(1, Math.min(10, allowed, msg.level)) : 1
      if (!afford(p, p.kind, level, now, true)) {
        p.beam = null
        socket.serializeAttachment(p)
        send(socket, { type: 'empty' })
        send(peer, { type: 'stop' })
        return this.health()
      }
      p.beam.level = level
      p.beam.firedAt = now
      p.beam.launch = readPose(msg.pose) ?? p.pose
      p.beam.expires = now + 9000
      p.beam.firing = true
      socket.serializeAttachment(p)
      send(peer, { type: 'fire', level, pose:p.beam.launch })
      this.health()
      this.schedule()
      this.checkClash(p, peer?.deserializeAttachment(), now)
    } else if (msg.type === 'stop' && p.beam) {
      p.beam = null
      socket.serializeAttachment(p)
      send(peer, { type: 'stop' })
      this.schedule()
    } else if (msg.type === 'hit') {
      const { kind, dx, dy, dz } = msg
      if (!peer || !moves.has(kind) || ![dx,dy,dz].every(Number.isFinite) ||
          Math.abs(Math.hypot(dx,dy,dz)-1) > .06 || now - p.hitAt < 65) return
      if (kind === 'punch' && (!p.punchAt || now - p.punchAt > 600)) return
      if (kind === 'ki' && (!p.kiAt || now - p.kiAt > 3000)) return
      if (beams.has(kind) && (kind !== p.kind || !p.beam?.firing || now > p.beam.expires)) return
      if (kind === 'punch') p.punchAt = 0
      if (beams.has(kind)) p.beam.landed = true
      p.hitAt = now
      socket.serializeAttachment(p)
      const power = p.beam?.level || 1
      this.damage(peer, profiles[kind].damage + (beams.has(kind) ? Math.floor(power / 2) : 0),
        now, { type: 'hit', kind, dx, dy, dz })
    }
  }

  alarm() {
    const now = Date.now()
    const deadline = recoveryDeadline(this.ctx.storage, now)
    discardInputs(this.ctx.storage, now)
    for (const socket of this.ctx.getWebSockets()) {
      const p = socket.deserializeAttachment()
      if ((p?.confirmedResume && !deadline) || (p?.haven?.resumeKey && p.haven.expires <= now)) {
        delete p.confirmedResume
        if (p.haven?.expires <= now) delete p.haven
        socket.serializeAttachment(p)
      }
      if (p?.respawn && now >= p.respawn) {
        p.hp = 100
        p.ki = 100
        p.regenAt = 0
        p.guard = false
        p.respawn = 0
        p.shield = now + 1500
        p.pose = null
        socket.serializeAttachment(p)
        this.health()
      }
      if (!p?.beam?.firing || now < p.beam.expires) continue
      p.beam = null
      socket.serializeAttachment(p)
      send(this.player(1-p.slot), { type: 'stop' })
    }
    this.schedule(deadline)
    this.checkClash(this.player(0)?.deserializeAttachment(), this.player(1)?.deserializeAttachment(), now)
  }

  remove(socket) {
    const p = socket.deserializeAttachment()
    if (!p) return
    socket.serializeAttachment(null)
    const peer = this.player(1-p.slot)
    const other = peer?.deserializeAttachment()
    const deadline = p.world === 'haven' && suspendDuet(this.ctx.storage, p, other, Date.now())
    if (p.world === 'haven' && !deadline) discardInputs(this.ctx.storage)
    if (peer) {
      delete other.haven
      delete other.confirmedResume
      other.clash = other.beam = null
      other.hp = 100
      other.ki = 100
      other.regenAt = 0
      other.guard = false
      other.respawn = other.shield = other.punchAt = other.kiAt = 0
      peer.serializeAttachment(other)
      send(peer, { type: 'peer', online: false })
      if (other.world === 'kart') {
        const race = other.race ?? grid()
        race.ready[p.slot] = false
        this.race(race)
      }
      this.health()
    }
    if (!deadline) this.ctx.storage.deleteAlarm()
  }

  webSocketClose(socket) { this.remove(socket); socket.close() }
  webSocketError(socket) { this.remove(socket); socket.close() }
}
