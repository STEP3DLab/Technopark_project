(() => {
  'use strict';
  const paths = {
    cube:'<path d="m12 2.8 8.6 4.6v9.2L12 21.2l-8.6-4.6V7.4zM3.7 7.4l8.3 4.7 8.3-4.7M12 12v9"/>',
    flask:'<path d="M8 3h8m-6 0v6l-5.6 8.1A2.4 2.4 0 0 0 6.4 21h11.2a2.4 2.4 0 0 0 2-3.9L14 9V3M7.3 14h9.4"/><path d="M10 17h.1"/>',
    book:'<path d="M12 5.4C8.8 3.9 5.5 3.6 2.8 4.6v14.2c3.2-.9 6.1-.5 9.2 1 3.1-1.5 6-1.9 9.2-1V4.6c-2.7-1-6-.7-9.2.8Zm0 0v14"/>',
    cap:'<path d="m2 9 10-5 10 5-10 5zM6 11.5v4c3.6 2.8 8.4 2.8 12 0v-4M22 9v6"/>',
    search:'<circle cx="10.3" cy="10.3" r="6.7"/><path d="m15.4 15.4 4.9 4.9"/>',
    grid:'<rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><rect x="14" y="14" width="7" height="7" rx="1.2"/>',
    cross:'<path d="m6 6 12 12M18 6 6 18"/>',full:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
    rotate:'<path d="M3.2 12.4c.2 3.2 4.1 5.5 8.8 5.5 5.1 0 9-2.5 9-5.8 0-3.1-3.5-5.6-8.1-5.8M6.7 9.3l-3.6 3.4-2-4.2"/>',
    plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
    reset:'<path d="M3.5 10.5a8.3 8.3 0 1 1 .9 6.2M3.3 4.4v6.4h6.4"/>',
    section:'<path d="m12 2.8 8.2 4.7v9L12 21.2l-8.2-4.7v-9zM12 3v18M12 12l8-4.5"/>',
    canals:'<path d="M12 20v-7m0 1c-.2-4.4-3.8-3.4-5-8.8M12 14c.5-5 4.2-6.4 6-11M10.3 10.5 11.1 4"/>',
    tags:'<path d="m3.5 4 8 .1L21 13.6 13.6 21 4 11.4z"/><circle cx="7.9" cy="8" r="1.1"/>',
    eye:'<path d="M2.5 12s3.2-6.3 9.5-6.3 9.5 6.3 9.5 6.3-3.2 6.3-9.5 6.3S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.6"/>',
    eyeOff:'<path d="m3.5 3.5 17 17M9.8 6a12 12 0 0 1 2.2-.2c6.2 0 9.5 6.2 9.5 6.2a16 16 0 0 1-3 3.8M6.2 7.5A17 17 0 0 0 2.5 12s3.2 6.3 9.5 6.3c1.5 0 2.9-.3 4.1-.8"/>',
    chevron:'<path d="m9 5 7 7-7 7"/>',play:'<path d="m8 4 12 8-12 8z"/>',scope:'<circle cx="12" cy="12" r="7"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>',
    pause:'<path d="M8 5v14m8-14v14"/>',check:'<path d="m4 12 5 5L20 6"/>',list:'<path d="M8 5h12M8 12h12M8 19h12M3 5h.1M3 12h.1M3 19h.1"/>'
  };
  const icon = key => '<svg aria-hidden="true" viewBox="0 0 24 24" class="ico">'+(paths[key]||'')+'</svg>';
  const esc = x => String(x ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  document.querySelectorAll('[data-icon]').forEach(el=>el.replaceWith(fragment(icon(el.dataset.icon))));
  function fragment(html){const t=document.createElement('template');t.innerHTML=html;return t.content;}
  const main=document.getElementById('content'), dialog=document.getElementById('atlas-dialog'), inner=document.getElementById('dialog-inner');
  const data=window.DentalCurriculum;
  const tissues={
    enamel:{name:'Эмаль',latin:'Enamelum',tint:'#e9e8d6',def:'Эмаль покрывает анатомическую коронку. В разрезе проследите её светлую наружную полосу от бугров к шейке зуба.'},
    dentin:{name:'Дентин',latin:'Dentinum',tint:'#e7b86e',def:'Дентин образует основную массу коронки и корня. На разрезе он окружает пульпарную камеру и продолжается вдоль каждого канала.'},
    pulp:{name:'Пульпа',latin:'Pulpa dentis',tint:'#dc7d74',def:'Пульпа — соединительная ткань с сосудами и нервами. Найдите её в камере коронки и проследите продолжение в каналах корня.'},
    cement:{name:'Цемент',latin:'Cementum',tint:'#bdb59c',def:'Цемент покрывает дентин корня. В него вплетаются волокна периодонтальной связки, соединяющей зуб с альвеолярной костью.'}
  };
  const routes={atlas:'3D-атлас',lab:'Лаборатория',library:'Библиотека',quiz:'Практикум',lesson:'Учебная тема',sources:'Источники и модели'};
  const modetitles={section:'В разрезе',surface:'Снаружи',canals:'Каналы'};
  const toothNames=['','Центральный резец','Боковой резец','Клык','Первый премоляр','Второй премоляр','Первый моляр','Второй моляр','Третий моляр'];
  const segments=[[18,17,16,15,14,13,12,11],[21,22,23,24,25,26,27,28],[48,47,46,45,44,43,42,41],[31,32,33,34,35,36,37,38]];
  const primarySegments=[[55,54,53,52,51],[61,62,63,64,65],[85,84,83,82,81],[71,72,73,74,75]];
  const allTeeth=[...segments.flat(),...primarySegments.flat()];
  function toothData(fdi){
    const digit=Math.floor(fdi/10),arch=(digit-1)%4+1,pos=fdi%10,primary=digit>4;
    return {title:primary&&pos>=4?['Первый моляр','Второй моляр'][pos-4]:toothNames[pos],type:primary?'Временный зуб':'Постоянный зуб',side:(arch<3?'Верхняя челюсть':'Нижняя челюсть')+' · '+([1,4].includes(arch)?'справа':'слева')};
  }
  const art={
    section:['molar-section','#f1dacb'],arch:['arch','#ead6cf'],canals:['canals','#e1dce8'],periodontium:['periodontium','#dce5da'],
    eruption:['eruption','#dce6e5'],caries:['caries','#eadac6'],imaging:['radiograph','#dce3e6'],morphology:['morphology','#e1e6db']
  };
  const topics=[
    {title:'Ткани зуба',text:'Эмаль, дентин, пульпа и цемент',art:'section',kind:'Урок',link:'#lesson/tissues'},
    {title:'Зубные ряды',text:'Обе челюсти, формула FDI и окклюзия',art:'arch',kind:'3D-схема',link:'#lab/arch'},
    {title:'Корневые каналы',text:'Пульпарная камера и анатомия корней',art:'canals',kind:'Урок',link:'#lesson/endodontics'},
    {title:'Пародонт',text:'Десна, связка и альвеолярная кость',art:'periodontium',kind:'Урок',link:'#lesson/periodontium'}
  ];
  const modArt={tissues:'section',fdi:'arch',anterior:'morphology',posterior:'morphology',endodontics:'canals',periodontium:'periodontium',occlusion:'arch',eruption:'eruption',development:'eruption',caries:'caries',wear:'section',imaging:'imaging',primary:'eruption',prevention:'caries','pulp-disease':'canals','perio-disease':'periodontium',trauma:'imaging',restoration:'section',orthodontics:'arch',prosthodontics:'morphology'};
  const descriptions={fdi:'Квадранты и запись зубной формулы',anterior:'Режущий край, бугор и форма корня',posterior:'Бугры, фиссуры и морфология корней',occlusion:'Контакты зубов и опорные бугры',eruption:'Временный, сменный и постоянный прикус',development:'Стадии формирования зубных тканей',caries:'Деминерализация, дентин и полость',wear:'Аттриция, эрозия и абразия',imaging:'Периапикальные и интерпроксимальные снимки',primary:'Особенности коронок и корней временных зубов',prevention:'Биоплёнка, факторы риска и фториды','pulp-disease':'Состояние пульпы и периапикальных тканей','perio-disease':'Воспаление и потеря прикрепления',trauma:'Травма зубов и зрелость корня',restoration:'Сохранение тканей и формы коронки',orthodontics:'Положение зубов и взаимоотношение дуг',prosthodontics:'Опорные зубы, ткани и окклюзия'};
  const groups={tissues:'Анатомия',fdi:'Анатомия',anterior:'Анатомия',posterior:'Анатомия',endodontics:'Клинические темы',periodontium:'Клинические темы',occlusion:'Функция и развитие',eruption:'Функция и развитие',development:'Функция и развитие',caries:'Клинические темы',wear:'Клинические темы',imaging:'Клинические темы',primary:'Функция и развитие',prevention:'Клинические темы','pulp-disease':'Клинические темы','perio-disease':'Клинические темы',trauma:'Клинические темы',restoration:'Клинические темы',orthodontics:'Клинические темы',prosthodontics:'Клинические темы'};
  let viewer=null, lab=null, route='', selected=36, mode='section', labelsOn=true, visibility={}, activeTest=null, filter='Все темы', lastFocus=null;
  let returnQuiz='#library', previous='';
  function go(hash){if(location.hash===hash){routePage();return;} location.hash=hash;}
  function modelLink(number,view='section'){go('#atlas/'+number+'/'+(modetitles[view]?view:'section'));}
  function card(t){
    const [file,bg]=art[t.art]||art.section;
    return '<a class="topic-card" href="'+esc(t.link)+'"><div class="card-art" style="--bg:'+bg+'"><span class="card-label">'+icon(t.kind==='3D-схема'?'cube':t.kind==='Пройдено'?'check':'book')+esc(t.kind)+'</span><img src="./media/'+file+'.webp" width="300" height="145" loading="lazy" alt=""></div><div class="card-copy"><h3>'+esc(t.title)+'</h3><p>'+esc(t.text)+'</p></div></a>';
  }
  function header(kicker,title,lead,symbol){return '<header class="simple-head"><div class="kicker">'+icon(symbol)+' '+kicker+'</div><h1>'+title+'</h1><p>'+lead+'</p></header>';}
  function setRouteNav(r){const nav={lesson:'library',sources:'library'}[r]||r;document.querySelectorAll('[data-link]').forEach(a=>{if(a.dataset.link===nav)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});}
  function cleanup(){
    if(viewer){if(viewer.auto)viewer.rotateToggle();viewer.dispose?.();viewer=null;}
    if(lab){lab.destroy?.();lab=null;}
    if(dialog.open)dialog.close();
    document.body.style.overflow='';activeTest=null;
  }
  function routePage(){
    const tokens=location.hash.slice(1).split('/');const r=Object.hasOwn(routes,tokens[0])?tokens[0]:'atlas';
    if(r==='quiz'&&route!=='quiz')returnQuiz=previous.startsWith('#lesson/')?previous:'#library';
    cleanup();route=r;previous=location.hash||'#atlas';setRouteNav(r);
    if(r==='atlas'){
      if(allTeeth.includes(Number(tokens[1])))selected=Number(tokens[1]);
      if(Object.hasOwn(modetitles,tokens[2]))mode=tokens[2];
      atlas();
    }else if(r==='library')library();
    else if(r==='lab'){
      main.innerHTML='<div class="content-inner work-surface">'+header('Трёхмерные схемы','Визуальная <em>лаборатория</em>','Исследуйте зубные ряды и наблюдайте, как меняются структуры по этапам.','flask')+'<div id="lab-host"></div></div>';
      lab=window.DentalLab.mount(document.getElementById('lab-host'),{mode:['arch','eruption','decay'].includes(tokens[1])?tokens[1]:'arch',onSelectTooth:fdi=>modelLink(fdi)});
    }else if(r==='sources')sources();
    else{
      main.innerHTML='<div class="content-inner work-surface"><div id="study-host"></div></div>';
      const host=document.getElementById('study-host');
      const actions={onLibrary:()=>go('#library'),onAtlas:(fdi,v)=>modelLink(allTeeth.includes(Number(fdi))?Number(fdi):36,v),onLab:k=>go('#lab/'+(k||'arch')),onQuiz:id=>go('#quiz/'+(id||'')),onExit:()=>go(returnQuiz)};
      const module=data.modules.find(m=>m.id===tokens[1]);
      if(r==='lesson')window.DentalStudy.lesson(host,(module||data.modules[0]).id,actions);
      else window.DentalStudy.quiz(host,{...actions,moduleId:module?.id});
    }
    document.title=(r==='atlas'?toothData(selected).title+' '+selected:r==='lesson'?(data.modules.find(m=>m.id===tokens[1])?.title||'Учебная тема'):routes[r])+' · Denta Atlas';
    window.scrollTo({top:0,behavior:'instant'});
  }
  function atlas(){
    visibility={enamel:true,dentin:true,pulp:true,cement:true};const tooth=toothData(selected);
    main.innerHTML='<div class="content-inner"><header class="intro"><div><div class="kicker">'+icon('scope')+' Интерактивный атлас</div><h1>Анатомия <em>зуба</em></h1><p>Исследуйте строение зуба в 3D — от поверхности эмали до корневых каналов.</p></div><button class="primary" data-action="picker">'+icon('grid')+' Выбрать зуб</button></header>'+
      '<section class="viewer-layout" aria-label="Модель и управление"><div class="model-stage" id="model-stage"><div class="model-stage-head"><span class="scene-tag">'+icon('cube')+' 3D-визуализация</span><div class="view-tools"><label title="Ракурс модели">'+icon('scope')+'<select id="camera-view" aria-label="Ракурс модели"><option value="default">Ракурс</option><option value="front">Спереди</option><option value="occlusal">Со стороны коронки</option><option value="side">Сбоку</option><option value="back">Сзади</option></select></label><button class="round-control" data-action="full" title="Во весь экран" aria-label="Во весь экран">'+icon('full')+'</button></div></div><div class="model-viewport"><canvas id="model-canvas" tabindex="0" aria-label="Трёхмерный зуб '+selected+'. Вращайте перетаскиванием или клавишами со стрелками."></canvas><div class="viewport-labels" id="model-labels"></div></div><div id="test-slot"></div><div class="stage-bottom"><div><button class="toolbtn" data-action="rotate" aria-pressed="false">'+icon('rotate')+' Вращать</button></div><div><span class="zoom-tools"><button class="toolbtn" data-action="minus" aria-label="Уменьшить" title="Уменьшить">'+icon('minus')+'</button><button class="toolbtn" data-action="plus" aria-label="Увеличить" title="Увеличить">'+icon('plus')+'</button></span><button class="toolbtn" data-action="reset" aria-label="Исходный ракурс" title="Исходный ракурс">'+icon('reset')+'</button></div></div><span class="stage-hint">Потяните модель для вращения</span></div>'+
      '<aside class="control-panel"><div class="control-head"><div><div class="micro">'+tooth.type+'</div><h2>'+tooth.title+'</h2><div class="sub">'+tooth.side+'</div></div><button class="fdi-num" data-action="picker" title="Выбрать другой зуб"><strong>'+selected+'</strong><small>FDI</small></button></div>'+
      '<div><div class="panel-label">Режим просмотра</div><div class="mode-tabs" role="group" aria-label="Режим просмотра">'+Object.entries(modetitles).map(([k,t])=>'<button data-mode="'+k+'" aria-pressed="'+(mode===k)+'">'+icon(k==='surface'?'cube':k)+' '+t+'</button>').join('')+'</div></div>'+
      '<div><div class="layer-head"><div class="panel-label">Ткани зуба</div><button data-action="labels" aria-pressed="'+labelsOn+'">'+icon('tags')+' Подписи</button></div><div id="layers"></div></div><button class="practice-trigger" data-action="test">'+icon('cap')+' Проверить себя на модели</button></aside></section>'+
      '<section class="learning-section"><div class="section-top"><h2 class="section-title">Учебные разделы</h2><a class="text-link" href="#library">Вся библиотека '+icon('book')+'</a></div><div class="topic-grid">'+topics.map(card).join('')+'</div></section><section class="process-section"><div class="section-top"><h2 class="section-title">Процессы в динамике</h2></div><div class="process-grid">'+[['eruption','Прорезывание моляра','Проследите путь первого постоянного моляра к окклюзионной плоскости.','eruption','#e0e8df'],['decay','Развитие кариеса','Рассмотрите, как фиссурное поражение распространяется вглубь зуба.','caries','#f0e0d3']].map(([id,title,copy,img,bg])=>'<a class="process-card" href="#lab/'+id+'"><div class="process-image" style="--bg:'+bg+'"><img loading="lazy" src="./media/'+img+'.webp" alt=""></div><div class="process-body"><span class="process-tag">'+icon('play')+' Анимация · 4 этапа</span><h3>'+title+'</h3><p>'+copy+'</p></div></a>').join('')+'</div></section></div>';
    renderLayers();
    const canvas=document.getElementById('model-canvas');
    try{
      viewer=new window.DentalViewer(canvas,selected);viewer.setMode(mode);
      document.getElementById('camera-view').addEventListener('change',e=>{stopTest();viewer.setView(e.target.value);syncRotate(false);});
      canvas.addEventListener('dentalview',()=>{renderAnchors();const btn=main.querySelector('[data-action=rotate]');if(viewer&&btn&&btn.classList.contains('is-on')!==viewer.auto)syncRotate(viewer.auto);});requestAnimationFrame(()=>viewer?.resize());
    }catch(error){
      console.error('Не удалось запустить 3D-модель',error);
      canvas.insertAdjacentHTML('beforebegin','<img class="model-art" src="./media/molar-section.webp" alt="Учебная иллюстрация продольного среза моляра">');
      const hint=main.querySelector('.stage-hint');hint.textContent='Иллюстрация моляра · 3D недоступно';
      main.querySelectorAll('.stage-bottom button,.mode-tabs button,.eye,[data-action=test],[data-action=labels]').forEach(b=>b.disabled=true);
    }
  }
  function renderLayers(){
    document.getElementById('layers').innerHTML=Object.entries(tissues).map(([k,t])=>'<div class="layer-row '+(visibility[k]?'':'off')+'"><button class="layer-name" data-tissue="'+k+'"><i class="color-dot" style="--tint:'+t.tint+'"></i>'+t.name+' <small>'+t.latin+'</small></button><button class="eye" data-eye="'+k+'" aria-label="'+(visibility[k]?'Скрыть':'Показать')+' слой: '+t.name+'" aria-pressed="'+visibility[k]+'" title="'+(visibility[k]?'Скрыть':'Показать')+' слой">'+icon(visibility[k]?'eye':'eyeOff')+'</button></div>').join('');
  }
  const placed={enamel:{side:'left',x:.30,y:.23},dentin:{side:'right',x:.70,y:.34},pulp:{side:'right',x:.72,y:.59},cement:{side:'left',x:.32,y:.7}};
  function renderAnchors(){
    const box=document.getElementById('model-labels');if(!box||!viewer)return;
    if(!labelsOn&&!activeTest){box.replaceChildren();return;}
    const anchors=viewer.getAnchors(),w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;
    const visibleKeys=activeTest?activeTest.order:mode==='surface'?['enamel',...(!visibility.enamel?['dentin']:[]),...(!visibility.enamel&&!visibility.dentin?['pulp']:[]),'cement']:mode==='canals'?['pulp']:['enamel','dentin','pulp','cement'];
    let lines='', tags='';
    visibleKeys.filter(k=>visibility[k]&&anchors[k]).forEach(k=>{
      const p=placed[k],a=anchors[k],left=p.side==='left';const narrow=w<470;
      const x=w*(narrow?(left?.22:.77):p.x),y=h*p.y;
      const ax=a.x*w,ay=a.y*h;
      if((!activeTest&&a.visible===false)||ax<0||ay<0||ax>w||ay>h)return;
      const elbow=x+(left?1:-1)*Math.min(22,w*.03),name=activeTest?String.fromCharCode(65+activeTest.order.indexOf(k)):tissues[k].name;
      lines+='<path d="M'+x+' '+y+'H'+elbow+'L'+ax.toFixed(1)+' '+ay.toFixed(1)+'" fill="none" stroke="#7b8275" stroke-width="1"/><circle cx="'+ax.toFixed(1)+'" cy="'+ay.toFixed(1)+'" r="2.6" fill="#fffdf4" stroke="#62695b" stroke-width="1.2"/>';
      tags+='<button class="pointer-label '+p.side+'" data-anchor="'+k+'" style="left:'+x+'px;top:'+y+'px">'+(activeTest?'':'<i class="color-dot" style="--tint:'+tissues[k].tint+'"></i>')+name+'</button>';
    });
    const stamp=lines+tags;if(box._last===stamp&&box.childElementCount)return;
    box._last=stamp;box.innerHTML='<svg aria-hidden="true">'+lines+'</svg>'+tags;
  }
  function setMode(v){
    if(!viewer||!Object.hasOwn(modetitles,v))return;
    stopTest();mode=v;viewer.setMode(v);
    main.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
    history.replaceState(null,'','#atlas/'+selected+'/'+mode);renderAnchors();
  }
  function stopTest(){
    if(!activeTest)return;activeTest=null;document.getElementById('model-stage')?.classList.remove('testing');
    document.getElementById('test-slot')?.replaceChildren();const b=main.querySelector('[data-action=test]');if(b)b.innerHTML=icon('cap')+' Проверить себя на модели';renderAnchors();
  }
  function randomize(arr){for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}return arr;}
  function testStart(){
    if(activeTest){stopTest();return;}
    setMode('section');viewer.reset();syncRotate(false);for(const k of Object.keys(tissues)){visibility[k]=true;viewer.setLayer(k,true);}renderLayers();
    const order=randomize(Object.keys(tissues)),ask=randomize(Object.keys(tissues));activeTest={order,ask,i:0,score:0,answered:false};document.getElementById('model-stage').classList.add('testing');
    main.querySelector('[data-action=test]').innerHTML=icon('cross')+' Завершить упражнение';testBar();renderAnchors();
    if(window.innerWidth<651)document.getElementById('model-stage').scrollIntoView({block:'center'});
  }
  function testBar(feedback=''){
    const t=activeTest;if(!t)return;const finished=t.i===t.ask.length;
    const msg=finished?'Результат: '+t.score+' из '+t.ask.length:feedback||((t.i+1)+' / '+t.ask.length+' · Найдите ткань «'+tissues[t.ask[t.i]].name+'»');
    document.getElementById('test-slot').innerHTML='<div class="challenge-box" role="status"><strong>'+esc(msg)+'</strong><button data-action="'+(finished?'test':t.answered?'nextTest':'test')+'">'+(finished?'Закрыть':t.answered?'Далее':'Выйти')+'</button></div>';
  }
  function answerModel(key){const t=activeTest;if(!t||t.answered||t.i>=t.ask.length)return;const right=t.ask[t.i];t.answered=true;if(key===right)t.score++;testBar(key===right?'Верно · '+tissues[right].name:'Это '+tissues[key].name.toLowerCase()+'. Верный ответ — '+String.fromCharCode(65+t.order.indexOf(right))+'.');}
  function syncRotate(on){const b=main.querySelector('[data-action=rotate]');if(b){b.classList.toggle('is-on',on);b.setAttribute('aria-pressed',String(on));b.innerHTML=icon(on?'pause':'rotate')+' '+(on?'Пауза':'Вращать');}}
  function library(){
    const done=window.DentalStudy?.completed()||[];
    const renderGrid=()=>{main.querySelector('.library-grid').innerHTML=data.modules.filter(m=>filter==='Все темы'||groups[m.id]===filter||(filter==='Пройденные'&&done.includes(m.id))).map(m=>{
      const home=topics.find(t=>t.link==='#lesson/'+m.id);
      return card({title:m.title,text:home?.text||descriptions[m.id]||m.category,art:modArt[m.id],kind:done.includes(m.id)?'Пройдено':m.category,link:'#lesson/'+m.id});
    }).join('')||'<p>Пока нет пройденных тем. В конце урока нажмите «Отметить как изученный».</p>';};
    main.innerHTML='<div class="content-inner work-surface">'+header('Учебные материалы','Библиотека <em>атласа</em>','Выберите тему, разберите анатомические ориентиры и закрепите материал в практикуме.','book')+'<div class="filters" role="group" aria-label="Фильтр библиотеки">'+['Все темы','Анатомия','Функция и развитие','Клинические темы','Пройденные'].map(f=>'<button type="button" data-filter="'+f+'" aria-pressed="'+(f===filter)+'">'+f+'</button>').join('')+'</div><div class="topic-grid library-grid"></div></div>';
    renderGrid();
    main.querySelector('.filters').addEventListener('click',e=>{const b=e.target.closest('[data-filter]');if(!b)return;filter=b.dataset.filter;main.querySelectorAll('[data-filter]').forEach(a=>a.setAttribute('aria-pressed',String(a===b)));renderGrid();});
  }
  function sources(){
    main.innerHTML='<div class="content-inner work-surface">'+header('Об атласе','Источники <em>и модели</em>','Публикации, руководства и профессиональная терминология по разделам атласа.','book')+
      '<p class="model-notes">Трёхмерные модели в атласе построены по типовым анатомическим признакам. Изолированные зубы показаны коронкой вверх, чтобы было легче сравнивать их между собой. Форма и число корней, конфигурация каналов, толщина слоёв и характер контактов у конкретного пациента могут отличаться. Цвета срезов и прозрачность тканей подобраны для обучения. Проекции и этапы процессов схематичны.</p><div class="source-list">'+data.modules.map(m=>'<article><h2>'+esc(m.title)+'</h2>'+m.sources.map(s=>'<a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.title)+'</a>').join('')+'</article>').join('')+'</div></div>';
  }
  function openDialog(title,content,lead=''){
    if(dialog.open)dialog.close();lastFocus=document.activeElement;
    inner.innerHTML='<div class="dialog-pad"><div class="dialog-head"><div><h2 class="modal-title" id="dialog-title">'+esc(title)+'</h2>'+(lead?'<p>'+esc(lead)+'</p>':'')+'</div><button class="round-control" data-close aria-label="Закрыть">'+icon('cross')+'</button></div>'+content+'</div>';
    dialog.showModal();document.body.classList.add('dialog-open');
  }
  dialog.addEventListener('close',()=>{if(dialog.open)return;document.body.classList.remove('dialog-open');if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});});
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}if(e.target.closest('[data-close]'))dialog.close();});
  function picker(){
    let temporary=selected>=50;
    const part=nums=>'<div style="--cols:'+nums.length+'">'+nums.map(n=>'<button class="fdi-choice '+(n===selected?'active':'')+'" data-fdi="'+n+'" title="'+esc(n+' · '+toothData(n).title+', '+toothData(n).side)+'" aria-label="'+esc(n+' · '+toothData(n).title+', '+toothData(n).side)+'">'+n+'</button>').join('')+'</div>';
    openDialog('Выбрать зуб','<div class="picker-types mode-tabs" role="group" aria-label="Тип прикуса"><button type="button" data-dentition="permanent">Постоянные · 32</button><button type="button" data-dentition="primary">Временные · 20</button></div><div class="arch-picker"></div><p class="tooth-pick-detail" id="tooth-caption"></p><div class="dialog-actions"><a class="lightbtn" href="#lab/arch" data-close>'+icon('cube')+' Постоянные зубные ряды в 3D</a></div>','Выберите номер по международной системе FDI. Схема показана со стороны врача.');
    const caption=inner.querySelector('#tooth-caption'),arch=inner.querySelector('.arch-picker');
    function draw(){
      const seg=temporary?primarySegments:segments;
      arch.innerHTML='<div class="orient"><span>Справа у пациента</span><span>Слева у пациента</span></div><h3>Верхняя челюсть</h3><div class="jaw-picker">'+part(seg[0])+part(seg[1])+'</div><h3>Нижняя челюсть</h3><div class="jaw-picker">'+part(seg[2])+part(seg[3])+'</div>';
      inner.querySelectorAll('[data-dentition]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.dentition==='primary')===temporary)));
      caption.textContent=seg.flat().includes(selected)?'Выбран зуб '+selected+' · '+toothData(selected).title:'Выберите зуб для просмотра модели.';
    }
    function describe(e){const b=e.target.closest('[data-fdi]');if(!b)return;const n=Number(b.dataset.fdi),t=toothData(n);caption.textContent=n+' · '+t.title+' · '+t.side;}
    inner.querySelector('.picker-types').addEventListener('click',e=>{const b=e.target.closest('[data-dentition]');if(b){temporary=b.dataset.dentition==='primary';draw();}});
    arch.addEventListener('focusin',describe);arch.addEventListener('pointerover',describe);
    arch.addEventListener('click',e=>{const b=e.target.closest('[data-fdi]');if(b){dialog.close();modelLink(Number(b.dataset.fdi),mode);}});draw();
  }
  function tissueDialog(k){
    const t=tissues[k];if(!t)return;
    openDialog(t.name,'<div class="layer-dialog"><i class="color-dot" style="--tint:'+t.tint+'"></i><em>'+t.latin+'</em></div><p class="layer-description">'+t.def+'</p><div class="dialog-actions"><a href="#lesson/tissues" class="primary" data-close>'+icon('book')+' Урок о тканях зуба</a></div>');
  }
  const norm=s=>String(s).toLowerCase().replaceAll('ё','е').trim();
  function search(){
    openDialog('Поиск по атласу','<label class="search-field">'+icon('search')+'<input id="atlas-search" type="search" autocomplete="off" placeholder="Например, 36, дентин или окклюзия" aria-label="Поисковый запрос"></label><div class="result-list" id="search-results"></div>');
    const input=document.getElementById('atlas-search'),results=document.getElementById('search-results');
    function matches(q){
      const hits=[];
      data.modules.forEach(m=>{
        const exact=norm(m.title),category=norm(m.category),paragraph=norm(m.intro+' '+m.sections.map(s=>s.title+' '+s.body).join(' '));
        const score=!q?2:exact.includes(q)?0:category.includes(q)?1:paragraph.includes(q)?3:Infinity;
        if(score!==Infinity)hits.push({score,title:m.title,detail:m.category+' · Учебная тема',link:'#lesson/'+m.id});
      });
      if(q){
        allTeeth.forEach(n=>{const t=toothData(n);if(String(n)===q||norm(t.title+' '+t.side+' '+t.type).includes(q))hits.push({score:String(n)===q?-2:0,title:n+' · '+t.title,detail:t.type+' · '+t.side+' · 3D-модель',link:'#atlas/'+n+'/section'});});
        [['Зубные ряды и окклюзия','arch'],['Развитие кариеса','decay'],['Прорезывание моляра','eruption']].forEach(([title,k])=>{if(norm(title).includes(q))hits.push({score:0,title,detail:'Анимированная 3D-схема',link:'#lab/'+k});});
      }
      return hits.sort((a,b)=>a.score-b.score);
    }
    function update(){const q=norm(input.value),hits=matches(q);results.innerHTML='<div class="results-sub">'+(q?'Найдено: '+hits.length:'Учебные темы')+'</div>'+hits.slice(0,q?28:6).map(h=>'<a href="'+esc(h.link)+'" class="result-item" data-close><span>'+esc(h.title)+'<small>'+esc(h.detail)+'</small></span>'+icon('chevron')+'</a>').join('')+(hits.length?'':'<p class="dialog-note">Попробуйте номер FDI, название ткани или зуба.</p>');}
    input.addEventListener('input',update);input.addEventListener('keydown',e=>{if(e.key==='Enter')results.querySelector('a')?.click();if(e.key==='ArrowDown'){e.preventDefault();results.querySelector('a')?.focus();}});update();input.focus();
  }
  async function fullscreen(){
    const stage=document.getElementById('model-stage');if(!stage)return;
    if(stage.classList.contains('expanded')){stage.classList.remove('expanded');document.body.style.overflow='';viewer?.resize();return;}
    if(document.fullscreenElement){await document.exitFullscreen();return;}
    if(stage.requestFullscreen){try{await stage.requestFullscreen();viewer?.resize();return;}catch{}}
    stage.classList.add('expanded');document.body.style.overflow='hidden';viewer?.resize();
  }
  main.addEventListener('click',e=>{
    if(route!=='atlas')return;const b=e.target.closest('button');if(!b||b.disabled)return;
    if(b.dataset.mode){setMode(b.dataset.mode);return;}
    if(b.dataset.eye){stopTest();const k=b.dataset.eye;visibility[k]=!visibility[k];viewer?.setLayer(k,visibility[k]);renderLayers();renderAnchors();main.querySelector('[data-eye="'+k+'"]')?.focus({preventScroll:true});return;}
    if(b.dataset.tissue){tissueDialog(b.dataset.tissue);return;}
    if(b.dataset.anchor){if(activeTest)answerModel(b.dataset.anchor);else tissueDialog(b.dataset.anchor);return;}
    switch(b.dataset.action){
      case 'picker':picker();break;
      case 'full':fullscreen();break;
      case 'rotate':if(viewer)syncRotate(viewer.rotateToggle());break;
      case 'reset':viewer?.reset();document.getElementById('camera-view').value='default';syncRotate(false);break;
      case 'plus':viewer?.zoom(.15);break;
      case 'minus':viewer?.zoom(-.15);break;
      case 'labels':stopTest();labelsOn=!labelsOn;b.setAttribute('aria-pressed',String(labelsOn));renderAnchors();break;
      case 'test':testStart();break;
      case 'nextTest':if(activeTest?.answered){activeTest.i++;activeTest.answered=false;testBar();}break;
    }
  });
  document.getElementById('search-open').addEventListener('click',search);
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&document.querySelector('.model-stage.expanded'))fullscreen();
    if(e.key==='/'&&!dialog.open&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)){e.preventDefault();search();}
  });
  document.addEventListener('fullscreenchange',()=>viewer?.resize());
  window.addEventListener('hashchange',routePage);routePage();
})();
