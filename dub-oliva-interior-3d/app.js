import * as T from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { OrbitControls } from './vendor/controls/OrbitControls.js';
import { Reflector } from './vendor/objects/Reflector.js';
import { SoftwareRenderer } from './cpu.js';
import { showPanorama, hidePanorama } from './panorama.js';

const $ = selector => document.querySelector(selector);
const rooms = [
  { id: 'all', name: 'Вся квартира', sub: 'Аксонометрия' },
  { id: 'living', name: 'Гостиная', sub: 'Вид на столовую', eye: [654, 669, 1.53], target: [611, 312, 1.27] },
  { id: 'kitchen', name: 'Кухня', sub: 'Вид от окна', eye: [626, 353, 1.55], target: [619, 740, 1.15] },
  { id: 'bedroom', name: 'Спальня', sub: 'Рабочее место у окна', eye: [1012, 593, 1.54], target: [1320, 359, 1.10] },
  { id: 'bath', name: 'Ванная', sub: 'Вид от входа', eye: [1065, 827, 1.50], target: [1385, 838, 1.20] }
];
const canvas = $('#viewport > canvas'), viewport = $('#viewport'), still = $('#still'), status = $('#status');
const shell = [], ceilings = [], daylight = [], roomLights = [], blockers = [];
const cut = new T.Plane(new T.Vector3(0, -1, 0), .88);
const point = a => new T.Vector3((a[0] - 900) / 110, a[2], (a[1] - 650) / 110);
let current = 1, mode = 'render', previousMode, previousRoom;
let renderer, camera, scene, orbit, sun, hemisphere, studioEnv, ready = false, loading = false, failed = false, dirty = false;
let vanityReflection;
let yaw = 0, pitch = 0, pointer = null;
const fallback = '3D недоступно в этом браузере. Выберите панораму или скачайте модель.';

for (const [i, room] of rooms.entries()) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'room';
  button.dataset.room = room.id;
  const img = new Image();
  img.src = 'media/' + ('photo-' + room.id) + '.webp';
  img.alt = '';
  const label = document.createElement('span');
  const title = document.createElement('b'), note = document.createElement('small');
  title.textContent = room.name;
  note.textContent = room.sub;
  label.append(title, note);
  button.append(img, label);
  button.onclick = () => {
    current = i;
    if ((i === 0 && mode !== 'render') || mode === 'plan') mode = 'model';
    update(true);
  };
  $('#views').append(button);
}
document.querySelectorAll('[data-mode]').forEach(button => {
  button.onclick = () => {
    mode = button.dataset.mode;
    if (current === 0 && ['sketch','panorama'].includes(mode)) current = 1;
    update(true);
  };
});
const hints = {
  plan: 'План расстановки мебели, лист 7.',
  sketch: 'Эскиз отделки и мебели с выбранного ракурса.',
  render: 'Фотореалистичная визуализация выбранного ракурса.',
  panorama: 'Потяните изображение, чтобы осмотреться на 360°.'
};
function update(reset = false) {
  const room = rooms[current], modelView = mode === 'model';
  $('#title').textContent = mode === 'plan' ? 'План расстановки мебели' : room.name;
  document.querySelectorAll('.room').forEach((b, i) => b.setAttribute('aria-pressed', String(i === current)));
  document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  canvas.hidden = !modelView;
  still.hidden = modelView || mode === 'panorama';
  if (mode === 'panorama') {
    if (mode !== previousMode || current !== previousRoom) showPanorama(room.id);
  } else if (previousMode === 'panorama') hidePanorama();
  const panel = $('#pano');
  if (panel) panel.hidden = mode !== 'panorama';
  if (!still.hidden) {
    const asset = mode === 'plan' ? 'plan' : (mode === 'render' ? 'photo-' : '') + room.id;
    still.src = 'media/' + asset + '.webp';
    still.alt = mode === 'plan' ? 'План квартиры' : (mode === 'render' ? 'Визуализация — ' : 'Эскиз — ') + room.name;
  }
  viewport.dataset.mode = mode;
  document.documentElement.dataset.room = room.id;
  document.documentElement.dataset.mode = mode;
  $('#tools').hidden = !modelView || !ready;
  status.hidden = !modelView || ready;
  if (!ready) status.textContent = failed ? fallback : 'Загружается 3D-модель…';
  $('#hint').textContent = hints[mode] || (current ? 'Потяните, чтобы осмотреться. Стрелки или WASD — движение, колёсико — масштаб.' : 'Вращайте модель пальцем или мышью. Масштаб — двумя пальцами или колёсиком.');
  previousMode = mode;
  previousRoom = current;
  if (modelView && !loading && !failed) openModel();
  if (ready) {
    orbit.enabled = modelView && current === 0;
    if (modelView && reset) resetView();
    walks.forEach(b=>b.hidden=!current);
    dirty = true;
  }
  window.dispatchEvent(new CustomEvent('apartment:view', { detail: { id: room.id, mode, name: room.name } }));
}

// Procedural high-dynamic-range window, sky and floor for coherent metal/glass reflections.
function environment() {
  const w = 192, h = 96, data = new Float32Array(w*h*4);
  for (let y = 0; y<h; y++) for (let x = 0; x<w; x++) {
    const theta = (y+.5)/h*Math.PI, phi = ((x+.5)/w-.5)*Math.PI*2;
    const up = -Math.cos(theta), east = Math.sin(theta)*Math.cos(phi), north = Math.sin(theta)*Math.sin(phi);
    const sky = Math.max(up,0), lower = Math.max(-up,0);
    const glass = north < -.59 && Math.abs(east)<.59 && up>-.12 && up<.68 ? 1.7 : 0;
    const i = 4*(y*w+x);
    data.set([.24+.33*sky+.19*lower+glass,.22+.40*sky+.13*lower+glass*.96,.18+.56*sky+.07*lower+glass*.89,1],i);
  }
  const source = new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType);
  source.mapping = T.EquirectangularReflectionMapping;
  source.needsUpdate = true;
  const generator = new T.PMREMGenerator(renderer);
  studioEnv = generator.fromEquirectangular(source);
  generator.dispose();
  source.dispose();
  return studioEnv.texture;
}
function addLights() {
  hemisphere = new T.HemisphereLight(0xf1f4ff, 0xb99a79, .85);
  scene.add(hemisphere);
  sun = new T.DirectionalLight(0xffedcd, 3.4);
  sun.position.set(-5,7,-8);
  sun.castShadow = true;
  const mapSize = Math.min(2048, renderer.capabilities?.maxTextureSize || 2048);
  sun.shadow.mapSize.set(mapSize,mapSize);
  Object.assign(sun.shadow.camera,{left:-7.8,right:7.8,top:7.8,bottom:-7.8,near:.2,far:32});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -.00025;
  sun.shadow.normalBias = .013;
  sun.shadow.radius = 3;
  scene.add(sun,sun.target);
  for (const [position,color,intensity,reach] of [
    [[620,216,1.9],0xe4efff,23,7], [[1254,217,1.94],0xecf5ff,20,7],
    [[618,283,1.68],0xffd39e,5,3.8], [[669,695,1.54],0xffe1b2,5,3.4],
    [[1193,815,2.48],0xffe2bc,24,7], [[1371,856,2.51],0xffe6c8,13,5],
    [[1376,412,1.47],0xffd5a1,3.2,2.7]
  ]) {
    const light = new T.PointLight(color,intensity,reach,2);
    light.position.copy(point(position));
    scene.add(light); roomLights.push(light);
  }
}
function resetView() {
  const inside = current > 0;
  if (vanityReflection) vanityReflection.visible = rooms[current].id === 'bath';
  ceilings.forEach(o => o.visible = inside);
  daylight.forEach(o => o.visible = inside);
  shell.forEach(o => o.material.clippingPlanes = inside ? [] : [cut]);
  roomLights.forEach(o => o.visible = inside);
  sun.position.set(...(inside ? [-5,4.8,-9.5] : [-5,9,-7]));
  sun.intensity = inside ? 3.8 : 3.0;
  hemisphere.intensity = inside ? .93 : .8;
  if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true;
  camera.fov = inside ? (camera.aspect < 1 ? 78 : 64) : 38;
  camera.updateProjectionMatrix();
  if (inside) {
    const r = rooms[current];
    camera.position.copy(point(r.eye));
    const dir = point(r.target).sub(camera.position).normalize();
    yaw = Math.atan2(-dir.x,-dir.z);
    pitch = Math.asin(dir.y);
    aim();
  } else {
    orbit.target.set(.12,.35,-.51);
    const aspectFactor = Math.max(1,1.27/camera.aspect);
    camera.position.set(8.0*aspectFactor,12.1*aspectFactor,9.0*aspectFactor);
    orbit.update();
  }
  dirty = true;
}
function aim() { camera.rotation.set(pitch,yaw,0,'YXZ'); dirty = true }
function zoom(multiplier) {
  if (!ready) return;
  if (current) {
    camera.fov = T.MathUtils.clamp(camera.fov*multiplier,32,94);
    camera.updateProjectionMatrix();
  } else {
    const d = camera.position.clone().sub(orbit.target);
    const distance = T.MathUtils.clamp(d.length()*multiplier,orbit.minDistance,orbit.maxDistance);
    camera.position.copy(orbit.target).add(d.setLength(distance));
    orbit.update();
  }
  dirty = true;
}
// Building footprint in coordinates of the source furniture plan. Open doors share
// walkable floor with the corridor; solid objects come from the exported meshes.
const floors = [
 [429,720,174,760],[720,970,295,760],[807,975,715,1030],
 [966,982,537,627],[975,1095,296,713],[1095,1423,187,713],[973,1423,722,840],
 [1047,1423,839,955],[1047,1217,955,1028],[496,809,765,1030],
 [847,922,252,298],[780,1067,157,256]
];
function withinBuilding(x,z) {
  const u=x*110+900,v=z*110+650;
  return floors.some(([x1,x2,y1,y2])=>u>=x1&&u<=x2&&v>=y1&&v<=y2);
}
function walkable(x,z) {
  const radius=.135;
  if (![[radius,0],[-radius,0],[0,radius],[0,-radius]].every(([dx,dz])=>withinBuilding(x+dx,z+dz))) return false;
  return !blockers.some(b=>{
    const dx=x-T.MathUtils.clamp(x,b.min.x,b.max.x), dz=z-T.MathUtils.clamp(z,b.min.z,b.max.z);
    return dx*dx + dz*dz < radius*radius;
  });
}
function walk(forward,side) {
  if (!ready || mode!=='model' || !current) return;
  const deltaX=(-Math.sin(yaw)*forward+Math.cos(yaw)*side)/6;
  const deltaZ=(-Math.cos(yaw)*forward-Math.sin(yaw)*side)/6;
  for(let i=0;i<6;i++){
    const p=camera.position;
    if(walkable(p.x+deltaX,p.z)) p.x+=deltaX;
    if(walkable(p.x,p.z+deltaZ)) p.z+=deltaZ;
  }
  dirty = true;
}
const walks=[];
for(const [label,symbol,direction] of [['Шаг вперёд','↑',1],['Шаг назад','↓',-1]]) {
  const button=document.createElement('button');
  button.type='button'; button.title=label;button.setAttribute('aria-label',label);
  button.textContent=symbol;button.onclick=()=>walk(.28*direction,0);
  $('#tools').insertBefore(button,$('#minus'));walks.push(button);
}
const directions={KeyW:[1,0],ArrowUp:[1,0],KeyS:[-1,0],ArrowDown:[-1,0],KeyA:[0,-1],ArrowLeft:[0,-1],KeyD:[0,1],ArrowRight:[0,1]};
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey||!current||mode!=='model'||!ready||!directions[e.code])return;
  if(e.target.closest('input,textarea,select,[contenteditable=true]'))return;
  e.preventDefault();const [f,s]=directions[e.code];walk(f*.12,s*.12);
});
$('#minus').onclick = () => zoom(1.17);
$('#plus').onclick = () => zoom(.85);
$('#reset').onclick = () => { if (ready) resetView() };
canvas.addEventListener('pointerdown',e => {
  if (current && ready) { pointer = {id:e.pointerId,x:e.clientX,y:e.clientY}; canvas.setPointerCapture(e.pointerId) }
});
canvas.addEventListener('pointermove',e => {
  if (!current || pointer?.id !== e.pointerId) return;
  yaw += (e.clientX-pointer.x)*.0045;
  pitch = T.MathUtils.clamp(pitch+(e.clientY-pointer.y)*.004,-1.32,1.32);
  pointer.x=e.clientX; pointer.y=e.clientY; aim();
});
for (const event of ['pointerup','pointercancel']) canvas.addEventListener(event,()=>pointer=null);
canvas.addEventListener('wheel',e => {
  if (current) { e.preventDefault(); zoom(Math.exp(Math.sign(e.deltaY)*.075)) }
},{passive:false});
function resize() {
  const w = viewport.clientWidth, h = viewport.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w,h,false);
  camera.aspect = w/h;
  camera.updateProjectionMatrix();
  dirty = true;
}
function failure(error) { console.warn('Apartment viewer',error); failed=true; update() }
function openModel() {
  loading = true;
  try {
    try { renderer = new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'}) }
    catch { renderer = new SoftwareRenderer(canvas) }
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.85));
    renderer.localClippingEnabled = true;
    scene = new T.Scene();
    scene.background = new T.Color(0xe6e3d8);
    if (renderer.isWebGLRenderer) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFShadowMap;
      renderer.shadowMap.autoUpdate = false;
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      renderer.outputColorSpace = T.SRGBColorSpace;
      scene.environment = environment();
      scene.environmentIntensity = .72;
    }
    camera = new T.PerspectiveCamera(38,1,.035,100);
    orbit = new OrbitControls(camera,canvas);
    orbit.minDistance = 3; orbit.maxDistance = 38; orbit.maxPolarAngle = Math.PI*.47;
    orbit.addEventListener('change',()=>dirty=true);
    addLights();
    const ground = new T.Mesh(new T.PlaneGeometry(180,180),new T.MeshStandardMaterial({color:0xd8d3c4,roughness:1}));
    ground.rotation.x = -Math.PI/2; ground.position.y = -.09; ground.receiveShadow = true;
    scene.add(ground);
    resize();
    new ResizeObserver(resize).observe(viewport);
    new GLTFLoader().load('./apartment.glb',g => {
      scene.add(g.scene);
      g.scene.updateMatrixWorld(true);
      g.scene.traverse(o => {
        if (!o.isMesh) return;
        const name = o.name.replace(/_/g,' ').toLowerCase();
        if (renderer.isWebGLRenderer && name === 'mirror') {
          const bounds = new T.Box3().setFromObject(o), extent = bounds.getSize(new T.Vector3());
          const plane = new T.PlaneGeometry(Math.max(.01,extent.x-.035), Math.max(.01,extent.y-.035));
          vanityReflection = new Reflector(plane, {textureWidth:640,textureHeight:640,clipBias:.003,color:0xbdbcb9,multisample:0});
          bounds.getCenter(vanityReflection.position);
          vanityReflection.position.z = bounds.max.z + .001;
          scene.add(vanityReflection);
        }
        const bounds=new T.Box3().setFromObject(o);
        if (bounds.min.y<1.62 && bounds.max.y>.20 && !/curtain|folded towel|sky|courtyard/.test(name)) blockers.push(bounds);
        const pane = /sky glass|balcony glazing|glass screen|glass left|sky panorama|window view/.test(name);
        const textile = /curtain/.test(name);
        o.castShadow = !pane && !textile && !o.material.transparent;
        o.receiveShadow = !pane;
        if (/dressing shelf|timber clothes rail|cupboard shelf|clothes rail|ceiling$|ceiling stem|light cord|lamp arm|opal glass globe|track|enamel shade|recessed light|small opal pendant|^spot|^drop|warm ceiling/.test(name)) ceilings.push(o);
        else if (pane || textile) daylight.push(o);
        else if (/mirror|microwave|upper door|upper cabinet|tall fridge|integrated refrigerator|laundry tower|oven trim|wall|partition|entry side|entry door|lintel|window frame|balcony return|north recess|balcony door frame|closet$|dressing partition|wardrobe|tall cabinet|kitchen backing|return by desk|loggia outer|loggia end|vanity wall|bath back wall/.test(name)) {
          o.material = o.material.clone();
          o.material.clipShadows = true;
          shell.push(o);
        }
        if (o.material.map && renderer.capabilities) o.material.map.anisotropy = Math.min(4,renderer.capabilities.getMaxAnisotropy());
      });
      ready=true;
      update(true);
    },undefined,failure);
    renderer.setAnimationLoop(()=>{
      if (dirty && ready && mode==='model') { renderer.render(scene,camera); dirty=false }
    });
  } catch(error) { failure(error) }
}
update();

// Immersive tour. Keep the ordinary viewer and its camera intact during XR.
const launch = document.createElement('button');
launch.id = 'enter-vr';
launch.innerHTML = '<svg width="22" height="18" viewBox="0 0 24 18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 3h14q3 0 3 3v7q0 2-2 2h-4l-3-3h-2l-3 3H4q-2 0-2-2V6q0-3 3-3Z"/><circle cx="7" cy="8.5" r="1.6"/><circle cx="17" cy="8.5" r="1.6"/></svg>VR-тур';
const sheet = document.createElement('dialog');
sheet.id = 'vr-sheet';
sheet.setAttribute('aria-labelledby','vr-title');
sheet.innerHTML = `<style>
#enter-vr{position:absolute;left:12px;top:12px;display:flex;align-items:center;gap:8px;border:1px solid #ffffff70;border-radius:24px;padding:0 15px;height:40px;background:#35442ef5;color:white;font-size:14px;font-weight:600;box-shadow:0 2px 10px #0002;z-index:3}
#enter-vr:hover,#vr-sheet .primary:hover{background:#56664a}
#vr-sheet{background:#f7f4eb;color:#283223;width:min(420px,94vw);padding:24px;border:none;border-radius:20px;box-shadow:0 16px 80px #16191044}
#vr-sheet::backdrop{background:#14181099;backdrop-filter:blur(5px)}
#vr-sheet h2{font:normal 32px Georgia;margin:0 0 14px}
#vr-sheet img{width:100%;height:clamp(78px,22vh,190px);object-fit:cover;border-radius:10px}
#vr-sheet p{font-size:15px;line-height:1.5}
#vr-sheet button{display:block;border:1px solid #b7bdaf;border-radius:26px;width:100%;padding:12px;margin-top:9px;background:transparent}
#vr-sheet .primary{background:#394931;color:white}
#vr-sheet .close{float:right;margin:0;width:36px;height:36px;font-size:22px;line-height:1;padding:0}
@media(max-width:650px){#enter-vr{top:7px;left:7px;height:34px;font-size:12px;padding:0 11px}}
</style><button class="close" aria-label="Закрыть">×</button><h2 id="vr-title">Дуб и олива</h2><img alt=""><p role="status"></p><button class="primary">Войти в VR</button><button class="flat">Смотреть 360° на экране</button>`;
viewport.append(launch,sheet);
const enter = sheet.querySelector('.primary'), note = sheet.querySelector('p');
sheet.querySelector('.close').onclick = () => sheet.close();
sheet.querySelector('.flat').onclick = () => {
  sheet.close();
  $('button[data-mode="panorama"]').click();
};
launch.onclick = async () => {
  const room = rooms[current || 1];
  sheet.querySelector('img').src = 'media/photo-'+room.id+'.webp';
  sheet.querySelector('h2').textContent = room.name+' · VR';
  note.textContent = 'Проверяем подключение шлема…';
  enter.hidden = true;
  sheet.showModal();
  let supported = false;
  try { supported = await navigator.xr?.isSessionSupported('immersive-vr') } catch {}
  enter.hidden = !supported;
  enter.disabled = false;
  enter.textContent = mode === 'model' ? 'Войти в VR · 3D' : 'Войти в VR · 360°';
  note.textContent = supported ?
    'Посмотрите чуть вниз. Наведите указатель на комнату или режим и нажмите курок. Без контроллеров задержите взгляд. Поворот — стиком.' :
    'Откройте эту страницу в браузере VR-шлема с поддержкой WebXR и нажмите «VR-тур». Здесь можно осмотреть комнаты на экране.';
};
enter.onclick = async () => {
  enter.disabled = true;
  let session;
  try {
    session = await navigator.xr.requestSession('immersive-vr');
    await startTour(session,current || 1, mode === 'model');
    sheet.close();
  } catch (err) {
    console.warn('VR',err);
    if (session) await session.end().catch(()=>{});
    note.textContent = 'Не удалось войти в VR. Проверьте разрешение на погружение и подключение шлема.';
    enter.disabled = false;
  }
};

async function startTour(session, initial, spatial) {
  const gl = new T.WebGLRenderer({antialias:true});
  const world = new T.Scene(), view = new T.PerspectiveCamera(70,1,.025,100);
  world.background = new T.Color(0x292d24);
  gl.xr.enabled = true;
  gl.xr.setReferenceSpaceType('local');
  const sphere = new T.Mesh(new T.SphereGeometry(55,64,40).scale(-1,1,1),new T.MeshBasicMaterial());
  const house = new T.Group();
  sphere.visible = house.visible = false;
  world.add(sphere,house);
  const sun = new T.DirectionalLight(0xfff1db,2.1);
  sun.position.set(-5,7,-8);
  house.add(new T.HemisphereLight(0xfff8ef,0xe7c6a2,2),sun);
  let ended = false, index = initial, model = spatial, busy = false, message = '';
  let head, heading = 0, hover = -1, since = 0, locked = false, latched = false;
  let apartment, map, start = 0, change;
  const release = obj => {
    obj.traverse(o=>{
      o.geometry?.dispose();
      if(o.material) for(const m of [].concat(o.material)){
        for(const v of Object.values(m)) if(v?.isTexture)v.dispose();
        m.dispose();
      }
    });
  };
  session.addEventListener('end',()=>{
    ended = true;
    gl.setAnimationLoop(null);
    release(world);
    queueMicrotask(()=>{gl.dispose();gl.forceContextLoss()});
  },{once:true});
  await gl.xr.setSession(session);
  if(ended)return;

  const surface = document.createElement('canvas');
  surface.width=1440; surface.height=360;
  const ctx=surface.getContext('2d'), texture=new T.CanvasTexture(surface);
  texture.colorSpace=T.SRGBColorSpace;
  const overlay = options=>new T.MeshBasicMaterial({transparent:true,depthWrite:false,depthTest:false,...options});
  const menu=new T.Mesh(new T.PlaneGeometry(1.6,.4),overlay({map:texture}));
  const dot=new T.Mesh(new T.SphereGeometry(.009,12,8),overlay({color:0xffad69}));
  const veil=new T.Mesh(new T.SphereGeometry(1,16,12),overlay({side:T.BackSide,color:0x171a14,opacity:0}));
  menu.renderOrder=10;dot.renderOrder=11;veil.renderOrder=9;
  world.add(menu,dot,veil);
  const labels=[...rooms.slice(1).map(r=>r.name),'Панорама 360°','3D-модель','Выход'];
  const boxes=labels.map((_,i)=>{
    const n=i<4?4:3, w=1392/n;
    return [30+(i<4?i:i-4)*w,i<4?88:219,w-12,115];
  });
  function draw(){
    ctx.clearRect(0,0,1440,360);
    function tile(x,y,w,h,r,color){
      ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
    }
    tile(0,0,1440,360,44,'rgba(34,42,30,.94)');
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#eee8d9';ctx.font='32px Arial';
    ctx.fillText(message || 'ДУБ И ОЛИВА    /    '+rooms[index].name+'    ·    '+(model?'3D':'360°'),720,47);
    boxes.forEach(([x,y,w,h],i)=>{
      const active=i===index-1 || i===(model?5:4);
      tile(x,y,w,h,24,i===hover?'#f2b68b':active?'#ede9dc':'#46533d');
      ctx.fillStyle=i===hover||active?'#282f22':'#fffaf1';ctx.font='bold 39px Arial';
      ctx.fillText(labels[i],x+w/2,y+h/2);
    });
    texture.needsUpdate=true;
  }
  draw();
  async function selectRoom(id, useModel){
    if(busy||ended)return;
    busy=true;message='Загрузка · '+rooms[id].name;draw();
    try{
      let next;
      if(useModel && !apartment){
        const {scene:root}=await new GLTFLoader().loadAsync('./apartment.glb');
        if(ended){release(root);return}
        apartment=root;
        house.add(root);
      }else if(!useModel){
        next=await new T.TextureLoader().loadAsync('media/pano-'+rooms[id].id+'.jpg');
        if(ended){next.dispose();return}
        next.colorSpace=T.SRGBColorSpace;
        gl.initTexture(next);
      }
      change=()=>{
        index=id; model=useModel;
        if(next){
          map?.dispose();map=next;
          sphere.material.map=map;sphere.material.needsUpdate=true;
        }
        sphere.visible=!model;house.visible=model;
        const eye=point(rooms[index].eye), dir=point(rooms[index].target).sub(eye);
        house.rotation.y=heading-Math.atan2(-dir.x,-dir.z);
        house.position.copy(head).sub(eye.applyQuaternion(house.quaternion));
        sphere.rotation.y=heading-Math.PI/2;
        message='';draw();
      };
      start=0;
    }catch(err){
      console.warn('VR asset',err);
      busy=false;message='Ошибка загрузки · выберите комнату или другой режим';draw();
    }
  }
  selectRoom(index,model);
  const ray=new T.Raycaster(),direction=new T.Vector3(),origin=new T.Vector3(),rotation=new T.Quaternion();
  let pressed;
  session.addEventListener('select',e=>{pressed=e.inputSource});
  function activate(i){
    if(i===6){session.end();return}
    if(i<0||busy)return;
    selectRoom(i<4?i+1:index,i<4?model:i===5);
  }
  let onPanel=false;
  function hit(transform){
    origin.copy(transform.position);
    direction.set(0,0,-1).applyQuaternion(rotation.copy(transform.orientation));
    ray.set(origin,direction);
    const p=ray.intersectObject(menu,false)[0];
    if(!p)return -1;
    const x=p.uv.x*1440,y=(1-p.uv.y)*360;
    onPanel=true;
    dot.position.copy(p.point);
    return boxes.findIndex(([a,b,w,h])=>x>a&&x<a+w&&y>b&&y<b+h);
  }
  let menuAngle, hideAfter=0;
  const center=new T.Vector3();
  gl.setAnimationLoop((time,frame)=>{
    if(!frame||ended)return;
    const space=gl.xr.getReferenceSpace(),pose=frame.getViewerPose(space);
    if(!pose)return;
    const t=pose.transform;
    head=center.copy(t.position);
    direction.set(0,0,-1).applyQuaternion(rotation.copy(t.orientation));
    heading=Math.atan2(-direction.x,-direction.z);
    // Keep the panel stationary while aiming. Bring it around after a turn.
    if(time>=hideAfter && direction.y<-.24)menuAngle=heading;
    if(menuAngle===undefined || busy || direction.y<-.24)hideAfter=time+2800;
    menu.visible=time<hideAfter;
    if(menuAngle===undefined || (direction.y>-.21 && Math.cos(heading-menuAngle)<.75))menuAngle=heading;
    menu.position.set(0,-.78,-1.45).applyAxisAngle(T.Object3D.DEFAULT_UP,menuAngle).add(head);
    menu.lookAt(head);menu.updateMatrixWorld();
    sphere.position.copy(head);veil.position.copy(head);
    if(change || start){
      if(!start)start=time || .001;
      const dt=time-start;
      veil.material.opacity=Math.max(0,1-Math.abs(dt-160)/160);
      if(dt>=160&&change){change();change=null}
      if(dt>=320){start=0;busy=false}
    }
    onPanel=false;
    let target=-1, tracked=false, axis=0;
    for(const source of session.inputSources){
      const axes=source.gamepad?.axes;
      if(axes?.length>=2 && Math.abs(axes[axes.length-2])>Math.abs(axis))axis=axes[axes.length-2];
      if(source.targetRayMode!=='tracked-pointer' && source!==pressed)continue;
      const pointer=frame.getPose(source.targetRaySpace,space);
      if(!pointer)continue;
      tracked=true;
      if(pressed && source!==pressed)continue;
      if(target<0)target=hit(pointer.transform);
    }
    if(Math.abs(axis)<.35)latched=false;
    if(!busy&&!latched&&Math.abs(axis)>.75){
      latched=true;
      const angle=Math.sign(axis)*Math.PI/6;
      house.position.sub(head).applyAxisAngle(T.Object3D.DEFAULT_UP,angle).add(head);
      house.rotation.y+=angle;sphere.rotation.y+=angle;
    }
    if(!tracked)target=hit(t);
    if(!menu.visible){
      target=-1;
      if(pressed){menuAngle=heading;hideAfter=time+3500;pressed=null}
    }
    if(target!==hover){hover=target;since=time;locked=false;draw()}
    dot.visible=menu.visible&&onPanel;
    const progress=tracked||target<0?0:Math.min(1,(time-since)/(target===6?2400:1600));
    dot.scale.setScalar(1+progress);
    if(pressed&&target<0){menuAngle=heading;hideAfter=time+3500}
    if(pressed||(!tracked&&!locked&&progress===1&&target>=0)){
      locked=true;pressed=null;activate(target);
    }
    if(!ended)gl.render(world,view);
  });
}

// Keep room controls inside the fullscreen element, including on iOS.
const switcher=document.createElement('div');
switcher.id='tour-switcher';
switcher.innerHTML=`<style>
#tour-switcher{display:none;position:absolute;z-index:4;bottom:calc(14px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);border-radius:28px;background:#26321ff0;color:white;padding:3px;align-items:center;box-shadow:0 3px 15px #0003}
#viewport:is(:fullscreen,.enlarged):is([data-mode="panorama"],[data-mode="model"]) #tour-switcher{display:flex}
#tour-switcher button{border:0;background:none;color:inherit;min-width:46px;min-height:46px;border-radius:24px;font-size:24px;line-height:1;touch-action:manipulation}
#tour-switcher button:is(:hover,:focus-visible){background:#ffffff26}
#tour-switcher span{min-width:102px;text-align:center;font-size:15px;font-weight:600}
#tour-switcher .swap{font-size:14px;background:#faf6eb;color:#36412e;padding:0 12px;margin-left:3px}
#tour-switcher .swap:hover{background:#e3e7d7}
@media(max-width:760px){#viewport:is(:fullscreen,.enlarged) #tools{bottom:calc(78px + env(safe-area-inset-bottom));right:50%;transform:translateX(50%)}}
#viewport:is(:fullscreen,.enlarged) #enter-vr{top:calc(12px + env(safe-area-inset-top));left:calc(12px + env(safe-area-inset-left))}
#viewport:is(:fullscreen,.enlarged) #expand{top:calc(12px + env(safe-area-inset-top));right:calc(12px + env(safe-area-inset-right));width:44px;height:44px}
</style><button aria-label="Предыдущая комната">‹</button><span aria-live="polite"></span><button aria-label="Следующая комната">›</button><button class="swap"></button>`;
viewport.append(switcher);
function syncSwitcher(){
  switcher.querySelector('span').textContent=rooms[current].name;
  const swap=switcher.querySelector('.swap');
  swap.textContent=mode==='model'?'360°':'3D';
  swap.setAttribute('aria-label',mode==='model'?'Открыть панораму':'Открыть 3D-модель');
}
const [backRoom, nextRoom, swapMode]=switcher.querySelectorAll('button');
function jumpRoom(delta){
  const n=rooms.length-1;
  current=current ? 1+(current-1+delta+n)%n : delta>0?1:n;
  update(true);
}
backRoom.onclick=()=>jumpRoom(-1);
nextRoom.onclick=()=>jumpRoom(1);
swapMode.onclick=()=>{mode=mode==='model'?'panorama':'model';current=current||1;update(true)};
window.addEventListener('apartment:view',syncSwitcher);
syncSwitcher();
