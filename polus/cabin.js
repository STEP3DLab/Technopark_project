// UI for the landing page, task book and expedition map. All routes end in
// the same Polar.trip / Workshop.open handlers as the physical entrances.
const Cabin = (() => {
  let tab = 0, selected = 1
  Object.assign(icons, {
    orbit16:'M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM5 11c-3 2-4 4-3 5s6 1 11-1 10-5 9-7q-.5-1.5-4-1',
    base16:'M3 19v-7l9-8 9 8v7M1 20h22M9 20v-7h6v7M12 4V1',
    nav16:'M4 12l17-9-7 18-2-7-8-2z',
    dots16:'M4 12h.2M12 12h.2M20 12h.2',
    save16:'M5 5h11l4 4v11H4V5zM8 5v6h8V5M8 20v-5h8v5',
    book16:'M4 3h16v18H4zM2 8h4m-4 8h4m4-7h6m-6 5h4',
    mask16:'M3 19L4 11M21 19l-1-8M2 20h20M6 18l.5-5 3-3H14l4 4v4M9 5q0-3 3-3t3 3q0 5-3 5T9 5',
  })
  const places = [
    ['Ангар МОБОТ','truck','#ffc490','Управляй машиной и пройди три контрольные точки.'],
    ['Математика','math','#79eaff','Реши четыре примера и найди правила числовых рядов.'],
    ['Дизайн','pen','#dcb3ff','Придумай знак станции и расставь мебель в жилом модуле.'],
    null,null,null,null,
    [Logbook.club,'help','#ffe18b','Ответь на шесть вопросов за круглым столом.'],
    ['Игровая комната','gamepad','#7ff5d0','Искра покажет дорогу к роверу. Доедь до статуи и включи компьютер.'],
    ['Скульптура','mask16','#ffbba7','Осмотри работы с разных сторон и оставь свою скульптуру в зале.'],
  ]
  const order = [1,2,0,7,9,8]
  const available = i => i!==1 && i!==2 || Logbook.allowed(i)
  const keyArt = n => `<span class="art16 k${n}" aria-hidden="true"></span>`
  function homeActions() {
    const fresh=S.stage==='new', setup=['launch','brief','pre','avatar'].includes(S.stage)
    const task=S.six && Logbook.next()
    const completed=S.six && total()===2
    const resume=setup||completed||S.stage==='lab'||task && Logbook.started(task)
    const cta=completed ? (S.finish?'Моё портфолио':'К итогам') : resume?'Продолжить':'На Марс'
    const lead=guest && !resume?'Гостевая игра. Сохрани файл до выхода или перезагрузки.':setup?'Заверши подготовку к экспедиции.':completed?'Посмотри свои работы и выбери следующий проект.':
      resume && task ? Logbook.titles[task]+' · '+Logbook.hint(task) :
      'Исследуй Марс, решай задачи и обустрой свою станцию.'
    const links=[
      resume?['playWorld','На Марс']:null,
      fresh || (S.quick && !S.order.length) ? [fresh?'start':'toFull','Полный курс']:null,
      [guest?'exitGuest':'guestRun',guest?'Выйти из гостевого режима':'Играть без сохранения'],
      Outpost.open()?['outpost','Моя база']:null,
    ].filter(Boolean)
    return `<p>${lead}</p><div class="startline">
        ${btn(cta,resume?'continue16':S.polar?'playWorld':'toCamp',true,completed?'right':'play')}
        ${btn('Зачётка','openBays',false,'grid')}</div>
        <div class="modes16">${links.map(([key,t])=>`<button data-act="${key}">${t}</button>`).join('')}</div>`
  }
  actions.continue16 = () => {
    if(S.six && total()===2) return go(S.finish?'result':'choice')
    const n=S.six && Logbook.next()
    if((S.stage==='hub' || S.stage==='lab') && n) return Workshop.open(n)
    actions.start()
  }
  actions.menu16 = () => dialog('Меню экспедиции',
    '<div class="options16">'+[['about','help','Об экспедиции'],['controls','gamepad','Управление'],['transfer','save16','Мой прогресс'],['guide','hat','Наставнику']].map(([a,i,t])=>btn(ic(i)+t,a,false,'right')).join('')+'</div>')
  function shortcuts() {
    const x=S.six
    const cards=[['intro1','Математика','Тетрадь и ряды'],['intro2','Дизайн','Эмблема и интерьер'],['openGames','Игровая комната','На ровере']]
    return `<section class="shelf16" aria-label="Быстрый вход">
      <div><b>Быстрый вход</b>${x?`<span>Пробы · ${Logbook.count()} из 4</span>`:''}</div>
      <div class="dest16">${cards.map(([id,t,sub],i)=>{
        const lock=i<2 && x && !available(i+1)
        const art=i===2 ? '<canvas width="520" height="300" data-hall="arcade" aria-hidden="true"></canvas>' : keyArt(2+i*2)
        return `<button data-act="${lock?'openBays':id}"><span class="thumb16">${art}</span><span><strong>${t}</strong>
          <small>${lock?'Порядок занятия':sub}</small></span>${ic(lock?'lock12':i===2?'truck':'right')}</button>`
      }).join('')}</div></section>`
  }
  function card(act,n) {
    const i=n>>1, x=S.six, lock=!available(i), done=x.complete[n]
    const draft=!done && !Logbook.paused(n) && Logbook.started(n)
    const state=lock ? ic('lock12') : done ? ic('check')+'Готово' : draft ? 'В работе' : '0'+(n-1)
    // Only start a WebGL thumbnail for an actual room, never for an empty slot.
    const own = n===5 ? x.room.length : n===4 ? S.art.pixels.length : x.math[n-2]>0
    const art = own ? `<canvas width="480" height="236" data-cover="${n}" aria-hidden="true"></canvas>` : keyArt(n)
    return act('open'+n,`<span class="poster16">${art}<span class="seal16">${state}</span></span>
      <span class="desc16"><span><b>${Logbook.titles[n]}</b><small>${Logbook.label(n)}</small></span>${ic(lock?'lock12':'right')}</span>`,
      'wTile entry16'+(done?' checked16':draft?' draft16':''),lock?'disabled':'')
  }
  function map(act) {
    // Schematic locations follow the north-facing in-world chart. Travel
    // distances use the current player and actual door coordinates in metres.
    const i=selected, [title,icon,color,hint]=places[i]
    const st=S.polar
    const [x,z]=i<3?Basin.sites[i]:Club.doors[i-7]
    const away=Math.round(Math.hypot(x-(st?.x??-.12),z-(st?.z??16)))
    const positions={0:[13,42],1:[50,13],2:[87,42],7:[39,54],8:[81,76],9:[27,84]}
    const lines=order.map(j=>'M50 75 L'+positions[j].join(' ')).join(' ')
    const pins=order.map(j=>{
      const [t,ico,c]=places[j], [a,b]=positions[j]
      return act('pin'+j,ic(available(j)?ico:'lock12')+'<span>'+(['МОБОТ','Математика','Дизайн'][j]|| (j===8?'Игровая':t))+'</span>','pin16',
        `aria-pressed="${j===i}" style="--loc:${c};left:${a}%;top:${b}%"`)
    }).join('')
    return `<div class="chart16"><div class="relief16">
       <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${lines}"/><path d="M50 75 L${positions[i].join(' ')}" style="stroke:${color}"/></svg>
       <span class="origin16">${ic('base16')}<b>Главная</b></span>${pins}
     </div><section class="info16" style="--loc:${color}" aria-live="polite">
       <div>${ic(icon)}${away<4?'У входа':'До базы · '+away+' м'}${S.six.visited?.includes(i)?' · Были здесь':''}</div>
       <h2>${title}</h2><p>${available(i)?hint:'Сначала закончи раздел «'+names[Logbook.sections()[0]]+'».'}</p>
       ${available(i)?act(i===8?'arcade':'route'+i,ic(i===8?'truck':'nav16')+(i===8?'На ровере':'Показать путь'),'wMain'):act('tab0','К пробам','wMain')}
     </section></div>`
  }
  function hub(w) {
    const {act,binds,x}=w
    const order=Logbook.sections()
    if (!available(selected)) selected=Logbook.sections()[0]
    const tabs=['Пробы','Базы','Карта']
    const show=(j,focus=false)=>{
      tab=j
      $$('.switch16 button').forEach((b,k)=>b.setAttribute('aria-pressed',k===j))
      $$('.panel16').forEach((p,k)=>p.hidden=k!==j)
      if(j===2) $('#map16').innerHTML=map(act)
      if(focus) $('[data-w=tab'+j+']').focus({preventScroll:true})
    }
    tabs.forEach((_,i)=>binds['tab'+i]=()=>show(i,true))
    for(const i of [0,1,2,7,8,9]) binds['pin'+i]=()=>{
      selected=i
      show(2)
      $('[data-w=pin'+i+']').focus({preventScroll:true})
    }
    const all=total()===2
    const n=Logbook.next()
    const seen=x.visited?.length||0
    const showGuide=n || all
    const body=`<section class="bridge16">
     <header><h1>Зачётка</h1>
      <div class="switch16" role="group" aria-label="Разделы зачётки">${tabs.map((t,i)=>act('tab'+i,ic(['grid','base16','map'][i])+t,'',`aria-pressed="${i===tab}"`)).join('')}</div>
     </header>
     <section id="tasks16" class="panel16" ${tab?'hidden':''}>
       <div class="summary16 ${showGuide?'hasNext16':''}">${Logbook.face}<div><b>${all?Logbook.count()===4?'Все четыре пробы готовы':'Можно подвести итоги':n?Logbook.titles[n]:'С чего начнём?'}</b>
       <p>${all?'Выбери следующий проект в портфолио.':n?Logbook.hint(n):'Выбери любую пробу. Готовые работы попадут в портфолио.'}</p></div>
       ${all?act('done',(S.finish?'Портфолио':'К итогам')+ic('right'),'wMain'):n?act('resume',(Logbook.started(n)?'Продолжить':'Начать')+ic('right'),'wMain'):''}
       <div class="overall16">${Deck.progress(Logbook.count())}</div></div>
       <div class="pair16">${order.map(i=>`<section style="--accent:${places[i][2]}">
        <h2>${ic(places[i][1])}${names[i]}<small>${Logbook.done(i)} / 2</small></h2>
        <div>${[i*2,i*2+1].map(k=>card(act,k)).join('')}</div></section>`).join('')}</div>
       <footer><p>${guest?'Гостевой режим · сохрани файл перед выходом.':S.sequence?'Порядок занятия · '+order.map(i=>names[i]).join(' → '):'Хочешь дойти до базы сам? Выбери её на карте.'}</p>
       ${all?'':act('skip','Пропустить раздел «'+names[order.find(i=>!S.done[i])]+'»')}</footer>
     </section>
     <section class="panel16" ${tab===1?'':'hidden'}>
       <div class="summary16">${Logbook.face}<div><b>Свободное время</b><p>Эти занятия можно пройти в любом порядке. В игровую едем на ровере.</p></div><strong>Посещено · ${seen} / 6</strong></div>
       <div class="halls12 extras16">${Deck.halls(x,act)}</div>
     </section>
     <section class="panel16" ${tab===2?'':'hidden'}><div id="map16">${tab===2?map(act):''}</div>
       <footer><p>Выбери базу. Искра покажет дорогу на Марсе.</p>${act('camp',ic('base16')+'На главную базу')}</footer></section>
    </section>`
    return body
  }
  return {homeActions,shortcuts,hub,reset(){tab=0;selected=1},get tab(){return tab}}
})()

// One transient browser history entry for in-game Back. Returning to the
// landing page releases it. No student answers, pose or route in the URL.
const Back16 = (() => {
  let popping=false
  function arm() {
    if (!S.six || page==='home' || history.state?.polus16) return
    try { history.pushState({polus16:true},'') } catch { /* file viewers may disable history */ }
  }
  function visit(dest) {
    if (!S.six || popping) return
    if (dest!=='home') return arm()
    if (history.state?.polus16) history.back()
  }
  function back(){
    if(page==='world' && $('#expanse.survey17'))return $('#land17').click()
    if (modal.open) return dismiss()
    if (page==='hub') {
      if (Cabin.tab) return $('[data-w=tab0]').click()
      return actions.home()
    }
    if(page==='avatar') return editing ? actions.suit() : go('brief')
    const local=$('#gameBack,#arcBack,#galCancel,#galBack,#cbBack,#mbBack')
    if(local) return local.click()
    if(page==='brief') return go('launch')
    if(page==='pre') return go(S.sequence?'launch':'avatar')
    if(['world','lab','result','choice'].includes(page)) return go('hub')
    actions.home()
  }
  window.addEventListener('popstate',()=>{
    if (!S.six || page==='home' || history.state?.polus16) return
    popping=true
    try{back()} finally {popping=false;arm()}
  })
  return {visit}
})()

function stylePilot16() {
  const wrap=$('.suitEdit'),fields=$$('.suitEdit>.field')
  const groups=['Образ','Скафандр']
  const nav=document.createElement('div')
  nav.className='pilotTabs16'
  nav.setAttribute('role','group')
  nav.setAttribute('aria-label','Настройки пилота')
  nav.innerHTML=groups.map((g,i)=>`<button type="button" data-style16="${i}">${g}</button>`).join('')
  wrap.prepend(nav)
  function panel(i) {
    nav.querySelectorAll('button').forEach((button,j)=>button.setAttribute('aria-pressed',i===j))
    fields.forEach((field,j)=>field.classList.toggle('other16', i===0?j>=4:j<4))
  }
  panel(0)
  nav.onclick=e=>{
    const b=e.target.closest('button')
    if(b)panel(+b.dataset.style16)
  }
}

