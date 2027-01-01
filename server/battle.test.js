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
    for (const [code, late, description] of [
      ['MISS25', false, 'a beam aimed 25 degrees off target cannot counter a direct hit'],
      ['LATE01', true, 'a counter fired after a landed hit cannot turn it into a clash']
    ]) {
      await t.test(description, async () => {
        const room = url.replace('LC1234', code)
        const caster = connect(room + 0)
        let defender
        try {
          await caster.read('ready')
          await caster.read('health')
          defender = connect(room + 1)
          await defender.read('ready')
          await caster.read('peer')
          const pair = [caster, defender]
          for (const player of pair) await player.read('health')
          const fire = async (sender, receiver, kind, pose) => {
            sender.send({ type: 'attack', kind, side: 1, pose })
            sender.send({ type: 'fire', level: 1, pose })
            await receiver.read('attack')
            await receiver.read('fire')
            for (const player of pair) await player.read('health')
          }
          const hit = async count => {
            caster.send({ type: 'hit', kind: 'kame', dx: 0, dy: 0, dz: -1 })
            assert.equal((await defender.read('hit')).kind, 'kame')
            for (const player of pair) {
              assert.deepEqual((await player.read('health')).hp, [100, 100 - profiles.kame.damage * count])
            }
          }
          await fire(caster, defender, 'kame', home)
          if (late) {
            await wait(500)
            await hit(1)
          }
          const counter = late ? away : { ...away, yaw: Math.PI - 25 * Math.PI / 180 }
          await fire(defender, caster, 'galick', counter)
          // Allow both fronts to pass the midpoint. A pose also forces the
          // collision check if the alarm callback has been delayed.
          await wait(500)
          defender.send({ type: 'pose', ...away })
          await caster.read('pose')
          await hit(late ? 2 : 1)
          for (const player of pair) assert.equal(player.inbox.some(m => m.type === 'clash'), false)
        } finally {
          caster.socket.close()
          defender?.socket.close()
        }
      })
    }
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
    async function start(offset = false) {
      a.send({ type: 'attack', kind: 'kame', side: 1, pose: home })
      const counter = offset ? { ...away, x: .62 } : away
      b.send({ type: 'attack', kind: 'galick', side: -1, pose: counter })
      await a.read('attack')
      await b.read('attack')
      await wait(490)
      a.send({ type: 'fire' })
      if (offset) await wait(400)
      b.send({ type: 'fire', level: 2 })
      for (const client of [a, b]) {
        await client.read('fire')
        // Both releases spend Ki, whichever one the service processes first.
        await client.read('health')
        const spent = await client.read('health')
        assert.ok(spent.ki[0] <= 100 - kiCost('kame'))
        assert.ok(spent.ki[1] <= 100 - kiCost('galick'))
        assert.deepEqual(await client.read('clash'), { type: 'clash', score: 0 })
      }
    }
    await start(true)
    // Leave the struggle tied past the old deadline, then play to victory.
    await wait(5350)
    const signal = { type: 'rtc', data: 's'.repeat(32000) }
    a.send({ type: 'rtc', data: 's'.repeat(32001) })
    a.send(signal)
    assert.deepEqual(await b.read('rtc'), signal)
    b.send({ type: 'stop' })
    b.send({ type: 'pose', ...away })
    // A level 2 Galick tap has 1.3 points. Each level 1 Kame tap has 1.1.
    b.send({ type: 'mash', key: 'd' })
    for (const client of [a,b]) assert.equal((await client.read('score')).score, -1.3)
    for (let i=1; i<=13; i++) {
      const key = i % 2 ? 'a' : 'd'
      a.send({ type: 'mash', key })
      const expected = Math.min(12, (i * 11 - 13) / 10)
      assert.equal((await a.read('score')).score, expected)
      assert.equal((await b.read('score')).score, expected)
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
    await t.test('players switch worlds together, reconnect and resume combat', async () => {
      const night = { type: 'world', world: 'night' }
      const arena = { type: 'world', world: 'arena' }
      const action = { type: 'attack', kind: 'punch', side: 1, pose: home }
      const hit = { type: 'hit', kind: 'punch', dx: 0, dy: 0, dz: -1 }
      const snapshot = { type: 'night', data: { round: 2, state: 'x'.repeat(1024) } }
      // Invalid world changes and cooperative messages have no effect in the arena.
      b.send({ type: 'world', world: 'unknown' })
      b.send(snapshot)
      b.send({ ...action, kind: 'masenko', pose: away })
      assert.equal((await a.read('attack')).kind, 'masenko')
      a.send({ type: 'guard', active: true })
      for (const client of [a,b]) assert.deepEqual((await client.read('health')).guard, [true, false])
      b.send(night)
      for (const client of [a,b]) {
        await client.read('stop')
        assert.deepEqual(await client.read('world'), night)
        assert.deepEqual(await client.read('health'), full)
      }

      // Only valid snapshots and positions should reach the partner at night.
      a.send(action)
      a.send(hit)
      a.send({ type: 'guard', active: true })
      a.send({ type: 'night', data: [] })
      a.send({ type: 'night', data: { tooLarge: '界'.repeat(800) } })
      a.send(snapshot)
      assert.deepEqual(await b.read('night'), snapshot)
      const warehouse = {type:'pose', ...home, x:-31, z:-18}
      a.send({...warehouse,x:-37})
      a.send(warehouse)
      assert.deepEqual(await b.read('pose'),warehouse)
      a.send({ type: 'pose', ...home })
      assert.deepEqual(await b.read('pose'), { type: 'pose', ...home })
      a.send({ type: 'syncHealth' })
      assert.deepEqual(await a.read('world'), night)
      for (const client of [a,b]) assert.deepEqual(await client.read('health'), full)

      b.socket.close()
      assert.equal((await a.read('peer')).online, false)
      assert.deepEqual(await a.read('health'), full)
      b = connect(url + 1)
      assert.equal((await b.read('ready')).peer, true)
      assert.deepEqual(await b.read('world'), night)
      await b.read('pose')
      assert.equal((await a.read('peer')).online, true)
      for (const client of [a,b]) assert.deepEqual(await client.read('health'), full)
      b.send(snapshot)
      assert.deepEqual(await a.read('night'), snapshot)

      a.send(arena)
      for (const client of [a,b]) {
        assert.deepEqual(await client.read('world'), arena)
        assert.deepEqual(await client.read('health'), full)
      }
      a.send(snapshot)
      a.send(action)
      await b.read('attack')
      a.send(hit)
      await b.read('hit')
      for (const client of [a,b]) {
        assert.deepEqual((await client.read('health')).hp, [100, 100 - profiles.punch.damage])
      }
    })
    await t.test('kart races share a countdown, finish once and permit a rematch', async () => {
      const kart = { type: 'world', world: 'kart' }
      const ready = { type: 'kartReady' }
      async function race(flags, winner = null) {
        const msg = await a.read('race')
        assert.deepEqual(await b.read('race'), msg)
        assert.deepEqual(msg.ready, flags)
        assert.equal(msg.winner, winner)
        assert.ok(Number.isSafeInteger(msg.now))
        return msg
      }
      a.send(kart)
      for (const client of [a,b]) {
        assert.deepEqual(await client.read('world'), kart)
        assert.deepEqual(await client.read('health'), full)
      }
      assert.equal((await race([false, false])).start, 0)
      a.send({ type: 'attack', kind: 'ki', side: 1, pose: home })
      a.send(ready)
      assert.equal((await race([true, false])).start, 0)
      b.send(ready)
      const { start, now } = await race([true, true])
      assert.ok(start - now >= 2900 && start - now <= 3000)
      const extras = { type: 'kartExtras', start, data: { rivals: [2,3,4,5], items: 's'.repeat(1024) } }
      const use = { type: 'kartUse', start }
      a.send(extras)
      b.send(use)
      a.send({ type: 'kartFinish', start })
      b.send({ type: 'syncHealth' })
      assert.deepEqual(await b.read('world'), kart)
      assert.equal((await b.read('race')).start, start)
      for (const client of [a,b]) assert.deepEqual(await client.read('health'), full)
      await wait(3050)
      // Reject guest simulation, host item requests, stale updates and malformed data.
      b.send(extras)
      a.send(use)
      b.send({ ...use, start: start - 1 })
      a.send({ ...extras, start: start - 1 })
      a.send({ ...extras, data: [] })
      a.send({ ...extras, data: { large: '界'.repeat(1600) } })
      a.send(extras)
      b.send(use)
      assert.deepEqual(await b.read('kartExtras'), extras)
      assert.deepEqual(await a.read('kartUse'), use)
      // Legacy and forward requests retain their original wire format.
      for (const back of [true, false, 'true']) {
        b.send({ ...use, back })
        assert.deepEqual(await a.read('kartUse'), back === true ? { ...use, back: true } : use)
      }
      const data = { start, dist: 17.5, speed: 22.25, angle: -.2, side: 1, steer: .5, drift: true, boost: false }
      for (const bad of [{ start: 0 }, { side: -10 }, { drift: 1 }, { speed: 81 }]) {
        a.send({ type: 'kart', data: { ...data, ...bad } })
      }
      a.send({ type: 'kart', data })
      assert.deepEqual(await b.read('kart'), { type: 'kart', data })
      const jump = {type:'kart',data:{...data,air:1.3}}
      a.send(jump)
      assert.deepEqual(await b.read('kart'),jump)
      b.send({ type: 'kartFinish', start: start - 1 })
      b.send({ type: 'kartFinish', start, winner: 2 })
      b.send({ type: 'kartFinish', start })
      assert.equal((await race([true, true], 1)).start, start)
      a.send({ type: 'kartFinish', start })
      a.send(ready)
      assert.equal((await race([true, false])).start, 0)
      b.socket.close()
      assert.equal((await a.read('peer')).online, false)
      const solo = await a.read('race')
      assert.deepEqual(solo.ready, [true, false])
      assert.ok(solo.start > start)
      await a.read('health')
      b = connect(url + 1)
      assert.equal((await b.read('ready')).peer, true)
      assert.deepEqual(await b.read('world'), kart)
      assert.equal((await a.read('peer')).online, true)
      assert.equal((await race([false, false])).start, 0)
      for (const client of [a,b]) await client.read('health')
      b.send(ready)
      await race([false, true])
      a.send(ready)
      const rematch = await race([true, true])
      await wait(3050)
      for (const winner of [1, 6, 3.5, 5]) {
        a.send({ type: 'kartFinish', start: rematch.start, winner })
      }
      assert.equal((await race([true, true], 5)).start, rematch.start)
      b.send({ type: 'world', world: 'arena' })
      for (const client of [a,b]) {
        assert.equal((await client.read('world')).world, 'arena')
        assert.deepEqual(await client.read('health'), full)
      }
    })
  } finally {
    a.socket.close()
    b?.socket.close()
    await worker.stop()
  }
})
