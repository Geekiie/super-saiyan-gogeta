// This transport lives outside the reloadable game. A new scene sees the same
// socket, room code and peer, even if the other player hasn't updated yet.
export function createNetwork(baseUrl, onChange = () => {}) {
  let socket, timer, heartbeat, pending
  let code = '', slot = 0, other = null, status = 'idle', ping = 0
  let name, token, retries, lastPacket, lastSent, pingSent

  function notify(next, message = '') {
    status = next
    onChange(message)
  }

  function stop() {
    clearTimeout(timer)
    clearInterval(heartbeat)
    const old = socket
    socket = null
    return old
  }

  function leave(error = '') {
    const old = stop()
    if (old?.readyState === WebSocket.OPEN) old.send('bye')
    old?.close(1000)
    pending?.reject(new Error(error || 'Connection cancelled.'))
    const initial = !!pending
    pending = null
    code = ''
    slot = ping = 0
    other = null
    token = null
    notify('idle', initial ? '' : error)
  }

  function lost() {
    const old = stop()
    old?.close(3001)
    if (pending) return leave('Could not connect. Check your internet and try again.')
    timer = setTimeout(open, Math.min(5000, 350 * 2 ** retries++) + Math.random() * 250)
    notify('reconnecting')
  }

  function measure() {
    if (socket?.readyState !== WebSocket.OPEN) return
    pingSent = performance.now()
    socket.send('ping')
    timer = setTimeout(lost, 9000)
  }

  function open() {
    const resume = !pending
    try {
      socket = new WebSocket(baseUrl + '/v1/' + (code || 'new'))
    } catch {
      return lost()
    }
    const current = socket
    timer = setTimeout(lost, 12000)
    current.onopen = () => {
      if (current === socket) current.send(JSON.stringify({ name, token, resume }))
    }
    current.onclose = event => {
      if (current !== socket) return
      if (event.code >= 4000) leave(event.reason || 'Unable to join this room.')
      else lost()
    }
    current.onmessage = event => {
      if (current !== socket) return
      if (event.data === 'pong') {
        clearTimeout(timer)
        ping = Math.round(performance.now() - pingSent)
        return
      }
      const packet = JSON.parse(event.data)
      if (Array.isArray(packet)) {
        if (other) {
          const [x, y, z, yaw, pitch, speed, grounded] = packet
          Object.assign(other, { x, y, z, yaw, pitch, speed, grounded })
        }
        return
      }
      if (packet.code) {
        clearTimeout(timer)
        code = packet.code
        slot = packet.slot
        retries = 0
        measure()
        heartbeat = setInterval(measure, 15000)
        pending?.resolve()
        pending = null
      }
      other = packet.other
      lastPacket = null
      lastSent = -Infinity
      notify('online')
    }
  }

  async function connect(input, nickname) {
    if (status !== 'idle') throw new Error('Already connecting or in a room.')
    const room = input.trim().toUpperCase()
    if (room && !/^[A-Z0-9]{6}$/.test(room)) throw new Error('Enter a six-character room code.')
    name = nickname.trim()
    if (!name || name.length > 32) throw new Error('Choose a player name.')
    token = crypto.randomUUID()
    code = room
    return new Promise((resolve, reject) => {
      pending = { resolve, reject }
      notify('connecting')
      open()
    })
  }

  const round = n => Math.round(n * 1000) / 1000
  function send(self) {
    if (!other || status !== 'online' || socket?.readyState !== WebSocket.OPEN) return
    const now = performance.now()
    if (now - lastSent < 49 || socket.bufferedAmount > 2048) return
    lastSent = now
    const packet = JSON.stringify([
      round(self.x), round(self.y), round(self.z), round(self.yaw % (2 * Math.PI)),
      round(self.pitch), round(self.speed), self.grounded
    ])
    if (packet === lastPacket) return
    socket.send(packet)
    lastPacket = packet
  }

  return {
    connect, send, leave: () => leave(),
    get code() { return code }, get slot() { return slot },
    get other() { return other }, get status() { return status },
    get ping() { return ping }
  }
}
