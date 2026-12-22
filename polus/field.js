const polarTextures = ['ridge.webp', 'grit.webp']
// Real time EVA layer. Saving a position never overwrites unfinished course work.
const Polar = (() => {
  const T = THREE,
    { sin, cos, hypot, atan2, PI: pi, abs, exp, sign } = Math,
    tau = pi * 2
  const { ground, sites, surveys, lanes } = Basin
  const reset = () => ({
    x: -0.12,
    z: 16,
    yaw: 0,
    look: 0,
    tilt: 0.191,
    cx: 2.44,
    cz: 11.6,
    cyaw: 1.365,
    toArcade: false,
    parked: false,
    pad13: true,
    goal: -1,
    riding: false,
    scans: [false, false, false],
    drove: false,
  })
  // A route changes the navigator's destination, never the player's position.
  function trip(id) {
    const st = S.polar ||= {...reset(), scans:[...Iskra.clean(S.six?.trek).scans]}
    if (id === -1) Object.assign(st, reset(), {scans:st.scans})
    else {
      if (!st.pad13 && !st.drove && !st.riding) {
        const {cx,cz,cyaw} = reset()
        Object.assign(st,{cx,cz,cyaw,pad13:true})
      }
      st.toArcade = id === 8
      st.goal = st.toArcade && !st.riding && !byDoor(st) ? 3 : id
      if (!st.riding) {
        const [x,z] = st.goal===3 ? [st.cx,st.cz] : id>=7 ? Club.doors[id-7] : sites[id]
        st.look = atan2(x-st.x,st.z-z)
      }
      const log = S.six && (S.six.trek = Iskra.clean(S.six.trek))
      if (log && log.picks.length < 24) log.picks.push(id)
    }
    go('world')
  }
  function byDoor(st) {
    const [x,z]=Club.doors[1]
    return !!st.parked && hypot(x-st.cx,z-st.cz)<5.31
  }
  function canPlay() {
    const st = S.polar
    if (!st || !byDoor(st)) return false
    const [x,z] = Club.doors[1]
    return st.riding || hypot(st.x-x,st.z-z) < 3.65
  }
  const turn = (a, b) => atan2(sin(b - a), cos(b - a))
  const ease = (a, b, k) => a + (b - a) * k
  const unit = (t) => clamp(t, 0, 1)
  const easeIn = (t) => t * t * (3 - 2 * t)
  const fade = (n, dt) => 1 - exp(-n * dt)
  const texts = [
    'У края плато найден слой льда. Образец отмечен.',
    'Антенна поймала сигнал орбитальной станции.',
    'Датчик передал карту подземного льда.',
  ]
  const svg = {
    eye17: 'M2 12q10-15 20 0-10 15-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    vr17: 'M5 5h14q2 0 2.4 2.5l.6 8Q22 19 19 19h-3q-1.5 0-2.3-1.8-1.7-4-3.4 0Q9.5 19 8 19H5q-3 0-3-3.5l.6-8Q3 5 5 5ZM6 11h2m8 0h2',
    scan: 'M3 8V4h5m8 0h5v4M3 16v4h5m8 0h5v-4M6 12h12m-6-3v6',
    menu: 'M4 6h16M4 12h16M4 18h16',
    jump: 'M6 10l6-6 6 6M12 4v13M5 21h14',
    map: 'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zm7-3v15m6 3V6',
    truck:
      'M4 17H2V8h3l2-4h8l4 5 3 1v7h-2m-5 0H9m-4-8h14M9 4v5M9 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0m11 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
    sprint: 'm5 13 7-7 7 7M5 20l7-7 7 7',
    stop: 'M6 5v14M18 5v14',
    expand: 'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
    card: 'M3 3h18v18H3zM7 8h10M7 12h10M7 16h5',
    center: 'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M12 1v5m0 12v5M1 12h5m12 0h5',
  }
  Object.assign(icons, svg)
  const tip = (k, t) => `<span><kbd>${k}</kbd> ${t}</span>`
  const shortcuts =
    tip('WASD', 'Движение') +
    tip('Shift', 'Бег') +
    tip('Пробел', 'Прыжок') +
    tip('E', 'Действие') +
    tip('M', 'Карта')
  function hud() {
    root.innerHTML = `<main id="expanse" aria-label="Полярная база, игра от третьего лица">
 <canvas id="outdoor" tabindex="-1" aria-label="Обзор станции. Потяни по экрану, чтобы оглядеться."></canvas><div id="optics"></div><div id="visorGlow"></div>
 <div class="missionHud"><small><i></i>ПОЛЮС-7 <b>/</b> <span id="zone">СЕВЕРНЫЙ СЕКТОР</span></small>
 <button id="objective"><span id="objIcon">${ic('truck')}</span><span><strong id="task"></strong><span id="subtask"></span></span></button></div>
 <button id="toBench" aria-label="Зачётка">${ic('card')}Зачётка</button>
 <div id="bearing"><div id="ticks"></div><strong></strong></div>
 <div class="quickHud">
 <button id="audioHud" title="Звук" aria-label="Звук">${ic('sound')}</button>
 <button id="bigger" title="Полный экран" aria-label="Полный экран">${ic('expand')}</button>
 <button id="menuHud" aria-label="Меню" title="Меню и управление">${ic('menu')}</button>
 </div>
 <div id="aim"><i></i></div>
 <button id="pin" aria-label="Найти Искру"><em></em><b></b></button>
 <div id="comm" role="status"></div>
 <button id="mapHud" aria-label="Карта базы"><canvas width="372" height="372" id="radar"></canvas><i>${ic('map')}</i></button>
 <div id="suitHud"><small id="pilotName"></small><div class="oxygen"><i></i></div><div class="dash"><b id="speedHud">00</b> <small>КМ/Ч</small><span id="meters"></span></div></div>
 <div id="driveInfo"></div><div id="keyHud">${shortcuts}<span>Мышью — обзор</span></div>
 <button id="eventHud"></button>
 <div class="touchHud"><div id="pad"><div id="nub"></div></div>
 <button id="hop" aria-label="Прыжок">${ic('jump')}</button><button id="focusC" aria-label="Посмотреть на Искру">${ic('center')}</button></div>
 ${MarsAtlas.markup()}
 <div id="view17"><button id="survey17" title="Обзор баз · M" aria-label="3D-карта баз">${ic('map')}<span>3D-карта</span></button>
 <button id="eye17" aria-label="Вид из шлема">${ic('eye17')}<span>1-е лицо</span></button>
 <button id="vr17" aria-label="Войти в VR">${ic('vr17')} VR</button></div>
 <div id="booting"><span>ПОЛЮС <b>/ 07</b></span><i></i><small>Стыковка со станцией</small></div>
 </main>`
  }
  let calm = reduce
  function field() {
    calm = S.calm ?? reduce
    hud()
    let xr=null,atlas=null,globe=null,supported,first=false
    const panel = $('#expanse'),
      screen = $('#outdoor'),
      boot = $('#booting'),
      mix = suitAudio()
    const abort = new AbortController(),
      listeners = abort.signal
    const bind = (el, k, fn, opts = {}) => el.addEventListener(k, fn, { signal: listeners, ...opts })
    let w,
      ren,
      disposed = false,
      paused = false,
      manual = 0,
      ready = false,
      small = innerWidth < 750 || matchMedia('(pointer:coarse)').matches
    const old = S.polar,
      st = old && Array.isArray(old.scans) ? old : reset()
    if(!st.riding)st.tilt=clamp(st.tilt,-.245,1.14)
    if (!st.riding && (st.toArcade || st.goal===8) && !byDoor(st)) {
      st.toArcade = true
      st.goal = 3
    }
    const log = Iskra.clean(S.six?.trek)
    if (S.six) {
      S.six.trek = log
      if (!old) st.scans = [...log.scans]
      log.scans = st.scans
      S.polar = st
    }
    let autoAim = -1
    let sampleTimer,
      timer,
      announcement,
      tex = []
    const hold = new Set()
    function storePos() {
      if (ready) {
        S.polar = st
        save()
      }
    }
    function quit() {
      disposed = true
      ren?.setAnimationLoop(null)
      xr?.dispose()
      atlas?.dispose()
      clearTimeout(sampleTimer)
      clearTimeout(timer)
      clearTimeout(announcement)
      abort.abort()
      mix.dispose()
      if (ready && page === 'world') storePos()
      for (let name of [
        'fieldNight',
        'fieldResume',
        'chart',
        'fieldEdit',
        'fieldCourse',
        'fieldQuality',
        'fieldCalm',
        'baseCamp',
        'flatRoute', 'screen17',
        'track0',
        'track1',
        'track2',
        'track3',
        'track4',
        'track7',
        'track8',
        'track9', 'baseTask2','baseTask3','baseTask4','baseTask5',
      ])
        delete actions[name]
      w?.dispose()
      for (let t of tex) t.dispose()
      if (ren) {
        ren.dispose()
        ren.forceContextLoss?.()
      }
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
    }
    cleanup = quit
    function fail() {
      if (disposed) return
      ready = false
      ren?.setAnimationLoop(null)
      xr?.dispose()
      atlas?.dispose()
      mix.dispose()
      panel.innerHTML = `<section class="noView"><h1>Включи 3D-графику</h1><p>Для прогулки по базе нужен WebGL. Открой игру в браузере с аппаратным ускорением или продолжи по карте, где доступны все пробы.</p>${row(btn('Пройти по карте', 'flatRoute', true), btn('Меню курса', 'home'))}</section>`
    }
    actions.flatRoute = () => {
      S.roam = false
      if (S.six) go('hub')
      else if (S.stage === 'new') go('launch')
      else actions.start()
    }
    try {
      ren = new T.WebGLRenderer({
        canvas: screen,
        alpha: false,
        antialias: !small,
        powerPreference: 'high-performance',
      })
    } catch {
      return fail()
    }
    bind(screen, 'webglcontextlost', (e) => {
      e.preventDefault()
      fail()
    })
    const mobile = () => panel.classList.add('useTouch')
    if (small) mobile()
    let hd = !small
    const soundBtn = $('#audioHud')
    function refreshAudio() {
      soundBtn.innerHTML = ic(mix.enabled() ? 'sound' : 'muted')
      soundBtn.setAttribute('aria-pressed', mix.enabled())
      panel.classList.toggle('needTap', mix.enabled() && !mix.active())
    }
    bind(
      panel,
      'pointerdown',
      (e) => {
        if (e.pointerType === 'touch') mobile()
        if (!e.target.closest('#audioHud')) {
          mix.unlock()
          panel.classList.remove('needTap')
        }
      },
      { capture: true },
    )
    soundBtn.onclick = () => {
      if (mix.enabled() && !mix.active()) mix.unlock()
      else mix.toggle()
      refreshAudio()
    }
    if (navigator.userActivation?.isActive) mix.unlock()
    refreshAudio()
    $('#bigger').onclick = async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen()
        else await document.documentElement.requestFullscreen()
      } catch {
        toast('Переключение экрана недоступно в этом браузере')
      }
    }
    if (!document.fullscreenEnabled) $('#bigger').style.display = 'none'
    let night = +Outpost.night(),
      prev = 0,
      time = 0,
      stepCycle = 0,
      vx = 0,
      vz = 0,
      carV = 0,
      steer = 0,
      lift = 0,
      vy = 0,
      hit = 0,
      bump = 0,
      enter = null,
      grace = 0,
      zoom = 1,
      candidate,
      chosen = Number.isInteger(st.goal) && st.goal >= 0 && st.goal <= 9 ? st.goal : -1,
      nav,
      route,
      near = '',
      intro = 1,
      landing = new URLSearchParams(location.search).get('intro')==='1' && !old && !calm && !S.sequence && total() === 0,
      base,
      gaze = 0,
      inspectTill = 0,
      hintAt = 9,
      cue = -1,
      lastAction = 0,
      lastTip = -1,
      rockHint = 0,
      throttle = 0,
      bank9 = 0,
      brake9 = 0,
      scanAge = 10,
      beam9
    const joystick = { id: null, x: 0, y: 0 },
      drag = { id: null },
      nub = $('#nub'),
      joy = $('#pad')
    function release() {
      hold.clear()
      drag.id = null
      joystick.id = null
      joystick.x = joystick.y = 0
      nub.style.transform = 'none'
    }
    const xy = () => (st.riding ? [st.cx, st.cz] : [st.x, st.z])
    const distance = (a, b) => {
      let [x, z] = xy()
      return hypot(x - a, z - b)
    }
    function radio(s) {
      if(xr?.live)xr.caption(s)
      let e = $('#comm')
      if (!e) return
      e.textContent = s
      e.classList.add('talk')
      clearTimeout(announcement)
      announcement = setTimeout(() => e.classList.remove('talk'), 3200)
    }
    const recenter = () => {
      const p = near === 'scan' ? point(candidate) : route?.pos
      log.assist = true
      if (near === 'scan') autoAim = candidate
      const [x, z] = xy()
      st.look = p && hypot(p[0] - x, p[1] - z) > 0.4 ? atan2(p[0] - x, z - p[1]) : st.riding ? st.cyaw : st.yaw
      st.tilt = first ? .035 : .191
      manual = 2.8
      zoom = 1
      intro = 1
    }
    function stopInput() {
      release()
      mix.pause(true)
      paused = true
    }
    function resume() {
      closeModal()
      paused = false
      prev = 0
      mix.pause(false)
      refreshAudio()
    }
    function options() {
      if (!ready || enter || landing || xr?.pending || xr?.live || atlas?.active) return
      stopInput()
      dialog(
        'Пауза',
        `<p>Пилот ${calls[S.avatar.name]} · Ур. ${level()} · ${S.six && !Outpost.open() ? 'Готово проб — ' + S.six.complete.slice(2).filter(Boolean).length + ' из 4' : 'Систем в сети — ' + base.state.count + ' из 3'}</p>
   ${row(next('Продолжить', 'fieldResume'), btn('Карта базы', 'chart'), btn('Скафандр', 'fieldEdit'), btn(Outpost.open() ? 'К отчёту' : 'К пробам', 'fieldCourse'))}
   ${row(btn(calm ? 'Включить эффекты' : 'Спокойная камера', 'fieldCalm'), btn(hd ? 'Графика · высокая' : 'Графика · экономная', 'fieldQuality'))}
   ${row(btn(Outpost.night() ? 'Включить день' : 'Включить ночь', 'fieldNight'), Outpost.open() ? btn('Моя база', 'outpost') : '')}
   ${S.six && !S.sequence && !S.order.length && !total()?row(btn('Начать полный курс','fullIntro')):''}
   <details><summary>Управление и датчики</summary><p><b>Пешком</b> · WASD или стрелки. Shift ускоряет бег. Пробел — прыжок. У ровера нажми E или коснись подсказки, чтобы сесть в кабину.</p>
   <p><b>За рулём</b> · W и S — газ и задний ход. A и D — руль. Пробел — тормоз. На телефоне отклони джойстик вверх и в сторону поворота.</p>
   <p><b>VR</b> · Левый стик — ходьба, левый курок — бег. Правый стик — поворот, правый курок — действие. A — прыжок, X — смена цели, B — выход.</p><p><b>Камера</b> · V меняет вид.  Тяни мышью или пальцем. Колесо меняет расстояние. R поворачивает камеру к Искре. Подойди к ней, чтобы она полетела вперёд. Ровер плавно тормозит у цели. Чтобы ехать дальше, отпусти газ и нажми снова. M — карта. Esc — пауза.</p>
   <p>Найди три голубых датчика, подойди пешком и сними показания. Это дополнительное задание. Для проб заезжай к воротам лабораторий.</p>
   </details>${row(btn('На главную базу', 'baseCamp'), btn('Меню курса', 'home'))}`,
      )
    }
    const eye=$('#eye17'), vr=$('#vr17')
    function updateView(){
      eye.setAttribute('aria-pressed',first)
      eye.querySelector('span').textContent=first?'3-е лицо':'1-е лицо'
      eye.title=first?'От третьего лица · V':'От первого лица · V'
      eye.setAttribute('aria-label',eye.title)
      panel.classList.toggle('helmet17',first)
      panel.setAttribute('aria-label','Полярная база · '+(first?'вид из шлема':'вид со стороны'))
      eye.disabled=vr.disabled=!!(st.riding||enter||xr?.pending)
    }
    function cameraMode(value=!first){
      if(st.riding||enter||xr?.live||xr?.pending||landing||!ready)return
      if(first===value)return
      first=value
      st.tilt=first ? .035 : .191
      intro=1;zoom=1;manual=1.8
      updateView()
      radio(first?'Вид из шлема · тяни для обзора':'Вид от третьего лица')
    }
    function releaseVR(){
      release()
      vx=vz=0
      prev=0
    }
    function exitAtlas(){
      atlas?.close()
      release()
      prev=0
      if(screen.isConnected)screen.focus({preventScroll:true})
    }
    function chart(){
      if(!ready||enter||landing||xr?.pending||xr?.live||!atlas)return
      screen.style.cursor=""
      if(atlas.active)return exitAtlas()
      if(modal.open || paused)resume()
      release();vx=vz=carV=0
      log.map=true
      atlas.open(st.toArcade?8:chosen)
    }
    function quickVisit(i,second){
      if(i===8||!active(i))return
      if(S.six){const visits=S.six.visited ||= [];if(!visits.includes(i))visits.push(i)}
      exitAtlas()
      storePos()
      if (i===1||i===2) {
        if(!S.six||Outpost.open()||!['lab','hub','choice','result'].includes(S.stage))return beginCourse(i)
        return Workshop.open(i*2 + Number(second))
      }
      ;({0:Mobot,7:Club,9:Gallery})[i].open('world')
    }
    function nextGoal(){
      const ids=[1,2,7,0,9,8,4,5,6].filter(active)
      const i=ids[(ids.indexOf(chosen)+1)%ids.length]
      if(i===8){
        xr.caption('К игровой едем на ровере')
        st.toArcade=true;chosen=3
      }else{st.toArcade=false;chosen=i}
      st.goal=chosen
      if(log.picks.length<24)log.picks.push(i)
      route=null
      storePos()
    }
    function xrUse(){
      if(lift>.03)return
      refreshTarget()
      if(near==='scan'){
        if(!inView(candidate))return xr.caption('Посмотри на датчик')
        return interact()
      }
      if(!near)return nextGoal()
      if(near==='club' && candidate===8 && !canPlay()){
        st.toArcade=true;st.goal=chosen=3;return xr.caption('Сначала к роверу')
      }
      // The four workshops and the rover still use screen controls.
      xr.leave(()=>{if(!disposed)interact()})
    }
    function vrStatus(){
      const m=Math.round(distance(...point(chosen)))
      const action=near==='scan'?'Курок справа · снять показания':
        near==='ride'?'Курок справа · выйти из VR и сесть в ровер':
        near==='lab'||near==='club' ? 'Курок справа · открыть на экране':''
      return {title:name(chosen),meters:m,action}
    }
    function unavailable(message){
      if(disposed||!ready)return
      stopInput()
      dialog('Вид из шлема',`<p>${message}</p><p>Для VR открой игру в браузере шлема с WebXR. На обычном экране можно смотреть глазами космонавта. Для обзора тяни мышью или пальцем.</p>`+
        row(btn('Закрыть','fieldResume'),btn(first?'Вид со стороны':'От первого лица','screen17',true)))
    }
    actions.screen17=()=>{resume();cameraMode()}
    function enterVR(){
      if(!ready||disposed||landing||st.riding||enter||atlas.active||xr.pending||xr.live||modal.open)return
      if(!window.isSecureContext || !navigator.xr?.requestSession || supported===false)
        return unavailable('Этот браузер не обнаружил совместимый VR-шлем.')
      mix.unlock()
      storePos()
      xr.enter()
      updateView()
    }
    if(navigator.xr?.isSessionSupported)
      navigator.xr.isSessionSupported('immersive-vr').then(ok=>{
        supported=ok
        vr.title=ok?'Войти в VR':'VR и вид из шлема'
        vr.classList.toggle('connected',ok)
      }).catch(()=>{})
    eye.onclick=()=>cameraMode()
    vr.onclick=enterVR
    $('#survey17').onclick=chart
    function inVisor(){
      return first||xr?.live
    }
    function setupViews(){
      globe=MarsAtlas.consoleAtCamp(w,()=>calm)
      atlas=MarsAtlas.create({scene,screen,state:st,point,name,active,xy,calm:()=>calm,
        select(i){exitAtlas();actions['track'+i]()},visit:quickVisit,back:exitAtlas,
        flat(){exitAtlas();flatChart()}})
      xr=Visor.create({
        renderer:ren,scene,state:st,resetInput:releaseVR,cycle:nextGoal,
        start:()=>panel.classList.add("xr17"),
        jump,use:xrUse,status:vrStatus,
        notify:text=>{if(!disposed){updateView();radio(text)}},
        restore(){
          if(disposed)return
          st.tilt=first ? .035 : .191
          panel.classList.remove("xr17")
          ren.shadowMap.enabled=hd
          updateView()
          resize()
          storePos()
        },
        isAlive:()=>!disposed&&ready
      })
      updateView()
    }

    function flatChart() {
      if (!ready || enter) return
      stopInput()
      log.map = true
      dialog(
        'Карта баз',
        `<p>Нажми на базу, и Искра покажет путь. В игровую едем на ровере.</p><canvas id="bigChart" width="680" height="410"></canvas>
  <div class="options fieldLinks">${sites.map((s, i) => btn(i === 0 && S.six ? 'Ангар · МОБОТ' : i + (S.six ? 0 : 1) + ' · ' + names[i] + ((S.six ? Logbook.done(i)===2 : Outpost.open() ? base.state.ok[i] : S.done[i]) ? ' ✓' : ''), 'track' + i, false, '', !active(i) ? 'disabled' : '')).join('')}${st.riding || S.six ? '' : btn('Ровер', 'track3')}${btn(Logbook.club, 'track7')}${btn('Игровая · на ровере', 'track8')}${btn('Галерея', 'track9')}${btn('Датчики · ' + st.scans.filter(Boolean).length + '/3', 'track4')}</div>
  ${row(btn('Вернуться', 'fieldResume'),btn('Главная база','baseCamp'), btn(Outpost.open() ? 'К отчёту' : 'Зачётка', 'fieldCourse', true))}`,
      )
      const chart = $('#bigChart')
      map(chart, true)
      chart.onclick = e => {
        const r=chart.getBoundingClientRect()
        const a=(e.clientX-r.left)*chart.width/r.width-chart.width/2
        const b=(e.clientY-r.top)*chart.height/r.height-chart.height/2
        const hit=chart.bases.find(t=>a>=t.left && a<=t.right && Math.abs(t.y-b)<=19)
        if (hit && active(hit.id)) actions['track'+hit.id]()
      }
    }
    function beginCourse(i) {
      if (i < 0 && S.six && !Outpost.open()) return actions.openBays()
      if (
        S.six &&
        !Outpost.open() &&
        !S.sequence &&
        (S.stage === 'new' || ['hub', 'lab', 'choice', 'result'].includes(S.stage))
      ) {
        S.roam = false
        if (i < 0)
          return S.stage === 'new'
            ? startQuick()
            : go(S.finish ? 'result' : total() === required() ? 'choice' : 'hub')
        if (S.stage === 'new') return startQuick(i)
        return Workshop.open(i * 2 + (S.six.complete[i * 2] && !S.six.complete[i * 2 + 1] ? 1 : 0))
      }
      if (S.six && S.sequence && ['hub', 'lab', 'choice', 'result'].includes(S.stage)) {
        if (i >= 0 && S.sequence[total()] === 'ИПД'[i])
          return Workshop.open(2 * i + (S.six.complete[2 * i] ? 1 : 0))
        return go(S.finish ? 'result' : total() === required() ? 'choice' : 'hub')
      }
      if (Outpost.open()) return i < 0 ? go('result') : Outpost.edit(i)
      if (S.stage === 'new' || S.stage === 'launch') {
        if (S.sequence) return go('launch')
        return startQuick(i)
      } else if (S.stage === 'hub' && !S.sequence && i >= 0 && !S.done[i]) {
        S.i = i
        S.roam = !S.quick
        S.auto = false
        go('predict')
      } else {
        S.roam = false
        actions.start()
      }
    }
    Object.assign(actions, {
      fieldNight: () => {
        Outpost.toggle()
        resume()
      },
      fieldResume: resume,
      chart,
      fieldEdit: () => {
        editing = 'world'
        go('avatar')
      },
      fieldCourse: () => beginCourse(-1),
      fieldCalm: () => {
        calm = !calm
        S.calm = calm
        save()
        if (calm) {
          intro = 1
          plumes.forEach((o) => (o.visible = false))
          prints.forEach((o) => (o.visible = false))
        }
        resume()
        radio(calm ? 'Спокойная камера. Следы и пыль отключены.' : 'Динамическая камера')
      },
      fieldQuality: () => {
        hd = !hd
        resize()
        resume()
      },
      baseCamp: () => {
        Object.assign(st, { ...reset(), scans: st.scans })
        vx = vz = carV = lift = vy = 0
        chosen = -1
        st.goal = -1
        nav.reset()
        route = null
        st.look = 0
        st.tilt = 0.191
        zoom = 1
        intro = 1
        resume()
      },
    })
    for (const i of [0, 1, 2, 3, 4, 7, 8, 9])
      actions['track' + i] = () => {
        st.toArcade = i===8
        chosen =
          i === 4
            ? surveys.reduce(
                (a, b, n) =>
                  !st.scans[n] && (a === -1 || distance(...b) < distance(...surveys[a - 4])) ? n + 4 : a,
                -1,
              )
            : i === 8 && !st.riding && !byDoor(st) ? 3 : i
        resume()
        if (!st.riding && chosen>=0) {
          const [x,z] = point(chosen)
          st.look = atan2(x-st.x,st.z-z)
        }
        mix.cue('ping')
        if (chosen < 0) return radio('Все датчики опрошены')
        st.goal = chosen
        if (log.picks.length < 24) log.picks.push(i)
        storePos()
        tell(st.toArcade && chosen===3 ? 'Сначала к роверу. В игровую едем вместе!' : 'За мной! Цель — ' + name(chosen) + '.')
      }
    bind(modal, 'close', () => {
      if (!modal.open && paused && page === 'world') resume()
    })
    $('#toBench').onclick = () => {
      if (ready && !enter) beginCourse(-1)
    }
    $('#mapHud').onclick = chart
    $('#objective').onclick = () => {
      if (near && near !== 'exit') interact()
      else chart()
    }
    $('#menuHud').onclick = options
    $('#focusC').onclick = recenter
    $('#pin').onclick = recenter
    function canMove() {
      return ready && !atlas?.active && !landing && !disposed && !modal.open && !paused && !enter
    }
    function jump() {
      if (!canMove() || st.riding || lift > 0.001 || vy > 0) return
      vy = 3.08
      hit = 0
      mix.cue('up')
      dust(st.x, st.z, 6)
    }
    function interact() {
      if (!canMove() || lift > 0.03) return
      refreshTarget()
      if (near === 'club' && candidate === 8 && !canPlay()) {
        actions.track8()
        return
      }
      if ((near === 'lab' || near === 'club') && S.six) {
        const visits = S.six.visited ||= []
        if (!visits.includes(candidate)) visits.push(candidate)
      }
      if (near === 'club') {
        st.toArcade = false
        chosen = st.goal = -1
        storePos()
        return [Club, Arcade, Gallery][candidate - 7].open('world')
      }
      if (near === 'lab') {
        if (S.six && candidate > 0 && ['hub','lab','result','choice'].includes(S.stage)) {
          const i = candidate
          stopInput()
          storePos()
          const suggested = Logbook.next()
          const options = [i*2,i*2+1].map(n=>{
            actions['baseTask'+n] = () => {
              st.toArcade = false
              chosen = st.goal = -1
              storePos()
              Workshop.open(n)
            }
            return btn(Logbook.titles[n]+(S.six.complete[n]?' ✓':''),'baseTask'+n,suggested===n)
          })
          const tip=suggested && suggested>>1===i ? Logbook.titles[suggested]+' · '+Logbook.hint(suggested) : 'Зачтено проб · '+Logbook.done(i)+' из 2'
          dialog('База · '+name(i), '<p>'+tip+'</p>'+row(...options)+row(btn('Продолжить путь','fieldResume')))
          return
        }
        if (candidate === 0 && S.six) {
          st.toArcade = false
          chosen = st.goal = -1
          storePos()
          return Mobot.open('world')
        }
        chosen = -1
        st.goal = -1
        storePos()
        beginCourse(candidate)
        return
      }
      if (near === 'scan') {
        if (!inView(candidate)) {
          recenter()
          return radio('Вижу датчик. Сними показания!')
        }
        log.aim[candidate - 4] = autoAim === candidate ? 2 : 1
        autoAim = -1
        inspectTill = time + 1.58
        scanAge = 0
        beam9.begin(candidate - 4)
        st.scans[candidate - 4] = true
        mix.cue('scan')
        const count = st.scans.filter(Boolean).length
        $('#expanse').classList.add('sampleTaken')
        clearTimeout(sampleTimer)
        sampleTimer = setTimeout(() => panel.classList.remove('sampleTaken'), 2500)
        storePos()
        radio(count === 3 ? '3 из 3 · Карта льда восстановлена!' : count + ' из 3 · ' + texts[candidate - 4])
        st.toArcade = false
        chosen = closest(1, 2)
        if (chosen < 0) chosen = closest(4, 3)
        st.goal = chosen
        storePos()
        return
      }
      if (near === 'ride' || st.riding) {
        if(first)cameraMode(false)
        const s = sin(st.cyaw),
          c = cos(st.cyaw)
        let side = (st.x - st.cx) * c + (st.z - st.cz) * s < 0 ? -1 : 1
        function endpoint(sign) {
          return [st.cx + sign * 2.12 * c + 0.33 * s, st.cz + sign * 2.12 * s - 0.33 * c]
        }
        if (
          st.riding &&
          w.obstacles.some((o) => hypot(o.x - endpoint(side)[0], o.z - endpoint(side)[1]) < o.r + 0.32)
        )
          side = -side
        const [x, z] = endpoint(side)
        enter = { exit: st.riding, t: 0, x, z, fromX: st.x, fromZ: st.z, side }
        release()
        carV = 0
        vx = vz = 0
        mix.cue('door')
        manual = 0
        intro = 1
      } else chart()
    }
    $('#eventHud').onclick = interact
    bind($('#hop'), 'pointerdown', (e) => {
      e.target.closest('button').setPointerCapture(e.pointerId)
      hold.add('Space')
      jump()
    })
    bind($('#hop'), 'lostpointercapture', () => hold.delete('Space'))
    function stick(e) {
      const r = joy.getBoundingClientRect(),
        dx = e.clientX - r.left - r.width / 2,
        dz = e.clientY - r.top - r.height / 2,
        f = Math.max(1, hypot(dx, dz) / (r.width * 0.34))
      nub.style.transform = 'translate(' + dx / f + 'px,' + dz / f + 'px)'
      joystick.x = dx / f / (r.width * 0.34)
      joystick.y = -dz / f / (r.width * 0.34)
    }
    bind(joy, 'pointerdown', (e) => {
      joy.setPointerCapture(e.pointerId)
      joystick.id = e.pointerId
      stick(e)
    })
    bind(joy, 'pointermove', (e) => {
      if (joystick.id === e.pointerId) stick(e)
    })
    bind(joy, 'lostpointercapture', (e) => {
      if (joystick.id === e.pointerId) {
        joystick.x = joystick.y = 0
        joystick.id = null
        nub.style.transform = 'none'
      }
    })
    bind(screen, 'contextmenu', (e) => e.preventDefault())
    bind(screen, 'pointerdown', (e) => {
      if(atlas?.active)return atlas.locate(e)
      if(xr?.pending||xr?.live)return
      screen.setPointerCapture(e.pointerId)
      Object.assign(drag, { id: e.pointerId, x: e.clientX, y: e.clientY, map:canMove()&&globe?.hit(e,screen), path:0 })
    })
    bind(screen, 'pointermove', (e) => {
      if(drag.id==null && e.pointerType==='mouse' && canMove()){
        screen.style.cursor=globe.hit(e,screen)?'pointer':''
        return
      }
      if (e.pointerId !== drag.id || !canMove()) return
      drag.path+=hypot(e.clientX-drag.x,e.clientY-drag.y)
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 1) {
        log[e.pointerType === 'touch' ? 'touch' : 'mouse'] = true
        autoAim = -1
      }
      const f = e.pointerType === 'touch' ? 0.0061 : 0.0045
      st.look += (first?1:-1)*(e.clientX - drag.x) * f
      st.tilt = first ? clamp(st.tilt+(e.clientY-drag.y)*f,-1.4,1.4) : clamp(st.tilt - (e.clientY - drag.y) * f, -0.245, 1.14)
      drag.x = e.clientX
      drag.y = e.clientY
      manual = 2.55
      intro = 1
    })
    bind(screen, 'pointerup', (e) => {
      if(drag.id===e.pointerId && drag.map && drag.path<9 && canMove()) {
        screen.style.cursor=''
        chart()
      }
    })
    bind(screen, 'lostpointercapture', (e) => {
      if (drag.id === e.pointerId) drag.id = null
    })
    bind(
      screen,
      'wheel',
      (e) => {
        if(inVisor() || atlas?.active)return
        zoom = clamp(zoom + e.deltaY * 0.00091, 0.61, 1.83)
        e.preventDefault()
      },
      { passive: false },
    )
    bind(window, 'keydown', (e) => {
      if (modal.open || !ready || e.metaKey || e.ctrlKey || e.altKey || xr?.pending) return
      if(atlas?.active)return atlas.key(e)
      if(xr?.live && !['Space','KeyW','KeyS','KeyA','KeyD','ShiftLeft','ShiftRight','KeyE'].includes(e.code)){
        if(e.code==='Escape')xr.leave()
        return
      }
      if(e.code==='KeyV'&&!landing){if(!e.repeat)cameraMode();e.preventDefault();return}
      if (landing) {
        skipIntro()
        if (
          !['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)
        ) {
          e.preventDefault()
          return
        }
      }
      const k = e.code
      if (
        [
          'Space',
          'ArrowUp',
          'ArrowDown',
          'ArrowRight',
          'ArrowLeft',
          'KeyW',
          'KeyS',
          'KeyA',
          'KeyD',
          'KeyE',
          'KeyR',
          'KeyM',
          'Escape',
          'ShiftLeft',
          'ShiftRight',
        ].includes(k)
      ) {
        e.preventDefault()
        if (e.repeat) return
        mix.unlock()
        panel.classList.remove('needTap')
        hold.add(k)
        if (k === 'Space') jump()
        if (k === 'KeyE') xr?.live?xrUse():interact()
        if (k === 'KeyR') recenter()
        if (k === 'KeyM') chart()
        if (k === 'Escape') options()
      }
    })
    bind(window, 'keyup', (e) => hold.delete(e.code))
    bind(window, 'blur', () => {
      release()
      if (ready && !modal.open && !enter && !xr?.live && !xr?.pending && !atlas?.active) options()
    })
    bind(document, 'visibilitychange', () => {
      if(xr?.live||xr?.pending)return
      if (document.hidden) {
        release()
        mix.pause(true)
        storePos()
      } else if (!paused) mix.pause(false)
    })
    bind(window, 'pagehide', storePos)
    let pilot,
      car,
      cam,
      scene,
      plumes = [],
      flakes,
      viewV = new T.Vector3(),
      lookV = new T.Vector3()
    const point = (i) =>
      i >= 7 ? Club.doors[i - 7] : i < 3 ? sites[i] : i === 3 ? [st.cx, st.cz] : surveys[i - 4]
    const name = (i) =>
      i >= 7
        ? [Logbook.club, 'Игровая комната', 'Галерея'][i - 7]
        : i === 0 && S.six
          ? 'Ангар МОБОТ'
          : i < 3
            ? names[i]
            : i === 3
              ? 'Ровер'
              : 'Датчик ' + (i - 3)
    const color = (i) =>
      i >= 7 ? ['#ffd569', '#78ffce', '#ffb1fd'][i - 7] : i < 3 ? sites[i][2] : i === 3 ? '#ffba59' : '#67f4fd'
    const active = (i) =>
      (i === 0 && S.six) ||
      i >= 7 ||
      (i < 3
        ? Outpost.open() || (S.six && (!S.sequence || S.sequence.indexOf('ИПД'[i]) <= total())) || (!S.done[i] && (!S.sequence || S.sequence[total()] === 'ИПД'[i]))
        : i === 3
          ? !st.riding
          : !st.scans[i - 4])
    const iconFor = (i) =>
      i >= 7
        ? ['help', 'grid', 'palette'][i - 7]
        : i === 3
          ? 'truck'
          : i > 3
            ? 'scan'
            : i === 1 && S.six
              ? 'math'
              : glyph[i]
    function closest(start, count) {
      let k = -1,
        d = Infinity
      for (let j = start; j < start + count; j++)
        if (active(j)) {
          let len = distance(...point(j))
          if (len < d) {
            k = j
            d = len
          }
        }
      return k
    }
    function inView(i) {
      const [x, z] = point(i)
      return Math.abs(turn(st.look, atan2(x - st.x, st.z - z))) < 0.67 && st.tilt < 0.95
    }
    function refreshTarget() {
      const lab = closest(0, 3),
        scan = closest(4, 3)
      if (chosen < 0 || !active(chosen)) {
        let next = closest(S.six ? 1 : 0, S.six ? 2 : 3)
        const task = S.six && Logbook.next()
        if (task && active(task>>1)) next=task>>1
        chosen = S.six && (task || !st.riding)
          ? (next >= 0 ? next : 8)
          : !st.scans.some(Boolean) && !st.drove && !st.riding && total() === 0
            ? 3
            : !st.scans.some(Boolean) && total() === 0
              ? scan
              : next >= 0
                ? next
                : scan >= 0
                  ? scan
                  : 7
      }
      if (st.toArcade) chosen = st.riding || byDoor(st) ? 8 : 3
      st.goal = chosen
      const labClose = lab >= 0 && distance(...sites[lab]) < (st.riding ? 5.3 : 3.64)
      const entrance = closest(7, 3),
        atClub = distance(...point(entrance)) < (st.riding ? 5.3 : 3.64)
      const atScan = scan >= 0 && distance(...point(scan)) < (st.riding ? 5.05 : 2.79)
      const atCar = !st.riding && distance(st.cx, st.cz) < 3.81
      if (st.riding) {
        const inBay = distance(...point(8))<5.3
        if (!inBay) st.parked=false
        if (inBay && st.drove) st.parked=true
      }
      near = atCar && chosen===3 ? 'ride' : labClose
        ? 'lab'
        : atClub && !(entrance===8 && chosen===3)
          ? 'club'
          : atScan && !st.riding
            ? 'scan'
            : atCar
              ? 'ride'
              : st.riding
                ? 'exit'
                : ''
      candidate =
        near === 'lab'
          ? lab
          : near === 'club'
            ? entrance
            : near === 'scan'
              ? scan
              : near === 'ride'
                ? 3
                : chosen
      return (
        (near === 'lab' && lab === chosen) ||
        (atClub && chosen === entrance) ||
        (atScan && scan === chosen) ||
        (atCar && chosen === 3)
      )
    }
    function map(canvas, big = false) {
      const g = canvas.getContext('2d'),
        W = canvas.width,
        H = canvas.height,
        [x, z] = xy()
      g.clearRect(0, 0, W, H)
      g.save()
      g.translate(W * 0.5, H * 0.5)
      if (!big) {
        g.beginPath()
        g.arc(0, 0, W * 0.484, 0, tau)
        g.clip()
      }
      g.fillStyle = '#091727df'
      g.fillRect(-W / 2, -H / 2, W, H)
      const f = big ? 3.76 : 3.18,
        angle = big ? 0 : st.look,
        c = cos(angle),
        s = sin(angle)
      const proj = (a, b) => {
        const X = a - (big ? 0 : x),
          Z = b - (big ? -7 : z)
        return [(big ? 6.6 : f) * (X * c + Z * s), f * (Z * c - X * s)]
      }
      function stroke(a, b, u, v, width, col) {
        g.beginPath()
        g.moveTo(a, b)
        g.lineTo(u, v)
        g.strokeStyle = col
        g.lineWidth = width
        g.stroke()
      }
      for (let k = -120; k <= 120; k += 10) {
        stroke(...proj(-120, k), ...proj(120, k), 1, '#9abddb22')
        stroke(...proj(k, -120), ...proj(k, 120), 1, '#9abddb22')
      }
      g.lineCap = 'round'
      for (const [a, b, c, d] of lanes) {
        stroke(...proj(a, b), ...proj(c, d), 17, '#7692a585')
        stroke(...proj(a, b), ...proj(c, d), 2, '#c2dcf254')
      }
      if (route?.path?.length && !route.arrived) {
        let prev = [x, z]
        for (const p of route.path) {
          stroke(...proj(...prev), ...proj(...p), big ? 3 : 5, '#6beaf4')
          prev = p
        }
        if (route.pos) {
          let [u, v] = proj(...route.pos)
          g.fillStyle = '#73ffff'
          g.beginPath()
          g.arc(u, v, 7, 0, tau)
          g.fill()
        }
      }
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      if (base?.sign && !big) {
        const [sx, sz] = proj(7.8, 5.4)
        const size = big ? 27 : 22
        g.fillStyle = '#f8e7ce'
        g.fillRect(sx - size / 2 - 2, sz - size / 2 - 2, size + 4, size + 4)
        g.drawImage(base.sign.image, sx - size / 2, sz - size / 2, size, size)
      }
      if (big) {
        let [u,v] = proj(0,16)
        g.font='bold 18px Arial'
        g.fillStyle='#ffb96e'
        g.textAlign='left'
        g.fillText('Главная база',u+16,v+30)
        g.textAlign='center'
        canvas.bases=[]
      }
      for (let j = 0; j < 10; j++) {
        if (!active(j) && j > 2) continue
        let [a, b] = proj(...point(j)),
          f2 = !big ? Math.max(1, hypot(a, b) / 161) : 1
        a /= f2
        b /= f2
        g.beginPath()
        g.arc(a, b, j < 3 || j >= 7 ? 17 : 10, 0, tau)
        g.fillStyle = active(j) ? color(j) : '#7a9e91'
        g.fill()
        if (S.six && (j<3 || j>=7)) {
          const state = Logbook.station(j)
          if (state.value) {
            g.strokeStyle='#72ffbe'
            g.lineWidth=4
            g.beginPath()
            g.arc(a,b,21,-pi/2,tau*state.value/state.max-pi/2)
            g.stroke()
          }
        }
        if (j < 3 || j >= 7) {
          g.font = 'bold 23px Arial'
          g.fillStyle = '#08111b'
          g.fillText(
            j >= 7
              ? ['?', 'И', 'Г'][j - 7]
              : j === 0 && S.six
                ? 'М'
                : (S.six ? Logbook.station(j).ready : Outpost.open() ? base.state.ok[j] : S.done[j])
                  ? '✓'
                  : j + (S.six ? 0 : 1),
            a,
            b + 1,
          )
        }
        if (big) {
          const left = [0, 4, 9, 8].includes(j)
          const center = j === 1 || j === 7
          let label = name(j)
          if (j === 0 && S.six) label = 'МОБОТ'
          if (j === 8) label = 'Игровая'
          if (j === 7) label = Logbook.club
          g.font = 'bold 18px Arial'
          g.save()
          g.textAlign = center ? 'center' : left ? 'right' : 'left'
          const width = g.measureText(label).width
          const dx = center ? 0 : left ? -23 : 23
          const tx = clamp(a + dx, -W / 2 + 8 + (left ? width : 0), W / 2 - 8 - (left ? 0 : width))
          const ty = clamp(b + (j === 7 ? -48 : center ? 35 : j === 3 ? -6 : 0), -H / 2 + 16, H / 2 - 16)
          g.lineWidth = 5
          g.strokeStyle = '#0c1727'
          if(j<3 || j>=7) {
            const l=tx-(center?width/2:left?width:0)
            canvas.bases.push({id:j,left:a-20,right:a+20,y:b},{id:j,left:l-5,right:l+width+5,y:ty})
          }
          g.strokeText(label, tx, ty)
          g.fillStyle = 'white'
          g.fillText(label, tx, ty)
          g.restore()
        }
      }
      if (!big) {
        g.font = 'bold 24px Arial'
        g.fillStyle = 'white'
        g.fillText('С', -s * 151, -c * 151)
      }
      g.translate(...proj(x, z))
      g.rotate((st.riding ? st.cyaw : st.yaw) - angle)
      g.beginPath()
      g.moveTo(0, -19)
      g.lineTo(-13, 13)
      g.lineTo(0, 8)
      g.lineTo(13, 13)
      g.closePath()
      g.lineWidth = 4
      g.strokeStyle = '#15222f'
      g.stroke()
      g.fillStyle = 'white'
      g.fill()
      g.restore()
    }

    const forward = (k) => (hold.has(k) ? 1 : 0)

    let animMove = 0,
      wheel = 0,
      aStamp = 0,
      spark = 0,
      phone = 0,
      cameraCar = st.riding ? 1 : 0
    function resolve(x, z, r, driving) {
      let blocked = false
      const repel = (a, b, min) => {
        const dx = x - a,
          dz = z - b,
          d = hypot(dx, dz)
        if (d < min) {
          x = a + min * (dx / (d || 1))
          z = b + min * (d ? dz / d : 1)
          blocked = true
        }
      }
      for (let o of w.obstacles) repel(o.x, o.z, o.r + r)
      if (!driving)
        for (let f of [-1.52, 0, 1.52]) repel(st.cx + sin(st.cyaw) * f, st.cz - cos(st.cyaw) * f, 1.845)
      let d = hypot(x, z)
      if (d > 64) {
        blocked = true
        x *= 64 / d
        z *= 64 / d
        if (grace <= 0) {
          radio('Граница радиосвязи. Вернись к базе.')
          grace = 3
        }
      }
      if (driving && blocked && abs(carV) > 4 && bump < 0.06) {
        bump = 0.23
        mix.cue('hit')
        carV *= 0.29
      }
      return [x, z]
    }
    function physics(dt) {
      let right = clamp(
        forward('KeyD') + forward('ArrowRight') - forward('KeyA') - forward('ArrowLeft') + joystick.x + (xr?.right||0),
        -1,
        1,
      )
      let north = clamp(
        forward('KeyW') + forward('ArrowUp') - forward('KeyS') - forward('ArrowDown') + joystick.y + (xr?.north||0),
        -1,
        1,
      )
      const mag = hypot(right, north)
      if (mag > 0.1 || hold.has('Space')) intro = 1
      manual -= dt
      grace -= dt
      hit *= exp(-7.1 * dt)
      brake9 *= exp(-7 * dt)
      bank9 *= exp(-5 * dt)
      bump *= exp(-9 * dt)
      if (enter) {
        enter.t += dt / 0.97
        let u = unit(enter.t),
          k = enter.exit ? 1 - u : u
        const { x, z, side, fromX, fromZ } = enter
        const near = easeIn(unit(k / 0.495)),
          mid = easeIn(unit((k - 0.48) / 0.419))
        st.x = ease(ease(enter.exit ? x : fromX, x, near), st.cx + side * 0.33 * cos(st.cyaw), mid)
        st.z = ease(ease(enter.exit ? z : fromZ, z, near), st.cz + side * 0.33 * sin(st.cyaw), mid)
        st.yaw = st.cyaw - (side * pi) / 2
        lift = mid * 0.68
        poseDoor = sin(pi * unit(k))
        invisible = k > 0.81
        stepCycle += dt * 8
        animMove = ease(animMove, 0.4, fade(13, dt))
        if (u >= 1) {
          st.riding = !enter.exit
          invisible = st.riding
          poseDoor = 0
          lift = 0
          if (st.riding) {
            st.drove = true
            mix.cue('start')
            st.look = st.cyaw
            st.tilt = 0.219
            if (st.toArcade) chosen = st.goal = 8
            else if (chosen === 3 || chosen < 0) chosen = st.scans.some(Boolean) ? closest(1, 2) : closest(4, 3)
            tell(st.toArcade?(small?'Джойстик вперёд! Я помогу с поворотами.':'Удерживай W. Я помогу с поворотами!'):'За мной! Выбрать другую цель можно на карте.')
          } else {
            st.x = x
            st.z = z
            st.yaw = st.cyaw
            st.look = st.cyaw
            st.tilt = 0.191
          }
          enter = null
          storePos()
        }
        return
      }
      if (st.riding) {
        const brake = hold.has('Space')
        // Soft steering assistance while holding forward. A manual turn always takes priority.
        const target = route?.path?.[0]
        if (chosen===8 && target && north>.18 && abs(right)<.16 && !brake && !route.arrived) {
          const delta = turn(st.cyaw,atan2(target[0]-st.cx,st.cz-target[1]))
          right = clamp(delta*2.9,-1,1)
          north = Math.min(north, clamp(1-abs(delta),.18,1))
        }
        steer = ease(steer, right, fade(6, dt))
        const a = brake ? 0 : Math.abs(north) > 0.08 ? north : 0
        const limit = a < 0 ? 7 : 16.8
        const dest = limit * a
        const acc = brake
          ? 23
          : Math.sign(a) * carV < 0
            ? 12
            : a === 0
              ? 4.4
              : base.state.parts[0]?.d
                ? 7.8
                : 6.8
        throttle = ease(throttle, sign(dest - carV), fade(6, dt))
        carV += clamp(dest - carV, -acc * dt, acc * dt)
        st.cyaw += steer * (1.75 - abs(carV) * 0.033) * dt * clamp(carV / 2, -1, 1)
        const kit = base.state.parts[0]
        if (kit && abs(st.cx) < 1.34 && abs(st.cz + 7.5) < 2.5) {
          const toward = (st.cz + 7.5) * cos(st.cyaw) * carV > 0
          if (!base.state.ok[0] && toward && abs(st.cz + 7.5) > 1.91) {
            carV = 0
            if (rockHint < time) {
              rockHint = time + 6
              bump = 0.12
              mix.cue('hit')
              tell(
                (kit.gap < 15 ? 'Мал просвет.' : !kit.d ? 'Не хватает тяги.' : 'Превышен расход.') +
                  ' Сдай назад и объедь сбоку.',
              )
            }
          } else if (base.state.ok[0] && abs(st.cz + 7.5) < 0.45 && rockHint < time) {
            rockHint = time + 8
            mix.cue('sample')
            radio('Камень пройден. Просвет — ' + kit.gap + ' см.')
          }
        }
        carV = nav.park(dt, carV, a, st.cyaw, st.cx, st.cz)
        if (abs(carV) > 0.5) log.wheel = true
        const step = carV * dt
        ;[st.cx, st.cz] = resolve(st.cx + sin(st.cyaw) * step, st.cz - cos(st.cyaw) * step, 1.72, true)
        if (manual <= 0 && drag.id == null) {
          st.look += turn(st.look, st.cyaw) * fade(4.8, dt)
          st.tilt = ease(st.tilt, chosen===8 ? 0.22 - 0.154 * unit((17 - distance(...point(8))) / 11) : 0.222, fade(3.6, dt))
        }
        wheel += step
        animMove = 0
        if (abs(carV) > 1 && time - aStamp > 0.106) {
          aStamp = time
          for (let j of [-1.18, 1.18]) {
            let x = st.cx + j * cos(st.cyaw) - 1.57 * sin(st.cyaw),
              z = st.cz + j * sin(st.cyaw) + 1.57 * cos(st.cyaw)
            dust(x, z, abs(carV) > 8 ? 2 : 1)
          }
        }
      } else {
        const boost = xr?.run || hold.has('ShiftLeft') || hold.has('ShiftRight') || hypot(joystick.x, joystick.y) > 0.83
        const factor = mag > 0.12 ? (xr?.live ? (boost?3.8:1.65) : (boost ? 5.67 : 2.74)) / Math.max(1, mag) : 0
        const force = fade(lift > 0 ? 1.78 : mag > 0.1 ? 10 : 13, dt)
        const c = cos(st.look),
          s = sin(st.look)
        vx = ease(vx, (s * north + c * right) * factor, force)
        vz = ease(vz, (-c * north + s * right) * factor, force)
        const before = ground(st.x, st.z)
        const [x, z] = resolve(st.x + vx * dt, st.z + vz * dt, 0.277, false)
        const speed = hypot(x - st.x, z - st.z) / dt
        st.x = x
        st.z = z
        if (speed > 0.18) {
          const diff = turn(st.yaw, atan2(vx, -vz))
          bank9 = ease(bank9, clamp(diff * 2.64, -1, 1) * animMove, fade(14, dt))
          st.yaw += diff * fade(12.2, dt)
        }
        brake9 = Math.max(brake9, unit((animMove - speed / 5.67) * 2.1))
        if (!inVisor() && manual <= 0 && drag.id == null && north > 0.28 && Math.abs(right) < 0.08)
          st.tilt = ease(st.tilt, 0.191, fade(3, dt))
        if (lift > 0 || vy > 0) {
          lift += before - ground(x, z) + vy * dt - 0.5 * G * dt * dt
          vy -= G * dt
          if (lift <= 0) {
            lift = 0
            vy = 0
            mix.cue('land')
            dust(x, z, 6)
            hit = 1
            bump = 0.091
          }
        }
        animMove = ease(animMove, unit(speed / 5.67), fade(10, dt))
        if (lift === 0) {
          const cycle = stepCycle
          stepCycle += (speed * dt * tau) / (1.75 + unit(speed / 5.67) * 1.31)
          if (Math.floor(stepCycle / pi) !== Math.floor(cycle / pi) && speed > 0.4) {
            const r = Math.floor(stepCycle / pi) % 2 ? 0.141 : -0.141
            const reach = (0.358 + 0.037 * unit((speed - 2.7) / 3)) * unit(speed / 2.6)
            const xx = x + cos(st.yaw) * r + sin(st.yaw) * reach,
              zz = z + sin(st.yaw) * r - cos(st.yaw) * reach
            mix.cue('step', 0.66 + speed * 0.093, r * 1.9)
            dust(xx, zz, boost ? 2 : 1)
            printBoot(xx, zz, st.yaw)
          }
        }
      }
    }
    let invisible = st.riding,
      poseDoor = 0,
      prints = [],
      pidx = 0,
      spur = 0
    function printBoot(x, z, theta) {
      if (calm) return
      const o = prints[pidx++ % prints.length]
      o.userData.born = time
      o.material.opacity = 0.39
      o.visible = true
      o.position.set(x, ground(x, z) + 0.029, z)
      o.rotation.set(-pi / 2, 0, -theta)
    }
    function dust(x, z, n) {
      if (!ready || calm) return
      for (let i = 0; i < n; i++) {
        let o = plumes[spur++ % plumes.length],
          k = st.riding ? 0.66 : 0.32
        o.visible = true
        o.position.set(x + (Math.random() - 0.5) * k, ground(x, z) + 0.092, z + (Math.random() - 0.5) * k)
        o.userData = {
          t: 0,
          s: k * (0.71 + Math.random()),
          vx: Math.random() * 1.47 - 0.39,
          vz: (Math.random() - 0.5) * 1.4,
        }
      }
    }
    function effects(dt, x, z) {
      for (const o of prints) {
        if (!o.visible) continue
        const age = time - o.userData.born
        o.material.opacity = 0.39 * Math.pow(1 - clamp((age - 0.28) / 1.9, 0, 1), 1.35)
        if (age >= 2.18 || calm) o.visible = false
      }
      for (let o of plumes)
        if (o.visible) {
          let d = o.userData
          d.t += dt * 1.14
          if (d.t > 1) {
            o.visible = false
            continue
          }
          o.scale.setScalar(d.s * (1 + d.t * 4.5))
          o.material.opacity = 0.44 * (1 - d.t) ** 2
          o.position.x += d.vx * dt
          o.position.z += d.vz * dt
          o.position.y += dt * 0.36
        }
      flakes.visible = !calm
      flakes.position.set(x, 0, z)
      flakes.rotation.y = time * 0.012
    }
    function setupFx() {
      const dustMap = w.texture(128, 128, (g, W, H) => {
        for (let i = 0; i < 860; i++) {
          const a = Math.random() * tau,
            f = Math.random() * 49
          g.fillStyle = 'rgba(233,208,180,.08)'
          g.beginPath()
          g.arc(64 + cos(a) * f, 64 + sin(a) * f, Math.random() * 11 + 0.22, 0, tau)
          g.fill()
        }
      })
      for (let i = 0; i < 34; i++) {
        const o = new T.Sprite(
          w.track(
            new T.SpriteMaterial({
              map: dustMap,
              transparent: true,
              depthWrite: false,
              rotation: Math.random() * tau,
            }),
          ),
        )
        o.visible = false
        scene.add(o)
        plumes.push(o)
      }
      const map = w.texture(48, 84, (g, W, H) => {
        g.fillStyle = '#1b1815'
        for (let j = 2; j < 10; j++) g.fillRect(2, j * 8, 44, 5)
        g.fillRect(3, 2, 42, 9)
      })
      for (let j = 0; j < 6; j++) {
        let o = w.plate(scene, 0, 0, 0, 0.179, 0.315, map)
        o.material.opacity = 0.62
        o.visible = false
        prints.push(o)
      }
      const pts = []
      for (let i = 0; i < 215; i++) pts.push(w.rand() * 51 - 25, w.rand() * 12, w.rand() * 51 - 25)
      const geo = w.track(new T.BufferGeometry())
      geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
      flakes = new T.Points(
        geo,
        w.track(
          new T.PointsMaterial({
            color: '#ffd3a2',
            size: 0.036,
            transparent: true,
            depthWrite: false,
            opacity: 0.5,
            map: w.halo,
            blending: T.AdditiveBlending,
          }),
        ),
      )
      scene.add(flakes)
    }

    function tell(line) {
      radio('Искра  ·  ' + line)

      mix.cue('guide', 0.86, 0.51)
    }
    function skipIntro() {
      landing = false
      panel.classList.remove('landing7')
      $('#landing7')?.remove()
      base.capsule.set(10)
      hintAt = time + 13
      tell('Я Искра! Подойди, я покажу дорогу к пробам.')
    }
    function descent(t, dt) {
      base.capsule.set(t)
      const step = t < 2.53 ? 0 : t < 3.22 ? 1 : t < 5.21 ? 2 : 3
      if (cue !== step) {
        cue = step
        mix.cue(['descent', 'land', 'door', 'guide'][step], 1, -0.33)
        $('#landing7 h2').textContent = ['Перезапуск', 'Касание', 'Шлюз открыт', 'Иди за Искрой'][step]
        $('#landing7 p').textContent = [
          'На станции ждут исследователей и дизайнеров.',
          'Северный полюс Марса',
          'Искра, встречай пилота.',
          'Выбери занятие на карте или следуй за Искрой.',
        ][step]
      }
      if (t > 1.7 && t < 2.84) {
        for (const s of [-1, 1]) dust(s * 3 + sin(t * 11), 21 + cos(t * 4), 2)
      }
      const f = easeIn(unit((t - 3.28) / 2.38)),
        z = 20.31 - 4.31 * f
      pilot.root.visible = t > 3.13
      const ramp = unit((z - 16.94) / 3.34)
      pilot.root.position.set(-0.12, ease(ground(-0.12, z), base.capsule.y + 0.62, ramp), z)
      pilot.pose(t, f * 13.82, 0.49 * sin(pi * f), 0, 0, -0.28, 0, 0.21 * (1 - f))
      base.drone.root.visible = t > 3.19
      base.drone.follow(t, dt, -0.12, ground(-0.12, z) + ramp * 0.62, z, 0, false, false, true)
      if (t < 2.66) {
        const f = easeIn(unit(t / 2.66)),
          d = phone ? 1.45 : 1
        cam.position.set(-10 * d + f * 3, 5.9 + 2.7 * (1 - f), 23.7 - (14 - 4 * f) * d)
        cam.lookAt(0, 1.85 + 10 * (1 - unit(t / 2.55)) ** 2, 23.7)
        cam.fov = phone ? 55 : 48
      } else {
        const u = easeIn(unit((t - 2.66) / 0.86)),
          turn = easeIn(unit((t - 4.35) / 2.16))
        const a = (1 - turn) * 2.91,
          d = 6.92 - 3.28 * u + (phone ? 1.35 : 0) * (1 - turn)
        const py = pilot.root.position.y + 1.18
        cam.position.set(
          -0.12 + sin(a) * d + 0.45 * turn,
          py + 0.58 + 0.56 * turn + 0.36 * (1 - u),
          z + cos(a) * d,
        )
        cam.lookAt(-0.12 + 0.42 * turn, py, z - 0.1)
        cam.fov = phone ? 66 : 54
      }
      cam.updateProjectionMatrix()
      cam.updateMatrixWorld()
    }
    function draw(dt) {
      const [x, z] = xy(),
        y = ground(x, z),
        speed = st.riding ? abs(carV) : hypot(vx, vz),
        height = unit(lift * 3.51)
      effects(dt, x, z)
      const { cx, cz, cyaw } = st
      const c = cos(cyaw),
        s = sin(cyaw)
      const slope = (u, v) => ground(cx + u * c + v * s, cz + u * s - v * c)
      car.root.position.set(cx, ground(cx, cz), cz)
      car.root.rotation.order = 'YXZ'
      car.root.rotation.set(
        atan2(slope(0, 1.54) - slope(0, -1.54), 3.08),
        -cyaw,
        atan2(slope(1.2, 0) - slope(-1.2, 0), 2.4),
      )
      car.animate(wheel, steer, poseDoor, throttle, time)
      wheel = 0
      pilot.root.visible = !invisible && (!inVisor()||atlas.active)
      pilot.root.position.set(st.x, ground(st.x, st.z) + lift, st.z)
      pilot.root.rotation.y = -st.yaw
      const inspect =
        !st.riding &&
        !enter &&
        speed < 0.12 &&
        height === 0 &&
        (time < inspectTill || (!calm && time % 15 > 12.6))
      gaze = ease(gaze, inspect ? 1 : 0, fade(5.4, dt))
      pilot.pose(
        time,
        stepCycle,
        animMove,
        height,
        hit,
        clamp(turn(st.yaw, st.look), -0.66, 0.66),
        poseDoor,
        gaze,
        { vertical: vy, terrain: !enter, brake: brake9, bank: bank9, calm, night },
      )
      scanAge += dt
      beam9.update(time, scanAge, night, calm)
      cameraCar = ease(cameraCar, enter ? (enter.exit ? 1 - enter.t : enter.t) : st.riding ? 1 : 0, fade(6, dt))
      const vehicle = cameraCar
      intro = Math.min(1, intro + dt * 0.43)
      const entry = 1 - easeIn(intro)
      if(!inVisor()){
        const angle = st.look + entry * 1.96,
          dirX = sin(angle),
          dirZ = -cos(angle)
        const pivotX = vehicle === 1 ? cx : ease(st.x, cx, vehicle),
          pivotZ = ease(st.z, cz, vehicle)
        const spring = calm
          ? 0
          : sin(stepCycle * 2) * 0.012 * animMove * (1 - height) + bump * cos(time * 30) * 0.25
        const shoulder = (phone ? 0.164 : 0.49) * (1 - vehicle)
        const uX = pivotX + cos(angle) * shoulder,
          uZ = pivotZ + sin(angle) * shoulder
        const uY = ground(pivotX, pivotZ) + 1.236 + vehicle * 0.41 + lift * 0.64 + spring + entry * 0.215
        let len = (3.41 + vehicle * 4.42 - entry * 1.24 + speed * 0.052) * zoom
        const tilt = st.tilt - entry * 0.187
        const flat = cos(tilt),
          pitch = sin(tilt)
        // Sweep the chase camera back from the shoulder and stop in front of obstacles.
        for (let o of w.obstacles) {
          let dx = uX - o.x,
            dz = uZ - o.z,
            depth = dx * dirX + dz * dirZ,
            perp = dx * dirZ - dz * dirX
          let r = o.r + 0.26
          if (depth > 0 && depth < len * flat + r && abs(perp) < r)
            len = Math.min(len, Math.max(0.83, (depth - sqrtSafe(r * r - perp * perp) - 0.16) / flat))
        }
        if (!st.riding && !enter && vehicle < 0.06) {
          for (const f of [-1.34, 0, 1.34]) {
            const dx = uX - cx - s * f,
              dz = uZ - cz + c * f,
              depth = dx * dirX + dz * dirZ,
              across = dx * dirZ - dz * dirX
            if (depth > 0 && abs(across) < 1.6 && uY + pitch * depth < car.root.position.y + 2.64) {
              len = Math.min(len, Math.max(0.8, (depth - sqrtSafe(2.56 - across * across) - 0.12) / flat))
            }
          }
        }
        const X = uX - dirX * len * flat,
          Z = uZ - dirZ * len * flat
        cam.position.set(X, Math.max(ground(X, Z) + 0.31, uY + pitch * len), Z)
        cam.lookAt(uX, uY, uZ)
        if (!calm) cam.rotateZ(st.riding ? -0.013 * steer : 0.002 * sin(stepCycle) * animMove + bank9 * 0.017)
        cam.fov = ease(cam.fov, (phone ? 66 : 54) + Math.min(11, speed * 1.31) - entry * 7, fade(5, dt))
        cam.updateProjectionMatrix()
        cam.updateMatrixWorld()
      }else{
        cam.position.set(st.x,ground(st.x,st.z)+1.62+lift,st.z)
        cam.rotation.set(-st.tilt,-st.look,0,'YXZ')
        cam.fov=phone?80:73
        cam.updateProjectionMatrix()
        cam.updateMatrixWorld()
      }
      night = ease(night, +Outpost.night(), calm ? 1 : fade(2.2, dt))
      const robotSound = base.update(time, dt, { calm, night })
      if (landing) {
        descent(time, dt)
        if (time >= 6.55) skipIntro()
      } else {
        base.drone.root.visible = !enter
        const arrived = refreshTarget()
        if (!enter) route = nav.step(time, dt, [x, z], chosen, point(chosen), arrived, speed, calm)
        if (speed > 0.36) lastAction = time
        if (time > hintAt && time - lastAction > 6 && !enter && !arrived) {
          if (lastTip !== chosen) {
            tell('Я подожду! ' + (st.riding ? 'Поехали за мной.' : 'Подойди ко мне и пойдём дальше.'))
            lastTip = chosen
          }
          hintAt = time + 21
        }
        const [u, v] = point(candidate >= 0 ? candidate : 3)
        base.target(
          u,
          v,
          near && near !== 'exit' ? (near === 'lab' ? 1.96 : near === 'ride' ? 2.43 : 0.79) : 0,
          calm ? 0 : time,
          color(candidate >= 0 ? candidate : 3),
        )
        if (robotSound && base.delivery) {
          const p = base.delivery.platform.position
          const q = base.delivery.bot.position,
            dx = p.x + q.x - x,
            dz = p.z + q.z - z,
            dist = hypot(dx, dz)
          if (dist < 11)
            mix.cue(
              robotSound === 'online' || robotSound === 'hit' ? 'guide' : robotSound,
              0.82 * (1 - dist / 11),
              clamp((dx * cos(st.look) + dz * sin(st.look)) / Math.max(0.1, dist), -1, 1),
            )
        }
      }
      globe.tick(time,atlas.active)
      w.light(time, x, y, z, st.scans)
      if(xr.live){
        xr.position(y+lift)
        ren.render(scene,xr.camera)
      }else if(atlas.active){
        atlas.draw(time,dt)
        const density=scene.fog.density
        scene.fog.density=.0024
        ren.render(scene,atlas.camera)
        scene.fog.density=density
      }else ren.render(scene,cam)
      mix.tick(speed, st.riding, height, speed > 3.7)
      if (!landing && !atlas.active && !xr.live) headsUp(speed)
    }
    const sqrtSafe = (v) => Math.sqrt(Math.max(0, v))
    let nextDraw = -1,
      lastMode = '',
      pin = $('#pin')
    const degrees = ['С', 'СВ', 'В', 'ЮВ', 'Ю', 'ЮЗ', 'З', 'СЗ']
    const update = (selector, text) => {
      let e = $(selector)
      if (e.textContent !== text) e.textContent = text
    }
    function headsUp(speed) {
      if(eye.disabled!==!!(st.riding||enter||xr.pending))updateView()
      panel.classList.toggle('onMove', speed > 1.35)

      refreshTarget()
      const [x, z] = xy(),
        [a, b] = point(chosen)
      const m = Math.round(distance(a, b)),
        c = color(candidate)
      const align = near === 'scan' && !inView(candidate)
      const parkScan = st.riding && candidate >= 4 && candidate <= 6 && m < 5.35
      const mode = [
        align,
        st.toArcade,
        parkScan,
        st.riding,
        near,
        candidate,
        !!enter,
        lift > 0.03,
        st.scans.filter(Boolean).length,
      ].join()
      if (mode !== lastMode) {
        lastMode = mode
        panel.classList.toggle('riding', st.riding)
        panel.style.setProperty('--goal', c)
        $('#objIcon').innerHTML = ic(iconFor(candidate))
        update(
          '#task',
          near === 'lab'
            ? candidate === 0 && S.six
              ? 'Открыть ангар'
              : 'Войти в лабораторию'
            : near === 'club'
              ? candidate===7 ? Logbook.club : candidate===8 ? (canPlay()?'Включить компьютер':'Вернуться к роверу') : 'Войти · ' + name(candidate)
              : candidate >= 7
                ? name(candidate)
                : near === 'scan'
                  ? align
                    ? 'Наведи на датчик'
                    : 'Снять показания'
                  : near === 'ride'
                    ? 'Сесть в ровер'
                    : candidate === 3
                      ? 'За Искрой к роверу'
                      : candidate > 3
                        ? parkScan
                          ? 'Выйди из ровера'
                          : 'Найди датчик ' + (candidate - 3)
                        : name(candidate),
        )
        update(
          '#subtask',
          candidate < 3
            ? near === 'lab'
              ? name(candidate)
              : st.riding
                ? 'Подъедь к воротам'
                : 'Подойди к воротам'
            : candidate >= 7
              ? ['Вопросы · '+ (S.six?.club?.answers?.length||0)+' / 6', near==='club'?(canPlay()?'Игровая · ретро-ПК':'Игровая · только на ровере'):(small?'Держи джойстик вперёд':'Удерживай W · за Искрой'), 'Скульптура и лепка'][candidate - 7]
              : candidate === 3
                ? st.toArcade ? 'Едем в игровую' : 'Выбор маршрута на карте'
                : align
                  ? 'Поверни камеру или нажми E'
                  : parkScan
                    ? 'Подойди к огню пешком'
                    : 'Поиск льда · ' + st.scans.filter(Boolean).length + ' из 3',
        )
        pin.firstElementChild.innerHTML = ic(iconFor(candidate))
        $('#hop').innerHTML = ic(st.riding ? 'stop' : 'jump')
        $('#hop').setAttribute('aria-label', st.riding ? 'Тормоз' : 'Прыжок')
        const event = $('#eventHud')
        event.hidden = !near || !!enter || lift > 0.03
        event.innerHTML =
          '<kbd>E</kbd>' +
          ({
            club: candidate===8 ? (canPlay()?'Включить ПК':'К роверу') : candidate===7 ? 'Войти в клуб' : 'Войти · ' + name(candidate),
            exit: 'Выйти',
            ride: 'Сесть за руль',
            lab: 'Войти · ' + name(candidate),
            scan: align ? 'Навести камеру' : 'Снять показания',
          }[near] || '')
        $('#keyHud').innerHTML =
          (st.riding
            ? tip('W S', 'Газ / назад') +
              tip('A D', 'Руль') +
              tip('Пробел', 'Тормоз') +
              tip('E', 'Выйти') +
              tip('M', 'Карта')
            : shortcuts) + '<span>Тяни мышью для обзора</span>'
      }
      if (route?.pos) {
        const drone = base.drone.root
        const projection = viewV.copy(drone.position).project(cam)
        const behind = projection.z > 1 || projection.z < -1
        const side = behind
          ? sign(turn(st.look, atan2(drone.position.x - x, z - drone.position.z))) || 1
          : sign(projection.x)
        const off = behind || Math.abs(projection.x) > 0.86 || Math.abs(projection.y) > 0.83
        pin.hidden = !!enter || intro < 0.65 || route.arrived
        pin.classList.toggle('off', off)
        pin.style.left = (off ? 50 + side * Math.min(42,50-5500/Math.max(280,innerWidth)) : clamp(50 + projection.x * 50, 10, 90)) + '%'
        pin.style.top =
          (off ? 48 : clamp(50 - projection.y * 50 - (phone ? 5.9 : 7), phone ? 23 : 15, 68)) + '%'
        const rightSide=projection.x>.25
        const inset=small?(innerHeight<530?171:294):innerWidth<830?215:166
        const above=parseFloat(pin.style.top)*innerHeight/100
        const under=!off && rightSide && above<inset
        pin.classList.toggle('under17',under)
        if(under)pin.style.top=Math.min(innerHeight*.73,Math.max(inset,above+innerHeight*.07+82))+'px'
        pin.dataset.side = side > 0 ? 'right' : 'left'
        pin.setAttribute('aria-label', 'Найти Искру. ' + name(chosen) + ', ' + m + ' м')
        update('#pin b', off ? (side > 0 ? 'Искра ›' : '‹ Искра') : m + ' м')
      } else pin.hidden = true
      let flare = lookV.set(0.38, 0.102, -0.926).normalize().transformDirection(cam.matrixWorldInverse)
      const k = clamp((-flare.z - 0.795) * 4.7, 0, 1)
      $('#visorGlow').style.opacity = k * 0.63 * (1 - night)
      if (time < nextDraw) return
      nextDraw = time + 0.088
      map($('#radar'))
      let deg = ((((st.look * 180) / pi) % 360) + 360) % 360,
        nd = Math.round(deg / 45) % 8
      update('#bearing strong', degrees[nd] + '  ' + String(Math.round(deg) % 360).padStart(3, '0') + '°')
      $('#ticks').style.backgroundPositionX = -deg * 2 + 'px'
      update('#meters', st.scans.some(Boolean) ? st.scans.filter(Boolean).length + ' / 3  ДАТЧ.' : '')
      update('#speedHud', String(Math.round(speed * 3.6)).padStart(2, '0'))
      update(
        '#pilotName',
        st.riding ? 'РОВЕР  /  Р-07' : calls[S.avatar.name].toUpperCase() + '  /  УР. ' + level(),
      )
      update(
        '#zone',
        hypot(x,z-15)<10 ? 'ГЛАВНАЯ БАЗА' : hypot(x-38,z-4)<12 ? 'ИГРОВАЯ' : z < -26
          ? 'УЗЕЛ СВЯЗИ'
          : x < -22
            ? 'ЗАПАДНЫЙ СКЛОН'
            : x > 21
              ? 'ВОСТОЧНЫЙ КУПОЛ'
              : z > 21
                ? 'ЛЕДЯНОЕ ПЛАТО'
                : 'СЕВЕРНАЯ БАЗА',
      )
    }
    let ratio = 1,
      lowCount = 0
    function resize() {
      if (!cam || disposed || xr?.pending || xr?.live) return
      const width = panel.clientWidth,
        height = panel.clientHeight
      phone = width / height < 0.95
      ratio = Math.min(
        devicePixelRatio * (hd ? 1.15 : 1),
        hd ? 1.75 : 1.14,
        Math.sqrt((hd ? 2120000 : 880000) / (width * height)),
      )
      ren.setPixelRatio(ratio)
      ren.setSize(width, height, false)
      cam.aspect = width / height
      cam.updateProjectionMatrix()
      ren.shadowMap.enabled = hd
      if (ready) draw(0)
    }
    function loop(ms,xrFrame) {
      if (disposed || xr?.pending || !ready) return
      if (xr?.live && !xr.update(xrFrame)){prev=0;return}
      if (paused || modal.open || (document.hidden&&!xr.live)) {
        prev = 0
        return
      }
      let raw = prev ? (ms - prev) * 0.001 : 0.016,
        dt = Math.min(xr.live ? .05 : .146, Math.max(0,raw))
      prev = ms
      time += dt
      if (raw > 0.22 && time > 0.25 && ratio > 0.66) lowCount += 8
      else if (raw > 0.058 && time > 1.3 && ratio > 0.66) lowCount++
      if (lowCount > 14 && !xr.live) {
        lowCount = 0
        ratio = Math.max(0.64, ratio * (raw > 0.22 ? 0.58 : 0.81))
        ren.setPixelRatio(ratio)
        if (ratio < 0.8) {
          hd = false
          ren.shadowMap.enabled = false
        }
      }
      let n = landing || atlas.active ? 0 : dt
      while (n > 0.000001) {
        let d = Math.min(n, 1 / 90)
        physics(d)
        n -= d
      }
      draw(dt)
      if (time - spark > 4) {
        spark = time
        storePos()
      }
    }
    Promise.all(polarTextures.map((url) => new T.TextureLoader().loadAsync(url)))
      .then((maps) => {
        if (disposed) {
          maps.forEach((t) => t.dispose())
          return
        }
        tex = maps
        w = Basin.build(ren, tex, small)
        cam = w.cam
        scene = w.scene
        pilot = EVA.pilot(w, S.avatar)
        beam9 = Frontier.scanner(w, pilot)
        car = EVA.vehicle(w)
        base = Restart.build(w, car, pilot)
        Club.place(w)
        Pulse.road(w)
        if (S.six?.clay) Gallery.install(w)
        nav = Iskra.create(w, base.drone, st, tell)
        if (landing) {
          panel.classList.add('landing7')
          panel.insertAdjacentHTML(
            'beforeend',
            `<section id="landing7"><button id="skipLanding">Пропустить ${ic('right')}</button><div><small>ПОЛЮС–7   /   ВЫСАДКА</small><h2></h2><p></p></div></section>`,
          )
          $('#skipLanding').onclick = skipIntro
        }
        setupFx()
        bind(window, 'resize', resize)
        resize()
        ready = true
        if(!st.riding && !landing && !old && !S.sequence) radio('Нажми на глобус или иди за Искрой')
        setupViews()
        const opts=new URLSearchParams(location.search)
        if(opts.get('fp')==='1') cameraMode(true)
        if(opts.get('map3d')==='1') chart()
        if (st.toArcade && !st.riding && chosen === 3) tell('Подойди к роверу и садись за руль.')
        draw(0)
        ren.setAnimationLoop(loop)
        boot.classList.add('loaded')
        timer = setTimeout(() => {
          if (!disposed) boot.remove()
        }, 770)
      })
      .catch((e) => {
        console.error(e)
        fail()
      })
  }
  return { field, reset, trip, canPlay }
})()
actions.playWorld = () => go('world')
actions.toCamp = () => Polar.trip(-1)
if (
  new URLSearchParams(location.search).get('play') === '1' &&
  !new URLSearchParams(location.search).has('labs') && !new URLSearchParams(location.search).has('arcade')
)
  document.addEventListener('DOMContentLoaded', () => go('world'))
