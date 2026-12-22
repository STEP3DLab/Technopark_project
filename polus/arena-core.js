// The browser and the public score service replay the same finite challenges.
const ArenaCore = (() => {
  const labels = ['Шахматы', 'Кубик 3×3', 'Кристаллы', 'Захватчик']
  const pilots = [
    'Астра',
    'Орион',
    'Вега',
    'Мираж',
    'Спектр',
    'Сириус',
    'Титан',
    'Фобос',
    'Алмаз',
    'Метеор',
    'Зенит',
    'Луна',
    'Вихрь',
    'Кварц',
    'Альтаир',
    'Восход',
  ]
  const alias = (id) => pilots[parseInt(id[0], 16)] + ' · ' + id.slice(1, 6).toUpperCase()
  const val = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
  function bot(game) {
    const ms = game.moves({ verbose: true })
    let best = -Infinity,
      key
    for (const m of ms) {
      const rank =
        (val[m.captured] || 0) * 13 +
        (val[m.promotion] || 0) * 10 +
        (m.san.endsWith('#') ? 2000 : m.san.endsWith('+') ? 5 : 0) +
        ('d4 e4 d5 e5'.includes(m.to) ? 3 : 0) +
        (m.san === 'O-O' ? 5 : 0) +
        ((m.to.charCodeAt(0) * 7 + Number(m.to[1]) * 13 + game.moveNumber() * 11) % 17) / 5
      if (rank > best) {
        best = rank
        key = m
      }
    }
    return key
  }
  function chess(moves) {
    let g = new ChessRules.Chess()
    if (!Array.isArray(moves) || moves.length > 70) throw Error()
    for (let m of moves) {
      if (g.isGameOver() || typeof m !== 'string' || !/^[a-h][1-8][a-h][1-8][qbnr]?$/.test(m)) throw Error()
      g.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] })
      if (!g.isGameOver()) g.move(bot(g))
    }
    return g
  }
  const chessScore = (g) =>
    g.isCheckmate() ? (g.turn() === 'b' ? 2000 - g.moveNumber() * 10 : 0) : g.isDraw() ? 300 : 0
  const faces = [
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [2, 1],
    [2, -1],
  ]
  function solved() {
    const a = []
    faces.forEach(([axis, sign], color) => {
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          let p = [0, 0, 0],
            n = [0, 0, 0]
          n[axis] = p[axis] = sign
          p[(axis + 1) % 3] = i
          p[(axis + 2) % 3] = j
          a.push({ p, n, color })
        }
    })
    return a
  }
  const inverse = (m) => (m < 6 ? m + 6 : m - 6)
  function twist(state, m) {
    const [axis, sign] = faces[m % 6],
      dir = m < 6 ? -sign : sign,
      b = (axis + 1) % 3,
      c = (axis + 2) % 3
    for (const o of state)
      if (o.p[axis] === sign) for (const v of [o.p, o.n]) [v[b], v[c]] = [-dir * v[c], dir * v[b]]
  }
  const isSolved = (s) => s.every(({ n, color }) => n[faces[color][0]] === faces[color][1])
  const scrambles = [
    [2, 0, 4],
    [1, 8, 4, 0, 9],
    [0, 4, 8, 1, 11, 3, 0, 2],
    [9, 5, 0, 2, 7, 4, 8, 10, 3, 1, 11, 6, 4, 0, 2, 10],
  ]
  function cube(l, moves = []) {
    let s = solved()
    for (const m of [...scrambles[l], ...moves]) twist(s, m)
    return s
  }
  const cubeScore = (l, count) => 1000 * (l + 1) - count
  // Martian crystals. Pairs split under gravity. Four touching crystals of one mineral react.
  const pair = (n) =>
    [0, 1].map((j) => {
      let x = (n * 2 + j + 71) * 347
      x = Math.imul(x ^ (x >>> 13), 0x5bd1e995)
      return (x ^ (x >>> 15)) & 3
    })
  const shape = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ]
  const field = () => ({ cols: Array.from({ length: 6 }, () => []), n: 0, points: 0, over: false, combo: 0 })
  function drop(s, k) {
    let col = k % 6,
      r = Math.floor(k / 6),
      d = shape[r],
      other = col + d[0]
    if (!Number.isInteger(k) || k < 0 || k >= 24 || other < 0 || other > 5 || s.over) throw Error()
    let colors = pair(s.n++)
    if (r === 2) colors.reverse()
    s.cols[col].push(colors[0])
    s.cols[other].push(colors[1])
    s.combo = 0
    for (;;) {
      let gone = new Set(),
        seen = new Set()
      s.cols.forEach((a, x) =>
        a.forEach((v, y) => {
          let id = x + 8 * y
          if (seen.has(id)) return
          let q = [id]
          seen.add(id)
          for (const cur of q)
            for (let j of [cur + 1, cur - 1, cur + 8, cur - 8]) {
              if (j >= 0 && !seen.has(j) && s.cols[j % 8]?.[Math.floor(j / 8)] === v) {
                seen.add(j)
                q.push(j)
              }
            }
          if (q.length >= 4) q.forEach((i) => gone.add(i))
        }),
      )
      if (!gone.size) break
      s.points += gone.size * 10 * ++s.combo
      s.cols = s.cols.map((c, x) => c.filter((_, y) => !gone.has(x + 8 * y)))
    }
    s.over = s.n === 36 || s.cols.some((c) => c.length >= 11)
  }
  // Fixed 24 Hz. The replay stores three horizontal targets per integer.
  function orbit() {
    return { t: 0, x: 120, shield: 4, swarm: [], bolts: [], points: 0, caught: 0, combo: 0, over: false }
  }
  function pulse(s, aim, fx) {
    if (s.over) return
    const t = s.t++, wave = Math.floor(t / 336), u = t % 336
    const lanes = [120, 64, 148, 202, 86, 164, 42, 132, 190, 66, 128, 52, 113, 182, 87, 35, 150, 202, 116, 60, 172]
    s.x += Math.max(-6, Math.min(6, aim - s.x))
    if (!u && wave) s.shield = Math.min(4, s.shield + 1)
    const gap = [48, 41, 36][wave], count = 6 + wave, k = Math.floor(u / gap)
    if (!(u % gap) && k < count) {
      const id = [0,6,13][wave] + k
      s.swarm.push({ id, x: lanes[id], y: 10, age: 0, boss: k === count - 1, hp: k === count - 1 ? 3 : 1 })
    }
    if (!(t % 6)) s.bolts.push({x:s.x, y:126})
    for (const b of s.bolts) b.y -= 6
    for (const e of s.swarm) {
      const life = 89 - wave * 9
      e.y = 9 + (++e.age * 114 / life)
      const phase = (e.age + e.id * 7) % 64
      e.x = lanes[e.id] + (Math.abs(phase - 32) - 16) * (wave + 2) / 3
      for (const b of s.bolts) {
        if (b.y < 0 || !e.hp || Math.abs(e.x - b.x) > (e.boss ? 17 : 12) || Math.abs(b.y - e.y) > 9) continue
        b.y = -100
        if (!--e.hp) {
          s.caught++
          s.combo = Math.min(s.combo + 1, 5)
          s.points += (e.boss ? 150 : 50) + 10 * s.combo
        }
        if (fx) fx(e, e.hp ? 'hit' : 'catch')
      }
      if (e.age >= life && e.hp) {
        e.hp = 0
        s.combo = 0
        s.shield--
        if (fx) fx(e, 'miss')
      }
    }
    s.swarm = s.swarm.filter(e => e.hp)
    s.bolts = s.bolts.filter(b => b.y > 0)
    if (s.shield <= 0 || s.t === 1008) {
      s.over = true
      if (s.shield > 0) s.points += s.shield * 50
    }
  }
  function orbitScore(moves) {
    if (!Array.isArray(moves) || moves.length > 336) return 0
    const s = orbit()
    for (const word of moves) {
      if (!Number.isInteger(word) || word < 0 || word > 0xffffff || s.over) return 0
      for (let j = 0; j < 3; j++) {
        const x = (word >> (8 * j)) & 255
        if (s.over ? x !== 0 : x < 11 || x > 229) return 0
        pulse(s, x)
      }
    }
    return s.over ? s.points : 0
  }

  function score(game, level, moves) {
    if (game === 3) return level === 0 ? orbitScore(moves) : 0
    if (!Array.isArray(moves)) return 0
    if (game === 0) return chessScore(chess(moves))
    if (
      game === 1 &&
      Number.isInteger(level) &&
      scrambles[level] &&
      moves.length <= 500 &&
      moves.every((m) => Number.isInteger(m) && m >= 0 && m < 12) &&
      isSolved(cube(level, moves))
    )
      return cubeScore(level, moves.length)
    if (game === 2 && moves.length <= 36) {
      let s = field()
      for (const m of moves) drop(s, m)
      return s.over ? s.points : 0
    }
    return 0
  }
  return {
    labels,
    alias,
    bot,
    chess,
    chessScore,
    faces,
    solved,
    inverse,
    twist,
    isSolved,
    scrambles,
    cube,
    cubeScore,
    pair,
    shape,
    field,
    drop,
    orbit, pulse, score,
  }
})()
