// The stream belongs to the sharing session. This view only owns its video
// element and GPU resources, so replacing the scene never ends the capture.
export function createHolograms(T, scene) {
  const active = new Map()

  function spawn({ stream, pose, slot }) {
    const root = new T.Group()
    scene.add(root)
    const s = Math.sin(pose.yaw), c = Math.cos(pose.yaw)
    // Slightly stagger the projectors when players share from opposite spawns.
    const distance = slot ? 2.72 : 2.60
    root.position.set(pose.x - s*distance + c*.16, pose.y + 2, pose.z - c*distance - s*.16)
    root.rotation.y = pose.yaw

    const video = document.createElement('video')
    video.muted = video.playsInline = video.autoplay = true
    video.srcObject = stream
    video.play().catch(() => {})
    const texture = new T.VideoTexture(video)
    texture.colorSpace = T.SRGBColorSpace
    const plane = new T.PlaneGeometry()
    const box = new T.BoxGeometry()
    const resources = new Set([texture, plane, box])
    function material(options) {
      const m = new T.MeshBasicMaterial({toneMapped:false, fog:false, ...options})
      resources.add(m)
      return m
    }
    function mesh(geometry, mat, x, y, z, w=1, h=1, d=1) {
      const m = new T.Mesh(geometry, mat)
      m.position.set(x,y,z)
      m.scale.set(w,h,d)
      root.add(m)
      return m
    }
    const cyan = slot ? 0x70c4ff : 0x48ffe3
    const glass = material({color:0x061b36,side:T.DoubleSide})
    const live = material({map:texture})
    const light = material({color:cyan})
    const bright = material({color:0xe5ffff})
    const aura = material({color:cyan,transparent:true,opacity:.22,depthWrite:false})
    const screen = mesh(plane,glass,0,0,0,3.45,1.97)
    // Rotating the reverse face keeps text legible from either side.
    const faces = [mesh(plane,live,0,0,.006),mesh(plane,live,0,0,-.006)]
    faces[1].rotation.y = Math.PI
    let ratio = 0
    const corners = []
    for (const i of [-1,1]) {
      mesh(box,light,0,i*1,0,3.48,.018,.032)
      mesh(box,aura,0,i*1,0,3.5,.075,.05)
      mesh(box,light,i*1.74,0,0,.018,2,.032)
      mesh(box,aura,i*1.74,0,0,.075,2,.05)
      for (const j of [-1,1]) {
        const corner = new T.Group()
        root.add(corner)
        corner.position.set(i*1.8,j*1.06,0)
        corner.add(mesh(box,bright,-i*.12,0,0,.27,.026,.035))
        corner.add(mesh(box,bright,0,-j*.07,0,.026,.16,.035))
        corners.push(corner)
      }
    }
    const column = new T.CylinderGeometry(.55,.07,.76,32,1,true)
    const halo = new T.TorusGeometry(.33,.015,6,48)
    resources.add(column)
    resources.add(halo)
    const glow = material({color:cyan,transparent:true,opacity:.17,depthWrite:false,side:T.DoubleSide})
    mesh(column,glow,0,-1.4,0,2.5,1,.28)
    const ring = mesh(halo,light,0,-1.79,0)
    ring.rotation.x = Math.PI/2
    mesh(halo,bright,0,-1.76,0,.62,.62,1).rotation.x = Math.PI/2
    mesh(box,bright,0,-1.76,0,.13,.018,.13)

    function update(t) {
      const ready = video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0
      const aspect = ready ? video.videoWidth/video.videoHeight : 0
      if (ratio !== aspect) {
        ratio = aspect
        for (const face of faces) face.scale.set(Math.min(3.4,1.9125*ratio), Math.min(1.9125,3.4/ratio),1)
      }
      for (const face of faces) face.visible = ready
      const pulse = Math.sin(t*3)
      aura.opacity = .22 + .06*pulse
      glow.opacity = .14 + .035*pulse
      ring.scale.setScalar(1+.065*pulse)
      for (const corner of corners) corner.position.y = Math.sign(corner.position.y)*(1.06+.014*pulse)
    }
    function dispose() {
      root.removeFromParent()
      video.pause()
      video.srcObject = null
      for (const r of resources) r.dispose()
    }
    return {stream,update,dispose}
  }

  function update(dt,t,screens) {
    for (const [slot, item] of active) {
      if (!screens.some(screen => screen.slot === slot && screen.stream === item.stream && screen.pose)) {
        item.dispose()
        active.delete(slot)
      }
    }
    for (const screen of screens) {
      if (!screen.stream || !screen.pose) continue
      if (!active.has(screen.slot)) active.set(screen.slot,spawn(screen))
      active.get(screen.slot).update(t)
    }
  }

  function dispose() {
    for (const item of active.values()) item.dispose()
    active.clear()
  }
  return {update,dispose}
}
