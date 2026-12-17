'use strict';
// Both exhibits use procedural geometry. Nothing is fetched or sent by the viewer.
function buildModel(host,id,pauseMotion){
 const T=window.THREE,skin=id===1,PI=Math.PI,V=T.Vector3;
 if(!T)throw Error('3D renderer unavailable');
 host.innerHTML=`<div class="model"></div>
 <div class="control">
 <div class="legend">${(skin?[['#ffa57b','Эпидермис'],['#de7568','Дерма'],['#e4ad54','Клетчатка']]:[['#fff','Корпус'],['#718294','Вставка'],['#fe3748','Излучатели']]).map(([c,t])=>'<span style="--swatch:'+c+'">'+t+'</span>').join('')}</div>
 <div class="modelnav">
 <button class="outline slim" data-explode aria-pressed="false">${icon('layers')}${skin?'Разделить слои':'Разобрать'}</button>
 ${skin?'':'<button class="outline slim" data-light aria-pressed="true">'+icon('light')+'Свет</button>'}
 <button class="iconbutton" data-auto aria-label="Вращение" title="Вращение"></button>
 <button class="iconbutton" data-home aria-label="Исходный ракурс" title="Исходный ракурс">${icon('rotate')}</button></div>
 <p class="hint">Поверните модель мышью или пальцем. Масштаб меняется колесом или жестом двумя пальцами.</p>
 </div>`;
 const area=$('.model',host),renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 const cv=renderer.domElement;cv.setAttribute('aria-label',skin?'Объёмная модель тренажёра':'Объёмная модель оголовья');area.appendChild(cv);
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.12,60);
 const group=(parent=scene)=>{let o=new T.Group();parent.add(o);return o};
 const root=group(),model=group(root);cam.position.set(0,0,11);cam.lookAt(0,0,0);
 const mat=(color,r=.43,m=.04,opts={})=>new T.MeshStandardMaterial({color,roughness:r,metalness:m,...opts});
 function mesh(parent,geo,m,x=0,y=0,z=0){let obj=new T.Mesh(geo,m);obj.position.set(x,y,z);parent.add(obj);return obj}
 function lamp(x,y,z,int,color){let l=new T.DirectionalLight(color,int);l.position.set(x,y,z);scene.add(l)}
 lamp(-3,5,4,1.32,0xfffaf8);lamp(4,3,-4,1.87,0xe8f3ff);lamp(5,0,3,.48,0xd7eaff);scene.add(new T.HemisphereLight(0xf6fbff,0xe5e8ff,1.14));
 let seed=338;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
 const textures=[];
 function tex(w,h,draw){let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;textures.push(t);return t}
 const studio=tex(384,192,(c,w,h)=>{
 c.scale(.5,.5);w*=2;h*=2;let g=c.createLinearGradient(0,0,0,h);[[0,'#ffffff'],[.38,'#dde8ff'],[.49,'#65718a'],[.53,'#303c51'],[.56,'#c0c7d5'],[1,'#b3bcd3']].forEach(a=>g.addColorStop(...a));c.fillStyle=g;c.fillRect(0,0,w,h);
 for(let [x,y,a,b] of [[50,40,133,214],[390,12,228,140],[692,58,48,274],[270,20,13,290]]){c.fillStyle='white';c.fillRect(x,y,a,b)}
 });studio.mapping=T.EquirectangularReflectionMapping;scene.environment=studio;
 const silver=mat(0xc7d0db,.2,.85,{envMapIntensity:1.25}),pearl=mat(0xd8dfed,.32,.34),dark=mat(0x333e55,.58,.27);
 const shadowMap=tex(256,256,(c,w,h)=>{let g=c.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'#102752cc');g.addColorStop(.44,'#24457574');g.addColorStop(1,'#49668e00');c.fillStyle=g;c.fillRect(0,0,w,h)});
 const shadow=mesh(scene,new T.PlaneGeometry(6.2,1.13),new T.MeshBasicMaterial({map:shadowMap,transparent:true,opacity:.37,depthWrite:false}),0,-1.55,-1);
 function rounded(w,h,d,r){
 let geo=new T.BoxGeometry(w,h,d,22,12,22),a=geo.attributes.position,no=geo.attributes.normal;
 let p=new V(),v=new V(),n=new V(),max=new V(w/2-r,h/2-r,d/2-r),min=max.clone().negate();
 for(let i=0;i<a.count;i++){
  p.fromBufferAttribute(a,i);v.copy(p).clamp(min,max);n.subVectors(p,v).normalize();p.copy(v).addScaledVector(n,r);
  a.setXYZ(i,p.x,p.y,p.z);no.setXYZ(i,n.x,n.y,n.z)
 }return geo
 }
 function tube(parent,coords,r,m,steps=14){
 const curve=new T.CatmullRomCurve3(coords.map(v=>new V(...v)));
 return mesh(parent,new T.TubeGeometry(curve,steps,r,7,false),m)
 }
 function oval(parent,p,scale,m){let o=mesh(parent,new T.SphereGeometry(1,16,12),m,...p);o.scale.set(...scale);return o}
 let spread=0,exploded=false,lightOn=true,raf,arrange,auto=!pauseMotion,runTime=0;
 if(skin){
 const base=group(model),fat=group(model),dermis=group(model),top=group(model);
 const hairMat=mat(0x38241f,.42,.04),bulb=mat(0xb34a39,.58,.02),sheath=mat(0xffc3a3,.62,0);
 const grain=tex(512,512,(c,w,h)=>{let data=c.createImageData(w,h);
 for(let i=0;i<data.data.length;i+=4){let val=155+random()*95;data.data.set([val,val,val,255],i)}c.putImageData(data,0,0)});
 grain.colorSpace=T.NoColorSpace;
 const tissue=(c,r)=>mat(c,.69,0,{bumpMap:grain,bumpScale:r,envMapIntensity:.4});
 mesh(base,rounded(3.66,.28,3,.11),pearl,0,-.89);
 mesh(base,rounded(3.63,.074,2.97,.034),silver,0,-.753);
 mesh(base,rounded(3.45,.06,2.77,.024),dark,0,-.711);
 mesh(fat,rounded(3.35,.39,2.68,.06),tissue(0xffbe7a,.03),0,-.502);
 mesh(dermis,rounded(3.35,.65,2.68,.045),tissue(0xe67969,.038),0,.006);
 mesh(top,rounded(3.35,.20,2.68,.06),tissue(0xffab82,.045),0,.424);
 mesh(top,rounded(3.34,.085,2.67,.04),tissue(0xffb693,.032),0,.525);
 const fatMat=tissue(0xffcc8c,.02);
 const cells=new T.InstancedMesh(new T.SphereGeometry(1,9,7),fatMat,320);let count=0;
 for(let side of [-1,1])for(let row=0;row<3;row++)for(let k=0;k<24;k++){
 let t=(k+.42+.21*random())/24,y=-.62+row*.119+random()*.038,sz=.053+.026*random();
 for(let face=0;face<2;face++){
  const a=new T.Object3D();a.position.set(face?side*1.641:3.22*(t-.5),y,face?2.60*(t-.5):side*1.311);
  a.scale.set(face?.046:sz,sz,face?sz*.9:.05);a.updateMatrix();cells.setMatrixAt(count++,a.matrix)
 }}cells.count=count;fat.add(cells);
 for(let j=0;j<6;j++)for(let i=0;i<7;i++){
 let x=(i-3)*.46+(random()-.5)*.22,z=(j-2.5)*.42+(random()-.5)*.16;
 let dx=random()*.2+.08,h=.37+random()*.49;
 tube(top,[[x,.562,z],[x+dx*.18,.57+h*.36,z-.01],[x+dx*.65,.57+h*.8,z-.04],[x+dx*1.4,.56+h,z-.12]],.006+random()*.003,hairMat);
 oval(top,[x,.566,z],[.027,.006,.028],bulb);
 }
 for(let s of [-1,1])for(let i=0;i<4;i++){
 let x=-1.22+.82*i,z=s*1.34;
 const path=[[x,.33,z],[x-.075,.14,z],[x-.12,-.16,z],[x-.13,-.235,z]];
 tube(dermis,path,.077,sheath);tube(dermis,path.map(([a,b,c])=>[a,b,c+.042*s]),.043,bulb);
 oval(dermis,[x-.13,-.211,z+.015*s],[.088,.108,.09],sheath);oval(dermis,[x-.13,-.209,z+.063*s],[.054,.077,.051],bulb);
 tube(dermis,path.map(([a,b,c])=>[a,b,c+.085*s]),.017,hairMat);
 tube(top,[[x,.33,z+.022*s],[x+.03,.48,z],[x+.068,.572,z-.035*s],[x+.19,.91,z-.12*s],[x+.45,1.09,z-.26*s]],.012,hairMat)
 }
 arrange=(s)=>{top.position.y=.89*s;dermis.position.y=.19*s;fat.position.y=-.42*s;base.position.y=-.96*s;model.scale.setScalar(1-.21*s);model.position.y=.08*s;shadow.position.y=-1.67-.37*s};
 }else{
 // A rounded rectangular profile is swept along the U-shaped shell.
 const shell=group(model),liner=group(model),emit=group(model),pads=group(model),button=group(shell);
 const a0=-.50,a1=PI+.50;
 function band(parent,rad,thick,depth,fillet,m,start=a0,end=a1){
 let path=[],verts=[],ind=[],uv=[],N=94;
 for(let j=0;j<4;j++){
 let k=j*PI/2,x=Math.cos(k+.5*PI/2)>0?1:-1,y=Math.sin(k+.5*PI/2)>0?1:-1;
 for(let i=0;i<=5;i++)path.push([(thick/2-fillet)*x+fillet*Math.cos(k+PI*i/10),(depth/2-fillet)*y+fillet*Math.sin(k+PI*i/10)])
 }
 let n=path.length;
 for(let i=0;i<=N;i++){let angle=start+(end-start)*i/N;
 path.forEach(([r,z],j)=>{
 verts.push(Math.cos(angle)*(rad+r),Math.sin(angle)*(rad+r),z);uv.push(i/N,j/n);
 if(i<N){let a=i*n+j,b=i*n+(j+1)%n;ind.push(a,a+n,b,b,a+n,b+n)}
 })}
 for(let j=1;j<n-1;j++)ind.push(0,j,j+1,N*n,N*n+j+1,N*n+j);
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();
 m.side=T.DoubleSide;return mesh(parent,g,m)
 }
 band(shell,1.99,.275,1.18,.12,pearl);
 band(shell,1.881,.06,1.085,.028,silver);
 band(liner,1.814,.102,1.025,.044,mat(0x697287,.38,.54));
 const foam=mat(0x263041,.81,.12);
 for(let a of [a0,a1-.61])band(pads,1.707,.213,1.03,.1,foam,a,a+.61);
 const shine=tex(128,128,(c,w,h)=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.13,'#ff7575');g.addColorStop(.42,'#ff1f385a');g.addColorStop(1,'#ff051000');c.fillStyle=g;c.fillRect(0,0,w,h)});
 const glass=mat(0xdc1031,.25,.35,{emissive:0xff0026,emissiveIntensity:2});
 let glow=new T.SpriteMaterial({map:shine,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
 const cylinder=(pa,r,h,m,y)=>mesh(pa,new T.CylinderGeometry(r,r,h,40),m,0,y,0);
 for(let i=0;i<7;i++)for(let j of [-1,1]){
 let a=.28+i*(PI-.56)/6;
 let mount=group(emit);mount.rotation.z=a-PI/2;mount.position.z=.24*j;
 cylinder(mount,.092,.055,silver,1.762);cylinder(mount,.071,.045,glass,1.725);
 let halo=new T.Sprite(glow);halo.scale.set(.37,.37,1);halo.position.set(0,1.677,0);mount.add(halo);
 }
 button.rotation.z=-PI/2+.072;
 cylinder(button,.253,.04,dark,2.127);cylinder(button,.238,.066,silver,2.139);cylinder(button,.199,.074,pearl,2.14);
 let ring=mesh(button,new T.TorusGeometry(.09,.011,8,34,PI*1.62),dark,0,2.18,0);ring.rotation.x=-PI/2;ring.rotation.z=.19*PI;
 tube(button,[[.04,2.18,0],[.08,2.18,0],[.135,2.18,0]],.012,dark,5);
 const indicator=mat(0x274a77,.3,.45,{emissive:0x247fff,emissiveIntensity:1.5});oval(button,[.36,2.104,0],[.027,.026,.026],indicator);
 model.position.y=-.54;
 arrange=(s,t)=>{
  shell.scale.set(1+s*.22,1+s*.22,1);liner.scale.set(1-s*.05,1-s*.05,1);pads.scale.set(1-s*.16,1-s*.16,1);
  emit.scale.set(1-s*.31,1-s*.31,1);model.scale.setScalar(1-s*.105);
  glow.opacity=lightOn?.94+Math.sin(t*1.75)*.06:0;glass.emissiveIntensity=lightOn?2:0;glass.color.setHex(lightOn?0xe21238:0x342f3a);
  indicator.emissiveIntensity=lightOn?1.45:0;
 };
 $('[data-light]',host).onclick=e=>{lightOn=!lightOn;e.currentTarget.setAttribute('aria-pressed',lightOn);dirty=true};
 }
 const autoBtn=$('[data-auto]',host),explodeBtn=$('[data-explode]',host);
 function spin(val){auto=val;autoBtn.innerHTML=icon(val?'pause':'play');autoBtn.title=val?'Остановить вращение':'Вращать модель';autoBtn.setAttribute('aria-label',autoBtn.title);autoBtn.setAttribute('aria-pressed',val)}
 function split(val){exploded=val;explodeBtn.innerHTML=icon('layers')+(val?'Собрать':skin?'Разделить слои':'Разобрать');explodeBtn.setAttribute('aria-pressed',val);dirty=true}
 const initYaw=skin?-.57:-.72,initPitch=skin?.36:-.29;
 let yaw=initYaw,pitch=initPitch,zoom=1,target=1,dirty=true,prev=0,going=1;
 spin(auto);autoBtn.onclick=()=>spin(!auto);explodeBtn.onclick=()=>split(!exploded);
 $('[data-home]',host).onclick=()=>{yaw=initYaw;pitch=initPitch;target=1;spin(false);split(false)};
 function size(){
 let w=area.clientWidth,h=area.clientHeight;if(w<1||h<1)return;
 renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1,Math.sqrt(1900000/w/h)));renderer.setSize(w,h,false);cv.style.width='100%';cv.style.height='100%';
 cam.aspect=w/h;cam.position.z=Math.max((skin?4.86:4.51)/(2*Math.tan(cam.fov*PI/360)),(skin?5.75:5.48)/(cam.aspect*2*Math.tan(cam.fov*PI/360)));cam.updateProjectionMatrix();dirty=true
 }
 let ro=new ResizeObserver(size);ro.observe(area);size();
 const pointers=new Map(),clamp=(a,min,max)=>Math.max(min,Math.min(max,a));
 function dist(){const [a,b]=Array.from(pointers.values());return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
 cv.onpointerdown=e=>{spin(false);cv.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})};
 cv.onpointermove=e=>{let p=pointers.get(e.pointerId);if(!p)return;
 let d=pointers.size>1?dist():0,dx=e.clientX-p.x,dy=e.clientY-p.y;
 p.x=e.clientX;p.y=e.clientY;
 if(d)target=clamp(target*dist()/d,.62,1.86);else{yaw+=dx*.011;pitch=clamp(pitch+dy*.011,-1.43,1.43)}dirty=true};
 cv.onlostpointercapture=e=>pointers.delete(e.pointerId);
 cv.addEventListener('wheel',e=>{e.preventDefault();target=clamp(target*Math.exp(-e.deltaY*.0012),.62,1.86);dirty=true},{passive:false});
 function draw(t){raf=requestAnimationFrame(draw);
 if(t-prev<25||document.hidden)return;
 let dt=Math.min(.18,(t-prev)/1000);prev=t;
 if(!dirty&&!auto&&Math.abs(spread-Number(exploded))<.001&&Math.abs(target-zoom)<.001)return;
 dirty=false;
 if(auto){runTime+=dt;yaw+=dt*.17*going;if(yaw>1.15)going=-1;if(yaw< -1.15)going=1}
 spread+=(Number(exploded)-spread)*(1-Math.exp(-dt*5));zoom+=(target-zoom)*(1-Math.exp(-dt*9));
 root.rotation.order='XYZ';root.rotation.set(pitch,yaw,0);root.scale.setScalar(zoom);shadow.scale.setScalar(zoom);arrange(spread,runTime);renderer.render(scene,cam)
 }
 raf=requestAnimationFrame(draw);
 return ()=>{cancelAnimationFrame(raf);ro.disconnect();scene.traverse(obj=>{obj.geometry?.dispose();obj.material?.dispose()});textures.forEach(t=>t.dispose());renderer.dispose();renderer.forceContextLoss()}
}
