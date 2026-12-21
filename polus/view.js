const colors = ['#ff621f', '#2863ff', '#17b796', '#ac72ff', '#e63260', '#ffb818'],
  skins = ['#ffd4ad', '#e6a87b', '#ad6641', '#673829'],
  hairs = ['#382522', '#171823', '#c27237', '#f5cf80', '#6846ac']
const Studio = (() => {
  const T = THREE,
    { paint, box, group, cy, hoop, rod } = Rover
  const dark = paint('#222638'),
    metal = paint('#8692a8', 0.66, 0.27),
    white = paint('#e8edfa'),
    black = paint('#101322')
  let r,
    scene,
    cam,
    active,
    ro,
    angle = 0,
    base = 0,
    zoom = 1,
    frame,
    tilt = 0,
    focus = 2,
    failed = false
  function ball(p, m, x, y, z, a, b = a, c = a) {
    if (!Rover.geometry.has('sphere')) Rover.geometry.set('sphere', new T.SphereGeometry(1, 36, 28))
    let o = new T.Mesh(Rover.geometry.get('sphere'), m)
    o.position.set(x, y, z)
    o.scale.set(a, b, c)
    p.add(o)
    return o
  }
  const visor = new T.MeshStandardMaterial({
    color: 0x87d2ff,
    roughness: 0.1,
    metalness: 0.45,
    transparent: true,
    opacity: 0.115,
    depthWrite: false,
  })
  function pilot(a, done) {
    const p = new T.Group(),
      skin = paint(skins[a.skin], 0, 0.55),
      hair = paint(hairs[a.tint], 0.02, 0.46),
      accent = paint(colors[a.color]),
      suit = [white, dark, accent][a.suit],
      trim = a.suit === 2 ? white : accent
    box(p, dark, 0, 1.52, -0.536, 1.47, 1.53, 0.653, 0.206)
    box(p, trim, 0, 1.52, -0.827, 1.06, 1.15, 0.121, 0.05)
    box(p, suit, 0, 1.574, 0, 1.494, 1.44, 1.103, 0.367)
    cy(p, dark, 0, 2.183, 0, 0.717, 0.205)
    cy(p, trim, 0, 2.264, 0, 0.741, 0.094)
    box(p, dark, 0, 1.23, 0, 1.54, 0.248, 1.13, 0.12)
    box(p, metal, 0, 1.22, 0.567, 0.446, 0.211, 0.076, 0.03)
    box(p, trim, 0, 1.758, 0.532, 0.99, 0.635, 0.163, 0.07)
    box(p, dark, 0, 1.758, 0.621, 0.833, 0.493, 0.066, 0.03)
    for (let i = 0; i < 3; i++)
      box(p, done[i] ? paint('#71fcce') : metal, -0.217 + i * 0.217, 1.72, 0.665, 0.141, 0.223, 0.038, 0.016)
    box(p, white, 0, 1.925, 0.662, 0.61, 0.032, 0.04)
    for (let s of [-1, 1]) {
      const arm = group(p, s * 0.807, 1.961, 0)
      arm.rotation.z = s * 0.177
      box(arm, suit, 0, -0.387, 0, 0.563, 1.184, 0.738, 0.25)
      cy(arm, trim, 0, -0.19, 0, 0.334, 0.193)
      cy(arm, dark, 0, -0.865, 0, 0.304, 0.193)
      cy(arm, trim, 0, -0.784, 0, 0.32, 0.103)
      ball(arm, suit, 0, -1.08, 0.04, 0.297, 0.32, 0.33)
      ball(arm, suit, -0.152 * s, -1.026, 0.25, 0.145, 0.214, 0.161)
      box(p, suit, s * 0.373, 0.677, 0, 0.666, 1.082, 0.83, 0.211)
      box(p, trim, s * 0.373, 0.68, 0.359, 0.474, 0.35, 0.214, 0.086)
      box(p, dark, s * 0.373, 0.246, 0.071, 0.708, 0.413, 1.06, 0.143)
      box(p, metal, s * 0.373, 0.084, 0.067, 0.715, 0.127, 1.07, 0.047)
      if (done[0]) {
        box(arm, metal, 0, -0.603, 0.316, 0.469, 0.336, 0.135, 0.057)
        cy(arm, accent, 0, -0.603, 0.403, 0.123, 0.05, 'z')
      }
    }
    const head = group(p, 0, 3.128, 0)
    ball(head, visor, 0, 0.019, 0.387, 1.154, 1.126, 1.105)
    ball(head, suit, 0, 0, -0.127, 1.194, 1.173, 1.085)
    ball(head, dark, 0, 0, 0.267, 1.095, 1.063, 0.859)
    ball(head, skin, 0, -0.066, 0.518, 0.941, 0.873, 0.738)
    hoop(head, trim, 0, 0.03, 0.51, 1.04, 0.052)
    for (let s of [-1, 1]) {
      cy(head, dark, 1.12 * s, 0.026, 0, 0.414, 0.212, 'x')
      cy(head, trim, 1.245 * s, 0.026, 0, 0.323, 0.131, 'x')
      cy(head, metal, 1.322 * s, 0.026, 0, 0.187, 0.045, 'x')
      ball(head, black, s * 0.36, -0.105, 1.184, 0.081, 0.123, 0.058)
      ball(head, white, s * 0.36 - 0.019, -0.057, 1.233, 0.023)
      ball(head, hair, s * 0.364, 0.137, 1.172, 0.131, 0.039, 0.035).rotation.z = s * -0.1
      ball(head, paint('#db8568'), s * 0.554, -0.288, 1.085, 0.123, 0.064, 0.026).rotation.y = 0.44 * s
    }
    for (let i = -5; i <= 5; i++) ball(head, dark, 0.032 * i, -0.437 + 0.0032 * i * i, 1.184, 0.024)
    if (a.hair !== 3) {
      ball(head, hair, 0, 0.574, 0.678, 0.918, 0.423, 0.49)
      for (let s of [-1, 1]) ball(head, hair, s * 0.788, 0.192, 0.785, 0.174, 0.445, 0.228)
      if (a.hair === 0)
        for (let i = -3; i <= 3; i++)
          ball(
            head,
            hair,
            i * 0.215,
            0.46 + 0.015 * i * i,
            0.972 - i * i * 0.012,
            0.238,
            0.23,
            0.226,
          ).rotation.z = -0.6
      if (a.hair === 1)
        for (let i = -4; i <= 4; i++)
          ball(
            head,
            hair,
            i * 0.19,
            0.65 - 0.013 * i * i,
            0.88 - i * i * 0.007,
            0.167,
            0.326,
            0.252,
          ).rotation.z = -0.66
      if (a.hair === 2) {
        ball(head, hair, -0.295, 0.622, 0.964, 0.65, 0.271, 0.216).rotation.z = 0.4
        ball(head, hair, 0.524, 0.55, 0.879, 0.447, 0.22, 0.241).rotation.z = -0.59
      }
    }
    if (a.helmet === 1) {
      box(head, trim, 0, 0.952, 0.937, 0.569, 0.246, 0.256, 0.093)
      for (let i of [-1, 1]) cy(head, white, i * 0.123, 0.952, 1.076, 0.081, 0.053, 'z')
    }
    if (a.helmet === 2) {
      box(head, metal, 0, 1.003, 0.765, 1.365, 0.139, 0.72, 0.053)
      for (let s of [-1, 1]) rod(head, trim, [s * 1.246, 0.21, 0], [s * 1.31, 0.85, 0], 0.046)
    }
    if (done[1]) {
      cy(head, metal, -1.207, 0.56, 0, 0.035, 0.968)
      ball(head, paint('#88facf'), -1.21, 1.044, 0, 0.113)
    }
    if (done[2]) {
      for (let s of [-1, 1]) box(head, paint('#f9c355'), s * 1.204, 0.108, 0.35, 0.135, 0.282, 0.135, 0.06)
    }
    return p
  }
  function init() {
    if (failed) return false
    if (r) return true
    try {
      r = new T.WebGLRenderer({
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: true,
        powerPreference: 'low-power',
      })
      scene = new T.Scene()
      cam = new T.PerspectiveCamera(32, 1, 0.05, 100)
      const env = new T.RoomEnvironment(),
        pm = new T.PMREMGenerator(r)
      scene.environment = pm.fromScene(env, 0.04).texture
      pm.dispose()
      env.dispose()
      scene.add(new T.HemisphereLight(0xfff6ef, 0x979bbb, 0.69))
      for (const [x, y, z, col, lum] of [
        [-4, 8, 6, 0xfff3e5, 1.75],
        [5, 4, -4, 0xffcbb1, 2.1],
        [3, 4, 6, 0xaacfff, 0.56],
      ]) {
        const l = new T.DirectionalLight(col, lum)
        l.position.set(x, y, z)
        scene.add(l)
      }
      return true
    } catch (e) {
      failed = true
      return false
    }
  }
  function clear() {
    if (ro) ro.disconnect()
    if (scene && active) {
      scene.remove(active)
      active.traverse((o) => {
        if (o.material?.userData.decal) {
          o.material.map.dispose()
          o.material.dispose()
        }
      })
    }
    active = null
  }
  function shot(w, h, yaw, pitch, d, y) {
    r.setSize(w, h, false)
    cam.aspect = w / h
    cam.position.set(
      Math.sin(yaw) * d * Math.cos(pitch),
      y + d * Math.sin(pitch),
      Math.cos(yaw) * d * Math.cos(pitch),
    )
    cam.lookAt(0, y, 0)
    cam.updateProjectionMatrix()
    r.render(scene, cam)
  }
  function draw() {
    if (!active || !frame?.clientWidth || !frame.clientHeight) return
    const w = frame.clientWidth,
      h = frame.clientHeight,
      k = Math.min(1.6, devicePixelRatio, 1050 / w)
    shot(
      Math.round(w * k),
      Math.round(h * k),
      angle,
      tilt,
      (base * Math.max(1, ((focus === 2.15 ? 0.65 : 1.18) * h) / w)) / zoom,
      focus,
    )
  }
  function show(el, object, person = false, keep = false) {
    clear()
    frame = el
    if (!init()) {
      el.innerHTML = person
        ? portrait(S.avatar)
        : '<div class="landscape flat" aria-label="Марсоход Р-07"></div>'
      el.nextElementSibling.innerHTML = 'Упрощённый вид · 3D недоступно в этом браузере'
      return
    }
    active = object
    scene.add(object)
    if (!keep) {
      angle = person ? 0.23 : 0.728
      zoom = 1
    }
    base = person ? 8.88 : 11.42
    tilt = person ? 0.061 : 0.291
    focus = person ? 2.15 : 2.01
    frame.replaceChildren(r.domElement)
    ro = new ResizeObserver(draw)
    ro.observe(frame)
    let old = null
    el.onpointerdown = (e) => {
      old = e.clientX
      el.setPointerCapture(e.pointerId)
    }
    el.onpointermove = (e) => {
      if (old !== null) {
        angle -= (e.clientX - old) * 0.014
        old = e.clientX
        draw()
      }
    }
    el.onlostpointercapture = () => (old = null)
    el.onkeydown = (e) => {
      if (['ArrowRight', 'ArrowLeft'].includes(e.key)) {
        e.preventDefault()
        spin(e.key === 'ArrowRight' ? 1 : -1)
      }
    }
    draw()
  }
  function spin(n) {
    angle += n * 0.46
    draw()
  }
  function capture(object, type) {
    if (!init()) return ''
    const old = active
    if (old) scene.remove(old)
    scene.add(object)
    if (type === 'face') shot(144, 144, 0, 0, 5.07, 3.09)
    else if (type === 'rear') shot(448, 405, Math.PI, 0.34, 11.42, 1.93)
    else shot(192, 192, 0.4, 0.71, 11.92, 1.58)
    let url = r.domElement.toDataURL('image/webp', 0.87)
    scene.remove(object)
    if (old) scene.add(old)
    draw()
    return url
  }
  return { pilot, clear, show, spin, capture, draw }
})()
function portrait(a) {
  return (
    '<div class="flatperson" style="--s:' +
    skins[a.skin] +
    ';--h:' +
    hairs[a.tint] +
    ';--u:' +
    colors[a.color] +
    '"><div style="clip-path:inset(0 0 ' +
    [67, 72, 77, 100][a.hair] +
    '% 0)"></div></div>'
  )
}
