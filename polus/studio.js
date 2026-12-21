// One small action per scene. Completion, self-reported interest and the final choice stay separate.
const Workshop = (() => {
  const titles = [null, null, 'Тетрадь', 'Продолжи ряд', 'Логотип базы', 'Жилой модуль']
  const tips = [
    null,
    null,
    'Напиши цифру в рамке или введи число на клавиатуре.',
    'Найди правило и впиши следующее число.',
    'Рисуй по клеткам. Твой знак появится на ровере и в комнате.',
    'Выбери отделку и расставь три предмета. Бюджет — 100 монет.',
  ]
  const skills = [null, null, 'Математика', 'Закономерности', 'Графический дизайн', 'Дизайн интерьера']
  const steps = [
    null,
    null,
    'Придумай две задачи про запасы станции. Покажи два способа решения одной из них.',
    'Придумай ряд из пяти чисел. Предложи другу угадать правило и придумать другое с таким же началом.',
    'Сделай знаки для трёх помещений. Покажи их без подписей и проверь, что поймут одноклассники.',
    'Измерь комнату, нарисуй её в масштабе и сравни два варианта расстановки. Проверь ширину прохода.',
  ]
  const interests = ['Не моё', 'Любопытно', 'Хочу ещё']
  const pair = (i) => [i * 2, i * 2 + 1]
  const count = () => S.six.complete.slice(2).filter(Boolean).length
  const unlocked = (i) => !S.sequence || S.sequence.indexOf('ИПД'[i]) <= total()
  const tone = (n) => stationColors[n >> 1]
  const act = (key, text, cls = '', attr = '') =>
    `<button class="${cls}" data-w="${key}" ${attr}>${text}</button>`
  const tool = (key, icon, label, cls = '') => act(key, ic(icon), cls, `aria-label="${label}" title="${label}"`)
  const tag = (t) => `<div class="wtag">${t}</div>`

  const handles = (dest) => ['pre', 'hub', 'lab', 'choice', 'result'].includes(dest)
  Object.assign(icons, {
    math: 'M5 7h14M5 17h14M9 3v8m6 2v0m-7 8v0',
    undo: 'M9 4 3 10l6 6M3 10h11a7 7 0 0 1 7 7v2',
    redo: 'm15 4 6 6-6 6m6-6H10a7 7 0 0 0-7 7v2',
    erase: 'm3 14 10-11 8 7-10 11H9l-6-5zM8 9l8 7m-5 5h10',
    paint: 'm3 13 10-10 8 8-10 10zM5 2l8 8M5 15h12m3 1q-4 6 0 6t0-6',
    smooth: 'M3 18C12 18 9 6 21 6M3 12V6h7m4 12h7v-6',
    trash: 'M3 5h18m-13 0V3h8v2M5 5l1 16h12l1-16m-9 4v8m4-8v8',
    pencil: 'm4 15 12-12 5 5-12 12-6 1zM13 6l5 5',
    palette:
      'M12 3a9 9 0 1 0 0 18q3 0 2-3c-1-2 0-4 3-4q5 0 4-4a9 9 0 0 0-9-7M7 10h.4m3-3h.4m3 0h.4m2 3h.4M7 14h.4',
    flip: 'M3 8a9 8 0 1 1 0 8M3 3v5h5',
    grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  })
  function open(n) {
    if (n < 2 || n > 5 || !S.six || !unlocked(n >> 1)) return
    S.i = n >> 1
    S.six.task = n
    S.roam = false
    go('lab')
  }
  function installed() {
    const x = S.six,
      c = x.complete
    // The station sends its own courier after calibration. No student program is generated or credited.
    const eng = S.polar?.scans?.some(Boolean) ? { w: 0, h: 2, d: 1, gap: 16, cost: 96, score: 3 } : null
    const auto =
      c[2] && c[3]
        ? {
            cmd: [
              [1, 1],
              [0, 3],
              [1, 2],
              [0, 1],
              [1, 1],
            ],
          }
        : null
    const parts = [eng, auto, c[4] ? S.art : null],
      ok = parts.map(Boolean)
    return { parts, ok, count: ok.filter(Boolean).length }
  }
  function fact(i) {
    const x = S.six
    return pair(i)
      .map((k) => titles[k] + ' · ' + (x.complete[k] ? 'готово' : S.done[i] ? 'пропущено' : 'в работе'))
      .join(' / ')
  }
  function clean(x, r) {
    const num = (n, max, min = 0) => Number.isInteger(n) && n >= min && n <= max
    const a = (v, n, f) => Array.isArray(v) && v.length === n && v.every(f)
    if (
      !num(x.task, 5) ||
      !a(x.complete, 6, (t) => typeof t === 'boolean') ||
      !a(x.ratings, 6, (t) => num(t, 2, -1)) ||
      !a(x.math, 2, (t) => num(t, 4)) ||
      !num(x.lift, 2) ||
      !num(x.sun, 100) ||
      !Interior.valid(x.room) ||
      !num(x.pick ?? -1, 6, -1)
    )
      throw Error('workshop')
    if (
      !['launch', 'brief', 'avatar', 'pre', 'hub', 'lab', 'choice', 'result'].includes(r.stage) ||
      (r.stage === 'lab' && x.task >> 1 !== r.i) ||
      (r.stage === 'result' && r.finish <= 0)
    )
      throw Error('stage')
    if (
      (x.complete[5] && !Interior.ready(x.room)) ||
      (x.complete[0] && x.lift !== 2) ||
      (x.complete[1] && Math.abs(x.sun - 76) > 5) ||
      (x.complete[2] && x.math[0] !== 4) ||
      (x.complete[3] && x.math[1] !== 4)
    )
      throw Error('unfinished')
    return {
      task: x.task,
      complete: x.complete,
      ratings: x.ratings,
      math: x.math,
      room: Interior.copy(x.room),
      theme: Number.isInteger(x.theme) && x.theme >= 0 && x.theme <= 2 ? x.theme : 0,
      clay: Gallery.clean(x.clay),
      book: Notebook.clean(x.book),
      club: Club.clean(x.club),
      trek: Iskra.clean(x.trek),
      lift: x.lift,
      sun: x.sun,
      pick: x.pick ?? -1,
    }
  }
  function start(dest) {
    const ac = new AbortController(),
      mix = suitAudio(),
      x = S.six
    let cleanups = [],
      active = true
    const on = (el, evt, fn) => el.addEventListener(evt, fn, { signal: ac.signal })
    const fx = (name = 'link') => {
      if (active) mix.cue(name)
    }
    cleanup = () => {
      active = false
      ac.abort()
      cleanups.forEach((f) => f())
      mix.dispose()
    }
    const binds = {
      home: actions.home,
      club: () => Club.open('hub'),
      mobot: () => Mobot.open('hub'),
      gallery: () => Gallery.open('hub'),
      arcade: () => Arcade.open('hub'),
      hub: () => go('hub'),
      mars: actions.playWorld,
      transfer,
      profile,
      pre: () => go('pre'),
      results: () => go('choice'),
      revisit: () => go('result'),
      edit: () => {
        editing = dest
        go('avatar')
      },
      sound: () => {
        $('[data-w=sound]').innerHTML = ic(mix.toggle() ? 'sound' : 'muted')
        fx()
      },
    }
    let keyHandler
    const w = {
      act,
      tool,
      tag,
      x,
      fx,
      on,
      save,
      binds,
      end: (f) => cleanups.push(f),
      keys: (f) => (keyHandler = f),
      note: (msg, ok = false) => {
        const s = $('#wNote')
        if (!s) return
        s.textContent = msg
        s.classList.toggle('pass', ok)
      },
      hint: (h) =>
        (binds.help = () => {
          S.hint[S.i] = 1
          save()
          dialog(titles[x.task], '<p>' + h + '</p>' + row(btn('Продолжить', 'close', true)))
        }),
      run: (text, fn) => {
        const el = $('[data-w=run]')
        el.innerHTML = text + ' ' + ic('right')
        el.disabled = false
        binds.run = fn
      },
      success: won,
      frame: (detail, tools = '') => {
        $('#workbench').innerHTML = detail
        $('#wTools').innerHTML = tools
      },
    }
    function won(msg) {
      const n = x.task
      if ($('#wWon')) return
      x.complete[n] = true

      let group = pair(S.i)
      S.skipped[S.i] = false
      if (group.every((j) => x.complete[j])) {
        S.done[S.i] = true
        S.skipped[S.i] = false
      }
      save()
      fx('online')
      $('.wplay').classList.add('won')
      const nextN = S.done[S.i] ? null : group.find((k) => !x.complete[k])
      const advance = () => {
        if (nextN != null) return open(nextN)
        go(total() === 2 ? (S.finish ? 'result' : 'choice') : 'hub')
      }
      binds.next = advance
      binds.again = () => {
        open(n)
      }
      interests.forEach(
        (s, i) =>
          (binds['rate' + i] = () => {
            x.ratings[n] = x.ratings[n] === i ? -1 : i
            $$('#wWon [data-w^=rate]').forEach((b, j) => b.setAttribute('aria-pressed', j === x.ratings[n]))
            save()
          }),
      )
      $('.wplay').insertAdjacentHTML(
        'beforeend',
        `<section id="wWon" aria-label="Проба завершена"><div class="wMsg">${ic('check')}<b>${msg}</b></div><div class="wReactions"><small>Как тебе?</small>${interests.map((s, i) => act('rate' + i, s, '', `aria-pressed="${x.ratings[n] === i}"`)).join('')}</div><div class="wgroup">${tool('again', 'restart', 'Попробовать ещё') + act('mars', 'На Марс', 'wMars')}${act('next', (nextN != null ? titles[nextN] : total() === 2 ? 'К итогам' : 'К пробам') + ic('right'), 'wMain')}</div></section>`,
      )
      $('#workbench').inert = true
      $('#wWon [data-w=next]').focus({ preventScroll: true })
    }
    const tbar = (back, name, right = '') =>
      `<div class="wbar">${tool(back, 'back', 'Назад', 'wPuck')}<div class="wcrumb">${name}</div><div class="wgroup">${right}</div></div>`
    on(root, 'pointerdown', () => mix.unlock())
    on(root, 'click', (e) => {
      const b = e.target.closest('[data-w]')
      if (!b || b.disabled || modal.open) return
      mix.unlock()
      binds[b.dataset.w]?.(b, e)
    })
    on(window, 'keydown', (e) => {
      if (modal.open || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'Escape') {
        e.preventDefault()
        go(dest === 'lab' ? 'hub' : 'home')
        return
      }
      if (!$('#wWon')) keyHandler?.(e)
    })
    root.innerHTML = `<main class="ws" id="ws"></main>`
    window.scrollTo(0, 0)
    const main = $('#ws')
    if (dest === 'lab') {
      if (x.task >> 1 !== S.i) x.task = S.i * 2 + (x.complete[S.i * 2] ? 1 : 0)
      const n = x.task,
        i = n >> 1
      if (!S.order.includes(i)) S.order.push(i)
      save()
      main.style.setProperty('--accent', tone(n))
      main.classList.add('wplay', 'g' + n)
      main.innerHTML =
        tbar(
          'hub',
          `<i></i>${names[i]}<span>${(n % 2) + 1} / 2</span>`,
          tool('sound', mix.enabled() ? 'sound' : 'muted', 'Звук', 'wPuck') +
            tool('help', 'help', 'Подсказка', 'wPuck'),
        ) +
        `<div class="wtitle"><h1>${titles[n]}</h1><p>${tips[n]}</p></div>
       <div id="workbench"></div><div class="wfoot"><div id="wNote" role="status"></div><div class="wdock"><div id="wTools" class="wgroup"></div>${act('run', 'Готово', 'wMain')}</div></div>`
      ;[null, null, Notebook, Notebook, Pixel, Interior][n].start(w, n)
      return
    }
    main.classList.add('wMenu')
    const nav = tbar(
      dest === 'result' ? 'hub' : 'home',
      `<i></i>Полюс–7<span>${guest ? 'Гость' : count() + ' / 4'}</span>`,
      act('mars', ic('cube') + 'На Марс', 'wMars') + tool('transfer', 'down', 'Мой прогресс', 'wPuck'),
    )
    const card = (n, sub = '') => {
      binds['open' + n] = () => open(n)
      const done = x.complete[n],
        skip = S.done[n >> 1] && !done
      return act(
        'open' + n,
        `<div class="wArt"><canvas width="480" height="236" data-cover="${n}"></canvas><span>${done ? ic('check') : skip ? '—' : '0' + (n - 1)}</span></div><div class="wCap"><div><b>${titles[n]}</b><small>${sub || skills[n]}</small></div>${ic('up')}</div>`,
        'wTile ' + (done ? 'finished' : ''),
        `style="--accent:${tone(n)}" ${unlocked(n >> 1) ? '' : 'disabled'}`,
      )
    }
    if (dest === 'hub') {
      const order = S.sequence ? [...S.sequence].map((s) => 'ИПД'.indexOf(s)) : [1, 2]
      binds.done = () => go(S.finish ? 'result' : 'choice')
      binds.skip = () => {
        const i = order.find((i) => !S.done[i])
        if (i == null) return
        actions.skipSix = () => {
          S.done[i] = true
          S.skipped[i] = !pair(i).some((j) => x.complete[j])
          save()
          go(total() === 2 ? 'choice' : 'hub')
        }
        dialog(
          'Пропустить оставшиеся пробы?',
          `<p>${names[i]}. Готовые работы останутся. К остальным пробам можно вернуться через меню.</p>` +
            row(btn('Отмена', 'close'), btn('Пропустить', 'skipSix', true)),
        )
      }
      main.innerHTML =
        nav +
        `<div class="wmWrap"><div class="wFlex"><h1>Выбери пробу</h1>${total() === 2 ? act('done', 'Мои итоги' + ic('right'), 'wMain') : act('edit', ic('hat') + 'Пилот · Ур. ' + level(), 'wMars')}</div>
       <div class="wCols coreFour">${order
         .map(
           (i) =>
             `<section style="--accent:${tone(i * 2)}">${tag(ic(i === 1 ? 'math' : glyph[i]) + names[i])}${pair(
               i,
             )
               .map((n) => card(n))
               .join('')}</section>`,
         )
         .join('')}</div>
       <div class="orbitExtras">${act('mars', ic('scan') + 'Поиск льда <small>Марс · ' + (S.polar?.scans?.filter(Boolean).length || 0) + '/3</small>')}${act('club', ic('help') + 'Что? Где? Step3D! <small>Клуб · ' + (x.club?.answers?.length || 0) + '/6</small>')}${act('mobot', ic('truck') + 'МОБОТ <small>Ангар · 3D</small>')}${act('arcade', ic('grid') + 'Игротека <small>Рекорды</small>')}${act('gallery', ic('palette') + 'Галерея <small>Лепка</small>')}</div>
       <div class="wFlex wSub"><span>${S.sequence ? 'Маршрут группы · ' + S.sequence : 'Выбирай в любом порядке. Можно вернуться и изменить работу.'}</span>${total() < 2 ? act('skip', 'Пропустить · ' + names[order.find((i) => !S.done[i])]) : ''}</div></div>`
    } else if (dest === 'pre') {
      main.innerHTML =
        nav +
        `<div class="wmWrap wSmall">${tag('Старт экспедиции')}<h1>Что хочется попробовать?</h1><p>Можно выбрать несколько направлений или сразу перейти к пробам.</p><div class="wList">${names
          .map((s, i) => {
            if (i === 0) return ''
            binds['pre' + i] = (el) => {
              S.pre[i] = S.pre[i] === 4 ? -1 : 4
              el.setAttribute('aria-pressed', S.pre[i] === 4)
              save()
            }
            return act(
              'pre' + i,
              ic(i === 1 ? 'math' : glyph[i]) +
                s +
                ' · ' +
                pair(i)
                  .map((n) => skills[n].toLowerCase())
                  .join(' и '),
              '',
              `aria-pressed="${S.pre[i] === 4}"`,
            )
          })
          .join(
            '',
          )}</div><div class="wFlex">${act('edit', 'Мой пилот', 'wMars')}${act('hub', 'К пробам' + ic('right'), 'wMain')}</div></div>`
    } else if (dest === 'choice') {
      binds.result = () => {
        S.finish = Date.now()
        save()
        go('result')
      }
      main.innerHTML =
        nav +
        `<div class="wmWrap wSmall">${tag('Итоги экспедиции')}<h1>Что хочется продолжить?</h1><p>Выбери свой следующий проект. Можно решить позже.</p><div class="wList">${[
          ...skills,
          'Пока не знаю',
        ]
          .map((s, n) => {
            if (n < 2) return ''
            binds['pick' + n] = (el) => {
              x.pick = n
              press(el)
              save()
            }
            return act(
              'pick' + n,
              s + (n === 6 ? '' : `<small>${x.ratings[n] >= 0 ? interests[x.ratings[n]] : ''}</small>`),
              '',
              `aria-pressed="${x.pick === n}"`,
            )
          })
          .join(
            '',
          )}</div><div class="wFlex">${act('hub', 'К пробам')}${act('result', 'Посмотреть итог' + ic('right'), 'wMain')}</div></div>`
    } else {
      const picks =
        x.pick >= 2 && x.pick < 6 ? [x.pick] : x.ratings.flatMap((v, n) => (n >= 2 && v === 2 ? [n] : []))
      const k = picks[0]
      binds.print = () => window.print()
      binds.logo = () => saveWork('Polus-7.svg', Pixel.svg(S.art))
      main.innerHTML =
        nav +
        `<div class="wmWrap"><div class="wFlex">${tag('Мои работы · ' + count() + ' из 4')}${act('results', 'Изменить выбор', 'wMars')}</div><h1>${k != null ? picks.map((n) => skills[n]).join(' · ') : 'Маршрут открыт'}</h1>
       <p>${x.pick >= 2 && x.pick < 6 ? 'Ты выбрал это направление для следующего проекта.' : picks.length ? 'К этим пробам ты хотел вернуться.' : 'Вспомни момент, когда захотелось попробовать ещё раз. С этого можно начать.'} ${S.pre.some((v) => v === 4) ? 'До старта тебя интересовали ' + names.filter((s, i) => S.pre[i] === 4).join(', ') + '.' : ''}</p>
       ${picks.map((n) => `<p class="wStep"><b>${skills[n]}</b> · ${steps[n]}</p>`).join('')}
       <div class="wTiles coreFour">${titles.map((s, n) => (n < 2 ? '' : card(n, (x.complete[n] ? [null, null, '4 примера', '4 правила', S.art.pixels.length + ' клеток', Interior.cost(x.room) + ' из 100 монет'][n] : 'Пропущено') + (x.ratings[n] >= 0 ? ' · ' + interests[x.ratings[n]] : '')))).join('')}</div>
       ${Notebook.report(x)}${Iskra.report(x)}<p>Рекомендации основаны на твоём выборе и интересе. У игры нет оценки способностей или темперамента.</p>
       <div class="wgroup wEnd">${x.complete[4] ? act('logo', 'Скачать логотип' + ic('down'), 'wMars') : ''}${act('print', 'Печать', 'wMars')}${act('mars', 'Посмотреть базу' + ic('right'), 'wMain')}</div></div>`
    }
    $$('[data-cover]').forEach((c) => {
      let n = +c.dataset.cover
      if (n < 4) Notebook.cover(c, n)
      else if (n === 4) Pixel.cover(c)
      else Interior.cover(c)
    })
  }
  return { start, open, installed, clean, handles, fact }
})()
