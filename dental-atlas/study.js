(() => {
  'use strict';

  const icons = {
    back: '<path d="m12 5-7 7 7 7M5 12h15"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    book: '<path d="M12 6c-3-2-6-2-10-1v13c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1Zm0 0v13"/>',
    stack: '<path d="m3 8 9-5 9 5-9 5-9-5Zm0 4 9 5 9-5M3 16l9 5 9-5"/>',
    cube: '<path d="m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 10v10M3 7l9 5 9-5"/>',
    link: '<path d="M13 4h7v7m0-7L10 14M9 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    retry: '<path d="M3 4v6h6M3 10a9 9 0 1 1 1 8"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M3 6h.1M3 12h.1M3 18h.1"/>'
  };
  const icon = (key) => '<svg class="ds-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[key] + '</svg>';
  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const data = () => window.DentalCurriculum || {modules: [], questions: []};
  const moduleById = (id) => data().modules.find(m => m.id === id);
  const prefix = 'dentalatlas.study.v1.';
  const memory = Object.create(null);
  const get = (key, fallback) => {
    try {
      const stored = window.localStorage.getItem(prefix + key);
      return stored === null ? (memory[key] ?? fallback) : JSON.parse(stored);
    } catch { return memory[key] ?? fallback; }
  };
  const save = (key, value) => {
    memory[key] = value;
    try { window.localStorage.setItem(prefix + key, JSON.stringify(value)); } catch {}
  };
  function completed() {
    const ids = get('completed', []);
    return Array.isArray(ids) ? ids.filter(x => typeof x === 'string') : [];
  }
  function best(moduleId) {
    const record = get('best.' + (moduleId || 'all'), null);
    return record && Number.isFinite(record.percent) ? record : null;
  }
  const schemes = {
    arch: {art:'arch',alt:'Зубная дуга',name:'Зубные ряды',hint:'Осмотрите дуги и выберите зуб по системе FDI.',lab:'arch'},
    eruption: {art:'eruption',alt:'Прорезывание зуба',name:'Прорезывание зуба',hint:'Проследите перемещение коронки к полости рта.',lab:'eruption'},
    decay: {art:'caries',alt:'Кариозное поражение в разрезе',name:'Развитие кариеса',hint:'Проследите распространение поражения в тканях зуба.',lab:'decay'},
    canals:{art:'canals',alt:'Каналы корней зуба',name:'Камера и каналы',hint:'Проследите ход каналов от дна камеры к верхушкам корней.',mode:'canals',fdi:36},
    periodontium:{art:'periodontium',alt:'Пародонт в разрезе',name:'Поверхность корня',hint:'Найдите шейку и поверхность корня, покрытую цементом.',mode:'section',fdi:36},
    surface:{art:'molar-section',alt:'Анатомия моляра',name:'Рельеф моляра',hint:'Вращайте коронку и сравнивайте её поверхности.',mode:'surface',fdi:36},
    tissue:{art:'molar-section',alt:'Моляр в продольном разрезе',name:'Слои зуба',hint:'Сопоставьте эмаль, дентин и пульпу в продольном разрезе.',mode:'section',fdi:36}
  };
  const moduleTargets = {
    tissues:schemes.tissue, fdi:schemes.arch, primary:{...schemes.tissue,fdi:75,name:'Второй временный моляр',hint:'Сопоставьте размеры коронки, пульпарной камеры и расхождение корней.'},
    prevention:schemes.decay,'pulp-disease':schemes.canals,'perio-disease':schemes.periodontium,
    trauma:{...schemes.tissue,fdi:11,name:'Центральный резец',hint:'Найдите режущий край, шейку и верхушку корня.'},
    restoration:schemes.surface,orthodontics:schemes.arch,prosthodontics:schemes.arch,
    anterior:{...schemes.surface,art:'morphology',alt:'Группы зубов',name:'Центральный резец',hint:'Осмотрите режущий край и сравните губную и нёбную поверхности.',fdi:11},
    posterior:schemes.surface, endodontics:schemes.canals, periodontium:schemes.periodontium,
    occlusion:schemes.arch, eruption:schemes.eruption, development:schemes.eruption,
    caries:schemes.decay, wear:schemes.surface, imaging:{...schemes.tissue,art:'radiograph',alt:'Синтетическая рентгеновская проекция учебной модели',name:'Разрез и проекция',hint:'Сравните проекцию с положением камеры и корневых каналов в 3D.'}
  };
  function scheme(mod) {
    if (moduleTargets[mod.id]) return moduleTargets[mod.id];
    const subject = (mod.id + ' ' + mod.title).toLowerCase();
    if (/прорез|развити[ея] зуб|временн|сменн|eruption|development|primary/.test(subject)) return schemes.eruption;
    if (/кариес|профилакти|caries|prevention/.test(subject)) return schemes.decay;
    if (/эндодонт|канал|пульп|endodont|canal|pulp/.test(subject)) return schemes.canals;
    if (/пародонт|периодонт|periodont/.test(subject)) return schemes.periodontium;
    if (/рентген|радиолог|radiol|imaging/.test(subject)) return schemes.tissue;
    if (/окклюзи|зубные ряды|формул|fdi|нумерац|occlu/.test(subject)) return schemes.arch;
    if (/морфологи|поверхност|morph|surface/.test(subject)) return schemes.surface;
    return schemes.tissue;
  }

  function goVisual(mod, actions) {
    const target = scheme(mod);
    if (target.lab && actions.onLab) return actions.onLab(target.lab);
    if (actions.onAtlas) return actions.onAtlas(target.fdi || 36, target.mode || 'surface');
    return actions.onLab?.('arch');
  }
  function prepare(container, scope) {
    const root = document.createElement('section');
    root.className = 'ds-root ds-' + scope;
    container.replaceChildren(root);
    return root;
  }
  function backButton(label) {
    return '<button class="ds-back" type="button" data-action="back">' + icon('back') + escape(label) + '</button>';
  }
  function splitBody(body) {
    return (Array.isArray(body) ? body : String(body ?? '').split(/\n+/))
      .map(s => '<p>' + escape(s) + '</p>').join('');
  }
  function safeSource(source) {
    try {
      const url = new URL(source.url);
      if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
      return '<li><a href="' + escape(url.href) + '" rel="noopener noreferrer" target="_blank"><span>' +
        escape(source.title || url.hostname) + '</span>' + icon('link') + '</a></li>';
    } catch { return ''; }
  }
  function lesson(container, moduleId, actions = {}) {
    const root = prepare(container, 'lesson');
    const mod = moduleById(moduleId);
    if (!mod) {
      root.innerHTML = '<p>Этот раздел не найден.</p>' + backButton('К учебным модулям');
      root.querySelector('button').onclick = () => actions.onLibrary?.();
      return;
    }
    const visual = scheme(mod);
    const sections = mod.sections || [];
    const quizAvailable = allQuestions().some(x => x.module === mod.id);
    const showVisual = !!(actions.onAtlas || actions.onLab);
    const sources = (mod.sources || []).map(safeSource).join('');
    let read = completed().includes(mod.id);
    const setReadLabel = () => {
      const btn = root.querySelector('[data-action="complete"]');
      btn.disabled = read;
      btn.innerHTML = icon('check') + (read ? 'Модуль изучен' : 'Отметить как изученный');
    };
    root.innerHTML =
      backButton('К учебным модулям') +
      '<div class="ds-heading"><div class="ds-kicker">' + icon('book') + escape(mod.category || 'Учебный модуль') + '</div>' +
      '<h1>' + escape(mod.title) + '</h1><p class="ds-deck">' + escape(mod.intro) + '</p></div>' +
      '<div class="ds-lesson-layout"><article class="ds-article">' +
      sections.map((s,i) => '<section class="ds-topic" tabindex="-1" id="ds-topic-' + i + '"><h2>' + escape(s.title) + '</h2>' + splitBody(s.body) + '</section>').join('') +
      (sources ? '<section class="ds-sources"><h2>Источники</h2><ul>' + sources + '</ul></section>' : '') +
      '<footer class="ds-lesson-actions"><button data-action="complete" class="ds-btn ds-btn-light" type="button"></button>' +
      (quizAvailable && actions.onQuiz ? '<button data-action="quiz" class="ds-btn ds-btn-primary" type="button">' + icon('list') + 'Проверить знания</button>' : '') + '</footer></article>' +
      '<aside class="ds-aside">' +
      (showVisual ? '<div class="ds-model-card"><div class="ds-model-art ds-art-' + visual.art + '"><img src="media/' + visual.art + '.webp" alt="' + escape(visual.alt) + '"></div>' +
      '<div class="ds-model-info"><div class="ds-kicker">' + icon('cube') + 'Практика в 3D</div><h2>' + visual.name + '</h2><p>' + visual.hint + '</p><button class="ds-btn ds-btn-dark" data-action="model" type="button">' + (visual.lab ? 'Открыть схему' : 'Открыть 3D-модель') + '</button></div></div>' : '') +
      (sections.length ? '<nav class="ds-toc" aria-label="Содержание модуля"><h2>В этом модуле</h2>' +
      sections.map((s,i) => '<button data-action="topic" data-index="' + i + '" type="button">' + escape(s.title) + '</button>').join('') + '</nav>' : '') + '</aside></div>';
    setReadLabel();
    root.addEventListener('click', event => {
      const btn = event.target.closest('[data-action]');
      if (!btn) return;
      switch (btn.dataset.action) {
        case 'back': return actions.onLibrary?.();
        case 'model': return goVisual(mod,actions);
        case 'quiz': return actions.onQuiz?.(mod.id);
        case 'complete':
          read = true;
          save('completed', [...new Set([...completed(), mod.id])]);
          setReadLabel();
          return;
        case 'topic': {
          const section = root.querySelector('#ds-topic-' + Number(btn.dataset.index));
          if (section) { section.scrollIntoView({block:'start'}); section.focus({preventScroll:true}); }
        }
      }
    });
  }

  function shuffle(items) {
    const shuffled = [...items];
    for (let i = shuffled.length-1; i > 0; i--) {
      const k = Math.floor(Math.random() * (i+1));
      [shuffled[i], shuffled[k]] = [shuffled[k], shuffled[i]];
    }
    return shuffled;
  }
  function allQuestions() {
    return data().questions.filter(q => Array.isArray(q.options) && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length);
  }
  function sample(questions, count) {
    const buckets = new Map();
    for (const q of shuffle(questions)) {
      if (!buckets.has(q.module)) buckets.set(q.module, []);
      buckets.get(q.module).push(q);
    }
    const chosen = [];
    while (chosen.length < Math.min(count,questions.length)) {
      for (const bucket of shuffle([...buckets.values()])) {
        if (bucket.length) chosen.push(bucket.pop());
        if (chosen.length === count) break;
      }
    }
    return shuffle(chosen);
  }
  const visualQuestions = [
    {marker:[106,41], alt:'Метка у наружного слоя анатомической коронки.', ask:'Какая ткань обозначена меткой на коронке?', answer:'Эмаль', explanation:'Эмаль образует наружное покрытие анатомической коронки.'},
    {marker:[164,95], alt:'Метка в слое между наружным покрытием коронки и пульпой.', ask:'Какая ткань находится в отмеченной области?', answer:'Дентин', explanation:'Дентин составляет основную массу зуба. В коронке он расположен между эмалью и пульпой.'},
    {marker:[132,108], alt:'Метка в центральной мягкой ткани, переходящей в содержимое каналов.', ask:'Какая ткань обозначена в центре коронки?', answer:'Пульпа', explanation:'Пульпа заполняет пульповую камеру и продолжается в корневые каналы.'}
  ];
  function diagramQuestion(mod) {
    const v = shuffle(visualQuestions)[0];
    const options = shuffle(['Эмаль','Дентин','Пульпа','Цемент']);
    return {question:v.ask, options, answer:options.indexOf(v.answer), module:mod.id,
      explanation:v.explanation, diagram:v, sources:[{title:'American Dental Association · Tooth', url:'https://www.mouthhealthy.org/all-topics-a-z/tooth'}]};
  }
  function diagram(v) {
    const [x,y] = v.marker;
    return '<figure class="ds-figure"><svg viewBox="0 0 270 235" role="img" aria-label="' + escape(v.alt) + '">' +
      '<path d="M82 128C78 111 64 86 67 64 69 43 78 28 94 30 106 31 114 43 126 41 140 39 148 26 163 30 185 35 197 58 196 78 194 98 184 115 179 131 178 159 191 194 178 214 172 220 164 187 150 160 144 151 137 145 131 145 118 147 113 167 109 183 106 198 105 217 97 215 85 207 87 153 82 128Z" fill="#dab991" stroke="#a38363" stroke-width="1.5"/>' +
      '<path d="M82 129C78 110 64 86 67 64 69 43 78 28 94 30 106 31 114 43 126 41 140 39 148 26 163 30 185 35 197 58 196 78 194 98 184 115 179 131 186 99 188 75 178 59 171 49 162 43 154 44 142 45 137 56 125 55 111 55 102 44 93 44 81 46 76 58 76 75 75 91 79 113 82 129Z" fill="#fffdf2" stroke="#b3a38b" stroke-width="1"/>' +
      '<path d="M93 44C103 44 111 55 125 55 137 56 142 45 154 44 165 42 174 52 178 59 190 79 181 112 176 130 174 150 182 191 178 205 172 187 161 156 150 145 137 132 123 135 115 150 106 168 101 192 98 206 91 184 96 149 85 128 79 113 75 89 76 75 76 60 82 45 93 44Z" fill="#ecc988"/>' +
      '<path d="M98 201C98 181 97 155 101 130 104 110 104 92 99 76 112 83 114 99 127 100 140 100 150 87 156 76 153 91 149 107 153 120 156 133 166 152 172 171 176 184 177 197 178 204 173 186 161 156 149 140 144 132 135 126 126 126 114 127 109 139 105 154 102 168 101 190 98 201Z" fill="#c96965"/>' +
      '<path d="M' + x + ' ' + y + ' H214 L232 63h20" fill="none" stroke="#353735" stroke-width="1.5"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="3.8" fill="#353735" stroke="#fff" stroke-width="1.2"/></svg><figcaption>Продольный разрез · учебная схема</figcaption></figure>';
  }

  function quiz(container, actions = {}) {
    const root = prepare(container, 'quiz');
    const mod = actions.moduleId ? moduleById(actions.moduleId) : null;
    const questionPool = allQuestions().filter(q => !actions.moduleId || q.module === actions.moduleId);
    const tissueMod = data().modules.find(m => /ткан[ие]|tissues|histology/i.test(m.id + ' ' + m.title));
    const canAddDiagram = tissueMod && (!actions.moduleId || tissueMod.id === actions.moduleId);
    const originalSet = () => {
      const pool = sample(questionPool, canAddDiagram ? 9 : 10);
      if (canAddDiagram) pool.push(diagramQuestion(tissueMod));
      return shuffle(pool);
    };
    let questions = originalSet();
    let responses = [];
    let index = 0;
    let selected = null;
    let checked = false;
    let retryingErrors = false;
    let overview = false;
    let recorded = false;
    const exit = () => (actions.onExit || actions.onLibrary)?.();
    function focusContent() {
      const title = root.querySelector('.ds-main-title');
      if (title) title.focus({preventScroll:true});
    }
    function start(next, errorsOnly = false) {
      questions = next;
      responses = [];
      index = 0;
      selected = null;
      checked = false;
      retryingErrors = errorsOnly;
      recorded = false;
      overview = false;
      render();
      focusContent();
      root.scrollIntoView({block:'start'});
    }
    function resultPage() {
      const correct = responses.filter(r => r.choice === r.q.answer).length;
      const total = responses.length;
      const pct = Math.round(correct / total * 100);
      const errors = responses.filter(r => r.choice !== r.q.answer);
      if (!recorded && !retryingErrors) {
        const previous = best(actions.moduleId);
        if (!previous || pct > previous.percent || pct === previous.percent && total >= previous.total)
          save('best.' + (actions.moduleId || 'all'), {correct,total,percent:pct,date:new Date().toISOString()});
        recorded = true;
      }
      const record = best(actions.moduleId);
      root.innerHTML = backButton('Завершить тест') +
        '<header class="ds-heading"><div class="ds-kicker">' + icon('check') + 'Самопроверка</div><h1 class="ds-main-title" tabindex="-1">Результат теста</h1>' +
        '<p class="ds-deck">' + escape(mod?.title || 'По всем учебным модулям') + '</p></header>' +
        '<div class="ds-result-box"><div class="ds-result-score"><strong>' + pct + '<small>%</small></strong><span>' + correct + ' из ' + total + ' верно</span></div>' +
        '<div class="ds-result-info"><h2>' + (errors.length ? 'Разбор ответов' : 'Все ответы верны') + '</h2><p>' +
        (errors.length ? 'Раскройте пояснения к каждому вопросу или пройдите ещё раз только те вопросы, в которых ошиблись.' : 'Пояснения к вопросам доступны ниже.') +
        '</p>' + (record ? '<p class="ds-best">Ваш лучший результат в этом тесте — ' + record.percent + '%</p>' : '') +
        '<div class="ds-row"><button data-action="' + (errors.length ? 'errors' : 'new') + '" class="ds-btn ds-btn-primary" type="button">' + icon('retry') + (errors.length ? 'Повторить ошибки' : 'Новый тест') + '</button>' +
        '<button data-action="review" class="ds-btn ds-btn-light" type="button" aria-expanded="' + overview + '" aria-controls="ds-review">' + (overview?'Скрыть ответы':'Все ответы') + '</button></div></div></div>' +
        (overview ? '<ol class="ds-review" id="ds-review">' + responses.map(r =>
          '<li class="' + (r.choice === r.q.answer ? 'ds-right':'ds-wrong') + '"><div class="ds-result-mark">' + icon(r.choice === r.q.answer?'check':'close') +
          (r.choice === r.q.answer?'Верно':'Ошибка') + '</div><h3>' + escape(r.q.question) + '</h3>' + (r.q.diagram?diagram(r.q.diagram):'') +
          '<p>Ваш ответ — <strong>' + escape(r.q.options[r.choice]) + '</strong></p>' +
          (r.choice !== r.q.answer ? '<p>Правильный ответ — <strong>' + escape(r.q.options[r.q.answer]) + '</strong></p>' : '') +
          '<p class="ds-reason">' + escape(r.q.explanation) + '</p></li>').join('') + '</ol>':'') +
        '<div class="ds-bottom-links">' + (errors.length ? '<button data-action="new" class="ds-link" type="button">Пройти новый тест</button>':'') +
        (actions.onLibrary ? '<button data-action="library" class="ds-link" type="button">К учебным модулям</button>':'') + '</div>';
    }
    function render() {
      if (!questions.length) {
        root.innerHTML = backButton('К учебным модулям') + '<h1>Самопроверка</h1><p>Для этого раздела пока нет доступных вопросов.</p>';
        return;
      }
      if (index === questions.length) return resultPage();
      const q = questions[index], qModule = moduleById(q.module);
      const number = index + 1;
      const record = best(actions.moduleId);
      const feedback = checked ? '<div class="ds-feedback ' + (selected===q.answer?'ds-right':'ds-wrong') + '" role="status">' + icon(selected===q.answer?'check':'close') +
        '<div><strong>' + (selected===q.answer?'Верно':'Правильный ответ — ' + escape(q.options[q.answer])) + '</strong><p>' + escape(q.explanation) + '</p>' +
        ((q.sources || []).length ? '<ul class="ds-feedback-source">' + q.sources.map(safeSource).join('') + '</ul>':'') + '</div></div>' : '';
      root.innerHTML = backButton('Выйти из теста') +
        '<header class="ds-heading"><div class="ds-kicker">' + icon('list') + 'Самопроверка</div><h1>' + escape(retryingErrors?'Работа над ошибками':mod?.title || 'Проверка знаний') + '</h1>' +
        '<p class="ds-deck">' + (mod?'Тест по материалам модуля.':'Вопросы по анатомии зуба и клиническим дисциплинам.') + '</p></header>' +
        '<div class="ds-quiz-layout"><article class="ds-question-card"><div class="ds-qmeta"><span>Вопрос ' + number + ' из ' + questions.length + '</span>' +
        (qModule ? '<span>' + escape(qModule.category || qModule.title) + '</span>':'') + '</div>' +
        '<h2 class="ds-main-title" tabindex="-1" id="ds-question-text">' + escape(q.question) + '</h2>' + (q.diagram ? diagram(q.diagram) : '') +
        '<fieldset aria-labelledby="ds-question-text" class="ds-options">' + q.options.map((option,i) =>
          '<label class="ds-option' + (checked && i===q.answer?' ds-correct':checked && i===selected?' ds-incorrect':'') + '">' +
          '<input name="ds-answer" type="radio" value="' + i + '"' + (selected===i?' checked':'') + (checked?' disabled':'') + '><i class="ds-radio" aria-hidden="true"></i><span>' + escape(option) + '</span>' +
          (checked && i===q.answer?icon('check'):checked && i===selected?icon('close'):'') + '</label>').join('') + '</fieldset>' + feedback +
        '<div class="ds-question-actions"><button class="ds-btn ds-btn-primary" data-action="' + (checked?'next':'check') + '" type="button"' + (selected === null?' disabled':'') + '>' +
        (checked?(number===questions.length?'Посмотреть результат':'Следующий вопрос'):'Проверить ответ') + '</button></div></article>' +
        '<aside class="ds-progress-card"><h2>Ход теста</h2><div class="ds-progress-grid" aria-label="Прогресс">' +
        questions.map((_,i) => {
          const r = responses[i];
          const state = r ? (r.choice === r.q.answer?'correct':'incorrect') : i===index?'current':'upcoming';
          return '<span class="ds-step ds-step-' + state + '" aria-label="Вопрос ' + (i+1) + ', ' +
            ({correct:'верно',incorrect:'ошибка',current:'текущий',upcoming:'впереди'}[state]) + '">' + (r?icon(r.choice===r.q.answer?'check':'close'):i+1) + '</span>';
        }).join('') + '</div><div class="ds-progress-stat"><span>Отвечено</span><strong>' + responses.length + ' / ' + questions.length + '</strong></div>' +
        '<div class="ds-progress-stat"><span>Верно</span><strong>' + responses.filter(r=>r.choice===r.q.answer).length + '</strong></div>' +
        (record ? '<div class="ds-progress-stat"><span>Лучший результат</span><strong>' + record.percent + '%</strong></div>':'') + '</aside></div>';
    }
    root.addEventListener('change', ev => {
      if (!checked && ev.target.name === 'ds-answer') {
        selected = Number(ev.target.value);
        root.querySelector('[data-action="check"]').disabled = false;
      }
    });
    root.addEventListener('click', ev => {
      const btn = ev.target.closest('[data-action]');
      if (!btn || btn.disabled) return;
      switch(btn.dataset.action) {
        case 'back': return exit();
        case 'library': return actions.onLibrary?.();
        case 'check':
          if (checked || selected === null) return;
          checked = true;
          responses.push({q:questions[index],choice:selected});
          render();
          root.querySelector('[data-action="next"]').focus({preventScroll:true});
          return;
        case 'next':
          if (!checked) return;
          ++index; checked = false; selected = null;
          render(); focusContent();
          root.querySelector(index===questions.length?'.ds-heading':'.ds-question-card')?.scrollIntoView({block:'nearest'});
          return;
        case 'review':
          overview = !overview;
          resultPage();
          root.querySelector('[data-action="review"]')?.focus({preventScroll:true});
          return;
        case 'errors':
          return start(shuffle(responses.filter(r=>r.choice!==r.q.answer).map(r=>r.q)),true);
        case 'new':
          return start(originalSet());
      }
    });
    render();
  }
  window.DentalStudy = Object.freeze({lesson,quiz,completed,best});
})();
