const Pixel = (() => {
  function valid(a) {
    return (
      a &&
      a.grid === 16 &&
      a.bg === 0 &&
      Number.isInteger(a.ink) &&
      a.ink > 0 &&
      a.ink < inks.length &&
      Array.isArray(a.tones) &&
      a.tones.length === 256 &&
      a.tones.every((v) => Number.isInteger(v) && v >= 0 && v < inks.length) &&
      typeof a.smooth === 'boolean' &&
      Array.isArray(a.pixels) &&
      a.pixels.length <= 256 &&
      JSON.stringify(a.pixels) === JSON.stringify(indices(a.tones))
    )
  }
  const indices = (t) => t.flatMap((v, i) => (v ? [i] : []))
  const logo = () => {
    const a = { grid: 16, ink: 2, bg: 0, smooth: true, tones: Array(256).fill(0) }
    ;[
      '.........22.....',
      '........222.....',
      '.......222......',
      '......222...55..',
      '.....2222...555.',
      '....22222222.55.',
      '...22222222..55.',
      '..22222222...55.',
      '.55....222...55.',
      '.55...222....55.',
      '.55..222....55..',
      '..55.22....55...',
      '...552....55....',
      '....2..555......',
    ].forEach((line, j) => [...line].forEach((v, i) => (a.tones[(j + 1) * 16 + i] = +v || 0)))
    a.pixels = indices(a.tones)
    return a
  }
  function paths(a) {
    const t = a.tones,
      out = inks.map(() => '')
    for (let i = 0; i < 256; i++) {
      const v = t[i]
      if (!v) continue
      let x = (i % 16) * 10,
        y = (i >> 4) * 10
      let l = x === 0 || !t[i - 1],
        r = x === 150 || !t[i + 1],
        u = !t[i - 16],
        b = !t[i + 16]
      const [tl, tr, br, bl] = [u && l, u && r, b && r, b && l].map((k) => (k && a.smooth ? 4 : 0))
      out[v] +=
        `M${x + tl} ${y}H${x + 10 - tr}Q${x + 10} ${y} ${x + 10} ${y + tr}V${y + 10 - br}Q${x + 10} ${y + 10} ${x + 10 - br} ${y + 10}H${x + bl}Q${x} ${y + 10} ${x} ${y + 10 - bl}V${y + tl}Q${x} ${y} ${x + tl} ${y}Z`
    }
    return out
  }
  function paint(g, a, size) {
    g.save()
    g.fillStyle = inks[0]
    g.fillRect(0, 0, size, size)
    g.scale(size / 160, size / 160)
    paths(a).forEach((p, i) => {
      if (p) {
        g.fillStyle = inks[i]
        g.fill(new Path2D(p))
      }
    })
    g.restore()
  }
  const svg = (a) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="640" height="640"><rect width="160" height="160" fill="${inks[0]}"/>${paths(
      a,
    )
      .map((d, i) => (d ? `<path fill="${inks[i]}" d="${d}"/>` : ''))
      .join('')}</svg>`
  function cover(c) {
    const g = c.getContext('2d'),
      a = valid(S.art) && S.art.pixels.length ? S.art : logo()
    g.fillStyle = '#241f3d'
    g.fillRect(0, 0, 480, 236)
    g.fillStyle = '#534f75'
    for (let i = 0; i < 480; i += 23) for (let j = 0; j < 236; j += 23) g.fillRect(i, j, 2, 2)
    g.translate(143, 21)
    g.rotate(-0.07)
    g.shadowColor = '#c582ff67'
    g.shadowBlur = 25
    paint(g, a, 208)
    g.shadowBlur = 0
    for (let i = 1; i < 8; i++) {
      g.fillStyle = inks[i]
      g.fillRect(220, 28 * i - 17, 22, 22)
    }
  }
  function start(w) {
    const { tool, act, binds } = w
    const a = { grid: 16, bg: 0, ink: 2, smooth: false, tones: Array(256).fill(0), pixels: [] }
    if (valid(S.art)) Object.assign(a, { ink: S.art.ink, smooth: S.art.smooth, tones: [...S.art.tones] })
    w.frame(
      `<div class="designer"><div class="pBoard"><canvas width="768" height="768" id="logoGrid" tabindex="0" aria-label="Поле 16 на 16. Стрелки перемещают курсор, пробел рисует."></canvas></div><div class="artSide"><div class="artLive"><canvas width="224" height="224" id="liveLogo"></canvas><b>ПОЛЮС / 07</b></div><div class="brushes">${tool('pen', 'pencil', 'Карандаш') + tool('fill', 'paint', 'Заливка') + tool('eraser', 'erase', 'Ластик') + tool('soft', 'smooth', 'Сгладить углы')}</div><div id="palette">${inks
        .slice(1)
        .map((c, i) =>
          act('ink' + (i + 1), '', '', `style="--ink:${c}" aria-label="${cNames[c]}" title="${cNames[c]}"`),
        )
        .join('')}</div></div></div>`,
      tool('undo', 'undo', 'Отменить') +
        tool('redo', 'redo', 'Повторить') +
        tool('example', 'palette', 'Взять за основу молнию') +
        tool('wipe', 'trash', 'Очистить'),
    )
    let mode = 'pen',
      cursor = -1,
      drag,
      last,
      history = [],
      redo = []
    const c = $('#logoGrid'),
      g = c.getContext('2d')
    function draw() {
      a.pixels = indices(a.tones)
      paint(g, a, 768)
      g.fillStyle = '#a8c1ff38'
      for (let x = 48; x < 768; x += 48) {
        g.fillRect(x, 0, 1.6, 768)
        g.fillRect(0, x, 768, 1.6)
      }
      if (cursor >= 0) {
        g.strokeStyle = 'white'
        g.lineWidth = 3
        g.strokeRect((cursor % 16) * 48 + 2, (cursor >> 4) * 48 + 2, 44, 44)
      }
      paint($('#liveLogo').getContext('2d'), a, 224)
      for (const b of $$('.brushes button'))
        b.setAttribute('aria-pressed', b.dataset.w === 'soft' ? a.smooth : b.dataset.w === mode)
      $$('#palette button').forEach((b, i) => b.setAttribute('aria-pressed', i + 1 === a.ink))
      $('[data-w=undo]').disabled = !history.length
      $('[data-w=redo]').disabled = !redo.length
    }
    function commit(done = false) {
      draw()
      if (done && !a.pixels.length) return w.note('Закрась хотя бы одну клетку или возьми молнию за основу.')
      if (!w.x.complete[4] || done) {
        Object.assign(S.art, a, { tones: [...a.tones], pixels: [...a.pixels] })
        w.save()
      }
      if (done) w.success('Логотип на ровере и станции зарядки!')
    }
    const state = () => ({ tones: [...a.tones], smooth: a.smooth })
    function remember() {
      history.push(state())
      if (history.length > 60) history.shift()
      redo = []
      w.note('')
    }
    binds.undo = () => {
      if (history.length) {
        redo.push(state())
        Object.assign(a, history.pop())
        commit()
      }
    }
    binds.redo = () => {
      if (redo.length) {
        history.push(state())
        Object.assign(a, redo.pop())
        commit()
      }
    }
    binds.soft = () => {
      remember()
      a.smooth = !a.smooth
      commit()
      w.note(a.smooth ? 'Углы сглажены' : 'Чёткие углы')
    }
    binds.example = () => {
      remember()
      Object.assign(a, logo())
      mode = 'pen'
      commit()
    }
    binds.wipe = () => {
      remember()
      a.tones.fill(0)
      commit()
    }
    ;['pen', 'fill', 'eraser'].forEach(
      (s, i) =>
        (binds[s] = () => {
          mode = s
          draw()
          w.note(['Карандаш', 'Заливка области', 'Ластик'][i])
        }),
    )
    inks.slice(1).forEach(
      (v, i) =>
        (binds['ink' + (i + 1)] = () => {
          a.ink = i + 1
          if (mode === 'eraser') mode = 'pen'
          draw()
          w.note('')
        }),
    )
    function dot(j) {
      if (mode === 'fill') {
        const before = a.tones[j],
          q = [j]
        if (before === a.ink) return
        while (q.length) {
          let k = q.pop()
          if (a.tones[k] !== before) continue
          a.tones[k] = a.ink
          q.push(k - 16, k + 16)
          if (k % 16) q.push(k - 1)
          if (k % 16 < 15) q.push(k + 1)
        }
      } else a.tones[j] = mode === 'eraser' ? 0 : a.ink
    }
    function cell(e) {
      const b = c.getBoundingClientRect()
      return (
        clamp(Math.floor(((e.clientX - b.left) * 16) / b.width), 0, 15) +
        16 * clamp(Math.floor(((e.clientY - b.top) * 16) / b.height), 0, 15)
      )
    }
    w.on(c, 'pointerdown', (e) => {
      if (drag != null || e.button !== 0) return
      e.preventDefault()
      c.setPointerCapture(e.pointerId)
      cursor = -1
      drag = e.pointerId
      remember()
      dot((last = cell(e)))
      draw()
      w.fx('step')
    })
    function move(e) {
      if (drag !== e.pointerId || mode === 'fill') return
      const j = cell(e)
      if (j === last) return
      const x = last % 16,
        y = last >> 4,
        dx = (j % 16) - x,
        dy = (j >> 4) - y,
        n = Math.max(Math.abs(dx), Math.abs(dy))
      for (let k = 1; k <= n; k++) dot(Math.round(x + (dx * k) / n) + 16 * Math.round(y + (dy * k) / n))
      last = j
      draw()
    }
    w.on(c, 'pointermove', move)
    const stop = (e) => {
      if (drag === e.pointerId) {
        if (e.type === 'pointerup') move(e)
        drag = null
        commit()
      }
    }
    w.on(c, 'pointerup', stop)
    w.on(c, 'pointercancel', stop)
    w.keys((e) => {
      if (e.target !== c) return
      if (cursor < 0) cursor = 0
      const v = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -16, ArrowDown: 16 }[e.key]
      if (v) cursor = clamp(cursor + v, 0, 255)
      else if (e.key === ' ') {
        remember()
        dot(cursor)
        commit()
      } else return
      e.preventDefault()
      draw()
    })
    w.run('На ровер', () => commit(true))
    w.hint(
      'Рисуй карандашом. Ведёрко заполняет область одного цвета, ластик стирает, волна сглаживает края. Палитра внизу добавит пример с молнией. Его можно изменить или отменить.',
    )
    draw()
    w.note('16 × 16  ·  Выбери цвет и проведи по полю.')
  }
  return { paint, svg, start, valid, cover }
})()
const MarsLab = (() => {
  const sky = new Image()
  sky.src = polarTextures[0]
  const dark = '#192132',
    metal = '#667587',
    hot = '#f96025',
    white = '#e3e4dd',
    shine = '#9bf5ff'
  function draw(c, id, level, drive = 0, time = 0, preview = false) {
    const g = c.getContext('2d'),
      W = c.width,
      H = c.height
    g.clearRect(0, 0, W, H)
    g.save()
    const scale = Math.min(W / (preview ? 690 : 870), H / (preview ? 398 : 655))
    const groundY = H * 0.53 + scale * 148,
      k = Math.max(W / (id === 1 ? 1.92 : 3), H * 0.9)
    if (sky.naturalWidth) {
      const top = Math.min(0, groundY - k * 0.785),
        left = (W - k * 3) * 0.64
      if (id === 1) g.drawImage(sky, 0, 0, sky.width * 0.64, sky.height, (W - k * 1.92) * 0.5, top, k * 1.92, k)
      else g.drawImage(sky, left, top, 3 * k, k)
      if (top + k < H)
        g.drawImage(
          sky,
          0,
          sky.height * 0.94,
          sky.width,
          sky.height * 0.06,
          left,
          top + k - 1,
          3 * k,
          H - top - k + 2,
        )
    }
    let grad = g.createLinearGradient(0, 0, 0, H)
    grad.addColorStop(0, '#04101e30')
    grad.addColorStop(0.72, '#06132800')
    grad.addColorStop(1, '#071322d4')
    g.fillStyle = grad
    g.fillRect(0, 0, W, H)
    g.translate(W / 2, H * 0.53)
    g.scale(scale, scale)
    const rect = (x, y, w, h, col, r = 0) => {
      g.fillStyle = col
      g.beginPath()
      g.roundRect(x, y, w, h, r)
      g.fill()
    }
    const line = (x, y, u, v, col, l) => {
      g.strokeStyle = col
      g.lineWidth = l
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(u, v)
      g.stroke()
    }
    const circ = (x, y, r, col) => {
      g.fillStyle = col
      g.beginPath()
      g.arc(x, y, r, 0, 7)
      g.fill()
    }
    const shape = (fill, ...points) => {
      g.beginPath()
      points.forEach(([x, y]) => g.lineTo(x, y))
      g.closePath()
      g.fillStyle = fill
      g.fill()
    }
    function glow(x, y, col, r) {
      g.save()
      g.shadowColor = col
      g.shadowBlur = 30 * scale
      circ(x, y, r, col)
      g.restore()
    }
    function shade(x, y, a, b) {
      g.fillStyle = '#130e19ac'
      g.beginPath()
      g.ellipse(x, y, a, b, 0, 0, 7)
      g.fill()
    }
    function arrow(x, y, rot = 0) {
      g.save()
      g.translate(x, y + 6 * Math.sin(time * 4))
      g.rotate(rot)
      g.lineCap = 'round'
      for (const [color, l] of [
        [dark, 21],
        ['#ffbf72', 11],
      ]) {
        line(0, 16, 0, -23, color, l)
        line(-20, -3, 0, -23, color, l)
        line(0, -23, 20, -3, color, l)
      }
      g.restore()
    }
    if (id === 0) {
      const dist = drive * 550
      const x = (preview ? -26 : -127) + dist * 0.32
      const y = 143
      const rx = preview ? 420 : 248 - dist * 0.78
      g.translate(0, y)
      shade(rx, 3, 111, 14)
      shape('#552f2c', [rx - 78, 1], [rx - 48, -65], [rx - 14, -108], [rx + 41, -93], [rx + 86, 1])
      shape('#df7944', [rx - 78, 1], [rx - 48, -65], [rx - 14, -108], [rx - 9, -39])
      shape('#9d4830', [rx - 14, -108], [rx + 41, -93], [rx + 65, -48], [rx - 9, -39])
      line(rx - 56, -61, rx - 15, -110, '#ffbf6c', 4)
      for (let i = 0; i < 13; i++) rect(rx - 69 + i * 12, -7, 7, 9, '#ffaf50', 1)
      g.translate(x, 0)
      shade(0, 5, 254, 22)
      for (const wx of [-162, 0, 162]) {
        const y = -86 - 65 * level
        line(wx, -55, wx - 38, y - 12, dark, 29)
        line(wx, -55, wx + 22, y - 12, white, 15)
        line(wx, -55, wx + 22, y - 12, hot, 8)
        for (let j = 0; j < 6; j++)
          line(
            wx - 10 + j * 4,
            -65 - (j + 1) * level * 11,
            wx + 17 + j * 4,
            -62 - (j + 1) * level * 11,
            dark,
            4,
          )
      }
      g.save()
      g.translate(0, -85 - 65 * level)
      rect(-221, -54, 451, 59, dark, 13)
      rect(-201, -12, 406, 11, metal, 3)
      for (let i = 0; i < 9; i++) rect(-158 + i * 37, -11, 27, 5, '#273448', 1)
      rect(-219, -130, 158, 85, dark, 16)
      rect(-214, -126, 148, 68, white, 11)
      for (let i = 0; i < 6; i++) rect(-199 + i * 20, -109, 12, 46, i === 5 ? hot : metal, 3)
      rect(-58, -131, 80, 90, '#303f4c', 7)
      rect(-54, -128, 75, 61, white, 8)
      rect(-38, -151, 36, 27, metal, 7)
      rect(-64, -172, 100, 23, dark, 7)
      rect(-58, -168, 87, 14, '#e2c4a0', 3)
      for (let i = 0; i < 5; i++) glow(-50 + i * 19, -161, i === 4 ? shine : dark, 6)
      line(-180, -130, -193, -202, dark, 6)
      glow(-193, -202, '#ff642b', 8)
      shape(dark, [14, -44], [18, -148], [42, -163], [133, -163], [218, -92], [225, -39])
      shape(white, [20, -46], [25, -146], [43, -157], [129, -157], [211, -87], [215, -45])
      shape('#183951', [43, -139], [122, -139], [196, -78], [40, -79])
      shape('#69b1c8', [50, -135], [107, -135], [58, -82], [48, -82])
      shape('#36708c', [133, -121], [180, -84], [94, -83])
      line(97, -143, 118, -76, dark, 7)
      rect(-229, -58, 461, 26, hot, 7)
      rect(-202, -58, 79, 24, white, 2)
      g.font = 'bold 22px Arial'
      g.fillStyle = dark
      g.fillText('07', -174, -38)
      for (let i = 0; i < 4; i++) line(30 + i * 15, -53, 20 + i * 15, -37, dark, 8)
      rect(195, -75, 38, 28, dark, 7)
      glow(218, -62, '#ffe3a9', 10)
      rect(196, -32, 51, 23, dark, 7)
      rect(203, -29, 37, 5, metal, 2)
      g.restore()
      for (const wx of [-162, 0, 162]) {
        g.save()
        g.translate(wx, -55)
        g.rotate(dist / 55)
        circ(0, 0, 55, '#101624')
        for (let i = 0; i < 21; i++) {
          g.rotate((Math.PI * 2) / 21)
          rect(-6, -57, 13, 9, '#2f3542', 2)
        }
        circ(0, 0, 42, metal)
        circ(0, 0, 37, dark)
        circ(0, 0, 29, hot)
        circ(0, 0, 19, white)
        circ(0, 0, 12, metal)
        for (let i = 0; i < 6; i++) {
          g.rotate(Math.PI / 3)
          circ(0, 23, 3, dark)
        }
        g.restore()
      }
      if (!preview && level < 0.99 && !drive) arrow(-55, -295)
    } else {
      const solarX = 98,
        solarY = -179,
        theta = -0.46 + 1.72 * level
      const power = Math.max(0, 1 - Math.abs(level - 0.76) * 1.5)
      glow(solarX, solarY, '#fff0aa', 44)
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6 + time * 0.075,
          u = Math.cos(a),
          v = Math.sin(a)
        line(solarX + u * 53, solarY + v * 53, solarX + u * 65, solarY + v * 65, '#ffeaae', 5)
      }
      shade(-80, 150, 224, 18)
      rect(-174, 71, 130, 80, dark, 12)
      rect(-162, 78, 107, 62, white, 4)
      rect(-146, 86, 77, 43, dark, 2)
      for (let j = 0; j < 5; j++) rect(-142 + j * 14, 91, 10, 32, j < power * 5 ? '#82ffd3' : metal)
      g.save()
      g.translate(-105, 0)
      g.rotate(theta)
      g.scale(0.76, 0.86)
      line(-219, -21, 225, -21, dark, 46)
      rect(-237, -51, 474, 60, white, 7)
      for (let i = 0; i < 12; i++) {
        rect(-231 + 38.6 * i, -44, 36, 40, i % 4 === 0 ? '#365eac' : '#1c3975', 3)
        for (let j = 1; j < 4; j++) rect(-231 + 38.6 * i, -44 + 10 * j, 36, 1, '#69c4ff')
      }
      rect(-216, 2, 448, 8, hot, 3)
      if (!preview) for (let j = 0; j < 4; j++) line(0, -67 - j * 32, 0, -89 - j * 32, '#ffe4a5', 6)
      g.restore()
      rect(-123, 0, 38, 80, dark, 8)
      rect(-119, 9, 11, 63, metal, 2)
      circ(-104, 1, 33, dark)
      circ(-104, 1, 21, hot)
      circ(-104, 1, 10, white)
      rect(135, 32, 128, 114, dark, 16)
      rect(143, 37, 112, 97, white, 13)
      rect(156, 52, 87, 53, '#29394d', 5)
      g.font = 'bold 28px Arial'
      g.fillStyle = power > 0.9 ? '#aaffcc' : white
      g.fillText(Math.round(power * 100) + '%', 165, 88)
      for (let i = 0; i < 4; i++) rect(160 + i * 20, 113, 12, 9, power > 0.9 ? '#298c73' : metal)
      if (power > 0.9) glow(200, 23, '#70ffc9', 11)
    }
    g.restore()
  }
  function cover(c, n) {
    const update = () => draw(c, n, n ? 0.76 : 0.4, 0, 0, true)
    update()
    if (!sky.complete) sky.addEventListener('load', update, { once: true })
  }
  function start(w, n) {
    let val = 0,
      travel = 0,
      busy = false,
      drag,
      frame,
      stamp = 0,
      win = false
    if (!w.x.complete[n]) val = n ? w.x.sun : w.x.lift * 50
    w.frame(
      '<canvas id="marsGame" aria-label="Стенд на поверхности Марса"></canvas>',
      n
        ? `<input id="angle" type="range" min="0" max="100" aria-label="Поворот панели" value="${val}">`
        : w.act('raise', '↑ Поднять'),
    )
    const c = $('#marsGame'),
      redraw = (t = 0) => draw(c, n, val / 100, travel, reduce ? 0 : t)
    const ro = new ResizeObserver(() => {
      const k = Math.min(devicePixelRatio, 2)
      c.width = c.clientWidth * k
      c.height = c.clientHeight * k
      redraw()
    })
    ro.observe(c)
    function set(v) {
      if (busy || win) return
      val = clamp(Math.round(v), 0, 100)
      if (n && Math.abs(val - 76) <= 5) val = 76
      if (n) $('#angle').value = val
      else $('[data-w=raise]').textContent = val >= 90 ? '↓ Опустить' : '↑ Поднять'
      const ok = n ? val === 76 : val >= 90
      w.note(
        n
          ? ok
            ? 'Полный заряд. Включи питание.'
            : 'Передвигай ползунок до 100%.'
          : ok
            ? 'Путь свободен!'
            : 'Коснись кузова или потяни вверх.',
        ok,
      )
      if (!w.x.complete[n]) {
        if (n) w.x.sun = val
        else w.x.lift = Math.floor(val / 50)
      }
      redraw()
    }
    if (n)
      w.on($('#angle'), 'input', (e) => {
        set(+e.target.value)
        w.save()
      })
    else
      w.binds.raise = () => {
        set(val >= 90 ? 0 : 100)
        w.fx('hydraulic')
        w.save()
      }
    w.on(c, 'pointerdown', (e) => {
      if (!busy && !win) {
        drag = { x: e.clientX, y: e.clientY, v: val }
        c.setPointerCapture(e.pointerId)
      }
    })
    w.on(c, 'pointermove', (e) => {
      if (!drag) return
      const f = n
        ? (e.clientX - drag.x) / (c.clientWidth * 0.39)
        : (drag.y - e.clientY) / Math.min(120, c.clientHeight * 0.23)
      set(drag.v + f * 100)
    })
    function release(e) {
      if (!drag) return
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) {
        if (n) {
          const b = c.getBoundingClientRect()
          set(e.clientX - b.left > b.width * 0.54 ? 76 : 0)
        } else w.binds.raise()
      } else if (!n) set(val >= 35 ? 100 : 0)
      drag = null
      w.save()
    }
    w.on(c, 'pointerup', release)
    w.on(c, 'pointercancel', () => (drag = null))
    w.keys((e) => {
      if (e.target.id === 'angle') return
      if (['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown'].includes(e.key)) {
        e.preventDefault()
        set(val + (['ArrowUp', 'ArrowRight'].includes(e.key) ? 1 : -1) * (n ? 5 : 100))
      }
    })
    function animate(ms) {
      if (busy) {
        const p = reduce ? 1 : clamp((ms - stamp) / 1750, 0, 1)
        travel = win ? p : Math.sin(Math.PI * p) * 0.155
        if (p === 1) {
          busy = false
          if (win) {
            w.x.lift = 2
            w.success('Кузов выше камня. Ровер проехал!')
          } else {
            w.fx('hit')
            w.note('Камень мешает. Подними кузов выше.')
          }
        }
      }
      redraw(ms / 1000)
      if (busy || (!win && !reduce)) frame = requestAnimationFrame(animate)
    }
    w.run(n ? 'Включить' : 'Поехали', () => {
      if (busy || win) return
      if (n) {
        if (val !== 76) {
          w.note('Поймай 100%. ' + (val < 76 ? 'Ещё немного вправо.' : 'Чуть левее.'))
          return
        }
        win = true
        w.x.sun = val
        w.success('Питание подключено. На базе светло!')
      } else {
        win = val >= 90
        busy = true
        stamp = performance.now()
        w.fx('start')
        if (reduce) frame = requestAnimationFrame(animate)
      }
    })
    w.hint(
      n
        ? 'Веди ползунок вправо или коснись солнца. Когда прибор покажет 100%, включи питание.'
        : 'Коснись машины или нажми «Поднять». Колёса останутся на земле, а кузов окажется выше камня. Затем нажми «Поехали».',
    )
    set(val)
    if (!sky.complete) w.on(sky, 'load', () => redraw())
    frame = requestAnimationFrame(animate)
    w.end(() => {
      ro.disconnect()
      cancelAnimationFrame(frame)
    })
  }
  return { start, cover }
})()
