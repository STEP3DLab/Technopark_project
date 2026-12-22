const Pixel = (() => {
  function valid(a) {
    return (
      a &&
      [16, 32].includes(a.grid) &&
      a.bg === 0 &&
      Number.isInteger(a.ink) &&
      a.ink > 0 &&
      a.ink < inks.length &&
      Array.isArray(a.tones) &&
      a.tones.length === a.grid ** 2 &&
      a.tones.every((v) => Number.isInteger(v) && v >= 0 && v < inks.length) &&
      typeof a.smooth === 'boolean' &&
      Array.isArray(a.pixels) &&
      a.pixels.length <= a.grid ** 2 &&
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
      N = a.grid,
      out = inks.map(() => '')
    for (let i = 0; i < N * N; i++) {
      const v = t[i]
      if (!v) continue
      let x = (i % N) * 10,
        y = Math.floor(i / N) * 10
      let l = x === 0 || !t[i - 1],
        r = x === 10 * (N - 1) || !t[i + 1],
        u = !t[i - N],
        b = !t[i + N]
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
    g.scale(size / (10 * a.grid), size / (10 * a.grid))
    paths(a).forEach((p, i) => {
      if (p) {
        g.fillStyle = inks[i]
        g.fill(new Path2D(p))
      }
    })
    g.restore()
  }
  const svg = (a) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${a.grid * 10} ${a.grid * 10}" width="640" height="640"><rect width="100%" height="100%" fill="${inks[0]}"/>${paths(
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
  function upgrade(a) {
    if (a.grid === 32) return { ...a, tones: [...a.tones] }
    const tones = Array.from(
      { length: 1024 },
      (_, i) => a.tones[Math.floor(i / 64) * 16 + Math.floor((i % 32) / 2)],
    )
    return { ...a, grid: 32, tones, pixels: indices(tones) }
  }
  function badge(n) {
    if (!n) return upgrade(logo())
    const a = upgrade(logo())
    a.tones = a.tones.map((_, j) => {
      const x = (j % 32) - 15.5,
        y = Math.floor(j / 32) - 15.5,
        d = Math.hypot(x, y)
      if (n === 1) {
        if (d > 14) return 0
        if (Math.abs(y + x * 0.43 - 1) < 1.6 && d > 8) return 1
        if (d < 9.6) return y < -0.42 * x - 3 ? 7 : y < -0.42 * x + 2 ? 2 : 6
        return (x === -8.5 && y === -8.5) || (x === 9.5 && y === 6.5) ? 1 : 0
      }
      const p = Math.abs(x)
      if (y < -12 || y > 11 || p > 11) return 0
      if (p < 4.2 && y > -11 + p * 1.75 && y < 6) return Math.hypot(x, y + 2) < 2 ? 3 : 1
      if (p < 8 && y < 8 && y > 0 + p * 0.51) return 6
      if (p < 2.8 && y > 6 && y < 12 - p) return y < 9 ? 7 : 2
      return 0
    })
    return a
  }
  function start(w) {
    const { tool, act, binds } = w
    const a = { grid: 32, bg: 0, ink: 2, smooth: false, tones: Array(1024).fill(0), pixels: [] }
    if (valid(S.art)) Object.assign(a, { ink: S.art.ink, smooth: S.art.smooth, tones: upgrade(S.art).tones })
    w.frame(
      `<div class="designer"><div class="pBoard"><canvas width="768" height="768" id="logoGrid" tabindex="0" aria-label="Поле 32 на 32. Стрелки перемещают курсор, пробел рисует."></canvas></div><div class="artSide"><div class="artLive"><canvas width="224" height="224" id="liveLogo"></canvas><b>ЭМБЛЕМА · 07</b></div><div class="toolName12">Инструмент</div><div class="brushes">${tool('pen', 'pencil', 'Карандаш') + tool('fill', 'paint', 'Заливка') + tool('eraser', 'erase', 'Ластик') + tool('soft', 'smooth', 'Сгладить углы')}</div><div class="toolName12" id="inkName">Цвет</div><div id="palette">${inks
        .slice(1)
        .map((c, i) =>
          act('ink' + (i + 1), '', '', `style="--ink:${c}" aria-label="${cNames[c]}" title="${cNames[c]}"`),
        )
        .join('')}</div></div></div>`,
      tool('undo', 'undo', 'Отменить') +
        tool('redo', 'redo', 'Повторить') +
        act('example', ic('palette')+'<span>Шаблоны</span>', 'template12', 'aria-label="Шаблоны" title="Молния, планета, ракета"') +
        tool('mirror', 'mirror12', 'Симметрия слева и справа') +
        tool('wipe', 'trash', 'Очистить'),
    )
    let mode = 'pen',
      mirror = false,
      radius = 0,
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
      for (let x = 24; x < 768; x += 24) {
        g.fillStyle = x === 384 && mirror ? '#75f7ff' : x % 192 === 0 ? '#bbcaff55' : '#889ddc35'
        g.fillRect(x, 0, 1.4, 768)
        g.fillRect(0, x, 768, 1.6)
      }
      if (cursor >= 0) {
        g.strokeStyle = 'white'
        g.lineWidth = 3
        g.strokeRect((cursor % 32) * 24 + 1, (cursor >> 5) * 24 + 1, 22, 22)
      }
      paint($('#liveLogo').getContext('2d'), a, 224)
      for (const b of $$('.brushes button'))
        b.setAttribute('aria-pressed', b.dataset.w === 'soft' ? a.smooth : b.dataset.w === mode)
      $$('#palette button').forEach((b, i) => b.setAttribute('aria-pressed', i + 1 === a.ink))
      for(const type of ['pen','eraser']){
        const button=$('[data-w='+type+']')
        button.dataset.size=radius?'3':'1'
        const label=type==='pen'?'Кисть':'Ластик'
        button.title=label+' · '+(radius?'3 × 3':'1 × 1')+' · нажми ещё раз для смены размера'
        button.setAttribute('aria-label',button.title)
      }
      $('#inkName').textContent = 'Цвет · ' + (cNames[inks[a.ink]] || inks[a.ink])
      $('[data-w=undo]').disabled = !history.length
      $('[data-w=redo]').disabled = !redo.length
    }
    function commit(done = false) {
      draw()
      if (done && !a.pixels.length) return w.note('Закрась хотя бы одну клетку или выбери шаблон.')
      if (!w.x.complete[4] || done) {
        Object.assign(S.art, a, { tones: [...a.tones], pixels: [...a.pixels] })
        w.save()
      }
      if (done) w.success('Знак установлен на базе и в комнате!')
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
    binds.mirror = (el) => {
      mirror = !mirror
      el.setAttribute('aria-pressed', mirror)
      draw()
      w.note(mirror ? 'Симметрия включена' : 'Свободное рисование')
    }
    binds.soft = () => {
      remember()
      a.smooth = !a.smooth
      commit()
      w.note(a.smooth ? 'Углы сглажены' : 'Чёткие углы')
    }
    const names = ['Молния','Планета','Ракета']
    binds.example = () => {
      w.choose('Шаблоны эмблемы','Выбери основу и меняй любые клетки.',
        names.map(t=>[t,'<canvas width="256" height="256" aria-hidden="true"></canvas>']), i=>{
          remember()
          Object.assign(a,badge(i))
          mode='pen'
          commit()
          w.note(names[i]+' · измени цвет или добавь детали')
        })
      $$('.samples16 canvas').forEach((c,i)=>paint(c.getContext('2d'),badge(i),256))
    }
    binds.wipe = () => {
      remember()
      a.tones.fill(0)
      commit()
    }
    ;['pen', 'fill', 'eraser'].forEach(
      (s, i) =>
        (binds[s] = () => {
          if (mode===s && s!=='fill') radius=1-radius
          mode = s
          draw()
          w.note(s==='fill' ? 'Коснись области, чтобы залить её цветом.' :
            (i===0?'Кисть':'Ластик') + (radius?' · 3 × 3':' · 1 × 1')+' · нажми ещё раз для смены размера')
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
      const r=mode==='fill'?0:radius
      for(let y=-r;y<=r;y++) for(let x=-r;x<=r;x++){
        const col=(j%32)+x,row=(j>>5)+y
        if (col<0||col>31||row<0||row>31) continue
        const k=col+row*32
        mark(k)
        if(mirror) mark(k^31)
      }
    }
    function mark(j) {
      if (mode === 'fill') {
        const before = a.tones[j],
          q = [j]
        if (before === a.ink) return
        while (q.length) {
          let k = q.pop()
          if (a.tones[k] !== before) continue
          a.tones[k] = a.ink
          q.push(k - 32, k + 32)
          if (k % 32) q.push(k - 1)
          if (k % 32 < 31) q.push(k + 1)
        }
      } else a.tones[j] = mode === 'eraser' ? 0 : a.ink
    }
    function cell(e) {
      const b = c.getBoundingClientRect()
      return (
        clamp(Math.floor(((e.clientX - b.left) * 32) / b.width), 0, 31) +
        32 * clamp(Math.floor(((e.clientY - b.top) * 32) / b.height), 0, 31)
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
      const x = last % 32,
        y = last >> 5,
        dx = (j % 32) - x,
        dy = (j >> 5) - y,
        n = Math.max(Math.abs(dx), Math.abs(dy))
      for (let k = 1; k <= n; k++) dot(Math.round(x + (dx * k) / n) + 32 * Math.round(y + (dy * k) / n))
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
      const v = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -32, ArrowDown: 32 }[e.key]
      if (v) cursor = clamp(cursor + v, 0, 1023)
      else if (e.key === ' ') {
        remember()
        dot(cursor)
        commit()
      } else return
      e.preventDefault()
      draw()
    })
    w.run('Готово', () => commit(true))
    w.hint(
      'Нажми на кисть или ластик повторно для смены размера. «Заливка» меняет цвет целой области. «Гладко» скругляет углы. «Зеркало» повторяет штрихи на второй половине. Отмена — Ctrl + Z.',
    )
    draw()
    w.note('Нажми на кисть ещё раз, чтобы сменить размер.')
  }
  return { paint, svg, start, valid, badge, cover }
})()
