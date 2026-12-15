(() => {
  'use strict';

  const icons = {
    book:'<path d="M12 6c-3-2-6.3-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-2.7-1-6-1-9 1Zm0 0v14"/>',
    cube:'<path d="m12 2.8 8.5 4.6v9.3L12 21.4l-8.5-4.7V7.4zM3.8 7.5l8.2 4.6 8.1-4.6M12 12v9"/>',
    save:'<path d="M6.5 4.5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16l-5.5-3.8-5.5 3.8Z"/>',
    search:'<circle cx="10.6" cy="10.5" r="6.6"/><path d="m15.6 15.5 4.6 4.6"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    done:'<path d="m5 12 4.5 4.5L19 7"/>',
    grid:'<rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><rect x="14" y="14" width="7" height="7" rx="1.2"/>',
    list:'<path d="M8 5h12M8 12h12M8 19h12M3 5h.1M3 12h.1M3 19h.1"/>',
    ring:'<path d="M20.2 11a8.3 8.3 0 1 1-5.4-6.7M15 9l2.5 2.2 4-5"/>'
  };
  const icon = key => '<svg class="dc-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[key]+'</svg>';
  function escape(value) {
    return String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  function plural(n,forms) {
    const v=n%100,k=n%10;
    return n+' '+forms[v>=11&&v<=14?2:k===1?0:k>=2&&k<=4?1:2];
  }
  const topicCount = n => plural(n,['тема','темы','тем']);
  const sectionCount = n => plural(n,['раздел','раздела','разделов']);

  // Group by the study task. The original specialty and source list stay on each lesson.
  const entries={
    tissues:['anatomy','molar-section','Эмаль, дентин, пульпа и цемент'],
    fdi:['anatomy','arch','Квадранты и обозначение зубов'],
    anterior:['anatomy','morphology','Режущие края и бугры'],
    posterior:['anatomy','morphology','Жевательная поверхность и корни'],
    endodontics:['anatomy','canals','От рога пульпы до верхушки корня'],
    periodontium:['anatomy','periodontium','Десна, цемент, связка и кость'],
    occlusion:['development','arch','Опорные бугры и контакты'],
    eruption:['development','eruption','Временный и постоянный прикус'],
    development:['development','eruption','Формирование коронки и корня'],
    caries:['clinical','caries','Деминерализация и ткани зуба'],
    wear:['clinical','molar-section','Эрозия, аттриция и абразия'],
    imaging:['clinical','radiograph','Проекции и ориентиры на снимке'],
    primary:['development','morphology','Коронки и корни временных зубов'],
    prevention:['clinical','caries','Оценка риска и выбор профилактики'],
    'pulp-disease':['clinical','canals','Пульпарный и апикальный диагноз'],
    'perio-disease':['clinical','periodontium','Потеря прикрепления и кости'],
    trauma:['clinical','radiograph','Повреждение зуба и зрелость корня'],
    restoration:['clinical','molar-section','Контактные пункты и рельеф'],
    orthodontics:['clinical','arch','Положение зубов и форма дуг'],
    prosthodontics:['clinical','morphology','Оценка опор и окклюзии']
  };
  const groups=[['all','Все темы'],['anatomy','Анатомия'],['development','Функция и развитие'],['clinical','Клиника']];
  const studyKey='dentalatlas.collection.v1.saved';
  let savedFallback=[];
  function loadSaved() {
    try {
      const raw=localStorage.getItem(studyKey);
      const list=raw===null?savedFallback:JSON.parse(raw);
      return new Set(Array.isArray(list)?list.filter(x=>typeof x==='string'):[]);
    } catch {return new Set(savedFallback);}
  }
  function writeSaved(ids) {
    savedFallback=[...ids];
    try{localStorage.setItem(studyKey,JSON.stringify(savedFallback));}catch{}
  }
  const reading = {term:'',group:'all',status:'all',layout:'grid'};
  function cover(art) {
    return '<div class="dc-well dc-art-'+art+'"><i class="dc-orbit" aria-hidden="true"></i><img src="./media/'+art+'.webp" loading="lazy" decoding="async" alt=""></div>';
  }
  function featureCard(id,title,description,art,href,kind) {
    return '<a href="'+href+'" class="topic-card dc-feature" data-id="'+id+'">'+cover(art)+'<div class="dc-card-copy"><div class="dc-kind">'+icon(kind==='3D-схема'?'cube':'book')+kind+'</div><h3>'+title+'</h3><p>'+description+'</p></div></a>';
  }
  function featured(container) {
    container.innerHTML='<div class="dc dc-feature-grid">'+[
      featureCard('tissues','Ткани зуба',entries.tissues[2],'molar-section','#lesson/tissues','Урок'),
      featureCard('arch','Зубные ряды','Две челюсти и окклюзионные контакты','arch','#lab/arch','3D-схема'),
      featureCard('endodontics','Корневые каналы',entries.endodontics[2],'canals','#lesson/endodontics','Урок'),
      featureCard('periodontium','Пародонт',entries.periodontium[2],'periodontium','#lesson/periodontium','Урок')
    ].join('')+'</div>';
  }
  function normal(text) {
    return String(text||'').toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/[^a-zа-я0-9]+/gi,' ').trim();
  }
  function searchRecord(m) {
    const config=entries[m.id]||['clinical','molar-section',m.category];
    return {module:m,config,title:normal(m.title),terms:normal(m.category+' '+config[2]+' '+m.intro+' '+m.sections.map(s=>s.title).join(' ')),body:normal(m.sections.map(s=>s.body).join(' '))};
  }
  function createCard(record,done,saved) {
    const m=record.module, id=escape(m.id),isDone=done.has(m.id),isSaved=saved.has(m.id);
    return '<article class="dc-entry" data-item="'+id+'"><a class="dc-entry-link topic-card" href="#lesson/'+id+'">'+cover(record.config[1])+
      '<div class="dc-card-copy"><p class="dc-meta">'+(isDone?'<span class="dc-finished">'+icon('done')+' Изучено</span>':escape(m.category))+'<span class="dc-count">'+sectionCount(m.sections.length)+'</span></p>'+
      '<h2>'+escape(m.title)+'</h2><p class="dc-desc">'+escape(record.config[2])+'</p></div></a>'+
      '<button class="dc-bookmark" data-save="'+id+'" type="button" aria-label="'+(isSaved?'Убрать из закладок':'Добавить в закладки')+' — '+escape(m.title)+'" title="'+(isSaved?'Убрать из закладок':'Добавить в закладки')+'" aria-pressed="'+isSaved+'">'+icon('save')+'</button></article>';
  }
  function library(container) {
    const curriculum=window.DentalCurriculum,records=curriculum.modules.map(searchRecord);
    const done=new Set(window.DentalStudy?.completed?.()||[]);
    const saved=loadSaved();
    const doneCount=records.filter(r=>done.has(r.module.id)).length;
    const total=records.length;
    const sectionTotal=records.reduce((n,r)=>n+r.module.sections.length,0);
    const host=document.createElement('div');
    host.className='dc dc-library';
    container.replaceChildren(host);
    host.innerHTML='<header class="dc-heading"><div><h1>Библиотека</h1><p>'+topicCount(total)+' по анатомии и клинической стоматологии · '+sectionCount(sectionTotal)+'</p></div>'+
      '<div class="dc-progress"><div>'+icon('ring')+'<span>Изучено тем</span><strong>'+doneCount+' <small>/ '+total+'</small></strong></div><progress max="'+total+'" value="'+doneCount+'" aria-label="Изучено тем"></progress></div></header>'+
      '<div role="search" class="dc-controls"><label class="dc-search">'+icon('search')+'<input type="search" autocomplete="off" aria-label="Поиск по библиотеке" placeholder="Найти тему, термин или структуру"></label>'+
      '<div class="dc-status" aria-label="Мои темы" role="group"><button type="button" data-status="saved">'+icon('save')+' Закладки <span></span></button><button type="button" data-status="done">'+icon('done')+' Изученные</button></div></div>'+
      '<div class="dc-bar"><div class="dc-groups" aria-label="Направление" role="group">'+groups.map(([key,label])=>'<button type="button" data-group="'+key+'">'+label+'</button>').join('')+'</div>'+
      '<div class="dc-layout" role="group" aria-label="Вид каталога"><button type="button" data-layout="grid" title="Карточки" aria-label="Карточки">'+icon('grid')+'</button><button type="button" data-layout="list" title="Список" aria-label="Список">'+icon('list')+'</button></div></div>'+
      '<p class="dc-results" role="status"></p><div class="dc-catalog library-grid"></div><div class="dc-empty" hidden></div>';
    const input=host.querySelector('input'),grid=host.querySelector('.dc-catalog'),empty=host.querySelector('.dc-empty'),result=host.querySelector('.dc-results');
    input.value=reading.term;
    function refresh() {
      const query=normal(reading.term).split(' ').filter(Boolean);
      const filtered=records.filter(r=>(reading.group==='all'||reading.group===r.config[0])&&(reading.status==='all'||(reading.status==='saved'?saved:done).has(r.module.id)));
      const matches=[];
      for(const record of filtered){
        let score=0,found=true;
        for(const token of query){
          if(record.title.includes(token)) score+=5;
          else if(record.terms.includes(token)) score+=3;
          else if(!record.body.includes(token)){found=false;break;}
        }
        if(found)matches.push({record,score});
      }
      matches.sort((a,b)=>b.score-a.score);
      host.querySelectorAll('[data-group]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.group===reading.group));
      host.querySelectorAll('[data-layout]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.layout===reading.layout));
      host.querySelectorAll('[data-status]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.status===reading.status));
      host.querySelector('[data-status="saved"] span').textContent=saved.size||'';
      grid.classList.toggle('dc-list',reading.layout==='list');
      const isFiltered=query.length||reading.status!=='all'||reading.group!=='all';
      result.classList.toggle('dc-visually-hidden',!isFiltered||matches.length===0);
      result.textContent='В подборке '+topicCount(matches.length);
      grid.innerHTML=matches.map(({record})=>createCard(record,done,saved)).join('');
      empty.hidden=matches.length!==0;
      if(!empty.hidden){
        const message=reading.status==='saved'&&saved.size===0?'Откладывайте нужные темы кнопкой с закладкой на карточке.':reading.status==='done'&&doneCount===0?'Завершите урок, чтобы добавить его в изученные.':'Попробуйте другой термин или сбросьте фильтры.';
        empty.innerHTML=icon(reading.status==='saved'?'save':'search')+'<h2>Тем пока нет</h2><p>'+message+'</p><button type="button" data-reset>Показать все темы</button>';
      }
    }
    input.addEventListener('input',()=>{reading.term=input.value;refresh();});
    host.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(!button)return;
      const {group,status,layout,save}=button.dataset;
      if(group)reading.group=group;
      else if(status)reading.status=reading.status===status?'all':status;
      else if(layout)reading.layout=layout;
      else if(save){
        if(saved.has(save))saved.delete(save);else saved.add(save);
        writeSaved(saved);
      }else if(button.hasAttribute('data-reset')){
        reading.term='';input.value='';reading.group='all';reading.status='all';input.focus();
      }else return;
      refresh();
      if(save){
        const next=host.querySelector('[data-save="'+save+'"]')||host.querySelector('[data-status=saved]');
        next?.focus({preventScroll:true});
      }
    });
    refresh();
  }
  window.DentalCollection=Object.freeze({featured,library});
})();
