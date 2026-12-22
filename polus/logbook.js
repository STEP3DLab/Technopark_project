// Single view of progress for the record book, navigator, and 3D façades.
// Deliberately separate coursework, visits, optional activities and skipped sections.
const Logbook = (() => {
  const club = 'Что? Где? Когда?'
  const titles = [null, null, 'Тетрадь', 'Продолжи ряд', 'Логотип базы', 'Жилой модуль']
  const sections = () => S.sequence ? [...S.sequence].map(s => 'ИПД'.indexOf(s)) : [1, 2]
  const tasks = () => sections().flatMap(i => [i*2, i*2+1])
  const allowed = i => !S.sequence || sections().indexOf(i) <= total()
  const done = i => Number(S.six.complete[2*i]) + Number(S.six.complete[2*i+1])
  const count = () => done(1) + done(2)
  const paused = n => S.done[n>>1] && !S.six.complete[n]
  const started = n => {
    const x = S.six
    return x.last === n || (n < 4 ? x.math[n-2] > 0 || x.book?.[4*(n-2)]?.seen :
      n === 4 ? S.art.pixels.length > 0 : x.room.length > 0)
  }
  function next() {
    const x = S.six
    const open = tasks().filter(n => allowed(n>>1) && !x.complete[n] && !paused(n))
    if (open.includes(x.last)) return x.last
    const inProgress = open.find(started)
    if (inProgress) return inProgress
    const pair = open.find(n => x.complete[n^1])
    if (pair) return pair
    // Free exploration starts with an equal choice between the two disciplines.
    const preferred = open.filter(n => S.pre[n>>1] === 4)
    if (preferred.length === 2) return preferred[0]
    return S.sequence || open.length < 4 ? open[0] : undefined
  }
  function station(i) {
    const x = S.six
    if (i === 1 || i === 2) {
      const n = done(i)
      return {value:n, max:2, sign:'ПРОБЫ   '+n+' / 2', ready:n===2}
    }
    if (i === 7) {
      const n = x.club?.answers?.length || 0
      return {value:n, max:6, sign:'ВОПРОСЫ   '+n+' / 6', ready:n===6}
    }
    const ok = !!(i===8 ? x.played : i===9 ? x.clay?.ops?.length : x.mobotRun)
    return {value:+ok, max:1, ready:ok, sign:i===0 ? (ok?'МАРШРУТ ✓':'АНГАР') :
      i===9 ? (ok?'РАБОТА ✓':'ГАЛЕРЕЯ') : (ok?'ПАРТИЯ ✓':'ИГРОВАЯ')}
  }
  function hint(n) {
    const x=S.six
    if (n<4) return (n===2 ? 'Пример ' : 'Ряд ') + (x.math[n-2]+1) + ' из 4'
    if (n===4) return S.art.pixels.length ? 'Твой рисунок на месте' : 'Нарисуй эмблему для станции'
    const cash=100-Interior.cost(x.room)
    if (cash<0) return 'Сократи расходы на '+(-cash)+' монет'
    return x.room.length===3 ? 'Проверь расстановку и нажми «Готово»' : 'Мебель · '+x.room.length+' / 3'
  }
  function label(n) {
    if (!allowed(n>>1)) return 'Сначала · ' + names[sections()[0]]
    if (S.six.complete[n]) return 'Зачтено · повторить'
    if (paused(n)) return 'Пропущено · открыть'
    return started(n) ? hint(n) : ['','','Реши 4 примера','Найди 4 правила','Нарисуй эмблему','Расставь мебель'][n]
  }
  // A miniature of the guide from the EVA scene. The face is decorative.
  const face = `<svg class="guideFace" aria-hidden="true" viewBox="0 0 110 94" fill="none">
    <defs><linearGradient id="shell14" x2=".18" y2="1"><stop stop-color="#fff9e9"/><stop offset=".4" stop-color="#aac9d7"/><stop offset="1" stop-color="#435c76"/></linearGradient>
    <linearGradient id="visor14" x2=".22" y2="1"><stop stop-color="#234c6a"/><stop offset="1" stop-color="#070f1e"/></linearGradient></defs>
    <g transform="rotate(-7 55 50)"><path d="M39 26 33 9" stroke="#90b4c9" stroke-width="4"/><circle cx="33" cy="9" r="5" fill="#63fff1"/>
    <path d="M9 38H102V62H9Z" fill="#27405b"/><rect x="4" y="37" width="17" height="24" rx="6" fill="#f78239"/><rect x="90" y="37" width="16" height="24" rx="6" fill="#ffb855"/>
    <rect x="14" y="22" width="83" height="58" rx="21" fill="url(#shell14)"/><rect x="20" y="29" width="71" height="43" rx="15" fill="url(#visor14)" stroke="#29394b" stroke-width="4"/>
    <path d="M27 46Q27 36 39 36H69" stroke="#5785a5" stroke-width="2" stroke-linecap="round"/>
    <g fill="#78fffc" class="eyes14"><rect x="38" y="43" width="8" height="15" rx="4"/><rect x="66" y="43" width="8" height="15" rx="4"/></g>
    <path d="M51 57Q56 63 61 57" stroke="#78fffc" stroke-width="3" stroke-linecap="round"/>
    <rect x="39" y="79" width="32" height="6" rx="3" fill="#19445f"/><rect x="44" y="84" width="22" height="3" rx="2" fill="#8affff"/></g></svg>`
  function guide(act) {
    const n=next(), ready=total()===2
    let text, sub, button=''
    if (ready) {
      text=count()===4 ? 'Все четыре пробы готовы' : 'Выполнено проб · '+count()+' из 4'
      sub=count()===4 ? 'Посмотри свои работы и выбери следующий проект.' : 'К пропущенным заданиям можно вернуться по карточкам.'
      button=act('done', (S.finish?'Моё портфолио':'К итогам')+ic('right'),'wMain')
    } else if (n) {
      text=titles[n]
      sub=hint(n)
      button=act('resume', (started(n)?'Продолжить':'Начать')+ic('right'),'wMain')
    } else {
      text='С какой пробы начнём?'
      sub='Нажми на карточку или выбери «Маршрут», и я проведу тебя до базы.'
    }
    return `<section class="guide14" aria-label="Подсказка Искры">${face}<div><span>Искра${n?' · '+names[n>>1]:''}</span><b>${text}</b><p>${sub}</p></div>${button}</section>`
  }
  return {club,titles,sections,tasks,allowed,done,count,paused,started,next,station,hint,label,face,guide}
})()

