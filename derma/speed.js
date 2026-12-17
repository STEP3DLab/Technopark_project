'use strict';
// Heavy assets are requested only for an actual demonstration, or on intent.
const stageFiles=new Map();
function loadPart(file){
 if(stageFiles.has(file))return stageFiles.get(file);
 const pending=new Promise((resolve,reject)=>{
   const s=document.createElement('script');
   const bundled=document.getElementById('embedded-'+file);
   function failed(){stageFiles.delete(file);s.remove();reject(Error('Нет доступа к 3D-модулю'))}
   if(bundled){s.textContent=bundled.textContent;document.head.append(s);s.remove();resolve();return}
   s.async=true;s.onload=resolve;s.onerror=failed;s.src=file;document.head.append(s);
 });
 stageFiles.set(file,pending);return pending
}
function modelFiles(index){
 const parts=[loadPart('assets/three.min.js'),loadPart('models.js?v=4')];
 if(index===2)parts.push(loadPart('assets/head.js'));
 return Promise.all(parts)
}
function waitModel(lab,i,paused,fail){
 let active=true,dispose=null;
 lab.innerHTML=`<div class="artwork preview" aria-busy="true"><span class="product prod${i}"></span></div><p class="hint wait3d" role="status">Подготовка 3D-модели</p>`;
 const ready=modelFiles(i);
 // Leave a complete, interactive project description visible while the GPU starts.
 ready.then(()=>{
  if(!active||!lab.isConnected)return;
  requestAnimationFrame(()=>{
   if(!active||!lab.isConnected)return;
   try{dispose=buildModel(lab,i,paused)}
   catch(e){fail('Для 3D нужен WebGL. Показана визуализация концепции.')}
  })
 },()=>{if(active&&lab.isConnected)fail('Не удалось загрузить 3D. Для повтора выберите «3D-модель».')});
 return ()=>{active=false;if(dispose)dispose()}
}
function prepareTour(){
 if(location.protocol==='file:'||navigator.connection?.saveData)return;
 setTimeout(()=>{if(playState.active)modelFiles(1).catch(()=>{})},1800);
 setTimeout(()=>{if(playState.active)modelFiles(2).catch(()=>{})},9800)
}
function bindIntent(){
 if(location.protocol==='file:'||navigator.connection?.saveData||navigator.connection?.effectiveType?.includes('2g'))return;
 let timer;
 function warm(b,delay){
  const n=Number(b?.dataset.slide);
  clearTimeout(timer);
  if(n===1||n===2)timer=setTimeout(()=>modelFiles(n).catch(()=>{}),delay)
 }
 document.addEventListener('pointerover',e=>{
   if(!e.isTrusted||e.pointerType!=='mouse'||performance.now()<1200)return;
   const b=e.target.closest('[data-slide]');
   if(b&&!b.contains(e.relatedTarget))warm(b,280)
 });
 document.addEventListener('pointerout',e=>{
  const b=e.target.closest('[data-slide]');if(b&&!b.contains(e.relatedTarget))clearTimeout(timer)
 });
 document.addEventListener('pointerdown',e=>{if(e.isTrusted)warm(e.target.closest('[data-slide]'),0)},{passive:true});
}
function enableCache(){
 if(!('serviceWorker' in navigator)||!/^https?:$/.test(location.protocol))return;
 const setup=async()=>{
  try{
   const r=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
   await navigator.serviceWorker.ready;
   const urls=performance.getEntriesByType('resource').filter(v=>/\/(portrait(-s)?\.avif|projects\.avif|hero\.webp|products\.webp|scan\.avif|scalp\.webp|three\.min\.js|head\.js|models\.js(\?v=4)?)$/.test(v.name)).map(x=>x.name);
   r.active?.postMessage({type:'seen',urls});
  }catch(e){/* Private browsing and no-cache policies do not affect the presentation. */}
 };
 window.addEventListener('load',()=>{if(window.requestIdleCallback)requestIdleCallback(setup,{timeout:2500});else setTimeout(setup,600)},{once:true});
}

