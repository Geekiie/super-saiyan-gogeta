export function createRuntime(ctx) {
  const { THREE, renderer, state, modules, canvas, net, onLockChange } = ctx
  const sfx=ctx.sfx=modules['mixer.js'].createMixer(ctx)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.025, 400)
  scene.add(camera)
  let movement, controls, sound, screens, night, kart, haven
  function dispose() {
    haven?.dispose()
    night?.dispose()
    kart?.dispose()
    controls?.dispose()
    screens?.dispose()
    sound?.dispose()
    sfx.dispose()
    movement?.dispose()
    const resources = new Set()
    scene.traverse(item => {
      if (item.isInstancedMesh) resources.add(item)
      if (item.shadow) resources.add(item.shadow)
      if (item.geometry) resources.add(item.geometry)
      for (const mat of [item.material].flat()) {
        if (!mat) continue
        resources.add(mat)
        for (const value of Object.values(mat)) if (value?.isTexture) resources.add(value)
      }
    })
    for (const resource of resources) resource.dispose()
    scene.clear()
  }
  try {
    const world = modules['world.js'].createWorld(THREE, scene)
    const players = modules['players.js'].createPlayers(THREE, scene, camera)
    movement = modules['movement.js'].createMovement({
      canvas, camera, obstacles: world.obstacles, self: state.self, settings: state.settings, state, onLockChange
    })
    const energy = modules['energy.js'].createEnergy(THREE, scene, camera, modules)
    const share = state.share ??= modules['share.js'].createShare(state, ctx.toast)
    screens = modules['hologram.js'].createHolograms(THREE, scene)
    sound = modules['sound.js'].createSound(state,sfx)
    const combat = modules['combat.js'].createCombat(ctx,movement,world.obstacles,energy,sound)
    controls = modules['controls.js'].createControls(ctx,movement,combat,sound)
    state.world ??= 'arena'
    state.switchWorld = destination => {
      if (!state.inRoom || destination===state.world) return
      if (!state.channel.send({type:'world',world:destination})) {
        ctx.toast('Connecting to the world server…')
        return
      }
      state.paused=false
      if (destination!=='haven' && !state.gamepad) movement.lock()
    }
    function exitNight() {
      night?.dispose()
      night=null
      state.nightInput=state.receiveNight=state.nightBoxes=null
      state.shift=null
      Object.assign(state.self,{crouch:false,webbed:false,down:false,noise:0})
    }
    function exitKart() {
      kart?.dispose()
      kart=null
      state.race=state.kartInput=state.kartPacket=state.racePacket=null
    }
    function exitHaven() {
      haven?.dispose()
      haven=null
      state.havenPacket=state.havenPad=state.havenSession=null
    }
    state.setWorld = destination => {
      if (destination===state.world || !state.inRoom) return
      combat.cancel()
      const battle=state.battle
      battle.local=battle.remote=battle.clash=battle.peer=null
      battle.balls.length=0
      battle.hurt=battle.landed=Infinity
      state.clash=null
      state.dead=state.targetLock=state.frozen=state.picker=battle.dead=false
      if (state.world==='haven') exitHaven()
      state.world=destination
      state.paused=false
      if (destination==='haven' && document.pointerLockElement) document.exitPointerLock()
      sound.update(battle)
      movement.respawn()
      if (destination!=='kart') exitKart()
      if (destination==='night') {
        Object.assign(state.self,{x:state.self.slot?1.25:-.85,z:10.65,yaw:-.22,pitch:0})
      } else exitNight()
      document.dispatchEvent(new Event('combatui'))
    }
    // Keep legacy lobby packets within the original walking client's bounds.
    // The battle channel carries the actual altitude and flight speed.
    if (!state.walkSend) {
      state.walkSend = net.send
      net.send = p => state.walkSend(p.y > 4 || p.speed > 10
        ? {...p,y:Math.min(4,p.y),speed:Math.min(10,p.speed)} : p)
    }
    const boom = new THREE.Vector3(), focus = new THREE.Vector3()
    let cameraFraction = 1
    function positionCamera(view, dt) {
      view.thirdPerson = !!state.thirdPerson && state.inRoom
      if (!view.thirdPerson) return
      const p = state.self
      const locked = state.targetLock && view.other
      const rear = locked ? 4.1 : 3.6
      boom.set(locked ? 1.45 : .92, locked ? 1.1 : .83, rear).applyQuaternion(camera.quaternion)
      let limit = 1
      // Retract immediately for posts and walls, then ease back to the shoulder.
      for (let i=1;i<=32;i++) {
        const k=i/32, x=p.x+boom.x*k, z=p.z+boom.z*k, y=p.y+1.55+boom.y*k
        if (world.obstacles.some(b=>y < (b.r>=.8?8.8:b.r===.45?6.1:3) &&
            Math.hypot(b.x-x,b.z-z)<b.r+.15)) {limit=(i-1)/32; break}
      }
      cameraFraction = Math.min(limit, cameraFraction+dt*3)
      if (cameraFraction < .17) { view.thirdPerson = false; return }
      camera.position.set(p.x,p.y+1.55,p.z).addScaledVector(boom,cameraFraction)
      camera.position.y = Math.max(.32,camera.position.y)
      // Aim the camera along the actual shot. The gold marker tracks the rival
      // independently, so the player can see how far to steer the beam.
      const range = locked ? Math.max(1,Math.hypot(locked.x-p.x,locked.y-p.y,locked.z-p.z)) : 12
      focus.set(0,0,-range).applyQuaternion(camera.quaternion)
      focus.x+=p.x; focus.y+=p.y+1.55; focus.z+=p.z
      camera.lookAt(focus)
    }
    function frame(dt, t) {
      sfx.update()
      if (state.world==='haven' && !state.inRoom) {
        exitHaven()
        state.world='arena'
      }
      if (state.world==='haven') {
        haven ??= modules['haven/world.js'].createHaven(ctx)
        controls.update(dt)
        combat.update(dt)
        share.sync(net)
        haven.frame(dt,t)
        return
      }
      if (!state.inRoom && state.world==='kart') {
        exitKart()
        state.world='arena'
      }
      if (state.world==='kart') {
        kart ??= modules['kart.js'].createRace(ctx)
        controls.update(dt)
        combat.update(dt)
        share.sync(net)
        kart.frame(dt,t)
        return
      }
      if (!state.inRoom && state.world==='night') {
        exitNight()
        state.world='arena'
        state.frozen=false
      }
      if (state.world==='night') {
        night ??= modules['night.js'].createNight(ctx,movement,camera)
        controls.update(dt)
        movement.update(dt,t,true)
        const view=combat.update(dt)
        share.sync(net)
        night.frame(dt,t,view.other)
        return
      }
      const aspect = innerWidth / innerHeight
      if (camera.aspect !== aspect) {
        camera.aspect = aspect
        camera.updateProjectionMatrix()
      }
      world.update(dt, t)
      controls.update(dt)
      movement.update(dt, t, state.inRoom)
      if (!state.inRoom) world.menuCamera(camera, t, aspect)
      const view = combat.update(dt)
      if (state.targetLock && (!state.inRoom || !view.other || state.dead)) {
        state.targetLock = false
        document.dispatchEvent(new Event('combatui'))
      }
      positionCamera(view,dt)
      const marker = document.getElementById('lock-target')
      if (marker) {
        marker.hidden = !state.targetLock || state.clash || state.picker || state.paused ||
          !(state.locked || state.gamepad)
        if (!marker.hidden) {
          camera.updateMatrixWorld()
          const p = new THREE.Vector3(view.other.x,view.other.y+1.28,view.other.z).project(camera)
          marker.hidden = p.z > 1 || p.z < -1
          marker.style.left = (1+p.x)*innerWidth/2 + 'px'
          marker.style.top = (1-p.y)*innerHeight/2 + 'px'
        }
      }
      share.sync(net)
      screens.update(dt,t,share.screens)
      players.update(dt, t, state.self, view.other, !state.inRoom, view)
      energy.update(dt,t,view)
      sound.update(view,dt)
      renderer.render(scene, camera)
    }
    return { frame, lock: movement.lock, dispose }
  } catch (error) {
    dispose()
    throw error
  }
}
