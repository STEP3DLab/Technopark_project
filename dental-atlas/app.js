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
    printer:'<path d="M7 7V3h10v4M7 16H4V8h16v8h-3M7 13h10v8H7zm9-3h1"/>',
    compare:'<rect x="2.5" y="4" width="7.5" height="16" rx="1.5"/><rect x="14" y="4" width="7.5" height="16" rx="1.5"/>',
    compass:'<circle cx="12" cy="12" r="9"/><path d="m16.5 7.5-3 6-6 3 3-6z"/>',
    sliders:'<path d="M3 7h7m4 0h7M3 17h11m4 0h3"/><circle cx="12" cy="7" r="2"/><circle cx="16" cy="17" r="2"/>',
    exploded:'<path d="m3 7 9-5 9 5-9 5-9-5Zm0 5 9 5 9-5M3 17l9 5 9-5"/>',
    layers:'<path d="m3 7 9-5 9 5-9 5-9-5Zm0 5 9 5 9-5M3 17l9 5 9-5"/>',
    pointer:'<path d="m5 2 14 11-7 .8-2.7 6.1z"/>',
    link:'<path d="m9 15 6-6m-4.5-2 2.7-2.7a4.6 4.6 0 0 1 6.5 6.5l-2.5 2.5M7 10.3l-2.6 2.6a4.6 4.6 0 0 0 6.5 6.5l2.6-2.6"/>',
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
  const routes={atlas:'3D-атлас',print:'Зуб 36 для 3D-печати',compare:'Сравнение зубов',lab:'Лаборатория',library:'Библиотека',quiz:'Практикум',lesson:'Учебная тема',sources:'Источники и модели'};
  const modetitles={section:'Разрез',surface:'Поверхность',canals:'Каналы',exploded:'Разборка'};
  const toothNames=['','Центральный резец','Боковой резец','Клык','Первый премоляр','Второй премоляр','Первый моляр','Второй моляр','Третий моляр'];
  const segments=[[18,17,16,15,14,13,12,11],[21,22,23,24,25,26,27,28],[48,47,46,45,44,43,42,41],[31,32,33,34,35,36,37,38]];
  const primarySegments=[[55,54,53,52,51],[61,62,63,64,65],[85,84,83,82,81],[71,72,73,74,75]];
  const allTeeth=[...segments.flat(),...primarySegments.flat()];
  function toothData(fdi){
    const digit=Math.floor(fdi/10),arch=(digit-1)%4+1,pos=fdi%10,primary=digit>4;
    return {title:primary&&pos>=4?['Первый моляр','Второй моляр'][pos-4]:toothNames[pos],type:primary?'Временный зуб':'Постоянный зуб',side:(arch<3?'Верхняя челюсть':'Нижняя челюсть')+' · '+([1,4].includes(arch)?'справа':'слева')};
  }
  let viewer=null, lab=null, compare=null, printStudio=null, tour=null, tourState=null, pickerControl=null;
  let route='',selected=36,mode='section',labelsOn=true,visibility={},selectedLayer='',isolated=false,activeTest=null,lastFocus=null;
  let returnQuiz='#library', previous='';
  function go(hash){if(location.hash===hash){routePage();return;} location.hash=hash;}
  function modelLink(number,view='section'){go('#atlas/'+number+'/'+(modetitles[view]?view:'section'));}
  function header(kicker,title,lead,symbol){return '<header class="simple-head"><div class="kicker">'+icon(symbol)+' '+kicker+'</div><h1>'+title+'</h1><p>'+lead+'</p></header>';}
  function setRouteNav(r){const nav={lesson:'library',sources:'library',compare:'atlas',print:'atlas'}[r]||r;document.querySelectorAll('[data-link]').forEach(a=>{if(a.dataset.link===nav)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});}
  function cleanup(){
    if(printStudio){printStudio.destroy();printStudio=null;}
    closeTour(false);if(compare){compare.destroy();compare=null;}
    if(pickerControl){pickerControl.destroy?.();pickerControl=null;}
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
      atlas();if(tokens[3]==='tour'&&viewer)startTour();
    }else if(r==='print'){
      let size=tokens[2]==='60'?60:22;
      const steps=['parts','seat','inspect','fill'];let step=steps.includes(tokens[3])?tokens[3]:'parts';
      const preparing=tokens[3]==='prep';
      const syncRoute=()=>history.replaceState(null,'','#print/36/'+size+(preparing?'/prep':step==='parts'?'':'/'+step));
      main.innerHTML='<div class="content-inner work-surface"><div id="print-host"></div></div>';
      const mount=preparing?window.DentalPrintPage.prepare:window.DentalPrintPage.mount;
      printStudio=mount(document.getElementById('print-host'),{size,step,
        onBack:()=>modelLink(36,'section'),onSizeChange:value=>{size=Number(value)===60?60:22;syncRoute();},
        onStepChange:value=>{step=steps.includes(value)?value:'parts';syncRoute();}
      });
    }else if(r==='compare'){
      const left=allTeeth.includes(+tokens[1])?+tokens[1]:selected,right=allTeeth.includes(+tokens[2])?+tokens[2]:(left===16?36:16);
      main.innerHTML='<div class="content-inner work-surface"><header class="simple-head"><a class="back-link" href="#atlas/'+left+'/section">‹ К модели зуба '+left+'</a><h1>Сравнение зубов</h1><p>Поверните любую из моделей — второй зуб повторит движение.</p></header><div id="compare-host"></div></div>';
      compare=window.DentalCompare.mount(document.getElementById('compare-host'),{left,right,allTeeth,toothData,icon,onPair:(a,b)=>{history.replaceState(null,'','#compare/'+a+'/'+b);main.querySelector('.back-link').href='#atlas/'+a+'/section';main.querySelector('.back-link').textContent='‹ К модели зуба '+a;}});
    }else if(r==='library')library();
    else if(r==='lab'){
      main.innerHTML='<div class="content-inner work-surface">'+header('Трёхмерные схемы','Визуальная <em>лаборатория</em>','Исследуйте зубные ряды и наблюдайте, как меняются структуры по этапам.','flask')+'<div id="lab-host"></div></div>';
      lab=window.DentalLab.mount(document.getElementById('lab-host'),{mode:['arch','eruption','decay'].includes(tokens[1])?tokens[1]:'arch',onSelectTooth:fdi=>modelLink(fdi),onModeChange:next=>history.replaceState(null,'','#lab/'+next)});
    }else if(r==='sources')sources();
    else{
      main.innerHTML='<div class="content-inner work-surface"><div id="study-host"></div></div>';
      const host=document.getElementById('study-host');
      const actions={onLibrary:()=>go('#library'),onAtlas:(fdi,v)=>modelLink(allTeeth.includes(Number(fdi))?Number(fdi):36,v),onLab:k=>go('#lab/'+(k||'arch')),onQuiz:id=>go('#quiz/'+(id||'')),onExit:()=>go(returnQuiz)};
      const module=data.modules.find(m=>m.id===tokens[1]);
      if(r==='lesson')window.DentalStudy.lesson(host,(module||data.modules[0]).id,actions);
      else window.DentalStudy.quiz(host,{...actions,moduleId:module?.id});
    }
    document.title=(r==='print'&&tokens[3]==='prep'?'Первая печать моляра 36':r==='atlas'?toothData(selected).title+' '+selected:r==='lesson'?(data.modules.find(m=>m.id===tokens[1])?.title||'Учебная тема'):routes[r])+' · Denta Atlas';
    window.scrollTo({top:0,behavior:'instant'});
  }
  function quadrantNav(){
    const q=Math.floor(selected/10),row=[...segments,...primarySegments].find(nums=>nums.includes(selected));
    return '<nav class="quadrant-strip" aria-label="Выбрать соседний зуб в квадранте '+q+'"><div>Квадрант '+q+'</div><div class="quadrant-teeth">'+row.map(n=>'<a href="#atlas/'+n+'/'+mode+'" '+(n===selected?'aria-current="true" ':'')+'aria-label="Зуб '+n+' · '+toothData(n).title+'" title="'+n+' · '+toothData(n).title+'">'+window.DentalPicker.glyph(n)+'<span>'+n+'</span></a>').join('')+'</div></nav>';
  }
  function atlas(){
    const tooth=toothData(selected);selectedLayer='';isolated=false;
    visibility={enamel:true,dentin:true,pulp:true,cement:true};
    const title=esc(tooth.title),dentition=selected>=50?'Временные зубы':'Постоянные зубы';
    const modes=['surface','section','canals','exploded'].map(k=>'<button type="button" data-mode="'+k+'" aria-pressed="'+(k===mode)+'">'+icon(k==='surface'?'cube':k)+'<span>'+modetitles[k]+'</span></button>').join('');
    main.innerHTML='<div class="content-inner"><header class="atlas-intro"><div class="atlas-id"><div class="trail"><span>3D-атлас</span>'+icon('chevron')+'<button data-action="picker">'+dentition+'</button></div><div class="specimen-title"><h1>'+title+'</h1><button class="id-tag" data-action="picker" aria-label="Выбрать зуб. Сейчас FDI '+selected+'"><small>FDI</small> '+selected+'</button></div><p class="specimen-meta">'+tooth.side+'</p></div>'+quadrantNav()+'<div class="intro-actions">'+(selected===36?'<a class="lightbtn print-entry" href="#print/36/22">'+icon('printer')+' Сборка и STL</a>':'')+'<button class="lightbtn" data-action="compare">'+icon('compare')+' Сравнить</button><button class="primary" data-action="picker">'+icon('grid')+' Выбрать зуб</button></div></header>'+
      '<section class="viewer-layout" aria-label="Модель зуба и инструменты"><div class="workbench-art"><div class="model-stage" id="model-stage"><div class="scene-orbit" aria-hidden="true"></div><div class="stage-floor" aria-hidden="true"></div><div class="model-stage-head"><span class="scene-tag">'+icon('cube')+'<span id="scene-title"></span></span><button class="round-control" data-action="full" aria-label="Во весь экран" title="Во весь экран">'+icon('full')+'</button></div><div class="model-viewport"><canvas id="model-canvas" tabindex="0" aria-label="Трёхмерный зуб '+selected+'. Вращайте перетаскиванием или клавишами со стрелками."></canvas><div class="viewport-labels" id="model-labels"></div></div><div id="axis-key" class="axis-key" aria-hidden="true"></div><div id="test-slot"></div><div class="stage-bottom"><div class="tool-group"><button class="toolbtn" data-action="rotate" aria-pressed="false" title="Автовращение">'+icon('rotate')+' <span>Вращать</span></button><label class="view-select">'+icon('scope')+'<select id="camera-view" aria-label="Ракурс модели"><option value="default">Ракурс</option><option value="front">Спереди</option><option value="occlusal">Со стороны коронки</option><option value="side">Сбоку</option><option value="back">Сзади</option></select></label></div><div class="tool-group"><button class="toolbtn" data-action="minus" title="Уменьшить" aria-label="Уменьшить">'+icon('minus')+'</button><span id="zoom-level" class="zoom-level">100%</span><button class="toolbtn" data-action="plus" title="Увеличить" aria-label="Увеличить">'+icon('plus')+'</button><button class="toolbtn" data-action="reset" title="Исходный ракурс" aria-label="Исходный ракурс">'+icon('reset')+'</button></div></div></div><div id="explode-controls" hidden><label for="explode-slider">Раздвижение тканей</label><input id="explode-slider" type="range" min="0" max="100" step="1" value="72"><output for="explode-slider">72%</output></div><div class="mode-tabs" role="group" aria-label="Режим просмотра">'+modes+'</div></div>'+
      '<aside class="control-panel"><div id="standard-panel"><div class="inspector-heading"><div><div class="kicker">'+icon('sliders')+' Инспектор модели</div><h2>Ткани зуба</h2></div><button class="compact-labels" data-action="labels" aria-label="Подписи на модели" title="Подписи на модели" aria-pressed="'+labelsOn+'">'+icon('tags')+'<span>Подписи</span></button></div><div id="layers"></div><div id="layer-info" class="layer-info"></div><div class="learning-actions"><button class="guided-action" data-action="tour">'+icon('compass')+'<span>Разбор с подсказками</span>'+icon('play')+'</button><button class="practice-trigger" data-action="test">'+icon('cap')+' Найти ткань на модели</button></div></div><div id="tour-host" hidden></div></aside></section>'+
      '<section class="learning-section"><div class="section-top"><div class="section-head"><span class="section-glyph">'+icon('book')+'</span><h2 class="section-title">Учебные разделы</h2></div><a class="text-link" href="#library">Вся библиотека '+icon('chevron')+'</a></div><div id="featured-topics"></div></section><section class="process-section"><div class="section-top"><div class="section-head"><span class="section-glyph">'+icon('flask')+'</span><h2 class="section-title">Процессы в динамике</h2></div></div><div class="process-grid">'+[['eruption','Прорезывание моляра','Проследите путь коронки к окклюзионной плоскости.','eruption'],['decay','Развитие кариеса','Посмотрите, как фиссурное поражение распространяется вглубь.','caries']].map(([id,name,copy,img])=>'<a class="process-card" href="#lab/'+id+'"><div class="process-image '+id+'"><img loading="lazy" src="./media/'+img+'.webp" alt=""></div><div class="process-body"><span class="process-tag">'+icon('play')+' Анимация · 4 этапа</span><h3>'+name+'</h3><p>'+copy+'</p></div></a>').join('')+'</div></section></div>';
    window.DentalCollection.featured(document.getElementById('featured-topics'));
    renderLayers();updateModeUI();
    const canvas=document.getElementById('model-canvas');
    try{
      viewer=new window.DentalViewer(canvas,selected);viewer.setMode(mode);
      document.getElementById('camera-view').addEventListener('change',e=>{stopTest();viewer.setView(e.target.value);syncRotate(false);});
      canvas.addEventListener('dentaltissue',e=>{const key=e.detail?.key;if(!tissues[key]||tour)return;if(activeTest)answerModel(key);else tissueFocus(key,true);});
      const slider=document.getElementById('explode-slider');
      slider.addEventListener('input',()=>{viewer.setExplode(Number(slider.value)/100);slider.nextElementSibling.value=slider.value+'%';});
      canvas.addEventListener('dentalview',()=>{
        if(!viewer)return;renderAnchors();renderAxes();
        const b=main.querySelector('[data-action=rotate]');if(b&&b.classList.contains('is-on')!==viewer.auto)syncRotate(viewer.auto);
        document.getElementById('zoom-level').textContent=Math.round(viewer.magnification*100)+'%';
        if(mode==='exploded'&&document.activeElement!==slider){slider.value=Math.round((viewer.getExplode?.()??.72)*100);slider.nextElementSibling.value=slider.value+'%';}
      });
      requestAnimationFrame(()=>viewer?.resize());
    }catch(error){
      canvas.insertAdjacentHTML('beforebegin','<img class="model-art" src="./media/molar-section.webp" alt="Учебная иллюстрация продольного среза моляра">');
      document.getElementById('scene-title').textContent='Иллюстрация моляра · 3D недоступно';
      main.querySelectorAll('.stage-bottom button,.mode-tabs button,.eye,[data-action=test],[data-action=tour],[data-action=labels],#camera-view').forEach(b=>b.disabled=true);
      console.error('Не удалось открыть 3D-модель',error);
    }
  }
  const modeInfo={
    surface:['Наружная поверхность','Поверните модель и рассмотрите переход от коронки к корню.'],
    section:['Продольный срез','Коснитесь ткани на срезе или её подписи. Поверните зуб, чтобы рассмотреть его с другой стороны.'],
    canals:['Система каналов','Вращайте прозрачную коронку и проследите пульпу от камеры к корням.'],
    exploded:['Разборка по тканям','Передвигайте ползунок, чтобы развести ткани в пространстве и собрать зуб обратно.']
  };
  function renderAxes(){
    const host=document.getElementById('axis-key');if(!host||!viewer)return;
    const m=viewer.matrix();const signature=m.map(v=>v.toFixed(2)).join(',');if(host.dataset.pose===signature)return;
    host.dataset.pose=signature;
    const lines=[['X',0,'#d49c81'],['Y',3,'#c3d58c'],['Z',6,'#84b8c3']].map(([label,i,color])=>{
      const x=29+m[i]*15,y=26-m[i+1]*15;return '<path d="M29 26L'+x+' '+y+'" stroke="'+color+'" stroke-width="1.2"/><text x="'+(29+m[i]*21)+'" y="'+(28-m[i+1]*21)+'" text-anchor="middle" fill="'+color+'" font-size="7">'+label+'</text>';
    }).join('');host.innerHTML='<svg viewBox="0 0 58 54">'+lines+'</svg>';
  }
  function updateModeUI(){
    main.querySelectorAll('.quadrant-teeth a').forEach(a=>{a.hash=a.hash.replace(/[^/]+$/,mode);});
    main.querySelectorAll('.mode-tabs [data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
    const title=document.getElementById('scene-title');if(title)title.textContent=modeInfo[mode][0];
    const slider=document.getElementById('explode-controls');if(slider)slider.hidden=mode!=='exploded';
    const el=document.getElementById('layer-info');if(!el)return;
    const cue=main.querySelector('[data-action=tour] span');if(cue)cue.textContent=window.DentalTour.completed(selected)?'Повторить разбор':'Разбор с подсказками';
    if(selectedLayer){
      const t=tissues[selectedLayer];el.classList.add('selected');el.style.setProperty('--layer-color',t.tint);
      el.innerHTML='<div class="info-heading"><strong>'+t.name+'</strong><button data-action="clearLayer" title="Свернуть описание" aria-label="Свернуть описание">'+icon('cross')+'</button></div><p>'+t.def+'</p><button class="isolate" data-action="isolate">'+icon(isolated?'layers':'scope')+(isolated?' Показать все ткани':' Изолировать ткань')+'</button><button class="back-model" data-action="backModel">К модели</button>';
    }else{
      el.classList.remove('selected');el.innerHTML='<div class="info-heading"><span>'+icon('pointer')+' Как исследовать</span></div><p>'+modeInfo[mode][1]+'</p>';
    }
  }
  function renderLayers(){
    document.getElementById('layers').innerHTML=Object.entries(tissues).map(([k,t])=>'<div class="layer-row '+(visibility[k]?'':'off')+(k===selectedLayer?' selected':'')+'" style="--layer-color:'+t.tint+'"><button class="layer-name" data-tissue="'+k+'" aria-pressed="'+(k===selectedLayer)+'"><i class="tissue-specimen '+k+'"></i><span>'+t.name+'<small lang="la">'+t.latin+'</small></span></button><button class="eye" data-eye="'+k+'" aria-label="'+(visibility[k]?'Скрыть':'Показать')+' слой: '+t.name+'" aria-pressed="'+visibility[k]+'" title="'+(visibility[k]?'Скрыть':'Показать')+' слой">'+icon(visibility[k]?'eye':'eyeOff')+'</button></div>').join('');
  }
  function setVisibility(k,value){visibility[k]=value;viewer?.setLayer(k,value);}
  function allLayers(){Object.keys(tissues).forEach(k=>setVisibility(k,true));isolated=false;}
  function tissueFocus(k,fromModel=false){
    if(!tissues[k])return;stopTest();if(tour)closeTour();if(isolated&&selectedLayer!==k)allLayers();
    selectedLayer=selectedLayer===k?'':k;if(!selectedLayer&&isolated)allLayers();
    if(selectedLayer&&!visibility[k])setVisibility(k,true);
    renderLayers();updateModeUI();renderAnchors();
    if(fromModel&&selectedLayer&&window.innerWidth<=700){document.getElementById('layer-info')?.scrollIntoView({block:'center',behavior:motion()});}
  }
  function motion(){return matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth';}
  function closeTour(restore=true){
    if(!tour)return;const saved=tourState;tour.destroy();tour=null;tourState=null;
    const standard=document.getElementById('standard-panel');if(!standard)return;
    standard.hidden=false;document.getElementById('tour-host').hidden=true;main.querySelector('.viewer-layout').classList.remove('tour-open');
    if(restore&&saved&&viewer){
      mode=saved.mode;viewer.setMode(mode);selectedLayer=saved.layer;isolated=saved.isolated;labelsOn=saved.labels;
      for(const [key,val] of Object.entries(saved.visibility))setVisibility(key,val);
      viewer.angle=saved.angle;viewer.pitch=saved.pitch;viewer.roll=saved.roll;viewer.magnification=saved.zoom;viewer.requestDraw();
      if(mode==='exploded')viewer.setExplode(saved.explode);document.getElementById('camera-view').value=saved.view;
      main.querySelector('[data-action=labels]').setAttribute('aria-pressed',String(labelsOn));
      renderLayers();updateModeUI();renderAnchors();history.replaceState(null,'','#atlas/'+selected+'/'+mode);
    }
  }
  function startTour(){
    if(!viewer||tour)return;stopTest();
    tourState={mode,layer:selectedLayer,isolated,visibility:{...visibility},labels:labelsOn,angle:viewer.angle,pitch:viewer.pitch,roll:viewer.roll,zoom:viewer.magnification,explode:viewer.getExplode?.()||0,view:document.getElementById('camera-view').value};
    const host=document.getElementById('tour-host');document.getElementById('standard-panel').hidden=true;host.hidden=false;main.querySelector('.viewer-layout').classList.add('tour-open');
    allLayers();viewer.reset();syncRotate(false);labelsOn=true;
    const done=()=>{closeTour();main.querySelector('[data-action=tour]')?.focus({preventScroll:true});};
    let lastStep='';
    tour=window.DentalTour.start(host,{fdi:selected,onClose:done,onFinish:done,onStep:step=>{
      const key=[step.mode,step.view,step.layer].join('/');if(key===lastStep){if(step.progress!=null)viewer.setExplode(step.progress);return;}lastStep=key;
      mode=step.mode;viewer.setMode(mode);viewer.setView(step.view||'default');document.getElementById('camera-view').value=step.view||'default';
      selectedLayer=step.layer||'';if(mode==='exploded'&&step.progress!=null)viewer.setExplode(step.progress);
      updateModeUI();renderAnchors();renderLayers();
    }});
    if(window.innerWidth<=700){const layout=main.querySelector('.viewer-layout');layout.scrollIntoView({block:'start',behavior:motion()});}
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
      lines+='<path d="M'+x+' '+y+'H'+elbow+'L'+ax.toFixed(1)+' '+ay.toFixed(1)+'" fill="none" stroke="#879691" stroke-width="1"/><circle cx="'+ax.toFixed(1)+'" cy="'+ay.toFixed(1)+'" r="2.6" fill="#e2ecbb" stroke="#55634f" stroke-width="1.2"/>';
      tags+='<button class="pointer-label '+p.side+(selectedLayer===k?' current':'')+'" data-anchor="'+k+'" style="left:'+x+'px;top:'+y+'px">'+(activeTest?'':'<i class="color-dot" style="--tint:'+tissues[k].tint+'"></i>')+name+'</button>';
    });
    const stamp=lines+tags;if(box._last===stamp&&box.childElementCount)return;
    box._last=stamp;box.innerHTML='<svg aria-hidden="true">'+lines+'</svg>'+tags;
  }
  function setMode(v){
    if(!viewer||!Object.hasOwn(modetitles,v))return;
    stopTest();if(tour)closeTour(false);if(isolated)allLayers();selectedLayer='';mode=v;viewer.setMode(v);
    renderLayers();updateModeUI();
    history.replaceState(null,'','#atlas/'+selected+'/'+mode);renderAnchors();
  }
  function stopTest(){
    if(!activeTest)return;activeTest=null;document.getElementById('model-stage')?.classList.remove('testing');
    document.getElementById('test-slot')?.replaceChildren();const b=main.querySelector('[data-action=test]');if(b)b.innerHTML=icon('cap')+' Найти ткань на модели';renderAnchors();
  }
  function randomize(arr){for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}return arr;}
  function testStart(){
    if(activeTest){stopTest();return;}if(tour)closeTour();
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
  function library(){main.innerHTML='<div class="content-inner work-surface"><div id="collection-host"></div></div>';window.DentalCollection.library(document.getElementById('collection-host'));}
  function sources(){
    main.innerHTML='<div class="content-inner work-surface">'+header('Об атласе','Источники <em>и модели</em>','Публикации, руководства и профессиональная терминология по разделам атласа.','book')+
      '<p class="model-notes">Трёхмерные модели в атласе построены по типовым анатомическим признакам. Изолированные зубы показаны коронкой вверх, чтобы было легче сравнивать их между собой. Форма и число корней, конфигурация каналов, толщина слоёв и характер контактов у конкретного пациента могут отличаться. Цвета срезов и прозрачность тканей подобраны для обучения. Проекции и этапы процессов схематичны.</p><div class="source-list">'+data.modules.map(m=>'<article><h2>'+esc(m.title)+'</h2>'+m.sources.map(s=>'<a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.title)+'</a>').join('')+'</article>').join('')+'</div></div>';
  }
  function openDialog(title,content,lead=''){
    if(dialog.open)dialog.close();lastFocus=document.activeElement;
    inner.innerHTML='<div class="dialog-pad"><div class="dialog-head"><div><h2 class="modal-title" id="dialog-title">'+esc(title)+'</h2>'+(lead?'<p>'+esc(lead)+'</p>':'')+'</div><button class="round-control" data-close aria-label="Закрыть">'+icon('cross')+'</button></div>'+content+'</div>';
    dialog.showModal();document.body.classList.add('dialog-open');
  }
  dialog.addEventListener('close',()=>{if(dialog.open)return;document.body.classList.remove('dialog-open');if(pickerControl){pickerControl.destroy?.();pickerControl=null;}if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});});
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}if(e.target.closest('[data-close]'))dialog.close();});
  function picker(){
    if(dialog.open)dialog.close();lastFocus=document.activeElement;inner.replaceChildren();
    pickerControl=window.DentalPicker.mount(inner,{fdi:selected,onSelect:n=>{dialog.close();modelLink(n,mode);},onLab:()=>{dialog.close();go('#lab/arch');},onClose:()=>dialog.close()});
    dialog.showModal();document.body.classList.add('dialog-open');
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
        if(['подготовка к первой печати','пробник','калибровка','слои','слой','слайсер','3mf','пробная печать'].some(t=>norm(t).includes(q)||q.includes(norm(t))))hits.push({score:0,title:'Подготовка к первой печати',detail:'FDI 36 · Пробники, сечения и файлы для слайсера',link:'#print/36/22/prep'});
        if(['3d-печать','3d','3д','stl','печать','печати','принтер','сборка','сборки','воск','воска','заливка','скачать','тренажёр','моляр','36'].some(t=>norm(t).includes(q)||q.includes(norm(t))))hits.push({score:0,title:'Первый моляр 36 для 3D-печати',detail:'Два размера · Сборка и STL',link:'#print/36/22'});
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
    if(b.dataset.eye){stopTest();const k=b.dataset.eye;isolated=false;setVisibility(k,!visibility[k]);if(!visibility[k]&&selectedLayer===k)selectedLayer='';renderLayers();updateModeUI();renderAnchors();main.querySelector('[data-eye="'+k+'"]')?.focus({preventScroll:true});return;}
    if(b.dataset.tissue){tissueFocus(b.dataset.tissue);main.querySelector('[data-tissue="'+b.dataset.tissue+'"]')?.focus({preventScroll:true});return;}
    if(b.dataset.anchor){if(activeTest)answerModel(b.dataset.anchor);else if(!tour)tissueFocus(b.dataset.anchor,true);return;}
    switch(b.dataset.action){
      case 'tour':startTour();break;
      case 'compare':go('#compare/'+selected+'/'+(selected===16?36:16));break;
      case 'backModel':document.getElementById('model-stage').scrollIntoView({block:'center',behavior:motion()});break;
      case 'clearLayer':if(isolated)allLayers();selectedLayer='';renderLayers();updateModeUI();renderAnchors();break;
      case 'isolate':if(!selectedLayer||!viewer)break;if(isolated)allLayers();else{isolated=true;Object.keys(tissues).forEach(k=>setVisibility(k,k===selectedLayer));}renderLayers();updateModeUI();renderAnchors();break;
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
    if((e.key==='k'||e.key==='K')&&(e.ctrlKey||e.metaKey)){e.preventDefault();if(!dialog.open)search();return;}
    if(e.key==='/'&&!dialog.open&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)){e.preventDefault();search();}
  });
  document.addEventListener('fullscreenchange',()=>viewer?.resize());
  document.getElementById('skip-main').addEventListener('click',e=>{e.preventDefault();main.focus();main.scrollIntoView();});
  window.addEventListener('hashchange',routePage);routePage();
})();
