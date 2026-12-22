// The on-screen eye camera and immersive WebXR use the same physical player.
// A separate camera under a tracking origin lets Three.js apply the headset
// pose exactly once. The chase camera is never overwritten by a stereo view.
const Visor = (() => {
  const T=THREE
  function create({renderer, scene, state, resetInput, status, jump, use, cycle, notify, start, restore, isAlive}) {
    const api = {live:false, pending:false, right:0, north:0, run:false, camera:new T.PerspectiveCamera(72,1,.045,460)}
    const origin=new T.Group(), eyes=api.camera
    origin.add(eyes)
    origin.visible=false
    scene.add(origin)
    const hud=document.createElement('canvas')
    hud.width=1152
    hud.height=204
    const g=hud.getContext('2d'), texture=new T.CanvasTexture(hud)
    texture.colorSpace=T.SRGBColorSpace
    const display=new T.Mesh(new T.PlaneGeometry(1.44,.255),new T.MeshBasicMaterial({
      map:texture,transparent:true,toneMapped:false,fog:false,depthWrite:false,depthTest:false
    }))
    display.renderOrder=800
    origin.add(display)
    let previous='', session=null, ending=false, follow=null, offset=null, yaw=0, snap=false
    let helpUntil=0, message='', until=0, frozen=false, lastYaw=0, regain=false
    const held=new Set(), hands={}
    const q=new T.Quaternion(), dir=new T.Vector3(), centre=new T.Vector3(), rotation=new T.Quaternion()
    const up=new T.Vector3(0,1,0)
    function hand(side) {
      const grip=new T.Group()
      const make=(geometry,color,x,y,z)=>{
        const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.54}))
        m.position.set(x,y,z)
        grip.add(m)
        return m
      }
      make(new T.CylinderGeometry(.029,.022,.119,16),0x384655,0,-.033,.008).rotation.x=-.28
      make(new T.SphereGeometry(.042,16,12),0xeaf5ff,0,.016,-.007).scale.set(1,.58,1.22)
      make(new T.CylinderGeometry(.021,.024,.008,16),0x263149,0,.037,-.005)
      make(new T.SphereGeometry(.011,10,7),0xfe7930,0,.044,-.005)
      const rim=make(new T.TorusGeometry(.054,.004,7,26),0x71f5f1,0,.014,-.029)
      rim.material.emissive.setHex(0x167572)
      rim.rotation.x=.32
      grip.visible=false
      origin.add(grip)
      hands[side]=grip
      return grip
    }
    function caption(text){
      message=text
      until=performance.now()+2500
    }
    function banner(){
      const now=performance.now(), {title,meters,action}=status()
      const a=now<until?message:action || (title+'   ·   '+meters+' м')
      const b=now<helpUntil?'Левый стик — шаг   /   Курок слева — бег   /   A — прыжок':
        'X — цель   /   Правый стик — поворот   /   B — выйти из VR'
      if (previous===a+b) return
      previous=a+b
      g.clearRect(0,0,1152,204)
      g.fillStyle='rgba(4,18,34,.88)'
      g.beginPath();g.roundRect(4,4,1144,196,38);g.fill()
      g.lineWidth=3;g.strokeStyle=action?'#ffae6b':'#79ebff';g.stroke()
      g.textAlign='center'
      g.fillStyle=action?'#ffd49d':'#f0fbff'
      g.font='bold 55px Arial';g.fillText(a,576,89,1058)
      g.font='36px Arial';g.fillStyle='#bde8ff';g.fillText(b,576,155,1060)
      texture.needsUpdate=true
    }
    function zero(){
      api.north=api.right=0;api.run=false
      snap=false
      held.clear(); resetInput()
    }
    function reset(){
      offset=null
      zero()
    }
    function visible(){
      frozen=session?.visibilityState!=='visible' && !!session?.visibilityState
      if(frozen)zero()
      else regain=true
    }
    function finished(){
      const after=follow
      follow=null
      session=null
      ending=false
      api.pending=api.live=origin.visible=false
      renderer.xr.enabled=false
      if(!isAlive()) return
      zero()
      restore()
      if(after)after()
      else notify('VR выключен. Ты на прежнем месте.')
    }
    async function leave(after){
      if (ending || !session) return
      ending=true;follow=after
      zero()
      try {await session.end()}
      catch {ending=false;follow=null;caption('Заверши VR через меню шлема')}
    }
    async function enter(){
      if(api.pending||api.live||session||!isAlive())return
      api.pending=true
      zero()
      try{
        const current=await navigator.xr.requestSession('immersive-vr')
        if(!isAlive()){await current.end();return}
        session=current
        // local is available for seated and standing use; calibrate to the pilot.
        renderer.xr.enabled=true
        renderer.xr.setReferenceSpaceType('local')
        renderer.xr.setFramebufferScaleFactor(.9)
        const connecting=renderer.xr.setSession(current)
        current.addEventListener('end',finished,{once:true})
        await connecting
        if(session!==current || !isAlive())return
        current.addEventListener('visibilitychange',visible)
        current.addEventListener('select',e=>{
          if(!e.inputSource.gamepad && !frozen && !ending) use()
        })
        renderer.xr.getReferenceSpace()?.addEventListener?.('reset',reset)
        start()
        renderer.shadowMap.enabled=false
        api.live=origin.visible=true
        api.pending=false
        offset=null;previous='';until=0
        helpUntil=performance.now()+9500
        visible()
      }catch(e){
        if(!isAlive())return
        if(session)await leave()
        api.pending=false
        renderer.xr.enabled=false
        restore()
        notify(e.name==='NotAllowedError'||e.name==='SecurityError'?'Браузер не дал доступ к шлему. Разреши VR и попробуй снова.':
          'Шлем не подключился. Проверь его и повтори попытку.')
      }
    }
    function button(pad,i){return !!pad?.buttons?.[i]?.pressed}
    function edge(k,value){
      if(!value){held.delete(k);return false}
      if(held.has(k))return false
      held.add(k)
      return !regain
    }
    const dead=value=>Math.sign(value)*Math.min(1,Math.max(0,(Math.abs(value)-.16)/.84))
    function update(frame) {
      if (!session||ending||frozen||!frame)return false
      const ref=renderer.xr.getReferenceSpace()
      const view=ref && frame.getViewerPose(ref)
      if(!view){zero();return false}
      const {orientation:r,position:p}=view.transform
      q.set(r.x,r.y,r.z,r.w)
      dir.set(0,0,-1).applyQuaternion(q)
      if(Math.hypot(dir.x,dir.z)>.04)lastYaw=Math.atan2(dir.x,-dir.z)
      if(!offset){
        offset=new T.Vector3(p.x,p.y,p.z)
        yaw=state.look-lastYaw
      }
      let left, right
      for (const h of Object.values(hands))h.visible=false
      for (const source of session.inputSources){
        const side=source.handedness
        if(side==='left')left=source.gamepad
        else right=source.gamepad
        if(source.gripSpace) {
          const m=frame.getPose(source.gripSpace,ref)
          if(m){
            const h=hands[side]||hand(side)
            h.visible=true
            h.matrix.fromArray(m.transform.matrix).decompose(h.position,h.quaternion,h.scale)
          }
        }
      }
      const axis=(pad,i)=>pad?.axes?.[(pad.axes.length>=4?2:0)+i]||0
      const move=left||right
      api.right=dead(axis(move,0));api.north=-dead(axis(move,1))
      api.run=button(left,0)||button(move,3)
      const twist=left?axis(right,0):0
      if(!snap && Math.abs(twist)>.68){yaw+=Math.sign(twist)*Math.PI/6;snap=true}
      if(Math.abs(twist)<.32)snap=false
      state.look=yaw+lastYaw
      state.tilt=-Math.asin(Math.max(-1,Math.min(1,dir.y)))
      if(edge('exit',button(right,5)||button(left,5)))leave()
      else if(edge('use',button(right,0))) use()
      else if(edge('jump',button(right,4))) jump()
      else if(edge('cycle',button(left,4))) cycle()
      regain=false
      if(ending)return false
      // A small display below the sightline, rendered separately for each eye.
      centre.set(p.x,p.y,p.z)
      rotation.setFromAxisAngle(up,-lastYaw)
      display.position.set(0,-.61,-1.82).applyQuaternion(rotation).add(centre)
      display.quaternion.copy(rotation)
      display.rotateX(-.30)
      return true
    }
    function position(y){
      if(!offset)return
      origin.rotation.y=-yaw
      origin.position.copy(offset).applyQuaternion(origin.quaternion).negate()
      origin.position.x+=state.x;origin.position.y+=y+1.62;origin.position.z+=state.z
      origin.updateMatrixWorld(true)
      banner()
    }
    function dispose(){
      if(session){
        session.removeEventListener('end',finished)
        session.removeEventListener('visibilitychange',visible)
        session.end().catch(()=>{})
      }
      session=null
      origin.traverse(node=>{
        node.geometry?.dispose()
        node.material?.dispose()
      })
      texture.dispose()
      scene.remove(origin)
      api.pending=api.live=false
    }
    return Object.assign(api,{enter,leave,update,position,dispose,caption})
  }
  return {create}
})()

