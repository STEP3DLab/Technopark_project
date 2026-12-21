// Геометрия учебного ровера. Ось +Z указывает вперёд.
const Rover = (() => {
  const T = THREE,
    pi = Math.PI,
    turn = pi * 2,
    v = (...args) => new T.Vector3(...args)
  const geometry = new Map(),
    materials = new Map()
  const cache = (key, create) => {
    if (!geometry.has(key)) geometry.set(key, create())
    return geometry.get(key)
  }
  function paint(hex, metalness = 0.14, roughness = 0.32) {
    const id = [hex, metalness, roughness].join('-')
    if (!materials.has(id))
      materials.set(id, new T.MeshStandardMaterial({ color: hex, metalness, roughness }))
    return materials.get(id)
  }
  const white = paint('#f4f6fb'),
    dark = paint('#212735', 0.55, 0.32),
    tire = paint('#171b24', 0.04, 0.69),
    grip = paint('#262a34', 0.07, 0.52),
    rim = paint('#515b6d', 0.78, 0.28),
    steel = paint('#c8d0db', 0.78, 0.23),
    black = paint('#090c13', 0.12, 0.3),
    glass = paint('#101932', 0.56, 0.085),
    orange = paint('#ff6015', 0.08, 0.26),
    light = paint('#8bebff', 0.2, 0.13),
    lens = paint('#060916', 0.42, 0.07)
  function add(p, o, x = 0, y = 0, z = 0) {
    o.position.set(x, y, z)
    p.add(o)
    return o
  }
  const group = (p, ...args) => add(p, new T.Group(), ...args)
  function box(p, m, x, y, z, a, b, c, r = 0) {
    const g = cache(['b', a, b, c, r].join(), () =>
      r ? new T.RoundedBoxGeometry(a, b, c, r > 0.08 ? 3 : 1, r) : new T.BoxGeometry(a, b, c),
    )
    return add(p, new T.Mesh(g, m), x, y, z)
  }
  function cy(p, m, x, y, z, r, h, axis = 'y', r2 = r) {
    const g = cache(
      ['c', r, h, r2].join(),
      () => new T.CylinderGeometry(r, r2, h, r > 0.2 ? 48 : r > 0.07 ? 28 : 12),
    )
    let o = add(p, new T.Mesh(g, m), x, y, z)
    if (axis === 'x') o.rotation.z = -pi / 2
    if (axis === 'z') o.rotation.x = pi / 2
    return o
  }
  function hoop(p, m, x, y, z, r, b, axis = 'z') {
    let g = cache(['t', r, b].join(), () => new T.TorusGeometry(r, b, 10, 48)),
      o = add(p, new T.Mesh(g, m), x, y, z)
    if (axis === 'x') o.rotation.y = pi / 2
    if (axis === 'y') o.rotation.x = pi / 2
    return o
  }
  function rod(p, m, a, b, r) {
    const dir = v(...b).sub(v(...a)),
      o = cy(
        p,
        m,
        ...v(...a)
          .addScaledVector(dir, 0.5)
          .toArray(),
        r,
        dir.length(),
      )
    o.quaternion.setFromUnitVectors(v(0, 1, 0), dir.normalize())
    return o
  }
  function wire(p, m, points, r) {
    const g = cache(
      'w' + points.join() + r,
      () => new T.TubeGeometry(new T.CatmullRomCurve3(points.map((a) => v(...a))), 24, r, 8),
    )
    return add(p, new T.Mesh(g, m))
  }
  function sticker(p, tex, x, y, z, w, h, orientation) {
    let mat = new T.MeshStandardMaterial({ map: tex, roughness: 0.48, transparent: true, alphaTest: 0.02 })
    mat.userData.decal = true
    let o = add(
      p,
      new T.Mesh(
        cache('s' + w + ',' + h, () => new T.PlaneGeometry(w, h)),
        mat,
      ),
      x,
      y,
      z,
    )
    if (orientation === 'top') o.rotation.x = -pi / 2
    else o.rotation.y = orientation || 0
    return o
  }
  function texture(draw, w = 512, h = 512) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    draw(c.getContext('2d'), w, h)
    const tx = new T.CanvasTexture(c)
    tx.colorSpace = T.SRGBColorSpace
    tx.anisotropy = 4
    return tx
  }
  const decal = texture(
    (g) => {
      g.fillStyle = '#181f2f'
      g.font = '900 198px Arial'
      g.fillText('Р–01', 16, 204)
      g.fillStyle = '#3155ee'
      for (let i = 0; i < 3; i++) {
        g.beginPath()
        let x = 533 + i * 62
        g.moveTo(x, 204)
        g.lineTo(x + 68, 61)
        g.lineTo(x + 114, 61)
        g.lineTo(x + 46, 204)
        g.fill()
      }
    },
    800,
    256,
  )
  function wheel(p, accent, x, y, z, s = 1, size = 1) {
    const w = group(p, x, y, z)
    w.scale.setScalar(size)
    if (s < 0) w.rotation.y = pi
    cy(w, tire, 0, 0, 0, 0.675, 0.625, 'x')
    for (let i = 0; i < 24; i++) {
      let a = (turn * i) / 24
      let t = group(w, 0, 0.66 * Math.cos(a), 0.66 * Math.sin(a))
      t.rotation.x = a
      for (let j of [-1, 1]) {
        box(t, grip, 0.166 * j, 0.012, 0, 0.37, 0.122, 0.111, 0.028).rotation.y = -0.38 * j
        box(t, grip, 0.308 * j, -0.046, 0.05, 0.081, 0.126, 0.14, 0.023)
      }
    }
    for (let j of [-1, 1]) {
      hoop(w, tire, j * 0.269, 0, 0, 0.537, 0.091, 'x')
      cy(w, black, j * 0.315, 0, 0, 0.505, 0.065, 'x')
      hoop(w, rim, j * 0.356, 0, 0, 0.453, 0.022, 'x')
    }
    cy(w, accent, 0.354, 0, 0, 0.419, 0.06, 'x')
    cy(w, dark, 0.39, 0, 0, 0.342, 0.022, 'x')
    for (let i = 0; i < 8; i++) {
      let a = (turn * i) / 8
      let n = group(w, 0.407, 0.232 * Math.cos(a), 0.232 * Math.sin(a))
      n.rotation.x = a
      box(n, rim, 0, 0, 0, 0.064, 0.203, 0.085, 0.018)
      cy(n, steel, -0.011, 0.142, 0, 0.018, 0.025, 'x')
    }
    cy(w, steel, 0.426, 0, 0, 0.191, 0.073, 'x')
    cy(w, dark, 0.469, 0, 0, 0.144, 0.04, 'x')
    cy(w, accent, 0.494, 0, 0, 0.107, 0.029, 'x')
    hoop(w, black, 0.403, 0, 0, 0.33, 0.014, 'x')
    return w
  }
  function robot({ color = '#244df4', size = 1, height = 0.0, drive = 1, badge = null } = {}) {
    const p = new T.Group(),
      accent = paint(color, 0.23, 0.24),
      r = 0.73 * size,
      h = r + height + 0.73
    const frame = group(p, 0, h, 0)
    box(frame, black, 0, -0.27, 0, 2.45, 0.69, 3.06, 0.17)
    box(frame, rim, 0, -0.46, 0, 2.15, 0.4, 3.23, 0.12)
    box(frame, accent, 0, -0.04, 0, 2.83, 0.51, 3.38, 0.19)
    box(frame, dark, 0, 0.125, 0, 2.92, 0.217, 3.45, 0.095)
    box(frame, white, 0, 0.423, 0, 3, 0.596, 3.51, 0.201)
    box(frame, white, 0, 0.725, 0.08, 2.48, 0.065, 2.84, 0.032)
    box(frame, dark, 0, 0.438, 1.75, 2.08, 0.396, 0.17, 0.079)
    box(frame, black, 0, 0.44, 1.823, 1.91, 0.3, 0.069, 0.033)
    for (let i = -4; i <= 4; i++) box(frame, rim, 0.091 * i, 0.442, 1.862, 0.029, 0.195, 0.029, 0.012)
    for (let s of [-1, 1]) {
      box(frame, accent, 1.23 * s, 0.423, 1.672, 0.222, 0.43, 0.163, 0.057)
      cy(frame, dark, s * 0.751, 0.446, 1.859, 0.143, 0.072, 'z')
      cy(frame, steel, s * 0.751, 0.446, 1.896, 0.108, 0.018, 'z')
      cy(frame, light, s * 0.751, 0.446, 1.907, 0.077, 0.012, 'z')
      box(frame, orange, s * 0.94, -0.132, 1.646, 0.261, 0.102, 0.125, 0.039)
      for (let z of [-1.266, 1.266]) {
        cy(frame, rim, 1.09 * s, 0.765, z, 0.048, 0.023)
        cy(frame, black, 1.09 * s, 0.78, z, 0.022, 0.011)
        cy(frame, rim, 1.497 * s, 0.46, z, 0.051, 0.024, 'x')
      }
      for (let n = 0; n < 6; n++)
        box(frame, dark, 1.493 * s, 0.437, -1.04 + n * 0.102, 0.052, 0.228, 0.055, 0.015).rotation.x = -0.23
      sticker(frame, decal, 1.507 * s, 0.441, 0.534 * s, 1.019, 0.321, (s * pi) / 2)
      if (badge) sticker(frame, badge, 1.51 * s, 0.441, -0.158 * s, 0.318, 0.318, (s * pi) / 2)
      cy(frame, dark, s * 1.24, -0.148, 0, 0.335, 0.423, 'x')
      for (let z of [-1.68, 0, 1.68]) {
        const ax = s * 1.78
        const out = wheel(p, accent, ax, r, z, s, size)
        out.userData.wheel = s
        const x = s * 1.302
        cy(p, drive === 2 ? accent : rim, s * 1.463, r, z, 0.21, 0.574, 'x')
        const z0 = z ? z * 0.54 : -0.24
        rod(p, dark, [x, h + 0.05, z0], [x, r, z], 0.134)
        rod(p, steel, [x * 1.04, h + 0.028, z0], [x * 1.04, r, z], 0.087)
        if (z) {
          rod(p, accent, [x, h - 0.043, z * 0.95], [x, h - 0.05, z * 0.535], 0.078)
          rod(p, dark, [x, h - 0.054, z * 0.95], [x, r, z], 0.087)
          rod(p, orange, [x + 0.078 * s, h - 0.021, z * 0.97], [x + 0.078 * s, r + 0.13, z], 0.046)
        }
      }
    }
    // Панель питания и передняя площадка для эмблемы
    box(frame, dark, 0, 0.782, -0.821, 2.32, 0.103, 1.098, 0.039)
    for (let i = -3; i <= 3; i++)
      for (let k of [-1, 1]) {
        box(frame, glass, i * 0.314, 0.846, -0.821 + 0.243 * k, 0.296, 0.037, 0.454, 0.013)
        for (let j of [-1, 0, 1])
          box(frame, rim, i * 0.314 + j * 0.069, 0.866, -0.821 + 0.243 * k, 0.006, 0.005, 0.434)
      }
    box(frame, dark, 0, 0.769, 1.185, 1.53, 0.04, 0.376, 0.02)
    for (let i = -7; i <= 7; i++) box(frame, rim, i * 0.095, 0.793, 1.185, 0.037, 0.013, 0.317)
    for (let s of [-1, 1]) {
      box(frame, accent, s * 1.007, 0.778, 0.536, 0.25, 0.043, 1.145, 0.021)
    }
    // Шарнирная стойка и стереокамеры
    const mast = group(frame, -0.19, 0.773, 0.383)
    cy(mast, dark, 0, 0.055, 0, 0.446, 0.127)
    cy(mast, steel, 0, 0.139, 0, 0.367, 0.092)
    cy(mast, accent, 0, 0.223, 0, 0.348, 0.123)
    box(mast, white, 0, 0.534, 0, 0.451, 0.648, 0.449, 0.079)
    box(mast, dark, 0, 0.552, 0.225, 0.293, 0.47, 0.048, 0.021)
    for (let i = 0; i < 4; i++) box(mast, rim, 0, 0.39 + 0.089 * i, 0.253, 0.228, 0.029, 0.021)
    wire(
      mast,
      orange,
      [
        [0.217, 0.939, -0.092],
        [0.399, 0.691, -0.182],
        [0.404, 0.276, -0.248],
        [0.183, 0.048, -0.305],
      ],
      0.038,
    )
    cy(mast, dark, 0, 0.914, 0, 0.23, 0.746, 'x')
    for (let s of [-1, 1]) {
      cy(mast, accent, s * 0.386, 0.914, 0, 0.16, 0.06, 'x')
      cy(mast, steel, s * 0.422, 0.914, 0, 0.085, 0.017, 'x')
    }
    const head = group(mast, 0, 1.421, 0)
    head.rotation.y = 0.254
    box(head, white, 0, 0, 0, 2.06, 0.949, 0.972, 0.197)
    box(head, accent, 0, 0.006, -0.315, 2.086, 0.93, 0.365, 0.149)
    box(head, dark, 0, 0, 0.399, 1.916, 0.857, 0.286, 0.141)
    box(head, black, 0, 0, 0.518, 1.813, 0.744, 0.127, 0.063)
    for (let s of [-1, 1]) {
      let x = s * 0.459
      cy(head, rim, x, 0, 0.589, 0.339, 0.12, 'z')
      cy(head, black, x, 0, 0.651, 0.315, 0.105, 'z')
      hoop(head, accent, x, 0, 0.707, 0.272, 0.029)
      cy(head, glass, x, 0, 0.715, 0.246, 0.044, 'z')
      hoop(head, rim, x, 0, 0.742, 0.212, 0.018)
      cy(head, lens, x, 0, 0.749, 0.19, 0.026, 'z')
      cy(head, glass, x, 0, 0.767, 0.143, 0.014, 'z')
      cy(head, light, x - 0.052, 0.066, 0.78, 0.041, 0.007, 'z')
      cy(head, white, x + 0.038, 0.118, 0.78, 0.016, 0.007, 'z')
      cy(head, rim, s * 1.029, 0, 0.041, 0.267, 0.057, 'x')
      cy(head, dark, s * 1.061, 0, 0.041, 0.213, 0.024, 'x')
      cy(head, accent, s * 1.082, 0, 0.041, 0.155, 0.042, 'x')
      for (let k of [-1, 1]) cy(head, steel, s * 0.81, 0.282 * k, 0.589, 0.02, 0.021, 'z')
    }
    box(head, orange, 0, 0, 0.586, 0.077, 0.19, 0.028, 0.012)
    for (let i = 0; i < 5; i++) box(head, rim, 0.533, 0.474, -0.144 + 0.076 * i, 0.419, 0.015, 0.031, 0.007)
    // Антенна
    const a = group(frame, 0.974, 0.778, -1.259)
    cy(a, dark, 0, 0.082, 0, 0.139, 0.15)
    cy(a, steel, 0, 0.196, 0, 0.084, 0.138)
    cy(a, rim, 0, 0.895, 0, 0.031, 1.421)
    cy(a, orange, 0, 1.616, 0, 0.06, 0.157)
    cy(a, dark, 0, 1.711, 0, 0.05, 0.041)
    if (badge) {
      cy(a, dark, 0, 1.81, 0, 0.027, 0.585)
      let flag = group(a, 0.606, 1.576, 0)
      flag.rotation.y = 0.21
      box(flag, white, 0, 0, 0, 1.135, 1.135, 0.047, 0.021)
      sticker(flag, badge, 0, 0, 0.027, 1.09, 1.09)
      sticker(flag, badge, 0, 0, -0.027, 1.09, 1.09, pi)
      sticker(frame, badge, 0, 0.765, 0.805, 0.46, 0.46, 'top')
    }
    return p
  }
  return { robot, wheel, paint, texture, box, group, cy, hoop, rod, sticker, geometry, materials }
})()
