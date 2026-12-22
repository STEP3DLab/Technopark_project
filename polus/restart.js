// The outdoor world and the live replay use the same work products and geometry.
// Only checked work is installed. Never infer an interest from a game action.
const Restart = (() => {
  const T = THREE,
    { sin, cos, PI, atan2, hypot } = Math,
    tau = 2 * PI
  const V = (...args) => new T.Vector3(...args),
    unit = (x) => clamp(x, 0, 1)
  const smooth = (x) => {
    x = unit(x)
    return x * x * (3 - 2 * x)
  }
  const { ground } = Basin
  const dark = '#1a2431',
    iron = '#576370',
    rim = '#b3c3ca',
    shell = '#f2ede0',
    orange = '#fc6323',
    ice = '#60edff',
    green = '#7affca'
  const colors3 = ['#ff985b', '#69eaff', '#dab1ff']
  function work() {
    if (S.six && !Outpost.open()) return Workshop.installed()
    const parts = [currentEng(), currentCode(), currentArt()].map((v, i) =>
      S.done[i] && !S.skipped[i] ? v : null,
    )
    const ok = parts.map((v, i) => !!v && workSuccess(i))
    return Outpost.activeState(parts, ok)
  }
  // Re-evaluate individual steps, including the precise stop at the map boundary.
  function pathFor(code) {
    let route = [20],
      failed = false
    outer: for (const [d, n] of code?.cmd || []) {
      for (let k = 0; k < n; k++) {
        const c = route.at(-1),
          x = (c % 5) + axis[d][0],
          z = Math.floor(c / 5) + axis[d][1],
          next = x + z * 5
        if (x < 0 || x >= 5 || z < 0 || z >= 5 || rocks.includes(next)) {
          failed = true
          break outer
        }
        route.push(next)
      }
    }
    return { route, failed, pick: route.indexOf(11) }
  }
  function badge(w, art) {
    if (!art) return null
    return w.texture(448, 448, (g, W, H) => {
      if ([16, 32].includes(art.grid)) return Pixel.paint(g, art, W)
      g.fillStyle = inks[art.bg]
      g.fillRect(0, 0, W, H)
      g.fillStyle = inks[art.ink]
      for (const i of art.pixels) g.fillRect((i % 7) * 64, Math.floor(i / 7) * 64, 64, 64)
      for (let j = 0; j < 448; j += 4) {
        g.fillStyle = 'rgba(0,0,0,.09)'
        g.fillRect(0, j, W, 1)
      }
    })
  }
  function courier(w, code, ok) {
    const { scene, box, cyl, rod, mesh, group, batch, label, shade, gleam, paint } = w
    const { route, failed, pick } = pathFor(code)
    const platform = group(scene, -8.6, ground(-8.6, 10.3) + 0.39, 10.3)
    const cell = (n) => [((n % 5) - 2) * 1.18, (Math.floor(n / 5) - 2) * 1.18]
    const light = (c) => paint(c, true),
      track = group(platform),
      steel = '#44505a'
    for (let x of [-1, 1])
      for (let z of [-1, 1]) w.obstacles.push({ x: -8.6 + x * 1.55, z: 10.3 + z * 1.55, r: 1.85 })
    box(platform, dark, 0, -0.54, 0, 6.5, 0.96, 6.5, 0.24)
    box(platform, steel, 0, -0.09, 0, 6.44, 0.19, 6.44, 0.08)
    for (let s of [-1, 1]) {
      box(platform, orange, s * 3.08, 0.03, 0, 0.22, 0.13, 6.3, 0.04)
      for (let n = -2; n <= 2; n++)
        box(platform, light(ok ? ice : '#ff8143'), s * 3.08, 0.11, n * 1.16, 0.07, 0.018, 0.58)
      box(platform, dark, 0, -0.22, s * 3.25, 4, 0.5, 0.075)
    }
    label(platform, 0, -0.18, 3.3, 3.8, 0.41, '02   /   ДОСТАВКА ЛЬДА', ice, '#152539')
    for (let j = 0; j < 25; j++) {
      const [x, z] = cell(j)
      box(
        platform,
        j === 20 ? '#c45b31' : j === 4 ? '#12857d' : j === 11 ? '#2186a1' : '#313e50',
        x,
        0.009,
        z,
        1.13,
        0.109,
        1.13,
        0.06,
      )
      if (rocks.includes(j)) {
        const o = mesh(platform, new T.DodecahedronGeometry(0.44, 0), '#ae7452', x, 0.25, z)
        o.rotation.set(j, 0.44, j * 0.3)
        o.scale.y = 1.22
      }
    }
    for (let j = 1; j < route.length; j++) {
      const [x, z] = cell(route[j]),
        [u, v] = cell(route[j - 1])
      box(
        track,
        light(ice),
        (x + u) / 2,
        0.073,
        (z + v) / 2,
        Math.abs(x - u) + 0.055,
        0.011,
        Math.abs(z - v) + 0.055,
      )
    }
    const [a, b] = cell(4)
    cyl(platform, shell, a + 0.43, 0.61, b - 0.36, 0.035, 1.12)
    box(platform, light(ok ? green : orange), a + 0.7, 1.03, b - 0.36, 0.53, 0.3, 0.046)
    const bot = group(platform),
      cargo = group(platform)
    box(bot, dark, 0, 0.24, 0, 0.54, 0.24, 0.84, 0.066)
    box(bot, shell, 0, 0.382, 0, 0.63, 0.19, 0.8, 0.083)
    box(bot, orange, 0, 0.49, 0.13, 0.52, 0.07, 0.47, 0.023)
    box(bot, dark, 0, 0.53, -0.245, 0.47, 0.24, 0.21, 0.063)
    box(bot, light(ice), 0, 0.55, -0.356, 0.36, 0.08, 0.023)
    const wheels = []
    for (let s of [-1, 1])
      for (let z of [-0.28, 0, 0.28]) {
        const wheel = group(bot, s * 0.337, 0.146, z)
        cyl(wheel, dark, 0, 0, 0, 0.139, 0.156, 'x')
        cyl(wheel, rim, s * 0.078, 0, 0, 0.096, 0.019, 'x')
        box(wheel, orange, s * 0.09, 0, 0, 0.02, 0.044, 0.148)
        batch(wheel)
        wheels.push(wheel)
      }
    const signal = gleam(bot, 0, 0.54, -0.42, ice, 0.86)
    const crystal = mesh(cargo, new T.OctahedronGeometry(0.245), light(ice), 0, 0, 0)
    crystal.scale.y = 1.53
    gleam(cargo, 0, 0, 0, ice, 1.52)
    const shadow = shade(platform, 0, 0.084, 0, 1.39, 1.45, 0.95)
    batch(platform)
    batch(track)
    batch(bot)
    let last = -1
    function move(t, exact) {
      const len = route.length - 1
      const progress = exact == null ? Math.min(len, (t * 1.37) % (len + 3)) : unit(exact) * len
      const k = Math.min(Math.floor(progress), Math.max(0, len - 1)),
        frac = progress - k
      const [x, z] = cell(route[k]),
        [x1, z1] = cell(route[k + 1] ?? route[k])
      const u = (frac + smooth(frac)) * 0.5
      const yaw = atan2(x - x1, z - z1)
      bot.position.set(x + (x1 - x) * u, 0.08, z + (z1 - z) * u)
      if (k && frac < 0.25) {
        const [x0, z0] = cell(route[k - 1]),
          old = atan2(x0 - x, z0 - z)
        bot.rotation.y = old + atan2(sin(yaw - old), cos(yaw - old)) * smooth(frac * 4)
      } else bot.rotation.y = yaw
      shadow.position.x = bot.position.x
      shadow.position.z = bot.position.z
      for (let h of wheels) h.rotation.x = -progress * 8.5
      const carrying = pick >= 0 && progress >= pick
      if (carrying)
        cargo.position.set(
          bot.position.x + 0.118 * sin(bot.rotation.y),
          0.924,
          bot.position.z + 0.118 * cos(bot.rotation.y),
        )
      else {
        const [ix, iz] = cell(11)
        cargo.position.set(ix, 0.58 + 0.081 * sin(t * 2), iz)
      }
      crystal.rotation.y = t * 1.8
      const stopped = progress === len && !ok
      signal.material.color.set(stopped ? orange : ice)
      signal.material.opacity = 0.66 + 0.22 * sin(t * 5)
      const index = Math.floor(progress)
      const event =
        index !== last && index > 0
          ? index === pick
            ? 'sample'
            : index === len
              ? ok
                ? 'online'
                : 'hit'
              : 'wheel'
          : ''
      last = index
      return event
    }
    return { move, route, pick, failed, bot, platform }
  }
  function lander(w) {
    const { scene, group, cyl, box, rod, batch, label, paint, gleam } = w
    const y = ground(-0.12, 23.7)
    const hull = group(scene, -0.12, y, 23.7),
      doors = [],
      jets = [],
      jetGlow = []
    w.obstacles.push({ x: -0.12, z: 23.7, r: 3.35 })
    const white = paint('#fff4d4', true),
      amber = paint('#ff8e45', true)
    cyl(hull, dark, 0, 1.06, 0, 3.12, 0.86, 'y', 1, 12)
    cyl(hull, shell, 0, 2.78, 0, 3.07, 3.25, 'y', 0.93, 12)
    cyl(hull, orange, 0, 4.16, 0, 2.93, 0.32, 'y', 1, 12)
    cyl(hull, dark, 0, 4.74, 0, 2.85, 0.91, 'y', 0.79, 12)
    cyl(hull, shell, 0, 5.52, 0, 2.28, 0.72, 'y', 0.61, 12)
    cyl(hull, iron, 0, 5.96, 0, 1.47, 0.26, 'y', 0.98, 16)
    for (let j = 0; j < 12; j++) {
      const a = ((j + 0.5) * tau) / 12,
        fin = group(hull)
      fin.rotation.y = a
      box(fin, iron, -0.76, 2.62, -2.92, 0.096, 3.05, 0.085)
      box(fin, white, 0, 4.26, -2.853, 1.01, 0.05, 0.032)
      box(fin, '#203449', 0, 4.69, -2.523, 1.02, 0.382, 0.18, 0.07).rotation.x = -0.55
      if (j % 3 === 1) {
        rod(fin, dark, [0, 2.72, -2.76], [0, 0.22, -4.03], 0.19)
        rod(fin, rim, [0, 1.31, -2.76], [0, 0.26, -4.03], 0.128)
        cyl(fin, iron, 0, 0.14, -4, 0.54, 0.3, 'y', 0.67)
        cyl(fin, orange, 0, 1.57, -3.17, 0.51, 1.98)
        cyl(fin, dark, 0, 0.63, -3.17, 0.46, 0.42, 'y', 0.68)
        const jet = cyl(fin, white, 0, -0.11, -3.17, 0.13, 1.3, 'y', 2)
        jets.push(jet)
        jetGlow.push(gleam(fin, 0, 0.36, -3.17, '#ff8d4e', 4.34))
        jet.material = white
        // Keep nozzle exhaust separate from the static hull.
        const nozzle = group(fin)
        nozzle.add(jet)
      }
      batch(fin)
    }
    box(hull, dark, 0, 1.94, -3.044, 3, 3.33, 0.52, 0.14)
    box(hull, iron, 0, 1.89, -3.309, 2.46, 2.78, 0.06)
    box(hull, dark, 0, 1.83, -3.366, 2.12, 2.57, 0.065)
    for (const s of [-1, 1]) {
      const door = group(hull, s * 0.53, 1.83, -3.508)
      box(door, shell, 0, 0, 0, 1.047, 2.56, 0.12, 0.045)
      box(door, orange, 0, -0.43, -0.069, 1.05, 0.37, 0.037)
      box(door, iron, s * 0.37, 0, -0.081, 0.091, 2.53, 0.11)
      box(door, amber, -s * 0.405, 0, -0.08, 0.04, 2.08, 0.03)
      batch(door)
      doors.push({ door, s })
      box(hull, white, s * 1.263, 1.825, -3.371, 0.067, 2.503, 0.055)
    }
    label(hull, 0, 3.77, -3.12, 2.7, 0.682, 'ПОЛЮС   /   07', '#172234', '#e4e4e4', PI)
    const ramp = group(hull, 0, 0.58, -3.4)
    box(ramp, dark, 0, -0.059, -1.65, 2.32, 0.11, 3.38)
    for (let j = 0; j < 14; j++) box(ramp, iron, 0, 0, -0.22 * j, 2.22, 0.04, 0.094)
    for (const s of [-1, 1]) box(ramp, amber, 1.11 * s, 0, -1.69, 0.042, 0.026, 3.31)
    batch(ramp)
    batch(hull)
    function set(t) {
      const lift = 10 * (1 - unit(t / 2.55)) ** 2
      hull.position.y = y + lift
      for (const { door, s } of doors) door.position.x = s * (0.53 + 1.04 * smooth((t - 2.63) / 0.9))
      for (const jet of jets) jet.visible = t < 2.54
      for (const fx of jetGlow)
        fx.material.opacity = (0.91 + 0.08 * sin(t * 31)) * (1 - smooth((t - 2.28) / 0.46))
      ramp.rotation.x = 1.56 - 1.73 * smooth((t - 2.55) / 0.77)
    }
    set(10)
    return { set, y }
  }

  function guide(w) {
    const { scene, group, box, ball, cyl, rod, gleam, batch, paint, mesh } = w
    const root = group(scene),
      rotors = [],
      glow = paint(ice, true)
    box(root, dark, 0, 0, 0, 0.509, 0.335, 0.375, 0.148)
    box(root, shell, 0, 0.108, 0, 0.49, 0.17, 0.35, 0.082)
    box(root, orange, 0, -0.126, 0, 0.361, 0.095, 0.32, 0.052)
    const face = group(root, 0, 0.003, 0.141)
    box(face, '#101824', 0, 0, 0.024, 0.419, 0.209, 0.146, 0.061)
    const eyes = []
    for (const s of [-1, 1]) {
      eyes.push(ball(face, glow, s * 0.081, 0.002, 0.102, 0.028, 0.051, 0.014))
      const fan = group(root, s * 0.345, 0.04, 0)
      rod(root, iron, [s * 0.204, 0.034, 0], [s * 0.351, 0.036, 0], 0.036)
      const ring = mesh(fan, new T.TorusGeometry(0.129, 0.028, 7, 22), shell, 0, 0, 0)
      ring.rotation.x = PI / 2
      const turbine = group(fan)
      for (let k = 0; k < 3; k++) box(turbine, iron, 0, 0, 0, 0.21, 0.012, 0.024).rotation.y = (k * PI) / 3
      cyl(fan, orange, 0, 0, 0, 0.036, 0.06)
      cyl(fan, glow, 0, -0.036, 0, 0.035, 0.012)
      gleam(fan, 0, -0.036, 0, ice, 0.33)
      batch(turbine)
      batch(fan)
      rotors.push(turbine)
    }
    cyl(root, iron, -0.129, 0.232, 0, 0.012, 0.115)
    ball(root, glow, -0.129, 0.297, 0, 0.026)
    const pulse = gleam(root, 0, 0, 0.255, ice, 0.34)
    // +Z is always the front. The dark rear panel and two directional stripes
    // remain distinguishable at a distance, even when the light is behind the pilot.
    const back = group(root, 0, 0, -0.19)
    box(back, '#182235', 0, 0, 0, 0.439, 0.242, 0.079, 0.038)
    for (const s of [-1, 1]) {
      box(back, orange, s * 0.189, 0, -0.042, 0.034, 0.148, 0.015, 0.007)
      for (let j = 0; j < 2; j++) {
        const h = 0.064 - j * 0.083
        rod(back, glow, [0, h, -0.048], [s * 0.096, h - 0.049, -0.048], 0.016)
      }
      box(root, orange, s * 0.224, -0.043, -0.107, 0.05, 0.11, 0.08, 0.021)
    }

    batch(back)
    const mouth = group(face, 0, -0.049, 0.105)
    for (let s of [-1, 1]) rod(mouth, glow, [s * 0.042, 0.016, 0], [0, 0, 0], 0.006)
    const little = group(root, 0.117, 0.175, -0.015)
    cyl(little, iron, 0, 0.043, 0, 0.009, 0.084)
    const lamp = ball(little, paint('#ffad53', true), 0, 0.093, 0, 0.023)
    const faceLight = gleam(little, 0, 0.1, 0, '#ffd68b', 0.135)
    const jets = rotors.map((o) => gleam(o.parent, 0, -0.075, 0, ice, 0.208))
    batch(root)
    function pilot(t, x, y, z, heading, bank, flying, phase, age, calm, car) {
      const arrival = phase === 'arrive',
        waiting = phase === 'wait'
      const pulseAge = arrival ? Math.max(0, 1 - age / 1.28) : 0
      const salute = calm ? 0 : pulseAge * Math.sin(age * 10.4)
      const tilt = calm ? 0 : Math.sin(t * 2.4)
      const bob = calm ? 0 : (flying ? 0.052 : 0.102) * tilt + 0.23 * Math.abs(salute)
      root.position.set(x, y + bob, z)
      root.scale.setScalar(car ? 1.78 : 1.37)
      root.rotation.set(
        (flying ? -0.18 : 0.12) + salute * 0.21,
        heading,
        calm ? 0 : -bank * 0.62 + tilt * 0.05 + salute * 0.34,
        'YXZ',
      )
      const wink = !calm && t % 4.1 < 0.13
      for (let i = 0; i < eyes.length; i++) {
        const eye = eyes[i],
          happy = arrival && i === 1 && age > 0.34 && age < 0.75 && !calm
        eye.scale.y = wink || happy ? 0.008 : arrival ? 0.037 : 0.052
        eye.position.x = (i ? 1 : -1) * 0.081 + limitEye(bank * 0.048)
        eye.rotation.z = arrival ? (i ? 1 : -1) * 0.19 : 0
      }
      mouth.scale.setScalar(arrival ? 1.25 : waiting ? 1 : 0.66)
      pulse.material.opacity = calm ? 0.4 : 0.36 + 0.18 * sin(t * 4)
      little.rotation.z = calm ? -0.16 : salute * 0.59 - 0.19 + 0.14 * tilt
      faceLight.material.opacity = calm ? 0.6 : 0.65 + 0.29 * sin(t * 7)
      lamp.scale.setScalar(arrival ? 0.034 : 0.024)
      rotors.forEach((o, i) => {
        o.rotation.y = (i ? 1 : -1) * t * (flying ? 27 : 16)
        o.parent.rotation.z = (i ? 1 : -1) * (0.045 + Math.abs(salute) * 0.75)
        jets[i].material.opacity = flying ? 0.99 : 0.64
      })
    }
    function limitEye(q) {
      return Math.max(-0.016, Math.min(0.016, q))
    }

    let init = false
    function follow(t, dt, x, y, z, yaw, ride, calm, look) {
      const dx = cos(yaw),
        dz = sin(yaw)
      const span = ride ? 2.29 : w.cam.aspect < 0.88 ? 1.035 : 1.62
      const ahead = ride ? 1.1 : 0.85
      const target = V(
        x + span * dx + ahead * dz,
        y + (ride ? 2.93 : 1.72) + (calm ? 0 : 0.104 * sin(t * 2.63)),
        z + span * dz - ahead * dx,
      )
      const k = init ? 1 - Math.exp(-dt * 6) : 1
      root.position.lerp(target, k)
      init = true
      root.rotation.order = 'YXZ'
      root.rotation.y = -yaw - 0.36 + 0.13 * sin(t * 0.97)
      root.rotation.z = calm ? 0 : 0.072 * sin(1.9 * t)
      root.rotation.x = look ? 0.135 : -0.075
      pulse.material.opacity = 0.6 + 0.25 * sin(t * 3)
      for (const e of eyes) e.scale.y = 0.05 * (t % 4.5 < 0.12 ? 0.15 : 1)
      rotors.forEach((r, i) => (r.rotation.y = (i ? 1 : -1) * t * 13))
    }
    return { root, follow, pilot }
  }
  function build(w, car, pilot, state = work()) {
    const { scene, box, mesh, group, rod, ball, cyl, plate, batch, gleam, shade, label, paint, track } = w
    const {
      parts: [eng, code, art],
      ok,
    } = state
    const expansion = Frontier.install(w, state)
    const climate = Frontier.environment(w, car)
    const sign = badge(w, art),
      delivery = code || Outpost.open() ? courier(w, code, ok[1]) : null
    const drone = guide(w),
      capsule = lander(w),
      beamParts = []
    const live = (c) => paint(c, true)
    const dock = group(scene, 7.8, ground(7.8, 5.4), 5.4)
    dock.rotation.y = -0.47
    w.obstacles.push({ x: 7.8, z: 5.4, r: 2.07 })
    shade(dock, 0, 0.12, 0.04, 6.9, 4.8, 0.86)
    box(dock, iron, 0, 0.01, 0, 4.65, 0.41, 1.83, 0.164)
    box(dock, dark, 0, 1.97, 0, 3.93, 3.66, 1.12, 0.255)
    box(dock, shell, 0, 2.54, 0, 3.53, 3.54, 1.42, 0.27)
    box(dock, dark, 0, 2.62, 0.681, 3.07, 3.06, 0.26, 0.125)
    if (sign) {
      plate(dock, 0, 2.622, 0.825, 2.782, 2.782, sign)
      plate(car.body, 0, 1.985, 1.247, 0.786, 0.786, sign).rotation.x = -PI / 2
      plate(car.body, 0, 1.37, 2.212, 0.74, 0.74, sign)
      for (let s of [-1, 1]) plate(car.body, s * 1.195, 1.763, 1.31, 0.597, 0.597, sign, (s * PI) / 2)
    } else {
      label(dock, 0, 2.59, 0.832, 2.6, 0.68, 'ЗАРЯДКА', '#ffb66e', '#202836')
      for (let j = -1; j <= 1; j++) box(dock, iron, j * 0.36, 2, 0.82, 0.22, 0.047, 0.02)
    }
    label(dock, 0, 0.719, 0.73, 2.94, 0.46, 'RGSU   /   07', '#162431', '#f0eee6')
    for (let s of [-1, 1]) {
      box(dock, orange, s * 1.8, 1.84, 0.549, 0.33, 3.23, 0.455, 0.091)
      box(dock, live(ok[2] ? green : '#ff724e'), s * 1.8, 1.995, 0.781, 0.059, 2.18, 0.017)
      gleam(dock, s * 1.8, 3.02, 0.81, ok[2] ? green : orange, 1.69)
      w.hose(
        dock,
        dark,
        [
          [s * 1.91, 3.25, 0.56],
          [s * 2.29, 2.81, 0.51],
          [s * 2.22, 0.79, 0.63],
          [s * 1.96, 0.911, 0.55],
        ],
        0.056,
      )
    }
    box(dock, dark, 0, 4.418, 0, 3.69, 0.37, 1.22, 0.13)
    for (let j = 0; j < 3; j++) {
      box(dock, live(ok[j] ? colors3[j] : '#4c3f3d'), (j - 1) * 1.116, 4.411, 0.633, 0.972, 0.124, 0.036, 0.016)
    }
    batch(dock)
    if (eng) {
      const radius = (0.51 * (34 + 6 * eng.w)) / 34
      car.body.position.y = 0.0333 * eng.gap - 0.515
      // Keep the fenders clear of the tyre at every tested ride height.
      const up = Math.max(0, 2 * radius - (1.163 + car.body.position.y))
      car.guards.position.y = up
      for (const { i, hub, t, s } of car.treads) {
        hub.position.y = radius
        t.scale.set(1, radius / 0.575, radius / 0.575)
        const drive = i !== 0 || eng.d
        cyl(hub, live(drive ? green : orange), s * 0.445, 0, 0, 0.102, 0.032, 'x')
        cyl(hub, iron, -s * 0.32, 0.207, 0, 0.069, 0.63 + eng.h * 0.06)
      }
      label(car.body, 0, 1.68, 1.968, 1.07, 0.239, eng.d ? 'R-07  /  6×6' : 'R-07  /  6×4', dark, '#89efea')
      const obstacle = group(scene, 0, ground(0, -7.5), -7.5)
      const stone = mesh(obstacle, new T.DodecahedronGeometry(0.57, 0), '#b16545', 0, 0.031, 0)
      stone.scale.set(1.16, 0.89, 1.28)
      stone.rotation.y = 0.28
      shade(obstacle, 0, 0.028, 0, 2.25, 1.76, 0.97)
      for (const s of [-1, 1]) {
        const c = ok[0] ? green : orange
        for (let n = 0; n < 3; n++) {
          const dx = (0.82 + n * 0.217) * s
          box(obstacle, live(c), dx, ground(dx, -7.5) - obstacle.position.y + 0.073, 0, 0.121, 0.034, 0.107)
        }
        const dx = s * 2.84
        cyl(obstacle, dark, dx, 0.325, 0, 0.097, 0.95)
        cyl(obstacle, orange, dx, 0.526, 0, 0.106, 0.234)
        cyl(obstacle, live(c), dx, 0.746, 0, 0.107, 0.121)
        gleam(obstacle, dx, 0.75, 0, c, 1.16)
      }
      batch(obstacle)
      car.radius = radius
    }
    // Independent circuits. A test that did not pass stays in amber diagnostic mode.
    const lamps = [],
      waves = []
    const spillMap = w.texture(128, 128, (g) => {
      const blur = g.createRadialGradient(64, 64, 0, 64, 64, 64)
      blur.addColorStop(0, '#ffffffe8')
      blur.addColorStop(0.48, '#ffffff63')
      blur.addColorStop(1, '#ffffff00')
      g.fillStyle = blur
      g.fillRect(0, 0, 128, 128)
    })
    // Conform the light pools to the terrain, including the slopes at the gates.
    function pool(x, z, width, depth, color) {
      const surf = new T.PlaneGeometry(width, depth, 7, 7)
      surf.rotateX(-PI / 2)
      const p = surf.attributes.position
      for (let n = 0; n < p.count; n++) p.setY(n, ground(x + p.getX(n), z + p.getZ(n)) + 0.092)
      const o = mesh(
        scene,
        surf,
        track(
          new T.MeshBasicMaterial({
            map: spillMap,
            color,
            transparent: true,
            blending: T.AdditiveBlending,
            depthWrite: false,
          }),
        ),
        x,
        0,
        z,
      )
      o.receiveShadow = o.castShadow = false
      return o
    }
    const pools = []
    const driver = new T.SpotLight(0xffe6bc, 0, 23, 0.585, 0.54, 1.66)
    car.body.add(driver)
    car.body.add(driver.target)
    driver.position.set(0, 1.55, -2.36)
    driver.target.position.set(0, 0, -8)
    const deckGlow = new T.PointLight(0x5edbff, 0, 7, 2)
    deckGlow.position.set(-8.6, 3.14, 10.3)
    scene.add(deckGlow)
    pools.push([pool(0, 18, 8, 8, '#ffab66'), 0.39], [pool(6.6, 6.7, 8, 8, ice), ok[2] ? 0.5 : 0.086])

    for (let j = 0; j < 3; j++) {
      const [x, z] = Basin.sites[j],
        d = hypot(x, z),
        yaw = atan2(-x, -z)
      const bay = group(scene, x, ground(x, z), z)
      const course = S.six && !Outpost.open() ? Logbook.station(j) : null
      if (course) {
        for (let k=0;k<course.max;k++) {
          const lit = j===0 ? course.ready : S.six.complete[2*j+k]
          const x = (k-(course.max-1)/2)*1.9
          box(bay, live(lit?green:'#3c445a'),x,1.78,-1.25,1.73,.104,.09)
          if (lit) gleam(bay,x,1.79,-1.07,green,1.12)
        }
      }
      pools.push([pool(x * 0.95, z * 0.95, 10, 10, ok[j] ? colors3[j] : orange), ok[j] ? 0.62 : 0.24])
      if (ok[j]) {
        const dot = gleam(scene, 0, 0, 0, colors3[j], 2.81)
        waves.push({ dot, x, z, j })
      }
      bay.rotation.y = yaw
      for (let s of [-1, 1]) {
        const color = ok[j] ? colors3[j] : orange
        const line = box(bay, live(color), s * 3.07, 2.19, -1.126, 0.097, 4.38, 0.093)
        const halo = gleam(bay, s * 3.06, 4.18, -0.9, color, 3.17)
        lamps.push({ halo, j })
        if (sign && s === 1) plate(bay, 4.23, 3, -1.09, 2.057, 2.057, sign)
      }
      label(
        bay,
        0,
        2.34,
        -1.272,
        3.55,
        0.674,
        course ? course.sign : ok[j] ? 'В СЕТИ' : state.parts[j] ? 'ПРОВЕРКА' : 'РЕЗЕРВ',
        (course ? course.ready : ok[j]) ? green : '#ffc080',
        '#121d29',
      )
      if (ok[j]) {
        const strip = group(scene)
        for (let k = 0; k < 15; k++)
          for (const s of [-1, 1]) {
            const f = (k + 1) / 16,
              u = x * f + (z / d) * s * 2.39,
              v = z * f - (x / d) * s * 2.39
            box(strip, live(colors3[j]), u, ground(u, v) + 0.072, v, 0.109, 0.045, 0.96).rotation.y = yaw
          }
        batch(strip)
      }
    }
    const power = group(scene, -10, ground(-10, -15), -15)
    for (let j = 0; j < 3; j++) {
      const ring = mesh(
        power,
        new T.TorusGeometry(2.24 - j * 0.19, 0.105, 6, 38),
        live(ok[j] ? colors3[j] : '#473d40'),
        0,
        10.5 + j * 1.21,
        0,
      )
      ring.rotation.x = PI / 2
    }
    for (let j = 0; j < 3; j++) {
      const light = gleam(power, 0, 16.9, 0, j === 2 ? '#e8f7ff' : '#65ddff', 4 + j * 6)
      beamParts.push(light)
    }
    const column = mesh(
      power,
      new T.CylinderGeometry(0.35, 0.192, 52, 12, 1, true),
      track(
        new T.MeshBasicMaterial({
          color: '#b0f7ff',
          transparent: true,
          opacity: 0.8,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      ),
      0,
      42.5,
      0,
    )
    const pulse = mesh(
      power,
      new T.TorusGeometry(1, 0.03, 6, 56),
      track(new T.MeshBasicMaterial({ color: ice, transparent: true, opacity: 0.85, depthWrite: false })),
      0,
      16.9,
      0,
    )
    pulse.rotation.x = PI / 2
    const six = S.six && !Outpost.open() ? S.six.complete : null
    if (six?.[5]) Interior.install(w)
    if (six && S.polar?.scans?.some(Boolean)) {
      const x = -5.4,
        z = 3.94
      const panel = group(scene, x, ground(x, z), z)
      cyl(panel, dark, 0, 0.96, 0, 0.152, 2)
      cyl(panel, iron, 0, 0.17, 0, 0.82, 0.36)
      const face = group(panel, 0, 2.27, 0)
      face.rotation.x = -0.83
      box(face, shell, 0, 0, 0, 3.46, 1.86, 0.15, 0.055)
      for (let a = 0; a < 8; a++)
        for (let b = 0; b < 4; b++)
          box(face, '#1b3a84', (a - 3.5) * 0.414, (b - 1.5) * 0.426, 0.086, 0.386, 0.405, 0.03)
      box(face, live(green), 0, -0.914, 0.091, 3.1, 0.069, 0.035)
      label(panel, 0, 0.84, 0.19, 1.55, 0.46, '100 %', green, dark)
      batch(face)
      w.obstacles.push({ x, z, r: 1.66 })
    }
    if (six?.[2]) {
      label(dock, 0, 4.85, 0.13, 2.13, 0.39, 'СИГНАЛ  /  ' + (six[3] ? '04' : '02'), ice, dark)
    }
    const active = six ? six.slice(2).every(Boolean) : state.count === 3
    const glow = new T.PointLight(ice, 0, 11, 2)
    glow.position.set(6.2, 3.34, 7.41)
    scene.add(glow)
    const halo = gleam(scene, 0, 0, 0, ice, 1)
    const marker = mesh(
      scene,
      new T.TorusGeometry(1, 0.014, 6, 48),
      track(new T.MeshBasicMaterial({ color: ice, transparent: true, opacity: 0.62, depthWrite: false })),
      0,
      0,
      0,
    )
    marker.rotation.x = PI / 2
    function target(x, z, r, t, color) {
      marker.visible = halo.visible = r > 0
      if (!r) return
      marker.scale.setScalar(r * (1 + 0.038 * sin(t * 3)))
      marker.position.set(x, ground(x, z) + 0.13, z)
      marker.material.color.set(color)
      halo.material.color.set(color)
      halo.position.set(x, ground(x, z) + 1.7, z)
      halo.scale.setScalar(1.67)
      halo.material.opacity = 0.4 + 0.28 * sin(3 * t)
    }
    target(0, 0, 0, 0, ice)
    function update(t, dt, opts = {}) {
      const { calm = false, exact, rise = 1 } = opts
      const amount = active ? rise : 0
      expansion.update(t, dt, calm, rise)
      glow.intensity = (six && S.polar?.scans?.some(Boolean) ? 34 : 0) + (ok[2] ? 21 : 0) + amount * 12
      column.visible = pulse.visible = amount > 0
      const phase = (t * 0.54) % 1
      column.material.opacity = amount * (0.81 + 0.12 * cos(t * 5))
      pulse.scale.setScalar(1 + phase * 10)
      pulse.material.opacity = calm ? 0 : (1 - phase) * amount
      pulse.position.y = 16.9 + phase * 6
      beamParts.forEach((h, j) => (h.material.opacity = amount * (0.93 - 0.18 * j)))
      lamps.forEach(({ halo, j }) => (halo.material.opacity = ok[j] ? 0.92 : 0.24 + 0.19 * sin(t * 2.32 + j)))
      const night = opts.night ?? +Outpost.night()
      climate.update(t, calm, night, state.count)
      driver.intensity = night * 72
      deckGlow.intensity = night * (ok[1] ? 12 : 5)
      for (const [o, power] of pools) o.material.opacity = power * night
      for (const { dot, x, z, j } of waves) {
        const fraction = (t * 0.31 + j * 0.171) % 1
        dot.visible = !calm
        dot.position.set(x * fraction, ground(x * fraction, z * fraction) + 0.22, z * fraction)
        dot.material.opacity = (0.26 + night * 0.62) * Math.sin(Math.PI * fraction)
      }
      w.atmosphere?.(calm ? 0 : t, amount, night)
      return delivery?.move(t, exact)
    }
    return { update, drone, state, delivery, sign, capsule, target, expansion }
  }

  const phase = (k, state) => {
    const [eng, code, art] = state.parts,
      ok = state.ok
    if (k === 0)
      return [
        ok[0] ? 'Ровер готов к выезду' : 'Ровер на испытаниях',
        eng ? `Просвет ${eng.gap} см  ·  Колёса ${34 + 6 * eng.w} см  ·  ${eng.d ? '6×6' : '6×4'}` : '',
      ]
    if (k === 1) {
      const { route, failed, pick } = pathFor(code)
      return [
        ok[1]
          ? 'Лёд доставлен'
          : failed
            ? 'Робот остановился'
            : pick >= 0
              ? 'Лёд на борту'
              : 'Проверка маршрута',
        `${route.length - 1} шагов  ·  ${failed ? 'Препятствие на пути' : ok[1] ? 'Бак заполнен' : pick >= 0 ? 'Осталось добраться до флага' : 'Кристалл остался на поле'}`,
      ]
    }
    if (k === 2)
      return [
        ok[2] ? 'Знак установлен' : 'Макет на проверке',
        `${art?.pixels.length || 0} клеток  ·  Пункт зарядки и борт ровера`,
      ]
    return [
      state.count === 3 ? 'Станция в сети' : 'Станция на резерве',
      `Систем в сети — ${state.count} из 3  ·  Пилот ${calls[S.avatar.name]}`,
    ]
  }
  function reportButtons() {
    const state = work()
    return `<div class="rebootCard noprint"><div><small>МИССИЯ  /  ПЕРЕЗАПУСК</small><strong>${phase(3, state)[0]}</strong></div>${S.base7?.installed?.some(Boolean) ? '<p class="refitNote">На базе есть улучшения. В отчёте сохранены первые результаты.</p>' : ''}<div class="rebootChips">${['Ровер', 'Доставка', 'Зарядка'].map((s, j) => (state.parts[j] ? `<button type="button" data-act="replayWork${j}" class="${state.ok[j] ? 'powered' : ''}" aria-label="Повторить показ. ${s}">${ic('play')} ${s} · ${state.ok[j] ? 'в сети' : 'проверка'}</button>` : `<span>${s} · резерв</span>`)).join('')}</div><div class="actions">${btn(state.count === 3 ? 'Моя база' : 'Починить базу', 'outpost', true, 'cube') + btn('Финал', 'stationFilm', false, 'play') + btn('На Марс', 'playWorld')}</div></div>`
  }
  let playing = false
  function play(k = 3, manual = false) {
    if (playing || modal.open || (!manual && ((S.calm ?? reduce) || S.sequence || !HangarUI.handles('lab'))))
      return
    const state = work()
    if (k < 3 && !state.parts[k]) return
    const shots = k === 3 ? [0, 1, 2, 3].filter((i) => i === 3 || state.parts[i]) : [k]
    if (!shots.length) return
    const lines = shots.map((i) => phase(i, state))
    const durations = shots.map((i) =>
      i === 3 ? 4.7 : i === 1 ? (k === 3 ? 3.85 : 4.3) : k === 3 ? 2.68 : 3.25,
    )
    const span = durations.reduce((x, y) => x + y, 0)
    const mix = suitAudio()
    let w,
      renderer,
      frame,
      ended = false,
      prev = 0,
      age = 0,
      part = -1,
      quality = 1
    const ctrl = new AbortController()
    playing = true
    window.dispatchEvent(new Event('polusfilmstart'))
    modal.classList.add('film7')
    modal.innerHTML = `<canvas aria-hidden="true"></canvas><div class="filmWash"></div>
    <div class="filmTop"><span>ПОЛЮС–7   /   ПЕРЕЗАПУСК</span><button id="filmSound" aria-label="Звук"></button><button id="filmSkip">${k === 3 ? 'К отчёту' : 'Дальше'} ${ic('right')}</button></div>
    <div class="filmLine"><small></small><h2 id="dialogTitle"></h2><p></p><div class="filmRail"><i></i></div></div>`
    const canvas = modal.querySelector('canvas')
    function done() {
      if (ended) return
      ended = true
      playing = false
      cancelAnimationFrame(frame)
      ctrl.abort()
      mix.dispose()
      if (modal.contains(canvas)) {
        if (modal.open) modal.close()
        modal.innerHTML = ''
      }
      modal.classList.remove('film7')
      window.dispatchEvent(new Event('polusfilmstop'))
      w?.dispose()
      renderer?.dispose()
      renderer?.forceContextLoss?.()
    }
    function soundIcon() {
      $('#filmSound').innerHTML = ic(mix.enabled() ? 'sound' : 'muted')
    }
    soundIcon()
    $('#filmSound').onclick = () => {
      mix.toggle()
      soundIcon()
    }
    $('#filmSkip').onclick = done
    function title(n) {
      const shot = shots[n]
      modal.querySelector('.filmLine small').textContent =
        shot === 3
          ? 'ПОЛЯРНАЯ БАЗА   /   МАРС'
          : k === 3
            ? 'СИСТЕМА 0' + (shot + 1) + '  /  ' + names[shot]
            : S.base7?.installed?.[shot]
              ? 'МОЯ БАЗА   /   ' + names[shot]
              : 'УРОВЕНЬ ' + level() + '   /   ' + loot[shot]
      $('#dialogTitle').textContent = lines[n][0]
      modal.querySelector('.filmLine p').textContent = lines[n][1]
      modal.style.setProperty('--signal', colors3[shot] || green)
    }
    title(0)
    modal.showModal()
    $('#filmSkip').focus({ preventScroll: true })
    mix.unlock()
    modal.addEventListener(
      'close',
      () => {
        if (!modal.open || !modal.contains(canvas)) done()
      },
      { signal: ctrl.signal },
    )
    window.addEventListener(
      'keydown',
      (e) => {
        if (!['Escape', 'KeyE', 'Space'].includes(e.code)) return
        e.preventDefault()
        e.stopImmediatePropagation()
        done()
      },
      { capture: true, signal: ctrl.signal },
    )
    document.addEventListener(
      'visibilitychange',
      () => {
        prev = 0
        mix.pause(document.hidden)
      },
      { signal: ctrl.signal },
    )
    canvas.addEventListener(
      'webglcontextlost',
      () => {
        if (!ended) done()
      },
      { signal: ctrl.signal },
    )
    function fail(e) {
      if (!ended) {
        console.warn('Репортаж с базы', e)
        done()
        if (manual) toast('Для обзора базы нужен WebGL. Отчёт доступен ниже.')
      }
    }
    const quick = innerWidth < 840
    Promise.all(polarTextures.map((src) => new T.TextureLoader().loadAsync(src)))
      .then((tex) => {
        if (ended) {
          tex.forEach((v) => v.dispose())
          return
        }
        renderer = new T.WebGLRenderer({ canvas, antialias: !quick, powerPreference: 'high-performance' })
        w = Basin.build(renderer, tex, quick)
        const car = EVA.vehicle(w),
          pilot = EVA.pilot(w, S.avatar),
          base = build(w, car, pilot)
        const { scene, cam } = w
        let previousZ = null
        const photo = modal.querySelector('.filmRail i')
        function size() {
          const a = canvas.clientWidth || innerWidth,
            b = canvas.clientHeight || innerHeight
          cam.aspect = a / b
          renderer.setPixelRatio(quality * Math.min(1.45, devicePixelRatio, Math.sqrt(1500000 / (a * b))))
          renderer.setSize(a, b, false)
          cam.updateProjectionMatrix()
        }
        size()
        window.addEventListener('resize', size, { signal: ctrl.signal })
        car.root.position.set(2.44, ground(2.44, 8.5), 8.5)
        car.root.rotation.y = 0.41
        pilot.root.position.set(-0.4, ground(-0.4, 14), 14)
        const still = reduce || S.calm
        function movie(ms) {
          if (ended || !modal.open || !modal.contains(canvas)) return done()
          frame = requestAnimationFrame(movie)
          if (document.hidden) return
          const raw = prev ? (ms - prev) * 0.001 : 0
          if (raw > 0 && raw < 0.028) return
          const dt = Math.min(0.27, raw)
          prev = ms
          if (raw > 0.16 && quality > 0.72) {
            quality *= 0.81
            size()
            renderer.shadowMap.enabled = false
          }
          age += dt
          if (age >= span) return done()
          let n = 0,
            elapsed = age
          while (n < shots.length - 1 && elapsed >= durations[n]) elapsed -= durations[n++]
          const shot = shots[n],
            f = elapsed / durations[n],
            u = still ? 0.54 : smooth(f)
          if (n !== part) {
            title(n)
            part = n
            mix.cue(shot === 3 && state.count === 3 ? 'online' : shot === 0 ? 'start' : 'scan')
          }
          const compact = cam.aspect < 0.88
          const fit = Math.max(1, Math.min(3.35, 1.08 / cam.aspect))
          const eye = V(),
            at = V()
          const track = unit((f - 0.06) / 0.8)
          pilot.root.visible = shot === 3
          pilot.pose(age, 0, 0, 0, 0, 0.3, 0, shot === 3 ? 0.84 : 0)
          base.drone.root.visible = shot === 3
          const robotEvent = base.update(still ? 2 : age, dt, {
            calm: still,
            exact: shot === 1 ? track : undefined,
            rise: shot === 3 ? smooth(f * 3) : 0,
          })
          if (shot !== 0 && previousZ != null) {
            car.root.position.set(2.44, ground(2.44, 8.5), 8.5)
            car.root.rotation.set(0, 0.41, 0)
            previousZ = null
          }
          if (shot === 0) {
            const a = 3.7 + u * 1.69
            const d = 6.85 * fit
            const z = -7.5 + 3.45 - (state.ok[0] ? 6.77 * u : 1.09 * smooth(u * 1.82))
            car.root.position.set(0, ground(0, z), z)
            car.root.rotation.set(atan2(ground(0, z - 1.54) - ground(0, z + 1.54), 3.08), 0, 0)
            car.animate(previousZ == null ? 0 : previousZ - z, 0, 0, 0, age)
            previousZ = z
            eye.set(sin(a) * d, 1.3 + (1 - u) * 1.84, z + cos(a) * d)
            at.set(0, ground(0, z) + 1.01, z)
          } else if (shot === 1) {
            const platform = base.delivery.platform.position
            eye.set(platform.x + (u - 0.5) * 3.45, platform.y + 7.38 * fit, platform.z + 5.05 * fit)
            at.copy(platform)
            if (robotEvent) mix.cue(robotEvent, 0.8, clamp(base.delivery.bot.position.x / 3, -1, 1))
          } else if (shot === 2) {
            eye.set(
              7.8 + sin(-0.84 + u * 0.72) * 6.72 * fit,
              2.29 + u * 1.3,
              5.4 + cos(-0.84 + u * 0.72) * 6.72 * fit,
            )
            at.set(7.8, 2.55 + ground(7.8, 5.4), 5.4)
          } else {
            const r = u * u
            eye.set(0.8 + r * 5, 2.11 + 17 * r, 17.61 + r * 3.5)
            at.set(-0.55 - 9.45 * u, 1.08 + u * 7.4, 12 - 24 * u)
            base.drone.follow(age, 0.1, -0.4, 0, 14, 0, false, still, true)
          }
          cam.fov = shot === 3 ? 56 : 49
          cam.clearViewOffset()
          cam.setViewOffset(
            canvas.clientWidth,
            canvas.clientHeight,
            0,
            canvas.clientHeight * (compact ? 0.075 : 0.045),
            canvas.clientWidth,
            canvas.clientHeight,
          )
          cam.position.copy(eye)
          cam.lookAt(at)
          cam.updateProjectionMatrix()
          w.light(age, at.x, 0, at.z, [1, 1, 1])
          renderer.render(scene, cam)
          canvas.classList.add('exposed')
          photo.style.transform = 'scaleX(' + age / span + ')'
        }
        frame = requestAnimationFrame(movie)
      })
      .catch(fail)
  }
  return { build, play, work, pathFor, reportButtons }
})()
actions.stationFilm = () => Restart.play(3, true)
for (let i = 0; i < 3; i++) actions['replayWork' + i] = () => Restart.play(i, true)
