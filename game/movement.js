const motionKey = Symbol.for('gogeta.localMotion')
const controls = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'Space'])
const limit = 17.5
const bodyRadius = 0.34

export function createMovement({ canvas, camera, obstacles, self, settings, onLockChange }) {
  // Local state survives a module swap but stays out of network packets.
  const motion = self[motionKey] ??= {
    keys: new Set(), vx: 0, vz: 0, jumpBuffer: 0, zoom: 0, active: false
  }
  const { keys } = motion
  const events = new AbortController()
  const { signal } = events
  const locked = () => document.pointerLockElement === canvas

  function clearInput() {
    keys.clear()
    motion.jumpBuffer = 0
  }

  function lockChanged() {
    if (signal.aborted) return
    if (!locked()) clearInput()
    onLockChange(locked())
  }

  function lock() {
    if (locked()) return
    // Older browsers report failure by event only, newer ones can also reject.
    try {
      canvas.requestPointerLock()?.catch(lockChanged)
    } catch {
      lockChanged()
    }
  }

  canvas.addEventListener('click', () => {
    if (motion.active) lock()
  }, { signal })
  document.addEventListener('pointerlockchange', lockChanged, { signal })
  document.addEventListener('pointerlockerror', lockChanged, { signal })
  window.addEventListener('blur', clearInput, { signal })
  window.addEventListener('keydown', event => {
    if (!motion.active || !locked()) return
    if (event.code === 'Escape') {
      document.exitPointerLock()
      return
    }
    if (!controls.has(event.code) || event.ctrlKey || event.altKey || event.metaKey) return
    event.preventDefault()
    if (event.repeat) return
    keys.add(event.code)
    if (event.code === 'Space') motion.jumpBuffer = 0.11
  }, { signal })
  window.addEventListener('keyup', event => keys.delete(event.code), { signal })
  document.addEventListener('mousemove', event => {
    if (!motion.active || !locked()) return
    const scale = 0.002 * settings.sensitivity
    const yaw = self.yaw - event.movementX * scale
    self.yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw))
    self.pitch = Math.max(-1.53, Math.min(1.53, self.pitch - event.movementY * scale))
  }, { signal })

  // Push out of contact and remove only the velocity pointing into the wall.
  function slide(nx, nz, depth) {
    self.x += nx * depth
    self.z += nz * depth
    const inward = Math.min(0, motion.vx * nx + motion.vz * nz)
    motion.vx -= nx * inward
    motion.vz -= nz * inward
  }

  function collide() {
    for (const { x, z, r } of obstacles) {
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
      motion.vx = motion.vz = motion.zoom = 0
      return
    }
    if (!locked()) clearInput()
    const right = keys.has('KeyD') - keys.has('KeyA')
    const forward = keys.has('KeyW') - keys.has('KeyS')
    const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight')
    const scale = (sprint ? 9 : 5.2) / Math.max(1, Math.hypot(right, forward))
    const c = Math.cos(self.yaw)
    const s = Math.sin(self.yaw)
    const vx = (right * c - forward * s) * scale
    const vz = (-forward * c - right * s) * scale

    // Short substeps keep collisions and jumps consistent on slower frames.
    dt = Math.min(dt, 0.12)
    const steps = Math.max(1, Math.ceil(dt * 120))
    const step = dt / steps
    for (let i = 0; i < steps; i++) {
      const response = 1 - Math.exp(-step * (self.grounded ? 22 : 7))
      motion.vx += (vx - motion.vx) * response
      motion.vz += (vz - motion.vz) * response
      self.x += motion.vx * step
      self.z += motion.vz * step
      collide()

      if (motion.jumpBuffer > 0 && self.grounded) {
        self.vy = 7.8
        motion.jumpBuffer = 0
      }
      motion.jumpBuffer = Math.max(0, motion.jumpBuffer - step)
      self.vy -= 21 * step
      self.y = Math.max(0, self.y + self.vy * step)
      self.grounded = self.y === 0
      if (self.grounded) self.vy = 0
    }

    self.speed = Math.hypot(motion.vx, motion.vz)
    camera.position.set(self.x, self.y + 1.65, self.z)
    camera.rotation.set(self.pitch, self.yaw, 0, 'YXZ')
    const boost = Math.max(0, self.speed - 5.2) * 0.8
    motion.zoom += (boost - motion.zoom) * (1 - Math.exp(-dt * 9))
    const fov = settings.fov + Math.round(motion.zoom * 100) / 100
    if (camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
  }

  return { update, lock, dispose: () => events.abort() }
}
