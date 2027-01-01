// The arena slot is public. It determines which seat may be claimed, never
// who may claim it. Only the two original round capabilities can restore
// the pair, and each proof is bound to its current live socket.
const key = 'haven-reconnect'
export const inputKey = slot => 'haven-inputs-' + slot

export function discardInputs(storage, expiredAt = Infinity) {
  if (!storage) return
  for (const slot of [0, 1]) {
    const journal = storage.kv.get(inputKey(slot))
    if (journal && journal.expires <= expiredAt) storage.kv.delete(inputKey(slot))
  }
}

export function discardRecovery(storage) {
  if (storage?.kv.get(key)) {
    storage.kv.delete(key)
    discardInputs(storage)
  }
}

// Check on access as well as on alarm. A delayed alarm must never give
// either player a longer window or erase a later song's inputs.
function pending(storage, now) {
  const snapshot = storage?.kv.get(key)
  if (!snapshot || snapshot.until > now) return snapshot
  discardRecovery(storage)
}

export const recoveryDeadline = (storage, now) => pending(storage, now)?.until

// A completed duet may lose the final response in transit. Keep the two
// *results* through the original deadline. The input journals are gone.
export function saveReceipts(storage, receipts, expires) {
  storage.kv.put(key, { receipts, until:expires })
  storage.setAlarm(expires)
}

export function suspendDuet(storage, player, other, now) {
  const existing = pending(storage, now)
  const round = player.haven
  if (!round?.resumeKey || !round.selection || round.practice ||
      now < round.start || now >= round.expires) return existing?.until

  // Both sockets can already be closed when their close handlers run.
  // Merge the two original attachments without resetting the deadline.
  const snapshot = existing ?? { start:round.start, until:Math.min(now + 12000, round.expires), seats:[] }
  if (snapshot.start !== round.start) return snapshot.until
  snapshot.seats[player.slot] = round
  if (other?.haven?.start === round.start && other.haven.resumeKey)
    snapshot.seats[other.slot] = other.haven
  storage.kv.put(key, snapshot)
  storage.setAlarm(snapshot.until)
  return snapshot.until
}

function matches(seat, msg) {
  return !!seat?.resumeKey && seat.token === msg.token && seat.resumeKey === msg.resumeKey
}

function offset(storage, slot, round) {
  if (!round.upload) return -1
  const journal = storage.kv.get(inputKey(slot))
  if (journal?.start === round.start && journal.expires === round.expires) return journal.edges.length
}

export function resumeDuet(socket, p, peer, msg, now, send, storage) {
  const reject = () => send(socket, { type:'haven', op:'reject', token:msg.token, reason:'expired' })
  // A duplicate request must not prompt another replay upload.
  if (p.haven?.expires > now) return matches(p.haven, msg) ? undefined : reject()
  const snapshot = pending(storage, now)
  const receipt = snapshot?.receipts?.[p.slot]
  if (matches(receipt, msg)) {
    return send(socket, { type:'haven', op:'verdict', token:receipt.token, result:receipt.result })
  }
  const seat = snapshot?.seats?.[p.slot]
  const other = peer?.deserializeAttachment()
  if (!matches(seat, msg) || p.world !== 'haven' || other?.world !== 'haven' ||
      other.haven?.expires > now) return reject()
  const partner = snapshot.seats[other.slot]
  if (!partner || other.confirmedResume !== partner.resumeKey) {
    p.confirmedResume = seat.resumeKey
    socket.serializeAttachment(p)
    return
  }
  const pair = [[socket, p, seat], [peer, other, partner]]
  const offsets = pair.map(([, player, round]) => offset(storage, player.slot, round))
  if (offsets.includes(undefined)) {
    discardRecovery(storage)
    return reject()
  }
  storage.kv.delete(key)
  storage.setAlarm(seat.expires)
  // Both attachments must be ready before a synchronous client flushes
  // any queued edges. Neither participant gets a new start time.
  for (const [ws, player, round] of pair) {
    delete player.confirmedResume
    player.haven = round
    ws.serializeAttachment(player)
  }
  for (const [i, [ws,, round]] of pair.entries()) {
    send(ws, { type:'haven', op:'resumed', token:round.token, start:round.start, offset:offsets[i] })
  }
}

export function cancelRecovery(socket, p, peer, msg, now, send, storage) {
  const snapshot = pending(storage, now)
  if (!matches(snapshot?.seats?.[p.slot], msg)) return
  discardRecovery(storage)
  delete p.confirmedResume
  socket.serializeAttachment(p)
  const other = peer?.deserializeAttachment()
  if (other?.confirmedResume) {
    delete other.confirmedResume
    peer.serializeAttachment(other)
    send(peer, { type:'haven', op:'cancel', token:snapshot.seats[other.slot].token })
  }
}

// No new seat can destroy the paused pair by inviting a replacement.
// A *settled* round, on the other hand, never blocks the next invitation.
export function canOffer(storage, now) {
  const snapshot = pending(storage, now)
  if (snapshot?.seats) return false
  if (snapshot) discardRecovery(storage)
  return true
}
