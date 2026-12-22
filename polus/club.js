// Shared renderer for the club, the exhibition hall and the twist puzzle.
function Stage(canvas) {
  const T = THREE,
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(40, 1, 0.035, 160)
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!gl) return null
  const ren = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
  ren.setPixelRatio(Math.min(devicePixelRatio, 1.8))
  const event = new AbortController()
  const on = (el, k, f) => el.addEventListener(k, f, { signal: event.signal })
  const add = (p, o, x = 0, y = 0, z = 0) => {
    p.add(o)
    o.position.set(x, y, z)
    return o
  }
  const group = (p, ...xyz) => add(p, new T.Group(), ...xyz)
  const mat = (color, light = false) =>
    light
      ? new T.MeshBasicMaterial({ color })
      : new T.MeshStandardMaterial({ color, roughness: 0.49, metalness: 0.18 })
  const mesh = (p, g, c, ...xyz) => add(p, new T.Mesh(g, typeof c === 'string' ? mat(c) : c), ...xyz)
  const box = (p, c, x, y, z, w, h, d, r = 0) =>
    mesh(p, r ? new T.RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d), c, x, y, z)
  const disc = (p, c, x, y, z, r, h, r2 = r) => mesh(p, new T.CylinderGeometry(r, r2, h, 64), c, x, y, z)
  const ring = (p, c, x, y, z, r, b = 0.02) => {
    let q = mesh(p, new T.TorusGeometry(r, b, 8, 88), c, x, y, z)
    q.rotation.x = Math.PI / 2
    return q
  }
  const sun = add(scene, new T.DirectionalLight(0xfff2dd, 2.7), 4, 7, 3)
  scene.add(new T.HemisphereLight(0xe8f3ff, 0xffc9bd, 1.6))
  add(scene, new T.DirectionalLight(0x7dcdff, 2.9), -3, 5, -5)
  let frame = 0,
    alive = true,
    draw,
    dirty = true
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (w && h) {
      ren.setSize(w, h, false)
      cam.aspect = w / h
      cam.updateProjectionMatrix()
      dirty = true
    }
  }
  const ro = new ResizeObserver(resize)
  ro.observe(canvas)
  resize()
  function loop(ms) {
    if (!alive) return
    frame = requestAnimationFrame(loop)
    if (!document.hidden && draw && (draw(ms * 0.001) || dirty)) {
      ren.render(scene, cam)
      dirty = false
    }
  }
  function release(p) {
    const all = new Set()
    p.traverse((o) => {
      if (o.geometry) all.add(o.geometry)
      if (o.material) {
        if (o.material.map) all.add(o.material.map)
        all.add(o.material)
      }
    })
    all.forEach((o) => o.dispose?.())
    p.removeFromParent()
  }
  function orbit(yaw, tilt, zoom = 1) {
    const view = { yaw, tilt, zoom }
    let drag
    on(canvas, 'pointerdown', (e) => {
      drag = [e.pointerId, e.clientX, e.clientY]
      canvas.setPointerCapture(e.pointerId)
    })
    on(canvas, 'pointermove', (e) => {
      if (drag?.[0] !== e.pointerId) return
      view.yaw -= (e.clientX - drag[1]) * 0.009
      view.tilt = clamp(view.tilt + (e.clientY - drag[2]) * 0.009, 0.03, 1.52)
      drag = [e.pointerId, e.clientX, e.clientY]
      dirty = true
    })
    on(canvas, 'lostpointercapture', () => (drag = null))
    on(canvas, 'wheel', (e) => {
      e.preventDefault()
      view.zoom = clamp(view.zoom * Math.exp(-e.deltaY * 0.001), 0.55, 2.5)
      dirty = true
    })
    return view
  }
  function look(v, d, x = 0, y = 0, z = 0) {
    let r = (d / v.zoom) * Math.max(1, 1 / cam.aspect),
      a = Math.cos(v.tilt) * r
    cam.position.set(x + a * Math.sin(v.yaw), y + r * Math.sin(v.tilt), z + a * Math.cos(v.yaw))
    cam.lookAt(x, y, z)
  }
  return {
    T,
    scene,
    cam,
    ren,
    group,
    add,
    mesh,
    mat,
    box,
    disc,
    ring,
    on,
    orbit,
    look,
    release,
    run(fn) {
      draw = fn
      frame = requestAnimationFrame(loop)
    },
    dispose() {
      alive = false
      cancelAnimationFrame(frame)
      event.abort()
      ro.disconnect()
      release(scene)
      ren.dispose()
      ren.forceContextLoss?.()
    },
  }
}
const Club = (() => {
  const spots = [
    [-14.5, -10.5, 0.81, Logbook.club, '?', '#ffe578'],
    [38, 4.2, -1.37, 'ИГРОВАЯ', '07', '#79f9da'],
    [-11, 24, 2.13, 'ГАЛЕРЕЯ', '✦', '#f5bcfa'],
  ]
  const doors = spots.map(([x, z, r]) => [x + Math.sin(r) * 4, z + Math.cos(r) * 4])
  const door = doors[0]
  const quiz = [
    [
      9,
      'Луноход',
      'Один оборот колеса даёт 2 метра пути. На рыхлом грунте каждый оборот теряет полметра. Сколько проедем за 4 оборота?',
      ['4 м', '6 м', '8 м'],
      1,
      'За оборот остаётся 1,5 метра. Четыре таких отрезка дают 6 метров.',
    ],
    [
      17,
      'Макет в технопарке',
      'Два моста выдержали по три книги. Как узнать, у какого прочнее именно форма?',
      ['Сделать один мост толще', 'Поменять материал', 'Взять одинаковые листы и менять только изгиб'],
      2,
      'Если материал, длина пролёта и нагрузка одинаковы, можно сравнить влияние формы.',
    ],
    [
      18,
      'Игра в имитацию',
      'За перегородкой человек и программа. Нужно понять, кто есть кто, только по ответам. Как убрать подсказку от голоса?',
      ['Обмениваться сообщениями', 'Выключить свет', 'Попросить ответить хором'],
      0,
      'Текст скрывает голос. Остаётся сравнить, как собеседники ведут разговор.',
    ],
    [
      19,
      'Шахматная программа',
      'У программы три возможных хода. На каждый у соперника четыре ответа. Сколько пар «ход — ответ» надо рассмотреть?',
      ['7', '12', '16'],
      1,
      'Для каждой из трёх веток есть ещё четыре. Всего 3 × 4 = 12 пар.',
    ],
    [
      22,
      'Проверка уравнения',
      'В задаче есть выражение 8 sin² x. Известно, что sin x = ½. Чему равно выражение?',
      ['2', '4', '16'],
      0,
      'Сначала возведи половину в квадрат. Четверть от восьми равна двум.',
    ],
    [
      24,
      '3D-сканирование и ИИ',
      'Чат-бот предлагает распечатать отсканированную деталь. Как до печати убедиться, что масштаб сохранён?',
      ['Увеличить картинку', 'Спросить бота ещё раз', 'Сверить размер детали и модели'],
      2,
      'Измерь один и тот же участок на оригинале и в модели. Проверь единицы измерения.',
    ],
  ]
  function clean(x) {
    let answers = []
    for (const n of Array.isArray(x?.answers) ? x.answers.slice(0, quiz.length) : []) {
      if (![0, 1, 2].includes(n)) break
      answers.push(n)
    }
    return { answers, next: !!x?.next && answers.length > 0 }
  }
  function place(w) {
    for (const [x, z, rot, title, sign, tint] of spots) {
      const p = w.group(w.scene, x, Basin.ground(x, z), z)
      p.rotation.y = rot
      const glow = w.paint(tint, true)
      if (sign === '07') {
        Pulse.monument(w, p)
        w.obstacles.push({x,z,r:3.15})
        continue
      }
      const wall = sign === '?' ? '#7249ae' : '#ab694e'
      w.cyl(p, '#1e2444', 0, 1.52, 0, 2.79, 3.68)
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8,
          q = w.group(p, 2.76 * Math.sin(a), 1.74, 2.76 * Math.cos(a))
        q.rotation.y = a
        w.box(q, i % 2 ? wall : sign==='?'?'#3d3776':'#50334c', 0, 0, 0, 1.045, 3.25, 0.29, 0.08)
        w.box(q, glow, 0.48, 0.51, 0.18, 0.044, 1.72, 0.04)
      }
      w.cyl(p, '#e6ded9', 0, 3.43, 0, 3.15, 0.36)
      w.cyl(p, glow, 0, 3.26, 0, 3.09, 0.075)
      w.cyl(p, wall, 0, 3.91, 0, 0.78, 0.65, 'y', 3.66)
      w.box(p, '#151b3c', 0, 1.43, 2.76, 2.45, 3.02, 0.51, 0.15)
      for (let s of [-1, 1]) w.box(p, glow, s, 1.46, 3.04, 0.048, 2.86, 0.044)
      w.label(p, 0, 3.41, 3.23, sign==='?'?4.7:3.83, 0.76, title, '#261947', tint)
      w.label(p, 0, 1.72, 3.04, 1.35, 1.36, sign, tint, '#151b3c')
      if (S.six) {
        const status=Logbook.station(sign==='?'?7:9)
        w.label(p,0,.75,3.05,2.08,.44,status.sign,status.ready?'#75ffc8':tint,'#151b3c')
      }
      w.gleam(p, 0, 3, 3.33, '#ffe36d', 1.25)
      w.batch(p)
      w.obstacles.push({ x, z, r: 3.05 })
    }
  }
  function table(canvas, state) {
    const a = Stage(canvas)
    if (!a) {
      canvas.hidden = true
      return
    }
    const { T, scene, mat, mesh, disc, ring, group, box } = a
    const pi = Math.PI,
      tau = 2 * pi,
      yellow = mat('#ffce55', true),
      ice = mat('#5ef4f8', true),
      dark = '#151e44'
    const view = a.orbit(-0.47, 0.78)
    disc(scene, '#19274d', 0, -0.73, 0, 8, 0.25)
    for (const r of [2.73, 2.78, 3.94]) ring(scene, ice, 0, -0.59, 0, r, 0.012)
    for (let i = 0; i < 22; i++) {
      let p = group(scene)
      p.rotation.y = (i * tau) / 22
      box(p, i % 2 ? '#181f4d' : '#27365c', 0, 1.1, -5.5, 1.49, 4.7, 0.2, 0.09)
      box(p, i % 3 ? ice : yellow, 0.63, 1, -5.32, 0.038, 2.95, 0.05)
      for (let k = 0; k < 4; k++) box(p, '#624da2', 0, 2 - k * 0.18, -5.31, 0.74, 0.08, 0.08)
    }
    for (const y of [-0.25, 2.76]) ring(scene, yellow, 0, y, 0, 5.26, 0.043)
    disc(scene, '#27396b', 0, -0.2, 0, 1.3, 0.91, 1.04)
    disc(scene, dark, 0, 0.27, 0, 2.33, 0.33)
    for (const y of [0.12, 0.39]) ring(scene, yellow, 0, y, 0, 2.34, 0.029)
    const disk = document.createElement('canvas')
    disk.width = disk.height = 1024
    const g = disk.getContext('2d'),
      map = new T.CanvasTexture(disk)
    map.colorSpace = T.SRGBColorSpace
    mesh(
      scene,
      new T.PlaneGeometry(4.58, 4.58),
      new T.MeshBasicMaterial({ map, transparent: true }),
      0,
      0.455,
      0,
    ).rotation.x = -pi / 2
    let last = '',
      angle = 0,
      target = 0,
      prev = 0
    function paint() {
      let i = state.i,
        k = state.answers.length
      g.clearRect(0, 0, 1024, 1024)
      for (let j = 0; j < 6; j++) {
        const a = (j * tau) / 6 - pi / 2
        g.beginPath()
        g.moveTo(512, 512)
        g.arc(512, 512, 506, a - pi / 6 + 0.012, a + pi / 6 - 0.012)
        g.closePath()
        g.fillStyle =
          j < k
            ? state.answers[j] === quiz[j][4]
              ? '#198478'
              : '#7d4f90'
            : j === i
              ? '#158eae'
              : j % 2
                ? '#2c295f'
                : '#273b77'
        g.fill()
        g.fillStyle = '#fff'
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.font = 'bold 101px Arial'
        g.fillText('0' + (j + 1), 512 + Math.cos(a) * 376, 512 + Math.sin(a) * 376)
        for (let u = -3; u <= 3; u++) {
          g.beginPath()
          g.arc(512 + Math.cos(a + u * 0.118) * 468, 512 + Math.sin(a + u * 0.118) * 468, u ? 4 : 10, 0, tau)
          g.fill()
        }
      }
      map.needsUpdate = true
    }
    for (let j = 0; j < 6; j++) {
      const p = group(scene)
      p.rotation.y = ((j + 0.5) * tau) / 6
      disc(p, dark, 0, -0.21, -2.94, 0.42, 0.76)
      disc(p, '#a479ea', 0, 0.16, -2.94, 0.43, 0.13)
      box(p, '#544385', 0, 0.52, -3.26, 0.86, 0.95, 0.24, 0.11)
      box(p, ice, 0, 0.77, -3.13, 0.52, 0.043, 0.023)
    }
    const pointer = group(scene)
    disc(pointer, dark, 0, 0.53, 0, 0.61, 0.14)
    ring(pointer, ice, 0, 0.612, 0, 0.51)
    disc(pointer, '#e94a36', 0, 0.83, 0, 0.21, 0.46, 0.43)
    disc(pointer, yellow, 0, 1.11, 0, 0.16, 0.13)
    box(pointer, yellow, 0, 0.675, -0.89, 0.123, 0.076, 1.02, 0.033)
    const tip = mesh(pointer, new T.ConeGeometry(0.18, 0.41, 6), yellow, 0, 0.68, -1.27)
    tip.rotation.x = -pi / 2
    a.run((t) => {
      let key = state.i + '/' + state.answers.length
      const dt = Math.min(0.1, t - prev)
      prev = t
      if (key !== last) {
        if (last && state.i < 6 && last.split('/')[0] !== String(state.i))
          target = angle - ((((angle + (state.i * tau) / 6) % tau) + tau) % tau) - tau
        if (!last || reduce) angle = target = (-Math.min(state.i, 5) * tau) / 6
        last = key
        paint()
      }
      let moving = Math.abs(angle - target) > 0.001
      angle += (target - angle) * (1 - Math.exp(-5.3 * dt))
      pointer.rotation.y = angle
      a.look(view, 9.27, 0, 0.45, 0)
      const changed = canvas.dataset.key !== key
      canvas.dataset.key = key
      return moving || changed
    })
    return a
  }
  let back = 'home'
  function open(from) {
    back = from
    go('club')
  }
  function screen() {
    const x = S.six || {},
      c = (x.club = clean(x.club))
    const state = { answers: c.answers, i: c.next ? c.answers.length : Math.max(0, c.answers.length - 1) }
    root.innerHTML = `<main class="ws salon"><header class="wbar"><button class="wPuck" id="cbBack" aria-label="Назад">${ic('back')}</button><b>${Logbook.club}</b><span id="cbScore"></span></header><div class="cbLayout"><div class="cbArt"><div class="sceneTag12">${ic("flip")} Поверни стол</div><canvas aria-label="Стол на шесть секторов. Тяни для обзора." id="cbBoard"></canvas></div><section id="cbQuestion" aria-live="polite"></section></div></main>`
    const a = table($('#cbBoard'), state),
      ctl = new AbortController(),
      audio = suitAudio()
    window.scrollTo(0,0)
    $('#cbBack').onclick = () => go(back)
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape') go(back)
      },
      { signal: ctl.signal },
    )
    cleanup = () => {
      a?.dispose()
      ctl.abort()
      audio.dispose()
    }
    function render(focus = false) {
      const i = state.i,
        ans = c.answers[i],
        q = quiz[i],
        score = c.answers.filter((v, n) => quiz[n][4] === v).length
      $('#cbScore').textContent = 'Верно · ' + score + ' / 6'
      const div = $('#cbQuestion')
      div.innerHTML = q
        ? `<div class="wtag">Вопрос ${i + 1} / 6 &nbsp; · &nbsp; ${q[1]}</div><div class="questTrack">${quiz.map((row,k)=>`<i class="${k===i&&ans==null?'here':c.answers[k]==null?'':c.answers[k]===row[4]?'passed':'missed'}"></i>`).join('')}</div><h1>${q[2]}</h1><div class="cbAnswers">${q[3].map((s, n) => `<button data-ans="${n}" ${ans == null ? '' : 'disabled'} class="${ans == null ? '' : n === q[4] ? 'yes' : n === ans ? 'no' : ''}"><b>${'АБВ'[n]}</b>${s}${ans != null && n === q[4] ? ic('check') : ''}</button>`).join('')}</div>${ans == null ? '' : `<p><b>${ans === q[4] ? 'Точно!' : 'Разберёмся.'}</b> ${q[5]}</p><button id="cbNext" class="wMain">${i === 5 ? 'Итоги' : 'Следующий вопрос'}${ic('right')}</button>`}`
        : `<div class="wtag">${Logbook.club}</div><h1>${score} из 6 верно</h1><p>Какой вопрос ты предложил бы другой команде?</p><button id="cbExit" class="wMain">Вернуться</button> <button id="cbReplay">Ещё раз</button>`
      div.onclick = (e) => {
        let b = e.target.closest('button')
        if (!b || b.disabled) return
        audio.unlock()
        if (b.dataset.ans != null && ans == null) {
          c.answers.push(+b.dataset.ans)
          c.next = false
          audio.cue(+b.dataset.ans === q[4] ? 'ping' : 'step')
        } else if (b.id === 'cbNext') {
          state.i++
          c.next = true
          audio.cue('link')
        } else if (b.id === 'cbExit') return go(back)
        else if (b.id === 'cbReplay') {
          state.i = 0
          c.answers.length = 0
          c.next = false
        } else return
        save()
        render(true)
      }
      if (focus) div.querySelector('button:not(:disabled)')?.focus({ preventScroll: true })
    }
    render()
  }
  document.addEventListener('DOMContentLoaded', () => {
    if (new URLSearchParams(location.search).get('club') === '1') open(S.stage === 'new' ? 'home' : 'hub')
  })
  return { door, doors, open, screen, place, clean }
})()
