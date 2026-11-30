/* Безопасный старт · Технопарк РГСУ. No third-party analytics or services. */
(function () {
  'use strict';
  const D = window.COURSE_DATA, A = window.SafetyAssessment, LMS = window.SafetyLMS;
  const LESSON_VISUALS = {accounts:'assets/lesson-accounts.svg',phishing:'assets/lesson-phishing.svg',data:'assets/lesson-data.svg',devices:'assets/lesson-devices.svg',ai:'assets/lesson-ai.svg',incident:'assets/lesson-incident.svg',onsite:'assets/lesson-start.svg',start:'assets/lesson-start.svg',space:'assets/lesson-space.svg',electric:'assets/lesson-electric.svg',fire:'assets/lesson-fire.svg',help:'assets/lesson-help.svg',finish:'assets/lesson-finish.svg'};
  const main = document.getElementById('main'), modal = document.getElementById('modal');
  const VERSION = D.version, KEY = 'rgsu-safety-v2', PROFILE_IDS = D.profiles.map(p => p.id);
  const REQUIRED = D.modules.map(m => m.id).concat('profile');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const paths = {
    shield:'<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6Z"/><path d="m8 12 3 3 5-6"/>',
    compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6Z"/>',
    scan:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/><rect x="7" y="7" width="10" height="10" rx="2"/>',
    zap:'<path d="m13 2-9 12h7l-1 8 10-13h-7Z"/>',
    door:'<path d="M3 21h18M5 21V3h11v18m-7-9h1m7-4 4 4-4 4m-3-4h7"/>',
    help:'<circle cx="12" cy="12" r="9"/><path d="M12 8v8m-4-4h8"/>',
    finish:'<path d="M9 5h6m-7 0H5v16h14V5h-3"/><rect x="8" y="2" width="8" height="5" rx="1"/><path d="m8 13 3 3 5-6"/>',
    check:'<path d="m5 12 4 4L19 6"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    book:'<path d="M12 5C8 2 3 4 3 4v15s5-2 9 1c4-3 9-1 9-1V4s-5-2-9 1Zm0 0v15"/>',
    play:'<path d="m9 5 10 7-10 7Z"/>',
    monitor:'<rect x="3" y="3" width="18" height="13" rx="2"/><path d="M12 16v5m-5 0h10"/>',
    computer:'<rect x="3" y="3" width="18" height="13" rx="2"/><path d="M12 16v5m-5 0h10"/>',
    printer:'<path d="M5 3h14v18H5Zm0 4h14M8 7v8h8V7m-7 9h6m-4-6h2m-1 0v3M4 21h16"/>',
    layers:'<path d="m12 3 10 5-10 5L2 8Zm-10 9 10 5 10-5M2 16l10 5 10-5"/>',
    machine:'<path d="M4 21V3h16v18ZM4 7h16m-8 0v5m-3 2h6l2 4H7Zm2-4h2"/>',
    tool:'<path d="m14 6 4 4 3-3c1 5-2 8-6 7L7 22l-4-4 8-8c-1-4 2-7 7-6Z"/>',
    robot:'<rect x="4" y="6" width="16" height="14" rx="4"/><path d="M12 3v3m-4 7h1m6 0h1m-8 4h8M2 11v5m20-5v5"/><circle cx="12" cy="2" r="1"/>',
    people:'<circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3m2-17a3 3 0 0 1 0 6m1 5c3 1 3 3 3 6"/>',
    eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
    target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    award:'<circle cx="12" cy="9" r="6"/><path d="m8 14-2 8 6-3 6 3-2-8"/>',
    refresh:'<path d="M20 7V2m0 5h-5M4 17v5m0-5h5M5 7a8 8 0 0 1 15 0M4 17a8 8 0 0 0 15 0"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',
    phone:'<path d="m5 3 4 3-2 4c2 3 4 5 7 6l3-3 4 3c-1 5-5 7-11 2S1 7 5 3Z"/>',
    flag:'<path d="M5 21V3m0 1c6-4 8 4 15 0v10c-7 4-9-4-15 0"/>',
    fire:'<path d="M13 2c2 7-3 7-1 11 3-1 4-3 4-5 5 5 7 13-4 14C1 21 2 13 7 8c0 4 2 5 3 4-2-5 2-6 3-10Z"/>',
    hand:'<path d="M8 12V5a2 2 0 0 1 4 0v6-7a2 2 0 0 1 4 0v8-5a2 2 0 0 1 4 0v9c0 5-4 6-7 6-4 0-6-4-9-7-2-3 1-4 4-1"/>',
    close:'<path d="m6 6 12 12M6 18 18 6"/>'
  };
  const icon = (name, cls = '') => '<svg class="icon '+cls+'" viewBox="0 0 24 24" aria-hidden="true">'+(paths[name]||paths.shield)+'</svg>';
  const chip = (text, type='') => '<span class="chip '+type+'">'+text+'</span>';
  const btn = (text, action, cls='button-primary', extras='') => '<button type="button" class="button '+cls+'" data-action="'+action+'" '+extras+'>'+text+'</button>';
  const HAZARDS = [
    {id:'phishing-mail',x:38.5,y:12.1,title:'Письмо о блокировке СДО',prompt:'В письме требуют срочно подтвердить пароль. Адрес ведёт на rgsu-login.example.invalid. Как проверить запрос?',options:['Открыть привычный адрес СДО самостоятельно и уточнить запрос по известному каналу.','Нажать ссылку: в письме есть название университета и знакомый логотип.'],correct:0,explanation:'Срочность и узнаваемое оформление не подтверждают отправителя. Учебный адрес вымышлен; настоящий сервис открывайте через сохранённую закладку или известный официальный адрес.'},
    {id:'unexpected-mfa',x:93.25,y:12.5,title:'Неожиданный запрос входа',prompt:'Телефон просит подтвердить вход, которого вы не начинали. Как поступить?',options:['Подтвердить, чтобы повторяющиеся уведомления прекратились.','Отклонить запрос, не сообщать коды и проверить безопасность аккаунта через официальный сервис.'],correct:1,explanation:'Второй фактор помогает, когда вы подтверждаете только собственный вход. Неожиданный запрос — повод проверить сеансы и обратиться в поддержку по известному каналу.'},
    {id:'public-sharing',x:71,y:43.9,title:'Таблица открыта всем',prompt:'В таблице есть телефоны участников. В настройках доступа выбрано «Всем по ссылке». Что изменить перед передачей?',options:['Уточнить основание передачи, убрать лишние данные и открыть доступ только нужным людям с подходящими правами.','Отправить ссылку в небольшой чат: тогда её больше никто не увидит.'],correct:0,explanation:'Размер чата не ограничивает дальнейшую пересылку ссылки. Выбирайте конкретных получателей и минимальные права; передавайте только необходимые и разрешённые сведения.'},
    {id:'unsafe-file',x:31.17,y:66.39,title:'Учебник с расширением .exe',prompt:'Под видом пособия прислали файл «учебник.pdf.exe» и просят его запустить. Ваше действие?',options:['Запустить файл: в имени есть слово pdf.','Не запускать; запросить материал через проверенный учебный канал и сообщить о подозрительном вложении.'],correct:1,explanation:'Название и значок можно замаскировать. Файл с конечным расширением .exe является программой; для чтения обычного PDF не требуется запускать такую программу.'},
    {id:'ai-upload',x:93.17,y:77.08,title:'Список участников в ИИ',prompt:'Нужно быстро подготовить отчёт. Можно ли вставить в публичный ИИ-чат список участников с телефонами?',options:['Сначала проверить допустимость сервиса и данных; использовать обезличенный пример или разрешённую среду.','Можно, если попросить ИИ никому не показывать сообщение.'],correct:0,explanation:'Просьба в промпте не определяет условия хранения и обработки данных сервисом. Не передавайте персональные сведения и внутренние материалы без предусмотренного основания и разрешения.'}
  ];
  const DIAG = [
    {id:'d1',module:'accounts',prompt:'«Сотрудник поддержки» просит код входа, чтобы разблокировать вашу учётную запись. Что делать?',options:['Продиктовать код, если собеседник знает ваше имя.','Не сообщать код; открыть официальный сервис и связаться с поддержкой самостоятельно.','Отправить только половину кода.'],correct:1},
    {id:'d2',module:'phishing',prompt:'Знакомый руководитель прислал голосовое: «Срочно отправь список участников, не звони». Как проверить просьбу?',options:['Довериться знакомому голосу.','Ответить в этом же чате и спросить, правда ли это он.','Проверить запрос через заранее известный независимый контакт.'],correct:2},
    {id:'d3',module:'data',prompt:'В таблице есть телефоны участников. Как дать доступ коллеге?',options:['Проверить необходимость передачи, убрать лишнее и открыть минимальный доступ конкретному получателю.','Выбрать «Всем по ссылке», чтобы было удобнее.','Опубликовать таблицу и потом удалить её.'],correct:0}
  ];
  const fresh = () => ({v:VERSION,profile:null,started:false,completed:[],scenarios:[],hazards:[],diagnostic:{answers:{},done:false},attempts:0,exam:null,result:null,reviewRequired:[],name:'',largeText:false,location:'home',lmsPendingResult:null});
  let state = fresh(), storageAvailable = true, lmsSaved = true, lmsInitFailed = false, lmsVersionPending = false, modalState = null, currentCheck = null, selectedProfile = null, toastTimer;
  if(LMS) { LMS.init(); lmsInitFailed=!LMS.isConnected()&&!!LMS.lastError(); }
  if(LMS&&LMS.isConnected()) {
    const saved=LMS.loadProgress();
    state=saved&&saved.v===VERSION?Object.assign(fresh(),saved):fresh();
    if(saved&&saved.v!==VERSION&&!LMS.resetResult()){lmsVersionPending=true;lmsSaved=false;}
  } else if(!lmsInitFailed) {
    try { const saved=JSON.parse(localStorage.getItem(KEY)||'null'); if(saved&&saved.v===VERSION) state=Object.assign(fresh(),saved); } catch (_) { storageAvailable=false; }
  }
  function normalize() {
    if(!PROFILE_IDS.includes(state.profile)){state.profile=null;state.started=false;}
    for(const key of ['completed','scenarios','hazards','reviewRequired']) if(!Array.isArray(state[key])) state[key]=[];
    state.completed=[...new Set(state.completed.filter(id=>REQUIRED.includes(id)))];
    state.scenarios=[...new Set(state.scenarios.filter(id=>D.scenarios.some(s=>s.id===id)))];
    state.hazards=[...new Set(state.hazards.filter(id=>HAZARDS.some(h=>h.id===id)))];
    state.reviewRequired=[...new Set(state.reviewRequired.filter(id=>REQUIRED.includes(id)))];
    if(!state.diagnostic||!state.diagnostic.answers)state.diagnostic={answers:{},done:false};
    state.name=String(state.name||'').slice(0,120);state.attempts=Math.max(0,Number(state.attempts)||0);
    if(state.exam&&(!Array.isArray(state.exam.ids)||state.exam.ids.length!==12||state.exam.ids.some(id=>!A.questionBank.some(q=>q.id===id))))state.exam=null;
    if(state.exam){state.exam.answers=state.exam.answers||{};state.exam.index=Math.max(0,Math.min(11,Number(state.exam.index)||0));}
    if(state.result&&state.result.profile!==state.profile)state.result=null;
  }
  normalize();
  document.documentElement.classList.toggle('text-large',!!state.largeText);
  document.getElementById('text-size').setAttribute('aria-pressed',String(!!state.largeText));
  function save() {
    if(lmsVersionPending){lmsSaved=false;return false;}
    if(LMS&&LMS.isConnected()) lmsSaved=LMS.saveProgress(state);
    else if(!lmsInitFailed){try { localStorage.setItem(KEY,JSON.stringify(state)); } catch(_){storageAvailable=false;}}
  }
  function announce(text){document.getElementById('announcer').textContent=text;}
  function toast(text){const el=document.getElementById('toast');el.textContent=text;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{el.hidden=true;},4500);}
  function profile(){return D.profiles.find(p=>p.id===state.profile)||D.profiles[0];}
  function lesson(id){return id==='profile'?Object.assign({},profile(),{id:'profile',shortTitle:profile().title,eyebrow:'Ваш профиль',title:profile().title,summary:profile().subtitle,goal:'Применить общие правила к выбранному направлению занятий.'}):D.modules.find(m=>m.id===id);}
  function progress(){return Math.round((state.completed.length+state.hazards.length+state.scenarios.length+(state.result&&state.result.passed?1:0))/(REQUIRED.length+HAZARDS.length+D.scenarios.length+1)*100);}
  function criticalCount(){return A.criticalIds.length+(A.profileCriticalIds[state.profile]?1:0);}
  function allStudied(){return REQUIRED.every(id=>state.completed.includes(id))&&HAZARDS.every(h=>state.hazards.includes(h.id))&&D.scenarios.every(s=>state.scenarios.includes(s.id));}
  function canExam(){return !lmsVersionPending&&state.started&&allStudied()&&state.reviewRequired.length===0;}
  function nextLesson(){return REQUIRED.find(id=>!state.completed.includes(id))||REQUIRED[0];}
  function nextRoute(){if(!state.started)return 'home';if(state.exam)return 'exam';if(state.result&&state.result.passed)return 'result';if(state.reviewRequired.length)return 'learn/'+state.reviewRequired[0];if(state.completed.length<REQUIRED.length)return 'learn/'+nextLesson();if(state.hazards.length<5||state.scenarios.length<4)return 'practice';return 'exam';}
  function deviceNote(){
    const text=LMS&&LMS.isConnected()?(lmsSaved&&!state.lmsPendingResult?'СДО подключена. Сохранение прогресса подтверждено.':'СДО не подтвердила сохранение прогресса или результата. Повторите отправку и сообщите преподавателю.'):(lmsInitFailed?'Не удалось открыть сессию СДО. Результат не будет передан: обратитесь к преподавателю.':storageAvailable?'Прогресс сохраняется в этом браузере. Можно сделать паузу и вернуться.':'Браузер не сохраняет прогресс. Не закрывайте страницу до завершения.');
    return '<div class="device-note">'+icon(LMS&&LMS.isConnected()?'check':'monitor')+'<span>'+esc(text)+'</span></div>';
  }
  function go(route){if(location.hash.slice(1)===route){render();window.scrollTo({top:0,behavior:'instant'});}else location.hash=route;}
  function closeModal(){modal.close();modalState=null;}
  function openModal(html){document.getElementById('modal-content').innerHTML=html;if(!modal.open)modal.showModal();document.getElementById('modal-content').scrollTop=0;}
  function modalHeading(kicker,title,subtitle=''){return '<div class="eyebrow modal-eyebrow">'+esc(kicker)+'</div><h2 class="modal-title" id="modal-title">'+esc(title)+'</h2>'+(subtitle?'<p class="modal-subtitle">'+esc(subtitle)+'</p>':'');}
  function render(){
    const hash=location.hash.slice(1)||'home';state.location=hash;currentCheck=null;
    let [route,id]=hash.split('/');if(!['home','learn','practice','exam','result'].includes(route))route='home';
    document.querySelectorAll('[data-nav]').forEach(el=>{el.classList.toggle('active',el.dataset.nav===route);if(el.dataset.nav===route)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');});
    if(route!=='home'&&!state.started){renderGate(route);}
    else if(route==='learn')renderLesson(id||nextLesson());
    else if(route==='practice')renderPractice();
    else if(route==='exam')renderExam();
    else if(route==='result')renderResult();
    else renderHome();
    if(lmsVersionPending)main.insertAdjacentHTML('afterbegin','<div class="version-notice" role="alert"><strong>Основной блок курса обновлён: кибербезопасность</strong><p>СДО пока не подтвердила начало новой версии. Прежний зачёт не засчитывается за новые темы. Повторите подключение; при ошибке обратитесь к преподавателю.</p>'+btn('Повторить подключение','retry-version','button-outline button-small')+'</div>');
    main.focus({preventScroll:true});save();
  }
  function renderHome(){
    const hasProgress=state.started, cyber=D.modules.filter(m=>m.id!=='onsite');
    main.innerHTML=`<section class="home-hero"><div class="container"><div class="hero-grid"><div class="hero-copy">${chip(icon('shield')+' Кибербезопасность · обязательная основа','chip-white')}<h1>Безопасный старт<br><em>в цифровой среде</em></h1><p>Защитите аккаунты и данные. Распознавайте обман. Работайте с ИИ и цифровыми сервисами осознанно.</p><div class="actions">${btn(hasProgress?(state.result&&state.result.passed?'Посмотреть результат':'Продолжить обучение'):'Начать обучение',hasProgress?'resume':'start')}<a class="button button-outline" href="#program">Что внутри курса</a></div><div class="hero-note">${icon('clock')}<span>Около 35 минут · для учёбы, работы и повседневной жизни</span></div><div class="hero-stats"><div class="hero-stat"><strong>6 + 2</strong><span>тем в маршруте</span></div><div class="hero-stat"><strong>${HAZARDS.length+D.scenarios.length}</strong><span>цифровых ситуаций</span></div><div class="hero-stat"><strong>12</strong><span>вопросов на зачёте</span></div></div></div><div class="hero-art"><img src="assets/hero-cyber.svg" width="1200" height="850" alt="Цифровое рабочее пространство: защищённый аккаунт, сообщения и файлы"><div class="art-label label-top">${icon('lock')}<div><strong>Аккаунты под защитой</strong><span>Пароли, второй фактор и доступ</span></div></div><div class="art-label label-bottom">${icon('eye')}<div><strong>Пауза перед действием</strong><span>Проверьте запрос и источник</span></div></div></div></div></div></section><div class="container">${hasProgress?`<section class="intro-banner"><div class="mini-progress" style="--value:${progress()}"><span>${progress()}%</span></div><div class="banner-text"><h3>${state.result&&state.result.passed?'Цифровая основа закреплена':'Ваш маршрут сохранён'}</h3><p class="small muted">${esc(profile().title)} · ${state.completed.length} из ${REQUIRED.length} тем закреплено</p></div>${btn('Открыть мой маршрут','resume','button-outline')}</section>`:`<section class="intro-banner"><div class="round-icon green">${icon('compass')}</div><div class="banner-text"><h3>Цифровая основа для каждого</h3><p class="small muted">Шесть кибертем проходят все. Дополнительный урок учитывает ваши занятия в технопарке.</p></div>${btn('Выбрать направление','start','button-outline')}</section>`}<section class="section-space" id="program"><div class="section-heading"><div><p class="eyebrow">Главный обязательный блок</p><h2>Шесть навыков<br>кибербезопасности</h2></div><p>Короткие уроки, визуальные подсказки и решения, которые пригодятся каждый день.</p></div><div class="course-grid">${cyber.map(m=>`<button class="module-card" type="button" data-action="open-lesson" data-id="${m.id}"><div class="module-card-top"><span class="round-icon">${icon(m.icon)}</span><span class="time">${state.completed.includes(m.id)?'✓ Закреплено':m.minutes+' мин'}</span></div><h3>${esc(m.shortTitle)}</h3><p>${esc(m.summary)}</p></button>`).join('')}</div><section class="onsite-banner"><div class="round-icon">${icon('people')}</div><div><p class="eyebrow">Дополнение для очных занятий</p><h3>Безопасность в технопарке</h3><p>Краткие общие правила площадки и один урок по вашему направлению. Подробные правила доступны в справочнике.</p></div><div class="actions">${btn('На площадке','open-lesson','button-outline','data-id="onsite"')}${btn('Справочник','reference','button-link')}</div></section><div class="feature-strip"><div class="feature-card feature-blue"><span class="eyebrow">Визуальный кибертренажёр</span><h3>Пять цифровых<br>ловушек</h3><p>Письмо, запрос входа, облачная таблица, вложение и ИИ. Найдите риск и выберите безопасное действие.</p>${btn('Разобрать ситуации','practice','button-white button-small')}<span class="feature-symbol">${icon('scan')}</span></div><div class="feature-card feature-mint"><span class="eyebrow">Итоговая проверка</span><h3>Закрепите решения,<br>которые защищают</h3><p>Большинство вопросов — о кибербезопасности. После ошибки вернитесь к нужной теме и попробуйте снова.</p>${btn('Как устроен зачёт','exam','button-outline button-small')}<span class="feature-symbol">${icon('shield')}</span></div></div></section></div>`;
  }

  function renderGate(route){main.innerHTML='<div class="empty-state"><div class="round-icon">'+icon('compass')+'</div><p class="eyebrow" style="margin-top:24px">Настроим ваш маршрут</p><h1>С чего начинается<br>безопасность?</h1><p>Выберите направление занятий. Общая часть одинакова для всех, а дополнительный урок и вопросы будут соответствовать вашей задаче.</p>'+btn('Выбрать направление','start')+'<p class="small">Имя и регистрация для начала не нужны.</p></div>';}
  function openOnboarding(change=false){
    modalState={type:'profile',change};selectedProfile=state.profile||((new URLSearchParams(location.search).get('profile')||'general'));if(!PROFILE_IDS.includes(selectedProfile))selectedProfile='general';
    renderProfiles();
  }
  function renderProfiles(){
    openModal(modalHeading('Ваш учебный маршрут',modalState.change?'Изменить направление':'Какие занятия вас ждут?','Выберите наиболее близкий вариант. Все начнут с общих основ безопасности.')+'<div class="profile-grid" role="group" aria-label="Направление занятий">'+D.profiles.map(p=>'<button type="button" class="profile-option '+(selectedProfile===p.id?'selected':'')+'" aria-pressed="'+(selectedProfile===p.id)+'" data-action="select-profile" data-id="'+p.id+'">'+icon(p.icon)+'<strong>'+esc(p.title)+'</strong><span>'+esc(p.subtitle)+'</span></button>').join('')+'</div><div class="modal-actions"><span class="small muted">Можно изменить позже</span>'+btn(modalState.change?'Сохранить направление':'Продолжить','confirm-profile')+'</div><p class="modal-note">'+(modalState.change?'Общие темы и практика сохранятся. Профильный урок и зачёт нужно будет пройти для нового направления.':'Короткая самопроверка поможет выделить темы, которым стоит уделить больше внимания.')+'</p>');
  }
  function confirmLmsReset(){
    if(!LMS||!LMS.isConnected())return true;
    if(LMS.resetResult()){lmsVersionPending=false;return true;}
    lmsSaved=false;
    document.getElementById('lms-reset-error')?.remove();
    document.getElementById('modal-content').insertAdjacentHTML('afterbegin','<div id="lms-reset-error" class="feedback bad" role="alert"><strong>СДО не подтвердила сброс прежнего результата</strong><p>Текущий маршрут сохранён. Повторите действие после восстановления связи. Если ошибка повторяется, обратитесь к преподавателю.</p></div>');
    toast('Маршрут не изменён: СДО не подтвердила сброс. Повторите действие.');
    return false;
  }
  function resetCourse(){
    if(!confirmLmsReset())return false;
    const large=state.largeText;state=fresh();state.largeText=large;save();closeModal();go('home');toast('Можно начать новый маршрут');
    return true;
  }
  function confirmProfile(){
    const changed=state.profile!==selectedProfile, wasStarted=state.started;
    if(changed&&!confirmLmsReset())return false;
    state.profile=selectedProfile;state.started=true;
    if(changed){state.completed=state.completed.filter(id=>id!=='profile');state.exam=null;state.result=null;state.trainingResult=null;state.lmsPendingResult=null;state.attempts=0;state.reviewRequired=[];}
    save();
    if(wasStarted){closeModal();go('learn/profile');toast('Маршрут обновлён: '+profile().title);}
    else{modalState={type:'diagnostic',index:0};state.diagnostic={answers:{},done:false};renderDiagnostic();}
    return true;
  }
  function renderDiagnostic(){
    const index=modalState.index,q=DIAG[index];
    openModal(modalHeading('Самопроверка · '+(index+1)+' из 3','Что вы уже знаете?','Это не зачёт. Ответы помогут расставить акценты, а все важные темы останутся в маршруте.')+'<h3 style="line-height:1.5;margin:18px 0">'+esc(q.prompt)+'</h3><div class="choices">'+q.options.map((o,i)=>'<button type="button" class="choice" data-action="diagnostic-answer" data-value="'+i+'"><span class="choice-letter">'+String.fromCharCode(А_CODE+i)+'</span><span>'+esc(o)+'</span></button>').join('')+'</div><div class="modal-actions">'+btn('Пропустить самопроверку','skip-diagnostic','button-link')+'</div>');
  }
  const А_CODE=1040;
  function diagnosticAnswer(value){
    const q=DIAG[modalState.index];state.diagnostic.answers[q.id]=Number(value);save();
    if(modalState.index<2){modalState.index++;renderDiagnostic();}
    else{state.diagnostic.done=true;save();const misses=DIAG.filter(q=>state.diagnostic.answers[q.id]!==q.correct);modalState={type:'diagnostic-summary'};
      openModal(modalHeading('Маршрут готов',misses.length?'Вы знаете, на что обратить внимание':'Хорошая отправная точка','Теперь закрепим решения на примерах. Общая часть обязательна для каждого участника.')+'<div class="diagnostic-summary"><h3>'+esc(profile().title)+'</h3><p>'+(misses.length?'Особое внимание уделите следующим темам:':'В трёх вводных ситуациях вы выбрали безопасные действия. Впереди — подробности и практика.')+'</p><div class="attention-list">'+misses.map(q=>chip(esc(lesson(q.module).shortTitle))).join('')+'</div></div>'+btn('Начать первый урок','begin-lessons'));
    }
  }
  function sidebar(current){return '<aside class="course-sidebar" aria-label="Маршрут курса"><div class="mobile-course-title"><span>Ваш маршрут · '+state.completed.length+' из '+REQUIRED.length+' тем</span><button class="button-link" type="button" data-action="change-profile">Направление</button></div><div class="sidebar-label">Ваш маршрут</div><nav class="lesson-list">'+REQUIRED.map((id,i)=>{const m=lesson(id);return (i===0?'<span class="lesson-group-label">Кибербезопасность</span>':i===6?'<span class="lesson-group-label">Практика в технопарке</span>':'')+'<a href="#learn/'+id+'" class="lesson-link '+(current===id?'active ':'')+(state.completed.includes(id)?'done':'')+'" '+(current===id?'aria-current="step"':'')+'><span class="lesson-indicator">'+(state.completed.includes(id)?icon('check'):(i+1))+'</span><span>'+esc(m.shortTitle)+'</span></a>';}).join('')+'<a class="lesson-link" href="#practice"><span class="lesson-indicator">'+icon('scan')+'</span><span>Кибертренажёр</span></a><a class="lesson-link" href="#exam"><span class="lesson-indicator">'+icon(state.result&&state.result.passed?'award':'lock')+'</span><span>Итоговый зачёт</span></a></nav><div class="sidebar-progress"><div class="progress-label"><span>Общий прогресс</span><span>'+progress()+'%</span></div><div class="progress-bar"><span style="width:'+progress()+'%"></span></div></div><div class="sidebar-profile"><span class="muted">Ваше направление</span><strong>'+esc(profile().title)+'</strong>'+btn('Изменить','change-profile','button-link')+'</div></aside>';}

  function renderLesson(id){
    if(!REQUIRED.includes(id))id=nextLesson();const m=lesson(id);currentCheck={id,selected:null,correct:false};
    const idx=REQUIRED.indexOf(id),needsReview=state.reviewRequired.includes(id);
    main.innerHTML='<div class="learning-layout">'+sidebar(id)+'<article class="lesson-main"><header class="lesson-head"><div><p class="eyebrow">Тема '+(idx+1)+' из '+REQUIRED.length+' · '+(m.minutes||4)+' минуты</p><h1>'+esc(m.title)+'</h1><p>'+esc(m.summary||m.subtitle)+'</p></div><span class="round-icon">'+icon(m.icon)+'</span></header>'+(needsReview?'<div class="gate-reminder"><strong>Тема для повторения</strong><br>В зачёте возникла ошибка по этой теме. Прочитайте пояснения и снова ответьте на вопрос ниже.</div>':'')+'<p class="lesson-intro">'+esc(m.goal)+'</p>'+(id==='onsite'?'<div class="reference-callout"><p>Подробные темы: начало работы, рабочее место, электричество, эвакуация, помощь и завершение занятия.</p>'+btn('Открыть справочник площадки','reference','button-outline button-small')+'</div>':'')+(LESSON_VISUALS[id]?'<div class="lesson-visual" aria-hidden="true"><img src="'+LESSON_VISUALS[id]+'" alt="" width="1000" height="260"></div>':'')+'<div class="lesson-content-grid">'+m.sections.map(s=>'<section class="content-card"><h2>'+esc(s.title)+'</h2><p>'+esc(s.text)+'</p>'+(s.bullets?'<ul>'+s.bullets.map(b=>'<li>'+esc(b)+'</li>').join('')+'</ul>':'')+'</section>').join('')+'</div><div class="takeaway">'+icon('shield')+'<div><strong>Главное действие</strong>'+esc(m.takeaway)+'</div></div><section class="check-card" id="lesson-check"><p class="eyebrow">Закрепим решение</p><h2>Как вы поступите?</h2><p class="question">'+esc(m.check.prompt)+'</p><div class="choices" id="lesson-choices">'+checkChoices(m.check,'lesson-answer')+'</div><div id="lesson-feedback" aria-live="polite"></div></section><div class="lesson-bottom">'+(idx>0?'<a href="#learn/'+REQUIRED[idx-1]+'" class="button button-outline">Предыдущая тема</a>':'<a href="#home" class="button button-outline">Обзор курса</a>')+btn(state.completed.includes(id)&&!needsReview?'Тема уже закреплена':'Ответьте на вопрос выше','complete-lesson','button-primary','id="lesson-next" disabled')+'</div><details class="sources-inline"><summary>Источники к этой теме</summary>'+m.sources.map(url=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(sourceTitle(url))+'</a>').join('')+'</details>'+deviceNote()+'</article></div>';
  }
  function checkChoices(check,action){return check.options.map((o,i)=>'<button type="button" class="choice" data-action="'+action+'" data-value="'+i+'"><span class="choice-letter">'+String.fromCharCode(А_CODE+i)+'</span><span>'+esc(o.text)+'</span></button>').join('');}
  function answerLesson(value){
    if(!currentCheck||currentCheck.correct)return;const m=lesson(currentCheck.id),index=Number(value),option=m.check.options[index];if(!option)return;
    currentCheck.selected=index;currentCheck.correct=option.correct;
    document.querySelectorAll('#lesson-choices .choice').forEach((el,i)=>{el.classList.toggle('selected',i===index);el.classList.toggle('correct',i===index&&option.correct);el.classList.toggle('incorrect',i===index&&!option.correct);if(option.correct)el.disabled=true;});
    document.getElementById('lesson-feedback').innerHTML='<div class="feedback '+(option.correct?'good':'bad')+'"><strong>'+(option.correct?'Верное решение':'Попробуйте ещё раз')+'</strong>'+esc(option.feedback)+(option.correct?'<p>'+esc(m.check.explanation)+'</p>':'')+'</div>';
    const next=document.getElementById('lesson-next');if(option.correct){next.disabled=false;next.textContent=currentCheck.id==='profile'?'Перейти к практике':'Закрепить и продолжить';}announce(option.correct?'Верно. Можно продолжить.':'Разберите подсказку и выберите другой ответ.');
  }
  function completeLesson(){
    if(!currentCheck||!currentCheck.correct)return;const id=currentCheck.id;state.completed=[...new Set(state.completed.concat(id))];state.reviewRequired=state.reviewRequired.filter(x=>x!==id);save();
    if(state.reviewRequired.length)go('learn/'+state.reviewRequired[0]);else if(state.result&&!state.result.passed&&state.completed.length===REQUIRED.length){go('exam');}
    else{const idx=REQUIRED.indexOf(id);go(idx<REQUIRED.length-1?'learn/'+REQUIRED[idx+1]:'practice');}
    toast('Тема закреплена');
  }
  function renderPractice(){
    const total=HAZARDS.length+D.scenarios.length;
    main.innerHTML='<div class="container"><header class="page-title page-title-row"><div><p class="eyebrow">Практика кибербезопасности</p><h1>Остановитесь.<br>Проверьте. Решите.</h1><p>Исследуйте цифровое рабочее пространство и разберите ситуации. Здесь можно ошибиться, понять причину и выбрать безопасное действие.</p></div>'+chip(icon('check')+' '+(state.hazards.length+state.scenarios.length)+' из '+total+' разобрано',state.hazards.length+state.scenarios.length===total?'chip-green':'')+'</header><section class="practice-section"><div class="flex-between"><h2>Пять цифровых ловушек</h2>'+chip(state.hazards.length+' / '+HAZARDS.length)+'</div><p class="muted small" style="margin-top:10px">Нажмите метку или выберите ситуацию в списке. Это учебные примеры: ссылки не активны, настоящие пароли и коды вводить не нужно.</p><div class="scene-layout"><div class="scene-wrap"><img src="assets/cyber-desk.svg" width="1200" height="720" alt="Учебный экран: подозрительное письмо, запрос входа, общедоступная таблица, файл с расширением exe и загрузка данных в ИИ">'+HAZARDS.map((h,i)=>'<button class="hotspot '+(state.hazards.includes(h.id)?'done':'')+'" style="left:'+h.x+'%;top:'+h.y+'%" type="button" data-action="hazard" data-id="'+h.id+'" aria-label="'+esc(h.title)+(state.hazards.includes(h.id)?', разобрано':'')+'">'+(state.hazards.includes(h.id)?icon('check'):i+1)+'</button>').join('')+'</div><div class="scene-sidebar"><h3>Что требует проверки?</h3><p>Выберите риск и безопасный следующий шаг.</p><div class="hazard-list">'+HAZARDS.map((h,i)=>'<button type="button" data-action="hazard" data-id="'+h.id+'"><span class="hazard-dot '+(state.hazards.includes(h.id)?'done':'')+'">'+(state.hazards.includes(h.id)?icon('check'):i+1)+'</span><span>'+esc(h.title)+'</span></button>').join('')+'</div></div></div></section><section class="section-space"><div class="section-heading"><div><p class="eyebrow">Ситуации из учёбы и работы</p><h2>Когда решение<br>зависит от вас</h2></div><p>Срочная просьба, чужая ссылка, ошибка или ответ ИИ — выберите осознанное действие.</p></div><div class="case-grid">'+D.scenarios.map(s=>'<button type="button" class="case-card" data-action="scenario" data-id="'+s.id+'">'+chip(esc(s.tag))+'<h3>'+esc(s.title)+'</h3><p>'+esc(s.prompt)+'</p><div class="case-card-bottom"><span>'+(state.scenarios.includes(s.id)?'Ситуация разобрана':'Выбрать действие')+'</span>'+icon(state.scenarios.includes(s.id)?'check':'target')+'</div></button>').join('')+'</div><div class="intro-banner"><div class="round-icon green">'+icon('award')+'</div><div><h3>'+(allStudied()?'Вы готовы к итоговому зачёту':'Соберите весь учебный маршрут')+'</h3><p class="small muted">Для зачёта нужны '+REQUIRED.length+' тем и '+total+' практических ситуаций.</p></div><a href="#exam" class="button button-primary">К итоговому зачёту</a></div></section></div>';
  }

  function openPractice(type,id){
    const data=type==='hazard'?HAZARDS.find(h=>h.id===id):D.scenarios.find(s=>s.id===id);if(!data)return;modalState={type,id,correct:false};
    const check=type==='hazard'?{options:data.options.map((t,i)=>({text:t,correct:i===data.correct}))}:data;
    openModal(modalHeading(type==='hazard'?'Практика кибербезопасности':data.tag,data.title,data.prompt)+'<div class="choices" id="practice-choices">'+checkChoices(check,'practice-answer')+'</div><div id="practice-feedback" aria-live="polite"></div><div class="modal-actions">'+btn('Вернуться к практике','close-modal','button-outline')+btn('Закрепить решение','practice-complete','button-primary','id="practice-next" disabled')+'</div>');
  }
  function practiceAnswer(value){
    if(!modalState||modalState.correct)return;const index=Number(value),type=modalState.type;
    const data=type==='hazard'?HAZARDS.find(h=>h.id===modalState.id):D.scenarios.find(s=>s.id===modalState.id);if(!data)return;
    const correct=type==='hazard'?index===data.correct:!!data.options[index]?.correct;
    const feedback=type==='hazard'?data.explanation:data.options[index]?.feedback;modalState.correct=correct;
    document.querySelectorAll('#practice-choices .choice').forEach((el,i)=>{el.classList.toggle('correct',i===index&&correct);el.classList.toggle('incorrect',i===index&&!correct);el.classList.toggle('selected',i===index);if(correct)el.disabled=true;});
    document.getElementById('practice-feedback').innerHTML='<div class="feedback '+(correct?'good':'bad')+'"><strong>'+(correct?'Безопасное решение':'Есть более безопасное действие')+'</strong>'+esc(feedback)+(correct&&type==='scenario'?'<p>'+esc(data.explanation)+'</p>':'')+'</div>';
    document.getElementById('practice-next').disabled=!correct;
  }
  function completePractice(){if(!modalState||!modalState.correct)return;const key=modalState.type==='hazard'?'hazards':'scenarios';state[key]=[...new Set(state[key].concat(modalState.id))];save();closeModal();renderPractice();toast('Решение закреплено');}
  function examQuestions(){if(!state.exam)return[];return state.exam.ids.map(id=>{const q=A.questionBank.find(x=>x.id===id);const order=state.exam.optionOrders?.[id];return Object.assign({},q,{options:order?order.map(oid=>q.options.find(o=>o.id===oid)).filter(Boolean):q.options});});}
  function requirement(done,label,count,href){return '<div class="requirement '+(done?'complete':'')+'"><span class="requirement-label">'+icon(done?'check':'lock')+'<span>'+label+'</span></span>'+(done?'<span>'+count+'</span>':'<a href="'+href+'">'+count+'</a>')+'</div>';}
  function renderExam(){
    if(state.exam){renderExamQuestion();return;}
    const passed=state.result&&state.result.passed;
    main.innerHTML='<div class="exam-layout"><section class="exam-panel"><div class="round-icon">'+icon(passed?'award':'target')+'</div><p class="eyebrow" style="margin-top:25px">Итоговая проверка</p><h1>'+(passed?'Модуль уже пройден':'Проверьте свои решения')+'</h1><p>'+(passed?'Можно вернуться к результату или пройти тренировку ещё раз. Успешный результат сохраняется.':'Большинство вопросов — о кибербезопасности. Дополнительное направление: '+esc(profile().title)+'. Выбирайте действие, которое сохраняет безопасность.')+'</p><div class="exam-rules"><div class="exam-rule"><strong>12</strong><span>ситуационных вопросов</span></div><div class="exam-rule"><strong>80%</strong><span>минимальный результат</span></div><div class="exam-rule"><strong>'+criticalCount()+' из '+criticalCount()+'</strong><span>ключевых ответов верно</span></div></div><p class="small muted">'+(state.profile==='general'?10:8)+' из 12 вопросов посвящены кибербезопасности. Можно возвращаться к вопросам; жёсткого таймера нет. Разбор появится после завершения попытки.</p><div class="requirements">'+requirement(state.completed.length===REQUIRED.length,'Учебные темы',state.completed.length+' / '+REQUIRED.length,'#learn/'+nextLesson())+requirement(state.hazards.length===5,'Цифровые ловушки',state.hazards.length+' / 5','#practice')+requirement(state.scenarios.length===4,'Практические ситуации',state.scenarios.length+' / 4','#practice')+'</div>'+(state.reviewRequired.length?'<div class="gate-reminder"><strong>Сначала — адресное повторение</strong><p>Повторите темы, в которых были ошибки. После мини-проверки новая попытка станет доступна.</p><div class="attention-list">'+state.reviewRequired.map(id=>'<a class="chip" href="#learn/'+id+'">'+esc(lesson(id).shortTitle)+'</a>').join('')+'</div></div>':'')+(state.attempts>=2&&!passed?'<p class="pause-warning">Если одни и те же ситуации вызывают затруднения, обсудите их с преподавателем перед новой попыткой.</p>':'')+'<div class="actions" style="margin-top:25px">'+(passed?'<a class="button button-primary" href="#result">Мой результат</a>'+btn('Потренироваться ещё раз','start-exam','button-outline'):btn(state.attempts?'Начать новую попытку':'Начать зачёт','start-exam','button-primary',canExam()?'':'disabled'))+(!canExam()&&!passed?'<a href="#'+nextRoute()+'" class="button button-outline">Продолжить маршрут</a>':'')+'</div>'+deviceNote()+'<p class="pause-warning">Это учебный зачёт. Практическая работа на оборудовании начинается по установленному порядку площадки и с разрешения преподавателя.</p></section></div>';
  }
  function startExam(){
    if(!canExam())return;const qs=A.buildExam(state.profile,state.attempts+1);state.exam={ids:qs.map(q=>q.id),optionOrders:Object.fromEntries(qs.map(q=>[q.id,q.options.map(o=>o.id)])),answers:{},index:0,startedAt:new Date().toISOString()};state.attempts++;save();renderExamQuestion();
  }
  function renderExamQuestion(){
    const qs=examQuestions(),index=state.exam.index,q=qs[index],answer=state.exam.answers[q.id],answered=Object.keys(state.exam.answers).filter(id=>qs.some(x=>x.id===id&&x.options.some(o=>o.id===state.exam.answers[id]))).length;
    main.innerHTML='<div class="exam-layout"><section class="exam-panel"><div class="exam-top"><span class="eyebrow">Зачёт · попытка '+state.attempts+'</span>'+chip(esc(profile().title))+'</div><div class="progress-label"><span>Ответов: '+answered+' из 12</span><span>'+Math.round(answered/12*100)+'%</span></div><div class="progress-bar"><span style="width:'+(answered/12*100)+'%"></span></div><nav class="question-nav" aria-label="Вопросы зачёта">'+qs.map((v,i)=>'<button type="button" class="'+(state.exam.answers[v.id]?'answered ':'')+(i===index?'current':'')+'" data-action="exam-jump" data-value="'+i+'" aria-label="Вопрос '+(i+1)+(state.exam.answers[v.id]?', ответ выбран':'')+'" '+(i===index?'aria-current="step"':'')+'>'+(i+1)+'</button>').join('')+'</nav><div class="exam-question">'+(q.critical?chip(icon('shield')+' Ключевое правило','chip-amber'):chip('Вопрос '+(index+1)+' из 12'))+'<h2 tabindex="-1" id="exam-question-title">'+esc(q.prompt)+'</h2><div class="choices" role="group" aria-label="Варианты ответа">'+q.options.map((o,i)=>'<button type="button" class="choice '+(answer===o.id?'selected':'')+'" data-action="exam-answer" data-id="'+o.id+'" aria-pressed="'+(answer===o.id)+'"><span class="choice-letter">'+String.fromCharCode(А_CODE+i)+'</span><span>'+esc(o.text)+'</span></button>').join('')+'</div></div><div class="exam-controls">'+btn('Назад','exam-prev','button-outline',index===0?'disabled':'')+(index<11?btn('Следующий вопрос','exam-next','button-primary',answer?'':'disabled'):btn('Завершить зачёт','submit-exam','button-primary',answered===12?'':'disabled'))+'</div>'+(index===11&&answered<12?'<p class="pause-warning">Остались вопросы без ответа. Выберите их в списке сверху.</p>':'')+'<p class="pause-warning">Ответы сохраняются при выборе. Можно сделать паузу и продолжить в этом браузере.</p></section></div>';
    announce('Вопрос '+(index+1)+' из 12');
  }
  function submitExam(){
    if(!state.exam)return;const qs=examQuestions();if(qs.some(q=>!q.options.some(o=>o.id===state.exam.answers[q.id])))return;
    const result=A.gradeExam(qs,state.exam.answers),previousPassed=state.result&&state.result.passed;
    const record={profile:state.profile,date:new Date().toISOString(),score:result.score,correct:result.correct,total:result.total,answered:result.answered,passed:result.passed,criticalTotal:result.criticalTotal,criticalCorrect:result.criticalCorrect,criticalMisses:result.criticalMisses.map(q=>q.id),mistakes:result.mistakes.map(q=>q.id),questionIds:qs.map(q=>q.id)};
    state.exam=null;
    if(previousPassed&&!result.passed){state.trainingResult=record;toast('Тренировка завершена. Ваш предыдущий зачёт сохранён.');}
    else{state.result=record;state.trainingResult=null;state.reviewRequired=result.passed?[]:[...new Set(result.mistakes.map(q=>q.moduleId))];}
    if(LMS&&LMS.isConnected()){const ok=LMS.recordResult(result);state.lmsPendingResult=ok?null:record;if(!ok)toast('СДО не подтвердила зачёт. Можно повторить отправку на странице результата.');}
    save();go('result');
  }
  function renderResult(){
    if(!state.result){go('exam');return;}const r=state.result,misses=r.mistakes.map(id=>A.questionBank.find(q=>q.id===id)).filter(Boolean);
    main.innerHTML='<div class="exam-layout">'+(state.lmsPendingResult?'<div class="feedback bad"><strong>Запись результата не подтверждена СДО</strong><p>Ваш результат виден здесь. Повторите отправку; при повторной ошибке сохраните личную копию и обратитесь к преподавателю.</p>'+btn('Повторить отправку в СДО','retry-lms','button-outline button-small')+'</div>':'')+'<header class="result-hero '+(r.passed?'':'fail')+'"><div class="score-ring" style="--score:'+r.score+'"><div class="score-inner"><strong>'+r.score+'%</strong><span>результат</span></div></div><div><p class="eyebrow" style="color:#cee0ff">'+(r.passed?'Учебный модуль пройден':'Разберём и закрепим')+'</p><h1>'+(r.passed?'Вы готовы к следующему шагу':'Ещё немного практики')+'</h1><p>'+(r.passed?'Вы закрепили цифровые навыки и правила своего направления. Применяйте их в учёбе и работе; при сомнении сделайте паузу и проверьте запрос.':'Посмотрите объяснения и повторите отмеченные темы. После этого откроется новая попытка.')+'</p></div></header><div class="result-grid"><div class="result-metric"><strong>'+r.correct+' / '+r.total+'</strong><span>верных ответов</span></div><div class="result-metric"><strong>'+r.criticalCorrect+' / '+r.criticalTotal+'</strong><span>ключевых ответов</span></div><div class="result-metric"><strong>'+formatDate(r.date)+'</strong><span>дата прохождения</span></div></div>'+(state.trainingResult?'<div class="feedback info"><strong>Последняя тренировка: '+state.trainingResult.score+'%</strong>Успешный зачёт выше сохранён. Вернитесь к урокам, если хотите ещё раз разобрать материал.</div>':'')+'<section class="content-card" style="margin-top:22px"><h2>'+esc(profile().title)+'</h2><p>'+ (r.passed?'Сохраните результат и памятку. Имя можно добавить для своей копии; на общедоступной странице оно не отправляется преподавателю.':'Для зачёта нужны минимум 80% и верные ответы на все ключевые вопросы.')+'</p>'+(r.passed?'<label class="field-label">Имя для вашей копии результата <span class="muted">(необязательно)</span><input type="text" class="text-input" id="learner-name" maxlength="120" autocomplete="name" placeholder="Как к вам обращаться" value="'+esc(state.name)+'"></label><div class="actions result-actions">'+btn(icon('download')+' Сохранить результат','download-result')+btn('Распечатать','print-result','button-outline')+btn('Моя памятка','guide','button-outline')+'</div>':'<div class="actions" style="margin-top:20px">'+(state.reviewRequired.length?'<a class="button button-primary" href="#learn/'+state.reviewRequired[0]+'">Повторить нужные темы</a>':'<a class="button button-primary" href="#exam">Новая попытка</a>')+'</div>')+deviceNote()+'</section>'+(!r.passed&&r.criticalMisses.length?'<div class="feedback bad"><strong>Не закреплены ключевые правила</strong>Высокий общий балл не заменяет правильного решения в критической ситуации. Повторите отмеченные темы.</div>':'')+(misses.length?'<section class="content-card" style="margin-top:22px"><h2>Разбор ваших ответов</h2>'+misses.map(q=>'<div class="review-item">'+chip(q.critical?'Ключевое правило':esc(lesson(q.moduleId)?.shortTitle||'Повторение'),q.critical?'chip-amber':'')+'<h3>'+esc(q.prompt)+'</h3><div class="review-answer">'+esc(q.options.find(o=>o.id===q.correctId)?.text)+'</div><p>'+esc(q.explanation)+'</p><a class="button button-soft button-small" href="#learn/'+q.moduleId+'">Вернуться к теме</a></div>').join('')+'</section>':'<div class="takeaway">'+icon('shield')+'<div><strong>Сохраните привычку</strong>Если действие непонятно или условия изменились — сделайте безопасную паузу и уточните порядок у преподавателя.</div></div>')+'<div class="actions" style="margin-top:24px"><a href="#home" class="button button-outline">Обзор курса</a><a href="#practice" class="button button-outline">Повторить практику</a></div></div>';
    const input=document.getElementById('learner-name');if(input)input.addEventListener('input',()=>{state.name=input.value.slice(0,120);save();});
  }
  function formatDate(date){return new Date(date).toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Europe/Moscow'});}
  function sourceTitle(url){if(url.includes('cisa.gov'))return 'CISA — рекомендации по кибербезопасности';if(url.includes('ncsc.gov.uk'))return 'NCSC — цифровая безопасность';if(url.includes('cbr.ru'))return 'Банк России — защита от мошенничества';if(url.includes('microsoft.com'))return 'Microsoft — безопасность аккаунтов и данных';if(url.includes('google.com'))return 'Google — безопасность и совместный доступ';if(url.includes('github.com'))return 'GitHub — защита данных и секретов';if(url.includes('mchs.gov.ru'))return url.includes('5790783')?'МЧС России — вызов экстренных служб':url.includes('pozhar')?'МЧС России — пожар в общественном месте':'МЧС России — правила безопасности';if(url.includes('formlabs'))return 'Formlabs — безопасная работа с фотополимерами';if(url.includes('trotec'))return 'Trotec — безопасность лазерного оборудования';if(url.includes('meta.com'))return 'Meta — безопасность при использовании VR';if(url.includes('dji'))return 'DJI — безопасность аккумуляторов';return new URL(url).hostname;}
  function openGuide(){
    modalState={type:'guide'};const rules=[['Аккаунты','Для каждого важного сервиса — уникальный пароль в надёжном менеджере или ключ доступа, если он поддерживается. Включите второй фактор; не сообщайте коды и не подтверждайте чужой вход.'],['Сообщения и QR','Сделайте паузу перед срочным запросом. Открывайте нужный сервис самостоятельно и проверяйте необычные просьбы через заранее известный независимый контакт.'],['Данные и доступ','Перед отправкой проверьте получателя, необходимость данных и права доступа. Закрытые документы, пароли и ключи не должны попадать в общедоступные ссылки и репозитории.'],['Устройства и файлы','Устанавливайте обновления. Берите программы из проверенного источника и по правилам организации. Не запускайте неожиданные вложения; блокируйте экран, когда отходите.'],['ИИ и нейросети','Проверяйте допустимость сервиса и данных. Используйте обезличенные примеры. Сверяйте важные факты с первоисточниками; внешняя инструкция внутри файла не даёт разрешения на действия.'],['Если ошиблись','Прекратите подозрительное действие и сообщите ответственному по известному каналу. Если передали пароль — восстановите защиту через официальный сервис с доверенного устройства. Если запустили файл — обратитесь к ИТ; не пытайтесь скрыть или самостоятельно очистить следы.'],['На очной площадке','Уточните ответственного, выход и разрешённые действия. Не трогайте опасные части оборудования; при тревоге следуйте порядку эвакуации. При пожаре или угрозе жизни — 112.']];
    openModal(modalHeading('Сохраните привычку','Памятка по кибербезопасности','Семь коротких ориентиров для учёбы, работы и занятий в технопарке.')+'<ul class="checklist">'+rules.map(([a,b])=>'<li>'+icon('check')+'<div><strong>'+esc(a)+'</strong><br>'+esc(b)+'</div></li>').join('')+'</ul>'+(state.started?'<div class="takeaway">'+icon('shield')+'<div><strong>'+esc(profile().title)+'</strong>'+esc(profile().takeaway)+'</div></div>':'')+'<div class="modal-actions">'+btn('Распечатать памятку','print-guide','button-primary')+btn('Закрыть','close-modal','button-outline')+'</div>');
  }

  function openAbout(){
    modalState={type:'about'};const urls=[...new Set(D.modules.flatMap(m=>m.sources).concat(D.profiles.flatMap(p=>p.sources),(D.referenceModules||[]).flatMap(m=>m.sources)))];
    openModal(modalHeading('О модуле','Кибербезопасность и безопасный старт','Разработчик — Технопарк РГСУ. Версия '+VERSION+'.')+'<p>Главная часть — шесть обязательных тем кибербезопасности: аккаунты, фишинг, данные, устройства, ИИ и действия при ошибке. После них — краткая безопасность на площадке и профильный урок. Подробные физические темы сохранены в справочнике.</p><div class="teacher-row"><h3>Что означает результат</h3><p>«Модуль пройден» — результат учебной самопроверки. Он не подтверждает официальный допуск к оборудованию и не заменяет предусмотренные организацией инструктажи.</p></div><div class="teacher-row"><h3>Доступность</h3><p>Все задания доступны с клавиатуры. Сцена имеет текстовый список. Кнопка «Аа» увеличивает текст. Таймера и обязательного звука нет; системное снижение анимации учитывается.</p></div><div class="teacher-row"><h3>Сохранение данных</h3><p>На GitHub Pages прогресс и введённое имя хранятся только в этом браузере. Центральной ведомости и проверки личности на этой странице нет. При запуске SCORM-пакета из СДО прогресс и результат передаются в неё. Аналитика и рекламные сервисы не используются.</p></div><details class="sources-details"><summary>Первичные источники и материалы</summary><p>Материалы опираются на первичные рекомендации по кибербезопасности, материалы Банка России, МЧС России и производителей. Контакты ИТ-поддержки и правила конкретной площадки уточняет организатор курса.</p><div class="source-list">'+urls.map(u=>'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer"><strong>'+esc(sourceTitle(u))+'</strong><span>'+esc(new URL(u).hostname)+'</span></a>').join('')+'</div></details><details class="sources-details"><summary>Небольшой словарь</summary><dl class="glossary">'+D.glossary.map(g=>'<dt>'+esc(g.term)+'</dt><dd>'+esc(g.meaning)+'</dd>').join('')+'</dl></details><div class="modal-actions">'+btn('Вернуться к курсу','close-modal')+'</div>');
  }
  function openReference(){
    modalState={type:'reference'};
    openModal(modalHeading('Справочник очной площадки','Безопасная работа в технопарке','Подробные материалы к краткой обязательной теме «На площадке». Вернитесь к ним перед конкретной работой.')+(D.referenceModules||[]).map(m=>'<details class="reference-topic"><summary>'+esc(m.title)+'</summary>'+(LESSON_VISUALS[m.id]?'<img class="reference-visual" src="'+LESSON_VISUALS[m.id]+'" alt="" width="1000" height="260">':'')+m.sections.map(section=>'<section><h3>'+esc(section.title)+'</h3><p>'+esc(section.text)+'</p>'+(section.bullets?'<ul>'+section.bullets.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'')+'</section>').join('')+'<div class="takeaway"><strong>'+esc(m.takeaway)+'</strong></div><div class="reference-sources">'+m.sources.map(u=>'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(sourceTitle(u))+'</a>').join('')+'</div></details>').join('')+'<div class="modal-actions">'+btn('Вернуться к курсу','close-modal')+'</div>');
  }
  function retryVersion(){
    if(!lmsVersionPending)return;
    if(LMS&&LMS.isConnected()&&LMS.resetResult()){lmsVersionPending=false;lmsSaved=true;save();render();toast('Новая версия готова к прохождению');}
    else{lmsSaved=false;toast('СДО пока не подтвердила новую версию. Обратитесь к преподавателю.');}
  }
  function openTeacher(){
    modalState={type:'teacher'};
    openModal(modalHeading('Для преподавателя','Включите модуль в программу','Материалы для повторного использования в курсах, проектной работе и СДО.')+'<div class="teacher-row"><h3>Как встроить в обучение</h3><p>Разместите как «Модуль 0. Кибербезопасность и безопасный старт». Предусмотрите около 35 минут: шесть обязательных кибертем, краткая тема площадки, профильный урок, девять цифровых ситуаций и итоговые 12 вопросов. В экзамене 8 из 12 вопросов — по кибербезопасности (10 в общем профиле).</p></div><div class="teacher-row"><h3>Результаты в вашей СДО</h3><p>Скачайте SCORM 1.2 и загрузите как SCORM-элемент. Пакет передаёт балл, статус зачёта и прогресс. Перед назначением группе проверьте запуск, повторный вход и передачу результата в вашей системе.</p><div class="actions">'+btn(icon('download')+' Скачать SCORM 1.2','download-scorm','button-primary button-small')+'</div><p class="small" id="package-status" role="status" style="margin-top:12px"></p></div><div class="teacher-row"><h3>Сохранить HTML</h3><p>Одна автономная HTML-страница содержит уроки, иллюстрации, тренажёр и тест. Её можно открыть без подключения к интернету. Внешние ссылки на источники потребуют сети.</p><div class="actions">'+(window.SAFETY_STANDALONE?'<span class="small muted">Вы уже открыли автономную HTML-версию.</span>':'<a class="button button-outline button-small" href="course.html" download="RGSU-Safety-Course.html">'+icon('download')+' Скачать HTML</a>')+'</div></div><div class="teacher-row"><h3>Перед использованием на площадке</h3><p>Назовите официальный канал ИТ-поддержки, разрешённые сервисы, порядок передачи данных и сообщения об инциденте. Для очных занятий покажите выходы и место сбора, представьте ответственного и уточните инструкции по оборудованию. Версия 2 требует изучения нового основного блока; зачёт прежней версии автоматически не переносится.</p></div><div class="teacher-row"><h3>Правило зачёта</h3><p>Не менее 80% и все ключевые ответы верны: 5 в общем профиле, 6 в специальных. После неудачной попытки слушатель повторяет темы ошибок. При смене направления профильный урок и зачёт выполняются заново.</p></div><div class="modal-actions">'+btn('Закрыть','close-modal','button-outline')+btn('Сбросить мой прогресс','confirm-reset','button-danger button-small')+'</div>');
  }
  function resultDocument(){const r=state.result;if(!r||!r.passed)return '';return '<div class="print-brand">РГСУ · ТЕХНОПАРК</div><h1>Результат учебного модуля</h1><h2>«Кибербезопасность и безопасный старт»</h2><p class="print-name">'+esc(state.name||'Слушатель')+'</p><div class="print-score">'+r.score+'% · Модуль пройден</div><div class="print-row"><span>Направление</span><strong>'+esc(profile().title)+'</strong></div><div class="print-row"><span>Правильные ответы</span><strong>'+r.correct+' из '+r.total+'</strong></div><div class="print-row"><span>Ключевые правила</span><strong>'+r.criticalCorrect+' из '+r.criticalTotal+'</strong></div><div class="print-row"><span>Дата</span><strong>'+formatDate(r.date)+'</strong></div><div class="print-row"><span>Версия модуля</span><strong>'+VERSION+'</strong></div><p class="print-note">Учебная самопроверка. Эта копия не подтверждает личность слушателя и не является документом об официальном инструктаже, квалификации или допуске к оборудованию. '+(LMS&&LMS.isConnected()?'Передачу результата следует проверить в журнале СДО организации.':'Результат сформирован в браузере слушателя; централизованная проверка на GitHub Pages не выполняется.')+'</p><p class="print-note">Разработчик — Технопарк РГСУ<br>Российский государственный социальный университет</p>';}
  function printContent(html){if(!html)return;document.getElementById('print-area').innerHTML=html;document.getElementById('print-area').setAttribute('aria-hidden','false');if(modal.open)closeModal();window.print();}
  function downloadResult(){const html=resultDocument();if(!html)return;const css='body{font:16px/1.65 Arial,sans-serif;color:#172c4c;max-width:800px;margin:50px auto;padding:0 30px}h1,h2{color:#082567}.print-brand{font-weight:bold;border-bottom:2px solid #082567;padding-bottom:15px}.print-score{font-size:32px;color:#082567;margin:25px 0}.print-row{display:flex;justify-content:space-between;gap:30px;border-bottom:1px solid #ddd;padding:12px 0}.print-note{font-size:13px;color:#61718a;margin-top:25px}.print-name{font-size:24px;font-weight:bold}@media print{body{margin:0}}';download(new Blob(['<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Результат — Технопарк РГСУ</title><style>'+css+'</style><body>'+html+'</body></html>'],{type:'text/html;charset=utf-8'}),'RGSU-Safety-Result.html');}
  function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);}
  window.SafetyDownload=download;
  document.addEventListener('click',async e=>{
    const el=e.target.closest('[data-action]');if(!el||el.disabled)return;const act=el.dataset.action,id=el.dataset.id,value=el.dataset.value;
    if(act==='start')openOnboarding();
    else if(act==='resume')go(nextRoute());
    else if(act==='open-lesson'){if(state.started)go('learn/'+id);else openOnboarding();}
    else if(act==='change-profile')openOnboarding(true);
    else if(act==='select-profile'){selectedProfile=id;renderProfiles();document.querySelector('[data-action="select-profile"][data-id="'+id+'"]')?.focus();}
    else if(act==='confirm-profile')confirmProfile();
    else if(act==='diagnostic-answer')diagnosticAnswer(value);
    else if(act==='skip-diagnostic'||act==='begin-lessons'){closeModal();go('learn/'+REQUIRED[0]);}
    else if(act==='close-modal')closeModal();
    else if(act==='lesson-answer')answerLesson(value);
    else if(act==='complete-lesson')completeLesson();
    else if(act==='practice')go('practice');
    else if(act==='exam')go('exam');
    else if(act==='hazard'||act==='scenario')openPractice(act,id);
    else if(act==='practice-answer')practiceAnswer(value);
    else if(act==='practice-complete')completePractice();
    else if(act==='start-exam')startExam();
    else if(act==='exam-answer'){const q=examQuestions()[state.exam.index];if(q.options.some(o=>o.id===id)){state.exam.answers[q.id]=id;save();renderExamQuestion();document.querySelector('[data-action="exam-answer"][data-id="'+id+'"]')?.focus();}}
    else if(act==='exam-jump'){state.exam.index=Number(value);save();renderExamQuestion();document.getElementById('exam-question-title')?.focus({preventScroll:true});}
    else if(act==='exam-prev'||act==='exam-next'){state.exam.index=Math.max(0,Math.min(11,state.exam.index+(act==='exam-next'?1:-1)));save();renderExamQuestion();document.getElementById('exam-question-title')?.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});}
    else if(act==='submit-exam')submitExam();
    else if(act==='retry-lms'){const r=state.lmsPendingResult;if(r&&LMS&&LMS.isConnected()){const hydrated=Object.assign({},r,{mistakes:r.mistakes.map(id=>A.questionBank.find(q=>q.id===id)),criticalMisses:r.criticalMisses.map(id=>A.questionBank.find(q=>q.id===id))});if(LMS.recordResult(hydrated)){state.lmsPendingResult=null;toast('СДО подтвердила запись результата');}else toast('СДО пока не подтвердила запись. Сообщите преподавателю.');save();renderResult();}}
    else if(act==='guide')openGuide();
    else if(act==='about')openAbout();
    else if(act==='teacher')openTeacher();
    else if(act==='reference')openReference();
    else if(act==='retry-version')retryVersion();
    else if(act==='print-result')printContent(resultDocument());
    else if(act==='download-result')downloadResult();
    else if(act==='print-guide'){const content=document.querySelector('#modal-content .checklist')?.outerHTML||'';printContent('<div class="print-brand">Разработчик — Технопарк РГСУ</div><h1>Памятка по кибербезопасности</h1>'+content+(state.started?'<h2>'+esc(profile().title)+'</h2><p>'+esc(profile().takeaway)+'</p>':'')+'<p class="print-note">Памятка к учебному модулю. Практические действия выполняются по местной инструкции и с разрешения преподавателя.</p>');}
    else if(act==='confirm-reset'){modalState={type:'reset'};openModal(modalHeading('Начать заново','Сбросить прогресс?','Будут удалены ваши локальные ответы, результаты попыток и выбранное направление. В СДО также будет запрошен сброс состояния этого модуля.')+'<div class="modal-actions">'+btn('Сохранить прогресс','close-modal','button-outline')+btn('Сбросить','reset','button-danger')+'</div>');}
    else if(act==='reset')resetCourse();
    else if(act==='download-scorm'){const status=document.getElementById('package-status');el.disabled=true;status.textContent='Готовим пакет…';try{const blob=await window.SafetyPackage.createScorm();download(blob,'RGSU-Safety-SCORM12.zip');status.textContent='Пакет подготовлен. Загрузите ZIP в СДО как SCORM-элемент.';}catch(err){status.textContent='Не удалось собрать пакет. Откройте опубликованную страницу с подключением к интернету и повторите.';}finally{el.disabled=false;}}
  });
  document.getElementById('text-size').addEventListener('click',()=>{state.largeText=!state.largeText;document.documentElement.classList.toggle('text-large',state.largeText);document.getElementById('text-size').setAttribute('aria-pressed',String(state.largeText));save();});
  modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();}});
  modal.addEventListener('cancel',()=>{modalState=null;});
  document.querySelector('.skip-link').addEventListener('click',e=>{e.preventDefault();main.focus();main.scrollIntoView({behavior:'instant'});});
  window.addEventListener('hashchange',()=>{if(modal.open)closeModal();render();if(location.hash==='#program')document.getElementById('program')?.scrollIntoView({behavior:'smooth'});else window.scrollTo({top:0,behavior:'instant'});});
  window.addEventListener('pagehide',()=>{save();if(LMS&&LMS.isConnected())LMS.finish();});
  window.addEventListener('pageshow',e=>{if(e.persisted&&LMS&&LMS.mode()!=='standalone')location.reload();});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')save();});
  if(new URLSearchParams(location.search).get('embed')==='1')document.body.classList.add('embedded-course');
  render();
})();
