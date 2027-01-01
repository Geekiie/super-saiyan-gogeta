const motionKey = Symbol.for('gogeta.localMotion')
const controls = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'Space', 'KeyC', 'KeyF'])
const limit = 17.5
const bodyRadius = 0.34
const ceiling = 18

// Follow the shortest arc at a limited rate, so a quick dodge can beat the lock.
export function followTarget(self, target, dt, charging) {
  const dx = target.x-self.x, dz = target.z-self.z
  const range = Math.hypot(dx,dz)
  const turn = range > .05 ? Math.atan2(-dx,-dz) - self.yaw : 0
  const yaw = Math.atan2(Math.sin(turn),Math.cos(turn))
  const pitch = Math.max(-1.53, Math.min(1.53, Math.atan2(target.y-self.y,range))) - self.pitch
  const rate = charging ? 1.65 : 3.8
  const amount = Math.min(1-Math.exp(-dt*(charging ? 4.5 : 8)),
    dt*rate / Math.max(.0001,Math.hypot(yaw,pitch)))
  const next = self.yaw + yaw*amount
  self.yaw = Math.atan2(Math.sin(next),Math.cos(next))
  self.pitch += pitch*amount
}

export function createMovement({ canvas, camera, obstacles, self, settings, state = {}, onLockChange }) {
  // Local state survives a module swap but stays out of network packets.
  const motion = self[motionKey] ??= {
    keys: new Set(), vx: 0, vz: 0, jumpBuffer: 0, active: false
  }
  motion.push ??= { x: 0, y: 0, z: 0 }
  self.flying ??= false
  const push = motion.push
  const { keys } = motion
  const events = new AbortController()
  const { signal } = events
  const locked = () => document.pointerLockElement === canvas
  const canControl = () => motion.active && state.world!=='kart' && state.world!=='haven' && (locked() || state.gamepad) && !state.paused &&
    !state.frozen && !state.picker && !state.settingsOpen

  function clearInput() {
    keys.clear()
    motion.jumpBuffer = 0
  }

  function lockChanged() {
    if (signal.aborted) return
    clearInput()
    if (locked()) motion.lockTime = performance.now()
    onLockChange(locked())
  }

  async function lock() {
    if (locked() || signal.aborted) return
    try {
      // Request pointer lock first. Fullscreen consumes the same user gesture.
      const request = canvas.requestPointerLock({ unadjustedMovement: true })
      movement.fullscreen?.()
      await request
    } catch (error) {
      // Browsers without raw mouse support can still use normal pointer lock.
      if (error.name === 'NotSupportedError' && !signal.aborted && !locked()) {
        try { return await canvas.requestPointerLock() } catch {}
      }
      lockChanged()
    }
  }

  canvas.addEventListener('click', () => {
    if (state.world==='haven') return
    if ((motion.active || state.world==='kart') && !state.picker) lock()
  }, { signal })
  document.addEventListener('pointerlockchange', lockChanged, { signal })
  document.addEventListener('pointerlockerror', lockChanged, { signal })
  window.addEventListener('blur', clearInput, { signal })
  function flight() {
    if (!canControl() || state.world==='night' || state.battle?.local?.firing) return
    self.flying = !self.flying
    self.vy = motion.jumpBuffer = 0
    motion.lift = self.flying && self.y < .7 ? .22 : 0
  }
  function jump() {
    if (canControl() && !self.flying) motion.jumpBuffer = .11
  }
  window.addEventListener('keydown', event => {
    if ((!motion.active && state.world!=='kart') || !locked()) return
    if (event.code === 'Escape') {
      document.exitPointerLock()
      return
    }
    if (!canControl() || !controls.has(event.code) || event.ctrlKey || event.altKey || event.metaKey) return
    event.preventDefault()
    if (event.repeat) return
    if (event.code === 'KeyF') return flight()
    keys.add(event.code)
    if (event.code === 'Space' && !self.flying) motion.jumpBuffer = 0.11
  }, { signal })
  window.addEventListener('keyup', event => keys.delete(event.code), { signal })
  document.addEventListener('mousemove', event => {
    if (!locked() || !canControl() || state.gamepad) return
    const { movementX: dx, movementY: dy } = event
    // Some drivers report a cursor warp when capture starts. Discard that
    // packet, keeping all normal mouse deltas linear and independent of FPS.
    const magnitude = Math.max(Math.abs(dx), Math.abs(dy))
    if (!Number.isFinite(magnitude) || magnitude > 640 ||
        (performance.now() - motion.lockTime < 70 && magnitude > 96)) return
    if (magnitude > 0) state.aimUntil = performance.now() + 280
    const scale = 0.002 * settings.sensitivity
    const yaw = self.yaw - dx * scale
    self.yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw))
    self.pitch = Math.max(-1.53, Math.min(1.53, self.pitch - dy * scale))
  }, { signal })

  function shove(dx, dz, force = 1, dy = 0) {
    push.x += dx * force * .7
    push.z += dz * force * .7
    push.y += dy * force * .7
  }

  function respawn() {
    clearInput()
    motion.crouch = 0
    motion.vx = motion.vz = motion.lift = push.x = push.y = push.z = 0
    Object.assign(self, {
      x: 0, y: 0, z: self.slot ? 0 : 5, yaw: self.slot ? Math.PI : 0,
      pitch: 0, speed: 0, vy: 0, flying: false, grounded: true
    })
  }

  // Push out of contact and remove only the velocity pointing into the wall.
  function slide(nx, nz, depth) {
    self.x += nx * depth
    self.z += nz * depth
    const inward = Math.min(0, motion.vx * nx + motion.vz * nz)
    motion.vx -= nx * inward
    motion.vz -= nz * inward
  }

  function collide() {
    if (state.world==='night') {
      for (const {x,z,w,d} of state.nightBoxes || []) {
        const dx=self.x-x, dz=self.z-z
        const ox=w*.5+.28-Math.abs(dx), oz=d*.5+.28-Math.abs(dz)
        if (ox<=0 || oz<=0) continue
        if (ox<oz) slide(dx<0?-1:1,0,ox)
        else slide(0,dz<0?-1:1,oz)
      }
      return
    }
    for (const { x, z, r, height } of obstacles) {
      // Clear the lanterns, banners and gate posts once above their tops.
      if (self.y > (height ?? (r >= .8 ? 8.8 : r === .45 ? 6.1 : 3))) continue
      const dx = self.x - x
      const dz = self.z - z
      const radius = r + bodyRadius
      if (dx * dx + dz * dz >= radius * radius) continue
      const d = Math.hypot(dx, dz)
      if (d === 0) slide(1, 0, radius)
      else slide(dx / d, dz / d, radius - d)
    }
    const d = Math.hypot(self.x, self.z)
    if (d > limit) slide(-self.x / d, -self.z / d, d - limit)
  }

  function update(dt, t, active) {
    motion.active = active
    if (!active) {
      clearInput()
      self.flying = false
      motion.crouch = 0
      motion.vx = motion.vz = motion.lift = push.x = push.y = push.z = 0
      return
    }
    if (!canControl()) clearInput()
    const target = state.targetLock && state.battle?.other
    const cast = state.battle?.local
    const shooting = cast?.firing || cast?.release != null
    if (target && canControl() && !shooting && !(performance.now() < state.aimUntil)) {
      followTarget(self, target, dt, cast?.started != null)
    }
    if (state.frozen || shooting) {
      motion.vx = motion.vz = self.vy = motion.lift = 0
      motion.jumpBuffer = push.x = push.y = push.z = 0
      dt = 0
    }
    const pad = canControl() && state.gamepad ? state.pad : null
    const right = pad ? pad.right : keys.has('KeyD') - keys.has('KeyA')
    const forward = pad ? pad.forward : keys.has('KeyW') - keys.has('KeyS')
    const sprint = pad ? pad.boost : keys.has('ShiftLeft') || keys.has('ShiftRight')
    const descend = pad ? pad.up < 0 : keys.has('KeyC')
    const rise = self.flying ? (pad ? pad.up : keys.has('Space') - descend) : 0
    const pitch = self.flying ? self.pitch : 0
    const ahead = forward * Math.cos(pitch)
    const up = forward * Math.sin(pitch) + rise
    const night = state.world === 'night'
    const speed = night
      ? (self.crouch ? 1.1 : sprint ? 5.4 : 2.95) * (self.webbed ? .45 : 1)
      : self.flying ? (sprint ? 15 : 8) : (sprint ? 9 : 5.2)
    const scale = speed / Math.max(1, Math.hypot(right, ahead, up))
    const c = Math.cos(self.yaw)
    const s = Math.sin(self.yaw)
    const vx = (right * c - ahead * s) * scale
    const vz = (-ahead * c - right * s) * scale

    // Short substeps keep collisions and jumps consistent on slower frames.
    dt = Math.min(dt, 0.12)
    const steps = Math.max(1, Math.ceil(dt * 120))
    const step = dt / steps
    for (let i = 0; i < steps; i++) {
      const response = 1 - Math.exp(-step * (self.flying ? 14 : self.grounded ? 22 : 7))
      motion.vx += (vx - motion.vx) * response
      motion.vz += (vz - motion.vz) * response
      if (self.flying) {
        const vy = motion.lift > 0 && !descend ? 6 : up * scale
        motion.lift = Math.max(0, (motion.lift || 0) - step)
        self.vy += (vy - self.vy) * response
      } else {
        if (motion.jumpBuffer > 0 && self.grounded) {
          self.vy = night ? 5.3 : 7.8
          motion.jumpBuffer = 0
        }
        motion.jumpBuffer = Math.max(0, motion.jumpBuffer - step)
        self.vy -= 21 * step
      }
      const decay = Math.exp(-step * 14)
      self.x += motion.vx * step + push.x * (1 - decay)
      self.z += motion.vz * step + push.z * (1 - decay)
      self.y = Math.min(ceiling, Math.max(0, self.y + self.vy * step + push.y * (1 - decay)))
      push.x *= decay
      push.y *= decay
      push.z *= decay
      self.grounded = !self.flying && self.y === 0
      if (self.y === 0 || self.y === ceiling) self.vy = 0
      collide()
      // Keep space between the fighters when circling at melee range.
      if (target && !state.frozen && !shooting && Math.abs(target.y - self.y) < 1.5) {
        const dx=self.x-target.x, dz=self.z-target.z, d=Math.hypot(dx,dz)
        if (d > 0 && d < 1.16) { slide(dx/d,dz/d,1.16-d); collide() }
      }
    }

    self.speed = Math.hypot(motion.vx, motion.vz)
    motion.crouch ??= 0
    if (night) motion.crouch += (Number(!!self.crouch) - motion.crouch) * (1 - Math.exp(-dt * 14))
    else motion.crouch = 0
    camera.position.set(self.x, self.y + 1.65 - .63 * motion.crouch, self.z)
    camera.rotation.set(self.pitch, self.yaw, 0, 'YXZ')
    const fov = settings.fov
    if (camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
  }

  const movement = { update, lock, shove, flight, jump, respawn, dispose: () => events.abort() }
  return movement
}
