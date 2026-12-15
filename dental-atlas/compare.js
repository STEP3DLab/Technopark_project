(() => {
  'use strict';
  const presets = [
    {pair:[16,36], title:'Верхний и нижний моляры', task:'Посчитайте корни на обеих моделях. Поверните зубы со стороны коронки и сравните расположение бугров.'},
    {pair:[75,36], title:'Временный и постоянный моляры', task:'Сопоставьте расхождение корней. Затем откройте срез и сравните, какую часть коронки занимает пульпарная камера.'},
    {pair:[11,13], title:'Резец и клык', task:'Найдите режущий край резца и вершину бугра клыка. Сравните контуры коронок с передней и боковой сторон.'}
  ];
  const modes={surface:'Поверхность',section:'Срез',canals:'Каналы'};
  function mount(host,{left,right,allTeeth,toothData,onPair,icon}){
    const sides=[left,right],state={mode:'surface',sync:true},models=[],abort=new AbortController();
    const opts=selected=>[false,true].map(primary=>'<optgroup label="'+(primary?'Временные':'Постоянные')+'">'+allTeeth.filter(n=>(n>=50)===primary).map(n=>'<option value="'+n+'" '+(n===selected?'selected':'')+'>'+n+' · '+toothData(n).title+'</option>').join('')+'</optgroup>').join('');
    host.innerHTML='<div class="compare-top"><div class="chip-list" aria-label="Пары для сравнения">'+presets.map((p,i)=>'<button data-pair="'+i+'">'+p.title+'</button>').join('')+'</div></div><div class="cmp-grid">'+sides.map((num,i)=>'<article class="cmp-item"><div class="cmp-selector"><span class="cmp-letter">'+(i===0?'A':'B')+'</span><div><select aria-label="Зуб '+(i?'B':'A')+'" data-side="'+i+'">'+opts(num)+'</select><div class="cmp-caption"></div></div></div><div class="cmp-viewport"><canvas tabindex="0" aria-label="3D-модель '+num+'. Стрелки вращают модель."></canvas></div></article>').join('')+'</div><div class="cmp-controls"><div class="chip-list" role="group" aria-label="Режим сравнения">'+Object.entries(modes).map(([k,t])=>'<button data-cmp-mode="'+k+'">'+t+'</button>').join('')+'</div><button class="lightbtn" data-sync>'+icon('link')+' <span>Связать ракурсы</span></button><button class="round-control" data-cmp-reset aria-label="Сбросить ракурс" title="Сбросить ракурс">'+icon('reset')+'</button></div><article class="cmp-task"><div>'+icon('scope')+' <strong>Что сравнить</strong></div><p></p><small>Модели вписаны в кадр по отдельности. Для сравнения доступны форма и пропорции.</small></article>';
    const canvases=[...host.querySelectorAll('canvas')];
    const keys=['angle','pitch','roll','magnification'];
    function copyCamera(from,to){
      if(!from||!to||!keys.some(k=>from[k]!==to[k]))return;
      keys.forEach(k=>to[k]=from[k]);to.requestDraw();
    }
    let active=0;
    canvases.forEach((c,i)=>{
      const m=new window.DentalViewer(c,sides[i]);models.push(m);m.setMode(state.mode);
      ['pointerdown','keydown','wheel','focus'].forEach(t=>c.addEventListener(t,()=>{active=i;},{signal:abort.signal}));
      c.addEventListener('dentalview',()=>{if(state.sync&&active===i)copyCamera(m,models[1-i]);},{signal:abort.signal});
    });
    function render(){
      const preset=presets.find(p=>p.pair.every(n=>sides.includes(n)));
      host.querySelectorAll('[data-side]').forEach((s,i)=>{s.value=sides[i];const t=toothData(sides[i]);s.nextElementSibling.textContent=t.type+' · '+t.side;s.parentNode.closest('article').querySelector('canvas').setAttribute('aria-label','3D-модель зуба '+sides[i]+'. Стрелки вращают модель.');});
      host.querySelectorAll('[data-pair]').forEach((b,i)=>b.setAttribute('aria-pressed',String(presets[i]===preset)));
      host.querySelectorAll('[data-cmp-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cmpMode===state.mode)));
      const sync=host.querySelector('[data-sync]');sync.setAttribute('aria-pressed',String(state.sync));sync.querySelector('span').textContent=state.sync?'Ракурсы связаны':'Связать ракурсы';
      host.querySelector('.cmp-task p').textContent=sides[0]===sides[1]?'Выберите другой зуб в одном из окон или разъедините ракурсы, чтобы изучить этот зуб с двух сторон.':preset?.task||'Сравните контур коронки и форму корней. Переключитесь на срез и проследите ход каналов в обоих зубах.';
    }
    function setPair(a,b){sides[0]=a;sides[1]=b;models.forEach((m,i)=>m.setTooth(sides[i]));onPair(a,b);render();}
    host.addEventListener('change',e=>{const s=e.target.closest('[data-side]');if(s){const twin=[...sides];twin[+s.dataset.side]=+s.value;setPair(...twin);}}, {signal:abort.signal});
    host.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
      if(b.hasAttribute('data-pair'))setPair(...presets[+b.dataset.pair].pair);
      if(b.dataset.cmpMode){state.mode=b.dataset.cmpMode;models.forEach(m=>m.setMode(state.mode));}
      if(b.hasAttribute('data-sync')){state.sync=!state.sync;if(state.sync)copyCamera(models[active],models[1-active]);}
      if(b.hasAttribute('data-cmp-reset'))models.forEach(m=>m.reset());render();
    },{signal:abort.signal});
    render();return {destroy(){abort.abort();models.forEach(m=>m.dispose());}};
  }
  window.DentalCompare={mount};
})();
