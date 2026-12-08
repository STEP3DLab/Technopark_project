// x.lab. Parametric bench model in millimetres.
export const model = (function createGeometry(){
 const PI=Math.PI, rad=PI/180, hypot=Math.hypot, max=Math.max,min=Math.min,abs=Math.abs;
 const cfg={L:110,rx0:50,rx1:40,rz0:36,rz1:29,wall:3,seam:1.4,hingeX:55,hingePin:4,hingeBore:4.5,guideTip:160,module:.6,z1:18,z2:90,backlash:.10,center:32.5,yc:70,za:75,shaft:6,shaftLen:70,shaftBore:6.5,motorShaft:2,motorBore:1.9,motorHub:8,motorPass:8.4,motorW:20.1,motorH:15.1,motorL:25,clampX:-43,clampPitchHalf:14,clampPlane:77,clampClearance:3.3,insertPilot:4.2,strapSlotW:5,strapSlotL:22,ribX:45.5,ribEndX:60,ribZ:23.6,ribHeight:35,ribHalfWidth:4.4};
 const yp=cfg.yc-cfg.center, X=cfg.hingeX, Z=cfg.za, YC=cfg.yc;
 const box=(x,y,z,a,b,c,d,e,f)=>max(a-x,x-d,b-y,y-e,c-z,z-f);
 const cy=(x,y,z,cx,cz,r,a,b)=>max(hypot(x-cx,z-cz)-r,a-y,y-b);
 const cx=(x,y,z,cy,cz,r,a,b)=>max(hypot(y-cy,z-cz)-r,a-x,x-b);
 const cz=(x,y,z,cx,cy,r,a,b)=>max(hypot(x-cx,y-cy)-r,a-z,z-b);
 const slotYZ=(x,y,z,yy,zz,w,l,a,b)=>max(hypot(max(abs(y-yy)-(l-w)/2,0),z-zz)-w/2,a-x,x-b);
 const verticalSlotYZ=(x,y,z,yy,zz,w,l,a,b)=>max(hypot(y-yy,max(abs(z-zz)-(l-w)/2,0))-w/2,a-x,x-b);
 const roundedYZ=(x,y,z,yy,zz,hy,hz,r,a,b)=>max(hypot(max(abs(y-yy)-hy+r,0),max(abs(z-zz)-hz+r,0))-r,a-x,x-b);
 const motorSection=(y,z,ry,rz)=>(hypot((y-yp)/ry,(z-Z)/rz)-1)*min(ry,rz);
 const rx=y=>cfg.rx0+(cfg.rx1-cfg.rx0)*max(0,min(1,y/cfg.L));
 const rz=y=>cfg.rz0+(cfg.rz1-cfg.rz0)*max(0,min(1,y/cfg.L));
 const ell=(x,y,z,w=0)=> (hypot(x/(rx(y)-w),z/(rz(y)-w))-1)*min(rx(y)-w,rz(y)-w);
 const hingeRanges=upper=>upper?[[12,25],[77,90]]:[[27,40],[92,105]];
 function shell(upper,x,y,z){
  const k=upper?1:-1, zz=k*z;
  let f=max(ell(x,y,z),-y,y-cfg.L,-ell(x,y,z,cfg.wall),cfg.seam/2-zz);
  for(const [a,b] of hingeRanges(upper)){
   f=min(f,cy(x,y,z,X,0,5.6,a,b),box(x,y,zz,rx(b)-4,a,.8,X,b,8));
  }
  // Two integral stand-offs for removable side modules.
  for(const yy of [21,86])f=min(f,box(x,y,zz,rx(yy)-12,yy-6,11,57,yy+6,23));
  if(upper){
   // Integrated load-spreading deck, with longitudinal root and three ribs.
   f=min(f,box(x,y,z,-27,8,35,27,104,40));
   for(const yy of [13,52,96])f=min(f,box(x,y,z,-26,yy-5,24,26,yy+5,37));
   f=min(f,box(x,y,z,-14,95,32,14,146,40),cz(x,y,z,0,146,14,32,40),box(x,y,z,-19,86,30,19,104,40));
   for(const yy of [106,125,147]){
    f=min(f,cy(x,y,z,0,46,8,yy-3.5,yy+3.5),box(x,y,z,-5,yy-3.5,37,5,yy+3.5,46));
    const bore=cy(x,y,z,0,46,3.2,yy-4,yy+4);
    f=max(f,-bore);
   }
   for(const xx of [-20,20])for(const yy of [15,98])f=max(f,-cz(x,y,z,xx,yy,1.8,25,42));
  }
  // Re-cut cavity after integrating all supports; keep hinge and hardware out of the fit volume.
  f=max(f,-max(ell(x,y,z,cfg.wall),-y-1,y-cfg.L-1));
  f=max(f,-cy(x,y,z,X,0,cfg.hingeBore/2,0,110));
  for(const yy of [25,84])f=max(f,-slotYZ(x,y,zz,yy,9,5.8,26,-65,-25));
  for(const yy of [21,86])f=max(f,-cx(x,y,zz,yy,17,1.45,49,59));
  return f;
 }
 function cassette(x,y,z){
  let f=box(x,y,z,-54,8,40,30,104,44);
  f=min(f,box(x,y,z,-29,25,43,-23,91,83),box(x,y,z,23,50,43,29,91,83));
  // The lower cradle opens into the actual motor envelope, not the shaft opening.
  const cradle=max(box(x,y,z,-52,yp-11.75,43,-34,yp+11.75,Z-2),
                   -motorSection(y,z,cfg.motorW/2+.18,cfg.motorH/2+.18));
  f=min(f,cradle);
  for(const yy of [yp-cfg.clampPitchHalf,yp+cfg.clampPitchHalf]){
   f=min(f,box(x,y,z,-51,yy-3.75,43,-35,yy+3.75,cfg.clampPlane));
   f=max(f,-cz(x,y,z,cfg.clampX,yy,cfg.insertPilot/2,cfg.clampPlane-5.7,cfg.clampPlane+1));
  }
  for(const [a,b] of [[-30,-22],[22,30]])f=max(f,-cx(x,y,z,YC,Z,5.15,a,b));
  // Non-contact clearance for the coaxial pinion hub. The shaft locates the pinion.
  f=max(f,-cx(x,y,z,yp,Z,cfg.motorPass/2,-30,-22));
  for(const xx of [-20,20])for(const yy of [15,98])f=max(f,-cz(x,y,z,xx,yy,1.8,39,45));
  return f;
 }
 function motorClamp(x,y,z){
  const a=cfg.clampX-6,b=cfg.clampX+6,p=cfg.clampPlane;
  let f=max(motorSection(y,z,13.2,10.8),a-x,x-b,p-z);
  for(const s of [-1,1]){
   const yy=yp+s*cfg.clampPitchHalf;
   f=min(f,box(x,y,z,a,yy-4.25,p,b,yy+4.25,p+5));
  }
  f=max(f,-motorSection(y,z,cfg.motorW/2+.08,cfg.motorH/2+.08));
  for(const yy of [yp-cfg.clampPitchHalf,yp+cfg.clampPitchHalf])f=max(f,-cz(x,y,z,cfg.clampX,yy,cfg.clampClearance/2,p-1,p+6));
  return f;
 }
 // Side-module gussets meet the back of each panel next to the case fasteners.
 function gussets(x,y,z,s){
  const zz=s*z, dz=zz-cfg.ribZ, limit=cfg.ribX+dz*(cfg.ribEndX-cfg.ribX)/cfg.ribHeight;
  return min(...[21,86].map(yy=>max(limit-x,x-cfg.ribEndX,abs(y-yy)-cfg.ribHalfWidth,-dz,dz-cfg.ribHeight)));
 }
 function board(x,y,z){
  let f=min(box(x,y,z,57,10,9,61,97,70),gussets(x,y,z,1));
  for(const yy of [21,86])f=max(f,-cx(x,y,z,yy,17,1.8,56,62));
  // Slotted holes, not assumed exact clone coordinates.
  for(const [yy,zz,l] of [[33,17,11],[33,60,11],[83,22,17],[83,49,20]]){
   f=max(f,-max(hypot(y-yy,max(abs(z-zz)-(l-3.6)/2,0))-1.8,56-x,x-62));
  }
  return f;
 }
 function battery(x,y,z){
  let f=min(box(x,y,z,57,16,-85,61,96,-9),gussets(x,y,z,-1));
  // Two 4-AA holders, stacked outward; tray lips and a strap path, open to the outer side.
  f=min(f,box(x,y,z,60,16,-85,99,96,-81),box(x,y,z,60,16,-85,99,20,-21),box(x,y,z,60,92,-85,99,96,-21));
  for(const yy of [21,86])f=max(f,-cx(x,y,z,yy,-17,1.8,56,62));
  // Two lateral eyes at the open edge: thread a strap over both holders.
  for(const yy of [14,98]){
   f=min(f,roundedYZ(x,y,z,yy,-51,7,15,3,90,99));
   f=max(f,-verticalSlotYZ(x,y,z,yy,-51,cfg.strapSlotW,cfg.strapSlotL,89,100));
  }
  return f;
 }
 function db(x,y,z,d,flat,a,b){return max(hypot(x,y)-d/2,x-flat,a-z,z-b);}
 function spool(x,y,z){let f=min(cz(x,y,z,0,0,13,0,3),cz(x,y,z,0,0,8,0,25),cz(x,y,z,0,0,13,22,25));f=max(f,-db(x,y,z,6.5,2.35,-1,26));f=max(f,-cz(x,y,z,10.5,0,1.3,-1,4));return f;}
 function bush(x,y,z){return max(min(cz(x,y,z,0,0,5,0,7.4),cz(x,y,z,0,0,6.5,0,1.4)),-cz(x,y,z,0,0,3.25,-1,9));}
 function spacer(h,x,y,z){return max(cz(x,y,z,0,0,5,0,h),-cz(x,y,z,0,0,3.25,-1,h+1));}
 function collar(x,y,z){return max(cz(x,y,z,0,0,6,0,4),-cz(x,y,z,0,0,3.25,-1,5),-cx(x,y,z,0,2,1.35,2.5,7));}
 function shaft(x,y,z){return min(cz(x,y,z,0,0,3,0,13),db(x,y,z,6,2.05,12.9,57.1),cz(x,y,z,0,0,3,57,70));}
 function coupon(x,y,z){let f=box(x,y,z,-33,-9,0,33,12,5);for(const [xx,yy,d] of [[-27,-4,1.9],[-18,-4,2],[-9,-4,2.1],[0,-4,2.2],[9,-4,2.3],[21,-4,4.5],[-24,6,6.3],[-10,6,6.5],[4,6,6.7],[21,6,10.3]])f=max(f,-cz(x,y,z,xx,yy,d/2,-1,6));return f;}
 // Marching tetrahedra with a globally consistent cell split; mm, indexed and outward-oriented.
 function iso(fn,b,h){
  const lo=b.slice(0,3).map((v,i)=>v-h*(1.237+i*.073)),hi=b.slice(3).map(v=>v+h*1.6),N=hi.map((v,i)=>Math.ceil((v-lo[i])/h)+1);
  const [nx,ny,nz]=N, n=nx*ny*nz, val=new Float32Array(n);
  const idx=(i,j,k)=>i+nx*(j+ny*k);
  for(let k=0;k<nz;k++){let z=lo[2]+k*h;for(let j=0;j<ny;j++){let y=lo[1]+j*h;for(let i=0;i<nx;i++){let v=fn(lo[0]+i*h,y,z);val[idx(i,j,k)]=abs(v)<1e-8?1e-8:v;}}}
  const vertices=[],faces=[],map=new Map(), tet=[[0,1,3,7],[0,3,2,7],[0,2,6,7],[0,6,4,7],[0,4,5,7],[0,5,1,7]], off=[0,1,nx,nx+1,nx*ny,nx*ny+1,nx*ny+nx,nx*ny+nx+1];
  function pos(q){const k=Math.floor(q/(nx*ny)),r=q-k*nx*ny,j=Math.floor(r/nx),i=r-j*nx;return [lo[0]+i*h,lo[1]+j*h,lo[2]+k*h];}
  function edge(a,b){if(a>b)[a,b]=[b,a];let key=a*n+b, e=map.get(key);if(e!==undefined)return e;let p=pos(a),q=pos(b),t=max(.0002,min(.9998,val[a]/(val[a]-val[b])));e=vertices.length/3;vertices.push(...p.map((v,i)=>v+(q[i]-v)*t));map.set(key,e);return e;}
  function face(a,b,c,dir){let p=vertices.slice(a*3,a*3+3),q=vertices.slice(b*3,b*3+3),r=vertices.slice(c*3,c*3+3),u=q.map((v,i)=>v-p[i]),v=r.map((v,i)=>v-p[i]);const dot=(u[1]*v[2]-u[2]*v[1])*dir[0]+(u[2]*v[0]-u[0]*v[2])*dir[1]+(u[0]*v[1]-u[1]*v[0])*dir[2];if(dot<0)faces.push(a,c,b);else faces.push(a,b,c);}
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
   let base=idx(i,j,k), ids=off.map(d=>base+d), mask=0;for(let t=0;t<8;t++)if(val[ids[t]]<0)mask|=1<<t;if(mask===0||mask===255)continue;
   for(const tt of tet){const a=[],b=[];for(const t of tt)(val[ids[t]]<0?a:b).push(ids[t]);if(!a.length||!b.length)continue;const dir=pos(b[0]).map((v,i)=>v-pos(a[0])[i]);
    if(a.length===1){const vs=b.map(q=>edge(a[0],q));face(...vs,dir);}
    else if(b.length===1){const vs=a.map(q=>edge(q,b[0]));face(...vs,dir);}
    else{const [p,q]=a,[r,s]=b,pr=edge(p,r),ps=edge(p,s),qr=edge(q,r),qs=edge(q,s);face(pr,ps,qs,dir);face(pr,qs,qr,dir);}
   }
  }
  return {v:new Float32Array(vertices),f:new Uint32Array(faces)};
 }
 function gear(n,pinion){
  const m=cfg.module,rp=m*n/2,rb=rp*Math.cos(20*rad),rr=rp-1.25*m,ra=rp+m,rs=max(rb,rr),step=2*PI/n,inv=a=>Math.tan(a)-a;
  const th=r=>PI/(2*n)-cfg.backlash/(2*rp)+inv(20*rad)-inv(Math.acos(min(1,rb/r)));
  const pts=[],tb=th(rs),tt=th(ra);
  for(let k=0;k<n;k++){let a=k*step;
   if(rr<rs-1e-7)pts.push([a-tb-.001,rr]);for(let j=0;j<=5;j++){let r=rs+(ra-rs)*j/5;pts.push([a-th(r),r]);}
   for(let j=1;j<=3;j++)pts.push([a-tt+2*tt*j/3,ra]);
   for(let j=4;j>=0;j--){let r=rs+(ra-rs)*j/5;pts.push([a+th(r),r]);}
   if(rr<rs-1e-7)pts.push([a+tb+.001,rr]);for(let j=1;j<=3;j++)pts.push([a+tb+(step-2*tb)*j/4,rr]);
  }
  const rings=pinion?[[0,cfg.motorHub/2],[8,cfg.motorHub/2],[8,'gear'],[16,'gear']]:[[0,'gear'],[8,'gear'],[8,8],[12,8]];
  const v=[],f=[],N=pts.length,inner=pinion?cfg.motorBore/2:cfg.shaftBore/2;
  for(const [z,r] of rings)for(const [a,g] of pts){let R=r==='gear'?g:r;v.push(R*Math.cos(a),R*Math.sin(a),z);}
  for(const z of [rings[0][0],rings.at(-1)[0]])for(const [a] of pts){let R=pinion?inner:min(inner,Math.cos(a)>0?2.35/Math.cos(a):inner);v.push(R*Math.cos(a),R*Math.sin(a),z);}
  function quad(a,b,c,d){f.push(a,b,c,a,c,d);}
  for(let k=0;k<rings.length-1;k++)for(let i=0;i<N;i++){const j=(i+1)%N;quad(k*N+i,k*N+j,(k+1)*N+j,(k+1)*N+i);}
  let p=rings.length*N,q=p+N,top=(rings.length-1)*N;
  for(let i=0;i<N;i++){const j=(i+1)%N;quad(p+i,p+j,j,i);quad(top+i,top+j,q+j,q+i);quad(p+j,p+i,q+i,q+j);}
  return {v:new Float32Array(v),f:new Uint32Array(f)};
 }
 const parts=[
  {id:'upper',name:'Верхняя створка с направляющей',color:0xe8edf2,qty:1,group:'shell',bounds:[-52,0,-6,61,160,55],h:.7,fn:(x,y,z)=>shell(true,x,y,z)},
  {id:'lower',name:'Нижняя створка',color:0xc2cdd8,qty:1,group:'shell',bounds:[-52,0,-37,61,110,6],h:.7,fn:(x,y,z)=>shell(false,x,y,z)},
  {id:'cassette',name:'Основание привода с опорами мотора',color:0x426b91,qty:1,group:'drive',bounds:[-54,8,40,30,104,83],h:.55,fn:cassette},
  {id:'motor-clamp',name:'Верхний прижим двигателя 130',color:0x426b91,qty:1,group:'drive',bounds:[-49,19,77,-37,56,86],h:.28,fn:motorClamp},
  {id:'board',name:'Панель Arduino Uno с косынками',color:0x426b91,qty:1,group:'electronics',bounds:[cfg.ribX,10,9,61,97,70],h:.48,fn:board},
  {id:'battery',name:'Корзина 2 × 4 AA с проушинами',color:0x426b91,qty:1,group:'electronics',bounds:[cfg.ribX,7,-85,99,105,-9],h:.57,fn:battery},
  {id:'driven',name:'Ведомое колесо 90T',color:0xe8a04a,qty:1,group:'drive',gear:90,at:[-21,YC,Z],phase:0},
  {id:'pinion',name:'Ведущая шестерня 18T',color:0xe8a04a,qty:1,group:'drive',gear:18,at:[-29,yp,Z],phase:10},
  {id:'spool',name:'Катушка Ø16/26',color:0x75aeb5,qty:1,group:'drive',bounds:[-13,-13,0,13,13,25],h:.25,fn:spool,at:[-7,YC,Z]},
  {id:'bush',name:'Фланцевая втулка Ø6,5 / 10',color:0xd9e1e6,qty:2,group:'drive',bounds:[-6.5,-6.5,0,6.5,6.5,7.4],h:.20,fn:bush,at:[-30.4,YC,Z],copies:[{at:[30.4,YC,Z],flip:true}]},
  {id:'spacer2',name:'Шайба 2 мм',color:0xd9e1e6,qty:2,group:'drive',bounds:[-5,-5,0,5,5,2],h:.20,fn:(x,y,z)=>spacer(2,x,y,z),at:[-23,YC,Z],copies:[{at:[-9,YC,Z]}]},
  {id:'spacer5',name:'Шайба 5 мм',color:0xd9e1e6,qty:1,group:'drive',bounds:[-5,-5,0,5,5,5],h:.2,fn:(x,y,z)=>spacer(5,x,y,z),at:[18,YC,Z]},
  {id:'collar',name:'Стопорное кольцо',color:0xaeb6c1,qty:2,group:'drive',bounds:[-6,-6,0,6,6,4],h:.2,fn:collar,at:[-34.4,YC,Z],copies:[{at:[30.4,YC,Z]}]},
  {id:'shaft',name:'Вал-пробник Ø6 × 70 (металл для нагрузки)',color:0x9ca7b2,qty:1,group:'drive',bounds:[-3,-3,0,3,3,70],h:.22,fn:shaft,at:[-35,YC,Z]},
  {id:'coupon',name:'Пробник диаметров',color:0xffffff,qty:1,group:'test',bounds:[-33,-9,0,33,12,5],h:.20,fn:coupon}
 ];
 function make(id,quick=false){const p=parts.find(p=>p.id===id);if(!p)throw Error(id);return p.gear?gear(p.gear,id==='pinion'):iso(p.fn,p.bounds,quick?Math.max(p.h,p.group==='shell'||p.id==='cassette'||p.group==='electronics'?1.25:.65):p.h);}
 function inspect(m){
  const {v,f}=m,N=v.length/3,edges=new Map(),parent=new Int32Array(N);for(let i=0;i<N;i++)parent[i]=i;
  const root=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i;};
  let vol=0,deg=0,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<v.length;i++){lo[i%3]=min(lo[i%3],v[i]);hi[i%3]=max(hi[i%3],v[i]);}
  for(let k=0;k<f.length;k+=3){let [a,b,c]=[f[k],f[k+1],f[k+2]],A=a*3,B=b*3,C=c*3;
   const ux=v[B]-v[A],uy=v[B+1]-v[A+1],uz=v[B+2]-v[A+2],vx=v[C]-v[A],vy=v[C+1]-v[A+1],vz=v[C+2]-v[A+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
   if(hypot(nx,ny,nz)<1e-10)deg++;
   vol+=(v[A]*nx+v[A+1]*ny+v[A+2]*nz)/6;
   for(let [i,j] of [[a,b],[b,c],[c,a]]){let sign=i<j?1:-1,key=min(i,j)*N+max(i,j),t=edges.get(key)||[0,0];t[0]++;t[1]+=sign;edges.set(key,t);parent[root(i)]=root(j);}
  }
  let bad=0;for(const [cnt,w] of edges.values())if(cnt!==2||w!==0)bad++;
  const comps=new Set();for(let i=0;i<N;i++)comps.add(root(i));
  if(vol<0){for(let i=0;i<f.length;i+=3)[f[i+1],f[i+2]]=[f[i+2],f[i+1]];vol=-vol;}
  return {triangles:f.length/3,vertices:N,nonManifoldEdges:bad,degenerate:deg,components:comps.size,volume:Math.round(vol),size:hi.map((v,i)=>+(v-lo[i]).toFixed(2))};
 }
 function stl(m,normalize=true){
  const {v,f}=m,buf=new ArrayBuffer(84+50*f.length/3),d=new DataView(buf);d.setUint32(80,f.length/3,true);const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<v.length;i++){lo[i%3]=min(lo[i%3],v[i]);hi[i%3]=max(hi[i%3],v[i]);}let shift=normalize?[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2]]:[0,0,0];
  for(let k=0;k<f.length;k+=3){let a=f[k]*3,b=f[k+1]*3,c=f[k+2]*3,p=84+k/3*50,ux=v[b]-v[a],uy=v[b+1]-v[a+1],uz=v[b+2]-v[a+2],vx=v[c]-v[a],vy=v[c+1]-v[a+1],vz=v[c+2]-v[a+2],n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx],l=hypot(...n)||1;for(let i=0;i<3;i++)d.setFloat32(p+i*4,n[i]/l,true);for(let j=0;j<3;j++)for(let i=0;i<3;i++)d.setFloat32(p+12+j*12+i*4,v[f[k+j]*3+i]-shift[i],true);}
  return buf;
 }
 return {cfg,parts,make,inspect,stl};
})();
