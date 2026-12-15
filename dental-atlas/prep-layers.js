/* Horizontal cross-sections through the actual, oriented binary STL in millimetres. */
(() => {
  'use strict';
  const pieceName = {dentin:'Дентин',enamel:'Эмаль'};
  const number = (n, digits = 2) => n.toLocaleString('ru-RU',{maximumFractionDigits:digits});
  let nextId = 0;

  function readSTL(buffer) {
    if (buffer.byteLength < 84) throw Error('STL повреждён');
    const data = new DataView(buffer);
    const triangleCount = data.getUint32(80, true);
    if (!triangleCount || 84 + triangleCount * 50 !== buffer.byteLength) {
      throw Error('Неверный размер STL');
    }

    const faces = new Uint32Array(triangleCount * 3);
    const vertices = [], vertexIds = new Map(), heights = new Set();
    const low = [Infinity, Infinity, Infinity];
    const high = [-Infinity, -Infinity, -Infinity];
    for (let face = 0; face < triangleCount; face++) {
      for (let corner = 0; corner < 3; corner++) {
        const offset = 96 + face * 50 + corner * 12;
        const x = data.getFloat32(offset, true);
        const y = data.getFloat32(offset + 4, true);
        const z = data.getFloat32(offset + 8, true);
        if (!Number.isFinite(x + y + z)) throw Error('Некорректная вершина STL');

        const key = `${x},${y},${z}`;
        let vertex = vertexIds.get(key);
        if (vertex === undefined) {
          vertex = vertices.length / 3;
          vertexIds.set(key, vertex);
          vertices.push(x, y, z);
          heights.add(z);
          low[0] = Math.min(low[0], x); high[0] = Math.max(high[0], x);
          low[1] = Math.min(low[1], y); high[1] = Math.max(high[1], y);
          low[2] = Math.min(low[2], z); high[2] = Math.max(high[2], z);
        }
        faces[face * 3 + corner] = vertex;
      }
    }
    return { faces, points: new Float32Array(vertices), low, high, heights };
  }

  function contains(ring, point) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[i], b = ring[j];
      if ((a.y > point.y) === (b.y > point.y)) continue;
      const crossingX = a.x + (b.x - a.x) * (point.y - a.y) / (b.y - a.y);
      if (point.x < crossingX) inside = !inside;
    }
    return inside;
  }

  function slice(mesh, z) {
    const { faces, points, heights, low, high } = mesh;
    const vertexCount = points.length / 3;
    if (z < low[2] || z >= high[2]) return { loops: [], area: 0, holes: 0 };
    // Take the limiting section above a coplanar vertex to avoid zero-length edges.
    if (heights.has(z)) z += 1e-8;
    const nodes = new Map();

    function cut(a, b) {
      // An STL edge shared by two triangles must yield one node, even for tiny ducts.
      const key = Math.min(a, b) * vertexCount + Math.max(a, b);
      if (!nodes.has(key)) {
        const p = a * 3, q = b * 3;
        const t = (z - points[p + 2]) / (points[q + 2] - points[p + 2]);
        nodes.set(key, {
          x: points[p] + t * (points[q] - points[p]),
          y: points[p + 1] + t * (points[q + 1] - points[p + 1]),
          links: [],
          seen: false
        });
      }
      return key;
    }
    for (let face = 0; face < faces.length; face += 3) {
      const a = faces[face], b = faces[face + 1], c = faces[face + 2];
      const belowA = points[a * 3 + 2] < z;
      const belowB = points[b * 3 + 2] < z;
      const belowC = points[c * 3 + 2] < z;
      if (belowA === belowB && belowB === belowC) continue;
      const first = belowA !== belowB ? cut(a, b) : cut(c, a);
      const second = belowB !== belowC ? cut(b, c) : cut(c, a);
      nodes.get(first).links.push(second);
      nodes.get(second).links.push(first);
    }

    const loops = [];
    for (const [key, start] of nodes) {
      if (start.seen) continue;
      const ring = [];
      let current = key, previous = -1;
      do {
        const node = nodes.get(current);
        if (!node || node.seen || node.links.length !== 2) break;
        node.seen = true;
        ring.push(node);
        const next = node.links[0] === previous ? node.links[1] : node.links[0];
        previous = current;
        current = next;
      } while (current !== key);
      if (current !== key || ring.length < 3) continue;

      let doubledArea = 0;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        doubledArea += ring[j].x * ring[i].y - ring[i].x * ring[j].y;
      }
      const area = Math.abs(doubledArea) / 2;
      if (area > 1e-9) loops.push({ ring, area });
    }

    let area = 0, holes = 0;
    for (const loop of loops) {
      // The SVG and area calculation both use the same even–odd definition of solid.
      let depth = 0;
      for (const outer of loops) {
        if (outer.area > loop.area && contains(outer.ring, loop.ring[0])) depth++;
      }
      if (depth % 2) {
        holes++;
        area -= loop.area;
      } else {
        area += loop.area;
      }
    }
    return { loops, area, holes };
  }

  function niceStep(target){
    const power=10**Math.floor(Math.log10(target)),ratio=target/power;
    return (ratio<1.5?1:ratio<3.5?2:ratio<7.5?5:10)*power;
  }
  function picture(svg,mesh,section,part){
    const box=svg.getBoundingClientRect(),w=Math.max(210,box.width),h=Math.max(160,box.height);
    const {low,high}=mesh,dx=high[0]-low[0],dy=high[1]-low[1];
    const scale=Math.min((w-76)/dx,(h-46)/dy);
    const cx=(low[0]+high[0])/2,cy=(low[1]+high[1])/2;
    const px=x=>w*.5+(x-cx)*scale,py=y=>h*.48-(y-cy)*scale;
    const interval=niceStep(30/scale),grid=[];
    const xmin=cx-w/scale*.55,xmax=cx+w/scale*.55,ymin=cy-h/scale*.6,ymax=cy+h/scale*.6;
    for(let x=Math.ceil(xmin/interval)*interval;x<=xmax;x+=interval)grid.push('M'+px(x)+' 0v'+h);
    for(let y=Math.ceil(ymin/interval)*interval;y<=ymax;y+=interval)grid.push('M0 '+py(y)+'h'+w);
    const boundary=section.loops.map(({ring})=>ring.map((p,i)=>(i?'L':'M')+px(p.x).toFixed(3)+' '+py(p.y).toFixed(3)).join('')+'Z').join('');
    const barMm=niceStep(Math.min(60,w*.18)/scale),barW=barMm*scale,ybar=h-19;
    svg.setAttribute('viewBox','0 0 '+w+' '+h);
    svg.setAttribute('aria-label',pieceName[part]+'. Площадь сечения '+number(section.area)+' кв. мм. Замкнутых просветов: '+section.holes+'.');
    svg.innerHTML='<path class="dpl-grid" d="'+grid.join('')+'"/><path class="dpl-section dpl-'+part+'" d="'+boundary+'" fill-rule="evenodd"/>'+
      '<g class="dpl-mark"><path d="M15 '+ybar+'h'+barW+'m0 -3v6m-'+barW+' -6v6"/></g><text class="dpl-tick" x="15" y="'+(ybar-7)+'">'+number(barMm)+' мм</text>'+
      '<g class="dpl-mark"><path d="M'+(w-27)+' '+(h-16)+'v-16m0 16h15"/></g><text class="dpl-tick" x="'+(w-30)+'" y="'+(h-36)+'">Y</text><text class="dpl-tick" x="'+(w-12)+'" y="'+(h-21)+'">X</text>'+
      (boundary?'':'<text class="dpl-noarea" x="50%" y="50%" text-anchor="middle">На этой высоте материала нет</text>');
  }

  function mount(host,options={}) {
    const details=document.createElement('details'),id='dpl-'+(++nextId);details.className='dpl';
    details.innerHTML='<summary><span class="dpl-summary"><strong>Послойный просмотр</strong><small>Сечения ориентированных STL</small></span><span class="dpl-caret" aria-hidden="true"></span></summary>'+
      '<div class="dpl-body"><div class="dpl-tools"><div role="group" aria-label="Деталь для сечения"><button type="button" data-part="dentin">Дентин</button><button type="button" data-part="enamel">Эмаль</button></div><span>Вид сверху · XY</span></div>'+
      '<div class="dpl-field"><svg role="img" aria-label="Геометрическое сечение"></svg><div class="dpl-status" role="status"></div></div>'+
      '<div class="dpl-range"><label for="'+id+'">Высота от платформы</label><output for="'+id+'"></output><input id="'+id+'" type="range" min="0" step="0.01" aria-label="Высота сечения над платформой в миллиметрах"></div>'+
      '<div class="dpl-metrics"><span></span><button type="button" data-hole>Найти сечение с просветом</button></div><p>Светлая область показывает материал детали. Сечения рассчитаны по треугольникам STL до добавления поддержек и нарезки в слайсере.</p></div>';
    host.append(details);
    const svg=details.querySelector('svg'),range=details.querySelector('input'),output=details.querySelector('output'),status=details.querySelector('.dpl-status'),info=details.querySelector('.dpl-metrics span'),hole=details.querySelector('[data-hole]');
    const stems=details.querySelectorAll('[data-part]');
    let size=Number(options.size)===60?60:22,part='dentin',mesh=null,request=null,serial=0,frame=0,destroyed=false;
    // Cache only in this inspector; releasing the page also releases the large arrays.
    const cache=new Map();
    function update(){
      frame=0;if(!details.open||!mesh||destroyed)return;
      const z=Number(range.value),section=slice(mesh,z);
      output.value='Z '+number(z)+' мм';
      range.setAttribute('aria-valuetext',number(z)+' мм');
      info.textContent='Площадь '+number(section.area)+' мм² · Замкнутых просветов: '+section.holes;
      picture(svg,mesh,section,part);
    }
    function queue(){if(!frame)frame=requestAnimationFrame(update);}
    async function load(){
      const task=++serial;request?.abort();
      mesh=null;range.disabled=hole.disabled=true;info.textContent='';output.value='';svg.replaceChildren();
      stems.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.part===part)));
      hole.hidden=part!=='dentin';status.textContent='';
      if(!details.open)return;
      const key=size+'mm_'+part;
      try{
        if(!cache.has(key)){
          status.textContent='Загружается STL…';request=new AbortController();
          const result=await fetch('./print/prep/FDI36_'+key+'_oriented.stl',{signal:request.signal});
          if(!result.ok)throw Error('HTTP '+result.status);
          const bytes=await result.arrayBuffer();
          if(task!==serial||destroyed)return;
          cache.set(key,readSTL(bytes));
        }
        if(task!==serial||destroyed)return;
        mesh=cache.get(key);status.textContent='';
        range.max=(Math.ceil(mesh.high[2]*100)/100).toFixed(2);
        range.value=(mesh.low[2]+(mesh.high[2]-mesh.low[2])*(part==='dentin'?.43:.56)).toFixed(2);
        range.disabled=hole.disabled=false;update();
      }catch(error){
        if(task!==serial||destroyed||error.name==='AbortError') return;
        status.textContent='Не удалось загрузить STL. ';const retry=document.createElement('button');retry.type='button';retry.textContent='Повторить';retry.onclick=load;status.append(retry);
      }
    }
    function findHole(){
      if(!mesh)return;
      // Advance from the current height, wrapping around once to find a closed lumen.
      const current=Number(range.value),cap=Number(range.max),count=90;
      for(let i=1;i<=count;i++){
        const z=(current+i*cap/count)%cap;
        const at=Math.round(z*100)/100;
        if(slice(mesh,at).holes){range.value=at;update();return;}
      }
      status.textContent='При текущем шаге поиска замкнутый просвет не найден.';
    }
    details.addEventListener('toggle',()=>{if(destroyed)return;if(details.open){if(mesh)queue();else load();}else if(!mesh){++serial;request?.abort();}});
    range.addEventListener('input', () => {
      status.textContent = '';
      queue();
    });
    hole.addEventListener('click',findHole);
    stems.forEach(b=>b.addEventListener('click',()=>{if(b.dataset.part!==part){part=b.dataset.part;load();}}));
    const ro=typeof ResizeObserver==='undefined'?null:new ResizeObserver(queue);ro?.observe(svg);
    stems.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.part===part)));
    return {setSize(value){const next=Number(value)===60?60:22;if(size!==next){size=next;load();}},destroy(){destroyed=true;++serial;request?.abort();cancelAnimationFrame(frame);ro?.disconnect();cache.clear();details.remove();}};
  }
  window.DentalPrepLayers=Object.freeze({mount});
})();
