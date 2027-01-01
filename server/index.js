import { DurableObject } from 'cloudflare:workers'

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const allowed = /^(?:null|https:\/\/geekiie\.github\.io|https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?)$/

export default {
  fetch(request, env) {
    const origin = request.headers.get('Origin')
    if (origin && !allowed.test(origin)) return new Response('Forbidden', {status: 403})
    const match = /^\/v1\/(new|[A-Z0-9]{6})$/.exec(new URL(request.url).pathname)
    if (!match || request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return new Response('Super Saiyan Gogeta room service', {status: match ? 426 : 404})
    }
    const code = match[1] === 'new'
      ? Array.from(crypto.getRandomValues(new Uint8Array(6)), n => alphabet[n & 31]).join('')
      : match[1]
    const headers = new Headers(request.headers)
    headers.set('X-Room', code)
    return env.ROOMS.getByName(code).fetch(new Request(request, { headers }))
  }
}

function spawn(slot, name) {
  return { slot, name, x: 0, y: 0, z: slot ? 0 : 5, yaw: slot ? Math.PI : 0,
    pitch: 0, speed: 0, grounded: true }
}

// Only movement is client-controlled. Never forward arbitrary client messages.
function validMove(packet) {
  if (!Array.isArray(packet) || packet.length !== 7 || !packet.slice(0, 6).every(Number.isFinite)) return false
  const [x, y, z, yaw, pitch, speed, grounded] = packet
  return x*x + z*z <= 18*18 && y >= 0 && y <= 4 && Math.abs(yaw) <= 6.284 &&
    Math.abs(pitch) <= 1.571 && speed >= 0 && speed <= 10 && typeof grounded === 'boolean'
}

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
  }

  fetch(request) {
    if (this.ctx.getWebSockets().length >= 6) return new Response('Busy', {status: 429})
    const [client, socket] = Object.values(new WebSocketPair())
    this.ctx.acceptWebSocket(socket)
    socket.serializeAttachment({
      code: request.headers.get('X-Room'),
      create: new URL(request.url).pathname === '/v1/new',
      started: Date.now()
    })
    return new Response(null, {status: 101, webSocket: client})
  }

  players() {
    const result = [null, null]
    for (const socket of this.ctx.getWebSockets()) {
      const session = socket.deserializeAttachment()
      if (session?.player && socket.readyState === WebSocket.OPEN) result[session.player.slot] = socket
    }
    return result
  }

  join(socket, session, hello) {
    const { code, create, started } = session
    const { name, token, resume } = hello || {}
    if (Date.now() - started > 15000 || typeof name !== 'string' || !name.trim() ||
        name.length > 32 || /[\p{Cc}\p{Cf}]/u.test(name) || typeof token !== 'string' ||
        !/^[a-f0-9-]{36}$/.test(token)) return socket.close(4000, 'Invalid player details.')
    const players = this.players()
    const claims = players.map((peer, i) => {
      if (peer) return peer.deserializeAttachment().token
      const held = this.ctx.storage.kv.get(String(i))
      return held && held.until > Date.now() ? held.token : null
    })
    let slot
    if (resume) {
      slot = claims.indexOf(token)
      if (slot === -1) return socket.close(4001, 'Room expired. Join again with a new code.')
      // A broken connection may still look open from the server.
      const previous = players[slot]
      if (previous) {
        previous.serializeAttachment(null)
        previous.close(4002, 'Session restored.')
      }
      this.ctx.storage.kv.delete(String(slot))
    } else if (create) {
      if (claims.some(Boolean)) return socket.close(4003, 'Code in use. Try creating again.')
      slot = 0
    } else {
      if (!players.some(Boolean)) return socket.close(4004, 'Room not found. Check the code.')
      slot = claims.indexOf(null)
      if (slot === -1) return socket.close(4005, 'Room full. Both players are connected.')
    }
    const player = spawn(slot, name)
    const peer = players[1-slot]
    socket.serializeAttachment({ token, player, last: 0 })
    socket.send(JSON.stringify({ code, slot, other: peer?.deserializeAttachment().player || null }))
    peer?.send(JSON.stringify({ other: player }))
  }

  webSocketMessage(socket, data) {
    if (typeof data !== 'string' || data.length > 256) return socket.close(4000, 'Invalid packet.')
    const session = socket.deserializeAttachment()
    if (!session) return
    if (data === 'bye') {
      this.remove(socket, true)
      return socket.close(1000, 'Left room')
    }
    let packet
    try { packet = JSON.parse(data) } catch { return socket.close(4000, 'Invalid packet.') }
    if (!session.player) return this.join(socket, session, packet)
    if (!validMove(packet)) return
    const now = Date.now()
    // Allow short bursts from network jitter, but bound sustained relay traffic.
    if (session.last > now + 200) return
    session.last = Math.max(now, session.last) + 33
    const [x, y, z, yaw, pitch, speed, grounded] = packet
    Object.assign(session.player, { x, y, z, yaw, pitch, speed, grounded })
    socket.serializeAttachment(session)
    this.players()[1-session.player.slot]?.send(data)
  }

  remove(socket, intentional) {
    const session = socket.deserializeAttachment()
    if (!session?.player) return
    socket.serializeAttachment(null)
    const slot = session.player.slot
    // Persist only a short-lived slot reservation during an unexpected outage.
    if (!intentional) {
      const until = Date.now() + 90000
      this.ctx.storage.kv.put(String(slot), { token: session.token, until })
      this.ctx.storage.setAlarm(until)
    }
    this.players()[1-slot]?.send(JSON.stringify({ other: null }))
  }

  webSocketClose(socket, code) {
    this.remove(socket, code === 1000 || code === 1001)
    socket.close()
  }

  webSocketError(socket) {
    this.remove(socket, false)
    socket.close()
  }

  alarm() {
    for (const [key, claim] of this.ctx.storage.kv.list()) {
      if (claim.until <= Date.now()) this.ctx.storage.kv.delete(key)
    }
  }
}
