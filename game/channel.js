const round = n => Math.round(n * 1000) / 1000

// The room owns the socket. A new runtime only replaces its message handler.
export function createChannel(url) {
  let room = '', socket, receive, timer, heartbeat, retries = 0
  let online = false, peer = false, lastPose, lastCheck, lastSent

  function disconnect() {
    clearTimeout(timer)
    clearInterval(heartbeat)
    const old = socket
    socket = null
    online = peer = false
    old?.close(1000)
  }

  function close() {
    window.removeEventListener('pagehide', close)
    room = ''
    retries = 0
    disconnect()
  }

  function lost() {
    disconnect()
    if (!room) return
    const delay = Math.min(5000, 350 * 2 ** retries++) + Math.random() * 250
    timer = setTimeout(connect, delay)
    receive({type: 'peer', online: false})
  }

  function connect() {
    try {
      socket = new WebSocket(url + '/v1/' + room)
    } catch { return lost() }
    const current = socket
    timer = setTimeout(lost, 12000)
    current.onclose = () => { if (current === socket) lost() }
    current.onmessage = event => {
      if (current !== socket) return
      if (event.data === 'pong') {
        clearTimeout(timer)
        return
      }
      let message
      try { message = JSON.parse(event.data) } catch { return }
      if (!message?.type) return
      if (message.type === 'ready') {
        clearTimeout(timer)
        retries = 0
        online = true
        heartbeat = setInterval(() => {
          if (socket !== current || !online) return
          if (current.readyState !== WebSocket.OPEN) return lost()
          current.send('ping')
          timer = setTimeout(lost, 9000)
        }, 15000)
      }
      if (message.type === 'ready' || message.type === 'peer') {
        peer = message.type === 'ready' ? message.peer : message.online
        lastPose = null
        lastCheck = lastSent = -Infinity
      }
      receive(message)
    }
  }

  function send(message) {
    if (!online || socket.readyState !== WebSocket.OPEN) return false
    socket.send(JSON.stringify(message))
    return true
  }

  function sync(net, state, handler) {
    receive = handler
    if (!state.inRoom || net.status !== 'online') {
      if (room) {
        close()
        receive({type: 'peer', online: false})
      }
      return
    }
    const key = net.code + '/' + net.slot
    if (key !== room) {
      close()
      room = key
      window.addEventListener('pagehide', close)
      connect()
    }
    if (!peer || socket.readyState !== WebSocket.OPEN || socket.bufferedAmount > 2048) return
    const now = performance.now()
    if (now - lastCheck < 49) return
    lastCheck = now
    const p = state.self
    const pose = JSON.stringify({
      type: 'pose', x: round(p.x), y: round(p.y), z: round(p.z),
      yaw: round(p.yaw), pitch: round(p.pitch), speed: round(p.speed),
      grounded: !!p.grounded, flying: !!p.flying
    })
    if (pose === lastPose && now - lastSent < 1500) return
    socket.send(pose)
    lastPose = pose
    lastSent = now
  }

  return { sync, send, close, get online() { return online }, get peer() { return peer } }
}
