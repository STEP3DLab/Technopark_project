'use strict';
const $=(q,r=document)=>r.querySelector(q), $$=(q,r=document)=>Array.from(r.querySelectorAll(q)),num=n=>('0'+n).slice(-2);
const paths={
qr:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4v4m0-7v.5M14 17v4h3m-10-14h-.5m11.5 0h-.5M7 17h-.5"/>',
play:'<path d="M6 4.8c0-1 1-1.65 1.9-1.1l12 7.2q1.3 1.1 0 2.2l-12 7.2Q6 21.2 6 19.2z" fill="currentColor" stroke="none"/>',
pause:'<path d="M8 6v12M16 6v12" stroke-width="3"/>',
screen:'<path d="M3 4h18M4 4v13h16V4M12 17v4m-3 0h6"/><path d="m10 8 5 2.5-5 2.5z" fill="currentColor" stroke-width="1"/>',
menu:'<path d="M3 7h18M3 16h18"/>',down:'<path d="M12 3v18m-7-7 7 7 7-7"/>',up:'<path d="M12 21V3m-7 7 7-7 7 7"/>',right:'<path d="M3 12h18m-7-7 7 7-7 7"/>',left:'<path d="M21 12H3m7-7-7 7 7 7"/>',next:'<path d="M5 19 19 5M6 5h13v13"/>',
x:'<path d="M5 5l14 14M19 5 5 19"/>',full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',small:'<path d="M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4"/>',
scan:'<path d="M3 9V5q0-2 2-2h4m6 0h4q2 0 2 2v4m0 6v4q0 2-2 2h-4m-6 0H5q-2 0-2-2v-4M2 12h5l3-5 4 10 3-5h5"/>',
layers:'<path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
light:'<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2.4 2.4m11.2 11.2L20 20M20 4l-2.4 2.4M6.4 17.6 4 20"/>',
plus:'<path d="M5 12h14M12 5v14"/>',print:'<path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1"/>',
file:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',rotate:'<path d="M4 12a8 8 0 1 0 2-5M4 3v6h6"/>',
cube:'<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"/>',
check:'<path d="m4 12 6 6L20 6"/>',pic:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m5 20 10-9 6 6"/>'};
const icon=k=>'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+paths[k]+'</svg>';
$$('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon));
const deck=$('#deck'),stage=$('#stage'),motion=$('#motion'),prefers=matchMedia('(prefers-reduced-motion: reduce)');
let paused=prefers.matches,slide=0,cleanup=()=>{},returnURL='',toastTimer;
function toast(msg){let t=deck.open?$('.counter'):$('#toast');if(!t)return;clearTimeout(toastTimer);t.textContent=msg;t.classList.add('notice');toastTimer=setTimeout(()=>{t.classList.remove('notice');if(deck.open)counter()},2600)}
function refreshMotion(){motion.innerHTML=icon(paused?'play':'pause');motion.title=paused?'Включить анимацию':'Остановить анимацию';motion.setAttribute('aria-label',motion.title);document.body.classList.toggle('still',paused)}
refreshMotion();motion.onclick=()=>{paused=!paused;refreshMotion()};
$('#burger').onclick=()=>{let yes=$('.head').classList.toggle('open');$('#burger').setAttribute('aria-expanded',yes);$('#burger').innerHTML=icon(yes?'x':'menu')};
document.addEventListener('click',e=>{if(!e.composedPath().includes($('#burger'))&&$('.head.open'))$('#burger').click()});
$('#cards').innerHTML=projects.map((p,i)=>`<button class="project" data-slide="${i}" aria-label="Открыть проект ${p.name}"><span class="tiny">${icon(p.icon)}${p.tag}</span><span class="go">${icon('next')}</span><span class="name">${p.name}</span><span class="desc">${p.short}</span><span class="product prod${i}"></span></button>`).join('');
function phaseList(el,n=0){
 let a=phases[n];
 el.innerHTML=`<div class="sectionTitle"><div><div class="eyebrow">План работ</div><h2>Дорожная карта</h2></div><p>Пилот с января по июнь 2027 года. <br>Все сроки предложены для обсуждения.</p></div>
 <div class="phases">${phases.map((ph,i)=>`<button data-phase="${i}" aria-pressed="${i===n}" aria-label="${ph.title}, ${ph.period}"><strong>${num(i+1)}</strong><span>${ph.nav}</span><b>${ph.title}</b></button>`).join('')}</div>
 <div class="phaseIn" aria-live="polite">
 <div><div class="tiny">${n===4?'Предложение':('Этап '+num(n+1))}  /  ${a.title}</div><h3>${a.period}</h3><p>${a.intro}</p></div>
 <div>${a.items.map((t,i)=>`<div class="todo"><b>${icon(projects[i].icon)} ${chapters[i]}</b><span>${t}</span></div>`).join('')}</div></div>
 <div class="out"><b>Результат</b>${a.out}</div>`;
 $$('[data-phase]',el).forEach(b=>b.onclick=()=>{let j=+b.dataset.phase;phaseList(el,j);let m=$('[data-phase="'+j+'"]',el);m.focus({preventScroll:true});if(m.parentNode.scrollWidth>m.parentNode.clientWidth)m.parentNode.scrollLeft=m.offsetLeft-15})
}
function research(el){
 el.innerHTML=`<div class="sectionTitle"><div><div class="eyebrow">Ноябрь 2026 — декабрь 2027</div><h2>Паспорт НИР</h2></div><button class="outline slim" data-print="passport">${icon('print')}Печать / PDF</button></div>
 <div class="resgrid"><div class="metrics"><h3>Три направления в&nbsp;одной научной работе</h3><p>По материалам кафедры дерматовенерологии. Сроки и ресурсы требуют согласования.</p><div><b>45–65 тыс. ₽</b>материалы для фантомов и&nbsp;макета оголовья</div><div><b>6 + 6</b>студенты и ординаторы МВШ, студенты Технопарка</div><div><b>≥ 3 статьи</b>цель к завершению НИР</div></div>
 <div class="acc">${passport.map(([k,items],i)=>`<details ${i?'':'open'}><summary>${k}${icon('plus')}</summary>${items.map(([label,t])=>`<p><b>${label}</b> ${t}</p>`).join('')}</details>`).join('')}</div></div>`;
 $$('details',el).forEach(d=>d.ontoggle=()=>{if(d.open)$$('details',el).forEach(o=>{if(o!==d)o.open=false})});
}
const sessionKey='rgsu.derma.meeting.v1',choices=['На обсуждении','Подготовить ТЗ','На доработку','Вернуться позже'];
let state={checks:[false,false,false],p:[0,0,0],notes:['','','']},localOK=true;
try{let raw=JSON.parse(localStorage.getItem(sessionKey));if(raw&&['checks','p','notes'].every(k=>Array.isArray(raw[k])&&raw[k].length===3))state=raw}catch{localOK=false}
const privacy=()=>localOK?'Черновик и параметры расчёта сохраняются в этом браузере. Не вносите данные пациентов.':'Хранилище недоступно. Скачайте черновик перед закрытием страницы.';
if(state.plan)for(const [k,,min,max,step] of [...describeCosts,...describeSales]){
 const v=state.plan[k];if(Number.isFinite(v)&&v>=min&&v<=max&&(v-min)%step===0)plan[k]=v
}
function persist(){try{localStorage.setItem(sessionKey,JSON.stringify({...state,plan}))}catch{localOK=false}$$('.privacy').forEach(p=>p.textContent=privacy())}
function meeting(el){
 el.innerHTML=`<div class="sectionTitle"><div><div class="eyebrow">Рабочий протокол</div><h2>Решения встречи</h2></div><div class="actions"><button class="outline slim" data-print="notes">${icon('print')}Печать / PDF</button><button class="primary slim" data-download>${icon('file')}Скачать TXT</button></div></div>
 <div class="options">${projects.map((p,i)=>`<div class="decision"><h3>${p.name}</h3><p>${p.question}</p><select aria-label="Решение по проекту ${p.name}" data-choice="${i}">${choices.map((t,v)=>`<option ${state.p[i]===v?'selected':''}>${t}</option>`).join('')}</select><textarea data-note="${i}" aria-label="Поручение по проекту ${p.name}" maxlength="1500" placeholder="Следующий шаг, ответственный, срок"></textarea></div>`).join('')}</div>
 <div class="checks">${objectives.map((t,i)=>`<label><input type="checkbox" data-check="${i}" ${state.checks[i]?'checked':''}>${t}</label>`).join('')}</div>
 <div class="row private"><span class="privacy">${privacy()}</span><button class="reset" data-reset>Очистить черновик</button></div>`;
 $$('[data-note]',el).forEach(t=>{t.value=state.notes[t.dataset.note];t.oninput=()=>{state.notes[t.dataset.note]=t.value;persist()}});
 $$('[data-check]',el).forEach(t=>t.onchange=()=>{state.checks[t.dataset.check]=t.checked;persist()});
 $$('[data-choice]',el).forEach(t=>t.onchange=()=>{state.p[t.dataset.choice]=t.selectedIndex;persist()});
 $('[data-reset]',el).onclick=()=>{if(confirm('Удалить решения и сбросить параметры расчёта в этом браузере?')){state={checks:[false,false,false],p:[0,0,0],notes:['','','']};plan={...initialBudget};economy($('#economy .economy'),0);refreshFinancials();persist();meeting(el)}};
 $('[data-download]',el).onclick=()=>{
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+reportText()],{type:'text/plain;charset=utf-8'}));a.download='РГСУ_Итоги_встречи.txt';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
}
const reportText=()=>['МВШ × Технопарк РГСУ   /   '+new Date().toLocaleDateString('ru-RU'),'Итоги обсуждения проектов по трихологии. Рабочая запись','',...projects.flatMap((p,i)=>[p.name+' — '+choices[state.p[i]],p.question,state.notes[i]||'Поручение не зафиксировано','']),'Общие решения',...objectives.map((t,i)=>(state.checks[i]?'[+] ':'[ ] ')+t),'',...moneySummary()].join('\n');
function printReport(key){
 let a=$('#print');a.replaceChildren();
 if(key==='notes'){let pre=document.createElement('pre');pre.textContent=reportText();a.append(pre)}
 else {
 const section=([k,ar])=>'<h3>'+k+'</h3>'+ar.map(([n,t])=>'<p><b>'+n+'.</b> '+t+'</p>').join('');
 a.innerHTML='<h1>Проект паспорта НИР</h1><p>Кафедра дерматовенерологии МВШ и Проектный центр «Технопарк РГСУ» <br>Материалы для обсуждения. Сокращённая версия.</p>'+passport.slice(0,3).map(section).join('')+
 '<h1 class="pageTwo">План работ и вопросы к встрече</h1><h3>Три совместных проекта</h3>'+
 projects.map(p=>'<p><b>'+p.name+'.</b> '+p.lead+'<br><i>'+p.question+'</i></p>').join('')+
 '<h3>Дорожная карта</h3>'+phases.map((p,k)=>'<p><b>'+p.period+'. '+p.title+'.</b> '+p.out+'</p>').join('')+
 section(passport[3])+'<h3>Предлагаемые решения</h3><ol>'+objectives.map(t=>'<li>'+t+'.</li>').join('')+'</ol>'
 }
 window.print()
}
compareProjects($('.compare'));economy($('.economy'));strategy($('.strategy'));roadmap($('.map'));research($('.research'));meeting($('.minutes'));
function project(el,i){
 const p=projects[i];
 el.innerHTML=`<div class="copy"><div class="eyebrow">${num(i+1)} <span class="slash">/</span> ${p.tag}</div><h2>${p.name}</h2><p class="lead">${p.lead}</p>
 <div class="tabs">${['Идея','Пилот','Задание СКБ'].map((t,k)=>`<button data-tab="${k}" aria-pressed="${!k}">${t}</button>`).join('')}</div><div class="infotext"></div></div>
 <div class="viewer"><div class="vbar">${i?'':'<button data-view="survey">Анкета</button>'}<button data-view="demo" aria-pressed="true">${icon(i?'cube':'scan')}${i?'3D-модель':'Разметка'}</button>${i?'':'<button data-view="doctor">'+icon('screen')+'Кабинет</button>'}<button data-view="image" aria-pressed="false">${icon('pic')}Концепт</button><button class="iconbutton" data-big aria-label="Увеличить" title="Увеличить">${icon('full')}</button></div>
 <div class="lab"></div></div>`;
 const box=$('.infotext',el),v=$('.viewer',el),lab=$('.lab',el);
 function tab(n){
 $$('[data-tab]',el).forEach(b=>b.setAttribute('aria-pressed',+b.dataset.tab===n));
 box.innerHTML=(!n?`<div class="facts">${p.facts.map(([f,t])=>'<div><b>'+f+'</b><small>'+t+'</small></div>').join('')}</div><p>${p.info}</p>`:
 p[n===1?'pilot':'case'].map(([k,t])=>'<p><b>'+k+'</b> '+t+'</p>').join(''))+
 `<div class="ask"><small>Для обсуждения</small>${p.question}</div>`
 }
 $$('[data-tab]',el).forEach(b=>b.onclick=()=>tab(+b.dataset.tab));tab(0);
 let finish=()=>{};
 function view(kind){
 finish();finish=()=>{};let demo=kind==='demo';
 $$('[data-view]',v).forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===kind));
 if(kind==='survey'){surveyDemo(lab,view);return}
 if(kind==='doctor'){doctorDemo(lab);return}
 if(!demo){lab.innerHTML=`<div class="artwork"><span role="img" aria-label="${p.short}" class="product prod${i}"></span></div><p class="hint">Визуализация концепции. Внешний вид может измениться.</p>`;return}
 if(!i){finish=scopeDemo(lab,view);return}
 try{finish=buildModel(lab,i,paused)}catch(err){console.warn(err.message);view('image');$('.hint',lab).textContent='Для 3D нужен WebGL. Показана визуализация концепции.'}
 }
 $$('[data-view]',v).forEach(b=>b.onclick=()=>view(b.dataset.view));view(i?'demo':'survey');
 $('[data-big]',v).onclick=()=>{const big=el.classList.toggle('big');let b=$('[data-big]',v);b.innerHTML=icon(big?'small':'full');b.title=big?'Свернуть':'Увеличить';b.setAttribute('aria-label',b.title);stage.scrollTop=0};
 cleanup=()=>finish()
}
const qr=$('#qrdialog'),copylink=$('#copylink');
$$('[data-qr]').forEach(b=>b.onclick=()=>{copylink.textContent='Скопировать ссылку';qr.showModal()});
$('#qrclose').onclick=()=>qr.close();
qr.onclick=e=>{if(e.target===qr&&(e.clientX<qr.getBoundingClientRect().left||e.clientX>qr.getBoundingClientRect().right||e.clientY<qr.getBoundingClientRect().top||e.clientY>qr.getBoundingClientRect().bottom))qr.close()};
copylink.onclick=async()=>{
 try{await navigator.clipboard.writeText($('a',qr).href);copylink.textContent='Ссылка скопирована'}
 catch{const range=document.createRange();range.selectNodeContents($('a',qr));const sel=getSelection();sel.removeAllRanges();sel.addRange(range);copylink.textContent=document.execCommand('copy')?'Ссылка скопирована':'Скопируйте выделенный адрес'}
};
function scopeDemo(lab,view){
 const marks=[[20.4,16.5],[35.7,21.2],[51.3,14],[64,12.8],[71.9,29.3],[56,33.5],[45.7,36.8],[31.7,39],[23,42.8],[8.6,57],[27,54.4],[45.3,54],[56,59.4],[68.7,53],[76,46],[88,42],[86,57],[74,68],[61.4,69],[33.8,69.5],[17.4,78.4],[28.5,82.2],[38.6,86.7],[61.88,87.08],[73,80.8],[45.6,93.1],[82,75],[15.6,31.5]];
 lab.innerHTML=`<div class="scope"><div class="scanfield"><div class="slice"></div>${marks.map(([x,y],j)=>`<b class="dot" style="left:${x}%;top:${y}%" data-idx="${j}"></b>`).join('')}<div class="sweep"></div></div></div><div class="control"><div class="countline"><span>Исходный вид</span><b class="hits"></b></div><input type="range" min="0" max="100" value="71" aria-label="Граница демонстрационной разметки"><button class="outline slim" data-scan>${icon('scan')}Показать разметку</button><p class="hint">Имитация анализа на синтетическом снимке. Метки расставлены вручную.</p></div>`;
 const r=$('input',lab),b=$('[data-scan]',lab),field=$('.scanfield',lab),dots=$$('.dot',lab);
 let raf;
 function update(){
 const n=+r.value;field.style.setProperty('--pos',n+'%');let count=0;
 dots.forEach((d,i)=>{d.hidden=marks[i][0]<n;if(!d.hidden)count++});
 $('.hits',lab).textContent='Метки  '+count+' / '+marks.length;
 b.innerHTML=n===0?'К отчёту '+icon('right'):icon('scan')+'Запустить анализ'
 }
 update();r.oninput=()=>{cancelAnimationFrame(raf);update()};
 b.onclick=()=>{cancelAnimationFrame(raf);if(+r.value===0){view('doctor');return}let t=performance.now(),start=+r.value,end=start?0:100;function tick(s){let k=paused?1:Math.min(1,(s-t)/1100);r.value=start+(end-start)*(1-Math.cos(k*Math.PI))/2;update();if(k<1)raf=requestAnimationFrame(tick)}raf=requestAnimationFrame(tick)};
 function drag(e){let rect=field.getBoundingClientRect();r.value=100*(e.clientX-rect.left)/rect.width;r.oninput()}
 field.onpointerdown=e=>{field.setPointerCapture(e.pointerId);drag(e)};field.onpointermove=e=>{if(field.hasPointerCapture(e.pointerId))drag(e)};
 return ()=>cancelAnimationFrame(raf);
}
const hashes=[...projects.map(p=>p.key),'compare','economy','plan','nir','strategy','decisions'];
function counter(){$('.counter').textContent=num(slide+1)+' / '+num(chapters.length)}
function present(i,fromLink=false,scripted=false){
 if(i<0||i>=chapters.length)return;
 if(!scripted&&typeof stopTour==='function')stopTour();
 if(!deck.open){returnURL=fromLink?'':location.hash;deck.showModal();document.body.classList.add('showing')}
 cleanup();cleanup=()=>{};clearTimeout(toastTimer);slide=i;
 if(!fromLink)history.replaceState(null,'','#show-'+hashes[i]);
 $('#chapters').innerHTML=chapters.map((s,k)=>`<button data-slide="${k}" aria-pressed="${i===k}">${s}</button>`).join('');
 $('#quick').innerHTML=chapters.map((s,k)=>'<option '+(k===i?'selected':'')+'>'+num(k+1)+' · '+s+'</option>').join('');
 $('#progress').innerHTML=chapters.map((s,k)=>`<button aria-label="${s}" class="${i>=k?'on':''}" data-slide="${k}"></button>`).join('');
 stage.innerHTML='<div class="sheet '+(i<3?'detail':['compare','economy','map','research','strategy','minutes'][i-3])+'"></div>';
 let el=stage.firstChild;if(i<3)project(el,i);else [compareProjects,economy,roadmap,research,strategy,meeting][i-3](el);
 $('#back').disabled=i===0;$('#forward').innerHTML=i<8?(i===7?'Протокол ':'Далее ')+icon('right'):'Завершить '+icon('check');
 stage.scrollTop=0;stage.focus({preventScroll:true});counter();
}
function exitShow(){
 if(!deck.open)return;
 stopTour();cleanup();cleanup=()=>{};stage.replaceChildren();if(document.fullscreenElement===deck)document.exitFullscreen().catch(()=>{});
 deck.close();document.body.classList.remove('showing');meeting($('#meeting .minutes'));economy($('#economy .economy'));refreshFinancials();
 if(location.hash.startsWith('#show-'))history.replaceState(null,'',location.href.split('#')[0]+returnURL)
}
function readLink(){let i=hashes.indexOf(location.hash.slice(6));if(location.hash.startsWith('#show-')&&i!==-1)present(i,true);else if(deck.open)exitShow()}
addEventListener('hashchange',readLink);window.addEventListener('load',readLink);
document.addEventListener('click',e=>{
 let b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-slide'))present(+b.dataset.slide);
 if(b.hasAttribute('data-exit'))exitShow();
 if(b.dataset.print)printReport(b.dataset.print)
});
$('#forward').onclick=()=>slide===8?exitShow():present(slide+1);$('#back').onclick=()=>present(slide-1);
deck.oncancel=e=>{e.preventDefault();if($('.big'))$('[data-big]').click();else exitShow()};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&$('.head.open'))$('#burger').click();
 if($("#qrdialog").open||!deck.open||e.altKey||e.metaKey||e.ctrlKey||e.target.matches('input,textarea,select'))return;
 if(['ArrowRight','PageDown','ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();present(slide+(['ArrowRight','PageDown'].includes(e.key)?1:-1))}
 if(/^[1-9]$/.test(e.key))present(+e.key-1);
 if(e.code==='Space'&&!e.target.matches('button,summary')){e.preventDefault();$('#transport').click()}
 if(e.code==='KeyF')$('[data-full]').click()
});
let full=$('[data-full]');
full.hidden=!document.fullscreenEnabled;
full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Браузер ограничил полный экран')}};
document.onfullscreenchange=()=>{full.innerHTML=icon(document.fullscreenElement?'small':'full');full.title=document.fullscreenElement?'Выйти из полного экрана':'На весь экран';full.setAttribute('aria-label',full.title)};
let ownFull=false;full.addEventListener('click',()=>{ownFull=!document.fullscreenElement},true);
deck.addEventListener('close',()=>{if(ownFull&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});ownFull=false});
(function fibers(){
 const c=$('#streams'),ctx=c.getContext('2d'),hero=$('.hero');let w,h,inView=true,px=.65,py=.4,last=0;
 const trails=[[.56,.16,.65,-.07,.78,.21,1.03,.052],[.615,.17,.708,.05,.855,.49,1.05,.204],[.59,.143,.765,.145,.74,.35,1.05,.127],[.658,.32,.76,.282,.886,.511,1.08,.346],[.743,.38,.84,.37,.92,.55,1.1,.441],[.803,.554,.913,.807,.937,.744,1.08,.869],[.75,.58,.84,.77,.85,.89,1.03,.935],[.83,.56,.898,.551,.926,.58,1.06,.5]];
 function size(){let d=Math.min(devicePixelRatio,2);w=c.width=Math.round(c.clientWidth*d);h=c.height=Math.round(c.clientHeight*d)}
 new ResizeObserver(size).observe(c);new IntersectionObserver(e=>inView=e[0].isIntersecting).observe(hero);
 hero.onpointermove=e=>{let r=c.getBoundingClientRect();px=(e.clientX-r.left)/r.width;py=(e.clientY-r.top)/r.height};
 const began=performance.now();const rand=Array.from({length:180},()=>[Math.random(),Math.random(),Math.random()]);
 function frame(ms){requestAnimationFrame(frame);if(!w||!inView||paused||deck.open||ms-last<31)return;last=ms;ctx.clearRect(0,0,w,h);
 ctx.lineCap='round';ctx.globalCompositeOperation='lighter';
 trails.forEach(([a,b,d,e,f,g,j,k],i)=>{
 let progress=Math.min(1,(ms-began)/1900);
 if(progress<1){
 const t=Math.min(1,Math.max(0,(progress-.025*i)*1.4)),u=1-t;
 const x=w*(u*u*u*a+3*u*u*t*d+3*u*t*t*f+t*t*t*j),y=h*(u*u*u*b+3*u*u*t*e+3*u*t*t*g+t*t*t*k);
 const glow=ctx.createRadialGradient(x,y,0,x,y,w*.052);
 glow.addColorStop(0,'#fff');glow.addColorStop(.09,'#9ddfffde');glow.addColorStop(1,'#2565fc00');ctx.fillStyle=glow;ctx.fillRect(x-w*.055,y-w*.055,w*.11,w*.11)
 }
 let wave=.018*Math.sin(ms/1700+i)+.034*(py-.45);
 ctx.beginPath();ctx.moveTo(w*a,b*h);ctx.bezierCurveTo(d*w,h*(e+wave),f*w,h*(g+wave),j*w,k*h);
 ctx.strokeStyle='rgba(150,199,255,.32)';ctx.lineWidth=w/2000;ctx.stroke();
 for(let l=0;l<4;l++){
 const t=(ms/(4200+i*200)+i*.137+l*.266)%1,u=1-t,s=u**3,mid=3*u*u*t,end=3*u*t*t;
 const x=w*(a*s+mid*d+end*f+j*t**3),y=h*(b*s+mid*(e+wave)+end*(g+wave)+k*t**3);
 let r=w*.01;const grad=ctx.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,'rgba(255,255,255,.96)');grad.addColorStop(.16,'rgba(127,213,255,.48)');grad.addColorStop(1,'rgba(25,115,250,0)');ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,r*2,r*2)
 }});
 rand.forEach(([x,y,z],i)=>{let a=(x+.01*Math.sin(ms/2700+i)+px*.016)*.42+.57,b=y+.014*Math.sin(ms/900+i);ctx.beginPath();ctx.arc(a*w,b*h,w*(.00035+.0009*z),0,Math.PI*2);ctx.fillStyle='rgba(185,222,255,'+(.32+.27*Math.sin(i+ms/750))+')';ctx.fill()})
 }requestAnimationFrame(frame)
})();
