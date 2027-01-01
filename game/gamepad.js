// The standard Gamepad layout maps Xbox Y / PlayStation Triangle to button 3.
// Radial dead zones keep the axes independent of frame rate and stop stick drift.
function stick(axes, offset, dead) {
  const x = axes[offset] || 0, y = axes[offset + 1] || 0
  const length = Math.hypot(x, y)
  if (length <= dead) return [0, 0]
  const scale = (Math.min(1, length) - dead) / ((1 - dead) * length)
  return [x * scale, y * scale]
}

function buttonsFor(state) {
  if (state.picker) return [...document.querySelectorAll('#picker button[data-kind]')]
  const ids = state.settingsOpen ? ['close', 'sound', 'check', 'apply']
    : state.inRoom ? ['resume', 'apply', 'arena-world', 'night-world', 'kart-world', 'haven-world', 'share', 'pause-full', 'invite', 'leave', 'copy', 'settings', 'fullscreen']
    : ['create', 'join', 'connect', 'back', 'settings', 'fullscreen', 'apply']
  return ids.map(id => document.getElementById(id)).filter(el =>
    el && !el.disabled && !el.closest('[hidden], [inert]') && el.getClientRects().length)
}

export function createGamepad(state) {
  const pad = state.pad ??= { right: 0, forward: 0, up: 0, boost: false }
  const memory = state.padInput ??= { previous: [], trigger: false }
  const controls = () => state.controls

  function highlight(button) {
    if (button === memory.focus && document.activeElement === button) return
    memory.focus?.removeAttribute('data-pad-focus')
    memory.focus = button
    if (button) {
      button.setAttribute('data-pad-focus', '')
      button.focus({ preventScroll: true })
    }
  }
  function release(fire = false) {
    if (!fire && memory.guard) {
      controls().guard(false)
      memory.guard = false
    }
    if (memory.trigger) {
      if (!fire && controls().cancel) controls().cancel()
      else controls().attack(false)
    }
    memory.trigger = false
  }
  function navigate(direction, accept, cancel) {
    // Join focuses the text field. Leave it ready for a pasted or typed code.
    if (!direction && !accept && !cancel && document.activeElement?.type === 'text') return
    if (cancel) {
      if (state.picker) controls().menu(false)
      else if (state.settingsOpen) document.getElementById('close')?.click()
      else if (state.inRoom) controls().pause()
      else if (state.page === 'join') document.getElementById('back')?.click()
      highlight(null)
      return
    }
    const buttons = buttonsFor(state)
    if (!buttons.length) return
    let index = buttons.indexOf(memory.focus)
    if (index < 0) index = Math.max(0, buttons.findIndex(b => b.dataset.kind === state.selected))
    const button = buttons[(index + direction + buttons.length) % buttons.length]
    highlight(button)
    if (accept) {
      highlight(null)
      if (state.picker) controls().equip(button.dataset.kind)
      else if (button.id === 'resume') controls().pause()
      else button.click()
    }
  }

  function update(dt) {
    pad.right = pad.forward = pad.up = 0
    pad.boost = false
    pad.throttle=pad.brake=0
    pad.drift=pad.nitro=false
    if (!navigator.getGamepads || !state.controls) return
    let pads
    try { pads = navigator.getGamepads() } catch { pads = [] }
    const device = Array.from(pads).find(p => p?.connected && p.mapping === 'standard')
    if (!device || document.hidden || !document.hasFocus()) {
      release()
      if (!device && state.gamepad) controls().gamepad(false)
      if (!device) { memory.previous = []; highlight(null) }
      return
    }
    const [x, y] = stick(device.axes, 0, .17)
    const [rx, ry] = stick(device.axes, 2, .14)
    const buttons = device.buttons.map(b => b.pressed || b.value > .35)
    const previous = memory.previous
    memory.previous = buttons
    const pressed = n => buttons[n] && !previous[n]
    const axis = Math.abs(x) > Math.abs(y) ? x : y
    const step = Math.abs(axis) > .55 ? Math.sign(axis) : 0
    const direction = pressed(12) || pressed(14) ? -1 : pressed(13) || pressed(15) ? 1
      : step !== memory.step ? step : 0
    memory.step = step
    const intent = x || y || rx || ry || buttons.some((down, i) => down && !previous[i])
    if (!state.gamepad && intent) controls().gamepad(true)
    if (!state.gamepad) { release(); highlight(null); return }

    if (state.inRoom && !state.settingsOpen && !state.havenModal?.() && pressed(9)) {
      release()
      if (state.picker) controls().menu(false)
      controls().pause()
      return
    }
    if (state.inRoom && !state.paused && !state.settingsOpen && state.world==='haven') {
      state.havenPad?.(buttons,previous,direction,x,y)
      return
    }
    if (state.inRoom && !state.paused && !state.settingsOpen && !state.frozen && state.world!=='kart' && state.world!=='night' && pressed(3)) {
      release()
      controls().menu(!state.picker)
      if (state.picker) navigate(0, false, false)
      else highlight(null)
      return
    }
    if (!state.inRoom || state.picker || state.settingsOpen || state.paused) {
      release()
      navigate(direction, pressed(0), pressed(1))
      return
    }
    highlight(null)
    if (state.clash || state.frozen) {
      release()
      if (pressed(4)) controls().mash('a')
      if (pressed(5)) controls().mash('d')
      return
    }
    pad.right = x
    if (state.world==='kart') {
      pad.throttle=device.buttons[7]?.value || Number(!!buttons[7])
      pad.brake=device.buttons[6]?.value || Number(!!buttons[6])
      pad.drift=!!buttons[0]
      pad.nitro=!!buttons[2]
      if (pressed(4)) state.kartInput?.('jump')
      if (pressed(5)) state.kartInput?.('use')
      if (pressed(1)) state.kartInput?.('back')
      if (pressed(3)) state.kartInput?.('reset')
      if (pressed(0)) state.kartInput?.('rematch')
      return
    }
    pad.forward = -y
    pad.up = Number(!!buttons[0]) - Number(!!buttons[2])
    pad.boost = !!buttons[6]
    if (state.world!=='night' && pressed(10)) controls().view()
    if (state.world!=='night' && pressed(11)) controls().target()
    const { self } = state
    if (rx || ry) state.aimUntil = performance.now() + 280
    const turn = dt * 3.1 * state.settings.sensitivity
    const yaw = self.yaw - rx * turn
    self.yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw))
    self.pitch = Math.max(-1.53, Math.min(1.53, self.pitch - ry * turn))
    if (state.world==='night') {
      if (pressed(2)) state.nightInput?.('crouch')
      if (pressed(5)) controls().jump()
      if (pressed(0)||pressed(7)) state.nightInput?.('use')
      if (pressed(1)||pressed(4)) state.nightInput?.('light')
      return
    }
    if (pressed(1)) controls().flight()
    if (pressed(0) && self.grounded && !self.flying) controls().jump()
    if (pressed(4)) {
      controls().guard(true)
      memory.guard = true
    } else if (!buttons[4] && memory.guard) {
      controls().guard(false)
      memory.guard = false
    }
    if (pressed(7)) {
      controls().attack(true)
      memory.trigger = true
    } else if (!buttons[7]) release(true)
  }
  return { update }
}
