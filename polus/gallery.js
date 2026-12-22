// Museum photographs are public-domain Open Access views. Clay is a local signed-distance volume.
const Gallery = (() => {
  const works = [
    [
      547751,
      'Сфинкс Хатшепсут',
      'Египет · известняк и гипс',
      'Посмотри на силуэт сбоку. Где человеческая фигура переходит в львиную?',
      3,
    ],
    [
      248642,
      'Голова Афины',
      'Древний Рим · мрамор',
      'Повернись к работе с другой стороны. Какой узор повторяется на шлеме?',
      3,
    ],
    [
      196439,
      'Маленькая четырнадцатилетняя танцовщица',
      'Эдгар Дега · бронза и ткань',
      'Проследи линию от подбородка к опорной ноге. Попробуй повторить этот наклон в своей работе.',
      3,
    ],
    [
      191811,
      'Мыслитель',
      'Огюст Роден · бронза',
      'Сравни два ракурса. Как меняется пространство между руками и корпусом?',
      2,
    ],
  ]
  let back = 'home',
    plates
  const tints = ['#cb704f', '#e0e3dd', '#619987', '#c39d58', '#8795e7']
  function open(from) {
    back = from
    go('gallery')
  }
  function library() {
    if (typeof MuseumPlates !== 'undefined') return Promise.resolve(MuseumPlates)
    return (plates ??= new Promise((ok, fail) => {
      const el = document.createElement('script')
      el.src = 'museum.js?v=iskra11'
      el.onload = () => ok(MuseumPlates)
      el.onerror = () => {
        plates = null
        fail()
      }
      document.head.append(el)
    }))
  }
  function clean(s) {
    if (!s || !Array.isArray(s.ops) || !Number.isInteger(s.tint) || !tints[s.tint]) return null
    if (
      s.ops.length > 260 ||
      !s.ops.every(
        (o) =>
          Array.isArray(o) &&
          o.length === 4 &&
          o.every((n) => Number.isFinite(n) && Math.abs(n) <= 2.5) &&
          Math.abs(o[3]) <= 0.7,
      )
    )
      return null
    return { ops: s.ops.map((o) => o.slice()), tint: s.tint }
  }
  // Surface nets. Each sign-changing cell contributes the average of its edge intersections.
  function sculpt(ops) {
    const T = THREE,
      N = 42,
      N2 = N * N,
      A = N2 * N,
      h = 4 / N,
      f = new Float32Array(A),
      ids = new Int32Array(A)
    const pos = [],
      tri = [],
      stride = [1, N, N2],
      jump = [0, 1, N, N + 1, N2, N2 + 1, N2 + N, N2 + N + 1]
    for (let i = 0; i < A; i++) {
      const x = (i % N) * h - 2,
        y = (((i / N) | 0) % N) * h - 2,
        z = ((i / N2) | 0) * h - 2
      f[i] = Math.sqrt(x * x + (y - 0.02) ** 2 * 0.7 + z * z) - 0.89
    }
    for (const [x, y, z, r] of ops) {
      const ax = (x + 2) / h,
        ay = (y + 2) / h,
        az = (z + 2) / h,
        L = Math.ceil((Math.abs(r) + 0.42) / h),
        s = Math.sign(r)
      for (let k = Math.max(1, Math.floor(az - L)); k <= Math.min(N - 2, az + L); k++)
        for (let j = Math.max(1, Math.floor(ay - L)); j <= Math.min(N - 2, ay + L); j++)
          for (let i = Math.max(1, Math.floor(ax - L)); i <= Math.min(N - 2, ax + L); i++) {
            const t = i + N * j + N2 * k,
              d = Math.sqrt((i - ax) ** 2 + (j - ay) ** 2 + (k - az) ** 2) * h - Math.abs(r)
            let a = f[t] * s,
              b = Math.max(0.18 - Math.abs(a - d), 0)
            f[t] = (Math.min(a, d) - (b * b) / 0.72) * s
          }
    }
    for (let z = 0; z < N - 1; z++)
      for (let y = 0; y < N - 1; y++)
        for (let x = 0; x < N - 1; x++) {
          const i = x + y * N + z * N2
          let mask = 0
          for (let j = 0; j < 8; j++) if (f[i + jump[j]] < 0) mask |= 1 << j
          if (!mask || mask === 255) continue
          let u = 0,
            v = 0,
            w = 0,
            k = 0
          for (let m = 0; m < 3; m++)
            for (let j = 0; j < 8; j++) {
              if (j & (1 << m)) continue
              let a = f[i + jump[j]],
                b = f[i + jump[j] + stride[m]]
              if (a < 0 === b < 0) continue
              let d = a / (a - b)
              u += (j & 1) + (m === 0 ? d : 0)
              v += ((j >> 1) & 1) + (m === 1 ? d : 0)
              w += (j >> 2) + (m === 2 ? d : 0)
              k++
            }
          const q = (ids[i] = pos.length / 3)
          pos.push((x + u / k) * h - 2, (y + v / k) * h - 2, (z + w / k) * h - 2)
          for (let m = 0; m < 3; m++) {
            if (f[i] < 0 === f[i + stride[m]] < 0) continue
            let a = stride[(m + 1) % 3],
              b = stride[(m + 2) % 3]
            if (f[i] >= 0) [a, b] = [b, a]
            tri.push(q, ids[i - a], ids[i - a - b], q, ids[i - a - b], ids[i - b])
          }
        }
    const shape = new T.BufferGeometry()
    shape.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    shape.setIndex(tri)
    shape.computeVertexNormals()
    shape.computeBoundingBox()
    return shape
  }
  function screen() {
    let active = true,
      idx = 0,
      angle = 0,
      stage,
      editor = false
    const book = S.six || {},
      ctl = new AbortController()
    let work = clean(book.clay),
      draft = clean(work) || { tint: 0, ops: [] }
    root.innerHTML = `<main class="ws gallery"><div class="wbar"><button class="wPuck" id="galBack" aria-label="Назад">${ic('back')}</button><b>Зал скульптуры</b><span id="galNum"></span></div><div id="museum"></div></main>`
    const area = $('#museum')
    function close() {
      if (editor) {
        idx = work ? 4 : 3
        show()
      } else go(back)
    }
    $('#galBack').onclick = close
    window.addEventListener(
      'keydown',
      (e) => {
        if (modal.open) return
        if (e.key === 'Escape') close()
        if (!editor && e.key === 'ArrowRight') turn(1)
        if (!editor && e.key === 'ArrowLeft') turn(-1)
      },
      { signal: ctl.signal },
    )
    cleanup = () => {
      active = false
      ctl.abort()
      stage?.dispose()
    }
    function turn(d) {
      const count = work ? 5 : 4
      idx = (idx + d + count) % count
      angle = 0
      show()
    }
    function show() {
      stage?.dispose()
      stage = null
      editor = false
      window.scrollTo(0,0)
      const item = works[idx]
      const strip = `<div class="exhibits12" role="group" aria-label="Работы в зале">${works.map((work,i)=>`<button data-slide="${i}" title="${work[1]}" aria-label="${work[1]}" aria-pressed="${i===idx}"><img alt=""></button>`).join('')}<button data-slide="4" aria-label="${work?'Мой постамент':'Лепить'}" aria-pressed="${idx===4}">${ic(work?'cube':'plusQ')}</button></div>`
      $('#galNum').textContent = idx + 1 + ' / ' + (work ? 5 : 4)
      area.innerHTML = `<div class="museumView collection12"><div class="museumPlate"><div class="clayWrap">${item ? '<img id="statue">' : '<canvas id="clay"></canvas>'}</div>${strip}</div><section><div class="wtag">${item ? item[2] : 'Глина · Полюс-7'}</div><h1>${item ? item[1] : 'Моя скульптура'}</h1>
     <p>${item ? item[3] : 'Экспонат на твоём постаменте. Тяни, чтобы осмотреть со всех сторон.'}</p>
     ${item ? `<div class="gameTabs" id="angles">${Array.from({ length: item[4] }, (_, j) => `<button data-view="${j}">Ракурс ${j + 1}</button>`).join('')}</div><a class="credit" href="https://www.metmuseum.org/art/collection/search/${item[0]}" target="_blank" rel="noopener">The Metropolitan Museum of Art · CC0</a>` : ''}
     <div class="galActions"><button id="previous" aria-label="Назад по залу">${ic('back')}</button><button id="upcoming">Дальше ${ic('right')}</button></div>
     <button id="sculpt" class="wMain">${work ? 'Продолжить лепку' : 'Лепить свою скульптуру'}</button>${work && item ? '<button id="myWork">Мой постамент</button>' : ''}</section></div>`
      $('#previous').onclick = () => turn(-1)
      $('#upcoming').onclick = () => (!work && idx === 3 ? studio() : turn(1))
      $('#sculpt').onclick = studio
      if ($('#myWork'))
        $('#myWork').onclick = () => {
          idx = 4
          show()
        }
      const shots = $$('.exhibits12 button')
      shots.forEach((b,n)=>b.onclick=()=>{
        if(n===4 && !work) return studio()
        idx=n
        angle=0
        show()
      })
      library().then(batch=>works.forEach((t,n)=>shots[n].querySelector('img').src=batch[t[0]+'-0'])).catch(()=>{})
      if (!item) return clay(false)
      if (idx === 3 && !work) {
        $('#upcoming').textContent = 'В мастерскую'
        $('#sculpt').hidden = true
      }
      const img = $('#statue')
      async function photo() {
        const v = angle
        img.alt = item[1] + ' · ракурс ' + (angle + 1)
        $$('[data-view]').forEach((b, i) => b.setAttribute('aria-pressed', i === angle))
        try {
          const batch = await library()
          if (active && img.isConnected && v === angle) img.src = batch[item[0] + '-' + v]
        } catch {
          img.alt = 'Открой страницу музея для просмотра'
        }
      }
      $$('[data-view]').forEach(
        (b, i) =>
          (b.onclick = () => {
            angle = i
            photo()
          }),
      )
      img.onclick = () => {
        angle = (angle + 1) % item[4]
        photo()
      }
      photo()
    }
    function studio() {
      editor = true
      window.scrollTo(0,0)
      stage?.dispose()
      $('#galNum').textContent = 'Лепка'
      area.innerHTML = `<div class="museumView workshop12"><div class="clayWrap"><i id="brushCursor"></i><canvas id="clay" aria-label="Тяни по глине для лепки, по фону для вращения"></canvas></div><section><div class="wtag">Мастерская</div><h1>Живая глина</h1><p>Тяни по глине, чтобы изменить форму. Тяни за фон, чтобы повернуть работу.</p><div class="gameTabs"><button id="more" aria-pressed="true">+ Глина</button><button id="less">− Срезать</button><button id="reverseClay" aria-label="Отмена">${ic('undo')}</button></div><label class="brushSize">Кисть <output id="brushOut">34</output> <input type="range" id="brush" min="15" max="55" value="34"></label>
      <div class="gameTabs">${tints.map((v, i) => `<button class="clayColor" data-tint="${i}" style="background:${v}" aria-label="${['Глина', 'Мрамор', 'Патина', 'Латунь', 'Лаванда'][i]}"></button>`).join('')}</div>
      <p class="credit" id="clayNote">${guest ? 'Гостевой постамент до перезагрузки страницы.' : 'Один постамент в этом браузере. Работу можно изменить позже.'}</p>
      <button class="wMain" id="exhibit">Поставить в зале</button> <button id="galCancel">В зал</button></section></div>`
      $('#galCancel').onclick = close
      clay(true)
    }
    function clay(edit) {
      const canvas = $('#clay'),
        a = (stage = Stage(canvas))
      if (!a) {
        canvas.replaceWith('Включи WebGL 2, чтобы лепить.')
        if (edit) $('#exhibit').disabled = true
        return
      }
      const { T, scene, cam, disc, ring, mesh, mat, on } = a
      const v = edit ? draft : work
      const material = mat(tints[v.tint])
      material.side = T.DoubleSide
      const object = mesh(scene, sculpt(v.ops), material),
        base = a.group(scene)
      disc(base, '#343043', 0, -0.77, 0, 1.27, 1.48, 1.45)
      disc(base, '#ded5c5', 0, -0.04, 0, 1.34, 0.076)
      ring(base, mat('#ffcf8c', true), 0, -0.13, 0, 1.29)
      const view = { yaw: 0, tilt: 0.16, zoom: 1 }
      const ray = new T.Raycaster(),
        undo = []
      let moving = false,
        drag,
        sign = 1,
        prev,
        last
      function refresh() {
        base.position.y = object.geometry.boundingBox.min.y
        if (edit) {
          $('#reverseClay').disabled = !v.ops.length
          $$('[data-tint]').forEach((b, i) => b.setAttribute('aria-pressed', i === v.tint))
        }
      }
      function update() {
        const geo = sculpt(v.ops)
        if (!geo.index.count) {
          geo.dispose()
          return false
        }
        object.geometry.dispose()
        object.geometry = geo
        refresh()
        return true
      }
      function hit(e) {
        const b = canvas.getBoundingClientRect()
        ray.setFromCamera(
          { x: ((e.clientX - b.left) * 2) / b.width - 1, y: 1 - ((e.clientY - b.top) * 2) / b.height },
          cam,
        )
        return ray.intersectObject(object, false)[0]
      }
      function apply(e) {
        const k = hit(e)
        if (!k) return
        if (v.ops.length >= 260) {
          $('#clayNote').textContent = 'Глина закончилась. Можно отменить штрих или выставить работу.'
          return
        }
        const r = +$('#brush').value / 100
        if (prev && Math.hypot(prev[0] - e.clientX, prev[1] - e.clientY) < 10) return
        const p = k.point.addScaledVector(k.face.normal, -r * 0.43)
        prev = [e.clientX, e.clientY]
        v.ops.push([...p.toArray(), r * sign].map((x) => Math.round(x * 1000) / 1000))
        if (!update()) v.ops.pop()
      }
      on(canvas, 'pointerdown', (e) => {
        canvas.setPointerCapture(e.pointerId)
        moving = true
        drag = [e.pointerId, e.clientX, e.clientY, edit && !!hit(e)]
        prev = null
        if (drag[3]) {
          undo.push(v.ops.length)
          apply(e)
        }
      })
      on(canvas, 'pointermove', (e) => {
        if (drag?.[0] !== e.pointerId) return
        if (drag[3]) apply(e)
        else {
          view.yaw -= (e.clientX - drag[1]) * 0.011
          view.tilt = clamp(view.tilt + (e.clientY - drag[2]) * 0.01, -0.1, 1.43)
        }
        drag[1] = e.clientX
        drag[2] = e.clientY
      })
      on(canvas, 'lostpointercapture', () => (drag = null))
      if (edit) {
        const cursor = $('#brushCursor'),brush = $('#brush')
        brush.oninput=()=>$('#brushOut').value=brush.value
        on(canvas,'pointermove',e=>{
          const rect=canvas.getBoundingClientRect()
          cursor.hidden=e.pointerType==='touch'||(!drag && !hit(e)) || !!(drag&&!drag[3])
          if(cursor.hidden)return
          cursor.style.left=(e.clientX-rect.left)+'px'
          cursor.style.top=(e.clientY-rect.top)+'px'
          cursor.style.width=(rect.height*(+brush.value/100)/(5.9*Math.max(1,1/cam.aspect)*Math.tan(cam.fov*Math.PI/360)))+'px'
          cursor.style.borderColor=sign>0?'#e0ffff':'#ff9275'
          cursor.style.opacity=1
        })
        on(canvas,'pointerleave',()=>cursor.style.opacity=0)
        $('#more').onclick = $('#less').onclick = (e) => {
          sign = e.currentTarget.id === 'more' ? 1 : -1
          $('#more').setAttribute('aria-pressed', sign === 1)
          $('#less').setAttribute('aria-pressed', sign === -1)
        }
        $('#reverseClay').onclick = () => {
          if (v.ops.length) {
            v.ops.length = undo.pop() ?? v.ops.length - 1
            update()
          }
        }
        $$('[data-tint]').forEach(
          (b, i) =>
            (b.onclick = () => {
              v.tint = i
              material.color.set(tints[i])
              refresh()
            }),
        )
        $('#exhibit').onclick = () => {
          if (!v.ops.length) {
            $('#clayNote').textContent = 'Коснись глины, чтобы изменить форму.'
            return
          }
          work = book.clay = clean(v)
          save()
          idx = 4
          show()
          toast('Скульптура в зале')
        }
      }
      refresh()
      a.run((t) => {
        if (!moving && !edit && !reduce) view.yaw += Math.min(0.05, t - (last ?? t)) * 0.21
        last = t
        a.look(view, 5.9, 0, -0.1, 0)
        return true
      })
    }
    show()
  }
  document.addEventListener('DOMContentLoaded', () => {
    if (new URLSearchParams(location.search).get('gallery') === '1') open(S.stage === 'new' ? 'home' : 'hub')
  })
  function install(w) {
    const v = clean(S.six.clay)
    if (!v) return
    const geom = sculpt(v.ops)
    if (!geom.index.count) {
      geom.dispose()
      return
    }
    const x = -6.8,
      z = 24.9,
      p = w.group(w.scene, x, Basin.ground(x, z), z)
    p.rotation.y = 2.13
    w.cyl(p, '#30273e', 0, 0.4, 0, 1, 0.98)
    w.cyl(p, w.paint('#fab7ef', true), 0, 0.87, 0, 1.02, 0.065)
    const doll = w.mesh(p, geom, tints[v.tint], 0, 0.91 - geom.boundingBox.min.y * 0.74, 0)
    doll.scale.setScalar(0.74)
    w.label(p, 0, 0.58, 1.02, 1.3, 0.33, 'МОЯ РАБОТА', '#ffeef8', '#402f51')
    w.obstacles.push({ x, z, r: 1.36 })
  }
  return { open, screen, clean, sculpt, install }
})()
