// One continuous 3D bench, including the start and exit check-ins.
const HangarUI = (() => {
  let live = null,
    flat = false
  function handles(p) {
    if (flat || !['pre', 'hub', 'predict', 'lab', 'reflect', 'choice', 'final', 'plan', 'earth'].includes(p))
      return false
    if (p === 'earth' && !S.follow) S.follow = freshFollow()
    const f = S.follow
    return (
      p !== 'earth' ||
      (f && !f.complete && !(f.startedDay != null && f.startedDay < 11 && diffDay() >= 11 && diffDay() <= 17))
    )
  }
  const currentRecord = () => S
  function start(dest, refit = null) {
    // Keep workshop edits scoped to this renderer. Never replace the curriculum record.
    const S = refit?.state || currentRecord()
    const persist = refit ? refit.store : save
    root.innerHTML = `<main id="hangar" aria-label="Игровая мастерская">
  <canvas id="flightdeck" aria-label="Трёхмерный стенд. Для управления можно использовать кнопки панели."></canvas>
  <div class="hmShade"></div><div id="zoneBox"></div>
  <div id="skybar"></div><div id="gesture"></div>
  <section id="console3" aria-label="Управление">
  <button id="watch9" type="button" hidden aria-pressed="false"><span id="relayTag">ВИД БАЗЫ</span><span id="relayStatus"></span><span id="relayZoom" aria-hidden="true">⛶</span></button>
  <div id="bayMeters"></div><div id="touchbar"></div></section>
  <div id="wake">ПОЛЮС–7 <span>Подключаем мастерскую…</span></div></main>`
    window.scrollTo(0, 0)
    const canvas = $('#flightdeck'),
      zone = $('#zoneBox'),
      meters = $('#bayMeters'),
      bar = $('#touchbar'),
      sky = $('#skybar'),
      gest = $('#gesture')
    const ac = new AbortController(),
      on = (el, evt, fn) => el.addEventListener(evt, fn, { signal: ac.signal })
    const mixer = suitAudio()
    let audioOn = mixer.enabled()
    let room,
      ren,
      model,
      raf,
      disposed = false,
      dirty = true,
      last = 0,
      t = 0,
      drawTime = 0,
      drag = null
    let scene = dest,
      idx = 0,
      earth = false,
      hub = false,
      angle = 2.08,
      review = false,
      far = false,
      focus = -1,
      undos = [],
      result = '',
      mode = '',
      sim = null,
      progress = -1,
      sub = 0
    let frameCost = 0,
      lagFrames = 0
    let timer = 0,
      runStep = 0,
      codePaused = false,
      assignee = 0
    const f = () => S.follow
    const bolt = [11, 12, 17, 18, 23, 24, 25, 26, 31, 32, 37, 38]
    const buttons = (arr, key, value = -1, variant = '') =>
      `<div class="line3 ${variant}">${arr.map((l, n) => button(l, key + ':' + n, Array.isArray(value) ? value.includes(n) : n === value)).join('')}</div>`
    const button = (label, key, active = false, style = '', extra = '') =>
      `<button type="button" data-do="${key}" class="${style}" ${active ? 'aria-pressed="true"' : ''} ${extra}>${label}</button>`
    const icon = (n, k, l) => button(ic(n), k, false, 'ico3', `aria-label="${l}" title="${l}"`)
    const primary = (l, k, disabled = false) =>
      button(l + ic('right'), k, false, 'prime3', disabled ? 'disabled' : '')
    const status = (text) => `<div class="status3" role="status">${text}</div>`
    const title = (l) => `<h2>${l}</h2>`
    const note = (l) => `<div class="tiny3">${l}</div>`
    const mark = (v, ok) => `<b class="${ok ? 'pass3' : 'warn3'}">${v}</b>`
    const scales = (list) =>
      list
        .map(
          ([k, l]) =>
            `<div class="scale3"><b>${l}</b>${buttons(['1', '2', '3', '4', '5', '?', '—'], k, S[k][idx])}</div>`,
        )
        .join('') + note('1 — нет, 5 — очень. «?» — не знаю, «—» — пропуск.')
    const nextIndex = () => (S.sequence ? 'ИПД'.indexOf(S.sequence[total()]) : S.done.findIndex((d) => !d))
    const selected = () =>
      scene === 'choice'
        ? S.topics
        : scene === 'plan'
          ? S.revised
          : scene === 'hub'
            ? S.done.flatMap((d, i) => (d ? [i] : []))
            : scene === 'pre'
              ? S.pre.flatMap((v, i) => (v !== -1 ? [i] : []))
              : []
    const currentPixels = () => (earth ? f().pixels : S.art.pixels)
    const replacePixels = (xs) => {
      ;(earth ? f() : S.art).pixels = xs
    }
    const remember = () => {
      undos.push(currentPixels().slice())
      if (undos.length > 40) undos.shift()
    }
    const commands = () => (earth ? compress(f().route) : S.code.cmd)
    const steps = () => (earth ? f().route.slice() : unroll(S.code.cmd))
    function unroll(cmd) {
      return cmd.flatMap(([d, n]) => Array(n).fill(d))
    }
    function compress(list) {
      const blocks = []
      for (const d of list) {
        const b = blocks.at(-1)
        if (b && b[0] === d && b[1] < 4) b[1]++
        else blocks.push([d, 1])
      }
      return blocks
    }
    function trace(cmd = commands()) {
      const n = earth ? 4 : 5,
        stops = earth ? [1, 7, 8, 14] : rocks,
        path = [earth ? 12 : 20],
        dirs = [],
        blocks = []
      let error = '',
        bad = -1
      outer: for (const [j, [d, count]] of cmd.entries()) {
        for (let k = 0; k < count; k++) {
          const a = path.at(-1),
            x = (a % n) + axis[d][0],
            y = Math.floor(a / n) + axis[d][1],
            b = x + n * y
          if (x < 0 || x >= n || y < 0 || y >= n || stops.includes(b)) {
            const hit = stops.includes(b) && x >= 0 && x < n && y >= 0 && y < n
            bad = hit ? b : -1
            error = `${hit ? (earth ? 'Стеллаж' : 'Скала') : 'Край поля'} · шаг ${path.length}, блок ${j + 1}.`
            break outer
          }
          path.push(b)
          dirs.push(d)
          blocks.push(j)
        }
      }
      const found = path.indexOf(earth ? 9 : 11),
        won = !error && found !== -1 && path.at(-1) === (earth ? 3 : 4)
      return { path, dirs, blocks, bad, error, found, won }
    }
    function routeFrame() {
      let r = trace(),
        noPath = scene === 'predict',
        quizView = scene === 'final',
        atEnd = scene === 'reflect'
      if (quizView) {
        const variants = [
          [
            [0, 3],
            [1, 2],
          ],
          [
            [1, 3],
            [0, 2],
          ],
          [
            [0, 2],
            [1, 3],
          ],
        ]
        // This question concerns order, not terrain. Draw a separate obstacle-free demonstration.
        const cmd = variants[S.quiz[1]] || variants[2],
          dirs = unroll(cmd),
          path = [20]
        for (const d of dirs) path.push(path.at(-1) + (d === 0 ? -5 : 1))
        return {
          path,
          idx: 0,
          alpha: 0,
          heading: dirs[0] ? -Math.PI / 2 : 0,
          play: false,
          caught: false,
          bad: -1,
          focus: -1,
          demo: true,
        }
      }
      const moving = mode === 'run',
        j = atEnd ? r.path.length - 1 : Math.min(runStep, r.path.length - 1),
        a = moving ? clamp(timer / 0.39, 0, 1) : 0
      return {
        path: noPath ? [r.path[0]] : r.path,
        idx: j,
        alpha: a * a * (3 - 2 * a),
        heading: (-Math.PI / 2) * (r.dirs[j] ?? r.dirs[j - 1] ?? 0),
        play: moving && !codePaused,
        caught: r.found >= 0 && j >= r.found,
        bad: noPath || moving ? -1 : r.bad,
        focus: noPath ? -1 : focus,
      }
    }
    function snapshot() {
      const { w, h, d } = S.eng,
        gap = 8 + w * 3 + 4 * h,
        cost = 65 + w * 12 + h * 7 + d * 17
      return { w, h, d, gap, cost, score: +(gap >= 15) + d + (cost <= 102) }
    }
    function artStats() {
      const { pixels, ink, bg } = S.art,
        ratio = contrast(inks[ink], inks[bg]),
        n = pixels.length,
        free = pixels.every((i) => i >= 7 && i < 42 && i % 7 !== 0 && i % 7 !== 6)
      return {
        pixels: pixels.slice(),
        ink,
        bg,
        ratio,
        free,
        score: +(n >= 6 && n <= 22) + Number(free) + Number(ratio >= 3),
      }
    }
    function finishTest() {
      mode = ''
      progress = -1
      timer = 0
      codePaused = false
      let win = false
      if (idx === 0) {
        if (earth) {
          const j = f().diameter
          if (!f().compare.includes(j)) f().compare.push(j)
          win = j === 1
          result = [
            'Низко. До порога не хватает 2 см.',
            'Тележка проходит. Осталась 1 монета.',
            'Проходит, но не хватает 3 монет.',
          ][j]
        } else {
          const a = snapshot(),
            e = S.eng
          e.tests = e.tests.filter((x) => x.w !== a.w || x.h !== a.h || x.d !== a.d)
          const last = e.tests.at(-1)
          e.tests.push(a)
          win = a.score === 3
          result = win
            ? 'Готово! Ровер преодолел порог.'
            : a.gap < 15
              ? `Днище задело порог. Добавь ещё ${15 - a.gap} см.`
              : !a.d
                ? 'Пробуксовка. Подключи все шесть колёс.'
                : 'Не хватает энергии. Снизь расход на ' + (a.cost - 102) + '.'
          if (last) result += ` Было ${last.gap} см и ${last.cost} ед.`
          else if (win) result += ' Сравни с другой сборкой.'
        }
      } else if (idx === 1) {
        const r = sim,
          cmd = commands(),
          last = r.path.at(-1),
          caught = r.found !== -1
        win = r.won
        result =
          r.error ||
          (win
            ? earth
              ? 'Книга доставлена!'
              : `Лёд на базе! ${r.path.length - 1} шагов, блоков — ${cmd.length}.${cmd.length > 6 ? ' Можно уложиться в 6.' : ''}`
            : caught
              ? 'Груз на борту. Довези его до флага.'
              : earth
                ? 'Забери книгу на голубой клетке.'
                : 'Путь прошёл мимо льда. Ищи голубой кристалл.')
        if (earth) {
          f().runs.push(steps())
          if (f().runs.length > 24) f().runs.shift()
        } else {
          const c = S.code,
            score = win ? (cmd.length <= 6 ? 3 : 2) : caught ? 1 : 0
          c.history.push({ cmd: cmd.map((b) => b.slice()), score, text: result, bag: caught, pos: last })
          if (c.history.length > 30) c.history.splice(1, 1)
          c.runs++
          c.best = Math.max(c.best, score)
        }
      } else if (!earth) {
        const a = artStats(),
          s = S.art
        win = a.score === 3
        s.tests++
        s.best = Math.max(s.best, a.score)
        s.history.push(a)
        if (s.history.length > 20) s.history.splice(1, 1)
        result = win
          ? 'Условия выполнены. Видно, что здесь зарядка?'
          : !a.free
            ? 'Освободи крайние клетки.'
            : a.ratio < 3
              ? 'Цвета сливаются. Измени фон или цвет знака.'
              : 'Попробуй силуэт из 6–22 клеток.'
      } else {
        win = true
        result = 'Что видно издалека?'
      }
      if (speedy()) {
        if (idx !== 0 && !reduce && !S.calm) showRange(true)
        S.ready3[idx] = true
        wrapup = true
        guide = false
        drag = null
      }
      mixer.cue(win ? 'link' : 'hit')
      persist()
      paint()
    }
    function launch(step = false) {
      if (mode === 'run') {
        if (step) {
          codePaused = true
          advance()
        } else codePaused = !codePaused
        paint()
        return
      }
      if (mode) return
      mixer.cue('start')
      result = ''
      timer = 0
      if (idx === 0) {
        if (earth && f().diameter < 0) return toast('Выбери колёса')
        mode = 'lift'
        progress = 0
        if (speedy() && !reduce && !S.calm) showRange(true)
      } else if (idx === 1) {
        if (!steps().length) return toast('Добавь стрелку или нарисуй путь')
        sim = trace()
        mode = 'run'
        runStep = 0
        codePaused = step
        if (step) advance()
      } else {
        if (!currentPixels().length) return toast('Сначала нарисуй знак')
        review = true
        finishTest()
        return
      }
      paint()
    }
    function advance() {
      timer = 0
      if (runStep >= sim.path.length - 1) return finishTest()
      runStep++
      mixer.cue(sim.found === runStep ? 'ping' : 'step')
      if (runStep === sim.path.length - 1 && !sim.error) return finishTest()
      paint()
    }
    function resetRun() {
      mode = ''
      timer = 0
      codePaused = false
      result = ''
      sim = null
      runStep = 0
      focus = -1
      progress = -1
    }
    function edited() {
      if (expanded && idx === 1) showRange(false)
      lastInput = performance.now()
      helpStage = 0
      guide = false
      resetRun()
      if (drag) {
        strokePending = true
        dirty = true
        return
      }
      persist()
      paint()
    }
    function flushStroke() {
      if (!strokePending) return
      strokePending = false
      persist()
      paint()
    }
    function setRoute(list) {
      const c = compress(list)
      if (earth ? list.length > 32 : c.length > 18)
        return toast(earth ? 'Предел — 32 шага' : 'Предел — 18 блоков')
      if (earth) f().route = list
      else S.code.cmd = c
      edited()
    }
    function extend(cell, first) {
      const n = earth ? 4 : 5,
        start = earth ? 12 : 20
      if (cell < 0 || drag?.last === cell) return
      drag.last = cell
      if (cell === start && first) {
        if (steps().length) undoPath = steps()
        return setRoute([])
      }
      let r = trace(),
        a = r.path.at(-1),
        list = steps().slice(0, r.path.length - 1)
      if (cell === a) return
      if (cell === r.path.at(-2)) return setRoute(list.slice(0, -1))
      const dx = (cell % n) - (a % n),
        dy = Math.floor(cell / n) - Math.floor(a / n)
      if (dx && dy) {
        if (!first && Math.abs(dx) + Math.abs(dy) === 2) {
          const u = dx > 0 ? 1 : 3,
            v = dy > 0 ? 2 : 0,
            blocked = earth ? [1, 7, 8, 14] : rocks
          const options =
            list.at(-1) === v
              ? [
                  [v, u],
                  [u, v],
                ]
              : [
                  [u, v],
                  [v, u],
                ]
          const turns = options.filter(([k]) => !blocked.includes(a + axis[k][0] + axis[k][1] * n))
          if (turns.length === 1) return setRoute(list.concat(turns[0]))
        }
        if (first) toast('Веди от ровера по клеткам без диагоналей')
        return
      }
      setRoute(list.concat(Array(Math.abs(dx || dy)).fill(dx ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0)))
    }
    function inkCell(j, first) {
      if (j < 0 || j === drag.last) return
      let xs = new Set(currentPixels())
      if (first) {
        remember()
        drag.ink = !xs.has(j)
      }
      const start = drag.last ?? j,
        x = start % 7,
        y = Math.floor(start / 7),
        dx = (j % 7) - x,
        dy = Math.floor(j / 7) - y,
        count = Math.max(Math.abs(dx), Math.abs(dy), 1)
      for (let k = 1; k <= count; k++) {
        let p = Math.round(x + (dx * k) / count) + 7 * Math.round(y + (dy * k) / count)
        if (drag.ink) xs.add(p)
        else xs.delete(p)
      }
      drag.last = j
      replacePixels([...xs])
      edited()
    }

    function currentTested() {
      if (idx === 0) return f().compare.includes(f().diameter)
      if (idx === 1) return f().runs.some((a) => a.join() === steps().join())
      return review
    }

    function speedy() {
      return (!!refit || quickMode()) && !earth
    }
    let wrapup = false,
      guide = false,
      quickTimer = 0,
      quizLock = false,
      award = '',
      undoPath = null,
      strokePending = false
    function selectRows(chooseMany) {
      const picks = selected()
      return `<div class="directList">${names
        .map((name, n) => {
          const done = !chooseMany && S.done[n],
            chosen = chooseMany && picks.includes(n)
          const status = done
            ? S.skipped[n]
              ? 'Пропущено'
              : 'Готово'
            : !chooseMany && S.order.includes(n)
              ? 'Продолжить'
              : stationJobs[n]
          return button(
            `<span class="jobIcon">${ic(glyph[n])}</span><span class="jobText"><b>${name}</b><small>${status}</small></span><span class="jobNext">${ic(done || chosen ? 'check' : chooseMany ? 'plusQ' : 'right')}</span>`,
            'select:' + n,
            chosen,
            'jobRow ' + (idx === n && !chooseMany ? 'focusJob' : ''),
            `style="--tag:${stationColors[n]}" ${done ? 'disabled' : ''}`,
          )
        })
        .join('')}</div>`
    }
    const promptText = [
      [
        'Потяни ровер вверх. Подключи все 6 колёс.',
        'Увеличь только подъём и проверь расход.',
        'Проверь колёса 34 см с подъёмом 8 см и полным приводом.',
      ],
      [
        'Запусти маршрут и найди, где он обрывается.',
        'Нажми на второй блок. Как изменится путь?',
        'Три шага вверх вместо двух помогут объехать камень.',
      ],
      [
        'Рисуй пальцем или мышью. Повтори штрих, чтобы стереть.',
        'Нарисуй крупный силуэт внутри рамки.',
        'Нажми «Образец» и измени цвет или форму молнии.',
      ],
    ]
    function stationGuide() {
      if (guide) return promptText[idx][Math.max(1, S.hint[idx])]
      if (idx === 0) {
        const a = snapshot()
        if (a.gap < 15) return 'Потяни кузов вверх или увеличь колёса'
        if (!a.d) return 'Включи привод на все 6 колёс'
        if (a.cost > 102) return 'Уменьши расход до 102 единиц'
        return 'Всё готово. Испытай ровер!'
      }
      if (idx === 1) {
        if (mode === 'run')
          return codePaused ? 'Ровер на паузе. Продолжи или сделай один шаг.' : 'Проследи за ровером'
        if (!steps().length) return 'Веди от оранжевой клетки к кристаллу и флагу'
        if (S.code.runs && trace().error) return 'Нажми на блок, чтобы изменить число шагов'
        return S.code.runs ? 'Запусти новый путь' : 'Нажми «Пуск» и посмотри, где остановится ровер'
      }
      if (!currentPixels().length) return 'Проведи пальцем или мышью по клеткам'
      return 'Повторное касание стирает клетку'
    }
    function checkPanel() {
      const won = refit ? refit.passes() : workSuccess(idx)
      const summary =
        idx === 0
          ? `${snapshot().gap} см просвета · ${snapshot().cost} ед. энергии`
          : idx === 1
            ? `Шагов — ${steps().length} · блоков — ${commands().length}`
            : `${S.art.pixels.length} клеток · контраст ${fmt(artStats().ratio)} к 1`
      let body = `<div class="feedbackTop ${won ? 'positive' : ''}">${ic(won ? 'check' : 'restart')}<div><h2>${won ? ['Ровер прошёл!', 'Лёд на базе!', 'Знак готов!'][idx] : 'Можно доработать'}</h2><small>${summary}</small></div></div>`
      if (!won || idx === 2) body += status(result)
      if (idx === 2)
        body += `<div class="line3">${button('Ближе', 'near', !far)}${button('Дальше', 'far', far)}</div>`
      if (refit) {
        body += note(
          won && Outpost.isDemo()
            ? 'Установи вариант и посмотри, что изменится на базе.'
            : won
              ? 'Установи вариант на базе. Исходная работа останется в отчёте.'
              : 'Прежняя версия остаётся на базе. Можно вернуться к черновику позже.',
        )
        return {
          body,
          foot: won
            ? button('Изменить', 'revise') + primary('Установить', 'install')
            : button('На базу', 'toHub') + primary('Исправить', 'revise'),
          hint: won ? 'Проверка пройдена' : 'Попробуй ещё раз',
        }
      }
      body += `<div class="reaction"><b>Было интересно?</b>${buttons(['1', '2', '3', '4', '5'], 'post', S.post[idx])}<div><span>Нет</span><span>Очень</span></div></div>`
      return {
        body,
        foot:
          button(won ? 'Изменить' : 'Ещё раз', 'revise', false, won ? '' : 'prime3') +
          button((total() === 2 ? 'К выбору' : 'Готово') + ic('right'), 'earn', false, won ? 'prime3' : ''),
        hint: won ? 'Можно продолжить или улучшить работу' : 'Попробуй ещё раз или заверши пробу',
      }
    }
    function simpleLab() {
      if (wrapup) return checkPanel()
      const retry = idx === 0 ? S.eng.tests.length > 0 : idx === 1 ? S.code.runs > 0 : S.art.tests > 0
      let body = '',
        foot = '',
        hint = stationGuide()
      const clue = button(
        ic('help') + (guide ? (S.hint[idx] === 2 ? 'Скрыть' : 'Ещё') : 'Подсказка'),
        'clue',
        guide,
        'clueButton',
      )
      if (idx === 0) {
        const a = snapshot()
        body =
          title('Проехать над камнем') +
          `<div class="fastStats">${[
            ['Просвет', a.gap + ' см', 'от 15 см', a.gap >= 15],
            ['Привод', a.d ? '6 из 6' : '4 из 6', 'все 6', a.d],
            ['Расход', String(a.cost), 'до 102', a.cost <= 102],
          ]
            .map(
              ([label, value, target, ok]) =>
                `<div class="${ok ? 'ok' : ''}"><small>${label}</small><b>${value}${ok ? ic('check') : ''}</b><small>${target}</small></div>`,
            )
            .join('')}</div>` +
          `<div class="rig3">Колёса${buttons(['34 см', '40 см', '46 см'], 'w', a.w)}Подъём${buttons(['0 см', '4 см', '8 см'], 'h', a.h)}Привод${buttons(['4 колеса', '6 колёс'], 'd', a.d)}</div>`
        if (mode) hint = 'Идёт проверка…'
        foot =
          (retry ? icon('card', 'trialLog', 'Сравнить сборки') : '') +
          clue +
          primary(mode ? 'Проверка…' : 'Испытать', 'try', !!mode)
      } else if (idx === 1) {
        const cmd = commands(),
          busy = mode === 'run'
        const n = steps().length
        body =
          title('Забери лёд и доедь до флага') +
          `<div class="code3">${cmd.map(([d, k], i) => button(arrows[d] + ' ×' + k, 'block:' + i, busy && sim.blocks[runStep] === i, '', `aria-label="Блок ${i + 1}, ${arrows[d]}, шагов ${k}"`)).join('') || 'Начни с ровера'}</div>` +
          (busy
            ? status(
                `Шаг ${Math.min(n, runStep + 1)} из ${n}${sim.found >= 0 && runStep >= sim.found ? ' · Лёд взят' : ''}`,
              )
            : note(
                n
                  ? 'Коснись блока, чтобы изменить число шагов.'
                  : 'Рисуй путь по клеткам или добавляй стрелки.',
              )) +
          buttons(arrows, 'arrow', -1, 'keys3') +
          `<div class="line3">${button(!steps().length && undoPath ? 'Вернуть' : 'Отменить', 'undo') + button('Очистить', 'clear') + button('Исходный', 'original')}</div>`
        foot = clue + button('Шаг', 'step') + primary(busy ? (codePaused ? 'Дальше' : 'Пауза') : 'Пуск', 'try')
      } else {
        const a = artStats(),
          n = a.pixels.length
        body =
          title('Создай знак зарядки') +
          `<div class="fastStats"><div class="${n >= 6 && n <= 22 ? 'ok' : ''}"><small>Клетки</small><b>${n}</b><small>от 6 до 22</small></div><div class="${a.free ? 'ok' : ''}"><small>Край</small><b>${a.free ? 'Чисто' : 'Занят'}</b><small>оставь пустым</small></div><div class="${a.ratio >= 3 ? 'ok' : ''}"><small>Контраст</small><b>${a.ratio.toFixed(1).replace('.', ',')}</b><small>от 3 к 1</small></div></div>`
        for (const k of ['ink', 'bg']) {
          body += `<div class="tint3">${k === 'ink' ? 'Знак' : 'Фон'}<div class="line3">${inks.map((c, i) => button('', k + ':' + i, a[k] === i, 'paint3', `style="--ink:${c}" aria-label="${k === 'ink' ? 'Знак' : 'Фон'}, цвет ${i + 1}"`)).join('')}</div></div>`
        }
        body += `<div class="line3">${button('Отменить', 'undo') + button('Очистить', 'clear') + button('Образец', 'bolt')}</div>`
        foot = clue + primary('Проверить', 'try')
      }
      return { body, foot, hint }
    }
    function quickPage() {
      const asMap = scene === 'hub',
        asPick = scene === 'choice',
        asPlan = scene === 'plan'
      if (asMap || asPick || asPlan) {
        const cap = asMap
          ? `${guest ? 'Гость' : 'Полюс–7'}  /  Готово ${total()} из 3`
          : asPick
            ? 'Финал  /  Твой выбор'
            : 'После разбора'
        const titleText = asMap ? 'Перезапуск' : asPick ? 'Что дальше?' : 'Мой план'
        const hint =
          award || (asMap ? 'Коснись модели или выбери задание' : 'Можно выбрать до двух направлений')
        let body =
          title(asMap ? (total() ? 'Куда дальше?' : 'Верни базу в строй') : 'Что хочется повторить?') +
          selectRows(!asMap)
        let foot = ''
        if (asMap) {
          foot = button(ic('hat') + 'Пилот', 'edit') + button(ic('cube') + 'На Марс', 'world')
          if (!S.order.length && !total()) foot += button('С опросом', 'fullIntro')
        } else {
          const list = selected()
          body += `<div class="line3">${button('Своя тема', 'other:0', list.includes(3)) + button('Ещё думаю', 'other:1', list.includes(4))}</div>`
          foot =
            (asPlan || list.length
              ? button(asPlan ? 'Записать план' : list.includes(3) ? 'Описать' : 'Почему?', 'notes')
              : '') + primary(asPlan ? 'Мой отчёт' : 'Дальше', asPlan ? 'complete' : 'lock')
        }
        return { cap, titleText, hint, body, foot }
      }
      if (scene === 'lab') {
        return {
          ...simpleLab(),
          cap: refit
            ? 'МОЯ БАЗА  /  РЕМОНТ'
            : `${wrapup ? 'Проверка' : guest ? 'Гость' : 'Практика'}   /   ${total() + 1} из 3`,
          titleText: names[idx],
        }
      }
      if (scene === 'final') {
        return {
          cap: `Самопроверка   /   ${idx + 1} из 3`,
          titleText: names[idx],
          hint: 'Нажми на ответ или на номер на пульте',
          body: title(quiz[idx][0]) + answerButtons(quiz[idx][1], 'quiz', S.quiz[idx]),
          foot:
            (idx ? icon('back', 'prev', 'Назад') : icon('back', 'quickPickAgain', 'Вернуться к выбору')) +
            button('Пропустить', 'quiz:3') +
            button('К результату', 'complete'),
        }
      }
    }

    function labPanel() {
      let body = '',
        foot = '',
        hint = '',
        tested = false
      if (idx === 0) {
        const a = snapshot(),
          w = earth ? f().diameter : a.w
        tested = earth
          ? f().compare.includes(w)
          : S.eng.tests.some((t) => t.h === a.h && t.w === w && t.d === a.d)
        hint = earth ? 'Коснись колеса или выбери диаметр' : 'Потяни кузов или перенеси колесо с кнопки'
        if (earth) {
          body =
            title('Просвет от 10 см за 9 монет') +
            note('Просвет равен половине диаметра минус 4 см. Проверь два комплекта или объясни расчёт.') +
            buttons(['24 см · 5', '28 см · 8', '32 см · 12'], 'w', w) +
            status(
              f()
                .compare.map((i) => `Ø ${24 + i * 4} → ${8 + 2 * i} см`)
                .join(' ') || 'Комплект пока не проверен',
            )
        } else {
          body =
            title('Преодолей порог') +
            `<div class="metrics3"><div>Просвет${mark(a.gap + ' / 15 см', a.gap >= 15)}</div><div>Привод${mark((a.d ? 6 : 4) + ' / 6', a.d)}</div><div>Расход${mark(a.cost + ' / 102', a.cost <= 102)}</div></div>` +
            `<div class="rig3">Колёса${buttons(['34 см', '40 см', '46 см'], 'w', w)}Подъём${buttons(['0 см', '4 см', '8 см'], 'h', a.h)}Ведущие${buttons(['4 колеса', '6 колёс'], 'd', a.d)}</div>`
        }
        body += status(
          mode
            ? 'Порог под шасси…'
            : result ||
                (tested
                  ? 'Испытание сохранено. Можешь изменить одну настройку и сравнить.'
                  : earth
                    ? 'Выбери диаметр и проверь колёса.'
                    : 'Нужно от 15 см, 6 ведущих колёс, расход до 102.'),
        )
        foot =
          (!earth && S.eng.tests.length > 0 ? icon('card', 'trialLog', 'Сравнить сборки') : '') +
          button(mode ? 'Проверка…' : 'Испытать', 'try', false, tested ? '' : 'prime3', mode ? 'disabled' : '')
      }
      if (idx === 1) {
        const cmd = commands(),
          n = steps().length,
          busy = mode === 'run'
        tested = earth
          ? f().runs.some((a) => a.join() === steps().join())
          : S.code.history.some((x) => JSON.stringify(x.cmd) === JSON.stringify(cmd))
        hint = 'Проведи путь от ровера   ·   Стрелки или WASD'
        body =
          title(earth ? 'Книга → стойка' : 'Лёд → зелёный флаг') +
          note(
            earth
              ? 'Обойди стеллажи по клеткам.'
              : 'Запусти код. Нажми на блок, чтобы сменить число шагов. Или веди путь от старта.',
          ) +
          `<div class="code3">${cmd.map(([d, k], i) => button(arrows[d] + ' ×' + k, 'block:' + i, busy && sim.blocks[runStep] === i, '', `aria-label="Блок ${i + 1}, ${arrows[d]}, шагов ${k}"`)).join('') || 'Добавь первую команду'}</div>` +
          buttons(arrows, 'arrow', -1, 'keys3') +
          `<div class="line3">${button('Отменить шаг', 'undo')}${button('Очистить', 'clear')}${earth ? '' : button('Исходный', 'original')}</div>` +
          status(
            busy
              ? `Шаг ${Math.min(runStep + 1, n)} из ${n} · ${codePaused ? 'Пауза' : 'В пути'}${sim.found >= 0 && runStep >= sim.found ? ' · Груз взят' : ''}`
              : result || `Шаги — ${n} · блоки — ${cmd.length}${earth ? '' : ' · цель до 6 блоков'}`,
          )
        foot =
          button(
            busy && !codePaused ? 'Пауза' : busy ? 'Дальше' : 'Пуск',
            'try',
            false,
            tested ? '' : 'prime3',
          ) + button('Шаг', 'step')
      }
      if (idx === 2) {
        const a = artStats()
        tested = earth
          ? !!f().pixels.length
          : S.art.history.some((t) => t.ink === a.ink && t.bg === a.bg && samePixels(t.pixels, a.pixels))
        hint = review ? 'Оцени силуэт издалека' : 'Рисуй по клеткам   ·   Нажми ещё раз, чтобы стереть'
        body = title(earth ? 'Вход в мастерскую' : 'Знак зарядки')
        if (!earth) {
          body += `<div class="metrics3"><div>Клетки${mark(a.pixels.length + ' / 6–22', a.pixels.length >= 6 && a.pixels.length <= 22)}</div><div>Край${mark(a.free ? 'Чисто' : 'Занят', a.free)}</div><div>Контраст${mark(a.ratio.toFixed(1).replace('.', ',') + ' / 3', a.ratio >= 3)}</div></div>`
          if (!review)
            for (const k of ['ink', 'bg'])
              body += `<div class="tint3">${k === 'ink' ? 'Знак' : 'Фон'}<div class="line3">${inks.map((c, i) => button('', k + ':' + i, a[k] === i, 'paint3', `style="--ink:${c}" aria-label="${k === 'ink' ? 'Знак' : 'Фон'}, цвет ${i + 1}"`)).join('')}</div></div>`
        }
        if (review)
          body += `<div class="line3">${button('Ближе', 'near', !far)}${button('Дальше', 'far', far)}</div>`
        else
          body += `<div class="line3">${button('Отменить', 'undo') + button('Очистить', 'clear') + (earth ? '' : button('Образец', 'bolt'))}</div>`
        body += status(
          result ||
            (earth
              ? 'Испытай знак на маленькой вывеске.'
              : 'Оставь пустой край, закрась 6–22 клетки. Контраст от 3 к 1.'),
        )
        if (earth && review) body += followInput('Что видно? Что изменишь?', 'explain')
        foot = button(review ? 'Править' : 'Проверить', 'try', false, tested ? '' : 'prime3')
      }
      if (earth) {
        if (idx === 0) body += button('Объяснить расчёт', 'explain')
        foot += primary('Закончить', 'finishEarth', !!mode)
      } else if (tested && !mode) foot += primary('К итогам', 'reflect')
      return { body, foot, hint }
    }
    function keyfield() {
      return scene === 'predict'
        ? 'predict'
        : scene === 'final'
          ? 'quiz'
          : scene === 'reflect' && !sub
            ? 'testAnswer'
            : ''
    }
    const keyCount = () => (keyfield() === 'predict' && idx === 1 ? 5 : keyfield() ? 3 : 0)
    function answerButtons(arr, k, val, variant = 'stack3') {
      return buttons(
        arr.map((item, i) =>
          i >= keyCount() || variant === 'predict3' ? item : '<span class="id3">' + (i + 1) + '</span>' + item,
        ),
        k,
        val,
        variant,
      )
    }
    function paint(fresh = false) {
      dirty = true
      let body = '',
        foot = '',
        hint = '',
        cap = '',
        titleText = ''
      let i = idx,
        r = story[i],
        j = i + 1
      const testing = scene === 'lab' || (earth && !hub)
      const line = (s) => `<div class="line3">${s}</div>`
      const short = speedy() ? quickPage() : null
      if (short) ({ body, foot, hint, cap, titleText } = short)
      else if (hub) {
        const pre = scene === 'pre',
          map = scene === 'hub',
          plan = scene === 'plan'
        cap = pre
          ? `Знакомство   /   0${j} из 03`
          : map
            ? `Станции   /   ${total()} из 3 пройдено`
            : earth
              ? 'Земля   /   Вторая встреча'
              : plan
                ? 'Финал   /   Личный маршрут'
                : 'Финал   /   Свой выбор'
        titleText = pre
          ? 'Перед стартом'
          : map
            ? 'Ангар 07'
            : earth
              ? 'Мастерская'
              : plan
                ? 'Что дальше?'
                : 'Выбор проекта'
        hint = pre
          ? 'Выбери модель   ·   Ответы остаются на устройстве'
          : 'Нажми на модель   ·   Можно выбрать кнопкой'
        if (pre) {
          body =
            title(goals[i]) +
            note('Раньше делал что-то похожее?') +
            buttons(['Нет', 'С помощью', 'Сам', '—'], 'exp', S.exp[i]) +
            scales([
              ['pre', 'Хочется попробовать?'],
              ['before', 'Сам справишься с похожей задачей?'],
            ])
          foot =
            (i ? icon('back', 'prev', 'Назад') : icon('hat', 'pilot', 'Пилот и рюкзак')) +
            button('Пропустить', 'preSkip') +
            primary(i === 2 ? 'Начать' : 'Далее', 'next')
        } else if (map) {
          body =
            title(S.sequence ? 'Маршрут ' + S.sequence : 'Выбери задание') +
            `<div class="stack3">${names.map((l, n) => button(ic(glyph[n]) + l + (S.done[n] ? (S.skipped[n] ? ' · пропуск' : ' ✓') : ''), 'select:' + n, n === idx, '', S.done[n] || (S.sequence && n !== assignee) ? 'disabled' : '')).join('')}</div>` +
            status(goals[idx])
          foot =
            (!S.sequence ? icon('cube', 'world', 'Выйти на Марс') : '') +
            button('За руль', 'ride') +
            primary('К заданию', 'enter')
        } else if (earth) {
          if (idx < 3) {
            body =
              title('Какую задачу попробуешь?') +
              buttons(earthTitles.slice(0, 3), 'select', idx, 'stack3') +
              buttons(['Свой проект', 'Пауза'], 'ownTask') +
              note(
                diffDay() < 11 || diffDay() > 17
                  ? 'Сейчас тренировка. Повторная проба с ' + datePlus(11) + ' по ' + datePlus(17) + '.'
                  : 'Повторная проба на Земле.',
              )
            foot = button('В отчёт', 'report') + primary('Начать', 'earthStart')
          } else {
            body =
              title(earthTitles[idx]) +
              (idx === 3
                ? followInput('Цель проекта', 'goal') +
                  followInput('Покажи первый шаг, который уже сделал', 'trace')
                : buttons(
                    ['Сегодня не хочу', 'Нет времени или материалов', 'Помешала техника', 'Пропустить вопрос'],
                    'pause',
                    f().pause,
                    'stack3',
                  ))
            foot = button('Сменить', 'redoEarth') + primary('Закончить', 'finishEarth')
          }
        } else {
          const list = selected()
          body =
            (plan
              ? note('Выбери до двух тем. Решение можно изменить.')
              : title('К чему хочется вернуться?') + note('Отметь до двух тем.')) +
            buttons(topics.slice(0, 3), 'select', list, 'stack3') +
            buttons(
              topics.slice(3),
              'other',
              list.map((v) => v - 3),
              'pairs3',
            )
          if (plan) foot = button('Разбор', 'review') + button('Мой план', 'notes')
          else if (list.length) foot = button(list.includes(3) ? 'Моя тема' : 'Почему?', 'notes')
          foot += primary(plan ? 'Мой отчёт' : 'К самопроверке', plan ? 'complete' : 'lock')
        }
      } else {
        titleText = earth ? earthTitles[i] : names[i]
        const act = { predict: 'Прогноз', lab: 'Практика', reflect: 'Мой опыт', final: 'Самопроверка' }[scene]
        cap = earth ? 'Земля   /   Практика' : `${act}   /   0${j}`
        const code = () =>
          `<div class="code3">${originalProgram()
            .map(([d, n]) => `<b>${arrows[d]} ×${n}</b>`)
            .join('')}</div>`
        if (testing) ({ body, foot, hint } = labPanel())
        else if (scene === 'predict') {
          body =
            title(r[2]) +
            (idx === 1
              ? code()
              : idx === 2
                ? note('Экипаж ищет указатель зарядной станции.')
                : note('Просвет — расстояние от грунта до днища.')) +
            answerButtons(r[3], 'predict', S.predict[i], idx === 1 ? 'predict3' : 'stack3') +
            note('Это предположение. Его можно проверить в игре.')
          foot = icon('back', 'hub', 'На базу') + primary('К заданию', 'lab')
          hint = 'Выбери номер на пульте или нажми на ответ'
        } else if (scene === 'reflect') {
          cap += '   /   ' + (sub + 1) + ' из 2'
          hint = sub ? 'Новый модуль за пробу   ·   ' + loot[i] : 'Пульт выбора   ·   Клавиши 1, 2, 3'
          if (!sub) {
            body =
              title(r[4]) +
              answerButtons(r[5], 'testAnswer', S.testAnswer[i], 'stack3') +
              note('Твой прогноз — ' + (r[3][S.predict[i]] || 'без прогноза')) +
              button('Объяснить решение', 'notes')
            foot = button('Ещё раз', 'lab') + primary('Далее', 'next')
          } else {
            body =
              scales([
                ['post', 'Было интересно решать?'],
                ['after', 'Сам справишься с похожей задачей?'],
                ['future', 'Хочешь похожую задачу без игры?'],
              ]) + button('Что хочется повторить?', 'notes')
            foot = icon('back', 'prev', 'Назад') + primary('Завершить пробу', 'earn')
          }
        } else if (scene === 'final') {
          hint = ['Посмотри на шасси', 'Сравни пути по клеткам', 'Оцени видимость знака'][i]
          body =
            title(quiz[i][0]) +
            answerButtons([...quiz[i][1], 'Пропустить'], 'quiz', S.quiz[i], 'stack3') +
            note('Разберём ответы после трёх вопросов.')
          foot = (i ? icon('back', 'prev', 'Назад') : '') + primary(i === 2 ? 'К разбору' : 'Далее', 'next')
        }
      }
      const screen = $('#hangar')
      screen.classList.toggle('swift', !!short)
      screen.classList.toggle('finished3', !!wrapup)
      screen.dataset.task = hub ? 'station' : String(idx)
      const hue = ['#ff935e', '#6fe7fc', '#d7a0ff'][i] || '#ffba77'
      $('#hangar').style.setProperty('--glow3', earth ? '#ffbd78' : hue)
      sky.innerHTML = `<div><small>${cap}</small><h1>${titleText}</h1></div><div class="skyTools">${icon(audioOn ? 'sound' : 'muted', 'audio', audioOn ? 'Выключить звук' : 'Включить звук')}${icon('help', 'help', 'Управление и помощь')}${icon('pause', 'pauseGame', 'Меню')}</div>`
      if (short) {
        const leave = scene === 'hub' ? 'front' : scene === 'lab' ? 'toHub' : null
        if (leave)
          sky.firstElementChild.insertAdjacentHTML(
            'beforebegin',
            icon('back', leave, scene === 'hub' ? 'На главную' : refit ? 'На базу' : 'К заданиям'),
          )
        if (scene === 'lab' && wrapup && idx === 0) hint = 'Вращай ровер, чтобы рассмотреть сборку'
        if (scene === 'lab' && wrapup && idx === 2) hint = 'Посмотри на знак с двух расстояний'
      }
      gest.classList.remove('assisted')
      gest.textContent = hint
      const y = meters.scrollTop
      meters.innerHTML = body
      meters.scrollTop = fresh ? 0 : y
      bar.innerHTML = foot
      monitorEnabled = scene === 'lab'
      monitor.hidden = !monitorEnabled
      screen.classList.toggle('hasRelay', monitorEnabled)
      layoutPending = true
      canvas.style.cursor = hub ? 'pointer' : idx === 0 ? 'grab' : testing && !review ? 'crosshair' : 'default'
    }

    function chooseTopic(n) {
      const k = scene === 'choice' ? 'topics' : 'revised',
        a = S[k]
      if (a.includes(n)) a.splice(a.indexOf(n), 1)
      else {
        if (n > 3 || a.some((i) => i > 3)) a.length = 0
        if (a.length === 2) return toast('Уже выбраны две темы. Нажми ещё раз, чтобы снять отметку.')
        a.push(n)
        a.sort()
      }
      if (k === 'topics' && !a.includes(S.priority)) S.priority = -1
      if (n < 3) idx = n
      persist()
      paint()
    }
    function choose(n) {
      if (scene === 'hub' && (S.done[n] || (S.sequence && n !== assignee)))
        return toast(S.done[n] ? 'Эта станция уже пройдена' : 'Следующая станция — ' + names[assignee])
      if (scene === 'choice' || scene === 'plan') {
        const add = n === 3 && !selected().includes(3)
        chooseTopic(n)
        if (add && selected().includes(3)) notes()
        return
      }
      if (speedy() && scene === 'hub') return startQuick(n)
      idx = n
      rebuild()
    }
    function notes() {
      let html = ''
      if (scene === 'reflect') {
        html = !sub
          ? written(story[idx][6], 'explain', idx, 'Можно ответить устно')
          : '<h3>Что хочется повторить?</h3>' +
            selectLine('activity', idx, works, S.activity[idx], 'flow', true) +
            written('Что было особенно интересно?', 'insight', idx) +
            written('Где это пригодится?', 'useful', idx) +
            '<h3>Нужна помощь?</h3>' +
            selectLine('support', idx, aides, S.support[idx], 'flow')
      } else {
        if (selected().includes(3)) html += written('Своя тема', 'own')
        if (scene === 'choice') {
          if (S.topics.length === 2)
            html += `<p>Какая тема важнее? Можно оставить обе на равных.</p><div class="options">${S.topics.map((i) => button(topics[i], 'priority:' + i, S.priority === i, 'choice')).join('')}</div>`
          html += written('Какой момент запомнился и почему?', 'reason')
        } else
          html +=
            '<p>Первый выбор — ' +
            S.topics.map((i) => (i === 3 ? esc(S.initialOwn || topics[3]) : topics[i])).join(' + ') +
            '</p>' +
            recs() +
            written('Что повлияло на решение?', 'change') +
            written('Что попробуешь и когда?', 'step') +
            selectLine('aid', -1, aides, S.aid, 'flow')
      }
      dialog('Бортовой журнал', html + row(btn('Готово', 'close', true)))
    }
    function help() {
      const active = scene === 'lab' || (earth && !hub)
      let html =
        active && !earth
          ? `<p>${story[idx][1]}</p>` + row(btn('Подсказка', 'hint1'), btn('Пример шага', 'hint2'))
          : ''
      html += `<p>${gest.textContent}. Кнопки дублируют жесты.</p><p>На компьютере E выполняет основное действие. Esc открывает меню. Стрелки или WASD управляют стендом.</p>`
      if (active)
        html += `<p>${[
          earth
            ? 'Колёса меняются нажатием или стрелками вверх и вниз.'
            : 'Перетащи комплект с кнопки диаметра на ровер или нажми на нужный размер. Вверх и вниз меняют подъём. Влево и вправо поворачивают ровер. Просвет равен половине диаметра плюс подъём минус 9 см. Расход в игре условный.',
          'Начни путь на оранжевой клетке. Веди по горизонтали и вертикали. Нажми на блок для изменения повтора от 1 до 4. Чтобы вернуться на шаг, нажми Backspace.',
          'Стрелки двигают курсор. Пробел закрашивает клетку или стирает её. Отмена возвращает предыдущий штрих.',
        ].at(idx)}</p>`
      if (scene === 'lab' && !idx) html += trialLog(S.eng.tests, true)
      if (scene === 'pre' || scene === 'reflect') html += '<p>' + legend + '</p>'
      dialog('Как играть', html + row(btn('Понятно', 'close', true)))
    }
    function menu() {
      if (refit && Outpost.isDemo())
        return dialog(
          'Демонстрация',
          '<p>Можно менять технику и проверять свои решения. При выходе изменения исчезнут.</p>' +
            row(btn('Продолжить', 'close', true), btn('На базу', 'outpost')),
        )
      if (refit)
        return dialog(
          'Ремонт базы',
          '<p>Можешь менять решения и устанавливать их после проверки. Ответы в профориентационном отчёте не изменятся.</p><p>' +
            (guest
              ? 'В гостевом режиме черновик исчезнет после перезагрузки.'
              : 'Черновик сохранён в этой игре.') +
            '</p>' +
            row(btn('Продолжить', 'close', true), btn('На базу', 'outpost'), btn('Сохранить файл', 'download')),
        )

      const trials = ['lab', 'predict', 'reflect'].includes(scene)
      dialog(
        'Экспедиция «Полюс-7»',
        `<p>${calls[S.avatar.name]} · Уровень ${level()} · Пройдено ${total()} из 3</p><p>${guest ? 'Гостевая игра. При перезагрузке прогресс исчезнет.' : memory ? 'Хранилище недоступно. Не закрывай вкладку.' : 'Прогресс сохраняется на этом устройстве.'}</p>` +
          row(btn('Продолжить', 'close', true), btn('Пилот', 'edit'), btn('Управление', 'labHelp')) +
          (trials ? row(btn('На базу', 'backHub'), btn('Оставить без оценки', 'skipAsk')) : '') +
          (earth ? row(btn('Другая задача', 'redoEarth'), btn('К отчёту', 'report')) : '') +
          row(
            btn('Сохранить файл', 'download'),
            btn('На главную', 'home'),
            guest ? btn('Выйти', 'exitGuest') : '',
          ),
      )
    }
    function nextPage(back) {
      if (scene === 'reflect') {
        if (sub === 0 || back) {
          sub = back ? 0 : 1
          paint(true)
        }
        return
      }
      if (back || idx < 2) {
        clearTimeout(quickTimer)
        quizLock = false
        idx += back ? -1 : 1
        if (speedy() && scene === 'final') {
          S.quickStep = idx
          persist()
        }
        review = scene === 'final' && idx === 2
        rebuild()
        return
      }
      if (scene === 'pre') actions.hub()
      else {
        go('plan')
        dispatch('review')
      }
    }
    function dispatch(what) {
      lastInput = performance.now()
      helpStage = 0
      if (fittingDrag) clearFit()
      if (!room || disposed || !what) return
      const [k, v] = what.split(':'),
        j = Number(v)
      dirty = true
      if (k !== 'audio') {
        mixer.unlock()
        mixer.cue('step', 0.36)
      }
      switch (k) {
        case 'next':
          return nextPage(false)
        case 'prev':
          return nextPage(true)
        case 'audio':
          audioOn = mixer.toggle()
          return paint()
        case 'pauseGame':
          return menu()
        case 'help':
          return speedy() && hub ? actions.welcome() : help()
        case 'front':
          return go('home')
        case 'install':
          if (refit && wrapup) refit.install()
          return
        case 'toHub':
          if (refit) return refit.leave()
          S.roam = false
          return actions.hub()
        case 'clue':
          if (guide && S.hint[idx] === 2) guide = false
          else {
            guide = true
            S.hint[idx] = Math.min(2, S.hint[idx] + 1)
          }
          persist()
          paint()
          return
        case 'fullIntro':
        case 'edit':
        case 'quickPickAgain':
          return actions[k]()
        case 'revise':
          showRange(false)
          review = false
          wrapup = false
          far = false
          S.ready3[idx] = false
          persist()
          resetRun()
          paint(true)
          return
        case 'pilot':
          dialog(
            'Пилот и рюкзак',
            '<p>Что возьмёшь с собой? Этот выбор не влияет на результат.</p>' +
              selectLine('kit', -1, kits, S.kit) +
              `<label class="check"><input id="journal" type="checkbox" ${S.notes ? 'checked' : ''}> Сохранять ручные заезды по трассе на этом устройстве для повтора. Записываются движение, скорость и кнопки. Можно удалить в профиле.</label>` +
              row(btn('Сменить скафандр', 'edit'), btn('Готово', 'close', true)),
          )
          $('#journal').onchange = (e) => {
            S.notes = e.target.checked
            persist()
          }
          return
        case 'preSkip':
          return actions.hub()
        case 'select':
          return choose(j)
        case 'other':
          return choose(j + 3)
        case 'priority':
          S.priority = S.priority === j ? -1 : j
          persist()
          return notes()
        case 'earthStart':
        case 'ownTask':
          f().topic = k === 'ownTask' ? 3 + j : idx
          f().startedDay = diffDay()
          return go('earth')
        case 'pause':
          f().pause = j
          break
        case 'explain':
          return dialog(
            'Мой расчёт',
            followInput('Как ты сравнил колёса?', 'explain') + row(btn('Готово', 'close', true)),
          )
        case 'hub':
          return go('hub')
        case 'world':
          S.roam = true
          persist()
          return go('world')
        case 'ride':
        case 'enter':
          S.i = idx
          S.auto = false
          return go(k === 'ride' ? 'drive' : 'predict')
        case 'lab':
        case 'reflect':
          return go(k)
        case 'earn':
          if (refit) return
          if (speedy()) {
            S.roam = false
            S.ready3[idx] = false
          }
          S.done[idx] = true
          S.skipped[idx] = false
          refreshPic()
          persist()
          mixer.cue('link')
          const prize = 'Уровень ' + level() + ' · ' + loot[idx]
          if (speedy()) award = prize
          const earned = idx
          const leave = actions.hub()
          if (page !== 'world') Restart.play(earned)
          if (!S.quick && !modal.open) toast(prize)
          return leave
        case 'notes':
          return notes()
        case 'review':
          return dialog(
            'Разбор экспедиции',
            knowledge() + evidence() + tripNotes() + row(btn('Далее', 'close', true)),
          )
        case 'lock':
          S.quickStep = 0
          return actions.lock()
        case 'complete':
        case 'report':
        case 'redoEarth':
        case 'finishEarth':
          return actions[k]()
        case 'trialLog':
          return dialog('Сравнение сборок', trialLog(S.eng.tests, true) + row(btn('К стенду', 'close', true)))
        case 'try':
          if (review) {
            review = false
            far = false
            result = ''
            paint()
            return
          }
          return launch()
        case 'step':
          return launch(true)
        case 'h':
        case 'w':
        case 'd':
          if (mode) return
          if (!earth && S.eng[k] !== j) mixer.cue(k === 'w' ? 'wheel' : 'hydraulic', 0.73)
          if (earth) f().diameter = j
          else S.eng[k] = j
          return edited()
        case 'arrow':
          return setRoute(steps().concat(j))
        case 'block': {
          const c = commands()
          c[j][1] = (c[j][1] % 4) + 1
          if (earth) return setRoute(unroll(c))
          return edited()
        }
        case 'original':
          S.code.cmd = originalProgram()
          return edited()
        case 'undo':
        case 'clear':
        case 'bolt':
          if (idx === 1) {
            if (k === 'clear' && steps().length) undoPath = steps()
            if (k === 'undo' && !steps().length && undoPath) {
              const last = undoPath
              undoPath = null
              return setRoute(last)
            }
            return setRoute(k === 'undo' ? steps().slice(0, -1) : [])
          }
          if (k === 'undo') {
            if (undos.length) replacePixels(undos.pop())
          } else {
            remember()
            replacePixels(k === 'bolt' ? bolt.slice() : [])
            if (k === 'bolt') S.art.pattern = true
          }
          return edited()
        case 'near':
        case 'far':
          far = k === 'far'
          break
        case 'ink':
        case 'bg':
          S.art[k] = j
          return edited()
        case 'exp':
        case 'before':
        case 'pre':
        case 'predict':
        case 'post':
        case 'after':
        case 'future':
        case 'testAnswer':
        case 'quiz':
          if (k === 'quiz' && speedy()) {
            if (quizLock) return
            quizLock = true
            S.quiz[idx] = j
            persist()
            paint()
            quickTimer = setTimeout(
              () => {
                quizLock = false
                if (disposed || scene !== 'final' || modal.open) return
                if (idx === 2) return actions.complete()
                nextPage(false)
              },
              reduce ? 120 : 320,
            )
            return
          }
          S[k][idx] = j
          break
      }
      persist()
      paint()
    }
    // A tyre can be fitted by tap, keyboard, or by carrying the live part onto the chassis.
    let fittingDrag = null,
      suppressClick = 0
    const busyWheel = () => scene !== 'lab' || idx !== 0 || mode || wrapup || modal.open || !model?.bogies
    function clearFit() {
      if (!fittingDrag) return
      fittingDrag.part?.removeFromParent()
      fittingDrag = null
      $('#hangar')?.classList.remove('fitWheel')
      dirty = true
    }
    on(meters, 'pointerdown', (e) => {
      const el = e.target.closest('[data-do^="w:"]')
      if (!el || busyWheel() || drag || fittingDrag || e.button !== 0) return
      el.setPointerCapture(e.pointerId)
      fittingDrag = { el, id: e.pointerId, x: e.clientX, y: e.clientY, w: +el.dataset.do.slice(2) }
    })
    on(meters, 'pointermove', (e) => {
      const a = fittingDrag
      if (
        !a ||
        e.pointerId !== a.id ||
        busyWheel() ||
        (Math.hypot(a.x - e.clientX, a.y - e.clientY) < 8 && !a.part)
      )
        return
      if (!a.part) {
        a.part = model.bogies.find((b) => b.s === 1).t.clone()
        room.scene.add(a.part)
        a.part.rotation.set(0, -1.31, 0.02)
        $('#hangar').classList.add('fitWheel')
        mixer.unlock()
        mixer.cue('wheel')
      }
      const bounds = canvas.getBoundingClientRect(),
        cam = room.cam
      const direction = new THREE.Vector3(
        ((e.clientX - bounds.x) / bounds.width) * 2 - 1,
        1 - ((e.clientY - bounds.y) / bounds.height) * 2,
        0.25,
      )
        .unproject(cam)
        .sub(cam.position)
        .normalize()
      const distance = cam.position.distanceTo(new THREE.Vector3(0, 1.2, 0)) - 3.05
      a.part.position.copy(cam.position).addScaledVector(direction, distance)
      a.part.scale.setScalar(0.82 + a.w * 0.14)
      a.valid = room.pick(canvas, e, [model.turn]) >= 0 && !e.target.closest('#touchbar')
      gest.textContent = a.valid ? 'Отпусти, чтобы установить комплект' : 'Перенеси колесо на ровер'
      dirty = true
    })
    on(meters, 'pointerup', (e) => {
      const a = fittingDrag
      if (!a || a.id !== e.pointerId) return
      clearFit()
      if (!a.part) return
      suppressClick = performance.now() + 320
      if (a.valid && !busyWheel()) {
        dispatch('w:' + a.w)
        mixer.cue('scan')
      } else paint()
    })
    on(meters, 'lostpointercapture', () => {
      if (fittingDrag) {
        clearFit()
        paint()
      }
    })
    function pointer(e, first = false) {
      if (!model || !drag || drag.id !== e.pointerId || modal.open) return
      let dx = e.clientX - drag.x,
        dy = e.clientY - drag.y
      if (Math.hypot(dx, dy) > 6) drag.moved = true
      if (hub || review || (wrapup && idx !== 0)) return
      if (idx === 0) {
        if (drag.moved && !drag.axis) drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
        if (drag.axis === 'x' || scene !== 'lab') angle = drag.angle + dx * 0.013
        if (!mode && !wrapup && scene === 'lab' && drag.axis === 'y') {
          const h = clamp(drag.h - Math.round(dy / clamp(zone.clientHeight * 0.13, 27, 64)), 0, 2)
          if (h !== S.eng.h) dispatch('h:' + h)
        }
      } else if (scene === 'lab' || earth) {
        const j = room.pick(canvas, e, idx === 1 ? model.cells : model.tiles)
        if (j === -1) return
        if (idx === 1) extend(j, first)
        else inkCell(j, first || drag.last == null)
      }
      dirty = true
    }
    on(canvas, 'pointerdown', (e) => {
      if (!room || drag || e.button !== 0) return
      if (expanded) {
        showRange(false)
        return
      }
      mixer.unlock()
      canvas.setPointerCapture(e.pointerId)
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, h: S.eng.h, angle, moved: false }
      pointer(e, true)
    })
    on(canvas, 'pointermove', (e) => {
      if (!drag) return
      const events = e.getCoalescedEvents?.() || []
      if (events.length > 1 && idx !== 0) for (const p of events.slice(-16)) pointer(p)
      else pointer(e)
    })
    on(canvas, 'pointerup', (e) => {
      if (!drag || drag.id !== e.pointerId) return
      if (drag.moved && idx === 2) pointer(e)
      flushStroke()
      const click = !drag.moved
      drag = null
      if (!click || !room) return
      if (keyfield()) {
        let k = room.keyHit(canvas, e)
        if (k >= 0) return dispatch(keyfield() + ':' + k)
      }
      if (hub && idx < 3) {
        let i = room.pick(
          canvas,
          e,
          model.stations.map((s) => s.o),
        )
        if (i >= 0) dispatch('select:' + i)
      } else if (
        idx === 0 &&
        !wrapup &&
        !mode &&
        (scene === 'lab' || earth) &&
        room.pick(
          canvas,
          e,
          model.bogies.map((b) => b.hub),
        ) >= 0
      ) {
        dispatch('w:' + (((earth ? f().diameter : S.eng.w) + 1) % 3))
      }
    })
    on(canvas, 'lostpointercapture', () => {
      flushStroke()
      drag = null
    })
    on(document, 'click', (e) => {
      const b = e.target.closest('[data-do]')
      if (b && !b.disabled) {
        if (e.detail && b.dataset.do.startsWith('w:') && performance.now() < suppressClick) return
        const k = b.dataset.do,
          keys = e.detail === 0 && e.isTrusted
        dispatch(k)
        if (keys && !modal.open) document.querySelector('[data-do="' + k + '"]')?.focus({ preventScroll: true })
      }
    })
    on(window, 'keydown', (e) => {
      if (
        !room ||
        disposed ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        modal.open ||
        e.target.closest?.('textarea,input,select')
      )
        return
      const d =
        ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'KeyW', 'KeyD', 'KeyS', 'KeyA'].indexOf(e.code) % 4
      if (e.code === 'KeyV' && monitorEnabled && !e.repeat) {
        e.preventDefault()
        showRange(!expanded)
        return
      }
      if (e.code === 'Escape' && expanded) {
        e.preventDefault()
        showRange(false)
        return
      }
      if (e.code === 'Escape') {
        e.preventDefault()
        if (!e.repeat) menu()
        return
      }
      if ((e.code === 'Enter' || e.code === 'Space') && e.target.closest?.('button')) return
      if (e.code === 'KeyE' || e.code === 'Enter') {
        if (speedy() && scene === 'hub') {
          e.preventDefault()
          if (!e.repeat) choose(idx)
          return
        }
        if (speedy() && scene === 'final') {
          e.preventDefault()
          if (!e.repeat) dispatch('quiz:' + (S.quiz[idx] >= 0 ? S.quiz[idx] : 3))
          return
        }
        e.preventDefault()
        if (!e.repeat) {
          const run = earth && !hub && (!currentTested() || mode)
          bar.querySelector(run ? '[data-do=try]:not(:disabled)' : '.prime3:not(:disabled)')?.click()
        }
        return
      }
      if (keyfield() && Number(e.key) >= 1 && Number(e.key) <= keyCount())
        return dispatch(keyfield() + ':' + (Number(e.key) - 1))
      if (hub && idx < 3) {
        const n = Number(e.key) - 1
        if (n >= 0 && n < 3) return dispatch('select:' + n)
        if (d >= 0) {
          e.preventDefault()
          let n = idx
          for (let k = 0; k < 3; k++) {
            n = (n + (d === 1 || d === 2 ? 1 : 2)) % 3
            if (scene !== 'hub' || (!S.done[n] && (!S.sequence || assignee === n))) break
          }
          if (speedy() && scene === 'hub') {
            idx = n
            paint()
            return
          }
          if (scene === 'choice' || scene === 'plan') {
            $('#bayMeters [data-do="select:' + n + '"]').focus()
            idx = n
            dirty = true
          } else choose(n)
        }
        return
      }
      if (wrapup) {
        if (!refit && /^[12345]$/.test(e.key)) dispatch('post:' + (Number(e.key) - 1))
        return
      }
      if (scene !== 'lab' && !earth) return
      if (e.code === 'Backspace' && idx !== 0 && !review) {
        e.preventDefault()
        return dispatch('undo')
      }
      if (d >= 0) {
        e.preventDefault()
        if (idx === 0) {
          if (d % 2) {
            angle += (d === 1 ? 1 : -1) * 0.18
            dirty = true
          } else
            dispatch((earth ? 'w:' : 'h:') + clamp((earth ? f().diameter : S.eng.h) + (d === 0 ? 1 : -1), 0, 2))
        } else if (idx === 1) dispatch('arrow:' + d)
        else if (!review) {
          if (focus < 0) focus = 24
          else
            focus = clamp((focus % 7) + axis[d][0], 0, 6) + 7 * clamp(Math.floor(focus / 7) + axis[d][1], 0, 6)
          dirty = true
        }
      }
      if (idx === 2 && e.code === 'Space' && !review && !e.repeat) {
        e.preventDefault()
        let j = focus < 0 ? 24 : focus
        remember()
        const p = currentPixels()
        replacePixels(p.includes(j) ? p.filter((n) => n !== j) : [...p, j])
        edited()
        focus = j
      }
    })

    // The telescope shares a single GL context with the workbench.
    const monitor = $('#watch9'),
      panel = $('#console3'),
      status9 = $('#relayStatus')
    let expanded = false,
      screenRect,
      screenBox,
      monitorEnabled = false,
      layoutPending = true
    function showRange(open) {
      expanded = !!open && scene === 'lab'
      layoutPending = true
      monitor.setAttribute('aria-pressed', expanded)
      monitor.setAttribute('aria-label', expanded ? 'Вернуться к стенду' : 'Развернуть вид базы')
      $('#relayTag').textContent = expanded ? 'К СТЕНДУ' : 'ВИД БАЗЫ'
      $('#relayZoom').textContent = expanded ? '↩' : '⛶'
      $('#hangar').classList.toggle('broadcast', expanded)
      dirty = true
    }
    function layoutFeed() {
      layoutPending = false
      if (!monitorEnabled) return
      const css = getComputedStyle(panel),
        p = getComputedStyle(meters)
      const maxH = css.maxHeight.endsWith('%')
        ? (innerHeight * parseFloat(css.maxHeight)) / 100
        : css.maxHeight.endsWith('px')
          ? parseFloat(css.maxHeight)
          : panel.clientHeight
      const natural =
        Array.from(meters.children).reduce((n, j) => n + j.offsetHeight, 0) +
        parseFloat(p.paddingTop) +
        parseFloat(p.paddingBottom) +
        Math.max(meters.childElementCount - 1, 0) * (parseFloat(p.rowGap) || 0)
      const avail = maxH - natural - bar.offsetHeight - 4
      const h = Math.floor(clamp(avail, 38, Math.min(189, monitor.clientWidth * 0.5)))
      monitor.style.height = h + 'px'
      monitor.classList.toggle('mini9', h < 106)
      screenRect = monitor.getBoundingClientRect()
      screenBox = zone.getBoundingClientRect()
      if (h < 106)
        screenRect = {
          left: screenRect.left,
          top: screenRect.top,
          height: h,
          width: Math.round(Math.min(h * 1.88, screenRect.width * 0.39)),
        }
      monitor.style.setProperty('--sample', screenRect.width + 'px')
    }
    function statusFeed({ line, success }) {
      if (status9.textContent !== line) status9.textContent = line
      monitor.classList.toggle('ready9', success)
    }
    on(monitor, 'click', () => {
      mixer.unlock()
      mixer.cue('ping', 0.6)
      showRange(!expanded)
    })
    function draw(dt) {
      const s = reduce ? 0.75 : dt
      room.keypad(keyCount(), S[keyfield()]?.[idx], idx, s)
      if (hub) {
        model.update(t, selected(), idx, s, !earth && scene !== 'pre')
        room.view(8.2, 4.36, 1.16, 0.36, s)
      } else if (idx === 0) {
        let config = earth ? { w: Math.max(0, f().diameter), h: 0, d: 1 } : S.eng
        if (scene === 'final') config = { w: 1, h: S.quiz[0] === 0 ? 1 : 0, d: +(S.quiz[0] === 1), demo: true }
        if (scene === 'predict') config = { w: +(S.predict[0] === 0), h: +(S.predict[0] === 1), d: 0 }
        model.update(t, s, config, angle, progress, scene)
        room.view(7.83, 5.12, 1.34, 0.297, s)
      } else if (idx === 1) {
        model.update(t, s, routeFrame())
        room.view(earth ? 5.35 : 6.55, earth ? 4.91 : 5.89, 0.15, 1.059, scene === 'lab' || earth ? 1 : s)
      } else {
        const a = S.art,
          example = scene === 'predict' || (scene === 'final' && !a.pixels.length)
        const mono = earth || (scene === 'final' && S.quiz[2] === 1)
        model.update(
          t,
          s,
          example ? bolt : currentPixels(),
          mono ? inks[0] : example ? '#ff872b' : inks[a.ink],
          mono ? inks[1] : example ? inks[0] : inks[a.bg],
          review,
          focus,
          -0.12,
        )
        if (review) room.view(far ? 13.6 : 8.15, far ? 8 : 4.94, 1.66, 0.21, s)
        else room.view(6.94, 5.45, 2.25, 0.123, scene === 'lab' || earth ? 1 : s)
      }
      if (layoutPending) layoutFeed()
      room.render(
        monitorEnabled
          ? {
              idx,
              t,
              dt,
              calm: reduce || !!S.calm,
              rect: screenRect,
              zone: screenBox,
              large: expanded,
              progress,
              checked: !!(result || wrapup) && !mode,
              moving: !!mode,
              far,
              eng: idx === 0 ? snapshot() : null,
              art: idx === 2 ? artStats() : null,
              code: idx === 1 ? trace() : null,
              run: idx === 1 ? routeFrame() : null,
              update: statusFeed,
            }
          : null,
      )
      dirty = false
    }
    // Wait for the player. Keep both difficulty and unassisted classroom prompts unchanged.
    let lastInput = performance.now(),
      helpStage = 0
    function nudge(now) {
      if (
        scene !== 'lab' ||
        !speedy() ||
        guide ||
        mode ||
        drag ||
        fittingDrag ||
        wrapup ||
        review ||
        helpStage >= 2
      )
        return
      if (now - lastInput < (helpStage ? 19500 : 8600)) return
      const second = helpStage++ > 0
      let line = '',
        key = ''
      if (idx === 0) {
        const a = snapshot()
        if (a.gap < 15) {
          line = second ? 'Выбери подъём, затем проверь просвет.' : 'Перетащи колесо с кнопки на ровер.'
          key = second ? 'h:2' : 'w:1'
        } else if (!a.d) {
          line = 'Подключи среднюю пару колёс.'
          key = 'd:1'
        } else if (a.cost > 102) {
          line = 'Попробуй колёса поменьше.'
          key = 'w:' + Math.max(0, a.w - 1)
        } else {
          line = 'Теперь можно испытать сборку.'
          key = 'try'
        }
      } else if (idx === 1) {
        const route = trace()
        if (route.error && S.code.runs) {
          const last = route.blocks.at(-1) ?? 0
          line = 'Сравни блок перед поворотом с картой.'
          key = 'block:' + last
        } else if (steps().length) {
          line = second ? 'Наблюдай за каждым шагом робота.' : 'Проверь программу по шагам.'
          key = 'step'
        } else {
          line = 'Начни с оранжевой клетки внизу слева.'
          key = 'arrow:1'
        }
      } else {
        const a = artStats()
        if (!a.pixels.length) {
          line = second ? 'Попробуй изменить готовый образец.' : 'Проведи по клеткам в центре.'
          key = second ? 'bolt' : ''
        } else if (!a.free) {
          line = 'Коснись закрашенных клеток на краю.'
        } else if (a.ratio < 3) {
          line = 'Знак теряется. Смени цвет фона.'
          key = 'bg:' + (a.ink === 0 ? 1 : 0)
        } else if (a.pixels.length > 22) line = 'Убери лишнее повторным касанием.'
        else if (a.pixels.length < 6) line = 'Добавь ещё несколько клеток.'
        else {
          line = 'Посмотри, как знак виден издалека.'
          key = 'try'
        }
      }
      gest.textContent = 'Искра  ·  ' + line
      gest.classList.add('assisted')
      document.querySelectorAll('.signalPart').forEach((e) => e.classList.remove('signalPart'))
      if (key) document.querySelector('[data-do="' + key + '"]')?.classList.add('signalPart')
      if (!second) mixer.cue('guide', 0.45, 0.32)
    }
    function loop(now) {
      if (disposed || !room || !model) return
      raf = requestAnimationFrame(loop)
      const elapsed = Math.min(0.45, (now - last) * 0.001)
      last = now
      if (document.hidden || modal.open) return
      nudge(now)
      if (strokePending) flushStroke()
      if (mode && !codePaused) {
        timer += elapsed
        if (mode === 'lift') {
          progress = timer / 2.05
          if (progress >= 1) finishTest()
        } else if (timer >= 0.39) {
          const remainder = timer - 0.39
          advance()
          if (mode) timer = remainder
        }
        dirty = true
      }
      if (!dirty && (reduce || now - drawTime < (drag ? 15 : 32))) return
      const active = !!mode && !codePaused
      mixer.tick(active ? (idx === 0 ? 9 : 4) : 0, active, 0, false)
      const dt = Math.min(0.16, (now - drawTime) * 0.001)
      if ((!reduce || active) && dt > 0 && !modal.open) {
        frameCost = dt >= 0.159 ? 0.16 : frameCost * 0.86 + dt * 0.14
        if (frameCost > 0.059 && (ren.shadowMap.enabled || ren.getPixelRatio() > 0.7)) lagFrames++
        else lagFrames = Math.max(0, lagFrames - 1)
        if (lagFrames >= (frameCost > 0.135 ? 3 : 15)) {
          lagFrames = frameCost = 0
          ren.setPixelRatio(Math.max(0.68, ren.getPixelRatio() * (dt >= 0.159 ? 0.69 : 0.83)))
          ren.shadowMap.enabled = false
          resize()
        }
      }
      if (!reduce || active) t += dt
      drawTime = now
      draw(dt)
    }
    function rebuild() {
      hub = ['pre', 'hub', 'choice', 'plan'].includes(scene) || (earth && (f().topic < 0 || f().topic > 2))
      room.set(earth, idx)
      model = room.use(hub ? 'hub' : ['garage', 'table', 'signage'][idx], earth && !hub)
      paint(true)
    }
    function change(dest) {
      showRange(false)
      clearFit()
      lastInput = performance.now()
      helpStage = 0
      clearTimeout(quickTimer)
      quizLock = false
      guide = false
      wrapup = false
      scene = dest
      earth = scene === 'earth'
      document.body.dataset.scene = scene
      sub = 0
      review = false
      far = false
      drag = null
      undos = []
      undoPath = null
      strokePending = false
      angle = 2.08
      resetRun()
      assignee = nextIndex()
      idx = earth
        ? Math.max(0, f().topic)
        : scene === 'hub'
          ? assignee
          : ['pre', 'final', 'choice', 'plan'].includes(scene)
            ? 0
            : S.i
      if (speedy() && scene === 'final') idx = S.quickStep || 0
      if (speedy() && scene === 'hub' && S.order.length && !S.done[S.i]) idx = S.i
      if ((scene === 'predict' || scene === 'lab') && !S.order.includes(idx)) {
        S.order.push(idx)
        if (!refit) persist()
      }
      if (scene === 'reflect' && idx === 2) review = true
      if (
        !refit &&
        scene === 'lab' &&
        idx === 1 &&
        S.code.history.length &&
        JSON.stringify(currentCode().cmd) === JSON.stringify(S.code.cmd)
      )
        result = currentCode().text
      if (!['hub', 'choice'].includes(scene)) award = ''
      if (
        !refit &&
        speedy() &&
        scene === 'lab' &&
        S.ready3[idx] &&
        [currentEng(), currentCode(), currentArt()][idx]
      ) {
        wrapup = true
        review = idx === 2
        if (idx === 1) runStep = trace().path.length - 1
        result = idx === 2 && workSuccess(idx) ? 'Видно, что здесь зарядка?' : fact(idx)
      }
      if (room) rebuild()
    }
    function resize() {
      if (room && !disposed) {
        layoutPending = true
        room.resize(canvas, zone)
        dirty = true
      }
    }
    function fallback(err) {
      if (disposed) return
      console.warn('3D workshop:', err)
      flat = true
      if (refit && Outpost.isDemo()) return Outpost.visit()
      if (refit) {
        go('result')
        toast('Нет 3D-графики. Отчёт сохранён.')
        return
      }
      go(scene)
      toast('3D недоступно. Включён облегчённый режим.')
    }
    const watcher = new ResizeObserver(resize)
    live = { change, help }
    cleanup = () => {
      clearTimeout(quickTimer)
      disposed = true
      live = null
      watcher.disconnect()
      ac.abort()
      cancelAnimationFrame(raf)
      mixer.dispose()
      room?.dispose()
      ren?.dispose()
      ren?.forceContextLoss()
    }
    on(canvas, 'webglcontextlost', fallback)
    on(window, 'resize', resize)
    on(window, 'polusfilmstart', () => mixer.pause(true))
    on(window, 'polusfilmstop', () => {
      if (disposed) return
      if (audioOn !== polarAudioOn) audioOn = mixer.toggle()
      mixer.pause(document.hidden)
      if (room) paint()
      dirty = true
    })
    on(modal, 'close', () => {
      dirty = true
    })
    on(document, 'visibilitychange', () => {
      mixer.pause(document.hidden || modal.classList.contains('film7'))
      dirty = true
    })
    change(dest)
    try {
      const small = innerWidth < 920 || Math.min(innerWidth, innerHeight) < 560
      ren = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
      ren.setPixelRatio(
        Math.min(devicePixelRatio || 1, small ? 1.5 : 1.6, Math.sqrt(2900000 / (innerWidth * innerHeight))),
      )
      Promise.all(polarTextures.map((n) => new THREE.TextureLoader().loadAsync(n)))
        .then((textures) => {
          if (disposed) {
            textures.forEach((t) => t.dispose())
            return
          }
          room = Hangar.build(ren, textures, small)
          resize()
          rebuild()
          watcher.observe(zone)
          draw(0.5)
          $('#wake')?.remove()
          last = drawTime = performance.now()
          raf = requestAnimationFrame(loop)
        })
        .catch(fallback)
    } catch (e) {
      fallback(e)
    }
  }
  actions.labHelp = () => live?.help()
  return { active: () => !!live, handles, start, change: (d) => live.change(d) }
})()
