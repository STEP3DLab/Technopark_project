'use strict';
// Interactive silicone phantom and wearable. Head license and transformation notes in assets/head.js.
// Share the single canvas between slides. Release the GPU after idle time.
let displayGPU=null,freeDisplay=0;
function borrowDisplay(T){
 clearTimeout(freeDisplay);
 if(!displayGPU||displayGPU.getContext().isContextLost()){
  displayGPU=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
 }
 return displayGPU
}
function parkDisplay(renderer){
 const el=renderer.domElement;
 el.onpointerdown=el.onpointermove=el.onpointerup=el.onlostpointercapture=el.onwheel=null;
 el.remove();renderer.renderLists.dispose();
 freeDisplay=setTimeout(()=>{
  if(el.isConnected||displayGPU!==renderer)return;
  renderer.dispose();renderer.forceContextLoss();displayGPU=null
 },45000)
}
function buildModel(host,id,pauseMotion){
 const T=window.THREE,skin=id===1,PI=Math.PI,V=T.Vector3;
 if(!T)throw Error('3D renderer unavailable');
 const labels=skin?['Эпидермис','Дерма','Клетчатка']:['Корпус','Вставка','Излучатели'];
 const explain=skin?['Поверхностный слой. Сравниваем фактуру и эластичность.','Средний слой с имитацией волосяных фолликулов.','Мягкий нижний слой. Преподаватель оценивает различимость границ.']:
 ['Съёмный корпус для размещения узлов оголовья.','Внутренняя вставка удерживает элементы на дуге.','Красные области условно показывают зону освещения, без расчёта дозы.'];
 host.innerHTML=`<div class="model"></div><div class="control">
 <div class="legend">${labels.map((t,i)=>`<button data-part="${i}" aria-pressed="false" style="--swatch:${(skin?['#ffa57b','#de7568','#d7a246']:['#a0bcdd','#64738f','#fe3748'])[i]}">${t}</button>`).join('')}</div>
 <div class="modelnav">
 <button class="outline slim" data-explode aria-pressed="false">${icon('layers')}${skin?'Слои':'Разобрать'}</button>
 ${skin?'<button class="outline slim" data-practice aria-pressed="false">Учебный разрез</button>':'<button class="outline slim" data-wear aria-pressed="true">На голове</button><button class="outline slim" data-light aria-pressed="true">Свет</button>'}
 <button class="iconbutton" data-auto aria-label="Вращение"></button>
 <button class="iconbutton" data-home aria-label="Исходный ракурс" title="Исходный ракурс">${icon('rotate')}</button></div>
 <p class="hint" aria-live="polite"></p>
 </div>`;
 const hint=$('.hint',host),notice=skin?'Выберите слой или поверните модель. Масштаб меняется колесом и жестом.':'Подсветка условная. Модель показывает посадку и компоновку устройства.';
 hint.textContent=notice;
 let wearing=!skin,wear=wearing?1:0,practice=false,selected=-1,anim=0,sim=0,focusGroups=[],anchors=[],teach=()=>{},settling=false;
 const marker=document.createElement('button');marker.className='pin';marker.hidden=true;
 $('.model',host).appendChild(marker);

 const area=$('.model',host),renderer=borrowDisplay(T);
 const cv=renderer.domElement;cv.setAttribute('aria-label',skin?'Объёмная модель тренажёра':'Объёмная модель оголовья');area.appendChild(cv);
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.12,60);
 const group=(parent=scene)=>{let o=new T.Group();parent.add(o);return o};
 const root=group(),model=group(root);cam.position.set(0,0,11);cam.lookAt(0,0,0);
 const mat=(color,r=.43,m=.04,opts={})=>new T.MeshStandardMaterial({color,roughness:r,metalness:m,...opts});
 function mesh(parent,geo,m,x=0,y=0,z=0){let obj=new T.Mesh(geo,m);obj.position.set(x,y,z);parent.add(obj);return obj}
 function lamp(x,y,z,int,color){let l=new T.DirectionalLight(color,int);l.position.set(x,y,z);scene.add(l)}
 lamp(-3.5,4.8,4.6,1.57,0xfff2e6);lamp(2.2,3,-4,2.36,0xdbeaff);lamp(5,.4,2,.38,0xabc6fd);
 scene.add(new T.HemisphereLight(0xf6fbff,0xcecff2,.79));
 let seed=338;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
 const textures=[];
 function tex(w,h,draw){let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;textures.push(t);return t}
 const studio=tex(384,192,(c,w,h)=>{
 c.scale(.5,.5);w*=2;h*=2;let g=c.createLinearGradient(0,0,0,h);[[0,'#ffffff'],[.38,'#dde8ff'],[.49,'#65718a'],[.53,'#303c51'],[.56,'#c0c7d5'],[1,'#b3bcd3']].forEach(a=>g.addColorStop(...a));c.fillStyle=g;c.fillRect(0,0,w,h);
 for(let [x,y,a,b] of [[50,40,133,214],[390,12,228,140],[692,58,48,274],[270,20,13,290]]){c.fillStyle='white';c.fillRect(x,y,a,b)}
 });studio.mapping=T.EquirectangularReflectionMapping;scene.environment=studio;
 const silver=mat(0xd4dbe8,.155,.93,{envMapIntensity:1.45}),pearl=new T.MeshPhysicalMaterial({color:0xd6dfef,metalness:.34,roughness:.25,clearcoat:.75,clearcoatRoughness:.22}),dark=mat(0x243048,.46,.27);
 const micro=tex(256,256,(c,w,h)=>{let x=c.createImageData(w,h);for(let j=0;j<x.data.length;j+=4){let v=144+random()*110;x.data[j]=x.data[j+1]=x.data[j+2]=v;x.data[j+3]=255}c.putImageData(x,0,0)});micro.colorSpace=T.NoColorSpace;
 micro.wrapS=micro.wrapT=T.RepeatWrapping;micro.repeat.set(9,3);
 pearl.bumpMap=micro;pearl.bumpScale=.004;
 const shadowMap=tex(256,256,(c,w,h)=>{let g=c.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'#102752cc');g.addColorStop(.44,'#24457574');g.addColorStop(1,'#49668e00');c.fillStyle=g;c.fillRect(0,0,w,h)});
 const shadow=mesh(scene,new T.PlaneGeometry(6.2,1.13),new T.MeshBasicMaterial({map:shadowMap,transparent:true,opacity:.37,depthWrite:false}),0,-1.55,-1);
 function rounded(w,h,d,r){
 // Put vertices along the bevel, leaving only two triangles on flat spans.
 const steps=Math.min(w,h,d)<.08?1:3,segments=steps*2+1;
 const edge=(v,span)=>{
  const tick=Math.min(steps,Math.round((.5-Math.abs(v)/span)*segments));
  return Math.sign(v)*(span*.5-r*tick/steps)
 };
 let geo=new T.BoxGeometry(w,h,d,segments,segments,segments),a=geo.attributes.position,no=geo.attributes.normal;
 let p=new V(),v=new V(),n=new V(),max=new V(w/2-r,h/2-r,d/2-r),min=max.clone().negate();
 for(let i=0;i<a.count;i++){
  p.fromBufferAttribute(a,i);p.set(edge(p.x,w),edge(p.y,h),edge(p.z,d));v.copy(p).clamp(min,max);n.subVectors(p,v).normalize();p.copy(v).addScaledVector(n,r);
  a.setXYZ(i,p.x,p.y,p.z);no.setXYZ(i,n.x,n.y,n.z)
 }return geo
 }
 function tube(parent,coords,r,m,steps=11){
 const curve=new T.CatmullRomCurve3(coords.map(v=>new V(...v)));
 return mesh(parent,new T.TubeGeometry(curve,steps,r,6,false),m)
 }
 function oval(parent,p,scale,m){let o=mesh(parent,new T.SphereGeometry(1,12,8),m,...p);o.scale.set(...scale);return o}
 let spread=0,exploded=false,lightOn=true,raf,arrange,auto=!pauseMotion,runTime=0;
 if(skin){
 const base=group(model),fat=group(model),dermis=group(model),top=group(model);
 const hairMat=mat(0x412821,.37,.12),bulb=mat(0xa04028,.5,.02),sheath=mat(0xffc3a3,.62,0);
 const grain=tex(512,512,(c,w,h)=>{
 const data=c.createImageData(w,h);for(let y=0;y<h;y++){const phase=2*Math.sin(y/12);for(let x=0;x<w;x++){
 const v=134+random()*60+Math.sin(x/4+phase)*15+Math.sin((y+x*.65)/2.9)*11;const k=(y*w+x)*4;data.data[k]=data.data[k+1]=data.data[k+2]=v;data.data[k+3]=255}
 }c.putImageData(data,0,0);
 for(let i=0;i<820;i++){let x=random()*w,y=random()*h,r=.45+random()*1.7;c.fillStyle='rgba(80,45,35,.36)';c.beginPath();c.ellipse(x,y,r,r*.61,random()*PI,0,PI*2);c.fill()}
 });grain.colorSpace=T.NoColorSpace;
 const grainColor=tex(512,512,(c,w,h)=>{
 c.fillStyle='#fff8f1';c.fillRect(0,0,w,h);
 for(let i=0;i<380;i++){const x=random()*w,y=random()*h,r=3+random()*28;
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#d56b5227');g.addColorStop(1,'#ee928000');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
 for(let i=0;i<900;i++){let x=random()*w,y=random()*h;c.strokeStyle=i%3?'#cb785428':'#ffffff50';c.lineWidth=.8;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+18,y+6,x+32,y-8,x+51,y+4);c.stroke()}
 });grain.anisotropy=grainColor.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const tissue=(c,r)=>new T.MeshPhysicalMaterial({color:c,roughness:.51,map:grainColor,bumpMap:grain,bumpScale:r*.72,envMapIntensity:.39,clearcoat:.12,clearcoatRoughness:.58,sheen:.12,sheenColor:new T.Color(0xfbb590)});
 focusGroups=[top,dermis,fat];anchors=[[top,.85,.55,1.32],[dermis,.72,.03,1.34],[fat,.4,-.48,1.34]];

 mesh(base,rounded(3.66,.28,3,.11),pearl,0,-.89);
 mesh(base,rounded(3.63,.074,2.97,.034),silver,0,-.753);
 mesh(base,rounded(3.45,.06,2.77,.024),dark,0,-.711);
 mesh(fat,rounded(3.35,.39,2.68,.06),tissue(0xffbe7a,.03),0,-.502);
 mesh(dermis,rounded(3.35,.65,2.68,.045),tissue(0xeb8d7e,.048),0,.006);
 mesh(top,rounded(3.35,.20,2.68,.06),tissue(0xffab82,.045),0,.424);
 mesh(top,rounded(3.34,.085,2.67,.04),tissue(0xffb693,.032),0,.525);
 const fatMat=mat(0xffcb85,.57,0,{envMapIntensity:.32});
 const rubber=mat(0x1c273a,.72,.04);
 for(let side of [-1,1]){
  mesh(base,rounded(1.38,.025,.023,.01),silver,0,-.89,side*1.5);
  for(let n=-6;n<=6;n++)mesh(base,rounded(.017,.062,.026,.006),rubber,n*.085,-.904,side*1.502);
  for(let x of [-1.38,1.38])mesh(base,rounded(.46,.064,.45,.03),rubber,x,-1.048,side*.99)
 }
 // Wave at the join between the casting layers
 const join=tissue(0xfaab93,.018);
 for(let side of [1,-1]){
 let pts=Array.from({length:95},(_,k)=>[-1.613+k*3.226/94,.292+.02*Math.sin(k*.76)+.009*Math.cos(k*2.4),side*1.337]);
 tube(dermis,pts,.015,join,128)
 }
 const cells=new T.InstancedMesh(new T.SphereGeometry(1,8,5),fatMat,320);let count=0;
 for(let side of [-1,1])for(let row=0;row<3;row++)for(let k=0;k<24;k++){
 let t=(k+.42+.21*random())/24,y=-.62+row*.119+random()*.038,sz=.053+.026*random();
 for(let face=0;face<2;face++){
  const a=new T.Object3D();a.position.set(face?side*1.641:3.22*(t-.5),y,face?2.60*(t-.5):side*1.311);
  a.scale.set(face?.046:sz,sz,face?sz*.9:.05);a.updateMatrix();cells.setMatrixAt(count++,a.matrix)
 }}cells.count=count;fat.add(cells);
 for(let j=0;j<6;j++)for(let i=0;i<7;i++){
 let x=(i-3)*.45+(random()-.5)*.31,z=(j-2.5)*.41+(random()-.5)*.24;
 let dx=random()*.31+.035,h=.28+random()*.51;
 const strand=tube(top,[[x,.563,z],[x+dx*.21,.57+h*.36,z-.01],[x+dx*.65,.57+h*.8,z-.04],[x+dx*1.45,.56+h,z-.154]],.008+random()*.003,hairMat);
 oval(top,[x,.566,z],[.025,.004,.028],bulb);

 }
 for(let s of [-1,1])for(let i=0;i<4;i++){
 let x=-1.22+.82*i,z=s*1.34;
 const path=[[x,.33,z],[x-.075,.14,z],[x-.12,-.16,z],[x-.13,-.235,z]];
 tube(dermis,path,.077,sheath);tube(dermis,path.map(([a,b,c])=>[a,b,c+.042*s]),.043,bulb);
 oval(dermis,[x-.13,-.211,z+.015*s],[.088,.108,.09],sheath);oval(dermis,[x-.13,-.209,z+.063*s],[.054,.077,.051],bulb);
 tube(dermis,path.map(([a,b,c])=>[a,b,c+.085*s]),.017,hairMat);
 tube(top,[[x,.33,z+.022*s],[x+.03,.48,z],[x+.068,.572,z-.035*s],[x+.19,.91,z-.12*s],[x+.45,1.09,z-.26*s]],.012,hairMat)
 }
 const demo=group(model),core=group(demo),holder=group(demo);
 const ring=mesh(demo,new T.TorusGeometry(.174,.014,12,40),mat(0x165af1,.31,.25,{emissive:0x214fc1}),0,.58,0);
 ring.rotation.x=PI/2;
 const sectionColors=[0xffb68e,0xf19384,0xffcc81];
 // Sectioned silicone cartridge. A physical core and matching cavity share one radius.
 for(const [i,y,h] of [[0,.444,.246],[1,.002,.638],[2,-.506,.378]]){
  let m=tissue(sectionColors[i],.022),shape=new T.Shape();shape.moveTo(-1.66,0);shape.lineTo(-.145,0);
  shape.absarc(0,0,.145,PI,0,true);shape.lineTo(1.66,0);shape.lineTo(1.66,1.34);shape.lineTo(-1.66,1.34);shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth:h,steps:1,bevelEnabled:false,curveSegments:32});geo.rotateX(-PI/2);
  mesh(holder,geo,m,0,y-h/2,0);
  mesh(core,new T.CylinderGeometry(.144,.144,h,56),m,0,y,0)
 }
 for(let x of [-1.2,-.65,.7,1.27]){
  tube(holder,[[x,.56,0],[x-.075,.22,0],[x-.15,-.17,0]],.075,sheath);
  tube(holder,[[x+.25,1.08,-.03],[x,.56,.057],[x-.075,.22,.055],[x-.15,-.17,.061]],.02,hairMat);
  oval(holder,[x-.15,-.16,.046],[.078,.107,.062],bulb)
 }
 for(let i=0;i<16;i++){let x=random()*3.1-1.55,z=-.21-random()*.97;tube(holder,[[x,.56,z],[x+.13,.95,z-.02],[x+.31,1.12,z-.13]],.009,hairMat)}
 demo.visible=false;
 const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
 const lesson=$('[data-practice]',host);
 teach=on=>{practice=on;lesson.setAttribute('aria-pressed',on);lesson.textContent=on?'Вернуть модель':'Учебный разрез';
   ring.visible=demo.visible=on;focusGroups.forEach(o=>o.visible=!on);sim=0;settling=on;
   if(on){selectPart(-1);spin(false);split(false);yaw=-.18;pitch=.27;target=1;hint.textContent='1 из 3. Учебный образец в разрезе. Толщина слоёв условная.'}
   else{hint.textContent=notice}
   dirty=true
 };
 lesson.onclick=()=>teach(!practice);
 arrange=(s,t,dt)=>{
  top.position.y=.89*s;dermis.position.y=.19*s;fat.position.y=-.42*s;base.position.y=-.96*s;
  model.scale.setScalar(1-.21*s);model.position.y=.08*s;shadow.position.y=-1.67-.37*s;
  if(practice){
   sim+=dt;const k=smooth((sim-.72)/2.1);
   core.position.y=k*1.57;ring.visible=sim<1.6;ring.scale.setScalar(1+.13*Math.sin(sim*6));
   model.scale.setScalar(.89-.03*k);model.position.y=-.48*k;shadow.position.y=-1.35;
   if(sim>=.72&&sim<2.9&&hint.textContent[0]!=='2')hint.textContent='2 из 3. Вынутый фрагмент показывает границы материалов.';
   if(sim>=2.9&&settling){hint.textContent='3 из 3. Видны три слоя. Преподаватель сравнивает их границы и целостность образца.';settling=false}
  }
 };
 
 }else{
 // A rounded rectangular profile is swept along the U-shaped shell.
 const shell=group(model),liner=group(model),emit=group(model),pads=group(model),button=group(shell);
 const a0=-.50,a1=PI+.50;
 function band(parent,rad,thick,depth,fillet,m,start=a0,end=a1){
 let path=[],verts=[],ind=[],uv=[],N=Math.max(2,Math.ceil(21*(end-start)));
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
 const foam=mat(0x1e293e,.76,.11,{bumpMap:micro,bumpScale:.06});
 band(shell,2.103,.029,.044,.011,silver,a0+.04,a1-.04).position.z=.513;
 band(shell,2.103,.029,.044,.011,silver,a0+.04,a1-.04).position.z=-.513;
 for(let a of [a0+.035,a1-.055,.46,PI-.48])band(shell,1.992,.28,1.185,.12,dark,a,a+.009);
 for(let i=0;i<9;i++){let a=.54+.042*i;let dot=oval(shell,[2.13*Math.cos(a),2.13*Math.sin(a),-.24],[.012,.01,.10],dark);dot.rotation.z=a}
 focusGroups=[shell,liner,emit];anchors=[[shell,1.93,.17,.50],[liner,1.32,1.15,.48],[emit,0,1.72,.25]];
 for(let a of [a0,a1-.61])band(pads,1.707,.213,1.03,.1,foam,a,a+.61);
 const shine=tex(128,128,(c,w,h)=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.13,'#ff7575');g.addColorStop(.42,'#ff1f385a');g.addColorStop(1,'#ff051000');c.fillStyle=g;c.fillRect(0,0,w,h)});
 const glass=mat(0xdc1031,.25,.35,{emissive:0xff0026,emissiveIntensity:2});
 let glow=new T.SpriteMaterial({map:shine,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
 const cylinder=(pa,r,h,m,y)=>mesh(pa,new T.CylinderGeometry(r,r,h,r>.15?36:24),m,0,y,0);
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
 const energy={value:1},headMat=new T.MeshPhysicalMaterial({color:0x87b7ec,roughness:.41,metalness:.19,clearcoat:.49,clearcoatRoughness:.31,envMapIntensity:.82});
 headMat.onBeforeCompile=shader=>{
  shader.uniforms.uPower=energy;
  shader.vertexShader='varying vec3 skinPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nskinPos=position;');
  shader.fragmentShader='varying vec3 skinPos; uniform float uPower;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  float rim=pow(1.0-clamp(dot(normalize(normal), normalize(vViewPosition)),0.0,1.0),2.2);
  float band=exp(-pow(abs(skinPos.z)*1.42,2.0))*smoothstep(-0.18,0.8,skinPos.y);
  float dots=0.5+0.5*cos(14.0*atan(skinPos.x,skinPos.y));
  outgoingLight+=vec3(0.19,0.47,0.95)*rim;
  outgoingLight=mix(outgoingLight, vec3(1.16,0.016,0.044),uPower*band*.89);
  outgoingLight+=vec3(.84,.026,.01)*band*dots*uPower;
  #include <opaque_fragment>`)
 };
 const bust=mesh(model,bustGeometry(T),headMat);
 const wearBtn=$('[data-wear]',host);
 teach=on=>{wearing=on;wearBtn.setAttribute('aria-pressed',on);if(on){split(false);selectPart(-1);yaw=initYaw;pitch=initPitch;target=1;hint.textContent=notice}
 else {hint.textContent='Осмотрите внутреннюю сторону и расположение излучателей.'}
 dirty=true};
 wearBtn.onclick=()=>teach(!wearing);
 arrange=(s,t,dt)=>{
  wear+=(Number(wearing)-wear)*(1-Math.exp(-dt*6));settling=Math.abs(wear-Number(wearing))>.002;
  bust.visible=wear>.05;headMat.transparent=true;headMat.opacity=wear;energy.value=lightOn?(.89+.11*Math.cos(t*2.3)):0;
  model.position.y=-.54+1.065*wear;shadow.position.y=-1.59-.54*wear;

  shell.scale.set(1+s*.22,1+s*.22,1);liner.scale.set(1-s*.05,1-s*.05,1);pads.scale.set(1-s*.16,1-s*.16,1);
  emit.scale.set(1-s*.31,1-s*.31,1);model.scale.setScalar(1-s*.105-.335*wear);
  glow.opacity=lightOn?.94+Math.sin(t*1.75)*.06:0;glass.emissiveIntensity=lightOn?2:0;glass.color.setHex(lightOn?0xe21238:0x342f3a);
  indicator.emissiveIntensity=lightOn?1.45:0;
 };
 $('[data-light]',host).onclick=e=>{lightOn=!lightOn;e.currentTarget.setAttribute('aria-pressed',lightOn);dirty=true};
 }
 // Batch fixed geometry with shared material inside each independent moving part.
 function batch(parent){
  const buckets=new Map();
  for(const child of parent.children){
   if(child.isGroup)batch(child);
   if(!child.isMesh||child.isInstancedMesh||!child.geometry.index)continue;
   if(!buckets.has(child.material))buckets.set(child.material,[]);
   buckets.get(child.material).push(child)
  }
  buckets.forEach((list,material)=>{
   if(list.length<3)return;
   const vertices=list.reduce((n,m)=>n+m.geometry.attributes.position.count,0);
   const faces=list.reduce((n,m)=>n+m.geometry.index.count,0);
   const pos=new Float32Array(vertices*3),normal=new Float32Array(vertices*3),uv=new Float32Array(vertices*2);
   const indices=vertices>65535?new Uint32Array(faces):new Uint16Array(faces);
   let offset=0,first=0;
   for(const part of list){
    part.updateMatrix();const geo=part.geometry;geo.applyMatrix4(part.matrix);
    const a=geo.attributes;pos.set(a.position.array,offset*3);normal.set(a.normal.array,offset*3);if(a.uv)uv.set(a.uv.array,offset*2);
    for(let k of geo.index.array)indices[first++]=k+offset;
    offset+=a.position.count;parent.remove(part);geo.dispose()
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.BufferAttribute(pos,3));
   geo.setAttribute('normal',new T.BufferAttribute(normal,3));
   geo.setAttribute('uv',new T.BufferAttribute(uv,2));
   geo.setIndex(new T.BufferAttribute(indices,1));mesh(parent,geo,material)
  })
 }
 batch(model);
 const autoBtn=$('[data-auto]',host),explodeBtn=$('[data-explode]',host);
 function spin(val){auto=val;autoBtn.innerHTML=icon(val?'pause':'play');autoBtn.title=val?'Остановить вращение':'Вращать модель';autoBtn.setAttribute('aria-label',autoBtn.title);autoBtn.setAttribute('aria-pressed',val)}
 const partButtons=$$('[data-part]',host);
 function selectPart(n){
  selected=n;marker.hidden=n<0;
  partButtons.forEach((b,i)=>{b.setAttribute('aria-pressed',i===n);
   focusGroups[i].traverse(c=>{if(!c.material?.emissive)return;
   if(!c.material.userData.baseGlow)c.material.userData.baseGlow=c.material.emissive.clone();
   c.material.emissive.copy(c.material.userData.baseGlow);if(i===n)c.material.emissive.add(new T.Color(0x003365))})});
  if(n>=0){marker.textContent=labels[n];marker.title='Скрыть подпись';hint.textContent=explain[n]}
  else hint.textContent=notice;
  dirty=true
 }
 marker.onclick=()=>selectPart(-1);
 partButtons.forEach((b,i)=>b.onclick=()=>{if(practice)teach(false);if(selected===i)selectPart(-1);else{if(!exploded)split(true);selectPart(i);spin(false);pitch=skin?.27:-.15;yaw=skin?-.36:-.51;target=1}});
 function split(val){
  if(val&&practice)teach(false);if(val&&wearing)teach(false);
  if(!val)selectPart(-1);
  exploded=val;explodeBtn.innerHTML=icon('layers')+(val?'Собрать':skin?'Слои':'Разобрать');explodeBtn.setAttribute('aria-pressed',val);dirty=true
 }
 const initYaw=skin?-.57:-.88,initPitch=skin?.36:.026;

 let yaw=initYaw,pitch=initPitch,zoom=1,target=1,dirty=true,prev=0,going=1;
 spin(auto);autoBtn.onclick=()=>spin(!auto);explodeBtn.onclick=()=>split(!exploded);
 $('[data-home]',host).onclick=()=>{yaw=initYaw;pitch=initPitch;target=1;spin(false);split(false);teach(!skin);if(!skin&&!lightOn)$('[data-light]',host).click()};
 function size(){
 let w=area.clientWidth,h=area.clientHeight;if(w<1||h<1)return;
 const small=matchMedia('(pointer:coarse)').matches||window.innerWidth<800;
 renderer.setPixelRatio(Math.min(small?1.6:1.85,window.devicePixelRatio||1,Math.sqrt((small?550000:1250000)/w/h)));renderer.setSize(w,h,false);cv.style.width='100%';cv.style.height='100%';
 cam.aspect=w/h;cam.position.z=Math.max((skin?4.86:4.51)/(2*Math.tan(cam.fov*PI/360)),(skin?5.75:5.48)/(cam.aspect*2*Math.tan(cam.fov*PI/360)));cam.updateProjectionMatrix();dirty=true
 }
 let ro=new ResizeObserver(size);ro.observe(area);size();
 const pointers=new Map(),clamp=(a,min,max)=>Math.max(min,Math.min(max,a));
 function dist(){const [a,b]=Array.from(pointers.values());return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
 let tap;
 cv.onpointerdown=e=>{spin(false);tap=pointers.size?null:[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})};
 cv.onpointermove=e=>{let p=pointers.get(e.pointerId);if(!p)return;
 let d=pointers.size>1?dist():0,dx=e.clientX-p.x,dy=e.clientY-p.y;
 if(tap&&Math.hypot(e.clientX-tap[0],e.clientY-tap[1])>5)tap=null;
 p.x=e.clientX;p.y=e.clientY;
 if(d)target=clamp(target*dist()/d,.62,1.86);else{yaw+=dx*.011;pitch=clamp(pitch+dy*.011,-1.43,1.43)}dirty=true};
 cv.onpointerup=e=>{
 if(!tap||practice||pointers.size>1||e.button!==0)return;
 tap=null;
 const r=cv.getBoundingClientRect(),ray=new T.Raycaster();
 ray.setFromCamera({x:(e.clientX-r.left)*2/r.width-1,y:1-(e.clientY-r.top)*2/r.height},cam);
 const hits=ray.intersectObjects(focusGroups,true);
 let obj=hits.find(h=>h.object.isMesh&&h.object.visible&&h.object.material.opacity>.25)?.object;
 while(obj&&!focusGroups.includes(obj))obj=obj.parent;
 if(obj)partButtons[focusGroups.indexOf(obj)].click()
 };
 cv.onlostpointercapture=e=>pointers.delete(e.pointerId);
 cv.onwheel=e=>{e.preventDefault();target=clamp(target*Math.exp(-e.deltaY*.0012),.62,1.86);dirty=true};
 let onscreen=true;
 const watch=new IntersectionObserver(es=>{onscreen=es[0].isIntersecting;if(onscreen)dirty=true});
 watch.observe(area);
 function draw(t){raf=requestAnimationFrame(draw);
 if(!onscreen||document.hidden||(!dirty&&t-prev<30))return;
 let dt=Math.min(.18,(t-prev)/1000);prev=t;
 if(!dirty&&!auto&&!settling&&Math.abs(spread-Number(exploded))<.001&&Math.abs(target-zoom)<.001)return;
 dirty=false;
  if(auto){runTime+=dt;yaw+=dt*(wearing?.104:.16)*going;if(yaw>1.15)going=-1;if(yaw< -1.15)going=1}
 spread+=(Number(exploded)-spread)*(1-Math.exp(-dt*5));zoom+=(target-zoom)*(1-Math.exp(-dt*9));
 root.rotation.order='XYZ';root.rotation.set(pitch,yaw,0);root.scale.setScalar(zoom);shadow.scale.setScalar(zoom);arrange(spread,runTime,dt);renderer.render(scene,cam);
  if(selected>=0){let [part,x,y,z]=anchors[selected],v=part.localToWorld(new V(x,y,z)).project(cam);
   marker.style.left=clamp((v.x+1)*.5*area.clientWidth,65,area.clientWidth-65)+'px';marker.style.top=clamp((1-v.y)*.5*area.clientHeight-22,24,area.clientHeight-20)+'px'
  }
 }
 raf=requestAnimationFrame(draw);
 return ()=>{cancelAnimationFrame(raf);ro.disconnect();watch.disconnect();scene.traverse(obj=>{obj.geometry?.dispose();obj.material?.dispose()});textures.forEach(t=>t.dispose());parkDisplay(renderer)}
}
