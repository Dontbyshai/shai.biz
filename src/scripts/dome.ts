const VERT = `attribute vec2 aPos; void main(){ gl_Position = vec4(aPos,0.0,1.0); }`
const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
float bayer2(vec2 a){ a=floor(a); return fract(dot(a, vec2(0.5, a.y*0.75))); }
float bayer4(vec2 a){ return bayer2(0.5*a)*0.25 + bayer2(a); }
float bayer8(vec2 a){ return bayer4(0.5*a)*0.25 + bayer2(a); }
vec3 nearest(vec3 c){
  vec3 P[5];
  P[0]=vec3(0.980,0.980,0.973);
  P[1]=vec3(0.945,0.941,0.922);
  P[2]=vec3(0.745,0.776,0.835);
  P[3]=vec3(0.114,0.306,0.847);
  P[4]=vec3(0.067,0.075,0.094);
  vec3 best=P[0]; float bd=1e9;
  for(int i=0;i<5;i++){ vec3 d=c-P[i]; float dd=dot(d,d); if(dd<bd){bd=dd; best=P[i];} }
  return best;
}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = uv * 2.0 - 1.0;
  p.x *= uRes.x / uRes.y;
  vec2 c = vec2(0.78, -0.22);
  float d = length(p - c);
  float dome = smoothstep(0.95, 0.16, d);
  float rings = 0.5 + 0.5 * sin(d * 26.0 - uTime * 0.28);
  vec3 col = mix(vec3(0.980,0.980,0.973), vec3(0.114,0.306,0.847), dome * (0.22 + 0.38 * rings));
  col = mix(col, vec3(0.067,0.075,0.094), dome * 0.12);
  float b = bayer8(gl_FragCoord.xy) - 0.5;
  gl_FragColor = vec4(nearest(col + b * 0.16), 1.0);
}
`

export function mountDome(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false })
  if (!gl) return
  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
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
  const uRes = gl.getUniformLocation(prog, "uRes")
  const uTime = gl.getUniformLocation(prog, "uTime")
  const CELL = 3
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches
  const resize = () => {
    const r = canvas.getBoundingClientRect()
    canvas.width = Math.max(1, Math.ceil(r.width / CELL))
    canvas.height = Math.max(1, Math.ceil(r.height / CELL))
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(uRes, canvas.width, canvas.height)
  }
  const draw = (now: number) => {
    gl.uniform1f(uTime, reduce ? 8 : now / 1000)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    if (!reduce) requestAnimationFrame(draw)
  }
  new ResizeObserver(resize).observe(canvas)
  resize()
  requestAnimationFrame(draw)
}
