import {readPerformance} from '../game/haven/observe.js'
import * as catalog from '../game/haven/catalog.js'

// Solo world choreography only. This socket attachment is independent of
// verified duet input journals, so no presence message can earn a reward.
export function performanceEvent(socket,p,peer,msg,now,send) {
  if (p?.world!=='haven' || !peer || p.performanceAt>now+320) return
  const packet = readPerformance(msg,catalog)
  if (!packet) return
  const other = peer.deserializeAttachment()
  if (other?.world!=='haven') return
  const {run,seq,kind,weapon,age,pose,id,version,keys} = packet
  const current = p.performance
  if (run<=p.performanceClosed || (current && (run<current.run ||
      (run===current.run && (seq<=current.seq || current.id!==id || current.version!==version ||
        current.keys!==keys))))) return

  if (kind==='stop') {
    if (run!==current?.run) return
    p.performanceClosed = run
    delete p.performance
  } else {
    if (p.haven?.expires>now || (other.haven?.start && other.haven.expires>now)) return
    if (kind==='pose') {
      if (current?.run===run) {
        if (weapon!==current.weapon || age<current.age ||
            (current.ending && current.ending!==pose)) return
      }
      const ending = pose==='playing'||pose==='paused' ? null : pose
      p.performance = {run,seq,id,version,...(keys===5&&{keys}),weapon,age,ending,until:now+3000}
    } else {
      if (current?.run!==run || current.ending || current.until<now) return
      current.seq = seq
    }
  }

  // 25 sustained events/s plus a small chord and packet jitter allowance.
  p.performanceAt = Math.max(p.performanceAt||0,now)+40
  socket.serializeAttachment(p)
  // Earlier clients interpret any known performance kind as a Bellhart.
  // Their decoder ignores this envelope for encounters they cannot draw.
  send(peer,id ? {...packet,kind:'scene',action:kind} : packet)
}
