// Full-screen 100vw × 100vh interactive Bayer 4×4 pixel backdrop
// Pure white / ice-slate in light mode, pure carbon black in dark mode (zero brown/beige)

const BAYER4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
].map((v) => (v + 0.5) / 16)

export function mountPixelBackdrop(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d", { alpha: false })
  if (!ctx) return

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches
  const CELL = 4
  let w = 1
  let h = 1
  let img = ctx.createImageData(1, 1)
  const ptr = { x: 0.72, y: 0.28, tx: 0.72, ty: 0.28, on: 0, ton: 0 }
  const start = performance.now()

  const getColors = () => {
    const dark = document.documentElement.dataset.theme === "dark"
    if (dark) {
      return {
        bg: [0, 0, 0] as const,         // #000000 Bitixe pure black
        dot: [28, 28, 32] as const,     // #1c1c20 neutral dark gray
        accent: [59, 130, 246] as const, // #3b82f6
      }
    }
    return {
      bg: [247, 247, 248] as const,     // #f7f7f8 neutral light
      dot: [222, 222, 228] as const,    // #dedee4 neutral gray
      accent: [29, 78, 216] as const,   // #1d4ed8
    }
  }

  const draw = (now: number) => {
    const t = reduce ? 2 : (now - start) / 1000
    ptr.x += (ptr.tx - ptr.x) * 0.08
    ptr.y += (ptr.ty - ptr.y) * 0.08
    ptr.on += (ptr.ton - ptr.on) * 0.06

    const { bg, dot, accent } = getColors()
    const d = img.data

    for (let y = 0; y < h; y++) {
      const ny = y / h
      const by = (y & 3) << 2
      const dy = ny - ptr.y
      for (let x = 0; x < w; x++) {
        const nx = x / w
        const b = BAYER4[by + (x & 3)]!
        const dx = (nx - ptr.x) * (w / Math.max(1, h))
        const lamp = Math.exp(-(dx * dx + dy * dy) * 5.5) * ptr.on

        // Subtle sweeping topographic Bayer wave across the entire viewport
        const wave =
          0.18 * Math.exp(-Math.pow((nx - 0.82) * 1.6, 2) - Math.pow((ny - 0.18) * 1.6, 2)) +
          0.16 * Math.exp(-Math.pow((nx - 0.14) * 1.7, 2) - Math.pow((ny - 0.86) * 1.7, 2)) +
          0.06 * (0.5 + 0.5 * Math.sin(nx * 6 + ny * 4 - t * 0.35))

        let c: readonly [number, number, number] = bg
        if (lamp * 0.42 > b) {
          c = accent
        } else if (wave + lamp * 0.25 > b) {
          c = dot
        }

        const i = (y * w + x) << 2
        d[i] = c[0]
        d[i + 1] = c[1]
        d[i + 2] = c[2]
        d[i + 3] = 255
      }
    }
    ctx.putImageData(img, 0, 0)
  }

  const resize = () => {
    w = Math.max(80, Math.min(480, Math.ceil(window.innerWidth / CELL)))
    h = Math.max(60, Math.min(300, Math.ceil(window.innerHeight / CELL)))
    canvas.width = w
    canvas.height = h
    img = ctx.createImageData(w, h)
    draw(performance.now())
  }

  window.addEventListener(
    "pointermove",
    (e) => {
      ptr.tx = e.clientX / Math.max(1, window.innerWidth)
      ptr.ty = e.clientY / Math.max(1, window.innerHeight)
      ptr.ton = 1
      if (reduce) draw(performance.now())
    },
    { passive: true },
  )
  document.addEventListener("pointerleave", () => {
    ptr.ton = 0
  })
  window.addEventListener("resize", resize, { passive: true })
  window.addEventListener("themechange", () => draw(performance.now()))
  resize()

  if (!reduce) {
    const loop = (now: number) => {
      if (!document.hidden) draw(now)
      requestAnimationFrame(loop)
    }
    requestAnimationFrame(loop)
  }
}
