import { DurableObject } from 'cloudflare:workers'

const allowed = /^(?:null|https:\/\/geekiie\.github\.io|https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?)$/
const beams = new Set(['kame', 'galick', 'masenko'])
const moves = new Set([...beams, 'ki', 'punch'])
const duration = 5000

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

function readPose(input) {
  const { x, y, z, yaw, pitch, speed, grounded, flying } = input || {}
  if (![x,y,z,yaw,pitch,speed].every(Number.isFinite) || x*x + z*z > 324 || y < 0 || y > 20 ||
      Math.abs(yaw) > 6.284 || Math.abs(pitch) > 1.571 || speed < 0 || speed > 30 ||
      typeof grounded !== 'boolean' || typeof flying !== 'boolean') return null
  return { x, y, z, yaw, pitch, speed, grounded, flying }
}

// Compare the two rays where they cross the plane halfway between the
// fighters. This also handles collinear beams and vertically separated pilots.
function opposed(a, b) {
  const dx = b.x-a.x, dy = b.y-a.y, dz = b.z-a.z
  const distance = Math.hypot(dx, dy, dz)
  if (distance < .1 || distance > 50) return false
  function ray({ yaw, pitch }, sign) {
    const x = -Math.sin(yaw)*Math.cos(pitch), y = Math.sin(pitch), z = -Math.cos(yaw)*Math.cos(pitch)
    const forward = sign*(x*dx + y*dy + z*dz)/distance
    if (forward < .45) return null
    return { x, y, z, t: distance/(2*forward) }
  }
  const u = ray(a, 1), v = ray(b, -1)
  if (!u || !v || u.x*v.x + u.y*v.y + u.z*v.z > -.3) return false
  return Math.hypot(dx + v.x*v.t - u.x*u.t, dy + v.y*v.t - u.y*u.t, dz + v.z*v.t - u.z*u.t) <= 1.2
}

function send(socket, packet) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(packet))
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
    socket.serializeAttachment({ slot, rate: 0, attackAt: 0, hitAt: 0, hp: 100 })
    const peer = this.player(1-slot)
    send(socket, { type: 'ready', peer: !!peer })
    send(peer, { type: 'peer', online: true })
    const other = peer?.deserializeAttachment()
    if (other?.pose) send(socket, { type: 'pose', ...other.pose })
    this.health()
    return new Response(null, { status: 101, webSocket: client })
  }

  broadcast(packet) {
    for (const socket of this.ctx.getWebSockets()) send(socket, packet)
  }

  health() {
    const now = Date.now()
    const players = [0, 1].map(slot => this.player(slot)?.deserializeAttachment())
    this.broadcast({
      type: 'health', hp: players.map(p => p?.hp ?? 100),
      respawn: players.map(p => Math.max(0, (p?.respawn || 0) - now))
    })
  }

  damage(socket, amount, now, hit) {
    const target = socket?.deserializeAttachment()
    if (!target || target.hp === 0 || target.shield > now || !this.player(1-target.slot)) return
    target.hp = Math.max(0, (target.hp ?? 100) - amount)
    if (hit) send(socket, hit)
    if (!target.hp) {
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
  schedule() {
    let deadline = Infinity
    for (const socket of this.ctx.getWebSockets()) {
      const player = socket.deserializeAttachment()
      if (player?.beam?.firing) deadline = Math.min(deadline, player.beam.expires)
      if (player?.clash) deadline = Math.min(deadline, player.clash.end)
      if (player?.respawn) deadline = Math.min(deadline, player.respawn)
    }
    if (deadline < Infinity) this.ctx.storage.setAlarm(deadline)
    else this.ctx.storage.deleteAlarm()
  }

  checkClash(a, b, now) {
    if (a.hp === 0 || b?.hp === 0 || !a.beam?.firing || a.beam.expires <= now || !b?.beam?.firing || b.beam.expires <= now ||
        !opposed(a.pose, b.pose)) return
    for (const socket of this.ctx.getWebSockets()) {
      const player = socket.deserializeAttachment()
      if (!player) continue
      player.beam = null
      player.clash = { count: 0, last: 0, key: '', end: now + duration }
      socket.serializeAttachment(player)
    }
    this.ctx.storage.setAlarm(now + duration)
    this.broadcast({ type: 'clash', score: 0, duration })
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
      return this.health()
    }
    if (msg.type === 'rtc') {
      if (!peer || typeof msg.data !== 'string' || msg.data.length > 32000 || p.signalAt > now + 2000) return
      p.signalAt = Math.max(now, p.signalAt || 0) + 100
      socket.serializeAttachment(p)
      return send(peer, { type: 'rtc', data: msg.data })
    }
    if (text.length > 512) return socket.close(4000, 'Invalid packet')
    if (p.hp === 0) return
    if (p.clash) {
      if (now >= p.clash.end) return this.finish()
      const { key } = msg
      if (msg.type !== 'mash' || (key !== 'a' && key !== 'd') ||
          key === p.clash.key || now - p.clash.last < 50) return
      const other = peer?.deserializeAttachment().clash
      if (!other) return
      p.clash.key = key
      p.clash.last = now
      p.clash.count++
      socket.serializeAttachment(p)
      const score = (p.clash.count - other.count) * (p.slot ? -1 : 1)
      this.broadcast({ type: 'score', score })
      if (Math.abs(score) >= 12) this.finish()
      return
    }

    if (msg.type === 'pose') {
      const pose = readPose(msg)
      if (!pose || p.rate > now + 200) return
      p.rate = Math.max(now, p.rate) + 40
      p.pose = pose
      socket.serializeAttachment(p)
      send(peer, { type: 'pose', ...pose })
      if (p.beam?.firing) this.checkClash(p, peer?.deserializeAttachment(), now)
    } else if (msg.type === 'attack') {
      const { kind, side } = msg
      const pose = readPose(msg.pose)
      if (!pose || !moves.has(kind) || (side !== 1 && side !== -1) || now - p.attackAt < 80) return
      p.pose = pose
      p.attackAt = now
      p.kind = kind
      if (kind === 'ki') p.kiAt = now
      if (kind === 'punch') p.punchAt = now
      const wasBeam = p.beam
      p.beam = beams.has(kind) ? { firing: false, started: now } : null
      socket.serializeAttachment(p)
      send(peer, { type: 'attack', kind, side, pose })
      if (p.beam || wasBeam) this.schedule()
    } else if (msg.type === 'fire' && p.beam && !p.beam.firing) {
      // A charge can be held indefinitely. The safety timeout starts at release.
      const allowed = 1 + Math.floor((now - (p.beam.started ?? now) + 150) / 500)
      const level = Number.isInteger(msg.level) ? Math.max(1, Math.min(10, allowed, msg.level)) : 1
      p.beam.level = level
      p.beam.expires = now + 6500
      p.beam.firing = true
      socket.serializeAttachment(p)
      send(peer, { type: 'fire', level })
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
      p.hitAt = now
      socket.serializeAttachment(p)
      const power = p.beam?.level || 1
      this.damage(peer, kind === 'punch' ? 12 : kind === 'ki' ? 8 : 6 + Math.floor(power / 2),
        now, { type: 'hit', kind, dx, dy, dz })
    }
  }

  alarm() {
    const now = Date.now()
    for (const socket of this.ctx.getWebSockets()) {
      const p = socket.deserializeAttachment()
      if (p?.respawn && now >= p.respawn) {
        p.hp = 100
        p.respawn = 0
        p.shield = now + 1500
        p.pose = null
        socket.serializeAttachment(p)
        this.health()
      }
      if (p?.clash) {
        if (now >= p.clash.end) return this.finish()
        return this.ctx.storage.setAlarm(p.clash.end)
      }
      if (!p?.beam?.firing || now < p.beam.expires) continue
      p.beam = null
      socket.serializeAttachment(p)
      send(this.player(1-p.slot), { type: 'stop' })
    }
    this.schedule()
  }

  remove(socket) {
    const p = socket.deserializeAttachment()
    if (!p) return
    socket.serializeAttachment(null)
    const peer = this.player(1-p.slot)
    if (peer) {
      const other = peer.deserializeAttachment()
      other.clash = other.beam = null
      other.hp = 100
      other.respawn = other.shield = other.punchAt = other.kiAt = 0
      peer.serializeAttachment(other)
      send(peer, { type: 'peer', online: false })
      this.health()
    }
    this.ctx.storage.deleteAlarm()
  }

  webSocketClose(socket) { this.remove(socket); socket.close() }
  webSocketError(socket) { this.remove(socket); socket.close() }
}
