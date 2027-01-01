export function createRuntime(ctx) {
  const { THREE, renderer, state, modules, canvas, net, onLockChange } = ctx
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.025, 400)
  scene.add(camera)
  let movement
  function dispose() {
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
      canvas, camera, obstacles: world.obstacles, self: state.self, settings: state.settings, onLockChange
    })
    function frame(dt, t) {
      const aspect = innerWidth / innerHeight
      if (camera.aspect !== aspect) {
        camera.aspect = aspect
        camera.updateProjectionMatrix()
      }
      world.update(dt, t)
      movement.update(dt, t, state.inRoom)
      if (!state.inRoom) world.menuCamera(camera, t, aspect)
      players.update(dt, t, state.self, net.other, !state.inRoom)
      renderer.render(scene, camera)
    }
    return { frame, lock: movement.lock, dispose }
  } catch (error) {
    dispose()
    throw error
  }
}
