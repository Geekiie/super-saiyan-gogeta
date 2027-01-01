const moves = ['punch','ki','kame','galick','masenko']
const reserved = ['ControlLeft','ControlRight','KeyW','KeyT','KeyR','KeyQ','KeyN','KeyL','KeyF','KeyS','KeyD','KeyA',
  'KeyC','KeyP','KeyH','KeyJ','KeyU','Tab','F5','F6','F4','Backspace','ArrowLeft','ArrowRight',
  'Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0',
  'Equal','Minus','NumpadAdd','NumpadSubtract']

export function createControls(ctx, movement, combat, sound) {
  const { canvas, state, modules } = ctx
  const events = new AbortController()
  const { signal } = events
  const refresh = () => document.dispatchEvent(new Event('combatui'))
  const locked = () => document.pointerLockElement === canvas
  const playing = () => state.inRoom && state.world!=='haven' && !state.paused && !state.settingsOpen &&
    (locked() || state.gamepad) && !state.picker
  state.selected ??= 'punch'
  state.gamepad ??= false
  state.paused ??= false
  state.picker ??= false

  function gamepad(on) {
    if (state.gamepad === on) return
    state.gamepad = on
    if (state.world==='haven') {refresh();return}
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

  // Reserved browser shortcuts require both DOM fullscreen and Keyboard Lock.
  // Never request Escape. Respect an explicit fullscreen exit for this room.
  let captured = false
  function warn() {
    if (signal.aborted || !state.inRoom || state.shortcutWarning) return
    state.shortcutWarning = true
    ctx.toast('Browser shortcuts active. Avoid Ctrl+W. Allow keyboard lock in full screen.')
  }
  function fullscreen() {
    if (!state.inRoom || state.settingsOpen || state.picker || state.gamepad ||
        document.fullscreenElement || state.fullscreenAttempted || navigator.userActivation?.isActive === false) return
    state.fullscreenAttempted = true
    if (!document.fullscreenEnabled || !navigator.keyboard?.lock) return warn()
    try {
      document.documentElement.requestFullscreen({ navigationUI:'hide' }).catch(warn)
    } catch { warn() }
  }
  movement.fullscreen = fullscreen
  function protect() {
    const need = !!(document.fullscreenElement && (playing() || (state.inRoom &&
      (state.picker || (state.world==='haven' && !state.paused && !state.settingsOpen)))))
    if (need === captured) return
    captured = need
    if (!need) return navigator.keyboard?.unlock?.()
    if (!navigator.keyboard?.lock) return warn()
    try {
      navigator.keyboard.lock(reserved).catch(() => { if (captured) warn() })
    } catch { warn() }
  }
  document.addEventListener('fullscreenchange', () => {
    if (state.inRoom) state.fullscreenAttempted = true
    protect()
  }, { signal })
  // A live patch can arrive while the pointer is already locked.
  canvas.addEventListener('click', () => { if (playing()) fullscreen() }, { signal })
  window.addEventListener('beforeunload', e => {
    if (state.inRoom) { e.preventDefault(); e.returnValue = true }
  }, { signal })
  window.addEventListener('keydown', e => {
    if (state.world==='haven') return
    if (e.altKey && e.code === 'Enter') return
    // Old downloadable shells have a global U shortcut. Keep installation explicit.
    if (e.code === 'KeyU' && !e.ctrlKey && !e.metaKey) e.stopImmediatePropagation()
    if (!state.inRoom || e.target?.tagName === 'INPUT') return
    if (e.ctrlKey || e.metaKey || e.altKey || ['ControlLeft','ControlRight','F5','F6','Tab','Backspace'].includes(e.code)) {
      if ((playing() || state.picker) && e.code !== 'Escape') {
        if (e.ctrlKey && !document.fullscreenElement) warn()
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
    if (state.world==='kart') return
    if (state.world==='night') {
      if (e.code==='KeyC') state.nightInput?.('crouch')
      if (e.code==='KeyE') state.nightInput?.('use')
      if (e.code==='KeyF') state.nightInput?.('light')
      return
    }
    if (e.code === 'KeyV') view()
    if (e.code === 'KeyR') target()
    if (e.code === 'KeyQ') { e.preventDefault(); menu(true) }
    if (/^Digit[1-5]$/.test(e.code)) equip(moves[Number(e.code.at(-1))-1])
  }, { capture:true, signal })
  window.addEventListener('keyup', e => {
    if (e.code === 'KeyQ' && state.picker && !state.gamepad) menu(false)
  }, { signal })
  window.addEventListener('mousedown', e => {
    if (state.world==='kart'||state.world==='haven') return
    if (state.world==='night') {
      if (locked() && playing()) {
        if (state.gamepad) gamepad(false)
        if (e.button===0) state.nightInput?.('use')
        if (e.button===2) state.nightInput?.('light')
      }
      return
    }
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
    protect()
  }, { signal })
  document.addEventListener('contextmenu', e => { if (playing()) e.preventDefault() }, { signal })
  document.addEventListener('wheel', e => {
    if (!playing() || !e.deltaY || state.world==='kart') return
    e.preventDefault()
    if (!e.ctrlKey) equip(moves[(moves.indexOf(state.selected)+Math.sign(e.deltaY)+moves.length)%moves.length])
  }, {passive:false,signal})

  let flying, inRoom
  return {
    update(dt) {
      if (state.inRoom !== inRoom) {
        inRoom = state.inRoom
        if (!inRoom) state.paused = state.picker = state.fullscreenAttempted = false
        else if (document.fullscreenElement) state.fullscreenAttempted = true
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
