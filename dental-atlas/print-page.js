(() => {
  'use strict';

  const directory=size=>size===60?'./print/':'./print/22/';
  const stages=[
    {id:'parts',name:'Детали',title:'Осмотрите две детали',body:'Светлый колпачок воспроизводит эмаль. Под ним находится цельная деталь дентина с корнями и внутренней полостью под пульпу.'},
    {id:'seat',name:'Посадка',title:'Совместите коронку',body:'Совместите асимметричные контуры колпачка и дентина. Опустите колпачок вдоль оси зуба к шейке. Ползунком можно остановить движение и осмотреть посадочные поверхности.'},
    {id:'inspect',name:'Сборка',title:'Проверьте прилегание',body:'Доведите колпачок до посадочного упора. На физической модели сначала проверьте сухую посадку, затем при необходимости зафиксируйте детали по краю стыка.'},
    {id:'fill',name:'Заливка',title:'Заполните полость',body:'Поверните сборку коронкой вниз. Крупное отверстие в дистальном корне служит входом для воска, два отверстия в мезиальном корне выпускают воздух. На разрезе ползунок показывает условный уровень воска.'}
  ];
  const svgPaths={
    back:'<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>',next:'<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
    cube:'<path d="m12 2.8 8.5 4.7v9L12 21.2l-8.5-4.7v-9zM4 7.7l8 4.5 8-4.5M12 12.2v8.5"/>',
    slice:'<path d="m13 3 7 4-8 4.5-7-4zM5 10v6l7 4 7-4v-6M12 14v6"/>',
    reset:'<path d="M3.5 10a8.2 8.2 0 1 1 1 7M3.4 4v6h6"/>',
    rotate:'<path d="M3 12.5c.4 3.1 4.3 5.4 9 5.4s8.8-2.3 8.8-5.7c0-3.1-3.7-5.5-8.2-5.8M6.4 9l-3.2 3.6L1.5 9"/>',
    plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
    drop:'<path d="M12 3s-6 6.8-6 11.1a6 6 0 1 0 12 0C18 9.8 12 3 12 3Z"/>',
    layers:'<path d="m3 7 9-5 9 5-9 5zM3 12l9 5 9-5M3 17l9 5 9-5"/>',
    file:'<path d="M5 3h9l5 5v13H5zM14 3v5h5M8 15h8M8 18h5"/>'
  };
  const icon=name=>'<svg class="dpp-icon" aria-hidden="true" viewBox="0 0 24 24">'+svgPaths[name]+'</svg>';
  const parts=[
    {key:'enamel',name:'Эмаль',description:'Наружный колпачок коронки',file:'FDI36_enamel.stl'},
    {key:'dentin',name:'Дентин',description:'Корневая часть с полостью под пульпу',file:'FDI36_dentin.stl'}
  ];
  const sizeSelector='<div class="dpp-size-select" role="group" aria-label="Размер печатной модели"><strong>Размер модели</strong><div><button type="button" data-size="22"><b>22 мм</b><small>Для тренажёра</small></button><button type="button" data-size="60"><b>60 мм</b><small>Для демонстрации</small></button></div></div>';
  const prepRoute=size=>'#print/36/'+size+'/prep';

  function prepare(container,{size,onSizeChange}){
    const root=document.createElement('section');
    root.className='dpp dpp-prepare';
    root.innerHTML='<div class="dpp-prep-top"><a class="dpp-back" href="#print/36/'+size+'">'+icon('back')+' К сборке моляра 36</a>'+sizeSelector+'</div><div class="dpp-prep-content"></div>';
    container.replaceChildren(root);
    const back=root.querySelector('.dpp-back');
    const controls=root.querySelector('.dpp-size-select');
    const trial=window.DentalPreflight.mount(root.querySelector('.dpp-prep-content'),{size});
    function select(value){
      size=value;
      for(const button of controls.querySelectorAll('button'))button.setAttribute('aria-pressed',String(Number(button.dataset.size)===size));
      back.href='#print/36/'+size;
      trial.setSize(size);
    }
    function change(event){
      const button=event.target.closest('button[data-size]');
      if(!button||Number(button.dataset.size)===size)return;
      select(Number(button.dataset.size));
      onSizeChange?.(size);
    }
    select(size);controls.addEventListener('click',change);
    return {destroy(){controls.removeEventListener('click',change);trial.destroy();root.remove();}};
  }
  function initialStep(v){
    if(Number.isInteger(v)&&v>=0&&v<stages.length)return v;
    const id=stages.findIndex(x=>x.id===v);
    return id<0?0:id;
  }
  function mount(container,options={}){
    const root=document.createElement('section');
    root.className='dpp';container.replaceChildren(root);
    const abort=new AbortController(),signal=abort.signal;
    let controller=null,dead=false,unavailable=false,metadata=null,step=initialStep(options.step);
    let size=Number(options.size)===60?60:22,baseURL=directory(size),generation=0,loadAbort=null;
    const state={explode:1,cut:false,wax:0};
    root.innerHTML='<header class="dpp-header"><div><a href="#atlas/36/section" class="dpp-back">'+icon('back')+' К зубу 36</a><h1>Моляр для 3D-печати</h1><p>Нижний левый первый моляр · FDI 36</p></div><div class="dpp-actions"><a class="dpp-primary dpp-prep-link" href="'+prepRoute(size)+'">'+icon('layers')+' Подготовить к печати</a><a class="dpp-kit" href="'+baseURL+'FDI36_'+size+'mm_print_kit.zip" download>'+icon('download')+' Сборочные STL <small>ZIP</small></a></div></header>'+
      sizeSelector+
      '<div class="dpp-workbench"><div class="dpp-screen"><div class="dpp-scene"><div class="dpp-scene-head"><span>'+icon('cube')+' Сборочная модель</span><button class="dpp-mini" type="button" data-ui="cut" aria-pressed="false" title="Включить или выключить продольный разрез">'+icon('slice')+' Разрез</button></div><div class="dpp-canvas-wrap"><canvas tabindex="0" aria-label="Трёхмерная сборка зуба 36. Перетаскивайте для вращения модели."></canvas></div><div class="dpp-loading" role="status">Загрузка геометрии STL…</div><div class="dpp-legend" aria-label="Материалы"><span class="dpp-enamel">Эмаль</span><span class="dpp-dentin">Дентин</span><span class="dpp-wax" hidden>Воск</span></div><div class="dpp-scene-foot"><span class="dpp-gesture">'+icon('rotate')+' Вращайте модель</span><div class="dpp-tools"><button data-ui="minus" class="dpp-tool" title="Уменьшить масштаб" aria-label="Уменьшить масштаб">'+icon('minus')+'</button><button data-ui="plus" class="dpp-tool" title="Увеличить масштаб" aria-label="Увеличить масштаб">'+icon('plus')+'</button><button data-ui="reset" class="dpp-tool" title="Восстановить ракурс" aria-label="Восстановить ракурс">'+icon('reset')+'</button></div></div></div>'+
      '<div class="dpp-slider-row"><label for="dpp-range"></label><input type="range" id="dpp-range" min="0" max="100" step="1"><output for="dpp-range"></output></div></div>'+
      '<aside class="dpp-guide"><h2>Порядок сборки</h2><div class="dpp-steps" role="group" aria-label="Этап сборки">'+stages.map((s,i)=>'<button data-stage="'+i+'" type="button"><span class="dpp-step-n">'+(i+1)+'</span><span>'+s.name+'</span></button>').join('')+'</div><div class="dpp-step-body" aria-live="polite"><div class="dpp-step-index"></div><h3></h3><p></p></div><div class="dpp-step-nav"><button class="dpp-prev" data-ui="prev" aria-label="Предыдущий этап">'+icon('back')+'</button><button class="dpp-next" data-ui="next"><span></span>'+icon('next')+'</button></div></aside></div>'+
      '<div class="dpp-lower"><section class="dpp-files"><h2>Детали для печати</h2><p class="dpp-sub">Бинарные STL · миллиметры · общая система координат</p>'+parts.map(p=>'<a class="dpp-file" data-file="'+p.file+'" href="'+baseURL+p.file+'" download aria-label="Скачать '+p.name.toLowerCase()+' в формате STL"><span class="dpp-file-icon '+p.key+'">'+icon('cube')+'</span><span class="dpp-file-copy"><strong>'+p.name+'</strong><small>'+p.description+'</small></span><span class="dpp-file-format">STL</span>'+icon('download')+'</a>').join('')+'<dl class="dpp-dimensions" hidden></dl><p class="dpp-purpose"></p></section>'+
      '<section class="dpp-notes"><h2>Печать и сборка</h2><ul><li><strong>Импорт в слайсер.</strong> Откройте обе детали в миллиметрах при масштабе 100%. Для просмотра собранного зуба импортируйте файлы как части одного объекта с сохранением исходных координат.</li><li><strong>Подготовка.</strong> Для раздельной печати ориентируйте детали по отдельности. Уберите поддержки с посадочного контура и сохраните просвет заливного и воздушных каналов. При фотополимерной печати промойте внутреннюю полость до окончательной засветки.</li><li class="dpp-wax-note"></li></ul><p class="dpp-trial">Физическая печать, посадка и пролив пока не испытаны.</p><p class="dpp-source">Анатомическая основа — нижний первый моляр с двумя корнями и тремя каналами. <a href="https://pubmed.ncbi.nlm.nih.gov/21092807/" target="_blank" rel="noopener noreferrer">Обзор морфологии</a></p></section></div>';
    const $=sel=>root.querySelector(sel);
    if(options.onBack) $('.dpp-back').addEventListener('click',e=>{
      if(e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();options.onBack();}
    },{signal});

    function drawGuide(){
      const s=stages[step];
      root.querySelectorAll('[data-stage]').forEach((b,i)=>{
        b.setAttribute('aria-pressed',String(i===step));
        if(i===step)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
      });
      $('.dpp-step-index').textContent='Шаг '+(step+1)+' из '+stages.length;
      $('.dpp-step-body h3').textContent=s.title;
      $('.dpp-step-body p').textContent=s.body;
      $('.dpp-prev').disabled=step===0;
      $('.dpp-next span').textContent=['Примерить колпачок','Собрать зуб','Показать заливку','К началу сборки'][step];
      $('.dpp-slider-row label').textContent=step===3?'Заполнение воском':'Разнесение деталей';
      $('.dpp-wax').hidden=step!==3;
      drawControls();
    }
    function drawControls(){
      const percent=Math.round(100*(step===3?state.wax:state.explode));
      const range=$('#dpp-range');range.value=percent;
      $('.dpp-slider-row output').value=percent+'%';
      $('[data-ui="cut"]').setAttribute('aria-pressed',String(state.cut));
    }
    function changeStep(i,notify=true){
      if(i<0||i>=stages.length)return;
      step=i;state.explode=[1,.32,0,0][step];state.wax=step===3?1:0;state.cut=step===3;
      controller?.setStep(step);drawGuide();
      if(notify)options.onStepChange?.(stages[step].id);
    }
    function failure(){
      if(dead||unavailable)return;
      unavailable=true;root.classList.add('dpp-static');
      $('.dpp-loading').hidden=false;
      $('.dpp-loading').textContent='3D-просмотр недоступен. Детали и схема сборки доступны ниже.';
      root.querySelectorAll('.dpp-tools button,[data-ui="cut"],#dpp-range').forEach(b=>b.disabled=true);
    }
    const range=$('#dpp-range');
    range.addEventListener('input',()=>{
      const v=Number(range.value)/100;
      if(step===3){state.wax=v;controller?.setWax(v);}else{state.explode=v;controller?.setExplode(v);}
      drawControls();
    },{signal});
    root.addEventListener('click',ev=>{
      const b=ev.target.closest('button');if(!b||b.disabled)return;
      if(b.hasAttribute('data-size')){const next=Number(b.dataset.size);if(next!==size){loadSize(next);options.onSizeChange?.(next);}return;}
      if(b.hasAttribute('data-stage')){changeStep(Number(b.dataset.stage));return;}
      switch(b.dataset.ui){
        case 'cut':state.cut=!state.cut;controller?.setCut(state.cut);drawControls();break;
        case 'prev':changeStep(step-1);break;
        case 'next':changeStep((step+1)%stages.length);break;
        case 'minus':controller?.zoom(-1);break;
        case 'plus':controller?.zoom(1);break;
        case 'reset':controller?.reset();controller?.setPose?.(step===3?'port':'default');break;
      }
    },{signal});
    function renderMeta(){
      const grid=$('.dpp-dimensions');
      const rows=metadata?.specs||[];grid.replaceChildren();
      for(const [key,val] of rows){
        const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
        dt.textContent=key;dd.textContent=val;row.append(dt,dd);grid.append(row);
      }
      grid.hidden=!rows.length;
      $('.dpp-purpose').textContent=size===22?'Габарит приближен к натуральному. Корневые отверстия и просветы увеличены для заливки воска.':'Увеличенная учебная модель для демонстрации сборки и внутреннего строения.';
      const note=$('.dpp-wax-note');note.replaceChildren();
      const title=document.createElement('strong');title.textContent='Заливка воска. ';
      note.append(title,document.createTextNode(metadata?.fillInstruction||'Установите зуб коронкой вниз и оставьте оба выхода в мезиальном корне открытыми. Подавайте воск в крупное отверстие дистального корня до его появления у обоих выходов.'));
      drawGuide();
    }
    function loadSize(nextSize){
      size=nextSize;baseURL=directory(size);const token=++generation;
      loadAbort?.abort();loadAbort=new AbortController();
      controller?.destroy?.();controller=null;metadata=null;unavailable=false;
      root.classList.remove('dpp-static');$('.dpp-loading').textContent='Загрузка геометрии STL…';$('.dpp-loading').hidden=false;
      root.querySelectorAll('.dpp-tools button,[data-ui="cut"],#dpp-range').forEach(b=>b.disabled=false);
      root.querySelectorAll('[data-size]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.size)===size)));
      root.querySelectorAll('[data-file]').forEach(a=>{a.href=baseURL+a.dataset.file;a.download='FDI36_'+size+'mm_'+a.dataset.file.replace('FDI36_','');});
      $('.dpp-prep-link').href=prepRoute(size);
      $('.dpp-kit').href=baseURL+'FDI36_'+size+'mm_print_kit.zip';$('.dpp-kit').download='FDI36_'+size+'mm_print_kit.zip';
      const canvas=$('canvas').cloneNode(false);$('canvas').replaceWith(canvas);
      const live=()=>!dead&&generation===token;
      renderMeta();changeStep(step,false);
      fetch(baseURL+'model.json',{signal:loadAbort.signal}).then(r=>r.ok?r.json():null).then(json=>{
        if(!live()||!json)return;
        metadata=readModel(json);renderMeta();
      }).catch(()=>{});
      try{
        controller=window.DentalPrintViewer.mount(canvas,{
          baseURL,onError:()=>{if(live())failure();},
          onReady:()=>{if(live()&&!unavailable)$('.dpp-loading').hidden=true;},
          onChange:update=>{
            if(!live()||!update)return;
            if(Number.isFinite(update.explode))state.explode=update.explode;
            if(typeof update.cut==='boolean')state.cut=update.cut;
            if(Number.isFinite(update.wax))state.wax=update.wax;
            drawControls();
          }
        });
        changeStep(step,false);
        Promise.resolve(controller.ready).then(()=>{if(live()&&!unavailable)$('.dpp-loading').hidden=true;},()=>{if(live())failure();});
      }catch{failure();}
    }
    loadSize(size);
    return {destroy(){dead=true;generation++;abort.abort();loadAbort?.abort();controller?.destroy?.();}};
  }

  function readModel(json){
    const n=(v,d=2)=>Number(v).toLocaleString('ru-RU',{maximumFractionDigits:d});
    const dims=json.dimensions_mm;
    if(!Array.isArray(dims)||dims.length!==3||!dims.every(Number.isFinite))return {specs:[]};
    const specs=[['Габариты X × Y × Z',dims.map(v=>n(v)).join(' × ')+' мм'],
        ['Расчётный объём полости',n(json.wax_volume_ml,3)+' мл'],
        ['Посадочный зазор на сторону',n(json.radial_clearance_mm)+' мм'],
        ['Зазор над крышей дентина',n(json.roof_clearance_mm)+' мм'],
        ['Вход / заливной канал','Ø '+n(json.fill_diameter_mm)+' / '+n(json.runner_diameter_mm)+' мм'],
        ['Выходы воздуха',json.vent_count+' × Ø '+n(json.vent_diameter_mm)+' мм']];
    return {specs,fillInstruction:'Установите зуб коронкой вниз. Медленно подавайте воск в дистальный вход Ø '+n(json.fill_diameter_mm)+' мм, оставляя оба мезиальных выхода Ø '+n(json.vent_diameter_mm)+' мм открытыми. Появление воска у обоих выходов позволяет проверить проход по ветвям. Подберите температуру по характеристикам воска и печатного материала.'};
  }
  window.DentalPrintPage=Object.freeze({mount,prepare});
})();
