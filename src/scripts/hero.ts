// Interactive Chaîne des Puys / Puy-de-Dôme Bayer 4×4 dither scene
// Runs cleanly on every device (including headless/no-WebGL) at 60 fps

const BAYER4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
].map((v) => (v + 0.5) / 16)

function ridgeProfile(x: number, t: number): [number, number, number, number] {
  // x in [0, 1] across the canvas
  // 4 layered volcanic ridges of the Chaîne des Puys, with Puy de Dôme prominent at x ~ 0.58
  const puyDome =
    0.34 * Math.exp(-Math.pow((x - 0.58) / 0.145, 2)) +
    0.055 * Math.exp(-Math.pow((x - 0.58) / 0.032, 2)) // antenna/summit silhouette
  const puyPariou = 0.21 * Math.exp(-Math.pow((x - 0.28) / 0.11, 2)) - 0.03 * Math.exp(-Math.pow((x - 0.28) / 0.03, 2))
  const puyCome = 0.18 * Math.exp(-Math.pow((x - 0.84) / 0.12, 2))

  // Far ridge (misty horizon)
  const r0 =
    0.34 +
    0.16 * Math.exp(-Math.pow((x - 0.16) / 0.16, 2)) +
    0.20 * Math.exp(-Math.pow((x - 0.44) / 0.18, 2)) +
    0.17 * Math.exp(-Math.pow((x - 0.76) / 0.15, 2)) +
    0.014 * Math.sin(x * 11 + t * 0.25)

  // Mid-far ridge (Pariou + Come)
  const r1 =
    0.26 +
    puyPariou +
    puyCome +
    0.025 * Math.sin(x * 8.5 - t * 0.18) +
    0.012 * Math.cos(x * 19 + 1.2)

  // Main ridge (Puy de Dôme)
  const r2 =
    0.19 +
    puyDome +
    0.09 * Math.exp(-Math.pow((x - 0.18) / 0.13, 2)) +
    0.08 * Math.exp(-Math.pow((x - 0.88) / 0.14, 2)) +
    0.010 * Math.sin(x * 14 + t * 0.14)

  // Foreground volcanic slope
  const r3 =
    0.11 +
    0.08 * Math.exp(-Math.pow((x - 0.36) / 0.22, 2)) +
    0.07 * Math.exp(-Math.pow((x - 0.74) / 0.2, 2)) +
    0.008 * Math.sin(x * 9 - t * 0.1)

  return [r0, r1, r2, r3]
}

interface Palette {
  bg: [number, number, number]
  ink: [number, number, number]
  mid: [number, number, number]
  accent: [number, number, number]
  wash: [number, number, number]
}

function getPalette(): Palette {
  const dark = document.documentElement.dataset.theme === "dark"
  if (dark) {
    return {
      bg: [14, 16, 21],       // #0e1015
      wash: [24, 28, 38],     // #181c26
      mid: [72, 82, 102],     // #485266
      ink: [226, 232, 240],   // #e2e8f0
      accent: [96, 165, 250], // #60a5fa
    }
  }
  return {
    bg: [250, 250, 247],      // #fafaf7
    wash: [236, 235, 229],    // #ecebe5
    mid: [110, 118, 134],     // #6e7686
    ink: [15, 18, 24],        // #0f1218
    accent: [29, 78, 216],    // #1d4ed8
  }
}

export function mountHero(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d", { alpha: false })
  if (!ctx) return null

  const altEl = document.querySelector<HTMLElement>("[data-hero-alt]")
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches
  const CELL = 3
  let w = 1
  let h = 1
  let imgData = ctx.createImageData(1, 1)
  let palette = getPalette()
  let visible = true
  let raf = 0
  const start = performance.now()

  const pointer = { x: 0.58, y: 0.42, tx: 0.58, ty: 0.42, active: 0, tActive: 0 }

  const resize = () => {
    const r = canvas.getBoundingClientRect()
    w = Math.max(60, Math.min(340, Math.ceil(r.width / CELL)))
    h = Math.max(48, Math.min(260, Math.ceil(r.height / CELL)))
    canvas.width = w
    canvas.height = h
    imgData = ctx.createImageData(w, h)
    draw(performance.now())
  }

  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    if (e.clientX < r.left - 80 || e.clientX > r.right + 80 || e.clientY < r.top - 80 || e.clientY > r.bottom + 80) {
      pointer.tActive = 0
      return
    }
    pointer.tx = Math.min(1, Math.max(0, (e.clientX - r.left) / Math.max(1, r.width)))
    pointer.ty = Math.min(1, Math.max(0, (e.clientY - r.top) / Math.max(1, r.height)))
    pointer.tActive = 1
    if (altEl) {
      const [, , r2] = ridgeProfile(pointer.tx, 0)
      const meters = Math.round(780 + Math.min(1, r2 / 0.59) * 685)
      const nearPeak = Math.abs(pointer.tx - 0.58) < 0.09
      altEl.textContent = nearPeak ? "1 465 m · Puy de Dôme" : `${meters.toLocaleString("fr-FR")} m · Chaîne des Puys`
    }
    if (reduce) draw(performance.now())
  }

  const onLeave = () => {
    pointer.tActive = 0
    if (altEl) altEl.textContent = "1 465 m · Puy de Dôme"
  }

  const onTheme = () => {
    palette = getPalette()
    draw(performance.now())
  }

  function draw(now: number) {
    const t = reduce ? 4.2 : (now - start) / 1000
    const intro = reduce ? 1 : Math.min(1, t / 1.1)
    const easedIntro = 1 - Math.pow(1 - intro, 3)

    pointer.x += (pointer.tx - pointer.x) * 0.1
    pointer.y += (pointer.ty - pointer.y) * 0.1
    pointer.active += (pointer.tActive - pointer.active) * 0.08

    const data = imgData.data
    const { bg, wash, mid, ink, accent } = palette
    const pxOffset = (pointer.x - 0.5) * 0.035 * pointer.active
    const pyOffset = (pointer.y - 0.5) * 0.02 * pointer.active

    // Precompute ridge heights per column for speed
    const r0Arr = new Float32Array(w)
    const r1Arr = new Float32Array(w)
    const r2Arr = new Float32Array(w)
    const r3Arr = new Float32Array(w)

    for (let x = 0; x < w; x++) {
      const nx = x / (w - 1)
      const [a0] = ridgeProfile(nx + pxOffset * 0.4, t)
      const [, b1] = ridgeProfile(nx + pxOffset * 0.8, t)
      const [, , c2] = ridgeProfile(nx + pxOffset * 1.25, t)
      const [, , , d3] = ridgeProfile(nx + pxOffset * 1.7, t)
      r0Arr[x] = a0 * easedIntro + pyOffset * 0.2
      r1Arr[x] = b1 * easedIntro + pyOffset * 0.45
      r2Arr[x] = c2 * easedIntro + pyOffset * 0.75
      r3Arr[x] = d3 * easedIntro + pyOffset * 1.1
    }

    for (let y = 0; y < h; y++) {
      const ny = 1 - y / (h - 1) // 0 at bottom, 1 at top
      const pyDist = (y / h - pointer.y)
      const by = (y & 3) << 2

      for (let x = 0; x < w; x++) {
        const nx = x / w
        const bayer = BAYER4[by + (x & 3)]!
        const dx = nx - pointer.x
        const dist2 = dx * dx + pyDist * pyDist * 0.7
        const lamp = Math.exp(-dist2 * 14) * pointer.active

        const r0 = r0Arr[x]!
        const r1 = r1Arr[x]!
        const r2 = r2Arr[x]!
        const r3 = r3Arr[x]!

        // Topographic field & subtle sky grid
        let col = bg

        if (ny < r3) {
          // Foreground darkest ridge with fine contour steps
          const depth = (r3 - ny) / Math.max(0.05, r3)
          const contour = Math.abs(((ny * 26) % 1) - 0.5) < 0.06
          const shade = 0.62 + depth * 0.34 - lamp * 0.22
          if (contour && lamp > 0.16) {
            col = accent
          } else {
            col = shade > bayer ? ink : mid
          }
        } else if (ny < r2) {
          // Puy de Dôme main ridge — crisp cobalt crest + ink Bayer dither body
          const distFromCrest = r2 - ny
          const isCrest = distFromCrest < 0.016
          const contour = Math.abs(((ny * 22 + nx * 0.8) % 1) - 0.5) < 0.055
          const shade = Math.min(0.95, 0.32 + distFromCrest * 1.9 + lamp * 0.18)
          if (isCrest) {
            col = (0.72 + lamp * 0.28) > bayer ? accent : ink
          } else if (contour) {
            col = (0.45 + lamp * 0.5) > bayer ? accent : wash
          } else {
            col = shade > bayer ? (lamp > 0.28 && bayer > 0.45 ? accent : ink) : wash
          }
        } else if (ny < r1) {
          // Mid-far ridge (Pariou & Côme)
          const distFromCrest = r1 - ny
          const shade = Math.min(0.8, 0.16 + distFromCrest * 1.5 + lamp * 0.16)
          if (distFromCrest < 0.012) {
            col = 0.65 > bayer ? mid : bg
          } else {
            col = shade > bayer ? (lamp > 0.38 ? accent : mid) : bg
          }
        } else if (ny < r0) {
          // Far horizon ridge
          const distFromCrest = r0 - ny
          const shade = Math.min(0.45, 0.08 + distFromCrest * 0.9 + lamp * 0.12)
          col = shade > bayer ? wash : bg
        } else {
          // Sky: subtle topo grid + soft pointer halo + tiny altitude stars/beacon near Puy de Dôme
          const gridX = (x % 24) === 0
          const gridY = (y % 24) === 0
          const beaconDx = nx - (0.58 - pxOffset * 1.25)
          const beaconDy = ny - (r2 + 0.045)
          const beacon = Math.exp(-(beaconDx * beaconDx * 420 + beaconDy * beaconDy * 420))
          const pulse = 0.65 + 0.35 * Math.sin(t * 2.2)
          if (beacon * pulse > bayer * 0.85) {
            col = accent
          } else if (lamp * 0.32 > bayer) {
            col = accent
          } else if ((gridX && gridY) && 0.5 > bayer) {
            col = mid
          } else if (ny < r0 + 0.14) {
            const mist = (1 - (ny - r0) / 0.14) * 0.14
            col = mist > bayer ? wash : bg
          }
        }

        const idx = (y * w + x) << 2
        data[idx] = col[0]
        data[idx + 1] = col[1]
        data[idx + 2] = col[2]
        data[idx + 3] = 255
      }
    }

    ctx!.putImageData(imgData, 0, 0)
  }

  const loop = (now: number) => {
    if (visible) draw(now)
    raf = requestAnimationFrame(loop)
  }

  const io = new IntersectionObserver(([e]) => {
    visible = !!e?.isIntersecting
  })
  io.observe(canvas)
  const ro = new ResizeObserver(resize)
  ro.observe(canvas)
  window.addEventListener("pointermove", onMove, { passive: true })
  canvas.addEventListener("pointerleave", onLeave)
  window.addEventListener("themechange", onTheme)
  resize()

  if (!reduce) raf = requestAnimationFrame(loop)

  return {
    destroy() {
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      window.removeEventListener("pointermove", onMove)
      canvas.removeEventListener("pointerleave", onLeave)
      window.removeEventListener("themechange", onTheme)
    },
  }
}
