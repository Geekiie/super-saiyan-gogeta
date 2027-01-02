const rejected = {
  chart: 'This song or version is unavailable for duets.',
  encounter: 'Both players need the same opponent and song version. Check Esc → Update.',
  busy: 'A duet is already in progress.',
  declined: 'Your partner declined the duet.',
  expired: 'This duet invitation has expired.',
  mode: 'Choose the same duet mode and try again.',
  proof: 'Could not compare your local files.',
  mismatch: 'Choose the same beatmap difficulty and recording on both devices.',
  offline: 'Your partner left the room.'
}

// Sync the start only. Once scheduled, each player's audio clock owns the
// timeline. Packet delays can affect partner effects, never local judgement.
export function createEnsemble(state, callbacks = {}) {
  const now = callbacks.now ?? (() => performance.now())
  const s = state.havenEnsemble ??= {
    samples: [], probes: new Set(), probeAt: 0, attempt: null, invite: null
  }
  const owner = s.owner = {}
  const current = () => s.owner === owner
  const paired = () => state.channel?.online && state.channel.peer
  const send = packet => state.channel?.send({ type: 'haven', ...packet })
  const status = text => callbacks.status?.(text)
  const best = () => s.samples.reduce((a, b) => !a || b.rtt < a.rtt ? b : a, null)

  function clearInvite() {
    if (s.invite) status('')
    s.invite = null
  }

  // Only the opening encounter predates versioned invitations. Private
  // rehearsals must never acquire a public song ID, even after a hot update.
  function identity(m) {
    if (!m || m.practice) return
    if (m.id === undefined && m.version === undefined) return { id:'bellhart', version:1 }
    if (callbacks.catalog) return callbacks.catalog.encounter(m.id, m.version)
    if (m.version === 2 && m.id==='bellhart') return m
    if (m.version === 1 && (m.id === 'bellhart' || m.id === 'windray' || m.id === 'dredger')) return m
  }

  function decline() {
    if (!current() || !s.invite) return
    if (paired()) send({ op: 'decline', offer: s.invite.offer })
    clearInvite()
  }

  function withdraw(a) {
    if (a?.resumeKey && state.channel?.online)
      return send({ op:'cancel', token:a.token, resumeKey:a.resumeKey })
    if (!a || !paired()) return
    if (a.sent) send({ op: 'cancel', token: a.token })
    else if (a.offer) send({ op: 'decline', offer: a.offer })
  }

  function cancel() {
    if (!current()) return
    const a = s.attempt
    s.attempt = null
    withdraw(a)
  }

  function interrupted(reason) {
    const a = s.attempt
    s.attempt = null
    if (!a) return
    if (a.verifying) return callbacks.verdict?.({ verified:false, reason })
    if (a.active && now() >= a.start) {
      status('Partner left. Finish the song solo.')
      return
    }
    callbacks.cancel?.(reason)
    status(reason)
  }

  function consent() {
    const a = s.attempt
    if (!a || a.sent || s.samples.length < 3) return
    a.sent = true
    const selection = a.local ? { practice: 1 } : { chart: a.chart }
    if (a.arts) selection.arts = a.arts
    if (a.relic) selection.relic = a.relic
    if (!a.local && callbacks.reconnect) selection.reconnect = 1
    if (!send({ op: 'ready', token: a.token, offer: a.offer, ...selection })) interrupted(rejected.offline)
    else if (!a.active) status('Waiting for your partner…')
  }

  // The original chart stays on this device. Only answer a fresh challenge
  // for the exact attempt the user requested, even if hashing finishes late.
  async function compare(a, m) {
    if (!a.local || a.comparing || !/^[0-9a-f]{32}$/.test(m.challenge)) return
    a.comparing = true
    a.waiting = false
    a.until = best() ? m.expires - best().offset : now() + 10000
    status('Checking for matching local files…')
    let proof
    try { proof = await callbacks.practiceProof(a.local, m.challenge) }
    catch { proof = null }
    if (s.attempt !== a || !paired() || now() >= a.until) return
    a.proved = typeof proof === 'string' && /^[0-9a-f]{64}$/.test(proof)
    const { keys, duration, count } = a.chart
    send({ op: 'proof', token: a.token, keys, duration, count, proof: a.proved ? proof : null })
  }

  // Keep the audio and local judge running through a brief interruption.
  // A slot becoming occupied never restores consent. Both seats must prove
  // possession of the original per-round key and keep the old start time.
  function disconnected(a, t) {
    if (!a?.resumeKey || !a.active || a.local || t < a.start) return false
    a.rejoinBy ??= Math.min(a.until, t + 12000)
    a.requested = false
    return true
  }

  function update() {
    if (!current()) return
    const t = now()
    const round = s.attempt
    if (round?.rejoinBy && t >= round.rejoinBy) {
      withdraw(round)
      return interrupted('Connection lost. Your personal result is available.')
    }
    if (!paired()) {
      s.samples.length = 0
      s.probes.clear()
      s.probeAt = 0
      clearInvite()
      if (disconnected(round, t)) return
      return interrupted(rejected.offline)
    }
    if (round?.rejoinBy && !round.requested) {
      round.requested = true
      if (!send({op:'resume', token:round.token, resumeKey:round.resumeKey})) round.requested = false
    }
    if (s.invite && t >= s.invite.until) clearInvite()
    const a = s.attempt
    if (a && t >= a.until) {
      if (a.verifying) interrupted('Duet verification timed out.')
      else if (a.active) s.attempt = null
      else {
        withdraw(a)
        interrupted(a.waiting ? 'Duet request expired.' : 'Could not sync the duet. Try again.')
      }
    }
    if (t >= s.probeAt) {
      while (s.samples.length && s.samples[0].t < t - 30000) s.samples.shift()
      for (const stamp of s.probes) if (stamp < t - 2000) s.probes.delete(stamp)
      s.probes.add(t)
      s.probeAt = t + (s.samples.length < 3 ? 175 : 5000)
      send({ op: 'ping', stamp: t })
    }
    consent()
  }

  function ready(chart, arts = 0, relic = 0) {
    if (!current() || !paired() || s.attempt || !chart) return false
    const { id, version, keys, duration } = chart
    if (typeof id !== 'string' || id.length > 48 || !Number.isInteger(version) ||
        !Number.isInteger(keys) || !Number.isInteger(duration) || duration <= 0) return false
    const local = chart.local ? chart : null
    // Four technique slots, up to three first-clear points in this region.
    // A private rehearsal carries no equipped skills, relics or activation inputs.
    if (!Number.isInteger(arts) || arts < 0 || arts >= 15 || (local && arts)) return false
    if (!Number.isInteger(relic) || relic < 0 || relic > 3 || (local && relic) || chart.relic !== undefined) return false
    // Never accidentally offer a local fingerprint as a built-in ID.
    if (!local && id.startsWith('local-')) return false
    const count = local?.notes?.length
    if (local && (typeof callbacks.practiceProof !== 'function' || version !== 1 ||
        keys < 4 || keys > 7 || duration < 1000 || duration > 1801000 ||
        !Number.isInteger(count) || count < 1 || count > 50000)) return false
    const token = state.havenConsent = (state.havenConsent ?? 0) + 1
    const offer = s.invite?.offer
    s.invite = null
    const { weapon, seed, algorithmVersion } = chart
    const shape = local ? { keys, duration, count } : { id, version, keys, duration, weapon, seed, algorithmVersion }
    s.attempt = { token, offer, local, chart: shape, ...(arts && {arts}), ...(relic && {relic}), until: now() + 8000 }
    status('Synchronizing…')
    update()
    return !!s.attempt
  }

  function receive(m) {
    // This may be the only offline notification in a background tab.
    if (m?.type === 'peer' && !m.online) return update()
    if (!current() || !paired() || m?.type !== 'haven') return
    const t = now()
    if (m.op === 'pong') {
      if (!s.probes.delete(m.stamp) || !Number.isFinite(m.now)) return
      const rtt = t - m.stamp
      if (rtt < 0 || rtt > 2000) return
      // A delayed frame adds to the measured round trip. Prefer the least
      // delayed sample instead of re-anchoring the song on every packet.
      s.samples.push({ rtt, t, offset: m.now - (t - rtt / 2) })
      if (s.samples.length > 8) s.samples.shift()
      if (s.samples.length >= 3) s.probeAt = t + 5000
      return consent()
    }
    const a = s.attempt
    if (!a) {
      if (m.op === 'invite') {
        const until = best() ? m.expires - best().offset : t + 60000
        const song = identity(m)
        if (!m.practice && !song) {
          send({ op:'decline', offer:m.offer })
          return status(rejected.chart)
        }
        s.invite = { until, offer: m.offer, practice: !!m.practice, id:song?.id, version:song?.version }
        status(m.practice ? 'Your partner wants to practice a local song together.' :
          'Your partner is ready for a duet.')
      } else if (m.op === 'withdraw' && s.invite?.offer === m.offer) {
        clearInvite()
      }
      return
    }
    if (!a.sent && m.op === 'invite') a.offer = m.offer
    if (m.op === 'withdraw' && a.offer && a.offer === m.offer) return interrupted(rejected.expired)
    if (!a.sent || m.token !== a.token) return
    if (m.op === 'cancel') return interrupted('Your partner cancelled the duet.')
    if (m.op === 'reject') return interrupted(rejected[m.reason] ?? 'Duet unavailable.')
    if (a.active) {
      if (m.op === 'verdict' && !a.local) {
        s.attempt = null
        callbacks.verdict?.(m.result)
      }
      if (m.op === 'finish') {
        s.attempt = null
        if (a.verifying) callbacks.verdict?.({ verified:false, reason:'Partner finished without a replay.' })
      }
      if (m.op === 'resumed' && a.rejoinBy && a.requested && t < a.rejoinBy &&
          m.start === a.serverStart && Number.isInteger(m.offset) && m.offset >= -1 &&
          (m.offset === -1 || (a.upload && m.offset <= a.upload.edges.length))) {
        delete a.rejoinBy
        delete a.requested
        if (a.upload) flush(a, m.offset)
        if (!a.rejoinBy) callbacks.rejoined?.()
      }
      if (m.op === 'strike' && !a.rejoinBy && t < a.until) callbacks.peerHit?.(m.event)
      return
    }
    if (m.op === 'challenge') return compare(a, m)
    if (m.op === 'waiting') {
      a.waiting = true
      a.until = best() ? m.expires - best().offset : t + 60000
    }
    if (m.op !== 'start' || (a.local && !a.proved)) return
    const song = a.local ? null : identity(m)
    // A private rehearsal has no replay upload. Existing four-key clients
    // omit the width on start. Only the seat using five keys opts in.
    const width = !a.local && a.chart.keys === 5 ? 5 : undefined
    if (m.keys !== width || m.arts !== a.arts || m.relic !== a.relic ||
        (!a.local && (song?.id !== a.chart.id || song.version !== a.chart.version))) {
      send({ op: 'cancel', token: a.token })
      return interrupted(rejected.encounter)
    }
    const start = m.start - best()?.offset
    if (!Number.isFinite(start) || start < t + 250 || start > t + 6000) {
      send({ op: 'cancel', token: a.token })
      return interrupted('The duet start arrived late. Try again.')
    }
    Object.assign(a, { active: true, start, until: start + a.chart.duration, seq: 0,
      partnerWeapon: m.partnerWeapon })
    if (callbacks.reconnect && !a.local && typeof m.resumeKey === 'string' && /^[a-f0-9]{32}$/.test(m.resumeKey)) {
      a.serverStart = m.start
      a.resumeKey = m.resumeKey
    }
    status('Duet synchronized.')
    callbacks.start?.(start)
  }

  function strike({ index, lane, grade, defense, combo, phase }) {
    const a = s.attempt
    if (!current() || !a?.active || a.rejoinBy || !paired() || now() < a.start || now() >= a.until) return false
    return send({ op: 'strike', token: a.token, seq: ++a.seq,
      event: a.local ? { lane, grade, defense } : { index, lane, grade, defense, combo, phase } })
  }

  // Send one official finished replay after play, never the user's local
  // practice inputs. No grades, hit positions, device data or scores.
  function submit(record) {
    const a = s.attempt
    if (!current() || !a?.active || a.local || a.verifying || (!paired() && !a.resumeKey) || now() >= a.until) return false
    const { version, windows, commitMs, graceMs, chartId, chartVersion, keys, staminaRatio,
      chartChecksum, weapon, practice, seed, generatorVersion, modifiers, time, finished, inputs } = record ?? {}
    if (!finished || chartId !== a.chart.id || chartVersion !== a.chart.version ||
        record.arts !== a.arts || record.relic !== a.relic ||
        keys !== a.chart.keys || (keys !== 4 && keys !== 5) ||
        !Array.isArray(inputs) || inputs.length > 2048) return false
    const meta = { version, windows, commitMs, graceMs, chartId, chartVersion, keys, staminaRatio,
      chartChecksum, weapon, practice, seed, generatorVersion, modifiers, time, finished }
    if (a.arts) meta.arts = a.arts
    if (a.relic) meta.relic = a.relic
    const edges = []
    for (const sample of inputs) {
      if (!Array.isArray(sample) || sample.length !== 3) return false
      const [ms, lane, down] = sample
      if (!Number.isFinite(ms) || ms < -6000 || ms > a.chart.duration || !Number.isInteger(lane) ||
          lane < -4 || lane >= keys || (down !== 0 && down !== 1)) return false
      const us = Math.round(ms * 1000)
      const slot = lane < 0 ? -lane-1 : lane
      if (lane < 0 && (!(a.arts & (1 << slot)) || !down || ms < 0 || ms !== us/1000)) return false
      if (keys === 5) {
        // Each microsecond has ten lane edges, then four cast codes.
        // Arithmetic avoids JS signed bitwise coercion for longer scores.
        const edge = (us + 6000000) * 16 + (lane < 0 ? 10 + slot : lane * 2 + down)
        if (edge > 0xffffffff) return false
        edges.push(edge)
        continue
      }
      // Bit 31 distinguishes a technique from a physical edge. Keep
      // pre-roll keys, signed replay lanes and all original packets intact.
      const edge = (us + 6000000) * 8 + slot * 2 + down
      if (edge >= 0x80000000) return false
      edges.push(lane < 0 ? edge + 0x80000000 : edge)
    }
    const header = { type:'haven', op:'submit', token:a.token, meta, total:edges.length }
    if (JSON.stringify(header).length > 512) return false
    a.verifying = true
    a.upload = {header, edges}
    if (a.rejoinBy) return now() < a.rejoinBy
    return flush(a, -1)
  }

  // One bounded journal stays in memory until settlement. Resume at the
  // server's accepted offset so even a disconnect between chunks is safe.
  function flush(a, offset) {
    const {header,edges} = a.upload
    if (!paired()) return disconnected(a, now())
    if (offset === -1) {
      if (!send(header)) return disconnected(a, now())
      offset = 0
    }
    for (; offset < edges.length; offset += 32) {
      if (!send({ op:'edges', token:a.token, offset, edges:edges.slice(offset, offset+32) }))
        return disconnected(a, now())
    }
    return true
  }

  function dispose() {
    if (!current()) return
    cancel()
    s.owner = null
    delete state.havenEnsemble
  }

  return {
    receive, update, ready, strike, submit, cancel, decline, dispose,
    get waiting() { return !!s.attempt && !s.attempt.active },
    get active() { return !!s.attempt?.active },
    get verifying() { return !!s.attempt?.verifying },
    get reconnecting() { return !!s.attempt?.rejoinBy },
    get secondsLeft() { return Math.max(0, Math.ceil(((s.attempt?.rejoinBy ?? 0) - now()) / 1000)) },
    get partnerWeapon() { return s.attempt?.partnerWeapon },
    get invited() { return !!s.invite },
    get invitedId() { return identity(s.invite)?.id },
    get invitedVersion() { return identity(s.invite)?.version },
    get privateInvite() { return !!s.invite?.practice },
    get worldTime() { const sample=best(); return sample?now()+sample.offset:Date.now() },
    get rtt() { return best()?.rtt ?? null }
  }
}
