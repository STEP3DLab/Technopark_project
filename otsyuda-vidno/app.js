import {createViewer} from './viewer.js';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const clamp = x => Math.max(0, Math.min(1, x));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const icon = name => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';
const locations = ['Первый этаж', 'Между этажами', 'Верхняя галерея'];
const scenes = $$('[data-scene]');
let scene = 0;
function chooseScene(index, manual = true) {
  if (manual) setCycling(false);
  scene = (index + scenes.length) % scenes.length;
  scenes.forEach((button, i) => {
    button.classList.toggle('active', i === scene);
    button.setAttribute('aria-pressed', String(i === scene));
    const layer = $('[data-hero-image="' + i + '"]');
    layer.classList.toggle('current', i === scene);
    layer.setAttribute('aria-hidden', String(i !== scene));
  });
  $('#scene-place').textContent = locations[scene];
}
scenes.forEach((button, i) => {
  button.addEventListener('click', () => chooseScene(i));
  button.addEventListener('keydown', e => {
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    chooseScene(scene + (e.key === 'ArrowRight' ? 1 : -1));
    scenes[scene].focus();
  });
});
$('.scene-next').addEventListener('click', () => chooseScene(scene + 1));
const cycle = $('#scene-cycle');
let cycling = !reducedMotion.matches, heroVisible = true, cycleTimer;
function updateCycle() {
  clearTimeout(cycleTimer);
  cycle.innerHTML = icon(cycling ? 'pause' : 'play');
  cycle.setAttribute('aria-pressed', String(cycling));
  cycle.setAttribute('aria-label', cycling ? 'Приостановить смену эскизов' : 'Включить смену эскизов');
  if (!cycling || !heroVisible || document.hidden || $('#dialog').open) return;
  cycleTimer = setTimeout(() => { chooseScene(scene+1, false); updateCycle(); }, 7500);
}
function setCycling(enabled) {cycling = enabled;updateCycle();}
cycle.addEventListener('click', () => setCycling(!cycling));
document.addEventListener('visibilitychange', updateCycle);
if ('IntersectionObserver' in window) {
  new IntersectionObserver(entries => {heroVisible = entries[0].isIntersecting;updateCycle();}, {threshold:.35}).observe($('.hero'));
}
updateCycle();

let touchX = 0, touchY = 0;
const hero = $('.hero');
hero.addEventListener('touchstart', e => {touchX = e.touches[0].clientX; touchY = e.touches[0].clientY;}, {passive:true});
hero.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - touchX, dy = e.changedTouches[0].clientY - touchY;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)*1.4) chooseScene(scene + (dx < 0 ? 1 : -1));
}, {passive:true});

const angle = $('#angle'), stage = $('#model-body'), projection = $('#model-projection'), tour = $('#tour');
const board = $('#lab-board'), anchor = $('#lab-anchor'), dialog = $('#dialog'), inner = $('#dialog-inner');
let position = 0, viewer = null, loading = false, atlasReady = false, motion = 0, playing = false;
const atlas = new Image();
atlas.onload = () => { atlasReady = true; paint(position); };
function startViewer() {
  if (loading) return;
  loading = true;
  atlas.src = 'assets/frames.webp';
  const modelCanvas = $('#sculpture');
  modelCanvas.addEventListener('webglcontextlost', () => stage.classList.remove('is-live'));
  modelCanvas.addEventListener('webglcontextrestored', () => { if (viewer) {viewer.setView(position);stage.classList.add('is-live');} });
  createViewer(modelCanvas, 'assets/sculpture.glb').then(result => {
    viewer = result;
    viewer.setView(position);
    stage.classList.add('is-live');
  }).catch(() => stage.classList.remove('is-live'));
}
function paint(value) {
  position = clamp(value);
  angle.value = String(Math.round(position * 1000));
  angle.style.setProperty('--p', (position * 100) + '%');
  const label = position < .12 ? 'Ладонь' : position > .88 ? 'Шатун' : 'Пластины';
  $('#view-label').textContent = label;
  angle.setAttribute('aria-valuetext', label + ', ' + Math.round(position*100) + '% пути');
  $$('[data-point]').forEach(b => b.classList.toggle('selected', Math.abs(position - Number(b.dataset.point)) < .025));
  if (viewer) viewer.setView(position);
  if (atlasReady && !stage.classList.contains('is-live')) {
    const frame = Math.round(Math.acos(1-2*position)*35/Math.PI);
    projection.style.backgroundImage = 'url("assets/frames.webp")';
    projection.style.backgroundSize = '600% 600%';
    projection.style.backgroundPosition = (frame%6)*20 + '% ' + Math.floor(frame/6)*20 + '%';
  }
}
function stop() {
  cancelAnimationFrame(motion);
  playing = false;
  tour.innerHTML = icon('play');
  tour.setAttribute('aria-label','Запустить автопоказ');
  tour.setAttribute('aria-pressed','false');
}
function goToView(target) {
  startViewer(); stop();
  const start = position, begin = performance.now();
  if (reducedMotion.matches || Math.abs(target-start) < .002) { paint(target); return; }
  function move(now) {
    const fraction = Math.min(1,(now-begin)/720);
    paint(start+(target-start)*(.5-.5*Math.cos(Math.PI*fraction)));
    if (fraction < 1) motion = requestAnimationFrame(move);
  }
  motion = requestAnimationFrame(move);
}
$$('[data-point]').forEach(b => b.addEventListener('click', () => goToView(Number(b.dataset.point))));
angle.addEventListener('input', () => {startViewer();stop();paint(Number(angle.value)/1000);});
tour.addEventListener('click', () => {
  if (playing) { stop(); return; }
  stop();startViewer();playing = true;
  tour.innerHTML = icon('pause'); tour.setAttribute('aria-label','Приостановить автопоказ');tour.setAttribute('aria-pressed','true');
  const offset = Math.acos(1-2*position), begin = performance.now();
  function animate(now) {
    if (!playing) return;
    paint((1-Math.cos(offset + (now-begin)*Math.PI/4200))/2);
    motion = requestAnimationFrame(animate);
  }
  motion = requestAnimationFrame(animate);
});
let drag = null;
stage.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  startViewer();stop();drag={id:e.pointerId,x:e.clientX,start:position};stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('pointermove', e => {
  if (drag?.id !== e.pointerId) return;
  paint(drag.start + (e.clientX-drag.x) / Math.min(520,stage.clientWidth*.72));
});
stage.addEventListener('lostpointercapture', () => {drag=null;});
stage.addEventListener('pointercancel', () => {drag=null;});
$('#explore').addEventListener('click', () => {setCycling(false);goToView(scene/2);});
if ('IntersectionObserver' in window) {
  const loadObserver = new IntersectionObserver(entries => {if (entries.some(e=>e.isIntersecting)) {startViewer();loadObserver.disconnect();}}, {rootMargin:'250px'});
  loadObserver.observe(anchor);
  const playObserver = new IntersectionObserver(entries => {if (!entries[0].isIntersecting && !dialog.open) stop();});
  playObserver.observe(anchor);
} else startViewer();
document.addEventListener('visibilitychange', () => {if(document.hidden) stop();});
paint(0);

const menu = $('#mobile-nav'), menuButton = $('#menu-open');
function setMenu(open) {
  menu.hidden = !open;menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Меню');menuButton.innerHTML = icon(open?'close':'menu');
}
menuButton.addEventListener('click', () => setMenu(menu.hidden));
menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', e => {if(e.key === 'Escape' && !menu.hidden){setMenu(false);menuButton.focus();}});
document.addEventListener('click', e => {if(!menu.hidden && !$('.header').contains(e.target))setMenu(false);});
if ('IntersectionObserver' in window) {
  const links=$$('.site-nav a');
  const navigation = new IntersectionObserver(entries => {
    const current=entries.find(e=>e.isIntersecting);
    if (!current) return;
    links.forEach(a=>{if(a.hash==='#'+current.target.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
  },{rootMargin:'-15% 0px -48% 0px',threshold:0});
  links.forEach(a=>navigation.observe($(a.hash)));
}
let opener, dialogType;
function showDialog(type) {
  if (dialog.open) return;
  opener = document.activeElement;
  setMenu(false);
  dialogType = type;
  inner.replaceChildren();inner.className='dialog-inner' + (type==='model'?' view-dialog':'');
  if (type==='model') {
    anchor.style.minHeight = anchor.offsetHeight + 'px';
    inner.append(board);
    $('#lab-expand').innerHTML=icon('close');$('#lab-expand').setAttribute('aria-label','Закрыть модель');
    startViewer();
  } else {
    let content;
    if (type==='about') content=$('#about-content').content.cloneNode(true);
    else {
      content = document.createElement('figure');const img = new Image();
      img.src='assets/study.webp';img.alt='Художественный эскиз макета с двумя визирами';
      const caption=document.createElement('figcaption');caption.textContent='«Отсюда видно». Эскиз настольного макета';content.append(img,caption);
    }
    const close=document.createElement('button');close.className='round dialog-x';close.setAttribute('aria-label','Закрыть');close.innerHTML=icon('close');
    close.addEventListener('click',()=>dialog.close());inner.append(content, close);
  }
  document.body.classList.add('dialog-open');dialog.showModal();updateCycle();
  if(type==='model') {$('#lab-expand').focus();requestAnimationFrame(()=>viewer?.redraw());}
}
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
dialog.addEventListener('close', () => {
  document.body.classList.remove('dialog-open');updateCycle();
  if(dialogType==='model') {
    anchor.append(board);anchor.style.minHeight='';$('#lab-expand').innerHTML=icon('expand');$('#lab-expand').setAttribute('aria-label','Развернуть модель');requestAnimationFrame(()=>viewer?.redraw());
  }
  inner.replaceChildren();(opener?.offsetParent ? opener : menuButton).focus({preventScroll:true});
});
$('#lab-expand').addEventListener('click',()=>dialog.open?dialog.close():showDialog('model'));
['#about-open','#about-mobile','.foot-about'].forEach(s=>$(s).addEventListener('click',()=>showDialog('about')));
['#study-open','#study-text'].forEach(s=>$(s).addEventListener('click',()=>showDialog('study')));
