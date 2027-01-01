export function createRuntime(ctx) {
  const { THREE, renderer, state, modules, canvas, net, onLockChange } = ctx
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.025, 400)
  scene.add(camera)
  let movement, controls, sound, screens
  function dispose() {
    controls?.dispose()
    screens?.dispose()
    sound?.dispose()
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
    const energy = modules['energy.js'].createEnergy(THREE, scene, camera)
    const share = state.share ??= modules['share.js'].createShare(state, ctx.toast)
    screens = modules['hologram.js'].createHolograms(THREE, scene)
    sound = modules['sound.js'].createSound(state)
    const combat = modules['combat.js'].createCombat(ctx,movement,world.obstacles,energy,sound)
    controls = modules['controls.js'].createControls(ctx,movement,combat,sound)
    // Keep legacy lobby packets within the original walking client's bounds.
    // The battle channel carries the actual altitude and flight speed.
    if (!state.walkSend) {
      state.walkSend = net.send
      net.send = p => state.walkSend(p.y > 4 || p.speed > 10
        ? {...p,y:Math.min(4,p.y),speed:Math.min(10,p.speed)} : p)
    }
    function frame(dt, t) {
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
      share.sync(net)
      screens.update(dt,t,share.screens)
      players.update(dt, t, state.self, view.other, !state.inRoom, view)
      energy.update(dt,t,view)
      sound.update(view)
      renderer.render(scene, camera)
    }
    return { frame, lock: movement.lock, dispose }
  } catch (error) {
    dispose()
    throw error
  }
}
