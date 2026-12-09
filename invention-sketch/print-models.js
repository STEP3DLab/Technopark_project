/* Printable single-piece souvenir models, millimetres. */
const buildPrintMesh = function buildPrintMesh(robot){
 const shapes=[];const add=f=>shapes.push(f);
 const ell=(x,y,z,a,b,c)=>add((X,Y,Z)=>(Math.hypot((X-x)/a,(Y-y)/b,(Z-z)/c)-1)*Math.min(a,b,c));
 const box=(x,y,z,a,b,c,r)=>add((X,Y,Z)=>{const u=Math.abs(X-x)-a+r,v=Math.abs(Y-y)-b+r,w=Math.abs(Z-z)-c+r;return Math.hypot(Math.max(u,0),Math.max(v,0),Math.max(w,0))+Math.min(Math.max(u,v,w),0)-r});
 const cyl=(x,y,z,r,h,axis)=>add((X,Y,Z)=>{let p=[X-x,Y-y,Z-z];let a=Math.abs(p[axis])-h,b=Math.hypot(p[(axis+1)%3],p[(axis+2)%3])-r;return Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(Math.max(a,b),0)});
 const rod=(a,b,r)=>{const u=b.map((v,i)=>v-a[i]),l=u.reduce((s,v)=>s+v*v,0);add((X,Y,Z)=>{let p=[X-a[0],Y-a[1],Z-a[2]],t=Math.max(0,Math.min(1,p.reduce((s,v,i)=>s+v*u[i],0)/l));return Math.hypot(...p.map((v,i)=>v-t*u[i]))-r})};
 let bounds;
 if(robot==="lili"){
  bounds=[[-43,-34,-3],[43,34,90]];
  box(0,0,33,26,22,23,5);box(0,-21.5,33,22.5,2.4,19,3);
  for(const s of [-1,1]){
   for(const y of [-13,13]){cyl(s*27,y,10,10.5,5.5,0);cyl(s*32.1,y,10,5.8,1.5,0);cyl(s*33.1,y,10,2.8,1,0)}
   ell(s*12,-23.3,36,5.1,2.2,8.5);ell(s*12.7,-24.6,40,1.7,1.1,2.3);
   ell(s*10,-23,18,3,2,4.2);for(const z of [18,49])ell(s*20,-23,z,1.8,1.6,1.8);
   box(s*27,0,37,4,4,4,1.2);box(s*31.5,0,39,3.8,10,10.5,2.2);box(s*35,0,39,1.3,7.8,8,1);
   // Raised sprout on each tablet, thick enough to survive the mesh sampling.
   const tabletX = s * 36.2;
   rod([tabletX,0,33.5],[tabletX,0,39.5],1.3);
   for (const leaf of [-1,1]) {
    rod([tabletX,0,38.5],[tabletX,leaf*4.4,43],1.65);
    ell(tabletX,leaf*3.1,41.7,1.5,2.1,1.8);
   }
   ell(s*2.7,-23.5,25,3.4,1.5,1.8);
  }
  rod([0,-23,18],[0,-23,30],1.3);for(let i=0;i<5;i++){let t=i*2*Math.PI/5;ell(3.9*Math.sin(t),-23.6,31+3.9*Math.cos(t),2.8,1.8,2.9)}ell(0,-25,31,2.8,1.4,2.8);
  add((x,y,z)=>Math.max(Math.hypot(x,y)-(14-(z-54)*.59),54-z,z-76));ell(0,0,77,5.8,5.8,5.8);
  for(const [z,r,n] of [[59,10.9,8],[66,6.8,6]])for(let k=0;k<n;k++){let t=2*Math.PI*k/n;ell(r*Math.sin(t),r*Math.cos(t),z,1.8,1.8,1.8)}
 }else{
  bounds=[[-55,-29,-3],[55,29,81]];
  for(const s of [-1,1]){
   box(0,s*13,8,41,7.5,8.5,7);box(0,s*19,8,35,2.6,5.7,3);
   for(const x of [-30,-18,-6,6,18,30]){cyl(x,s*21,8,3.8,1.4,1);cyl(x,s*22.2,8,1.7,0.9,1)}
  }
  box(0,0,10,35,15,7,3);for(const x of [-15,15]){cyl(x,0,32,3.8,19,2);cyl(x,0,16,6,2,2)}
  ell(-9,0,53,35,16,14);ell(27,0,54,18,16,15);
  for(const x of [-26,-7,11]){const rr=15*Math.sqrt(Math.max(.2,1-((x+9)/37)**2));add((X,Y,Z)=>Math.max(Math.hypot(Y,(Z-53)*1.12)-(rr+.7),Math.abs(X-x)-2.5))}
  ell(-42,0,53,8,5,5);
  for(const s of [-1,1]){
   for(const x of [-24,-5,13]){rod([x,s*10,49],[x,s*15,45],2.7);ell(x,s*16,44,4.5,4.3,4.5)}
   ell(34,s*12.5,57,3.5,2.4,5);ell(39,s*10.4,50,2.3,1.8,1.9);
   rod([28,s*7,65],[30,s*9,72],2.3);ell(30,s*9,73,4,4,4);
   add((X,Y,Z)=>{let x=X+10,y=s*Y-10,z=Z-65;let u=.94*x+.34*y,v=-.34*x+.94*y;return (Math.hypot(u/22,v/9,(z+.10*x-.16*y)/3.3)-1)*3.3});
   // Trace the upper surface of the same inclined ellipsoid as the wing.
   function wingPoint(u,v) {
    const x=(.94*u-.34*v)/(.94**2+.34**2);
    const y=(.34*u+.94*v)/(.94**2+.34**2);
    const height=3.3*Math.sqrt(1-(u/22)**2-(v/9)**2);
    return [x-10,s*(y+10),65-.10*x+.16*y+height-.35];
   }
   const veins=[[[-16,0],[-8,1],[0,2],[8,2],[16,1]],[[0,2],[5,4],[9,6]]];
   for(const vein of veins) {
    for(let i=1;i<vein.length;i++) rod(wingPoint(...vein[i-1]),wingPoint(...vein[i]),1.45);
   }
  }
 }
 const sdf=(x,y,z)=>{let d=1e6;for(const f of shapes)d=Math.min(d,f(x,y,z));return Math.max(d,-z)};
 const step=1.5,lo=bounds[0].map(v=>v+.173),hi=bounds[1];const N=hi.map((v,i)=>Math.ceil((v-lo[i])/step)+1),[nx,ny,nz]=N;
 const ix=(x,y,z)=>x+nx*(y+ny*z),vals=new Float32Array(nx*ny*nz);
 for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)vals[ix(x,y,z)]=sdf(lo[0]+x*step,lo[1]+y*step,lo[2]+z*step);
 const corners=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]],tets=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];
 const tri=[],sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
  const ds=corners.map(c=>vals[ix(x+c[0],y+c[1],z+c[2])]);if(ds.every(d=>d>=0)||ds.every(d=>d<0))continue;
  const ps=corners.map(c=>c.map((v,i)=>lo[i]+([x,y,z][i]+v)*step));
  const interp=(a,b)=>{if(a>b)[a,b]=[b,a];let t=ds[a]/(ds[a]-ds[b]);return ps[a].map((v,i)=>v+(ps[b][i]-v)*t)};
  for(const t of tets){const ins=t.filter(i=>ds[i]<0),outs=t.filter(i=>ds[i]>=0);if(!ins.length||!outs.length)continue;
   const dir=sub(ps[outs[0]],ps[ins[0]]);
   function emit(a,b,c){if(dot(cross(sub(b,a),sub(c,a)),dir)<0)[b,c]=[c,b];tri.push([a,b,c])}
   if(ins.length===1){const p=outs.map(o=>interp(ins[0],o));emit(...p)}else if(outs.length===1){const p=ins.map(i=>interp(i,outs[0]));emit(...p)}else{let a=interp(ins[0],outs[0]),b=interp(ins[0],outs[1]),c=interp(ins[1],outs[0]),d=interp(ins[1],outs[1]);emit(a,b,c);emit(b,d,c)}
  }
 }
 const key=p=>p.map(v=>Math.round(v*1e5)).join(","),edges=new Map(),vertices=new Map(),parent=[];
 const find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i};
 function id(p){let k=key(p);if(!vertices.has(k)){vertices.set(k,parent.length);parent.push(parent.length)}return vertices.get(k)}
 let vol=0, min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(const t of tri){let ids=t.map(id);for(let i=0;i<3;i++){let a=ids[i],b=ids[(i+1)%3];parent[find(a)]=find(b);let k=Math.min(a,b)+":"+Math.max(a,b);edges.set(k,(edges.get(k)||0)+1);for(let j=0;j<3;j++){min[j]=Math.min(min[j],t[i][j]);max[j]=Math.max(max[j],t[i][j])}}vol+=dot(t[0],cross(t[1],t[2]))/6}
 let badEdges=[...edges.values()].filter(n=>n!==2).length, components=new Set(parent.map((_,i)=>find(i))).size;
 const stl=new Uint8Array(84+50*tri.length),view=new DataView(stl.buffer);view.setUint32(80,tri.length,true);
 for(let i=0;i<tri.length;i++){const t=tri[i],n=cross(sub(t[1],t[0]),sub(t[2],t[0])),l=Math.hypot(...n)||1;[...n.map(x=>x/l),...t.flat()].forEach((v,j)=>view.setFloat32(84+50*i+4*j,v,true))}
 return {stl,stats:{triangles:tri.length,badEdges,components,volume:Math.round(vol),dimensions:max.map((v,i)=>Math.round((v-min[i])*10)/10)}};
};
window.downloadRobotSTL = function(id){const name=id===1?'lili':'bee';const result=buildPrintMesh(name);if(result.stats.badEdges||result.stats.components!==1)throw new Error('Mesh validation failed');const url=URL.createObjectURL(new Blob([result.stl],{type:'model/stl'}));const a=document.createElement('a');a.href=url;a.download=name+'-print.stl';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)};
