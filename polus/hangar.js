// Shared three-dimensional workshop. Geometry stays resident between tasks.
const Hangar = (() => {
  const T = THREE,
    pi = Math.PI,
    tau = 2 * pi,
    { cos, sin } = Math
  const white = '#dee2e7',
    steel = '#70859c',
    dark = '#202e3d',
    rubber = '#101822',
    orange = '#ff6826',
    mint = '#5dffd2',
    ice = '#56dfff'
  const signal = [orange, ice, '#d297ff']
  const v = (...a) => new T.Vector3(...a),
    lerp = (a, b, f) => a + (b - a) * f
  function build(ren, tex, small) {
    const w = Basin.build(ren, tex, small, true)
    tex.forEach(w.track)
    const {
      scene,
      cam,
      paint,
      mesh,
      track,
      box,
      ball,
      cyl,
      group,
      rod,
      label,
      shade,
      gleam,
      batch,
      texture,
      plate,
    } = w
    const glow = (c) => paint(c, true)
    const cyan = glow('#86eeff'),
      amber = glow('#ffa064'),
      on = glow('#effdff')
    const floor = group(scene),
      room = group(scene)
    scene.fog = new T.FogExp2(0x24364a, 0.015)
    w.sun.position.set(4, 8, -6)
    w.sun.intensity = 2.16
    Object.assign(w.sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.1, far: 32 })
    w.sun.shadow.camera.updateProjectionMatrix()
    w.sun.shadow.normalBias = 0.014
    w.sun.shadow.mapSize.setScalar(small ? 512 : 1024)
    ren.shadowMap.enabled = !small
    const front = new T.DirectionalLight('#eef7ff', 1.9)
    front.position.set(-4, 7, 6)
    scene.add(front)
    const rim = new T.DirectionalLight('#4dbaff', 1.32)
    rim.position.set(-3, 2, -4)
    scene.add(rim)
    const accent = new T.PointLight('#48b7ff', 11, 7)
    accent.position.set(-2, 3.4, -2.6)
    scene.add(accent)
    // An observation gallery, with ribs, recessed luminaires and a service deck.
    box(floor, dark, 0, -1.02, 0, 49, 0.4, 44)
    for (let i = -9; i <= 9; i++) {
      box(floor, '#425369', i * 2, -0.8, 0, 0.025, 0.044, 33)
      box(floor, '#405366', 0, -0.8, i * 2, 35, 0.044, 0.022)
    }
    for (let side of [-1, 1]) {
      for (let j = -3; j <= 3; j++) {
        const x = side * (5.3 + Math.abs(j) * 0.65),
          z = j * 2.34
        box(room, dark, x, -0.42, z, 1.35, 0.73, 2.31)
        box(room, j % 2 ? steel : '#414f63', x, -0.08, z, 1.1, 0.22, 2.04, 0.1)
        box(room, j % 2 ? cyan : amber, x, 0.045, z, 0.053, 0.022, 1.71)
        box(room, steel, side * 9.2, 2.1, z, 0.2, 6.2, 0.19)
      }
      for (let j = 0; j < 4; j++) {
        let x = (5.2 + j * 1.13) * side
        box(room, steel, x, 0.04, -7.6, 0.73, 1.7, 0.72, 0.082)
        cyl(room, j % 2 ? dark : steel, x, 1.31, -7.6, 0.38, 1.8)
        cyl(room, orange, x, 1.8, -7.6, 0.39, 0.28)
        cyl(room, dark, x, 2.19, -7.6, 0.4, 0.21)
      }
      for (let j = -1; j < 1; j++) {
        let z = -3.6 + j * 4.2
        rod(room, steel, [side * 8.9, -0.9, z], [side * 8.6, 4, z], 0.143)
        rod(room, dark, [side * 8.6, 4, z], [side * 5.8, 6.7, z], 0.369)
        rod(room, cyan, [side * 8.25, 4, z], [side * 5.52, 6.6, z], 0.052)
        box(room, dark, 0, 6.8, z, 15, 0.33, 0.36)
        box(room, on, 0, 6.59, z, 9, 0.096, 0.15)
        gleam(room, side * 4, 6.39, z, ice, 2.25)
      }
    }
    for (let y of [-0.31, 0.17, 4.8, 5.46]) box(room, dark, 0, y, -10.45, 26, 0.335, 0.8)
    for (let j = -3; j <= 3; j++) {
      const x = j * 3.91
      box(room, steel, x, 0.39, -9.95, 3.85, 0.137, 0.24)
      box(room, j % 2 ? cyan : amber, x, 0.46, -9.903, 2.73, 0.066, 0.213)
      if (j) {
        const q = x - Math.sign(x) * 1.27
        box(room, dark, q, 2.38, -10.16, 0.331, 5.47, 0.541).rotation.z = -Math.sign(x) * 0.21
        box(room, steel, q, 2.38, -9.87, 0.121, 5.47, 0.13).rotation.z = -Math.sign(x) * 0.21
      }
    }
    for (let i = -2; i <= 2; i++) {
      const p = group(room, i * 3.14, -0.21, -8.68)
      box(p, dark, 0, 0, 0, 3.09, 1.12, 0.81, 0.13)
      box(p, '#415363', 0, 0.17, 0.47, 2.83, 0.42, 0.11)
      for (let j = 0; j < 15; j++) box(p, rubber, -1.25 + j * 0.178, 0.17, 0.53, 0.084, 0.313, 0.03)
      batch(p)
    }
    batch(floor)
    batch(room)
    room.traverse((o) => {
      o.castShadow = false
    })
    const ring = group(scene)
    for (let [r, y, h, m] of [
      [4.16, -0.62, 0.52, rubber],
      [4.08, -0.33, 0.184, steel],
      [4.01, -0.221, 0.05, cyan],
      [4.05, -0.148, 0.138, dark],
      [3.93, -0.055, 0.088, '#3c5368'],
      [3.63, -0.019, 0.037, dark],
    ]) {
      cyl(ring, m, 0, y, 0, r, h, 'y', 1, 96)
    }
    for (let j = 0; j < 96; j++) {
      const a = (tau * j) / 96
      box(
        ring,
        j % 12 === 0 ? on : j % 3 === 0 ? steel : rubber,
        sin(a) * 3.776,
        0.005,
        cos(a) * 3.776,
        0.049,
        0.031,
        j % 3 ? 0.099 : 0.205,
      ).rotation.y = a
    }
    for (let j = 0; j < 15; j++) {
      const y = (j - 7) * 0.433,
        l = Math.sqrt(3.43 ** 2 - y * y)
      box(ring, '#364355', 0, 0.003, y, 2 * l, 0.014, 0.012)
      box(ring, '#364355', y, 0.003, 0, 0.012, 0.014, 2 * l)
    }
    batch(ring)
    const trim = mesh(scene, new T.TorusGeometry(3.606, 0.024, 6, 112), glow(ice), 0, 0.025, 0)
    trim.rotation.x = pi / 2
    const bgEarth = group(scene)
    box(bgEarth, '#425c60', 0, 2.3, -9, 27, 6.5, 0.35)
    for (let j = -4; j <= 4; j++) {
      box(bgEarth, '#cca87c', j * 2.23, 2.09, -8.67, 2.17, 5, 0.23)
      for (let row = 0; row < 5; row++) {
        box(bgEarth, '#705042', j * 2.23, 0.88 + row * 0.83, -8.08, 2.18, 0.086, 1.16)
        for (let k = 0; k < 8; k++)
          box(
            bgEarth,
            [steel, '#008a88', white, '#ee8356', dark][Math.floor(w.rand() * 5)],
            j * 2.23 - 0.92 + k * 0.25,
            1.217 + row * 0.83,
            -8.13,
            0.23,
            0.45 + w.rand() * 0.24,
            0.58,
          )
      }
    }
    batch(bgEarth)
    bgEarth.visible = false
    const spot = group(scene)
    let relay
    const hangar = new Map()
    function layer(k, create) {
      if (!hangar.has(k)) {
        const object = group(spot)
        hangar.set(k, { object, ...create(object) })
      }
      const l = hangar.get(k)
      l.object.visible = true
      return l
    }
    function set(e, i) {
      bgEarth.visible = e
      w.sky.visible = !e
      accent.color.set(e ? '#ffbd84' : signal[i] || ice)
      trim.material = glow(e ? '#ffd997' : signal[i] || ice)
      for (const o of hangar.values()) o.object.visible = false
    }
    function hub(p) {
      const stations = []
      let rover
      const sign = [],
        blocks = []
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 2.26,
          o = group(p, x, 0, 0),
          payload = group(o)
        const mark = cyl(o, glow(signal[i]), 0, 0.154, 0, 1.017, 0.055, 'y', 1, 48)
        cyl(o, steel, 0, 0.08, 0, 1, 0.14, 'y', 1, 48)
        cyl(o, rubber, 0, 0.24, 0, 1, 0.147, 'y', 1, 48)
        label(o, 0, 0.358, 0.991, 0.84, 0.237, '0' + (i + 1), '#081427', signal[i])
        const rays = gleam(o, 0, 0.39, 0, signal[i], 2.1)
        const sel = mesh(o, new T.TorusGeometry(1.033, 0.046, 6, 54), glow(mint), 0, 0.32, 0)
        sel.rotation.x = pi / 2
        if (i === 0) {
          const t = (rover = EVA.vehicle(w))
          payload.add(t.root)
          t.root.scale.setScalar(0.386)
          t.root.rotation.y = 2.38
        } else if (i === 1) {
          for (let j = 0; j < 3; j++) {
            const f = group(payload, (j - 1) * 0.5, 0.234 + 0.39 * j - 0.15, 0.361 - 0.427 * j)
            box(f, dark, 0, 0.204, 0, 0.79, 0.504, 0.799, 0.097)
            box(f, glow(ice), 0, 0.47, 0, 0.74, 0.038, 0.741, 0.018)
            const a = group(f, 0, 0.509, 0)
            a.rotation.y = j === 1 ? -pi / 2 : pi
            box(a, rubber, 0, 0, -0.075, 0.09, 0.059, 0.414)
            for (let s of [-1, 1])
              box(a, rubber, s * 0.091, 0.007, 0.114, 0.082, 0.066, 0.303).rotation.y = -s * 0.704
            batch(f)
            batch(a)
            blocks.push(a)
          }
        } else {
          box(payload, steel, 0, 0.33, 0, 0.21, 0.65, 0.17)
          box(payload, dark, 0, 0.953, 0, 1.34, 1.33, 0.212, 0.081)
          const face = group(payload)
          for (let n = 0; n < 49; n++) {
            sign.push(
              box(
                face,
                steel,
                ((n % 7) - 3) * 0.17,
                1.451 - Math.floor(n / 7) * 0.17,
                0.135,
                0.16,
                0.16,
                0.09,
                0.018,
              ),
            )
          }
        }
        batch(payload)
        stations.push({ o, payload, sel, rays, mark })
      }
      const example = [11, 12, 17, 18, 23, 24, 25, 26, 31, 32, 37, 38]
      return {
        stations,
        update(t, selected, focus, dt, personal) {
          const art = personal && S.done[2] && !S.skipped[2] ? currentArt() : null
          sign.forEach((tile, i) => {
            const on = (art ? art.pixels : example).includes(i)
            tile.position.z = on ? 0.211 : 0.134
            tile.material = on ? glow(art ? inks[art.ink] : '#e6b6ff') : paint(art ? inks[art.bg] : '#453661')
          })
          const eng = personal && S.done[0] && !S.skipped[0] ? currentEng() : null
          const lift = eng?.h || 0,
            delta = (eng?.w || 0) * 0.09
          rover.body.position.y = delta + lift * 0.13
          for (let { hub, t } of rover.treads) {
            hub.position.y = 0.585 + delta
            t.scale.set(1, 1 + delta / 0.585, 1 + delta / 0.585)
          }
          const code = personal && S.done[1] && !S.skipped[1] ? currentCode()?.cmd : null
          blocks.forEach((a, j) => {
            a.rotation.y = pi - ((code?.[j]?.[0] ?? (j === 1 ? 1 : 0)) * pi) / 2
          })

          for (let j = 0; j < 3; j++) {
            const { o, payload, sel, rays, mark } = stations[j],
              active = selected.includes(j)
            sel.visible = active
            rays.material.opacity = active ? 0.5 : 0.21
            payload.position.y = lerp(
              payload.position.y,
              (active ? 0.726 : 0.461) + sin(t * 1.53 + j) * 0.047,
              1 - Math.exp(-dt * 8),
            )
            payload.rotation.y = sin(t * 0.566 + j) * 0.29
            o.scale.setScalar(lerp(o.scale.x, focus === j ? 1.105 : 0.938, 1 - Math.exp(-dt * 10)))
          }
        },
      }
    }
    // The moving obstacle rig has a calibrated 15 cm centre stone between the wheel paths.
    function garage(p, earth) {
      let truck,
        trays = [],
        body,
        bogies = [],
        trolley
      const gear = group(p),
        stand = group(p)
      const turn = group(gear)
      if (!earth) {
        truck = EVA.vehicle(w)
        turn.add(truck.root)
        body = truck.body
        bogies = truck.treads
      } else {
        const q = group(turn)
        body = q
        box(q, orange, 0, 0.73, 0, 2.24, 0.29, 3.73, 0.09)
        box(q, steel, 0, 0.92, 0, 2.17, 0.095, 3.64)
        for (let s of [-1, 1]) {
          rod(q, dark, [s * 0.9, 0.94, 1.52], [s * 0.9, 2.15, 1.81], 0.077)
          for (let j of [-1, 1]) {
            let hub = group(turn, 1.126 * s, 0.63, j * 1.27),
              t = group(hub)
            cyl(t, rubber, 0, 0, 0, 0.596, 0.31, 'x', 1, 42)
            cyl(t, steel, 0, 0, 0, 0.433, 0.33, 'x', 1, 42)
            cyl(t, orange, 0, 0, 0, 0.147, 0.39, 'x')
            for (let k = 0; k < 6; k++)
              cyl(t, dark, 0, 0.29 * cos((k * pi) / 3), 0.29 * sin((k * pi) / 3), 0.081, 0.349, 'x')
            batch(t)
            bogies.push({ hub, t, i: j, s })
          }
        }
        rod(q, orange, [-0.91, 2.15, 1.81], [0.91, 2.15, 1.81], 0.076)
        box(q, '#eeae68', 0, 1.403, -0.461, 1.794, 0.897, 1.85, 0.075)
        box(q, dark, 0, 1.417, -0.461, 0.28, 0.93, 1.87)
        label(q, 0.913, 1.358, -0.52, 1.27, 0.36, 'МАКЕТ  /  4', '#1d2534', '#f5ca90', pi / 2)
        batch(q)
      }
      for (let b of bogies) {
        const disc = cyl(b.hub, glow(ice), b.s * (earth ? 0.223 : 0.434), 0, 0, 0.089, 0.046, 'x')
        b.flash = disc
        const base = group(stand, b.s * 1.21, 0, b.i * 1.514)
        const light = box(base, glow(ice), 0, 0.107, 0, 0.82, 0.073, 1.012)
        box(base, steel, 0, 0.062, 0, 0.974, 0.1, 1.24, 0.041)
        for (let n = -3; n <= 3; n++) cyl(base, carbon(), 0, 0.123, n * 0.144, 0.08, 0.786, 'x')
        trays.push({ base, light })
        const strut = cyl(turn, steel, b.s * 0.9, 0.83, b.i * 1.54, 0.068, 0.67)
        b.strut = strut
      }
      shade(stand, 0, 0.048, 0, 4.68, 5.8, 0.83)
      const obstruction = group(p, 0, 0, -2.633)
      const stone = mesh(
        obstruction,
        new T.DodecahedronGeometry(1, 0),
        earth ? '#b99f77' : '#a46541',
        0,
        0.07,
        0,
      )
      stone.scale.set(0.65, 0.49, 0.66)
      const line = box(obstruction, glow(orange), 0, 0.66, 0, 1.417, 0.024, 0.035)
      for (let j of [-1, 1]) box(obstruction, amber, j * 0.717, 0.383, 0, 0.024, 0.53, 0.034)
      const plane = group(gear)
      const pulse = box(plane, cyan, 0, 0.404, 0, 0.018, 0.022, 3.741)
      const scaler = group(gear, 0, 0, 0)
      const liftHint = group(scaler, 1.88, 0.962, -0.21)
      for (let i of [-1, 1])
        for (let j of [-1, 1]) {
          box(liftHint, cyan, j * 0.077, i * 0.17, 0, 0.055, 0.232, 0.038).rotation.z = i * j * 0.756
        }
      batch(liftHint)
      const shadowColor = earth ? '#ecb763' : ice
      function carbon() {
        return '#202b39'
      }
      let fitting = 0,
        lastW = -1
      function update(t, dt, config, ang, progress, kind) {
        if (lastW !== config.w && lastW >= 0 && kind === 'lab' && !reduce) fitting = 1
        lastW = config.w
        fitting = Math.max(0, fitting - dt * 2.25)
        for (const b of bogies)
          b.hub.position.x = b.s * ((earth ? 1.126 : 1.206) + 0.58 * Math.sin(fitting * pi))
        gear.rotation.y = ang
        stand.rotation.y = ang
        const busy = progress >= 0,
          x = busy ? progress : 0,
          d = busy ? Math.sin(x * pi) : 0
        let radius = earth ? (0.59 * (24 + config.w * 4)) / 24 : (0.51 * (34 + config.w * 6)) / 34
        const gap = config.demo ? 13 + 4 * config.h : earth ? 8 + 2 * config.w : 8 + 3 * config.w + 4 * config.h
        const target = (earth ? 0.05 : 0.0333) * gap + 0.205 - (earth ? 0.585 : 0.515)
        const expo = 1 - Math.exp(-dt * 11)
        body.position.y = lerp(body.position.y, target, expo)
        if (truck) truck.guards.position.y = Math.max(0, 2 * radius + 0.206 - (1.163 + target))
        body.rotation.x = d * 0.034 * cos(t * 14)
        for (let [j, b] of bogies.entries()) {
          b.hub.position.y = lerp(b.hub.position.y, radius + 0.206, expo)
          b.t.scale.set(1, radius / (earth ? 0.596 : 0.575), radius / (earth ? 0.596 : 0.575))
          b.t.rotation.x -= d * dt * 7.3
          b.flash.material = glow(earth || b.i !== 0 || config.d ? mint : '#ff5331')
          b.strut.scale.y = 0.58 + 0.147 * config.h
          b.strut.position.y = radius + 0.429 + 0.063 * config.h
          trays[j].light.material = b.flash.material
        }
        obstruction.rotation.y = ang
        const travel = busy ? -2.92 + 5.83 * x : -2.92
        obstruction.position.set(sin(ang) * travel, 0, cos(ang) * travel)
        obstruction.visible = busy
        pulse.visible = busy
        pulse.position.x = sin(t * 6) * 1.43
        pulse.position.y = 0.205 + gap * (earth ? 0.05 : 0.0333)
        liftHint.visible = !busy && !earth && kind === 'lab'
        liftHint.position.y = 1.36 + 0.07 * sin(t * 2)
        liftHint.rotation.y = -ang
        line.material = glow(gap >= (earth ? 10 : 15) ? mint : '#ff5930')
      }
      return { update, body, bogies, gear, turn, obstruction }
    }
    function table(p, earth) {
      const n = earth ? 4 : 5,
        stops = earth ? [1, 7, 8, 14] : rocks,
        find = earth ? 9 : 11,
        start = earth ? 12 : 20,
        end = earth ? 3 : 4
      const obstacles = group(p),
        cells = [],
        stripes = [],
        tubes = [],
        cords = [],
        icePod = group(p)
      const slab = group(p)
      const world = (i, y = 0.12) => v((i % n) - (n - 1) / 2, y, Math.floor(i / n) - (n - 1) / 2)
      box(slab, dark, 0, -0.026, 0, n + 0.29, 0.16, n + 0.29, 0.079)
      for (let i = 0; i < n * n; i++) {
        let g = world(i),
          a = g.x,
          z = g.z,
          blocked = stops.includes(i)
        const top = box(p, blocked ? '#25333f' : '#657c91', a, 0.136, z, 0.954, 0.164, 0.954, 0.057)
        cells.push(top)
        if (blocked) {
          if (earth) {
            box(obstacles, '#b68651', a, 0.461, z, 0.87, 0.57, 0.798, 0.04)
            for (let k = -2; k <= 2; k++)
              box(obstacles, k === 0 ? orange : dark, a + k * 0.15, 0.49, z + 0.403, 0.112, 0.451, 0.024)
          } else {
            for (let k = 0; k < 5; k++) {
              const r = k === 0 ? 0.433 : 0.246
              const m = mesh(
                obstacles,
                new T.DodecahedronGeometry(1, 0),
                ['#ac7054', '#794947', '#905649', '#d59b6a', '#a2603d'][k],
                a + (k ? 0.26 * cos(k * 1.53) : 0),
                0.26,
                z + (k ? 0.245 * sin(k * 1.53) : 0),
              )
              m.scale.set(r * 0.91, r * (1 + w.rand() * 0.48), r * 0.94)
              m.rotation.y = k
            }
          }
        }
        if (i === find) {
          icePod.position.set(a, 0.45, z)
          if (earth) {
            box(icePod, '#ef7527', 0, 0, 0, 0.54, 0.164, 0.69, 0.027)
            box(icePod, white, 0, 0.024, 0.014, 0.56, 0.102, 0.655)
          } else {
            const core = mesh(icePod, new T.OctahedronGeometry(0.238), glow('#9bfbff'), 0, 0.015, 0)
            core.scale.y = 1.61
            const prism = mesh(
              icePod,
              new T.OctahedronGeometry(0.314),
              track(
                new T.MeshPhongMaterial({ transparent: true, opacity: 0.58, color: '#33e2ff', shininess: 110 }),
              ),
              0,
              0,
              0,
            )
            prism.scale.y = 1.52
            gleam(icePod, 0, 0.103, 0, ice, 1.19)
          }
        }
        if (i === end) {
          cyl(obstacles, white, a - 0.246, 0.645, z - 0.061, 0.038, 0.93)
          box(obstacles, glow(mint), a + 0.027, 0.976, z - 0.061, 0.55, 0.328, 0.046)
          cyl(obstacles, steel, a - 0.246, 0.27, z - 0.061, 0.13, 0.112)
        }
      }
      for (let i = 0; i <= n; i++) {
        for (let s of [-1, 1]) {
          box(slab, cyan, i - n * 0.5, 0.123, s * (n * 0.5 + 0.068), 0.04, 0.04, 0.11)
          box(slab, cyan, s * (n * 0.5 + 0.068), 0.123, i - n * 0.5, 0.11, 0.04, 0.04)
        }
      }
      batch(slab)
      batch(obstacles)
      const bot = EVA.vehicle(w)
      p.add(bot.root)
      bot.root.scale.setScalar(0.19)
      const pack = mesh(bot.root, new T.OctahedronGeometry(0.746), glow(earth ? orange : ice), 0, 2.77, 1.19)
      const cursor = mesh(p, new T.TorusGeometry(0.427, 0.028, 6, 32), glow(mint), 0, 0.239, 0)
      cursor.rotation.x = pi / 2
      const routeMat = glow('#a0fff5')
      for (let k = 0; k < 72; k++) {
        let o = box(p, routeMat, 0, 0, 0, 1, 1, 1)
        cords.push(o)
      }
      function update(t, dt, sim) {
        const { path, caught, bad, idx, alpha, heading, focus, play } = sim
        obstacles.visible = !sim.demo
        for (let i = 0; i < cells.length; i++) {
          const color = sim.demo
            ? i % 2
              ? '#627990'
              : '#506781'
            : i === bad
              ? '#ff633c'
              : i === end
                ? '#0d947b'
                : i === find
                  ? '#117ab4'
                  : i === start
                    ? '#ad6b33'
                    : stops.includes(i)
                      ? '#1d2b3c'
                      : path.includes(i)
                        ? '#288c9d'
                        : i % 2
                          ? '#627990'
                          : '#506781'
          cells[i].material = paint(color)
        }
        for (let j = 0; j < cords.length; j++) {
          const o = cords[j]
          o.visible = j + 1 < path.length
          if (o.visible) {
            const u = world(path[j]),
              v2 = world(path[j + 1])
            o.position.lerpVectors(u, v2, 0.5)
            o.position.y = 0.239
            o.scale.set(u.x === v2.x ? 0.068 : 1.071, 0.04, u.z === v2.z ? 0.068 : 1.071)
            o.material = glow(j < idx ? '#ffb153' : '#8efffb')
          }
        }
        const a = world(path[idx] ?? start, 0.25),
          b = world(path[idx + 1] ?? path[idx] ?? start, 0.25)
        bot.root.position.lerpVectors(a, b, alpha)
        bot.root.rotation.y = heading
        bot.animate(play ? dt * 3.6 : 0, 0, 0, play ? 0.38 : 0, t)
        cursor.position.copy(world(focus, 0.249))
        cursor.visible = focus >= 0 && !play
        cursor.scale.setScalar(0.947 + 0.052 * sin(t * 5))
        icePod.visible = !caught && !sim.demo
        icePod.position.y = 0.586 + 0.054 * sin(t * 2.34)
        icePod.rotation.y = t * 0.89
        pack.visible = caught
      }
      return { cells, update, bot, world }
    }

    function signage(p, earth) {
      const stand = group(p),
        frame = group(stand),
        tiles = [],
        sample = group(p),
        viewer = group(p)
      const cell = 0.545,
        side = cell * 7
      stand.position.y = 2.29
      box(frame, rubber, 0, 0, -0.172, side + 0.39, side + 0.39, 0.329, 0.127)
      box(frame, steel, 0, 0, -0.079, side + 0.247, side + 0.247, 0.288, 0.09)
      box(frame, rubber, 0, 0, 0.037, side + 0.066, side + 0.066, 0.092, 0.038)
      for (let s of [-1, 1]) {
        box(frame, steel, s * 2.107, -0.856, -0.09, 0.177, 2.739, 0.52, 0.077)
        box(frame, cyan, s * 2.107, -0.806, 0.187, 0.051, 0.916, 0.031)
        box(frame, dark, s * 1.624, -2.1, 0, 0.798, 0.312, 1.3, 0.092)
        box(frame, amber, 0, s * 2.022, 0.064, 2.264, 0.038, 0.052)
      }
      for (let j = 0; j < 49; j++) {
        const x = ((j % 7) - 3) * cell,
          y = (3 - Math.floor(j / 7)) * cell
        const o = box(stand, white, x, y, 0.124, cell - 0.022, cell - 0.022, 0.146, 0.033)
        tiles.push(o)
        box(sample, rubber, x, y, 0, cell + 0.005, cell + 0.005, 0.04).name = 'slab' + j
        if (Math.abs(x) > 1.585 || Math.abs(y) > 1.585) {
          box(frame, steel, x, y, 0.205, 0.046, 0.046, 0.012)
        }
      }
      box(sample, dark, 0, 0, -0.16, 4.23, 4.23, 0.23, 0.1)
      box(sample, white, 0, -3.8, -0.27, 0.315, 5, 0.29)
      sample.scale.setScalar(0.226)
      sample.position.set(2.688, 1.513, -0.499)
      const truck = EVA.vehicle(w)
      viewer.add(truck.root)
      truck.root.scale.setScalar(0.55)
      truck.root.position.set(-2.15, 0.02, 0.42)
      truck.root.rotation.y = 2.42
      const pole = group(viewer)
      box(pole, steel, 0.84, 1.45, -0.826, 0.115, 2.87, 0.15)
      box(pole, dark, 0.84, 0.21, -0.826, 0.535, 0.36, 0.49)
      box(pole, glow('#ff7642'), 0.84, 0.56, -0.742, 0.103, 0.26, 0.035)
      box(pole, steel, 2.13, 0.366, 0.39, 0.89, 0.772, 0.63, 0.057)
      box(pole, glow(mint), 2.13, 0.661, 0.728, 0.57, 0.087, 0.028)
      w.hose(
        pole,
        dark,
        [
          [1.82, 0.53, 0.456],
          [1.46, 0.1, 0.615],
          [0.731, 0.13, 0.44],
          [0.71, 1.38, -0.66],
        ],
        0.045,
      )
      const cursor = mesh(stand, new T.TorusGeometry(0.22, 0.018, 6, 24), glow('#ff7939'), 0, 0, 0.312)
      batch(frame)
      batch(pole)
      function update(t, dt, xs, ink, bg, review, focus, tilt) {
        stand.visible = !review
        viewer.visible = review
        stand.rotation.y = tilt
        sample.rotation.y = review ? -0.1 : -0.36
        if (review) {
          sample.position.set(0.836, 2.72, -0.75)
          sample.scale.setScalar(0.422)
          truck.root.position.x = -2.32 + sin(t * 0.6) * 0.48
          truck.animate(0.173 * dt, 0, 0, 0, t)
        } else {
          sample.scale.setScalar(0.227)
          sample.position.set(2.802, 1.477, -0.56)
        }
        cursor.visible = focus >= 0
        if (focus >= 0) cursor.position.set(tiles[focus].position.x, tiles[focus].position.y, 0.32)
        for (let j = 0; j < 49; j++) {
          const selected = xs.includes(j),
            m = selected ? ink : bg
          tiles[j].material = selected ? glow(m) : paint(m)
          tiles[j].position.z = lerp(tiles[j].position.z, selected ? 0.237 : 0.124, 1 - Math.exp(-dt * 23))
          sample.children[j].material = glow(m)
        }
      }
      return { tiles, stand, update }
    }

    // A physical response panel in the camera's local coordinates. Keys are raycast like the models.
    scene.add(cam)
    const consolePad = group(cam),
      keycaps = []
    const basePad = box(consolePad, dark, 0, 0, -8, 1, 54, 13)
    const rail = box(consolePad, steel, 0, 0, -12, 1, 58, 8)
    for (let i = 0; i < 5; i++) {
      const cap = group(consolePad)
      const edge = box(cap, glow(ice), 0, 0, 1, 50, 44, 8, 3)
      const top = box(cap, dark, 0, 0, 4, 48, 40, 9, 3)
      const glyph = texture(128, 128, (g, W, H) => {
        g.font = 'bold 103px Arial'
        g.fillStyle = '#fafcff'
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.fillText(i + 1, W / 2, H / 2 + 6)
      })
      const digit = plate(cap, 0, 0, 9, 26, 26, glyph)
      keycaps.push({ cap, edge, top, digit })
    }
    consolePad.traverse((o) => {
      o.castShadow = false
      o.receiveShadow = false
    })
    let count = 0
    function keypad(n, answer, theme, dt) {
      count = n
      consolePad.visible = !!n
      if (!n) return
      const scale = Math.min(fw / (n * 58 + 25), fh / 270, 1.35)
      const unit = (0.83 * 2 * Math.tan((cam.fov * pi) / 360)) / H
      consolePad.position.set(
        0,
        (-fh * 0.5 + 28 * scale - (count ? Math.min(fh * 0.22, 70) * 0.43 : 0)) * unit,
        -0.83,
      )
      consolePad.rotation.x = -0.24
      consolePad.scale.setScalar(unit * scale)
      basePad.scale.x = n * 58 + 6
      rail.scale.x = n * 58 + 12
      keycaps.forEach(({ cap, edge, top, digit }, i) => {
        cap.visible = i < n
        cap.position.x = (i - (n - 1) * 0.5) * 58
        const selected = answer === i
        cap.position.z = lerp(cap.position.z, selected ? -5 : 1, 1 - Math.exp(-dt * 28))
        edge.material = glow(selected ? '#fcf6ea' : '#7790a8')
        top.material = selected ? glow(signal[theme]) : paint('#243951')
        digit.material.color.set(selected ? '#102031' : '#ffffff')
      })
      consolePad.updateMatrixWorld(true)
    }
    function keyHit(canvas, e) {
      return count
        ? pick(
            canvas,
            e,
            keycaps.slice(0, count).map((k) => k.cap),
          )
        : -1
    }

    const assets = { hub, garage, table, signage }
    function use(k, e = false) {
      return layer(k + (e ? 'E' : ''), (o) => assets[k](o, e))
    }
    const ray = new T.Raycaster()
    function pick(element, e, items) {
      const r = element.getBoundingClientRect()
      const uv = new T.Vector2(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        1 - ((e.clientY - r.top) / r.height) * 2,
      )
      ray.setFromCamera(uv, cam)
      // A continuous hit plane covers the seams and ignores the raised pixels.
      if (items.length === 49) {
        const local = ray.ray.clone().applyMatrix4(new T.Matrix4().copy(items[0].parent.matrixWorld).invert())
        const intersection = local.intersectPlane(new T.Plane(v(0, 0, 1), -0.192), v())
        if (!intersection) return -1
        const cell = items[1].position.x - items[0].position.x
        const i = Math.floor(3.5 + intersection.x / cell),
          j = Math.floor(3.5 - intersection.y / cell)
        return i >= 0 && i < 7 && j >= 0 && j < 7 ? i + 7 * j : -1
      }
      const hits = ray.intersectObjects(items, true)
      if (!hits.length) return -1
      let o = hits[0].object
      while (o && !items.includes(o)) o = o.parent
      return items.indexOf(o)
    }
    // The optical centre follows the free part of the screen, including in portrait.
    const desired = [0, 0, 0, 0],
      frame = [0, 0, 0, 0]
    let shiftX = 0,
      shiftY = 0,
      W = 1,
      H = 1,
      fw = 1,
      fh = 1
    function resize(c, zone) {
      const r = c.getBoundingClientRect(),
        u = zone.getBoundingClientRect()
      W = Math.max(1, r.width)
      H = Math.max(1, r.height)
      fw = Math.max(u.width, 120)
      fh = Math.max(u.height, 110)
      shiftX = W / 2 - (u.left - r.left + u.width / 2)
      shiftY = H / 2 - (u.top - r.top + u.height / 2)
      ren.setSize(W, H, false)
      cam.fov = 35
      cam.setViewOffset(W, H, shiftX, shiftY, W, H)
      cam.updateProjectionMatrix()
    }
    function view(width, height, y, pitch, dt) {
      desired[0] = width
      desired[1] = height
      desired[2] = y
      desired[3] = pitch
      const k = frame[0] && !reduce ? 1 - Math.exp(-dt * 10) : 1
      for (let i = 0; i < 4; i++) frame[i] = lerp(frame[i], desired[i], k)
      const reserve = count ? Math.min(fh * 0.22, 70) : 0
      let d = (H * Math.max(frame[0] / fw, frame[1] / (fh - reserve))) / (2 * Math.tan((cam.fov * pi) / 360))
      cam.setViewOffset(W, H, shiftX, shiftY + reserve * 0.43, W, H)
      cam.position.set(0, frame[2] + sin(frame[3]) * d, cos(frame[3]) * d)
      cam.lookAt(0, frame[2], 0)
      cam.updateMatrixWorld(true)
      w.sky.position.copy(cam.position)
    }
    return {
      set,
      use,
      view,
      resize,
      pick,
      keypad,
      keyHit,
      cam,
      scene,
      dispose: w.dispose,
      render(feed) {
        if (!feed) {
          ren.render(scene, cam)
          return
        }
        const { rect, large, zone, idx, t, dt, calm, update } = feed
        if (!relay) relay = Frontier.range(w, ren, tex[1])
        const summary = relay.update(idx, t, dt, feed, calm)
        update(summary)
        if (large)
          relay.render(
            { left: 0, top: 0, width: ren.domElement.clientWidth, height: ren.domElement.clientHeight },
            zone,
          )
        else {
          ren.render(scene, cam)
          if (rect.height >= 36) relay.render(rect)
        }
      },
    }
  }
  return { build }
})()
