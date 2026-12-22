// A loader specific to the two STEP3DLab display models. Local units are not surveyed metres.
const Mobot = (() => {
  const base = 'https://step3dlab.github.io/vr_anapa/mobot-lab/'
  let back = 'home',
    edition = 0,
    assets
  function open(from) {
    back = from
    go('mobot')
  }
  function library() {
    if (typeof MobotModels !== 'undefined') return Promise.resolve(MobotModels)
    return (assets ??= new Promise((ok, fail) => {
      const el = document.createElement('script')
      el.src = 'mobot-data.js?v=iskra11'
      el.onload = () => ok(MobotModels)
      el.onerror = () => {
        assets = null
        fail()
      }
      document.head.append(el)
    }))
  }
  async function decode(str, T) {
    const bytes = Uint8Array.from(atob(str), (x) => x.charCodeAt(0))
    const buf = await new Response(
      new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')),
    ).arrayBuffer()
    const n = new DataView(buf).getUint32(12, true),
      data = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n)))
    const materials = data.materials.map((m) => {
      const p = m.pbrMetallicRoughness || {},
        rgb = p.baseColorFactor || [0.6, 0.6, 0.6, 1]
      return new T.MeshStandardMaterial({
        color: new T.Color().fromArray(rgb),
        metalness: Math.min(0.4, p.metallicFactor || 0),
        roughness: Math.max(0.4, p.roughnessFactor || 0.7),
        side: T.DoubleSide,
      })
    })
    function read(id) {
      let a = data.accessors[id],
        v = data.bufferViews[a.bufferView],
        d = { VEC3: 3, VEC4: 4, VEC2: 2, SCALAR: 1 }[a.type]
      const A = a.componentType === 5123 ? Uint16Array : Float32Array
      return new T.BufferAttribute(
        new A(buf, 28 + n + (v.byteOffset || 0) + (a.byteOffset || 0), a.count * d),
        d,
      )
    }
    const nodes = data.nodes.map((n) => {
      const q = new T.Group()
      if (n.matrix) q.applyMatrix4(new T.Matrix4().fromArray(n.matrix))
      if (n.translation) q.position.fromArray(n.translation)
      if (n.rotation) q.quaternion.fromArray(n.rotation)
      if (n.scale) q.scale.fromArray(n.scale)
      if (n.mesh != null)
        for (let piece of data.meshes[n.mesh].primitives) {
          const g = new T.BufferGeometry(),
            attr = piece.attributes
          g.setAttribute('position', read(attr.POSITION))
          if (piece.indices != null) g.setIndex(read(piece.indices))
          if (attr.NORMAL != null) g.setAttribute('normal', read(attr.NORMAL))
          else g.computeVertexNormals()
          const mat = materials[piece.material ?? 0],
            inst = n.extensions?.EXT_mesh_gpu_instancing?.attributes
          if (inst) {
            let t = read(inst.TRANSLATION),
              r = inst.ROTATION != null && read(inst.ROTATION),
              s = inst.SCALE != null && read(inst.SCALE)
            const m = new T.InstancedMesh(g, mat, t.count),
              o = new T.Object3D()
            for (let i = 0; i < t.count; i++) {
              o.position.fromBufferAttribute(t, i)
              if (r) o.quaternion.fromBufferAttribute(r, i)
              if (s) o.scale.fromBufferAttribute(s, i)
              o.updateMatrix()
              m.setMatrixAt(i, o.matrix)
            }
            q.add(m)
          } else q.add(new T.Mesh(g, mat))
        }
      return q
    })
    data.nodes.forEach((n, i) => n.children?.forEach((j) => nodes[i].add(nodes[j])))
    return nodes
  }
  function screen() {
    const year = 1986 + edition
    root.innerHTML = `<main class="ws mh"><header class="wbar"><button class="wPuck" id="mbBack" aria-label="Назад">${ic('back')}</button><b>Ангар · МОБОТ</b><a rel="noopener" target="_blank" href="${base}operator.html?model=${year}">Пульт ${ic('up')}</a></header>
   <div class="mhTools"><button id="mbA" aria-pressed="${!edition}">Ч-ХВ · 1986</button><button id="mbB" aria-pressed="${!!edition}">Ч-ХВ-2 · 1987</button></div>
   <div class="mhBody"><div class="telemetry12"><i></i> МОБОТ &nbsp; / &nbsp; ${year}</div><div class="gates12" aria-label="Метки маршрута"></div><canvas id="mbCanvas" aria-label="МОБОТ. Вращай обзор мышью или пальцем, масштаб меняется колёсиком."></canvas><span id="mbLoad">Собираем модель…</span>
   <div class="mbCameras"><button id="mbView">Ракурс</button><button id="mbPlus" aria-label="Приблизить">+</button><button id="mbMinus" aria-label="Отдалить">−</button><button id="mbReset" aria-label="Сброс">${ic('restart')}</button></div></div>
   <section class="mhControl"><div><b id="mbGoal">Доедь до светового круга</b><small>${matchMedia('(pointer:coarse)').matches ? 'Тяни для обзора · удерживай стрелки' : 'Обзор мышью · движение WASD'}</small></div>
   <div class="mbDrive">${['A', 'W', 'S', 'D'].map((k, i) => `<button data-dir="Key${k}" aria-label="${['Влево', 'Вперёд', 'Назад', 'Вправо'][i]}">${['←', '↑', '↓', '→'][i]}</button>`).join('')}</div>
   <div class="mbSliders">${['Поворот', 'Стрела', 'Ковш'].map((s, i) => `<label>${s}<input id="arm${i}" type="range" min="${i === 0 ? -105 : 0}" max="${i === 0 ? 105 : i === 1 ? 24 : 27}" value="0"></label>`).join('')}</div>
   </section><small class="mbInfo">Учебная реконструкция · движения условны · <a href="${base}?model=${year}#modelView" target="_blank" rel="noopener">Исходная лаборатория и архив</a></small></main>`
    $('#mbBack').onclick = () => go(back)
    $('#mbA').onclick = () => {
      if (edition) {
        edition = 0
        go('mobot')
      }
    }
    $('#mbB').onclick = () => {
      if (!edition) {
        edition = 1
        go('mobot')
      }
    }
    const a = Stage($('#mbCanvas'))
    let alive = true
    cleanup = () => {
      alive = false
      a?.dispose()
    }
    async function mount() {
      if (!a) throw Error()
      const { scene, T, on, ring, mat, group, box, disc } = a
      const all = await library()
      if (!alive) return
      const nodes = await decode(all[edition], T)
      if (!alive) {
        a.release(nodes[0])
        return
      }
      $('#mbLoad').hidden = true
      const car = group(scene),
        model = nodes[0],
        bb = new T.Box3().setFromObject(model),
        size = bb.getSize(new T.Vector3()),
        center = bb.getCenter(new T.Vector3())
      const scale = 4.5 / size.x
      model.scale.setScalar(scale)
      model.position.set(-center.x * scale, -bb.min.y * scale, -center.z * scale)
      car.add(model)
      const h = (size.y * scale) / 2
      const view = a.orbit(-0.84, 0.4),
        start = { ...view },
        keys = new Set()
      const white = mat('#fbf2be', true),
        aqua = mat('#66fbe9', true),
        gold = mat('#ff994e', true)
      scene.add(new T.HemisphereLight('#fff9ee', '#eee1ca', 1.36))
      disc(scene, '#304159', 0, -0.12, 0, 15, 0.22)
      const grid = new T.GridHelper(20, 40, '#90c3c6', '#617184')
      grid.position.y = 0.004
      scene.add(grid)
      for (const r of [3.25, 3.34, 7.6, 7.7, 9.9]) ring(scene, r > 6 ? aqua : white, 0, 0.022, 0, r, 0.012)
      for (let i = 0; i < 36; i++) {
        let p = group(scene)
        p.rotation.y = (i * Math.PI) / 18
        box(p, '#192b44', 0, 1.7, -11, 1.87, 4.3, 0.24, 0.1)
        box(p, i % 6 ? white : aqua, 0, 3.21, -10.83, 1.52, 0.075, 0.05)
        for (let y = 0; y < 5; y++) box(p, '#455571', 0, 0.38 + y * 0.29, -10.8, 1.3, 0.13, 0.07)
      }
      const shadow = disc(
        car,
        new T.MeshBasicMaterial({ color: '#050c18', transparent: true, opacity: 0.67 }),
        0,
        0.021,
        0,
        1,
        0.014,
      )
      shadow.scale.set(1.28, 1, size.z * scale * 0.44)
      const route = [
          [-4, 0],
          [-4, 4],
          [0, 4],
        ],
        goal = group(scene)
      ring(goal, gold, 0, 0.055, 0, 1.29, 0.057)
      ring(goal, white, 0, 0.053, 0, 1.04, 0.019)
      for (let i = 0; i < 8; i++)
        box(goal, gold, 1.18 * Math.sin(i * 0.7854), 0.16, 1.18 * Math.cos(i * 0.7854), 0.081, 0.25, 0.081)
      let step = 0,
        last = 0,
        angle = 0
      function message() {
        if (step===3 && S.six && !S.six.mobotRun) { S.six.mobotRun=true; save() }
        goal.visible = step < 3
        $('.gates12').innerHTML = route.map((_,n)=>`<span class="${n<step?'passed':n===step?'here':''}">${n<step?ic('check'):'0'+(n+1)}</span>`).join('')
        if (goal.visible) goal.position.set(route[step][0], 0, route[step][1])
        $('#mbGoal').textContent = [
          'Заедь на метку · 1 / 3',
          'Поверни влево · 2 / 3',
          'Ещё раз влево · 3 / 3',
          'Маршрут пройден!',
        ][step]
      }
      message()
      for (let i = 0; i < 3; i++) {
        let node = nodes[(edition ? [334, 403, 238] : [230, 283, 447])[i]],
          axis = i ? 'z' : 'y',
          base = node.rotation[axis]
        $('#arm' + i).oninput = (e) => {
          node.rotation[axis] = base + ((i ? -1 : 1) * Number(e.target.value) * Math.PI) / 180
        }
      }
      const driveButtons = $$('[data-dir]')
      const syncDrive = () => driveButtons.forEach(b=>b.classList.toggle('held',keys.has(b.dataset.dir)))
      const key = (e) =>
        ({ ArrowUp: 'KeyW', ArrowDown: 'KeyS', ArrowLeft: 'KeyA', ArrowRight: 'KeyD' })[e.code] || e.code
      on(window, 'keydown', (e) => {
        if (e.code === 'Escape') return go(back)
        if (e.target.tagName === 'INPUT' && e.code.startsWith('Arrow')) return
        if (['KeyW', 'KeyS', 'KeyA', 'KeyD'].includes(key(e))) {
          e.preventDefault()
          keys.add(key(e))
          syncDrive()
        }
      })
      on(window, 'keyup', (e) => {keys.delete(key(e)); syncDrive()})
      on(window, 'blur', () => {keys.clear(); syncDrive()})
      for (const b of $$('[data-dir]')) {
        b.onpointerdown = (e) => {
          b.setPointerCapture(e.pointerId)
          keys.add(b.dataset.dir)
          syncDrive()
        }
        b.onlostpointercapture = () => {keys.delete(b.dataset.dir); syncDrive()}
        b.onpointercancel = b.onpointerup = b.onlostpointercapture
      }
      $('#mbPlus').onclick = () => (view.zoom = Math.min(2.5, view.zoom * 1.21))
      $('#mbMinus').onclick = () => (view.zoom = Math.max(0.55, view.zoom / 1.21))
      $('#mbView').onclick = () =>
        Object.assign(
          view,
          [
            start,
            { yaw: 0, tilt: 0.12, zoom: 1.08 },
            { yaw: -1.57, tilt: 0.22, zoom: 1 },
            { yaw: 0, tilt: 1.53, zoom: 0.74 },
          ][++angle % 4],
        )
      $('#mbReset').onclick = () => {
        keys.clear()
        Object.assign(view, start)
        car.position.set(0, 0, 0)
        car.rotation.y = step = angle = 0
        message()
        $$('.mbSliders input').forEach((t) => {
          t.value = 0
          t.dispatchEvent(new Event('input'))
        })
      }
      a.run((t) => {
        let dt = Math.min(0.08, t - last)
        last = t
        car.rotation.y += dt * 1.69 * (keys.has('KeyA') - keys.has('KeyD'))
        let d = dt * 2.27 * (keys.has('KeyW') - keys.has('KeyS')),
          p = car.position
        p.x = clamp(p.x - d * Math.cos(car.rotation.y), -6.1, 6.1)
        p.z = clamp(p.z + d * Math.sin(car.rotation.y), -6.1, 6.1)
        goal.rotation.y = reduce ? 0 : t * 0.72
        if (step < 3 && Math.hypot(p.x - route[step][0], p.z - route[step][1]) < 1.18) {
          step++
          message()
        }
        a.look(view, Math.max(8.1, h * 4.95), p.x, h * 0.78, p.z)
        return true
      })
    }
    mount().catch((e) => {
      if (alive) {
        console.warn(e)
        $('#mbLoad').textContent = 'Нужен WebGL 2 и современный браузер. Открой пост оператора.'
      }
    })
  }
  document.addEventListener('DOMContentLoaded', () => {
    if (new URLSearchParams(location.search).get('mobot') === '1') open(S.stage === 'new' ? 'home' : 'hub')
  })
  return { open, screen }
})()
