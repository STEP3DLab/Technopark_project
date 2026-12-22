// Navigation uses the same XZ coordinates and collision radii as the EVA simulation.
const Iskra = (() => {
  const { hypot, sin, cos, atan2, PI } = Math
  const delta = (a, b) => atan2(sin(b - a), cos(b - a))
  const dist = (a, b) => hypot(a[0] - b[0], a[1] - b[1])
  const between = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
  const along = (a, b, len) => between(a, b, Math.min(1, len / Math.max(0.001, dist(a, b))))
  const limit = (a, b) => Math.min(b, Math.max(-b, a))
  const eased = (k, t) => 1 - Math.exp(-k * t)
  function clear(a, b, blocks) {
    const [x, z] = a,
      dx = b[0] - x,
      dz = b[1] - z,
      d = dx * dx + dz * dz || 1
    for (const o of blocks) {
      const ax = o.x - x,
        az = o.z - z
      const t = Math.max(0, Math.min(1, (ax * dx + az * dz) / d))
      if ((ax - t * dx) ** 2 + (az - t * dz) ** 2 < o.r * o.r) {
        // If the player is already against a wall, allow leaving the cushion.
        if (t === 0 && (ax - dx) ** 2 + (az - dz) ** 2 > ax * ax + az * az) continue
        return false
      }
    }
    return true
  }
  function obstacles(world, st, margin) {
    const r = (st.riding ? 1.72 : 0.277) + margin
    const blocks = world.obstacles.map((o) => ({ x: o.x, z: o.z, r: o.r + r }))
    if (!st.riding)
      for (let k = -1; k <= 1; k++)
        blocks.push({
          x: st.cx + 1.52 * k * sin(st.cyaw),
          z: st.cz - 1.52 * k * cos(st.cyaw),
          r: 1.845 + margin,
        })
    // Keep the guide away from the overhanging edges of the solar arrays.
    for (let i = 0; i < 5; i++)
      for (const s of [-1, 1]) {
        blocks.push({ x: -15.3 - i * 5.24 + s * 1.62, z: 10 + i * 0.87 - s * 0.18, r: 1.02 + r })
        blocks.push({ x: 11 + i * 5.35 + s * 1.55, z: -32 + i * 3.6 + s * 0.62, r: 1.02 + r })
      }
    for (const [x, z] of Basin.surveys) blocks.push({ x, z, r: 0.46 + r })
    return blocks
  }
  // Only needed on a new destination or after leaving the current path.
  // A* uses a metre grid, then deletes every bend with a clear line of sight.
  function search(start, goal, blocks) {
    if (clear(start, goal, blocks)) return [goal]
    const visited = new Set(),
      cost = new Map(),
      open = []
    function push(p, parent, g) {
      const key = (p[0] + 65) * 132 + p[1] + 65
      if (
        visited.has(key) ||
        cost.get(key) <= g ||
        p[0] ** 2 + p[1] ** 2 > 63.9 ** 2 ||
        !clear(parent.p, p, blocks)
      )
        return
      const f = g + dist(p, goal)
      cost.set(key, g)
      let l = 0,
        h = open.length
      while (l < h) {
        let i = (h + l) >> 1
        if (open[i].f < f) h = i
        else l = i + 1
      }
      open.splice(l, 0, { key, f, p, parent, g })
    }
    const origin = { p: start }
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const p = [Math.round(start[0]) + i, Math.round(start[1]) + j]
        push(p, origin, dist(p, start))
      }
    while (open.length) {
      const a = open.pop()
      if (visited.has(a.key)) continue
      visited.add(a.key)
      if (dist(a.p, goal) < 3 && clear(a.p, goal, blocks)) {
        const chain = [goal],
          path = []
        for (let q = a; q.parent; q = q.parent) chain.push(q.p)
        let p = start
        for (let k = chain.length - 1; k >= 0;) {
          let j = 0
          while (j < k && !clear(p, chain[j], blocks)) j++
          p = chain[j]
          path.push(p)
          k = j - 1
        }
        return path
      }
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++)
          if (i || j) push([a.p[0] + i, a.p[1] + j], a, a.g + (i && j ? Math.SQRT2 : 1))
    }
    return null
  }
  function plan(world, st, start, id, target) {
    const [x, z] = target,
      car = st.riding
    // Park on the approach to the door; stop beside the rover, never on its roof.
    const dir =
      id >= 7
        ? [0.81, 3.12, -0.56][id - 7]
        : id < 3
          ? atan2(-z, -x)
          : id === 3
            ? st.cyaw
            : atan2(start[1] - z, start[0] - x)
    const radius =
      id < 3 ? (car ? 3.7 : 2.33) : id === 3 ? 2.74 : id >= 7 ? (car ? 3.4 : 1.65) : car ? 4.25 : 1.86
    const spots = []
    for (let j = 0; j < 16; j++) {
      const a = dir + ((j % 2 ? 1 : -1) * Math.ceil(j / 2) * PI) / 8
      const p = [x + radius * cos(a), z + radius * sin(a)]
      const penalty = id === 3 ? Math.abs(sin(a - dir)) * 6 : id < 3 ? j * 1.05 : j * 0.25
      spots.push({ p, score: dist(start, p) + penalty })
    }
    spots.sort((a, b) => a.score - b.score)
    for (let margin of [car ? 0.65 : 0.38, 0.04]) {
      const blocks = obstacles(world, st, margin)
      for (let { p } of spots) {
        if (!clear(p, p, blocks)) continue
        const path = search(start, p, blocks)
        if (path) return { path, blocks, stop: p }
      }
    }
    return null
  }
  function create(w, drone, st, say) {
    const { root } = drone
    const mat = w.texture(256, 256, (g) => {
      g.translate(128, 128)
      g.strokeStyle = '#fff'
      g.lineWidth = 8
      g.lineCap = 'round'
      for (let j = 0; j < 4; j++) {
        g.rotate(PI / 2)
        g.beginPath()
        g.arc(0, 0, 110, 0.15, PI / 2 - 0.15)
        g.stroke()
        g.fillStyle = 'white'
        g.beginPath()
        g.moveTo(0, 67)
        g.lineTo(-12, 96)
        g.lineTo(12, 96)
        g.fill()
      }
      g.lineWidth = 2
      g.beginPath()
      g.arc(0, 0, 100, 0, PI * 2)
      g.stroke()
    })
    const mark = w.plate(w.scene, 0, 0, 0, 1, 1, mat)
    mark.rotation.x = -PI / 2
    mark.visible = false
    const shade = w.shade(w.scene, 0, 0, 0, 1.58, 1.03, 0.72)
    shade.visible = false
    const status = { id: -1, phase: 'wait', pos: null, path: [], stop: null, arrived: false }
    let path = [],
      stop,
      blocks,
      ride,
      waypoint,
      origin,
      focus,
      elapsed = 0,
      lastPlan = -100,
      lastCall = -100,
      pos,
      heading = 0,
      bank = 0,
      velocity = 0,
      phase = '',
      facing = 1,
      stationary = 0,
      previous = null,
      held = false,
      braked = false
    function reset() {
      status.id = -1
      phase = ''
      waypoint = pos = previous = null
      velocity = 0
      held = braked = false
      mark.visible = shade.visible = false
    }
    function mode(value) {
      if (phase === value) return
      phase = value
      elapsed = 0
      status.phase = value
    }
    function reroute(t, p, id, at) {
      const result = plan(w, st, p, id, at)
      lastPlan = t
      if (!result) {
        // A blocked or very tight parking spot should not send the pilot through a building.
        path = []
        stop = null
        blocks = []
        waypoint = p
        mode('blocked')
        return
      }
      ;({ path, blocks, stop } = result)
      origin = p
      const d = ride ? 6.4 : 3.12
      waypoint = along(p, path[0], d)
      if (!pos) pos = waypoint
      mode('wait')
    }
    function step(t, dt, p, id, at, reached, speed, calm) {
      const car = st.riding
      let change = status.id !== id || ride !== car || !focus || dist(at, focus) > 0.1
      if (change) {
        status.id = id
        ride = car
        focus = at.slice(0, 2)
        held = braked = false
        reroute(t, p, id, at)
        if (!pos) pos = p
        if (!previous || dist(pos, p) > 22) {
          pos = waypoint
          heading = atan2(p[0] - pos[0], p[1] - pos[1])
        }
      }
      elapsed += dt
      const motion = previous ? dist(p, previous) : 0
      previous = p
      stationary = motion > 0.003 ? 0 : stationary + dt
      let d = dist(pos, p)
      let range = dist(p, at)
      if (reached) {
        if (phase !== 'arrive' && t - lastCall > 1.8) {
          say(
            id === 3
              ? 'Вот ровер! Садись за руль.'
              : id >= 7
                ? 'Прилетели! Загляни внутрь.'
                : id < 3
                  ? 'Мы на месте. Вход открыт!'
                  : car
                    ? 'Стоянка. К датчику подойдём пешком.'
                    : 'Нашли! Сними показания.',
          )
          lastCall = t
        }
        mode('arrive')
        // Hover over the near side of the destination, never in the driver's sight line.
        const bearing = atan2(p[1] - at[1], p[0] - at[0])
        const side = id === 3 ? 1.75 : id < 3 ? 1.64 : 1.1
        const aim = [
          at[0] + 0.75 * cos(bearing) - side * sin(bearing),
          at[1] + 0.75 * sin(bearing) + side * cos(bearing),
        ]
        waypoint = aim
      } else {
        if (phase === 'arrive' || (!stop && t - lastPlan > 1.6)) {
          reroute(t, p, id, at)
          if (range > (car ? 7 : 4.5)) braked = false
        }
        if (stop) {
          const leash = car ? 19 : 8.3
          const gap = dist(p, waypoint)
          const through = dist(origin, p) + dist(p, path[0]) - dist(origin, path[0])
          if (t - lastPlan > 0.52 && (d > leash || through > 2.4 || !clear(p, path[0], blocks))) {
            reroute(t, p, id, at)
          }
          if (stop) {
            // A corner is released only after the pilot can also see the next leg.
            while (path.length > 1 && clear(p, path[1], blocks) && dist(p, path[0]) < (car ? 6.4 : 3.6)) {
              path.shift()
              origin = p
              waypoint = p
            }
            const tip = path[0]
            const caught =
              gap < (car ? 4.95 : 2.27) || dist(p, tip) + 0.12 < dist(waypoint, tip) || dist(p, waypoint) < 0.3
            if ((caught || dist(p, waypoint) < 0.25) && dist(waypoint, tip) > 0.035) {
              const span = car ? Math.min(13.8, 8.6 + speed * 0.36) : 5.2

              waypoint = along(p, tip, span)
              mode('lead')
            }
            if (dist(waypoint, tip) < 0.05 && path.length > 1 && dist(p, tip) < (car ? 3.2 : 1.55)) {
              // Aim through the bend as soon as the turn clears the obstacle.
              const next = along(tip, path[1], car ? 3.6 : 1.85)
              if (clear(p, next, blocks)) {
                path.shift()
                origin = tip
                waypoint = next
                mode('lead')
              }
            }
            if (dist(pos, waypoint) < 0.13 && stationary > 0.26) mode('wait')
            else if (dist(pos, waypoint) > 0.38 && phase !== 'lead' && dt > 0) mode('lead')
          }
        }
      }
      if (phase === 'blocked') {
        if (t - lastCall > 7) {
          say('Здесь тесно. Отойди чуть в сторону.')
          lastCall = t
        }
        waypoint = [p[0] + 0.94, p[1] - 0.77]
      }
      // A controlled catch-up with bounded acceleration. Position does not use camera yaw.
      const diff = dist(pos, waypoint),
        flight = car ? 28 : 11
      velocity += (Math.min(flight, diff * (car ? 5.9 : 5.2)) - velocity) * eased(12, dt)
      const before = pos
      pos = along(pos, waypoint, Math.min(velocity * dt, diff))
      const moved = dist(before, pos)
      const flying = phase !== 'arrive' && phase !== 'blocked' && diff > 0.14 && moved > 0.001
      const aim = flying
        ? atan2(pos[0] - before[0], pos[1] - before[1])
        : d > 0.25
          ? atan2(p[0] - pos[0], p[1] - pos[1])
          : heading
      let error = delta(heading, aim)
      if (Math.abs(error) > PI - 0.09) error = facing * Math.abs(error)
      else if (Math.abs(error) > 0.05) facing = Math.sign(error)
      heading += limit(error * eased(10, dt), dt * 7.4)
      bank += (limit(error, 0.44) * (flying ? 1 : 0.54) - bank) * eased(7, dt)

      const [x, z] = pos
      const height = Basin.ground(x, z)
      const above = car ? 3.14 + Math.min(1.2, speed * 0.079) : 2.24
      const y = height + above + (id === 3 && dist(pos, at) < 2.23 ? 0.98 : 0)
      const flyY =
        !status.pos || dist(status.pos, pos) > 9 ? y : root.position.y + (y - root.position.y) * eased(6, dt)
      drone.pilot(t, x, flyY, z, heading, bank, flying, phase, elapsed, calm, car)
      status.pos = pos
      status.stop = stop
      status.path = path
      status.arrived = reached
      shade.visible = true
      shade.position.set(x, height + 0.116, z)
      mark.visible = !!stop && dist(p, stop) < (car ? 17 : 10) && !reached
      if (mark.visible) {
        mark.position.set(stop[0], Basin.ground(...stop) + 0.12, stop[1])
        const scale = car ? 4.25 : 1.98
        mark.scale.set(scale, scale, 1)
        mark.material.color.set(car ? '#ffbe57' : '#65faff')
        mark.material.opacity = calm ? 0.91 : 0.79 + 0.18 * Math.cos(4.1 * t)
      }
      return status
    }
    // Ease into the chosen parking area once, then hand traction back on release or reverse.
    function park(dt, speed, gas, yaw, x, z) {
      if (!ride || !focus || status.id === 3) return speed
      const dx = focus[0] - x,
        dz = focus[1] - z,
        d = hypot(dx, dz)
      const boundary = status.id < 3 || status.id >= 7 ? 5.3 : 5.05
      if (d > boundary + 2.6) braked = held = false
      if (held) {
        if (gas <= 0.04) held = false
        return 0
      }
      if (braked || gas < 0 || speed <= 0) return speed
      const ahead = dx * sin(yaw) - dz * cos(yaw)
      const side = Math.abs(dx * cos(yaw) + dz * sin(yaw))
      if (ahead <= 0 || side > boundary - 0.12) return speed
      const remaining = ahead - Math.sqrt((boundary - 0.12) ** 2 - side * side)
      if (remaining <= 0.045) {
        braked = held = true
        return 0
      }
      return Math.min(speed, Math.sqrt(2 * 16 * remaining))
    }
    return { step, park, status, reset }
  }
  function clean(t) {
    let a = {}
    for (const k of ['map', 'mouse', 'touch', 'assist', 'wheel']) a[k] = t?.[k] === true
    a.scans = [0, 1, 2].map((i) => t?.scans?.[i] === true)
    a.picks = Array.isArray(t?.picks)
      ? t.picks.filter((v) => Number.isInteger(v) && v >= 0 && v <= 9).slice(0, 24)
      : []
    a.aim = [0, 1, 2].map((i) => ([1, 2].includes(t?.aim?.[i]) ? t.aim[i] : 0))
    return a
  }
  function report(x) {
    if (!x.trek) return ''
    const t = clean(x.trek),
      labels = [
        'Ангар',
        'Математика',
        'Дизайн',
        'Ровер',
        'Датчики',
        'Датчики',
        'Датчики',
        Logbook.club,
        'Игротека',
        'Галерея',
      ]
    const used = ['mouse', 'touch', 'assist', 'map', 'wheel'].flatMap((k, i) =>
      t[k] ? [['мышь', 'касание', 'автонаведение', 'карта', 'ровер'][i]] : [],
    )
    return (
      '<details class="wRecord"><summary>Поиск льда · ' +
      t.scans.filter(Boolean).length +
      ' из 3</summary><p>Обзор и путь · ' +
      (used.join(', ') || 'начало прогулки') +
      '.</p>' +
      (t.picks.length ? '<p>Выбор на карте · ' + t.picks.map((i) => labels[i]).join(' → ') + '</p>' : '') +
      t.aim
        .map((a, i) =>
          a ? '<p>Датчик ' + (i + 1) + ' · ' + (a === 1 ? 'в поле зрения' : 'с автонаведением') + '</p>' : '',
        )
        .join('') +
      '<p>Попробуй пройти тем же путём по мини-карте. Что удобнее тебе?</p></details>'
    )
  }
  return { create, plan, clear, clean, report }
})()
