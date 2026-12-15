/* Assembly preview uses the binary STL coordinates and millimetres used for fabrication. */
(() => {
  'use strict';
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), mix=(a,b,t)=>a+(b-a)*t;
  const names=['enamel','dentin','wax'], files=names.map(n=>'FDI36_'+n+'.stl');
  const palette=[[.97,.93,.80],[.82,.61,.36],[1,.52,.13]];
  const cutPalette=[[.99,.95,.81],[.90,.70,.44],[1,.58,.16]];
  const sectionY=-.025; // Avoid coplanar facets on the centre plane.
  const normalise=(x,y,z)=>{const d=Math.hypot(x,y,z)||1;return [x/d,y/d,z/d];};
  function readMesh(bytes){
    const view=new DataView(bytes), count=bytes.byteLength>=84?view.getUint32(80,true):0;
    if(!count||bytes.byteLength!==84+50*count||count>1500000)throw Error('Некорректная геометрия STL');
    const result=new Float32Array(count*18),flat=new Float32Array(count*3),vertices=new Map(),welded=new Array(count*3);
    const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
    for(let i=0;i<count;i++){
      const start=84+50*i+12, base=i*18, ids=[];
      for(let j=0;j<3;j++){
        const v=base+j*6, f=start+j*12;
        for(let k=0;k<3;k++){
          const coord=view.getFloat32(f+4*k,true);
          if(!Number.isFinite(coord))throw Error('Некорректные координаты STL');
          result[v+k]=coord;low[k]=Math.min(low[k],coord);high[k]=Math.max(high[k],coord);
        }
        const key=Math.round(result[v]*10000)+','+Math.round(result[v+1]*10000)+','+Math.round(result[v+2]*10000);
        let adjacent=vertices.get(key);if(!adjacent){adjacent=[];vertices.set(key,adjacent);}ids.push(adjacent);welded[i*3+j]=adjacent;
      }
      const ax=result[base+6]-result[base],ay=result[base+7]-result[base+1],az=result[base+8]-result[base+2];
      const bx=result[base+12]-result[base],by=result[base+13]-result[base+1],bz=result[base+14]-result[base+2];
      const n=normalise(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx);flat.set(n,i*3);
      // A wide planar seat may meet many thin rim triangles. Weight normals
      // by their corner angles so tessellation density does not bias shading.
      for(let j=0;j<3;j++){
        const o=base+6*j,u=base+6*((j+1)%3),v=base+6*((j+2)%3);
        const dx=result[u]-result[o],dy=result[u+1]-result[o+1],dz=result[u+2]-result[o+2];
        const ex=result[v]-result[o],ey=result[v+1]-result[o+1],ez=result[v+2]-result[o+2];
        const angle=Math.atan2(Math.hypot(dy*ez-dz*ey,dz*ex-dx*ez,dx*ey-dy*ex),dx*ex+dy*ey+dz*ez);
        ids[j].push([n[0],n[1],n[2],angle]);
      }
    }
    for(let i=0;i<result.length;i+=6){
      const fi=Math.floor(i/18)*3,fx=flat[fi],fy=flat[fi+1],fz=flat[fi+2];
      const horizontal=Math.abs(fz)>.999999;
      let sx=0,sy=0,sz=0;
      for(const [nx,ny,nz,angle] of welded[i/6]){
        const aligned=fx*nx+fy*ny+fz*nz;
        if(aligned<.76||horizontal&&Math.abs(nz)<.999999)continue;
        sx+=nx*angle;sy+=ny*angle;sz+=nz*angle;
      }
      const length=Math.hypot(sx,sy,sz);
      result[i+3]=length?sx/length:fx;result[i+4]=length?sy/length:fy;result[i+5]=length?sz/length:fz;
    }
    return {all:result,low,high};
  }

  // Cap each hollow shell using even/odd planar intersections. The pulp lumen
  // and the crown socket remain holes in the cut, including on concave faces.
  function sectionMesh(mesh){
    if(mesh.section)return mesh.section;
    const data=mesh.all,skin=[],segments=[],levels=[];
    for(let i=0;i<data.length;i+=18){
      const tri=[data.subarray(i,i+6),data.subarray(i+6,i+12),data.subarray(i+12,i+18)];
      const poly=[],cross=[];
      for(let j=0;j<3;j++){
        const a=tri[j],b=tri[(j+1)%3],inA=a[1]<=sectionY,inB=b[1]<=sectionY;
        if(inA)poly.push(a);
        if(inA!==inB){
          const t=(sectionY-a[1])/(b[1]-a[1]);
          const v=Array.from(a,(c,k)=>mix(c,b[k],t));v[1]=sectionY;poly.push(v);cross.push(v);
        }
      }
      for(let j=1;j+1<poly.length;j++)skin.push(...poly[0],...poly[j],...poly[j+1]);
      if(cross.length===2&&Math.abs(cross[0][2]-cross[1][2])>1e-7){
        const [a,b]=cross.sort((p,q)=>p[2]-q[2]);
        segments.push({z0:a[2],z1:b[2],x0:a[0],slope:(b[0]-a[0])/(b[2]-a[2])});levels.push(a[2],b[2]);
      }
    }
    levels.sort((a,b)=>a-b);const unique=levels.filter((v,i)=>!i||v-levels[i-1]>1e-6);
    segments.sort((a,b)=>a.z0-b.z0);
    let active=[],next=0;const cap=[],at=(seg,z)=>seg.x0+(z-seg.z0)*seg.slope;
    const vert=(x,z)=>[x,sectionY,z,0,1,0];
    for(let k=0;k+1<unique.length;k++){
      const z0=unique[k],z1=unique[k+1],mid=(z0+z1)*.5;
      active=active.filter(s=>s.z1>mid);
      while(next<segments.length&&segments[next].z0<=mid){const s=segments[next++];if(s.z1>mid)active.push(s);}
      active.sort((a,b)=>at(a,mid)-at(b,mid));
      for(let j=0;j+1<active.length;j+=2){
        const l=active[j],r=active[j+1],a=vert(at(l,z0),z0),b=vert(at(r,z0),z0),c=vert(at(r,z1),z1),d=vert(at(l,z1),z1);
        cap.push(...a,...d,...c,...a,...c,...b);
      }
    }
    mesh.section={skin:new Float32Array(skin),cap:new Float32Array(cap)};return mesh.section;
  }
  const vs='attribute vec3 pos,norm;uniform mat3 camera;uniform vec3 center;uniform vec2 scale;uniform float lift;varying vec3 normalV;varying float heightW;void main(){vec3 p=camera*(pos+vec3(0.,0.,lift)-center);gl_Position=vec4(p.x*scale.x,p.y*scale.y,-p.z*.004,1.);normalV=camera*norm;heightW=pos.z;}';
  const fs='precision mediump float;uniform vec3 base;uniform float cap,level,wax,shine,ghost;varying vec3 normalV;varying float heightW;void main(){if(wax>.5&&heightW<level)discard;vec3 n=normalize(normalV);if(!gl_FrontFacing)n=-n;vec3 l=normalize(vec3(-.52,.83,1.05));float diff=max(0.,dot(n,l)),spec=pow(max(0.,dot(n,normalize(l+vec3(0.,0.,1.)))),32.);float rim=pow(1.-abs(n.z),2.);vec3 c=base*(.50+.49*diff+.08*max(0.,n.y)) + vec3(.88,.90,.82)*spec*shine+vec3(.80,.88,.80)*rim*.065;if(cap>.5)c=base*(.88+.08*diff);gl_FragColor=vec4(c,ghost>0.?.29:1.);}';
  function gpuRenderer(gl){
    const shaders=[];
    function shader(type,source){
      const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error('Не удалось подготовить 3D-изображение');
      shaders.push(sh);return sh;
    }
    const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs));
    gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error('Не удалось связать 3D-шейдеры');
    const uniforms={};for(const k of ['camera','center','scale','lift','base','cap','level','wax','shine','ghost'])uniforms[k]=gl.getUniformLocation(prog,k);
    const pos=gl.getAttribLocation(prog,'pos'),norm=gl.getAttribLocation(prog,'norm'),buffers=new Map();
    function render(frame,passes){
      gl.viewport(0,0,frame.w,frame.h);gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
      gl.clearColor(0,0,0,0);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(norm);
      gl.uniformMatrix3fv(uniforms.camera,false,frame.camera);gl.uniform3fv(uniforms.center,frame.center);
      gl.uniform2f(uniforms.scale,2*frame.s/frame.w,2*frame.s/frame.h);
      for(const pass of passes){
        let buf=buffers.get(pass.vertices);
        if(!buf){buf=gl.createBuffer();buffers.set(pass.vertices,buf);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,pass.vertices,gl.STATIC_DRAW);}
        else gl.bindBuffer(gl.ARRAY_BUFFER,buf);
        gl.vertexAttribPointer(pos,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(norm,3,gl.FLOAT,false,24,12);
        gl.uniform3fv(uniforms.base,pass.color);gl.uniform1f(uniforms.cap,pass.cap?1:0);gl.uniform1f(uniforms.wax,pass.wax?1:0);
        gl.uniform1f(uniforms.level,pass.level||0);gl.uniform1f(uniforms.lift,pass.lift);gl.uniform1f(uniforms.shine,pass.material===0?.27:pass.wax?.25:.11);
        gl.uniform1f(uniforms.ghost,pass.ghost?1:0);
        if(pass.ghost){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.depthFunc(gl.GREATER);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);}
        else{gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);}
        gl.drawArrays(gl.TRIANGLES,0,pass.vertices.length/6);
      }
      gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
    }
    return {render,destroy(){buffers.forEach(b=>gl.deleteBuffer(b));buffers.clear();shaders.forEach(s=>gl.deleteShader(s));gl.deleteProgram(prog);gl.getExtension('WEBGL_lose_context')?.loseContext();}};
  }

  // The same STL triangles and section caps remain available on machines
  // where WebGL has been disabled. Use a small software depth buffer on them.
  function cpuRenderer(ctx){
    if(!ctx)throw Error('Браузер не поддерживает просмотр геометрии');
    return {destroy(){},render({w,h,s,center,camera:r},passes){
      const depth=new Float32Array(w*h);depth.fill(-Infinity);
      const pixels=ctx.createImageData(w,h),dst=pixels.data;
      for(const pass of passes){
        if(pass.ghost)continue;
        const a=pass.vertices,c=pass.color,sx=[0,0,0],sy=[0,0,0],sz=[0,0,0],zv=[0,0,0],brightness=[0,0,0];
        for(let i=0;i<a.length;i+=18){
          if(pass.wax&&Math.max(a[i+2],a[i+8],a[i+14])<pass.level)continue;
          for(let j=0;j<3;j++){
            const t=i+j*6,x=a[t]-center[0],y=a[t+1]-center[1],z=a[t+2]+pass.lift-center[2];zv[j]=a[t+2];
            sx[j]=(r[0]*x+r[3]*y+r[6]*z)*s+w/2;sy[j]=-(r[1]*x+r[4]*y+r[7]*z)*s+h/2;sz[j]=r[2]*x+r[5]*y+r[8]*z;
            const nx=a[t+3],ny=a[t+4],nz=a[t+5],vx=r[0]*nx+r[3]*ny+r[6]*nz,vy=r[1]*nx+r[4]*ny+r[7]*nz,vz=r[2]*nx+r[5]*ny+r[8]*nz;
            brightness[j]=pass.cap?.95:.58+.38*Math.max(0,-.37*vx+.58*vy+.73*vz)+.08*Math.max(0,vy);
          }
          const area=(sy[1]-sy[2])*(sx[0]-sx[2])+(sx[2]-sx[1])*(sy[0]-sy[2]);if(Math.abs(area)<1e-5)continue;
          const left=Math.max(0,Math.floor(Math.min(...sx))),right=Math.min(w-1,Math.ceil(Math.max(...sx))),top=Math.max(0,Math.floor(Math.min(...sy))),bot=Math.min(h-1,Math.ceil(Math.max(...sy)));
          for(let y=top;y<=bot;y++)for(let x=left;x<=right;x++){
            const u=((sy[1]-sy[2])*(x+.5-sx[2])+(sx[2]-sx[1])*(y+.5-sy[2]))/area;
            const v=((sy[2]-sy[0])*(x+.5-sx[2])+(sx[0]-sx[2])*(y+.5-sy[2]))/area,t=1-u-v;
            if(u<0||v<0||t<0||pass.wax&&u*zv[0]+v*zv[1]+t*zv[2]<pass.level)continue;
            const k=y*w+x,d=u*sz[0]+v*sz[1]+t*sz[2];if(d<depth[k])continue;
            depth[k]=d;const l=u*brightness[0]+v*brightness[1]+t*brightness[2];
            for(let j=0;j<3;j++)dst[4*k+j]=Math.min(255,c[j]*l*255);dst[4*k+3]=255;
          }
        }
      }
      ctx.putImageData(pixels,0,0);
    }};
  }
  function mount(canvas,options={}){
    const scope=new AbortController(),reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    const initial={yaw:-.43,pitch:.40,roll:.085};
    let yaw=initial.yaw,pitch=initial.pitch,roll=initial.roll,goalYaw=yaw,goalPitch=pitch,goalRoll=roll;
    let exploded=1,goalExplode=1,cut=false,wax=0,waxMotion=null,zoom=1,step=0,last=0,raf=0,disposed=false;
    let renderer=null,gl=null,meshes,low,high,height,gap,observer,portModel=[];
    const overlay=document.createElementNS('http://www.w3.org/2000/svg','svg');
    overlay.setAttribute('aria-hidden','true');
    Object.assign(overlay.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',overflow:'hidden',fontFamily:'Manrope, Arial, sans-serif'});
    const parent=canvas.parentElement;if(getComputedStyle(parent).position==='static')parent.style.position='relative';parent.append(overlay);
    function portLabels(camera,center,scale,width,heightPx){
      if(step!==3||camera[8]>-.09||portModel.length!==3){if(overlay.firstChild)overlay.replaceChildren();return;}
      const xy=p=>{const x=p[0]-center[0],y=p[1]-center[1],z=p[2]-center[2];return [width/2+scale*(camera[0]*x+camera[3]*y+camera[6]*z),heightPx/2-scale*(camera[1]*x+camera[4]*y+camera[7]*z)];};
      const groups=[{ports:portModel.filter(p=>p.type==='inlet'),label:'Заливка',col:'#f7b66d'},{ports:portModel.filter(p=>p.type==='vent'),label:'Отвод воздуха',col:'#d9e99c'}];
      const projected=groups.map(g=>g.ports.map(p=>xy(p.centerMm)));
      if(projected.some(pts=>!pts.length)){overlay.replaceChildren();return;}
      overlay.setAttribute('viewBox','0 0 '+width+' '+heightPx);
      overlay.innerHTML=groups.map((g,i)=>{
        const pts=projected[i],x=pts.reduce((v,p)=>v+p[0],0)/pts.length,y=pts.reduce((v,p)=>v+p[1],0)/pts.length;
        if(x<6||x>width-6||y<6||y>heightPx-12)return '';
        const side=x<projected[1-i][0][0]?-1:1,box=i?86:55;
        const end=clamp(x+side*Math.min(width*.11,62),side<0?box+6:6,side>0?width-box-6:width-6);
        const lx=side<0?end-box:end,cy=clamp(y+Math.min(35,heightPx*.12)+(Math.abs(projected[1-i][0][0]-x)<36&&i?30:0),14,heightPx-16);
        return pts.map(([px,py])=>'<path d="M'+px+' '+py+'L'+end+' '+cy+'" fill="none" stroke="'+g.col+'" stroke-width="1"/><circle cx="'+px+'" cy="'+py+'" r="2.2" fill="#263128" stroke="'+g.col+'" stroke-width="1.4"/>').join('')+'<rect x="'+lx+'" y="'+(cy-10)+'" width="'+box+'" height="20" rx="4" fill="#202b24" fill-opacity=".93" stroke="'+g.col+'" stroke-opacity=".7"/><text x="'+(lx+box/2)+'" y="'+(cy+3.6)+'" font-size="10.5" fill="'+g.col+'" text-anchor="middle">'+g.label+'</text>';
      }).join('');
    }
    const contacts=new Map(),dragAbort=scope.signal;
    const emit=()=>options.onChange?.({explode:goalExplode,cut,wax,zoom});
    function request(){if(!disposed&&meshes&&!raf)raf=requestAnimationFrame(draw);}
    function setPose(name){
      const pose=name==='port'?{yaw:-.31,pitch:-.43,roll:Math.PI+.06}:name==='front'?{yaw:0,pitch:0,roll:0}:initial;
      goalYaw=pose.yaw;goalPitch=pose.pitch;goalRoll=pose.roll;request();
    }
    function setStep(value){
      const index=typeof value==='string'?['parts','seat','inspect','fill'].indexOf(value):value;
      if(!Number.isInteger(index)||index<0||index>3)return;
      step=index;goalExplode=[1,.32,0,0][index];cut=index===3;
      setPose(index===3?'port':'default');zoom=1;wax=0;
      waxMotion=index===3?{start:null}:null;emit();request();
    }
    function setWax(v){if(!Number.isFinite(+v))return;waxMotion=null;wax=clamp(+v,0,1);emit();request();}
    function setCut(v){cut=!!v;emit();request();}
    function setExplode(v){if(!Number.isFinite(+v))return;goalExplode=clamp(+v,0,1);emit();request();}
    function changeZoom(by){zoom=clamp(zoom*(by>0?1.16:by<0?1/1.16:1),.62,2.40);emit();request();}
    function reset(){zoom=1;setPose(step===3?'port':'default');emit();}
    function draw(time){
      raf=0;if(disposed||!meshes)return;
      const dt=last?Math.min(64,time-last):16;last=time;
      const factor=reduced.matches?1:1-Math.exp(-dt/96);
      exploded=mix(exploded,goalExplode,factor);yaw=mix(yaw,goalYaw,factor);pitch=mix(pitch,goalPitch,factor);roll=mix(roll,goalRoll,factor);
      if(waxMotion){
        if(waxMotion.start===null)waxMotion.start=time;
        wax=reduced.matches?1:clamp((time-waxMotion.start-270)/2300,0,1);
        if(wax===1){waxMotion=null;emit();}
      }
      const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
      const dpr=gl?Math.min(2,window.devicePixelRatio||1,Math.sqrt(1800000/(rect.width*rect.height))):Math.min(1.25,480/rect.width,500/rect.height);
      const w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));
      if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
      const lift=gap*exploded, centre=[(low[0]+high[0])/2,(low[1]+high[1])/2,(low[2]+high[2]+lift)/2];
      const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch),d=Math.sin(pitch),e=Math.cos(roll),f=Math.sin(roll);
      const camera=[-a*e+b*d*f,-a*f-b*d*e,b*c, b*e+a*d*f,b*f-a*d*e,a*c, -c*f,c*e,d];
      const size=Math.max(high[0]-low[0],high[1]-low[1]);
      const s=Math.min(w*.86/(size*1.14),h*.9/(height+lift))*zoom;
      const passes=[],level=mix(meshes[2].high[2]+.02,meshes[2].low[2]-.02,wax);
      for(let i=0;i<2;i++){
        const mesh=meshes[i],cfg={material:i,lift:i===0?lift:0,color:palette[i]};
        if(cut){const sliced=sectionMesh(mesh);passes.push({...cfg,vertices:sliced.skin},{...cfg,cap:true,color:cutPalette[i],vertices:sliced.cap});}
        else passes.push({...cfg,vertices:mesh.all});
      }
      if(wax>0){
        const p={material:2,vertices:meshes[2].all,color:palette[2],wax:true,level,lift:0};
        // An amber projection reveals branches shielded by retained material.
        if(cut)passes.push({...p,ghost:true});passes.push(p);
      }
      renderer.render({w,h,s,center:centre,camera},passes);portLabels(camera,centre,s/dpr,rect.width,rect.height);
      if(Math.max(Math.abs(yaw-goalYaw),Math.abs(pitch-goalPitch),Math.abs(roll-goalRoll),Math.abs(exploded-goalExplode))>.0005||waxMotion)request();
    }
    function on(type,fn,opts={}){canvas.addEventListener(type,fn,{...opts,signal:dragAbort});}
    on('pointerdown',e=>{if(e.button!==0&&e.pointerType!=='touch')return;contacts.set(e.pointerId,[e.clientX,e.clientY]);canvas.setPointerCapture?.(e.pointerId);canvas.style.cursor='grabbing';goalYaw=yaw;goalPitch=pitch;});
    on('pointermove',e=>{
      if(!contacts.has(e.pointerId))return;
      const old=contacts.get(e.pointerId),p=[e.clientX,e.clientY];contacts.set(e.pointerId,p);
      if(contacts.size===2){const other=[...contacts.entries()].find(([id])=>id!==e.pointerId)[1],dist=point=>Math.hypot(point[0]-other[0],point[1]-other[1]);zoom=clamp(zoom*dist(p)/Math.max(1,dist(old)),.62,2.4);emit();}
      else{goalYaw=yaw+=(p[0]-old[0])*.013;goalPitch=pitch=clamp(pitch-(p[1]-old[1])*.011,-1.54,1.54);}
      request();
    });
    for(const evt of ['pointerup','pointercancel','lostpointercapture'])on(evt,e=>{contacts.delete(e.pointerId);if(!contacts.size)canvas.style.cursor='grab';});
    on('wheel',e=>{e.preventDefault();changeZoom(-Math.sign(e.deltaY));},{passive:false});
    on('dblclick',reset);
    on('keydown',e=>{
      if(e.key==='ArrowLeft')goalYaw-=.15;else if(e.key==='ArrowRight')goalYaw+=.15;
      else if(e.key==='ArrowUp')goalPitch=clamp(goalPitch+.14,-1.54,1.54);else if(e.key==='ArrowDown')goalPitch=clamp(goalPitch-.14,-1.54,1.54);
      else if(e.key==='+'||e.key==='=')changeZoom(1);else if(e.key==='-')changeZoom(-1);else if(e.key==='Home')reset();else return;
      e.preventDefault();request();
    });
    canvas.style.touchAction='none';canvas.style.cursor='grab';if(!canvas.hasAttribute('tabindex'))canvas.tabIndex=0;
    function destroy(){if(disposed)return;disposed=true;scope.abort();observer?.disconnect();cancelAnimationFrame(raf);renderer?.destroy();overlay.remove();meshes=null;}
    const api={setStep,setPose,setExplode,setCut,setWax,zoom:changeZoom,reset,destroy,ready:null};
    api.ready=(async()=>{
      try{
        const base=new URL(options.baseURL||'./print/',document.baseURI);
        if(!base.pathname.endsWith('/'))base.pathname+='/';
        fetch(new URL('model.json',base),{signal:scope.signal}).then(r=>r.ok?r.json():null).then(meta=>{
          if(disposed)return;
          portModel=(meta?.ports||[]).filter(p=>Array.isArray(p.centerMm)&&p.centerMm.length===3&&p.centerMm.every(Number.isFinite));request();
        }).catch(()=>{});
        const geometry=await Promise.all(files.map(async file=>{
          const res=await fetch(new URL(file,base),{signal:scope.signal});if(!res.ok)throw Error('Файл модели недоступен: '+file);
          return readMesh(await res.arrayBuffer());
        }));
        if(disposed)return null;
        gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,preserveDrawingBuffer:true,premultipliedAlpha:false});
        renderer=gl?gpuRenderer(gl):cpuRenderer(canvas.getContext('2d',{alpha:true}));
        low=geometry[0].low.map((v,i)=>Math.min(v,geometry[1].low[i]));high=geometry[0].high.map((v,i)=>Math.max(v,geometry[1].high[i]));
        height=high[2]-low[2];gap=height*.50;
        observer=new ResizeObserver(request);observer.observe(canvas);meshes=geometry;
        request();options.onReady?.(api);return api;
      }catch(error){if(!disposed)options.onError?.(error);return null;}
    })();
    return api;
  }
  window.DentalPrintViewer=Object.freeze({mount});
})();
