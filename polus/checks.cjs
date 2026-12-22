// Local regression checks. No dependencies, network calls or student data.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const read = file => fs.readFileSync(__dirname + '/' + file, 'utf8')
const x = {
  complete: Array(6).fill(false), ratings: Array(6).fill(-1), math:[0,0],
  room:[], visited:[], pick:-1
}
const S = {six:x, sequence:'', done:[false,false,false], pre:[-1,-1,-1], art:{pixels:[]}}
const ctx = {S, total:()=>S.done.slice(1).filter(Boolean).length}
const [book,folio] = vm.runInNewContext([read('logbook.js'),read('portfolio.js'),'[Logbook, Portfolio]'].join('\n;\n'), ctx)
assert.equal(book.club,'Что? Где? Когда?')
assert.equal(book.next(),undefined)
S.pre[1]=4
assert.equal(book.next(),2)
x.last=3
assert.equal(book.next(),3)
S.sequence='ДП'
assert.equal(book.next(),4)
assert.equal(book.allowed(1),false)
x.visited.push(2)
assert.equal(book.count(),0)
S.done[2]=true // skipped the whole section
assert.equal(book.station(2).ready,false)
assert.equal(book.count(),0)
assert.equal(book.next(),3)
x.complete[3]=true
x.math[1]=4
assert.equal(book.next(),2)
assert.equal(book.station(1).value,1)
S.done[1]=true // skipped the remaining task
assert.equal(book.count(),1)
assert.equal(book.next(),undefined)
x.club={answers:[0,1,1]}
assert.equal(book.station(7).value,3)
assert.equal(book.count(),1)
x.ratings[3]=2
assert.equal(folio.decide(x).id,3)
x.pick=6
assert.equal(folio.decide(x).id,6)
x.pick=-1
x.complete[2]=true
x.ratings[2]=2
assert.equal(folio.decide(x).id,6)
x.pick=5 // choice may differ from performance or include a skipped task
assert.equal(folio.decide(x).id,5)
assert.deepEqual([...folio.marks({})],[0,0,0,0,0])
assert.deepEqual([...folio.marks({projects:[8,5,-1,'4',7]})],[0,5,0,0,7])
const html=read('Polus-7.html')
for(const file of ['logbook.js','portfolio.js','studio.js','field.js','atlas.js','visor.js','club.js','cabin.js','games.js','interior.js','notebook.js']) {
  const source = read(file).replace(/(?:ridge|grit)\.webp/g, f =>
    'data:image/webp;base64,'+fs.readFileSync(__dirname+'/'+f).toString('base64'))
  assert.ok(html.includes(source),file+' differs from the offline bundle')
}
for (const file of ['README.md','Polus-7.html']) {
  assert.doesNotMatch(read(file),/Что\?\s*Где\?\s*(Step\s*3D|Степ\s*3Д)/iu)
}
console.log('OK · club, routes, visits, skips, choices, project marks, offline build')

// Synthetic headset poses and controller presses. This checks locomotion,
// not device support, physical comfort or the display's refresh rate.
async function checkVisor(){
  const THREE=vm.runInNewContext(read('vendor/three.js')+'\n;THREE',{console:{warn(){}}})
  const pad=handedness=>({handedness,gamepad:{axes:[0,0,0,0],buttons:[]}})
  const session=Object.assign(new EventTarget(),{
    inputSources:[pad('left'),pad('right')],
    visibilityState:'visible',
    async end(){this.dispatchEvent(new Event('end'))}
  })
  const context={
    THREE,document:{createElement:()=>({getContext:()=>({})})},
    navigator:{xr:{requestSession:async type=>{assert.equal(type,'immersive-vr');return session}}},
    performance
  }
  const visor=vm.runInNewContext(read('visor.js')+'\n;Visor',context)
  const scene=new THREE.Scene(), state={look:.25,x:0,z:1}
  const ref=new EventTarget()
  const renderer={shadowMap:{},xr:{
    getReferenceSpace:()=>ref,setReferenceSpaceType(){},setFramebufferScaleFactor(){},async setSession(){}
  }}
  let jumps=0, restored=0
  const rig=visor.create({scene,state,renderer,resetInput(){},jump(){jumps++},use(){},cycle(){},
    notify(){},restore(){restored++},start(){},isAlive:()=>true})
  const pose={transform:{orientation:{x:0,y:0,z:0,w:1},position:{x:0,y:1,z:0}}}
  const frame={getViewerPose:()=>pose}
  const [left,right]=session.inputSources.map(s=>s.gamepad)
  await rig.enter()
  assert.ok(rig.live && rig.update(frame))
  left.axes[3]=-1
  left.buttons[0]={pressed:true}
  right.axes[2]=.91
  right.buttons[4]={pressed:true}
  rig.update(frame)
  rig.update(frame)
  assert.ok(rig.run && rig.north>.99)
  assert.ok(Math.abs(state.look-.25-Math.PI/6)<1e-6)
  assert.equal(jumps,1)
  session.visibilityState='hidden'
  session.dispatchEvent(new Event('visibilitychange'))
  assert.equal(rig.north,0)
  assert.equal(rig.update(frame),false)
  await rig.leave()
  assert.equal(restored,1)
  assert.equal(rig.live,false)
  rig.dispose()
  assert.equal(scene.children.length,0)
  console.log('OK · VR inputs, tracking, pause, exit')
}
checkVisor().catch(err=>{console.error(err);process.exitCode=1})
