// Local single-digit handwriting. Compare the actual ink to geometric templates,
// independent of stroke order and drawing direction. The pupil confirms the guess.
const Notebook = (() => {
  const topics = [
    'Сложение',
    'Уравнения',
    'Геометрия',
    'Проценты',
    'Шаг',
    'Умножение',
    'Чередование',
    'Сумма соседей',
  ]
  // Fixed families keep the method, the number of steps and a single digit answer.
  const bank = [
    [
      [1, 2],
      [3, 1],
      [2, 5],
      [4, 2],
      [3, 5],
      [2, 3],
    ].map(([a, b]) => [a + ' + ' + b, a + b, 'Нарисуй две группы точек и сосчитай все точки.']),
    [
      [8, 3],
      [9, 2],
      [7, 4],
      [9, 5],
      [8, 2],
      [6, 4],
    ].map(([a, b]) => [
      'x + ' + b + ' = ' + a,
      a - b,
      'Вычти ' + b + ' из ' + a + '. Проверь ответ подстановкой.',
    ]),
    [28, 20, 36, 24, 16, 32].map((p) => [
      'P = ' + p,
      p / 4,
      'У квадрата четыре равные стороны. Раздели периметр на четыре.',
    ]),
    [24, 16, 28, 12, 36, 20].map((p) => ['25% от ' + p, p / 4, '25% — это четверть. Раздели число на четыре.']),
    [
      [0, 2],
      [1, 2],
      [3, 1],
      [2, 2],
      [5, 1],
      [3, 2],
    ].map(([a, b]) => [
      [a, a + b, a + 2 * b].join(', '),
      a + 3 * b,
      'Равные шаги',
      'Каждый раз прибавляй ' + b + '.',
    ]),
    [
      [1, 2, 4, 8],
      [2, 4, 8, 6],
      [3, 6, 2, 4],
      [4, 8, 6, 2],
      [6, 2, 4, 8],
      [7, 4, 8, 6],
    ].map((ns) => [
      ns.slice(0, 3).join(', '),
      ns[3],
      'Удвой, оставь единицы',
      'Умножай на два. У двузначного числа оставь только последнюю цифру.',
    ]),
    [
      [1, 3, 1],
      [2, 4, 2],
      [1, 4, 1],
      [3, 3, 2],
      [2, 4, 1],
      [3, 4, 2],
    ].map(([a, b, c]) => [
      [a, a + b, a + b - c, a + 2 * b - c].join(', '),
      a + 2 * (b - c),
      'Два шага',
      'Чередуй +' + b + ' и −' + c + '.',
    ]),
    [
      [1, 1],
      [1, 2],
      [2, 1],
      [1, 3],
      [3, 1],
      [2, 3],
    ].map(([a, b], i) =>
      i === 0
        ? ['1, 1, 2, 3, 5', 8, 'Сумма пары', 'Сложи два последних числа.']
        : [[a, b, a + b].join(', '), a + 2 * b, 'Сумма пары', 'Сложи два последних числа.'],
    ),
  ]
  function clean(x) {
    return bank.map((group, i) => {
      const src = x?.[i]
      const take = (key, max = 99999, def = 0) =>
        Number.isInteger(src?.[key]) && src[key] >= 0 && src[key] <= max ? src[key] : def
      return {
        variant: take('variant', group.length - 1),
        swaps: take('swaps'),
        hints: take('hints'),
        checks: take('checks'),
        solved: take('solved', group.length - 1, -1),
        seen: src?.seen === true,
      }
    })
  }
  function report(x) {
    let rows = clean(x.book)
    const sum = (k) => rows.reduce((a, b) => a + b[k], 0)
    return (
      '<details class="wRecord"><summary>Тетрадь · замен ' +
      sum('swaps') +
      ' · подсказок ' +
      sum('hints') +
      '</summary>' +
      rows
        .map((r, i) => {
          if (!r.seen) return ''
          const t = bank[i][r.solved < 0 ? r.variant : r.solved]
          return (
            '<p><b>' +
            topics[i] +
            ' · ' +
            t[0] +
            '</b> · ' +
            (r.solved >= 0 ? 'решено, ответ ' + t[1] : 'в работе') +
            '<br>Проверок ' +
            r.checks +
            ' · замен ' +
            r.swaps +
            ' · подсказок ' +
            r.hints +
            '</p>'
          )
        })
        .join('') +
      '<p>Замены не считаются ошибками. Здесь учтены все попытки и показан последний решённый вариант каждой темы.</p></details>'
    )
  }
  const data = [
    ['40 11 04 07 29 69 98 94 81 60 40', '60 11 04 07 29 69 98 95 81 60', '50 21 04 18 59 88 94 71 50'],
    ['18 50 59', '04 50 59 99', '40 49', '05 50 69'],
    ['02 20 60 91 93 09 99', '03 11 40 81 93 85 09 38 78 99', '02 20 70 92 83 19 99'],
    ['02 30 70 91 83 54 35 85 97 89 39 08', '00 90 35 75 97 79 29 08', '01 50 91 93 64 34 65 96 98 59 18'],
    ['60 06 96 76 70 79', '60 06 96|73 79', '00 06 96|80 89', '70 06 96|70 79'],
    ['90 10 04 44 85 97 79 39 08', '90 10 15 53 84 97 79 39 08'],
    ['80 30 05 08 39 79 97 85 54 25 06', '80 41 14 07 19 69 97 94 64 25 06'],
    ['00 90 39', '00 90 29|25 75', '01 91 58 49', '00 90 49|35 85'],
    ['44 12 20 70 92 05 07 29 69 97 95 44', '44 12 21 60 91 83 44 16 08 39 79 97 86 44'],
    ['94 65 24 02 20 60 91 95 79 29', '92 61 21 03 14 55 94 91 67 39'],
  ]
  function sample(lines) {
    const pts = lines.flat(),
      xs = pts.map((p) => p[0]),
      ys = pts.map((p) => p[1])
    const x = Math.min(...xs),
      y = Math.min(...ys),
      w = Math.max(...xs) - x,
      h = Math.max(...ys) - y
    if (h < 0.001) return null
    const scale = Math.max(w, h * 0.55)
    const px = [],
      seen = new Set()
    function add(u, v) {
      const p = Math.round(20 * ((u - x - w / 2) / scale)),
        q = Math.round((24 * (v - y)) / h),
        key = p + q * 50
      if (!seen.has(key)) {
        px.push([p, q])
        seen.add(key)
      }
    }
    for (const line of lines)
      line.forEach(([a, b], i) => {
        let [c, d] = line[i - 1] || [a, b],
          m = Math.ceil(34 * Math.hypot((a - c) / scale, (b - d) / h)) || 1
        for (let k = 0; k <= m; k++) add(c + ((a - c) * k) / m, d + ((b - d) * k) / m)
      })
    return px
  }
  const models = data.map((set) =>
    set.map((t) => sample(t.split('|').map((s) => s.split(' ').map((z) => [+z[0], +z[1]])))),
  )
  function distance(a, b) {
    let sum = 0
    for (const [x, y] of a) {
      let d = 1000
      for (const [u, v] of b) d = Math.min(d, (x - u) ** 2 + (y - v) ** 2)
      sum += d
    }
    return sum / a.length
  }
  function recognize(lines) {
    let p = sample(lines)
    if (!p || p.length < 8) return ''
    const rank = models.map((g) => Math.min(...g.map((q) => distance(p, q) + distance(q, p))))
    const best = Math.min(...rank)
    return best > 33 ? '' : String(rank.indexOf(best))
  }
  // Allow equivalent arithmetic expressions. No dynamic JS execution.
  function value(s) {
    let p = 0
    s = s
      .replace(/\s/g, '')
      .replace(/[×хХxX·]/g, '*')
      .replace(/[÷:]/g, '/')
      .replace(/−/g, '-')
      .replace(/,/g, '.')
    if (!s || s.length > 40) return NaN
    function atom() {
      if (s[p] === '-') {
        p++
        return -atom()
      }
      if (s[p] === '(') {
        p++
        const n = sum()
        if (s[p++] !== ')') return NaN
        return n
      }
      let m = /^\d+(?:\.\d+)?/.exec(s.slice(p))
      if (!m) return NaN
      p += m[0].length
      return +m[0]
    }
    function product() {
      let n = atom()
      while (s[p] === '*' || s[p] === '/') {
        const op = s[p++],
          v = atom()
        n = op === '*' ? n * v : n / v
      }
      return n
    }
    function sum() {
      let n = product()
      while (s[p] === '+' || s[p] === '-') {
        const op = s[p++],
          v = product()
        n += op === '+' ? v : -v
      }
      return n
    }
    if (s.includes('=')) {
      let ns = s.split('=').map(value)
      return ns.every((t) => Number.isFinite(t) && Math.abs(t - ns[0]) < 1e-8) ? ns[0] : NaN
    }
    const n = sum()
    return p === s.length && Number.isFinite(n) ? n : NaN
  }
  function cover(c, n) {
    const g = c.getContext('2d'),
      logic = n === 3
    g.fillStyle = logic ? '#113852' : '#f6eee1'
    g.fillRect(0, 0, 480, 236)
    g.strokeStyle = logic ? '#77eeff25' : '#288ac134'
    for (let j = 0; j < 480; j += 24) {
      g.strokeRect(j, 0, 24, 236)
      g.strokeRect(0, j, 480, 24)
    }
    if (!logic) {
      g.fillStyle = '#ee795d'
      g.fillRect(51, 0, 2, 236)
      g.translate(10, 23)
      g.rotate(-0.088)
      g.font = 'italic bold 76px Georgia'
      g.fillStyle = '#2057ad'
      g.fillText('1 + 2 =', 79, 142)
      g.strokeStyle = '#f16138'
      g.lineWidth = 4
      g.strokeRect(331, 67, 76, 98)
      g.fillStyle = '#ef6631'
      g.fillText('?', 350, 142)
    } else {
      g.lineWidth = 4
      g.strokeStyle = '#75e9ef'
      g.beginPath()
      g.moveTo(0, 170)
      for (let j = 0; j < 4; j++) {
        let x = 20 + j * 114,
          y = 170 - 33 * j
        g.lineTo(x, y)
        g.lineTo(x + 114, y)
      }
      g.stroke()
      ;[1, 2, 4, '?'].forEach((m, j) => {
        let x = 68 + j * 114,
          y = 162 - j * 33
        g.fillStyle = j === 3 ? '#ff9952' : '#89faf4'
        g.font = 'bold 57px monospace'
        g.fillText(m, x - 17, y - 8)
        g.beginPath()
        g.arc(x, y + 9, 7, 0, 7)
        g.fill()
      })
    }
  }
  function start(w, n) {
    const logic = n === 3,
      book = (w.x.book = clean(w.x.book)),
      k = n - 2
    const tasks = bank.slice(k * 4, k * 4 + 4).map((g, j) => g[book[k * 4 + j].variant])
    const rec = () => book[4 * k + i]
    let i = w.x.math[k] % 4,
      solved = false
    w.frame(`<div class="paperWrap"><div class="paper"><canvas id="draft" aria-label="Черновик для решения"></canvas><div class="pHead"><strong>${logic ? 'Сигнал' : 'Пример'} <span id="pNum"></span> / 4</strong><div id="pProgress"></div></div>
    <div class="equation"><span id="problem"></span><canvas id="digit" width="200" height="240" aria-label="Здесь можно написать цифру от руки"></canvas></div>
    <div class="pHelp"><span id="scratch">Черновик</span>${w.tool('rub', 'undo', 'Отменить штрих') + w.tool('clear', 'trash', 'Очистить лист')}</div>
    <div class="pBottom"><span id="pRule"></span><small>ПОЛЮС 07</small></div></div>
    <div class="calc"><div class="formulaBar"><span>Калькулятор</span><b id="formulaCount"></b></div><div class="pRead"><label for="answer">Ответ</label><input id="answer" type="text" inputmode="none" autocomplete="off" maxlength="40" placeholder="?" aria-label="Число или выражение">${w.tool('del', 'erase', 'Стереть символ')}</div>
    <div id="mathPad">${[1, 2, 3, '+', 4, 5, 6, '−', 7, 8, 9, '×', '(', 0, ')', '÷'].map((s) => w.act('type' + s, s, typeof s === 'string' ? 'operator' : '')).join('')}</div></div></div>`)
    $('#wTools').innerHTML = w.act(
      'swap',
      ic('restart') + 'Другой пример',
      '',
      'title="Та же тема и тот же уровень"',
    )
    w.binds.swap = () => {
      if (solved || pointer != null) return
      let r = rec(),
        group = bank[k * 4 + i]
      r.variant = (r.variant + 1) % group.length
      r.swaps = Math.min(r.swaps + 1, 99999)
      tasks[i] = group[r.variant]
      refresh()
      w.note('Тот же уровень · без штрафа')
      w.fx('step')
    }
    const d = $('#digit'),
      draft = $('#draft'),
      a = $('#answer')
    let lines = [],
      notes = [],
      undo = [],
      pointer = null,
      auto = false
    function refresh() {
      const t = tasks[i]
      $('.pHead strong').textContent = topics[k * 4 + i] + ' · ' + (i + 1) + ' из 4'
      $('#formulaCount').textContent = (i+1) + ' / 4'
      rec().seen = true
      $('[data-w=swap]').disabled = false
      w.save()
      $('#pProgress').innerHTML = tasks.map((_, j) => `<i class="${j <= i ? 'lit' : ''}"></i>`).join('')
      $('#problem').textContent = t[0] + (logic ? ',' : i === 1 || i === 2 ? '' : ' =')
      $('#pRule').textContent = logic
        ? t[2]
        : ['Найди сумму', 'Найди x', 'Найди сторону квадрата', 'Найди часть числа'][i]
      $('#scratch').textContent = 'Черновик · пиши здесь'
      a.value = ''
      auto = false
      lines = []
      notes = []
      undo = []
      solved = false
      pointer = null
      $('.paperWrap').classList.remove('solved')
      draw()
      w.note('')
      w.hint(t.at(-1))
      const help = w.binds.help
      w.binds.help = () => {
        rec().hints = Math.min(99999, rec().hints + 1)
        help()
      }
      w.run('Проверить', check)
    }
    function ink(el, strokes) {
      const g = el.getContext('2d'),
        W = el.width,
        H = el.height
      g.clearRect(0, 0, W, H)
      g.strokeStyle = '#2453ae'
      g.lineJoin = g.lineCap = 'round'
      g.lineWidth = el === d ? 10 : 4
      strokes.forEach((line) => {
        g.beginPath()
        line.forEach(([x, y], i) => {
          if (!i) g.moveTo(W * x, H * y)
          g.lineTo(W * x + 0.1, H * y)
        })
        g.stroke()
      })
      if (el === d && !strokes.length) {
        g.fillStyle = a.value ? '#184fb0' : '#2762a957'
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.font = 'italic bold 146px Georgia'
        g.fillText(a.value || '?', W / 2, H / 2, 175)
      }
    }
    function draw() {
      ink(d, lines)
      ink(draft, notes)
      $('#scratch').style.opacity = notes.length ? 0 : 1
    }
    function resetDigit() {
      lines = []
      auto = false
      undo = undo.filter((t) => t !== d)
    }
    function manual() {
      if (solved) return
      resetDigit()
      draw()
      w.note('')
    }
    function recognizeNow() {
      a.value = lines.length ? recognize(lines) : ''
      auto = !!a.value
      w.note(
        auto
          ? 'Прочитано ' + a.value + '. Можно исправить кнопками.'
          : lines.length
            ? 'Попробуй ещё раз или нажми цифру.'
            : '',
      )
    }
    const size = () => {
      draft.width = Math.round(draft.clientWidth * 2)
      draft.height = Math.round(draft.clientHeight * 2)
      draw()
    }
    const ro = new ResizeObserver(size)
    ro.observe(draft)
    w.end(() => ro.disconnect())
    for (const el of [d, draft]) {
      const pt = (e) => {
        const b = el.getBoundingClientRect()
        return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]
      }
      const strokes = () => (el === d ? lines : notes)
      w.on(el, 'pointerdown', (e) => {
        if (solved || pointer != null || e.button !== 0) return
        e.preventDefault()
        pointer = e.pointerId
        el.setPointerCapture(pointer)
        if (el === d && !auto) a.value = ''
        if (el === d && lines.length >= 8) resetDigit()
        if (notes.length >= 100) {
          notes.shift()
          undo.splice(undo.indexOf(draft), 1)
        }
        strokes().push([pt(e)])
        undo.push(el)
        draw()
      })
      w.on(el, 'pointermove', (e) => {
        if (pointer === e.pointerId && el.hasPointerCapture(pointer)) {
          const l = strokes().at(-1)
          if (l && l.length < 1000) {
            l.push(pt(e))
            ink(el, strokes())
          }
        }
      })
      const up = (e) => {
        if (pointer !== e.pointerId) return
        pointer = null
        if (el === d) recognizeNow()
        draw()
      }
      w.on(el, 'pointerup', up)
      w.on(el, 'pointercancel', up)
    }
    w.binds.rub = () => {
      if (solved || pointer != null) return
      let last = undo.pop()
      if (last === d) {
        lines.pop()
        recognizeNow()
      } else if (last) notes.pop()
      draw()
    }
    w.binds.clear = () => {
      if (!solved) refresh()
    }
    w.binds.del = () => {
      if (!solved) {
        const end=a.selectionEnd??a.value.length
        const start=Math.max(0,(a.selectionStart??end) - (a.selectionStart===end ? 1 : 0))
        a.value=a.value.slice(0,start)+a.value.slice(end)
        a.setSelectionRange(start,start)
        manual()
      }
    }
    function type(s) {
      if (solved) return
      if (auto && /\d/.test(s)) a.value = ''
      const from=a.selectionStart??a.value.length, to=a.selectionEnd??from
      a.value=(a.value.slice(0,from)+s+a.value.slice(to)).slice(0,40)
      a.setSelectionRange(from+1,from+1)
      manual()
      w.fx('step')
    }
    for (let b of $$('#mathPad button')) w.binds[b.dataset.w] = () => type(b.textContent)
    w.on(a, 'input', manual)
    w.on(a, 'keydown',e=>{
      if (e.key==='Escape' && a.value && !solved) {e.stopPropagation();a.value='';manual()}
    })
    w.on(a, 'focus', () => {
      if (auto) a.select()
    })
    w.keys((e) => {
      if (e.key === 'Enter' && (e.target.tagName !== 'BUTTON' || e.target.closest('#mathPad'))) {
        e.preventDefault()
        w.binds.run()
        return
      }
      if (e.target === a || solved) return
      if (/^[0-9+*/()=:.,-]$/.test(e.key)) {
        e.preventDefault()
        type(e.key)
      }
      if (e.key === 'Backspace') {
        e.preventDefault()
        w.binds.del()
      }
    })
    function check() {
      if (solved || pointer != null) return
      if(!a.value.trim()) return w.note('Сначала напиши цифру или нажми её на клавиатуре.')
      const val = value(a.value),
        t = tasks[i]
      if (!Number.isFinite(val)) return w.note('Введи число или законченное выражение.')
      rec().checks = Math.min(99999, rec().checks + 1)
      w.save()
      if (Math.abs(t[1] - val) > 1e-8) {
        w.fx('hit')
        a.select()
        auto = true
        return w.note(logic ? t[3] : 'Ещё попытка. ' + t[2])
      }
      solved = true
      rec().solved = rec().variant
      $('[data-w=swap]').disabled = true
      a.readOnly = true
      $('.paperWrap').classList.add('solved')
      if (!w.x.complete[n]) w.x.math[k] = i + 1
      if (i === 3)
        return w.success(
          logic
            ? w.x.complete[2]
              ? 'Сигнал расшифрован!'
              : 'Все четыре правила найдены!'
            : w.x.complete[3]
              ? 'Сигнал и расчёты готовы!'
              : 'Четыре верных ответа. Расчёты готовы!',
        )
      w.fx('ping')
      w.save()
      w.note(
        logic ? 'Верно! ' + t[3] : 'Верно! ' + (i === 1 ? 'x' : i === 2 ? 'Сторона' : t[0]) + ' = ' + t[1],
        true,
      )
      w.run('Дальше', () => {
        i++
        a.readOnly = false
        refresh()
      })
    }
    refresh()
  }
  return { start, cover, recognize, value, clean, report, bank }
})()
