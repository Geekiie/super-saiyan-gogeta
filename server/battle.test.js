import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setTimeout as wait } from 'node:timers/promises'
import { unstable_dev } from 'wrangler'
import { profiles, kiCost } from '../game/blasts.js'

function connect(url) {
  const socket = new WebSocket(url)
  const inbox = []
  const health = []
  socket.onmessage = ({ data }) => {
    const packet = data === 'pong' ? { type: 'pong' } : JSON.parse(data)
    // Both clients get resource snapshots, but only the opponent sees attack events.
    const queue = packet.type === 'health' ? health : inbox
    queue.push(packet)
  }
  return {
    socket, inbox,
    send: packet => socket.send(JSON.stringify(packet)),
    async read(type, limit = 3000) {
      const queue = type === 'health' ? health : inbox
      const end = Date.now() + limit
      while (queue.length === 0 && Date.now() < end) await wait(10)
      const msg = queue.shift()
      assert.equal(msg?.type, type)
      return msg
    }
  }
}

test('battle poses, beams, alternating keys, conflict resolution and disconnects', async t => {
  const worker = await unstable_dev('server/battle.js', {
    config: 'wrangler.battle.jsonc', local: true, ip: '127.0.0.1', port: 0, persist: false, logLevel: 'error',
    experimental: { disableExperimentalWarning: true, disableDevRegistry: true, watch: false }
  })
  const url = 'ws://127.0.0.1:' + worker.port + '/v1/LC1234/'
  const a = connect(url + 0)
  let b
  try {
    assert.equal((await a.read('ready')).peer, false)
    const full = {
      type: 'health', hp: [100, 100], respawn: [0, 0],
      guard: [false, false], ki: [100, 100], delay: [0, 0]
    }
    assert.deepEqual(await a.read('health'), full)
    b = connect(url + 1)
    assert.equal((await b.read('ready')).peer, true)
    assert.equal((await a.read('peer')).online, true)
    for (const client of [a,b]) assert.deepEqual(await client.read('health'), full)
    a.socket.send('ping')
    await a.read('pong')
    const home = { x: 0, y: 9, z: 5, yaw: 0, pitch: 0, speed: 0, grounded: false, flying: true }
    const away = { ...home, z: 0, yaw: Math.PI }
    a.send({ type: 'pose', ...home, y: 999 })
    a.send({ type: 'pose', ...home })
    assert.deepEqual(await b.read('pose'), { type: 'pose', ...home })
    a.send({ type: 'attack', kind: 'ki', side: 1, pose: home })
    assert.equal((await b.read('attack')).kind, 'ki')
    for (const client of [a,b]) {
      const spent = await client.read('health')
      assert.deepEqual(spent.ki, [100 - kiCost('ki'), 100])
      assert.ok(spent.delay[0] > 0 && spent.delay[0] <= 1000)
      assert.equal(spent.delay[1], 0)
    }
    a.send({ type: 'hit', kind: 'ki', dx: 0, dy: 0, dz: -1 })
    assert.equal((await b.read('hit')).dz, -1)
    const remaining = 100 - profiles.ki.damage
    for (const client of [a,b]) assert.deepEqual((await client.read('health')).hp, [100,remaining])
    await wait(100)
    async function start() {
      a.send({ type: 'attack', kind: 'kame', side: 1, pose: home })
      b.send({ type: 'attack', kind: 'galick', side: -1, pose: away })
      await a.read('attack')
      await b.read('attack')
      await wait(490)
      a.send({ type: 'fire' })
      b.send({ type: 'fire' })
      for (const client of [a, b]) {
        await client.read('fire')
        // Both releases spend Ki, whichever one the service processes first.
        await client.read('health')
        const spent = await client.read('health')
        assert.ok(spent.ki[0] <= 100 - kiCost('kame'))
        assert.ok(spent.ki[1] <= 100 - kiCost('galick'))
        assert.deepEqual(await client.read('clash'), { type: 'clash', score: 0, duration: 5000 })
      }
    }
    await start()
    const signal = { type: 'rtc', data: 's'.repeat(32000) }
    a.send({ type: 'rtc', data: 's'.repeat(32001) })
    a.send(signal)
    assert.deepEqual(await b.read('rtc'), signal)
    b.send({ type: 'stop' })
    b.send({ type: 'pose', ...away })
    for (let i=1; i<=12; i++) {
      const key = i % 2 ? 'a' : 'd'
      a.send({ type: 'mash', key })
      assert.equal((await a.read('score')).score, i)
      assert.equal((await b.read('score')).score, i)
      await wait(55)
      a.send({ type: 'mash', key })
    }
    for (const client of [a, b]) assert.equal((await client.read('result')).winner, 0)
    for (const client of [a,b]) assert.deepEqual((await client.read('health')).hp, [100,remaining - 35])
    await start()
    b.socket.close()
    assert.equal((await a.read('peer')).online, false)
    assert.deepEqual(await a.read('health'), full)
    b = connect(url + 1)
    assert.equal((await b.read('ready')).peer, true)
    await b.read('pose')
    assert.equal((await a.read('peer')).online, true)
    for (const client of [a,b]) assert.deepEqual(await client.read('health'), full)
    await t.test('guard cuts damage to 20% rounded up and punching costs no Ki', async () => {
      b.send({ type: 'guard', active: true })
      const guarded = { ...full, guard: [false, true] }
      for (const client of [a,b]) assert.deepEqual(await client.read('health'), guarded)
      a.send({ type: 'attack', kind: 'punch', side: 1, pose: home })
      assert.equal((await b.read('attack')).kind, 'punch')
      a.send({ type: 'hit', kind: 'punch', dx: 0, dy: 0, dz: -1 })
      assert.equal((await b.read('hit')).blocked, true)
      const hp = [100, 100 - Math.ceil(profiles.punch.damage / 5)]
      for (const client of [a,b]) assert.deepEqual(await client.read('health'), { ...guarded, hp })
      b.send({ type: 'guard', active: false })
      for (const client of [a,b]) assert.deepEqual(await client.read('health'), { ...full, hp })
    })
  } finally {
    a.socket.close()
    b?.socket.close()
    await worker.stop()
  }
})
