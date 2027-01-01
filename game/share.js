// Each direction makes its own offer. Sharing at the same time never causes
// two offers to race on a single peer connection. Only signaling uses the room.
export function createShare(state, toast) {
  let net, peer, room, pending = null, outgoing = null, incoming = null
  const notify = () => document.dispatchEvent(new Event('shareui'))
  const available = () => state.inRoom && net?.status === 'online' && net.other &&
    state.channel?.online && state.channel.peer
  const current = link => !!link && (incoming === link || outgoing === link)
  const release = stream => stream?.getTracks().forEach(track => track.stop())

  function signal(link, packet) {
    if (!available() || net.other !== peer || net.code !== room) return false
    const data = JSON.stringify({ id:link.id, ...packet })
    return data.length <= 32000 && state.channel.send({type:'rtc', data})
  }

  function close(link, tell = true) {
    if (!current(link)) return
    if (tell) signal(link, {stop:true})
    if (link === outgoing) outgoing = null
    else incoming = null
    clearTimeout(link.timer)
    link.pc.close()
    release(link.stream)
    notify()
  }

  function stop() {
    pending = null
    close(outgoing)
    close(incoming)
    notify()
  }

  function sync(next) {
    net = next
    const nextPeer = available() ? net.other : null
    if (nextPeer !== peer || room !== net.code) {
      if (pending || outgoing || incoming) stop()
      peer = nextPeer
      room = net.code
    }
  }

  function failed(link) {
    if (!current(link)) return
    close(link)
    toast('Screen connection failed. Check that both players are updated and try again.')
  }

  function connect(id, stream, pose) {
    const pc = new RTCPeerConnection({ iceServers:[{urls:'stun:stun.cloudflare.com:3478'}] })
    const player = stream ? state.self : net.other
    const {x, y, z, yaw, pitch} = pose
    const link = {id, pc, stream, queue:Promise.resolve(), candidates:[],
      slot:player.slot, name:player.name, pose:{x,y,z,yaw,pitch}}
    if (stream) outgoing = link
    else incoming = link
    link.timer = setTimeout(() => failed(link), 18000)
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') clearTimeout(link.timer)
      if (pc.connectionState === 'failed') failed(link)
    }
    pc.onicecandidate = ({ candidate }) => {
      if (current(link) && candidate) signal(link, {candidate})
    }
    if (!stream) pc.ontrack = ({ track }) => {
      if (link !== incoming || track.kind !== 'video') return
      link.stream = new MediaStream([track])
      track.onended = () => close(link)
      notify()
    }
    return link
  }

  async function describe(link) {
    await link.pc.setLocalDescription()
    if (current(link) && !signal(link, {description:link.pc.localDescription, pose:link.pose})) failed(link)
  }

  async function toggle() {
    if (outgoing) return close(outgoing)
    if (pending) return
    if (!navigator.mediaDevices?.getDisplayMedia || !window.RTCPeerConnection)
      return toast('Use desktop Chrome or Edge to share a screen.')
    if (!available() || net.other !== peer) return toast('Wait for your friend to join with the latest update.')
    const request = pending = {}
    notify()
    let stream, link
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video:{ width:{ideal:1280}, height:{ideal:720}, frameRate:{ideal:24,max:30} },
        audio:false
      })
      if (pending !== request || !available() || net.other !== peer || net.code !== room)
        return release(stream)
      const [track] = stream.getVideoTracks()
      link = connect(crypto.randomUUID(), stream, state.self)
      track.onended = () => close(link)
      link.pc.addTransceiver(track, {direction:'sendonly', streams:[stream]})
      await describe(link)
    } catch (error) {
      if (link) close(link)
      else release(stream)
      if (pending === request) toast(error.name === 'NotAllowedError'
        ? 'Screen sharing canceled or permission denied.' : 'Could not share this screen. Try another window.')
    } finally {
      if (pending === request) { pending = null; notify() }
    }
  }

  function receive(data) {
    if (!available() || !window.RTCPeerConnection) return
    sync(net)
    let msg
    try { msg = JSON.parse(data) } catch { return }
    if (typeof msg?.id !== 'string' || msg.id.length !== 36) return
    let link = outgoing?.id === msg.id ? outgoing : incoming?.id === msg.id ? incoming : null
    if (msg.stop) return close(link,false)
    if (msg.description?.type === 'offer') {
      if (link) return
      const {x,y,z,yaw,pitch} = msg.pose || {}
      if (![x,y,z,yaw,pitch].every(Number.isFinite) || Math.hypot(x,z)>18 ||
          y<0 || y>20 || Math.abs(yaw)>6.3 || Math.abs(pitch)>1.58) return
      close(incoming)
      try { link = connect(msg.id,null,msg.pose) } catch { return }
    }
    if (!link) return
    // Process trickled candidates after the matching remote description.
    link.queue = link.queue.then(async () => {
      if (!current(link)) return
      const pc = link.pc
      if (msg.description) {
        if (msg.description.type !== (link === outgoing ? 'answer' : 'offer')) return
        await pc.setRemoteDescription(msg.description)
        if (link === incoming) await describe(link)
        for (const candidate of link.candidates.splice(0)) await pc.addIceCandidate(candidate)
      } else if (msg.candidate) {
        if (pc.remoteDescription) await pc.addIceCandidate(msg.candidate)
        else if (link.candidates.length < 64) link.candidates.push(msg.candidate)
      }
    }).catch(() => failed(link))
  }

  window.addEventListener('pagehide', stop)
  return {toggle, receive, sync, stop,
    get screens() {
      return [outgoing,incoming].filter(link => link?.stream)
        .map(({stream, slot, pose, name}) => ({stream, slot, pose, name}))
    },
    get stream() { return incoming?.stream ?? null },
    get sharing() { return !!outgoing },
    get pending() { return !!pending }
  }
}
