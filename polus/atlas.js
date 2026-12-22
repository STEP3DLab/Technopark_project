// The navigator uses the actual Mars scene and a bird's-eye camera. The DOM
// buttons are projected from world anchors for large touch targets and Tab.
const MarsAtlas = (() => {
  const T=THREE
  const bases=[1,2,7,0,9,8]
  const short=['МОБОТ','Математика','Дизайн','','','','','Клуб','Игровая','Галерея']
  const colors=['#ffb678','#74e9ff','#dfafff','','','','','#ffd967','#63ffcb','#ffaddb']
  const markup=()=>`<section id="atlas17" hidden aria-label="Обзор марсианских баз">
    <header><button id="land17">${ic('back')} На поверхность</button>
    <strong>ПОЛЮС–7　/　ОБЗОР БАЗ</strong><button id="flat17">${ic('map')} Схема</button></header>
    <div id="anchors17">${bases.map(i=>`<button data-loc="${i}" style="--loc:${colors[i]}"><i></i>${short[i]}</button>`).join('')}</div>
    <div id="trip17"><div><small id="range17"></small><b id="label17"></b></div>
      <button id="visit17"></button><button id="also17"></button><button id="track17"></button></div>
  </section>`
  function create({scene,screen,state,point,name,active,xy,select,visit,back,flat,calm}){
    const group=new T.Group()
    scene.add(group)
    group.visible=false
    const camera=new T.OrthographicCamera(-60,60,40,-40,.2,420)
    const roots=[], v=new T.Vector3()
    const panel=$('#atlas17'), pins=$$('[data-loc]'), controls=$('#trip17')
    const mat=c=>new T.MeshBasicMaterial({color:c,transparent:true,side:T.DoubleSide,fog:false,
      depthWrite:false,opacity:.78})
    const geo=new T.RingGeometry(1.02,1.08,48)
    const disc=new T.CylinderGeometry(.1,.1,1,8)
    const ground=Basin.ground
    const pointAt=(i)=>{
      if(i<3)return point(i)
      return [[-14.5,-10.5],[38,4.2],[-11,24]][i-7]
    }
    let selected=1, targets=[], yaw=0, easeIn=1
    function ring(parent,m,r,h){
      const mesh=new T.Mesh(geo,m)
      mesh.rotation.x=-Math.PI/2;mesh.scale.setScalar(r);mesh.position.y=h
      parent.add(mesh)
      return mesh
    }
    for (const i of bases){
      const [x,z]=pointAt(i)
      const station=new T.Group()
      station.position.set(x,ground(x,z),z)
      group.add(station)
      const m=mat(colors[i])
      const fixed=ring(station,m,7.25,.42)
      const pulse=ring(station,m,7.4,.56)
      const beam=new T.Mesh(disc,m)
      beam.position.y=6;beam.scale.set(1,12,1)
      station.add(beam)
      roots.push({i,station,m,fixed,pulse,beam})
    }
    const trail=new T.Line(new T.BufferGeometry(),new T.LineDashedMaterial({
      color:0xffcb88,dashSize:1.4,gapSize:.8,depthTest:false,fog:false,transparent:true,opacity:.87
    }))
    trail.frustumCulled=false;trail.renderOrder=22
    group.add(trail)
    const dot=new T.Mesh(new T.SphereGeometry(.94,14,9),mat('#ffffff'))
    dot.material.depthTest=false;dot.renderOrder=24
    group.add(dot)
    function pick(i){
      if(!bases.includes(i)||!active(i))return
      selected=i
      const [x,z]=xy(),[a,b]=point(i)
      let distance=0
      const route=[new T.Vector3(x,ground(x,z)+1,z)]
      if(i===8&&!state.riding&&(!state.parked||Math.hypot(state.cx-a,state.cz-b)>=5.31))route.push(new T.Vector3(state.cx,2,state.cz))
      route.push(new T.Vector3(a,ground(a,b)+1,b))
      dot.position.copy(route[0])
      const line=[]
      for(let k=1;k<route.length;k++){
        distance+=Math.hypot(route[k].x-route[k-1].x,route[k].z-route[k-1].z)
        for(let j=k===1?0:1;j<=24;j++){
          const p=route[k-1].clone().lerp(route[k],j/24)
          p.y+=Math.sin(Math.PI*j/24)*5
          line.push(p)
        }
      }
      trail.geometry.dispose()
      trail.geometry=new T.BufferGeometry().setFromPoints(line)
      trail.computeLineDistances()
      trail.material.color.set(colors[i])
      controls.style.setProperty('--loc',colors[i])
      $('#range17').textContent=(i===8?'На ровере':'До входа')+' · '+Math.round(distance)+' м'
      $('#label17').textContent=name(i)
      const quick=$('#visit17')
      quick.hidden=i===8
      const alt=$('#also17')
      const pair=(i===1||i===2)&&S.six&&!Outpost.open()&&['lab','hub','choice','result'].includes(S.stage)
      const title=t=>[null,null,'Тетрадь','Ряды','Логотип','Интерьер'][t]+(S.six.complete[t]?' ✓':'')
      quick.textContent=pair?title(2*i):'Открыть'
      alt.hidden=!pair
      alt.textContent=pair?title(i*2+1):''
      controls.classList.toggle('pair17',!!pair)
      $('#track17').innerHTML=ic(i===8?'truck':'nav16')+(i===8?'К игровой':'За Искрой')
      for(const p of pins){
        const j=+p.dataset.loc
        p.disabled=!active(j)
        p.setAttribute('aria-pressed',j===i)
        p.setAttribute('aria-label',name(j)+(active(j)?'':' · пока закрыто'))
      }
    }
    function open(i){
      easeIn=calm()?1:0
      group.visible=true;panel.hidden=false
      $('#expanse').classList.add('survey17')
      pick(bases.includes(i)&&active(i)?i:bases.find(active))
      $('#land17').focus({preventScroll:true})
    }
    function close(){
      group.visible=false;panel.hidden=true
      $('#expanse').classList.remove('survey17')
    }
    function draw(time,dt){
      const W=screen.clientWidth,H=screen.clientHeight,por=H>W,compact=H<490
      const ratio=W/Math.max(H,1)
      easeIn=Math.min(1,easeIn+dt*1.75)
      const zoom=1-(1-easeIn)**3*.11
      const width=Math.max(por?104:107,(compact?116:por?96:92)*ratio)*zoom
      camera.left=-width/2;camera.right=width/2
      camera.top=width/(2*ratio);camera.bottom=-camera.top
      camera.updateProjectionMatrix()
      const targetZ=por?-4:compact?-9:-6
      const offset=calm()?0:Math.sin(time*.21)*.046
      yaw+=(offset-yaw)*(1-Math.exp(-2*dt))
      camera.position.set(Math.sin(yaw)*73,94,targetZ+Math.cos(yaw)*73)
      camera.lookAt(0,0,targetZ)
      camera.updateMatrixWorld(true)
      targets=[]
      roots.forEach(({station,i,m,fixed,pulse,beam},j)=>{
        const hot=i===selected
        m.opacity=hot ? .96 : active(i) ? .62 : .15
        pulse.visible=beam.visible=hot
        pulse.scale.setScalar(8+(calm()?0:.88*Math.sin(3*time)))
        pulse.position.y=1.35+(calm()?0:.48*Math.cos(3*time))
        const at=(height)=>{
          v.copy(station.position);v.y+=height;v.project(camera)
          return [(1+v.x)*W/2,(1-v.y)*H/2]
        }
        const [x,y]=at(2)
        targets.push({x,y,i})
        const el=pins[j], half=el.offsetWidth*.5
        const anchor=at(i===7?-6:i===9?0:9)
        const ax=i===7&&por?W*.44:anchor[0]
        const ay=anchor[1]+(i===7?14:0)
        el.style.left=Math.round(Math.max(half+6,Math.min(W-half-6,ax)))+'px'
        el.style.top=Math.round(Math.max(compact?63:87,Math.min(H-(por?152:compact?80:112),ay)))+'px'
      })
    }
    function locate(e){
      const rect=screen.getBoundingClientRect()
      let nearest=Infinity,k
      for(const {x,y,i} of targets){
        const d=Math.hypot(e.clientX-rect.left-x,e.clientY-rect.top-y)
        if(active(i)&&d<nearest){nearest=d;k=i}
      }
      if(nearest<Math.max(42,Math.min(rect.width,rect.height)*.11))pick(k)
    }
    for(const p of pins)p.onclick=()=>pick(+p.dataset.loc)
    $('#track17').onclick=()=>select(selected)
    $('#visit17').onclick=()=>visit(selected,false)
    $('#also17').onclick=()=>visit(selected,true)
    $('#flat17').onclick=flat
    $('#land17').onclick=back
    function key(e){
      if(e.code==='Escape'||e.code==='KeyM'){e.preventDefault();back()}
      else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){
        e.preventDefault()
        const ids=bases.filter(active)
        pick(ids[(ids.indexOf(selected)+ids.length+(['ArrowLeft','ArrowUp'].includes(e.code)?-1:1))%ids.length])
        $('#track17').focus({preventScroll:true})
      }
    }
    function dispose(){
      geo.dispose();disc.dispose()
      for(const r of roots)r.m.dispose()
      for(const m of [trail,dot]){m.material.dispose();m.geometry.dispose()}
      scene.remove(group)
    }
    return {open,close,draw,camera,locate,key,dispose,get active(){return group.visible}}
  }
  // The cartography console is part of the terrain and shares its resources.
  function consoleAtCamp(w,calm) {
    const x=-Math.min(2.71,Math.max(1.27,w.cam.aspect*3.06)),z=12.27
    const unit=w.group(w.scene,x,Basin.ground(x,z),z)
    unit.name='Обзор баз'
    const blue=w.paint(0x65faff,true),amber=w.paint(0xff9450,true)
    const deck=0x1d2735
    w.shade(unit,0,.025,0,1.65,1.42)
    w.cyl(unit,deck,0,.1,0,.46,.2,'y',.8,8)
    w.cyl(unit,0xe2e9ee,0,.28,0,.28,.27,'y',.85,8)
    w.cyl(unit,deck,0,.44,0,.33,.13,'y',1.25,12)
    w.cyl(unit,blue,0,.51,0,.373,.018,'y',1,24)
    w.cyl(unit,0x152e44,0,.526,0,.325,.021)
    w.gleam(unit,0,.56,0,0x4bdeff,1.23)
    const projection=w.track(new T.MeshBasicMaterial({color:0x42dbff,transparent:true,opacity:.13,
      side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}))
    const shaft=w.mesh(unit,new T.CylinderGeometry(.42,.145,.66,28,1,true),projection,0,.86,0)
    shaft.castShadow=shaft.receiveShadow=false
    const globe=w.group(unit,0,1.23,0)
    const map=w.texture(512,256,(g,W,H)=>{
      g.fillStyle='#bd522f';g.fillRect(0,0,W,H)
      let seed=742
      const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
      for(let i=0;i<1700;i++){
        let a=rand()*W,b=rand()*H,r=rand()**4*36+2
        g.fillStyle=['#732c25ae','#883b2caa','#ef8343bc','#ffab6dbb','#cc5d36aa'][i%5]
        g.beginPath()
        for(let j=0;j<27;j++){
          const k=j/27*2*Math.PI,f=r*(.61+rand()*.43)
          g.lineTo(a+Math.cos(k)*f*1.6,b+Math.sin(k)*f*.78)
        }
        g.fill()
      }
      g.fillStyle='#ffefca'
      for(let i=0;i<W;i++){g.fillRect(i,0,1,29+6*Math.cos(i*.067)+rand()*7);g.fillRect(i,H-18+rand()*8,1,20)}
      g.fillStyle='#ffe9bb83'
      for(let a=0;a<W;a+=32)g.fillRect(a,0,1.2,H)
      for(let a=0;a<H;a+=32)g.fillRect(0,a,W,1.2)
    })
    const world=w.mesh(globe,new T.SphereGeometry(.405,38,23),
      w.track(new T.MeshPhongMaterial({map,emissive:0x99452c,emissiveMap:map,shininess:8})),0,0,0)
    world.rotation.z=-.34
    world.castShadow=false
    const ring=w.mesh(globe,new T.TorusGeometry(.572,.009,6,72),blue,0,0,0)
    ring.rotation.set(1.27,-.23,-.35)
    const sat=w.ball(ring,amber,.572,0,0,.041)
    w.gleam(sat,0,0,0,0xffb56e,.29)
    const strip=w.texture(512,112,(g,W,H)=>{
      g.fillStyle='#051d2cf5';g.strokeStyle='#76edff';g.lineWidth=5
      g.beginPath();g.roundRect(4,4,W-8,H-8,40);g.fill();g.stroke()
      g.fillStyle='#f3fdff';g.font='bold 62px Arial';g.textAlign='center'
      g.fillText('КАРТА БАЗ  ↗',W/2,78)
    })
    const badge=w.plate(unit,0,.706,.415,1.085,.24,strip,.19)
    badge.renderOrder=4
    w.obstacles.push({x,z,r:.397})
    const cast=new T.Raycaster(),pos=new T.Vector2()
    function hit(e,screen){
      if(!unit.visible||w.cam.position.distanceToSquared(unit.position)>144)return false
      const rect=screen.getBoundingClientRect()
      pos.set((e.clientX-rect.left)*2/rect.width-1,1-(e.clientY-rect.top)*2/rect.height)
      cast.setFromCamera(pos,w.cam)
      return cast.intersectObject(unit,true).length>0
    }
    function tick(time,overhead){
      unit.visible=!overhead
      const t=calm()?0:time
      const compact=w.cam.aspect<.61
      unit.scale.setScalar(compact ? .92:1)
      world.rotation.y=t*.44
      ring.rotation.z=t*.62-.35
      globe.position.y=1.23+.043*Math.sin(t*1.7)
      badge.visible=!overhead && w.cam.position.distanceToSquared(unit.position)<144 && w.cam.position.z>z
    }
    return {hit,tick}
  }
  return {create,markup,consoleAtCamp}
})()

