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
      '#29485d',
      [x - a, y],
      [x - a * 0.6, y - a * 0.85],
      [x + a * 0.48, y - a * f],
      [x + a, y - a * 0.11],
      [x + a * 0.35, y + a * 0.14],
    )
    poly(
      '#6898b8',
      [x - a * 0.6, y - a * 0.85],
      [x + a * 0.48, y - a * f],
      [x + a * 0.99, y - a * 0.11],
      [x + a * 0.08, y - a * 0.2],
    )
  }
  function sky() {
    let grad = g.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, '#07152d')
    grad.addColorStop(0.22, '#365678')
    grad.addColorStop(0.32, '#ffca9e')
    grad.addColorStop(0.4, '#84b1d0')
    grad.addColorStop(1, '#344e67')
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
      poly(['#67849d', '#425e79', '#28405a'][layer], ...pts, [w, Y + 2])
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
        g.fillStyle = '#164967'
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
        poly(chosen ? '#9ab3c6' : '#657f97', edge(-3.8, d), edge(3.8, d), edge(3.8, n), edge(-3.8, n))
        for (let sign of [-1, 1]) {
          poly(
            chosen ? '#ffb45e' : '#b6d2dd',
            edge(3.73 * sign, d),
            edge(3.83 * sign, d),
            edge(3.83 * sign, n),
            edge(3.73 * sign, n),
          )
          poly(
            '#43678785',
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
          g.fillStyle = '#30506b66'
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
  if (total() === 3) return go('choice')
  let sel = S.sequence ? 'ИПД'.indexOf(S.sequence[total()]) : S.done.findIndex((d) => !d)
  const assigned = sel
  layout(
    heading(
      'Основная база  /  ' + total() + ' из 3',
      S.sequence ? 'Маршрут ' + S.sequence : 'Куда поедем?',
      S.sequence
        ? 'Твой порядок назначен наставником. Для занятия можно перейти прямо к заданию.'
        : 'Выбери указатель. Управляй ровером, доверь путь автопилоту или сразу открой задачу.',
    ) +
      '<div class="road fork"><canvas aria-label="Три дороги к лабораториям"></canvas><div class="signs">' +
      names
        .map(
          (t, i) =>
            '<button class="sign" data-station="' +
            i +
            '" ' +
            (S.done[i] || (S.sequence && assigned !== i) ? 'disabled' : '') +
            '>' +
            ic(S.done[i] ? 'check' : glyph[i]) +
            '<span>' +
            t +
            '</span></button>',
        )
        .join('') +
      '</div></div><div class="panel row between dispatch"><div><h3 id="station"></h3><p class="muted small" id="goal"></p></div><div class="row">' +
      (S.sequence ? '' : btn('База в 3D', 'playWorld')) +
      next(S.sequence ? 'К заданию' : 'За руль', S.sequence ? 'direct' : 'ride') +
      btn(S.sequence ? 'За руль' : 'К заданию', S.sequence ? 'ride' : 'direct') +
      btn('Автопилот', 'auto') +
      '</div></div>',
  )
  const picture = roverSprite(),
    c = $('.road canvas')
  if (picture) c.insertAdjacentHTML('afterend', '<img class="forkCar" alt="Ровер" src="' + picture + '">')
  c.hidden = true
  c.style.display = 'none'
  const draw = ({ branch }) => {
    $('.fork').dataset.branch = branch
  }
  function select(n) {
    sel = n
    $$('.sign').forEach((b, i) => b.classList.toggle('on', i === n))
    $('#station').textContent = names[n]
    $('#goal').textContent = assignments[n]
    draw({ branch: n, x: 0, y: 0, d: 0 })
  }
  $$('.sign').forEach((b, i) => (b.onclick = () => select(i)))
  select(sel)

  const choose = (auto) => {
    S.i = sel
    S.auto = auto
    go('drive')
  }
  actions.direct = () => {
    S.i = sel
    S.auto = false
    go('predict')
  }
  actions.ride = () => choose(false)
  actions.auto = () => choose(true)
  const keydown = (e) => {
    if (modal.open || S.sequence) return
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
      btn('К заданию', 'quick') +
      '</div></div><div class="note">Два порога. Можно объехать сбоку, прыгнуть за 2 м до порога при 8 км/ч или проехать прямо на скорости до 8 км/ч. Знак меняет ограничение скорости при проезде. Прыжок длится ' +
      fmt(6 / G) +
      ' с, высота ' +
      fmt(9 / (2 * G)) +
      ' м.</div>',
  )
  const draw = iceTrack($('.road canvas'), i, gates),
    msg = $('#msg'),
    popup = $('.pausebox')
  function panel(title, txt, buttons) {
    popup.hidden = false
    popup.innerHTML =
      '<div><h2>' + title + '</h2><p>' + txt + '</p><div class="row">' + buttons + '</div></div>'
  }
  function event(str) {
    if (S.notes && !S.auto) log.actions.length < 1600 && log.actions.push([+t.toFixed(2), str, +s.d.toFixed(1)])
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
    panel('Пауза', 'Ровер ждёт следующей команды.', next('Продолжить', 'begin') + btn('На развилку', 'backHub'))
  }
  function auto() {
    if (ended) return
    S.auto = true
    save()
    begin()
    $$('.hold').forEach((b) => (b.disabled = true))
  }
  Object.assign(actions, {
    begin,
    pause,
    autodrive: auto,
    backHub: () => {
      S.auto = false
      go('hub')
    },
    arrive: () => go('predict'),
    quick: () => {
      S.auto = false
      go('predict')
    },
  })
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
      else if (motor) s.v = Math.min(8 / 3.6, s.v + 2.1 * dt)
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
    S.stage = 'predict'
    save()
    beep(840, 0.33)
    panel('Станция достигнута', assignments[i], next('К заданию', 'arrive'))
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
      'Стартовая тяга до 8 км/ч. Газ и тормоз отключают её. Следи за знаками. Объедь пороги, перепрыгни или сбрось скорость до 8 км/ч.',
      next('Поехали', 'begin') + btn('На развилку', 'backHub'),
    )
  frameID = requestAnimationFrame(loop)
  cleanup = () => {
    clearTimeout(tid)
    draw.dispose?.()
    cancelAnimationFrame(frameID)
    obs.disconnect()
    window.removeEventListener('keydown', keyFn)
    window.removeEventListener('keyup', keyFn)
    window.removeEventListener('blur', blur)
  }
}

function replay(i) {
  const samples = S.trips[i].a,
    n = samples.length - 1,
    end = samples[n][0]
  dialog(
    'Повтор · ' + names[i],
    '<div class="road replay"><canvas></canvas></div><div class="row between" style="margin-top:12px"><b id="rtime"></b><span class="small" id="rinfo"></span></div><input type="range" min="0" max="' +
      end +
      '" step="0.01" value="0" aria-label="Положение в записи" id="rslider"><div class="actions">' +
      btn('Пауза', 'toggleRep') +
      btn('Сначала', 'resetRep') +
      '</div><p class="muted small">Положение ровера восстановлено по журналу с интервалом 0,2 с. Для повтора используется текущая модель.</p>',
  )
  const canvas = $('.replay canvas'),
    draw = expeditionCanvas(canvas, i, roverSprite()),
    bar = $('#rslider')
  let t = 0,
    playing = true,
    prev = 0
  function update() {
    const a = clamp(Math.floor(t * 5), 0, n - 1),
      u = samples[a],
      v = samples[a + 1],
      f = clamp((t - u[0]) / (v[0] - u[0] || 0.2), 0, 1),
      val = (j) => u[j] + f * (v[j] - u[j])
    draw({ d: val(1), x: val(2), y: val(3), end: 68, gates: thresholds(i) })
    $('#rtime').textContent = fmt(t) + ' с'
    $('#rinfo').textContent =
      Math.round(val(1)) + ' м · ' + Math.round(val(4)) + ' км/ч · Высота ' + fmt(val(3)) + ' м'
    bar.value = t
    $('[data-act="toggleRep"]').textContent = playing ? 'Пауза' : 'Продолжить'
  }
  actions.toggleRep = () => {
    if (t >= end) t = 0
    playing = !playing
    update()
  }
  actions.resetRep = () => {
    t = 0
    playing = true
    update()
  }
  bar.oninput = () => {
    t = +bar.value
    playing = false
    update()
  }
  function loop(now) {
    if (!modal.open || !bar.isConnected) return
    if (playing) {
      t = Math.min(end, t + (prev ? (now - prev) / 1000 : 0))
      if (t >= end) playing = false
      update()
    }
    prev = now
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
for (let i = 0; i < 3; i++) actions['replay' + i] = () => replay(i)

// Co-ordinates in metres. The compact rover mesh keeps the track responsive on school devices.
function iceTrack(canvas, index, gates) {
  const T = THREE
  let renderer
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' })
  } catch {
    return expeditionCanvas(canvas, index, roverSprite())
  }
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(52, 1, 0.08, 210)
  let seed = 472 + index
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function texture(draw, w, h) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    draw(c.getContext('2d'), w, h)
    const tx = new T.CanvasTexture(c)
    tx.colorSpace = T.SRGBColorSpace
    return tx
  }
  scene.background = texture(
    (g, w, h) => {
      const l = g.createLinearGradient(0, 0, 0, h)
      ;[
        [0, '#061634'],
        [0.21, '#497595'],
        [0.32, '#ffcf9e'],
        [0.44, '#769ebe'],
        [1, '#9ec8e5'],
      ].forEach(([n, v]) => l.addColorStop(n, v))
      g.fillStyle = l
      g.fillRect(0, 0, w, h)
      for (let j = 0; j < 300; j++) {
        g.fillStyle = 'rgba(255,255,255,' + rand() + ')'
        g.fillRect(rand() * w, rand() * h * 0.18, 1, 1)
      }
    },
    1500,
    800,
  )
  scene.fog = new T.FogExp2(0x98b8d4, 0.017)
  scene.add(new T.HemisphereLight(0xcdeaff, 0x73849a, 2))
  const sun = new T.DirectionalLight(0xffd4ae, 2.65)
  sun.position.set(-30, 18, -15)
  scene.add(sun)
  const geo = new T.BoxGeometry(),
    mats = new Map()
  function mesh(p, g, c, x, y, z, a, b, d) {
    if (!mats.has(c))
      mats.set(
        c,
        typeof c === 'object'
          ? c
          : new T.MeshStandardMaterial({ color: c, roughness: 0.76, flatShading: true }),
      )
    const o = new T.Mesh(g, mats.get(c))
    p.add(o)
    o.position.set(x, y, z)
    o.scale.set(a, b, d)
    return o
  }
  const box = (p, c, ...rest) => mesh(p, geo, c, ...rest)
  const stone = new T.DodecahedronGeometry(1),
    ice = new T.ConeGeometry(1, 1, 6),
    sphere = new T.SphereGeometry(1, 20, 12)
  const ground = texture(
    (g, w, h) => {
      g.fillStyle = '#aac5db'
      g.fillRect(0, 0, w, h)
      for (let i = 0; i < 6800; i++) {
        g.fillStyle = rand() > 0.4 ? '#fff2' : '#06396611'
        g.fillRect(rand() * w, rand() * h, rand() * 8, rand() * 3)
      }
    },
    512,
    512,
  )
  ground.wrapS = ground.wrapT = T.RepeatWrapping
  ground.repeat.set(20, 24)
  box(scene, new T.MeshStandardMaterial({ map: ground }), 0, -0.09, -42, 160, 0.16, 184)
  for (const side of [-1, 1]) {
    for (let j = 0; j < 36; j++) {
      let x = (9 + rand() * 32) * side,
        z = 7 - rand() * 134,
        h = 3 + rand() * 14
      mesh(scene, ice, j % 2 ? 0x44769e : 0x8eb5d6, x, h * 0.33 - 2, z, 4 + rand() * 9, h, 7).rotation.z =
        rand() * 0.57 - 0.26
    }
    for (let j = 0; j < 80; j++) {
      let r = rand() ** 3 * 1.45 + 0.11
      mesh(
        scene,
        stone,
        j % 3 ? 0x35546d : 0xd5e6ef,
        side * (4.9 + rand() * 6),
        -0.08,
        -rand() * 94,
        r * 1.7,
        r,
        r * 1.25,
      ).rotation.y = rand() * 3
    }
    for (let j = 0; j < 16; j++) {
      box(scene, 0x263546, side * 4.1, 0.42, -j * 5, 0.09, 0.84, 0.09)
      box(scene, 0xff6615, side * 4.1, 0.89, -j * 5, 0.16, 0.34, 0.16)
    }
    box(scene, 0xf58637, side * 3.81, 0.01, -35, 0.09, 0.024, 86)
    box(scene, 0x8aa7bd, side * 0.83, 0.005, -35, 0.33, 0.012, 87)
  }
  for (let j = 0; j < 22; j++) box(scene, 0xf8fbff, 0, 0.014, -j * 3.6, 0.097, 0.02, 1.65)
  for (const gate of gates)
    for (let j = 0; j < 10; j++)
      box(scene, j % 2 ? 0x151f25 : 0xffbe30, gate.x + (j - 4.5) * 0.29, 0.17, -gate.m, 0.29, 0.34, 0.34)
  for (const [z, v] of [
    [13, 12],
    [40, 20],
  ]) {
    box(scene, 0x364960, 3.53, 1.1, -z, 0.065, 2.2, 0.065)
    const tex = texture(
      (g) => {
        g.fillStyle = '#ee472b'
        g.beginPath()
        g.arc(128, 128, 126, 0, 7)
        g.fill()
        g.fillStyle = 'white'
        g.beginPath()
        g.arc(128, 128, 106, 0, 7)
        g.fill()
        g.fillStyle = '#0b1439'
        g.font = 'bold 124px Arial'
        g.textAlign = 'center'
        g.fillText(v, 128, 169)
      },
      256,
      256,
    )
    mesh(
      scene,
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({ map: tex, transparent: true }),
      3.53,
      2.2,
      -z,
      1.3,
      1.3,
      1,
    )
  }
  for (let j = -1; j <= 1; j++) {
    mesh(scene, sphere, 0xe6eef7, j * 9, 0, -79, 6, 5, 6)
    box(scene, 0xfe6e2d, j * 9, 1.72, -73.63, 3.4, 3.5, 0.4)
    box(scene, 0x142135, j * 9, 1.47, -73.39, 2.8, 3, 0.29)
    box(scene, 0xd55a22, j * 9, 6, -79, 0.22, 4, 0.22)
    box(scene, 0xffbe33, j * 9, 8, -79, 0.29, 0.54, 0.28)
  }
  const bot = new T.Group(),
    accent = colors[S.art.color],
    wheels = []
  scene.add(bot)
  const wheel = new T.CylinderGeometry(1, 1, 1, 18),
    rubber = 0x121a22
  const r = 0.205 * sizes[S.eng.w]
  for (let side of [-1, 1])
    for (let z of [-0.52, 0, 0.52]) {
      const wh = new T.Group()
      bot.add(wh)
      wh.position.set(0.585 * side, r, z)
      wheels.push(wh)
      mesh(wh, wheel, rubber, 0, 0, 0, r, 0.23, r).rotation.z = Math.PI / 2
      mesh(wh, wheel, accent, side * 0.121, 0, 0, r * 0.52, 0.013, r * 0.52).rotation.z = Math.PI / 2
      for (let j = 0; j < 6; j++)
        box(wh, 0x273546, 0, 0, 0, 0.248, r * 2.09, 0.05).rotation.x = (j * Math.PI) / 6
      box(bot, 0x3a4c5f, side * 0.46, r + 0.08, z, 0.27, 0.15, 0.075)
    }
  const body = new T.Group()
  bot.add(body)
  body.position.y = r + S.eng.h * 0.04
  box(body, 0x19202d, 0, 0.065, 0, 0.94, 0.28, 1.08)
  box(body, accent, 0, 0.244, 0, 1.08, 0.124, 1.3)
  box(body, 0xf4f8ff, 0, 0.38, 0, 1.03, 0.2, 1.26)
  for (const side of [-1, 1])
    box(body, new T.MeshBasicMaterial({ color: 0xff4b18 }), 0.37 * side, 0.38, 0.64, 0.21, 0.061, 0.03)
  for (let k = 0; k < 6; k++) box(body, 0x254a6b, (k - 2.5) * 0.135, 0.49, 0.19, 0.127, 0.023, 0.68)
  box(body, 0x3a4658, -0.08, 0.8, -0.29, 0.072, 0.69, 0.072)
  box(body, 0xf3f8fb, -0.08, 1.11, -0.29, 0.51, 0.18, 0.21)
  box(body, accent, -0.08, 1.11, -0.17, 0.31, 0.118, 0.034)
  box(body, rubber, 0.41, 0.94, 0.35, 0.029, 1.15, 0.029)
  if (S.art.pixels.length)
    mesh(
      body,
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({ map: settings().badge, side: T.DoubleSide }),
      0.62,
      1.29,
      0.35,
      0.43,
      0.43,
      1,
    )
  const sh = mesh(
    scene,
    new T.CircleGeometry(1, 28),
    new T.MeshBasicMaterial({ color: 0x122e48, transparent: true, opacity: 0.59 }),
    0,
    0.038,
    0,
    0.79,
    0.95,
    1,
  )
  sh.rotation.x = -Math.PI / 2
  let last = '',
    d = 0
  function render(s) {
    const width = canvas.clientWidth,
      height = canvas.clientHeight,
      dim = width + ',' + height
    if (!width || !height) return
    if (dim !== last) {
      last = dim
      renderer.setPixelRatio(Math.min(1.35, devicePixelRatio, 1260 / width))
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    bot.position.set(s.x, s.y, -s.d)
    bot.rotation.z = -s.roll
    bot.rotation.y = -s.roll * 1.2
    sh.position.set(s.x + 0.11, 0.038, -s.d + 0.04)
    sh.material.opacity = 0.55 - 0.27 * s.y
    for (const w of wheels) w.rotation.x -= (s.d - d) / r
    d = s.d
    const back = 4.55 + Math.max(0, 1.42 - camera.aspect) * 1.5
    camera.position.set(s.x * 0.8, 2.42 + s.y * 0.38, -s.d + back)
    camera.lookAt(s.x * 0.69, 0.78 + s.y * 0.29, -s.d - 3.55)
    renderer.render(scene, camera)
  }
  render.dispose = () => {
    for (let m of mats.values()) {
      m.map?.dispose()
      m.dispose()
    }
    scene.traverse((o) => o.geometry?.dispose())
    scene.background.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }
  return render
}
