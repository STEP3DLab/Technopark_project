'use strict';
(function cover(){
 const hero=$('.hero'),art=$('#art'),photo=$('img',art),spots=$$('.spot'),cards=$$('.project'),canvas=$('#streams'),ctx=canvas.getContext('2d');
 if(!ctx)return;
 let visible=false,active=0,locked=false,frame=0,last=0,cycle=0,left=0,top=0,w=0,h=0,area,travel=0;
 const handheld=matchMedia('(pointer:coarse)'),thin=()=>handheld.matches||innerWidth<=790;
 const curves=[
 [.566,.14,.679,-.001,.819,.272,1.03,.074],
 [.58,.169,.724,.074,.847,.48,1.04,.206],
 [.603,.148,.738,.196,.836,.352,1.08,.129],
 [.62,.216,.765,.278,.877,.48,1.04,.352],
 [.676,.281,.802,.439,.884,.55,1.07,.387],
 [.723,.349,.841,.471,.943,.489,1.08,.402],
 [.79,.521,.872,.721,.941,.601,1.032,.793],
 [.754,.583,.793,.711,.931,.931,1.05,.914],
 [.799,.549,.887,.558,.962,.526,1.06,.516]
 ];
 const star=document.createElement('canvas');star.width=star.height=80;
 const b=star.getContext('2d'),glow=b.createRadialGradient(40,40,0,40,40,40);
 for(const [u,v] of [[0,'#ffffff'],[.09,'#fff'],[.18,'#79eaffde'],[.38,'#53d6ff60'],[1,'#428fff00']])glow.addColorStop(u,v);
 b.fillStyle=glow;b.fillRect(0,0,80,80);
 let seed=140;const next=()=>((seed=seed*16807%2147483647)/2147483647);
 const dust=Array.from({length:68},()=>[next()*.416+.574,next()*.76+.1,next()]);
 function resize(){
  area=art.getBoundingClientRect();
  const d=Math.min(thin()?1.35:1.6,devicePixelRatio||1,Math.sqrt(1390000/(area.width*area.height)));
  w=Math.round(area.width*d);h=Math.round(area.height*d);
  canvas.width=w;canvas.height=h;ctx.globalCompositeOperation='lighter';
 }
 function pick(i){
  if(i===active)return;
  active=i;spots.forEach((s,j)=>s.classList.toggle('active',i===j))
 }
 for(const el of [...spots,...cards]){
  const focus=()=>{locked=true;pick(+el.dataset.slide);cycle=0};
  el.addEventListener('pointerenter',focus);el.addEventListener('focus',focus);
  el.addEventListener('pointerleave',()=>{locked=false});el.addEventListener('blur',()=>{locked=false});
  if(el.matches('.project'))el.addEventListener('pointermove',e=>{
   if(!paused&&e.pointerType==='mouse'){
     const r=el.getBoundingClientRect();el.style.setProperty('--beam-x',(e.clientX-r.left)+'px');el.style.setProperty('--beam-y',(e.clientY-r.top)+'px')
   }
  },{passive:true})
 }
 function dot(x,y,r,alpha){ctx.globalAlpha=alpha;ctx.drawImage(star,x-r,y-r,r*2,r*2)}
 let mx=.67,my=.29;
 hero.addEventListener('pointermove',e=>{
  if(paused||!frame||!area||e.pointerType!=='mouse')return;
  mx=Math.min(1,Math.max(0,(e.clientX-area.left)/area.width));
  my=Math.min(1,Math.max(0,(e.clientY+scrollY-top)/area.height))
 },{passive:true});
 function animate(ms){
   frame=requestAnimationFrame(animate);
   if(ms-last<(thin()?40:31))return;
   const dt=Math.min(80,ms-last);last=ms;travel+=dt;cycle+=dt;
   if(!locked&&cycle>5400){pick((active+1)%3);cycle=0}
   ctx.clearRect(w*.484,0,w*.517,h);
   ctx.lineCap='round';ctx.lineWidth=w*.00072;
   curves.forEach(([a,b,d,e,f,g,j,k],i)=>{
    const wave=.009*Math.sin(travel/1600+i)+.02*(my-.4),y1=e+wave,y2=g+wave;
    const lit=Math.floor(i/3)===active;
    ctx.beginPath();ctx.moveTo(a*w,b*h);ctx.bezierCurveTo(w*d,h*y1,w*f,h*y2,w*j,h*k);
    ctx.globalAlpha=lit?.43:.17;ctx.strokeStyle='#96deff';ctx.stroke();
    const particles=lit?4:2;
    for(let l=0;l<particles;l++){
     let u=(travel/(lit?3450:6200)+i*.19+l/particles)%1,v=1-u;
     let x=w*(v**3*a+3*v*v*u*d+3*v*u*u*f+u**3*j),y=h*(v**3*b+3*v*v*u*y1+3*v*u*u*y2+u**3*k);
     const power=Math.min(1,u*9,v*7);
     dot(x,y,w*(lit?.012:.006),power*(lit?.98:.73));
     if(lit&&l===0)dot(x,y,.033*w,.43*power)
    }
   });
   const samples=thin()?29:dust.length;
   for(let i=0;i<samples;i++){
     const [a,b,z]=dust[i];
     const heat=Math.max(0,1-Math.hypot(a-mx,(b-my)*.6)*6);
     dot(w*(a+.003*Math.sin(travel*.00054+i)),h*(b+.01*Math.cos(travel*.00046+i)),w*(.0019+.0029*z+.004*heat),.43+.3*z+.22*heat)
   }
   ctx.globalAlpha=1;
 }
 function sync(){
  const run=visible&&!paused&&!deck.open&&!document.hidden;
  hero.classList.toggle('sleep',!run);
  if(run&&!frame){last=performance.now();frame=requestAnimationFrame(animate)}
  if(!run&&frame){cancelAnimationFrame(frame);frame=0}
 }
 function loaded(){if(photo.naturalWidth)art.classList.add('loaded')}
 photo.addEventListener('load',loaded);loaded();
 const fit=()=>{resize();top=area.top+scrollY};
 new ResizeObserver(fit).observe(art);
 new IntersectionObserver(e=>{visible=e[0].isIntersecting;sync()},{threshold:0}).observe(hero);
 new MutationObserver(sync).observe(deck,{attributes:true,attributeFilter:['open']});
 motion.addEventListener('click',sync);document.addEventListener('visibilitychange',sync);
 prefers.addEventListener?.('change',e=>{paused=e.matches;refreshMotion();sync()});
})();
