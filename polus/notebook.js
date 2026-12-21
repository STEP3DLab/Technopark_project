// Local single-digit handwriting. Compare the actual ink to geometric templates,
// independent of stroke order and drawing direction. The pupil confirms the guess.
const Notebook = (() => {
  const examples = [
    ['1 + 2', 3, 'Добавь к одному ещё два. Можно нарисовать точки на листе.'],
    ['8 − 3', 5, 'Нарисуй восемь точек и зачеркни три.'],
    ['2 × 3 + 1', 7, 'Сначала умножь 2 на 3, потом добавь 1.'],
    ['(9 + 3) ÷ 2', 6, 'Сначала сложи числа в скобках. Раздели результат на две равные части.'],
  ]
  const series = [
    ['0, 2, 4', 6, 'Прибавляй 2', 'Каждое число на два больше предыдущего.'],
    ['1, 2, 4', 8, 'Удваивай', 'Каждый раз умножай число на два.'],
    ['1, 4, 3, 6', 5, 'Чередуй +3 и −1', 'Сначала прибавь три, потом вычти один. Повтори обе команды.'],
    ['1, 1, 2, 3, 5', 8, 'Сложи два последних', 'Сложи два последних числа, чтобы получить следующее.'],
  ]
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
      tasks = logic ? series : examples,
      k = n - 2
    let i = w.x.math[k] % 4,
      solved = false
    w.frame(`<div class="paperWrap"><div class="paper"><canvas id="draft" aria-label="Черновик для решения"></canvas><div class="pHead"><strong>${logic ? 'Сигнал' : 'Пример'} <span id="pNum"></span> / 4</strong><div id="pProgress"></div></div>
    <div class="equation"><span id="problem"></span><canvas id="digit" width="200" height="240" aria-label="Здесь можно написать цифру от руки"></canvas></div>
    <div class="pHelp"><span id="scratch">Черновик</span>${w.tool('rub', 'undo', 'Отменить штрих') + w.tool('clear', 'trash', 'Очистить лист')}</div>
    <div class="pBottom"><span id="pRule"></span><small>ПОЛЮС 07</small></div></div>
    <div class="calc"><div class="pRead"><label for="answer">Ответ</label><input id="answer" type="text" inputmode="none" autocomplete="off" maxlength="40" placeholder="?" aria-label="Число или выражение">${w.tool('del', 'erase', 'Стереть символ')}</div>
    <div id="mathPad">${[1, 2, 3, '+', 4, 5, 6, '−', 7, 8, 9, '×', '(', 0, ')', '÷'].map((s) => w.act('type' + s, s, typeof s === 'string' ? 'operator' : '')).join('')}</div></div></div>`)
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
      $('#pNum').textContent = i + 1
      $('#pProgress').innerHTML = tasks.map((_, j) => `<i class="${j <= i ? 'lit' : ''}"></i>`).join('')
      $('#problem').textContent = t[0] + (logic ? ',' : ' =')
      $('#pRule').textContent = logic ? (i < 2 ? t[2] : 'Угадай правило · ? для подсказки') : ''
      $('#scratch').textContent = 'Черновик'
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
        a.value = a.value.slice(0, -1)
        manual()
      }
    }
    function type(s) {
      if (solved) return
      if (auto && /\d/.test(s)) a.value = ''
      a.value = (a.value + s).slice(0, 40)
      manual()
      w.fx('step')
    }
    for (let b of $$('#mathPad button')) w.binds[b.dataset.w] = () => type(b.textContent)
    w.on(a, 'input', manual)
    w.on(a, 'focus', () => {
      if (auto) a.select()
    })
    w.keys((e) => {
      if (e.key === 'Enter') {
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
      const val = value(a.value),
        t = tasks[i]
      if (!Number.isFinite(val)) return w.note('Введи число или законченное выражение.')
      if (Math.abs(t[1] - val) > 1e-8) {
        w.fx('hit')
        a.select()
        auto = true
        return w.note(logic ? t[3] : 'Ещё попытка. ' + t[2])
      }
      solved = true
      a.readOnly = true
      $('.paperWrap').classList.add('solved')
      if (!w.x.complete[n]) w.x.math[k] = i + 1
      if (i === 3)
        return w.success(
          logic
            ? w.x.complete[2]
              ? 'Сигнал расшифрован. Робот в пути!'
              : 'Сигнал расшифрован! Для запуска нужны расчёты.'
            : w.x.complete[3]
              ? 'Расчёты готовы. Робот в пути!'
              : 'Четыре верных ответа. Расчёты готовы!',
        )
      w.fx('ping')
      w.save()
      w.note(logic ? 'Верно! ' + t[3] : 'Верно! ' + t[0] + ' = ' + t[1], true)
      w.run('Дальше', () => {
        i++
        a.readOnly = false
        refresh()
      })
    }
    refresh()
  }
  return { start, cover, recognize, value }
})()
