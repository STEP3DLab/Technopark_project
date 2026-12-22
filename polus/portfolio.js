// The learner owns the choice. Only a single explicit favourite can suggest a
// project if the choice was left blank. "Пока не знаю" always stays open.
const Portfolio = (() => {
  const ids = [2,3,4,5]
  const marks = x => Array.from({length:5}, (_,i) => {
    const value = x?.projects?.[i]
    return Number.isInteger(value) && value >= 0 && value <= 7 ? value : 0
  })
  function decide(x) {
    const more = ids.filter(n => x.complete[n] && x.ratings[n] === 2)
    const chosen = ids.includes(x.pick)
    const id = chosen ? x.pick : x.pick !== 6 && more.length === 1 ? more[0] : 6
    return {more, chosen, id}
  }
  function project(id, x) {
    switch (id) {
      case 2: return ['Аналитик миссии','Заряда хватит до базы?', 'math', [
        'Начерти шкалу на 100 единиц заряда. Оставь 20 в резерве.',
        'На путь туда нужно 32 единицы, обратно столько же. Сколько можно потратить на связь?',
        'Проверь расчёт на шкале. Что изменится, если дорога обратно обойдётся на 5 единиц дороже?',
      ]]
      case 3: return ['Аналитик данных','Сигнал из кратера','trend12', [
        'Придумай правило для маяка. Начни с числа 2 и чередуй два разных действия.',
        'Запиши пять чисел. Закрой пятое и предложи напарнику продолжить ряд.',
        'Сравните правила. Получится ли другое продолжение? Объясни, как его проверить.',
      ]]
      case 4: return ['Графический дизайнер','Знак для скафандра','pen', [
        x.complete[4] ? 'Возьми свою эмблему и перерисуй её на сетке 8 × 8.' : 'Нарисуй знак базы на сетке 8 × 8.',
        'Сделай вторую версию с одной крупной деталью. Оставь только два цвета.',
        'Отойди на три шага. Какой знак легче узнать и почему?',
      ]]
      case 5: return ['Дизайнер интерьера','Встречаем новый экипаж','cube', [
        x.complete[5] ? 'Зарисуй свой модуль сверху. Сохрани набор мебели и бюджет в 100 монет.' : 'Наметь на плане вход, диван, стол и экран.',
        'Переставь мебель на втором плане. Проведи линию от входа до дивана.',
        'Сравни планы. Где путь свободнее и откуда лучше видно экран?',
      ]]
      default: return ['На стыке двух направлений','Указатель для ровера','map', [
        'До базы 12 км. Ровер проходит 3 км за минуту. Рассчитай время в пути.',
        'Нарисуй знак, который покажет водителю направление и время до базы.',
        'Что хотелось улучшать дольше — расчёт или рисунок? Можно выбрать оба варианта.',
      ]]
    }
  }
  function sheet(rows, start) {
    return rows.slice(start,start+4).map((r,j) => {
      const i = start+j
      const q = Notebook.bank[i][r.solved]
      if (!q) return ''
      const label = i === 2 ? 'Квадрат, '+q[0] : q[0]
      const answer = i === 1 ? 'x = '+q[1] : i === 2 ? 'a = '+q[1] : q[1]
      return `<div><span>${label}</span><b>${answer}</b></div>`
    }).join('')
  }
  function artifact(n, x, rows, interests, act) {
    const done = x.complete[n], title = Logbook.titles[n]
    let preview = '', info = ''
    if (n < 4) {
      const lines = sheet(rows, (n-2)*4)
      const num = x.math[n-2]
      if (lines) preview = `<div class="folioPage">${lines}</div>`
      info = (n === 2 ? 'Примеры' : 'Правила')+' · '+num+' из 4'
    } else if (n===4 && Pixel.valid(S.art) && S.art.pixels.length) {
      preview = '<canvas id="myEmblem" width="448" height="448" role="img" aria-label="Эмблема станции"></canvas>'
      info = S.art.grid+' × '+S.art.grid+' · закрашено '+S.art.pixels.length
    } else if (n===5 && x.room.length) {
      preview = '<canvas id="myRoom" width="480" height="236" role="img" aria-label="Моя расстановка мебели"></canvas>'
      info = 'Бюджет · '+Interior.cost(x.room)+' из 100'
    }
    const status = done ? 'Зачтено' : preview ? 'Черновик' : 'Пропущено'
    const self = done && x.ratings[n]>=0 ? `<span>${interests[x.ratings[n]]}</span>` : ''
    const empty = `<div class="folioEmpty">${ic(['','','math','trend12','pen','cube'][n])}${done?'Нет превью в сохранении':'Можно попробовать'}</div>`
    return `<article class="artifact work${n}"><div class="folioStatus"><span>${done?ic('check'):''}${status}</span>${self}</div>
      <div class="folioArt">${preview || empty}</div>
      ${act('open'+n,`<span><b>${title}</b><small>${info || 'Открыть задание'}</small></span>`+ic('up'),'folioOpen','aria-label="Открыть пробу «'+title+'»"')}</article>`
  }
  function render({x,act,binds,fx}, skills, interests, open) {
    const {more,chosen,id} = decide(x)
    const [role,title,icon,tasks] = project(id,x)
    const rows = Notebook.clean(x.book)
    const initial = [1,2].filter(i => S.pre[i]===4).map(i=>names[i])
    const list = more.map(n => skills[n]).join(' · ')
    const reason = chosen ? 'Твой выбор для следующего проекта — '+skills[id].toLowerCase()+'.' :
      id!==6 ? 'Тебе хочется продолжить пробу «'+Logbook.titles[id]+'».' :
      x.pick===6 ? 'Можно пока не выбирать. Попробуй объединить расчёт и рисунок.' :
      more.length>1 ? 'Тебе интересно несколько проб. Попробуй задачу на стыке двух направлений.' :
      'Попробуй короткую задачу и реши, что захочется продолжить.'
    for (const n of ids) binds['open'+n] = () => open(n)
    binds.jumpProject = () => {
      const target = $('#myProject')
      target.focus({preventScroll:true})
      target.scrollIntoView({block:'start',behavior:reduce?'instant':'smooth'})
    }
    binds.print = () => window.print()
    binds.logo = () => saveWork('Polus-7.svg',Pixel.svg(S.art))
    const index = id-2
    x.projects = marks(x)
    const checked = i => !!(x.projects[index] & (1<<i))
    const score = () => tasks.filter((_,i)=>checked(i)).length
    const progress = () => score()===3 ? 'Проект готов ✓' : 'Шаги · '+score()+' / 3'
    const checklist = tasks.map((t,i)=>{
      binds['step'+i] = el => {
        x.projects[index] ^= 1<<i
        el.setAttribute('aria-pressed',checked(i))
        $('#folioMeter').textContent = progress()
        save()
        fx(score()===3 ? 'online' : 'ping')
      }
      return act('step'+i,'<span>'+ic('check')+'</span>'+t,'folioStep',`aria-pressed="${checked(i)}"`)
    }).join('')
    const extra = [7,0,9,8].flatMap((i,j)=>{
      const z = Logbook.station(i)
      return z.value ? [[Logbook.club+' · '+z.value+' из 6','Маршрут МОБОТ','Своя скульптура','Партия в игровой'][j]] : []
    })
    return `<div class="wmWrap folio">
      <header>${Logbook.face}<div><span>Полюс–7 · Портфолио</span><h1>Мои работы</h1></div>
       <strong>Зачтено · ${Logbook.count()} из 4</strong></header>
      ${act('jumpProject','<span>Мой проект · '+title+'</span>'+ic('down'),'jumpProject','aria-controls="myProject"')}
      <section class="folioGrid"  aria-label="Работы по пробам">${ids.map(n=>artifact(n,x,rows,interests,act)).join('')}</section>
      ${extra.length?'<p class="folioExtra">Ещё в экспедиции &nbsp; '+extra.join(' &nbsp; / &nbsp; ')+'</p>':''}
      <section id="myProject" class="folioBrief" tabindex="-1" aria-labelledby="myProjectTitle">
       <div class="folioLead"><div>${ic(icon)}${role}</div><h2 id="myProjectTitle">${title}</h2><p>${reason}</p>
       ${chosen && !x.complete[id] ? act('open'+id,'Пройти пробу'+ic('right'),'wMain') : ''}
       ${act('results','Изменить выбор','wMars')}</div>
       <div class="folioPlan"><div><b>На бумаге · 10–15 минут</b><span id="folioMeter" aria-live="polite">${progress()}</span></div>${checklist}</div>
      </section>
      <div class="folioNotes">${initial.length?'<p><b>До старта</b> · '+initial.join(' · ')+'</p>':''}
      ${more.length?'<p><b>Хочу ещё</b> · '+list+'</p>':''}
      <p>Проект можно менять. Он отражает твои интересы и не оценивает способности или темперамент.</p></div>
      <aside class="folioWrite"><b>Что получилось и как это проверить?</b><b>Что я хочу попробовать в следующий раз?</b></aside>
      <div class="wgroup wEnd">${x.complete[4] && S.art.pixels.length ? act('logo','Логотип SVG'+ic('down'),'wMars') : ''}${act('print','Печать / PDF','wMars')+act('hub','Зачётка','wMars')+act('mars','На Марс'+ic('right'),'wMain')}</div>
      ${rows.some(r=>r.seen)?Notebook.report(x):''}${Iskra.report(x)}</div>`
  }
  function paint() {
    const logo = $('#myEmblem'), room = $('#myRoom')
    if (logo) Pixel.paint(logo.getContext('2d'),S.art,logo.width)
    if (room) Interior.cover(room)
  }
  return {render,paint,marks,decide}
})()
