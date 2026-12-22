function diagram(n, stones, start, find, flag, visited = []) {
  return `<div class="mapGrid" style="--size:${n}">${Array.from({ length: n * n }, (_, i) => `<span class="${stones.includes(i) ? 'blocked' : visited.includes(i) ? 'trail' : i === find ? 'find' : ''}" aria-label="Строка ${Math.floor(i / n) + 1}, столбец ${(i % n) + 1}">${i === start ? 'С' : stones.includes(i) ? '×' : i === find ? (n === 4 ? 'К' : '◆') : i === flag ? (n === 4 ? 'Б' : '⚑') : visited.includes(i) ? '·' : ''}</span>`).join('')}</div>`
}
const earthTitles = [
  'Тележка для макетов',
  'Курьер библиотеки',
  'Указатель для мастерской',
  'Собственная задача',
  'Сделать паузу',
]
const freshFollow = () => ({
  topic: -1,
  diameter: -1,
  compare: [],
  route: [],
  runs: [],
  pixels: [],
  explain: '',
  goal: '',
  trace: '',
  pause: -1,
  complete: false,
  day: null,
  status: '',
})
function followSummary() {
  const f = S.follow
  return `<div class="note"><b>${earthTitles[f.topic]}</b><p>${esc(f.status)}</p><p>${f.day < 11 || f.day > 17 ? 'Вне окна повторной пробы. Тренировка.' : 'Встреча в пределах 11–17 дней.'}</p></div>`
}
actions.returnEarth = () => {
  if (!S.follow) S.follow = freshFollow()
  go('earth')
}
actions.report = () => go('result')
function earth() {
  const f = S.follow,
    day = diffDay()
  if (!f) {
    S.follow = freshFollow()
    save()
    return earth()
  }
  if (
    ((f.complete && f.day < 11) || (!f.complete && f.startedDay != null && f.startedDay < 11)) &&
    day >= 11 &&
    day <= 17
  ) {
    layout(
      '<div class="wrap">' +
        heading(
          'Вторая встреча',
          'Новая задача',
          'На устройстве есть ранняя тренировка. Сохрани её в файл по желанию. Для повторной пробы начни с чистого листа.',
        ) +
        row(
          btn('Сохранить файл', 'download'),
          next('Начать повторную пробу', 'resetEarth'),
          btn('К отчёту', 'report'),
        ) +
        '</div>',
    )
    return
  }
  const saved = f.complete
  let body = ''
  if (f.topic === -1) {
    body = `<section class="panel"><h2>Что тебе хочется попробовать сегодня?</h2><p>Все материалы здесь. Выбери одну задачу. Можно предложить свою или пропустить встречу.</p>
 <div class="earthList">${earthTitles.map((v, i) => `<button data-earth="${i}"><b>${v}</b><span>${['Выбрать колёса при ограниченном бюджете', 'Забрать книгу и доставить к стойке', 'Нарисовать и проверить знак входа', 'Показать первый шаг своего проекта', 'Сегодня можно ничего не делать'][i]}</span></button>`).join('')}</div>
 ${day < 11 || day > 17 ? '<p class="note">Сейчас доступна тренировка. Для повторной пробы вернись с ' + datePlus(11) + ' по ' + datePlus(17) + '.</p>' : ''}</section>`
  } else {
    const work = [
      () => `<p>На комплект колёс есть 9 монет. Нужен просвет хотя бы 10 см. Здесь просвет равен половине диаметра минус 4 см. Выбери колёса и покажи расчёт или сравни два варианта.</p>
 <div class="wheels">${[24, 28, 32].map((d, i) => `<button data-wheel="${i}" aria-pressed="${f.diameter === i}" ${saved ? 'disabled' : ''}><i style="width:${d * 2}px"></i><b>Ø ${d} см</b><span>${[5, 8, 12][i]} монет</span></button>`).join('')}</div>
 <div id="tally"></div>${saved ? '' : row(btn('Проверить комплект', 'tryWheel', true))}${followInput('Как ты сравнил варианты?', 'explain')}`,
      () => `<p>С — старт. Забери книгу К и дойди до стойки Б. Стеллажи × непроходимы. Каждая стрелка — один шаг. Проверь хотя бы две команды.</p>
 <div id="earthGrid"></div><div class="mono" id="cmd2"></div>
 ${saved ? '' : `<div class="options moveBtns">${arrows.map((v, i) => `<button data-arrow="${i}" aria-label="${['Вверх', 'Вправо', 'Вниз', 'Влево'][i]}" class="choice">${v}</button>`).join('')}</div>${row(btn('Проверить маршрут', 'tryRoute', true), btn('Убрать шаг', 'lastStep'))}`}
 <p id="outRoute" role="status"></p>`,
      () => `<p>Нарисуй знак входа в мастерскую. Посмотри на маленькую копию с расстояния вытянутой руки. Что остаётся видно?</p>
 <div class="artTools"><div id="pixels" aria-label="Указатель">${Array.from({ length: 49 }, (_, i) => `<button data-dot="${i}" aria-label="Ряд ${1 + Math.floor(i / 7)}, столбец ${(i % 7) + 1}" ${saved ? 'disabled' : ''}></button>`).join('')}</div><div id="smallMark"></div></div>
 ${followInput('Что видно издалека и что ты изменил бы?', 'explain')}`,
      () =>
        `<p>Выбери свой небольшой проект. Опиши первый шаг, который действительно сделал. Можно показать работу наставнику.</p>${followInput('Чего ты хочешь добиться?', 'goal') + followInput('Покажи начало работы словами, формулой или фрагментом решения', 'trace')}`,
      () =>
        saved
          ? ''
          : `<p>Причина по желанию. Она не меняет результаты первой встречи.</p><div class="answerList">${['Была возможность, но сегодня не хочу', 'Не было времени или материалов', 'Возникла техническая проблема', 'Пропускаю вопрос'].map((v, i) => `<button class="choice" data-pause="${i}" aria-pressed="${f.pause === i}">${v}</button>`).join('')}</div>`,
    ]
    body = `<section class="panel"><h2>${earthTitles[f.topic]}</h2>${work[f.topic]()}${saved ? followSummary() + row(btn('Сохранить файл', 'download', true, 'down'), btn('Печать', 'print'), ...(f.day < 11 || f.day > 17 ? [btn('Новая проба', 'redoEarth')] : [])) : row(next('Закончить', 'finishEarth'), btn('Сменить задачу', 'redoEarth'))}</section>`
  }
  layout(
    `<div class="wrap earth">${heading('Вторая встреча / 8 минут', saved ? 'Твоя работа' : 'Новая задача', 'Попробуй решить задачу в обычной обстановке. Ошибаться и менять тему можно.')}${body}${row(btn('К итогам экспедиции', 'report'))}</div>`,
  )
  $$('[data-earth]').forEach(
    (el, i) =>
      (el.onclick = () => {
        f.topic = i
        f.startedDay = diffDay()
        go('earth')
      }),
  )
  if (f.topic === 0) {
    const tally = () => {
      $('#tally').innerHTML = f.compare
        .map(
          (i) =>
            `<div class="testline">Ø ${24 + i * 4} см <span>Просвет ${8 + i * 2} см</span><b>${['Слишком низко', 'Подходит', 'Выше бюджета'][i]}</b></div>`,
        )
        .join('')
    }
    tally()
    $$('[data-wheel]').forEach(
      (b, i) =>
        (b.onclick = () => {
          f.diameter = i
          press(b)
          save()
        }),
    )
    actions.tryWheel = () => {
      if (f.diameter < 0) return toast('Сначала выбери комплект')
      if (!f.compare.includes(f.diameter)) f.compare.push(f.diameter)
      save()
      tally()
    }
  }
  if (f.topic === 1) {
    const display = (run = false) => {
      const rocks = [1, 7, 8, 14],
        history = [12]
      let pos = 12,
        txt = ''
      if (run)
        for (const [j, d] of f.route.entries()) {
          const x = (pos % 4) + axis[d][0],
            y = Math.floor(pos / 4) + axis[d][1],
            k = y * 4 + x
          if (x < 0 || x > 3 || y < 0 || y > 3 || rocks.includes(k)) {
            txt = 'На шаге ' + (j + 1) + ' путь закрыт.'
            break
          }
          pos = k
          history.push(pos)
        }
      $('#earthGrid').innerHTML = diagram(4, rocks, 12, 9, 3, history)
      $('#cmd2').textContent = f.route.map((i) => arrows[i]).join(' ') || 'Здесь появятся шаги'
      $('#outRoute').textContent = run
        ? txt ||
          (!history.includes(9)
            ? 'Книга осталась на полке.'
            : pos === 3
              ? 'Книга на стойке!'
              : 'Книга у тебя. Осталось попасть к стойке.')
        : ''
    }
    display(f.runs.some((x) => x.join() === f.route.join()))
    $$('[data-arrow]').forEach(
      (b, i) =>
        (b.onclick = () => {
          if (f.route.length >= 32) return toast('Вместится до 32 шагов')
          f.route.push(i)
          display()
          save()
        }),
    )
    actions.lastStep = () => {
      f.route.pop()
      display()
      save()
    }
    actions.tryRoute = () => {
      if (!f.route.length) return toast('Сначала выбери направление')
      f.runs.push([...f.route])
      if (f.runs.length > 24) f.runs.splice(1, 1)
      display(true)
      save()
    }
  }
  if (f.topic === 2) {
    const draw = () => {
      $$('[data-dot]').forEach((b, i) => {
        b.style.background = f.pixels.includes(i) ? '#151622' : '#fffff8'
        b.setAttribute('aria-pressed', f.pixels.includes(i))
      })
      $('#smallMark').innerHTML = miniArt({ ink: 0, bg: 1, pixels: f.pixels }, 32) + '<br>На карте'
    }
    draw()
    $$('[data-dot]').forEach(
      (b, i) =>
        (b.onclick = () => {
          if (f.pixels.includes(i)) f.pixels.splice(f.pixels.indexOf(i), 1)
          else f.pixels.push(i)
          draw()
          save()
        }),
    )
  }
  $$('[data-pause]').forEach(
    (b, i) =>
      (b.onclick = () => {
        f.pause = i
        press(b)
        save()
      }),
  )
}
function followInput(label, k) {
  const f = S.follow
  return f.complete
    ? `<p><b>${label}</b><br>${esc(f[k]) || 'Без записи'}</p>`
    : `<label class="written">${label}<textarea rows="2" data-follow="${k}" maxlength="320">${esc(f[k])}</textarea></label>`
}
document.addEventListener('input', (e) => {
  let k = e.target.dataset.follow
  if (k) {
    S.follow[k] = e.target.value
    save()
  }
})
actions.redoEarth = () =>
  dialog(
    'Начать другую задачу?',
    `<p>Текущая работа на Земле будет заменена. Первый отчёт о Марсе останется.</p>${row(btn('Отмена', 'close'), btn('Начать заново', 'resetEarth', true))}`,
  )
actions.resetEarth = () => {
  S.follow = freshFollow()
  go('earth')
}
actions.finishEarth = () => {
  const f = S.follow,
    good = [
      f.diameter >= 0 && (f.compare.length >= 2 || !!f.explain.trim()),
      f.route.length >= 2 && f.runs.some((x) => x.join() === f.route.join()),
      f.pixels.length > 0 && !!f.explain.trim(),
      !!f.goal.trim() && !!f.trace.trim(),
      f.pause === 0,
    ][f.topic]
  if (!good && f.topic !== 4)
    return dialog(
      'Оставить неполную работу?',
      `<p>${['Для полной попытки нужно выбрать колёса и показать расчёт или проверить два комплекта.', 'Нужны хотя бы две связанные команды и их проверка.', 'Добавь свой знак и замечание о его видимости.', 'Нужны цель и пример действия.'][f.topic]} Можно закончить сейчас и показать решение устно.</p>${row(btn('Продолжить', 'close'), btn('Сохранить как есть', 'partial', true))}`,
    )
  finishEarth(good)
}
actions.partial = () => finishEarth(false)
function finishEarth(good) {
  const f = S.follow
  f.day = diffDay()
  f.complete = true
  f.status =
    f.topic === 4
      ? ['Ты решил сделать паузу.', 'Не хватило времени или материалов.', 'Помешала техника.', 'Без ответа.'][
          f.pause
        ] || 'Без ответа.'
      : good
        ? 'Работа сохранена. Обсуди с наставником, что было интересно и что хочется изменить.'
        : 'Неполная запись. Можно показать решение наставнику.'
  go('earth')
}
function transfer() {
  let archive
  try { if (!guest) archive = localStorage.getItem(key + '.archive') } catch {}
  actions.earlierFile = () => saveWork('archive.json', JSON.stringify({format:'polus-7-v1',data:JSON.parse(archive)}),'application/json')
  dialog(
    'Мой прогресс',
    `<p>${guest ? 'Гостевой сеанс исчезнет при перезагрузке. Файл можно сохранить вручную.' : 'Ответы и работы остаются в этом браузере.'} Чтобы продолжить на другом устройстве, сохрани личный файл, а затем открой его здесь. Файл содержит ответы, работы и отметки о выборе пути и обзора. Рекорды игротеки остаются отдельно.</p>
 ${S.stage !== 'new' ? `<div class="note">Сеанс ${esc(S.session || 'без кода')} · ${S.six ? 'зачтено проб ' + Logbook.count() + ' из 4' : 'пройдено станций '+total()+' из '+required()}</div>${row(next('Продолжить', 'start'), btn('Сохранить файл', 'download', false, 'down'))}` : ''}
 <label class="import">Открыть сохранённый файл<input type="file" accept=".json,application/json" id="resumeFile"></label>
 <p id="loadMsg" role="status"></p><p class="small">Храни файл у себя. Сброс на устройстве не удаляет скачанные копии. На общем компьютере удали скачанный файл после переноса.</p>
 ${row(offline(), archive ? btn('Архив прежнего курса','earlierFile') : '', S.stage === 'new' ? '' : btn('Удалить сеанс', 'reset'))}`,
  )
  $('#resumeFile').onchange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    try {
      if (file.size > 350000) throw Error()
      const x = cleanSession(JSON.parse(await file.text()))
      actions.loadSession = () => {
        editing = ''
        cleanup()
        cleanup = () => {}
        S = x
        refreshPic()
        save()
        go(
          !S.six && S.finish && diffDay() >= 11 && (!S.follow?.complete || S.follow.day < 11)
            ? 'earth'
            : S.stage,
        )
      }
      dialog(
        'Восстановить сеанс?',
        `<p>Код ${esc(x.session)}. Пройдено станций — ${x.done.filter(Boolean).length}. ${S.stage !== 'new' ? 'Текущий сеанс в этом браузере будет заменён.' : ''}</p>${row(btn('Отмена', 'close'), btn('Восстановить', 'loadSession', true))}`,
      )
    } catch {
      if ($('#loadMsg'))
        $('#loadMsg').textContent = 'Не удалось прочесть файл. Выбери исходный JSON из «Полюса-7».'
    }
  }
}
actions.transfer = transfer
actions.download = () => {
  const portable = {
    ...S,
    polar: undefined,
    calm: undefined,
    roam: undefined,
    goSite: undefined,
    pic: '',
    trips: arr(null),
    notes: false,
    episode: '',
    auto: false,
  }
  const url = URL.createObjectURL(
    new Blob([JSON.stringify({ format: 'polus-7-v1', data: portable })], { type: 'application/json' }),
  )
  const a = document.createElement('a')
  a.download = 'Polus-7-' + (S.session || 'start') + '.json'
  a.href = url
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
function cleanSession(packet) {
  function ok(b) {
    if (!b) throw Error('invalid')
  }
  const num = (v, max, min = 0) => Number.isInteger(v) && v >= min && v <= max
  const list = (a, f, n = 80) => Array.isArray(a) && a.length <= n && a.every(f)
  const text = (v) => typeof v === 'string' && v.length <= 320
  const pixels = (a) => list(a, (n) => num(n, 48), 49) && a.length === new Set(a).size
  const cmd = (a) => list(a, (b) => Array.isArray(b) && b.length === 2 && num(b[0], 3) && num(b[1], 4, 1), 18)
  const raw = packet.data,
    r = fresh()
  ok(packet.format === 'polus-7-v1' && raw)
  for (const k of [
    'exp',
    'pre',
    'before',
    'after',
    'future',
    'post',
    'support',
    'predict',
    'hint',
    'testAnswer',
    'quiz',
  ]) {
    ok(list(raw[k], (x) => num(x, 6, -1), 3) && raw[k].length === 3)
    r[k] = raw[k]
  }
  for (const k of ['done', 'skipped']) {
    ok(list(raw[k], (x) => typeof x === 'boolean', 3) && raw[k].length === 3)
    r[k] = raw[k]
  }
  for (const k of ['insight', 'useful', 'explain']) {
    ok(list(raw[k], text, 3) && raw[k].length === 3)
    r[k] = raw[k]
  }
  for (const k of ['own', 'initialOwn', 'reason', 'change', 'step', 'session']) {
    ok(text(raw[k] ?? ''))
    r[k] = raw[k] ?? ''
  }
  ok(/^[A-Z0-9]{0,8}$/.test(r.session))
  for (const k of ['revised', 'topics']) {
    ok(list(raw[k], (x) => num(x, 6), 2))
    r[k] = raw[k]
  }
  ok(num(raw.i, 2) && num(raw.kit, 2, -1) && num(raw.aid, 4, -1) && num(raw.priority, 3, -1))
  ok(list(raw.activity, (a) => list(a, (x) => num(x, 5), 6), 3) && raw.activity.length === 3)
  ok(Array.isArray(raw.order) && list(raw.order, (x) => num(x, 2), 3))
  ok(
    [
      'launch',
      'brief',
      'avatar',
      'pre',
      'hub',
      'drive',
      'predict',
      'lab',
      'reflect',
      'choice',
      'final',
      'plan',
      'result',
      'earth',
    ].includes(raw.stage),
  )
  ok((raw.six && orders.includes(raw.sequence)) || legacyOrders.includes(raw.sequence) || raw.sequence === '')
  if (raw.sequence)
    ok(
      raw.done.every(
        (val, i) =>
          val ===
          (raw.sequence.includes('ИПД'[i]) && raw.sequence.indexOf('ИПД'[i]) < raw.done.filter(Boolean).length),
      ),
    )
  ok(num(raw.finish, 8640000000000000) && num(raw.started, 8640000000000000))
  if (['choice', 'final', 'plan', 'result', 'earth'].includes(raw.stage))
    ok(r.done.slice(raw.six ? 1 : 0).every(Boolean))
  if (['earth', 'result'].includes(raw.stage)) ok(raw.finish > 0)
  for (const k of [
    'stage',
    'order',
    'sequence',
    'activity',
    'i',
    'kit',
    'aid',
    'priority',
    'finish',
    'started',
  ])
    r[k] = raw[k]
  r.format = r.sequence ? 'class' : 'self'
  r.quick = raw.quick === true && !r.sequence
  r.quickStep = num(raw.quickStep, 2) ? raw.quickStep : 0
  r.six = raw.six ? Workshop.clean(raw.six, r) : null
  if (r.six) {
    normalizeRoute(r)
    if (r.six.trek.scans.some(Boolean)) r.polar = { ...Polar.reset(), scans: [...r.six.trek.scans] }
  }
  if (raw.base7) r.base7 = Outpost.clean(raw.base7)
  r.ready3 = arr(false).map((_, i) => raw.ready3?.[i] === true)
  Object.keys(r.avatar).forEach((k, j) => {
    ok(num(raw.avatar[k], [11, 3, 3, 4, 5, 2, 2][j]))
    r.avatar[k] = raw.avatar[k]
  })
  const e = raw.eng,
    c = raw.code,
    a = raw.art
  const engine = (t) => num(t.w, 2) && num(t.h, 2) && num(t.d, 1)
  ok(engine(e) && list(e.tests, (t) => engine(t) && num(t.gap, 22) && num(t.cost, 120) && num(t.score, 3), 18))
  ok(
    cmd(c.cmd) &&
      num(c.runs, 99999) &&
      num(c.best, 3) &&
      list(c.history, (t) => cmd(t.cmd) && text(t.text) && num(t.score, 3), 30),
  )
  ok(
    num(a.color, 5) &&
      num(a.bg, 7) &&
      num(a.ink, 7) &&
      ([16, 32].includes(a.grid) ? !!r.six && Pixel.valid(a) : pixels(a.pixels)) &&
      num(a.tests, 99999) &&
      num(a.best, 3) &&
      list(
        a.history,
        (t) =>
          num(t.ink, 7) && num(t.bg, 7) && pixels(t.pixels) && num(t.score, 3) && typeof t.ratio === 'number',
        20,
      ),
  )
  if (r.six?.complete[4]) ok(Pixel.valid(a) && a.pixels.length > 0)
  r.eng = e
  r.code = c
  r.art = a
  const f = raw.follow
  if (f) {
    ok(
      (f.startedDay == null || Number.isInteger(f.startedDay)) &&
        num(f.topic, 4, -1) &&
        num(f.diameter, 2, -1) &&
        pixels(f.pixels) &&
        list(f.compare, (n) => num(n, 2), 3) &&
        list(f.route, (n) => num(n, 3), 32) &&
        list(f.runs, (a) => list(a, (n) => num(n, 3), 32), 24),
    )
    ok(
      ['goal', 'trace', 'explain', 'status'].every((k) => text(f[k])) &&
        num(f.pause, 3, -1) &&
        typeof f.complete === 'boolean' &&
        (!f.complete || (Number.isInteger(f.day) && f.topic >= 0)),
    )
    r.follow = f
  }
  return r
}
