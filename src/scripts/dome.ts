const BAYER4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
].map((v) => (v + 0.5) / 16)

export function mountDome(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d", { alpha: false })
  if (!ctx) return

  const CELL = 3
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches
  let w = 1
  let h = 1
  let imgData = ctx.createImageData(1, 1)
  let visible = false
  
  const colors = () => {
    const dark = document.documentElement.dataset.theme === "dark"
    return dark
      ? { bg: [14, 16, 21], ridge: [42, 48, 62], accent: [96, 165, 250] }
      : { bg: [250, 250, 247], ridge: [185, 190, 200], accent: [29, 78, 216] }
  }

  const draw = (now: number) => {
    const t = reduce ? 0 : now / 1000
    const { bg, ridge, accent } = colors()
    const d = imgData.data
    for (let x = 0; x < w; x++) {
      const nx = x / Math.max(1, w - 1)
      const h1 =
        0.24 +
        0.38 * Math.exp(-Math.pow((nx - 0.52) / 0.16, 2)) +
        0.18 * Math.exp(-Math.pow((nx - 0.22) / 0.14, 2)) +
        0.16 * Math.exp(-Math.pow((nx - 0.82) / 0.13, 2)) +
        0.02 * Math.sin(nx * 12 + t * 0.4)
      for (let y = 0; y < h; y++) {
        const ny = 1 - y / Math.max(1, h - 1)
        const b = BAYER4[((y & 3) << 2) + (x & 3)]!
        let c = bg
        if (ny < h1) {
          const crest = h1 - ny < 0.05
          const shade = 0.22 + (h1 - ny) * 0.9
          if (crest && 0.65 > b) c = accent
          else if (shade > b) c = ridge
        }
        const i = (y * w + x) << 2
        d[i] = c[0]!
        d[i + 1] = c[1]!
        d[i + 2] = c[2]!
        d[i + 3] = 255
      }
    }
    ctx.putImageData(imgData, 0, 0)
  }

  const resize = () => {
    const r = canvas.getBoundingClientRect()
    w = Math.max(60, Math.min(480, Math.ceil(r.width / CELL)))
    h = Math.max(16, Math.min(48, Math.ceil(r.height / CELL)))
    canvas.width = w
    canvas.height = h
    imgData = ctx.createImageData(w, h)
    draw(performance.now())
  }

  const loop = (now: number) => {
    if (visible) draw(now)
    requestAnimationFrame(loop)
  }

  const io = new IntersectionObserver(([e]) => {
    visible = !!e?.isIntersecting
  })
  io.observe(canvas)
  new ResizeObserver(resize).observe(canvas)
  window.addEventListener("themechange", () => draw(performance.now()))
  resize()
  if (!reduce) requestAnimationFrame(loop)
}
