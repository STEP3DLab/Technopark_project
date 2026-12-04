/* Orthographic viewer for the two projections of the ZILART model. */
function readMesh(bytes) {
  const file = new DataView(bytes);
  if (file.getUint32(0, true) !== 0x46546c67 || file.getUint32(4, true) !== 2) {
    throw new Error('Некорректный файл модели');
  }
  const jsonLength = file.getUint32(12, true);
  const dataStart = 28 + jsonLength;
  const description = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, jsonLength)));
  const primitive = description.meshes[0].primitives[0];

  function attribute(index, Type, size) {
    const item = description.accessors[index];
    const view = description.bufferViews[item.bufferView];
    const offset = dataStart + (view.byteOffset || 0) + (item.byteOffset || 0);
    return new Type(bytes, offset, size * item.count);
  }
  return {
    positions: attribute(primitive.attributes.POSITION, Float32Array, 3),
    normals: attribute(primitive.attributes.NORMAL, Float32Array, 3),
    indices: attribute(primitive.indices, Uint16Array, 1),
  };
}

function makeScene(gl, modern, mesh) {
  const header = modern ? '#version 300 es\n' : '';
  const attr = modern ? 'in' : 'attribute';
  const toFragment = modern ? 'out' : 'varying';
  const fromVertex = modern ? 'in' : 'varying';
  const vertexSource = header + `
    precision highp float;
    ${attr} vec3 position;
    ${attr} vec3 normal;
    uniform mat3 basis;
    uniform vec2 scale;
    ${toFragment} vec3 eyeNormal;
    void main() {
      vec3 point = basis * position;
      gl_Position = vec4(point.xy * scale, -point.z, 1.0);
      eyeNormal = basis * normal;
    }`;
  const fragmentSource = header + `
    precision mediump float;
    ${fromVertex} vec3 eyeNormal;
    ${modern ? 'out vec4 outColor;' : ''}
    void main() {
      vec3 n = normalize(eyeNormal);
      vec3 key = normalize(vec3(-0.5, 0.75, 0.7));
      float diffuse = max(0.0, dot(n, key));
      float fill = max(0.0, dot(n, normalize(vec3(0.8, -0.1, 0.65))));
      float spec = pow(max(0.0, dot(n, normalize(key + vec3(0., 0., 1.)))), 24.);
      vec3 color = vec3(0.087, 0.137, 0.194) + diffuse * vec3(0.21, 0.25, 0.27)
        + fill * vec3(0.038, 0.052, 0.058) + spec * vec3(0.11, 0.13, 0.15);
      ${modern ? 'outColor' : 'gl_FragColor'} = vec4(color, 1.0);
    }`;
  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const message = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(message || 'Ошибка шейдера');
    }
    return shader;
  }
  const vertex = compile(gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(message || 'Ошибка программы WebGL');
  }
  gl.useProgram(program);
  function buffer(target, data) {
    const handle = gl.createBuffer();
    gl.bindBuffer(target, handle);
    gl.bufferData(target, data, gl.STATIC_DRAW);
    return handle;
  }
  function bindAttribute(name, data) {
    const handle = buffer(gl.ARRAY_BUFFER, data);
    const location = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 0, 0);
    return handle;
  }
  const buffers = [
    bindAttribute('position', mesh.positions),
    bindAttribute('normal', mesh.normals),
    buffer(gl.ELEMENT_ARRAY_BUFFER, mesh.indices),
  ];
  const basis = gl.getUniformLocation(program, 'basis');
  const scale = gl.getUniformLocation(program, 'scale');
  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
  gl.clearColor(0, 0, 0, 0);

  return {
    draw(t, width, height) {
      const a = Math.PI * t / 2;
      const b = 0.39 * Math.sin(Math.PI * t);
      const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      const aspect = width / height;
      const frameHeight = Math.max(1.52, 1.45 / aspect);
      gl.viewport(0, 0, width, height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix3fv(basis, false, [
        cb,       0,   sb,
        sa * sb, ca, -sa * cb,
       -ca * sb, sa,  ca * cb,
      ]);
      gl.uniform2f(scale, 2 / (frameHeight * aspect), 2 / frameHeight);
      gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0);
    },
    dispose() {
      for (const handle of buffers) gl.deleteBuffer(handle);
      gl.deleteProgram(program);
    },
  };
}

export async function createViewer(canvas, modelUrl) {
  const options = {alpha: true, antialias: true, depth: true, powerPreference: 'low-power'};
  const modern = canvas.getContext('webgl2', options);
  const gl = modern || canvas.getContext('webgl', options);
  if (!gl) throw new Error('WebGL недоступен');
  const response = await fetch(modelUrl);
  if (!response.ok) throw new Error('Модель не загрузилась');
  const mesh = readMesh(await response.arrayBuffer());
  let scene = makeScene(gl, Boolean(modern), mesh);
  let t = 0;
  let disposed = false;
  let lost = false;
  function redraw() {
    if (disposed || lost) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(rect.width * density));
    const height = Math.max(1, Math.round(rect.height * density));
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    scene.draw(t, width, height);
  }
  function onLoss(event) { event.preventDefault(); lost = true; }
  function onRestore() {
    scene = makeScene(gl, Boolean(modern), mesh);
    lost = false;
    redraw();
  }
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(redraw) : null;
  observer?.observe(canvas);
  window.addEventListener('resize', redraw);
  canvas.addEventListener('webglcontextlost', onLoss);
  canvas.addEventListener('webglcontextrestored', onRestore);
  redraw();
  return {
    setView(value) {
      if (!Number.isFinite(value)) return;
      t = Math.max(0, Math.min(1, value));
      redraw();
    },
    redraw,
    dispose() {
      disposed = true;
      observer?.disconnect();
      window.removeEventListener('resize', redraw);
      canvas.removeEventListener('webglcontextlost', onLoss);
      canvas.removeEventListener('webglcontextrestored', onRestore);
      if (!lost) scene.dispose();
    },
  };
}
