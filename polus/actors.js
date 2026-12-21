// Articulated field suit and six-wheel polar carrier. Local -Z is the direction of travel.
const EVA = (() => {
  const T = THREE,
    { sin, cos, PI: pi, acos, atan2, hypot } = Math,
    tau = 2 * pi
  const rubber = '#151923',
    steel = '#525c65',
    silver = '#b5bfc4',
    foam = '#eeeadd',
    carbon = '#272e38',
    seal = '#0b1119',
    ash = '#7a8087',
    signal = '#ff5715'
  function mirrored(w, bronze = false) {
    const m = w.track(
      new T.ShaderMaterial({
        uniforms: {
          dusk: { value: 0 },
          env: { value: w.skyMap },
          tint: { value: new T.Color(bronze ? '#ffbd61' : '#67aecb') },
        },
        vertexShader: `varying vec3 norm,eye;void main(){
 vec4 pos=modelMatrix*vec4(position,1.);
 eye=normalize(pos.xyz-cameraPosition);
 norm=normalize(mat3(modelMatrix)*normal);
 gl_Position=projectionMatrix*viewMatrix*pos;}`,
        fragmentShader: `uniform sampler2D env;uniform float dusk;uniform vec3 tint;varying vec3 norm,eye;
 void main(){vec3 n=normalize(norm),e=normalize(eye);vec3 r=reflect(e,n);
 float u=atan(r.x,-r.z)/3.14159265+.632,v=clamp(.295+asin(r.y)*.78,.025,.999);
 vec3 col=texture2D(env,vec2(u,v)).rgb;
 float f=pow(clamp(1.-abs(dot(e,n)),0.,1.),3.);
 float sheen=pow(max(0.,dot(r,normalize(vec3(.38,.106,-.926)))),150.);
 float strip=1.-smoothstep(.0,.025,abs(r.y-.37));
 vec3 light=mix(vec3(1.,.71,.36),vec3(.34,.74,1.),dusk);
 col*=mix(vec3(1.),vec3(.085,.161,.303),dusk);
 col+=light*(.15*strip+sheen*2.)+vec3(.06,.173,.227)*f;
 gl_FragColor=vec4(tint*(col*(.23+.58*smoothstep(-.35,.14,r.y))+.016)+f*.49,1.);
 #include <colorspace_fragment>
 }`,
      }),
    )
    m.userData.keep = true
    return m
  }
  function pilot(w, a) {
    const { scene, mesh, box, group, ball, cyl, rod, hose, label, batch, paint, shade, gleam } = w
    const root = group(scene),
      hips = group(root),
      chest = group(hips),
      helmet = group(chest, 0, 0.735, -0.015),
      shadow = shade(scene, 0, 0, 0, 0.98, 0.84, 0.76)
    const color = colors[a.color],
      fabric = [foam, carbon, color][a.suit],
      trim = a.suit === 2 ? foam : color
    const lens = mirrored(w, true),
      led = paint('#acfaff', true),
      ind = paint('#ff6525', true)
    const limbs = []
    function padded(p, m, y, len, r1, r2, s = 1) {
      const pts = []
      for (let j = 0; j <= 16; j++) {
        const f = j / 16
        let r =
          (r1 * (1 - f) + r2 * f) * (j === 0 || j === 16 ? 0.77 : 1 + sin(f * pi) * 0.04 + 0.04 * sin(j * 2.1))
        pts.push(new T.Vector2(r, y - len * f))
      }
      const g = new T.LatheGeometry(pts.reverse(), 20)
      const o = mesh(p, g, m, 0, 0, 0)
      o.scale.z = s
    }
    ball(hips, carbon, 0, 0.027, 0, 0.206, 0.148, 0.155)
    padded(chest, fabric, 0.49, 0.47, 0.252, 0.191, 0.734)
    cyl(chest, carbon, 0, 0.091, 0, 0.211, 0.105, 'y', 1, 24).scale.z = 0.164
    cyl(chest, steel, 0, 0.127, 0, 0.218, 0.028, 'y', 1, 24).scale.z = 0.17
    box(chest, steel, 0, 0.081, -0.169, 0.155, 0.078, 0.041, 0.014)
    ball(chest, fabric, 0, 0.47, 0, 0.268, 0.134, 0.191)
    for (let [y, r, h, m] of [
      [0.54, 0.195, 0.062, seal],
      [0.58, 0.202, 0.038, silver],
      [0.608, 0.2, 0.021, trim],
      [0.62, 0.191, 0.04, carbon],
    ])
      cyl(chest, m, 0, y, 0, r, h, 'y', 1, 32)
    // Chest instrument cluster and harness
    box(chest, carbon, 0, 0.37, -0.16, 0.31, 0.21, 0.104, 0.038)
    box(chest, trim, 0, 0.378, -0.216, 0.284, 0.178, 0.041, 0.016)
    box(chest, seal, 0, 0.378, -0.24, 0.233, 0.105, 0.028, 0.018)
    label(chest, 0, 0.382, -0.255, 0.198, 0.059, 'ПОЛЮС  07', '#cffaff', '#122234', pi)
    box(chest, led, 0.04, 0.305, -0.237, 0.084, 0.009, 0.009)
    for (let side of [-1, 1]) {
      box(helmet, carbon, side * 0.162, 0.027, 0.124, 0.036, 0.149, 0.072, 0.014).rotation.y = side * 0.76
      box(helmet, trim, side * 0.16, 0.013, 0.135, 0.021, 0.096, 0.062, 0.01).rotation.y = side * 0.76
    }
    ball(helmet, fabric, 0, 0.025, 0.007, 0.215, 0.226, 0.217)
    ball(helmet, rubber, 0, 0.008, -0.047, 0.211, 0.196, 0.22)
    ball(helmet, lens, 0, 0.018, -0.066, 0.202, 0.177, 0.212)
    box(helmet, trim, 0, -0.124, 0.157, 0.274, 0.056, 0.081, 0.023)
    box(helmet, steel, 0, 0.017, 0.212, 0.133, 0.07, 0.036, 0.012)
    box(helmet, led, 0, 0.015, 0.234, 0.089, 0.008, 0.008)
    if (a.helmet === 2) box(helmet, carbon, 0, 0.174, -0.145, 0.37, 0.033, 0.177, 0.016).rotation.x = -0.13
    // Life support unit with rails, pressure tanks, baffles and status lights
    box(chest, seal, 0, 0.324, 0.184, 0.424, 0.561, 0.202, 0.058)
    box(chest, silver, 0, 0.348, 0.28, 0.378, 0.546, 0.134, 0.055)
    box(chest, carbon, 0, 0.342, 0.326, 0.337, 0.513, 0.083, 0.043)
    box(chest, fabric, 0, 0.374, 0.371, 0.312, 0.287, 0.043, 0.021)
    box(chest, trim, 0, 0.492, 0.394, 0.317, 0.055, 0.035, 0.012)
    box(chest, carbon, 0, 0.302, 0.395, 0.263, 0.123, 0.022, 0.008)
    for (let side of [-1, 1]) {
      for (let h of [0.228, 0.46]) cyl(chest, steel, 0.138 * side, h, 0.398, 0.012, 0.009, 'z', 1, 6)
      box(chest, carbon, 0.094 * side, 0.543, 0.374, 0.058, 0.031, 0.041, 0.006)
      hose(
        chest,
        rubber,
        [
          [side * 0.136, 0.54, 0.34],
          [side * 0.164, 0.62, 0.232],
          [side * 0.147, 0.611, 0.087],
        ],
        0.014,
      )
    }
    label(
      chest,
      0,
      0.4,
      0.399,
      0.265,
      0.066,
      'P — 0 7',
      a.suit === 1 ? '#f9fcff' : '#192431',
      a.suit === 1 ? '#212935' : '#e9ebdd',
    )
    for (let i = 0; i < 7; i++) box(chest, seal, 0, 0.258 + 0.014 * i, 0.409, 0.214, 0.006, 0.011)
    box(chest, ash, 0, 0.169, 0.36, 0.232, 0.091, 0.043, 0.012)
    for (let i = 0; i < 3; i++)
      box(chest, S.done[i] && !S.skipped[i] ? led : ind, -0.07 + i * 0.07, 0.166, 0.387, 0.047, 0.024, 0.016)
    box(chest, steel, 0, 0.056, 0.276, 0.38, 0.063, 0.121, 0.019)
    for (let s of [-1, 1]) {
      cyl(helmet, carbon, s * 0.193, 0.017, -0.022, 0.099, 0.066, 'x', 1, 32)
      cyl(helmet, trim, s * 0.229, 0.017, -0.022, 0.079, 0.016, 'x')
      cyl(helmet, steel, s * 0.245, 0.017, -0.022, 0.05, 0.021, 'x')
      if (a.helmet === 1 || (S.done[1] && !S.skipped[1])) {
        box(helmet, carbon, s * 0.191, 0.104, -0.089, 0.074, 0.062, 0.118, 0.018)
        box(helmet, led, s * 0.191, 0.104, -0.151, 0.054, 0.03, 0.013, 0.006)
      }
      for (let j = 0; j < 4; j++)
        box(helmet, steel, s * 0.134, 0.025 + j * 0.019, 0.15, 0.041, 0.01, 0.036).rotation.y = s * 0.67
      box(chest, carbon, 0.178 * s, 0.379, -0.13, 0.046, 0.368, 0.049, 0.014).rotation.z = -s * 0.106
      box(chest, trim, 0.213 * s, 0.11, 0.017, 0.093, 0.152, 0.182, 0.033)
      box(chest, steel, s * 0.155, 0.326, 0.4, 0.017, 0.18, 0.023)
      cyl(chest, seal, 0.204 * s, 0.313, 0.258, 0.054, 0.437)
      cyl(chest, trim, 0.204 * s, 0.34, 0.258, 0.053, 0.263)
      for (let y of [0.202, 0.47, 0.52]) cyl(chest, silver, 0.204 * s, y, 0.258, 0.057, 0.026)
      hose(
        chest,
        carbon,
        [
          [0.21 * s, 0.147, 0.237],
          [0.244 * s, 0.044, 0.18],
          [0.244 * s, 0.062, -0.064],
          [0.17 * s, 0.21, -0.154],
        ],
        0.021,
      )
      hose(
        chest,
        steel,
        [
          [s * 0.204, 0.509, 0.24],
          [s * 0.204, 0.606, 0.184],
          [s * 0.148, 0.642, 0.096],
        ],
        0.016,
      )
      const upper = group(chest, s * 0.274, 0.475, 0),
        fore = group(upper, 0, -0.309, 0)
      ball(upper, carbon, 0, -0.027, 0, 0.12, 0.116, 0.122)
      padded(upper, fabric, -0.04, 0.24, 0.107, 0.088)
      ball(upper, fabric, s * 0.018, -0.018, 0, 0.115, 0.108, 0.129)
      cyl(upper, trim, 0, -0.104, 0, 0.117, 0.059)
      cyl(upper, steel, 0, -0.148, 0, 0.113, 0.022)
      box(upper, carbon, s * 0.099, -0.197, 0, 0.025, 0.075, 0.116, 0.01)
      box(upper, s > 0 ? led : ind, s * 0.115, -0.195, 0, 0.008, 0.044, 0.062)
      ball(fore, carbon, 0, 0, 0, 0.089, 0.086, 0.09)
      padded(fore, fabric, -0.011, 0.222, 0.097, 0.076)
      for (let [y, r, h, m] of [
        [-0.203, 0.083, 0.024, trim],
        [-0.23, 0.083, 0.03, steel],
        [-0.255, 0.077, 0.031, rubber],
      ])
        cyl(fore, m, 0, y, 0, r, h)
      if (s < 0 || (S.done[0] && !S.skipped[0])) {
        box(fore, steel, 0.081 * s, -0.14, 0, 0.051, 0.118, 0.127, 0.021)
        box(fore, led, 0.109 * s, -0.14, 0, 0.013, 0.076, 0.09)
      }
      ball(fore, carbon, 0, -0.315, 0, 0.071, 0.093, 0.092)
      box(fore, fabric, s * 0.046, -0.3, 0.003, 0.059, 0.078, 0.139, 0.02)
      ball(fore, rubber, -s * 0.041, -0.299, -0.073, 0.035, 0.062, 0.034).rotation.x = 0.38
      for (let j = -1; j < 3; j++) ball(fore, rubber, 0, -0.365, 0.029 * j - 0.016, 0.043, 0.039, 0.018)
      const thigh = group(hips, s * 0.114, 0, 0),
        shin = group(thigh, 0, -0.442, 0),
        foot = group(shin, 0, -0.435, 0)
      ball(thigh, carbon, 0, -0.014, 0, 0.116, 0.126, 0.134)
      padded(thigh, fabric, -0.025, 0.34, 0.124, 0.099, 1.1)
      cyl(thigh, carbon, 0, -0.159, 0, 0.124, 0.037).scale.z = 0.138
      box(thigh, carbon, s * 0.099, -0.23, 0, 0.089, 0.184, 0.171, 0.03)
      box(thigh, fabric, s * 0.147, -0.239, 0, 0.041, 0.159, 0.152, 0.02)
      box(thigh, trim, s * 0.154, -0.194, 0, 0.038, 0.042, 0.168, 0.012)
      cyl(thigh, carbon, 0, -0.346, 0, 0.111, 0.036)
      ball(shin, rubber, 0, 0.016, 0, 0.114, 0.123, 0.121)
      box(shin, steel, 0, 0.01, -0.086, 0.189, 0.165, 0.101, 0.042)
      box(shin, trim, 0, 0.017, -0.132, 0.15, 0.118, 0.031, 0.015)
      padded(shin, fabric, -0.056, 0.286, 0.112, 0.086, 1.085)
      cyl(shin, trim, 0, -0.215, 0, 0.116, 0.051)
      cyl(shin, carbon, 0, -0.294, 0, 0.107, 0.04)
      box(shin, steel, 0, -0.146, -0.1, 0.127, 0.124, 0.036, 0.013)
      cyl(foot, rubber, 0, 0.048, 0, 0.108, 0.213)
      cyl(foot, steel, 0, 0.085, 0, 0.114, 0.026)
      box(foot, carbon, 0, -0.03, -0.061, 0.203, 0.149, 0.346, 0.063)
      box(foot, ash, 0, -0.035, -0.181, 0.211, 0.102, 0.142, 0.048)
      box(foot, rubber, 0, -0.106, -0.062, 0.213, 0.059, 0.376, 0.024)
      for (let k = -3; k <= 3; k++) box(foot, steel, 0, -0.131, k * 0.047 - 0.061, 0.199, 0.022, 0.025)
      for (let e of [upper, fore, thigh, shin, foot]) batch(e)
      limbs.push({ s, upper, fore, thigh, shin, foot })
    }
    if (S.done[2] && !S.skipped[2])
      for (let k = 0; k < 3; k++) box(chest, '#ffca54', 0.1, 0.464 - k * 0.018, 0.404, 0.068, 0.008, 0.008)
    if (S.done[0] && !S.skipped[0]) {
      box(chest, carbon, -0.189, 0.399, 0.385, 0.116, 0.212, 0.068, 0.024)
      for (let j = 0; j < 4; j++) box(chest, led, -0.189, 0.325 + j * 0.046, 0.422, 0.074, 0.019, 0.014)
    }
    if (S.done[1] && !S.skipped[1]) {
      rod(chest, ash, [0.19, 0.49, 0.272], [0.19, 0.978, 0.298], 0.014)
      cyl(chest, signal, 0.19, 0.973, 0.298, 0.026, 0.104)
      ball(chest, led, 0.19, 1.04, 0.298, 0.029)
      gleam(chest, 0.19, 1.04, 0.298, '#54ffed', 0.227)
    }
    if (S.done[2] && !S.skipped[2]) {
      for (let j = 0; j < 3; j++)
        for (let s of [-1, 1])
          box(
            chest,
            paint('#ffbe58', true),
            s * 0.049,
            0.29 + j * 0.041,
            0.425,
            0.117,
            0.021,
            0.011,
          ).rotation.z = s * 0.37
    }

    // EVA gait follows travelled distance. A contact interval and a return arc drive each leg.
    const aerial = group(chest, -0.179, 0.562, 0.267)
    cyl(aerial, carbon, 0, 0.071, 0, 0.018, 0.16)
    cyl(aerial, silver, 0, 0.261, 0, 0.007, 0.29)
    cyl(aerial, trim, 0, 0.431, 0, 0.015, 0.064)
    const tip = gleam(aerial, 0, 0.47, 0, '#ff945d', 0.155)
    for (const side of [-1, 1]) {
      box(helmet, trim, side * 0.141, 0.08, 0.159, 0.025, 0.113, 0.032, 0.009).rotation.y = side * 0.61
      box(chest, steel, side * 0.152, 0.325, 0.399, 0.019, 0.302, 0.018, 0.006)
      box(chest, led, side * 0.151, 0.428, 0.411, 0.011, 0.101, 0.012)
      for (let j = 0; j < 3; j++)
        box(helmet, carbon, side * 0.08, 0.077 + j * 0.019, 0.204 - j * 0.006, 0.063, 0.009, 0.013).rotation.y =
          side * 0.38
      for (let j = 0; j < 4; j++) box(chest, seal, side * 0.194, 0.28 + j * 0.034, 0.318, 0.041, 0.012, 0.022)
    }
    // The ice and life-support strips are readable even in low light.
    const pad = group(limbs[0].fore, -0.105, -0.137, -0.008)
    const wrist = gleam(pad, -0.025, 0.008, 0.007, '#51ddff', 0.36)
    const ring = mesh(pad, new T.TorusGeometry(0.108, 0.003, 5, 36), led, -0.054, 0.005, 0.01)
    ring.rotation.y = pi / 2
    const glint = gleam(helmet, 0.1, 0.107, -0.246, '#ffe9bd', 0.195)
    const ankles = limbs.map(() => new T.Vector3())
    batch(chest)
    batch(helmet)
    batch(hips)
    function pose(t, phase, move, air, impact, turn, drive = 0, inspect = 0, motion = {}) {
      const { bank = 0, vertical = 0, night = 0, terrain = false, brake = 0, calm = false } = motion
      const sprint = clamp((move - 0.465) / 0.535, 0, 1),
        stride = Math.min(1, move * 2.13)
      const onGround = 1 - air,
        walk = stride * onGround
      const breath = sin(t * 2.72)
      const launch = clamp(vertical / 3.08, 0, 1),
        descent = clamp(-vertical / 3.08, 0, 1)
      const tuck = air * (1 - 0.76 * descent)
      const crouch = 0.179 * impact + 0.133 * drive + 0.066 * brake
      const beat = sin(phase * 2 - 0.64)
      hips.position.y = 0.987 + 0.006 * breath + walk * (-0.052 - beat * (0.032 + 0.019 * sprint)) - crouch
      hips.position.x = walk * (0.044 - 0.016 * sprint) * sin(phase + 0.37)
      hips.rotation.set(0, 0.12 * walk * cos(phase - 0.44), -0.049 * bank - 0.021 * walk * sin(phase))
      chest.rotation.set(
        -0.025 -
          0.224 * move -
          0.34 * impact -
          0.238 * drive +
          0.019 * breath -
          0.12 * inspect -
          0.081 * tuck +
          0.145 * brake,
        -hips.rotation.y - 0.139 * walk * cos(phase - 0.69) - turn * 0.19 + inspect * 0.24,
        -0.04 * walk * cos(phase + 0.47) - 0.205 * bank,
      )
      helmet.rotation.set(
        0.029 + 0.174 * move - 0.038 * sin(t * 1.44) - 0.413 * inspect - 0.134 * impact - 0.11 * descent * air,
        -0.65 * (hips.rotation.y + chest.rotation.y) - turn * 0.47 + 0.054 * sin(t * 0.78) + 0.353 * inspect,
        0.078 * bank + 0.026 * walk * cos(phase),
      )
      tip.material.opacity = 0.64 + 0.3 * cos(t * 5)
      aerial.rotation.x =
        0.054 * walk * sin(phase * 2 - 1.31) + 0.242 * impact + 0.161 * move + 0.14 * air * descent
      aerial.rotation.z = 0.126 * bank + 0.05 * walk * cos(phase - 0.61)
      wrist.material.opacity = 0.12 + inspect * 0.84
      ring.visible = inspect > 0.39 && !calm
      ring.scale.setScalar(inspect * (0.9 + 0.1 * cos(t * 9)))
      glint.material.opacity = 0.2 + night * 0.4 + Math.pow(Math.max(0, cos(t * 0.81)), 12) * 0.4
      lens.uniforms.dusk.value = night
      const yaw = -root.rotation.y,
        cy = cos(yaw),
        sy = sin(yaw)
      const floor = Basin.ground(root.position.x, root.position.z)
      let grounded = hips.position.y
      for (const [index, { s }] of limbs.entries()) {
        const p = (((phase / tau + (s > 0 ? 0.5 : 0)) % 1) + 1) % 1
        const length = 1.75 + move * 1.31,
          stance = (0.715 + sprint * 0.075) / length
        const swing = clamp((p - stance) / (1 - stance), 0, 1)
        const lift = sin(pi * swing)
        let f = walk * length * (p < stance ? stance * 0.5 - p : -0.5 * stance * cos(pi * swing))
        let h = lift * walk * (0.167 + 0.193 * sprint) * (1 + 0.22 * cos(pi * swing))
        f +=
          air * (s > 0 ? 0.324 - 0.164 * descent : -0.231 + 0.208 * descent) + drive * (s > 0 ? 0.198 : -0.16)
        h += tuck * (s > 0 ? 0.354 : 0.205) + drive * (s > 0 ? 0.278 : 0)
        const at = ankles[index]
        const x = root.position.x + cy * s * 0.15 + sy * f,
          z = root.position.z + sy * s * 0.15 - cy * f
        const offset = terrain ? clamp(Basin.ground(x, z) - floor, -0.128, 0.128) * onGround : 0
        const slope = terrain
          ? clamp(
              atan2(
                Basin.ground(x + sy * 0.135, z - cy * 0.135) - Basin.ground(x - sy * 0.135, z + cy * 0.135),
                0.27,
              ),
              -0.31,
              0.31,
            )
          : 0
        const toe = lift * walk * (0.38 + 0.46 * sprint) * (0.63 + 0.45 * cos(pi * swing))
        at.set(f, 0.147 + h + offset + 0.036 * toe, slope * onGround - toe - air * (0.18 + launch * 0.29))
        if (air < 0.02) grounded = Math.min(grounded, at.y + Math.sqrt(Math.max(0.1, 0.873 ** 2 - f * f)))
      }
      hips.position.y = grounded
      for (const [index, { s, upper, fore, thigh, shin, foot }] of limbs.entries()) {
        const ankle = ankles[index],
          f = ankle.x,
          d = hips.position.y - ankle.y
        // Analytic two-link solution uses the actual lengths of thigh and shin.
        const a = 0.442,
          b = 0.435,
          r = clamp(hypot(f, d), 0.15, a + b - 0.0001)
        const hip = atan2(f, d) + acos(clamp((r * r + a * a - b * b) / (2 * a * r), -1, 1))
        const knee = acos(clamp((r * r - a * a - b * b) / (2 * a * b), -1, 1))
        const spread = s * (0.069 - 0.041 * walk + 0.101 * air + 0.108 * impact)
        thigh.rotation.set(hip, 0, spread)
        shin.rotation.x = -knee
        foot.rotation.set(ankle.z - hip + knee, 0, -spread)
        const pump = s * cos(phase - 0.842) * walk
        upper.rotation.set(
          -0.013 -
            0.323 * move +
            pump * (0.611 + 0.343 * sprint) -
            air * (0.203 + s * 0.272) -
            drive * 0.32 +
            0.29 * impact,
          -s * (0.19 * walk + 0.143 * air) - 0.165 * bank,
          s *
            (0.131 +
              0.095 * move +
              air * (0.88 - 0.27 * launch) +
              0.29 * impact +
              0.061 * breath * (1 - stride)) +
            0.129 * bank,
        )
        fore.rotation.set(
          0.256 + move * 0.905 + 0.19 * pump + 0.053 * sin(t * 2.22) - air * 0.232 + 0.35 * drive,
          0,
          -s * 0.155 * walk,
        )
        if (s < 0) {
          upper.rotation.x += 0.535 * inspect + 0.794 * drive
          fore.rotation.x += 1.058 * inspect
          fore.rotation.z += 0.998 * inspect
          upper.rotation.z += 0.19 * inspect
        }
      }
      shadow.position.set(root.position.x, floor + 0.044, root.position.z)
      shadow.material.opacity = 0.74 - air * 0.61
      shadow.visible = root.visible
    }
    return { root, pose, shadow, helmet, pad, limbs, hips, chest }
  }

  function vehicle(w) {
    const { scene, group, box, ball, rod, hose, cyl, batch, paint, gleam, shade, label } = w
    const root = group(scene),
      body = group(root),
      guards = group(body),
      treads = [],
      doors = [],
      lights = [],
      tyre = '#17191e',
      painted = '#e85f23'
    shade(root, 0, 0.054, 0, 5.58, 7.2, 0.94)
    const glass = mirrored(w)
    box(body, rubber, 0, 0.8, 0, 2.16, 0.57, 4.35, 0.21)
    box(body, steel, 0, 1.14, 0, 2.41, 0.54, 4.28, 0.21)
    box(body, foam, 0, 1.33, 0, 2.38, 0.45, 4.16, 0.17)
    box(body, carbon, 0, 1.87, -0.75, 2.15, 1.02, 2.38, 0.32)
    box(body, glass, 0, 1.949, -1.78, 1.947, 0.771, 0.2, 0.097).rotation.x = 0.41
    box(body, painted, 0, 2.345, -0.58, 2.29, 0.154, 2.29, 0.073)
    box(body, foam, 0, 2.43, -0.63, 2.08, 0.101, 1.956, 0.05)
    box(body, rubber, 0, 2.48, -1.451, 1.83, 0.144, 0.18, 0.035)
    box(body, paint('#fcffef', true), 0, 2.48, -1.548, 1.673, 0.065, 0.03)
    box(body, painted, 0, 1.345, -2.096, 2.32, 0.23, 0.09)
    box(body, rubber, 0, 0.78, -2.26, 2.46, 0.31, 0.26, 0.08)
    box(body, carbon, 0, 1.12, -2.17, 1.06, 0.338, 0.071, 0.03)
    for (let i = 0; i < 5; i++) box(body, ash, 0, 0.988 + i * 0.059, -2.217, 0.942, 0.018, 0.047)
    for (let i = 0; i < 8; i++) box(body, ash, -0.742 + i * 0.212, 2.5, -0.59, 0.045, 0.042, 1.387)
    for (let s of [-1, 1]) {
      box(body, rubber, s * 0.826, 2.528, -0.514, 0.072, 0.096, 1.654)
      rod(body, steel, [s * 1.033, 1.334, 1.7], [s * 1.033, 2.21, 1.417], 0.04)
      box(body, carbon, s * 0.984, 1.68, 1.876, 0.187, 0.62, 0.15, 0.05)
      box(body, paint('#ff5611', true), s * 0.984, 1.681, 1.954, 0.081, 0.285, 0.024)
      box(body, steel, s * 0.73, 0.9, 2.228, 0.06, 0.62, 0.094)
      box(body, ash, s * 0.73, 0.54, 2.228, 0.31, 0.169, 0.147, 0.039)
      for (let j = 0; j < 5; j++) box(body, steel, s * 0.348, 1.623 + j * 0.051, 1.923, 0.194, 0.019, 0.028)
      for (let j = 0; j < 6; j++) box(body, steel, s * 0.885, 1.987, -1.42 + j * 0.293, 0.054, 0.051, 0.237)
    }
    box(body, carbon, 0, 1.66, 1.17, 2.142, 0.474, 1.47, 0.067)
    box(body, painted, 0, 1.88, 1.21, 2.167, 0.18, 1.44, 0.09)
    label(body, 0, 1.34, 2.106, 1.014, 0.234, 'РГСУ  /  07')
    label(body, 0, 1.686, 1.92, 1.014, 0.214, 'POLAR  6×6', '#d8e2e0', '#262a32')
    for (let i = -5; i <= 5; i++) box(body, steel, i * 0.182, 1.08, 2.164, 0.091, 0.19, 0.07)
    for (let s of [-1, 1]) {
      box(body, rubber, s * 0.952, 1.64, 0.61, 0.228, 0.511, 1.47, 0.043)
      const door = group(body, s * 1.035, 1.47, -1.531)
      doors.push({ s, door })
      box(door, glass, s * 0.044, 0.401, 0.853, 0.098, 0.74, 1.603, 0.044)
      box(door, foam, s * 0.05, -0.074, 0.851, 0.182, 0.414, 1.653, 0.07)
      box(door, painted, s * 0.146, 0.018, 0.847, 0.037, 0.121, 1.621)
      for (let z of [0.045, 1.66]) box(door, foam, s * 0.028, 0.398, z, 0.106, 0.802, 0.077)
      box(door, steel, s * 0.193, 0.451, 0.139, 0.27, 0.183, 0.189, 0.064)
      label(door, s * 0.154, -0.124, 1.091, 0.549, 0.158, 'P  /  07', '#f5edce', '#101928', (s * pi) / 2)
      batch(door)
      box(body, rubber, s * 0.817, 1.194, -2.15, 0.526, 0.301, 0.132, 0.044)
      box(body, paint('#fffadc', true), s * 0.817, 1.182, -2.221, 0.436, 0.133, 0.044, 0.02)
      lights.push(gleam(body, s * 0.817, 1.182, -2.271, '#fff4d7', 1.84))
      box(body, steel, s * 0.91, 1.25, 2.147, 0.357, 0.417, 0.134, 0.04)
      box(body, paint('#ff3812', true), s * 0.91, 1.25, 2.23, 0.257, 0.22, 0.036)
      lights.push(gleam(body, s * 0.91, 1.25, 2.315, '#ff4911', 1.3))
      box(body, steel, s * 1.021, 2.006, 1.292, 0.116, 0.13, 1.328)
      cyl(body, silver, s * 0.689, 2.062, 1.198, 0.131, 1.396, 'z')
      rod(body, steel, [s * 1.16, 0.792, -2.14], [s * 1.16, 0.792, 2.14], 0.108)
      for (let i = -1; i <= 1; i++) {
        let z = i * 1.551,
          x = s * 1.206
        const hub = group(root, x, 0.575, z),
          t = group(hub)
        treads.push({ hub, t, i, s })
        cyl(t, tyre, 0, 0, 0, 0.537, 0.562, 'x', 1, 32)
        for (let j = 0; j < 26; j++) {
          const a = (j * tau) / 26
          const r = box(t, rubber, 0, 0.534 * cos(a), 0.534 * sin(a), 0.594, 0.078, 0.092)
          r.rotation.order = 'XYZ'
          r.rotation.x = a
          r.rotation.y = 0.176 * (j % 2 ? 1 : -1)
        }
        cyl(t, steel, s * 0.303, 0, 0, 0.363, 0.084, 'x', 1, 24)
        cyl(t, carbon, s * 0.35, 0, 0, 0.309, 0.064, 'x')
        cyl(t, painted, s * 0.396, 0, 0, 0.162, 0.083, 'x')
        for (let j = 0; j < 8; j++)
          cyl(
            t,
            silver,
            s * 0.394,
            0.264 * cos((j * pi) / 4),
            0.264 * sin((j * pi) / 4),
            0.034,
            0.039,
            'x',
            1,
            6,
          )
        batch(t)
        box(guards, carbon, x, 1.226, z, 0.662, 0.103, 1.24, 0.048)
        box(guards, foam, x, 1.323, z, 0.708, 0.135, 1.22, 0.063)
        box(guards, painted, x + s * 0.354, 1.322, z, 0.02, 0.065, 0.95)
      }
    }
    rod(body, rubber, [0.89, 1.78, 0.552], [0.89, 3.155, 0.768], 0.02)
    cyl(body, signal, 0.89, 3.121, 0.768, 0.023, 0.116)
    batch(guards)
    batch(body)
    function animate(step, turn, doorAmt, accel, t) {
      for (let { t, hub, i } of treads) {
        hub.rotation.y = i * turn * 0.325
        t.rotation.x -= step / (hub.position.y || 0.574)
      }
      for (let { s, door } of doors) door.rotation.y = s * doorAmt * 1.07
      body.rotation.z = 0.04 * turn
      body.rotation.x = 0.027 * accel
      lights.forEach((l, i) => (l.material.opacity = i % 2 ? (accel < 0 ? 1 : 0.56) : 0.76))
    }
    return { root, animate, body, treads, guards }
  }
  return { pilot, vehicle }
})()
