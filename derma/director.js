'use strict';
// Cue times in seconds from launch. The presenter can pause without resetting the clock.

const playState={active:false,running:false,elapsed:0,epoch:0,next:0,raf:0};
const transport=$('#transport'),halt=$('#stopTour');
function cue(time,selector,action){
 return [time,()=>{const b=$(selector,stage);if(!b)return;if(action)action(b);else b.click()}]
}
function scrollBeat(time,fraction){
 return [time,()=>{const range=stage.scrollHeight-stage.clientHeight;
 if(range>0)stage.scrollTo({top:range*fraction,behavior:paused?'instant':'smooth'})}]
}
const runbook=[
 [0,()=>present(0,false,true)],
 scrollBeat(4,.26),cue(6,'[data-answer="0"]'),cue(10,'[data-answer="1"]'),cue(14,'[data-answer="0"]'),
 cue(18,'[data-nextscan]'),cue(26,'[data-view="doctor"]'),cue(31,'.pair button:nth-child(2)'),cue(36,'[data-tab="1"]'),cue(42,'[data-view="image"]'),
 [48,()=>present(1,false,true)],scrollBeat(52,.27),cue(55,'[data-explode]'),cue(60,'[data-part="0"]'),cue(65,'[data-part="1"]'),cue(70,'[data-part="2"]'),
 cue(76,'[data-practice]'),cue(83,'[data-tab="1"]'),cue(90,'[data-view="image"]'),
 [96,()=>present(2,false,true)],scrollBeat(100,.27),cue(104,'[data-light]'),cue(108,'[data-light]'),cue(114,'[data-wear]'),cue(119,'[data-explode]'),cue(124,'[data-part="2"]'),cue(129,'[data-tab="1"]'),cue(134,'[data-view="image"]'),
 [140,()=>present(3,false,true)],scrollBeat(149,.5),scrollBeat(159,1),
 [170,()=>{financeTab=0;present(4,false,true)}],scrollBeat(176,.52),scrollBeat(181,1),cue(188,'[data-money="1"]'),scrollBeat(191,1),cue(197,'[data-money="2"]'),scrollBeat(199,.49),scrollBeat(201,1),
 [204,()=>present(5,false,true)],scrollBeat(209,1),cue(211,'[data-task="0-2"]'),cue(218,'[data-task="2-3"]'),cue(227,'[data-task="1-4"]'),
 [237,()=>present(6,false,true)],scrollBeat(241,.62),cue(245,'.acc details:nth-child(2) summary'),cue(252,'.acc details:nth-child(4) summary'),
 [260,()=>present(7,false,true)],scrollBeat(278,1)
];
const nowPlay=()=>playState.running?(performance.now()-playState.epoch)/1000:playState.elapsed;
function timeDisplay(){
 const q=playState,remaining=Math.max(0,Math.ceil(300-q.elapsed));
 const mm=num(Math.floor(remaining/60))+':'+num(remaining%60);
 const word=q.active?(q.running?'Пауза':'Продолжить'):'Запустить автоматический показ';
 transport.title=word;transport.setAttribute('aria-label',word);
 transport.innerHTML=icon(q.running?'pause':'play')+'<span>'+(q.active?mm:'5 мин')+'</span>';
 halt.hidden=!q.active;
 $('#clock').classList.toggle('playing',q.active);
 deck.style.setProperty('--elapsed',q.active?(q.elapsed/3)+'%':'0%')
}
function pauseTour(){
 const q=playState;if(!q.running)return;
 q.elapsed=Math.min(300,nowPlay());q.running=false;cancelAnimationFrame(q.raf);timeDisplay()
}
function stopTour(){
 cancelAnimationFrame(playState.raf);Object.assign(playState,{active:false,running:false,elapsed:0,next:0});timeDisplay()
}
function frameTour(){
 const q=playState;if(!q.running)return;
 const before=Math.floor(q.elapsed);q.elapsed=Math.min(300,nowPlay());
 while(q.next<runbook.length&&runbook[q.next][0]<=q.elapsed){
  let [time,act]=runbook[q.next++];act();
  if(matchMedia('(max-width:790px)').matches){
   if([0,48,96].includes(time))stage.scrollTop=0;
   if([36,83,129].includes(time))stage.scrollTo({top:stage.scrollHeight,behavior:paused?'instant':'smooth'});
   if([42,90,134].includes(time))stage.scrollTop=0;
   if([188,197].includes(time))stage.scrollTop=0;
   if([245,252].includes(time))stage.scrollTo({top:Math.max(0,stage.scrollHeight-stage.clientHeight),behavior:paused?'instant':'smooth'});
  }
 }
 if(q.elapsed>=300){stopTour();transport.title='Повторить показ';transport.innerHTML=icon('rotate')+'<span>5 мин</span>';return}
 if(before!==Math.floor(q.elapsed))timeDisplay();
 q.raf=requestAnimationFrame(frameTour)
}
function toggleTour(){
 if(playState.running){pauseTour();return}
 if(!playState.active)prepareTour();playState.active=true;playState.running=true;playState.epoch=performance.now()-playState.elapsed*1000;
 frameTour();timeDisplay()
}
$('[data-run]').onclick=()=>{stopTour();toggleTour()};
transport.onclick=toggleTour;halt.onclick=stopTour;
$('#quick').onchange=e=>present(e.target.selectedIndex);
deck.addEventListener('pointerdown',e=>{if(e.isTrusted&&!e.target.closest('#clock,[data-full]'))pauseTour()},true);
deck.addEventListener('click',e=>{if(e.isTrusted&&!e.target.closest('#clock,[data-full]'))pauseTour()},true);
stage.addEventListener('wheel',pauseTour,{passive:true});document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseTour()});
timeDisplay();


bindIntent();enableCache();readLink();
