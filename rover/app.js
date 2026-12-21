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
const names = ['Инженерия', 'Программирование', 'Дизайн'],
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
  'Подбери размер колёс, высоту подвески и привод. Испытай ходовую часть на камнях и уложись в запас энергии.',
  'Составь программу из команд и повторов. Доставь образец породы на базу в обход скал.',
  'Нарисуй эмблему экспедиции. Проверь, как она смотрится издалека, и подбери цвета корпуса и флага.',
]
const key = 'rgsu.rover.2026.v1',
  G = 3.71,
  fmt = (n) => n.toFixed(2).replace('.', ','),
  reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
function fresh() {
  return {
    stage: 'new',
    avatar: { name: 0, skin: 1, hair: 0, tint: 0, color: 0, suit: 0, helmet: 1 },
    pic: '',
    pre: [0, 0, 0],
    post: [0, 0, 0],
    effort: [0, 0, 0],
    kit: -1,
    notes: true,
    done: [false, false, false],
    trips: [null, null, null],
    order: [],
    i: 0,
    eng: { w: 0, h: 0, d: 0, tests: [] },
    code: { cmd: [], runs: 0, best: 0 },
    art: { color: 0, bg: 0, ink: 1, pixels: [], tests: 0, best: 0 },
    quiz: [-1, -1, -1],
    future: [0, 0, 0],
    style: -1,
    wish: -1,
  }
}
let S = fresh(),
  memory = false
try {
  const old = JSON.parse(localStorage.getItem(key))
  if (old && old.avatar) S = old
  localStorage.setItem(key, JSON.stringify(S))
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
const total = () => S.done.filter(Boolean).length
function save() {
  if (!memory)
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
    '<header class="top"><button class="brand" aria-label="Технопарк РГСУ · Главная" data-act="home"><img src="mark.svg" alt="">Технопарк РГСУ</button>' +
    (home
      ? '<nav class="nav"><button data-act="about">О миссии</button><button data-act="controls">Управление</button></nav>'
      : '') +
    '<div class="row">' +
    (!home && S.pic
      ? '<button class="pilot" data-act="profile"><span class="face">' +
        (S.pic === 'flat' ? portrait(S.avatar) : '<img alt="" src="' + S.pic + '">') +
        '</span><span>' +
        calls[S.avatar.name] +
        '<span class="level">УР. ' +
        (1 + total()) +
        ' · ' +
        total() +
        '/3</span></span></button>'
      : '') +
    (home ? btn(ic('hat') + 'Ведущему', 'guide') : ib('help', 'controls', 'Справка')) +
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
function viewer(txt = 'Марсоход Р–01') {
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
function home() {
  root.innerHTML =
    '<div class="landing"><div class="landscape"></div>' +
    header(true) +
    '<main class="hero"><div class="copy"><div class="kicker">Профориентационный курс</div><h1>Миссия <span>Марс</span></h1><p>Управляй марсоходом, попробуй себя в трёх профессиях и узнай, какое направление тебе ближе.</p><div class="actions">' +
    next(
      S.stage === 'new' ? 'Начать миссию' : S.stage === 'result' ? 'Мой результат' : 'Продолжить',
      'start',
    ) +
    '<span class="row duration">' +
    ic('clock') +
    '30–40 минут</span></div></div><button class="pin" data-act="model">' +
    ic('cube') +
    ' Р–01 · 3D</button></main><section class="routes" aria-label="Три практические пробы">' +
    names
      .map(
        (t, i) =>
          '<button class="route" data-act="intro' +
          i +
          '"><span class="glyph">' +
          ic(glyph[i]) +
          '</span><span><span class="micro">' +
          (S.done[i] ? 'Завершено' : 'Проба 0' + (i + 1)) +
          '</span><b>' +
          t +
          '</b></span>' +
          ic('up') +
          '</button>',
      )
      .join('') +
    '</section></div>'
}
function brief() {
  layout(
    heading(
      'Брифинг  /  01',
      'Добро пожаловать на Марс',
      'Четвёртая планета от Солнца. Здесь холодно, а в разреженной атмосфере почти нет кислорода. За пределами базы понадобится скафандр.',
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
      '</div><div class="panel"><span class="eyebrow">Памятка экипажа</span><h2 style="margin:10px 0 15px">Один сол на Марсе</h2><p>Марсианские сутки называют солом. Они длятся около 24 часов 39 минут. У планеты два спутника — Фобос и Деймос.</p><p>Рыжий цвет пыли придают оксиды железа. Ветер поднимает пыль. Придумай для экспедиции эмблему, которую можно различить даже в пыльной дымке.</p><div class="note">При той же скорости отрыва прыжок на Марсе примерно в 2,64 раза выше и дольше. На учебном ровере Р–01 есть вымышленный прыжковый модуль.</div><details><summary>Физика и данные NASA</summary>Высота h = v²/(2g), время T = 2v/g. Считаем, что поверхность ровная, сопротивлением воздуха пренебрегаем. В полёте сохраняется горизонтальная скорость. Сцепление с грунтом, энергия, подвеска и полоса препятствий упрощены для занятия.<p><a href="https://science.nasa.gov/mars/facts/" target="_blank" rel="noopener">Факты о Марсе</a> · <a href="https://solarsystem.nasa.gov/planet-compare/" target="_blank" rel="noopener">Гравитация планет</a></p></details><div class="actions">' +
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
  return Studio.pilot(S.avatar, S.done)
}
function refreshPic() {
  S.pic = Studio.capture(pilotObj(), 'face') || 'flat'
}
function avatar() {
  const a = S.avatar
  layout(
    heading(
      'Экипаж  /  Уровень ' + (1 + total()),
      'Твой космонавт',
      'Выбери позывной и собери скафандр. Внешность можно изменить через меню аватара. Она не влияет на рекомендации.',
    ) +
      '<div class="split"><div class="sticky">' +
      viewer(calls[a.name]) +
      '<div class="note">' +
      loot.map((x, i) => (S.done[i] ? '✓ ' : '○ ') + x).join(' &nbsp; · &nbsp; ') +
      '</div></div><div class="panel">' +
      field(
        'Позывной',
        '<select id="calls" aria-label="Позывной">' +
          calls
            .map((v, i) => '<option ' + (a.name === i ? 'selected' : '') + '>' + v + '</option>')
            .join('') +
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
  $('#calls').onchange = (e) => {
    a.name = e.target.selectedIndex
    let n = $('.viewbar span')
    if (n) n.textContent = calls[a.name] + ' · 360°'
    save()
  }
  Studio.show($('.viewer'), pilotObj(), true)
}
function rate(q, prop, i, lo = 'Не хочется', hi = 'Очень хочется') {
  return (
    '<div class="block"><b>' +
    q +
    '</b><div class="rate" role="group" aria-label="' +
    q +
    '">' +
    [1, 2, 3, 4, 5]
      .map(
        (n) =>
          '<button class="choice" data-rate="' +
          prop +
          ':' +
          i +
          ':' +
          n +
          '" aria-pressed="' +
          (S[prop][i] === n) +
          '">' +
          n +
          '</button>',
      )
      .join('') +
    '</div><div class="row between tiny muted"><span>' +
    lo +
    '</span><span>' +
    hi +
    '</span></div></div>'
  )
}
function ready() {
  if (page === 'pre') $('#submit').disabled = !(S.pre.every(Boolean) && S.kit >= 0)
  if (page === 'reflect') $('#submit').disabled = !(S.post[S.i] && S.effort[S.i])
  if (page === 'final')
    $('#submit').disabled = !(
      S.quiz.every((n) => n >= 0) &&
      S.future.every(Boolean) &&
      S.style >= 0 &&
      S.wish >= 0
    )
}
function pre() {
  layout(
    '<div class="wrap">' +
      heading(
        'Перед выездом',
        'С чего хочется начать?',
        'Оцени интерес к каждой задаче от 1 до 5. Знать правильный ответ или уметь делать это заранее не нужно.',
      ) +
      ['Разобраться, как устроена подвеска', 'Составить алгоритм движения', 'Придумать знак экспедиции']
        .map((q, i) => rate(q, 'pre', i))
        .join('') +
      '<div class="panel"><h3>Что первым положишь в рюкзак?</h3><p class="muted small">Остальное найдёшь в лабораториях.</p><div class="options">' +
      kits
        .map(
          (x, i) =>
            '<button class="tool" data-select="kit:' +
            i +
            '" aria-pressed="' +
            (S.kit === i) +
            '">' +
            ic(glyph[i]) +
            x +
            '</button>',
        )
        .join('') +
      '</div></div><div class="note"><label class="check"><input type="checkbox" id="journal" ' +
      (S.notes ? 'checked' : '') +
      '>Вести журнал поездок на этом устройстве</label><p class="small">В журнале останутся маршрут, скорость, торможения и прыжки. В финале ты сможешь пересмотреть поездки. Можно отключить и пройти все пробы. Ответы и прогресс остаются в этом браузере. Удалить их можно в меню аватара.</p></div><div class="actions">' +
      btn('На развилку', 'hub', true, 'right', 'id="submit"') +
      '</div></div>',
  )
  $('#journal').onchange = (e) => {
    S.notes = e.target.checked
    save()
  }
  ready()
}
function profile() {
  dialog(
    calls[S.avatar.name] + ' · Уровень ' + (1 + total()),
    '<p>' +
      total() +
      ' из 3 лабораторий пройдено. Итоги миссии откроются после финального опроса.</p><h3>Снаряжение</h3><ul>' +
      [
        ...(S.kit >= 0 ? ['В рюкзаке — ' + kits[S.kit]] : []),
        ...loot.map((v, i) => v + ' · ' + (S.done[i] ? 'получено' : names[i])),
      ]
        .map((v) => '<li>' + v + '</li>')
        .join('') +
      '</ul><div class="actions">' +
      (page !== 'avatar' ? btn('Изменить образ', 'edit') : '') +
      btn('С начала', 'reset') +
      '</div>' +
      (S.notes
        ? '<p class="small" style="margin-top:18px"><button class="subtle" data-act="stopLog">Отключить и стереть журнал поездок</button></p>'
        : '<p>Журнал выключен</p>'),
  )
}
function guide() {
  dialog(
    'Для ведущего',
    '<p>Занятие для 7–11 классов на 45 минут. Каждому участнику нужен телефон или компьютер с современным браузером. Можно демонстрировать ход миссии на проекторе.</p><h3>План занятия</h3><ol><li><b>0–7 мин.</b> Сравните прыжки на Земле и Марсе. Каждый создаёт пилота и оценивает интерес к трём видам работы.</li><li><b>7–34 мин.</b> Три поездки и три пробы по 9 минут. Порядок свободный. Перед испытанием спросите, что изменится, если поменять только один параметр. Подсказки находятся в самой пробе.</li><li><b>34–40 мин.</b> Участники отвечают на вопросы, читают личный результат и сохраняют его при желании.</li><li><b>40–45 мин.</b> Обсудите, что удивило и какой проект хочется попробовать дальше. Делиться личным профилем необязательно.</li></ol><h3>В классе и онлайн</h3><p>Для онлайн-занятия отправьте ссылку. Для работы без сети заранее скачайте автономную версию, передайте файл участникам и откройте его в браузере. На общем устройстве перед новым участником сбросьте миссию через аватар.</p><p class="small">Скорость в симуляторе не служит оценкой дисциплины или способностей. Журнал можно отключить. Все данные локальные, общей ведомости нет.</p><div class="actions">' +
      offlineLink() +
      btn('Печать', 'print') +
      '</div>',
  )
}
function offlineLink() {
  return location.protocol === 'file:'
    ? '<span class="good">Автономный режим</span>'
    : '<a class="btn" download href="Mars-RGSU.html">Курс без интернета ' + ic('down') + '</a>'
}
function about() {
  dialog(
    'О миссии',
    '<p>Ты управляешь исследовательским ровером на Марсе. Сначала создай аватара, затем на развилке выбирай лаборатории в любом порядке. В каждой тебя ждут практическая задача и два вопроса о впечатлениях.</p><p>После трёх проб ты получишь карту интересов, разбор своих решений и идеи для следующего проекта в Технопарке РГСУ. Можно пройти курс самостоятельно, в классе или на онлайн-занятии.</p><p>Курс помогает обсудить предпочтения. Это учебный симулятор без психологической диагностики. Имя, электронная почта и регистрация не нужны.</p><div class="actions">' +
      offlineLink() +
      btn('Для ведущего', 'guide') +
      (S.stage !== 'new' ? btn('Сбросить', 'reset') : '') +
      '</div>',
  )
}
function controls() {
  dialog(
    'Как управлять',
    '<h3>В лаборатории</h3><p>Поводи пальцем или мышью по 3D-модели. Можно поворачивать её кнопками со стрелками. Масштаб страницы регулируется в браузере.</p><h3>За рулём</h3><p>На развилке нажми на знак нужной станции или выбери её стрелками. Для старта нажми «В путь». Кнопки на экране и клавиши выполняют одинаковые действия.</p><ul><li>↑ или W — включить тягу. Отпусти, чтобы ехать накатом.</li><li>↓ или S — тормозить. ← и → или A и D — смещаться в сторону.</li><li>Пробел — прыжок. Объезжай порог сбоку или пересекай его на скорости до 8 км/ч.</li><li>P — пауза. Автопилот довезёт до станции без оценивания поездки.</li></ul><p class="note">Слушай сигналы или следи за подсказками. Звук по умолчанию выключен.</p><div class="actions">' +
      btn('О миссии', 'about') +
      btn('Понятно', 'close', true) +
      '</div>',
  )
}
function go(dest) {
  closeModal()
  cleanup()
  cleanup = () => {}
  Studio.clear()
  page = dest
  if (dest !== 'home' && !editing) {
    S.stage = dest
    save()
  }
  const render = { home, brief, avatar, pre, hub, drive, lab, reflect, final: finalQuiz, result }
  render[dest]()
  window.scrollTo(0, 0)
}
const actions = {
  home() {
    if (editing) {
      refreshPic()
      save()
    }
    editing = ''
    go('home')
  },
  start: () => go(S.stage === 'new' ? 'brief' : S.stage),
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
    dialog('Исследовательский ровер Р–01', viewer())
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
    if (total() === 3) go('final')
    else go('hub')
  },
  stopLog() {
    S.notes = false
    S.trips = [null, null, null]
    save()
    if (page === 'pre') $('#journal').checked = false
    if (page === 'result' || page === 'drive') go(page)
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
      localStorage.removeItem(key)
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
  if (a !== 'sound' && !d.hold) beep()
  if (a?.startsWith('intro')) {
    let i = +a[5]
    dialog(
      names[i],
      '<p>' +
        assignments[i] +
        '</p><div class="note">За завершение пробы — «' +
        loot[i] +
        '» и новый уровень аватара.</div><div class="actions">' +
        next(S.stage === 'new' ? 'Начать миссию' : 'Продолжить', 'start') +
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
  if (d.rate || d.select) {
    let [k, v, n] = (d.rate || d.select).split(':')
    if (d.rate) S[k][v] = +n
    else S[k] = +v
    press(b)
    ready()
    save()
  }
})
window.addEventListener('pagehide', save)
document.addEventListener('DOMContentLoaded', home)
