import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {model} from './geometry.js';

const {cfg, parts, make, inspect, stl}=model;
const {yc,center,za,clampX,clampPitchHalf,clampPlane,motorW,motorH}=cfg;
const yp=yc-center;
const fn=id=>parts.find(p=>p.id===id).fn;
const cassette=fn('cassette'), clamp=fn('motor-clamp'), battery=fn('battery'), board=fn('board');
const eps=1e-5;
const tests={};
function test(name,callback){callback();tests[name]=true;}

test('nominalPinionBoreAndAlignment',()=>{
 const p=parts.find(p=>p.id==='pinion'), {v}=make(p.id);
 assert.deepEqual(p.at,[-29,yp,za]);
 const rings=v.length/18;
 for(let i=12*rings;i<v.length;i+=3)assert.ok(Math.abs(Math.hypot(v[i],v[i+1])-1)<eps);
 assert.ok(cassette(-26,yp+4.0,za)>0);  // the hub must clear the wall
 assert.ok(cassette(-26,yp+5.0,za)<0);  // wall remains outside the passage
});
test('saddleAndClampClearMotorEnvelope',()=>{
 for(let x=-48;x<=-38;x++)for(let i=0;i<96;i++){
  const a=i/96*2*Math.PI,y=yp+motorW/2*Math.cos(a),z=za+motorH/2*Math.sin(a);
  assert.ok(cassette(x,y,z)>0);
  assert.ok(clamp(x,y,z)>0);
 }
 assert.ok(cassette(clampX,yp,za-motorH/2-.6)<0);
 assert.ok(clamp(clampX,yp,za+motorH/2+.6)<0);
});
test('fastenerAxesAndJointFaces',()=>{
 for(const y of [yp-clampPitchHalf,yp+clampPitchHalf]){
  assert.ok(cassette(clampX,y,clampPlane-4)>0);
  assert.ok(cassette(clampX,y,clampPlane-6.1)<0);
  assert.ok(clamp(clampX,y,clampPlane+2)>0);
  assert.ok(clamp(clampX+3,y,clampPlane+2)<0);
  assert.ok(cassette(clampX+3,y,clampPlane-.1)<0);
  assert.ok(clamp(clampX+3,y,clampPlane+.1)<0);
 }
});
test('batteryWebbingPassesThroughBothEyes',()=>{
 for(const yy of [14,98]){
  for(let x=90;x<=99;x++)for(let z=-60;z<=-42;z++)for(const y of [yy-1.5,yy,yy+1.5])assert.ok(battery(x,y,z)>0);
  assert.ok(battery(95,yy,-63)<0);
 }
 // Nominal holder placement: both tray volumes are open.
 for(const x of [61.1,77.9,79.1,95.9])for(const y of [24,56,88])for(const z of [-80.9,-51,-21.1])assert.ok(battery(x,y,z)>0);
});
test('moduleRibsAndShellClearance',()=>{
 const upper=fn('upper'), lower=fn('lower');
 for(const [panel,s,shell] of [[board,1,upper],[battery,-1,lower]]){
  for(const yy of [21,86]){
   assert.ok(panel(52,yy,s*26)<0&&panel(52,yy,s*45)>0);
   assert.ok(panel(60,yy,s*44)<0);
   for(let x=49;x<57;x+=.5)for(let y=yy-3.5;y<yy+3.5;y+=.5)for(let z=23.5;z<52;z+=.5){
    if(panel(x,y,s*z)<0)assert.ok(shell(x,y,s*z)>0);
   }
  }
 }
});

const results={units:'mm',notes:'Digital mesh and nominal interface checks only. Physical dimensions, gear operation under load, and structural strength are not verified.',interfaces:tests,parts:{}};
assert.equal(parts.length,15);
for(const p of parts){
 const result=inspect(make(p.id));
 assert.equal(result.components,1,p.id);
 assert.equal(result.nonManifoldEdges,0,p.id);
 assert.equal(result.degenerate,0,p.id);
 assert.ok(result.volume>0,p.id);
 const m=make(p.id,true), quick=inspect(m);
 assert.equal(quick.components,1,p.id+' preview');
 assert.equal(quick.nonManifoldEdges,0,p.id+' preview');
 const binary=stl(m);
 assert.equal(binary.byteLength,84+50*quick.triangles);
 results.parts[p.id]=result;
 console.log(p.id,result.triangles,result.components);
}
writeFileSync(new URL('./mesh-check.json',import.meta.url),JSON.stringify(results,null,2)+'\n');
