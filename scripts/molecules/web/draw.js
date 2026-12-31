// Draws a molecule on a canvas, from spheres and round bars. glPainter does it with WebGL 2, with light, soft shadows and
// a little haze at the back. flatPainter does it with the plain 2D canvas, for a phone without WebGL 2.
//
// A painter has:
//   size(w, h)     the canvas's size in its own pixels
//   load(model)    the molecule: balls { p, r, color } and bars { a, b, r, from, to, hidden }, all inside a sphere
//                  of radius 1. from and to are the colors of a bar's halves, and hidden how much of each is inside a
//                  ball. A color is three numbers from 0 to 1
//   draw(turn, grow, look, view)   one picture. turn: how it is turned, a 3 x 3 matrix by columns; grow: its size, up to 1;
//                  look: { dark, card, glow }, the theme; view: { zoom, at }, how many times larger it is seen, and which
//                  place of it, right and up, is in the middle of the canvas
//
// The eye is EYE in front of the middle. A point v is seen at (v.x - at.x) * zoom / (EYE - v.z) from the canvas's middle.
const EYE = 4, ZOOM = 1.86;
const zoomOf = (w, h) => ZOOM * Math.min(w, h);
const turned = (m, p) => [0, 1, 2].map((i) => m[i] * p[0] + m[i + 3] * p[1] + m[i + 6] * p[2]);

function glPainter(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
  if (!gl) return null;
  const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
const float D = ${EYE}.0, NEAR = 2.8, FAR = 5.2;
uniform vec2 R; // the picture's size in pixels
uniform float Z; // the zoom, in pixels
uniform vec2 at; // what the eye is in front of
vec3 ray(vec2 px) { return vec3((px - R * .5) / Z, -1.); }
vec4 clip(vec3 v) { return vec4(2. * Z * v.xy / R, 0., D - v.z); }
vec2 place(vec3 v) { return Z * v.xy / (D - v.z) + R * .5; }
float depthOf(float z) { return (z - NEAR) / (FAR - NEAR); }
float farOf(float depth) { return NEAR + depth * (FAR - NEAR); }
`;
  const program = (vertex, fragment) => {
    const p = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, HEAD + code);
      gl.compileShader(s);
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('shader');
    const places = {};
    return { p, at: (name) => (places[name] ??= gl.getUniformLocation(p, name)) };
  };

  const TWO = 'layout(location=0) out vec4 color; layout(location=1) out vec4 normal;';
  // Spheres: for each a square that faces the eye, and in every pixel of it where the ray meets the sphere.
  const ballProgram = program(`
layout(location=0) in vec2 corner; layout(location=1) in vec4 ball; layout(location=2) in vec3 tint;
uniform mat3 turn; uniform float grow; flat out vec4 S; flat out vec3 C;
void main() {
  S = vec4(turn * ball.xyz, ball.w) * grow - vec4(at, 0., 0.); C = tint;
  gl_Position = clip(S.xyz) + vec4(2. * Z * corner * S.w * 1.15 / R, 0., 0.);
}`, `flat in vec4 S; flat in vec3 C; ${TWO}
void main() {
  vec3 d = normalize(ray(gl_FragCoord.xy)), o = vec3(0, 0, D) - S.xyz;
  float b = dot(o, d), h = b * b - dot(o, o) + S.w * S.w;
  if (h < 0.) discard;
  vec3 n = o + d * (-b - sqrt(h));
  color = vec4(C, 1.); normal = vec4(normalize(n) * .5 + .5, 1.);
  gl_FragDepth = depthOf(D - n.z - S.z);
}`);
  // Bars: a tube for each half of a bond, in the color of its atom.
  const barProgram = program(`
layout(location=0) in vec2 corner; layout(location=1) in vec4 from; layout(location=2) in vec3 tint; layout(location=3) in vec3 to;
uniform mat3 turn; uniform float grow; out vec3 V, N; flat out vec3 C;
void main() {
  vec3 a = turn * from.xyz, b = turn * to, t = normalize(b - a);
  vec3 x = normalize(cross(t, abs(t.y) < .9 ? vec3(0, 1, 0) : vec3(1, 0, 0))), y = cross(t, x);
  N = x * cos(corner.x) + y * sin(corner.x); V = (mix(a, b, corner.y) + N * from.w) * grow - vec3(at, 0.); C = tint;
  gl_Position = clip(V);
}`, `in vec3 V, N; flat in vec3 C; ${TWO}
void main() {
  vec3 n = normalize(N);
  if (dot(n, vec3(0, 0, D) - V) < 0.) discard;
  color = vec4(C, 1.); normal = vec4(n * .5 + .5, 1.); gl_FragDepth = depthOf(D - V.z);
}`);
  const WHOLE = 'layout(location=0) in vec2 corner; void main() { gl_Position = vec4(corner, 0., 1.); }';
  const LIGHT = 'const vec3 L = normalize(vec3(-.55, .72, .55));';
  // How far each point is closed in by what is around it, and whether something stands between it and the light. At half
  // the size, as it is soft anyway and the most work of all.
  const shadeProgram = program(WHOLE, `
uniform sampler2D depths, normals; uniform float reach; out vec4 o; ${LIGHT}
void main() {
  ivec2 H = ivec2(gl_FragCoord.xy), P = H * 2; vec2 c = vec2(P) + .5;
  float depth = texelFetch(depths, P, 0).r;
  if (depth >= 1.) { o = vec4(1); return; }
  float z = farOf(depth); vec3 v = ray(c) * z + vec3(0, 0, D), n = texelFetch(normals, P, 0).xyz * 2. - 1.;
  float j = float((H.x % 4) * 4 + H.y % 4); j = fract(j * .618034 + .31);
  float closed = 0., px = reach * Z / z;
  for (int i = 0; i < 12; i++) {
    float r = sqrt((float(i) + .5) / 12.), a = float(i) * 2.39996 + j * 6.2832;
    vec2 s = clamp(c + vec2(cos(a), sin(a)) * r * px, vec2(0), R - 1.);
    float e = texelFetch(depths, ivec2(s), 0).r; if (e >= 1.) continue;
    vec3 w = ray(s) * farOf(e) + vec3(0, 0, D) - v; float l = dot(w, w);
    closed += max(0., dot(w, n) / sqrt(l + 1e-6) - .08) * smoothstep(reach * reach * 2.2, 0., l);
  }
  float lit = 1.;
  if (dot(n, L) > -.05) for (int i = 0; i < 10; i++) {
    float t = (float(i) + .3 + j) * .1 * reach * 3.2; vec3 w = v + n * reach * .06 + L * t;
    float k = D - w.z - farOf(texelFetch(depths, ivec2(clamp(place(w), vec2(0), R - 1.)), 0).r);
    if (k > .004 && k < reach * 1.7) lit = min(lit, smoothstep(0., 1., t / (reach * 3.2)) * .55 + .12);
  }
  o = vec4(clamp(1. - closed / 12. * 2.1, 0., 1.), lit, 0, 1);
}`);
  const lightProgram = program(WHOLE, `
uniform sampler2D colors, normals, depths, shades; uniform vec3 card, glow, key, sky; uniform float dark, soft; out vec4 o; ${LIGHT}
void main() {
  ivec2 P = ivec2(gl_FragCoord.xy); vec2 q = gl_FragCoord.xy / R * 2. - 1.;
  // The glow behind it ends before the canvas does, so no edge of the canvas shows on the card.
  vec2 edge = smoothstep(1., .45, abs(q)); q -= vec2(-.1, .1);
  vec3 back = mix(card, glow, exp(-dot(q, q) * 1.6) * edge.x * edge.y), c = back;
  float depth = texelFetch(depths, P, 0).r;
  if (depth < 1.) {
    vec2 a = vec2(0), at = (vec2(P) + .5) * .5; float w = 0.; ivec2 most = ivec2(R) / 2 - 1;
    for (int y = -2; y < 3; y++) for (int x = -2; x < 3; x++) {
      ivec2 s = clamp(P / 2 + ivec2(x, y), ivec2(0), most);
      vec2 near = max(1. - abs(vec2(P / 2 + ivec2(x, y)) + .25 - at) / 2.5, 0.);
      float k = (exp(-abs(texelFetch(depths, s * 2, 0).r - depth) * 200.) + 1e-6) * near.x * near.y;
      a += texelFetch(shades, s, 0).rg * k; w += k;
    }
    a /= w;
    vec3 n = normalize(texelFetch(normals, P, 0).xyz * 2. - 1.), A = texelFetch(colors, P, 0).rgb; A *= A;
    vec3 e = normalize(-ray(gl_FragCoord.xy)), h = normalize(e + L);
    float nl = max(0., (dot(n, L) + .12) / 1.12) * a.y, rim = pow(1. - max(dot(n, e), 0.), 3.5), up = n.y * .5 + .5;
    c = A * (mix(sky * .34, sky * 1.05, up) * a.x * a.x + key * nl * 1.45) + key * A * pow(1. - a.x, 2.) * .05;
    float shine = max(dot(n, h), 0.);
    c += key * (pow(shine, 90.) * .5 + pow(shine, 14.) * .1) * a.y + sky * rim * .42 * a.x * mix(.35, 1., up);
    c = sqrt(max(c / (1. + max(max(c.r, c.g), c.b) * .22) * 1.12, 0.));
    c = mix(c, back, smoothstep(4.05, 5.3, farOf(depth)) * mix(.6, .72, dark));
  }
  // Close up it goes on past the canvas, and fades there.
  vec2 rest = 1. - abs(gl_FragCoord.xy / R * 2. - 1.);
  if (soft > 0.) c = mix(card, c, smoothstep(0., soft, rest.x) * smoothstep(0., soft, rest.y));
  // A little noise, so the glow has no bands.
  o = vec4(c + (fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) - .5) / 255., 1);
}`);
  // Smooth edges (FXAA).
  const smoothProgram = program(WHOLE, `
uniform sampler2D lit; out vec4 o; float l(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
void main() {
  vec2 u = gl_FragCoord.xy / R, p = 1. / R; vec3 m = texture(lit, u).rgb;
  float a = l(texture(lit, u + vec2(-1, -1) * p).rgb), b = l(texture(lit, u + vec2(1, -1) * p).rgb);
  float c = l(texture(lit, u + vec2(-1, 1) * p).rgb), d = l(texture(lit, u + p).rgb), e = l(m);
  float lo = min(e, min(min(a, b), min(c, d))), hi = max(e, max(max(a, b), max(c, d)));
  if (hi - lo < .03) { o = vec4(m, 1); return; }
  vec2 g = vec2(-((a + b) - (c + d)), (a + c) - (b + d));
  g = clamp(g / (min(abs(g.x), abs(g.y)) + max((a + b + c + d) * .03, .008)), -8., 8.) * p;
  vec3 A = .5 * (texture(lit, u - g / 6.).rgb + texture(lit, u + g / 6.).rgb);
  vec3 B = A * .5 + .25 * (texture(lit, u - g * .5).rgb + texture(lit, u + g * .5).rgb);
  float t = l(B); o = vec4(t < lo || t > hi ? A : B, 1);
}`);

  const buffer = (data) => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    if (data) gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    return b;
  };
  const attribute = (i, n, stride, from, each) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, from * 4);
    gl.vertexAttribDivisor(i, each);
  };
  // A shape's corners, and after them the numbers of each copy of it: a place, a radius, a color and, for a bar, its end.
  const shape = (corners, numbers) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    buffer(corners);
    attribute(0, 2, 0, 0, 0);
    if (!numbers) return { vao, corners: corners.length / 2 };
    const copies = buffer();
    attribute(1, 4, numbers, 0, 1);
    attribute(2, 3, numbers, 4, 1);
    if (numbers > 7) attribute(3, 3, numbers, 7, 1);
    return { vao, copies, corners: corners.length / 2, numbers, count: 0 };
  };
  const tube = [];
  for (let i = 0; i <= 12; i++) tube.push(i / 6 * Math.PI, 0, i / 6 * Math.PI, 1);
  const balls = shape([-1, -1, 1, -1, -1, 1, 1, 1], 7), bars = shape(tube, 10), whole = shape([-1, -1, 3, -1, -1, 3]);
  const fill = (s, data) => {
    s.count = data.length / s.numbers;
    gl.bindBuffer(gl.ARRAY_BUFFER, s.copies);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  };

  let width = 0, height = 0, reach = 0.2, zoom = 1, textures = {}, targets = {};
  function size(w, h) {
    // Even, as the shades have half the size.
    w = Math.max(2, w - w % 2);
    h = Math.max(2, h - h % 2);
    if (w === width && h === height) return;
    [canvas.width, canvas.height] = [width, height] = [w, h];
    Object.values(textures).forEach((t) => gl.deleteTexture(t));
    Object.values(targets).forEach((t) => gl.deleteFramebuffer(t));
    const texture = (format, part = 1, filter = gl.NEAREST) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, format, w * part, h * part);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, filter);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      return t;
    };
    const target = (colors, depth) => {
      const f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      const at = colors.map((c, i) => gl.COLOR_ATTACHMENT0 + i);
      colors.forEach((c, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, at[i], gl.TEXTURE_2D, c, 0));
      if (depth) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
      gl.drawBuffers(at);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && !gl.isContextLost()) throw new Error('framebuffer');
      return f;
    };
    textures = {
      colors: texture(gl.RGBA8), normals: texture(gl.RGBA8), depths: texture(gl.DEPTH_COMPONENT24),
      shades: texture(gl.RGBA8, 0.5), lit: texture(gl.RGBA8, 1, gl.LINEAR),
    };
    targets = {
      solid: target([textures.colors, textures.normals], textures.depths),
      shades: target([textures.shades]), lit: target([textures.lit]),
    };
  }

  function load(model) {
    fill(balls, model.balls.flatMap((b) => [...b.p, b.r, ...b.color]));
    fill(bars, model.bars.flatMap((b) => {
      const middle = b.a.map((v, k) => (v + b.b[k]) / 2);
      return [...b.a, b.r, ...b.from, ...middle, ...middle, b.r, ...b.to, ...b.b];
    }));
    reach = Math.max(1.9 * Math.max(...model.balls.map((b) => b.r)), 0.12);
  }

  const use = (program) => {
    gl.useProgram(program.p);
    gl.uniform2f(program.at('R'), width, height);
    gl.uniform1f(program.at('Z'), zoomOf(width, height) * zoom);
  };
  // One pass over the whole picture, which reads the textures of these names.
  const pass = (program, target, names, set) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    use(program);
    names.forEach((name, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, textures[name]);
      gl.uniform1i(program.at(name), i);
    });
    set?.();
    gl.bindVertexArray(whole.vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  function draw(turn, grow, look, view) {
    zoom = view.zoom;
    gl.bindFramebuffer(gl.FRAMEBUFFER, targets.solid);
    gl.viewport(0, 0, width, height);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    for (const [program, s] of [[ballProgram, balls], [barProgram, bars]]) {
      use(program);
      gl.uniformMatrix3fv(program.at('turn'), false, turn);
      gl.uniform1f(program.at('grow'), grow);
      gl.uniform2f(program.at('at'), ...view.at);
      gl.bindVertexArray(s.vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, s.corners, s.count);
    }
    gl.disable(gl.DEPTH_TEST);
    gl.viewport(0, 0, width / 2, height / 2);
    pass(shadeProgram, targets.shades, ['depths', 'normals'], () => gl.uniform1f(shadeProgram.at('reach'), reach));
    gl.viewport(0, 0, width, height);
    pass(lightProgram, targets.lit, ['colors', 'normals', 'depths', 'shades'], () => {
      const set = (name, v) => gl.uniform3fv(lightProgram.at(name), v);
      set('card', look.card);
      set('glow', look.glow);
      set('key', look.dark ? [1.35, 1.2, 1.08] : [1.42, 1.32, 1.2]);
      set('sky', look.dark ? [0.36, 0.34, 0.56] : [0.66, 0.62, 0.72]);
      gl.uniform1f(lightProgram.at('dark'), look.dark ? 1 : 0);
      gl.uniform1f(lightProgram.at('soft'), 0.16 * Math.min(zoom - 1, 1));
    });
    pass(smoothProgram, null, ['lit']);
  }
  return { size, load, draw };
}

function flatPainter(canvas) {
  const g = canvas.getContext('2d');
  let model = { balls: [], bars: [] };
  const css = (color) => `rgb(${color.map((v) => Math.round(v * 255))})`;
  const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
  return {
    size(w, h) { [canvas.width, canvas.height] = [w, h]; },
    load(next) { model = next; },
    draw(turn, grow, look, view) {
      const { width: w, height: h } = canvas, zoom = zoomOf(w, h) * view.zoom;
      const see = (p) => {
        const v = turned(turn, p).map((k) => k * grow), s = zoom / (EYE - v[2]);
        return { x: w / 2 + (v[0] - view.at[0]) * s, y: h / 2 - (v[1] - view.at[1]) * s, z: v[2], s: s * grow, haze: Math.max(0, -v[2]) * 0.45 };
      };
      g.fillStyle = css(look.card);
      g.fillRect(0, 0, w, h);
      const things = [];
      for (const b of model.bars) {
        // Only what is outside the balls: one is drawn over the other as a whole, by how near its middle is.
        const middle = mix(b.a, b.b, 0.5), half = Math.hypot(...middle.map((v, k) => v - b.a[k]));
        const [start, end] = [mix(b.a, middle, b.hidden[0] * 0.9 / half), mix(b.b, middle, b.hidden[1] * 0.9 / half)];
        for (const [p, q, color] of [[start, middle, b.from], [middle, end, b.to]]) {
          const a = see(p), c = see(q);
          things.push({ z: (a.z + c.z) / 2, draw() {
            g.strokeStyle = css(mix(color.map((v) => v * 0.8), look.card, a.haze));
            g.lineWidth = 2 * b.r * a.s;
            g.beginPath();
            g.moveTo(a.x, a.y);
            g.lineTo(c.x, c.y);
            g.stroke();
          } });
        }
      }
      for (const b of model.balls) {
        const a = see(b.p), r = b.r * a.s;
        things.push({ z: a.z, draw() {
          const light = g.createRadialGradient(a.x - r * 0.35, a.y - r * 0.4, r * 0.05, a.x, a.y, r);
          light.addColorStop(0, css(mix(mix(b.color, [1, 1, 1], 0.6), look.card, a.haze)));
          light.addColorStop(0.45, css(mix(b.color, look.card, a.haze)));
          light.addColorStop(1, css(mix(b.color.map((v) => v * 0.6), look.card, a.haze)));
          g.fillStyle = light;
          g.beginPath();
          g.arc(a.x, a.y, r, 0, 7);
          g.fill();
        } });
      }
      things.sort((a, b) => a.z - b.z).forEach((t) => t.draw());
    },
  };
}
