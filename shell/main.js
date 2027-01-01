import * as THREE from 'three'
import { createNetwork } from './network.js'
import { createUpdater } from './updates.js'

const canvas = document.getElementById('game')
const boot = document.getElementById('boot')
const root = document.getElementById('ui')
const css = document.createElement('style')
document.head.append(css)
const embedded = window.__GAME__
delete window.__GAME__
const local = embedded.dev && location.search.includes('localRooms')
const host = local ? 'ws://127.0.0.1:8787' : 'wss://super-saiyan-gogeta-rooms.ratom-us.workers.dev'
const prefs = 'ssg:player-v1'
let saved = {}
try { saved = JSON.parse(localStorage.getItem(prefs)) || {} } catch {}
const state = {
  name: saved.name || '', code: '', page: 'home', locked: false, settingsOpen: false,
  settings: { sensitivity: 1, fov: 72, ...saved.settings },
  self: { x: 0, y: 0, z: 5, yaw: 0, pitch: 0, speed: 0, vy: 0, grounded: true, slot: 0, name: '' },
  toast: '', error: '', inRoom: false
}
const invite = location.hash.slice(1).toUpperCase()
if (/^[A-Z0-9]{6}$/.test(invite)) {
  state.code = invite
  state.page = 'join'
}

let runtime, ui, renderer, toastTimer, lastPeer, now = 0
function refresh() { ui?.refresh() }
function toast(text) {
  state.toast = text
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { state.toast = ''; refresh() }, 3000)
  refresh()
}
function save() {
  try { localStorage.setItem(prefs, JSON.stringify({ name: state.name, settings: state.settings })) } catch {}
}
function resetRoom() {
  state.inRoom = false
  state.locked = false
  state.page = 'home'
  state.code = ''
  state.settingsOpen = false
  lastPeer = null
  if (document.pointerLockElement) document.exitPointerLock()
  if (location.hash) history.replaceState(null, '', location.href.split('#')[0])
}
const net = createNetwork(host, message => {
  if (state.inRoom && net.status === 'idle') resetRoom()
  if (state.inRoom && net.status === 'online' && net.other !== lastPeer) {
    if (net.other) toast(`${net.other.name} joined`)
    else if (lastPeer) toast(`${lastPeer.name} left`)
    lastPeer = net.other
  }
  if (message) toast(message)
  refresh()
})

async function enter(code) {
  if (net.status !== 'idle') return
  state.error = ''
  state.name = state.name.trim() || 'Fighter ' + (100 + Math.floor(Math.random() * 900))
  save()
  try {
    await net.connect(code, state.name)
    state.inRoom = true
    state.settingsOpen = false
    lastPeer = net.other
    const slot = net.slot
    Object.assign(state.self, { slot, name: state.name, x: 0, y: 0, z: slot ? 0 : 5,
      yaw: slot ? Math.PI : 0, pitch: 0, vy: 0, grounded: true, speed: 0 })
    runtime.frame(0, now)
    // Most browsers retain activation for a short handshake. A click also works.
    if (navigator.userActivation?.isActive) runtime.lock()
  } catch (error) {
    state.error = error.message
  }
  refresh()
}

const updater = createUpdater({ embedded, install, refresh, toast })
const shared = {
  state, net, canvas, THREE, enter, toast, save, updates: updater.state,
  check: updater.check, apply: updater.apply,
  lock: () => runtime.lock(),
  leave() { net.leave(); refresh() },
  onLockChange(locked) {
    state.locked = locked
    if (locked) state.settingsOpen = false
    refresh()
  }
}

// Construct the replacement in isolation before touching the live view.
// A CSS-only patch doesn't rebuild the scene or disturb input focus.
function install(build, previous) {
  const { sources, modules } = build
  const changed = name => modules[name] !== previous?.modules[name]
  const sceneFiles = ['runtime.js','world.js','movement.js','players.js']
  const uiFiles = ['ui.js','logo.js']
  // Additional shared modules and assets may be consumed by either view.
  const keys = new Set([...Object.keys(sources), ...Object.keys(previous?.sources ?? {})])
  const sharedChanged = [...keys].some(key => key !== 'ui.css' &&
    !sceneFiles.includes(key) && !uiFiles.includes(key) && sources[key] !== previous?.sources[key])
  const sceneChanged = sharedChanged || sceneFiles.some(changed)
  const uiChanged = sharedChanged || uiFiles.some(changed)
  let nextRuntime, nextUI
  const element = document.createElement('div')
  const ctx = { ...shared, renderer, modules, sources }
  try {
    if (sceneChanged) {
      nextRuntime = modules['runtime.js'].createRuntime(ctx)
      nextRuntime.frame(0, now)
    }
    if (uiChanged) {
      nextUI = modules['ui.js'].createUI({ ...ctx, element })
      nextUI.refresh()
    }
  } catch (error) {
    nextRuntime?.dispose()
    nextUI?.dispose()
    throw error
  }
  if (nextRuntime) {
    runtime?.dispose()
    runtime = nextRuntime
  }
  if (nextUI) {
    ui?.dispose()
    ui = nextUI
    root.replaceChildren(element)
  }
  if (sources['ui.css'] !== previous?.sources['ui.css']) css.textContent = sources['ui.css']
}

async function start() {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  function resize() {
    renderer.setPixelRatio(Math.min(1.5, devicePixelRatio, 2200 / innerWidth))
    renderer.setSize(innerWidth, innerHeight, false)
  }
  resize()
  addEventListener('resize', resize)
  addEventListener('keydown', event => {
    if (event.code === 'KeyU' && updater.state.pending && !event.repeat &&
        !event.ctrlKey && !event.altKey && !event.metaKey && event.target.tagName !== 'INPUT') {
      updater.apply()
    }
  })
  addEventListener('pagehide', event => { if (!event.persisted) net.leave() })
  await updater.boot()
  boot.remove()
  let last = performance.now()
  renderer.setAnimationLoop(time => {
    const dt = Math.min(0.08, Math.max(0, (time - last) / 1000))
    last = time
    now += dt
    runtime.frame(dt, now)
    if (state.inRoom) net.send(state.self)
  })
}
start().catch(error => {
  console.error(error)
  boot.textContent = 'Could not start the game. Use a desktop browser with WebGL 2 and hardware acceleration enabled.'
})
