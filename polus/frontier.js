// Geometry shared by the test range and the installed systems on the surface.
const Frontier = (() => {
  const T = THREE,
    { PI, sin, cos, exp } = Math,
    tau = 2 * PI
  const ink = '#14212f',
    shell = '#ede9dc',
    steel = '#647589',
    warm = '#ff7532',
    mint = '#74ffbf',
    cyan = '#57edff'
  const v = (...a) => new T.Vector3(...a)
  const unit = (n) => clamp(n, 0, 1)
  function gate(w, root) {
    const { group, box, rod, cyl, label, paint, gleam, batch } = w
    const frame = group(root),
      panels = [],
      leds = []
    for (const s of [-1, 1]) {
      const x = s * 3.36
      box(frame, ink, x, 1.82, 0, 0.43, 5.2, 0.62, 0.083)
      box(frame, shell, x, 1.09, 0, 0.7, 2.9, 0.87, 0.084)
      for (let k = 0; k < 3; k++) box(frame, k === 1 ? ink : warm, x, 1.3 + k * 0.18, 0, 0.724, 0.17, 0.9)
      rod(frame, steel, [x, 3.1, 0], [s * 2.25, 4.46, 0], 0.113)
      const side = group(root, x, 2.65, 0)
      box(side, ink, -s * 0.73, 0, 0, 1.62, 0.22, 0.26, 0.038)
      for (let j = 0; j < 5; j++)
        box(side, j % 2 ? shell : warm, -s * (j * 0.29 + 0.18), 0, 0.135, 0.287, 0.15, 0.024)
      cyl(side, steel, 0, 0, 0, 0.22, 0.39, 'z')
      batch(side)
      panels.push({ side, s })
      for (const j of [-1, 1]) leds.push(box(root, ink, x, 3.06, j * 0.33, 0.137, 0.99, 0.09))
      for (const z of [-0.38, 0.38]) leds.push(box(root, ink, s * 2.1, 4.56, z, 2.58, 0.118, 0.06))
      leds.push(gleam(root, x, 3.8, 0.34, warm, 1.65))
    }

    box(frame, ink, 0, 4.56, 0, 7.22, 0.51, 0.7, 0.076)
    box(frame, shell, 0, 4.83, 0, 7.27, 0.109, 0.74, 0.035)
    label(frame, 0, 4.54, 0.362, 1.65, 0.379, 'R  /  07', shell, ink)
    for (let j = -1; j < 2; j++)
      for (const s of [-1, 1]) {
        const x = s * (0.88 + 0.24 * j)
        box(frame, steel, x, 0.018, 0, 0.17, 0.046, 0.32)
      }
    batch(frame)
    let opening = 0
    function set(value, dt = 0) {
      opening += (Number(value) - opening) * (dt > 0 ? 1 - exp(-dt * 6) : 1)
      for (const { side, s } of panels) side.rotation.z = -s * 1.36 * opening
      for (const o of leds) {
        if (o.isSprite) o.material.color.set(value ? mint : warm)
        else o.material = paint(value ? mint : '#ff5930', true)
      }
    }
    return { set }
  }
  function glasshouse(w, root) {
    const { group, mesh, track, box, rod, ball, cyl, batch, gleam, paint } = w
    const frame = group(root),
      garden = group(root),
      signal = group(root)
    const radius = 2.58
    for (const [y, r, h, c] of [
      [-0.24, 2.83, 1.16, ink],
      [0.35, 2.76, 0.17, steel],
      [0.53, 2.65, 0.22, shell],
      [0.66, 2.64, 0.07, ink],
      [0.72, 2.6, 0.047, steel],
    ])
      cyl(frame, c, 0, y, 0, r, h, 'y', 1, 40)
    const glass = track(
      new T.MeshPhongMaterial({
        color: 0x73d2ff,
        specular: 0xc1efff,
        shininess: 95,
        transparent: true,
        opacity: 0.17,
        depthWrite: false,
      }),
    )
    const roof = mesh(frame, new T.SphereGeometry(radius, 40, 20, 0, tau, 0, PI * 0.5), glass, 0, 0.75, 0)
    roof.castShadow = false
    for (let k = 0; k < 10; k++) {
      const angle = (k * tau) / 10
      const at = (a) => [radius * sin(angle) * cos(a), 0.75 + radius * sin(a), radius * cos(angle) * cos(a)]
      for (let j = 0; j < 8; j++) rod(frame, shell, at((PI * j) / 16), at((PI * (j + 1)) / 16), 0.035)
      box(frame, ink, sin(angle) * 2.7, 0.49, cos(angle) * 2.7, 0.23, 0.4, 0.19).rotation.y = angle
    }
    for (const h of [1.55, 2.57]) {
      const r = Math.sqrt(radius * radius - (h - 0.75) ** 2)
      mesh(frame, new T.TorusGeometry(r, 0.033, 6, 44), steel, 0, h, 0).rotation.x = PI / 2
    }
    cyl(frame, ink, 0, 3.31, 0, 0.53, 0.21)
    cyl(frame, steel, 0, 3.44, 0, 0.42, 0.096)
    const cap = cyl(signal, warm, 0, 3.55, 0, 0.31, 0.129)
    const belt = cyl(signal, warm, 0, 0.39, 0, 2.79, 0.088, 'y', 1, 44)
    const halo = gleam(signal, 0, 3.52, 0, mint, 2.6)
    // Central reservoir and a set of articulated hydroponic beds.
    cyl(frame, steel, 0, 1.61, 0, 0.139, 1.91)
    const water = cyl(signal, paint(cyan, true), -0.01, 0.74, 0, 0.39, 1, 'y', 1, 22)
    for (let i = 0; i < 11; i++) {
      const angle = i * 2.4,
        r = i < 4 ? 0.88 : 1.66
      const x = sin(angle) * r,
        z = cos(angle) * r,
        h = i < 4 ? 1.84 : 1.02 + 0.37 * sin(i * 6.9)
      cyl(frame, '#bb603a', x, 0.82, z, 0.31, 0.22)
      rod(garden, '#418747', [x, 0, z], [x, h, z], 0.043)
      for (let j = 0; j < 7; j++) {
        const a = j * 2.405 + angle
        const leaf = ball(
          garden,
          ['#50b756', '#b7ea45', '#419740'][j % 3],
          x + 0.196 * sin(a),
          h * (0.31 + j * 0.106),
          z + 0.196 * cos(a),
          0.136,
          0.364,
          0.069,
        )
        leaf.rotation.order = 'YXZ'
        leaf.rotation.y = a
        leaf.rotation.x = 0.87
      }
      ball(garden, paint(i % 2 ? '#ffba3b' : '#ffc966', true), x, h + 0.13, z, 0.094)
    }
    garden.position.y = 0.85
    batch(frame)
    batch(garden)
    let growth = 0
    function set(active, level, dt = 0) {
      growth += (Number(active) - growth) * (dt > 0 ? 1 - exp(-dt * 3.6) : 1)
      garden.scale.y = 0.02 + 0.98 * growth
      garden.visible = growth > 0.025
      belt.material = cap.material = paint(active ? mint : level ? cyan : warm, true)
      halo.material.color.set(active ? mint : level ? cyan : warm)
      halo.material.opacity = 0.34 + 0.5 * growth
      water.scale.y = 0.02 + level * 1.83
      water.position.y = 0.77 + water.scale.y * 0.5
    }
    return { set, garden }
  }
  function beacons(w, root, points) {
    const { group, box, cyl, gleam, paint, batch } = w
    const frame = group(root),
      lights = []
    for (const [x, y, z, yaw] of points) {
      const q = group(frame, x, y, z)
      q.rotation.y = yaw || 0
      cyl(q, steel, 0, 0.43, 0, 0.079, 1.31)
      cyl(q, shell, 0, 0.44, 0, 0.097, 0.47)
      box(q, ink, 0, 1.12, 0, 0.55, 0.55, 0.136, 0.075)
      batch(q)
      const chevrons = []
      for (const s of [1, -1])
        chevrons.push(
          box(q, paint(cyan, true), s * 0.088, 1.128, 0.078, 0.238, 0.092, 0.027).rotateZ(-s * 0.78),
        )
      lights.push({ bulb: gleam(q, 0, 1.143, 0.13, cyan, 1.9), chevrons })
    }
    let previous = ''
    function set(ok, t, color, calm = false) {
      const c = ok ? color : '#ff813f'
      for (const [i, { bulb, chevrons }] of lights.entries()) {
        if (previous !== c) {
          // White optical core stays visible with dark inks.
          const accent = new T.Color(c).lerp(new T.Color('#ffffff'), 0.21)
          bulb.material.color.copy(accent)
          for (const o of chevrons) o.material = paint('#' + accent.getHexString(), true)
        }
        bulb.material.opacity = !ok
          ? 0.18
          : calm
            ? 0.68
            : 0.42 + 0.58 * Math.pow(Math.max(0, cos(t * 4.2 - i * 1.58)), 4)
      }
      previous = c
    }
    return { set }
  }
  function install(w, state) {
    const { scene, group, obstacles } = w,
      { ground } = Basin
    const [engine, code, art] = state.parts
    const eco = group(scene, -10.4, ground(-10.4, 3.82), 3.82)
    const garden = glasshouse(w, eco)
    obstacles.push({ x: -10.4, z: 3.82, r: 2.78 })
    const circuit = group(scene)
    const signs = beacons(
      w,
      circuit,
      Array.from({ length: 5 }, (_, j) => {
        const x = 9.6 + j * 1.42,
          z = 7 + j * 1.15
        return [x, ground(x, z), z, -0.58]
      }),
    )
    if (engine) {
      const arch = gate(w, group(scene, 0, ground(0, -7.5), -7.5))
      arch.set(state.ok[0])
      for (const x of [-3.36, 3.36]) obstacles.push({ x, z: -7.5, r: 0.42 })
    }
    function update(t, dt, calm, rise) {
      const fed = state.ok[1] && rise > 0.05
      garden.set(fed, fed ? 1 : code?.bag ? 0.35 : 0, calm ? 0 : dt)
      signs.set(state.ok[2], t, art ? inks[art.ink] : cyan, calm)
    }
    return { garden, update }
  }

  function range(w, ren, dirt) {
    const { group, track, mesh, box, cyl, rod, ball, shade, plate, batch, paint, texture, gleam } = w
    const scene = new T.Scene(),
      cam = new T.PerspectiveCamera(39, 2, 0.05, 470)
    const sky = w.sky.clone()
    sky.material = track(w.sky.material.clone())
    sky.material.uniforms.photo.value = w.skyMap
    sky.material.uniforms.grain.value = dirt
    scene.add(sky)
    const sun = new T.DirectionalLight(0xffdfa9, 3.55)
    sun.position.set(8, 10, -6)
    const fill = new T.HemisphereLight(0xcbebff, 0xffbf92, 1.55)
    const side = new T.DirectionalLight(0x9bdeff, 1.14)
    side.position.set(-4, 3, 7)
    const light = new T.PointLight(0x57e9ff, 17, 9)
    scene.add(sun, fill, side, light)
    scene.fog = new T.FogExp2('#ed9972', 0.012)
    const surface = dirt.clone()
    track(surface)
    surface.repeat.set(49, 49)
    surface.needsUpdate = true
    const land = mesh(
      scene,
      new T.PlaneGeometry(260, 260),
      track(new T.MeshLambertMaterial({ color: 0xd28761, map: surface })),
      0,
      -0.022,
      0,
    )
    land.rotation.x = -PI / 2
    const stones = group(scene)
    const rock = track(new T.DodecahedronGeometry(1, 0))
    for (let i = 0; i < 245; i++) {
      const a = w.rand() * tau,
        r = 8 + 30 * w.rand(),
        h = 0.04 + w.rand() ** 4 * (r > 16 ? 3.6 : 0.54)
      const x = sin(a) * r,
        z = cos(a) * r
      const o = mesh(stones, rock, ['#854736', '#5a3530', '#af644d', '#8e5943'][i % 4], x, 0, z)
      o.scale.set(h * 1.54, h * 0.78, h)
      o.rotation.set(i, 0.3, i * 0.72)
    }
    batch(stones)
    const deck = [group(scene), group(scene), group(scene)]
    const car = EVA.vehicle(w)
    scene.add(car.root)
    const bumper = gate(w, group(deck[0]))
    const stone = mesh(deck[0], rock, '#984c36', 0, 0.025, 0)
    stone.scale.set(0.68, 0.485, 0.81)
    shade(deck[0], 0, 0.015, 0, 2.2, 2, 0.88)
    for (let s of [-1, 1])
      for (let j = -7; j <= 7; j++) {
        box(deck[0], paint('#ffca66', true), s * 2.35, 0.01, j * 1.65, 0.075, 0.016, 0.73)
      }
    batch(deck[0])
    const greenhouse = glasshouse(w, group(deck[1], 3.28, 0, -1.39))
    const field = group(deck[1], -2.64, 0.027, 0.34)
    const tile = (id, h = 0.15) => v(((id % 5) - 2) * 1.06, h, (Math.floor(id / 5) - 2) * 1.06)
    const grid = group(field)
    box(grid, ink, 0, 0.018, 0, 5.52, 0.21, 5.52, 0.09)
    for (let j = 0; j < 25; j++) {
      const { x, z } = tile(j)
      box(
        grid,
        j === 4 ? '#19a882' : j === 11 ? '#15a7cb' : j === 20 ? warm : '#3b5164',
        x,
        0.138,
        z,
        1.015,
        0.094,
        1.015,
        0.024,
      )
      if (rocks.includes(j)) mesh(grid, rock, '#b46a43', x, 0.37, z).scale.set(0.52, 0.61, 0.48)
    }
    rod(grid, steel, [2.16, 0.13, -2.14], [4.99, 0.14, -1.86], 0.11)
    batch(grid)
    const pathLine = track(new T.BufferGeometry()),
      coordinates = new T.BufferAttribute(new Float32Array(73 * 3), 3)
    pathLine.setAttribute('position', coordinates)
    const path = new T.Line(pathLine, track(new T.LineBasicMaterial({ color: 0x8fffff })))
    path.frustumCulled = false
    field.add(path)
    const pack = mesh(field, new T.OctahedronGeometry(0.359), paint(cyan, true), 0, 0, 0)
    const finish = gleam(field, 2.12, 0.3, -2.12, mint, 1.6)
    const stream = group(field, 2.17, 0.267, -2.05)
    const inflow = []
    for (let n = 0; n < 5; n++) inflow.push(ball(stream, paint(cyan, true), 0, 0, 0, 0.082))
    const impact = gleam(field, 0, 0.35, 0, warm, 1.52)
    const dock = group(deck[2], 2.06, 0, -1.22)
    box(dock, ink, 0, 2.3, 0, 4.47, 4.6, 0.94, 0.31)
    box(dock, shell, 0, 2.46, 0.44, 4.21, 4.12, 0.42, 0.19)
    box(dock, ink, 0, 2.45, 0.64, 3.99, 3.92, 0.11, 0.095)
    const sign = texture(280, 280, () => {})
    plate(dock, 0, 2.46, 0.706, 3.68, 3.68, sign)
    const roverSign = plate(car.body, 1.209, 1.62, 1.23, 0.87, 0.87, sign, PI / 2)
    for (const s of [-1, 1]) {
      cyl(dock, steel, s * 2.22, 1.24, 0.07, 0.142, 2.44)
      box(dock, warm, s * 2.22, 2.11, 0.09, 0.35, 0.68, 0.53, 0.097)
    }
    shade(dock, 0, 0.05, 0, 6.36, 3.6, 0.88)
    batch(dock)
    const signs = beacons(w, deck[2], [
      [3.78, 0, 1.05, -0.18],
      [4.63, 0, 2.49, -0.29],
      [5.49, 0, 3.87, -0.45],
      [-0.36, 0, 1.05, -0.27],
    ])
    let previous = '',
      last = -1
    const look = v(),
      offset = v()
    function update(i, t, dt, feed, calm) {
      const { eng, art, code, run, checked, moving, progress } = feed
      const isNight = i === 2 || Outpost.night()
      if (last !== i) {
        last = i
        deck.forEach((g, j) => (g.visible = j === i))
        scene.fog.color.set(isNight ? '#10213f' : '#b98170')
        sky.material.uniforms.night.value = isNight ? 0.94 : 0
        sun.intensity = isNight ? 0.91 : 3.51
        fill.intensity = isNight ? 0.95 : 1.63
        fill.groundColor.set(isNight ? '#6f85bf' : '#ffc6a2')
        roverSign.visible = i === 2
        car.root.scale.setScalar(i === 1 ? 0.22 : 1)
        car.root.rotation.set(0, 0, 0)
        car.body.position.y = car.guards.position.y = 0
        for (const b of car.treads) {
          b.hub.position.y = 0.575
          b.t.scale.setScalar(1)
        }
      }
      sky.material.uniforms.clock.value = t
      const swing = calm ? 0 : sin(t * 0.48) * 0.23
      let line, success
      if (i === 0) {
        success = eng.score === 3
        const radius = (0.51 * (34 + 6 * eng.w)) / 34
        car.body.position.y = 0.0333 * eng.gap - 0.515
        car.guards.position.y = Math.max(0, 2 * radius - 1.163 - car.body.position.y)
        for (const b of car.treads) {
          b.hub.position.y = radius
          b.t.scale.set(1, radius / 0.575, radius / 0.575)
        }
        const x = progress >= 0 ? unit(progress) : checked ? 1 : 0
        const stop = eng.gap < 15 ? 2.23 : !eng.d ? 1.84 : 2.97
        const z = 3.85 - (success ? 7.78 * x : (3.85 - stop) * Math.min(1, x * 2.1))
        car.root.position.set(0, 0, z)
        car.animate(moving && (success || x < 0.49 || !eng.d) ? dt * 7.82 : 0, 0, 0, 0, t)
        car.root.rotation.x = moving && !success && x > 0.45 && !calm ? 0.023 * sin(x * 61) * (1 - x) : 0
        bumper.set(success, calm ? 0 : dt)
        light.position.set(1, 2.3, 0.56)
        light.color.set(success ? mint : warm)
        look.set(0, 1.71, z * 0.39)
        offset.set(10, 3.4 + swing, 2.57)
        line = success
          ? checked
            ? 'Путь открыт'
            : 'Проезд свободен'
          : eng.gap < 15
            ? 'Не хватает ' + (15 - eng.gap) + ' см'
            : !eng.d
              ? 'Буксуют колёса'
              : 'Мало энергии'
      } else if (i === 1) {
        success = code.won
        const goal = checked && success
        const j = run.idx
        const a = tile(run.path[j], 0.21),
          b = tile(run.path[j + 1] ?? run.path[j], 0.21)
        car.root.position.lerpVectors(a, b, run.alpha).add(field.position)
        car.root.rotation.y = run.heading
        car.animate(run.play ? dt * 14 : 0, 0, 0, 0, t)
        for (let k = 0; k < run.path.length; k++) {
          const p = tile(run.path[k])
          coordinates.setXYZ(k, p.x, 0.203, p.z)
        }
        coordinates.needsUpdate = true
        pathLine.setDrawRange(0, run.path.length)
        path.material.color.set(success ? mint : run.bad >= 0 ? warm : cyan)
        pack.visible = !goal
        if (run.caught)
          pack.position.set(
            car.root.position.x - field.position.x,
            0.99,
            car.root.position.z - field.position.z,
          )
        else pack.position.copy(tile(11, 0.74))
        pack.rotation.y = t
        const water = goal ? 1 : run.caught ? 0.41 : 0
        greenhouse.set(goal, water, calm ? 0 : dt)
        finish.material.color.set(success ? mint : warm)
        impact.visible = !!code.error && !moving
        if (impact.visible) impact.position.copy(tile(code.bad >= 0 ? code.bad : code.path.at(-1), 0.72))
        stream.visible = !!goal
        for (let n = 0; n < inflow.length; n++) {
          const f = calm ? n * 0.2 : (n * 0.2 + t * 0.77) % 1
          inflow[n].position.set(f * 2.94, 0.62 * sin(PI * f) + f * 0.54, 0.24 * f)
        }
        light.color.set(goal ? mint : cyan)
        light.position.set(2.73, 2.4, 1.11)
        look.set(0.08, 1.05, -0.15)
        offset.set(-1.9, 7.6, 11.4 + swing)
        line = goal
          ? 'Теплица ожила'
          : moving
            ? run.caught
              ? 'Лёд на борту'
              : 'Робот в пути'
            : checked
              ? 'Теплица ждёт лёд'
              : success
                ? 'Путь до теплицы'
                : code.error
                  ? 'Путь прерван'
                  : 'Доставка льда'
      } else {
        const key = art.ink + '|' + art.bg + '|' + art.pixels
        if (previous !== key) {
          const g = sign.image.getContext('2d')
          g.fillStyle = inks[art.bg]
          g.fillRect(0, 0, 280, 280)
          g.fillStyle = inks[art.ink]
          for (let n of art.pixels) g.fillRect((n % 7) * 40, Math.floor(n / 7) * 40, 40, 40)
          sign.needsUpdate = true
          previous = key
        }
        success = art.score === 3
        signs.set(success, t, inks[art.ink], calm)
        light.position.set(1.89, 2.31, 0.76)
        light.color.set(inks[art.ink]).lerp(new T.Color('#affbff'), 0.4)
        car.root.position.set(-2.76, 0, 0.1)
        car.root.rotation.y = -1.13
        car.animate(0, 0, 0, 0, t)
        look.set(0.05, 1.87, -0.23)
        offset.set(-2.8 + swing, 2.48, 11.22)
        if (feed.far) offset.multiplyScalar(1.57)
        line = success
          ? 'Зарядка видна'
          : !art.pixels.length
            ? 'Место для знака'
            : art.ratio < 3
              ? 'Знак сливается'
              : 'Макет на станции'
      }
      return { line, success }
    }
    function render(rect, focus) {
      const { left, top, width, height } = rect
      if (width < 4 || height < 4) return
      const H = ren.domElement.clientHeight,
        W = ren.domElement.clientWidth
      const viewW = focus ? focus.width : width,
        viewH = focus ? focus.height : height
      const fit = last === 1 ? 12.24 : 11.92
      const d =
        (Math.max(fit / viewW, (last === 1 ? 7.8 : 5.8) / viewH) * height) /
        (2 * Math.tan((cam.fov * PI) / 360))
      cam.position
        .copy(offset)
        .normalize()
        .multiplyScalar(d * (last === 2 ? offset.length() / 11.82 : 1))
        .add(look)
      if (focus)
        cam.setViewOffset(W, H, W / 2 - focus.left - viewW * 0.5, H / 2 - focus.top - viewH * 0.5, W, H)
      else {
        cam.clearViewOffset()
        cam.aspect = width / height
        cam.updateProjectionMatrix()
      }
      cam.lookAt(look)
      sky.position.copy(cam.position)
      const y = H - top - height
      ren.setViewport(left, y, width, height)
      ren.setScissor(left, y, width, height)
      ren.setScissorTest(true)
      try {
        ren.render(scene, cam)
      } finally {
        ren.setScissorTest(false)
        ren.setViewport(0, 0, W, H)
      }
    }
    return { render, update }
  }

  function scanner(w, pilot) {
    const { track, scene, mesh, gleam } = w
    const lamp = new T.SpotLight(0xc9ecff, 0, 14, 0.521, 0.69, 1.54)
    pilot.helmet.add(lamp, lamp.target)
    lamp.position.set(0, 0.095, -0.23)
    lamp.target.position.set(0, -1.89, -5.31)
    const scan = track(new T.BufferGeometry())
    const p = new T.BufferAttribute(new Float32Array(6), 3)
    scan.setAttribute('position', p)
    const laser = new T.Line(
      scan,
      track(
        new T.LineBasicMaterial({
          color: 0xabfbff,
          transparent: true,
          opacity: 0.88,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      ),
    )
    laser.frustumCulled = false
    scene.add(laser)
    const flash = gleam(scene, 0, 0, 0, cyan, 1.47)
    const wave = mesh(
      scene,
      new T.RingGeometry(0.95, 1, 72),
      track(
        new T.MeshBasicMaterial({
          side: T.DoubleSide,
          transparent: true,
          opacity: 0.71,
          color: 0x6aefff,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      ),
      0,
      0,
      0,
    )
    wave.rotation.x = -PI / 2
    wave.castShadow = false
    const from = v(),
      target = v()
    function begin(i) {
      const [x, z] = Basin.surveys[i]
      target.set(x, Basin.ground(x, z), z)
      wave.position.copy(target)
      wave.position.y += 0.139
    }
    function update(t, age, night, calm) {
      lamp.intensity = pilot.root.visible ? night * 43 : 0
      flash.visible = age < 1.65
      laser.visible = flash.visible && pilot.root.visible && age > 0.15 && !calm
      wave.visible = age < 1.87 && !calm
      if (wave.visible) {
        wave.scale.setScalar(0.26 + age * 2.96)
        wave.material.opacity = (1 - age / 1.87) ** 2
      }
      if (!flash.visible) return
      flash.position.copy(target)
      flash.position.y += 1.81 + 0.38 * sin(age * 6.1)
      flash.material.opacity = unit((1.65 - age) * 2.9)
      if (!laser.visible) return
      pilot.pad.getWorldPosition(from)
      p.setXYZ(0, from.x, from.y, from.z)
      p.setXYZ(1, flash.position.x, flash.position.y, flash.position.z)
      p.needsUpdate = true
      laser.material.opacity = flash.material.opacity * 0.92
    }
    return { begin, update }
  }

  function environment(w, car) {
    const { scene, track, mesh, texture, rand } = w
    // Use one instanced strip per wheel contact, each fading out on the ground.
    const tread = texture(64, 96, (g, W, H) => {
      g.fillStyle = '#231320'
      for (let j = 0; j < 6; j++) {
        g.beginPath()
        g.moveTo(3, j * 16)
        g.lineTo(32, j * 16 + 5)
        g.lineTo(61, j * 16)
        g.lineTo(61, j * 16 + 8)
        g.lineTo(32, j * 16 + 14)
        g.lineTo(3, j * 16 + 8)
        g.fill()
      }
      for (let i = 0; i < 420; i++) g.clearRect(rand() * W, rand() * H, rand() * 3, rand() * 3)
    })
    const tireMat = track(
      new T.MeshBasicMaterial({
        map: tread,
        color: 0xffffff,
        transparent: true,
        depthWrite: false,
        opacity: 0.72,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    )
    const count = 82,
      tracks = new T.InstancedMesh(track(new T.PlaneGeometry(0.39, 0.62).rotateX(-PI / 2)), tireMat, count)
    scene.add(tracks)
    track(tracks)
    tracks.frustumCulled = false
    const cursor = new T.Object3D(),
      marks = Array(count).fill(null),
      prev = v()
    let step = 0,
      lastYaw = 0,
      hasTrack = false
    const map = texture(256, 64, (g, W, H) => {
      for (let n = 0; n < 3200; n++) {
        const x = rand() * 2 - 1,
          y = rand() * 2 - 1,
          falloff = Math.max(0, 1 - x * x - y * y)
        g.fillStyle = 'rgba(255,227,185,' + 0.017 * falloff + ')'
        g.beginPath()
        g.ellipse(
          W * (0.5 + 0.47 * x),
          H * (0.5 + 0.31 * y + 0.046 * sin(8 * x)),
          2 + rand() * 17,
          2 + rand() * 4,
          0,
          0,
          tau,
        )
        g.fill()
      }
    })
    const breeze = []
    for (let n = 0; n < 12; n++) {
      const grain = new T.Sprite(
        track(new T.SpriteMaterial({ map, color: 0xffbe8c, depthWrite: false, transparent: true, opacity: 0 })),
      )
      grain.scale.set(11 + rand() * 13, 0.77 + rand() * 2.1, 1)
      scene.add(grain)
      breeze.push({ grain, start: rand() * tau, z: -48 + rand() * 85, drift: 0.056 + 0.037 * rand() })
    }
    function update(t, calm, night, level) {
      const pos = car.root.position,
        yaw = car.root.rotation.y
      for (const { grain, start, z, drift } of breeze) {
        grain.visible = !calm
        if (calm) continue
        const phase = t * drift + start
        const x = 55 * sin(phase)
        grain.position.set(x, Basin.ground(x, z) + 0.37, z)
        grain.material.opacity = (0.16 + 0.08 * cos(phase * 6)) * (1 - night * 0.71) * (1 - level * 0.18)
      }
      tracks.visible = !calm
      if (calm) {
        hasTrack = false
        return
      }
      const ds = prev.distanceTo(pos)
      if (!hasTrack || ds > 4) {
        hasTrack = true
        prev.copy(pos)
        lastYaw = yaw
      } else if (ds > 0.47) {
        const n = Math.floor(ds / 0.47)
        for (let j = 1; j <= n; j++) {
          const f = (j * 0.47) / ds,
            a = lastYaw + Math.atan2(sin(yaw - lastYaw), cos(yaw - lastYaw)) * f
          for (const s of [-1, 1]) {
            const x = prev.x + (pos.x - prev.x) * f + s * 1.206 * cos(a) + 1.54 * sin(a)
            const z = prev.z + (pos.z - prev.z) * f - s * 1.206 * sin(a) + 1.54 * cos(a)
            marks[step++ % count] = { x, z, a, y: Basin.ground(x, z), born: t }
          }
        }
        prev.lerp(pos, (n * 0.47) / ds)
        lastYaw = yaw
      }
      for (const [j, o] of marks.entries()) {
        if (!o || t - o.born >= 3.44) {
          cursor.scale.setScalar(0)
          marks[j] = null
        } else {
          const { x, z, a, y } = o,
            k = unit((o.born + 3.44 - t) / 1.42)
          cursor.position.set(x, y + 0.043, z)
          const dx = (o.dx ??= (Basin.ground(x + 0.22, z) - Basin.ground(x - 0.22, z)) / 0.44)
          const dz = (o.dz ??= (Basin.ground(x, z + 0.22) - Basin.ground(x, z - 0.22)) / 0.44)
          cursor.rotation.set(-Math.atan(dz), a, Math.atan(dx), 'ZXY')
          cursor.scale.set(k, 1, k)
        }
        cursor.updateMatrix()
        tracks.setMatrixAt(j, cursor.matrix)
      }
      tracks.instanceMatrix.needsUpdate = true
    }
    return { update }
  }

  return { range, install, scanner, environment }
})()
