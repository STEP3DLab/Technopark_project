/* Small, self-contained software renderer. Dimensions in centimetres. */
const Studio = (() => {
 const TAU = 2*Math.PI;
 const unit = v => {const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
 const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
 const mats = {clay:[159,79,48],inside:[121,57,35],slip:[228,214,177],black:[53,49,44]};
 function rounded(w,h,r,z){
   const p=[];
   for(let k=0;k<4;k++){
     const sx=k===0||k===3?1:-1,sy=k<2?1:-1;
     for(let i=0;i<=6;i++){
       const a=(k+i/6)*Math.PI/2;
       p.push([sx*(w/2-r)+r*Math.cos(a),sy*(h/2-r)+r*Math.sin(a),z]);
     }
   }return p;
 }
 function tile(){
   let faces=[];
   const ring=(w,h,r,z)=>rounded(w,h,r,z);
   function band(a,b,material){
     for(let i=0;i<a.length;i++){const j=(i+1)%a.length;
       faces.push([a[i],a[j],b[j],material],[a[i],b[j],b[i],material]);
     }
   }
   const outer=ring(9.2,6.5,.28,3.72),face=ring(8.96,6.26,.23,4),back=ring(9.06,6.36,.25,2.9);
   band(outer,face,"slip");band(back,outer,"clay");
   for(let i=0;i<face.length;i++) faces.push([[0,0,4],face[i],face[(i+1)%face.length],"paint"]);
   const start=ring(7.65,5.08,.22,2.9),heel=ring(7.13,4.66,.24,-3.86),edge=ring(7.02,4.55,.20,-4),lip=ring(5.93,3.46,.16,-4),inner=ring(5.80,3.36,.2,2.50);
   band(start,back,"clay");band(heel,start,"clay");band(edge,heel,"clay");band(lip,edge,"clay");band(inner,lip,"inside");
   for(let i=0;i<inner.length;i++)faces.push([[0,0,2.5],inner[(i+1)%inner.length],inner[i],"inside"]);
   return {faces,radius:6.5};
 }
 function vessel(profile,material,radius,offset){
   const faces=[],sections=96,rows=profile.map(([r,h],k)=>{
     let before=profile[Math.max(0,k-1)],after=profile[Math.min(profile.length-1,k+1)];
     return Array.from({length:sections},(_,i)=>{
       const a=TAU*i/sections,c=Math.cos(a),s=Math.sin(a);
       const n=unit([(after[1]-before[1])*c,before[0]-after[0],(after[1]-before[1])*s]);
       return [r*c,h-offset,r*s,...n];
     });
   });
   for(let j=0;j<rows.length-1;j++)for(let i=0;i<sections;i++){
     const n=(i+1)%sections,a=rows[j][i],b=rows[j][n],c=rows[j+1][i],d=rows[j+1][n];
     faces.push([a,c,d,material],[a,d,b,material]);
   }return {faces,radius};
 }
 const models=[tile(),vessel([[0,0],[1.19,0],[1.25,.09],[1.25,.22],[1.14,.38],[1.11,.55],[1.28,.91],[1.68,1.5],[2.05,2.3],[2.30,3.25],[2.38,4.12],[2.30,4.96],[2.06,5.65],[1.70,6.32],[1.28,6.88],[.99,7.21],[.88,7.53],[.84,8.18],[.82,9.62],[.88,10.35],[1.20,10.59],[1.49,10.72],[1.55,10.90],[1.52,11.04],[1.39,11.1],[.90,11.1],[.77,11.04],[.69,10.80],[.65,9.72],[.66,7.58],[.83,7.21],[1.24,6.72],[1.67,6.05],[1.98,5.22],[2.12,4.35],[2.05,3.30],[1.73,2.4],[1.32,1.65],[.96,1.17],[.48,.9],[0,.82]],"clay",6,5.55),
 vessel([[0,.12],[1.48,.12],[1.63,.02],[1.86,0],[1.94,.13],[1.92,.29],[1.72,.42],[1.62,.65],[1.79,.86],[2.17,1.05],[2.55,1.35],[3,1.79],[3.46,2.32],[3.91,2.97],[4.30,3.70],[4.65,4.47],[4.92,5.31],[5,5.79],[4.98,5.94],[4.87,6],[4.74,5.94],[4.7,5.7],[4.50,5],[4.19,4.24],[3.84,3.54],[3.36,2.84],[2.83,2.24],[2.20,1.79],[1.5,1.53],[.75,1.42],[0,1.4]],"black",5.65,3)];
 function painting(){
   const c=document.createElement("canvas");c.width=768;c.height=540;let g=c.getContext("2d");
   g.fillStyle="#e6d8b7";g.fillRect(0,0,768,540);
   function stroke(color,width,draw){g.beginPath();draw();g.strokeStyle=color;g.lineWidth=width;g.lineCap="round";g.lineJoin="round";g.stroke()}
   for(const [pad,col,w] of [[18,"#785034",3],[26,"#70815c",9],[37,"#967a50",2],[54,"#afb08a",2]]){g.strokeStyle=col;g.lineWidth=w;g.strokeRect(pad,pad,768-pad*2,540-pad*2)}
   function leaf(x,y,a,size){g.save();g.translate(x,y);g.rotate(a);g.scale(size,size);g.beginPath();g.moveTo(0,0);g.bezierCurveTo(14,-36,45,-47,80,-44);g.bezierCurveTo(66,-18,34,-1,0,0);g.fillStyle="#718460";g.fill();stroke("#635a3f",1.8,()=>{g.moveTo(0,0);g.quadraticCurveTo(31,-22,70,-39)});g.restore()}
   // An original illustrative brush pattern in the palette recorded in the catalogue.
   for(const flip of [1,-1]){
     g.save();g.translate(384,262);g.scale(flip,1);
     stroke("#805b3d",6,()=>{g.moveTo(0,83);g.bezierCurveTo(55,25,133,77,181,-18);g.bezierCurveTo(197,-51,225,-63,254,-59)});
     leaf(52,52,-.80,.77);leaf(104,44,.80,.84);leaf(147,23,-.94,.75);leaf(179,-16,.43,.67);leaf(211,-49,-.5,.49);
     stroke("#9c7954",3,()=>{g.moveTo(76,51);g.bezierCurveTo(101,6,97,-34,69,-42);g.bezierCurveTo(34,-50,44,-14,61,-21)});
     g.restore();
   }
   for(let i=0;i<8;i++){g.save();g.translate(384,245);g.rotate(i*TAU/8);g.beginPath();g.ellipse(0,-26,12,29,0,0,TAU);g.fillStyle=i%2?"#8f6a45":"#a98356";g.fill();g.restore()}
   g.fillStyle="#5c684c";g.beginPath();g.arc(384,245,16,0,TAU);g.fill();
   return g.getImageData(0,0,c.width,c.height);
 }
 let paint;
 function render(canvas,index,cam,light="studio",quality=1){
   const box=canvas.getBoundingClientRect();if(!box.width||!box.height)return;
   const ratio=Math.min(window.devicePixelRatio||1,1.65,1060/box.width,790/box.height)*quality;
   const w=Math.max(1,Math.round(box.width*ratio)),h=Math.max(1,Math.round(box.height*ratio));
   if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
   const ctx=canvas.getContext("2d"),buf=ctx.createImageData(w,h),depth=new Float32Array(w*h).fill(-Infinity);
   const model=models[index],cy=Math.cos(cam.a),sy=Math.sin(cam.a),cp=Math.cos(cam.p),sp=Math.sin(cam.p);
   const rot=(x,y,z)=>[cy*x+sy*z,cp*y-sp*(-sy*x+cy*z),sp*y+cp*(-sy*x+cy*z)];
   const scale=Math.min(w*.405,h*.40)*cam.z/model.radius,cache=new Map();
   function project(v){
     if(cache.has(v))return cache.get(v);
     const [x,y,z]=rot(...v);let out=[w/2+x*scale,h*.50-y*scale,z];cache.set(v,out);return out;
   }
   if(index===0&&!paint)paint=painting();
   const L=unit(light==="side"?[-1,.13,.18]:[-.58,.85,.88]),H=unit([L[0],L[1],L[2]+1]);
   const shade=(n,gloss)=>[.52+Math.max(0,n[0]*L[0]+n[1]*L[1]+n[2]*L[2])*.64+.06*Math.max(0,n[1]),gloss*Math.pow(Math.max(0,n[0]*H[0]+n[1]*H[1]+n[2]*H[2]),18)];
   for(const [a,b,c,m] of model.faces){
     const A=project(a),B=project(b),C=project(c),dx=B[0]-A[0],dy=B[1]-A[1],ex=C[0]-A[0],ey=C[1]-A[1],det=dx*ey-dy*ex;
     if(det>=-.0001)continue;
     let n=unit([(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])]);
     const gloss=m==="black"?88:m==="paint"||m==="slip"?22:4;
     const lightAt=v=>shade(rot(...(v.length===6?v.slice(3):n)),gloss);
     const s0=lightAt(a),s1=lightAt(b),s2=lightAt(c);
     const rgb=mats[m]||mats.slip;
     const minX=clamp(Math.floor(Math.min(A[0],B[0],C[0])),0,w-1),maxX=clamp(Math.ceil(Math.max(A[0],B[0],C[0])),0,w-1);
     const minY=clamp(Math.floor(Math.min(A[1],B[1],C[1])),0,h-1),maxY=clamp(Math.ceil(Math.max(A[1],B[1],C[1])),0,h-1);
     for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
       const u=((x+.5-A[0])*ey-(y+.5-A[1])*ex)/det,v=(dx*(y+.5-A[1])-dy*(x+.5-A[0]))/det,t=1-u-v;
       if(Math.min(t,u,v)<-.00002)continue;
       const i=y*w+x,z=t*A[2]+u*B[2]+v*C[2];if(z<=depth[i])continue;depth[i]=z;
       const px=t*a[0]+u*b[0]+v*c[0],py=t*a[1]+u*b[1]+v*c[1],pz=t*a[2]+u*b[2]+v*c[2];
       const grain=((Math.imul(Math.floor(px*101+3300),19349663)^Math.imul(Math.floor(py*101+5200),83492791)^Math.imul(Math.floor(pz*103+8100),73856093))>>>0)%61/60-.5;
       const tone=t*s0[0]+u*s1[0]+v*s2[0],shine=t*s0[1]+u*s1[1]+v*s2[1];
       const noise=grain*(m==="black"?6:12)+2.6*Math.sin(py*13.1+Math.sin(px*2+pz)) +2*Math.sin(px*3+py*5+pz*1.9);
       let data=rgb,k=0;
       if(m==="paint"){data=paint.data;k=4*(clamp(Math.floor((.5+px/8.96)*paint.width),0,paint.width-1)+paint.width*clamp(Math.floor((.5-py/6.26)*paint.height),0,paint.height-1))}
       for(let j=0;j<3;j++)buf.data[i*4+j]=data[k+j]*tone+shine+noise;
       buf.data[i*4+3]=255;
     }
   }
   ctx.putImageData(buf,0,0);
 }
 return {render,clamp};
})();
