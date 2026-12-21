const quiz = [
  [
    'Просвет ровера 13 см. Высота камня 15 см. Что поможет при тех же колёсах?',
    ['Поднять подвеску на 4 см', 'Подключить ещё одну ось', 'Увеличить скорость'],
    0,
    'Подъём на 4 см увеличит просвет до 17 см. Дополнительная тяга сама по себе не меняет высоту днища.',
  ],
  [
    'Как записать маршрут ↑ ↑ → → → двумя блоками?',
    ['↑ ×3, → ×2', '→ ×3, ↑ ×2', '↑ ×2, → ×3'],
    2,
    'Повтор сокращает запись. Порядок команд важен, даже если конечная клетка совпадёт.',
  ],
  [
    'Что проверить, если знак теряется на фоне пыли?',
    [
      'Сколько оттенков в палитре',
      'Контраст и силуэт в маленьком размере',
      'Сколько времени ушло на рисунок',
    ],
    1,
    'Попробуй посмотреть на маленькую чёрно-белую версию. Так проще заметить, где знак сливается с фоном.',
  ],
]
function ask(k, q, answers, value) {
  return (
    '<div class="block"><h3>' +
    q +
    '</h3><div class="answerList">' +
    answers
      .map(
        (v, j) =>
          '<button class="choice" data-q="' +
          k +
          ':' +
          j +
          '" aria-pressed="' +
          (value === j) +
          '">' +
          v +
          '</button>',
      )
      .join('') +
    '</div></div>'
  )
}
function finalQuiz() {
  layout(
    '<div class="wrap">' +
      heading(
        'После экспедиции  /  3 из 3',
        'Что ты заберёшь с Марса?',
        'Три вопроса по заданиям, затем выбор следующего проекта. Ответы на вопросы о знаниях не меняют твой профиль интересов.',
      ) +
      quiz.map(([q, a], i) => ask(i, q, a, S.quiz[i])).join('') +
      '<div class="sep"></div><h2>Чему хочется научиться?</h2>' +
      [
        'Спроектировать свой механизм и испытать его',
        'Написать программу для автономного робота',
        'Создать фирменный стиль и 3D-образ ровера',
      ]
        .map((q, i) => rate(q, 'future', i))
        .join('') +
      ask(
        'style',
        'Как ты чаще принимал решения в экспедиции?',
        [
          'Сначала сверялся с условиями, потом действовал',
          'Пробовал разные варианты и смотрел, что получится',
          'Менял подход в зависимости от ситуации',
          'Пока не могу сказать',
        ],
        S.style,
      ) +
      ask(
        'wish',
        'Если появится ещё час в Технопарке, на что его потратишь?',
        [
          'Вывести закономерность и проверить гипотезу',
          'Собрать и испытать рабочий прототип',
          'Придумать образ и показать идею другим',
        ],
        S.wish,
      ) +
      '<div class="actions">' +
      btn('Узнать результат', 'complete', true, 'right', 'id="submit"') +
      '</div></div>',
  )
  $$('[data-q]').forEach(
    (b) =>
      (b.onclick = () => {
        let [k, n] = b.dataset.q.split(':')
        if (k === 'style' || k === 'wish') S[k] = +n
        else S.quiz[+k] = +n
        press(b)
        save()
        ready()
      }),
  )
  ready()
}
actions.complete = () => go('result')
const careers = [
  'Инженер-конструктор, мехатроник, инженер-испытатель',
  'Разработчик, программист роботов, инженер по тестированию',
  'Промышленный дизайнер, художник 3D-графики, дизайнер визуальных коммуникаций',
]
const tasks = [
  [
    'Построй график просвета в зависимости от радиуса колеса. Меняй только радиус и проверь три точки.',
    'Собери из картона две модели шасси. Сравни, какой высоты препятствие проходит каждая.',
    'Нарисуй разрез ровера и покажи, почему подвеска помогает преодолеть порог.',
  ],
  [
    'Предскажи минимальное число шагов для доставки кристалла. Построй два маршрута и проверь гипотезу.',
    'Запрограммируй робота на обход коробки. Добавь остановку, когда датчик видит препятствие.',
    'Сделай анимацию маршрута и выдели цветом повторяющиеся команды.',
  ],
  [
    'Покажи три знака в двух размерах пяти людям. Сравни, какой распознают чаще.',
    'Сделай три варианта шильдика в векторном редакторе и распечатай их в натуральную величину.',
    'Придумай серию из трёх пиктограмм для разных лабораторий. Проверь, узнают ли их без подписи.',
  ],
]
const skill = [
  'Чертежи, моделирование в САПР и испытания с изменением одного параметра.',
  'Циклы, условия и пошаговая отладка. Сначала предскажи результат на бумаге, потом сравни с запуском.',
  'Композиция, контраст и работа с формой. Проверь знак на светлом и тёмном фоне.',
]
function profileData() {
  const scores = S.pre.map((n, i) => (2 * n + 4 * S.post[i] + 4 * S.future[i]) / 10)
  const order = [0, 1, 2].sort((i, j) => scores[j] - scores[i]),
    peak = scores[order[0]],
    top = order.filter((i) => peak - scores[i] <= 0.40001)
  let title =
    peak < 3
      ? 'Поиск продолжается'
      : top.length === 3
        ? 'Интерес к трём направлениям'
        : top.length === 2
          ? { '01': 'Робототехника', '02': 'Промышленный дизайн', 12: 'Креативное программирование' }[
              top.slice().sort().join('')
            ]
          : names[top[0]]
  return { scores, order, top, title, peak }
}
function styleReport() {
  const trips = S.trips.filter((q) => q && !q.auto),
    gates = trips.flatMap((q) => q.gates),
    variants = new Set(gates).size
  const over = trips.reduce((n, q) => n + q.over, 0),
    sec = trips.reduce((n, q) => n + q.time, 0)
  const calm = trips.filter((q) => q.over <= 0.5 && q.gates.every((g) => g !== 'напрямую')).length
  const variety = trips.filter((q) => new Set(q.gates).size === 2).length
  const revised = [S.eng.tests.length, S.code.runs, S.art.tests].filter((n) => n > 1).length
  const label = ['Сначала план', 'Сначала эксперимент', 'По ситуации', 'Стиль пока не определён'][S.style]
  let title = 'Разные способы решения',
    summary =
      'Поездки и твой ответ не дают одного устойчивого варианта. Обсуди, где ты действовал по плану, а где пробовал новое.'
  if (trips.length < 2 || S.style === 3) {
    title = 'Пока мало наблюдений'
    summary =
      trips.length < 2
        ? 'Нужны как минимум две поездки вручную с включённым журналом. Автопилот и поездки без записи не учитываются.'
        : 'Ты пока не выбрал описание своего подхода. Посмотри на журнал и подумай, какое решение хочешь повторить.'
  } else if (S.style === 0 && calm >= 2) {
    title = 'Вдумчивый пилот'
    summary =
      'Как минимум на двух маршрутах ты удерживал скорость в пределах знаков почти всё время и проходил пороги без удара. Это согласуется с твоим выбором сначала проверить условия.'
  } else if (S.style === 1 && (variety >= 2 || revised >= 2)) {
    title = 'Пилот-экспериментатор'
    summary =
      (variety >= 2
        ? 'На нескольких дорогах ты менял способ прохождения порога.'
        : 'В нескольких лабораториях ты запускал проверку повторно.') +
      ' По твоим словам, тебе интересно менять решение и смотреть на эффект.'
  } else if (S.style === 2 && variants >= 2) {
    title = 'Гибкий пилот'
    summary =
      'В журнале несколько способов прохождения порога. Твой ответ тоже говорит о готовности менять подход по ситуации.'
  }
  return (
    '<div class="panel"><div class="eyebrow">Твой игровой темперамент</div><h2>' +
    title +
    '</h2><p>' +
    summary +
    '</p><p class="muted small">Твой ответ — «' +
    label +
    '». В ' +
    revised +
    ' из 3 лабораторий ты проверял решение больше одного раза.</p>' +
    (sec > 0
      ? '<p class="small">За рулём вручную — ' +
        trips.length +
        ' из 3 поездок. В пределах лимита — ' +
        Math.round(100 * (1 - over / sec)) +
        '% времени. Суммарно выше лимита — ' +
        over.toFixed(1).replace('.', ',') +
        ' с.</p>'
      : '') +
    '<div class="note">Это описание игры в этой миссии. Знакомство с управлением, устройство и случайные нажатия тоже влияют на результат. По нему нельзя судить о характере, дисциплине или способностях.</div>' +
    tripReport() +
    '</div>'
  )
}
function tripReport() {
  let entries = S.order.filter((i) => S.trips[i])
  if (!entries.length) return ''
  return (
    '<details open><summary>Журнал маршрутов</summary>' +
    entries
      .map((i) => {
        const q = S.trips[i]
        if (q.auto) return '<p>' + names[i] + ' · Автопилот</p>'
        let line = (j, scale, shift) =>
          q.a.map((p) => (p[1] * 10).toFixed(1) + ',' + (shift - scale * p[j]).toFixed(1)).join(' ')
        return (
          '<div class="voyage"><b>' +
          names[i] +
          '</b><p>Пороги — ' +
          q.gates.join(' и ') +
          '. Прыжков — ' +
          q.jumps +
          ', торможений — ' +
          q.brakes +
          '. Пик — ' +
          q.top.toFixed(1).replace('.', ',') +
          ' км/ч. Выше лимита — ' +
          q.over.toFixed(1).replace('.', ',') +
          ' с.</p><svg class="plot" viewBox="-5 -6 690 153" role="img" aria-label="Сверху виден путь между краями дороги. Снизу скорость и лимит."><rect x="0" width="680" y="0" height="50" fill="#ffffff0b"/><path d="M0 25H680 M230 0V50 M490 0V50" stroke="#888" stroke-dasharray="5 5"/><polyline points="' +
          line(2, -6, 25) +
          '" stroke="#8fe0be" stroke-width="3"/><polyline points="' +
          line(4, 2.3, 139) +
          '" stroke="#ff8b54" stroke-width="3"/><path d="M0 93H130V111.4H400V93H680" stroke="#eee" stroke-dasharray="6 5"/></svg>' +
          btn('Повтор поездки', 'replay' + i, false, 'play') +
          '</div>'
        )
      })
      .join('') +
    '<p class="tiny">Зелёная линия показывает путь между краями дороги, оранжевая — скорость. Белый пунктир — ограничение. Время и скорость округлены.</p></details>'
  )
}
function result() {
  const { scores, order, top, title, peak } = profileData(),
    j = order[0],
    e = S.eng,
    c = S.code,
    a = S.art
  const best = [Math.max(0, ...e.tests.map((t) => t.score)), c.best, a.best]
  const tried = [
    'Испытаний шасси — ' + e.tests.length,
    'Запусков программы — ' + c.runs,
    'Проверок эмблемы — ' + a.tests,
  ]
  const advice = [
    'Меняй один параметр за раз и сравнивай две строки журнала.',
    'Проверь путь по шагам и замени одинаковые команды повтором.',
    'Упрости силуэт и снова проверь его в размере 32 пикселя.',
  ]
  const project =
    peak < 3 || top.length === 3
      ? 'Попробуй соседнюю область. Например, узнай, как планетологи выбирают место для посадки, и расскажи команде, чем оно интересно.'
      : top.length === 2
        ? {
            '01': 'Собери простую тележку и запрограммируй остановку у преграды.',
            '02': 'Смоделируй в 3D корпус робота. Проверь, где разместить фары, чтобы их не закрывали колёса.',
            12: 'Сделай интерактивную карту Марса. Пусть цвет маршрута меняется, когда ровер превышает лимит.',
          }[top.slice().sort().join('')]
        : tasks[j][S.wish]
  layout(
    heading(
      'Финиш  /  ' + calls[S.avatar.name] + '  /  Уровень 4',
      title,
      'Твой ориентир по итогам трёх проб. Интерес может измениться, когда ты попробуешь что-то ещё.',
    ) +
      '<div class="split results"><div><div class="panel"><h2>Карта интересов</h2><p class="muted small">' +
      (peak < 3
        ? 'Пока ни одно направление не набрало 3 из 5.'
        : top.length > 1
          ? 'Близкие результаты — ' + top.map((i) => names[i].toLowerCase()).join(', ') + '.'
          : 'Больше всего тебя заинтересовала работа ' + roles[j] + '.') +
      '</p>' +
      order
        .map(
          (i) =>
            '<section class="score"><div class="row between"><b>' +
            names[i] +
            '</b><b>' +
            scores[i].toFixed(1).replace('.', ',') +
            ' / 5</b></div><div class="track"><i style="width:' +
            scores[i] * 20 +
            '%"></i></div><p class="small muted">До пробы — ' +
            S.pre[i] +
            ' · В процессе — ' +
            S.post[i] +
            ' · Продолжить — ' +
            S.future[i] +
            '</p></section>',
        )
        .join('') +
      '<p>Первый выбор — ' +
      kits[S.kit].toLowerCase() +
      '. ' +
      (S.order.length ? 'Сначала ты поехал на станцию «' + names[S.order[0]] + '». ' : '') +
      (S.kit === j && peak >= 3 && top.length === 1 ? 'Первый выбор совпал с ведущим интересом.' : '') +
      '</p><details><summary>Как получился результат</summary>Входная оценка даёт 20%, впечатление после задания — 40%, желание продолжить — 40%. Разницу до 0,4 балла считаем небольшой. Это правило курса, без проверки на выборке. Мы отдельно показываем практический результат. Внешность, манёвры, сложность, первый инструмент и порядок станций баллов не добавляют.</details></div><div class="panel"><div class="eyebrow">Твой следующий проект</div><h2>' +
      ['Исследование', 'Прототип', 'Визуальная идея'][S.wish] +
      '</h2><p>' +
      project +
      '</p><p class="muted small">Твой выбор на дополнительный час — ' +
      ['проверить гипотезу', 'собрать прототип', 'показать идею другим'][S.wish] +
      '.</p></div></div><div>' +
      viewer('Экипаж · ' + calls[S.avatar.name]) +
      '<div class="panel"><h3>Снаряжение собрано</h3><p>' +
      loot.join(' · ') +
      '</p><div class="actions">' +
      btn('Мой ровер', 'myRover') +
      btn('Сохранить флаг', 'flag', false, 'down') +
      '</div></div></div></div>' +
      '<div class="panel"><h2>Что получилось и куда расти</h2><div class="practiceResults">' +
      order
        .map(
          (i) =>
            '<div><h3>' +
            names[i] +
            '</h3><p class="small">' +
            tried[i] +
            '. Лучший результат — ' +
            best[i] +
            ' из 3.</p><p class="small muted">' +
            (best[i] === 3 ? 'Все условия выполнены. ' : advice[i] + ' ') +
            (S.post[i] >= 4 && S.effort[i] >= 4
              ? 'Было трудно и интересно. Повтори задачу вместе с наставником. '
              : S.effort[i] >= 4
                ? 'Тебе потребовалось много усилий. Начни с короткой задачи. '
                : '') +
            '</p><p class="small"><b>Что развивать</b><br>' +
            skill[i] +
            '</p><p class="small"><b>Пример проекта</b><br>' +
            tasks[i][S.wish] +
            '</p><p class="small warm">' +
            careers[i] +
            '.</p></div>',
        )
        .join('') +
      '</div><details><summary>Условия практических проб</summary>Инженерия — просвет, привод, энергия. Программирование — взять образец, доставить на базу, уложиться в 6 блоков. Дизайн — контраст, заполнение и поля. Подсказки не снижают результат.</details></div>' +
      styleReport() +
      '<div class="panel"><h2>Разбор финальных вопросов</h2>' +
      quiz
        .map(
          ([q, opts, n, why], i) =>
            '<section class="score"><b class="' +
            (n === S.quiz[i] ? 'good' : 'warm') +
            '">' +
            (n === S.quiz[i] ? 'Верно' : 'Разберём') +
            '</b> · ' +
            q +
            '<p class="small">Твой ответ — ' +
            opts[S.quiz[i]] +
            '. ' +
            why +
            '</p></section>',
        )
        .join('') +
      '</div><div class="actions reportActions">' +
      btn('Печать / PDF', 'print', true, 'down') +
      btn('С начала', 'reset') +
      btn('На главную', 'home') +
      '</div>',
  )
  Studio.show($('.viewer'), pilotObj(), true)
}
actions.flag = () => {
  const l = document.createElement('a')
  l.href = emblem().toDataURL()
  l.download = 'Mars-flag.png'
  l.click()
}
actions.myRover = () => {
  const el = $('.viewer')
  const bot = el.dataset.bot !== 'yes'
  el.dataset.bot = bot ? 'yes' : 'no'
  $('[data-act="myRover"]').textContent = bot ? 'Мой аватар' : 'Мой ровер'
  Studio.show(el, bot ? Rover.robot(settings()) : pilotObj(), !bot)
  const label = $('.viewbar span')
  if (label) label.textContent = (bot ? 'Р–01' : calls[S.avatar.name]) + ' · 360°'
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
