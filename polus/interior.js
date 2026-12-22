// Coordinates are tenths of a metre, measured from the centre of a 6 x 5 m module.
const Interior = (() => {
  const themes = [
    {
      name: 'Закат',
      wood: '#b67043',
      wall: '#f1d5bc',
      left: '#485151',
      rug: '#254552',
      sofa: '#c9542d',
      trim: '#ee9b64',
      gold: '#fdb661',
      floor: ['#d8a575', '#d09463', '#d5a37c', '#cc926a'],
      sky: '#38418c',
      sky2: '#ffb981',
    },
    {
      name: 'Север',
      wood: '#d2ae7c',
      wall: '#c7e1da',
      left: '#375466',
      rug: '#d9b985',
      sofa: '#137076',
      trim: '#3da699',
      gold: '#e2b35e',
      floor: ['#e2c89f', '#f3dbb8', '#edcfb1', '#dfc29d'],
      sky: '#173b84',
      sky2: '#8ee9f1',
    },
    {
      name: 'Ночь',
      wood: '#905f56',
      wall: '#4b426b',
      left: '#312847',
      rug: '#713665',
      sofa: '#6754bf',
      trim: '#a595de',
      gold: '#ef87ab',
      floor: ['#705359', '#825857', '#795452', '#865d56'],
      sky: '#130e46',
      sky2: '#ce5ca5',
    },
  ]
  const T = THREE,
    types = ['Диван', 'Телевизор', 'Стол'],
    prices = [
      [38, 48],
      [27, 39],
      [15, 24],
    ],
    dim = [
      [24, 11],
      [20, 6],
      [14, 8],
    ]
  const copy = (room) => room.map(({ id, x, z, r, v }) => ({ id, x, z, r, v }))
  const cost = (room) => room.reduce((v, p) => v + prices[p.id][p.v], 0)
  const size = (p) => (p.r % 2 ? [dim[p.id][1], dim[p.id][0]] : dim[p.id])
  function fits(p, room) {
    const [a, b] = size(p)
    return (
      Math.abs(p.x) + a / 2 <= 30 &&
      Math.abs(p.z) + b / 2 <= 25 &&
      !(p.x - a / 2 < -21 && p.z - b / 2 < -16) &&
      room.every((q) => {
        if (q.id === p.id) return true
        const [c, d] = size(q)
        return Math.abs(q.x - p.x) >= (a + c) / 2 || Math.abs(q.z - p.z) >= (b + d) / 2
      })
    )
  }
  function valid(room) {
    return (
      Array.isArray(room) &&
      room.length <= 3 &&
      room.every(
        (p) =>
          p &&
          ['id', 'x', 'z', 'r', 'v'].every((k) => Number.isInteger(p[k])) &&
          p.id >= 0 &&
          p.id < 3 &&
          p.r >= 0 &&
          p.r <= 3 &&
          (p.v === 0 || p.v === 1),
      ) &&
      new Set(room.map((p) => p.id)).size === room.length &&
      room.every((p) => fits(p, room))
    )
  }
  const ready = (room) => valid(room) && room.length === 3 && cost(room) <= 100
  const plans = [
    [
      [0, 7, 14, 2],
      [1, 7, -19, 0],
      [2, 7, 0, 0],
    ],
    [
      [0, -20, 0, 1],
      [1, 23, -2, 3],
      [2, -3, -2, 1],
    ],
    [
      [0, 0, -16, 0],
      [1, 0, 20, 2],
      [2, -17, 1, 0],
    ],
  ]
  const plan = (i) => plans[i].map(([id, x, z, r]) => ({ id, x, z, r, v: 0 }))
  function build(canvas, preview = false, world = null, theme = S.six?.theme || 0) {
    const style = themes[theme] || themes[0]
    let renderer, ctx
    const gl =
      canvas?.getContext('webgl2', { alpha: true, antialias: true, preserveDrawingBuffer: preview }) ||
      canvas?.getContext('webgl', { alpha: true, antialias: true, preserveDrawingBuffer: preview })
    if (gl) renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
    else if (canvas) ctx = canvas.getContext('2d')
    const scene = world ? new T.Group() : new T.Scene(),
      camera = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 80)
    const graphite = '#222c41',
      ivory = '#ebe5d7',
      orange = '#ff7143',
      wood = style.wood,
      ice = '#95f3ff'
    const items = new Map(),
      materials = new Map(),
      geo = new Map(),
      tex = []
    const ray = new T.Raycaster(),
      ground = new T.Plane(new T.Vector3(0, 1, 0), 0)
    let angle = 0.67,
      W,
      H
    function group(p, x = 0, y = 0, z = 0) {
      let q = new T.Group()
      q.position.set(x, y, z)
      p.add(q)
      return q
    }
    function mesh(p, shape, col, x, y, z) {
      if (typeof col === 'string' && !materials.has(col))
        materials.set(col, new T.MeshStandardMaterial({ color: col, roughness: 0.79 }))
      const m = new T.Mesh(shape, materials.get(col) || col)
      m.position.set(x, y, z)
      if (!m.material.transparent) {
        m.receiveShadow = true
        m.castShadow = y > 0.08
      }
      p.add(m)
      return m
    }
    function box(p, c, x, y, z, w, h, d, r = 0) {
      let key = [w, h, d, r].join()
      if (!geo.has(key)) geo.set(key, r ? new T.RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d))
      return mesh(p, geo.get(key), c, x, y, z)
    }
    function tube(p, c, x, y, z, a, b, h) {
      return mesh(p, new T.CylinderGeometry(a, b, h, 24), c, x, y, z)
    }
    function decal(p, x, y, z, w, h, paint, floor = false) {
      const el = document.createElement('canvas')
      el.width = 512
      el.height = 256
      const g = el.getContext('2d')
      paint(g)
      const map = new T.CanvasTexture(el)
      map.colorSpace = T.SRGBColorSpace
      tex.push(map)
      const m = mesh(
        p,
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
        x,
        y,
        z,
      )
      if (floor) m.rotation.x = -Math.PI / 2
      return m
    }
    function shadow(p, w, h) {
      decal(
        p,
        0,
        0.021,
        0,
        w * 1.42,
        h * 1.6,
        (g) => {
          g.shadowColor = '#100f25'
          g.shadowBlur = 32
          g.fillStyle = '#13101b90'
          g.fillRect(70, 54, 370, 148)
        },
        true,
      )
    }
    function windowView(g) {
      let sky = g.createLinearGradient(0, 0, 0, 256)
      sky.addColorStop(0, style.sky)
      sky.addColorStop(0.7, style.sky2)
      sky.addColorStop(1, '#f5673e')
      g.fillStyle = sky
      g.fillRect(0, 0, 512, 256)
      for (let i = 0; i < 62; i++) {
        g.fillStyle = '#ffe6b1'
        g.fillRect((i * 43) % 511, (i * i * 37) % 136, 2, 2)
      }
      g.fillStyle = '#fff3c1'
      g.beginPath()
      g.arc(343, 110, 43, 0, 7)
      g.fill()
      ;['#be5955', '#803548', '#431e3d'].forEach((col, j) => {
        g.fillStyle = col
        g.beginPath()
        g.moveTo(0, 256)
        for (let i = 0; i <= 520; i += 8)
          g.lineTo(
            i,
            160 + 31 * j + 27 * Math.sin(i * 0.027 + j * 8) + 8 * Math.sin(i * 0.086 + j) + 5 * Math.cos(i * 4),
          )
        g.lineTo(512, 256)
        g.fill()
      })
    }
    const back = group(scene),
      left = group(scene)
    left.rotation.y = Math.PI / 2
    box(scene, graphite, 0, -0.19, 0, 6.4, 0.34, 5.4, 0.13)
    box(scene, '#9494a1', 0, -0.067, 0, 6.24, 0.11, 5.25, 0.04)
    for (let j = 0; j < 16; j++)
      box(scene, style.floor[j % 4], 0, -0.026, (j - 7.5) * 0.312, 6, 0.049, 0.308, 0.008)
    box(scene, '#ba704a', 0, -0.184, 2.709, 4.97, 0.046, 0.015)
    box(scene, ice, 3.206, -0.18, 0, 0.01, 0.05, 3.9)
    for (const p of [back, left]) {
      const d = p === back ? 2.58 : 3.08,
        width = p === back ? 6.28 : 5.22
      box(p, p === back ? style.wall : style.left, 0, 1.35, -d, width, 2.8, 0.16, 0.045)
      box(p, graphite, 0, 2.75, -d, width + 0.07, 0.105, 0.21, 0.033)
      box(p, graphite, 0, 0.105, -d + 0.11, width, 0.21, 0.1)
      box(p, '#ffe6ac', 0, 2.59, -d + 0.106, width, 0.08, 0.066)
      for (let j = 0; j < 18; j++)
        box(
          p,
          j % 3 ? wood : style.floor[2],
          (p === back ? 1.34 : 0.88) + j * 0.088,
          1.34,
          -d + 0.109,
          0.061,
          2.5,
          0.063,
          0.009,
        )
      for (let j = 0; j < 11; j++)
        box(
          p,
          j % 3 ? wood : style.floor[1],
          -width / 2 + 0.14 + j * 0.086,
          1.34,
          -d + 0.109,
          0.06,
          2.5,
          0.063,
          0.009,
        )
      box(p, new T.MeshBasicMaterial({ color: '#ffedb5' }), 0, 2.565, -d + 0.164, width - 0.27, 0.036, 0.02)
      for (const s of [-1, 1]) box(p, graphite, s * (width / 2 - 0.08), 1.34, -d, 0.16, 2.88, 0.23, 0.04)
    }
    box(back, wood, -0.45, 0.91, -2.34, 4.29, 0.088, 0.31, 0.036)
    box(back, graphite, -0.5, 1.73, -2.43, 3.92, 1.61, 0.2, 0.093)
    decal(back, -0.5, 1.73, -2.316, 3.67, 1.38, windowView)
    for (let x of [-1.52, 0.56]) box(back, '#24334b', x, 1.73, -2.294, 0.075, 1.49, 0.06)
    box(back, graphite, 2.14, 1.69, -2.365, 1.19, 1.64, 0.12, 0.035)
    decal(back, 2.14, 1.69, -2.298, 1.09, 1.54, (g) => {
      g.fillStyle = '#f5ebd2'
      g.fillRect(0, 0, 512, 256)
      g.scale(1, 0.355)
      g.fillStyle = style.sofa
      g.beginPath()
      g.arc(258, 289, 181, 0, 7)
      g.fill()
      for (let j = 0; j < 11; j++) {
        g.fillStyle = style.left
        g.fillRect(0, 303 + j * 21, 512, 10)
      }
      if (Pixel.valid(S.art) && S.art.pixels.length) {
        g.save()
        g.translate(109, 119)
        Pixel.paint(g, S.art, 292)
        g.restore()
      }
      g.font = 'bold 60px Arial'
      g.fillStyle = style.left
      g.fillText('M A R S', 107, 652)
    })
    // Layered glass pendants and a warm pool of light in the reading corner.
    for (let i = 0; i < 3; i++) {
      const x = -2.35 + 0.35 * i,
        z = -1.77 + 0.13 * i,
        y = 1.75 + i * 0.23
      tube(back, graphite, x, (2.76 + y) / 2, z, 0.015, 0.015, 2.76 - y)
      tube(back, style.gold, x, y + 0.087, z, 0.083, 0.13, 0.135)
      mesh(
        back,
        new T.SphereGeometry(0.14, 20, 16),
        new T.MeshBasicMaterial({ color: '#fff5c0' }),
        x,
        y - 0.04,
        z,
      )
    }
    for (let y of [1.34, 2.14]) {
      box(left, graphite, -0.32, y, -2.83, 2.7, 0.09, 0.41, 0.025)
      for (let j = 0; j < 6; j++)
        box(
          left,
          [ivory, orange, graphite, '#336097', '#47a596'][j % 5],
          -1.4 + j * 0.154,
          y + 0.202,
          -2.86,
          0.139,
          0.34 - (j % 3) * 0.051,
          0.23,
          0.01,
        )
      box(left, ivory, 0.57, y + 0.2, -2.83, 0.61, 0.305, 0.32, 0.035)
      box(left, graphite, 0.57, y + 0.216, -2.66, 0.2, 0.051, 0.03)
    }
    const plant = group(scene, -2.55, 0, -2.02)
    tube(plant, ivory, 0, 0.25, 0, 0.3, 0.21, 0.5)
    for (let j = 0; j < 14; j++) {
      const pivot = group(plant, 0, 0.42, 0)
      pivot.rotation.y = j * 2.38
      const leaf = mesh(
        pivot,
        new T.SphereGeometry(1, 12, 8),
        ['#218879', '#66b65e', '#278851'][j % 3],
        0,
        0.23 + (j % 3) * 0.098,
        0.14,
      )
      leaf.scale.set(0.113, 0.44, 0.046)
      leaf.rotation.x = 0.39 + (j % 4) * 0.18
    }
    // Flat woven rug. No collision with movable pieces.
    decal(
      scene,
      0.08,
      0.014,
      0,
      4.39,
      3.59,
      (g) => {
        g.beginPath()
        g.roundRect(6, 6, 500, 244, 26)
        g.clip()
        g.fillStyle = style.rug
        g.fillRect(0, 0, 512, 256)
        for (let i = 0; i < 15; i++) {
          g.lineWidth = i === 1 ? 13 : 2.3
          g.strokeStyle = i % 4 === 0 ? style.gold : '#faecd2a8'
          g.beginPath()
          g.ellipse(63, 206, 60 + i * 20, 38 + i * 12, 0, 0, 7)
          g.stroke()
        }
        g.fillStyle = style.sofa
        g.beginPath()
        g.arc(450, 26, 73, 0, 7)
        g.fill()
        for (let i = 0; i < 512; i += 2) {
          g.fillStyle = '#ffffff11'
          g.fillRect(i, 0, 1, 256)
        }
        g.strokeStyle = '#fee9cd'
        g.lineWidth = 1.6
        g.beginPath()
        g.roundRect(17, 12, 478, 232, 20)
        g.stroke()
      },
      true,
    )
    const gold = style.gold
    for (let i = 0; i < 13; i++)
      box(scene, wood, (i % 2 ? -1 : 1) * (1.82 + (i % 3) * 0.33), -0.0005, (i - 6) * 0.312, 0.015, 0.002, 0.31)
    for (let i = 0; i < 4; i++) {
      const x = -2.945 + 0.009 * i
      box(scene, style.gold, x, 0.15, 0.35, 0.054, 0.031, 4.05)
    }
    function furnish(p, id, v) {
      const chocolate = '#553d38',
        accent = v ? '#23415d' : style.sofa
      const [width, depth] = dim[id].map((x) => x * 0.1)
      shadow(p, width, depth)
      if (id === 0) {
        for (let x of [-1, 1]) for (let z of [-0.37, 0.37]) tube(p, chocolate, x, 0.121, z, 0.074, 0.051, 0.23)
        box(p, accent, 0, 0.32, 0, 2.37, 0.31, 1.05, 0.108)
        box(p, accent, 0, 0.65, -0.382, 2.35, 0.81, 0.323, 0.132)
        for (let s of [-1, 1]) {
          box(p, accent, s * 1.065, 0.491, 0.057, 0.263, 0.69, 0.96, 0.108)
          box(p, v ? '#408493' : style.trim, s * 0.462, 0.537, 0.122, 0.921, 0.232, 0.81, 0.081)
          box(p, v ? '#307281' : style.trim, s * 0.465, 0.818, -0.18, 0.923, 0.591, 0.253, 0.098).rotation.x =
            -0.14
          const cushion = box(p, s < 0 ? gold : '#fff6d6', s * 0.672, 0.808, 0.086, 0.456, 0.427, 0.182, 0.09)
          cushion.rotation.set(-0.25, 0, 0.26 * s)
        }
      } else if (id === 1) {
        box(p, v ? wood : ivory, 0, 0.28, 0, 1.98, 0.43, 0.545, 0.041)
        box(p, graphite, 0, 0.075, 0, 1.81, 0.117, 0.42)
        for (let x of [-0.627, 0, 0.627]) {
          box(p, v ? chocolate : wood, x, 0.288, 0.284, 0.602, 0.31, 0.025, 0.014)
          box(p, graphite, x, 0.36, 0.304, 0.176, 0.025, 0.02)
        }
        for (let x of [-0.5, 0.5]) box(p, graphite, x, 0.562, 0, 0.075, 0.19, 0.236)
        let width = v ? 1.93 : 1.63
        box(p, '#101727', 0, 1.095, 0, width, 0.953, 0.091, 0.052)
        decal(p, 0, 1.095, 0.051, width - 0.085, 0.86, (g) => {
          windowView(g)
          g.fillStyle = '#0b22365c'
          g.fillRect(0, 0, 512, 256)
          g.fillStyle = '#fff'
          g.font = 'bold 53px Arial'
          if (Pixel.valid(S.art) && S.art.pixels.length) {
            g.translate(165, 37)
            Pixel.paint(g, S.art, 180)
          } else g.fillText('ПОЛЮС  07', 84, 152)
        })
        box(p, ice, 0.57, 0.646, 0.05, 0.094, 0.012, 0.012)
      } else {
        if (v) {
          tube(p, wood, 0, 0.24, 0, 0.306, 0.409, 0.45)
          for (let j = 0; j < 32; j++) {
            let a = (j * Math.PI) / 16
            tube(p, gold, Math.sin(a) * 0.37, 0.23, Math.cos(a) * 0.37, 0.017, 0.02, 0.39)
          }
        } else
          for (let s of [-1, 1])
            for (let z of [-0.29, 0.29]) box(p, graphite, s * 0.58, 0.24, z, 0.062, 0.475, 0.058, 0.018)
        box(p, v ? ivory : wood, 0, 0.486, 0, 1.38, 0.12, 0.78, 0.059)
        box(p, '#3f669e', -0.333, 0.571, 0.082, 0.414, 0.055, 0.283, 0.018).rotation.y = 0.27
        box(p, ivory, -0.32, 0.603, 0.08, 0.371, 0.02, 0.225).rotation.y = 0.27
        tube(p, '#ffd452', 0.38, 0.623, -0.125, 0.091, 0.071, 0.173)
        tube(p, chocolate, 0.38, 0.712, -0.125, 0.069, 0.068, 0.008)
      }
    }
    function model(id, v) {
      const key = id + ':' + v
      if (!items.has(key)) {
        const p = group(scene)
        p.userData.id = id
        furnish(p, id, v)
        items.set(key, p)
      }
      return items.get(key)
    }
    if (world) {
      // Install the exact same furniture and transforms outdoors.
      for (const o of S.six.room) {
        const p = model(o.id, o.v)
        p.position.set(o.x * 0.1, 0, o.z * 0.1)
        p.rotation.y = (o.r * Math.PI) / 2
      }
      scene.traverse((o) => {
        if (o.isMesh) {
          world.track(o.geometry)
          world.track(o.material)
          o.castShadow = o.receiveShadow = !o.material.transparent
        }
      })
      tex.forEach((t) => world.track(t))
      const x = 7.9,
        z = 15.8
      scene.position.set(x, Basin.ground(x, z) + 0.42, z)
      scene.rotation.y = -1.04
      world.scene.add(scene)
      world.obstacles.push({ x, z, r: 3.56 })
      world.label(scene, 0, 0.27, 2.79, 3.45, 0.49, 'ЖИЛОЙ МОДУЛЬ   /   07', '#e5c3ff', '#282046')
      world.box(scene, graphite, 0, 0.245, 2.744, 3.58, 0.58, 0.074, 0.03)
      return
    }
    const selection = group(scene)
    const hi = new T.MeshBasicMaterial({ color: '#8df3ff' })
    for (let s of [-1, 1]) {
      box(selection, hi, 0, 0.031, 0.5 * s, 1, 0.018, 0.041)
      box(selection, hi, 0.5 * s, 0.031, 0, 0.022, 0.018, 1)
    }
    scene.add(new T.HemisphereLight('#fff6ed', '#c5c4ee', 1.95))
    const sun = new T.DirectionalLight('#fff3dd', 2.12)
    sun.position.set(3, 7, 2)
    if (renderer) {
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = T.PCFSoftShadowMap
      sun.castShadow = true
      sun.shadow.mapSize.set(preview ? 512 : 1024, preview ? 512 : 1024)
      Object.assign(sun.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 0.4, far: 18 })
      sun.shadow.normalBias = 0.022
      sun.shadow.bias = -0.00034
    }
    scene.add(sun)
    const warm = new T.PointLight('#ffab68', 4, 6)
    warm.position.set(-1.84, 1.97, -1.39)
    warm.intensity = 6.6
    const side = new T.PointLight(style.sky2, 5, 5)
    side.position.set(1.3, 2.1, -1.74)
    scene.add(side)
    scene.add(warm)
    function resize() {
      W = preview ? canvas.width : canvas.clientWidth
      H = preview ? canvas.height : canvas.clientHeight
      if (!W || !H) return
      const d = preview ? 1 : Math.min(devicePixelRatio, 2)
      if (renderer) {
        renderer.setPixelRatio(d)
        renderer.setSize(W, H, false)
      } else {
        canvas.width = W * d
        canvas.height = H * d
        ctx.setTransform(d, 0, 0, d, 0, 0)
      }
    }
    const project = (x, y, z) => {
      let p = new T.Vector3(x, y, z).project(camera)
      return [((p.x + 1) * W) / 2, ((1 - p.y) * H) / 2]
    }
    function render(room, sel, dir = 0) {
      if (!W || !H) return
      angle = 0.67 + (dir * Math.PI) / 2
      camera.position.set(Math.sin(angle) * 10, 7.2, Math.cos(angle) * 10)
      camera.lookAt(0, 0, 0)
      camera.updateMatrixWorld()
      const box3 = new T.Box3()
      for (let x of [-3.27, 3.27])
        for (let z of [-2.78, 2.78])
          for (let y of [-0.44, 2.9])
            box3.expandByPoint(new T.Vector3(x, y, z).applyMatrix4(camera.matrixWorldInverse))
      const mid = box3.getCenter(new T.Vector3()),
        s = box3.getSize(new T.Vector3())
      const h = Math.max((s.x * H) / W, s.y) * (preview ? 0.463 : 0.489)
      Object.assign(camera, {
        left: mid.x - (h * W) / H,
        right: mid.x + (h * W) / H,
        top: mid.y + h,
        bottom: mid.y - h,
      })
      camera.updateProjectionMatrix()
      back.visible = Math.cos(angle) > 0
      left.visible = Math.sin(angle) > 0
      selection.visible = false
      items.forEach((p) => (p.visible = false))
      for (const o of room) {
        const p = model(o.id, o.v)
        p.visible = true
        p.position.set(o.x * 0.1, 0, o.z * 0.1)
        p.rotation.y = (o.r * Math.PI) / 2
        if (sel === o.id) {
          selection.visible = true
          selection.position.copy(p.position)
          let [a, b] = size(o)
          selection.scale.set(a * 0.1 + 0.082, 1, b * 0.1 + 0.082)
        }
      }
      if (renderer) renderer.render(scene, camera)
      else {
        // Orthographic software projection for devices without WebGL.
        scene.updateMatrixWorld()
        const faces = []
        scene.traverseVisible((m) => {
          if (!m.isMesh) return
          const geometry = m.geometry
          geometry.computeBoundingBox()
          const { min, max } = geometry.boundingBox
          const vert = Array.from({ length: 8 }, (_, j) =>
            new T.Vector3(j & 1 ? max.x : min.x, j & 2 ? max.y : min.y, j & 4 ? max.z : min.z).applyMatrix4(
              m.matrixWorld,
            ),
          )
          for (const [k, f] of [
            [1, [2, 6, 7, 3]],
            [0.78, [0, 2, 3, 1]],
            [0.78, [4, 5, 7, 6]],
            [0.64, [1, 3, 7, 5]],
            [0.64, [0, 4, 6, 2]],
          ]) {
            let dist = 0
            const pts = f.map((j) => {
              const p = vert[j]
              dist += p.distanceToSquared(camera.position)
              return project(p.x, p.y, p.z)
            })
            faces.push({ pts, dist, fill: '#' + m.material.color.clone().multiplyScalar(k).getHexString() })
          }
        })
        ctx.clearRect(0, 0, W, H)
        for (let f of faces.sort((a, b) => b.dist - a.dist)) {
          ctx.fillStyle = f.fill
          ctx.beginPath()
          for (const p of f.pts) ctx.lineTo(...p)
          ctx.fill()
        }
      }
    }
    function hit(e, room) {
      const b = canvas.getBoundingClientRect(),
        px = (e.clientX - b.left) / b.width,
        py = (e.clientY - b.top) / b.height
      ray.setFromCamera({ x: 2 * px - 1, y: 1 - 2 * py }, camera)
      const p = ray.ray.intersectPlane(ground, new T.Vector3())
      const found = ray.intersectObjects(
        [...items.values()].filter((g) => g.visible),
        true,
      )[0]
      const id = found?.object.parent.userData.id
      return { id, x: p.x * 10, z: p.z * 10 }
    }
    function dispose() {
      scene.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose()
          o.material.dispose()
        }
      })
      tex.forEach((t) => t.dispose())
      sun.shadow.dispose?.()
      renderer?.dispose()
      renderer?.forceContextLoss()
    }
    resize()
    return { render, hit, resize, dispose, project }
  }
  let cached
  function cover(c) {
    const room = S.six.room.length ? S.six.room : plan(0)
    const key = JSON.stringify([room, S.six.theme, S.art.tones]),
      g = c.getContext('2d')
    const grad = g.createLinearGradient(0, 0, 480, 236)
    grad.addColorStop(0, '#683e86')
    grad.addColorStop(1, '#24294c')
    g.fillStyle = grad
    g.fillRect(0, 0, 480, 236)
    if (cached?.key !== key) {
      const tile = document.createElement('canvas')
      tile.width = 480
      tile.height = 236
      const scene = build(tile, true)
      scene.render(room, -1)
      cached = { key, buffer: document.createElement('canvas') }
      const buf = cached.buffer
      buf.width = 480
      buf.height = 236
      buf.getContext('2d').drawImage(tile, 0, 0)
      scene.dispose()
    }
    g.drawImage(cached.buffer, 0, 0)
  }
  function start(w) {
    let room = copy(w.x.room),
      sel = room.at(-1)?.id ?? -1,
      dir = 0,
      drag,
      theme = w.x.theme || 0,

      stack = []
    const { act, tool, binds } = w
    w.frame(
      `<div class="rStage"><canvas id="living" tabindex="0" aria-label="Жилой модуль в 3D. Перетащи мебель или выбери её и нажми на пол. Стрелки для перемещения."></canvas>
    <div class="rHud"><div class="fund12"><div id="budget"></div><div class="meter12"><i></i></div></div><div class="rThemes">${themes.map((t, i) => act('theme' + i, '', '', `style="--sw:${t.trim};--wall:${t.left}" title="${t.name}" aria-label="${t.name}"`)).join('')}</div>${tool('view', 'flip', 'Повернуть комнату', 'wPuck')}</div>
    <div class="catalog">${types.map((t, i) => act('item' + i, `<svg viewBox="0 0 40 32"><path d="${['M6 14V9Q6 5 10 5H30Q34 5 34 9V14M2 25V14H9V20H31V14H38V25ZM7 25V28M33 25V28M20 5V20', 'M3 4H37V24H3ZM20 24V28M12 28H28M9 10H20', 'M4 9H36V15H4ZM8 15V28M32 15V28M4 9L9 4H31L36 9'][i]}"/></svg><span>${t}<small></small></span>`)).join('')}</div></div>`,
      tool('undo', 'undo', 'Отменить') +
        act(
          'plan',
          ic('grid') + '<span>Планы</span>',
          '',
          'aria-label="Планы расстановки" title="Планы расстановки"',
        ) +
        tool('rotate', 'flip', 'Повернуть предмет') +
        act('variant', 'Модель', '', 'aria-label="Сменить модель"') +
        tool('remove', 'trash', 'Убрать предмет'),
    )
    let canvas = $('#living'),
      scene = build(canvas)
    themes.forEach(
      (v, i) =>
        (binds['theme' + i] = () => {
          if (theme === i) return
          theme = i
          scene.dispose()
          const next = canvas.cloneNode(false)
          canvas.replaceWith(next)
          ro.unobserve(canvas)
          canvas = next
          scene = build(canvas, false, null, theme)
          wire()
          ro.observe(canvas)
          refresh('Интерьер «' + v.name + '»')
        }),
    )
    const current = () => room.find((p) => p.id === sel)
    const render = () => scene.render(room, sel, dir)
    function remember(snapshot = room) {
      stack.push(copy(snapshot))
      if (stack.length > 50) stack.shift()
    }
    function refresh(msg = '') {
      $$('.rThemes button').forEach((b, i) => b.setAttribute('aria-pressed', theme === i))
      render()
      if (!w.x.complete[5]) {
        w.x.theme = theme
        w.x.room = copy(room)
        w.save()
      }
      const left = 100 - cost(room),
        obj = current()
      $('#budget').innerHTML = `<i>◉</i>${left < 0 ? 'Сверх бюджета ' + -left : 'Осталось ' + left + ' из 100'}`
      $('#budget').classList.toggle('over', left < 0)
      $('.meter12 i').style.width = clamp(left, 0, 100) + '%'
      $('.fund12').classList.toggle('over',left<0)
      $$('.catalog button').forEach((b, i) => {
        const p = room.find((q) => q.id === i)
        b.setAttribute('aria-pressed', i === sel)
        b.classList.toggle('placed', !!p)
        b.querySelector('small').textContent = (p ? '✓ ' : '+ ') + prices[i][p?.v || 0] + ' монет'
      })
      ;['rotate', 'variant', 'remove'].forEach((s) => ($('[data-w=' + s + ']').disabled = !obj))
      $('[data-w=variant]').textContent = obj
        ? (obj.v ? 'Проще −' : 'Стиль +') + (prices[sel][1] - prices[sel][0])
        : 'Модель'
      $('[data-w=variant]').setAttribute('aria-label',obj ? 'Изменить модель · '+$('[data-w=variant]').textContent : 'Модель')
      $('[data-w=undo]').disabled = !stack.length
      w.note(
        msg ||
          (left < 0
            ? 'Выбери дорогой предмет и нажми «Проще».'
            : obj
              ? room.length===3?'Всё на месте. Можно двигать мебель или завершить.':'Тяни предмет или коснись пола.'
              : 'Добавь мебель или выбери готовый план.'),
      )
    }
    function move(p, x, z) {
      const [a, b] = size(p),
        q = {
          ...p,
          x: clamp(Math.round(x), -30 + Math.ceil(a / 2), 30 - Math.ceil(a / 2)),
          z: clamp(Math.round(z), -25 + Math.ceil(b / 2), 25 - Math.ceil(b / 2)),
        }
      if (!fits(q, room)) return false
      Object.assign(p, q)
      return true
    }
    function nearest(p) {
      if (fits(p, room)) return true
      let best,
        score = Infinity
      for (let x = -30; x <= 30; x++)
        for (let z = -25; z <= 25; z++) {
          let d = (x - p.x) ** 2 + (z - p.z) ** 2
          if (d < score && fits({ ...p, x, z }, room)) {
            best = { x, z }
            score = d
          }
        }
      if (best) Object.assign(p, best)
      return !!best
    }
    types.forEach(
      (t, i) =>
        (binds['item' + i] = () => {
          let p = room.find((q) => q.id === i)
          if (!p) {
            p = plan(0)[i]
            if (!nearest(p)) return w.note('Освободи место для предмета.')
            remember()
            room.push(p)
            w.fx('door')
          }
          sel = i
          refresh()
        }),
    )
    function blueprint(i) {
      const items=plan(i).map(p=>{
        const [w,h]=dim[p.id],fill=['#ff994f','#a1f2fe','#ffe3a2'][p.id]
        const detail=p.id===0?'<path d="M-10 3H10 M0-4V3" stroke="#aa4e25"/>' : p.id===1?'<path d="M-8 0H8" stroke="#1c5b72" stroke-width="2"/>':''
        return `<g transform="translate(${p.x} ${p.z})rotate(${p.r*90})"><rect width="${w}" height="${h}" x="${-w/2}" y="${-h/2}" rx="1.4" fill="${fill}"/>${detail}</g>`
      }).join('')
      return `<svg viewBox="-32 -27 64 54" aria-hidden="true"><rect x="-30" y="-25" width="60" height="50" rx="2" stroke="#7895b0" stroke-width="1" fill="#122536"/>${items}</svg>`
    }
    binds.plan = () => {
      w.choose('Планы комнаты','Вид сверху. В каждом плане три предмета на 80 монет.',
        ['У окна','Напротив','В центре'].map((t,i)=>[t,blueprint(i)]), i=>{
          remember()
          room = plan(i)
          sel = 0
          refresh('Перетащи предметы или измени их стиль.')
        })
    }
    binds.rotate = () => {
      const p = current()
      if (!p) return
      let q = { ...p, r: (p.r + 1) % 4 }
      if (nearest(q)) {
        remember()
        Object.assign(p, q)
        refresh()
      } else w.note('Здесь мало места для поворота.')
    }
    binds.variant = () => {
      if (!current()) return
      remember()
      current().v = 1 - current().v
      refresh()
    }
    binds.remove = () => {
      remember()
      room = room.filter((q) => q.id !== sel)
      sel = -1
      refresh()
    }
    binds.view = () => {
      dir = (dir + 1) % 4
      render()
    }
    binds.undo = () => {
      if (stack.length) {
        room = stack.pop()
        sel = room.at(-1)?.id ?? -1
        refresh()
      }
    }
    function wire() {
      w.on(canvas, 'pointerdown', (e) => {
        if (drag || e.button !== 0) return
        const p = scene.hit(e, room)
        if (p.id != null) sel = p.id
        const q = current()
        if (!q) return w.note('Сначала выбери предмет внизу.')
        e.preventDefault()
        canvas.setPointerCapture(e.pointerId)
        drag = { id: e.pointerId, dx: q.x - p.x, dz: q.z - p.z, before: copy(room), empty: p.id == null }
        refresh()
      })
      function point(e) {
        if (!drag || drag.id !== e.pointerId || !current()) return
        const p = scene.hit(e, room)
        const result = move(current(), p.x + (drag.empty ? 0 : drag.dx), p.z + (drag.empty ? 0 : drag.dz))
        w.note(result ? '' : 'Здесь стоит другой предмет.')
        render()
      }
      w.on(canvas, 'pointermove', point)
      function release(e) {
        if (!drag || drag.id !== e.pointerId) return
        if (e.type === 'pointerup') point(e)
        if (JSON.stringify(room) !== JSON.stringify(drag.before)) remember(drag.before)
        drag = null
        refresh()
      }
      w.on(canvas, 'pointerup', release)
      w.on(canvas, 'pointercancel', release)
    }
    wire()
    w.keys((e) => {
      if (e.code === 'KeyR') return binds.rotate()
      let v = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key],
        p = current()
      if (!v || !p) return
      e.preventDefault()
      let [a, b] = v
      for (let i = 0; i < dir; i++) [a, b] = [b, -a]
      const before = copy(room)
      if (move(p, p.x + a, p.z + b)) {
        remember(before)
        refresh()
      }
    })
    w.run('Готово', () => {
      if (room.length !== 3)
        return w.note('Добавь ещё — ' + types.filter((_, j) => !room.some((p) => p.id === j)).join(', ') + '.')
      if (!ready(room)) return w.note('Сэкономь ' + (cost(room) - 100) + ' монет. Замени дорогую модель.')
      w.x.theme = theme
      w.x.room = copy(room)
      sel = -1
      render()
      w.success('Комната готова! Потрачено ' + cost(room) + ' из 100 монет.')
    })
    w.hint(
      'Нажми на диван, телевизор и стол. Выбери предмет и коснись места на полу или перетащи. Круглая стрелка у бюджета вращает камеру, внизу — мебель. «Планы» открывают три готовые расстановки. Изменения можно отменить. Проверь, видно ли экран с дивана.',
    )
    const ro = new ResizeObserver(() => {
      scene.resize()
      render()
    })
    ro.observe(canvas)
    w.end(() => {
      ro.disconnect()
      scene.dispose()
    })
    refresh()
  }
  return { start, cover, valid, copy, cost, ready, install: (w) => build(null, false, w) }
})()
