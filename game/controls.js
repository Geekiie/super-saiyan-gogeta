const moves = ['punch','ki','kame','galick','masenko']
const reserved = ['KeyW','KeyT','KeyR','KeyQ','KeyN','KeyL','KeyF','KeyS','KeyD','KeyA',
  'KeyC','KeyP','KeyH','KeyJ','KeyU','Tab','F5','F6','F4','Backspace','ArrowLeft','ArrowRight',
  'Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0',
  'Equal','Minus','NumpadAdd','NumpadSubtract']

export function createControls(ctx, movement, combat, sound) {
  const { canvas, state, modules } = ctx
  const events = new AbortController()
  const { signal } = events
  const refresh = () => document.dispatchEvent(new Event('combatui'))
  const locked = () => document.pointerLockElement === canvas
  const playing = () => state.inRoom && !state.paused && !state.settingsOpen &&
    (locked() || state.gamepad) && !state.picker
  state.selected ??= 'punch'
  state.gamepad ??= false
  state.paused ??= false
  state.picker ??= false

  function gamepad(on) {
    if (state.gamepad === on) return
    state.gamepad = on
    state.paused = false
    combat.cancel()
    refresh()
  }
  function pause() {
    if (!state.inRoom) return
    state.paused = !state.paused
    state.picker = state.settingsOpen = false
    combat.cancel()
    if (state.paused && locked()) document.exitPointerLock()
    refresh()
  }
  function menu(open) {
    if (!state.inRoom || state.frozen || state.settingsOpen || state.picker === open) return
    combat.cancel()
    state.picker = open
    state.paused = false
    if (!state.gamepad) {
      if (open && locked()) document.exitPointerLock()
      if (!open) movement.lock()
    }
    refresh()
  }
  function equip(kind) {
    if (!moves.includes(kind) || state.frozen) return
    state.selected = kind
    combat.cancel()
    if (state.picker) menu(false)
    else refresh()
  }
  state.equip = equip
  function target() {
    if (!playing() || state.frozen) return
    if (!ctx.net.other || state.health.hp[1-state.self.slot] === 0) return ctx.toast('No target in range')
    state.targetLock = !state.targetLock
    ctx.toast(state.targetLock ? 'Target locked' : 'Target released')
    refresh()
  }
  function view() {
    if (!playing()) return
    state.thirdPerson = !state.thirdPerson
    refresh()
  }
  state.controls = { gamepad, pause, menu, equip, target, view, flight:movement.flight, jump:movement.jump,
    mash:combat.mash, cancel:combat.cancel, guard: pressed => combat.guard(pressed && playing()),
    attack: pressed => combat.attack(pressed && playing()) }
  const pad = modules['gamepad.js'].createGamepad(state)

  // Only claim gameplay shortcuts in an active session. Leave Esc available.
  let captured = false
  function protect() {
    const need = state.inRoom && !!document.fullscreenElement && (playing() || state.picker)
    if (need === captured) return
    captured = need
    if (!navigator.keyboard?.lock) return
    if (need) navigator.keyboard.lock(reserved).catch(() => {})
    else navigator.keyboard.unlock()
  }
  window.addEventListener('beforeunload', e => {
    if (state.inRoom) { e.preventDefault(); e.returnValue = true }
  }, { signal })
  window.addEventListener('keydown', e => {
    if (e.altKey && e.code === 'Enter') return
    // Old downloadable shells have a global U shortcut. Keep installation explicit.
    if (e.code === 'KeyU' && !e.ctrlKey && !e.metaKey) e.stopImmediatePropagation()
    if (!state.inRoom || e.target?.tagName === 'INPUT') return
    if (e.ctrlKey || e.metaKey || e.altKey || ['F5','F6','Tab','Backspace'].includes(e.code)) {
      if ((playing() || state.picker) && e.code !== 'Escape') {
        e.preventDefault()
        e.stopImmediatePropagation()
      }
      return
    }
    if (e.repeat) return
    if (state.picker && e.code === 'Escape') { menu(false); return }
    if (state.clash && (e.code === 'KeyA' || e.code === 'KeyD')) {
      e.preventDefault()
      combat.mash(e.code === 'KeyA' ? 'a' : 'd')
      return
    }
    if (!playing() && !state.picker) return
    if (state.gamepad && locked()) gamepad(false)
    if (e.code === 'KeyV') view()
    if (e.code === 'KeyR') target()
    if (e.code === 'KeyQ') { e.preventDefault(); menu(true) }
    if (/^Digit[1-5]$/.test(e.code)) equip(moves[Number(e.code.at(-1))-1])
  }, { capture:true, signal })
  window.addEventListener('keyup', e => {
    if (e.code === 'KeyQ' && state.picker && !state.gamepad) menu(false)
  }, { signal })
  window.addEventListener('mousedown', e => {
    if (e.button === 2 && locked() && playing()) {
      if (state.gamepad) gamepad(false)
      combat.guard(true)
      return
    }
    if (e.button !== 0) return
    sound.enable()
    if (state.gamepad && !state.picker) gamepad(false)
    if (playing() && locked()) combat.attack(true)
  }, { signal })
  window.addEventListener('mouseup', e => {
    if (e.button === 2 && !state.gamepad) combat.guard(false)
    if (e.button === 0 && !state.gamepad && locked()) combat.attack(false)
  }, { signal })
  window.addEventListener('blur', () => {
    combat.cancel()
    if (state.picker) { state.picker = false; refresh() }
  }, { signal })
  document.addEventListener('pointerlockchange', () => {
    if (!locked() && !state.gamepad) combat.cancel()
    else state.paused = false
  }, { signal })
  document.addEventListener('contextmenu', e => { if (playing()) e.preventDefault() }, { signal })
  document.addEventListener('wheel', e => {
    if (!playing() || !e.deltaY) return
    e.preventDefault()
    if (!e.ctrlKey) equip(moves[(moves.indexOf(state.selected)+Math.sign(e.deltaY)+moves.length)%moves.length])
  }, {passive:false,signal})

  let flying, inRoom
  return {
    update(dt) {
      if (state.inRoom !== inRoom) {
        inRoom = state.inRoom
        if (!inRoom) state.paused = state.picker = false
      }
      pad.update(dt)
      protect()
      if (flying !== state.self.flying) {
        flying = state.self.flying
        refresh()
      }
    },
    dispose() { events.abort(); if (captured) navigator.keyboard?.unlock?.() }
  }
}
