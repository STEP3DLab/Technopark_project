(() => {
 const $=id=>document.getElementById(id),canvas=$("model"),stage=$("stage");
 let current=0,cam={},light="studio",frame=0,timer=0,drag=null,activeView=-1;
 const pointers=new Map();
 function draw(quick=false){cancelAnimationFrame(frame);clearTimeout(timer);frame=requestAnimationFrame(()=>Studio.render(canvas,current,cam,light,quick ? .52 : 1));if(quick)timer=setTimeout(()=>draw(),140)}
 function mark(v){activeView=v;[...$("views").children].forEach((b,i)=>b.setAttribute("aria-pressed",String(i===v)));$("detailText").textContent=v<0?"Выберите ракурс, чтобы увидеть деталь и прочитать пояснение.":exhibits[current].views[v][3]}
 function renderDetails(){
   const e=exhibits[current];$("kind").textContent=e.kind+" · "+e.number;$("title").textContent=e.title;$("era").textContent=e.era;$("desc").textContent=e.intro;$("shortNote").textContent=current===0?"Эскиз по размерам ГИМ. Роспись и румпа условны.":"Эскиз по размерам ГИМ. Профиль и фактура условны.";
   $("views").replaceChildren(...e.views.map(([name,a,p],i)=>{let b=document.createElement("button");b.textContent=name;b.onclick=()=>{cam.a=a;cam.p=p;cam.z=1.04;mark(i);refresh()};return b}));
   $("source").href="https://catalog.shm.ru/entity/OBJECT/"+e.source;$("facts").replaceChildren();
   for(const [k,v] of [["Название в каталоге",e.full],["Место",e.place],["Размер",e.size],["Материал",e.material],["Номер ГИМ",e.number],["Инвентарный номер",e.inventory]]){
     const dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=k;dd.textContent=v;$("facts").append(dt,dd)
   }
   $("origin").textContent=e.origin;$("accuracy").textContent=e.note;canvas.setAttribute("aria-label",e.full+". Демонстрационная модель. "+e.note);
   document.querySelectorAll(".card").forEach((b,i)=>{b.classList.toggle("active",i===current);if(i===current)b.setAttribute("aria-current","true");else b.removeAttribute("aria-current")});
 }
 function refresh(quick=false){$("zoom").textContent=Math.round(cam.z*100)+"%";$("minus").disabled=cam.z<=.6;$("plus").disabled=cam.z>=2.8;draw(quick)}
 function reset(){const e=exhibits[current];cam={a:e.angle,p:e.pitch,z:1};mark(-1);refresh()}
 function choose(i){current=i;renderDetails();reset();$("passport").open=false}
 function move(dA,dP){cam.a+=dA;cam.p=Studio.clamp(cam.p+dP,-Math.PI/2,Math.PI/2);if(activeView!==-1)mark(-1);refresh(true)}
 function zoom(f,quick=false){cam.z=Studio.clamp(cam.z*f,.6,2.8);refresh(quick)}
 $("minus").onclick=()=>zoom(1/1.2);$("plus").onclick=()=>zoom(1.2);$("reset").onclick=reset;
 $("light").onclick=()=>{light=light==="studio"?"side":"studio";$("light").setAttribute("aria-pressed",String(light==="side"));draw()};
 function expand(on){stage.classList.toggle("expanded",on);document.body.style.overflow=on?"hidden":"";$("expand").setAttribute("aria-label",on?"Свернуть просмотр":"Развернуть просмотр");$("expand").title=$("expand").getAttribute("aria-label");if(on)canvas.focus({preventScroll:true});draw()}
 $("expand").onclick=()=>expand(!stage.classList.contains("expanded"));window.addEventListener("keydown",e=>{if(e.key==="Escape"&&stage.classList.contains("expanded")){expand(false);$("expand").focus()}});
 canvas.onkeydown=e=>{const step=.15;if(["ArrowLeft","ArrowRight","ArrowDown","ArrowUp","+","=","-","Home"].includes(e.key))e.preventDefault();
   switch(e.key){case "ArrowLeft":move(-step,0);break;case "ArrowRight":move(step,0);break;case "ArrowUp":move(0,step);break;case "ArrowDown":move(0,-step);break;case "+":case "=":zoom(1.2);break;case "-":zoom(1/1.2);break;case "Home":reset()}
 };
 canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(Math.max(-100,Math.min(100,-e.deltaY))*.0025),true)};
 const distance=()=>{const [a,b]=[...pointers.values()];return b?Math.hypot(b.x-a.x,b.y-a.y):0};
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});drag=distance()};
 canvas.onpointermove=e=>{if(!pointers.has(e.pointerId))return;const prev=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===1)move((e.clientX-prev.x)*.012,(e.clientY-prev.y)*.012);else if(pointers.size===2){const d=distance();if(drag>1&&d>1)zoom(d/drag,true);drag=d}};
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{pointers.delete(e.pointerId);drag=distance();draw()};
 const cards=$("cards");exhibits.forEach((e,i)=>{const a=document.createElement("a");a.className="card";a.href="#"+e.id;a.innerHTML='<div class="thumb"><canvas aria-hidden="true"></canvas></div><small></small><strong></strong><p></p>';a.querySelector("small").textContent=e.number;a.querySelector("strong").textContent=e.title;a.querySelector("p").textContent=e.era;a.onclick=ev=>{if(ev.ctrlKey||ev.metaKey)return;ev.preventDefault();history.pushState(null,"","#"+e.id);navigate(true)};cards.append(a)});
 function navigate(scroll){const id=location.hash.slice(1),idx=exhibits.findIndex(e=>e.id===id);if(idx>=0){choose(idx);if(scroll)$("object").scrollIntoView({block:"start"})}}
 window.addEventListener("hashchange",()=>navigate(true));
 $("loadScan").onclick=()=>{const iframe=document.createElement("iframe");iframe.title="Фотограмметрия окуневской плиты, автор epar";iframe.src="https://sketchfab.com/models/77242cc2c7934993a26245e25ce27adf/embed?autostart=1";iframe.allow="autoplay; fullscreen; xr-spatial-tracking";iframe.allowFullscreen=true;$("scanbox").replaceChildren(iframe)};
 function thumbnails(){[...cards.querySelectorAll("canvas")].forEach((c,i)=>{const e=exhibits[i];Studio.render(c,i,{a:e.angle,p:e.pitch,z:1.13})})}
 choose(0);navigate(!!location.hash);const observer=new ResizeObserver(()=>{draw();thumbnails()});observer.observe(stage);observer.observe(cards);
})();
