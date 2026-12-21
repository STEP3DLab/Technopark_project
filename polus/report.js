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
    ['Сколько оттенков в палитре', 'Контраст и силуэт в маленьком размере', 'Сколько времени ушло на рисунок'],
    1,
    'Попробуй посмотреть на маленькую чёрно-белую версию. Так проще заметить, где знак сливается с фоном.',
  ],
]

const topics = [...names, 'Своя тема', 'Ещё думаю', 'Сейчас не хочу', 'Пропускаю']
const pairs = {
  '01': 'Настрой просвет тележки и запрограммируй остановку перед высоким препятствием.',
  '02': 'Спроектируй пульт из картона и проверь, легко ли узнать кнопки на ощупь.',
  12: 'Нарисуй три значка батареи и напиши программу, которая меняет их в зависимости от заряда.',
}
const tasks = [
  [
    'На макете подставки поменяй длину одной опоры и проверь устойчивость.',
    'В САПР построй два крепления оси и сравни зазор при повороте.',
    'Инженер-конструктор · 3D-моделирование',
  ],
  [
    'Возьми маршрут из пробы, найди повтор и распиши его отдельными командами.',
    'Напиши в симуляторе условие остановки робота и проверь три расстояния до препятствия.',
    'Разработчик роботов · алгоритмы и датчики',
  ],
  [
    'Нарисуй три силуэта знакомого инструмента. Попроси зрителя узнать их без подписей.',
    'Создай серию знаков для лабораторий. Проверь читаемость с трёх метров и исправь самый непонятный знак.',
    'Графический дизайнер · композиция и визуальная коммуникация',
  ],
]
const topicText = (a) =>
  a.map((i) => (i === 3 && S.own ? 'Своя тема · ' + esc(S.own) : topics[i])).join(' + ') || 'Без ответа'
const rating = (n) => (n >= 0 && n <= 4 ? n + 1 + '/5' : n === 5 ? 'Пока не знаю' : '—')
const hints = ['Без подсказок программы', 'Направляющий вопрос', 'Пример шага']
const workSuccess = (i) =>
  !S.skipped[i] && [currentEng()?.score === 3, currentCode()?.score >= 2, currentArt()?.score === 3][i]
const cues = [
  [
    'Сравни по одной настройке за раз. Проверь, что на все шесть ведущих колёс хватит энергии.',
    'Попробуй объяснить, какой выигрыш в просвете даёт каждая единица энергии.',
  ],
  [
    'Пройди маршрут по одной клетке. Отметь, в каком блоке впервые появляется ошибка.',
    'Сравни два пути по числу шагов и по числу блоков. Самый короткий ли код даёт самый короткий путь?',
  ],
  [
    'Проверь пустую рамку, число клеток и различимость силуэта на фоне.',
    'Покажи маленькую версию человеку, который не знает задания. Спроси, что он понял.',
  ],
]
function explainCheck(i) {
  const v = S.testAnswer[i]
  if (v < 0 || v >= 3 || S.skipped[i]) return ''
  return `<p class="small">Твой ответ — ${story[i][5][v]}. ${['При 34 и 8 см расход 96, при 40 и 4 см — 101. Из этих двух при лимите 99 проходит только первый.', 'В исходной программе сбой в блоке 3. Если ехать вверх три клетки вместо двух, путь пройдёт над скалой и закончится на базе.', 'Видимость и понятность можно проверить по отдельности.'][i]}</p>`
}
function setTopics(k, v) {
  if (k === 'priority') S.priority = S.priority === v ? -1 : v
  else {
    let x = S[k]
    if (x.includes(v)) x.splice(x.indexOf(v), 1)
    else {
      if (v > 3 || x.some((t) => t > 3)) x.length = 0
      if (x.length === 2) return toast('Уже выбраны две темы. Сними отметку с одной из них.')
      x.push(v)
      x.sort()
    }
    if (k === 'topics' && !x.includes(S.priority)) S.priority = -1
  }
  save()
  updateOptions(k === 'priority' ? 'topics' : k)
  if (page === 'plan') updateRecs()
}
function updateOptions(k) {
  const x = S[k],
    id = '#' + k
  $(id).innerHTML = selectLine(k, -1, topics, x, 'flow', true)
  if (k === 'topics') {
    $('#priority').innerHTML =
      x.length === 2
        ? `<p>Какая тема сейчас важнее? Можно оставить обе на равных.</p><div class="options">${x.map((i) => `<button class="choice" data-item="priority:-1:${i}" aria-pressed="${S.priority === i}">${topics[i]}</button>`).join('')}</div>`
        : ''
  }
  $('#own').hidden = !x.includes(3)
}
function choice() {
  layout(`<div class="wrap">${heading('Все три станции / Самостоятельный выбор', 'К чему ты хочешь вернуться?', 'Представь, что на каждую тему есть время и материалы. Отметь до двух тем. Можно предложить свою, отложить решение или сделать паузу.')}<div class="panel">
 <div id="topics"></div><div id="own">${written('Что это за тема?', 'own')}</div><div id="priority"></div>
 ${written('Какой момент запомнился? Что тебя в нём привлекло?', 'reason')}
 <p class="note">Сначала зафиксируем твой выбор. После разбора можно будет его изменить. Отметки не влияют на доступ к занятиям.</p>
 ${row(next('Перейти к разбору', 'lock'))}</div></div>`)
  updateOptions('topics')
}
actions.lock = () => {
  S.revised = [...S.topics]
  S.initialOwn = S.own
  go('final')
}
function finalQuiz() {
  layout(`<div class="wrap">${heading('Самопроверка / 3 вопроса', 'Что получилось понять?', 'Можно обсудить решения вслух или пропустить вопрос. Правильные ответы увидишь после разбора. Они не меняют твой выбор.')}
 ${quiz.map(([q, options], i) => `<div class="panel"><span class="eyebrow">${names[i]}</span><h3>${q}</h3>${selectLine('quiz', i, [...options, 'Пропустить'], S.quiz[i], 'stack')}</div>`).join('')}
 ${row(next('Посмотреть разбор', 'discuss'))}</div>`)
}
actions.discuss = () => go('plan')
function detailCard(i) {
  return `<div class="panel evidence"><span class="eyebrow">${ic(glyph[i])} ${names[i]}</span>
 <h3>${S.skipped[i] ? 'Без наблюдения' : S.post[i] >= 0 && S.post[i] < 5 ? 'Интерес · ' + rating(S.post[i]) : 'Твоя работа'}</h3>
 <p>${esc(fact(i))}</p>${
   S.skipped[i]
     ? ''
     : `<p class="small muted">${hints[S.hint[i]]}</p>
 <dl><dt>Хотелось попробовать</dt><dd>${rating(S.pre[i])}</dd><dt>Уверенность до → после</dt><dd>${rating(S.before[i])} → ${rating(S.after[i])}</dd><dt>Хочется повторить</dt><dd>${rating(S.future[i])}</dd></dl>
 ${S.activity[i].length ? `<p>Хочу повторить · ${S.activity[i].map((n) => works[n]).join(', ')}</p>` : ''}
 ${S.insight[i] ? `<p class="ownText">«${esc(S.insight[i])}»</p>` : ''}
 ${S.support[i] >= 0 ? `<p class="small">Поддержка · ${aides[S.support[i]]}</p>` : ''}
 ${S.useful[i] ? `<p class="small">Применение · ${esc(S.useful[i])}</p>` : ''}
 <details><summary>Решение и проверка</summary>${artifacts(i)}${S.explain[i] ? '<p>' + esc(S.explain[i]) + '</p>' : ''}${explainCheck(i)}</details>`
 }
 ${deliver(i)}<p class="note">${S.skipped[i] ? 'Начни с короткого примера, если захочешь.' : cues[i][Number(workSuccess(i))]}</p></div>`
}
function evidence() {
  return `<div class="tri">${names.map((_, i) => detailCard(i)).join('')}</div>`
}
function knowledge() {
  return `<div class="panel knowledge"><h2>Разбор трёх вопросов</h2>${quiz.map(([q, a, correct, why], i) => `<section><h3>${q}</h3><p class="small muted">Твой ответ · ${a[S.quiz[i]] || 'Пропущено'}</p><p><b class="${S.quiz[i] === correct ? 'good' : 'warm'}">${S.quiz[i] === correct ? 'Верно. ' : ''}${a[correct]}</b>. ${why}</p></section>`).join('')}</div>`
}
function tripNotes() {
  const manual = S.trips.map((t, i) => (t?.a?.length ? i : -1)).filter((i) => i >= 0)
  if (!S.notes || !manual.length) return ''
  return `<div class="panel" id="rides"><h2>Как я ехал</h2><p class="muted">Два порога на каждой дороге. Это факты поездки. Только ты знаешь, что хотел проверить.</p>${manual.map((i) => `<div class="testline"><span>${names[i]} · ${S.trips[i].gates.join(' → ')}</span>${btn('Повтор', 'replay' + i, false, 'play')}</div>`).join('')}
 ${written('Как объяснишь один из манёвров?', 'episode', -1, 'Сравнивал способы, осваивал кнопки или что-то другое')}
 ${row(btn('Удалить записи поездок', 'clearTrips'))}</div>`
}
actions.clearTrips = () =>
  dialog(
    'Стереть поездки?',
    `<p>Исчезнут повторы и твой комментарий к ним. Результаты проб останутся.</p>${row(btn('Отмена', 'close'), btn('Стереть', 'stopLog', true))}`,
  )
const projects = [
  [
    'Испытай тележку для приборов',
    'Инженер договаривается с заказчиком о нагрузке и размерах. На чертеже он проверяет, не заденет ли днище порог. На прототипе проверяет, выдержит ли крепление вес.',
    'Бумага в клетку, карандаш, линейка',
    'Нарисуй колесо сбоку. Прими одну клетку за 2 см. Отметь ось и проведи днище на 4 см ниже оси. Нарисуй порог высотой 8 см.',
    'Сравни колёса диаметром 20 и 28 см. Подпиши запас высоты у каждого. Покажи, где тележка заденет порог, и предложи изменение.',
    'Два эскиза и обоснование выбора. На встрече в технопарке можно построить крепление в САПР.',
  ],
  [
    'Запрограммируй робота на складе',
    'Разработчик проверяет поведение робота в разных условиях. Он воспроизводит сбой, исправляет код и повторяет старый тест.',
    'Лист 5 × 5 клеток, фишка и выписанные команды или файл Python из этой пробы',
    'Перенеси поле на бумагу. С — старт, ◆ — груз, ⚑ — склад, × — стеллаж. Доставь груз на склад. После погрузки заедь в четвёртую клетку второй строки. Считай строки сверху, а клетки слева.',
    'Закрой четвёртую клетку второй строки. Найди место сбоя старой программы. Проложи обход и запусти оба маршрута на каждой из карт.',
    'Два маршрута и таблица из четырёх запусков. В технопарке можно заменить закрытую клетку сигналом датчика.',
  ],
  [
    'Сделай понятный указатель',
    'Дизайнер обсуждает, кому и откуда нужно увидеть знак. Он проверяет, как незнакомый человек понимает рисунок, и меняет детали после проверки.',
    'Бумага, маркер, линейка и по возможности два зрителя',
    'Нарисуй два разных знака выдачи инструментов. Уменьши каждый до квадрата со стороной 15 мм. Спрячь подписи.',
    'Покажи одному зрителю первую версию, другому вторую. Спроси, что здесь можно сделать. Запиши ответы дословно. Если ты один, сравни только видимость деталей.',
    'Две версии и одна правка с объяснением. В технопарке можно собрать систему указателей в векторном редакторе.',
  ],
]
function miniProject(i) {
  const [title, role, tools, make, check, product] = projects[i]
  return `<details><summary>Проект на 15 минут · ${title}</summary><p>${role}</p><p><b>Подготовь</b> · ${tools}.</p><p><b>5 мин</b> · ${make}</p>${i === 1 ? diagram(5, rocks, 20, 11, 4) : ''}<p><b>7 мин</b> · ${check}</p><p><b>3 мин</b> · ${product}</p></details>`
}
function recs() {
  const x = S.revised
  const ways = [0, 1, 2].map((j) => names.filter((n, i) => !S.skipped[i] && S.activity[i].includes(j)))
  const also = ways
    .map((a, j) =>
      a.length >= 2
        ? `<p class="note">На станциях «${a.join('» и «')}» тебе захотелось ${works[j].toLowerCase()}. ${['Попробуй опыт. Меняй скорость отрыва в модели прыжка и проверь, как от неё зависит высота.', 'Попробуй создать прототип и показать другому человеку две версии.', 'Составь короткую инструкцию и проверь, сможет ли напарник выполнить её без помощи.'][j]}</p>`
        : '',
    )
    .join('')
  if (!x.length || x[0] > 3)
    return '<p>Можно оставить вопрос открытым. Вспомни одно увлечение вне экспедиции и попробуй найти человека, который занимается этим профессионально. Решать сегодня необязательно.</p>'
  const combined = pairs[x.join('')]
  return (
    x
      .map((i) => {
        if (i === 3)
          return '<section><h3>Свой проект</h3>Выбери вопрос и за десять минут сделай первый эскиз, схему или опыт.</section>'
        const light = S.skipped[i] || !workSuccess(i) || [1, 2, 3].includes(S.support[i])
        return `<section><h3>${tasks[i][2]}</h3>
 <p>${S.skipped[i] ? 'Ты выбрал новую для пробы тему.' : S.future[i] === 0 || S.future[i] === 1 ? 'В конце пробы повторять её почти не хотелось. Что изменилось с тех пор?' : light ? 'Для первого шага может пригодиться пример или напарник.' : 'Условия пробы выполнены. Если хочется, усложни задачу.'}</p>
 <p><b class="good">С примером</b> · ${tasks[i][0]}</p><p><b class="good">Самостоятельно</b> · ${tasks[i][1]}</p>${miniProject(i)}</section>`
      })
      .join('') +
    (combined ? `<section><h3>Если объединить две темы</h3><p>${combined}</p></section>` : '') +
    also
  )
}
function updateRecs() {
  $('#recs').innerHTML = recs()
}
function plan() {
  layout(
    heading(
      'Разбор / Полюс-7',
      'Три станции глазами экипажа',
      'Сравни, что тебе понравилось, что получилось и что хотелось бы повторить. Разные ответы — повод разобраться в причинах.',
    ) +
      evidence() +
      `<div class="wrap recap">${knowledge()}${tripNotes()}<div class="panel"><span class="eyebrow">Твой выбор до разбора</span><h2>${topicText(S.topics)}</h2><p>${esc(S.reason)}</p>
 <div class="sep"></div><h3>Что выбираешь сейчас?</h3><p class="small muted">Если захочешь, поменяй выбор. Ты можешь продолжить любое направление.</p><div id="revised"></div><div id="own">${written('Своя тема', 'own')}</div>${written('Что повлияло на решение?', 'change')}
 </div><div class="panel"><h2>Идеи для следующего шага</h2><div id="recs"></div>
 ${written('Что попробуешь и когда?', 'step', -1, 'Например, в пятницу проверю свой знак с напарником')}
 ${selectLine('aid', -1, aides, S.aid, 'flow')}
 ${row(next('Собрать личный отчёт', 'complete'))}</div></div>`,
  )
  updateOptions('revised')
  updateRecs()
}
actions.complete = () => {
  const initial = !S.finish
  if (initial) S.finish = Date.now()
  go('result')
  if (initial) Restart.play()
}
function diffDay() {
  const day = (ms) => {
    let d = new Date(ms)
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000
  }
  return day(Date.now()) - day(S.finish)
}
function datePlus(days) {
  let d = new Date(S.finish)
  d.setDate(d.getDate() + days)
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })
}
function result() {
  if (quickMode()) return quickReport()
  const f = S.follow
  layout(`<div class="report">${heading('Личный отчёт / Полюс-7 · ' + S.session, 'Что я беру с собой', 'Твои впечатления и решения относятся к этим заданиям. Выбор профессии остаётся открытым.')}
 ${Restart.reportButtons()}<div class="split"><article class="panel"><span class="eyebrow">После разбора</span><h2>${topicText(S.revised)}</h2><p>До разбора · ${S.topics.map((i) => (i === 3 ? esc(S.initialOwn || topics[3]) : topics[i])).join(' + ') || 'Без ответа'}</p>
 ${S.priority >= 0 ? '<p>Первая тема до разбора · ' + topics[S.priority] + '</p>' : ''}
 ${S.reason ? '<p>Почему · ' + esc(S.reason) + '</p>' : ''}${S.change ? '<p>Что изменилось · ' + esc(S.change) + '</p>' : ''}
 <div class="sep"></div><h3>Ближайший шаг</h3><p>${esc(S.step) || 'Шаг пока открыт. Можно вернуться к выбору.'}</p><p>${aides[S.aid] || ''}</p>
 <div class="actions noprint">${btn('Изменить план', 'discuss') + btn('Сохранить файл', 'download', true, 'down') + btn('Печать / PDF', 'print')}</div>
 <p class="small muted noprint">Сохрани файл для второй встречи. Варианты продолжения и проекты на 15 минут — ниже. На общем устройстве после сохранения удали сеанс.</p></article>
 <article class="panel returnCard"><span class="eyebrow">Земля / 8 минут</span><h2>Вторая встреча</h2>
 <p>Попробуй новую задачу без космического сюжета. Рекомендуемое время — с ${datePlus(11)} по ${datePlus(17)}. Можно выбрать другую тему.</p>
 ${f?.complete ? followSummary() : ''}
 ${row(next(f?.complete ? 'Открыть вторую работу' : 'Перейти на Землю', 'returnEarth'))}</article></div>
 <h2 class="sectionTitle">Пробы и наблюдения</h2>${evidence()}
 <section class="panel"><h2>Варианты продолжения</h2>${recs()}</section>
 <details class="answers"><summary>Ответы на вопросы</summary>${knowledge()}</details>
 <div class="actions noprint">${btn('Лист работ', 'sheet') + btn('Мой прогресс', 'transfer') + btn('Удалить сеанс', 'reset')}</div></div>`)
}
actions.sheet = () => {
  dialog(
    'Лист работ · ' + S.session,
    `<p>Здесь только решения. На каждый критерий запиши пример. 0 — действие пока не показано при полноценной попытке, 1 — частично, 2 — полностью, Н — нет наблюдения. Не суммируй оценки.</p>
 ${names
   .map(
     (v, i) => `<div class="paperSection"><h3>${v}</h3><p>${esc(fact(i))}</p>${artifacts(i)}
 ${!S.skipped[i] ? `<p>Прогноз · ${story[i][3][S.predict[i]] ?? '—'}<br>Проверка · ${story[i][5][S.testAnswer[i]] ?? '—'}<br>Объяснение · ${esc(S.explain[i]) || 'Нет записи'}</p><p>${hints[S.hint[i]]}</p>` : ''}
 <p>${['Выполнены 3 условия · изменён один параметр · обоснован лимит 99', 'Образец на базе · ошибка найдена и исправлена · объяснён повтор', 'Знак по заданию · проверен в малом размере · обоснована форма'][i]}</p>
 <p>Построить ____ Проверить ____ Объяснить ____</p><p>Пример и помощь __________________________________</p></div>`,
   )
   .join('')}
 ${row(btn('Печать', 'print', true))}`,
  )
}
