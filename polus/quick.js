icons.plusQ = 'M12 5v14M5 12h14'
// Short self-directed route. The classroom route retains the original measures.
const stationJobs = ['Подними ровер над камнем', 'Доставь лёд на базу', 'Нарисуй знак зарядки']
const stationColors = ['#ff995f', '#6de7fe', '#d7a2ff']
const quickMode = () => !!S.quick && !S.sequence
function startQuick(i = -1) {
  if (S.sequence) return actions.start()
  if (!S.started) {
    S.session = Math.random().toString(36).slice(2, 8).toUpperCase()
    S.started = Date.now()
  }
  S.format = 'self'
  S.quick = true
  S.roam = false
  S.goSite = -1
  if (S.six && i === 0) i = -1
  if (i >= 0 && !S.done[i]) {
    S.i = i
    return go('lab')
  }
  return actions.hub()
}
actions.openBays = () => {
  if (S.stage === 'new' && !S.sequence) return startQuick()
  if (S.six && ['hub','lab','choice','result'].includes(S.stage)) return go('hub')
  if (S.stage === 'hub') {
    S.roam = false
    S.goSite = -1
  }
  return actions.start()
}
actions.guestRun = () => {
  // Keep the previous student's work isolated, even if the browser is offline.
  if (guest) return actions.openBays()
  const url = new URL(location.href)
  url.search = '?labs=1&guest=1'
  if (['http:', 'https:'].includes(location.protocol)) return location.assign(url.href)
  guest = true
  S = fresh()
  S.sequence = ''
  startQuick()
}
actions.exitGuest = () =>
  dialog(
    'Выйти из гостевой игры?',
    '<p>После выхода эта игра исчезнет. Сохрани файл, если хочешь вернуться к ней позже.</p>' +
      row(btn('Остаться', 'close'), btn('Сохранить файл', 'download'), btn('Выйти', 'leaveNow', true)),
  )
actions.leaveNow = () => {
  const url = new URL(location.href)
  url.search = ''
  url.hash = ''
  if (location.href === url.href) location.reload()
  else location.replace(url.href)
}
actions.quickRetake = () => {
  S.quickStep = 0
  go('final')
}
actions.quickChange = () => go('plan')
actions.welcome = () =>
  dialog(
    'Как играть',
    '<p>Выбери любую пробу. Можно менять порядок и пробовать несколько раз. В конце выберешь, чем хочется заняться дальше.</p>' +
      '<p>Пользуйся мышью или пальцем. На клавиатуре — стрелки, E для действия и Esc для меню.</p>' +
      '<p>' +
      (guest
        ? 'Гостевой режим. Если перезагрузить страницу, этот прогресс исчезнет.'
        : 'Игра запоминает пробы в этом браузере. На общем компьютере используй гостевой режим.') +
      '</p>' +
      row(btn('К заданиям', 'close', true), btn('Сменить скафандр', 'edit')),
  )
actions.toFull = () => {
  if (!S.order.length) {
    S.quick = false
    S.roam = false
    go('launch')
  }
}
actions.fullIntro = () => {
  if (total() || S.order.length || S.sequence) return actions.hub()
  S.quick = false
  S.roam = false
  S.goSite = -1
  refreshPic()
  go('pre')
}
actions.quickPickAgain = () => go('choice')
actions.quickWork = () => dialog('Мои работы', evidence() + row(btn('Закрыть', 'close', true)))
actions.quickAnswers = () =>
  dialog('Самопроверка', knowledge() + row(btn('Закрыть', 'close', true), btn('Повторить', 'quickRetake')))
document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(location.search)
  if (params.get('labs') === '1') {
    const id = params.get('station'),
      task = id ? [null, null, 'math', 'logic', 'design', 'room'].indexOf(id === 'code' ? 'math' : id) : -1
    const i = Math.floor(task / 2)
    if (S.six && task >= 2 && !S.sequence && (S.stage === 'new' || S.quick)) {
      S.six.task = task
      if (S.done[i]) return Workshop.open(task)
    }
    if (
      i >= 0 &&
      !S.sequence &&
      !S.done[i] &&
      (S.stage === 'new' || (quickMode() && ['hub', 'lab'].includes(S.stage)))
    )
      return startQuick(i)
    actions.openBays()
    const view = params.get('view')
    if (page==='hub' && S.six && (view==='bases' || view==='map')) {
      $('[data-w='+(view==='map'?'tab2':'tab1')+']')?.click()
    }
  }
})
function quickReport() {
  const chosen = S.revised.filter((i) => i < 3)
  const personal = S.revised.includes(3),
    pair = pairs[chosen.join('')]
  const headingText = chosen.length || personal ? topicText(S.revised) : 'Можно решить позже'
  const first = chosen[0]
  const intro =
    pair ||
    (personal && !chosen.length
      ? 'Сделай первый набросок своей идеи. Покажи его другу и спроси, что стоит доработать.'
      : first != null
        ? tasks[first][Number(workSuccess(first))]
        : 'Вспомни момент, когда тебе захотелось изменить что-то и проверить ещё раз. С этого можно начать следующий проект.')
  const info = chosen.map((i) => miniProject(i)).join('')
  const l = [0, 1, 2].filter((i) => !S.skipped[i] && S.post[i] >= 0 && S.post[i] < 5)
  const enjoyed = l.filter((i) => S.post[i] >= 3)
  const prefix = chosen.length || personal ? 'Твой выбор' : 'Маршрут открыт'
  const options = names
    .map((n, i) => {
      const label = S.skipped[i] ? 'Пропущено' : workSuccess(i) ? 'Задача решена' : 'Проба завершена'
      const factLine = S.skipped[i]
        ? 'Можно попробовать позже'
        : i === 0 && currentEng()
          ? `Просвет ${currentEng().gap} см · расход ${currentEng().cost}`
          : i === 1
            ? `Запусков — ${S.code.runs}`
            : i === 2
              ? `Клеток в знаке — ${S.art.pixels.length}`
              : ''
      return `<article style="--tag:${stationColors[i]}"><span>${ic(glyph[i])} ${n}</span><b>${label}</b><p>${factLine}</p>${l.includes(i) ? `<small>Интерес · ${S.post[i] + 1} из 5</small>` : ''}</article>`
    })
    .join('')
  root.innerHTML =
    header() +
    `<main class="page fastReport">
    <section class="reportIntro">
    <div class="labelFast">ПОЛЮС–7  /  ${prefix.toUpperCase()}</div>
    <h1>${headingText}</h1>
    ${enjoyed.length ? `<p>Ты отметил высокий интерес к направлениям ${enjoyed.map((i) => '«' + names[i] + '»').join(' и ')}.</p>` : ''}
    <p class="destination">${intro}</p>
    ${chosen.length ? `<div class="trades">${chosen.map((i) => tasks[i][2]).join('<br>')}</div>` : ''}
    ${S.step ? '<p>Мой план — ' + esc(S.step) + '</p>' : ''}
    ${info}
    <div class="noprint">${row(btn('Изменить план', 'quickChange'), btn('Сохранить файл', 'download', true, 'down'), btn('Печать', 'print'))}</div>
    </section>
    ${Restart.reportButtons()}<h2>Твои пробы</h2><div class="myLabs">${options}</div>
    <div class="actions noprint">${btn('Работы и разбор', 'quickWork') + btn('Самопроверка', 'quickAnswers') + btn('Задачи на Земле', 'returnEarth')}</div>
    <section class="printExtra">${evidence() + knowledge()}</section>
    <p class="noprint summaryFoot">${guest ? 'Гостевая игра. Скачай файл до выхода, если хочешь продолжить.' : memory ? 'Браузер не сохраняет прогресс. Чтобы продолжить позже, скачай файл.' : 'Прогресс хранится в этом браузере. На общем компьютере после занятия удали свой сеанс.'} Рекомендации основаны на твоём выборе и этих заданиях. Они не определяют профессию.</p>
    <div class="actions noprint">${btn('На главную', 'home') + btn('Лист работ', 'sheet') + (guest ? btn('Выйти', 'exitGuest') : btn('Удалить сеанс', 'reset'))}</div>
   </main>`
}
