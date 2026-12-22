// PULSE 07. Original winged drone, shared by the building, terminal and simulation.
const Pulse = (() => {
  const pixels = [
    '...o.........o...',
    '....m.......m....',
    '.....ttttttt.....',
    '...ttmmmmmmmtt...',
    't.mmmbbbbbbbmmm.t',
    'tmmbbbwooowbbbmmt',
    '.tmbbboowoobbbmt.',
    '..tmmbwooowbmmt..',
    '...dmmmbbbmmmd...',
    '..dd.dmmmmmd.dd..',
    '.o...dd...dd...o.',
    '.....o.....o.....',
  ]
  const colors = {m:'#29eac3',t:'#adfff0',b:'#14233f',w:'#fff4b0',o:'#ff7c32',d:'#1683a7'}
  function sprite(g,x,y,u,mode=0){
    const pal=mode===1?{...colors,m:'#ba82ff',d:'#684bce',t:'#ffd0fc'}:mode===2?{...colors,m:'#ff8136',o:'#66fcfe',d:'#cd394c',t:'#ffdd90'}:colors
    pixels.forEach((row,j)=>[...row].forEach((c,i)=>{
      if(c==='.')return
      g.fillStyle=pal[c]
      g.fillRect(Math.round(x+(i-8.5)*u),Math.round(y+(j-6)*u),Math.ceil(u),Math.ceil(u))
    }))
  }
  function monument(w,p){
    const {cyl,box,paint,label,gleam,group}=w
    const navy='#172342', plum='#583765', mint=paint('#4afad6',true),gold=paint('#ff9038',true)
    cyl(p,navy,0,1.75,0,3.05,4,'y',1,12)
    for(let j=0;j<12;j++){
      const q=group(p,0,0,0)
      q.rotation.y=j*Math.PI/6
      box(q,plum,0,1.63,2.97,1.49,3.6,.18,.05)
      box(q,navy,0,2.08,3.08,1.28,1.82,.09)
      for(let k=0;k<4;k++)box(q,k===0?mint:'#40608b',0,1.48+k*.37,3.135,1.1,.108,.04)
    }
    for(const [y,r,h,c] of [[.12,3.3,.33,navy],[.35,3.23,.055,mint],[3.26,3.34,.18,mint],[3.58,3.48,.5,navy],[3.86,3.36,.07,gold],[4,2.8,.2,plum],[4.24,1.25,.4,navy],[4.48,1.16,.09,mint]])
      cyl(p,c,0,y,0,r,h,'y',1,24)
    box(p,navy,0,1.54,3.12,2.82,3.35,.53,.15)
    for (const s of [-1,1]){
      box(p,'#274d62',s*.575,1.52,3.391,1.12,2.83,.048)
      box(p,mint,s*1.21,1.56,3.412,.074,3.06,.052)
      for(let j=0;j<3;j++)box(p,gold,s*(1.72+j*.34),3.62,2.91,.12,.38,.06)
    }
    label(p,0,3.55,3.55,3.31,.78,'ИГРОВАЯ','#102437','#75ffde')
    label(p,0,1.65,3.432,1.55,.45,S.six?.played?'ПАРТИЯ ✓':'Р–07','#19263d','#ffb64f')
    const u=.34
    pixels.forEach((row,j)=>[...row].forEach((c,i)=>{
      if(c==='.')return
      const depth = c==='o'||c==='w'?1.03:c==='b'?.84:.75
      box(p,['t','o','m','w'].includes(c)?paint(colors[c],true):colors[c],(i-8)*u,4.69+(11-j)*u,1.32,u*.99,u*.99,depth,.02)
    }))
    for(const x of [-1.02,1.02])box(p,navy,x,4.45,1.32,.14,.55,.18)
    gleam(p,0,3.2,3.63,'#4afad6',1.3)
    gleam(p,0,6.55,2,'#fe9d43',1.8)
    w.batch(p)
  }
  function road(w){
    const p=w.group(w.scene),cyan=w.paint('#63fce3',true),dark='#1c3041'
    for(let j=0;j<5;j++)for(let side of [-1,1]){
      const x=12+j*4.5+side*.57, z=9.6-j*.942+side*2.93, y=Basin.ground(x,z)
      w.box(p,dark,x,y+.18,z,.22,.56,.22)
      w.box(p,cyan,x,y+.47,z,.23,.089,.23)
      w.gleam(p,x,y+.53,z,'#47fcee',.65)
    }
    const q=w.group(p,10.2,Basin.ground(10.2,13.43),13.43)
    q.rotation.y=-1.48
    w.box(q,dark,0,1.05,0,.13,2.32,.12)
    w.box(q,dark,0,2.26,0,2.64,.85,.17,.075)
    w.label(q,0,2.27,.089,2.5,.72,'ИГРОВАЯ  ↑','#59ffdf','#152a46')
    w.batch(p)
  }
  function sky(g,t){
    const back=g.createLinearGradient(0,0,0,576)
    back.addColorStop(0,'#080d26');back.addColorStop(.64,'#331f53');back.addColorStop(1,'#a1385b')
    g.fillStyle=back;g.fillRect(0,0,960,576)
    for(let i=0;i<143;i++){
      const x=(i*331.73)%960,y=((i*i*123.4+i*53)+t*(.35+i%3))%576
      g.fillStyle=i%8?'#b8bfee9a':'#fff6cb'
      g.fillRect(x,y,i%8?2:4,3)
      if(!(i%12)){g.fillRect(x-4,y+1,12,2);g.fillRect(x+1,y-4,2,12)}
    }
    const disc=g.createLinearGradient(0,131,0,380)
    disc.addColorStop(0,'#ffb165');disc.addColorStop(.48,'#ec5562');disc.addColorStop(1,'#942e70')
    g.save()
    g.beginPath();g.arc(748,254,126,0,Math.PI*2);g.clip()
    g.fillStyle=disc;g.fillRect(620,124,258,260)
    for(let i=0;i<12;i++){g.fillStyle='#422047';g.fillRect(616,207+16*i,262,i+1)}
    g.restore()
    for(let l=0;l<=2;l++){
      for(let i=0;i<120;i++){
        const x=i*8,y=8*Math.round((390+l*43+32*Math.sin(i*.122+l*1.7)+13*Math.sin(i*.57+l*4)-Math.abs(60-i)*.6)/8)
        g.fillStyle=['#ca5774','#753964','#39234f'][l];g.fillRect(x,y,8,576-y)
        g.fillStyle=['#85395b','#48265c','#131733'][l];g.fillRect(x,y+8,8,576-y)
      }
    }
    g.strokeStyle='#994780';g.lineWidth=2
    for(let n=-10;n<=10;n++){g.beginPath();g.moveTo(480+n*22,490);g.lineTo(480+n*105,576);g.stroke()}
    for(let i=0;i<6;i++)g.fillRect(0,490+i*i*4,960,2)
  }
  function cover(c){
    const g=c.getContext('2d')
    g.save();g.scale(c.width/960,c.height/576);sky(g,0);sprite(g,471,294,30);g.restore()
  }

  function start({zone, on, stop, won, menu}) {
    const audio=suitAudio(), C=ArenaCore, state=C.orbit()
    const moves=[], keys=new Set(), sparks=[]
    let frame,mode='ready', aim=120, prev=0, balance=0, down=null, flash=0, closed=false
    zone.classList.add('terminal13')
    zone.innerHTML=`<div class="desk13">
      <div class="crt13">
        <div class="plastic13"><span><i></i> СЕВЕР <b>07</b></span><em></em><span id="led13">ПИТАНИЕ</span></div>
        <div class="tube13"><canvas id="sky13" width="960" height="576" aria-label="Корабль защищает станцию. Двигайся влево и вправо."></canvas>
          <div id="intro13"><h1>Космический<br><b>захватчик</b></h1><p>Защити базу от трёх волн.<br>Корабль стреляет сам.</p>
            <button id="begin13">▶ Старт</button></div>
          <button id="resume13" hidden>▶ Продолжить</button>
        </div>
        <div class="bezel13"><span></span><b>ПОЛЮС • МК–86</b><button id="sound13" aria-label="Звук"></button><button id="pause13" aria-label="Пауза" disabled>Ⅱ</button></div>
      </div>
      <div class="base13"></div>
      <div class="ctrl13"><button data-steer="-1" aria-label="Влево">◀</button><button data-steer="1" aria-label="Вправо">▶</button>
        <div>Веди пальцем по экрану<br>или нажимай ← и →</div>
        <button id="shelf13">${ic('gamepad')} Другие игры</button></div>
    </div>`
    const canvas=$('#sky13'),g=canvas.getContext('2d')
    // Retain the static mountains and rasterize each sprite only once.
    const layer = (w,h,draw) => {
      const c=document.createElement('canvas')
      c.width=w;c.height=h;draw(c.getContext('2d'))
      return c
    }
    const panorama=layer(960,576,b=>sky(b,0))
    const foes=[0,1,2].map(i=>layer(170,120,b=>sprite(b,85,60,10,i)))
    g.imageSmoothingEnabled=false
    const label=(s,x,y,size,c='#c4fde5',align='left')=>{
      g.font='bold '+size+'px monospace';g.textAlign=align;g.fillStyle=c;g.fillText(s,x,y)
    }
    function paint(t) {
      g.drawImage(panorama,0,0)
      g.fillStyle='#fcffcd'
      for(let i=0;i<20;i++)g.fillRect(23+i*47,(108*i+t*1.6)%515,2,4)
      if(mode==='ready'){
        g.drawImage(foes[0],545,126+Math.round(Math.sin(t*.09)*7),340,240)
        for(let i=0;i<3;i++) {
          g.fillStyle='#8affdc'
          g.fillRect(630+i*78,397+((i*19+t*2)%80),8,33)
        }
        return
      }
      g.fillStyle='#08152766';g.fillRect(0,0,960,576)
      for (const e of state.swarm) {
        const w=e.boss?119:85, h=e.boss?84:60
        g.drawImage(foes[e.boss?2:e.id%2],Math.round(e.x*4-w/2),Math.round(e.y*4-h/2),w,h)
      }
      for(const b of state.bolts){
        g.fillStyle='#81ffee';g.fillRect(b.x*4-4,b.y*4-14,8,26)
        g.fillStyle='#fff';g.fillRect(b.x*4-2,b.y*4-12,4,19)
      }
      sparks.forEach(a=>{g.fillStyle=a.c;g.fillRect(a.x,a.y,a.age/2+1,a.age/2+1)})
      g.fillStyle=flash?'#ff6a6f':'#5affdc';g.fillRect(0,515,960,3)
      const x=state.x*4
      for(const side of [-1,1]){
        g.fillStyle='#6787e8';g.fillRect(x+side*26-12,525,24,20)
        g.fillStyle='#f0f8ff';g.fillRect(x+side*18-9,512,18,25)
        g.fillStyle='#ff8136';g.fillRect(x+side*30-4,518,8,14)
        g.fillStyle='#79ffee';g.fillRect(x+side*15-4,541,8,13+state.t%4*3)
      }
      g.fillStyle='#fdfaff';g.fillRect(x-12,502,24,36);g.fillRect(x-6,491,12,20)
      g.fillStyle='#283377';g.fillRect(x-6,514,12,16)
      g.fillStyle='#0a162ced';g.fillRect(0,0,960,53)
      label('ВОЛНА '+(1+Math.min(2,Math.floor(state.t/336)))+'/3',25,38,32)
      label(('0000'+state.points).slice(-5),480,39,38,'#ffd999','center')
      for(let i=0;i<4;i++){
        g.fillStyle=i<state.shield?flash?'#ff8364':'#66f4d3':'#48344c'
        g.fillRect(772+i*42,16,34,21)
      }
      if(flash){g.strokeStyle='#ff694a';g.lineWidth=12;g.strokeRect(0,0,960,576)}
    }
    function effect(e,what){
      if(what==='miss') flash=5
      audio.cue(what==='miss'?'hit':what==='hit'?'step':'ping',.42)
      if(reduce)return
      for(let i=0;i<14;i++)sparks.push({x:e.x*4,y:e.y*4,dx:Math.cos(i*7)*7,dy:Math.sin(i*7)*7,age:12,c:i%2?'#fdb65e':'#9fefea'})
    }
    function step(){
      if(keys.size) aim=clamp(state.x+((keys.has(1)?1:0)-(keys.has(-1)?1:0))*6,11,229)
      const k=Math.floor(state.t/3)
      moves[k]=(moves[k]||0)+(aim<<(8*(state.t%3)))
      for(let i=sparks.length-1;i>=0;i--){const a=sparks[i];a.x+=a.dx;a.y+=a.dy;if(--a.age<=0)sparks.splice(i,1)}
      if(flash)flash--
      C.pulse(state,aim,effect)
    }
    let lastArt=0
    function tick(now){
      if(closed||mode==='pause')return
      const dt=prev?Math.min(125,now-prev):0
      prev=now
      if(mode==='run'){
        const before=state.t
        balance+=dt
        while(balance>=1000/24 && !state.over){step();balance-=1000/24}
        if (before!==state.t || !state.t) paint(state.t)
        if(state.over){
          mode='end'
          if(S.six){S.six.played=true;save()}
          won(state.shield?'База защищена!':'Щит разряжен',moves)
          return
        }
      }else if(mode==='ready' && (now===0 || now-lastArt>45)){
        paint(reduce?0:now/45)
        lastArt=now
      }
      if(!reduce||mode==='run')frame=requestAnimationFrame(tick)
    }
    function run(){
      if(!['ready','pause'].includes(mode))return
      mode='run';prev=0;audio.unlock();audio.cue('link')
      $('#intro13').hidden=true;$('#resume13').hidden=true;$('#pause13').disabled=false
      $('#pause13').setAttribute('aria-label','Пауза')
      cancelAnimationFrame(frame)
      frame=requestAnimationFrame(tick)
    }
    function pause(){
      if(mode!=='run')return
      mode='pause';keys.clear();down=null
      cancelAnimationFrame(frame);$('#resume13').hidden=false
      $('#pause13').setAttribute('aria-label','Продолжить')
    }
    const toggle=()=>mode==='run'?pause():run()
    const sound=()=>{$('#sound13').innerHTML=ic(audio.enabled()?'sound':'muted');$('#sound13').setAttribute('aria-pressed',!!audio.enabled())}
    sound()
    $('#sound13').onclick=()=>{audio.toggle();sound()}
    $('#shelf13').onclick=menu
    $('#begin13').onclick=$('#resume13').onclick=run
    $('#pause13').onclick=toggle
    on(window,'blur',pause)
    on(document,'visibilitychange',()=>{if(document.hidden)pause()})
    const side=code=>['ArrowLeft','KeyA'].includes(code)?-1:['ArrowRight','KeyD'].includes(code)?1:0
    on(window,'keydown',e=>{
      if(mode==='end'||e.altKey||e.ctrlKey)return
      if(e.code==='Space'||e.code==='KeyP'){e.preventDefault();if(!e.repeat)toggle()}
      const dir=side(e.code)
      if(dir){e.preventDefault();if(mode==='run')keys.add(dir)}
    })
    on(window,'keyup',e=>{if(side(e.code)){keys.delete(side(e.code));if(!keys.size)aim=state.x}})
    const steer=e=>{
      const box=canvas.getBoundingClientRect()
      aim=clamp(Math.round(240*(e.clientX-box.left)/box.width),11,229)
    }
    on(canvas,'pointerdown',e=>{if(mode==='run'){down=e.pointerId;canvas.setPointerCapture(down);steer(e)}})
    on(canvas,'pointermove',e=>{if(mode==='run'&&(e.pointerId===down||e.pointerType==='mouse'))steer(e)})
    on(canvas,'lostpointercapture',()=>down=null)
    for(const b of $$('[data-steer]')){
      const dir=+b.dataset.steer
      on(b,'pointerdown',e=>{b.setPointerCapture(e.pointerId);if(mode==='run')keys.add(dir)})
      on(b,'lostpointercapture',()=>{keys.delete(dir);aim=state.x})
    }
    stop(()=>{closed=true;cancelAnimationFrame(frame);audio.dispose()})
    tick(0)
  }
  return { start, cover, road, sprite, monument }
})()

