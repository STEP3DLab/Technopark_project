const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
let text=fs.readFileSync(fs.existsSync(__dirname+'/index.html')?__dirname+'/index.html':__dirname+'/dist/index.html','utf-8');
const s=[...text.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(q=>q[1]);
const els={};
let ctx=vm.createContext({console,document:{getElementById:id=>els[id]??={classList:{toggle(){}},style:{},open:false},querySelectorAll:()=>[]},performance,window:{innerWidth:1300,innerHeight:900},assert});
vm.runInContext(s[3]+String.raw`
function finishDialog(){}
function readController(){return Array(9).fill(0)}
function advanceTo(){}
function drive(key,dt){setKey(key,true);wait(dt);setKey(key,false);wait(.02)}
function wait(dt){for(let i=0;i<Math.round(dt*100);i++)tick(.01)}
ready=true;
state(3);drive('W',1.21);wait(.55);assert.equal(S.lesson,2);
setCam(2);wait(.1);assert.equal(S.lesson,3);setCam(0);wait(.1);drive('ArrowUp',.24);drive('E',.54);assert(S.finish);console.log("Onboarding passed");
state(1);drive('W',4.72);wait(1.04);assert(S.finish);console.log("Precision stop passed",S.z,S.dist);
state(2);drive('E',.5);assert(S.carried);drive('ArrowUp',.43);assert.equal(S.step,2);
drive('ArrowRight',1.10);drive('ArrowDown',.52);drive('Q',.3);wait(.7);assert(S.finish);console.log("Transfer passed");
state(2);drive('E',.5);drive('ArrowUp',.46);drive('ArrowRight',1.11);drive('Q',.25);wait(.5);assert(!S.finish);console.log("Drop rejected");
state();drive('W',30);assert(S.bumps>0);assert(S.z<5.56);console.log("Barrier passed");
state();for(let i=0;i<4;i++){
 let q=[43,-92,60],p=gripTip(q),t=moveParallel(q,.035,i),r=gripTip(t);
 assert(Math.abs(p.c-r.c)<.000001);assert(Math.abs(Math.hypot(p.y-r.y,p.reach-r.reach)-.035)<.000001)
}
console.log('4 IK directions passed');
state();halt();drive('W',.5);assert.equal(S.dist,0);halt();toggleLock(true);drive('E',.8);assert.equal(S.gap,150);
toggleLock(true);drive('E',4);assert.equal(S.gap,0);drive('Q',5);assert.equal(S.gap,210);
state();for(let i of [0,1,2,3]){S.program=i;drive('ArrowUp',7);console.log('Position',i,S.q);assert.equal(S.program,-1)}
console.log('Limits, poses, stop and lock passed')
`,ctx);
