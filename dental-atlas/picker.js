/* Tooth selection follows the patient's FDI quadrants, viewed from the operator's side. */
(() => {
  'use strict';

  const svg = (content, cls = 'dpk-icon') => '<svg class="' + cls + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + content + '</svg>';
  const icons = {
    close:svg('<path d="m6 6 12 12M6 18 18 6"/>'),
    find:svg('<circle cx="10.5" cy="10.5" r="6.4"/><path d="m15.3 15.3 4.8 4.8"/>'),
    cube:svg('<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9Zm0 9L4 7.5m8 4.5 8-4.5M12 12v9"/>')
  };

  const names = ['', 'Центральный резец', 'Боковой резец', 'Клык', 'Первый премоляр', 'Второй премоляр', 'Первый моляр', 'Второй моляр', 'Третий моляр'];
  const shortNames = ['', 'Центр. резец', 'Бок. резец', 'Клык', '1-й премоляр', '2-й премоляр', '1-й моляр', '2-й моляр', '3-й моляр'];
  const quadrants = ['Верхняя справа', 'Верхняя слева', 'Нижняя слева', 'Нижняя справа'];
  const qOrder = [0,1,3,2];
  function describe(code){
    const q = Math.floor(code / 10), temporary = q >= 5, position = code % 10, quarter = (q - 1) % 4, slot = temporary && position >= 4 ? position + 2 : position;
    return {code, q, temporary, position, quarter, slot, name:names[slot], short:shortNames[slot], side:quadrants[quarter], upper:quarter < 2, right:quarter === 0 || quarter === 3};
  }
  function quarterCodes(q){
    const max = q >= 5 ? 5 : 8, right = [1,4,5,8].includes(q);
    return Array.from({length:max},(_,i) => q * 10 + (right ? max - i : i + 1));
  }

  // Incisal and occlusal outlines, marginal ridges and grooves are deliberately schematic.
  const forms = {
    central: ['M5 12Q6 9 13 9L31 10Q38 10 39 14Q38 21 32 25L25 32Q22 36 18 33L8 25Q4 21 5 12Z','M8 15Q21 19 36 15M10 22Q17 24 19 28Q22 32 25 27Q29 22 34 21'],
    lateral: ['M7 13Q9 9 16 9L31 11Q36 12 36 17Q35 24 28 30L23 34Q20 36 15 31L9 24Q6 19 7 13Z','M10 15Q22 20 33 16M11 21Q17 25 20 29Q23 31 26 26L31 23'],
    canine: ['M17 8Q21 4 25 8L35 16Q40 20 35 27L25 36Q21 39 17 35L8 27Q5 23 8 18Z','M9 20Q15 18 21 11Q26 16 33 19M21 12Q20 20 22 30M11 25Q17 26 21 32Q25 28 32 25'],
    premolarUpper:['M13 6Q20 3 28 7L35 13Q38 20 35 29L29 36Q22 41 16 36L9 30Q6 24 8 16Z','M12 17Q19 14 21 8Q25 14 32 16M12 26L16 22 28 22 32 26M15 32Q21 30 23 26Q26 31 30 32'],
    premolarLower:['M12 8Q19 3 25 6Q36 8 37 20Q38 28 31 35Q24 41 15 36Q7 32 7 22Q6 14 12 8Z','M10 19Q15 18 20 9Q23 17 32 19M11 26Q14 22 19 24Q24 28 31 23M21 27L24 34'],
    molarUpper:['M10 8Q16 4 23 6L33 7Q39 9 38 17L34 32Q32 39 24 39L12 36Q5 34 6 26L7 15Q7 10 10 8Z','M10 13Q14 18 18 20L21 23 29 28M19 20L20 13 20 9M12 28L17 24 20 23M29 28L34 24M29 28L26 35M28 11Q28 16 32 17'],
    molarLower5:['M8 9Q12 5 18 6L27 6Q34 6 36 12L38 22Q41 28 35 33L27 37Q20 40 13 36L8 34Q4 31 5 23L5 15Q5 11 8 9Z','M8 19Q13 19 16 22L21 21 26 24 34 21M16 22Q18 16 16 9M26 24Q26 16 29 10M21 21Q21 27 18 33M27 25Q30 26 33 31'],
    molarLower4:['M8 10Q12 6 19 7L30 7Q37 8 38 16L37 29Q36 36 29 37L14 37Q6 36 6 29L5 17Q5 13 8 10Z','M8 21Q15 19 22 23Q28 20 35 22M21 10Q21 16 22 23L21 34M10 30L14 28M29 13L32 12'],
    molarThird:['M8 12Q11 5 18 7Q24 9 28 8Q36 9 37 18Q39 24 33 30L25 36Q22 41 16 36L9 30Q4 22 8 12Z','M10 19L15 20 19 23 27 20 33 21M19 23L20 16 18 10M21 25L20 31M26 22L29 27']
  };
  function crown(tooth){
    let key;
    if(tooth.slot <= 3) key = ['','central','lateral','canine'][tooth.slot];
    else if(tooth.slot <= 5) key = tooth.upper ? 'premolarUpper' : 'premolarLower';
    else if(tooth.slot === 8) key = 'molarThird';
    else if(tooth.upper) key = 'molarUpper';
    else key = (tooth.temporary ? tooth.slot === 7 : tooth.slot === 6) ? 'molarLower5' : 'molarLower4';
    const [outline, grooves] = forms[key];
    const mirror = (tooth.right ? '' : 'translate(44 0) scale(-1 1) ') + (tooth.upper ? '' : 'translate(0 44) scale(1 -1) ');
    const narrow = tooth.slot === 5 ? 'translate(2 0) scale(.91 1)' : '';
    return '<svg class="dpk-crown" viewBox="0 0 44 44" aria-hidden="true"><g transform="'+mirror+narrow+'"><path class="dpk-edge" d="'+outline+'"/><path class="dpk-ridge" d="'+grooves+'"/><path class="dpk-shine" d="'+outline+'"/></g></svg>';
  }

  const all = Array.from({length:8},(_,i)=>quarterCodes(i+1)).flat().map(describe);
  const fold = s=>String(s).toLowerCase().replaceAll('ё','е').replace(/[.,;\-]/g,' ').replace(/\s+/g,' ').trim();
  function stem(word){
    const groups = ['премоляр','моляр','клык','клы','рез','постоян','временн','молоч','централ','боков','верхн','нижн','прав','лев','перв','втор','трет'];
    const root=groups.find(key=>word.startsWith(key));
    return root==='молоч'?'временн':root==='клык'?'клы':root||word;
  }
  function match(tooth,query){
    const number=query.trim().match(/^(?:FDI|ФДИ|зуб)?\s*[№#]?\s*([1-8])[.\s-]?([1-8])$/i);
    if(number)return tooth.code===Number(number[1]+number[2]);
    const extra=tooth.slot===8?' зуб мудрости восьмерка':'';
    const words=fold(tooth.name+' '+tooth.side+' '+(tooth.right?'правая':'левая')+' '+(tooth.temporary?'временный':'постоянный')+' '+tooth.code+extra).split(' ').map(stem);
    return fold(query).split(' ').filter(w=>!['зуб','зубы','квадрант'].includes(w)).map(stem).every(part=>words.some(w=>w.startsWith(part)));
  }

  function mount(container,options={}){
    const prior=Number(options.fdi), selected=all.some(t=>t.code===prior)?prior:36;
    const start=describe(selected);
    let temporary=start.temporary,activeQuarter=start.quarter,hover=selected;
    const root=document.createElement('section');root.className='dpk';
    root.innerHTML='<header class="dpk-head"><div><h2 id="dialog-title">Выбрать зуб</h2><p>Одонтограмма FDI · вид со стороны врача</p></div><button type="button" class="dpk-close" aria-label="Закрыть">'+icons.close+'</button></header>'+
      '<div class="dpk-tools"><div class="dpk-types" role="group" aria-label="Прикус"><button type="button" data-dentition="permanent">Постоянные <span>32</span></button><button type="button" data-dentition="primary">Временные <span>20</span></button></div><label class="dpk-find">'+icons.find+'<input type="search" placeholder="Номер FDI или название" aria-label="Найти зуб среди 52 позиций" autocomplete="off"></label></div>'+
      '<div class="dpk-chart"><div class="dpk-qnav" role="group" aria-label="Квадрант зубного ряда"></div><div class="dpk-map"></div></div><div class="dpk-search-results" hidden></div><div class="dpk-live" aria-live="polite"></div>'+
      '<footer class="dpk-foot"><div class="dpk-preview"></div><button type="button" class="dpk-lab">'+icons.cube+'<span>Зубные ряды в 3D</span></button></footer>';
    container.replaceChildren(root);
    const find=sel=>root.querySelector(sel), field=find('.dpk-find input'), preview=find('.dpk-preview'),chart=find('.dpk-chart'),results=find('.dpk-search-results'),live=find('.dpk-live');
    function choose(code){options.onSelect?.(code);}
    function previewTooth(code){
      const tooth=describe(code);hover=code;
      preview.innerHTML='<div class="dpk-preview-icon">'+crown(tooth)+'</div><div><strong>'+tooth.name+'</strong><small>FDI '+code+' · '+tooth.side.toLowerCase()+'</small></div>';
    }
    function drawQuarter(quarter){
      const q=quarter+1+(temporary?4:0),codes=quarterCodes(q);
      const fallbackTab=codes.includes(selected)?selected:codes[0];
      return '<div class="dpk-quadrant" role="group" aria-label="'+quadrants[quarter]+'" data-quarter="'+quarter+'" data-visible="'+(quarter===activeQuarter)+'"><div class="dpk-quad-name">'+quadrants[quarter]+'<span>Q'+q+'</span></div><div class="dpk-positions" style="--count:'+codes.length+'">'+codes.map(code=>{
        const t=describe(code);
        return '<button type="button" class="dpk-tooth" data-fdi="'+code+'" aria-label="'+t.name+', '+t.side.toLowerCase()+', FDI '+code+'" title="'+t.name+' · '+code+'" tabindex="'+(code===fallbackTab?0:-1)+'" aria-pressed="'+(code===selected)+'">'+crown(t)+'<b>'+code+'</b><small>'+t.short+'</small></button>';
      }).join('')+'</div></div>';
    }
    function draw(){
      root.querySelectorAll('[data-dentition]').forEach(b=>b.setAttribute('aria-pressed',String(temporary===(b.dataset.dentition==='primary'))));
      find('.dpk-qnav').innerHTML=qOrder.map(n=>'<button type="button" data-quadrant="'+n+'" aria-pressed="'+(n===activeQuarter)+'"><i>Q'+(n+1+(temporary?4:0))+'</i>'+quadrants[n]+'</button>').join('');
      find('.dpk-map').innerHTML=qOrder.map(drawQuarter).join('');
      const currentVisible=describe(hover).temporary===temporary&&describe(hover).quarter===activeQuarter;
      previewTooth(currentVisible?hover:quarterCodes(activeQuarter+1+(temporary?4:0))[0]);
    }
    function search(){
      const query=field.value.trim();chart.hidden=!!query;results.hidden=!query;
      if(!query){results.replaceChildren();live.textContent='';return;}
      const hits=all.filter(t=>match(t,query));
      live.textContent='Найдено зубов: '+hits.length;
      results.innerHTML='<div class="dpk-found">Найдено зубов · '+hits.length+'</div>'+(hits.length?'<div class="dpk-list">'+hits.map(t=>'<button type="button" class="dpk-result" data-result="'+t.code+'">'+crown(t)+'<span><strong>'+t.name+'</strong><small>'+(t.temporary?'Временный':'Постоянный')+' · '+t.side.toLowerCase()+'</small></span><b>'+t.code+'</b></button>').join('')+'</div>':'<p class="dpk-empty">Попробуйте номер FDI, например 36, или название, например «клык».</p>');
      if(hits.length)previewTooth(hits[0].code);
    }
    function rove(b,key){
      const cells=[...root.querySelectorAll('.dpk-tooth')].filter(x=>x.offsetWidth), r=b.getBoundingClientRect(), pos=cells.indexOf(b), dx=key==='ArrowRight'?1:key==='ArrowLeft'?-1:0,dy=key==='ArrowDown'?1:key==='ArrowUp'?-1:0;
      let next;
      if(key==='Home'||key==='End'){
        const row=cells.filter(c=>Math.abs(c.getBoundingClientRect().top-r.top)<4);
        next=row[key==='Home'?0:row.length-1];
      }else if(dx||dy){
        next=cells.filter((_,i)=>i!==pos).map(c=>{const cr=c.getBoundingClientRect(),x=cr.x+cr.width/2-(r.x+r.width/2),y=cr.y+cr.height/2-(r.y+r.height/2);return {c,forward:x*dx+y*dy,side:Math.abs(dx?y:x)};}).filter(v=>v.forward>3&&v.side<(dx?r.height:r.width)*.52).sort((a,b)=>(a.forward+a.side*2)-(b.forward+b.side*2))[0]?.c;
      }
      if(next)next.focus();
    }
    root.addEventListener('click',e=>{
      const btn=e.target.closest('button');if(!btn)return;
      if(btn.classList.contains('dpk-close'))return options.onClose?.();
      if(btn.classList.contains('dpk-lab'))return options.onLab?.();
      if(btn.dataset.fdi||btn.dataset.result)return choose(Number(btn.dataset.fdi||btn.dataset.result));
      if(btn.dataset.dentition){temporary=btn.dataset.dentition==='primary';field.value='';search();draw();return;}
      if(btn.dataset.quadrant!==undefined){activeQuarter=Number(btn.dataset.quadrant);draw();find('[data-quadrant="'+activeQuarter+'"]').focus({preventScroll:true});}
    });
    const highlight=e=>{const btn=e.target.closest('[data-fdi],[data-result]');if(btn)previewTooth(Number(btn.dataset.fdi||btn.dataset.result));};
    root.addEventListener('pointerover',highlight);
    root.addEventListener('focusin',e=>{
      highlight(e);const btn=e.target.closest('.dpk-tooth');if(btn){btn.closest('.dpk-quadrant').querySelectorAll('.dpk-tooth').forEach(b=>b.tabIndex=b===btn?0:-1);}
    });
    root.addEventListener('keydown',e=>{
      if(e.target===field&&e.key==='ArrowDown'&&field.value){e.preventDefault();results.querySelector('button')?.focus();return;}
      if(e.target===field&&e.key==='Enter'&&field.value){e.preventDefault();results.querySelector('button')?.click();return;}
      if(e.target.matches('.dpk-tooth')&&['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();rove(e.target,e.key);}
    });
    field.addEventListener('input',search);
    draw();
    return {destroy(){root.remove();}};
  }
  window.DentalPicker=Object.freeze({mount,glyph:fdi=>crown(describe(Number(fdi)))});
})();
