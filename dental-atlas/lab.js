// Dental teaching laboratory. Orthographic mesh projection with per-pixel depth testing.
(() => {
  'use strict';
  const TAU = 2 * Math.PI;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = t => t*t*(3-2*t);
  const rgba = hex => [0,2,4].map(i => parseInt(hex.slice(i, i+2), 16));
  const ivory = rgba('fff3d9'), pink = rgba('d98c85');
  const warm = rgba('fbc46d'), pulp = rgba('d75a53');
  const sources = {
    arch: ['StatPearls · Анатомия постоянных зубов', 'https://www.ncbi.nlm.nih.gov/books/NBK570590/'],
    decay: ['NIDCR · Развитие кариеса', 'https://www.nidcr.nih.gov/health-info/tooth-decay/more-info/tooth-decay-process'],
    eruption: ['StatPearls · Прорезывание зубов', 'https://www.ncbi.nlm.nih.gov/books/NBK549878/']
  };
  const modes = [
    ['arch','Зубные дуги'],['decay','Развитие кариеса'],['eruption','Прорезывание']
  ];
  const phases = {
    decay: [
      ['Интактная эмаль','В разрезе видны эмаль, дентин и пульпа. Проследите за изменениями в области центральной фиссуры.'],
      ['Начальная деминерализация','Кислоты бактериальной биоплёнки способствуют потере минералов. Участок эмали может стать белесоватым при сохранении целой поверхности.'],
      ['Дефект эмали','При дальнейшем преобладании деминерализации поверхность разрушается. На этой схеме дефект углубляется в направлении эмалево-дентинной границы.'],
      ['Вовлечение дентина','Очаг пересекает эмалево-дентинную границу. Цвет на модели обозначает глубину поражения. Для клинической оценки важны также целостность поверхности и активность очага.']
    ],
    eruption: [
      ['Внутрикостное положение','Первый постоянный моляр развивается позади второго временного моляра. У него нет временного предшественника.'],
      ['Приближение к слизистой','Коронка перемещается к альвеолярному гребню. По срезу можно проследить её положение относительно контура десны.'],
      ['Появление бугров','Первыми в полости рта появляются вершины бугров. Постоянные первые моляры обычно прорезываются в возрасте 6–7 лет.'],
      ['Выход коронки','Над десной становится видна жевательная поверхность. На схеме высота коронки сравнивается с соседним временным зубом.']
    ]
  };
  const groups=['','Центральный резец','Боковой резец','Клык','Первый премоляр','Второй премоляр','Первый моляр','Второй моляр','Третий моляр'];
  const quadrantNames=['','верхний правый','верхний левый','нижний левый','нижний правый'];
  const upper=n=>Math.floor(n/10)<3;
  const fdi=(isUpper,side,p)=>((isUpper ? (side<0?1:2) : (side<0?4:3))*10+p);
  const positions = [[0,3.06],[.47,3.05],[1.34,2.93],[2.10,2.56],[2.61,1.88],[2.95,1.09],[3.18,.15],[3.32,-.98],[3.40,-2.13],[3.45,-2.75]];
  // Crown surfaces are continuous rings from the cervical margin to the cusp field.
  function crown(p, isUpper, side, id) {
    const [ax,az]=positions[p], prev=positions[p-1], next=positions[p+1];
    const len=Math.hypot(next[0]-prev[0],next[1]-prev[1]), tx=side*(next[0]-prev[0])/len,tz=(next[1]-prev[1])/len;
    const nx=side*(-tz),nz=side*tx;
    const front=p<=3, prem=p===4||p===5;
    const u=[0,.45,.405,.47,.45,.44,.585,.55,.52][p],v=[0,.32,.315,.385,.48,.48,.545,.53,.49][p];
    const span=(isUpper?1:.93),baseX=side*ax*span,baseZ=az*span+(isUpper?.06:-.10);
    const h=(front ? .91 : prem ? .72 : .66)*(isUpper?1:.96);
    const dir=isUpper?-1:1,baseY=-dir*.85;
    const rings=[],tris=[],N=28, exponent=p>=4?.76:.85;
    const normalise=t=>Math.sign(t)*Math.pow(Math.abs(t),exponent);
    const addRing=(rad,level,top=false)=>{
      let ring=[];
      for(let i=0;i<N;i++){
        const t=TAU*i/N,U=rad*normalise(Math.cos(t)),V=rad*normalise(Math.sin(t));
        let height=level;
        if(top) {
          if (p<=2) height+=.14*Math.exp(-V*V*8)*(1-.2*U*U);
          else if (p===3) height+=.29*Math.exp(-3.6*(U*U+V*V));
          else {
            const cusps=prem?[[0,.56],[0,-.51]]:[[-.47,.53],[.48,.50],[-.47,-.50],[.48,-.51]];
            if(!isUpper&&p===6)cusps.push([.80,.03]);
            let peak=0;
            for(const [a,b] of cusps) peak=Math.max(peak,Math.exp(-3.5*((U-a)**2+(V-b)**2)));
            height+=.21*peak;
          }
        }
        ring.push([baseX+tx*U*u+nx*V*v,baseY+dir*height,baseZ+tz*U*u+nz*V*v]);
      }
      rings.push(ring);
    };
    addRing(.68,-.13);addRing(.82,.02);addRing(.94,h*.24);addRing(1,h*.53);
    for(const [rad,lv] of [[.96,.79],[.84,.95],[.68,1],[.48,1],[.26,1],[.05,1]])addRing(rad,lv*h,true);
    for(let j=0;j<rings.length-1;j++)for(let i=0;i<N;i++){
      const k=(i+1)%N,a=rings[j][i],b=rings[j][k],c=rings[j+1][i],d=rings[j+1][k];
      tris.push([a,b,c,ivory,id],[b,d,c,ivory,id]);
    }
    const last=rings[rings.length-1];
    for(let i=1;i<N-1;i++)tris.push([last[0],last[i],last[i+1],ivory,id]);
    return tris;
  }
  function gingiva(isUpper){
    const seq=[]; const dir=isUpper?1:-1;
    const span=isUpper?1:.93;
    for(const side of [-1,1]){
      const order=side<0?[9,8,7,6,5,4,3,2,1]:[1,2,3,4,5,6,7,8,9];
      for(const p of order){const [x,z]=positions[p];seq.push([side*x*span,z*span+(isUpper?.06:-.10),p]);}
    }
    const rings=[],tris=[],N=22,samples=[];
    for(let j=0;j<seq.length-1;j++){
      const start=seq[j],end=seq[j+1];
      for(let k=0;k<6;k++){
        const t=k/6,cornerA=seq[Math.max(j-1,0)],cornerB=seq[Math.min(j+2,seq.length-1)];
        const cat=(axis)=>.5*((2*start[axis])+(-cornerA[axis]+end[axis])*t+(2*cornerA[axis]-5*start[axis]+4*end[axis]-cornerB[axis])*t*t+(-cornerA[axis]+3*start[axis]-3*end[axis]+cornerB[axis])*t*t*t);
        samples.push([cat(0),cat(1),mix(start[2],end[2],t),Math.sin(Math.PI*t)**2]);
      }
    }
    samples.push([...seq[seq.length-1],0]);
    samples.forEach(([x,z,p,papilla],j)=>{
      const prev=samples[Math.max(0,j-1)],next=samples[Math.min(samples.length-1,j+1)],dx=next[0]-prev[0],dz=next[1]-prev[1],len=Math.hypot(dx,dz)||1;
      const taper=p>8?Math.max(.04,Math.sqrt(Math.max(0,1-(p-8)**2))):1;
      const rad=(.44+.16*clamp(p-3,0,1))*taper,ring=[];
      for(let i=0;i<N;i++){
        const a=TAU*i/N,off=rad*(1+.03*(1-papilla))*Math.cos(a),margin=Math.max(0,-Math.sin(a));
        ring.push([x-dz/len*off,dir*(1.04+.34*taper*Math.sin(a)-.18*papilla*margin),z+dx/len*off]);
      }
      rings.push(ring);
    });
    for(let j=0;j<rings.length-1;j++)for(let i=0;i<N;i++){
      const k=(i+1)%N,a=rings[j][i],b=rings[j][k],c=rings[j+1][i],d=rings[j+1][k];
      tris.push([a,b,c,pink,0],[b,d,c,pink,0]);
    }
    return tris;
  }
  let arches;
  function getArches(){
    if(arches)return arches;
    arches=[true,false].map(isUpper=>{
      const out=gingiva(isUpper);
      for(const side of [-1,1])for(let p=1;p<=8;p++)out.push(...crown(p,isUpper,side,fdi(isUpper,side,p)));
      return out;
    });
    return arches;
  }
  // Triangulated, extruded sagittal sections used for the process models.
  const curve = (start,segments) => {
    let list=[start],a=start;
    for(const s of segments){
      const [bx,by,cx,cy,dx,dy]=s;
      for(let i=1;i<=7;i++){const t=i/7,q=1-t; list.push([q*q*q*a[0]+3*q*q*t*bx+3*q*t*t*cx+t*t*t*dx,q*q*q*a[1]+3*q*q*t*by+3*q*t*t*cy+t*t*t*dy]);}
      a=[dx,dy];
    }
    if(Math.hypot(list[0][0]-a[0],list[0][1]-a[1])<.01)list.pop();
    return list;
  };
  const outlines={
    tooth:curve([-1.13,.68],[
      [-1.24,1.15,-1.32,1.63,-1.1,1.88],[-.84,2.20,-.70,2.18,-.44,1.94],[-.13,1.71,.00,1.68,.27,1.84],[.64,2.04,.84,2.19,1.05,1.99],[1.32,1.74,1.35,1.32,1.21,.83],[1.09,.42,.93,.15,.89,-.17],[.90,-.82,1.18,-1.71,1.30,-2.05],[1.33,-2.17,1.20,-2.3,1.09,-2.13],[.85,-1.94,.49,-1.12,.18,-.73],[-.02,-.49,-.17,-.60,-.32,-.89],[-.55,-1.26,-.75,-1.92,-1.00,-2.20],[-1.12,-2.33,-1.27,-2.28,-1.21,-2.11],[-1.00,-1.35,-.93,-.65,-.96,-.07],[-.97,.19,-1.04,.47,-1.13,.68]]),
    dentin:curve([-1.05,.50],[[-1.14,.97,-1.19,1.52,-.92,1.75],[-.72,1.88,-.47,1.55,-.18,1.52],[.19,1.32,.65,1.84,.87,1.77],[1.14,1.68,1.18,1.21,1.08,.8],[.97,.48,.84,.13,.84,-.21],[.90,-.85,1.12,-1.69,1.22,-2.04],[1.01,-1.90,.61,-1.12,.25,-.70],[.02,-.39,-.17,-.45,-.37,-.79],[-.65,-1.28,-.87,-1.97,-1.13,-2.14],[-.99,-1.46,-.82,-.68,-.89,-.06],[-.91,.15,-.99,.38,-1.05,.5]]),
    pulp:curve([-.69,1.25],[[-.52,.98,-.38,.96,-.14,.92],[.22,.85,.47,1.07,.70,1.22],[.66,.81,.67,.56,.58,.22],[.45,-.11,.60,-.67,.82,-1.28],[.69,-1.1,.35,-.54,.28,-.35],[.13,-.03,-.10,.01,-.3,-.26],[-.54,-.55,-.72,-1.25,-.87,-1.56],[-.71,-.84,-.57,-.46,-.55,-.17],[-.46,.42,-.68,.78,-.69,1.25]])
  };
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  function triangulate(poly) {
    const ix=Array.from(poly,(_,i)=>i),out=[];
    if(poly.reduce((s,a,i)=>{const b=poly[(i+1)%poly.length];return s+a[0]*b[1]-b[0]*a[1]},0)<0)ix.reverse();
    while(ix.length>2){
      let found=false;
      for(let j=0;j<ix.length;j++){
        const a=ix[(j+ix.length-1)%ix.length],b=ix[j],c=ix[(j+1)%ix.length];
        if(cross(poly[a],poly[b],poly[c])<1e-8)continue;
        if(ix.some(d=>d!==a&&d!==b&&d!==c&&cross(poly[a],poly[b],poly[d])>=0&&cross(poly[b],poly[c],poly[d])>=0&&cross(poly[c],poly[a],poly[d])>=0))continue;
        out.push([a,b,c]);ix.splice(j,1);found=true;break;
      }
      if(!found)break;
    }
    return out;
  }
  const triCache=new WeakMap();
  function solid(out,poly,x,y,z,back,sx,sy,color){
    const front=poly.map(([a,b])=>[a*sx+x,b*sy+y,z]);
    const rear=front.map(([a,b])=>[a,b,back]);
    let idx=triCache.get(poly);
    if(!idx){idx=triangulate(poly);triCache.set(poly,idx);}
    for(const [a,b,c] of idx)out.push([front[a],front[b],front[c],color,0],[rear[c],rear[b],rear[a],color,0]);
    for(let i=0;i<poly.length;i++){const j=(i+1)%poly.length;
      out.push([front[i],rear[i],front[j],color,0],[rear[i],rear[j],front[j],color,0]);}
  }
  function lineStrip(out,points,x,y,z,sx,sy,r,color){
    let last=null;
    points.forEach(([u,v],i)=>{
      const prev=points[Math.max(0,i-1)],next=points[Math.min(points.length-1,i+1)];
      const dx=(next[0]-prev[0])*sx,dy=(next[1]-prev[1])*sy,len=Math.hypot(dx,dy)||1;
      const off=r*sx,ux=-dy/len*off,uy=dx/len*off,cx=x+u*sx,cy=y+v*sy;
      const pair=[[cx+ux,cy+uy,z],[cx-ux,cy-uy,z]];
      if(last)out.push([last[0],last[1],pair[0],color,0],[last[1],pair[1],pair[0],color,0]);
      last=pair;
    });
  }
  const tubules=rgba('e7a957'),artery=rgba('ac4343'),vein=rgba('ab6d75');
  const vessels=[
    [curve([-.82,-1.43],[[-.59,-.68,-.43,-.33,-.4,.16],[-.38,.46,-.52,.65,-.49,.84]]),artery,.018],
    [curve([-.40,.22],[[-.38,.55,-.16,.63,-.04,.72]]),artery,.011],
    [curve([.70,-1.02],[[.52,-.50,.29,-.15,.3,.17],[.27,.40,.46,.62,.54,.94]]),vein,.019],
    [curve([.29,.18],[[.21,.48,.13,.48,-.07,.6]]),vein,.011]
  ];
  const rootTint=rgba('d9b98f');
  function shell(out,x,y,z,sx,sy){
    const poly=outlines.tooth;let prev=null,front=null;
    // The sagittal outline gradually narrows behind the cut face into the uncut half.
    for(const [rad,depth] of [[1,0],[1.012,-.08],[1.018,-.20],[.99,-.36],[.91,-.50],[.78,-.62],[.59,-.71],[.35,-.76],[.09,-.79]]){
      const ring=poly.map(([u,v])=>[x+u*sx*rad,y+v*sy*(.91+.09*rad),z+depth*sx]);
      if(!front)front=ring;
      if(prev)for(let i=0;i<ring.length;i++){
        const j=(i+1)%ring.length,c=poly[i][1]>.08?ivory:rootTint;
        out.push([prev[i],ring[i],prev[j],c,0],[prev[j],ring[i],ring[j],c,0]);
      }
      prev=ring;
    }
    let ix=triCache.get(poly);
    if(!ix){ix=triangulate(poly);triCache.set(poly,ix);}
    for(const [a,b,c] of ix){
      out.push([front[a],front[b],front[c],ivory,0],[prev[c],prev[b],prev[a],ivory,0]);
    }
    // Divide the cut face at the cervical level. This avoids carrying enamel onto the root.
    for(const [a,b,c] of ix){
      const tri=[front[a],front[b],front[c]],slice=[];
      for(let i=0;i<3;i++){
        const p=tri[i],q=tri[(i+1)%3],limit=y+.08*sy,inside=p[1]<=limit;
        if(inside)slice.push([p[0],p[1],p[2]+.001]);
        if(inside!==(q[1]<=limit)){const t=(limit-p[1])/(q[1]-p[1]);slice.push([mix(p[0],q[0],t),limit,z+.001]);}
      }
      for(let i=1;i+1<slice.length;i++)out.push([slice[0],slice[i],slice[i+1],rootTint,0]);
    }
  }
  function section(out,x,y,z,sx,sy=sx) {
    shell(out,x,y,z,sx,sy);
    solid(out,outlines.dentin,x,y,z+.012,z,sx,sy,warm);
    solid(out,outlines.pulp,x,y,z+.024,z+.012,sx,sy,pulp);
    for(const [line,c,width] of vessels)lineStrip(out,line,x,y,z+.030,sx,sy,width,c);
    for(let i=-8;i<=8;i++){
      const px=i/9,py=1.12-.16*(1-Math.abs(px));
      lineStrip(out,[[.66*px,py],[px*.77,py+.16],[px*.88,py+.32]],x,y,z+.018,sx,sy,.006,tubules);
    }
    for(const side of [-1,1])for(let j=0;j<8;j++){
      const v=.96-j*.12;
      lineStrip(out,[[side*.70,v],[side*.81,v+.05],[side*(.89+.055*v),v+.10]],x,y,z+.018,sx,sy,.005,tubules);
    }
  }
  const tissueBase=[[-2.92,-2.92],[2.92,-2.92],[2.92,.07],[2.38,.04],[1.88,.1],[1.39,.15],[.88,.08],[.31,.11],[-.24,.06],[-.78,.1],[-1.36,.13],[-1.96,.08],[-2.39,.12],[-2.92,.05]];
  const gum=tissueBase.map(([u,v])=>[u,v<-.5?-.08:v+.08]);
  const bone=rgba('e6bc90'),lesion=rgba('845434');
  function processScene(mode,phase) {
    const out=[];
    if(mode==='decay'){
      section(out,0,0,.58,1);
      const q=clamp(phase,0,3);
      if(q>.02){
        const depth=.015+(q<1?.09*q:q<2?.09+.19*(q-1):.28+.63*(q-2));
        const width=.035+q*.12;
        const c=q<1.6?rgba('f7edcb'):lesion;
        const shape=[[-width,1.82+width*.14],[-width*.46,1.735],[0,1.73],[width*.72,1.80],[width,1.83],[width*.73,1.73-depth*.55],[width*.13,1.75-depth],[-width*.65,1.74-depth*.78]];
        solid(out,shape,0,0,.62,.605,1,1,c);
      }
    }else{
      const i=Math.min(2,Math.floor(phase)),heights=[-2.02,-1.52,-1.13,-.13];
      const y=mix(heights[i],heights[i+1],phase-i);
      solid(out,tissueBase,0,0,-.50,-1.22,1,1,bone);
      const pore=rgba('cea57f');
      for(let i=0;i<48;i++){
        const px=-2.7+.49*(i%12)+.08*Math.sin(54*i),py=-2.58+.71*Math.floor(i/12)+.09*Math.cos(i*13),r=.025+.02*(1+Math.cos(7*i));
        const points=Array.from({length:7},(_,j)=>[px+r*Math.cos(TAU*j/7),py+r*.7*Math.sin(TAU*j/7),-.49]);
        for(let j=1;j<6;j++)out.push([points[0],points[j],points[j+1],pore,0]);
      }
      solid(out,gum,0,0,-.46,-1.25,1,1,pink);
      section(out,-1.48,-.27,.10,.70,.72);
      const rootStart=out.length;
      section(out,.86,y,.16,.86,.65);
      const developing=new Set();
      for(let j=rootStart;j<out.length;j++)for(const v of out[j].slice(0,3))developing.add(v);
      for(const v of developing)if(v[1]<y)v[1]=y+(v[1]-y)*(.35+.51*phase/3);
    }
    return out;
  }
  // A small software rasterizer keeps the lab usable without network or GPU support.
  const normalMaps=new WeakMap();
  function vertexNormals(mesh){
    let normals=normalMaps.get(mesh);
    if(normals)return normals;
    normals=new Map();
    for(const [a,b,c] of mesh){
      const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      for(const p of [a,b,c]){
        const n=normals.get(p)||[0,0,0];n[0]+=nx;n[1]+=ny;n[2]+=nz;normals.set(p,n);
      }
    }
    for(const n of normals.values()){
      const len=Math.hypot(...n)||1;n[0]/=len;n[1]/=len;n[2]/=len;
    }
    normalMaps.set(mesh,normals);
    return normals;
  }
  class SoftwareRenderer {
    constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.screen=document.createElement('canvas');this.blitter=this.screen.getContext('2d');}
    render(entries,view){
      const width=this.canvas.clientWidth,height=this.canvas.clientHeight;
      if(!width||!height)return;
      const ratio=Math.min(window.devicePixelRatio||1,1.45,960/width,670/height);
      const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio));
      if(this.canvas.width!==w||this.canvas.height!==h||!this.pixels){
        this.canvas.width=this.screen.width=w;this.canvas.height=this.screen.height=h;
        this.pixels=this.blitter.createImageData(w,h);this.depth=new Float32Array(w*h);this.ids=new Uint8Array(w*h);
      }
      this.depth.fill(-Infinity);this.ids.fill(0);this.pixels.data.fill(0);
      const scale=Math.min(w/view.sx,h/view.sy)*view.zoom;
      const cos=Math.cos(view.yaw),sin=Math.sin(view.yaw),cp=Math.cos(view.pitch),sp=Math.sin(view.pitch);
      for(const [triangles,yshift] of entries){
        const mapped=new Map(),normals=view.arch?vertexNormals(triangles):null;
        const illuminance=(nx,ny,nz)=>.67+.32*Math.max(0,-nx*.35-ny*.64+nz*.68)+.10*Math.pow(Math.max(0,-nx*.17-ny*.32+nz*.93),14);
        const project=v=>{
          let s=mapped.get(v);
          if(!s){const x=v[0]*cos+v[2]*sin,z=-v[0]*sin+v[2]*cos,y=v[1]+yshift;
            s=[w*.5+x*scale,h*.50-(y*cp-(z-(view.arch?.36:0))*sp)*scale,z*cp+y*sp];
            if(normals){
              const n=normals.get(v),nx=n[0]*cos+n[2]*sin,nz=-n[0]*sin+n[2]*cos;
              const depth=nz*cp+n[1]*sp,sign=depth>=0?1:-1;
              s[3]=illuminance(nx*sign,-(n[1]*cp-nz*sp)*sign,depth*sign);
            }
            mapped.set(v,s);}
          return s;
        };
        for(const [v1,v2,v3,color,id] of triangles){
          const a=project(v1),b=project(v2),c=project(v3),ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1];
          const det=ux*vy-uy*vx;if(Math.abs(det)<.0001)continue;
          const dz1=(b[2]-a[2])*scale,dz2=(c[2]-a[2])*scale;
          let nx=uy*dz2-dz1*vy,ny=dz1*vx-ux*dz2,nz=det;
          const length=Math.hypot(nx,ny,nz)*Math.sign(nz);
          nx/=length;ny/=length;nz/=length;
          const lit=illuminance(nx,ny,nz);
          const col=id&&id===view.selected?[226,239,122]:color;
          const l0=normals?a[3]:lit,ld1=normals?b[3]-l0:0,ld2=normals?c[3]-l0:0;
          const xmin=clamp(Math.floor(Math.min(a[0],b[0],c[0])),0,w-1),xmax=clamp(Math.ceil(Math.max(a[0],b[0],c[0])),0,w-1),
            ymin=clamp(Math.floor(Math.min(a[1],b[1],c[1])),0,h-1),ymax=clamp(Math.ceil(Math.max(a[1],b[1],c[1])),0,h-1);
          for(let row=ymin;row<=ymax;row++){
            const dy=row+.5-a[1];
            let ub=((xmin+.5-a[0])*vy-dy*vx)/det,vc=(ux*dy-uy*(xmin+.5-a[0]))/det;
            for(let x=xmin;x<=xmax;x++,ub+=vy/det,vc-=uy/det){
              if(ub<-.0001||vc<-.0001||ub+vc>1.0001)continue;
              const depth=a[2]+ub*(b[2]-a[2])+vc*(c[2]-a[2]),k=row*w+x;
              if(depth<this.depth[k])continue;
              this.depth[k]=depth;this.ids[k]=id;
              const p=this.pixels.data,l=k*4,bright=l0+ub*ld1+vc*ld2;p[l]=col[0]*bright;p[l+1]=col[1]*bright;p[l+2]=col[2]*bright;p[l+3]=255;
            }
          }
        }
      }
      this.blitter.putImageData(this.pixels,0,0);
      const ctx=this.ctx;
      ctx.clearRect(0,0,w,h);ctx.drawImage(this.screen,0,0);
    }
    pick(x,y){const rect=this.canvas.getBoundingClientRect();const col=Math.floor((x-rect.left)*this.canvas.width/rect.width),row=Math.floor((y-rect.top)*this.canvas.height/rect.height);return this.ids?.[col+row*this.canvas.width]||0;}
  }
  // Reuse the static arch buffers. Animated cross-sections share a dynamic buffer.
  class GPURenderer {
    constructor(canvas,gl){
      this.canvas=canvas;this.gl=gl;this.archBuffers=new Map();this.dynamic={buffer:gl.createBuffer()};this.last=null;
      const shader=(type,source)=>{
        const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);
        if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
        return sh;
      };
      const vs=shader(gl.VERTEX_SHADER,`
        attribute vec3 position, normal, color;
        attribute float tooth;
        uniform vec4 angles;
        uniform vec2 zoom;
        uniform float shift, centerZ;
        varying vec3 vNormal, vColor;
        varying float vTooth;
        varying vec3 local;
        void main(){
          vec2 xz=vec2(angles.x*position.x+angles.y*position.z,-angles.y*position.x+angles.x*position.z);
          float y=position.y+shift;
          float depth=xz.y*angles.z+y*angles.w;
          gl_Position=vec4(xz.x*zoom.x,(y*angles.z-(xz.y-centerZ)*angles.w)*zoom.y,-depth*.06,1.);
          vec3 n=vec3(angles.x*normal.x+angles.y*normal.z,normal.y,-angles.y*normal.x+angles.x*normal.z);
          vNormal=vec3(n.x,n.y*angles.z-n.z*angles.w,n.z*angles.z+n.y*angles.w);
          vColor=color;vTooth=tooth;local=position;
        }`);
      const fs=shader(gl.FRAGMENT_SHADER,`
        precision mediump float;
        uniform float picking,selected,sectionMode;
        varying vec3 vNormal,vColor;
        varying float vTooth;
        varying vec3 local;
        void main(){
          if(picking>.5){gl_FragColor=vec4(vTooth/255.,0.,0.,1.);return;}
          vec3 n=normalize(vNormal);if(n.z<0.)n=-n;
          vec3 base=abs(vTooth-selected)<.2&&vTooth>.5?vec3(.84,.92,.42):vColor;
          vec3 L=normalize(vec3(-.48,.72,.65));
          float key=max(dot(n,L),0.);
          float fill=max(dot(n,normalize(vec3(.87,.21,.32))),0.);
          float sheen=pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),28.);
          float rim=pow(1.-clamp(n.z,0.,1.),3.);
          vec3 rgb=base*(.52+.47*key+.11*fill)+vec3(.17,.16,.13)*sheen+vec3(.08,.10,.10)*rim;
          if(sectionMode>.5){
            float grain=.5+.5*sin(173.*local.x+32.*sin(2.6*local.y)+.7*sin(14.*local.y));
            float tint=smoothstep(.07,.56,vColor.r-vColor.b);
            float sheenBand=.5+.5*cos(2.1*local.x+.55*local.y);
            rgb*=.91+.08*sheenBand+.033*grain*tint;
            rgb+=.025*sheenBand*vec3(1.,.91,.8);
          }
          gl_FragColor=vec4(rgb,1.);
        }`);
      const prog=gl.createProgram();gl.attachShader(prog,vs);gl.attachShader(prog,fs);gl.linkProgram(prog);
      if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
      gl.deleteShader(vs);gl.deleteShader(fs);this.program=prog;
      this.attr={};this.un={};
      for(const k of ['position','normal','color','tooth'])this.attr[k]=gl.getAttribLocation(prog,k);
      for(const k of ['angles','zoom','shift','centerZ','picking','selected','sectionMode'])this.un[k]=gl.getUniformLocation(prog,k);
    }
    pack(mesh,arch){
      if(arch&&this.archBuffers.has(mesh))return this.archBuffers.get(mesh);
      if(!arch&&this.dynamic.source===mesh)return this.dynamic;
      const node=arch?{buffer:this.gl.createBuffer()}:this.dynamic,arr=new Float32Array(mesh.length*30);
      const normals=arch?vertexNormals(mesh):null;
      let i=0;
      for(const [a,b,c,col,id] of mesh){
        let normal;
        if(!arch){
          const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
          normal=[y*w-z*v,z*u-x*w,x*v-y*u];const len=Math.hypot(...normal)||1;normal=normal.map(k=>k/len);
        }
        for(const pt of [a,b,c]){
          const n=normals?normals.get(pt):normal;
          for(const value of [pt[0],pt[1],pt[2],n[0],n[1],n[2],col[0]/255,col[1]/255,col[2]/255,id])arr[i++]=value;
        }
      }
      const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,node.buffer);gl.bufferData(gl.ARRAY_BUFFER,arr,arch?gl.STATIC_DRAW:gl.DYNAMIC_DRAW);
      node.count=mesh.length*3;node.source=mesh;if(arch)this.archBuffers.set(mesh,node);return node;
    }
    render(entries,view,picking=false){
      if(!picking)this.last=[entries,view];
      const canvas=this.canvas,gl=this.gl;
      const w=Math.round(canvas.clientWidth*Math.min(window.devicePixelRatio||1,2)),h=Math.round(canvas.clientHeight*Math.min(window.devicePixelRatio||1,2));
      if(!w||!h)return;
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.DITHER);gl.useProgram(this.program);
      const scale=Math.min(w/view.sx,h/view.sy)*view.zoom;
      gl.uniform4f(this.un.angles,Math.cos(view.yaw),Math.sin(view.yaw),Math.cos(view.pitch),Math.sin(view.pitch));
      gl.uniform2f(this.un.zoom,2*scale/w,2*scale/h);gl.uniform1f(this.un.centerZ,view.arch?.36:0);
      gl.uniform1f(this.un.picking,picking?1:0);gl.uniform1f(this.un.selected,view.selected||0);gl.uniform1f(this.un.sectionMode,view.arch?0:1);
      for(const [tris,shift] of entries){
        const node=this.pack(tris,view.arch);
        gl.bindBuffer(gl.ARRAY_BUFFER,node.buffer);
        for(const [attr,size,offset] of [['position',3,0],['normal',3,12],['color',3,24],['tooth',1,36]]){
          gl.vertexAttribPointer(this.attr[attr],size,gl.FLOAT,false,40,offset);gl.enableVertexAttribArray(this.attr[attr]);
        }
        gl.uniform1f(this.un.shift,shift);gl.drawArrays(gl.TRIANGLES,0,node.count);
      }
    }
    pick(x,y){
      if(!this.last)return 0;
      const c=this.canvas,r=c.getBoundingClientRect(),px=new Uint8Array(4),[mesh,view]=this.last,gl=this.gl;
      this.render(mesh,view,true);
      const col=Math.floor((x-r.left)*c.width/r.width),row=c.height-1-Math.floor((y-r.top)*c.height/r.height);
      gl.readPixels(col,row,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
      this.render(mesh,view);
      return px[0];
    }
    dispose(){
      const gl=this.gl;for(const node of this.archBuffers.values())gl.deleteBuffer(node.buffer);
      gl.deleteBuffer(this.dynamic.buffer);gl.deleteProgram(this.program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  }
  const createRenderer=canvas=>{
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:false});
    if(gl)return new GPURenderer(canvas,gl);
    return new SoftwareRenderer(canvas);
  };
  const controls={
    play:'<path d="m8 5 11 7-11 7Z"/>',pause:'<path d="M8 5v14M16 5v14"/>',left:'<path d="m14 6-6 6 6 6"/>',right:'<path d="m10 6 6 6-6 6"/>',
    rotate:'<path d="M4 9a8 8 0 1 1 .5 7M4 4v5h5"/>',minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14M12 5v14"/>',
    arrow:'<path d="M4 12h15m-5-5 5 5-5 5"/>',orbit:'<ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-30 12 12)"/><circle cx="12" cy="12" r="6"/>',
    arch:'<path d="M3 5c0 5-1 15 9 15s9-10 9-15l-3 1c0 5 0 10-6 10S6 11 6 6Z"/><path d="m8 15-2 2m10-2 2 2m-6-1v3"/>',decay:'<path d="M4 6q2-4 8-1 6-3 8 1 2 4-2 9l-2 6-4-7-4 7-2-7Q3 9 4 6Z"/><path d="m11 5-1 4 3 1-1 3"/>',
    eruption:'<path d="M2 15h5m10 0h5M8 17c-2-5-3-8-1-9 2-1 3 1 5 1s3-2 5-1c2 1 1 5-1 9m-4-12V2m-2 2 2-2 2 2"/>',compare:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M12 4v16"/>',
    target:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>'
  };
  const ico=key=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+controls[key]+'</svg>';
  const connected=new WeakMap();
  function mount(container,options={}){
    if(typeof container==='string')container=document.querySelector(container);
    if(!container)return;
    connected.get(container)?.destroy();
    let mode='',jaw='both',tooth=16,phase=0,opening=.74,playing=false,raf=0,dirty=true,prev=0,elapsed=0;
    let view={yaw:.4,pitch:.25,zoom:1,sx:9.1,sy:5.8,selected:tooth},pointer=null,dead=false,comparison=false,baseRenderer=null,baseMesh=null,camera='default';
    let challenge=null,round=0;
    const tasks=[36,23,14,47,21,45,12,28];
    container.innerHTML='<div class="dnl"><nav class="dnl-modes" aria-label="Сценарии лаборатории">'+modes.map(([key,label])=>'<button type="button" data-mode="'+key+'">'+ico(key)+label+'</button>').join('')+'</nav><div class="dnl-layout"><div class="dnl-stage"><div class="dnl-stage-head"><span class="dnl-stage-tag"></span><label class="dnl-camera">'+ico('orbit')+'<select aria-label="Ракурс лабораторной модели"></select></label></div><div class="dnl-scenes"><div class="dnl-pane dnl-baseline" hidden><canvas aria-label="Исходное состояние модели"></canvas><span class="dnl-pane-tag">Исходное состояние</span></div><div class="dnl-pane"><canvas class="dnl-live" tabindex="0" aria-label="Трёхмерная модель. Стрелки поворачивают вид, плюс и минус меняют масштаб."></canvas><span class="dnl-active-tag dnl-pane-tag" hidden></span></div></div><div class="dnl-screen-tools"><span class="dnl-drag">'+ico('orbit')+' Вращайте модель</span><div class="dnl-tool-group">'+[['minus','Уменьшить'],['plus','Увеличить'],['rotate','Исходный вид']].map(([id,title])=>'<button type="button" data-tool="'+id+'" aria-label="'+title+'" title="'+title+'">'+ico(id)+'</button>').join('')+'</div></div></div><section class="dnl-panel" aria-label="Управление моделью"></section></div></div>';
    const el=container.firstElementChild,canvas=el.querySelector('.dnl-live'),panel=el.querySelector('.dnl-panel'),tag=el.querySelector('.dnl-stage-tag'),renderer=createRenderer(canvas);
    const stage=el.querySelector('.dnl-stage'),basePane=el.querySelector('.dnl-baseline'),baseCanvas=basePane.querySelector('canvas'),activeTag=el.querySelector('.dnl-active-tag'),cam=el.querySelector('.dnl-camera select');
    const invalidate=()=>{dirty=true;if(!dead&&!raf)raf=requestAnimationFrame(frame);};
    const hasTooth=n=>jaw==='both'||(jaw==='upper'&&upper(n))||(jaw==='lower'&&!upper(n));
    function reset(){
      camera='default';cam.value=camera;view.zoom=1;view.arch=mode==='arch';
      if(view.arch){view.yaw=jaw==='both'?.52:.08;view.pitch=jaw==='both'?.26:jaw==='upper'?-1.18:1.18;view.sx=jaw==='both'?9.25:8.6;view.sy=jaw==='both'?5.8:7.1;}
      else{view.yaw=mode==='decay'?-.32:-.16;view.pitch=.09;view.sx=mode==='decay'?3.8:6.7;view.sy=mode==='decay'?5.2:5.4;}
      invalidate();
    }
    function setCamera(key){
      if(key==='default')return reset();
      camera=key;cam.value=key;
      const poses={front:[0,0],side:[.94,.12],top:[0,jaw==='upper'?-1.48:1.48]};
      if(poses[key])[view.yaw,view.pitch]=poses[key];
      invalidate();
    }
    function setMode(key){
      mode=modes.some(([m])=>m===key)?key:'arch';phase=0;playing=false;elapsed=0;
      comparison=false;baseMesh=null;challenge=null;
      basePane.hidden=true;activeTag.hidden=true;stage.classList.remove('dnl-comparing');
      tag.textContent=({arch:'Постоянный прикус',decay:'Продольный срез',eruption:'Боковой сегмент'})[mode];
      el.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
      cam.innerHTML=[['default','Объёмный вид'],['front','Спереди'],['side','Сбоку'],...(mode==='arch'?[['top','По оси дуги']]:[]),['free','Свободный вид']].map(([k,t])=>'<option '+(k==='free'?'disabled ':'')+'value="'+k+'">'+t+'</option>').join('');
      reset();drawPanel();
    }
    function drawPanel(){
      const link='<a class="dnl-source" href="'+sources[mode][1]+'" target="_blank" rel="noopener">'+sources[mode][0]+' ↗</a>';
      if(mode==='arch'){
        const teeth=[];for(let q=1;q<=4;q++)for(let p=1;p<=8;p++){const n=q*10+p;if(hasTooth(n))teeth.push(n);}
        panel.innerHTML='<div class="dnl-panel-head"><span class="dnl-kicker">Анатомия дуг</span><h3>Окклюзия</h3><p>Выберите зуб на модели или в списке FDI.</p></div><fieldset><legend>Зубные ряды</legend><div class="dnl-jaws">'+[['both','Обе дуги'],['upper','Верхняя'],['lower','Нижняя']].map(([j,t])=>'<button type="button" data-jaw="'+j+'" aria-pressed="'+(j===jaw)+'">'+t+'</button>').join('')+'</div></fieldset>'+
          (jaw==='both'?'<div class="dnl-motion"><div class="dnl-heading-line"><label for="dnl-opening">Раскрытие дуг</label><output class="dnl-value"></output></div><input class="dnl-range" id="dnl-opening" aria-label="Раскрытие зубных дуг" type="range" min="0" max="100" step="1"><div class="dnl-range-label"><span>Смыкание</span><span>Открывание</span></div><button type="button" class="dnl-play"></button></div>':'')+
          '<div class="dnl-focus"><div class="dnl-heading-line"><label for="dnl-tooth">Зуб по FDI</label><button class="dnl-find" type="button" data-find>'+ico('target')+' Самопроверка</button></div><select id="dnl-tooth" class="dnl-tooth">'+teeth.map(n=>'<option '+(n===tooth?'selected ':'')+'value="'+n+'">'+n+' · '+groups[n%10]+' ('+quadrantNames[Math.floor(n/10)]+')</option>').join('')+'</select><div class="dnl-challenge" hidden><strong></strong><p role="status"></p><button type="button" class="dnl-ch-next" hidden>Следующее задание</button></div><button type="button" class="dnl-open">Изучить зуб '+tooth+' '+ico('arrow')+'</button></div><div class="dnl-reference"><details><summary>О движении дуг</summary><p>Схема показывает вертикальное сближение и расхождение зубных рядов. Движения головок нижней челюсти в суставных ямках здесь опущены.</p></details>'+link+'</div>';
      }else{
        panel.innerHTML='<div class="dnl-panel-head"><span class="dnl-kicker">Динамика процесса</span><h3>'+modes.find(([key])=>key===mode)[1]+'</h3></div><div class="dnl-transport"><div class="dnl-heading-line"><label for="dnl-timeline">Этап <b class="dnl-count"></b> / 4</label><output class="dnl-value"></output></div><input type="range" id="dnl-timeline" class="dnl-timeline" min="0" max="300" value="0" step="1" aria-label="Ход процесса"><div class="dnl-step-tools"><button type="button" class="dnl-prev" aria-label="Предыдущий этап">'+ico('left')+'</button><button type="button" class="dnl-play"></button><button type="button" class="dnl-next" aria-label="Следующий этап">'+ico('right')+'</button></div></div><div class="dnl-phase-list">'+phases[mode].map(([title],i)=>'<button type="button" data-phase="'+i+'"><span class="dnl-num">'+String(i+1).padStart(2,'0')+'</span>'+title+'</button>').join('')+'</div><div class="dnl-description" aria-live="polite"><p></p></div><button type="button" class="dnl-compare" aria-pressed="'+comparison+'">'+ico('compare')+' Сравнить с началом</button><div class="dnl-reference">'+link+'</div>';
      }
      syncPanel();if(challenge)updateChallenge();
    }
    function updateProgress(){
      const progress=mode==='arch'?opening:phase/3,value=Math.round(progress*100),input=panel.querySelector('input[type=range]');
      if(!input)return;
      const next=mode==='arch'?value:Math.round(phase*100);
      if(input.value!==String(next))input.value=next;
      input.style.setProperty('--progress',value+'%');panel.querySelector('.dnl-value').textContent=value+'%';
      input.setAttribute('aria-valuetext',mode==='arch'?value+' процентов раскрытия':'Этап '+(Math.floor(phase)+1)+' из 4: '+phases[mode][Math.floor(phase)][0]);
    }
    function syncPanel(){
      const btn=panel.querySelector('.dnl-play');
      if(btn){const txt=playing?'Пауза':(mode!=='arch'&&phase===3?'Сначала':'Воспроизвести');btn.title=txt;btn.setAttribute('aria-label',txt);btn.innerHTML=ico(playing?'pause':'play')+txt;}
      updateProgress();if(mode==='arch')return;
      const i=clamp(Math.floor(phase+.00001),0,3),[title,body]=phases[mode][i];
      const counter=panel.querySelector('.dnl-count');
      if(counter.textContent!==String(i+1)){
        counter.textContent=i+1;panel.querySelector('.dnl-description p').textContent=body;activeTag.textContent=title;
        panel.querySelectorAll('[data-phase]').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      }
      panel.querySelector('.dnl-prev').disabled=phase<=.001;panel.querySelector('.dnl-next').disabled=i===3;
    }
    function select(n){
      if(!hasTooth(n)||!groups[n%10]||!quadrantNames[Math.floor(n/10)])return;
      tooth=n;view.selected=n;panel.querySelector('.dnl-tooth').value=String(n);panel.querySelector('.dnl-open').innerHTML='Изучить зуб '+n+' '+ico('arrow');
      if(challenge&&!challenge.solved){
        challenge.solved=n===challenge.target;
        challenge.feedback=challenge.solved?'Верно. Это зуб '+n+' по FDI.':'Вы выбрали '+n+' · '+groups[n%10].toLowerCase()+'. Попробуйте ещё раз.';
        updateChallenge();
      }
      invalidate();
    }
    function startChallenge(){
      const list=tasks.filter(n=>hasTooth(n)),target=list[round++%list.length];challenge={target,solved:false,feedback:'Укажите зуб на модели или выберите номер FDI.'};view.selected=0;
      panel.querySelector('.dnl-tooth').selectedIndex=-1;updateChallenge();invalidate();
    }
    function updateChallenge(){
      const box=panel.querySelector('.dnl-challenge'),find=panel.querySelector('.dnl-find');
      box.hidden=!challenge;find.setAttribute('aria-pressed',String(!!challenge));
      panel.querySelector('.dnl-open').hidden=!!challenge&&!challenge.solved;
      if(!challenge)return;
      const n=challenge.target,quadrant=Math.floor(n/10);
      box.querySelector('strong').textContent='Найдите '+groups[n%10].toLowerCase()+' '+(quadrant<=2?'верхней':'нижней')+' челюсти '+([1,4].includes(quadrant)?'справа':'слева')+'.';
      box.querySelector('p').textContent=challenge.feedback;
      box.querySelector('.dnl-ch-next').hidden=!challenge.solved;
    }
    function toggle(){
      if(mode!=='arch'&&phase>=3)phase=0;
      if(mode==='arch'&&!playing)elapsed=Math.acos(clamp(1-2*opening,-1,1))/1.2;
      playing=!playing;prev=0;syncPanel();invalidate();
    }
    function goPhase(i){playing=false;phase=clamp(i,0,3);syncPanel();invalidate();}
    function adjustZoom(sign){view.zoom=clamp(view.zoom+sign*.12,.64,1.82);invalidate();}
    function frame(now){
      raf=0;if(dead)return;
      if(playing){
        const dt=prev?Math.min(.20,(now-prev)/1000):0;elapsed+=dt;
        if(mode==='arch')opening=(1-Math.cos(elapsed*1.2))/2;
        else {phase=Math.min(3,phase+dt*.32);if(phase>=3)playing=false;}
        if(mode!=='arch'&&(phase>=3||Math.floor(phase)+1!==Number(panel.querySelector('.dnl-count').textContent)))syncPanel();
        else updateProgress();dirty=true;
      }
      prev=now;
      if(dirty){
        let entries;
        if(mode==='arch'){
          const [up,low]=getArches(),d=jaw==='both'?opening*.75:0;
          entries=jaw==='upper'?[[up,-.80]]:jaw==='lower'?[[low,.80]]:[[up,d],[low,-d]];
        }else{
          const i=Math.min(2,Math.floor(phase)),frac=clamp(phase-i,0,1),shift=mode==='eruption'?.82:0;
          entries=[[processScene(mode,i+smooth(frac)),shift]];
          if(comparison){baseMesh??=processScene(mode,0);baseRenderer.render([[baseMesh,shift]],view);}
        }
        renderer.render(entries,view);dirty=false;
      }
      if(playing)raf=requestAnimationFrame(frame);
    }
    function compare(){
      comparison=!comparison;basePane.hidden=!comparison;activeTag.hidden=!comparison;
      stage.classList.toggle('dnl-comparing',comparison);panel.querySelector('.dnl-compare').setAttribute('aria-pressed',String(comparison));
      if(comparison){baseRenderer??=createRenderer(baseCanvas);if(phase<.01)goPhase(3);}
      invalidate();
    }
    el.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.mode){if(b.dataset.mode!==mode){setMode(b.dataset.mode);options.onModeChange?.(mode);}return;}
      if(b.dataset.jaw){
        jaw=b.dataset.jaw;playing=false;challenge=null;
        if(!hasTooth(tooth))tooth=(jaw==='upper'?10:30)+tooth%10;
        view.selected=tooth;reset();drawPanel();panel.querySelector('[data-jaw="'+jaw+'"]').focus({preventScroll:true});return;
      }
      if(b.dataset.tool==='rotate')reset();
      if(b.dataset.tool==='minus')adjustZoom(-1);
      if(b.dataset.tool==='plus')adjustZoom(1);
      if(b.classList.contains('dnl-play'))toggle();
      if(b.classList.contains('dnl-prev'))goPhase(Math.ceil(phase)-1);
      if(b.classList.contains('dnl-next'))goPhase(Math.floor(phase)+1);
      if(b.hasAttribute('data-phase'))goPhase(Number(b.dataset.phase));
      if(b.classList.contains('dnl-compare'))compare();
      if(b.classList.contains('dnl-open'))options.onSelectTooth?.(tooth);
      if(b.classList.contains('dnl-ch-next'))startChallenge();
      if(b.hasAttribute('data-find')){
        if(challenge){challenge=null;view.selected=tooth;panel.querySelector('.dnl-tooth').value=String(tooth);updateChallenge();invalidate();}
        else startChallenge();
      }
    });
    el.addEventListener('change',e=>{
      if(e.target.matches('.dnl-tooth'))select(Number(e.target.value));
      if(e.target===cam)setCamera(e.target.value);
    });
    el.addEventListener('input',e=>{
      if(e.target.matches('.dnl-range')){playing=false;opening=Number(e.target.value)/100;syncPanel();invalidate();}
      else if(e.target.matches('.dnl-timeline'))goPhase(Number(e.target.value)/100);
    });
    el.querySelector('.dnl-scenes').addEventListener('pointerdown',e=>{
      if(pointer||e.button!==0)return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY,total:0};e.target.setPointerCapture(e.pointerId);
    });
    el.querySelector('.dnl-scenes').addEventListener('pointermove',e=>{
      if(!pointer||e.pointerId!==pointer.id)return;const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;pointer.total+=Math.abs(dx)+Math.abs(dy);
      if(pointer.total>2)cam.value='free';view.yaw+=dx*.011;view.pitch=clamp(view.pitch+dy*.009,-1.50,1.50);pointer.x=e.clientX;pointer.y=e.clientY;invalidate();
    });
    el.querySelector('.dnl-scenes').addEventListener('pointerup',e=>{
      if(!pointer||e.pointerId!==pointer.id)return;
      if(pointer.total<6&&mode==='arch'){const picked=renderer.pick(e.clientX,e.clientY);if(picked)select(picked);}
      pointer=null;
    });
    el.querySelector('.dnl-scenes').addEventListener('pointercancel',()=>pointer=null);
    canvas.addEventListener('keydown',e=>{
      const handlers={ArrowLeft:()=>view.yaw-=.12,ArrowRight:()=>view.yaw+=.12,ArrowUp:()=>view.pitch=clamp(view.pitch+.12,-1.5,1.5),ArrowDown:()=>view.pitch=clamp(view.pitch-.12,-1.5,1.5),'+':()=>adjustZoom(1),'=':()=>adjustZoom(1),'-':()=>adjustZoom(-1),Home:reset};
      if(handlers[e.key]){e.preventDefault();handlers[e.key]();if(e.key.startsWith('Arrow'))cam.value='free';invalidate();}
    });
    const watcher=new ResizeObserver(invalidate);watcher.observe(canvas);
    const api={setMode,destroy(){dead=true;cancelAnimationFrame(raf);watcher.disconnect();renderer.dispose?.();baseRenderer?.dispose?.();el.remove();connected.delete(container);}};
    connected.set(container,api);setMode(options.mode||'arch');return api;
  }
  window.DentalLab={mount,unmount:container=>connected.get(container)?.destroy()};
})();
