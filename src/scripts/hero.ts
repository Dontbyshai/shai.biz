/**
 * Hero personnel de shai.biz : relief topographique tramé,
 * inspiré des courbes de niveau d'Auvergne. Pas de logo d'entreprise.
 * Le pointeur éclaire les crêtes, le défilement dissout la trame.
 */

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uMouseOn;
uniform float uForm;
uniform float uScroll;
uniform float uWide;

float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a); }

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.07 + vec2(1.7, 9.2); a *= 0.5; }
  return v;
}

float ridge(vec2 p) {
  float h = fbm(p);
  h += 0.18 * fbm(p * 2.4 + 4.0);
  float cone = exp(-dot(p - vec2(0.18, 0.06), p - vec2(0.18, 0.06)) * 3.4);
  float cone2 = exp(-dot(p - vec2(-0.22, -0.12), p - vec2(-0.22, -0.12)) * 5.2);
  return h * 0.72 + cone * 0.55 + cone2 * 0.28;
}

vec3 nearest(vec3 c) {
  vec3 P[6];
  P[0] = vec3(0.980, 0.980, 0.973);
  P[1] = vec3(0.925, 0.933, 0.945);
  P[2] = vec3(0.745, 0.776, 0.835);
  P[3] = vec3(0.365, 0.455, 0.620);
  P[4] = vec3(0.114, 0.306, 0.847);
  P[5] = vec3(0.067, 0.075, 0.094);
  vec3 best = P[0];
  float bd = 1e9;
  for (int i = 0; i < 6; i++) {
    vec3 d = c - P[i];
    float dd = dot(d, d);
    if (dd < bd) { bd = dd; best = P[i]; }
  }
  return best;
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  float m = min(uRes.x, uRes.y);
  vec2 p = (frag - 0.5 * uRes) / m;
  vec2 mouse = (uMouse - 0.5 * uRes) / m;
  bool wide = uWide > 0.5;

  vec2 q = p;
  q.x += wide ? -0.18 : 0.0;
  q.y += wide ? 0.02 : -0.18;
  q += 0.035 * vec2(sin(uTime * 0.07), cos(uTime * 0.05));
  q += mouse * 0.04 * uMouseOn;

  float h = ridge(q * 1.55);
  float hx = ridge((q + vec2(0.012, 0.0)) * 1.55);
  float hy = ridge((q + vec2(0.0, 0.012)) * 1.55);
  vec3 n = normalize(vec3(h - hx, h - hy, 0.045));
  float light = clamp(dot(n, normalize(vec3(-0.35, 0.55, 0.75))), 0.0, 1.0);

  float md = length(p - mouse);
  float lamp = exp(-md * md * 14.0) * uMouseOn;

  float bands = abs(fract(h * 9.0) - 0.5);
  float contour = smoothstep(0.08, 0.0, bands);
  float shade = smoothstep(0.28, 0.86, h) * (0.35 + 0.65 * light);

  vec3 paper = vec3(0.980, 0.980, 0.973);
  vec3 slate = vec3(0.42, 0.47, 0.55);
  vec3 cobalt = vec3(0.114, 0.306, 0.847);
  vec3 ink = vec3(0.067, 0.075, 0.094);

  vec3 col = paper;
  col = mix(col, slate, shade * 0.55);
  col = mix(col, ink, contour * 0.55);
  col = mix(col, cobalt, contour * shade * 0.85);
  col += cobalt * lamp * 0.18;
  col = mix(paper, col, 0.92);

  float grain = noise(frag * 0.37);
  float appear = smoothstep(grain - 0.12, grain + 0.12, uForm * 1.15 - 0.08);
  float vanish = smoothstep(grain - 0.16, grain + 0.16, uScroll * 1.35);
  col = mix(paper, col, appear * (1.0 - vanish));

  float b = bayer8(frag) - 0.5;
  gl_FragColor = vec4(nearest(col + b * 0.16), 1.0);
}
`

type Hero = { destroy(): void }

export function mountHero(canvas: HTMLCanvasElement): Hero | null {
  const maybe = canvas.getContext("webgl", { antialias: false, alpha: false, preserveDrawingBuffer: false })
  if (!maybe) return null
  const gl: WebGLRenderingContext = maybe

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader")
    return s
  }
  const prog = gl.createProgram()!
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT))
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG))
  gl.linkProgram(prog)
  gl.useProgram(prog)

  const buf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(prog, "aPos")
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)

  const u = (n: string) => gl.getUniformLocation(prog, n)
  const uRes = u("uRes"), uTime = u("uTime"), uMouse = u("uMouse"), uMouseOn = u("uMouseOn")
  const uForm = u("uForm"), uScroll = u("uScroll"), uWide = u("uWide")

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches
  const CELL = 3
  let start = performance.now()
  let raf = 0
  let visible = true
  const mouse = { x: 0, y: 0, tx: 0, ty: 0, on: 0, ton: 0 }

  const resize = () => {
    const r = canvas.getBoundingClientRect()
    const w = Math.max(1, Math.ceil(r.width / CELL))
    const h = Math.max(1, Math.ceil(r.height / CELL))
    canvas.width = w
    canvas.height = h
    gl.viewport(0, 0, w, h)
    gl.uniform2f(uRes, w, h)
    gl.uniform1f(uWide, r.width / r.height > 1.1 ? 1 : 0)
    if (reduce) frame(performance.now())
  }

  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    mouse.tx = (e.clientX - r.left) / CELL
    mouse.ty = (r.bottom - e.clientY) / CELL
    mouse.ton = e.pointerType === "mouse" ? 1 : 0.7
    if (mouse.on === 0) { mouse.x = mouse.tx; mouse.y = mouse.ty }
    if (reduce) frame(performance.now())
  }
  const onLeave = () => { mouse.ton = 0 }

  function frame(now: number) {
    const t = (now - start) / 1000
    const form = reduce ? 1 : Math.min(1, t / 2.0)
    const eased = 1 - Math.pow(1 - form, 3)
    mouse.x += (mouse.tx - mouse.x) * 0.12
    mouse.y += (mouse.ty - mouse.y) * 0.12
    mouse.on += (mouse.ton - mouse.on) * 0.08
    const r = canvas.getBoundingClientRect()
    const scroll = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height * 0.9)))
    gl.uniform1f(uTime, reduce ? 10 : now / 1000)
    gl.uniform2f(uMouse, reduce ? mouse.tx : mouse.x, reduce ? mouse.ty : mouse.y)
    gl.uniform1f(uMouseOn, reduce ? mouse.ton : mouse.on)
    gl.uniform1f(uForm, eased)
    gl.uniform1f(uScroll, reduce ? 0 : scroll)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  const loop = (now: number) => {
    if (visible) frame(now)
    raf = requestAnimationFrame(loop)
  }

  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
  io.observe(canvas)
  const ro = new ResizeObserver(resize)
  ro.observe(canvas)
  resize()
  window.addEventListener("pointermove", onMove, { passive: true })
  document.addEventListener("pointerleave", onLeave)
  if (!reduce) raf = requestAnimationFrame(loop)

  return {
    destroy() {
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      window.removeEventListener("pointermove", onMove)
      document.removeEventListener("pointerleave", onLeave)
    },
  }
}
