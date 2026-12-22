'use strict'
const $ = (s) => document.querySelector(s),
  $$ = (s) => Array.from(document.querySelectorAll(s)),
  root = $('#root'),
  modal = $('#modal')
const icons = {
  right: 'M4 12h16m-7-7 7 7-7 7',
  up: 'M5 19 19 5M5 5h14v14',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 6v6l4 2',
  close: 'M6 6l12 12M6 18 18 6',
  cube: 'm12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
  code: 'm7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  pen: 'm12 4 8 8-4 7-13 2 2-13zM3 21l7-7m4-12 8 8M13 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  hat: 'm2 9 10-5 10 5-10 5zM6 11v5q6 5 12 0v-5m4-2v7',
  muted: 'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m-5 0 5-5',
  sound: 'M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6m3-9q6 6 0 12',
  back: 'M20 12H4m7-7-7 7 7 7',
  check: 'm4 12 5 5 11-11',
  down: 'M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4',
  help: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3h.1',
  restart: 'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  pause: 'M8 5v14m8-14v14',
  play: 'M6 4v16l13-8z',
}
const ic = (n) => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + icons[n] + '"/></svg>'
const btn = (txt, act, main = false, icon = '', extra = '') =>
  '<button class="btn ' +
  (main ? 'main' : '') +
  '" data-act="' +
  act +
  '" ' +
  extra +
  '>' +
  txt +
  (icon ? ic(icon) : '') +
  '</button>'
const next = (txt, act, enabled = true) => btn(txt, act, true, 'right', enabled ? '' : 'disabled')
const ib = (i, a, l) =>
  '<button class="icon" title="' + l + '" aria-label="' + l + '" data-act="' + a + '">' + ic(i) + '</button>'
const pick = (arr, prop, val, attr = 'pick') =>
  '<div class="options">' +
  arr
    .map(
      (txt, i) =>
        '<button class="choice" data-' +
        attr +
        '="' +
        prop +
        ':' +
        i +
        '" aria-pressed="' +
        (val === i) +
        '">' +
        txt +
        '</button>',
    )
    .join('') +
  '</div>'
const swatches = (arr, prop, val, attr = 'pick') =>
  '<div class="options">' +
  arr
    .map(
      (c, i) =>
        '<button style="--color:' +
        c +
        '" class="swatch" data-' +
        attr +
        '="' +
        prop +
        ':' +
        i +
        '" aria-label="' +
        (cNames[c] || c) +
        '" title="' +
        (cNames[c] || c) +
        '" aria-pressed="' +
        (i === val) +
        '"></button>',
    )
    .join('') +
  '</div>'
const field = (l, html) => '<div class="field"><span>' + l + '</span>' + html + '</div>'
const cNames = Object.fromEntries(
  [...colors, ...skins, ...hairs, '#151622', '#fffff8'].map((v, i) => [
    v,
    [
      'Оранжевый',
      'Синий',
      'Мятный',
      'Фиолетовый',
      'Малиновый',
      'Жёлтый',
      'Светлый',
      'Персиковый',
      'Бронзовый',
      'Тёмный',
      'Каштановый',
      'Чёрный',
      'Рыжий',
      'Светлый',
      'Пурпурный',
      'Графит',
      'Белый',
    ][i],
  ]),
)
const names = ['Инженерия', 'Математика', 'Дизайн'],
  roles = ['инженера', 'программиста', 'дизайнера'],
  glyph = ['cube', 'code', 'pen'],
  kits = ['Мультитул', 'Бортовой компьютер', 'Стилус'],
  loot = ['Наручный сканер', 'Радиомаяк на шлем', 'Золотые шевроны'],
  calls = [
    'Орион',
    'Вега',
    'Астра',
    'Кварц',
    'Спектр',
    'Луч',
    'Комета',
    'Зенит',
    'Искра',
    'Фотон',
    'Сириус',
    'Альтаир',
  ]

const assignments = [
  'Переведи ровер через препятствие и поверни батарею к солнцу.',
  'Открой тетрадь и найди правило в сигналах станции.',
  'Нарисуй логотип и расставь мебель в жилом модуле.',
]
const key = 'rgsu.polus7.v1',
  G = 3.71,
  fmt = (n) => n.toFixed(2).replace('.', ','),
  reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const originalProgram = () => [
  [1, 1],
  [0, 2],
  [1, 2],
  [0, 1],
  [1, 1],
]
const legacyOrders = ['ИПД', 'ИДП', 'ПИД', 'ПДИ', 'ДИП', 'ДПИ']
const normalizeOrder = (v) => (legacyOrders.includes(v) ? v.replace('И', '') : v)
const orders = ['ПД', 'ДП'],
  arr = (val = -1) => [val, val, val]
let guest = new URLSearchParams(location.search).get('guest') === '1'
const requested = normalizeOrder(new URLSearchParams(location.search).get('order'))
function fresh() {
  return {
    stage: 'new',
    six: {
      task: 2,
      complete: Array(6).fill(false),
      ratings: Array(6).fill(-1),
      math: [0, 0],
      room: [],
      lift: 0,
      sun: 0,
    },
    avatar: { name: 1, skin: 1, hair: 2, tint: 0, color: 0, suit: 0, helmet: 1 },
    pic: '',
    done: arr(false),
    skipped: arr(false),
    i: 0,
    order: [],
    sequence: orders.includes(requested) ? requested : '',
    notes: false,
    trips: arr(null),
    auto: false,
    kit: -1,
    exp: arr(),
    pre: arr(),
    before: arr(),
    after: arr(),
    future: arr(),
    post: arr(),
    activity: [[], [], []],
    support: arr(),
    useful: arr(''),
    insight: arr(''),
    predict: arr(),
    hint: arr(0),
    explain: arr(''),
    testAnswer: arr(),
    quiz: arr(),
    started: 0,
    finish: 0,
    eng: { w: 0, h: 0, d: 0, tests: [] },
    code: { cmd: originalProgram(), runs: 0, best: 0, history: [] },
    art: { color: 0, bg: 1, ink: 0, pixels: [], tests: 0, best: 0, history: [], pattern: false },
    topics: [],
    priority: -1,
    reason: '',
    own: '',
    revised: [],
    change: '',
    step: '',
    aid: -1,
    episode: '',
    plan: '',
    format: '',
    session: '',
    quick: false,
    quickStep: 0,
    ready3: arr(false),
    follow: null,
  }
}
let S = fresh(),
  memory = false
try {
  const old = guest ? null : JSON.parse(localStorage.getItem(key))
  if (old && old.avatar && old.skipped) {
    if (old.six) S = old
    else {
      // Keep the pre-workshop record available for export, never resume the old driving course.
      localStorage.setItem(key + '.archive', JSON.stringify(old))
      S.avatar = old.avatar
    }
  }
  if (S.six) normalizeRoute(S)
  if (!Array.isArray(S.ready3)) S.ready3 = arr(false)
  if (['new', 'launch'].includes(S.stage) && orders.includes(requested)) S.sequence = requested
} catch {
  memory = true
}
let page = 'home',
  editing = '',
  sound = false,
  audio,
  toastID,
  cleanup = () => {},
  dialog3d = false
// Reserve indexes 0 and 1 for reading previous saves. They are not playable.
function normalizeRoute(s) {
  s.sequence = normalizeOrder(s.sequence)
  s.roam = false
  s.goSite = -1
  if (s.six.task < 2 || s.stage === 'drive') {
    s.six.task = 2
    if (['lab', 'drive'].includes(s.stage)) s.stage = 'hub'
  }
  if (s.six.pick < 2) s.six.pick = -1
  s.done[0] = s.skipped[0] = false
  s.pre[0] = -1
  s.order = s.order.filter((v) => v > 0)
  s.six.complete[0] = s.six.complete[1] = false
  s.six.ratings[0] = s.six.ratings[1] = -1
  return s
}
const total = () => S.done.slice(S.six ? 1 : 0).filter(Boolean).length
const required = () => (S.six ? 2 : 3)
function save() {
  if (!memory && !guest)
    try {
      localStorage.setItem(key, JSON.stringify(S))
    } catch {
      memory = true
      toast('Данные останутся только до закрытия страницы.')
    }
}
function toast(txt) {
  clearTimeout(toastID)
  $('#toast').textContent = txt
  $('#toast').classList.add('on')
  toastID = setTimeout(() => $('#toast').classList.remove('on'), 3200)
}
function beep(f = 510, d = 0.058) {
  if (!sound) return
  try {
    audio ??= new AudioContext()
    audio.resume()
    let o = audio.createOscillator(),
      g = audio.createGain()
    o.frequency.value = f
    o.connect(g)
    g.connect(audio.destination)
    g.gain.value = 0.04
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + d)
    o.start()
    o.stop(audio.currentTime + d)
  } catch {
    sound = false
  }
}
function header(home = false) {
  return (
    '<header class="top"><button class="brand" aria-label="Технопарк РГСУ · Главная" data-act="home"><img src="mark.svg" alt=""><span>Технопарк РГСУ</span></button>' +
    (home
      ? '<nav class="nav"><button data-act="about">Об экспедиции</button><button data-act="controls">Управление</button><button data-act="transfer">Мой прогресс</button></nav>'
      : '') +
    '<div class="row">' +
    (!home && S.pic
      ? '<button class="pilot" data-act="profile"><span class="face">' +
        (S.pic === 'flat' ? portrait(S.avatar) : '<img alt="" src="' + S.pic + '">') +
        '</span><span>' +
        calls[S.avatar.name] +
        '<span class="level">УР. ' +
        level() +
        ' · ' +
        total() +
        '/' +
        required() +
        '</span></span></button>'
      : '') +
    (home ? btn(ic('hat') + 'Наставнику', 'guide') : ib('help', 'controls', 'Справка')) +
    ib(sound ? 'sound' : 'muted', 'sound', sound ? 'Выключить звук' : 'Включить звук') +
    '</div></header>'
  )
}
function heading(k, t, p = '', aside = '') {
  return (
    '<div class="step"><div><span class="eyebrow">' +
    k +
    '</span><h1>' +
    t +
    '</h1>' +
    (p ? '<p class="lead">' + p + '</p>' : '') +
    '</div>' +
    aside +
    '</div>'
  )
}
function layout(html) {
  root.innerHTML =
    header() +
    phaseBar() +
    '<main class="page">' +
    html +
    (memory
      ? '<div class="note">Браузер ограничил хранилище. Пройди миссию в этой вкладке до конца.</div>'
      : '') +
    '</main>'
}
function dialog(title, html) {
  modal.innerHTML = ib('close', 'close', 'Закрыть') + '<h2 id="dialogTitle">' + title + '</h2>' + html
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
function closeModal() {
  if (dialog3d) {
    Studio.clear()
    dialog3d = false
  }
  if (modal.open) modal.close()
}
function dismiss() {
  let earned = dialog3d && page === 'reflect' && S.done[S.i]
  closeModal()
  if (earned) go(S.stage)
}
modal.oncancel = (e) => {
  e.preventDefault()
  dismiss()
}
modal.onclick = (e) => {
  if (
    e.target === modal &&
    !(
      e.clientX > modal.getBoundingClientRect().left &&
      e.clientX < modal.getBoundingClientRect().right &&
      e.clientY > modal.getBoundingClientRect().top &&
      e.clientY < modal.getBoundingClientRect().bottom
    )
  )
    dismiss()
}
function viewer(txt = 'Марсоход Р-07') {
  return (
    '<div class="screen"><div class="viewer" tabindex="0" aria-label="3D. ' +
    txt +
    '. Поворот стрелками влево и вправо"></div><div class="viewbar">' +
    ib('back', 'spinL', 'Повернуть влево') +
    '<span>' +
    txt +
    ' · 360°</span>' +
    ib('right', 'spinR', 'Повернуть вправо') +
    '</div></div>'
  )
}
function brief() {
  layout(
    heading(
      'Брифинг  /  01',
      'На краю ледяной шапки',
      'Расшифруй сигнал и обустрой станцию. Для начала сравни прыжки на двух планетах.',
    ) +
      '<div class="split"><div class="panel"><h2>Где прыжок выше?</h2><p class="muted small">Задай одинаковую начальную скорость для двух прыжков. Посмотри, как сила тяжести изменит полёт.</p><div class="jumpviz">' +
      ['Земля', 'Марс']
        .map(
          (x, i) =>
            '<div><b>' +
            x +
            '</b><small>' +
            ['9,81', '3,71'][i] +
            ' м/с²</small><output></output><div class="shaft"><i></i></div></div>',
        )
        .join('') +
      '</div><label class="row between" for="speed">Скорость вверх <b id="vv"></b></label><input type="range" id="speed" min="1" max="4" value="3" step=".25">' +
      btn('Сравнить прыжки', 'jump', false, 'play') +
      '</div><div class="panel"><span class="eyebrow">Памятка экипажа</span><h2 style="margin:10px 0 15px">Станция «Полюс-7»</h2><p>Марс — четвёртая планета от Солнца. Марсианские сутки называют солом. Они длятся около 24 часов 39 минут. У планеты два спутника — Фобос и Деймос.</p><p>Летом на севере остаётся шапка из водяного льда. Именно здесь мы разместили вымышленную станцию «Полюс-7».</p><div class="note">При той же скорости отрыва прыжок на Марсе примерно в 2,64 раза выше и дольше.</div><details><summary>Физика и данные NASA</summary><p><a href="https://science.nasa.gov/photojournal/north-polar-cap/" target="_blank" rel="noopener">Полярная шапка</a></p>Высота h = v²/(2g), время T = 2v/g. Считаем, что поверхность ровная, сопротивлением воздуха пренебрегаем. В полёте сохраняется горизонтальная скорость.<p><a href="https://science.nasa.gov/mars/facts/" target="_blank" rel="noopener">Факты о Марсе</a> · <a href="https://solarsystem.nasa.gov/planet-compare/" target="_blank" rel="noopener">Гравитация планет</a></p></details><div class="actions">' +
      next('Создать аватара', 'avatar') +
      '</div></div></div>',
  )
  $('#speed').oninput = () => jump(false)
  jump(false)
}
function jump(run = true) {
  let v = +$('#speed').value
  $('#vv').textContent = fmt(v) + ' м/с'
  $$('.shaft i').forEach((el, i) => {
    const g = [9.81, G][i],
      t = (2 * v) / g,
      h = (v * v) / (2 * g),
      max = el.parentElement.clientHeight - 24
    el.parentElement.parentElement.querySelector('output').textContent = fmt(h) + ' м · ' + fmt(t) + ' с'
    el.getAnimations().forEach((a) => a.cancel())
    const at = (k) => 'translateY(' + ((-max * h) / 2.16) * 4 * k * (1 - k) + 'px)'
    el.style.transform = at(run && !reduce ? 0 : 0.5)
    if (run && !reduce)
      el.animate(
        Array.from({ length: 81 }, (_, j) => ({ transform: at(j / 80) })),
        { duration: t * 1000, easing: 'linear' },
      )
  })
}
function pilotObj() {
  return Studio.pilot(
    S.avatar,
    S.done.map((x, i) => (S.six && i === 0 ? !!S.polar?.scans?.some(Boolean) : x && !S.skipped[i])),
  )
}
function refreshPic() {
  S.pic = Studio.capture(pilotObj(), 'face') || 'flat'
}
function avatar() {
  const a = S.avatar
  layout(
    heading(
      'Экипаж  /  Уровень ' + level(),
      'Твой космонавт',
      'Выбери позывной, причёску и скафандр. Образ можно изменить в любой момент.',
    ) +
      '<div class="split suitGrid"><div class="sticky">' +
      viewer(calls[a.name]) +
      '<div class="note">' +
      loot
        .map(
          (x, i) =>
            ((S.six && i === 0 ? S.polar?.scans?.some(Boolean) : S.done[i] && !S.skipped[i]) ? '✓ ' : '○ ') + x,
        )
        .join(' &nbsp; · &nbsp; ') +
      '</div></div><div class="panel">' +
      field(
        'Позывной',
        '<select id="calls" aria-label="Позывной">' +
          calls.map((v, i) => '<option ' + (a.name === i ? 'selected' : '') + '>' + v + '</option>').join('') +
          '</select>',
      ) +
      field('Тон кожи', swatches(skins, 'skin', a.skin)) +
      field('Причёска', pick(['Кудри', 'Ёжик', 'Чёлка', 'Без волос'], 'hair', a.hair)) +
      field('Цвет волос', swatches(hairs, 'tint', a.tint)) +
      field('Скафандр', pick(['Полюс', 'Графит', 'Спектр'], 'suit', a.suit)) +
      field('Цвет экипировки', swatches(colors, 'color', a.color)) +
      field('Шлем', pick(['Базовый', 'Фонари', 'Козырёк'], 'helmet', a.helmet)) +
      '<div class="actions">' +
      btn('Случайный образ', 'random') +
      next(editing ? 'Сохранить' : 'Готово', 'suit') +
      '</div></div></div>',
  )
  $('#calls').closest('.panel').classList.add('suitEdit')
  $('#calls').onchange = (e) => {
    a.name = e.target.selectedIndex
    let n = $('.viewbar span')
    if (n) n.textContent = calls[a.name] + ' · 360°'
    save()
  }
  Studio.show($('.viewer'), pilotObj(), true)
}
function profile() {
  dialog(
    calls[S.avatar.name] + ' · Уровень ' + level(),
    '<p>' +
      total() +
      ' из ' +
      required() +
      ' лабораторий пройдено. Итоги миссии откроются после финального опроса.</p><h3>Снаряжение</h3><ul>' +
      [
        ...(S.kit >= 0 ? ['В рюкзаке — ' + kits[S.kit]] : []),
        ...loot.flatMap((v, i) =>
          S.six && i === 0 ? [] : v + ' · ' + (S.skipped[i] ? 'без работы' : S.done[i] ? 'получено' : names[i]),
        ),
      ]
        .map((v) => '<li>' + v + '</li>')
        .join('') +
      '</ul><div class="actions">' +
      (page !== 'avatar' ? btn('Изменить образ', 'edit') : '') +
      btn('Прогресс', 'transfer') +
      btn('С начала', 'reset') +
      '</div>' +
      (S.six ? '' : S.notes
        ? '<p class="small" style="margin-top:18px"><button class="subtle" data-act="stopLog">Отключить и стереть журнал поездок</button></p>'
        : '<p>Журнал выключен</p>'),
  )
}
function go(dest) {
  names[1] = S.six ? 'Математика' : 'Программирование'
  if (S.six && ['predict', 'reflect'].includes(dest)) dest = 'lab'
  if (S.six && (dest === 'drive' || (dest === 'lab' && S.i === 0))) dest = 'hub'
  if (S.six && dest === 'hub') S.roam = false
  if (dest === 'world' && S.six && S.stage === 'new' && !S.sequence) {
    S.started = Date.now()
    S.session = Math.random().toString(36).slice(2, 8).toUpperCase()
    S.stage = 'hub'
    S.quick = true
    S.format = 'self'
  }
  if (dest !== page) {
    clearTimeout(toastID)
    $('#toast').classList.remove('on')
  }
  if (dest === 'predict' && S.quick && !S.sequence && HangarUI.handles('lab')) dest = 'lab'
  if (dest === 'hub' && S.roam && !S.sequence && total() < required()) {
    S.stage = 'hub'
    if (S.goSite >= 0 && S.goSite < 3 && !S.done[S.goSite]) {
      S.i = S.goSite
      S.goSite = -1
      dest = 'predict'
    } else dest = 'world'
    save()
  }
  closeModal()
  if (!S.six && HangarUI.active() && HangarUI.handles(dest)) {
    page = dest
    S.stage = dest
    save()
    return HangarUI.change(dest)
  }
  cleanup()
  cleanup = () => {}
  Studio.clear()
  page = dest
  if (!['home', 'world', 'refit', 'outpost', 'club', 'mobot', 'gallery', 'arcade'].includes(dest) && !editing) {
    S.stage = dest
    save()
  }
  const render = {
    world: Polar.field,
    club: Club.screen,
    mobot: Mobot.screen,
    gallery: Gallery.screen,
    arcade: Arcade.screen,
    refit: Outpost.session,
    outpost: Outpost.screen,
    home,
    brief,
    avatar,
    pre,
    launch,
    hub,
    drive,
    predict,
    lab,
    reflect,
    choice,
    final: finalQuiz,
    plan,
    result,
    earth,
  }
  document.body.dataset.scene = dest
  if (S.six && Workshop.handles(dest)) return Workshop.start(dest)
  if (HangarUI.handles(dest)) return HangarUI.start(dest)
  render[dest]()
  const focus = $('main h1,main h2')
  if (focus) {
    focus.tabIndex = -1
    focus.focus({ preventScroll: true })
  }
  window.scrollTo(0, 0)
}
const actions = {
  openGames: () => Polar.trip(8),
  home() {
    if (editing) {
      refreshPic()
      save()
    }
    editing = ''
    go('home')
  },
  start: () => {
    if (
      !S.six &&
      S.finish &&
      diffDay() >= 11 &&
      (!S.follow?.complete || S.follow.day < 11) &&
      S.stage === 'result'
    )
      return go('earth')
    go(S.stage === 'new' ? 'launch' : S.stage)
  },
  about,
  profile,
  guide,
  controls,
  close: dismiss,
  print: () => print(),
  jump: () => jump(),
  avatar: () => go('avatar'),
  spinL: () => Studio.spin(-1),
  spinR: () => Studio.spin(1),
  sound() {
    sound = !sound
    let b = $('[data-act="sound"]')
    b.innerHTML = ic(sound ? 'sound' : 'muted')
    b.title = sound ? 'Выключить звук' : 'Включить звук'
    b.setAttribute('aria-label', b.title)
    beep(640, 0.22)
  },
  model() {
    dialog('Исследовательский ровер Р-07', viewer())
    dialog3d = true
    Studio.show($('.viewer'), Rover.robot({ color: colors[0] }))
  },
  edit() {
    editing = page
    go('avatar')
  },
  random() {
    Object.keys(S.avatar).forEach(
      (k, i) => (S.avatar[k] = Math.floor(Math.random() * [12, 4, 4, 5, 6, 3, 3][i])),
    )
    save()
    let y = scrollY
    go('avatar')
    scrollTo(0, y)
  },
  suit() {
    refreshPic()
    const d = editing || 'pre'
    editing = ''
    go(d)
  },
  hub() {
    if (total() === required()) go('choice')
    else go('hub')
  },
  stopLog() {
    S.notes = false
    S.episode = ''
    S.trips = [null, null, null]
    save()
    if (page === 'pre' && $('#journal')) $('#journal').checked = false
    if (page === 'result' || page === 'drive' || page === 'plan') go(page)
    else profile()
  },
  reset: () =>
    dialog(
      'Начать заново?',
      '<p>Текущий аватар, ответы, журнал и результаты будут удалены с этого устройства.</p><div class="actions">' +
        btn('Отмена', 'close') +
        btn('Удалить и начать', 'erase', true) +
        '</div>',
    ),
  erase() {
    editing = ''
    cleanup()
    cleanup = () => {}
    S = fresh()
    try {
      if (!guest) { localStorage.removeItem(key); localStorage.removeItem(key + '.archive') }
    } catch {}
    go('home')
  },
}
function press(el) {
  ;[...el.parentNode.children].forEach((b) => b.setAttribute('aria-pressed', String(el === b)))
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b || b.disabled) return
  const d = b.dataset,
    a = d.act
  if (a !== 'sound' && !d.hold && page !== 'world') beep()
  if (d.item) {
    onSelect(b)
    return
  }
  if (a?.startsWith('intro')) {
    let i = +a[5]
    if (S.six && !S.sequence && ['hub','lab','choice','result'].includes(S.stage))
      return Workshop.open(i * 2 + (S.six.complete[i * 2] && !S.six.complete[i * 2 + 1] ? 1 : 0))
    if (!S.sequence && !S.done[i] && (S.stage === 'new' || (S.quick && ['hub', 'lab'].includes(S.stage))))
      return startQuick(i)
    if (S.six && S.done[i] && !S.sequence) return Workshop.open(i * 2)
    if (S.done[i] && S.finish) return go('result')
    if (S.done[i])
      return dialog(
        names[i],
        '<p>' + esc(fact(i)) + '</p>' + row(btn('Закрыть', 'close'), btn('Продолжить', 'start', true)),
      )
    dialog(
      names[i],
      '<p>' +
        assignments[i] +
        '</p><div class="note">За завершение пробы — «' +
        loot[i] +
        '» и новый уровень аватара.</div><div class="actions">' +
        next(S.stage === 'new' ? 'Начать экспедицию' : 'Продолжить', 'start') +
        '</div>',
    )
    return
  }
  if (a && actions[a]) {
    actions[a]()
    return
  }
  if (d.pick) {
    const [k, n] = d.pick.split(':')
    S.avatar[k] = +n
    press(b)
    Studio.show($('.viewer'), pilotObj(), true, true)
    save()
  }
})
window.addEventListener('pagehide', () => {
  if (S.stage !== 'new') save()
})
document.addEventListener('DOMContentLoaded', home)

const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const level = () =>
  1 + (S.six && S.polar?.scans?.some(Boolean) ? 1 : 0) + S.done.filter((d, i) => d && !S.skipped[i]).length
const row = (...args) => '<div class="actions">' + args.join('') + '</div>'
const anchor = (txt, path) => `<a class="btn" href="${path}" download>${txt}${ic('down')}</a>`
const offline = () =>
  location.protocol === 'file:'
    ? '<span class="good">Автономная версия</span>'
    : anchor('Курс без интернета', 'Polus-7.html')
function phaseBar() {
  const steps = S.six ? ['Подготовка', 'Четыре пробы', 'Выбор', 'Итоги'] : ['Подготовка', 'Три пробы', 'Выбор', 'Разбор', 'Продолжение']
  let idx = ['hub', 'drive', 'predict', 'lab', 'reflect'].includes(page)
    ? 1
    : page === 'choice'
      ? 2
      : ['final', 'plan', 'result'].includes(page)
        ? 3
        : page === 'earth'
          ? 4
          : 0
  return `<div class="phases" aria-label="Этапы экспедиции">${steps.map((v, j) => `<span class="${j < idx ? 'past' : j === idx ? 'now' : ''}"><i></i><b>${j + 1} / ${v}</b></span>`).join('')}</div>`
}
function home() {
  names[1] = S.six ? 'Математика' : 'Программирование'
  const freshStart = S.stage === 'new'
  const activeCourse = !freshStart && !['hub'].includes(S.stage)
  const tasks = S.six?.complete.slice(2).filter(Boolean).length || 0
  const call = S.stage === 'result' ? 'Мой результат' : 'Продолжить'
  const separate = guest
    ? '<button data-act="exitGuest">Выйти из гостевой игры</button>'
    : '<button data-act="guestRun">Без сохранения</button>'
  document.body.dataset.scene = 'home'
  root.innerHTML = `<div class="landing"><div class="pole"></div>${header(true)}
 <main class="front">
 <div class="splash">
 <div class="coords"><i></i> МАРС <span>/</span> СЕВЕРНАЯ БАЗА</div>
 <h1 aria-label="Полюс-7"><svg aria-hidden="true" viewBox="0 0 6121 750" style="height:auto;width:100%;overflow:visible;stroke:none"><g transform="translate(0 750) scale(1 -1)"><path transform="translate(0 0)" fill="#fff" d="M870 750V0H652V656L750 558H187L285 656V0H68V750Z"/><path transform="translate(915 0)" fill="#fff" d="M484 -17Q349 -17 248.5 32.0Q148 81 92.0 169.5Q36 258 36 375Q36 492 92.0 580.5Q148 669 248.5 718.0Q349 767 484 767Q618 767 718.5 718.0Q819 669 875.0 580.5Q931 492 931 375Q931 258 875.0 169.5Q819 81 718.5 32.0Q618 -17 484 -17ZM484 177Q554 177 605.0 201.0Q656 225 684.0 269.5Q712 314 712 375Q712 436 684.0 480.5Q656 525 605.0 549.0Q554 573 484 573Q413 573 362.0 549.0Q311 525 283.5 480.5Q256 436 256 375Q256 314 283.5 269.5Q311 225 362.0 201.0Q413 177 484 177Z"/><path transform="translate(1860 0)" fill="#fff" d="M193 750H936V0H719V656L817 558H315L406 629Q413 565 416.0 506.5Q419 448 419 396Q419 251 392.5 160.0Q366 69 310.0 26.5Q254 -16 163 -16Q124 -16 85.0 -7.5Q46 1 14 18V198Q58 181 95 181Q159 181 187.0 238.5Q215 296 215 427Q215 491 209.5 571.0Q204 651 193 750Z"/><path transform="translate(2842 0)" fill="#fff" d="M818 -17Q685 -17 586.0 32.0Q487 81 432.0 169.5Q377 258 377 375Q377 492 432.0 580.5Q487 669 586.0 718.0Q685 767 818 767Q951 767 1051.0 718.0Q1151 669 1206.5 580.5Q1262 492 1262 375Q1262 258 1206.5 169.5Q1151 81 1051.0 32.0Q951 -17 818 -17ZM68 0V750H285V0ZM190 285V477H489V285ZM818 178Q888 178 938.0 201.5Q988 225 1015.0 269.5Q1042 314 1042 375Q1042 436 1015.0 480.5Q988 525 938.0 549.0Q888 573 818 573Q749 573 699.0 549.0Q649 525 622.0 480.5Q595 436 595 375Q595 314 622.0 269.5Q649 225 699.0 201.5Q749 178 818 178Z"/><path transform="translate(4118 0)" fill="#fff" d="M907 316Q896 217 838.5 142.0Q781 67 687.5 25.0Q594 -17 474 -17Q342 -17 244.0 32.0Q146 81 91.0 169.5Q36 258 36 375Q36 492 91.0 580.5Q146 669 244.0 718.0Q342 767 474 767Q594 767 687.5 725.0Q781 683 838.5 608.5Q896 534 907 434H688Q679 480 651.0 512.5Q623 545 578.0 562.0Q533 579 473 579Q406 579 357.0 554.5Q308 530 282.0 484.0Q256 438 256 375Q256 312 282.0 266.0Q308 220 357.0 195.5Q406 171 473 171Q533 171 578.0 187.5Q623 204 651.0 236.5Q679 269 688 316Z"/><path transform="translate(5033 0)" fill="#ff7839" d="M54 434H320V265H54Z"/><path transform="translate(5384 0)" fill="#ff7839" d="M121 0 533 639 532 579H14V750H732V577L371 0Z"/></g></svg></h1>
 <p>${guest ? 'Гостевая игра. Прогресс исчезнет после перезагрузки.' : 'Исследуй Марс на ровере или открой задания в зачётке. Для поездки в игровую следуй за Искрой.'}</p>
 <div class="startline">${activeCourse ? btn(call, 'start', true, 'play') + btn('Зачётка', 'openBays', false, 'grid') : btn('На главную базу', 'toCamp', true, 'play') + btn('Зачётка', 'openBays', false, 'grid')}</div>
 <div class="routesNow">${activeCourse ? '<button data-act="playWorld">На Марс</button>' : ''}${!S.six ? '<button data-act="guestRun">Четыре новые пробы без сохранения</button>' : ''}${Outpost.open() ? '<button data-act="outpost">Моя база</button>' : ''}${freshStart ? '<button data-act="start">Полный курс</button>' : S.quick && !S.order.length ? '<button data-act="toFull">Полный курс</button>' : ''}${separate}<button class="miniProgress" data-act="transfer">Мой прогресс</button></div>
 </div>
 </main>
 <section class="footlabs" aria-label="Быстрый вход"><div class="sectLabel">Базы экспедиции <i></i><b>Пройдено · ${tasks} / 4</b></div>
 <div class="stationlist">${[1,2,3].map(i=>`<button data-act="${i===3?'openGames':'intro'+i}"><span class="symbol">${ic(['','math','pen','gamepad'][i])}</span><span><small>${['','Тетрадь и ряды','Логотип и интерьер','Только на ровере'][i]}</small><strong>${['','Математика','Дизайн','Игровая комната'][i]}</strong></span>${ic('up')}</button>`).join('')}</div></section></div>`
}
function about() {
  dialog(
    'Экспедиция «Полюс-7»',
    `<p>Игровой курс Технопарка РГСУ для 8–9-х классов. Открой одну из четырёх проб. В зачётке выбери задание или маршрут к базе. В игровую можно попасть только на ровере. У статуи включи ретрокомпьютер. В каждом направлении две задачи. В группе порядок направлений задаёт наставник.</p>
 <h3>Что ты получишь</h3><p>Свои работы и идеи для следующего проекта. Выбор направления зависит от твоих ответов об интересах. Можно пропускать вопросы и передумать.</p>
 <h3>Что сохраняется</h3><p>На этом устройстве остаются работы, ответы и прогресс. Публикация рекордов в игротеке добровольная. Игра запоминает найденные датчики, выбор маршрута, способ обзора, замены примеров и подсказки. Траектории мыши и рукописные штрихи не сохраняются. Никакие ответы не отправляются наставнику автоматически. На общем компьютере сохрани свой файл и удали сеанс. Не указывай имён и контактов.</p>
 <p>Методика «Проба с продолжением» проходит подготовку к апробации. Курс не определяет темперамент или пригодность к профессии.</p>
 ${row(btn('Как управлять', 'controls'), btn('Мой прогресс', 'transfer'), offline())}`,
  )
}
function controls() {
  dialog(
    'Управление',
    `<p>На Марсе используй WASD или джойстик. Shift ускоряет бег. Пробел — прыжок или тормоз. E — действие. M — карта. Для обзора тяни по экрану. На телефоне удобнее повернуть экран горизонтально.</p><p>В зачётке нажми карточку задания для быстрого входа. Чтобы отправиться к базе, нажми «Маршрут». До игровой нужно доехать на ровере. У статуи нажми E или «Включить ПК». На станциях выбирай предметы, рисуй и двигай детали пальцем или мышью. Кнопка со знаком вопроса открывает подсказку.</p>` +
      row(btn('Понятно', 'close', true)),
  )
}
function guide() {
  dialog(
    'Провести занятие',
    `<p>8–9-е классы · по одному устройству на человека. Для первого знакомства откройте «Зачётку». Для входного опроса откройте «Полный курс». В классе выберите «С наставником» и один из маршрутов. В автономной версии введите порядок кнопкой.</p>
 <div class="options">${orders.map((o) => `<button class="choice" data-act="link${o}">${o}</button>`).join('')}</div>
 <p class="small" id="groupLink">П — прикладная математика, Д — дизайн. Нажмите на маршрут, чтобы скопировать ссылку.</p>
 <h3>План на 45 минут</h3><p>5 минут на знакомство, по 15 на каждую пару проб и 10 на обсуждение. Можно пропустить пробу. Дайте попробовать без подсказки, затем предложите помощь. Спросите, что хотелось изменить и к чему хочется вернуться.</p>
 <details><summary>Ориентиры наставника</summary><p>На Марсе попробуйте найти датчик по карте или с Искрой. В тетради обсудите способ вычисления, в сигналах — найденное правило. Проверьте, читается ли знак. В комнате попросите показать, куда сядет экипаж и что видно с дивана.</p></details>
 <p>Отметки об интересе добровольны. Успех в задаче, почерк, движения, темп и стоимость мебели не определяют профессию или темперамент. Для общего устройства используйте режим без сохранения. Участник может забрать свою работу файлом.</p>
 ${row(offline(), btn('Печать плана', 'print'))}`,
  )
}
const baseURL = 'https://step3dlab.github.io/Technopark_project/polus/'
orders.forEach(
  (o) =>
    (actions['link' + o] = async () => {
      const url = baseURL + '?order=' + encodeURIComponent(o)
      const el = $('#groupLink')
      el.innerHTML = `<a href="${url}">${url}</a>`
      try {
        await navigator.clipboard.writeText(url)
        el.insertAdjacentText('afterbegin', 'Скопировано · ')
      } catch {}
    }),
)
function launch() {
  layout(`<div class="wrap">${heading('Старт / Полюс-7', 'Как будем заниматься?', 'В каждом режиме доступны обе студии. Оценок за скорость нет.')}<div class="panel"><h2>Самостоятельно</h2><p class="muted">Пройди четыре пробы в удобном порядке. Можно брать подсказки и менять решения.</p>${row(next('Начать самому', 'free'))}</div><div class="panel"><h2>С наставником</h2><p class="muted">В классе или онлайн. Выбери порядок, который дал ведущий. П — прикладная математика, Д — дизайн.</p><div class="options orderSet">${orders.map((o) => `<button data-order="${o}" class="choice" aria-pressed="${S.sequence === o}">${o}</button>`).join('')}</div>${row(btn('Начать занятие', 'group', true, 'right', S.sequence ? '' : 'disabled'))}</div>
 <p class="note">${guest ? 'Ответы хранятся до перезагрузки.' : 'Ответы сохраняются только в этом браузере.'} Не пиши имя, школу и контакты. Можно пропустить любой вопрос или обсудить его вслух. В конце сохрани работу и очисти общее устройство.</p></div>`)
  $$('[data-order]').forEach(
    (b) =>
      (b.onclick = () => {
        S.sequence = b.dataset.order
        press(b)
        $('[data-act="group"]').disabled = false
        save()
      }),
  )
}
function startRoute(group) {
  S.quick = false
  S.roam = false
  S.goSite = -1
  S.format = group ? 'class' : 'self'
  if (!group) S.sequence = ''
  S.started = Date.now()
  S.session = Math.random().toString(36).slice(2, 8).toUpperCase()
  if (group) {
    refreshPic()
    go('pre')
  } else go('brief')
}
actions.skipField = () => {
  S.roam = false
  S.goSite = -1
  actions.hub()
}
actions.free = () => startRoute(false)
actions.group = () => startRoute(true)
function selectLine(key, index, labels, value, klass = '', multi = false) {
  return `<div class="options ${klass}" role="group">${labels.map((v, j) => `<button data-item="${key}:${index}:${j}" class="choice" aria-pressed="${multi ? value.includes(j) : value === j}">${v}</button>`).join('')}</div>`
}
function onSelect(b) {
  let [k, i, v] = b.dataset.item.split(':')
  i = +i
  v = +v
  if (['topics', 'revised', 'priority'].includes(k)) return setTopics(k, v)
  if (k === 'activity') {
    let list = S.activity[i]
    if (list.includes(v)) list.splice(list.indexOf(v), 1)
    else {
      if (v >= 3) list.length = 0
      else if (list.some((n) => n >= 3)) list.length = 0
      list.push(v)
    }
    for (let c of b.parentElement.children)
      c.setAttribute('aria-pressed', list.includes(+c.dataset.item.split(':')[2]))
  } else {
    if (i === -1) S[k] = v
    else S[k][i] = v
    press(b)
  }
  save()
}
function written(label, k, i = -1, holder = 'Ответ по желанию') {
  return `<label class="written">${label}<textarea rows="2" data-write="${k}:${i}" maxlength="320" placeholder="${holder}">${esc(i === -1 ? S[k] : S[k][i])}</textarea></label>`
}
document.addEventListener('input', (e) => {
  if (!e.target.dataset.write) return
  let [k, i] = e.target.dataset.write.split(':')
  if (+i === -1) S[k] = e.target.value
  else S[k][+i] = e.target.value
  save()
})
function rate(q, k, i) {
  const conf = k === 'before' || k === 'after'
  return `<div class="measure"><b>${q}</b>${selectLine(k, i, ['1', '2', '3', '4', '5', '?', '—'], S[k][i], 'scale')}<div class="between row tiny muted"><span>1 · ${conf ? 'Совсем не уверен' : 'Совсем нет'}</span><span>5 · ${conf ? 'Полностью уверен' : 'Очень'}</span></div></div>`
}
const legend = '«?» — пока не знаю, «—» — пропускаю. Можно оставить вопрос без ответа. На шкале 3 — середина.'
const confidence = 'Смогу ли я сам выполнить похожее задание?'
const goals = ['Подобрать ходовую часть ровера', 'Исправить маршрут робота', 'Нарисовать знак зарядной станции']
function pre() {
  layout(
    heading('Перед стартом', 'Твои ожидания', 'Какие задачи тебе уже знакомы? ' + legend) +
      `<div class="tri">${names
        .map(
          (
            v,
            i,
          ) => `<article class="panel"><span class="eyebrow">${ic(glyph[i])} ${v}</span><h3>${goals[i]}</h3><p class="small">Раньше делал что-то похожее?</p>
 ${selectLine('exp', i, ['Нет', 'С помощью', 'Сам', '—'], S.exp[i], 'exp')}
 ${rate('Насколько хочется попробовать?', 'pre', i)}${rate(confidence, 'before', i)}</article>`,
        )
        .join('')}</div>
 <details><summary>Рюкзак и запись поездок</summary><p>Что первым возьмёшь с собой? Это деталь образа, на результат не влияет.</p>
 ${selectLine('kit', -1, kits, S.kit)}
 <label class="check"><input type="checkbox" id="journal" ${S.notes ? 'checked' : ''}> Записывать ручные поездки на этом устройстве для повтора в финале. Сохранятся движение, скорость и нажатия игровых кнопок. Удалить можно в профиле.</label></details>
 ${row(btn('Настроить пилота', 'edit'), next(S.sequence ? 'К первой пробе' : S.roam ? 'На станцию' : 'На развилку', 'hub'), S.sequence ? '' : btn('Карта без прогулки', 'skipField'))}`,
  )
  $('#journal').onchange = (e) => {
    S.notes = e.target.checked
    save()
  }
}
