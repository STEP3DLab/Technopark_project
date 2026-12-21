const inks = ['#151622', '#fffff8', ...colors],
  sizes = [0.85, 1, 1.14]
function emblem() {
  const a = S.art,
    c = document.createElement('canvas')
  c.width = c.height = 448
  const g = c.getContext('2d')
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
      'Проба 0' + (i + 1) + '  /  ' + names[i],
      ['Ходовая часть', 'Доставка образца', 'Знак экспедиции'][i],
      assignments[i],
      '<span class="tag">' + ic(glyph[i]) + 'Лаборатория</span>',
    ) + '<div id="work"></div>',
  )
  ;[engineering, programming, design][i]()
}
function endBtn(ok) {
  return '<div class="actions">' + next('К впечатлениям', 'reflect', ok) + '</div>'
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
    '<div id="values"></div><div class="actions">' +
    btn('Испытать', 'test', true, 'play') +
    '</div><div id="testResult" aria-live="polite"></div><details><summary>Как устроен расчёт</summary>В учебной модели радиус колеса плюс подъём подвески минус 9 см дают просвет. Базовая поездка стоит 65 единиц энергии. За каждый шаг размера колёс, подъёма и подключение третьей оси добавляем 12, 7 и 17 единиц соответственно. На рыхлом грунте по условию нужны все шесть ведущих колёс. Числа условные.</details><details><summary>Подсказка</summary>Сначала подключи все колёса. Энергии осталось немного. Сравни, сколько просвета даёт увеличение колеса и сколько даёт подъём подвески.</details><div id="finish"></div></div></div>'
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
    $('#bench').innerHTML = e.tests.length
      ? '<div class="panel"><h3>Журнал испытаний · ' +
        e.tests.length +
        '</h3>' +
        e.tests
          .slice(-3)
          .reverse()
          .map(
            (t) =>
              '<div class="meter small"><span>' +
              t.gap +
              ' см · ' +
              (t.d ? '6×6' : '6×4') +
              '</span><span>' +
              t.cost +
              ' ед.</span><b class="' +
              (t.score === 3 ? 'good' : 'warm') +
              '">' +
              t.score +
              ' из 3</b></div>',
          )
          .join('') +
        '</div>'
      : ''
    const tested = e.tests.some((t) => t.w === e.w && t.h === e.h && t.d === e.d)
    $('#testResult').innerHTML = ''
    if (tested) {
      const issues = [
        gap < 15 ? 'Днище заденет камень. Увеличь просвет.' : '',
        !e.d ? 'На песке не хватает тяги. Подключи ещё одну ось.' : '',
        cost > 102 ? 'Запас энергии исчерпан. Попробуй колёса меньше или уменьши подъём.' : '',
      ].filter(Boolean)
      $('#testResult').innerHTML =
        '<div class="note">' +
        (issues.length
          ? issues.join(' ')
          : '<b class="good">Трасса пройдена.</b> Запас энергии — ' +
            (102 - cost) +
            ' ед. Настройки останутся на ровере.') +
        '</div>'
    }
    $('#finish').innerHTML = endBtn(e.tests.length > 0)
    actions.test = () => {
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
    '<div class="split"><div class="sticky"><div class="screen"><div id="grid3d" class="board" aria-label="Карта 5 на 5. Старт слева внизу, образец в третьей строке, втором столбце. База справа вверху."><div class="cells"></div></div><div class="legend"><span>◆ Образец</span><span>⚑ База</span><span>▲ Скалы</span></div></div><div class="note" id="codeMsg" role="status"></div></div><div class="panel"><h3>Собери программу</h3><p class="muted small">Каждая стрелка задаёт движение по карте. Нажми на добавленную команду, чтобы изменить число повторов. Попробуй уложиться в 6 блоков.</p><div class="options moveBtns">' +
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
    '</div><div id="commands"></div><div class="row between"><button class="subtle" data-act="undo">Отменить шаг</button><button class="subtle" data-act="clearCode">Очистить</button></div><div class="actions">' +
    btn('Запуск', 'run', true, 'play') +
    btn('По шагам', 'single') +
    btn('На старт', 'rewind') +
    '</div><details><summary>Подсказка по маршруту</summary>Забери кристалл автоматически, остановившись на его клетке хотя бы на один шаг. Начни с одного шага вправо и двух вверх. Над кристаллом свободна ещё одна клетка. Дальше обойди центральную скалу сверху.</details><div class="small muted" id="counter"></div><div id="finish"></div></div></div>'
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
    (pic ? '<img alt="Ровер" src="' + pic + '">' : 'Р–01') +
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
    $('#finish').innerHTML = endBtn(state.runs > 0)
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
    say('Старт внизу слева. Подбери образец и доберись до флага. Скалы непроходимы.')
  }
  function stop(text, score) {
    clearInterval(timer)
    playing = false
    stopped = true
    state.runs++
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
    '<div class="panel row between"><div><h3>Вид издалека</h3><p class="small muted">32 × 32 и без цвета</p></div><div class="row" id="thumbs"></div></div></div><div class="panel">' +
    field('Корпус', swatches(colors, 'color', a.color, 'art')) +
    field('Фон флага', swatches(inks, 'bg', a.bg, 'art')) +
    field('Рисунок', swatches(inks, 'ink', a.ink, 'art')) +
    '<div class="artTools"><div id="pixels" aria-label="Редактор флага из 49 клеток"></div><div class="examples"><span class="small muted">Основа</span>' +
    ['Орбита', 'Пик', 'Луч', 'Стереть']
      .map((x, i) => '<button class="choice" data-pattern="' + i + '">' + x + '</button>')
      .join('') +
    '</div></div><p class="small muted">Рисуй по клеткам. Повторное касание стирает штрих. Можешь начать с готовой формы и изменить её.</p><div class="actions">' +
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
    $('#finish').innerHTML = endBtn(false)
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
    a.tests++
    a.best = Math.max(a.best, tests.filter((q) => q[0]).length)
    save()
    $('#artMsg').innerHTML =
      '<div class="note">' +
      tests
        .map(([ok, t]) => '<p class="' + (ok ? 'good' : '') + '">' + (ok ? '✓ ' : '○ ') + t + '</p>')
        .join('') +
      '<p>Это требования к флагу миссии. Обсуди с напарником, что он видит в твоём знаке.</p></div>'
    $('#finish').innerHTML = endBtn(true)
  }
  actions.exportArt = () => {
    let link = document.createElement('a')
    link.download = 'Mars-flag.png'
    link.href = emblem().toDataURL()
    link.click()
  }
  redraw()
}
function reflect() {
  const i = S.i
  layout(
    '<div class="wrap">' +
      heading(
        names[i] + '  /  Бортовой журнал',
        'Как прошла проба?',
        'Вспомни, что ты чувствовал во время работы. Можно вернуться в лабораторию и попробовать ещё раз.',
      ) +
      rate('Насколько интересно было решать задачу?', 'post', i, 'Скучно', 'Очень интересно') +
      rate('Сколько усилий потребовалось?', 'effort', i, 'Почти без усилий', 'Очень много') +
      '<div class="actions">' +
      btn('Ещё попытка', 'retry') +
      btn('Получить снаряжение', 'earn', true, 'right', 'id="submit"') +
      '</div></div>',
  )
  ready()
}
actions.retry = () => go('lab')
actions.earn = () => {
  S.done[S.i] = true
  refreshPic()
  S.stage = total() === 3 ? 'final' : 'hub'
  save()
  beep(950, 0.26)
  dialog(
    'Уровень ' + (1 + total()) + ' · ' + calls[S.avatar.name],
    viewer(loot[S.i]) +
      '<p style="margin-top:16px">Новое снаряжение — ' +
      loot[S.i].toLowerCase() +
      '. Пройдено ' +
      total() +
      ' из 3 проб.</p><div class="actions">' +
      next(total() === 3 ? 'К финальным вопросам' : 'На развилку', 'hub') +
      '</div>',
  )
  dialog3d = true
  Studio.show($('.viewer'), pilotObj(), true)
}
