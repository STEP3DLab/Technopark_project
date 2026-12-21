// Post-course workshop. The course record remains the source for the report and all follow-up measures.
const Outpost = (() => {
  const T = THREE,
    V = (...p) => new T.Vector3(...p)
  const accents = ['#ff9b63', '#69e5ff', '#e3b5ff']
  const labels = ['Ровер', 'Доставка льда', 'Зарядная станция']
  let focus = -1,
    arrival = null,
    demo = null,
    comparison = false,
    bearing = 0
  const open = () => !!demo || (!S.six && !!S.finish && S.done.every(Boolean))
  const blank = () => ({ night: false, installed: [null, null, null], drafts: [null, null, null] })
  function grade(i, v) {
    if (!v) return null
    const valid = (x, hi) => Number.isInteger(x) && x >= 0 && x <= hi
    if (i === 0) {
      const { w, h, d } = v
      if (!valid(w, 2) || !valid(h, 2) || !valid(d, 1)) return null
      const gap = 8 + w * 3 + h * 4,
        cost = 65 + 12 * w + 7 * h + 17 * d
      return { w, h, d, gap, cost, score: +(gap >= 15) + d + (cost <= 102) }
    }
    if (i === 1) {
      if (
        !Array.isArray(v.cmd) ||
        v.cmd.length > 18 ||
        !v.cmd.every((b) => Array.isArray(b) && b.length === 2 && valid(b[0], 3) && valid(b[1], 4) && b[1] > 0)
      )
        return null
      const cmd = v.cmd.map(([d, n]) => [d, n])
      const { route, failed, pick } = Restart.pathFor({ cmd })
      const pos = route.at(-1),
        bag = pick >= 0
      return { cmd, bag, pos, score: !failed && pos === 4 && bag ? (cmd.length <= 6 ? 3 : 2) : +bag }
    }
    const { pixels, ink, bg } = v
    if (
      !Array.isArray(pixels) ||
      pixels.length > 49 ||
      new Set(pixels).size !== pixels.length ||
      !pixels.every((x) => valid(x, 48)) ||
      !valid(ink, 7) ||
      !valid(bg, 7)
    )
      return null
    const free = pixels.every((j) => j >= 7 && j < 42 && j % 7 !== 0 && j % 7 !== 6)
    const ratio = contrast(inks[ink], inks[bg])
    return {
      pixels: pixels.slice(),
      ink,
      bg,
      ratio,
      free,
      score: +free + +(ratio >= 3) + +(pixels.length >= 6 && pixels.length <= 22),
    }
  }
  const passes = (i, v) => !!v && v.score >= (i === 1 ? 2 : 3)
  function clean(raw) {
    const data = blank()
    data.night = raw?.night === true
    for (let i = 0; i < 3; i++) {
      const item = grade(i, raw?.installed?.[i])
      if (passes(i, item)) data.installed[i] = item
      data.drafts[i] = grade(i, raw?.drafts?.[i])
    }
    return data
  }
  function data() {
    if (demo) return demo
    if (!S.base7) S.base7 = blank()
    return S.base7
  }
  function activeState(parts, ok) {
    if (open())
      data().installed.forEach((v, i) => {
        if (v) {
          parts[i] = v
          ok[i] = true
        }
      })
    return { parts, ok, count: ok.filter(Boolean).length }
  }
  function visit(i = -1, notice = null) {
    if (!open()) return actions.start()
    focus = i
    arrival = notice
    comparison = false
    bearing = 0
    go('outpost')
  }
  function showcase() {
    if (!guest || S.stage !== 'new') return
    // Only examples of physical equipment. No answers, results or profile are created.
    demo = clean({
      night: true,
      installed: [
        { w: 1, h: 1, d: 1 },
        {
          cmd: [
            [1, 1],
            [0, 3],
            [1, 2],
            [0, 1],
            [1, 1],
          ],
        },
        { pixels: [11, 12, 17, 18, 23, 24, 25, 26, 31, 32, 37, 38], ink: 1, bg: 3 },
      ],
    })
    visit()
  }
  function leaveDemo(where = 'home') {
    const night = demo.night
    demo = null
    comparison = false
    data().night = night
    go(where)
  }
  function edit(i) {
    if (!open() || ![0, 1, 2].includes(i)) return
    if (!HangarUI.handles('lab')) return toast('Для повторных испытаний включи 3D-графику в браузере.')
    focus = i
    go('refit')
  }
  function session() {
    if (!open() || focus < 0) return go('home')
    const i = focus,
      state = fresh(),
      current = Restart.work().parts[i]
    state.avatar = { ...S.avatar }
    state.sequence = ''
    state.quick = true
    state.i = i
    const val = grade(i, data().drafts[i] || current || [S.eng, S.code, S.art][i])
    if (val) {
      if (i === 0) Object.assign(state.eng, { w: val.w, h: val.h, d: val.d })
      if (i === 1) state.code.cmd = val.cmd
      if (i === 2) Object.assign(state.art, { ink: val.ink, bg: val.bg, pixels: val.pixels })
    }
    const read = () => grade(i, [state.eng, state.code, state.art][i])
    function store() {
      data().drafts[i] = read()
      save()
    }
    function install() {
      const v = read()
      if (!passes(i, v) || !state.ready3[i]) return
      const before = Restart.work()
      data().installed[i] = v
      data().drafts[i] = null
      save()
      const connected = Restart.work().count === 3 && before.count === 2
      visit(i, { connected, label: before.ok[i] ? 'Изменения на базе' : labels[i] + ' · в сети' })
    }
    return HangarUI.start('lab', {
      state,
      store,
      install,
      passes: () => passes(i, read()),
      leave: () => visit(i),
    })
  }
  function revert(i, draft = false) {
    const a = data(),
      items = draft ? a.drafts : a.installed
    if (!items[i]) return
    items[i] = null
    save()
  }
  function description(i, part, ok) {
    if (!part)
      return [
        'Подними кузов и подбери колёса для каменистой дороги.',
        'Покажи роботу путь от старта до льда и флага.',
        'Нарисуй знак, который будет видно издалека.',
      ][i]
    if (i === 0) return `Просвет ${part.gap} см · ${part.d ? '6×6' : '6×4'} · Расход ${part.cost} из 102`
    if (i === 1) {
      const { route, pick, failed } = Restart.pathFor(part)
      return `Шагов — ${route.length - 1} · ${ok ? 'Груз доставлен' : failed ? 'Путь прерван' : pick < 0 ? 'Нужно забрать лёд' : 'Найди флаг'}`
    }
    return `Клеток — ${part.pixels.length} · Контраст ${fmt(contrast(inks[part.ink], inks[part.bg]))} к 1`
  }
  function screen() {
    if (!open()) return go('home')
    const viewBefore = comparison
    const actual = Restart.work(),
      config = data(),
      notice = arrival
    const state = viewBefore ? { parts: arr(null), ok: arr(false), count: 0 } : actual
    const back = () => (demo ? leaveDemo() : go('result'))
    const backLabel = demo ? 'На главную' : 'К отчёту'
    arrival = null
    const calm = S.calm ?? reduce,
      signal = new AbortController()
    const on = (o, k, f, props = {}) => o.addEventListener(k, f, { ...props, signal: signal.signal })
    root.innerHTML = `<main id="base7">
   <canvas id="baseVista" aria-label="Панорама базы. Потяни, чтобы повернуть камеру."></canvas>
   <div class="horizon7"></div>
   <header><button class="lens7" id="toLog" title="${backLabel}" aria-label="${backLabel}">${ic('back')}</button><div><small>ПОЛЮС–7</small><h1>${demo ? 'Демо' : 'Моя база'}</h1></div>
   <button id="day7"></button><button class="lens7" id="baseSound" aria-label="Звук"></button></header>
   <div id="baseWait">Проверяем связь с базой…</div>
   <div id="baseFocus" aria-hidden="true"></div>
   ${actual.parts.some(Boolean) ? `<div id="time7" role="group" aria-label="Сравнить вид базы"><button data-era="0" aria-pressed="${viewBefore}">После бури</button><button data-era="1" aria-pressed="${!viewBefore}">Сейчас</button></div>` : ''}
   <div id="basePulse" role="status"></div>
   <section id="baseDeck">
   <div id="baseHeader"><small id="baseOnline"></small><button id="overview7">Общий вид</button></div>
   <div id="baseRows"></div>
   <div id="baseInfo"></div>
   <div class="baseMain"><button id="primary7"></button><button id="walk7">${ic('up')} ${demo ? 'К игре' : 'На Марс'}</button></div>
   </section></main>`
    window.scrollTo(0, 0)
    const node = $('#base7'),
      canvas = $('#baseVista'),
      zone = $('#baseFocus'),
      audio = suitAudio()
    let disposed = false,
      raf = 0,
      w,
      renderer,
      base,
      car,
      pilot,
      t = 0,
      last = 0,
      turn = bearing,
      pan = null,
      speed = 0,
      auto = 0,
      scale = 1,
      night = +config.night
    let dragged = false,
      noticeUntil = 0,
      slow = 0,
      opening = !!notice?.connected && !calm
    const ready = () => !(disposed || modal.open)
    function announce(str) {
      const e = $('#basePulse')
      e.textContent = str
      e.classList.add('visible')
      noticeUntil = t + 3.45
    }
    function sound() {
      $('#baseSound').innerHTML = ic(audio.enabled() ? 'sound' : 'muted')
      $('#baseSound').setAttribute('aria-pressed', audio.enabled())
    }
    function daylight() {
      $('#day7').innerHTML = config.night ? 'Включить день' : 'Включить ночь'
      $('#day7').setAttribute('aria-pressed', config.night)
    }
    function drawUI() {
      sound()
      daylight()
      const index = focus,
        full = state.count === 3
      const tag = (i) =>
        viewBefore
          ? 'Резерв'
          : config.drafts[i]
            ? 'Черновик'
            : state.ok[i]
              ? 'В сети'
              : state.parts[i]
                ? 'Нужен ремонт'
                : 'Резерв'
      $('#baseOnline').textContent = full ? 'Все системы в сети' : `Систем в сети · ${state.count} / 3`
      $('#overview7').disabled = index < 0
      $('#baseRows').innerHTML = labels
        .map(
          (label, i) =>
            `<button class="module7" aria-pressed="${index === i}" data-bay="${i}" style="--module7:${accents[i]}"><i>${ic(glyph[i])}</i><span><b>${label}</b><small>${tag(i)}</small></span><em class="${state.ok[i] ? 'done7' : ''}">${ic(state.ok[i] ? 'check' : 'right')}</em></button>`,
        )
        .join('')
      $('#baseInfo').innerHTML =
        index < 0
          ? `<p>${demo ? 'Демо без сохранения. Выбери систему и измени её.' : full ? 'Выбери систему, чтобы изменить её.' : 'Выбери систему для ремонта. Первые результаты останутся в отчёте.'}</p>`
          : `<p>${description(index, state.parts[index], state.ok[index])}</p><div>${config.drafts[index] ? '<button id="discard7">Убрать черновик</button>' : ''}${config.installed[index] ? '<button id="undo7">Исходный вариант</button>' : ''}</div>`
      const main = $('#primary7')
      main.textContent =
        index < 0
          ? full
            ? 'Финал'
            : 'К ремонту'
          : config.drafts[index]
            ? 'Продолжить'
            : state.ok[index]
              ? 'Изменить'
              : 'Починить'
      if (index < 0 && full) main.innerHTML = ic('play') + ' Финал'
      main.onclick = () =>
        index < 0 ? (full ? Restart.play(3, true) : select(state.ok.indexOf(false))) : edit(index)
      if (viewBefore) {
        $('#baseInfo').innerHTML =
          '<p>' +
          [
            'Ровер не может пройти каменистый участок.',
            'Робот ждёт команду на доставку льда.',
            'Пункт зарядки пока без опознавательного знака.',
            'База сразу после бури. Все три системы на резерве.',
          ][index < 0 ? 3 : index] +
          '</p>'
        main.textContent = 'К текущей базе'
        main.onclick = () => compare(false)
        return
      }
      if (demo && $('#undo7')) $('#undo7').textContent = 'Снять модуль'
      if ($('#discard7'))
        $('#discard7').onclick = () => {
          revert(index, true)
          drawUI()
          announce('Черновик удалён')
        }
      if ($('#undo7'))
        $('#undo7').onclick = () => {
          if (demo)
            return dialog(
              'Снять модуль?',
              `<p>Система перейдёт на резерв. Чтобы вернуть её в строй, выполни задание.</p>${row(btn('Отмена', 'close'), btn('Снять', 'restore7', true))}`,
            )
          dialog(
            'Вернуть исходный вариант?',
            `<p>На базе снова появится результат первой пробы. Последняя установленная версия будет заменена.</p>${row(btn('Отмена', 'close'), btn('Вернуть', 'restore7', true))}`,
          )
        }
    }
    actions.restore7 = () => {
      revert(focus)
      visit(focus, { label: demo ? 'Модуль снят' : 'Исходный вариант восстановлен' })
    }
    function compare(before) {
      if (before === viewBefore || !actual.parts.some(Boolean)) return
      bearing = turn
      comparison = before
      go('outpost')
    }
    function select(i) {
      if (i === focus && i >= 0) {
        if (viewBefore) compare(false)
        else edit(i)
        return
      }
      focus = i
      turn = 0
      speed = 0
      auto = t
      opening = false
      $('#basePulse').classList.remove('visible')
      drawUI()
      audio.cue('guide', 0.62, i * 0.25)
    }
    function toggle() {
      config.night = !config.night
      save()
      daylight()
      audio.cue('ping')
    }
    $('#day7').onclick = toggle
    $('#baseSound').onclick = () => {
      audio.toggle()
      sound()
    }
    $('#overview7').onclick = () => select(-1)
    $('#toLog').onclick = back
    $('#walk7').onclick = () => (demo ? leaveDemo('world') : go('world'))
    for (const el of node.querySelectorAll('[data-era]')) el.onclick = () => compare(el.dataset.era === '0')
    on(node, 'pointerdown', () => audio.unlock())
    on($('#baseRows'), 'click', (e) => {
      const el = e.target.closest('[data-bay]')
      if (el) select(+el.dataset.bay)
    })
    on(window, 'keydown', (e) => {
      if (!ready() || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      const n = Number(e.key) - 1
      if (Number.isInteger(n) && n >= 0 && n < 3) select(n)
      else if (e.code === 'Escape') focus < 0 ? back() : select(-1)
      else if (e.code === 'KeyN') toggle()
      else if (e.code === 'KeyB') compare(!viewBefore)
      else if (e.code === 'KeyE') $('#primary7').click()
      else if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') {
        turn += (e.code === 'ArrowRight' ? 1 : -1) * 0.24
        opening = false
        speed = 0
      } else return
      e.preventDefault()
    })
    on(canvas, 'pointerdown', (e) => {
      if (pan || e.button !== 0) return
      pan = { id: e.pointerId, x: e.clientX, y: e.clientY, start: turn }
      canvas.setPointerCapture(e.pointerId)
      speed = 0
      dragged = false
      opening = false
    })
    on(canvas, 'pointermove', (e) => {
      if (pan?.id !== e.pointerId) return
      let d = e.clientX - pan.x
      if (Math.abs(d) > 5) dragged = true
      if (dragged) {
        const dest = pan.start - d * 0.009
        speed = clamp(dest - turn, -0.084, 0.084)
        turn = dest
      }
    })
    on(canvas, 'pointerup', (e) => {
      if (pan?.id !== e.pointerId) return
      if (!dragged && w && focus === -1) {
        const q = V(),
          distances = views.slice(0, 3).map(({ at }) => {
            q.copy(at).project(w.cam)
            return Math.hypot(
              ((q.x + 1) * canvas.clientWidth) / 2 - e.clientX,
              ((1 - q.y) * canvas.clientHeight) / 2 - e.clientY,
            )
          })
        const d = Math.min(...distances)
        if (d < Math.max(45, zone.clientWidth * 0.112)) select(distances.indexOf(d))
      }
      pan = null
    })
    on(canvas, 'lostpointercapture', () => (pan = null))
    const views = [
      { at: V(2.44, 1.42 + groundY(2.44, 8.5), 8.5), pitch: 0.31, yaw: -1.82, width: 7.62, height: 5.12 },
      { at: V(-8.6, 0.73 + groundY(-8.6, 10.3), 10.3), pitch: 1.04, yaw: 0.14, width: 9.41, height: 8.12 },
      { at: V(7.8, 2.28 + groundY(7.8, 5.4), 5.4), pitch: 0.13, yaw: -0.58, width: 6.6, height: 6.62 },
      { at: V(-1.6, 2.6, -3.2), pitch: 0.54, yaw: 0.15, width: 44, height: 34 },
    ]
    function groundY(x, z) {
      return Basin.ground(x, z)
    }
    if (notice?.connected) focus = -1
    drawUI()

    let resizeObserver
    function resize() {
      if (!renderer || !w || disposed) return
      node.style.setProperty('--deck7', document.getElementById('baseDeck').offsetHeight + 'px')
      const W = canvas.clientWidth,
        H = canvas.clientHeight
      renderer.setPixelRatio(scale * Math.min(devicePixelRatio, 1.5, Math.sqrt(1450000 / (W * H))))
      renderer.setSize(W, H, false)
      w.cam.aspect = W / H
      w.cam.updateProjectionMatrix()
    }
    const at = V(),
      eye = V()
    let wasFirst = true
    function render(ms) {
      if (disposed) return
      raf = requestAnimationFrame(render)
      if (!ready() || document.hidden) {
        last = 0
        return
      }
      const raw = last ? (ms - last) * 0.001 : 0
      if (raw && raw < 0.026) return
      last = ms
      const dt = Math.min(0.155, raw)
      t += dt
      if (raw > 0.07 && scale > 0.68 && ++slow > 8) {
        scale *= 0.83
        slow = 0
        renderer.shadowMap.enabled = false
        resize()
      }
      if (t > noticeUntil) $('#basePulse').classList.remove('visible')
      if (!pan && !calm) {
        turn += speed * Math.min(2, dt * 30)
        speed *= Math.exp(-dt * 7)
      }
      const W = canvas.clientWidth,
        H = canvas.clientHeight,
        rect = zone.getBoundingClientRect()
      const cam = w.cam,
        view = views[focus < 0 ? 3 : focus]
      const k = calm || wasFirst ? 1 : 1 - Math.exp(-dt * 7)
      const theta = view.yaw + turn + (calm ? 0 : 0.06 * Math.sin((t - auto) * 0.46))
      const projected =
        H * Math.max(view.width / Math.max(100, rect.width), view.height / Math.max(120, rect.height))
      cam.fov = 48
      const dist = projected / (2 * Math.tan((cam.fov * Math.PI) / 360))
      const p = view.pitch + (opening ? 0.18 * (1 - Math.min(t / 3, 1)) : 0)
      const dest = V(Math.sin(theta) * Math.cos(p), Math.sin(p), Math.cos(theta) * Math.cos(p))
        .multiplyScalar(dist)
        .add(view.at)
      eye.lerp(dest, k)
      at.lerp(view.at, k)
      cam.position.copy(eye)
      cam.lookAt(at)
      cam.setViewOffset(
        W,
        H,
        W * 0.5 - (rect.left + rect.width * 0.5),
        H * 0.5 - (rect.top + rect.height * 0.5),
        W,
        H,
      )
      cam.updateMatrixWorld()
      night += (+config.night - night) * k * 0.97
      const stage = opening ? Math.min(1, t * 0.56) : 1
      base.update(t, dt, { calm, night, rise: stage })
      car.animate(0, 0, 0, 0, t)
      pilot.pose(t, 0, 0, 0, 0, 0.18, 0, 0.35)
      base.drone.follow(t, dt, -0.4, 0, 14, 0, false, calm, false)
      w.light(t, at.x, 0, at.z, S.polar?.scans || [false, false, false])
      renderer.render(w.scene, cam)
      if (wasFirst) {
        wasFirst = false
        $('#baseWait')?.remove()
        if (notice) {
          if (navigator.userActivation?.hasBeenActive) audio.unlock()
          announce(notice.connected ? 'Связь восстановлена. Маяк запущен!' : notice.label)
          audio.cue(notice.connected ? 'online' : 'link')
        }
      }
    }
    function unavailable() {
      if (disposed) return
      cancelAnimationFrame(raf)
      const wait = $('#baseWait')
      if (wait) wait.textContent = 'Для обзора базы нужен WebGL'
      else announce('Связь с 3D-сценой прервалась')
      $('#primary7').disabled = true
    }
    cleanup = () => {
      disposed = true
      signal.abort()
      cancelAnimationFrame(raf)
      resizeObserver?.disconnect()
      audio.dispose()
      w?.dispose()
      renderer?.dispose()
      renderer?.forceContextLoss?.()
      delete actions.restore7
    }
    try {
      renderer = new T.WebGLRenderer({
        canvas,
        antialias: innerWidth > 780,
        powerPreference: 'high-performance',
      })
      on(canvas, 'webglcontextlost', unavailable)
      on(document, 'visibilitychange', () => audio.pause(document.hidden))
      on(window, 'polusfilmstart', () => audio.pause(true))
      on(window, 'polusfilmstop', () => {
        if (audio.enabled() !== polarAudioOn) audio.toggle()
        audio.pause(false)
        sound()
      })
      Promise.all(polarTextures.map((url) => new T.TextureLoader().loadAsync(url)))
        .then((tex) => {
          if (disposed) {
            tex.forEach((o) => o.dispose())
            return
          }
          w = Basin.build(renderer, tex, innerWidth < 780)
          car = EVA.vehicle(w)
          pilot = EVA.pilot(w, S.avatar)
          car.root.position.set(2.44, groundY(2.44, 8.5), 8.5)
          car.root.rotation.y = 0.41
          pilot.root.position.set(-0.4, groundY(-0.4, 14), 14)
          base = Restart.build(w, car, pilot, state)
          resizeObserver = new ResizeObserver(resize)
          resizeObserver.observe(node)
          resizeObserver.observe(document.getElementById('baseDeck'))
          resize()
          raf = requestAnimationFrame(render)
        })
        .catch((err) => {
          console.warn(err)
          unavailable()
        })
    } catch {
      unavailable()
    }
  }
  return {
    screen,
    session,
    open,
    clean,
    activeState,
    visit,
    edit,
    showcase,
    isDemo: () => !!demo,
    night: () => !!(demo || S.base7)?.night,
    toggle: () => {
      data().night = !data().night
      save()
    },
  }
})()
actions.outpost = () => Outpost.visit()
document.addEventListener('DOMContentLoaded', () => {
  if (S.base7) S.base7 = Outpost.clean(S.base7)
  const params = new URLSearchParams(location.search)
  if (guest && params.get('base') === '1' && !params.has('play') && !params.has('labs') && !S.sequence)
    return Outpost.showcase()
  if (guest && new URLSearchParams(location.search).get('night') === '1' && !Outpost.night()) Outpost.toggle()
})
