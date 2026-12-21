const inks = ['#151622', '#fffff8', ...colors],
  sizes = [0.85, 1, 1.14]
function emblem() {
  const a = S.art,
    c = document.createElement('canvas')
  c.width = c.height = 448
  const g = c.getContext('2d')
  if ([16,32].includes(a.grid)) {
    Pixel.paint(g, a, 448)
    return c
  }
  g.fillStyle = inks[a.bg]
  g.fillRect(0, 0, 448, 448)
  g.fillStyle = inks[a.ink]
  a.pixels.forEach((n) => g.fillRect((n % 7) * 64, Math.floor(n / 7) * 64, 64, 64))
  return c
}
function settings() {
  const e = S.eng,
    a = S.art
  let badge = null
  if (a.pixels.length) {
    badge = new THREE.CanvasTexture(emblem())
    badge.colorSpace = THREE.SRGBColorSpace
  }
  return { size: sizes[e.w], height: e.h * 0.135, drive: e.d + 1, color: colors[a.color], badge }
}
function lab() {
  const i = S.i
  layout(
    heading(
      'Станция 0' + (i + 1) + '  /  ' + names[i],
      ['Ходовая часть', 'Доставка образца', 'Знак зарядки'][i],
      assignments[i],
      '<span class="tag">' + ic(glyph[i]) + 'Лаборатория</span>',
    ) + '<div id="work"></div>',
  )
  ;[engineering, programming, design][i]()
  $('#work').insertAdjacentHTML('afterend', helpDesk(i))
}
function endBtn(ok) {
  return ok
    ? row(next('Разобрать работу', 'reflect'))
    : '<p class=footnote>Проведи испытание, чтобы перейти к разбору. Если не получается, внизу есть подсказка.</p>'
}
actions.reflect = () => go('reflect')
function engineering() {
  const e = S.eng
  $('#work').innerHTML =
    '<div class="split"><div class="sticky">' +
    viewer() +
    '<div id="bench"></div></div><div class="panel">' +
    field('Диаметр колёс', pick(['34 см', '40 см', '46 см'], 'w', e.w, 'eng')) +
    field('Подъём подвески', pick(['0 см', '4 см', '8 см'], 'h', e.h, 'eng')) +
    field('Привод', pick(['4 колеса', '6 колёс'], 'd', e.d, 'eng')) +
    '<div id="cross"></div><div id="values"></div><div class="actions">' +
    btn('Испытать', 'test', true, 'play') +
    '</div><div id="testResult" aria-live="polite"></div><details><summary>Как устроен расчёт</summary>В учебной модели радиус колеса плюс подъём подвески минус 9 см дают просвет. Базовая поездка стоит 65 единиц энергии. За каждый шаг размера колёс, подъёма и подключение третьей оси добавляем 12, 7 и 17 единиц соответственно. На рыхлом грунте по условию нужны все шесть ведущих колёс. Числа условные.</details><div id="finish"></div></div></div>'
  let first = true
  function update() {
    Studio.show($('.viewer'), Rover.robot(settings()), false, !first)
    first = false
    const gap = 8 + e.w * 3 + e.h * 4,
      cost = 65 + 12 * e.w + 7 * e.h + 17 * e.d
    const list = [
      ['Просвет', gap + ' см', 'от 15 см', gap >= 15],
      ['Тяга', e.d ? '6×6' : '6×4', '6×6', e.d === 1],
      ['Расход', cost + ' ед.', 'до 102 ед.', cost <= 102],
    ]
    $('#cross').innerHTML = crossSection(e, gap)
    $('#values').innerHTML =
      '<div class="sep"></div>' +
      list
        .map(
          ([name, v, goal, ok]) =>
            '<div class="meter"><span>' +
            name +
            '</span><b class="' +
            (ok ? 'good' : 'warm') +
            '">' +
            v +
            '</b><small>' +
            goal +
            '</small></div>',
        )
        .join('')
    $('#bench').innerHTML = trialLog(e.tests)
    const tested = e.tests.some((t) => t.w === e.w && t.h === e.h && t.d === e.d)
    $('#testResult').innerHTML = ''
    if (tested) {
      const issues = [
        gap < 15 ? 'Днище заденет камень. Увеличь просвет.' : '',
        !e.d ? 'На рыхлом грунте не хватает тяги. Подключи ещё одну ось.' : '',
        cost > 102 ? 'Запас энергии исчерпан. Попробуй колёса меньше или уменьши подъём.' : '',
      ].filter(Boolean)
      $('#testResult').innerHTML =
        '<div class="note">' +
        (issues.length
          ? issues.join(' ')
          : '<b class="good">Трасса пройдена.</b> Запас энергии — ' +
            (102 - cost) +
            ' ед. Сравни с другой версией, изменив одну настройку.') +
        '</div>'
    }
    $('#finish').innerHTML = endBtn(tested)
    actions.test = () => {
      if (tested)
        e.tests.splice(
          e.tests.findIndex((t) => t.w === e.w && t.h === e.h && t.d === e.d),
          1,
        )
      e.tests.push({ w: e.w, h: e.h, d: e.d, cost, gap, score: list.filter((q) => q[3]).length })
      save()
      beep(710, 0.2)
      update()
      $('.viewer canvas')?.animate(
        reduce
          ? []
          : [
              { transform: 'translateY(0)' },
              { transform: 'translateY(-9px) rotate(2deg)' },
              { transform: 'translateY(1px)' },
              { transform: 'translateY(-5px)' },
              { transform: 'translateY(0)' },
            ],
        { duration: 610 },
      )
    }
  }
  $$('[data-eng]').forEach(
    (b) =>
      (b.onclick = () => {
        let [k, v] = b.dataset.eng.split(':')
        e[k] = +v
        save()
        press(b)
        update()
      }),
  )
  update()
}
const arrows = ['↑', '→', '↓', '←'],
  axis = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ],
  rocks = [1, 9, 10, 12, 18, 22],
  mineral = 11,
  dock = 4
function programming() {
  const state = S.code
  $('#work').innerHTML =
    '<div class="split"><div class="sticky"><div class="screen"><div id="grid3d" class="board" aria-label="Карта 5 на 5. Старт слева внизу, образец в третьей строке, втором столбце. База справа вверху."><div class="cells"></div></div><div class="legend"><span>◆ Образец</span><span>⚑ База</span><span>▲ Скалы</span></div></div><div class="note" id="codeMsg" role="status"></div></div><div class="panel"><h3>Отладь программу</h3><p class="muted small">В программе есть ошибка. Сначала запусти её. Нажми на блок, чтобы изменить число шагов от 1 до 4. Крестик убирает блок. Попробуй уложиться в 6 блоков.</p><div class="options moveBtns">' +
    arrows
      .map(
        (v, i) =>
          '<button class="choice" data-dir="' +
          i +
          '" aria-label="' +
          ['Вверх', 'Вправо', 'Вниз', 'Влево'][i] +
          '">' +
          v +
          '</button>',
      )
      .join('') +
    '</div><div id="commands"></div><div class="row between"><button class="subtle" data-act="undo">Убрать последний</button><button class="subtle" data-act="clearCode">Очистить</button></div><div class="actions">' +
    btn('Запуск', 'run', true, 'play') +
    btn('По шагам', 'single') +
    btn('На старт', 'rewind') +
    '</div><div class="actions">' +
    btn('Начальный код', 'original') +
    '</div><div class="small muted" id="counter"></div><div id="finish"></div></div></div>'
  const pic = Studio.capture(Rover.robot(settings()), 'top')
  $('.cells').innerHTML =
    Array.from(
      { length: 25 },
      (_, n) =>
        '<div class="tile ' +
        (rocks.includes(n) ? 'stone' : n === dock ? 'dock' : n === mineral ? 'mineral' : '') +
        '">' +
        (rocks.includes(n) ? '<i></i>' : n === dock ? '⚑' : n === mineral ? '◆' : '') +
        '</div>',
    ).join('') +
    '<div id="bot">' +
    (pic ? '<img alt="Ровер" src="' + pic + '">' : 'Р-07') +
    '</div>'
  const c = state.cmd,
    tiles = $$('.tile'),
    say = (txt) => ($('#codeMsg').textContent = txt)
  let pos = 20,
    bag = false,
    seq = [],
    step = 0,
    playing = false,
    timer = null,
    stopped = false
  function loc() {
    let q = $('#bot')
    q.style.left = (pos % 5) * 20 + '%'
    q.style.top = Math.floor(pos / 5) * 20 + '%'
    tiles[mineral].innerHTML = bag ? '✓' : '◆'
  }
  function draw() {
    $('#commands').innerHTML = c.length
      ? c
          .map(
            (m, j) =>
              '<span class="cmd"><button data-rep="' +
              j +
              '" title="Изменить повторы">' +
              arrows[m[0]] +
              ' ×' +
              m[1] +
              '</button><button data-del="' +
              j +
              '" aria-label="Удалить команду ' +
              (j + 1) +
              '">×</button></span>',
          )
          .join('')
      : '<span class="small muted">Команды появятся здесь</span>'
    $$('[data-rep]').forEach(
      (b, j) =>
        (b.onclick = () => {
          c[j][1] = (c[j][1] % 4) + 1
          reset()
        }),
    )
    $$('[data-del]').forEach(
      (b, j) =>
        (b.onclick = () => {
          c.splice(j, 1)
          reset()
        }),
    )
    $('#counter').textContent = 'Блоков — ' + c.length + ' · Запусков — ' + state.runs
    $('#finish').innerHTML = endBtn(state.history.some((t) => JSON.stringify(t.cmd) === JSON.stringify(c)))
    save()
  }
  function reset() {
    clearInterval(timer)
    timer = null
    step = 0
    pos = 20
    bag = false
    playing = false
    stopped = false
    tiles.forEach((n) => n.classList.remove('visit'))
    loc()
    draw()
    say(
      state.history
        .slice()
        .reverse()
        .find((t) => JSON.stringify(t.cmd) === JSON.stringify(c))?.text ||
        'Подбери лёд и доедь до флага. Скалы непроходимы.',
    )
  }
  function stop(text, score) {
    clearInterval(timer)
    playing = false
    stopped = true
    state.runs++
    state.history.push({ cmd: c.map((pair) => pair.slice()), text, score, bag, pos })
    if (state.history.length > 30) state.history.splice(1, 1)
    state.best = Math.max(state.best, score)
    draw()
    say(text)
    beep(score === 3 ? 805 : 330, 0.2)
  }
  function one() {
    if (!c.length) {
      say('Сначала добавь команды стрелками.')
      return
    }
    if (stopped) reset()
    if (!playing) {
      playing = true
      seq = c.flatMap(([d, n], j) => Array.from({ length: n }, () => [d, j]))
    }
    const [d, j] = seq[step],
      x = (pos % 5) + axis[d][0],
      y = Math.floor(pos / 5) + axis[d][1],
      n = y * 5 + x
    $$('.cmd').forEach((b, i) => b.classList.toggle('current', j === i))
    step++
    if (x < 0 || x > 4 || y < 0 || y > 4 || rocks.includes(n)) {
      stop(
        'Шаг ' +
          step +
          ', блок ' +
          (j + 1) +
          ' (' +
          arrows[d] +
          '). ' +
          (x < 0 || x > 4 || y < 0 || y > 4 ? 'Край поля.' : 'На пути скала.') +
          ' Проверь направление и число повторов.',
        bag ? 1 : 0,
      )
      return
    }
    tiles[pos].classList.add('visit')
    pos = n
    if (pos === mineral) bag = true
    loc()
    say('Шаг ' + step + ' из ' + seq.length + (bag ? ' · Образец на борту' : ' · Движение к образцу'))
    if (step === seq.length) {
      if (pos === dock && bag)
        stop(
          c.length <= 6
            ? 'Готово! Программа доставила образец за ' + c.length + ' блоков.'
            : 'Образец на базе! Попробуй заменить одинаковые стрелки одним блоком с повтором.',
          c.length <= 6 ? 3 : 2,
        )
      else
        stop(
          bag
            ? 'Образец на борту. Осталось доехать до флага.'
            : 'Маршрут закончился без образца. Заедь на клетку с кристаллом.',
          bag ? 1 : 0,
        )
    }
  }
  $$('.moveBtns button').forEach(
    (b, j) =>
      (b.onclick = () => {
        if (c.length >= 18) {
          say('Лимит — 18 блоков. Используй повторы.')
          return
        }
        c.push([j, 1])
        reset()
      }),
  )
  Object.assign(actions, {
    original() {
      c.splice(0, c.length, ...originalProgram())
      reset()
    },
    undo() {
      c.pop()
      reset()
    },
    clearCode() {
      c.length = 0
      reset()
    },
    rewind: reset,
    run() {
      reset()
      if (innerWidth < 901) document.querySelector('#grid3d').scrollIntoView({ block: 'start' })
      if (!c.length) {
        one()
        return
      }
      timer = setInterval(one, reduce ? 150 : 465)
      one()
    },
    single() {
      clearInterval(timer)
      one()
    },
  })
  cleanup = () => clearInterval(timer)
  reset()
}
function contrast(a, b) {
  const lum = (hex) =>
    hex
      .slice(1)
      .match(/../g)
      .map((h) => parseInt(h, 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0)
  const x = lum(a),
    y = lum(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}
function design() {
  const a = S.art
  $('#work').innerHTML =
    '<div class="split"><div class="sticky">' +
    viewer('Флаг и корпус') +
    '<div class="panel row between"><div><h3>Вид на карте</h3><p class="small muted">32 × 32 и без цвета</p></div><div class="row" id="thumbs"></div></div></div><div class="panel">' +
    field('Корпус', swatches(colors, 'color', a.color, 'art')) +
    field('Фон флага', swatches(inks, 'bg', a.bg, 'art')) +
    field('Рисунок', swatches(inks, 'ink', a.ink, 'art')) +
    '<div class="artTools"><div id="pixels" aria-label="Редактор флага из 49 клеток"></div><div class="examples"><span class="small muted">Пример</span>' +
    ['Идея 1', 'Идея 2', 'Идея 3', 'Стереть']
      .map((x, i) => '<button class="choice" data-pattern="' + i + '">' + x + '</button>')
      .join('') +
    '</div></div><p class="small muted">6–22 клетки. Оставь края пустыми. Контраст от 3 к 1. Повторное касание стирает штрих. Примеры считаются подсказкой. Измени форму под свой замысел.</p><div class="actions">' +
    btn('Проверить знак', 'checkArt', true) +
    btn('PNG', 'exportArt', false, 'down') +
    '</div><div id="artMsg" role="status"></div><div id="finish"></div></div></div>'
  let first = true,
    drawing = null,
    last = -1
  $('#pixels').innerHTML = Array.from(
    { length: 49 },
    (_, i) =>
      '<button data-pixel="' +
      i +
      '" aria-label="Ряд ' +
      (1 + Math.floor(i / 7)) +
      ', столбец ' +
      (1 + (i % 7)) +
      '"></button>',
  ).join('')
  function colorGrid() {
    $$('#pixels button').forEach((b, i) => {
      let on = a.pixels.includes(i)
      b.style.background = inks[on ? a.ink : a.bg]
      b.setAttribute('aria-pressed', on)
    })
  }
  function redraw() {
    colorGrid()
    save()
    const src = emblem().toDataURL()
    $('#thumbs').innerHTML =
      '<img alt="Знак" src="' +
      src +
      '"><img style="filter:grayscale(1)" alt="Знак в оттенках серого" src="' +
      src +
      '">'
    Studio.show($('.viewer'), Rover.robot(settings()), false, !first)
    first = false
    $('#artMsg').innerHTML = ''
    $('#finish').innerHTML = endBtn(
      !!a.history.find((t) => t.ink === a.ink && t.bg === a.bg && samePixels(t.pixels, a.pixels)),
    )
  }
  function paint(n) {
    if (last === n || n < 0 || n >= 49) return
    last = n
    a.pixels = a.pixels.filter((x) => x !== n)
    if (drawing) a.pixels.push(n)
    colorGrid()
  }
  const canvas = $('#pixels')
  canvas.onpointerdown = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    e.preventDefault()
    canvas.setPointerCapture(e.pointerId)
    let n = +b.dataset.pixel
    drawing = !a.pixels.includes(n)
    paint(n)
  }
  canvas.onpointermove = (e) => {
    if (drawing === null) return
    const n = document.elementFromPoint(e.clientX, e.clientY)?.dataset.pixel
    if (n !== undefined) paint(+n)
  }
  canvas.onlostpointercapture = () => {
    if (drawing !== null) {
      drawing = null
      last = -1
      redraw()
    }
  }
  canvas.onclick = (e) => {
    if (e.detail === 0 && e.target.dataset.pixel) {
      let n = +e.target.dataset.pixel
      drawing = !a.pixels.includes(n)
      paint(n)
      drawing = null
      last = -1
      redraw()
    }
  }
  $$('[data-art]').forEach(
    (b) =>
      (b.onclick = () => {
        let [k, n] = b.dataset.art.split(':')
        a[k] = +n
        press(b)
        redraw()
      }),
  )
  $$('[data-pattern]').forEach(
    (b, j) =>
      (b.onclick = () => {
        if (j < 3) {
          S.hint[2] = 2
          a.pattern = true
        }
        a.pixels = [
          [10, 11, 16, 19, 22, 26, 29, 32, 37, 38, 31, 25, 24, 23, 17],
          [10, 16, 18, 22, 26, 29, 30, 31, 32, 33, 24],
          [10, 17, 22, 23, 24, 25, 26, 30, 31, 32, 38],
          [],
        ][j].slice()
        redraw()
      }),
  )
  actions.checkArt = () => {
    const count = a.pixels.length,
      ratio = contrast(inks[a.bg], inks[a.ink]),
      frame = a.pixels.every((n) => n % 7 !== 0 && n % 7 !== 6 && n > 6 && n < 42)
    if (!count) {
      $('#artMsg').innerHTML = '<div class="note">Нарисуй знак или выбери основу.</div>'
      return
    }
    const tests = [
      [
        ratio >= 3,
        'Контраст ' +
          ratio.toFixed(1) +
          ' к 1. ' +
          (ratio < 3
            ? 'Для этой миссии нужен контраст хотя бы 3 к 1. Попробуй светлый знак на тёмном фоне.'
            : 'Цвета различимы.'),
      ],
      [count >= 6 && count <= 22, 'Заполнено ' + count + ' клеток. Цель — от 6 до 22.'],
      [frame, 'По краям оставь рамку шириной в одну клетку.'],
    ]
    a.history.push({
      pixels: a.pixels.slice(),
      ink: a.ink,
      bg: a.bg,
      score: tests.filter((t) => t[0]).length,
      ratio,
    })
    if (a.history.length > 20) a.history.splice(1, 1)
    a.tests++
    a.best = Math.max(a.best, tests.filter((q) => q[0]).length)
    save()
    $('#artMsg').innerHTML =
      '<div class="note">' +
      tests
        .map(([ok, t]) => '<p class="' + (ok ? 'good' : '') + '">' + (ok ? '✓ ' : '○ ') + t + '</p>')
        .join('') +
      '<p>Покажи только маленькую копию. Пусть напарник назовёт место по знаку. В одиночку сравни силуэт с серой версией.</p></div>'
    $('#finish').innerHTML = endBtn(true)
  }
  actions.exportArt = () => {
    let link = document.createElement('a')
    link.download = 'Polus-7.png'
    link.href = emblem().toDataURL()
    link.click()
  }
  redraw()
}

const story = [
  [
    'Инженер-конструктор',
    'Днище цепляет камни. Геологи просят просвет от 15 см, все шесть ведущих колёс и расход до 102 единиц. Подбери вариант. Затем поменяй только одну настройку и сравни результаты.',
    'Что сильнее увеличит просвет?',
    ['Диаметр с 34 до 40 см', 'Подъём с 0 до 4 см', 'Одинаково', 'Проверю без прогноза'],
    'Что получится при лимите в 99 единиц?',
    ['34 см / подъём 8 / 6 колёс', '40 см / подъём 4 / 6 колёс', 'Оба пройдут', 'Пока не знаю'],
    'Почему ты выбрал такие колёса? Чем пришлось пожертвовать?',
    'Какое условие обязательно для рыхлого грунта? Что останется на подвеску?',
    'Для 34 см и подъёма 4 см просвет равен 17 + 4 − 9 = 12 см. Попробуй увеличить только подъём.',
  ],
  [
    'Программист робота',
    'Старая программа не работает. Ровер стартует слева внизу, забирает лёд при проходе через ромб и должен остановиться у флага. Проверь сбой и исправь код.',
    'Какой блок первым приведёт к ошибке?',
    ['1', '2', '3', '4', '5', 'Проверю без прогноза'],
    'Если в исходной программе заменить ↑2 на ↑3, куда приедет ровер?',
    ['К другой скале', 'На базу с образцом', 'На старт', 'Пока не знаю'],
    'Что изменилось после исправления? Покажи, как работает повтор.',
    'После какого шага путь перекрывает скала? Проследи за номером блока.',
    'От старта сделай шаг вправо и два вверх. Можно ли проехать ещё одну клетку вверх перед поворотом?',
  ],
  [
    'Графический дизайнер',
    'Экипаж ищет зарядную станцию. Придумай знак без текста, который видно на маленькой карте. Используй 6–22 клетки, оставь края пустыми, добейся контраста от 3 к 1.',
    'Что проверишь в первую очередь?',
    ['Силуэт', 'Контраст', 'Смысл знака', 'Решу по ходу'],
    'Что показала проверка маленькой копии?',
    ['Форма различима', 'Детали слились', 'Знак поняли иначе', 'Ещё не проверял'],
    'Что ты сохранил или изменил, чтобы экипаж узнал место зарядки?',
    'С какого расстояния твой силуэт перестаёт быть заметным?',
    'Нарисуй одну крупную форму. Убери две лишние клетки и сравни версии. Можно использовать заготовку в редакторе.',
  ],
]
const works = ['Исследовать', 'Создавать', 'Объяснять', 'Другое', 'Пока не знаю', 'Пропускаю']
const aides = ['Попробую сам', 'Нужен вопрос', 'Нужен пример', 'Хочу напарника', 'Пока не знаю']
const samePixels = (a, b) => a.length === b.length && a.every((x) => b.includes(x))
const commandText = (c) => c.map(([d, n]) => arrows[d] + n).join('  ')
const engTxt = (t) => `Ø ${34 + 6 * t.w} см · ↑ ${4 * t.h} см · 6×${t.d ? 6 : 4}`
const validEngine = (t) => t.score === 3
function trialLog(tests, all = false) {
  if (!tests.length)
    return '<div class="note">Испытай первую сборку. Затем поменяй только один параметр и сравни результаты.</div>'
  const a = tests.at(-2),
    b = tests.at(-1),
    n = a ? ['w', 'h', 'd'].filter((k) => a[k] !== b[k]).length : 0
  const signed = (v) => (v > 0 ? '+' + v : v)
  return `<div class="panel numbers"><h3>Сборки · ${tests.length}</h3>${(all ? tests : tests.slice(-3))
    .slice()
    .reverse()
    .map(
      (t) =>
        `<div class="testline"><span>${engTxt(t)}</span><b class="${validEngine(t) ? 'good' : 'warm'}">${t.gap} см · ${t.cost} ед. ${validEngine(t) ? '✓' : '○'}</b></div>`,
    )
    .join(
      '',
    )}<p class="small muted">${a ? `Между последними сборками изменено параметров — ${n}. Просвет ${signed(b.gap - a.gap)} см, расход ${signed(b.cost - a.cost)} ед. ${n > 1 ? 'Попробуй изменить только один параметр.' : ''}` : 'Измени только одну настройку и испытай снова.'}</p></div>`
}
function predict() {
  const i = S.i,
    r = story[i]
  if (!S.order.includes(i)) {
    S.order.push(i)
    save()
  }
  layout(
    heading('Станция 0' + (i + 1) + ' / ' + names[i], r[0], r[1]) +
      `<div class="split"><div class="screen introScene" id="introScene"></div><section class="panel"><span class="eyebrow">Предположение</span><h2>${r[2]}</h2><p class="muted small">Это первая версия. Её можно проверить в лаборатории.</p>${selectLine('predict', i, r[3], S.predict[i], 'stack')}${row(next('В лабораторию', 'enter'))}</section></div>` +
      row(btn('На развилку', 'backHub'), btn('Пропустить станцию', 'skipAsk')),
  )
  const pane = $('#introScene')
  if (i === 0) {
    pane.innerHTML = viewer('Пример шасси')
    Studio.show($('.viewer'), Rover.robot(settings()))
  } else if (i === 1)
    pane.innerHTML = `<div class="schematic">${diagram(5, rocks, 20, 11, 4)}<p>◆ Лёд · ⚑ База · × Скала</p><strong class="mono">${commandText(originalProgram())}</strong></div>`
  else
    pane.innerHTML = `<div class="mockSigns"><div>${ic('cube')}${ic('pen')}<b>?</b></div><small>Мастерская &nbsp; / &nbsp; Студия &nbsp; / &nbsp; Зарядка</small></div>`
}
function helpDesk(i) {
  return `<div class="labBottom">${btn('Подсказка', 'hint1', false, 'help')}${btn('Пример шага', 'hint2')}<button class="subtle" data-act="skipAsk">Оставить без оценки</button></div>`
}
function hint(j) {
  S.hint[S.i] = Math.max(S.hint[S.i], j)
  save()
  dialog(
    j === 1 ? 'Вопрос для проверки' : 'Пример шага',
    `<p>${story[S.i][6 + j]}</p><p class="small">Помощь отмечается отдельно. Она не ограничивает твой выбор.</p>${row(btn('К работе', 'close', true))}`,
  )
}
Object.assign(actions, {
  hint1: () => hint(1),
  hint2: () => hint(2),
  enter: () => go('lab'),
  backHub: () => go('hub'),
  skipAsk: () =>
    dialog(
      'Оставить станцию без оценки?',
      '<p>Ты сможешь выбрать эту тему в конце. Работа останется черновиком, отсутствие наблюдения не считается ошибкой.</p>' +
        row(btn('Вернуться', 'close'), btn('Пропустить', 'skip', true)),
    ),
  skip: () => {
    S.skipped[S.i] = true
    finishLab()
  },
  retry: () => go('lab'),
  earn: () => finishLab(),
})
function finishLab() {
  S.done[S.i] = true
  refreshPic()
  S.stage = total() === 3 ? 'choice' : 'hub'
  save()
  if (S.skipped[S.i] || S.sequence) return go(S.stage)
  beep(870, 0.2)
  dialog(
    'Уровень ' + level() + ' · ' + calls[S.avatar.name],
    viewer(loot[S.i]) +
      `<p>На скафандре появился новый элемент. Станций пройдено — ${total()} из 3.</p>` +
      row(next(total() === 3 ? 'Сделать выбор' : 'На развилку', 'hub')),
  )
  dialog3d = true
  Studio.show($('.viewer'), pilotObj(), true)
}
function miniArt(a, px = 70) {
  const c = document.createElement('canvas')
  c.width = c.height = 196
  const g = c.getContext('2d')
  g.fillStyle = inks[a.bg]
  g.fillRect(0, 0, 196, 196)
  g.fillStyle = inks[a.ink]
  a.pixels.forEach((n) => g.fillRect((n % 7) * 28, Math.floor(n / 7) * 28, 28, 28))
  return `<img width="${px}" height="${px}" src="${c.toDataURL()}" alt="Эскиз знака">`
}
const currentCode = () =>
  S.code.history
    .slice()
    .reverse()
    .find((t) => JSON.stringify(t.cmd) === JSON.stringify(S.code.cmd)) || S.code.history.at(-1)
const currentArt = () =>
  S.art.history
    .slice()
    .reverse()
    .find((t) => t.bg === S.art.bg && t.ink === S.art.ink && samePixels(t.pixels, S.art.pixels)) ||
  S.art.history.at(-1)
const currentEng = () =>
  S.eng.tests.find((t) => ['w', 'h', 'd'].every((k) => t[k] === S.eng[k])) || S.eng.tests.at(-1)
function fact(i) {
  if (S.six) return Workshop.fact(i)
  if (S.skipped[i]) return 'Станция пропущена. Можно попробовать позже.'
  if (i === 0) {
    const t = currentEng()
    return t
      ? `${engTxt(t)}. Просвет ${t.gap} см, расход ${t.cost} из 102. ${t.score === 3 ? 'Все три условия выполнены.' : 'Проверь ещё раз ' + [t.gap < 15 ? 'просвет' : '', !t.d ? 'привод' : '', t.cost > 102 ? 'расход' : ''].filter(Boolean).join(', ') + '.'}`
      : 'Сборка не проверена.'
  }
  if (i === 1) return currentCode()?.text || 'Маршрут пока не запускался.'
  const t = currentArt()
  return t
    ? `В знаке ${t.pixels.length} клеток. Контраст ${t.ratio.toFixed(1).replace('.', ',')} к 1. Выполнено условий макета — ${t.score} из 3. Смысл знака обсуди со зрителем.`
    : 'Знак пока не проверен.'
}
function artifacts(i) {
  if (S.skipped[i]) return ''
  if (i === 0) return trialLog(S.eng.tests, true)
  if (i === 1) {
    const list = S.code.history
    return `<div class="numbers"><b>Запусков · ${S.code.runs}</b>${[
      ...new Set([list[0], list.at(-2), currentCode()]),
    ]
      .filter(Boolean)
      .map(
        (t) =>
          `<div class="testline"><b class="mono">${commandText(t.cmd)}</b><span>${esc(t.text)}</span></div>`,
      )
      .join('')}</div>`
  }
  const a = S.art.history,
    t = currentArt()
  return `<div class="testline">${[...new Set([a[0], t])]
    .filter(Boolean)
    .map((u) => `<span>${miniArt(u, 84)} ${miniArt(u, 28)}</span>`)
    .join(
      '',
    )}<span>${a[0] !== t ? 'Первая и выбранная версии' : 'Текущая версия'} · ${S.art.tests} проверок</span></div>`
}
function reflect() {
  const i = S.i,
    r = story[i]
  layout(
    heading('Станция 0' + (i + 1) + ' / ' + names[i], 'Что удалось выяснить?', fact(i)) +
      `<div class="split"><section class="panel"><h3>Твоя работа</h3>${artifacts(i)}${deliver(i)}
 <p class="small muted">Твой прогноз · ${r[3][S.predict[i]] ?? 'без прогноза'}</p>
 <div class="sep"></div><h3>${r[4]}</h3>${selectLine('testAnswer', i, r[5], S.testAnswer[i], 'stack')}
 ${written(r[6], 'explain', i, 'Можно объяснить наставнику устно')}
 ${row(btn('Вернуться к задаче', 'retry', false, 'restart'))}</section>
 <section class="panel"><h3>Впечатления</h3><p class="small muted">${legend}</p>
 ${rate('Насколько интересно было решать задачу?', 'post', i)}${rate(confidence, 'after', i)}${rate('Хочется похожую задачу без игры?', 'future', i)}
 <div class="sep"></div><b>Что хочется повторить?</b>${selectLine('activity', i, works, S.activity[i], 'flow', true)}
 ${written('В какой момент было особенно интересно?', 'insight', i)}
 <details><summary>Где это пригодится и какая нужна помощь?</summary>${written('Пример из жизни', 'useful', i)}${selectLine('support', i, aides, S.support[i], 'flow')}</details>
 ${row(next('Завершить пробу', 'earn'))}</section></div>`,
  )
}

function crossSection(e, gap) {
  const r = 17 + 3 * e.w,
    y = 68 - gap
  return `<svg viewBox="0 0 205 82" role="img" class="cross" aria-label="Просвет ${gap} см. Препятствие 15 см. Вид спереди">
 <path d="M12 68H192" stroke="#a9c3de" stroke-width=".7"/>
 <path d="M33 ${68 - r}L62 ${y - 6}H135L162 ${68 - r}" stroke="#6e849d" fill="none" stroke-width="3"/>
 <path d="M52 ${y - 14}h91v14H52z" fill="#acc5da"/><path d="M53 ${y - 12}h89v3H53Z" fill="#fb793a"/>
 ${[33, 162].map((x) => `<rect x="${x - 9}" y="${68 - 2 * r}" width="18" height="${2 * r}" rx="3" fill="#25384e" stroke="#859eb8" stroke-width=".6"/><path d="M${x} ${68 - 2 * r + 2}V66" stroke="#6d879f" stroke-width="14" stroke-dasharray="1 3"/>`).join('')}
 <path d="M80 68l6 -12 5 -3h14l4 2 7 13Z" fill="${gap >= 15 ? '#349e94' : '#ec5d37'}"/>
 <path stroke="#8294a6" stroke-width=".55" d="M51 ${y}H133 M122 ${y}V68M120 ${y + 2}l2-2 2 2M120 66l2 2 2-2"/>
 <g fill="#e1f4ff" font-family="Arial" font-size="6"><text x="97" y="13" text-anchor="middle">Ø ${r * 2} см  /  подъём ${4 * e.h} см</text><text x="98" y="63" text-anchor="middle" font-weight="bold">15</text><text x="126" y="64">${gap} см</text><text x="97" y="78" text-anchor="middle">Вид спереди · ${gap >= 15 ? 'просвет достаточный' : 'днище задевает камень'}</text></g></svg>`
}
function deliver(i) {
  return S.skipped[i] || ![currentEng(), currentCode(), currentArt()][i]
    ? ''
    : `<div class="actions noprint">${btn(['Схема шасси · SVG', 'Программа · Python', 'Знак · SVG'][i], 'artifact' + i, false, 'down')}</div>`
}
function saveWork(name, source, type = 'image/svg+xml') {
  const a = document.createElement('a'),
    u = URL.createObjectURL(new Blob([source], { type }))
  a.href = u
  a.download = 'Polus7-' + name
  a.click()
  setTimeout(() => URL.revokeObjectURL(u), 3000)
}
actions.artifact0 = () => {
  const e = currentEng()
  const drawing = crossSection(e, e.gap)
    .replace('fill="#e1f4ff"', 'fill="#112a42"')
    .replace('<svg', '<svg x="3" y="36" width="204" height="81.6"')
  saveWork(
    'chassis.svg',
    `<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="148mm" viewBox="0 0 210 148"><rect width="210" height="148" fill="white"/><g font-family="Arial" fill="#112a42"><text x="15" y="18" font-size="8" font-weight="bold">Полюс-7 · ходовая часть</text><text x="15" y="30" font-size="5">Учебная схема. Вертикальные размеры в см, без масштаба</text>${drawing}<text x="15" y="126" font-size="5">Привод 6×${e.d ? 6 : 4} · Расход ${e.cost} / 102 · Просвет ${e.gap} см</text><text x="15" y="137" font-size="4.5">Просвет = диаметр / 2 + подъём подвески − 9 см</text></g></svg>`,
  )
}
actions.artifact1 = () => {
  const c = currentCode().cmd
  saveWork(
    'route.py',
    `"""Полюс-7. Запусти в Python 3. Меняй команды и проверяй результат."""
# В каждой паре сначала направление, затем число повторов.
program = [${c.map(([d, n]) => "('" + ['вверх', 'вправо', 'вниз', 'влево'][d] + "', " + n + ')').join(', ')}]
field = ['.#..Б', '....#', '#Л#..', '...#.', 'С.#..']
directions = {'вверх': (0, -1), 'вправо': (1, 0), 'вниз': (0, 1), 'влево': (-1, 0)}

def run():
    x, y, ice = 0, 4, False
    for block, (direction, repeats) in enumerate(program, 1):
        dx, dy = directions[direction]
        for _ in range(repeats):
            x, y = x + dx, y + dy
            if not (0 <= x < 5 and 0 <= y < 5) or field[y][x] == '#':
                print('Путь закрыт. Блок', block)
                return
            ice = ice or field[y][x] == 'Л'
            print('Строка', y + 1, 'Столбец', x + 1, 'Лёд на борту', ice)
    print('Образец на базе' if ice and field[y][x] == 'Б' else 'Задача пока не решена')

if __name__ == '__main__':
    run()
`,
    'text/plain;charset=utf-8',
  )
}
actions.artifact2 = () => {
  const a = currentArt()
  saveWork(
    'sign.svg',
    `<svg xmlns="http://www.w3.org/2000/svg" width="70mm" height="70mm" viewBox="0 0 7 7" shape-rendering="crispEdges"><rect width="7" height="7" fill="${inks[a.bg]}"/><path fill="${inks[a.ink]}" d="${a.pixels.map((n) => `M${n % 7} ${Math.floor(n / 7)}h1v1h-1z`).join('')}"/></svg>`,
  )
}
