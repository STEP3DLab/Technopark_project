(() => {
  'use strict';
  const completedKey = 'dental-atlas.explored.v1';
  const sessionDone = new Set();
  const mounted = new WeakMap();
  const titles = ['Коронка', 'Ткани', 'Каналы', 'Сборка', 'Проверка'];
  const paths = {
    tour: '<path d="m12 2.8 8.4 4.6v9.2L12 21.2l-8.4-4.6V7.4Z"/><path d="m3.6 7.4 8.4 4.7 8.4-4.7M12 12v9.2"/>',
    close: '<path d="m6.5 6.5 11 11m0-11-11 11"/>',
    back: '<path d="m14.5 6-6 6 6 6"/>',
    next: '<path d="m9.5 6 6 6-6 6"/>',
    check: '<path d="m4.5 12.5 4.7 4.7 10.3-10.4"/>',
    retry:'<path d="M4 4v6h6M4.3 10a8 8 0 1 1 1.6 7.2"/>',
    eye:'<path d="M2.3 12s3.7-6.3 9.7-6.3 9.7 6.3 9.7 6.3-3.7 6.3-9.7 6.3-9.7-6.3-9.7-6.3Z"/><circle cx="12" cy="12" r="2.5"/>'
  };
  const icon = k => '<svg viewBox="0 0 24 24" aria-hidden="true">'+paths[k]+'</svg>';
  function savedIds() {
    try {
      const ids = JSON.parse(localStorage.getItem(completedKey) || '[]');
      return Array.isArray(ids) ? ids.filter(Number.isInteger) : [];
    } catch { return []; }
  }
  function completed(fdi) {return sessionDone.has(Number(fdi)) || savedIds().includes(Number(fdi));}
  function remember(fdi) {
    sessionDone.add(fdi);
    try {localStorage.setItem(completedKey, JSON.stringify([...new Set([...savedIds(), ...sessionDone])].sort((a,b)=>a-b)));} catch {}
  }
  function describe(fdi) {
    const position = fdi % 10, primary = fdi > 50;
    if(position < 3) return {
      title:'Режущий край резца', lead:'Найдите режущий край. При повороте в профиль коронка приобретает форму клина.',
      second:'Взгляд сбоку показывает, как коронка сужается к режущему краю.',
      a:'Спереди', firstView:'front', contrast:'Сбоку', quiz:0
    };
    if(position === 3) return {
      title:'Вершина клыка', lead:'Найдите вершину бугра и проследите два ската, расходящихся от неё по краю коронки.',
      second:'Поверните зуб и проследите контур от верхушки бугра до шейки.',
      a:'Спереди', firstView:'front', contrast:'Сбоку', quiz:1
    };
    const premolar=!primary && position<=5;
    return {
      title:premolar?'Бугры премоляра':'Рельеф моляра',
      lead:premolar?'Сравните бугры коронки. Проследите борозду на жевательной поверхности.':'Найдите вершины бугров. Проследите, как между ними проходят борозды жевательной поверхности.',
      second:'Сбоку видна высота бугров. Найдите переход от коронки к корню.',
      a:'Сверху', firstView:'occlusal', contrast:'Сбоку', quiz:primary?2:premolar?0:3
    };
  }
  const quizzes = [
    {title:'Какая ткань лежит под эмалью коронки?', options:['Цемент','Дентин','Пульпа'], right:1, feedback:[
      'Цемент покрывает поверхность корня. Рассмотрите слой под светлой оболочкой коронки.',
      'Дентин лежит под эмалью, окружает пульпарную камеру и продолжается в корень.',
      'Пульпа находится в полости зуба. Между ней и эмалью виден ещё один слой.'
    ]},
    {title:'Какая ткань покрывает корень снаружи?', options:['Цемент','Эмаль','Пульпа'], right:0, feedback:[
      'Поверхность корня покрывает цемент. Под ним располагается дентин.',
      'Эмаль покрывает анатомическую коронку. Найдите на модели смену наружной ткани у шейки.',
      'Пульпа занимает камеру и корневые каналы. Осмотрите наружную поверхность корня.'
    ]},
    {title:'Что заполняет камеру и каналы временного моляра?',options:['Дентин','Цемент','Пульпа'],right:2,feedback:[
      'Дентин формирует стенки камеры и каналов. Найдите ткань внутри этого пространства.',
      'Цемент покрывает корень снаружи. Проследите внутреннее пространство от коронки к корням.',
      'Пульпа занимает камеру и продолжается в каналы временного зуба.'
    ]},
    {title:'Какая ткань образует стенки пульпарной камеры?',options:['Эмаль','Дентин','Цемент'],right:1,feedback:[
      'Эмаль покрывает коронку снаружи. Найдите ткань, которая подходит вплотную к камере.',
      'Стенки камеры образованы дентином. Он же окружает корневые каналы.',
      'Цемент покрывает корень. На разрезе между ним и каналом виден слой другой ткани.'
    ]}
  ];
  function start(host, options={}) {
    if (!(host instanceof Element)) throw new TypeError('Для разбора нужен контейнер модели.');
    mounted.get(host)?.destroy();
    const fdi = Number(options.fdi) || 36, tooth=describe(fdi), quiz=quizzes[tooth.quiz];
    const root=document.createElement('section');
    root.className='dta-tour';
    root.setAttribute('aria-label', 'Разбор зуба '+fdi);
    let index=0,furthest=0,chosen=null,progress=.72,contrast=[0,0,0],closed=false;
    host.replaceChildren(root);

    const steps=[
      {title:tooth.title,lead:tooth.lead,alts:[tooth.a,tooth.contrast]},
      {title:'От эмали к дентину',lead:'Сопоставьте наружный контур коронки с продольным срезом. Найдите сплошной слой дентина вокруг камеры.',alts:['Разрез','Поверхность']},
      {title:'От камеры к каналам',lead:'Начните в полости коронки и проследите путь пульпы к верхушкам корней.',alts:['В каналах','На разрезе']},
      {title:'Соберите зуб',lead:'Сдвигайте ткани друг к другу. Найдите момент, когда пульпа оказывается внутри дентина, а эмаль покрывает коронку.'},
      {title:quiz.title}
    ];
    function syncModel() {
      let payload;
      if(index===0)payload={mode:'surface',view:contrast[0]?'side':tooth.firstView,layer:'enamel'};
      else if(index===1)payload=contrast[1]?{mode:'surface',view:'default',layer:'enamel'}:{mode:'section',view:'default',layer:'dentin'};
      else if(index===2)payload=contrast[2]?{mode:'section',view:'front',layer:'pulp'}:{mode:'canals',view:'default',layer:'pulp'};
      else if(index===3)payload={mode:'exploded',view:'default',progress};
      else payload={mode:'section',view:'default'};
      options.onStep?.(payload);
    }
    function progressNav(){
      return '<nav class="dta-tour-steps" aria-label="Шаги разбора">'+titles.map((title,i)=>
        '<button type="button" data-jump="'+i+'" '+(i>furthest?'disabled ':'')+(i===index?'aria-current="step" ':'')+'aria-label="Шаг '+(i+1)+' из 5. '+title+'" title="'+title+'"><span></span></button>'
      ).join('')+'</nav>';
    }
    function feedbackText(){
      if(index===0)return contrast[0]?tooth.second:tooth.lead;
      if(index===1&&contrast[1])return 'На поверхности различимы коронка и корень. Вернитесь к разрезу и найдите глубину слоя эмали над дентином.';
      if(index===2&&contrast[2])return 'Сопоставьте положение камеры с окружающим дентином. Пульпа продолжается из коронки в каналы корней.';
      return steps[index].lead;
    }
    function comparison(){
      return '<div class="dta-tour-choices" role="group" aria-label="Сравнить виды модели">'+steps[index].alts.map((alt,i)=>
        '<button type="button" data-contrast="'+i+'" aria-pressed="'+(contrast[index]===i)+'">'+alt+'</button>'
      ).join('')+'</div>';
    }
    function slider(){
      return '<label class="dta-tour-slider"><span>Разведение тканей <output>'+Math.round(progress*100)+'%</output></span>'+
        '<input data-progress type="range" min="0" max="100" step="1" value="'+Math.round(progress*100)+'" aria-label="Разведение тканей" style="--tour-range:'+Math.round(progress*100)+'%">'+
        '<small><span>Собрано</span><span>Разведено</span></small></label>';
    }
    function answers(){
      const right=chosen===quiz.right;
      return '<fieldset class="dta-tour-answer"><legend>Выберите ткань</legend>'+quiz.options.map((label,i)=>{
        const selected=i===chosen;
        return '<button type="button" data-answer="'+i+'" '+(right?'disabled ':'')+'aria-pressed="'+selected+'" class="'+
          (selected?(right?'is-correct':'is-incorrect'):'')+'"><span class="dta-tour-radio">'+(selected?icon(right?'check':'close'):'')+'</span>'+label+'</button>';
      }).join('')+'</fieldset><div class="dta-tour-feedback" aria-live="polite">'+(chosen!==null?
        (right?'<b>Верно.</b> ':'<b>Попробуйте ещё раз.</b> ')+quiz.feedback[chosen]:'')+'</div>';
    }
    function render(focusHeading=false){
      const last=index===steps.length-1,correct=chosen===quiz.right;
      root.innerHTML='<div class="dta-tour-header"><span>'+icon('tour')+' Разбор модели · FDI '+fdi+'</span><button type="button" data-action="close" aria-label="Закрыть разбор" title="Закрыть разбор">'+icon('close')+'</button></div>'+
        '<div class="dta-tour-meter"><span>'+titles[index]+'</span><span>Шаг '+(index+1)+' из 5</span></div>'+progressNav()+
        '<div class="dta-tour-body"><h3 tabindex="-1">'+steps[index].title+'</h3>'+
        (last?answers():'<p class="dta-tour-lead">'+feedbackText()+'</p>'+(index<3?comparison():slider()))+'</div>'+
        '<div class="dta-tour-controls">'+(index?'<button type="button" data-action="prev" aria-label="Предыдущий шаг" title="Предыдущий шаг">'+icon('back')+'</button>':'')+
        '<button type="button" class="dta-tour-next" data-action="'+(last?'finish':'next')+'" '+(last&&!correct?'disabled':'')+'>'+
        (last?'Завершить разбор':index===3?'Проверить себя':'Дальше')+icon(last?'check':'next')+'</button></div>';
      if(focusHeading)root.querySelector('h3').focus({preventScroll:true});
    }
    function move(i){
      index=i;furthest=Math.max(i,furthest);render(true);syncModel();
    }
    function destroy(){
      if(closed)return;closed=true;root.removeEventListener('click',onClick);root.removeEventListener('input',onInput);root.remove();mounted.delete(host);
    }
    function end(finished){
      if(finished)remember(fdi);
      destroy();
      if(finished)(options.onFinish || options.onClose)?.();else options.onClose?.();
    }
    function onClick(event){
      const b=event.target.closest('button');if(!b||b.disabled||!root.contains(b))return;
      if(b.hasAttribute('data-jump')){const to=Number(b.dataset.jump);if(to!==index&&to<=furthest)move(to);return;}
      if(b.hasAttribute('data-contrast')){
        const newValue=Number(b.dataset.contrast);if(contrast[index]===newValue)return;
        contrast[index]=newValue;render();root.querySelector('[data-contrast="'+newValue+'"]').focus({preventScroll:true});syncModel();return;
      }
      if(b.hasAttribute('data-answer')){
        chosen=Number(b.dataset.answer);render();
        (chosen===quiz.right?root.querySelector('[data-action="finish"]'):root.querySelector('[data-answer="'+chosen+'"]')).focus({preventScroll:true});
        return;
      }
      if(b.dataset.action==='prev'&&index>0)move(index-1);
      else if(b.dataset.action==='next'&&index<4)move(index+1);
      else if(b.dataset.action==='finish'&&index===4&&chosen===quiz.right)end(true);
      else if(b.dataset.action==='close')end(false);
    }
    function onInput(event){
      const input=event.target;if(!input.matches('[data-progress]'))return;
      progress=Number(input.value)/100;
      const formatted=input.value+'%';
      input.style.setProperty('--tour-range',formatted);root.querySelector('output').textContent=formatted;
      options.onStep?.({mode:'exploded',view:'default',progress});
    }
    root.addEventListener('click',onClick);root.addEventListener('input',onInput);
    const api={destroy};mounted.set(host,api);render();syncModel();return api;
  }
  window.DentalTour=Object.freeze({start,completed});
})();
