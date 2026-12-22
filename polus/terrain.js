// Polar basin. One scene unit is one metre. North points down the negative Z axis.
const Basin = (() => {
  const T = THREE,
    V = (...a) => new T.Vector3(...a),
    pi = Math.PI,
    tau = 2 * pi,
    { cos, sin, sqrt, hypot } = Math
  const sites = [
    [-36, -14, '#ff8b47', 'М', 'МОБОТ'],
    [0, -48, '#75e8ff', '01', 'МАТЕМАТИКА'],
    [36, -14, '#c9a5ff', '02', 'ДИЗАЙН'],
  ]
  const surveys = [
    [-15, 6],
    [16, -24],
    [6, 33],
  ]
  const lanes = [
    [0, 33, 0, 0],
    ...[...sites].map(([x, z]) => [0, 0, x, z]),
    [-36, -14, 0, -48],
    [0, -48, 36, -14],
    [2.44, 11.6, 34, 5],
    [0, 0, -11.6, -7.7],
    [0, 16, -7.6, 21.9],
  ]
  function seg(x, z, [a, b, c, d]) {
    let u = c - a,
      v = d - b,
      f = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v), 0, 1)
    return hypot(x - a - f * u, z - b - f * v)
  }
  const dist = (x, z) => Math.min(...lanes.map((l) => seg(x, z, l)))
  const smooth = (v) => v * v * (3 - 2 * v)
  const rise = (x, z) =>
    0.23 * sin(0.114 * x + 0.18 * z) + 0.29 * cos(z * 0.17 - x * 0.065) + 0.17 * sin(0.22 * x + 0.045 * z)
  function ground(x, z) {
    const f = smooth(clamp((dist(x, z) - 4) / 7, 0, 1)),
      rim = clamp((hypot(x, z) - 57) / 38, 0, 1)
    return (
      rise(x, z) +
      f * (sin(0.37 * x) * sin(0.31 * z) * 0.25 + sin(0.63 * z - x * 0.2) * 0.11 + 0.15) +
      rim * rim * (3 + 1.1 * sin(x * 0.14) + 1.2 * sin(z * 0.4) + 0.45 * cos(z * 0.6 + x * 0.6))
    )
  }
  function build(renderer, tex, small, indoors = false) {
    const scene = new T.Scene(),
      cam = new T.PerspectiveCamera(58, 1, 0.055, 520)
    let seed = 4671
    function rand() {
      seed = (1664525 * seed + 1013904223) >>> 0
      return seed / 4294967296
    }
    const obstacles = [],
      rotors = [],
      lamps = [],
      geo = new Map(),
      mats = new Map(),
      owned = new Set()
    const track = (o) => (owned.add(o), o)
    function link(p, o, x = 0, y = 0, z = 0) {
      o.position.set(x, y, z)
      p.add(o)
      return o
    }
    const group = (p, ...args) => link(p, new T.Group(), ...args)
    const geometry = (k, fn) => {
      if (!geo.has(k)) geo.set(k, track(fn()))
      return geo.get(k)
    }
    const paint = (color, glow = false) => {
      if (color.isMaterial) return color
      const key = color + ':' + glow
      if (!mats.has(key))
        mats.set(
          key,
          track(
            glow
              ? new T.MeshBasicMaterial({ color })
              : new T.MeshPhongMaterial({ color, shininess: 29, specular: 0x303442 }),
          ),
        )
      return mats.get(key)
    }
    function mesh(p, g, m, x, y, z) {
      const o = link(p, new T.Mesh(track(g), paint(m)), x, y, z)
      o.castShadow = o.receiveShadow = true
      return o
    }
    function box(p, m, x, y, z, w, h, d, r = 0) {
      const o = mesh(
        p,
        geometry(r ? ['bevel', w, h, d, r].join() : 'cube', () =>
          r ? new T.RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(),
        ),
        m,
        x,
        y,
        z,
      )
      if (!r) o.scale.set(w, h, d)
      return o
    }
    function ball(p, m, x, y, z, w, h = w, d = w) {
      const o = mesh(
        p,
        geometry('orb', () => new T.SphereGeometry(1, 18, 12)),
        m,
        x,
        y,
        z,
      )
      o.scale.set(w, h, d)
      return o
    }
    function cyl(p, m, x, y, z, r, h, ax = 'y', top = 1, n = 16) {
      const o = mesh(
        p,
        geometry(['c', top, n].join(), () => new T.CylinderGeometry(top, 1, 1, n)),
        m,
        x,
        y,
        z,
      )
      o.scale.set(r, h, r)
      if (ax === 'z') o.rotation.x = pi / 2
      if (ax === 'x') o.rotation.z = -pi / 2
      return o
    }
    function rod(p, m, a, b, r, n = 8) {
      let delta = V(...b).sub(V(...a)),
        mid = V(...a).addScaledVector(delta, 0.5)
      const o = cyl(p, m, mid.x, mid.y, mid.z, r, delta.length(), 'y', 1, n)
      o.quaternion.setFromUnitVectors(V(0, 1, 0), delta.normalize())
      return o
    }
    function hose(p, m, pts, r) {
      return mesh(p, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((t) => V(...t))), 24, r, 8), m, 0, 0, 0)
    }
    function texture(w, h, draw) {
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      draw(c.getContext('2d'), w, h)
      const map = track(new T.CanvasTexture(c))
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 4
      return map
    }
    function plate(p, x, y, z, w, h, map, angle = 0) {
      const m = track(
        new T.MeshBasicMaterial({
          map,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          side: T.DoubleSide,
        }),
      )
      const o = mesh(
        p,
        geometry('plane', () => new T.PlaneGeometry()),
        m,
        x,
        y,
        z,
      )
      o.rotation.y = angle
      o.scale.set(w, h, 1)
      o.castShadow = false
      return o
    }
    function label(p, x, y, z, w, h, txt, ink = '#ffffff', base = '#10202b', angle = 0) {
      const key = [txt, ink, base].join()
      if (!mats.has(key))
        mats.set(
          key,
          texture(512, 128, (g, W, H) => {
            g.fillStyle = base
            g.fillRect(0, 0, W, H)
            g.fillStyle = ink
            g.textAlign = 'center'
            g.textBaseline = 'middle'
            g.font = '900 ' + Math.min(98, Math.floor(820 / txt.length)) + 'px Arial'
            g.fillText(txt, W / 2, H / 2 + 5, 485)
          }),
        )
      return plate(p, x, y, z, w, h, mats.get(key), angle)
    }
    // Collapse fixed parts within one articulated segment into a single vertex-coloured draw call.
    const composite = track(new T.MeshPhongMaterial({ vertexColors: true, shininess: 28, specular: 0x24252a }))
    const lit = track(new T.MeshBasicMaterial({ vertexColors: true }))
    function batch(p) {
      const nodes = [...p.children].filter(
        (o) =>
          o.isMesh &&
          !o.material.map &&
          !o.material.userData.keep &&
          !o.material.transparent &&
          !o.isInstancedMesh,
      )
      for (const glow of [false, true]) {
        const set = nodes.filter((n) => !!n.material.isMeshBasicMaterial === glow)
        if (!set.length) continue
        const pts = [],
          normals = [],
          cs = [],
          indices = [],
          v = V(),
          nm = new T.Matrix3()
        for (let o of set) {
          o.updateMatrix()
          nm.getNormalMatrix(o.matrix)
          const g = o.geometry,
            pos = g.getAttribute('position'),
            normal = g.getAttribute('normal'),
            base = pts.length / 3,
            c = o.material.color
          for (let j = 0; j < pos.count; j++) {
            v.fromBufferAttribute(pos, j).applyMatrix4(o.matrix)
            pts.push(v.x, v.y, v.z)
            v.fromBufferAttribute(normal, j).applyNormalMatrix(nm)
            normals.push(v.x, v.y, v.z)
            cs.push(c.r, c.g, c.b)
          }
          if (g.index) for (let j = 0; j < g.index.count; j++) indices.push(base + g.index.array[j])
          else for (let j = 0; j < pos.count; j++) indices.push(base + j)
          o.removeFromParent()
        }
        const g = new T.BufferGeometry()
        for (let [a, values] of [
          ['position', pts],
          ['normal', normals],
          ['color', cs],
        ])
          g.setAttribute(a, new T.Float32BufferAttribute(values, 3))
        g.setIndex(indices)
        const o = mesh(p, g, glow ? lit : composite, 0, 0, 0)
        o.castShadow = !glow
      }
    }
    const halo = texture(128, 128, (g, w, h) => {
      let f = g.createRadialGradient(64, 64, 0, 64, 64, 64)
      for (let [r, v] of [
        [0, 1],
        [0.07, 0.88],
        [0.23, 0.29],
        [0.53, 0.09],
        [1, 0],
      ])
        f.addColorStop(r, 'rgba(255,255,255,' + v + ')')
      g.fillStyle = f
      g.fillRect(0, 0, w, h)
    })
    function gleam(p, x, y, z, color, r) {
      const m = track(
        new T.SpriteMaterial({
          map: halo,
          blending: T.AdditiveBlending,
          color,
          transparent: true,
          depthWrite: false,
          fog: false,
          opacity: 0.9,
        }),
      )
      const o = link(p, new T.Sprite(m), x, y, z)
      o.scale.setScalar(r)
      return o
    }
    const occlusion = texture(128, 128, (g, w, h) => {
      let f = g.createRadialGradient(64, 64, 0, 64, 64, 64)
      f.addColorStop(0, '#000')
      f.addColorStop(0.45, '#000c')
      f.addColorStop(1, '#0000')
      g.fillStyle = f
      g.fillRect(0, 0, w, h)
    })
    function shade(p, x, y, z, w, d, a = 0.61) {
      const o = plate(p, x, y, z, w, d, occlusion)
      o.rotation.x = -pi / 2
      o.material.opacity = a
      return o
    }
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = small ? T.BasicShadowMap : T.PCFSoftShadowMap
    scene.fog = new T.FogExp2(0xffcbaf, 0.0115)
    const sun = link(scene, new T.DirectionalLight(0xffd8a9, 4.52), 25, 28, -40)
    scene.add(sun.target)
    sun.castShadow = true
    const dir = V(28, 26, -45)
    const span = small ? 22 : 33
    Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 125 })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.mapSize.setScalar(small ? 768 : 1536)
    sun.shadow.bias = -0.00032
    sun.shadow.normalBias = 0.025
    sun.shadow.radius = 2
    const skyFill = new T.HemisphereLight(0xbdd8ff, 0xcf9888, 1.42)
    scene.add(skyFill)
    const rimLight = link(scene, new T.DirectionalLight(0xe0efff, 0.59), -5, 3, 7)
    const skyMap = track(tex[0]),
      dirt = track(tex[1])
    for (let m of [skyMap, dirt]) {
      m.colorSpace = T.SRGBColorSpace
      m.wrapS = m.wrapT = T.MirroredRepeatWrapping
      m.needsUpdate = true
    }
    dirt.anisotropy = small ? 1 : 3
    // Texture coordinates live in the rigid part's local frame so the material follows the joints.
    composite.onBeforeCompile = (shader) => {
      shader.uniforms.wear = { value: dirt }
      shader.vertexShader =
        'varying vec3 vSurface;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
     vSurface=position;`,
        )
      shader.fragmentShader =
        'varying vec3 vSurface;uniform sampler2D wear;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
    vec2 uvw=vec2(vSurface.x+vSurface.z*.55,vSurface.y+vSurface.z*.78);
    vec3 grit=texture2D(wear,uvw*.56).rgb;
    float dust=smoothstep(.11,.615,grit.r);
    float rim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.4);
    float occlusion=.73+.27*smoothstep(-.45,.5,normal.y);
    outgoingLight=outgoingLight*occlusion*(.86+grit.g*.64)+vec3(.51,.35,.225)*dust*.068;
    outgoingLight+=vec3(1.,.74,.43)*rim*clamp(normal.x*.8+normal.y*.61+.21,0.,1.)*.54;
    #include <opaque_fragment>`,
        )
    }
    const sky = mesh(
      scene,
      new T.SphereGeometry(370, 48, 24),
      track(
        new T.ShaderMaterial({
          side: T.BackSide,
          depthWrite: false,
          uniforms: {
            photo: { value: skyMap },
            clock: { value: 0 },
            energy: { value: 0 },
            night: { value: 0 },
            grain: { value: dirt },
          },
          vertexShader:
            'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader: `uniform sampler2D photo,grain;uniform float clock,energy,night; varying vec3 v;
     float starNoise(vec2 p){
       vec3 q=fract(p.xyx*vec3(.11369,.13787,.19647));
       q+=dot(q,q.yzx+19.19);
       return fract((q.x+q.y)*q.z);
     }
     float stars(vec2 p){
       vec2 uv=fract(p)-.5;float key=starNoise(floor(p));
       return step(.89,key)*(.26+.74*key)*(1.-smoothstep(.01,.135,length(uv+vec2(fract(key*152.),fract(key*387.))*.5-.25)));
     }

     void main(){vec3 d=normalize(v);float h=asin(d.y);
      float az=atan(d.x,-d.z);float u=.632+az/3.14159265;
      float t=.285+h*.93;
      vec3 col=texture2D(photo,vec2(u,clamp(t,.004,.998))).rgb;
      col=mix(col,vec3(.006,.018,.046),smoothstep(.53,.92,h));
      float a=max(0.,dot(d,normalize(vec3(.38,.106,-.926))));
      col+=vec3(.98,.42,.13)*pow(a,40.)*.2;
      vec2 wind=d.xz/(.22+max(.0,d.y))*.11+vec2(.003*clock,.0);
      float dust=texture2D(grain,wind).r*.7+texture2D(grain,wind*2.3+clock*.00081).r*.3;
      float cloud=smoothstep(.17,.52,dust)*smoothstep(.012,.17,h)*(1.-smoothstep(.15,.63,h));
      col=mix(col,vec3(.87,.42,.212),cloud*(.19-.13*energy));
      col+=vec3(1.,.71,.46)*(.112*pow(a,120.)+.51*pow(a,1330.)+2.4*pow(a,28000.));
      float duskRay=pow(a,4.)*(1.-smoothstep(.03,.62,h));
      float scatter=texture2D(grain,wind*1.38+vec2(clock*.0018,.2)).r;
      col+=vec3(1.,.51,.29)*duskRay*(.061+.145*scatter);
      col+=vec3(.44,.64,.9)*pow(a,1200.)*.29;
      if(night>.001){
        float horizon=smoothstep(.048,.27,h);
        vec2 polar=d.xz/(1.+max(.0,d.y));
        float sparkle=stars(polar*183.)*.67+stars(polar*309.)*.41;
        float band=exp(-abs(dot(d,normalize(vec3(.38,.4,.69))))*12.);
        vec3 skyBlue=mix(vec3(.046,.07,.15),vec3(.002,.005,.025),smoothstep(.05,.78,h));
        vec3 twilight=col*vec3(.025,.059,.142)+vec3(.003,.009,.022);
        vec3 evening=mix(twilight,skyBlue,horizon*.97);
        evening+=horizon*(vec3(.24,.51,.96)*band*dust*.33+vec3(.8,.91,1.)*sparkle);
        evening+=vec3(.16,.046,.04)*exp(-abs(h-.082)*14.)*pow(a,4.);
        col=mix(col,evening,night);
      }
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
     }`,
        }),
      ),
      0,
      0,
      0,
    )
    sky.castShadow = false
    sky.renderOrder = -9
    sky.frustumCulled = false
    if (indoors)
      return {
        scene,
        cam,
        mesh,
        track,
        group,
        paint,
        box,
        ball,
        rod,
        cyl,
        hose,
        label,
        plate,
        texture,
        shade,
        gleam,
        batch,
        dispose,
        halo,
        skyMap,
        sky,
        sun,
        rand,
      }
    const segments = small ? 142 : 207
    const field = track(new T.PlaneGeometry(248, 248, segments, segments))
    field.rotateX(-pi / 2)
    const ct = [],
      pos = field.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        z = pos.getZ(i),
        h = ground(x, z),
        r = dist(x, z)
      pos.setY(i, h)
      const c = new T.Color('#d5d7dc').lerp(new T.Color('#fff6f5'), clamp((r - 3.6) / 2, 0, 1))
      c.multiplyScalar(0.92 + 0.1 * cos(z + x * 0.28) + 0.14 * sin(0.63 * z - 0.47 * x))
      ct.push(c.r, c.g, c.b)
      field.attributes.uv.setXY(i, x / 5, z / 5)
    }
    field.setAttribute('color', new T.Float32BufferAttribute(ct, 3))
    field.computeVertexNormals()
    const landMat = track(
      new T.MeshPhongMaterial({
        map: dirt,
        vertexColors: true,
        shininess: 9,
        specular: 0x190f0a,
        bumpMap: small ? null : dirt,
        bumpScale: 0.024,
      }),
    )
    landMat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
    vec3 layer=texture2D(map,vMapUv).rgb;
    vec3 detail=texture2D(map,mat2(.54,-.84,.84,.54)*vMapUv*3.1).rgb;
    vec3 fat=texture2D(map,vMapUv*.238).rgb;
    vec3 mixAlbedo=(layer*.76+detail*.44)*(vec3(.63)+fat*1.18);
    float frost=smoothstep(.22,.56,fat.r+layer.g*.48);
    vec2 basin=vMapUv*5.;
    float ridges=sin(5.8*basin.x-4.3*basin.y+6.*fat.r+sin(.78*basin.x+.14*basin.y));
    float ripple=mix(.91,1.06,.5+.5*ridges);
    vec3 soil=mixAlbedo*vec3(1.22,.89,.69)*ripple;
    diffuseColor.rgb*=mix(soil,mixAlbedo.bbb*vec3(1.26,1.54,1.91)+.16,frost*.52);
   `,
      )
    }
    const land = mesh(scene, field, landMat, 0, 0, 0)
    land.castShadow = false
    // Rut strips follow the height field. No baked roadway intersections.
    const tread = texture(256, 256, (g, w, h) => {
      g.fillStyle = '#39232599'
      g.fillRect(0, 0, w, h)
      for (let i = -1; i < 9; i++) {
        g.fillStyle = '#2a1b178c'
        g.beginPath()
        g.moveTo(0, i * 32)
        g.lineTo(128, i * 32 + 12)
        g.lineTo(256, i * 32)
        g.lineTo(256, i * 32 + 11)
        g.lineTo(128, i * 32 + 23)
        g.lineTo(0, i * 32 + 11)
        g.fill()
      }
      for (let i = 0; i < 2100; i++) g.clearRect(rand() * w, rand() * h, rand() * 9, rand() * 4)
    })
    tread.wrapT = T.RepeatWrapping
    function ribbon(a, b, c, d, offset, width, map) {
      const len = hypot(c - a, d - b),
        dx = (c - a) / len,
        dz = (d - b) / len,
        n = Math.ceil(len * 2)
      const geo = new T.PlaneGeometry(1, 1, 1, n)
      for (let i = 0; i <= n; i++)
        for (let j = 0; j < 2; j++) {
          let f = i / n,
            s = offset + (j - 0.5) * width + 0.085 * sin(f * 7),
            x = a + dx * f * len - dz * s,
            z = b + dz * f * len + dx * s
          geo.attributes.position.setXYZ(i * 2 + j, x, ground(x, z) + 0.032, z)
          geo.attributes.uv.setXY(i * 2 + j, j, (f * len) / 1.64)
        }
      const mat = track(
        new T.MeshBasicMaterial({
          map,
          transparent: true,
          opacity: 0.93,
          depthWrite: false,
          side: T.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        }),
      )
      mat.forceSinglePass = true
      mesh(scene, geo, mat, 0, 0, 0).castShadow = false
    }
    for (const l of lanes) for (const side of [-1, 1]) ribbon(...l, side * 1.05, 0.42, tread)
    const orange = '#ec5714',
      white = '#d7d5cb',
      steel = '#53616c',
      black = '#17212b',
      blue = '#7fefff',
      amber = '#ff8436'
    function scatter() {
      const stoneGeo = track(new T.IcosahedronGeometry(1, 0)),
        p = stoneGeo.attributes.position
      for (let j = 0; j < p.count; j++) {
        let x = p.getX(j),
          y = p.getY(j),
          z = p.getZ(j),
          m = 0.92 + 0.16 * sin(x * 14 - y * 3 + z * 9)
        p.setXYZ(j, (x + 0.18 * y) * m, y * m, z * m)
      }
      stoneGeo.computeVertexNormals()
      const count = small ? 520 : 1090,
        stones = new T.InstancedMesh(
          stoneGeo,
          track(new T.MeshPhongMaterial({ map: dirt, shininess: 8, flatShading: true })),
          count,
        )
      const t = new T.Object3D()
      for (let j = 0; j < count; j++) {
        const a = rand() * tau,
          d = rand() * 91,
          x = d * sin(a),
          z = d * cos(a)
        const f = clamp((dist(x, z) - 3.8) / 6, 0, 1),
          s = (0.016 + rand() ** 5 * 0.56) * (d > 56 ? 6 : 1.2) * (0.08 + 0.92 * f) + 0.015
        t.position.set(x, ground(x, z) - 0.08 * s, z)
        t.scale.set(s * (1 + rand()), s * (0.42 + rand() * 0.77), s * (0.57 + rand()))
        t.rotation.set(rand() * 0.4, rand() * tau, rand() * 0.4)
        t.updateMatrix()
        stones.setMatrixAt(j, t.matrix)
        stones.setColorAt(
          j,
          new T.Color(rand() > 0.68 ? '#fff9ec' : '#90888d').multiplyScalar(0.65 + rand() * 0.9),
        )
      }
      stones.castShadow = !small
      stones.receiveShadow = true
      scene.add(stones)
      track(stones)
    }
    scatter()
    function fixed(x, z, angle = 0) {
      let p = group(scene, x, ground(x, z), z)
      p.rotation.y = angle
      return p
    }
    const block = (x, z, r) => obstacles.push({ x, z, r })
    function tower(x, z, h, shadeColor = orange) {
      const p = fixed(x, z)
      cyl(p, steel, 0, h * 0.49, 0, 0.47, h, 'y', 0.32, 4)
      for (let q = 0; q < 4; q++) {
        const a = (q * pi) / 2,
          A = (r) => [cos(a) * r, sin(a) * r],
          B = (r) => [cos(a + pi / 2) * r, sin(a + pi / 2) * r]
        rod(p, white, [A(0.88)[0], 0, A(0.88)[1]], [A(0.4)[0], h, A(0.4)[1]], 0.076)
        for (let i = 0; i < 6; i++) {
          let r = 0.84 - i * 0.075
          rod(
            p,
            i % 2 ? black : shadeColor,
            [A(r)[0], (i * h) / 6, A(r)[1]],
            [B(r - 0.07)[0], ((i + 1) * h) / 6, B(r - 0.07)[1]],
            0.063,
          )
        }
      }
      for (let i of [0.35, 0.72, 0.9, 1]) cyl(p, i === 1 ? white : shadeColor, 0, i * h, 0, 1, 0.38, 'y', 1, 8)
      cyl(p, steel, 0, h + 1.2, 0, 0.084, 2.6)
      cyl(p, paint('#ff3411', true), 0, h + 2.55, 0, 0.123, 0.26)
      const lamp = gleam(p, 0, h + 2.66, 0, '#ff2710', 2.8)
      lamps.push(lamp)
      block(x, z, 0.94)
      batch(p)
    }
    function radar(x, z, h) {
      let p = fixed(x, z)
      cyl(p, steel, 0, h * 0.45, 0, 1.1, h, 'y', 0.39)
      for (let i of [0.08, 0.19, 0.66, 0.85])
        cyl(p, i > 0.7 ? orange : white, 0, h * i, 0, 1.173 - i * 0.68, 0.38, 'y', 1, 16)
      for (let i = -1; i <= 1; i++) rod(p, black, [i * 1.74, 0, 1.48], [i * 0.29, 3, 0.12], 0.14)
      shade(p, 0, 0.13, 0, 6, 5)
      cyl(p, orange, 0, h - 0.3, 0, 0.92, 0.48)
      const rot = group(p, 0, h, 0)
      rotors.push(rot)
      let dish = group(rot, 0, 1.2, 0)
      dish.rotation.x = 0.94
      cyl(dish, black, 0, -0.44, 0, 0.64, 0.73)
      const geo = new T.LatheGeometry(
        Array.from({ length: 12 }, (_, i) => new T.Vector2(0.02 + i * 0.35, i * i * 0.01)),
        40,
      )
      const mat = track(new T.MeshPhongMaterial({ color: '#d3d9db', side: T.DoubleSide }))
      mat.userData.keep = true
      mesh(dish, geo, mat, 0, 0, 0)
      for (let j = 0; j < 12; j++) {
        let a = (j * pi) / 6
        rod(dish, steel, [0, -0.62, 0], [cos(a) * 3.83, 1.14, sin(a) * 3.83], 0.057)
        if (j % 3 === 0) rod(dish, black, [cos(a) * 3.2, 0.87, sin(a) * 3.2], [0, 3.2, 0], 0.04)
      }
      cyl(dish, orange, 0, 3.12, 0, 0.22, 0.8)
      batch(dish)
      batch(p)
      block(x, z, 1.22)
    }
    function dome(x, z, r) {
      const p = fixed(x, z)
      cyl(p, steel, 0, 0.42, 0, r * 1.04, 1.65, 'y', 1, 32)
      cyl(p, orange, 0, 1.2, 0, r * 1.04, 0.32, 'y', 1, 32)
      const g = new T.IcosahedronGeometry(r, 3),
        m = track(
          new T.MeshPhongMaterial({ color: '#55758c', specular: 0xffdfb5, shininess: 14, flatShading: true }),
        )
      m.userData.keep = true
      mesh(p, g, m, 0, 0.87, 0).scale.y = 0.84
      const edges = track(new T.WireframeGeometry(g)),
        lines = new T.LineSegments(edges, track(new T.LineBasicMaterial({ color: '#dfe2dd' })))
      link(p, lines, 0, 0.87, 0)
      lines.scale.set(1.007, 0.845, 1.007)
      for (let j = 0; j < 18; j++) {
        let a = (j * pi) / 9
        box(p, steel, sin(a) * r * 1.038, 0.75, cos(a) * r * 1.038, 0.09 * r, 2.4, 0.58).rotation.y = a
      }
      for (let j = 0; j < 24; j++) {
        let a = (j * pi) / 12
        box(p, paint('#ffc782', true), sin(a) * r, 1.72, cos(a) * r, 0.18 * r, 0.38, 0.32).rotation.y = a
      }
      batch(p)
      block(x, z, r + 0.16)
    }
    function labSite([x, z, accent, no, title], i) {
      const l = hypot(x, z),
        a = Math.atan2(-x, -z),
        xx = x + (x / l) * 5.45,
        zz = z + (z / l) * 5.45,
        p = fixed(xx, zz, a)
      const color = [orange, '#177889', '#754598'][i],
        emit = paint(accent, true)
      // Pressure hull with chamfered shoulders, ribs, shutters and service skid.
      box(p, black, 0, 1.99, 0, 11.4, 5.1, 7, 0.98)
      box(p, white, 0, 2.63, -0.3, 11.99, 4.99, 6.75, 1.1)
      for (let j = 0; j < 5; j++)
        box(p, j % 2 ? steel : color, 0, 2.5, -3.5 + j * 1.57, 12.28, 5.57, 0.31, 0.15)
      for (let s of [-1, 1]) {
        box(p, steel, s * 4.29, 2.21, 3.43, 3.05, 4.42, 0.57, 0.25)
        box(p, white, s * 4.23, 2.44, 3.86, 2.72, 4.24, 0.36, 0.17)
        box(p, color, s * 4.23, 1.42, 4.1, 2.7, 1.16, 0.15)
        for (let j = 0; j < 6; j++) box(p, black, s * 4.23, 2.41 + j * 0.19, 4.1, 2.03, 0.096, 0.1)
        box(p, emit, s * 2.65, 1.98, 3.92, 0.093, 3.44, 0.12)
        gleam(p, s * 2.65, 3.58, 4.12, accent, 2.7)
        box(p, black, s * 5.2, 5.14, 0, 1.5, 0.7, 4)
        for (let k = 0; k < 3; k++) cyl(p, white, s * 5.3, 5.68, k * 1.26 - 1.3, 0.57, 0.67)
        box(p, black, s * 6, 2, 0, 0.42, 4.7, 1.5)
      }
      box(p, black, 0, 1.81, 3.6, 5.12, 3.95, 0.84, 0.19)
      for (let k = 0; k < 14; k++) box(p, steel, 0, 0.15 + k * 0.233, 4.05, 4.61, 0.19, 0.08)
      box(p, emit, 0, 3.52, 4.1, 4.66, 0.08, 0.2)
      box(p, black, 0, 4.47, 3.64, 5.6, 1.21, 0.56)
      label(p, 0, 4.48, 3.94, 4.92, 1.04, no + ' / ' + title, '#161c27', accent)
      label(p, -4.22, 1.44, 4.19, 2.05, 0.79, 'P—' + no)
      box(p, steel, 0, 0.04, 4.95, 5.65, 0.14, 2.2).rotation.x = 0.057
      for (let u = -2; u <= 2; u++) box(p, emit, u, 0.144, 5.34, 0.7, 0.045, 0.12)
      block(xx, zz, 4.28)
      for (let s of [-1, 1]) block(xx + cos(a) * 4 * s, zz - sin(a) * 4 * s, 2.63)
      batch(p)
      if (i === 1) radar(xx - 3, zz - 1.8, 6.6)
      if (i === 2) dome(xx + 7, zz - 4, 8.8)
      tower(xx + cos(a) * 8, zz - sin(a) * 8, i === 1 ? 14 : 9, color)
    }
    sites.forEach(labSite)
    tower(-10, -15, 16)
    radar(18, -11, 7.9)
    dome(-21, -27, 10.8)
    dome(30, 17, 6.7)
    tower(31, 26, 10.5)
    radar(-26, 30, 13)
    function solar(x, z, angle) {
      let p = fixed(x, z, angle)
      cyl(p, steel, 0, 1, 0, 0.22, 2.7)
      box(p, black, 0, 2.23, 0, 5.1, 0.24, 3).rotation.x = 0.36
      for (let i = -6; i < 7; i++) box(p, '#203652', i * 0.39, 2.41, 0, 0.365, 0.06, 2.94).rotation.x = 0.36
      for (let i = -3; i <= 3; i++) box(p, white, 0, 2.471 - 0.151 * i, 0.4 * i, 5.12, 0.021, 0.024)
      block(x, z, 0.52)
      batch(p)
    }
    for (let i = 0; i < 5; i++) {
      solar(-15.3 - i * 5.24, 10 + i * 0.87, 0.11)
      solar(11 + i * 5.35, -32 + i * 3.6, -0.38)
    }
    const all = group(scene)
    for (let [a, b, c, d] of lanes.slice(0, 4)) {
      const n = hypot(c - a, d - b)
      for (let j = 6; j < n - 3; j += 8.25)
        for (let s of [-1, 1]) {
          const x = a + ((c - a) * j - (d - b) * 4.17 * s) / n,
            z = b + ((d - b) * j + (c - a) * 4.17 * s) / n,
            y = ground(x, z)
          if (hypot(x - 2.44, z - 8.5) < 3.4) continue
          cyl(all, black, x, y + 0.52, z, 0.084, 1.4)
          cyl(all, orange, x, y + 0.81, z, 0.1, 0.38)
          cyl(all, paint('#ffb866', true), x, y + 1.13, z, 0.116, 0.18)
          gleam(all, x, y + 1.21, z, amber, 1.1)
        }
    }
    for (let [x, z] of [
      [-6, 4],
      [8, -26],
      [-26, -2],
      [14, 1],
      [-8, 22],
      [11, 24],
      [-42, 19],
      [7, -39],
    ]) {
      let y = ground(x, z) - 0.045
      shade(scene, x, y + 0.11, z, 4.1, 2.76, 0.82)
      for (let i = 0; i < 2; i++) {
        box(all, i ? white : orange, x, y + 0.56 + i * 0.94, z, 2.3, 1.02, 1.28, 0.08)
        const mid = y + 0.58 + i * 0.94
        for (let s of [-1, 1]) {
          box(all, black, x + 0.89 * s, mid, z, 0.12, 1.115, 1.34)
          box(all, steel, x + 0.89 * s, mid + 0.095, z + 0.68, 0.141, 0.227, 0.09)
          for (let q of [-1, 1]) box(all, steel, x, mid + 0.435 * q, z + s * 0.66, 2.32, 0.1, 0.082)
        }
        for (let n = 0; n < 9; n++)
          box(all, i ? steel : orange, x - 0.638 + n * 0.16, mid - 0.051, z + 0.639, 0.074, 0.57, 0.084)
        if (i) label(all, x + 0.286, mid + 0.106, z + 0.689, 0.763, 0.256, 'P–07')
      }
      block(x, z, 1.24)
    }
    batch(all)
    const devices = surveys.map(([x, z]) => {
      const p = fixed(x, z)
      cyl(p, black, 0, 0.52, 0, 0.27, 1.29)
      cyl(p, orange, 0, 1.19, 0, 0.3, 0.38)
      cyl(p, paint(blue, true), 0, 1.58, 0, 0.21, 0.31)
      for (let i = 0; i < 3; i++)
        rod(p, steel, [0, 0.92, 0], [cos((i * tau) / 3) * 0.64, 0, sin((i * tau) / 3) * 0.64], 0.048)
      batch(p)
      const o = mesh(p, new T.OctahedronGeometry(0.3), paint(blue, true), 0, 2.23, 0)
      const l = gleam(p, 0, 1.7, 0, blue, 2.3)
      const ice = group(p)
      for (let k = 0; k < 9; k++) {
        let a = (k * tau) / 9
        const spike = mesh(
          ice,
          new T.OctahedronGeometry(0.31),
          paint(k % 2 ? '#80ffdf' : '#56c6ed', true),
          1.1 * cos(a),
          0.16,
          1.1 * sin(a),
        )
        spike.scale.set(0.74, 0.9 + (k % 4) * 0.45, 0.8)
        spike.rotation.z = 0.36 * cos(a)
      }
      label(ice, 0, 2.34, 0, 1.65, 0.54, 'ЛЁД  ✓', '#092838', '#78ffe0')
      gleam(ice, 0, 1.93, 0, '#53ffbb', 1.9)
      return { o, l, ice }
    })
    function light(t, x, y, z, scans) {
      sky.position.copy(cam.position)
      sun.target.position.set(Math.round(x), 0, Math.round(z))
      sun.position.copy(sun.target.position).add(dir)
      rotors.forEach((r, j) => (r.rotation.y = t * 0.23 + j * 1.87))
      lamps.forEach((r, j) => (r.material.opacity = 0.24 + Math.pow(Math.max(0, cos(t * 3 + j)), 8) * 0.76))
      devices.forEach(({ o, l, ice }, i) => {
        ice.visible = scans[i]
        if (ice.visible) ice.rotation.y = Math.atan2(x - surveys[i][0], z - surveys[i][1])
        o.visible = l.visible = !scans[i]
        o.rotation.y = t * 1.66
        o.position.y = 2.26 + sin(t * 2 + i) * 0.1
      })
    }
    const keyDay = new T.Color(0xffd8a9),
      keyNight = new T.Color(0x95c4ff),
      floorDay = new T.Color(0xcf9888),
      floorNight = new T.Color(0x47558a)
    const twilight = new T.Color(0x203862)
    function atmosphere(t, energy, night = 0) {
      const uniforms = sky.material.uniforms
      uniforms.clock.value = t
      uniforms.energy.value = energy
      uniforms.night.value = night
      sun.color.lerpColors(keyDay, keyNight, night)
      skyFill.groundColor.lerpColors(floorDay, floorNight, night)
      skyFill.intensity = 1.42 - night * 0.91
      rimLight.intensity = 0.59 - night * 0.29
      sun.intensity = 4.12 + 0.26 * Math.sin(t * 0.23) + energy * 0.56
      sun.intensity *= 1 - 0.811 * night
      scene.fog.density = 0.0118 + 0.00072 * Math.sin(t * 0.11) - 0.0034 * energy
      scene.fog.color.setRGB(0.98, 0.59 + 0.084 * energy, 0.432 + 0.129 * energy).lerp(twilight, night)
    }
    function dispose() {
      if (sun.shadow.map) sun.shadow.map.dispose()
      owned.forEach((o) => o.dispose?.())
      scene.clear()
    }
    return {
      scene,
      cam,
      mesh,
      track,
      group,
      paint,
      box,
      ball,
      rod,
      cyl,
      hose,
      label,
      plate,
      texture,
      shade,
      gleam,
      batch,
      light,
      atmosphere,
      obstacles,
      dispose,
      halo,
      skyMap,
      rand,
    }
  }
  return { build, lanes, ground, sites, surveys }
})()
