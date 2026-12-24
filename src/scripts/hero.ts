/**
 * Haut de page en WebGL, sur fond blanc : le logo S, tramé
 * par une matrice de Bayer 8×8. Le pointeur éclaire la trame,
 * le défilement la dissout.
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
uniform sampler2D uLogo;
uniform sampler2D uBody;
uniform float uLogoAspect;

const float TH = -0.34383;
const vec2 OC = vec2(496.0, 331.0);
const vec2 OAB = vec2(410.0, 68.0);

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
  for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}

vec3 nearest(vec3 c) {
  vec3 P[9];
  P[0] = vec3(1.000, 1.000, 1.000);
  P[1] = vec3(0.937, 0.914, 1.000);
  P[2] = vec3(0.827, 0.769, 1.000);
  P[3] = vec3(0.663, 0.545, 1.000);
  P[4] = vec3(0.514, 0.188, 1.000);
  P[5] = vec3(0.290, 0.188, 0.878);
  P[6] = vec3(0.063, 0.047, 0.325);
  P[7] = vec3(0.890, 0.310, 0.860);
  P[8] = vec3(0.969, 0.651, 0.941);
  vec3 best = P[0];
  float bd = 1e9;
  for (int i = 0; i < 9; i++) {
    vec3 d = c - P[i];
    float dd = dot(d, d);
    if (dd < bd) { bd = dd; best = P[i]; }
  }
  return best;
}

vec4 moon(vec2 px, float ang, float R) {
  vec2 local = vec2(OAB.x * cos(ang), OAB.y * sin(ang));
  mat2 rot = mat2(cos(TH), sin(TH), -sin(TH), cos(TH));
  vec2 m = OC + rot * local;
  vec2 d = (px - m) / R;
  float r2 = dot(d, d);
  float cov = smoothstep(1.0, 0.9, r2);
  float z = sqrt(max(0.0, 1.0 - r2));
  vec3 n = vec3(d.x, -d.y, z);
  vec3 L = normalize(vec3(-0.5, 0.6, 0.7));
  float diff = clamp(dot(n, L), 0.0, 1.0);
  vec3 col = mix(vec3(0.10, 0.06, 0.50), vec3(0.55, 0.22, 1.0), diff);
  col += vec3(0.90, 0.30, 0.86) * pow(1.0 - z, 3.0) * 0.55;
  col += vec3(1.0) * pow(clamp(dot(normalize(vec3(-0.3, 0.4, 1.0)), n), 0.0, 1.0), 40.0) * 0.9;
  return vec4(col, cov);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  float m = min(uRes.x, uRes.y);
  vec2 p = (frag - 0.5 * uRes) / m;
  vec2 mouse = (uMouse - 0.5 * uRes) / m;
  float t = uTime;
  bool wide = uWide > 0.5;

  float md = length(p - mouse);
  float lamp = exp(-md * md * 16.0) * uMouseOn;

  vec2 c = vec2(wide ? 0.30 : 0.02, wide ? 0.02 : 0.36);
  c += mouse * 0.03 * uMouseOn;
  float lw = wide ? 0.98 : 0.78;

  float f = fbm(p * 1.8 + vec2(t * 0.015, -t * 0.01));
  float halo = exp(-length((p - c) * vec2(0.8, 1.3)) * 2.1);
  float fog = clamp(halo * 0.62 + (f - 0.42) * 0.22 * halo + lamp * 0.5, 0.0, 1.0) * (0.35 + 0.65 * uForm);
  vec3 col = mix(vec3(1.0), vec3(0.80, 0.72, 1.0), fog);

  vec2 warp = vec2(fbm(p * 3.0 + t * 0.2), fbm(p * 3.0 - t * 0.2 + 7.3)) - 0.5;
  vec2 lp = p + warp * (0.9 * (1.0 - uForm) + 0.03 * lamp);
  vec2 luv = (lp - c) / vec2(lw, lw / uLogoAspect) + 0.5;
  luv.y = 1.0 - luv.y;
  vec4 logo = vec4(0.0);
  float body = 0.0;
  bool inside = luv.x > 0.0 && luv.x < 1.0 && luv.y > 0.0 && luv.y < 1.0;
  if (inside) { logo = texture2D(uLogo, luv); body = texture2D(uBody, luv).r; }
  float grain = noise(frag * 0.35);
  float appear = smoothstep(grain - 0.1, grain + 0.1, uForm * 1.2 - 0.1);
  float vanish = smoothstep(grain - 0.15, grain + 0.15, uScroll * 1.4);
  float k = appear * (1.0 - vanish);
  col = col * (1.0 - logo.a * k) + logo.rgb * (1.0 + lamp * 0.12) * k;

  vec2 px = luv * vec2(936.0, 593.0);
  float live = smoothstep(0.75, 1.0, uForm) * (1.0 - vanish);
  float spin = t * 0.42;
  for (int i = 0; i < 2; i++) {
    float ang = spin + (i == 0 ? 0.6 : 3.74);
    float R = i == 0 ? 36.0 : 27.0;
    vec4 mo = moon(px, ang, R);
    bool front = sin(ang) > 0.0;
    float a = mo.a * live * (front ? 1.0 : (1.0 - body) * 0.92);
    col = mix(col, mo.rgb * (front ? 1.0 : 0.88), a);
  }

  float b = bayer8(frag) - 0.5;
  vec3 dc = nearest(col + b * 0.2);
  gl_FragColor = vec4(dc, 1.0);
}
`

type Hero = { destroy(): void }

export function mountHero(canvas: HTMLCanvasElement, logoSrc: string, bodySrc: string): Hero | null {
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
  const uForm = u("uForm"), uScroll = u("uScroll"), uWide = u("uWide"), uLogoAspect = u("uLogoAspect")

  const makeTex = (unit: number, uniform: string) => {
    const tex = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]))
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    gl.uniform1i(u(uniform), unit)
    return tex
  }
  const logoTex = makeTex(0, "uLogo")
  const bodyTex = makeTex(1, "uBody")
  gl.uniform1f(uLogoAspect, 936 / 593)

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches
  const CELL = 3
  let w = 0, h = 0
  let start = performance.now()
  let pending = 2
  let loaded = false
  let raf = 0
  let visible = true
  const mouse = { x: 0, y: 0, tx: 0, ty: 0, on: 0, ton: 0 }

  const load = (src: string, unit: number, tex: WebGLTexture | null, aspect = false) => {
    const img = new Image()
    img.onload = () => {
      gl.activeTexture(gl.TEXTURE0 + unit)
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
      if (aspect) gl.uniform1f(uLogoAspect, img.naturalWidth / img.naturalHeight)
      if (--pending === 0) { loaded = true; start = performance.now(); if (reduce) frame(performance.now()) }
    }
    img.src = src
  }
  load(logoSrc, 0, logoTex, true)
  load(bodySrc, 1, bodyTex)

  const resize = () => {
    const r = canvas.getBoundingClientRect()
    w = Math.max(1, Math.ceil(r.width / CELL))
    h = Math.max(1, Math.ceil(r.height / CELL))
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
    const form = reduce ? (loaded ? 1 : 0) : loaded ? Math.min(1, t / 2.2) : 0
    const eased = 1 - Math.pow(1 - form, 3)
    mouse.x += (mouse.tx - mouse.x) * 0.12
    mouse.y += (mouse.ty - mouse.y) * 0.12
    mouse.on += (mouse.ton - mouse.on) * 0.08
    const r = canvas.getBoundingClientRect()
    const scroll = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height * 0.9)))
    gl.uniform1f(uTime, reduce ? 12 : now / 1000)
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
