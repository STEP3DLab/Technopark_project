/* Procedural dental morphology. Coordinates are relative teaching-model units. */
(() => {
  'use strict';
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>t*t*(3-2*t);
  const smin=(a,b,k)=>Math.min(a,b)-Math.max(k-Math.abs(a-b),0)**2/(4*k);
  const smax=(a,b,k)=>-smin(-a,-b,k);
  const cache=new Map();
  const palette = [
    [0.94,0.92,0.84], [0.88,0.80,0.66], [0.94,0.78,0.53], [0.85,0.34,0.31],
    [1.0,0.97,0.85], [0.90,0.79,0.60], [0.96,0.80,0.54], [0.88,0.36,0.32],
    [.79,.29,.26], [.52,.40,.47], [.96,.70,.44],
  ];
  const keys=['enamel','cement','dentin','pulp'];
  const ZERO=[0,0,0];
  // A teaching separation along one oblique anatomical axis. The offsets turn with the specimen.
  function displacement(key,spread,m){
    if(!spread)return ZERO;
    const width=clamp(m.w/.87,.65,1.12);
    const shift={enamel:[-1.68,.56],cement:[-1.82,-.40],dentin:[.06,.03],pulp:[1.59,-.04]}[key];
    const side=shift[0]*width*spread;
    return [side*.75,shift[1]*spread,side*.66];
  }
  const tissueFor=mat=>mat>=8?'pulp':keys[mat%4];
  function morphology(fdi) {
    const q=Math.floor(fdi/10), digit=fdi%10, primary=q>4, upper=[1,2,5,6].includes(q), mirror=[2,3,6,7].includes(q)?-1:1;
    const kind=digit<=2?'incisor':digit===3?'canine':(primary||digit>=6)?'molar':'premolar';
    const molar=kind==='molar', premolar=kind==='premolar', canine=kind==='canine', incisor=kind==='incisor';
    const first=digit===(primary?4:6), anterior=canine||incisor;
    const w=molar?(upper?.88:.95)*(primary?(digit===4?.85:.96):digit===8?.89:digit===7?.965:1):premolar?.65:canine?.51:(upper?(digit===1?.58:.48):.42);
    const d=molar?(upper?.82:.72)*(primary&&digit===4?.89:digit===8?.91:1):premolar?.69:canine?.50:.365;
    const h=(anterior?(canine?1.37:1.30):1.10)*(primary?.89:1);
    const heightScale=primary?.91:1;
    const roots=[];
    function root(x,z,dx,dz,r,depth,length,bow=0) {
      const spread=molar?(primary?1.22:digit===8?.59:digit===7?.81:1):1;
      const lengthFactor=molar&&!primary&&digit===8?.87:1;
      roots.push({x:x*mirror,z,dx:dx*mirror*spread,dz:dz*spread,r:r*(primary&&molar?.85:1),depth:depth*(primary&&molar?.87:1),length:length*heightScale*lengthFactor,bow:bow*mirror});
    }
    if(molar&&upper){
      root(-.36,.02,-.52,.10,.35,.32,1.83,-.10);
      root(.38,.035,.57,.115,.31,.28,1.64,.12);
      root(.065,-.32,.39,-.69,.39,.36,1.99,.05);
    }else if(molar){
      root(-.34,.015,-.58,.06,.43,.49,1.74,-.13);
      root(.37,.03,.66,.06,.36,.43,1.65,.12);
    }else if(premolar&&upper&&digit===4){
      root(0,.20,-.05,.43,.34,.28,1.74,.07);
      root(.035,-.20,.17,-.42,.34,.28,1.66,.06);
    }else{
      root(0,.01,anterior?.18:.16,.065,anterior?w*.80:.46,anterior?d*.90:.49,canine?2.15:(incisor?1.64:1.84),.12);
    }
    const cusps=molar?(upper?[
      [-.53,.43,1.02],[.50,.46,.88],[-.42,-.48,1.15],[.53,-.47,first?.78:digit===8?.31:.54]
    ]: ((primary?!first:first)?[[-.58,.43,1],[.15,.50,.93],[.70,.16,.73],[-.48,-.45,1.12],[.36,-.49,1.09]]:[[-.48,.46,1],[.48,.43,.97],[-.46,-.48,1.10],[.44,-.46,1.04]])):
    premolar?[[.015,.53,1.35],[-.04,-.52,upper?1.09:(digit===4?.55:.93)]]:[];
    function roof(x,z){
      const u=x/w*mirror, v=z/d;
      if(incisor) return h+.08-.105*u*u-.10*(1-u)*.45-.145*v*v+.017*Math.cos(u*8.9);
      if(canine) return h+.24-.42*Math.pow(Math.abs(u+.08),1.23)-.20*(v+.05)**2;
      let peak=0;
      for(const c of cusps){
        const a=(u-c[0])/(molar?.54:.85), b=(v-c[1])/.56;
        peak+=c[2]*Math.exp(-(a*a+b*b)*1.48);
      }
      const groove=.050*Math.exp(-((v-.055*Math.sin(5*u))**2)/.009)*Math.exp(-u*u/.65);
      const marginal=.054*Math.exp(-((Math.abs(u)-.77)**2)/.012)*Math.exp(-v*v/.42);
      return h-.083+.38*peak-groove+marginal;
    }
    function rootAt(rt,y){
      const t=clamp((-y+.02)/rt.length,0,1.09);
      const bend=smooth(Math.min(t,1))+.18*t*(1-t), bx=lerp(rt.x,rt.dx,bend)+rt.bow*Math.sin(t*Math.PI)*.6, bz=lerp(rt.z,rt.dz,bend);
      const rad=Math.max(.010,(1-t)**2*.13+(1-t)*.81+.06);
      return [bx,bz,rad];
    }
    function neck(x,z){return .145+.065*(x/w)**2-.04*(z/d)**2+.025*Math.sin(x*2.3);}
    const slice=molar?.066:premolar&&roots.length===2?.26:.055;
    function fields(x,y,z){
      const v=z/d;
      const Y=y/h;
      const n=clamp((Y+.22)/.95,0,1);
      const outline=(molar?.79:anterior?.74:.78)+(molar?.22:anterior?.28:.24)*smooth(n);
      const bulge=molar?.028*Math.exp(-((Y-.58)**2)/.045)-.038*Math.exp(-((Y-.16)**2)/.018):0;
      let wx=w*(outline+bulge)*(1-.05*clamp(v,-1,1)), dz=d*(outline+bulge);
      if(incisor)dz*=1-.69*smooth(clamp((Y-.27)/.85,0,1));
      if(canine)dz*=1-.35*smooth(clamp((Y-.40)/.85,0,1));
      if(!anterior)wx*=1-.045*clamp(x/w*mirror,-1,1);
      let X=x/wx+.05*v*mirror, Z=z/dz+.025*(x/w)**2;
      const pow=molar?3.1:incisor?3.5:2.65;
      let side=(Math.pow(Math.abs(X)**pow+Math.abs(Z)**pow,1/pow)-1)*Math.min(wx,dz);
      if(molar){
        const flank=Math.min(1,Math.abs(x/w)**3+Math.abs(z/d)**3);
        const valley=Math.exp(-Math.pow((z/d+.08*Math.sin(y*4.))/.24,2))+Math.exp(-Math.pow((x/w+.06*Math.sin(y*4.8))/.25,2));
        side+=.058*valley*flank*clamp((y-.15)/.74,0,1);
        const buccal=Math.max(v,0),ridge=Math.cos((x/w*mirror+.12)*Math.PI*(upper?2.0:2.6));
        side-=.027*ridge*buccal*buccal*Math.exp(-((Y-.69)**2)/.11);
      }
      if(anterior) side+=.012*Math.cos(x/w*7.9)*Math.max(v,0)*Math.sin(Math.PI*clamp(Y,0,1));
      const roofY=roof(x,z), joined=smax(side,y-roofY,anterior?.105:.21);
      const base=molar?-.16:anterior?-.11:-.13;
      let outer=smax(joined,base-y,molar?.30:.22);
      const cej=neck(x,z), enamel=clamp((y-cej+.012)/(.71*h),0,1);
      let pulp=9;
      let rp=9;
      for (const rt of roots){
        const [cx,cz,rr]=rootAt(rt,y);
        const a=x-cx,b=z-cz;
        const R=Math.max(.02,rt.r*rr), D=Math.max(.02,rt.depth*rr);
        let rootS=(Math.sqrt((a/R)**2+(b/D)**2)-1)*Math.min(R,D);
        rootS=smax(rootS,-rt.length-y,.075);
        rootS=smax(rootS,y-.03,.085);
        outer=smin(outer,rootS,.235);
        const cr=rt.r*(.31*Math.pow(Math.min(rr,1),1.50)+.026), cd=rt.depth*(.32*Math.pow(Math.min(rr,1),1.50)+.035);
        const pRad=(Math.sqrt((a/cr)**2+(b/cd)**2)-1)*Math.min(cr,cd);
        let canals=pRad;
        if(molar&&rt===roots[0]&&(!upper||first)&&!primary){
          const dz=.46*rt.depth*rr;
          const mx=.06*mirror*rr,mz=b+dz;
          const second=(Math.hypot((a-mx)/(cr*.64),mz/(cd*.63))-1)*Math.min(cr*.64,cd*.63);
          canals=smin(canals,second,.008);
        }
        rp=smin(rp,smax(smax(canals,-rt.length+.025-y,.03),y-.33,.11),.075);
      }
      const inset=y>cej?.019+(primary?.105:.162)*smooth(enamel):.028;
      const inner=outer+inset;
      const chamberScale=primary?1.13:1;
      const chW=w*(molar?.46:premolar?.41:canine?.30:.39)*chamberScale, chD=d*(molar?.49:premolar?.41:.29)*chamberScale;
      const r=Math.sqrt((x/chW)**2+((z+.013)/chD)**2);
      let roofCh=.58*h;
      if(incisor)roofCh=.78*h+.06*Math.cos(x/w*10);
      else if(canine)roofCh=.78*h-.36*Math.abs(x/w);
      else{
        const u=x/chW;
        roofCh=.48*h+.19*Math.exp(-((u+.67)**2)/.065)+.155*Math.exp(-((u-.58)**2)/.085)-.068*u*u-.054*(z/chD)**2;
      }
      if(primary)roofCh+=.075*h;
      let ch=smax((r-1)*Math.min(chW,chD),y-roofCh,.15);
      ch=smax(ch,(molar?.145+.046*Math.sin(4.*x):-.07)-y,.125);
      pulp=smin(rp,ch,.162);
      return [outer,inner,pulp,cej];
    }
    return {rootAt,fields,roots,w,d,h,slice,upper,molar,kind,mirror,primary};
  }

  // Surface nets share one vertex per crossed cell, producing continuous smooth surfaces.
  const edgeEnds=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  function build(fdi) {
    if(cache.has(fdi)) return cache.get(fdi);
    const m=morphology(fdi), step=.049;
    const origin=[-1.14,-2.32,-1.07], nx=48,ny=84,nz=45, nxy=nx*ny, total=nxy*nz;
    const grids=[new Float32Array(total),new Float32Array(total),new Float32Array(total)];
    for(let k=0;k<nz;k++) for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){
      const at=i+nx*j+nxy*k, f=m.fields(origin[0]+i*step,origin[1]+j*step,origin[2]+k*step);
      for(let layer=0;layer<3;layer++)grids[layer][at]=f[layer];
    }
    const out=Array.from({length:11},()=>[]);
    const idx=[0,1,nx,nx+1,nxy,nxy+1,nxy+nx,nxy+nx+1];
    grids.forEach((g,layer)=>{
      const cell=new Int32Array(total).fill(-1), xyz=[], normals=[], mats=[];
      const vv=new Float64Array(8);
      for(let k=1;k<nz-2;k++) for(let j=1;j<ny-2;j++) for(let i=1;i<nx-2;i++){
        const at=i+nx*j+nxy*k; let mask=0;
        for(let q=0;q<8;q++){vv[q]=g[at+idx[q]];if(vv[q]<0)mask|=1<<q;}
        if(!mask||mask===255)continue;
        let dx=0,dy=0,dz=0,num=0;
        for(const [a,b] of edgeEnds){
          if((vv[a]<0)===(vv[b]<0))continue;
          const t=vv[a]/(vv[a]-vv[b]);
          dx+=lerp(a&1,b&1,t); dy+=lerp((a>>1)&1,(b>>1)&1,t); dz+=lerp((a>>2)&1,(b>>2)&1,t); num++;
        }
        dx/=num;dy/=num;dz/=num;
        const x=origin[0]+(i+dx)*step,y=origin[1]+(j+dy)*step,z=origin[2]+(k+dz)*step;
        let ax=0,ay=0,az=0;
        for(let q=0;q<8;q++){
          const v=at+idx[q],wt=(q&1?dx:1-dx)*(q&2?dy:1-dy)*(q&4?dz:1-dz);
          ax+=wt*(g[v+1]-g[v-1]);ay+=wt*(g[v+nx]-g[v-nx]);az+=wt*(g[v+nxy]-g[v-nxy]);
        }
        const l=Math.hypot(ax,ay,az)||1;
        cell[at]=xyz.length/3;xyz.push(x,y,z);normals.push(ax/l,ay/l,az/l);
        mats.push(layer?layer+1:(y>.145+.065*(x/m.w)**2-.04*(z/m.d)**2+.025*Math.sin(x*2.3)?0:1));
      }
      function quad(a,b,c,d,flip){
        const ids=[cell[a],cell[b],cell[c],cell[d]];
        if(ids.includes(-1))return;
        const mat=mats[ids[0]], dst=out[mat];
        for(const p of (flip?[0,2,1,0,3,2]:[0,1,2,0,2,3])){
          const t=ids[p]*3;
          dst.push(xyz[t],xyz[t+1],xyz[t+2],normals[t],normals[t+1],normals[t+2],mat);
        }
      }
      for(let k=2;k<nz-2;k++)for(let j=2;j<ny-2;j++)for(let i=2;i<nx-2;i++){
        const t=i+nx*j+nxy*k, inside=g[t]<0;
        if(inside!==(g[t+1]<0))quad(t,t-nx,t-nx-nxy,t-nxy,!inside);
        if(inside!==(g[t+nx]<0))quad(t,t-nxy,t-nxy-1,t-1,!inside);
        if(inside!==(g[t+nxy]<0))quad(t,t-1,t-1-nx,t-nx,!inside);
      }
    });
    // Continue narrow apical lumina below the grid spacing with analytic tapered tubes.
    // The tubes overlap the main pulp mesh near their coronal ends.
    for(const root of m.roots){
      let prev=null;
      for(let row=0;row<=54;row++){
        const t=row/54,y=lerp(-root.length+.022,-.26*root.length,t);
        const [x,z,rr]=m.rootAt(root,y);
        const taper=.60+.40*smooth(clamp(t*12,0,1));
        const rx=root.r*(.20*Math.pow(rr,1.50)+.021)*taper;
        const rz=root.depth*(.21*Math.pow(rr,1.50)+.024)*taper;
        const ring=[];
        for(let j=0;j<12;j++){
          const theta=2*Math.PI*j/12,c=Math.cos(theta),d=Math.sin(theta);
          const nx=c/rx,nz=d/rz,len=Math.hypot(nx,nz);
          ring.push([x+c*rx,y,z+d*rz,nx/len,0,nz/len,3]);
        }
        if(prev)for(let j=0;j<12;j++){
          const k=(j+1)%12;
          for(const v of [prev[j],ring[j],ring[k],prev[j],ring[k],prev[k]])out[3].push(...v);
        }
        prev=ring;
      }
    }
    const cs=.029, cx=80, cy=137, cut=[];
    for(let j=0;j<cy;j++)for(let i=0;i<cx;i++){
      const x=origin[0]+i*cs,y=origin[1]+j*cs;
      cut.push([x,y,...m.fields(x,y,m.slice)]);
    }
    for(let j=0;j<cy;j++)for(let i=0;i<cx;i++){
      const k=i+cx*j,l=cut[k],x0=cut[Math.max(0,i-1)+cx*j],x1=cut[Math.min(cx-1,i+1)+cx*j];
      const y0=cut[i+cx*Math.max(0,j-1)],y1=cut[i+cx*Math.min(cy-1,j+1)];
      for(let n=2;n<=4;n++)l.push((x1[n]-x0[n])/(2*cs),(y1[n]-y0[n])/(2*cs));
    }
    const easeEdge=(x,r)=>1-Math.exp(-Math.max(0,x)/r);
    function relief(layer,a,b,c){
      if(layer===2)return .004+.120*easeEdge(-c,.075);
      if(layer===1)return .004+.037*easeEdge(-b,.045)*easeEdge(c,.055);
      return .002+.035*easeEdge(-a,.027)*easeEdge(b,.040);
    }
    function clip(poly,field,sign){
      const result=[];
      for(let q=0;q<poly.length;q++){
        const a=poly[q],b=poly[(q+1)%poly.length],f=sign*a[field],g=sign*b[field];
        if(f<=0)result.push(a);
        if((f<0)!==(g<0)){
          const t=f/(f-g);result.push(a.map((v,n)=>lerp(v,b[n],t)));
        }
      }
      return result;
    }
    function capFace(tri,layer){
      let poly=clip(tri,layer+2,1);
      if(layer<2)poly=clip(poly,layer+3,-1);
      if(poly.length<3)return;
      const mat=layer?layer+5:(tri[0][1]>tri[0][5]?4:5);
      const vertices=poly.map(p=>{
        const a=p[2],b=p[3],c=p[4],z=relief(layer,a,b,c);
        const e=.002;
        const dx=(relief(layer,a+e*p[6],b+e*p[8],c+e*p[10])-relief(layer,a-e*p[6],b-e*p[8],c-e*p[10]))/(2*e);
        const dy=(relief(layer,a+e*p[7],b+e*p[9],c+e*p[11])-relief(layer,a-e*p[7],b-e*p[9],c-e*p[11]))/(2*e);
        const len=Math.hypot(dx,dy,1);
        return [p[0],p[1],m.slice+z,-dx/len,-dy/len,1/len,layer===0?-a:c];
      });
      for(let q=1;q+1<vertices.length;q++)out[mat].push(...vertices[0],...vertices[q],...vertices[q+1]);
    }
    for(let j=0;j<cy-1;j++)for(let i=0;i<cx-1;i++){
      const a=i+cx*j, b=a+1, c=a+cx+1,d=a+cx;
      if(cut[a][2]>.10)continue;
      for(let layer=0;layer<3;layer++){
        capFace([cut[a],cut[b],cut[c]],layer);capFace([cut[a],cut[c],cut[d]],layer);
      }
    }
    // Trace vessels and a fine nerve branch only across pulp exposed by this section.
    function vessel(mat,points){
      let prev=null;
      for(const [x,y,rad] of points){
        const dist=-m.fields(x,y,m.slice)[2];
        const r=Math.min(rad,dist*.64);
        if(r<.0012){prev=null;continue;}
        const ring=[], prevCenter=prev?.center||[x,y-.02],dx=x-prevCenter[0],dy=y-prevCenter[1],ln=Math.hypot(dx,dy)||1;
        for(let a=0;a<10;a++){
          const theta=2*Math.PI*a/10, nx=Math.cos(theta)*dy/ln,ny=-Math.cos(theta)*dx/ln,nz=Math.sin(theta);
          ring.push([x+r*nx,y+r*ny,m.slice+relief(2,0,0,-dist)+.004+r*.38+r*nz,nx,ny,nz,mat]);
        }
        if(prev)for(let a=0;a<10;a++){
          const b=(a+1)%10;
          for(const vert of [prev.ring[a],prev.ring[b],ring[b],prev.ring[a],ring[b],ring[a]])out[mat].push(...vert);
        }
        prev={ring,center:[x,y]};
      }
    }
    m.roots.forEach((rt,rootIdx)=>{
      const side=rt.x<0?-1:1;
      if(Math.abs(rt.z-m.slice)>.30)return;
      for(let path=0;path<3;path++){
        const points=[],end=.54*m.h+(path===1?.055:0);
        for(let j=0;j<=115;j++){
          const t=j/115,y=lerp(-rt.length+.045,end,t),[rx,,rr]=m.rootAt(rt,y);
          const mid=Math.max(0,y)/end, spread=.66*Math.sin(mid*2.45);
          const chamberX=rt.x*(.75-.28*Math.sin(mid*3.05))+side*spread*.067+.026*Math.sin(mid*4.5+rootIdx);
          const origin=lerp(rx,chamberX,smooth(clamp((y+.32)/.64,0,1)));
          const width=Math.max(.1,Math.min(rr,1));
          const x=origin+(path-1)*(.010+.033*width)+Math.sin(y*7+rootIdx*1.73)*.013*width+Math.sin(y*11.2+path)*.007;
          points.push([x,y,(path===0?.011:path===1?.014:.006)*(.33+.67*width)*(1-.75*mid)]);
        }
        vessel(8+path,points);
      }
      if(Math.abs(rt.z-m.slice)<.30){
        for(let j=0;j<4;j++){
          const y0=.11+j*.083, src=rt.x*.86, points=[];
          for(let q=0;q<23;q++){
            const t=q/22;
            points.push([src+side*t*(.08+.02*(j%2))+.016*Math.sin(t*Math.PI),y0+.14*t+.04*t*t,.006*(1-.78*t)]);
          }
          vessel(8,points);
        }
      }
    });
    const at=(y,pick,mat)=>{
      const candidates=[];
      for(let i=0;i<=200;i++){
        const x=lerp(-m.w*1.13,m.w*1.13,i/200), f=m.fields(x,y,m.slice);
        const material=f[0]>0?'air':f[2]<0?'pulp':f[1]<0?'dentin':y>f[3]?'enamel':'cement';
        if(material===mat)candidates.push(x);
      }
      const x=candidates[Math.floor((candidates.length-1)*pick)]??0,f=m.fields(x,y,m.slice);
      const layer=mat==='pulp'?2:mat==='dentin'?1:0;
      return [x,y,m.slice+relief(layer,f[0],f[1],f[2])];
    };
    const anchors={enamel:at(.91*m.h,.19,'enamel'),dentin:at(.66*m.h,.79,'dentin'),pulp:at(.39*m.h,.52,'pulp'),cement:at(-m.roots[0].length*.62,.06,'cement')};
    const front=(x,y,layer)=>{
      let z=m.d*1.30;
      for(;z>-m.d;z-=.007)if(m.fields(x,y,z)[layer]<0)break;
      return [x,y,z];
    };
    const root=m.roots[0],rootY=-root.length*.45,[rootX]=m.rootAt(root,rootY);
    const outerAnchors={enamel:front(-m.w*.39,.88*m.h,0),cement:front(rootX,rootY,0),dentin:front(m.w*.21,.73*m.h,1),pulp:front(.04*m.w,.34*m.h,2)};
    const arrays=out.map(a=>new Float32Array(a));
    const bounds=arrays.slice(0,4).map((a,i)=>{
      const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
      for(const surface of [a,arrays[i+4]])for(let j=0;j<surface.length;j+=7){
        if(surface[j+2]>m.slice+.13)continue;
        for(let d=0;d<3;d++){lo[d]=Math.min(lo[d],surface[j+d]);hi[d]=Math.max(hi[d],surface[j+d]);}
      }
      return {lo,hi};
    });
    const result={m,arrays,bounds,anchors,outerAnchors};
    if(cache.size>=3)cache.delete(cache.keys().next().value);
    cache.set(fdi,result); return result;
  }
  const vertex=`
    attribute vec3 point;attribute vec3 normal;attribute float depth;
    uniform mat3 orientation;uniform vec2 scale;uniform float center;uniform vec3 offset;uniform float faceSign;uniform vec2 focus;
    varying vec3 vPos;varying vec3 vNorm;varying float tissueDepth;
    void main(){
      vPos=point;vNorm=orientation*normal*faceSign;tissueDepth=depth;
      vec3 p=orientation*(point+offset-vec3(0.,center,0.));
      gl_Position=vec4((p.xy-focus)*scale,-p.z*.17,1.);
    }`;
  const fragment=`
    precision highp float;
    uniform vec3 color;uniform float material;uniform float plane;uniform float sliced;uniform float opacity;uniform float shell;uniform vec2 dimensions;
    varying vec3 vPos;varying vec3 vNorm;varying float tissueDepth;
    float hash(vec2 p){return fract(sin(dot(p,vec2(121.79,233.31)))*43758.5453);}
    void main(){
      if(sliced>.5 && material<3.5 && vPos.z>plane)discard;
      if(shell>.5 && shell<2.5){
        vec2 local=vPos.xz/dimensions;
        float neck=.145+.065*local.x*local.x-.040*local.y*local.y+.025*sin(vPos.x*2.3);
        if((shell<1.5 && vPos.y<neck)||(shell>1.5 && vPos.y>=neck))discard;
      }
      vec3 n=normalize(vNorm);
      vec3 key=normalize(vec3(-.48,.64,.62));
      float light=dot(n,key),cy=clamp(vPos.y+.10,0.,1.);
      float base=clamp(.44+.48*light+.095*n.y+.115*n.z,.25,1.065);
      float rim=pow(1.-clamp(n.z,0.,1.),3.);
      vec3 col=color*base;
      col+=vec3(.038,.063,.075)*(1.-max(light,0.));
      if(material<3.5 || material>7.5){
        float pearl=pow(max(dot(n,normalize(key+vec3(0.,0.,1.))),0.),23.);
        float panel=pow(max(dot(n,normalize(vec3(.70,.07,.70))),0.),17.);
        col+=vec3(.16,.16,.15)*pearl+vec3(.06,.083,.092)*panel+vec3(.07,.077,.080)*rim;
        if(material<.5){
          col=mix(col,vec3(.96,.94,.85),.09*cy);
          float strip=pow(max(0.,dot(n,normalize(vec3(-.59,.28,.76)))),37.);
          float glazing=smoothstep(.75,1.0,n.z);
          float cervical=exp(-pow((vPos.y-.23)/.28,2.));
          float film=sin(103.*vPos.y+2.2*sin(8.*vPos.x+3.*vPos.z));
          col+=vec3(.14,.15,.15)*strip+vec3(.021,.025,.032)*cy;
          col+=vec3(.062,.069,.078)*glazing+vec3(.009,.008,.005)*film*cervical;
          col=mix(col,col*vec3(1.02,.974,.91),.55*cervical);
          col+=vec3(.008,.006,.004)*sin(50.*vPos.y+3.*sin(vPos.x*5.))*clamp(1.-vPos.y,.1,.90);
        }else if(material<1.5){
          col+=vec3(.013,.010,.005)*sin(72.*vPos.x+vPos.y*9.+3.*sin(vPos.z*6.));
          col=mix(col,col*vec3(1.04,.99,.93),.34+.20*sin(vPos.y*5.+vPos.x));
        }
      }else{
        vec2 p=vPos.xy;
        float grain=(hash(floor(p*360.))-.5)*.010;
        float diffuse=.78+.19*light+.035*n.z;
        float softLight=pow(max(dot(n,normalize(vec3(-.30,.29,.91))),0.),10.);
        float irregular=sin(p.x*13.+sin(p.y*9.))*sin(p.y*14.+p.x*2.);
        col=color*(diffuse+.065*softLight)+grain;
        if(material>5.5&&material<6.5){
          float border=exp(-max(tissueDepth,0.)/.062);
          float clear=1.-exp(-max(tissueDepth,0.)/.30);
          vec3 dentin=mix(vec3(.89,.63,.38),vec3(1.,.89,.68),clear);
          float tubules=sin(atan(p.y-.22,p.x+.008)*171.+4.*sin(p.y*4.+p.x*4.)+18.*length(p));
          col=dentin*(diffuse+.030*softLight-.11*border)+grain+vec3(.006,.010,.013)*tubules+irregular*.009;
        }else if(material>6.5){
          float core=1.-exp(-max(-tissueDepth,0.)/.08);
          float threads=sin(p.x*64.+4.*sin(p.y*6.)+2.*sin(p.x*15.+p.y*9.));
          col=mix(vec3(.60,.206,.204),vec3(.95,.435,.385),core)*(.80+.22*light+.070*n.z)
              +vec3(.13,.080,.07)*softLight+vec3(.018,.012,.008)*threads+grain+irregular*.018;
        }else{
          float edge=exp(-max(tissueDepth,0.)/.045);
          col+=vec3(.026,.031,.035)*softLight-vec3(.045,.042,.030)*edge;
        }
      }
      float alpha=opacity;
      if(opacity<.99){
        alpha=opacity*(.55+2.80*pow(1.-abs(n.z),1.45));
        col=mix(col,vec3(.80,.91,.90),.55);
      }
      gl_FragColor=vec4(clamp(col,0.,1.),alpha);
    }`;

  class DentalViewer{
    constructor(canvas,fdi=16){
      this.canvas=canvas;
      this.mode='section';this.spread=0;this.explodeAmount=.78;
      this.reducedMotion=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      this.layers={enamel:true,dentin:true,pulp:true,cement:true};
      this.angle=.79;this.pitch=.30;this.roll=-.34;this.magnification=1;this.auto=false;
      this.fdi=/^([1-4][1-8]|[5-8][1-5])$/.test(String(fdi))?Number(fdi):16;this.pointers=new Map();this.lastTime=0;
      this.gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
      if(this.gl)this.setupGL();
      else this.ctx=canvas.getContext('2d',{alpha:true});
      this.mesh=build(this.fdi);this.upload();
      canvas.style.touchAction='none';canvas.style.cursor='grab';
      const down=e=>{
        if(e.button!==0&&e.pointerType!=='touch')return;
        const settled=this.mode!=='exploded'||Math.abs(this.spread-this.explodeAmount)<.008;
        this.tap=!this.auto&&settled&&!this.pointers.size
          ?{id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,slop:e.pointerType==='touch'?8:5}:null;
        this.auto=false;this.pointers.set(e.pointerId,[e.clientX,e.clientY]);canvas.setPointerCapture?.(e.pointerId);canvas.style.cursor='grabbing';
      };
      const move=e=>{
        if(!this.pointers.has(e.pointerId))return;
        if(this.tap){
          if(Math.hypot(e.clientX-this.tap.x,e.clientY-this.tap.y)<this.tap.slop)return;
          this.tap=null;
        }
        const old=this.pointers.get(e.pointerId),cur=[e.clientX,e.clientY];this.pointers.set(e.pointerId,cur);
        if(this.pointers.size===2){
          const other=[...this.pointers.entries()].find(([id])=>id!==e.pointerId)[1];
          const len=p=>Math.hypot(p[0]-other[0],p[1]-other[1]);
          this.magnification=clamp(this.magnification*len(cur)/Math.max(1,len(old)),.55,2.35);
        }else{
          this.angle+=(cur[0]-old[0])*.011;this.pitch=clamp(this.pitch+(cur[1]-old[1])*.009,-1.52,1.52);
        }this.requestDraw();
      };
      const up=e=>{
        const tap=this.tap;
        this.tap=null;
        this.pointers.delete(e.pointerId);
        if(!this.pointers.size)canvas.style.cursor='grab';
        if(e.type!=='pointerup'||!tap||tap.id!==e.pointerId||e.timeStamp-tap.time>650)return;
        if(Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>=tap.slop)return;
        const key=this.pickLayer(e.clientX,e.clientY);
        if(key)canvas.dispatchEvent(new CustomEvent('dentaltissue',{detail:{key}}));
      };
      this.listeners=new AbortController();
      const listen=(type,fn,options={})=>canvas.addEventListener(type,fn,{...options,signal:this.listeners.signal});
      listen('pointerdown',down);listen('pointermove',move);
      listen('pointerup',up);listen('pointercancel',up);listen('lostpointercapture',up);
      listen('wheel',e=>{e.preventDefault();this.tap=null;this.zoom(-Math.sign(e.deltaY));},{passive:false});
      listen('dblclick',()=>this.reset());
      if(!canvas.hasAttribute('tabindex'))canvas.tabIndex=0;
      if(!canvas.hasAttribute('aria-label'))canvas.setAttribute('aria-label','Трёхмерная модель зуба. Вращение стрелками, масштаб клавишами плюс и минус.');
      listen('keydown',e=>{
        const step=.16;
        if(e.key==='ArrowLeft')this.angle-=step;
        else if(e.key==='ArrowRight')this.angle+=step;
        else if(e.key==='ArrowUp')this.pitch=clamp(this.pitch-step,-1.52,1.52);
        else if(e.key==='ArrowDown')this.pitch=clamp(this.pitch+step,-1.52,1.52);
        else if(e.key==='+'||e.key==='=')this.zoom(1);
        else if(e.key==='-')this.zoom(-1);
        else if(e.key==='Home')this.reset();
        else return;
        e.preventDefault();this.requestDraw();
      });
      this.ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(()=>this.resize()):null;
      this.ro?.observe(canvas);this.resize();
    }
    setupGL(){
      const gl=this.gl;
      const make=(type,src)=>{
        const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
        if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;
      };
      const prog=gl.createProgram();gl.attachShader(prog,make(gl.VERTEX_SHADER,vertex));gl.attachShader(prog,make(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(prog);
      if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);this.u={};
      for(const k of ['orientation','scale','center','color','material','plane','sliced','opacity','offset','faceSign','shell','dimensions','focus'])this.u[k]=gl.getUniformLocation(prog,k);
      this.p=gl.getAttribLocation(prog,'point');this.n=gl.getAttribLocation(prog,'normal');this.t=gl.getAttribLocation(prog,'depth');this.prog=prog;
      gl.enableVertexAttribArray(this.p);gl.enableVertexAttribArray(this.n);gl.enableVertexAttribArray(this.t);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
      gl.clearColor(0,0,0,0);
      this.buffers=Array.from({length:11},()=>gl.createBuffer());
    }
    upload(){
      if(!this.gl)return;
      this.mesh.arrays.forEach((a,i)=>{this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.buffers[i]);this.gl.bufferData(this.gl.ARRAY_BUFFER,a,this.gl.STATIC_DRAW);});
    }
    dispose(){
      this.disposed=true;this.auto=false;this.listeners.abort();this.pointers.clear();cancelAnimationFrame(this.frame||0);this.frame=0;this.ro?.disconnect();
      if(this.gl){for(const buffer of this.buffers)this.gl.deleteBuffer(buffer);this.gl.deleteProgram(this.prog);this.gl.getExtension('WEBGL_lose_context')?.loseContext();}
    }
    setTooth(fdi){
      fdi=Number(fdi);if(fdi===this.fdi||!Number.isInteger(fdi))return;
      if(!/^([1-4][1-8]|[5-8][1-5])$/.test(String(fdi)))return;
      this.fdi=fdi;this.mesh=build(fdi);this.upload();this.requestDraw();
    }
    setMode(mode){
      if(!['surface','section','canals','exploded'].includes(mode))return;
      this.mode=mode;
      if(mode!=='exploded')this.spread=0;
      if(this.reducedMotion&&mode==='exploded')this.spread=this.explodeAmount;
      this.requestDraw();
    }
    setExplode(amount){
      if(!Number.isFinite(Number(amount)))return;
      this.explodeAmount=clamp(Number(amount),0,1);
      if(this.reducedMotion&&this.mode==='exploded')this.spread=this.explodeAmount;
      this.requestDraw();
    }
    getExplode(){return this.explodeAmount;}
    setLayer(key,visible){if(key in this.layers){this.layers[key]=!!visible;this.requestDraw();}}
    setView(name){
      const preset={front:[0,0],occlusal:[0,1.45],side:[Math.PI/2,0],back:[Math.PI,0],default:[.79,.30]}[name];
      if(preset){this.angle=preset[0];this.pitch=preset[1];this.auto=false;this.requestDraw();}
    }
    zoom(delta){this.magnification=clamp(this.magnification*(delta>0?1.13:delta<0?1/1.13:1),.55,2.35);this.requestDraw();return this.magnification;}
    rotateToggle(){this.auto=!this.auto;this.lastTime=0;this.requestDraw();return this.auto;}
    reset(){this.angle=.79;this.pitch=.30;this.roll=-.34;this.magnification=1;this.auto=false;this.requestDraw();}
    resize(){
      const r=this.canvas.getBoundingClientRect(), density=Math.min(this.gl?2:1.25,Math.max(1.4,window.devicePixelRatio||1),Math.sqrt(1500000/Math.max(1,r.width*r.height)));
      const w=Math.max(2,Math.round(r.width*density)), h=Math.max(2,Math.round(r.height*density));
      if(this.canvas.width!==w)this.canvas.width=w;if(this.canvas.height!==h)this.canvas.height=h;
      this.requestDraw();
    }
    matrix(){
      const a=Math.cos(this.angle),b=Math.sin(this.angle),c=Math.cos(this.pitch),d=Math.sin(this.pitch),e=Math.cos(this.roll),f=Math.sin(this.roll);
      return [e*a-f*d*b,f*a+e*d*b,-c*b, -f*c,e*c,d, e*b+f*d*a,f*b-e*d*a,c*a];
    }
    metrics(){
      const w=this.canvas.width,h=this.canvas.height;
      const m=this.mesh.m;
      const span=m.h+.28+Math.max(...m.roots.map(r=>r.length));
      const spread=this.mode==='exploded'?this.spread:0;
      const mid=m.molar?(m.upper?-.23:-.14):-.24;
      const base=Math.min(w*.32,h*.284,h*.93/span);
      let size=base,focusX=0,focusY=0;
      if(spread>0){
        const M=this.matrix();
        let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
        this.mesh.bounds.forEach(({lo,hi},i)=>{
          const dv=displacement(keys[i],spread,m);
          for(let a=0;a<8;a++){
            const x=(a&1?hi[0]:lo[0])+dv[0],y=(a&2?hi[1]:lo[1])+dv[1]-mid,z=(a&4?hi[2]:lo[2])+dv[2];
            const px=M[0]*x+M[3]*y+M[6]*z,py=M[1]*x+M[4]*y+M[7]*z;
            minX=Math.min(minX,px);maxX=Math.max(maxX,px);minY=Math.min(minY,py);maxY=Math.max(maxY,py);
          }
        });
        const follow=smooth(clamp(spread*5,0,1));
        size=lerp(base,Math.min(base,w*.91/(maxX-minX),h*.91/(maxY-minY)),follow);
        focusX=(minX+maxX)*.5*follow;focusY=(minY+maxY)*.5*follow;
      }
      return {s:size*this.magnification,mid,w,h,focusX,focusY};
    }
    pickLayer(clientX,clientY){
      if(this.disposed||!Number.isFinite(clientX)||!Number.isFinite(clientY))return null;
      const box=this.canvas.getBoundingClientRect();
      if(!box.width||!box.height)return null;
      const u=(clientX-box.left)/box.width,v=(clientY-box.top)/box.height;
      if(u<0||v<0||u>=1||v>=1)return null;
      const {s,w,h,mid,focusX,focusY}=this.metrics(), M=this.matrix(),m=this.mesh.m;
      const viewX=(u-.5)*w/s+focusX,viewY=(.5-v)*h/s+focusY;
      const cut=this.mode==='section'||this.mode==='exploded';
      let hit=null,best=-Infinity,ghost=null,ghostDepth=-Infinity;
      // Intersect the orthographic ray with the same triangles and clipping planes as draw().
      // In the translucent canal view the visible opaque pulp takes precedence over its shell.
      for(const [buffer,alpha,mat=buffer,shell=0] of this.order()){
        const key=tissueFor(mat),offset=displacement(key,this.spread,m),a=this.mesh.arrays[buffer];
        const ox=offset[0],oy=offset[1]-mid,oz=offset[2];
        const px=viewX-(M[0]*ox+M[3]*oy+M[6]*oz);
        const py=viewY-(M[1]*ox+M[4]*oy+M[7]*oz);
        const originZ=M[2]*ox+M[5]*oy+M[8]*oz;
        for(let i=0;i<a.length;i+=21){
          const x=a[i],y=a[i+1],z=a[i+2];
          if(cut&&mat<4&&z>m.slice&&a[i+9]>m.slice&&a[i+16]>m.slice)continue;
          const ex=a[i+7]-x,ey=a[i+8]-y,ez=a[i+9]-z;
          const fx=a[i+14]-x,fy=a[i+15]-y,fz=a[i+16]-z;
          const dx=px-(M[0]*x+M[3]*y+M[6]*z),dy=py-(M[1]*x+M[4]*y+M[7]*z);
          const eX=M[0]*ex+M[3]*ey+M[6]*ez,eY=M[1]*ex+M[4]*ey+M[7]*ez;
          const fX=M[0]*fx+M[3]*fy+M[6]*fz,fY=M[1]*fx+M[4]*fy+M[7]*fz;
          const det=eX*fY-eY*fX;
          if(Math.abs(det)<1e-10||(alpha<1&&det<=0))continue;
          const b=(dx*fY-dy*fX)/det,c=(eX*dy-eY*dx)/det;
          if(b<0||c<0||b+c>1)continue;
          const iz=z+b*ez+c*fz;
          if(cut&&mat<4&&iz>m.slice)continue;
          const ix=x+b*ex+c*fx,iy=y+b*ey+c*fy;
          if(shell===1||shell===2){
            const neck=.145+.065*(ix/m.w)**2-.04*(iz/m.d)**2+.025*Math.sin(ix*2.3);
            if(shell===1&&iy<neck||shell===2&&iy>=neck)continue;
          }
          const depth=originZ+M[2]*ix+M[5]*iy+M[8]*iz;
          if(alpha<1){
            if(depth>=ghostDepth){ghostDepth=depth;ghost=key;}
          }else if(depth>=best){best=depth;hit=key;}
        }
      }
      return hit||ghost;
    }
    getAnchors(){
      const {m}=this.mesh, {s,w,h,mid,focusX,focusY}=this.metrics(), M=this.matrix();
      const coords=['section','exploded'].includes(this.mode)?this.mesh.anchors:this.mesh.outerAnchors;
      const out={};
      for(const [k,point] of Object.entries(coords)){
        const delta=displacement(k,this.spread,m);
        const x=point[0]+delta[0],y=point[1]+delta[1],z=point[2]+delta[2];
        let visible=this.layers[k]&&M[8]>.17;
        if(this.mode==='surface'){
          if(k==='pulp')visible&&=!this.layers.enamel&&!this.layers.dentin;
          if(k==='dentin')visible&&=!this.layers.enamel;
        }else if(this.mode==='canals')visible&&=k==='pulp';
        out[k]={x:.5+s/w*(M[0]*x+M[3]*(y-mid)+M[6]*z-focusX),y:.5-s/h*(M[1]*x+M[4]*(y-mid)+M[7]*z-focusY),visible};
      }
      return out;
    }
    requestDraw(){
      if(this.disposed||this.frame)return;
      this.frame=requestAnimationFrame(time=>{
        this.frame=0;if(this.auto){this.angle+=Math.min(60,this.lastTime?time-this.lastTime:0)*.00041;this.lastTime=time;}
        const target=this.mode==='exploded'?this.explodeAmount:0;
        const dt=clamp(time-(this.lastRender||time-16.7),1,80);
        this.lastRender=time;
        this.spread=lerp(this.spread,target,this.reducedMotion?1:1-Math.exp(-dt/65));
        if(Math.abs(this.spread-target)<.002)this.spread=target;
        this.draw();
        this.canvas.dispatchEvent(new Event('dentalview'));
        if(this.auto||Math.abs(this.spread-target)>.0002)this.requestDraw();
      });
    }
    order(){
      if(this.mode==='canals'){
        const pass=[];
        if(this.layers.pulp)pass.push([3,1]);
        if(this.layers.enamel)pass.push([0,.13]);
        if(this.layers.cement)pass.push([1,.12]);
        if(!this.layers.enamel&&!this.layers.cement&&this.layers.dentin)pass.push([2,.13]);
        return pass;
      }
      const pass=[];
      const cut=this.mode==='section'||this.mode==='exploded';
      if(this.mode==='exploded'&&this.spread>.004){
        // Previously adjacent interfaces supply the internal wall of each separated shell.
        if(this.layers.enamel)pass.push([2,1,0,1]);
        if(this.layers.cement)pass.push([2,1,1,2]);
        if(this.layers.dentin)pass.push([3,1,2,3]);
      }
      for(let mat=0;mat<(cut?8:4);mat++){
        if(this.layers[keys[mat%4]])pass.push([mat,1]);
      }
      if(cut&&this.layers.pulp)pass.push([8,1],[9,1],[10,1]);
      return pass;
    }
    draw(){
      const {w,h,s,mid,focusX,focusY}=this.metrics(),M=this.matrix(),order=this.order();
      if(!this.gl){this.draw2D(M,order);return;}
      const gl=this.gl,u=this.u;
      gl.viewport(0,0,w,h);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix3fv(u.orientation,false,M);gl.uniform2f(u.scale,2*s/w,2*s/h);
      gl.uniform1f(u.center,mid);gl.uniform1f(u.sliced,this.mode==='section'||this.mode==='exploded'?1:0);gl.uniform1f(u.plane,this.mesh.m.slice);
      gl.uniform2f(u.dimensions,this.mesh.m.w,this.mesh.m.d);gl.uniform2f(u.focus,focusX,focusY);
      for(const [buffer,alpha,mat=buffer,shell=0] of order){
        gl.uniform3fv(u.offset,displacement(tissueFor(mat),this.spread,this.mesh.m));
        gl.uniform1f(u.faceSign,shell?-1:1);gl.uniform1f(u.shell,shell);
        if(alpha<1){gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);}
        else{gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);}
        gl.bindBuffer(gl.ARRAY_BUFFER,this.buffers[buffer]);gl.vertexAttribPointer(this.p,3,gl.FLOAT,false,28,0);gl.vertexAttribPointer(this.n,3,gl.FLOAT,false,28,12);gl.vertexAttribPointer(this.t,1,gl.FLOAT,false,28,24);
        gl.uniform3fv(u.color,palette[mat]);gl.uniform1f(u.material,mat);gl.uniform1f(u.opacity,alpha);
        gl.drawArrays(gl.TRIANGLES,0,this.mesh.arrays[buffer].length/7);
      }
    }
    draw2D(M,order){
      // A software depth buffer keeps rotation and sectioning available when WebGL is disabled.
      const ctx=this.ctx;if(!ctx)return;
      const {w,h,s,mid,focusX,focusY}=this.metrics(),img=ctx.createImageData(w,h),pix=img.data;
      const zbuf=new Float32Array(w*h);zbuf.fill(-Infinity);
      const section=this.mode==='section'||this.mode==='exploded',slice=this.mesh.m.slice;
      for(const [buffer,alpha,mat=buffer,shell=0] of order){
        const m=this.mesh.m,delta=displacement(tissueFor(mat),this.spread,m);
        const arr=this.mesh.arrays[buffer], rgb=palette[mat], X=[],Y=[],Z=[],L=[];
        for(let i=0;i<arr.length;i+=21){
          if(section&&mat<4&&arr[i+2]>slice&&arr[i+9]>slice&&arr[i+16]>slice)continue;
          for(let j=0;j<3;j++){
            const p=i+7*j,x=arr[p]+delta[0],y=arr[p+1]+delta[1]-mid,z=arr[p+2]+delta[2];
            X[j]=(M[0]*x+M[3]*y+M[6]*z-focusX)*s+w/2;
            Y[j]=-(M[1]*x+M[4]*y+M[7]*z-focusY)*s+h/2;
            Z[j]=M[2]*x+M[5]*y+M[8]*z;
            const nx=arr[p+3],ny=arr[p+4],nz=arr[p+5];
            const a=M[0]*nx+M[3]*ny+M[6]*nz,b=M[1]*nx+M[4]*ny+M[7]*nz,c=M[2]*nx+M[5]*ny+M[8]*nz;
            const lum=(-.48*a+.64*b+.62*c)*(shell?-1:1);
            L[j]=mat>3&&mat<8?clamp(.78+.19*lum+.035*c+.065*Math.pow(Math.max(-.3*a+.29*b+.91*c,0),10),.55,1.05):clamp(.55+.42*lum+.08*b+.06*c+.14*Math.pow(Math.max(0,-.27*a+.36*b+.89*c),20),.29,1.12);
          }
          if(shell===1||shell===2){
            const x=arr[i],y=arr[i+1],z=arr[i+2],cej=.145+.065*(x/m.w)**2-.04*(z/m.d)**2+.025*Math.sin(x*2.3);
            if(shell===1&&y<cej||shell===2&&y>=cej)continue;
          }
          const area=(Y[1]-Y[2])*(X[0]-X[2])+(X[2]-X[1])*(Y[0]-Y[2]);
          if(Math.abs(area)<.0001||alpha<1&&area>0)continue;
          const x0=Math.max(0,Math.floor(Math.min(...X))),x1=Math.min(w-1,Math.ceil(Math.max(...X)));
          const y0=Math.max(0,Math.floor(Math.min(...Y))),y1=Math.min(h-1,Math.ceil(Math.max(...Y)));
          for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
            const a=((Y[1]-Y[2])*(x+.5-X[2])+(X[2]-X[1])*(y+.5-Y[2]))/area;
            const b=((Y[2]-Y[0])*(x+.5-X[2])+(X[0]-X[2])*(y+.5-Y[2]))/area,c=1-a-b;
            if(a<0||b<0||c<0)continue;
            if(section&&mat<4&&a*arr[i+2]+b*arr[i+9]+c*arr[i+16]>slice)continue;
            const z=a*Z[0]+b*Z[1]+c*Z[2],k=y*w+x;if(z<zbuf[k])continue;zbuf[k]=z;
            let l=a*L[0]+b*L[1]+c*L[2];
            if(mat===6||mat===7){
              const px=a*arr[i]+b*arr[i+7]+c*arr[i+14],py=a*arr[i+1]+b*arr[i+8]+c*arr[i+15];
              const tubules=mat===6?Math.sin(Math.atan2(py-.22,px)*205+6*Math.sin(py*4+px*4)+8*Math.hypot(px,py)):.6*Math.sin(px*87+py*9);
              l+=.009*tubules+.012*(.45-px)+.005*Math.sin(x*191+y*157);
            }
            let red=rgb[0],green=rgb[1],blue=rgb[2];
            if(mat===6||mat===7){
              const dep=a*arr[i+6]+b*arr[i+13]+c*arr[i+20];
              if(mat===6){
                const clear=1-Math.exp(-Math.max(0,dep)/.30);
                red=lerp(.89,1,clear);green=lerp(.63,.89,clear);blue=lerp(.38,.68,clear);
                l-=.11*Math.exp(-Math.max(0,dep)/.062);
              }else{
                const core=1-Math.exp(-Math.max(0,-dep)/.08);
                red=lerp(.64,.94,core);green=lerp(.26,.465,core);blue=lerp(.235,.385,core);
              }
            }
            const idx=k*4,oldAlpha=pix[idx+3]/255,sa=alpha+oldAlpha*(1-alpha);
            for(let t=0;t<3;t++)pix[idx+t]=(255*(t===0?red:t===1?green:blue)*l*alpha+pix[idx+t]*oldAlpha*(1-alpha))/sa;
            pix[idx+3]=255*sa;
          }
        }
      }ctx.putImageData(img,0,0);
    }
  }
  window.DentalViewer=DentalViewer;
})();
