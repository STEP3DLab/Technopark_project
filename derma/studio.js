'use strict';
// All scenario values are internal to the browser. No forms submit to a server.
const fmt=v=>Math.round(v).toLocaleString('ru-RU'),rub=v=>fmt(v)+' ₽';
const initialBudget={supply:55000,portion:60,units:10,hours:60,hourCost:1000,secured:0,extra:0,
  price:7500,series:20,perItem:1700,fixed:10000};
let plan={...initialBudget},financeTab=0;
const qty=n=>n+' '+(n===1?'фантом':n>=2&&n<=4?'фантома':'фантомов');
function rollMoney(el,value,animate){
 cancelAnimationFrame(el.motion);
 if(!animate||paused||value===0){el.textContent=rub(value);return}
 let started=performance.now();
 function roll(t){
  if(!el.isConnected)return;
  const k=paused?1:Math.min(1,Math.max(0,(t-started)/520));
  el.textContent=rub(value*(1-(1-k)**3));
  if(k<1)el.motion=requestAnimationFrame(roll)
 }
 roll(started)
}
function figures(){
 const m=plan,unit=m.supply*m.portion/100/10,device=m.supply-10*unit,
 items=unit*m.units,team=m.hours*m.hourCost,need=items+device+m.extra,total=team+need,
 gap=Math.max(0,need-m.secured),variable=unit+m.perItem,net=m.price-variable,
 sales=m.price*m.series,outlay=m.fixed+variable*m.series;
 return {unit,items,device,team,total,need,gap,variable,sales,outlay,net,result:sales-outlay,
 threshold:net>0?Math.ceil(m.fixed/net):net===0&&m.fixed===0?0:null}
}
function moneySummary(){
 let f=figures();
 return ['Рабочий сценарий расчёта. Параметры не утверждены.',
 'Пилот. Материалы на '+qty(plan.units)+' — '+rub(f.items)+', макет — '+rub(f.device)+', прочие расходы — '+rub(plan.extra)+'.',
 'Затраты на закупки — '+rub(f.need)+'. Покрытие — '+rub(plan.secured)+'. Дополнительная потребность — '+rub(f.gap)+'.',
 'Труд — '+plan.hours+' ч × '+rub(plan.hourCost)+'. С учётом труда — '+rub(f.total)+'.',
 'Серия фантомов. '+plan.series+' шт. × '+rub(plan.price)+'. Расчётный остаток до налогов — '+rub(f.result)+'. Спрос не оценивался.']
}
const describeCosts=[
 ['supply','Материалы на 10 шт. и оголовье',45000,65000,500,' ₽'],
 ['portion','Доля фантомов в материалах',10,90,1,'%'],
 ['units','Фантомы в пилоте',1,20,1,' шт.'],
 ['secured','Уже покрыто средствами',0,150000,500,' ₽'],
 ['extra','Другие закупки и услуги',0,100000,500,' ₽'],
 ['hours','Часы наставников',0,400,5,' ч'],
 ['hourCost','Оценка часа',0,5000,100,' ₽']
];
const describeSales=[['series','Размер серии',1,100,1,' шт.'],['price','Цена за штуку',500,30000,100,' ₽'],['perItem','Труд, упаковка и прочее на 1 шт.',0,8000,100,' ₽'],['fixed','Подготовка серии',0,100000,500,' ₽']];
const channelText=[
 ['ТрихоСкрин','Лицензирование для клиник после проверки алгоритмов. Для расчёта нужны тариф, поддержка и число подключений.'],
 ['ДермаФантом','Учебные центры и вузы. Первые переговоры можно провести по образцу сменного картриджа.'],
 ['ФотоСтимул','Совместная разработка с индустриальным партнёром после стендовых испытаний. Продажи в пилот не заложены.']
];
function titleBox(pre,title,right=''){return `<div class="sectionTitle"><div><div class="eyebrow">${pre}</div><h2>${title}</h2></div>${right}</div>`}
function segmented(btns,n,key){return `<div class="seg">${btns.map((s,i)=>`<button data-${key}="${i}" aria-pressed="${i===n}">${s}</button>`).join('')}</div>`}
function economy(el,n=financeTab){
 financeTab=n;
 let specs=n===1?describeSales:describeCosts;
 el.innerHTML=titleBox('Сценарный расчёт','Экономика',segmented(['Пилот','Серия','Внедрение'],n,'money'))+
 (n===2?`<div class="routes">${channelText.map(([k,v],i)=>`<article><span class="product prod${i}"></span><h3>${k}</h3><p>${v}</p><button data-slide="${i}" class="textlink">Открыть проект ${icon('next')}</button></article>`).join('')}</div>`:`
 <div class="financial">
  <div class="knobs">
   <div class="row"><h3>${n?'Серия учебных картриджей':'Параметры пилота'}</h3><button class="clear" data-default>${icon('rotate')} Сбросить</button></div>
   <p>${n?'Что останется после покрытия затрат на партию, если удастся продать весь тираж?':'В записке указаны 45–65 тыс. ₽ на 10 фантомов и один макет. Остальные значения — допущения для обсуждения.'}</p>
   <div class="knobgrid">${specs.map(([k,name,min,max,step,unit])=>`<label class="knob"><span>${name}</span><output>${fmt(plan[k])+unit}</output><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${plan[k]}" aria-label="${name}"></label>`).join('')}</div>
  </div>
  <div class="totals"><div class="costhero"><div><span>${n?'Результат до налогов':'Осталось профинансировать'}</span><b data-val="${n?'result':'gap'}"></b></div><div class="donut"><span></span></div></div>
   <div class="costlines"></div><p class="costnote"></p></div>
 </div>
 <div class="assumption">${n?'Условный сценарий для одной партии. Материалы на штуку взяты из пилота. Остаток не учитывает НИР, налоги и расходы, не включённые в расчёт.':'Работа студентов, оборудование и ИТ-инфраструктура входят во вклад университета. Их стоимость отдельно не оценивалась. Дополнительные расходы можно внести в «Другие закупки и услуги».'}</div>`);
 $$('[data-money]',el).forEach(b=>b.onclick=()=>economy(el,+b.dataset.money));
 if(n===2)return;
 function draw(animate=false){
  const f=figures();
  $$('[data-k]',el).forEach((a,i)=>{a.parentNode.querySelector('output').textContent=fmt(plan[a.dataset.k])+specs[i][5];a.style.setProperty('--fill',100*(a.value-a.min)/(a.max-a.min)+'%')});
  const hero=$('[data-val]',el);rollMoney(hero,f[hero.dataset.val],animate);
  const circle=$('.donut',el),percent=n?100*f.result/f.sales:100*Math.min(plan.secured/f.need,1);
  circle.style.setProperty('--pie',Math.min(100,Math.abs(percent))+'%');circle.style.setProperty('--ring',percent<0?'#ffbb94':'#8df2e4');
  $('span',circle).textContent=(Math.abs(percent)>999?(percent<0?'−999+':'999+'):fmt(percent))+'%';
  const entries=n?[
  ['Выручка',rub(f.sales)],['Переменные затраты на 1 шт.',rub(f.variable)],['Себестоимость 1 шт. с подготовкой',rub(f.outlay/plan.series)],['Затраты на всю серию',rub(f.outlay)],['Покрытие затрат',f.threshold===null?'Цена недостаточна':(f.threshold===0?'С первой продажи':f.threshold+' шт.')]]:
  [['Материалы на 1 фантом',rub(f.unit)],['Материалы на '+plan.units+' шт.',rub(f.items)],['Комплектующие оголовья',rub(f.device)],['Оценка труда наставников',rub(f.team)],['Всего с учётом труда',rub(f.total)]];
  $('.costlines',el).innerHTML=entries.map(([k,v])=>`<div><span>${k}</span><strong>${v}</strong></div>`).join('');
  $('.costnote',el).textContent=n?'Круг показывает долю результата в выручке. '+(f.net===0&&plan.fixed===0?'Выручка равна затратам.':f.net<=0?'Цена не покрывает переменные затраты с запасом.':f.threshold>plan.series?'Тираж пока не покрывает подготовку.':'В этом сценарии затраты на серию покрыты.'):'Круг показывает покрытие закупок. Труд наставников посчитан отдельно от потребности в деньгах.';
 }
 draw(el.closest('#stage')||el.getBoundingClientRect().top<innerHeight);$$('[data-k]',el).forEach(a=>a.oninput=()=>{plan[a.dataset.k]=+a.value;draw();refreshFinancials();persist()});
 $('[data-default]',el).onclick=()=>{for(const [k] of specs)plan[k]=initialBudget[k];economy(el,n);refreshFinancials();persist()}
}
const compareRows=[
 ['Первое задание',['Анкета и кабинет врача','Форма и сменный образец','Корпус и демонстрационный стенд']],
 ['Срок первого задания',['1–2 недели','2–4 занятия','2–4 занятия']],
 ['Материалы пилота',['ИТ-инфраструктура вуза','phantoms','hardware']],
 ['Сложность',['Средняя для анкеты, высокая для ИИ','Средняя. Нужен подбор материалов','Высокая. Нужны измерения и проверка безопасности']],
 ['Научная задача',['Совпадёт ли разметка с оценкой врача?','Насколько воспроизводимы свойства слоёв?','Насколько равномерно распределяется свет?']],
 ['Что нужно для старта',['Правила подсчёта и тестовые анкеты','Критерии оценки от преподавателя','Техническое задание на стенд и ответственный специалист']]
];
function compareProjects(el){
 el.innerHTML=titleBox('Объём первого этапа','Сравнение проектов','<button class="outline slim" data-slide="4">Изменить расчёт '+icon('right')+'</button>')+
 `<div class="tablewrap"><table class="matrix"><thead><tr><th>Критерий</th>${projects.map((p,i)=>`<th><button data-slide="${i}">${icon(p.icon)} ${chapters[i]} ${icon('next')}</button></th>`).join('')}</tr></thead><tbody>
 ${compareRows.map(([label,items])=>`<tr><th scope="row">${label}</th>${items.map((t,i)=>`<td data-caption="${chapters[i]}">${['hardware','phantoms'].includes(t)?'<span data-amount="'+t+'"></span>':t}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
 <p class="assumption">Сроки относятся к заданиям студенческого бюро. Сложность — рабочая оценка. Разбивка стоимости материалов зависит от сценария в разделе «Экономика».</p>`;
 refreshFinancials()
}
function refreshFinancials(){
 const f=figures();
 $$('[data-amount]').forEach(x=>{x.textContent=rub(({hardware:f.device,phantoms:f.items,need:f.gap,total:f.total})[x.dataset.amount])});
 $$('[data-qty]').forEach(x=>x.textContent=qty(plan.units))
}
function strategy(el){
 el.innerHTML=titleBox('Предложение для проректора','Решение о пилоте','<button data-slide="8" class="primary slim">Записать решения '+icon('right')+'</button>')+
 `<div class="choicegrid"><div class="request"><h3>Что предлагается согласовать</h3>
 ${['Вынести три проекта на научно-технический совет.','Назначить руководителей от кафедры и Технопарка. Подтвердить участие двух наставников и студенческих команд.','Согласовать технические задания, смету и дату первого показа.'].map((s,i)=>`<div><b>${num(i+1)}</b><span>${s}</span></div>`).join('')}
 <div class="budgetend"><span>Дополнительные средства по сценарию</span><strong data-amount="need"></strong></div>
 <p>Расчёт на <span data-qty></span> и оголовье с учётом покрытия, без оценки труда.</p></div>
 <div class="targets"><h3>Что получит университет</h3>
 ${[['2','месяца','Первые прототипы','Анкета с кабинетом врача, пробная серия фантомов и стендовый макет.'],['6','месяцев','Итоги пилота','Сводный отчёт, учебный сценарий и решение по заявкам на регистрацию разработок.'],['12','месяцев','Цель научной работы','Итоговый отчёт, ориентир в три статьи и решение о продолжении каждого проекта.']].map(([n,u,h,t])=>`<div><span><b>${n}</b> ${u}</span><section><h4>${h}</h4><p>${t}</p></section></div>`).join('')}</div></div>
 <p class="assumption">Отсчёт от предлагаемого старта в январе 2027 года. Решение по исследованиям с участием людей рассматривается отдельно.</p>`;
 refreshFinancials()
}


// Timelines are relative to November 2026. The last six months are a proposal.
const assignments=[
 ['Кафедра и СКБ','Команда ИТ','Кафедра и ИТ','Команда ИТ','Руководитель НИР'],
 ['Кафедра и конструкторы','Мастерская','Преподаватели','Промдизайн','Кафедра и СКБ'],
 ['Кафедра и инженеры','Электроника','Инженеры стенда','Конструкторы','Руководитель НИР']
];
const gates=[
 ['Согласовать перечень индексов','Получить контрольные примеры','Проверить расчёт на тестовых анкетах','Зафиксировать версию программы','Рассмотреть результаты пилота'],
 ['Выбрать учебную задачу','Утвердить модель формы','Принять пробную серию','Собрать отзывы преподавателей','Выбрать версию учебного картриджа'],
 ['Определить границы макета','Утвердить схему и требования','Согласовать план стендовых проверок','Разобрать результаты измерений','Отдельно решить вопрос о новом исследовании']
];
const workNames=[['Шкалы','Кабинет','Сверка','Заявка','Оценка алгоритма'],['Форма','Образцы','Занятие','Серия','Учебная методика'],['Схема','Макет','Стенд','Оценка','Анализ результатов']];
function roadmap(el,list=false){
 el.innerHTML=titleBox('Ноябрь 2026 — декабрь 2027','Дорожная карта',segmented(['Диаграмма Ганта','По этапам'],+list,'schedule'))+'<div class="schedule"></div>';
 const field=$('.schedule',el);
 $$('[data-schedule]',el).forEach(b=>b.onclick=()=>roadmap(el,+b.dataset.schedule===1));
 if(list){phaseList(field);return}
 const months=['Ноя','Дек','Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя','Дек'];
 field.innerHTML=`<div class="gviewport"><div class="gantt">
 <div class="gline gyear"><strong>Проект</strong><b style="grid-column:2 / span 2">2026</b><b style="grid-column:4 / span 6">2027  /  Пилот</b><b style="grid-column:10 / span 6">Предложение на II полугодие</b></div>
 <div class="gline gmonth"><em></em>${months.map(m=>'<span>'+m+'</span>').join('')}</div>
 ${projects.map((p,i)=>`<div class="gline gtrack tone${i}"><strong>${icon(p.icon)} ${chapters[i]}</strong>${workNames[i].map((v,j)=>`<button title="${phases[j].period} · ${v}" aria-label="${p.name}. ${phases[j].period}. ${v}" data-task="${i}-${j}" style="grid-column:span ${j===4?6:2};--order:${i+j}"><span>${v}</span><i></i></button>`).join('')}</div>`).join('')}
 </div></div><div class="gkey"><span>◆</span> Контрольная точка <span></span> Выберите этап для просмотра задания.<em>Листайте график по горизонтали.</em></div>
 <div class="gd" aria-live="polite"></div>`;
 function select(i,j){
 const a=phases[j],b=$('[data-task="'+i+'-'+j+'"]',field);
 $$('[data-task]',field).forEach(k=>k.setAttribute('aria-pressed',k===b));
 const viewport=$('.gviewport',field);
 if(viewport.scrollWidth>viewport.clientWidth){
 const sticky=b.parentElement.firstChild.offsetWidth, free=viewport.clientWidth-sticky;
 const left=b.offsetLeft, middle=left+b.offsetWidth*.5;
 viewport.scrollLeft=Math.max(0,middle-sticky-free*.5)
 }
 $('.gd',field).innerHTML=`<div><div class="tiny">${chapters[i]} / ${a.title}</div><h3>${a.period}</h3><b>Исполнитель — ${assignments[i][j]}</b></div><div><b>Условие начала</b><p>${gates[i][j]}</p></div><div><b>Задание</b><p>${a.items[i]}</p></div>`
 }
 $$('[data-task]',field).forEach(b=>b.onclick=()=>select(...b.dataset.task.split('-').map(Number)));
 select(1,1);$('.gviewport',field).scrollLeft=0
}
const surveyItems=[
 ['Какую задачу обсуждаем на приёме?',['Поредение волос','Изменение кожи головы','Контроль динамики']],
 ['Как давно замечены изменения?',['Менее месяца','От месяца до полугода','Больше полугода']],
 ['Есть ли снимок для сравнения?',['Есть два снимка','Только текущий','Нет снимка']]
];
let mockAnswers=[],currentExample=0;
function surveyDemo(lab,view){
 let step=0;mockAnswers=[];currentExample=0;
 lab.innerHTML=`<div class="mobilecase"><div class="phone"><div class="phonehead"><span class="signal"></span>ТрихоСкрин<span class="userdot">Демо</span></div><div class="qa"></div></div></div>
 <p class="hint">Три вымышленных вопроса для показа интерфейса. Ответы не сохраняются и не используются для оценки здоровья.</p>`;
 const pane=$('.qa',lab);
 function render(){
 const item=surveyItems[step];
 pane.innerHTML=`<div class="qprog">${[0,1,2].map(i=>'<span class="'+(i<=step?'filled':'')+'"></span>').join('')}</div>
 <div class="row subq"><span>${item?'Вопрос '+(step+1)+' из 3':'Анкета заполнена'}</span>${step?'<button data-pre>Назад</button>':''}</div>`+
 (item?`<h4>${item[0]}</h4><div class="ans">${item[1].map((a,i)=>`<button data-answer="${i}" aria-pressed="${mockAnswers[step]===i}">${a} ${icon('right')}</button>`).join('')}</div>`:
 `<div class="thumb"></div><b>Снимок для демонстрации</b><button class="primary slim" data-nextscan>К разметке ${icon('right')}</button>`);
 $$('[data-answer]',pane).forEach(b=>b.onclick=()=>{mockAnswers[step++]=+b.dataset.answer;render()});
 let back=$('[data-pre]',pane);if(back)back.onclick=()=>{step--;mockAnswers.length=step+1;render()};
 let scan=$('[data-nextscan]',pane);if(scan)scan.onclick=()=>{view('demo');let r=$('.control input',lab);r.value=100;r.oninput();$('[data-scan]',lab).click()};
 }
 render();
}
function doctorDemo(lab){
 const answers=mockAnswers.length===3?mockAnswers.map((x,i)=>surveyItems[i][1][x]).join(' / '):'Демонстрационный профиль';
 lab.innerHTML=`<div class="medcard"><div class="row"><b>Отчёт для врача</b><span>Демоданные</span></div>
 <div class="pair"><button>Пример 01</button><button>Пример 02</button></div>
 <div class="profile"><span></span><div><strong>Ответы в демоанкете</strong><p>${answers}</p></div></div>
 <div class="chart">${['Воспаление','Ишемия','Фиброз','Стресс'].map(x=>'<div><label>'+x+'</label><span><i></i></span><output></output></div>').join('')}</div>
 <button class="simpleprint" data-report>${icon('print')} Печать отчёта</button></div>
 <p class="hint">Значения в обоих примерах вымышлены и не зависят от анкеты. Алгоритм диагностики здесь не применяется.</p>`;
 function mock(n){
 currentExample=n;
 const values=[[54,28,42,68],[32,61,76,39]][n];
 $$('.pair button',lab).forEach((x,i)=>x.setAttribute('aria-pressed',i===n));
 $$('.chart i',lab).forEach((x,i)=>{x.style.width=values[i]+'%';$$('.chart output',lab)[i].textContent=values[i]});
 $('.profile>span',lab).style.backgroundPosition=n?'80% 75%':'20% 30%';
 }
 $$('.pair button',lab).forEach((b,i)=>b.onclick=()=>mock(i));mock(currentExample);
 $('[data-report]',lab).onclick=()=>{
 $('#print').innerHTML='<h1>ТрихоСкрин-РГСУ. Демонстрационный отчёт</h1><p>Вымышленный профиль '+num(currentExample+1)+'. Не является медицинским заключением.</p><h3>Анкета</h3><p>'+answers+'</p><h3>Пример визуализации</h3>'+$$('.chart>div',lab).map(d=>'<p>'+d.querySelector('label').textContent+' — '+d.querySelector('output').value+' усл. ед.</p>').join('')+'<p>Все показатели приведены для показа интерфейса. Анкета и изображение не используются для их вычисления.</p>';
 window.print()
 }
}

