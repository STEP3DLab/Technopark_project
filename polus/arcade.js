// Standalone score records are intentionally separate from the pupil's course profile.
const Arcade = (() => {
  const C = ArenaCore,
    endpoint = 'https://polus-7-leaders.step3d.chatgpt.site/scores?game=',
    key = 'polus7.arcade.v1'
  const btn = (id, txt, cls = '', extra = '') => `<button class="${cls}" id="${id}" ${extra}>${txt}</button>`
  let back = 'home',
    state,
    current = 0,
    volatile = false
  function open(from) {
    if (from !== 'world' || page !== 'world' || !Polar.canPlay()) return Polar.trip(8)
    back = from
    go('arcade')
  }
  function persist() {
    if (!guest)
      try {
        localStorage.setItem(key, JSON.stringify(state))
      } catch {
        volatile = true
      }
  }
  function pilot() {
    const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
      n.toString(16).padStart(2, '0'),
    ).join('')
    state.players[id] = C.labels.map(()=>null)
    state.id = id
    persist()
  }
  function profiles() {
    if (state && state.guest === guest) return
    state = { players: {}, id: '', guest }
    if (!guest)
      try {
        let data = JSON.parse(localStorage.getItem(key))
        for (let [id, bests] of Object.entries(data?.players || {})) {
          if (!/^[0-9a-f]{32}$/.test(id) || !Array.isArray(bests)) continue
          state.players[id] = C.labels.map((_, n) => {
            let r = bests[n]
            if (!r || !Number.isInteger(r.score) || !Array.isArray(r.moves) || r.moves.length > 500) return null
            return { score: r.score, level: r.level, moves: r.moves }
          })
        }
        if (Object.hasOwn(state.players, data?.id)) state.id = data.id
      } catch {}
    if (!state.id) pilot()
  }
  const deck = ['#ffd087', '#7fe6fa', '#d7a3ff','#72f7d6']
  function screen() {
    if (!Polar.canPlay()) return Polar.trip(8)
    profiles()
    let alive = true,
      finishRound = () => {},
      listener = new AbortController(),
      nonce = 0,
      playing = false
    cleanup = () => {
      alive = false
      nonce++
      listener.abort()
      finishRound()
    }
    window.addEventListener(
      'keydown',
      (e) => {
        if (!modal.open && e.key === 'Escape') playing ? menu() : go(back)
      },
      { signal: listener.signal },
    )
    const bar = (title = '', exit = 'arcBack') =>
      `<div class="wbar">${btn(exit, ic('back'), 'wPuck', 'aria-label="Назад"')}<b>${title}</b><span>${C.alias(state.id)}</span></div>`
    function menu() {
      playing = false
      window.scrollTo(0,0)
      finishRound()
      finishRound = () => {}
      nonce++
      root.innerHTML = `<main class="ws arcade">${bar('Игровая комната')}<div class="arcWrap">
     <div class="wFlex"><h1>Во что сыграем?</h1>${btn('changePilot', 'Сменить игрока')}</div>
     <div class="arcCards">${C.labels.map((s, i) => `<button data-game="${i}" style="--card:${deck[i]}"><canvas width="520" height="208"></canvas><b>${s}</b><small>${['Сыграй белыми против Искры', 'Собери за минимум ходов', 'Соедини четыре одного цвета','Защити базу от трёх волн'][i]}</small><span>${state.players[state.id][i]?.score ? 'Рекорд · ' + state.players[state.id][i].score : 'Играть'} ${ic('play')}</span></button>`).join('')}</div>
     <section class="arcBoard"><div class="wFlex"><h2>${ic("trophy12")} Чемпионы</h2>${btn('refreshBoard', ic('restart'), '', 'aria-label="Обновить рейтинг"')}</div>
     <div class="gameTabs">${C.labels.map((s, i) => btn('rank' + i, s)).join('')}</div><div id="ranks" aria-live="polite"></div></section>
     <p class="arcInfo">${guest ? 'Гостевая игра. Локальные результаты исчезнут при перезагрузке.' : volatile ? 'Браузер не разрешил сохранение.' : 'Рекорды хранятся в этом браузере.'} В общую таблицу попадают только опубликованные рекорды. У каждого игрока свой автоматически созданный позывной.</p></div></main>`
      $('#arcBack').onclick = () => go(back)
      $('#changePilot').onclick = () => {
        actions.newPilot11 = () => {
          closeModal()
          pilot()
          menu()
        }
        actions.choosePilot11 = () => {
          const id = $('#pickPilot').value
          closeModal()
          if (Object.hasOwn(state.players, id)) state.id = id
          persist()
          menu()
        }
        dialog(
          'Кто играет?',
          `<p>На общем устройстве выбери свой позывной или создай новый.</p><select id="pickPilot">${Object.keys(
            state.players,
          )
            .map((id) => `<option value="${id}" ${id === state.id ? 'selected' : ''}>${C.alias(id)}</option>`)
            .join('')}</select>` +
            row(windowBtn('Выбрать', 'choosePilot11'), windowBtn('Новый игрок', 'newPilot11', true)),
        )
      }
      $$('[data-game]').forEach((el, i) => {
        if (i === 3) Pulse.cover(el.querySelector('canvas'))
        else cover(el.querySelector('canvas'), i)
        el.onclick = () => start(i)
        $('#rank' + i).onclick = () => load(i)
      })
      $('#refreshBoard').onclick = () => load(current)
      $('.arcCards').prepend($('[data-game="3"]'))
      load(current)
    }
    function windowBtn(label, key, main = false) {
      return `<button class="btn ${main ? 'main' : ''}" data-act="${key}">${label}</button>`
    }
    async function load(i) {
      current = i
      const id = ++nonce
      $$('.gameTabs button').forEach((b, n) => b.setAttribute('aria-pressed', n === i))
      const best = state.players[state.id][i]
      const local = Object.entries(state.players)
        .filter(([id, records]) => records[i])
        .map(([id, records]) => ({ pilot: C.alias(id), score: records[i].score }))
        .sort((a, b) => b.score - a.score)
      const panel = $('#ranks')
      const paint = (title, rows) => {
        panel.innerHTML = `<div class="rankTitle">${title}</div>${rows.length ? rows.map((r, j) => `<div class="rankRow ${r.pilot === C.alias(state.id) ? 'mine' : ''}"><strong>${rows.findIndex((v) => v.score === r.score) + 1}</strong><b>${esc(r.pilot)}</b><span>${esc(r.score)} очк.</span></div>`).join('') : '<p class="empty12">Здесь пока нет рекордов. Сыграй первым!</p>'}
         <div class="wFlex rankMine"><b>Мой рекорд · ${best?.score || '—'}</b>${best ? btn('publish', 'Поделиться рекордом') : ''}</div>`
        if (best) $('#publish').onclick = () => publish(i, best)
      }
      paint('На устройстве · загружаем общую таблицу…', local)
      try {
        let r = await fetch(endpoint + i, {
          credentials: 'omit',
          cache: 'no-store',
          signal: AbortSignal.timeout(7000),
        })
        const { board } = await r.json()
        if (!r.ok || !Array.isArray(board)) throw Error()
        if (id === nonce && alive) paint('Общий рейтинг · лучшие 20', board)
      } catch {
        if (id === nonce && alive) paint('На устройстве · общая таблица недоступна', local)
      }
    }
    function publish(i, record) {
      const id = state.id
      actions.postScore11 = async () => {
        closeModal()
        if (!alive || state.id !== id) return
        toast('Проверяем партию…')
        try {
          let r = await fetch(endpoint + i, {
            method: 'POST',
            credentials: 'omit',
            body: JSON.stringify({ id, level: record.level, moves: record.moves }),
            signal: AbortSignal.timeout(14000),
          })
          if (!r.ok || (await r.json()).points !== record.score) throw Error()
          if (alive) {
            toast('Рекорд опубликован')
            current = i
            menu()
          }
        } catch {
          if (alive) toast('Не удалось отправить. Попробуй ещё раз из рейтинга.')
        }
      }
      dialog(
        'Опубликовать рекорд?',
        `<p>Все увидят позывной <b>${C.alias(id)}</b> и очки · ${record.score}.</p><p>Сервер получит игровой код и ходы для проверки. В таблице сохраняются только позывной, игра и лучший результат.</p>` +
          row(windowBtn('Отмена', 'close'), windowBtn('Опубликовать', 'postScore11', true)),
      )
    }
    function start(i) {
      nonce++
      current = i
      playing = true
      window.scrollTo(0,0)
      finishRound()
      const ctl = new AbortController(),
        stops = []
      const on = (el, name, fn) => el.addEventListener(name, fn, { signal: ctl.signal })
      finishRound = () => {
        ctl.abort()
        stops.forEach((fn) => fn())
      }
      root.innerHTML = `<main class="ws arcade playing" style="--accent:${deck[i]}">${bar(i===3?'Игровая · Ретро-ПК':C.labels[i], 'gameBack')}<div id="playZone"></div><div id="roundEnd" hidden></div></main>`
      $('#gameBack').onclick = menu
      function won(msg, moves, level = 0) {
        if (S.six && !S.six.played) {S.six.played = true; save()}
        const points = C.score(i, level, moves),
          p = state.players[state.id],
          record = { score: points, moves: [...moves], level }
        if (points && (!p[i] || p[i].score < points)) {
          p[i] = record
          persist()
        }
        $('#playZone').inert = true
        const el = $('#roundEnd')
        el.hidden = false
        el.innerHTML = `<article><div class="wtag">${C.labels[i]}</div><h2>${msg}</h2><p>${points} очк. · Рекорд ${p[i]?.score || 0}</p>${points ? btn('postRound', 'Поделиться рекордом', 'wMain') : ''}${btn('arcAgain', 'Ещё раз') + btn('arcRank', 'К рейтингу')}</article>`
        if (points) $('#postRound').onclick = () => publish(i, p[i])
        $('#arcAgain').onclick = () => start(i)
        $('#arcRank').onclick = menu
      }
      ;[chess, cube, fall, Pulse.start][i]({
        menu,
        on,
        won,
        stop: (f) => stops.push(f),
        zone: $('#playZone'),
        reset: () => start(i),
      })
    }
    start(3)
  }
  function cover(c, n) {
    const g = c.getContext('2d')
    const bg = g.createLinearGradient(0, 0, 520, 200)
    bg.addColorStop(0, ['#c99058', '#2a6193', '#724092'][n])
    bg.addColorStop(1, '#101a33')
    g.fillStyle = bg
    g.fillRect(0, 0, 520, 208)
    g.translate(260, 104)
    const tile = (x, y, w, h, c, r) => {
      g.fillStyle = c
      g.beginPath()
      g.roundRect(x, y, w, h, r)
      g.fill()
    }
    if (n === 0) {
      g.rotate(-0.13)
      for (let x = -4; x < 4; x++)
        for (let y = -3; y < 3; y++) tile(x * 60, y * 60, 59, 59, (x + y) % 2 ? '#fff2c326' : '#09122433', 1)
      for (const [kind,white,x,y] of [['n',false,-140,-102],['q',true,-23,-77]]){
        const icon = new Image()
        icon.onload=()=>{g.shadowBlur=18;g.shadowColor='#0008';g.drawImage(icon,x,y,171,171)}
        icon.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(piece(kind,white).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" '))
      }
    } else if (n === 1) {
      for (let f = 0; f < 3; f++) {
        g.save()
        g.translate(0, 9)
        g.rotate((f * Math.PI * 2) / 3)
        g.transform(0.866, -0.5, 0.866, 0.5, 0, 0)
        for (let x = 0; x < 3; x++)
          for (let y = 0; y < 3; y++)
            tile(
              x * 32,
              -(y + 1) * 32,
              30,
              30,
              ['#ffb34f', '#70ebe1', '#e04278'][(f + (x === 1 && y === 0 ? 1 : 0)) % 3],
              5,
            )
        g.restore()
      }
    } else {
      g.rotate(-0.22)
      for (let j = -2; j <= 2; j++)
        for (let k = -1; k <= 1; k++) if ((j + 4 * k) % 5) crystal(g, j * 60, k * 55, 52, (j * j + k + 4) % 4)
    }
  }
  // The same silhouettes on mobile and desktop, independent of local symbol fonts.
  function piece(kind,white) {
    const bodies = {
      p:'M19 34Q25 31 26 24A9 9 0 1 1 38 24Q39 31 45 34L41 37Q40 44 48 49H16Q24 44 23 37Z',
      b:'M21 34C13 26 23 16 32 10Q37 14 39 17L29 27 32 30 42 20Q50 29 42 34H39Q38 43 48 49H16Q25 42 24 34Z',
      r:'M15 12H23V19H28V12H36V19H41V12H49V24L43 28 42 40 48 49H16L22 40 21 28 15 24Z',
      n:'M15 49Q15 42 25 36Q35 31 33 23Q27 26 23 32L15 34 10 28 21 13 19 6 30 10C47 9 54 31 49 49Z',
      q:'M14 34 9 14 22 25 22 10 31 23 41 10 42 25 55 14 49 34 42 38Q42 44 48 49H16Q22 43 21 38Z',
      k:'M30 15V11H25V7H30V3H34V7H39V11H34V15Q40 17 39 23C56 15 59 30 43 37L42 40 48 49H16L22 40 21 37C4 30 8 16 25 23Q24 17 30 15Z'
    }
    const detail={k:'M21 36Q32 32 43 36M32 23V32',q:'M15 33Q32 27 48 33M21 38H43',n:'M39 17Q46 22 45 36M23 20l2-1M16 28l2-1',b:'M21 34H42M26 38H38',r:'M21 28H43M22 39H42',p:'M23 36H41'}
    return `<svg viewBox="0 0 64 64" aria-hidden="true" class="token12"><g fill="${white?'#fff8e5':'#142338'}" stroke="${white?'#26374b':'#071522'}" stroke-linejoin="round" stroke-width="2.1"><path d="${bodies[kind]}"/><path d="M16 49H48L52 55Q53 58 49 58H15Q11 58 12 55Z"/></g><path d="${detail[kind]}M18 53H46" fill="none" stroke="${white?'#405064':'#a9c9d9'}" stroke-width="2" stroke-linecap="round"/></svg>`
  }

  function chess({ zone, won, reset }) {
    const names12={k:'король',q:'ферзь',r:'ладья',b:'слон',n:'конь',p:'пешка'}
    const game = new ChessRules.Chess(),
      log = []
    let selected = null,
      hints = [],
      pending = null
    zone.innerHTML = `<section class="boardGame chess12"><div class="chMat"><div id="chessBoard"></div><div class="files12">${[...'abcdefgh'].map(s=>'<b>'+s+'</b>').join('')}</div><div class="ranks12">${[...'87654321'].map(s=>'<b>'+s+'</b>').join('')}</div></div><aside><span class="wtag">Белые · твой ход</span><h2 id="chSay"></h2><p id="chHistory"></p><div id="promo"></div><p>Выбери фигуру и клетку. Чтобы победить, поставь мат. Чем меньше ходов, тем выше результат. Ничья даёт 300 очков.</p>${btn('restartGame', 'Заново')}</aside></section>`
    const grid = $('#chessBoard')
    function render() {
      const lastFocus = grid.contains(document.activeElement) && document.activeElement.dataset.sq
      const lastMove=game.history({verbose:true}).at(-1)
      grid.innerHTML = game
        .board()
        .flat()
        .map((p, j) => {
          let sq = 'abcdefgh'[j % 8] + (8 - Math.floor(j / 8)),
            v = p ? piece(p.type,p.color==='w') : '',
            h = hints.some((m) => m.to === sq)
          return `<button aria-label="${sq} ${p?(p.color==='w'?'белые, ':'чёрные, ')+names12[p.type]:''}" data-sq="${sq}" class="${[lastMove?.from,lastMove?.to].includes(sq)?'just12':''} ${(j + Math.floor(j / 8)) % 2 ? 'dark' : ''} ${selected === sq ? 'select' : ''} ${p?.color === 'w' ? 'white' : ''} ${h ? 'possible' : ''}">${v}</button>`
        })
        .join('')
      if(lastFocus)grid.querySelector('[data-sq="'+lastFocus+'"]')?.focus({preventScroll:true})
      $('.chess12 .wtag').textContent=game.isGameOver()?'Партия окончена':'Ты за белых · ход '+game.moveNumber()
      $('#chSay').textContent = game.inCheck()
        ? 'Шах! Защити короля'
        : selected
          ? 'Куда пойдём?'
          : 'Выбери фигуру'
      $('#chHistory').textContent = game.history().slice(-6).join('   ') || 'Противник · Искра'
    }
    function play(m) {
      log.push(m.from + m.to + (m.promotion || ''))
      game.move(m)
      pending = selected = null
      hints = []
      $('#promo').innerHTML = ''
      if (!game.isGameOver()) game.move(C.bot(game))
      render()
      if (game.isGameOver())
        return won(game.isDraw() ? 'Ничья' : game.turn() === 'b' ? 'Мат! Победа' : 'Искра поставила мат', log)
      if (log.length >= 70) won('Лимит партии · 70 ходов', log)
    }
    grid.onclick = (e) => {
      let b = e.target.closest('[data-sq]')
      if (!b || pending) return
      const sq = b.dataset.sq,
        targets = hints.filter((m) => m.to === sq)
      if (targets.length === 1) return play(targets[0])
      if (targets.length) {
        pending = targets
        $('#promo').innerHTML = targets
          .map((m, i) => btn('prom' + i, piece(m.promotion,true), '', 'aria-label="'+names12[m.promotion]+'"'))
          .join('')
        targets.forEach((m, i) => ($('#prom' + i).onclick = () => play(m)))
        return
      }
      selected = selected !== sq && game.get(sq)?.color === 'w' ? sq : null
      hints = selected ? game.moves({ square: sq, verbose: true }) : []
      render()
    }
    $('#restartGame').onclick = reset
    render()
  }

  function cube({ zone, won, stop }) {
    let level = 0,
      state,
      history = [],
      animation = null
    const colors = ['#f65362', '#ff8d26', '#fffdea', '#ffcf24', '#32e1a0', '#3585ff']
    const names = ['Правая', 'Левая', 'Верх', 'Низ', 'Перед', 'Зад']
    zone.innerHTML = `<section class="boardGame twistGame"><canvas id="twisty" aria-label="Тяни, чтобы осмотреть кубик"></canvas><aside><div class="wtag" id="cubeStatus"></div>
    <div class="gameTabs">${C.scrambles.map((s, i) => btn('lvl' + i, 'Ур. ' + (i + 1))).join('')}</div>
    <div class="twistKeys">${names.map((s, i) => `<div><b><i style="background:${colors[i]}"></i>${s}</b>${btn('cw' + i, '↻', '', 'aria-label="' + s + ' по часовой"') + btn('cc' + i, '↺', '', 'aria-label="' + s + ' против часовой"')}</div>`).join('')}</div>
    <p>Тяни кубик для обзора. Кнопки вращают грань с указанным цветом в центре.</p>
    <div class="gameTabs">${btn('tipCube', 'Подсказка') + btn('resetCube', 'Сначала')}</div><p id="cubeTip"></p></aside></section>`
    const a = Stage($('#twisty'))
    if (!a) {
      $('#cubeStatus').textContent = 'Включи WebGL 2 для кубика'
      return
    }
    stop(() => a.dispose())
    const { T, scene, group, box } = a,
      view = a.orbit(0.63, 0.47)
    const body = group(scene)
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (let k = -1; k <= 1; k++) box(body, '#101227', i, j, k, 0.996, 0.996, 0.996, 0.087)
    const paint = colors.map((c) => a.mat(c, true)),
      stickers = C.solved().map((o) => box(scene, paint[o.color], 0, 0, 0, 0.894, 0.894, 0.045, 0.023))
    const pivot = group(scene)
    function arrange() {
      state.forEach(({ p, n }, j) => {
        const o = stickers[j]
        scene.add(o)
        o.position.fromArray(p)
        o.position.addScaledVector(new T.Vector3(...n), 0.501)
        o.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(...n))
      })
      for (let q of [...pivot.children]) body.add(q)
      pivot.rotation.set(0, 0, 0)
      animation = null
      $('#cubeStatus').textContent = 'Ходов · ' + history.length + ' / 500'
    }
    function fresh(l) {
      history = []
      state = C.cube((level = l))
      arrange()
      redraw = true
      $('#cubeTip').textContent = ''
      C.scrambles.forEach((_, j) => $('#lvl' + j).setAttribute('aria-pressed', j === level))
    }
    function spin(m) {
      if (animation || C.isSolved(state)) return
      const [axis, s] = C.faces[m % 6]
      state.forEach((o, i) => {
        if (o.p[axis] === s) pivot.add(stickers[i])
      })
      for (const q of [...body.children]) if (q.position.getComponent(axis) === s) pivot.add(q)
      animation = { axis: 'xyz'[axis], sign: m < 6 ? -s : s, m, start: performance.now() * 0.001 }
      $('#cubeTip').textContent = ''
    }
    C.scrambles.forEach((_, i) => ($('#lvl' + i).onclick = () => fresh(i)))
    names.forEach((_, i) => {
      $('#cw' + i).onclick = () => spin(i)
      $('#cc' + i).onclick = () => spin(i + 6)
    })
    $('#resetCube').onclick = () => fresh(level)
    $('#tipCube').onclick = () => {
      let remaining = []
      for (const m of [...C.scrambles[level], ...history]) {
        if (remaining.at(-1) === C.inverse(m)) remaining.pop()
        else remaining.push(m)
      }
      let m = C.inverse(remaining.at(-1))
      $('#cubeTip').textContent = 'Попробуй · ' + names[m % 6] + (m < 6 ? ' ↻' : ' ↺')
    }
    let redraw = true
    fresh(0)
    a.run((t) => {
      a.look(view, 7.65)
      if (!animation) {
        const need = redraw
        redraw = false
        return need
      }
      if (animation) {
        const { axis, m, sign, start } = animation,
          p = reduce ? 1 : clamp((t - start) / 0.22, 0, 1)
        pivot.rotation[axis] = sign * Math.PI * 0.5 * p * p * (3 - 2 * p)
        if (p === 1) {
          history.push(m)
          C.twist(state, m)
          arrange()
          if (C.isSolved(state)) won('Кубик собран!', history, level)
          else if (history.length === 500) won('Лимит ходов', history, level)
        }
      }
      return true
    })
  }
  function crystal(g, x, y, z, k) {
    let p = g.createLinearGradient(x - z * 0.45, y - z * 0.48, x + z * 0.37, y + z * 0.48)
    p.addColorStop(0, ['#ffad56', '#a7ffff', '#e7a4ff', '#cfff74'][k])
    p.addColorStop(1, ['#fa4054', '#007fda', '#9333dc', '#18bb83'][k])
    g.fillStyle = p
    g.beginPath()
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * i) / 3
      g.lineTo(x + Math.sin(a) * z * 0.49, y + Math.cos(a) * z * 0.49)
    }
    g.closePath()
    g.fill()
    g.strokeStyle = '#ffffff71'
    g.lineWidth = 1.7
    g.stroke()
    g.fillStyle = '#18204f78'
    g.beginPath()
    if (k === 1) g.arc(x, y, z * 0.137, 0, Math.PI * 2)
    else {
      const n = [4, 0, 8, 3][k]
      for (let j = 0; j < n; j++) {
        let a = (2 * Math.PI * j) / n,
          r = k === 2 && j % 2 ? z * 0.085 : z * 0.182
        g.lineTo(x + r * Math.sin(a), y - r * Math.cos(a))
      }
    }
    g.closePath()
    g.fill()
  }
  function fall({ zone, on, stop, won, reset }) {
    const s = C.field(),
      log = []
    let x = 2,
      r = 0,
      paused = true,
      when = 0,
      timer,
      done = false
    zone.innerHTML = `<section class="boardGame gemGame"><div><canvas id="gem" width="360" height="780"></canvas><div class="gemKeys">${['←', '↻', '↓', '→'].map((s, i) => btn('fall' + i, s, '', 'aria-label="' + ['Влево', 'Повернуть', 'Сбросить', 'Вправо'][i] + '"')).join('')}</div></div><aside><div class="wtag" id="gemStep"></div><h2 id="gemScore">0 очков</h2><div class="next12">Следующая пара <canvas id="nextPair" width="156" height="72"></canvas></div><p>Соедини четыре кристалла одного цвета по сторонам. Цепочки умножают очки.</p><p>Стрелки двигают пару. ↑ поворачивает, ↓ сбрасывает.</p><div class="gameTabs">${btn('gemGo', 'Старт', 'wMain') + btn('gemAgain', 'Заново')}</div></aside></section>`
    const g = $('#gem').getContext('2d')
    function draw(t) {
      const next=$('#nextPair').getContext('2d')
      next.clearRect(0,0,156,72)
      if (!s.over && s.n<35) C.pair(s.n+1).forEach((v,j)=>crystal(next,38+j*78,36,67,v))
      g.clearRect(0, 0, 360, 780)
      g.fillStyle = '#0b132a'
      g.fillRect(0, 0, 360, 780)
      for (let j = 0; j < 6; j++)
        for (let h = 0; h < 11; h++) {
          g.fillStyle = (j+h)%2 ? '#172541' : '#142039'
          g.beginPath()
          g.roundRect(j * 60 + 2, 722 - h * 60, 56, 56, 12)
          g.fill()
          if (s.cols[j][h] != null) crystal(g, 30 + j * 60, 750 - h * 60, 55, s.cols[j][h])
        }
      g.fillStyle = '#fc8669'
      g.fillRect(0, 119, 360, 2)
      const [dx, dy] = C.shape[r],
        colors = C.pair(s.n),
        base = Math.max(s.cols[x].length, s.cols[x + dx].length - dy)
      let p = paused ? 0 : clamp((t - when) / 4800, 0, 1)
      let h = 11 * (1 - p) + base * p
      g.globalAlpha = 0.29
      for (let n = 0; n < 2; n++) crystal(g, (x + dx * n) * 60 + 30, 750 - (base + n * dy) * 60, 48, colors[n])
      g.globalAlpha = 1
      for (let n = 0; n < 2; n++) crystal(g, (x + dx * n) * 60 + 30, 750 - (h + n * dy) * 60, 57, colors[n])
      $('#gemStep').textContent =
        'Пара ' + Math.min(s.n + 1, 36) + ' / 36' + (s.combo > 1 ? ' · ×' + s.combo : '')
      $('#gemScore').textContent = s.points + ' очк.'
    }
    function action(j) {
      if (done || paused) return
      if (j === 1) r = (r + 1) % 4
      if (j === 0 || j === 3) x += j === 0 ? -1 : 1
      x = clamp(x, r === 3 ? 1 : 0, r === 1 ? 4 : 5)
      if (j === 2) {
        log.push(x + r * 6)
        C.drop(s, log.at(-1))
        x = 2
        r = 0
        when = performance.now()
        if (s.over) {
          done = true
          draw(when)
          won(s.n === 36 ? 'Все пары на поле' : 'Достигнута граница', log)
        }
      }
      draw(performance.now())
    }
    const toggle = () => {
      paused = !paused
      when = performance.now()
      $('#gemGo').textContent = paused ? 'Продолжить' : 'Пауза'
    }
    $('#gemGo').onclick = toggle
    $('#gemAgain').onclick = reset
    for (let j = 0; j < 4; j++) $('#fall' + j).onclick = () => action(j)
    on(window, 'keydown', (e) => {
      const i = ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'].indexOf(e.code)
      if (i >= 0) {
        e.preventDefault()
        if (i !== 2 || !e.repeat) action(i)
      }
    })
    on(document, 'visibilitychange', () => {
      if (document.hidden && !paused) toggle()
    })
    function tick(t) {
      if (done) return
      if (!paused) {
        if (t - when >= 4800) action(2)
        else draw(t)
      }
      timer = requestAnimationFrame(tick)
    }
    stop(() => cancelAnimationFrame(timer))
    draw(0)
    timer = requestAnimationFrame(tick)
  }
  document.addEventListener('DOMContentLoaded', () => {
    const q = new URLSearchParams(location.search)
    if (q.get('arcade') === '1') Polar.trip(8)
  })
  return { open, screen }
})()
