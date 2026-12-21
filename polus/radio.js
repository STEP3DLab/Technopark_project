// Local, procedural suit mix. All sound is generated on the device after a gesture.
let polarAudioOn = true
function suitAudio() {
  let ctx,
    out,
    bus,
    wet,
    buf,
    rolling,
    wind,
    motor = [],
    loud,
    score,
    drift,
    beat = 0,
    next = 0,
    breath = 0,
    on = polarAudioOn,
    muted = false,
    dead = false
  function amp(v, dest = bus) {
    const g = ctx.createGain()
    g.gain.value = v
    g.connect(dest)
    return g
  }
  function filter(hz, type = 'lowpass', q = 0.53) {
    const b = ctx.createBiquadFilter()
    b.type = type
    b.frequency.value = hz
    b.Q.value = q
    return b
  }
  function noise(hz, q = 1) {
    const g = ctx.createBufferSource(),
      b = filter(hz, 'bandpass', q)
    g.buffer = buf
    g.loop = true
    g.connect(b)
    return { g, b }
  }
  function osc(f, type = 'sine') {
    const o = ctx.createOscillator()
    o.type = type
    o.frequency.value = f
    return o
  }
  function shape(node, v, time, span, attack = 0.004, echo = 0, pan = 0) {
    let r = amp(0)
    if (pan && ctx.createStereoPanner) {
      let p = ctx.createStereoPanner()
      p.pan.value = pan
      node.connect(p)
      p.connect(r)
    } else node.connect(r)
    if (echo) r.connect(amp(echo, wet))
    r.gain.setValueAtTime(0.0001, time)
    r.gain.exponentialRampToValueAtTime(v, time + attack)
    r.gain.exponentialRampToValueAtTime(0.0001, time + span)
  }
  function tone(f, f2, v, span, delay = 0, type = 'sine', echo = 0, attack = 0.008, pan = 0) {
    const t = ctx.currentTime + delay,
      o = osc(f, type)
    o.frequency.exponentialRampToValueAtTime(f2, t + span)
    shape(o, v, t, span, attack, echo, pan)
    o.start(t)
    o.stop(t + span + 0.06)
  }
  function hiss(hz, v, span, q = 1, delay = 0, attack = 0.01, pan = 0) {
    const { g, b } = noise(hz, q),
      t = ctx.currentTime + delay
    shape(b, v, t, span, attack, 0, pan)
    g.start(t, Math.random() * 2)
    g.stop(t + span + 0.02)
  }
  function setup() {
    ctx = new (window.AudioContext || window.webkitAudioContext)()
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -15
    comp.knee.value = 16
    comp.ratio.value = 5
    comp.connect(ctx.destination)
    out = amp(0.73, comp)
    bus = amp(0.85, out)
    wet = ctx.createDelay(1)
    wet.delayTime.value = 0.305
    let fade = amp(0.38, wet),
      lp = filter(2350)
    wet.connect(lp)
    lp.connect(fade)
    lp.connect(out)
    buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    function bed(hz, v) {
      let { b, g } = noise(hz, 0.68)
      let a = amp(v)
      b.connect(a)
      g.start()
      return { b, a }
    }
    rolling = bed(127, 0)
    wind = bed(411, 0.024)
    drift = bed(66, 0.057)
    const low = filter(680)
    loud = amp(0)
    low.connect(loud)
    for (let [i, f] of [41, 82, 165, 307].entries()) {
      let o = osc(f, i === 1 ? 'triangle' : 'sine'),
        a = amp([0.39, 0.13, 0.07, 0.032][i], low)
      o.connect(a)
      o.start()
      motor.push(o)
    }
    next = ctx.currentTime + 0.6
    cue('link')
  }
  function unlock() {
    if (!on || muted || dead) return
    try {
      if (!ctx) setup()
      if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    } catch {
      on = false
    }
  }
  function cue(id, k = 1, pan = 0) {
    if (!ctx || !on || muted || dead) return
    switch (id) {
      case 'hydraulic':
        hiss(1184, 0.068 * k, 0.29, 1.33, 0.01, 0.035, pan)
        tone(120, 315, 0.039 * k, 0.27, 0, 'triangle', 0.09, 0.025, pan)
        tone(155, 65, 0.099 * k, 0.093, 0.26, 'sine', 0.13, 0.004, pan)
        break
      case 'descent':
        tone(92, 31, 0.21, 2.6, 0, 'triangle', 0.06, 0.5)
        hiss(318, 0.32, 2.69, 0.72, 0, 0.65, pan)
        hiss(1536, 0.17, 2.68, 0.71, 0.27, 1.3, -pan)
        break
      case 'online':
        tone(69, 55, 0.219, 2, 0, 'sine', 0.23, 0.16)
        ;[220, 329.63, 440, 554.37, 659.25, 880].forEach((f, i) =>
          tone(f * 0.993, f, 0.07, 2.21, 0.127 * i, 'sine', 0.42, 0.08, i % 2 ? 0.52 : -0.52),
        )
        hiss(1103, 0.098, 1.28, 0.81, 0, 0.18)
        break
      case 'sample':
      case 'guide':
        tone(554, 660, 0.055 * k, 0.147, 0, 'sine', 0.21, 0.011, pan)
        tone(831, 988, 0.04 * k, 0.25, 0.105, 'sine', 0.24, 0.012, pan)
        break
      case 'wheel':
        hiss(615, 0.094 * k, 0.162, 1.6, 0, 0.013, pan)
        tone(160, 84, 0.067 * k, 0.12, 0, 'triangle', 0, 0.013, pan)
        break
      case 'link':
        tone(75, 34, 0.3, 1.11)
        hiss(1700, 0.093, 0.15, 1.23)
        ;[391.995, 587.33, 783.99].forEach((f, i) => tone(f, f, 0.066, 0.6, 0.078 * i, 'sine', 0.46))
        break
      case 'step': {
        const j = 0.9 + 0.21 * Math.random()
        tone(129 * j, 43, 0.147 * k, 0.177, 0, 'sine', 0, 0.004, pan)
        hiss(158 * j, 0.51 * k, 0.228, 0.77, 0, 0.009, pan)
        hiss(1390 * j, 0.131 * k, 0.11, 0.68, 0.015, 0.006, pan)
        hiss(4360 * j, 0.047 * k, 0.137, 0.97, 0.047, 0.022, pan)
        tone(503 * j, 292 * j, 0.023 * k, 0.166, 0.038, 'triangle', 0, 0.018, pan)
        break
      }
      case 'land':
        tone(142, 32, 0.4, 0.39)
        hiss(147, 0.89, 0.48)
        hiss(1918, 0.19, 0.287, 0.44)
        tone(377, 227, 0.045, 0.16, 0.06, 'triangle')
        break
      case 'up':
        tone(84, 295, 0.099, 0.41, 0, 'triangle', 0.19)
        hiss(460, 0.28, 0.69, 0.6, 0, 0.047)
        hiss(2190, 0.057, 0.83, 1, 0.04, 0.11)
        break
      case 'door':
        tone(113, 47, 0.35, 0.24)
        hiss(1030, 0.22, 0.66, 0.56)
        tone(276, 768, 0.042, 0.58, 0.03, 'triangle')
        hiss(182, 0.72, 0.25, 0.92, 0.59)
        tone(106, 48, 0.34, 0.26, 0.6)
        break
      case 'start':
        tone(44, 148, 0.17, 0.79, 0, 'triangle')
        tone(472, 942, 0.053, 0.84, 0.055)
        tone(990, 990, 0.042, 0.39, 0.55)
        break
      case 'scan':
        tone(183, 1111, 0.09, 0.5, 0, 'sine', 0.2, 0.07)
        ;[329.63, 493.88, 659.26, 987.77].forEach((f, i) =>
          tone(f, f, 0.096, 0.85, 0.39 + i * 0.108, 'sine', 0.45),
        )
        break
      case 'hit':
        hiss(91, 0.72, 0.51, 0.55)
        tone(76, 27, 0.26, 0.35)
        break
      case 'ping':
        tone(640, 640, 0.093, 0.146, 0, 'sine', 0.21)
        tone(960, 960, 0.068, 0.26, 0.083, 'sine', 0.32)
        break
    }
  }
  function tick(speed, car, air, run) {
    if (!ctx || ctx.state !== 'running' || !on || muted || dead) return
    const t = ctx.currentTime,
      v = Math.min(speed / 14, 1)
    function follow(p, value, dt = 0.09) {
      p.setTargetAtTime(value, t, dt)
    }
    follow(loud.gain, car ? 0.13 + v * 0.36 : 0)
    follow(rolling.a.gain, car ? 0.56 * v : 0)
    follow(wind.a.gain, 0.016 + v * 0.069 + air * 0.043)
    follow(wind.b.frequency, 300 + 270 * v + Math.sin(t * 0.8) * 64)
    follow(drift.a.gain, 0.073 + 0.026 * Math.cos(t * 0.7))
    motor.forEach((m, i) =>
      follow(m.frequency, [42, 84.3, 167, 295][i] * (1 + v * 1.65) + 0.96 * Math.sin(6 * t + i)),
    )
    if (!car && t > breath) {
      const p = run ? 1.88 : 3.74
      hiss(762, run ? 0.068 : 0.032, p * 0.45, 1.18, 0, p * 0.128)
      hiss(482, run ? 0.113 : 0.047, p * 0.52, 0.84, p * 0.428, p * 0.111)
      breath = t + p
    }
    // A slowly evolving low string pad and muted navigation pulse.
    if (t > next) {
      const base = [73.416, 58.27, 87.307, 65.406][Math.floor(beat / 8) % 4]
      if (beat % 8 === 0) {
        for (let [i, m] of [1, 1.499, 2.003, 2.992].entries())
          tone(
            base * m,
            base * m * 1.004,
            [0.086, 0.04, 0.018, 0.015][i],
            8,
            0,
            'sine',
            0.25,
            1.37,
            i % 2 ? 0.35 : -0.35,
          )
      }
      if (beat % 2 === 0 || run || car) tone(103, 45, 0.046, 0.24)
      if (beat % 4 === 1 || beat % 8 === 4) {
        let f = base * (beat % 8 === 4 ? 6 : 4)
        tone(f, f, 0.028, 1.7, 0, 'sine', 0.41, 0.027)
      }
      next = t + 0.487
      beat++
    }
  }
  function pause(value) {
    muted = value
    if (!ctx || dead) return
    if (muted || !on) ctx.suspend().catch(() => {})
    else unlock()
  }
  function toggle() {
    on = !on
    polarAudioOn = on
    if (on) unlock()
    pause(muted)
    return on
  }
  function dispose() {
    dead = true
    if (ctx && ctx.state !== 'closed') {
      out.gain.setTargetAtTime(0, ctx.currentTime, 0.025)
      setTimeout(() => ctx.close().catch(() => {}), 150)
    }
  }
  return {
    unlock,
    cue,
    tick,
    toggle,
    pause,
    dispose,
    enabled: () => on,
    active: () => ctx?.state === 'running' && on,
  }
}
