import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setTimeout as wait } from 'node:timers/promises'
import { unstable_dev } from 'wrangler'
import { chart as bellhart } from '../game/haven/bellhart.js'
import { chart as ray } from '../game/haven/windray.js'
import * as catalog from '../game/haven/catalog.js'
import { createEnsemble } from '../game/haven/ensemble.js'
import { createJudge } from '../game/haven/timing.js'
import { loadLibrary, practiceProof } from '../game/haven/library.js'
import { handleHaven } from './haven.js'

const chart = { id: 'bellhart', version: 1, keys: 4, duration: 66000 }
const hit = { index: 0, lane: bellhart.notes[0].lane, grade: 'great', defense: true, combo: 1, phase: 'tap' }

const socket = () => ({
  attachment: { world: 'haven' }, inbox: [],
  serializeAttachment(p) { this.attachment = structuredClone(p) },
  deserializeAttachment() { return structuredClone(this.attachment) }
})

test('Rivals cannot consent to two different opponents, editions or stale invitations',()=>{
  const a=socket(),b=socket()
  const campaign=({id,version,keys,duration})=>({id,version,keys,duration})
  const windray=campaign(ray)
  let t=100000
  const incoming=(ws,op,fields={})=>handleHaven(ws,ws.deserializeAttachment(),ws===a?b:a,
    {type:'haven',op,token:ws===a?1:2,...fields},t,(ws,message)=>ws.inbox.push(message))
  const other=createEnsemble({channel:{online:true,peer:true,send:()=>true}},{catalog,now:()=>t})
  for (const bad of [{duration:chart.duration},{version:2},{version:'1'},{id:'Windray'},{id:'local-'},{keys:7}]){
    incoming(a,'ready',{chart:{...windray,...bad}})
    assert.equal(a.inbox.pop().reason,'chart')
    assert.equal(b.inbox.length,0)
    t+=500
  }
  for(const [one,two] of [[windray,chart],[chart,windray]]){
    incoming(a,'ready',{chart:one})
    assert.equal(a.inbox.pop().op,'waiting')
    const invite=b.inbox.pop()
    assert.equal(invite.id,one.id)
    assert.equal(invite.version,one.version)
    other.receive(invite)
    assert.equal(other.invitedId,one.id)
    assert.equal(other.invitedVersion,one.version)
    incoming(b,'ready',{chart:two,offer:invite.offer})
    for(const player of [a,b]){
      assert.equal(player.inbox.pop().reason,'encounter')
      assert.equal(player.attachment.haven,undefined)
    }
    t+=500
  }
  incoming(a,'ready',{chart:windray})
  const invite=b.inbox.pop()
  incoming(b,'ready',{chart:windray,offer:invite.offer})
  const start = a.inbox.pop()
  assert.equal(start.id,ray.id)
  assert.equal(start.version,ray.version)
  assert.equal(b.inbox.pop().start,start.start)
  t=start.start+bellhart.finalImpact+1000
  incoming(a,'cancel')
  assert.equal(b.inbox.pop().op,'cancel','the ray is still playing')
  incoming(a,'ready',{chart:windray})
  incoming(b,'ready',{chart:windray,offer:invite.offer})
  assert.equal(b.inbox.pop().reason,'expired')
  incoming(b,'ready',{chart:windray})
  t=b.inbox.pop().start+ray.finalImpact+600
  incoming(a,'cancel')
  assert.equal(b.inbox.pop().op,'finish')
})

test('Private and legacy invitations retain their own scope across hot updates',()=>{
  const state={channel:{online:true,peer:true,send:m=>{sent.push(m);return true}}}
  const sent=[]
  const invite={type:'haven',op:'invite',offer:'b'.repeat(32),expires:70000}
  const mount=()=>createEnsemble(state,{catalog,now:()=>10000})
  let client=mount()
  client.receive(invite)
  assert.equal(client.invitedId,'bellhart')
  assert.equal(client.invitedVersion,1)
  client.receive({...invite,id:'windray',version:1})
  client=mount()
  assert.equal(client.invitedId,'windray')
  client.receive({...invite,practice:true})
  assert.equal(client.privateInvite,true)
  assert.equal(client.invitedId,undefined)
  assert.equal(client.invitedVersion,undefined)
  client.decline()
  client.receive({...invite,id:'windray',version:12})
  assert.equal(client.invited,false)
  assert.deepEqual(sent.at(-1),{type:'haven',op:'decline',offer:invite.offer})
})

// Synthetic, unplayable audio bytes suffice to exercise exact file matching.
async function localChart(payload = 'private bytes', lane = 511) {
  const source = [
    'osu file format v14', '[General]', 'Mode: 3', 'AudioFilename: private.wav',
    '[Metadata]', 'Title: Do not send', '[Difficulty]', 'CircleSize: 7', '[HitObjects]',
    lane + ',192,250,1,0,0:0:0:0:', '0,192,1750,1,0,0:0:0:0:'
  ].join('\n')
  const [entry] = await loadLibrary([
    new File([source], 'private.osu'), new File([payload], 'private.wav')
  ])
  return entry.chart
}

test('private practice requires fresh consent, a single-use proof, matching shape and bounded effects', () => {
  const a = socket(), b = socket()
  let time = 100000, token = 1
  const submit = (ws, op, fields = {}) => handleHaven(ws, ws.deserializeAttachment(),
    ws === a ? b : a, { type:'haven', op, token, ...fields },
    time, (target, packet) => target.inbox.push(packet))
  function offer() {
    time += 1000
    token++
    submit(a, 'ready', { practice:1 })
    assert.equal(a.inbox.pop().op, 'waiting')
    return b.inbox.pop().offer
  }
  const challenges = new Set()
  function match() {
    submit(b, 'ready', { practice:1, offer:offer() })
    const challenge = a.inbox.pop().challenge
    assert.match(challenge, /^[0-9a-f]{32}$/)
    assert.equal(b.inbox.pop().challenge, challenge)
    assert.ok(!challenges.has(challenge))
    challenges.add(challenge)
  }
  function rejected(reason) {
    for (const ws of [a,b]) {
      assert.equal(ws.attachment.haven, undefined)
      assert.equal(ws.inbox.pop().reason, reason)
    }
  }
  const stale = offer()
  submit(b, 'decline', { offer:stale })
  assert.equal(a.inbox.pop().reason, 'declined')
  const next = offer()
  submit(b, 'decline', { offer:stale })
  assert.equal(a.attachment.haven.offer, next)
  submit(b, 'ready', { practice:1, offer:stale })
  assert.equal(b.inbox.pop().reason, 'expired')
  submit(b, 'ready', { chart, offer:next })
  rejected('mode')
  const good = { proof:'1'.repeat(64), duration:1801000, count:50000, keys:7 }
  for (const bad of [{ proof:null }, { proof:123 }, { proof:'Z'.repeat(64) },
    { duration:1801001 }, { count:0 }, { count:50001 }, { keys:8 }]) {
    match()
    submit(a, 'proof', { ...good, ...bad })
    rejected('proof')
  }
  for (const bad of [{ proof:'2'.repeat(64) }, { duration:8000 }, { count:100 }, { keys:4 }]) {
    match()
    submit(a, 'proof', good)
    submit(b, 'proof', { ...good, ...bad })
    rejected('mismatch')
  }
  match()
  submit(a, 'proof', good)
  time += 10001
  submit(b, 'proof', good)
  assert.equal(b.inbox.length, 0)
  match()
  submit(a, 'proof', { ...good, token:token-1 })
  submit(b, 'proof', good)
  assert.equal(b.inbox.length, 0)
  submit(a, 'cancel')
  assert.equal(b.inbox.pop().op, 'cancel')
  assert.equal(b.attachment.haven, undefined)
  match()
  submit(a, 'proof', good)
  submit(b, 'proof', good)
  assert.equal(a.inbox.pop().start, time + 4000)
  assert.equal(b.inbox.pop().start, time + 4000)
  assert.ok(!JSON.stringify(a.attachment).includes(good.proof))
  time += 4050
  submit(a, 'strike', { seq:1, event:{ ...hit, lane:7 } })
  submit(a, 'strike', { seq:1, event:{ ...hit, defense:1 } })
  assert.equal(b.inbox.length, 0)
  submit(a, 'strike', { seq:1, event:{ ...hit, lane:6 } })
  assert.deepEqual(b.inbox.pop().event, { lane:6, grade:hit.grade, defense:true })
  for (let seq = 2; seq <= 100; seq++) submit(a, 'strike', { seq, event:hit })
  assert.ok(b.inbox.length > 0 && b.inbox.length < 20)
  time += 1000
  submit(a, 'strike', { seq:100000, event:hit })
  assert.equal(b.inbox.pop().op, 'strike')
  assert.equal(a.attachment.haven.seq, 100000)
})

test('server binds consent to the socket and song, bounds visual traffic and expires rounds', () => {
  const a = socket(), b = socket()
  let time = 100000
  const submit = (ws, op, fields = {}) => handleHaven(ws, ws.deserializeAttachment(),
    ws === a ? b : a, { type: 'haven', op, token: ws === a ? 10 : 20, ...fields },
    time, (target, packet) => target.inbox.push(packet))
  for (const field of [{ id: 'local' }, { version: '1' }, { keys: 6 }, { duration: 120000 }]) {
    submit(b, 'ready', { chart: { ...chart, ...field } })
    assert.equal(b.inbox.pop().reason, 'chart')
    time += 300
  }
  submit(a, 'ready', { chart })
  assert.equal(a.inbox.pop().op, 'waiting')
  assert.equal(b.inbox.pop().op, 'invite')
  time += 60001
  submit(b, 'ready', { chart })
  assert.equal(b.inbox.pop().op, 'waiting', 'old consent cannot start the encounter')
  assert.equal(a.inbox.pop().op, 'invite')
  submit(a, 'ready', { chart })
  assert.equal(a.inbox.pop().start, time + 4000)
  assert.equal(b.inbox.pop().start, time + 4000)
  submit(a, 'strike', { seq: 1, event: hit })
  assert.equal(b.inbox.length, 0)
  time += 4000
  submit(a, 'strike', { seq: 1, event: hit })
  assert.equal(b.inbox.length, 0, 'first note is not yet playable')
  time += bellhart.notes[0].time
  submit(a, 'cancel', { token: 9 })
  submit(a, 'strike', { token: 9, seq: 1, event: hit })
  for (const bad of [{ lane: -1 }, { lane: 4 }, { index: 0.1 }, { combo: 5000 }, { grade: 'bad' }, { defense: 1 }, { phase:'release' }]) {
    submit(a, 'strike', { seq: 1, event: { ...hit, ...bad } })
  }
  assert.equal(b.inbox.length, 0)
  submit(a, 'strike', { seq: 1, event: { ...hit, score: 999999, xp: 99 } })
  assert.deepEqual(b.inbox.pop(), { type: 'haven', op: 'strike', token: 20, event: hit })
  submit(a, 'strike', { seq: 1, event: hit })
  assert.equal(b.inbox.length, 0, 'replayed sequence')
  for (let seq = 2; seq < 100; ++seq) submit(a, 'strike', { seq, event: hit })
  assert.equal(b.inbox.length, 0, 'duplicate note under new sequence')
  const index = bellhart.notes.findIndex(n => n.end)
  const hold = bellhart.notes[index]
  const event = { ...hit, index, lane: hold.lane, phase: 'head' }
  time += hold.time - bellhart.notes[0].time
  submit(a, 'strike', { seq: 2, event })
  assert.deepEqual(b.inbox.pop().event, event)
  time += hold.end - hold.time
  submit(a, 'strike', { seq: 3, event: { ...event, phase: 'release' } })
  assert.equal(b.inbox.pop().event.phase, 'release')
  for (let stamp = 0; stamp < 100; ++stamp) submit(a, 'ping', { stamp })
  assert.ok(a.inbox.length > 0 && a.inbox.length < 10, 'bounded probe rate')
  time += chart.duration
  submit(a, 'strike', { seq: 100, event: hit })
  assert.equal(b.inbox.length, 0)
  submit(a, 'ready', { token: 11, chart })
  submit(b, 'ready', { token: 21, chart })
  assert.equal(b.inbox.pop().start, time + 4000)
  submit(a, 'cancel', { token: 11 })
  assert.equal(b.inbox.pop().op, 'cancel')
  assert.equal(a.attachment.haven, undefined)
  assert.equal(b.attachment.haven, undefined)
  time += 500
  submit(a, 'ready', { token: 12, chart })
  submit(b, 'ready', { token: 22, chart })
  time = b.inbox.pop().start + bellhart.finalImpact + 3000
  submit(a, 'cancel', { token: 12 })
  assert.equal(b.inbox.pop().op, 'finish', 'normal results transition is silent')
})

test('clock jitter, hot replacement, cancelled attempts, missed starts and solo fallback', () => {
  let t = 20
  const sent = [], starts = [], cancelled = [], hits = []
  const state = { channel: { peer: true, online: true, send: m => !!sent.push(m) } }
  const callbacks = { now: () => t, start: x => starts.push(x), peerHit: x => hits.push(x),
    cancel: x => cancelled.push(x) }
  let client = createEnsemble(state, callbacks)
  assert.equal(client.ready({ ...chart, local:true }), false, 'local library stays private')
  assert.equal(sent.length, 0)
  assert.ok(client.ready(chart))
  assert.equal(client.ready(chart), false)
  const epoch = 1234567890000
  for (const [out, back] of [[15, 120], [10, 10], [60, 2]]) {
    client.update()
    const { stamp, op } = sent.shift()
    assert.equal(op, 'ping')
    t += out + back
    client.receive({ type: 'haven', op: 'pong', stamp, now: epoch + stamp + out })
    t = stamp + 200
  }
  assert.equal(client.rtt, 20)
  const ready = sent.shift()
  assert.equal(ready.op, 'ready')
  client.cancel()
  assert.equal(sent.shift().op, 'cancel')
  client.ready(chart)
  const { token } = sent.shift()
  const packet = { type: 'haven', op: 'start', token, start: epoch + t + 4000 }
  client.receive({ ...packet, token: ready.token })
  assert.equal(starts.length, 0)
  assert.ok(client.waiting)
  const old = client
  client = createEnsemble(state, callbacks)
  old.dispose()
  client.receive(packet)
  client.receive(packet)
  assert.deepEqual(starts, [t + 4000])
  assert.equal(client.strike(hit), false)
  t += 4000
  assert.ok(client.strike(hit))
  assert.equal(sent.shift().seq, 1)
  const strike = { type: 'haven', op: 'strike', token, event: hit }
  old.receive(strike)
  client.receive(strike)
  assert.deepEqual(hits, [hit])
  t += chart.duration
  client.update()
  assert.equal(client.active, false)
  client.receive(strike)
  assert.deepEqual(hits, [hit])
  assert.ok(client.ready(chart))
  t += 8100
  client.update()
  assert.equal(client.waiting, false)
  assert.equal(cancelled.length, 1, 'no response to probes')
  client.dispose()

  // Simulate a stalled websocket while the tab is suspended.
  state.channel.send = m => {
    if (m.op === 'ping') client.receive({ ...m, op: 'pong', now: epoch + m.stamp })
    else sent.push(m)
    return true
  }
  client = createEnsemble(state, callbacks)
  client.ready(chart)
  for (let i = 0; i < 2; i++) { t += 200; client.update() }
  client.receive({ ...packet, token: sent.at(-1).token })
  assert.equal(cancelled.length, 2)
  assert.equal(sent.at(-1).op, 'cancel')
  assert.equal(starts.length, 1)
  client.ready(chart)
  client.receive({ ...packet, token: sent.at(-1).token, start: epoch + t + 4000 })
  t += 4200
  state.channel.online = false
  client.update()
  assert.equal(client.active, false)
  assert.equal(cancelled.length, 2, 'continue solo on disconnect during play')
  assert.equal(client.ready(chart), false)
  client.dispose()
})

test('cancellation while comparing local files suppresses late proof and stale starts', async () => {
  let t = 0
  const chart = await localChart()
  const sent = [], starts = [], cancelled = []
  const pending = Promise.withResolvers()
  const channel = { online:true, peer:true, send(m) {
    if (m.op === 'ping') client.receive({ ...m, op:'pong', now:t })
    else sent.push(m)
    return true
  } }
  const client = createEnsemble({ channel }, {
    now: () => t, practiceProof: () => pending.promise,
    start: start => starts.push(start), cancel: why => cancelled.push(why)
  })
  assert.equal(client.ready({ ...chart, local: false }), false)
  const invite = { type:'haven', op:'invite', practice:true, offer:'a'.repeat(32), expires:60000 }
  client.receive(invite)
  assert.equal(client.privateInvite, true)
  assert.ok(client.ready(chart))
  client.cancel()
  assert.deepEqual(sent.pop(), { op:'decline', offer:invite.offer, type:'haven' })
  assert.ok(client.ready(chart))
  for (let i = 0; i < 2; i++) { t += 200; client.update() }
  const { token } = sent.pop()
  const late = client.receive({ type:'haven', op:'challenge', token, challenge:'b'.repeat(32), expires:t+10000 })
  client.receive({ type:'haven', op:'start', token, start:t+4000 })
  assert.equal(starts.length, 0)
  client.cancel()
  assert.equal(sent.pop().op, 'cancel')
  client.ready(chart)
  pending.resolve('c'.repeat(64))
  await late
  client.receive({ type:'haven', op:'start', token, start:t+4000 })
  assert.deepEqual(sent.map(m => m.op), ['ready'])
  assert.equal(starts.length, 0)
  channel.peer = false
  client.receive({ type:'peer', online:false })
  assert.equal(client.waiting, false)
  assert.equal(cancelled.length, 1)
})

test('full song with jitter, bandwidth limits, retransmission stalls and distinct client frame rates', () => {
  let t = 0
  const epoch = 1750000000000, queue = new Map()
  // Model reliable ordered WebSockets. A lost TCP segment blocks that
  // direction until retransmission. No packet can overtake the stalled one.
  function wire(delay, deliver) {
    let count = 0, next = 0
    return packet => {
      const cost = Math.ceil(JSON.stringify(packet).length / 8) // 64 kbit/s
      const jitter = [25, 10, 0, 45, 5][count % 5]
      const loss = ++count % 19 === 0 ? 350 : 0
      next = Math.max(t + delay + jitter, next) + cost + loss
      if (!queue.has(next)) queue.set(next, [])
      queue.get(next).push(() => deliver(packet))
      return true
    }
  }
  const actions = bellhart.notes.flatMap(({ lane, time, end, defense }, index) => {
    const note = { index, lane, grade:'perfect', defense }
    return end ? [{ ...note, phase:'head', time }, { ...note, phase:'release', time:end }]
      : [{ ...note, phase:'tap', time }]
  }).sort((a, b) => a.time - b.time)
  const players = [socket(), socket()]
  const reply = (ws, packet) => ws.down(packet)
  for (const [slot, ws] of players.entries()) {
    const skew = slot ? 300000 : 0, delay = slot ? 90 : 18
    ws.sent = 0
    ws.frame = slot ? 33 : 7
    const send = wire(delay, m => handleHaven(ws, ws.deserializeAttachment(),
      players[1-slot], m, epoch + t, reply))
    ws.app = createEnsemble({ channel: { online:true, peer:true, send } }, {
      now: () => t + skew,
      start: start => { ws.start = start - skew },
      peerHit: event => ws.inbox.push(event)
    })
    ws.judge = createJudge(bellhart, { onJudge: event => { assert.ok(ws.app.strike(event)) } })
    ws.down = wire(delay, ws.app.receive)
  }
  for (const ws of players) ws.app.ready(bellhart)
  for (; t < 75000; t++) {
    for (const deliver of queue.get(t) ?? []) deliver()
    for (const ws of players) {
      if (t % ws.frame) continue
      ws.app.update()
      while (ws.sent < actions.length && t >= ws.start + actions[ws.sent].time) {
        const { lane, time, phase } = actions[ws.sent++]
        if (phase !== 'release') ws.judge.press(lane, time)
        if (phase !== 'head') ws.judge.release(lane, time)
      }
      if (ws.start) ws.judge.advance(t - ws.start)
    }
  }
  assert.ok(Math.abs(players[0].start - players[1].start) <= 15)
  for (const ws of players) {
    assert.equal(ws.judge.finish().fullCombo, true)
    assert.deepEqual(ws.inbox, actions.map(({ time, ...event }, i) => ({ ...event, combo:i+1 })))
    assert.equal(ws.app.active, false)
    assert.ok(ws.app.ready(bellhart))
  }
})

test('two separate WebSockets on local Battle Worker start together, exchange effects and leave', async () => {
  const worker = await unstable_dev('server/battle.js', {
    config: 'wrangler.battle.jsonc', local: true, ip: '127.0.0.1', port: 0, persist: false, logLevel: 'error',
    experimental: { disableExperimentalWarning: true, disableDevRegistry: true, watch: false }
  })
  const clients = []
  function connect(slot, skew) {
    const ws = new WebSocket('ws://127.0.0.1:' + worker.port + '/v1/RHY123/' + slot)
    const channel = { online: false, peer: false, send(m) {
      c.sent.push(m)
      ws.send(JSON.stringify(m))
      return true
    } }
    const c = { ws, channel, hits: [], cancels: [], starts: [], packets: [], sent: [] }
    c.app = createEnsemble({ channel }, {
      practiceProof,
      now: () => performance.now() + skew,
      start: t => c.starts.push(t - skew), peerHit: e => c.hits.push(e), cancel: x => c.cancels.push(x)
    })
    ws.onmessage = ({ data }) => {
      const m = JSON.parse(data)
      c.packets.push(m)
      if (m.type === 'ready') Object.assign(channel, { online: true, peer: m.peer })
      if (m.type === 'world') c.world = m.world
      if (m.type === 'peer') channel.peer = m.online
      if (m.type === 'haven' || m.type === 'peer') c.app.receive(m)
    }
    ws.onclose = () => { channel.online = false }
    clients.push(c)
    return c
  }
  async function until(condition) {
    const deadline = performance.now() + 5000
    while (!condition() && performance.now() < deadline) {
      for (const c of clients) if (c.world === 'haven' && c.channel.online) c.app.update()
      await wait(8)
    }
    assert.ok(condition(), 'Timeout waiting for ' + condition)
  }
  try {
    const a = connect(0, 10), b = connect(1, 52000)
    await until(() => a.channel.peer && b.channel.peer)
    a.channel.send({ type: 'world', world: 'haven' })
    await until(() => a.world === 'haven' && b.world === 'haven')
    a.ws.send(JSON.stringify({ type:'haven', op:'submit', token:1, padding:'x'.repeat(550) }))
    b.ws.send(JSON.stringify({ type:'haven', op:'submit', token:1, padding:'⛵'.repeat(240) }))
    assert.ok(a.app.ready(chart))
    await until(() => b.app.invited)
    assert.equal(b.starts.length, 0)
    a.app.cancel()
    await until(() => !b.app.invited)
    assert.ok(a.app.ready(chart))
    await until(() => b.app.invited)
    assert.ok(b.app.ready(chart))
    await until(() => a.app.active && b.app.active)
    const start = c => c.packets.find(m => m.op === 'start').start
    assert.equal(start(a), start(b))
    assert.ok(Math.abs(a.starts[0] - b.starts[0]) < 100, 'clock skew corrected')
    a.app.cancel()
    await until(() => b.cancels.length === 1)
    assert.ok(b.app.ready(chart))
    await until(() => a.app.invited)
    a.app.ready(chart)
    await until(() => a.starts.length === 2 && b.starts.length === 2)
    await wait(Math.max(...a.starts, ...b.starts) - performance.now() + bellhart.notes[0].time)
    assert.ok(a.app.strike(hit))
    assert.ok(b.app.strike({ ...hit, grade: 'miss' }))
    await until(() => a.hits.length && b.hits.length)
    assert.deepEqual(b.hits, [hit])
    assert.equal(a.hits[0].grade, 'miss')
    b.ws.close()
    await until(() => !a.channel.peer && !a.app.active)
    assert.equal(a.cancels.length, 0)
    const replacement = connect(1, 0)
    await until(() => a.channel.peer && replacement.world === 'haven')
    const first = await localChart()
    const second = await localChart()
    const different = await localChart('different bytes')
    assert.ok(a.app.ready(first))
    await until(() => replacement.app.privateInvite)
    replacement.app.decline()
    await until(() => !a.app.waiting && !replacement.app.invited)
    assert.match(a.cancels.at(-1), /declined/)
    assert.equal(a.sent.filter(m => m.op === 'proof').length, 0)
    assert.ok(a.app.ready(first))
    await until(() => replacement.app.privateInvite)
    assert.ok(replacement.app.ready(different))
    await until(() => !a.app.waiting && !replacement.app.waiting)
    for (const c of [a, replacement]) assert.match(c.cancels.at(-1), /same beatmap/)
    assert.equal(replacement.starts.length, 0)
    assert.ok(a.app.ready(first))
    assert.ok(replacement.app.ready(second))
    await until(() => a.app.active && replacement.app.active)
    const judge = createJudge(bellhart)
    judge.finish()
    for (const c of [a, replacement]) {
      assert.equal(c.app.submit(judge.replay()), false, 'private duets cannot upload even an official replay')
      assert.ok(!c.sent.some(m => m.op === 'submit' || m.op === 'edges'))
      const proofs = c.sent.filter(m => m.op === 'proof')
      assert.equal(proofs.length, 2)
      assert.notEqual(proofs[0].proof, proofs[1].proof)
      assert.doesNotMatch(JSON.stringify(c.sent), /private|local-|Do not send|different bytes/)
      assert.ok(!c.packets.some(m => m.proof))
    }
    await wait(Math.max(a.starts.at(-1), replacement.starts[0]) - performance.now() + 250)
    a.app.strike({ ...hit, lane:6, phase:'release' })
    replacement.app.strike({ ...hit, lane:5, grade:'miss' })
    await until(() => replacement.hits.length === 1 && a.hits.length === 2)
    assert.deepEqual(replacement.hits[0], { lane:6, grade:'great', defense:true })
    assert.deepEqual(a.hits[1], { lane:5, grade:'miss', defense:true })
    replacement.app.cancel()
    await until(() => !a.app.active)
    assert.equal(a.cancels.length, 2, 'keep playing solo after the private partner leaves')
    assert.ok(a.app.ready(chart))
    await until(() => replacement.app.invited)
    assert.equal(replacement.starts.length, 1)
    replacement.channel.send({ type: 'world', world: 'arena' })
    await until(() => a.world === 'arena' && replacement.world === 'arena')
    a.app.dispose()
    replacement.app.dispose()
    replacement.channel.send({ type: 'world', world: 'haven' })
    await until(() => a.world === 'haven' && replacement.world === 'haven')
    replacement.channel.send({ type: 'haven', op: 'ready', chart, token: 12 })
    await until(() => replacement.packets.some(m => m.op === 'waiting'))
    assert.equal(replacement.packets.filter(m => m.op === 'start').length, 1)
  } finally {
    for (const c of clients) c.ws.close()
    await worker.stop()
  }
})
