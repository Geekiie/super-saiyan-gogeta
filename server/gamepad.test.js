import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createGamepad } from '../game/gamepad.js'

test('standard gamepad navigates the picker, fights, flies and releases on disconnect', t => {
  const device = {
    connected: true, mapping: 'standard', axes: [0, .05, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false }))
  }
  const moves = ['punch', 'ki', 'kame', 'galick', 'masenko'].map(kind => ({
    dataset: { kind }, focus() { document.activeElement = this },
    setAttribute() {}, removeAttribute() {}
  }))
  globalThis.document = { hasFocus: () => true, querySelectorAll: () => moves }
  navigator.getGamepads = () => [null, device]
  t.after(() => { delete navigator.getGamepads; delete globalThis.document })

  const events = []
  const state = {
    inRoom: true, self: { yaw: 0, pitch: 0, grounded: true }, settings: { sensitivity: 1 },
    controls: {
      gamepad(on) { state.gamepad = on },
      menu(on) { state.picker = on },
      equip(kind) { state.selected = kind; state.picker = false },
      attack(on) { events.push(on) },
      flight() { events.push('fly') },
      jump() { events.push('jump') },
      mash(key) { events.push(key) },
      pause() { state.paused = !state.paused }
    }
  }
  const { update } = createGamepad(state)
  function tap(n) {
    device.buttons[n].pressed = true
    update(1 / 60)
    device.buttons[n].pressed = false
    update(1 / 60)
  }
  update(1 / 60)
  assert.ok(!state.gamepad, 'stick drift cannot switch the input mode')
  tap(3)
  assert.ok(state.gamepad && state.picker)
  tap(15)
  tap(15)
  tap(0)
  assert.equal(state.selected, 'kame')
  assert.equal(state.picker, false)
  tap(0)
  tap(1)
  device.axes = [0, -1, .75, -.3]
  update(1 / 60)
  assert.equal(state.pad.forward, 1)
  assert.ok(state.self.yaw < 0 && state.self.pitch > 0)
  state.clash = {}
  tap(4)
  tap(5)
  assert.equal(state.pad.forward, 0)
  state.clash = null
  state.world = 'night'
  state.nightInput = key => events.push(key)
  tap(2)
  tap(5)
  tap(3)
  assert.equal(state.picker,false)
  state.world = 'kart'
  state.kartInput = key => events.push('kart '+key)
  tap(4)
  tap(5)
  tap(1)
  state.world = 'arena'
  device.buttons[7].pressed = true
  update(1 / 60)
  update(1 / 60)
  device.connected = false
  update(1 / 60)
  assert.equal(state.gamepad, false)
  assert.deepEqual(events, ['jump', 'fly', 'a', 'd', 'crouch', 'jump', 'kart jump', 'kart use', 'kart back', true, false])
})
