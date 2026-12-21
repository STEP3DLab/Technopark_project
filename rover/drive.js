// Coordinates in metres. Projection uses a level track with a fixed camera height.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
function expeditionCanvas(c, which, car) {
  const g = c.getContext('2d'),
    sprite = new Image()
  if (car) sprite.src = car
  let w, h, k, Y, F, terrain
  const hash = (n) => {
    let x = Math.sin(n * 761.19) * 48922
    return x - Math.floor(x)
  }
  function poly(color, ...pts) {
    g.fillStyle = color
    g.beginPath()
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    g.closePath()
    g.fill()
  }
  function rock(x, y, a, f) {
    poly(
      '#6c382b',
      [x - a, y],
      [x - a * 0.6, y - a * 0.85],
      [x + a * 0.48, y - a * f],
      [x + a, y - a * 0.11],
      [x + a * 0.35, y + a * 0.14],
    )
    poly(
      '#b65b35',
      [x - a * 0.6, y - a * 0.85],
      [x + a * 0.48, y - a * f],
      [x + a * 0.99, y - a * 0.11],
      [x + a * 0.08, y - a * 0.2],
    )
  }
  function sky() {
    let grad = g.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, '#352439')
    grad.addColorStop(0.22, '#da6f47')
    grad.addColorStop(0.32, '#ffcc8d')
    grad.addColorStop(0.4, '#d57b50')
    grad.addColorStop(1, '#9f4529')
    g.fillStyle = grad
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#ffeab8'
    g.beginPath()
    g.arc(w * 0.79, Y * 0.63, h * 0.054, 0, 7)
    g.fill()
    for (let layer = 0; layer < 3; layer++) {
      const pts = [[0, Y + 2]]
      for (let i = 0; i <= 90; i++)
        pts.push([
          (i * w) / 90,
          Y -
            h *
              (0.024 +
                (0.17 - 0.052 * layer) *
                  (0.14 + 0.23 * hash(15 * layer + i) + 0.6 * Math.abs(Math.sin(i * 0.093 + layer * 9))) *
                  (0.52 + 0.45 * Math.cos(i * 0.14))),
        ])
      poly(['#b15c48', '#934634', '#7e3d33'][layer], ...pts, [w, Y + 2])
    }
    terrain = document.createElement('canvas')
    terrain.width = c.width
    terrain.height = c.height
    terrain.getContext('2d').drawImage(c, 0, 0)
  }
  function resize() {
    w = c.clientWidth
    h = c.clientHeight
    k = Math.min(2, devicePixelRatio)
    if (!w || !h) return
    c.width = w * k
    c.height = h * k
    g.scale(k, k)
    Y = 0.32 * h
    F = Math.min(w * 0.83, h * 1.19)
    sky()
  }
  resize()
  return function draw(s) {
    if (w !== c.clientWidth || h !== c.clientHeight) resize()
    if (!terrain || !w || !h) return
    g.drawImage(terrain, 0, 0, w, h)
    const fork = which === -1,
      dir = fork ? s.branch - 1 : which - 1,
      merge = fork ? 1 : clamp(1 - s.d / 11, 0, 1),
      hori = s.x * 0.47,
      side = 0
    const scale = (d) => F / (d + 6.8),
      ground = (d) => Y + (3.42 * h) / (d + 6.8)
    const x = (v, d, branch = dir) =>
      w / 2 + (v - hori) * scale(d) + (branch - side) * merge * w * 0.405 * Math.max(0, 1 - 8 / (d + 7))
    if (!fork) {
      const q = Math.max(4, s.end - s.d + 4),
        sz = scale(q)
      for (let j = -1; j <= 1; j++) {
        const cx = x(j * 2.22, q),
          y = ground(q),
          a = sz * (j ? 1 : 1.6)
        g.fillStyle = '#f7e3ce'
        g.beginPath()
        g.arc(cx, y, a, Math.PI, 2 * Math.PI)
        g.fill()
        g.fillStyle = '#704136'
        g.fillRect(cx - a * 0.33, y - a * 0.68, a * 0.66, a * 0.68)
        g.fillStyle = '#aaa1a1'
        g.fillRect(cx - a, y - a * 0.21, a * 2, a * 0.124)
      }
    }
    for (let i = 0; i < 135; i++) {
      const z = ((i * 1.877 + 156 - s.d) % 78) - 1.6,
        v = (i % 2 ? 1 : -1) * (4.1 + hash(i + 3) * 22)
      if (merge > 0 && Math.abs(x(v, z) - w * 0.5) < w * 0.45) continue
      const a = scale(z) * (0.05 + 0.45 * hash(i + 1) ** 3)
      rock(x(v, z), ground(z), a, 0.44 + 0.74 * hash(i))
    }
    for (let b of merge > 0.03 ? [-1, 0, 1].sort((a, b) => Number(a === dir) - Number(b === dir)) : [dir]) {
      const chosen = !fork || b === s.branch - 1
      const edge = (v, d) => [x(v, d, b), ground(d)]
      for (let j = 49; j >= -3; j--) {
        const d = j - (s.d % 1),
          n = d + 1
        poly(chosen ? '#d99160' : '#bd774f', edge(-3.8, d), edge(3.8, d), edge(3.8, n), edge(-3.8, n))
        for (let sign of [-1, 1]) {
          poly(
            chosen ? '#ffd6a1' : '#efb37f',
            edge(3.73 * sign, d),
            edge(3.83 * sign, d),
            edge(3.83 * sign, n),
            edge(3.73 * sign, n),
          )
          poly(
            '#a85a3585',
            edge(1.17 * sign, d),
            edge(1.47 * sign, d),
            edge(1.47 * sign, n),
            edge(1.17 * sign, n),
          )
        }
        if ((j + Math.floor(s.d)) % 4 === 0)
          poly('#fff0b495', edge(-0.065, d), edge(0.065, d), edge(0.065, n), edge(-0.065, n))
        for (let i = 0; i < 6; i++) {
          const f = hash(i * 404 + Math.floor(s.d) + j),
            z = d + hash(i + j + Math.floor(s.d))
          g.fillStyle = '#8f422e55'
          g.fillRect(x(f * 7.4 - 3.7, z, b), ground(z), 0.083 * scale(z), 0.028 * scale(z))
        }
      }
    }
    if (!fork) {
      for (let a of s.gates.slice().reverse()) {
        const z = a.m - s.d
        if (z < -1) continue
        const sc = scale(z),
          u = x(a.x, z),
          y = ground(z)
        g.save()
        g.translate(u, y)
        const q = sc * 0.29
        for (let i = -5; i < 5; i++) {
          g.fillStyle = i % 2 ? '#ffe882' : '#432428'
          g.fillRect(i * q, -sc * 0.34, q + 0.5, sc * 0.34)
        }
        g.fillStyle = '#ffe8bf'
        g.fillRect(-5 * q, -sc * 0.35, 10 * q, 0.047 * sc)
        g.restore()
      }
      for (let [dist, lim] of [
        [13, 12],
        [40, 20],
      ]) {
        const z = dist - s.d
        if (z < 0) continue
        let u = x(3.46, z),
          y = ground(z),
          sc = scale(z)
        g.fillStyle = '#eee2d6'
        g.fillRect(u - 0.036 * sc, y - 1.7 * sc, 0.072 * sc, 1.7 * sc)
        g.beginPath()
        g.arc(u, y - 1.8 * sc, 0.438 * sc, 0, 7)
        g.fillStyle = 'white'
        g.fill()
        g.lineWidth = sc * 0.078
        g.strokeStyle = '#e34228'
        g.stroke()
        g.fillStyle = '#261c1d'
        g.font = 'bold ' + 0.42 * sc + 'px sans-serif'
        g.textAlign = 'center'
        g.fillText(lim, u, y - 1.65 * sc)
      }
    }
    const cx = x(s.x, 0, fork ? 0 : dir),
      cy = ground(0),
      a = Math.min(w * 0.283, h * 0.387)
    g.fillStyle = 'rgba(64,28,21,' + (0.55 - s.y * 0.14) + ')'
    g.beginPath()
    g.ellipse(cx, cy - 0.035 * a, a * 0.486, a * 0.145, 0, 0, 7)
    g.fill()
    g.save()
    g.translate(cx, cy - s.y * scale(0))
    g.rotate(s.roll || 0)
    if (sprite.naturalWidth) g.drawImage(sprite, -a / 2, -a * 0.793, a, a * 0.904)
    else {
      g.fillStyle = '#2b2230'
      for (let s of [-1, 1]) g.fillRect(s * a * 0.36 - a * 0.12, -a * 0.38, a * 0.24, a * 0.39)
      g.fillStyle = '#eee3d8'
      g.fillRect(-0.342 * a, -0.43 * a, 0.684 * a, 0.32 * a)
      g.fillRect(-0.06 * a, -0.66 * a, 0.12 * a, 0.28 * a)
      g.fillRect(-0.22 * a, -0.72 * a, 0.44 * a, 0.16 * a)
      g.fillStyle = '#ff6c33'
      g.fillRect(-0.342 * a, -0.264 * a, 0.684 * a, 0.087 * a)
    }
    g.restore()
  }
}
function roverSprite() {
  return Studio.capture(Rover.robot(settings()), 'rear')
}
function hub() {
  let sel = S.done.findIndex((d) => !d)
  layout(
    heading(
      'Основная база  /  ' + total() + ' из 3',
      'Куда поедем?',
      'Выбери одну из трёх дорог. После каждой пробы ровер вернётся сюда за следующим заданием.',
    ) +
      '<div class="road fork"><canvas aria-label="Три дороги к лабораториям"></canvas><div class="signs">' +
      names
        .map(
          (t, i) =>
            '<button class="sign" data-station="' +
            i +
            '" ' +
            (S.done[i] ? 'disabled' : '') +
            '>' +
            ic(S.done[i] ? 'check' : glyph[i]) +
            '<span>' +
            t +
            '</span></button>',
        )
        .join('') +
      '</div></div><div class="panel row between dispatch"><div><h3 id="station"></h3><p class="muted small" id="goal"></p></div><div class="row">' +
      next('В путь', 'ride') +
      btn('Автопилот', 'auto') +
      '</div></div>',
  )
  const draw = expeditionCanvas($('.road canvas'), -1, roverSprite())
  function select(n) {
    sel = n
    $$('.sign').forEach((b, i) => b.classList.toggle('on', i === n))
    $('#station').textContent = names[n]
    $('#goal').textContent = assignments[n]
    draw({ branch: n, x: 0, y: 0, d: 0 })
  }
  $$('.sign').forEach((b, i) => (b.onclick = () => select(i)))
  select(sel)
  const observer = new ResizeObserver(() => select(sel))
  observer.observe($('.road'))
  const tid = setTimeout(() => select(sel), 180)
  const choose = (auto) => {
    S.i = sel
    S.auto = auto
    go('drive')
  }
  actions.ride = () => choose(false)
  actions.auto = () => choose(true)
  const keydown = (e) => {
    if (modal.open) return
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      let n = sel
      do {
        n = (n + (e.key === 'ArrowRight' ? 1 : 2)) % 3
      } while (S.done[n])
      select(n)
    }
  }
  window.addEventListener('keydown', keydown)
  cleanup = () => {
    observer.disconnect()
    clearTimeout(tid)
    window.removeEventListener('keydown', keydown)
  }
}
function thresholds(i) {
  return [
    { m: 23, x: [0, 0.6, -0.6][i] },
    { m: 49, x: [-0.45, -0.5, 0.5][i] },
  ]
}
function drive() {
  const i = S.i,
    end = 68,
    gates = thresholds(i)
  let s = { end, gates, d: 0, x: 0, y: 0, v: 0, roll: 0 },
    t = 0,
    motor = true,
    air = -1,
    started = false,
    paused = false,
    ended = false,
    frameID,
    preTime = 0,
    tick = 0,
    lastBrake = false,
    alertUntil = 0
  const log = { a: [], actions: [], gates: [], over: 0, time: 0, jumps: 0, brakes: 0, top: 0 }
  const held = new Set(),
    limit = () => (s.d >= 13 && s.d < 40 ? 12 : 20)
  layout(
    '<div class="row between driveTitle"><h2>' +
      names[i] +
      '</h2><span class="tag" id="dist">68 м до базы</span></div><div class="road driving"><canvas aria-label="Трасса с двумя порогами"></canvas><div class="dashboard"><div class="speed"><strong id="km">0</strong> км/ч</div><b class="limit" id="lim">20</b><div id="msg" role="status">Впереди зона 12 км/ч</div></div><div class="pausebox" hidden></div><progress max="68" value="0" aria-label="Пройдено"></progress></div><div class="driveControls"><div class="row">' +
      ['left', 'right']
        .map(
          (v, j) =>
            '<button class="hold" data-hold="' +
            v +
            '" aria-label="' +
            ['Влево', 'Вправо'][j] +
            '">' +
            ic(j ? 'right' : 'back') +
            '</button>',
        )
        .join('') +
      '</div><button class="hold" data-hold="jump">Прыжок</button><div class="row"><button class="hold" data-hold="brake">Тормоз</button><button class="hold gas" data-hold="gas">Газ</button></div></div><div class="row between driveBottom"><span class="muted small">↑ Газ · ↓ Тормоз · ← → Руль · Пробел — прыжок</span><div class="row">' +
      btn('Пауза', 'pause', false, 'pause') +
      btn('Автопилот', 'autodrive') +
      '</div></div><div class="note">Два порога. Можно объехать сбоку, прыгнуть за 2–3 м до порога или проехать прямо на скорости до 8 км/ч. Знак меняет ограничение скорости при проезде. Прыжок длится ' +
      fmt(6 / G) +
      ' с, высота ' +
      fmt(9 / (2 * G)) +
      ' м.</div>',
  )
  const draw = expeditionCanvas($('.road canvas'), i, roverSprite()),
    msg = $('#msg'),
    popup = $('.pausebox')
  function panel(title, txt, buttons) {
    popup.hidden = false
    popup.innerHTML =
      '<div><h2>' + title + '</h2><p>' + txt + '</p><div class="row">' + buttons + '</div></div>'
  }
  function event(str) {
    if (S.notes && !S.auto)
      log.actions.length < 12000 && log.actions.push([+t.toFixed(2), str, +s.d.toFixed(1)])
  }
  function begin() {
    started = true
    paused = false
    preTime = 0
    popup.hidden = true
    held.clear()
    event('старт')
  }
  function pause() {
    if (ended || !started) return
    if (paused) {
      begin()
      return
    }
    paused = true
    held.clear()
    panel(
      'Пауза',
      'Ровер ждёт следующей команды.',
      next('Продолжить', 'begin') + btn('На развилку', 'backHub'),
    )
  }
  function auto() {
    if (ended) return
    S.auto = true
    save()
    begin()
    $$('.hold').forEach((b) => (b.disabled = true))
  }
  Object.assign(actions, { begin, pause, autodrive: auto, backHub: () => go('hub'), arrive: () => go('lab') })
  function note(txt, sec = 1.35) {
    msg.textContent = txt
    alertUntil = t + sec
  }
  function input(code, down) {
    if (ended || paused || S.auto || modal.open) return
    if (!started && down && code === 'gas') begin()
    if (!started) return
    if (down === held.has(code)) return
    if (down) {
      held.add(code)
      event(code + '+')
    } else {
      held.delete(code)
      event(code + '-')
    }
    if (down && code === 'jump' && air < 0) {
      air = t
      log.jumps++
      beep(850, 0.19)
    }
    if (down && code === 'brake') {
      motor = false
      log.brakes++
    }
    if (down && code === 'gas') motor = false
  }
  const keys = {
    ArrowLeft: 'left',
    ArrowRight: 'right',
    ArrowUp: 'gas',
    ArrowDown: 'brake',
    KeyW: 'gas',
    KeyA: 'left',
    KeyS: 'brake',
    KeyD: 'right',
    Space: 'jump',
  }
  function keyFn(e) {
    if (modal.open) return
    if (e.code === 'KeyP' && e.type === 'keydown' && !e.repeat) {
      pause()
      return
    }
    if (e.code === 'Space' && document.activeElement?.tagName === 'BUTTON' && (!started || paused || ended))
      return
    if (keys[e.code] && !ended && !paused) {
      e.preventDefault()
      input(keys[e.code], e.type === 'keydown')
    }
  }
  $$('.hold').forEach((b) => {
    b.onpointerdown = (e) => {
      e.preventDefault()
      b.setPointerCapture(e.pointerId)
      input(b.dataset.hold, true)
    }
    b.onlostpointercapture = () => input(b.dataset.hold, false)
    b.oncontextmenu = (e) => e.preventDefault()
    b.onclick = (e) => {
      if (e.detail === 0) {
        input(b.dataset.hold, true)
        setTimeout(() => input(b.dataset.hold, false), 350)
      }
    }
  })
  function blur() {
    held.clear()
    if (started && !paused && !ended) pause()
  }
  window.addEventListener('keydown', keyFn)
  window.addEventListener('keyup', keyFn)
  window.addEventListener('blur', blur)
  function integrate(dt) {
    t += dt
    const before = s.d
    if (air >= 0) {
      let u = t - air
      s.y = Math.max(0, u * 3 - 0.5 * G * u * u)
      if (u >= 6 / G) {
        s.y = 0
        air = -1
        event('приземление')
      }
    } else {
      const steer = Number(held.has('right')) - Number(held.has('left'))
      s.x = clamp(s.x + steer * Math.min(2.9, s.v) * dt, -2.92, 2.92)
      s.roll += (steer * 0.062 - s.roll) * dt * 9
      if (S.auto) {
        s.v = Math.min(s.d > 10 && s.d < 40 ? 3.3 : 5.5, s.v + 4 * dt)
        s.x = Math.min(2.74, s.x + dt * 2)
      } else if (held.has('brake')) s.v = Math.max(0, s.v - 3.5 * dt)
      else if (held.has('gas')) s.v = Math.min(8.34, s.v + 2.5 * dt)
      else if (motor) s.v = Math.min(4.45, s.v + 2.1 * dt)
      else s.v = Math.max(0, s.v - 0.22 * dt)
    }
    s.d = Math.min(end, s.d + s.v * dt)
    if (!S.auto && S.notes) {
      log.time = t
      log.top = Math.max(log.top, s.v * 3.6)
      if (s.v * 3.6 > limit() + 0.05) log.over += dt
      if (t >= tick && log.a.length < 4000) {
        tick += 0.2
        log.a.push([
          +t.toFixed(2),
          +s.d.toFixed(2),
          +s.x.toFixed(2),
          +s.y.toFixed(2),
          +(s.v * 3.6).toFixed(2),
          limit(),
        ])
      }
    }
    for (let a of gates)
      if (before < a.m && s.d >= a.m) {
        const way =
          Math.abs(s.x - a.x) > 1.94
            ? 'объезд'
            : s.y >= 0.34
              ? 'прыжок'
              : s.v * 3.6 <= 8.01
                ? 'медленно'
                : 'напрямую'
        log.gates.push(way)
        event(way)
        if (way === 'напрямую') {
          s.v *= 0.45
          motor = false
          note('Удар о порог · скорость снизилась')
          beep(130, 0.24)
        } else {
          note(
            way === 'прыжок' ? 'Порог пройден в прыжке' : way === 'объезд' ? 'Порог сбоку' : 'Плавный проезд',
          )
          beep(660, 0.12)
        }
      }
  }
  function finish() {
    ended = true
    held.clear()
    if (!S.order.includes(i)) S.order.push(i)
    if (S.notes) {
      if (!S.auto) log.a.push([+t.toFixed(2), end, +s.x.toFixed(2), 0, +(s.v * 3.6).toFixed(2), limit()])
      S.trips[i] = S.auto ? { auto: true } : log
    }
    S.auto = false
    S.stage = 'lab'
    save()
    beep(840, 0.33)
    panel('Станция достигнута', assignments[i], next('В лабораторию', 'arrive'))
  }
  function loop(now) {
    const dt = preTime ? (now - preTime) / 1000 : 0
    preTime = now
    if (modal.open && started && !paused && !ended) blur()
    if (started && !paused && !ended) {
      let rest = Math.min(0.25, dt)
      while (rest > 0) {
        const d = Math.min(rest, 1 / 90)
        integrate(d)
        rest -= d
      }
      $('#km').textContent = Math.round(s.v * 3.6)
      $('#lim').textContent = limit()
      $('.speed').classList.toggle('fast', !S.auto && s.v * 3.6 > limit() + 0.05)
      $('#dist').textContent = Math.ceil(end - s.d) + ' м до базы'
      $('.road progress').value = s.d
      const a = gates.find((a) => a.m > s.d)
      if (t >= alertUntil)
        msg.textContent = S.auto
          ? 'Автопилот'
          : s.v < 0.05
            ? 'Удерживай газ'
            : a && a.m - s.d < 11
              ? 'Порог через ' + Math.ceil(a.m - s.d) + ' м'
              : s.d < 13
                ? 'Через ' + Math.ceil(13 - s.d) + ' м · 12 км/ч'
                : s.v * 3.6 > limit() + 0.05
                  ? 'Снизь скорость'
                  : s.d < 40
                    ? 'Зона 12 км/ч'
                    : 'К станции'
      draw(s)
      if (s.d >= end && air < 0) finish()
    }
    if (!ended) frameID = requestAnimationFrame(loop)
  }
  const obs = new ResizeObserver(() => draw(s))
  obs.observe($('.road'))
  draw(s)
  const tid = setTimeout(() => draw(s), 250)
  if (S.auto) auto()
  else
    panel(
      'Путь до станции · 68 м',
      'На старте ровер разгоняется сам до 16 км/ч. Следи за знаками. Объедь пороги, перепрыгни или сбрось скорость до 8 км/ч.',
      next('Поехали', 'begin') + btn('На развилку', 'backHub'),
    )
  frameID = requestAnimationFrame(loop)
  cleanup = () => {
    clearTimeout(tid)
    cancelAnimationFrame(frameID)
    obs.disconnect()
    window.removeEventListener('keydown', keyFn)
    window.removeEventListener('keyup', keyFn)
    window.removeEventListener('blur', blur)
  }
}
