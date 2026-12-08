import * as THREE from '../vendor/three.module.js';
import {model} from './geometry.js?fit=2';
const $=id=>document.getElementById(id);
const status=$('status'), stage=$('stage'), canvas=$('cad'), info=$('selection'), parts=model.parts;
let renderer,scene,camera,upper,lower,pivot,all=[],refs=[],straps=[],az=.85,elev=.55,distance=370,target=new THREE.Vector3(10,65,0),focus='all',loaded=0,previewWorker;
const ax=new THREE.Matrix4().makeBasis(new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,1),new THREE.Vector3(1,0,0)), axq=new THREE.Quaternion().setFromRotationMatrix(ax);
function mat(color){return new THREE.MeshStandardMaterial({color,roughness:.72,metalness:.08,side:THREE.DoubleSide});}
function register(mesh,id,group,side,reference=false){
 (side==='lower'?lower:upper).add(mesh);mesh.userData={id,group,base:mesh.position.clone(),reference};all.push(mesh);if(reference)refs.push(mesh);return mesh;}
function referenceBox(id,group,side,color,x,y,z,dx,dy,dz){let m=new THREE.Mesh(new THREE.BoxGeometry(dx,dy,dz),mat(color));m.position.set(x,y,z);return register(m,id,group,side,true);}
function refCylinder(id,group,side,color,x,y,z,r,h,axis='z'){const g=new THREE.CylinderGeometry(r,r,h,32);if(axis==='x')g.rotateZ(-Math.PI/2);else if(axis==='z')g.rotateX(Math.PI/2);const m=new THREE.Mesh(g,mat(color));m.position.set(x,y,z);return register(m,id,group,side,true);}
function references(){
 const c=model.cfg,y=c.yc-c.center,z=c.za;
 const g=new THREE.CylinderGeometry(c.motorW/2,c.motorW/2,c.motorL,48);g.scale(1,1,c.motorH/c.motorW);g.rotateZ(-Math.PI/2);
 let m=new THREE.Mesh(g,mat(0x929ca6));m.position.set(-29-c.motorL/2,y,z);register(m,'motor','drive','upper',true);
 refCylinder('motor-shaft','drive','upper',0x727d88,-24.3,y,z,c.motorShaft/2,9.4,'x');
 for(const yy of [y-c.clampPitchHalf,y+c.clampPitchHalf]){
  refCylinder('motor-screw','drive','upper',0xb7c1ca,c.clampX,yy,c.clampPlane+5.9,2.7,1.8);
  refCylinder('motor-screw','drive','upper',0x969da8,c.clampX,yy,c.clampPlane+.1,1.5,9.8);
 }
 refCylinder('hinge-pin','shell','lower',0x8c939b,c.hingeX,58.5,0,c.hingePin/2,97,'y');
 referenceBox('uno','electronics','upper',0x177e73,67,52.3,38.7,1.6,68.6,53.4);
 referenceBox('usb','electronics','upper',0x9ca7b2,73,23,53,11,15,12);
 referenceBox('jack','electronics','upper',0x242c38,72,23,20,10,14,9);
 referenceBox('chip','electronics','upper',0x212734,70,53,38,5,34,10);
 for(const zc of [17,61])referenceBox('headers','electronics','upper',0x252b35,70,58,zc,6,49,3);
 for(let i=0;i<2;i++){let x=69.5+i*18;referenceBox('holder','electronics','lower',0x303641,x,56,-51,17,64,60);
 for(let j=0;j<4;j++)refCylinder('AA','electronics','lower',j%2?0xa9bbc0:0xc2a96f,x+4,33.5+j*15,-51,7.15,50.5,'z');}
 referenceBox('battery-strap','electronics','lower',0x323d4d,100.2,56,-51,1.3,84,18);
 for(const yy of [14,98])referenceBox('battery-strap','electronics','lower',0x323d4d,95.3,yy,-51,11.1,1.3,18);
 for(const yy of [25,84]){let x=-((model.cfg.rx0+(model.cfg.rx1-model.cfg.rx0)*yy/model.cfg.L))-1;straps.push(referenceBox('strap','shell','lower',0x313d4d,x,yy,0,2.1,22,22));}
}
function addMesh(msg){const p=parts.find(p=>p.id===msg.id);const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(msg.v,3));geo.setIndex(new THREE.BufferAttribute(msg.f,1));geo.computeVertexNormals();geo.computeBoundingBox();const material=mat(p.color);
 const placements=p.at?[{at:p.at,phase:p.phase||0},...(p.copies||[])]:[{at:[0,0,0]}];
 for(const pl of placements){let m=new THREE.Mesh(geo,material);m.position.set(...pl.at);if(p.at){m.quaternion.copy(axq);if(pl.phase)m.rotateZ(pl.phase*Math.PI/180);if(pl.flip)m.rotateY(Math.PI);}register(m,p.id,p.group,['lower','battery'].includes(p.id)?'lower':'upper');}
 loaded++;status.textContent='Геометрия · '+loaded+' / '+(parts.length-1);update();
}
function update(){
 if(!renderer)return;
 const open=+$('open').value/100,exp=+$('explode').value/100;
 pivot.rotation.y=open*.96;
 for(const m of all){const u=m.userData;m.visible=(focus==='all'||u.group===focus)&&(!$('hide-ref').checked||!u.reference);if(u.id==='strap'&&open>.01)m.visible=false;let d=new THREE.Vector3();if(exp){if(u.id==='upper')d.z=40;else if(u.id==='lower')d.z=-40;else if(u.group==='drive'){d.z=38;if(u.id==='cassette')d.z=18;else if(u.id==='motor-clamp')d.z=62;else if(u.id==='motor-screw'){d.z=82;d.x=-9;}else if(u.base.x<0)d.x=-32;else if(u.base.x>0)d.x=32;}else if(u.group==='electronics'){d.x=42;d.z=['battery','holder','AA','battery-strap'].includes(u.id)?-25:12;if(u.id==='battery-strap')d.x=56;}}m.position.copy(u.base).addScaledVector(d,exp);}
 draw();
}
function draw(){if(!renderer)return;let r=distance,c=Math.cos(elev);camera.position.set(target.x+r*c*Math.cos(az),target.y+r*c*Math.sin(az),target.z+r*Math.sin(elev));camera.lookAt(target);renderer.render(scene,camera);}
function resize(){if(!renderer)return;const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();draw();}
function preset(which){focus=which==='drive'?'drive':which==='shell'?'shell':which==='electronics'?'electronics':'all';if(which==='drive'){az=2.8;elev=.52;target.set(-7,60,65);distance=210;}else if(which==='electronics'){az=.06;elev=.18;target.set(56,55,-6);distance=270;}else if(which==='shell'){az=.65;elev=.48;target.set(0,63,0);distance=265;}else if(which==='top'){az=-1.57;elev=1.48;target.set(12,65,0);distance=350;}else{az=.85;elev=.55;target.set(10,65,0);distance=370;}$('open').value=0;$('explode').value=0;info.textContent={all:'Общая сборка',drive:'Привод и передача',shell:'Створки и петли',electronics:'Электроника',top:'Вид сверху'}[which];document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===which)));update();}
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));renderer.setClearColor(0xeef2f6,1);renderer.outputColorSpace=THREE.SRGBColorSpace;scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(39,1,.1,1500);camera.up.set(0,0,1);scene.add(new THREE.HemisphereLight(0xffffff,0x64748b,2.4));let light=new THREE.DirectionalLight(0xffffff,3);light.position.set(-110,-80,220);scene.add(light);let light2=new THREE.DirectionalLight(0xd0e4ff,1.4);light2.position.set(160,150,80);scene.add(light2);
 pivot=new THREE.Group();pivot.position.set(55,0,0);upper=new THREE.Group();upper.position.set(-55,0,0);pivot.add(upper);lower=new THREE.Group();scene.add(pivot,lower);references();new ResizeObserver(resize).observe(stage);resize();
 let active=new Map(),oldD=0;canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);active.set(e.pointerId,[e.clientX,e.clientY]);});canvas.addEventListener('pointermove',e=>{if(!active.has(e.pointerId))return;let p=active.get(e.pointerId);active.set(e.pointerId,[e.clientX,e.clientY]);if(active.size===2){let a=[...active.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);if(oldD>0)distance=Math.max(100,Math.min(700,distance*oldD/d));oldD=d;}else{az-=(e.clientX-p[0])*.009;elev=Math.max(-1.45,Math.min(1.48,elev+(e.clientY-p[1])*.009));}draw();});for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{active.delete(e.pointerId);oldD=0;});canvas.addEventListener('wheel',e=>{e.preventDefault();distance=Math.max(95,Math.min(700,distance*Math.exp(e.deltaY*.001)));draw();},{passive:false});
 previewWorker=new Worker(new URL('./worker.js?fit=2',import.meta.url),{type:'module'});previewWorker.onmessage=e=>{let m=e.data;if(m.kind==='mesh')addMesh(m);else if(m.kind==='done'){status.textContent='Перетащите модель, чтобы повернуть её';$('fallback').hidden=true;previewWorker.terminate();}else if(m.kind==='error'){status.textContent='Не удалось загрузить 3D-модель';$('fallback').hidden=false;}};previewWorker.onerror=()=>{status.textContent='3D недоступно на устройстве';$('fallback').hidden=false;};previewWorker.postMessage({kind:'preview'});
}catch(e){status.textContent='WebGL недоступен. Схема и файлы ниже.';$('fallback').hidden=false;canvas.hidden=true;}
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>preset(b.dataset.view);for(const id of ['open','explode','hide-ref'])$(id).addEventListener('input',update);$('reset').onclick=()=>preset('all');
const list=$('part-list');for(const p of parts){const row=document.createElement('div');row.className='part';row.innerHTML='<div><strong>'+p.name+'</strong><small>'+p.id+'.stl · '+p.qty+' шт.</small></div><button class="btn small" data-stl="'+p.id+'">STL ↓</button>';list.append(row);}
let exportWorker=null,url=null;
function download(kind,id){if(exportWorker)return;$('export-status').textContent='Подготовка файла…';$('file-ready').hidden=true;document.querySelectorAll('[data-stl],#zip').forEach(b=>b.disabled=true);
 const end=()=>{exportWorker?.terminate();exportWorker=null;document.querySelectorAll('[data-stl],#zip').forEach(b=>b.disabled=false);$('cancel').hidden=true;};
 $('cancel').hidden=false;$('cancel').onclick=()=>{end();$('export-status').textContent='Экспорт отменён.';};
 try{exportWorker=new Worker(new URL('./worker.js?fit=2',import.meta.url),{type:'module'});exportWorker.onmessage=e=>{let m=e.data;if(m.kind==='progress')$('export-status').textContent=m.text;if(m.kind==='error'){$('export-status').textContent='Ошибка экспорта: '+m.text;end();}if(m.kind==='file'){if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(m.blob);let a=$('file-ready');a.href=url;a.download=m.name;a.textContent='Скачать '+m.name+' ('+(m.blob.size/1048576).toFixed(1)+' МБ)';a.hidden=false;$('export-status').textContent='Файл готов к скачиванию.';end();}};exportWorker.onerror=()=>{$('export-status').textContent='Экспорт недоступен в этом браузере. Попробуйте на компьютере.';end();};exportWorker.postMessage({kind,id});}catch(e){$('export-status').textContent='Экспорт не запустился: '+e.message;end();}}
list.addEventListener('click',e=>{let b=e.target.closest('[data-stl]');if(b)download('stl',b.dataset.stl);});$('zip').onclick=()=>download('zip');
