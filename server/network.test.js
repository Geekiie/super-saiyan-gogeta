import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setTimeout as wait } from 'node:timers/promises'
import { unstable_dev } from 'wrangler'
import { createNetwork } from '../shell/network.js'

async function until(predicate) {
  const deadline = Date.now() + 5000
  while (!predicate()) {
    assert.ok(Date.now() < deadline, 'Timed out waiting for ' + predicate)
    await wait(20)
  }
}

test('two-player room, movement, capacity, reconnect and leave', async () => {
  // Run the real Worker on loopback with temporary storage. No cloud account needed.
  const worker = await unstable_dev('server/index.js', {
    local: true, ip: '127.0.0.1', port: 0, persist: false, logLevel: 'error',
    experimental: { disableExperimentalWarning: true, disableDevRegistry: true, watch: false }
  })
  const url = 'ws://127.0.0.1:' + worker.port
  const host = createNetwork(url)
  const guest = createNetwork(url)
  const third = createNetwork(url)
  const WebSocket = globalThis.WebSocket
  const sockets = []
  globalThis.WebSocket = class extends WebSocket {
    constructor(url) {
      super(url)
      sockets.push(this)
    }
  }
  try {
    await host.connect('', 'Kiki')
    const code = host.code
    assert.match(code, /^[A-Z0-9]{6}$/)
    assert.equal(host.slot, 0)
    assert.equal(host.other, null)
    await guest.connect(code.toLowerCase(), 'Baba')
    const guestSocket = sockets.at(-1)
    assert.equal(guest.slot, 1)
    assert.equal(guest.other.name, 'Kiki')
    await until(() => host.other?.name === 'Baba')
    await assert.rejects(third.connect(code, 'Chris'), /full/)
    assert.equal(third.status, 'idle')

    host.send({ ...guest.other, x: 1.2, z: 3, speed: 5.2 })
    await until(() => guest.other?.z === 3)
    assert.equal(guest.other.x, 1.2)
    assert.equal(guest.other.speed, 5.2)
    // Simulate a connection failure without explicitly leaving the room.
    guestSocket.close(3000)
    await until(() => guest.status === 'reconnecting')
    await until(() => guest.status === 'online')
    assert.equal(guest.code, code)
    assert.equal(guest.slot, 1)
    assert.equal(guest.other.z, 3)
    await until(() => host.other?.name === 'Baba')

    guest.leave()
    await until(() => host.other === null)
    await third.connect(code, 'Chris')
    assert.equal(third.slot, 1)
    await until(() => host.other?.name === 'Chris')
    third.leave()
    await until(() => host.other === null)
    host.leave()
    await until(() => sockets.every(ws => ws.readyState === WebSocket.CLOSED))
    await assert.rejects(guest.connect(code, 'Baba'), /not found/)
  } finally {
    globalThis.WebSocket = WebSocket
    for (const client of [host, guest, third]) client.leave()
    await worker.stop()
  }
})
