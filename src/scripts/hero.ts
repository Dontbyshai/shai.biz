// Interactive Chaîne des Puys / Puy-de-Dôme Bayer 4×4 dither scene
// Pure crisp white / cool slate / cobalt in light mode, carbon black in dark mode

const BAYER4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
].map((v) => (v + 0.5) / 16)

function ridgeProfile(x: number, t: number): [number, number, number, number] {
  // Puy de Dôme positioned at x ~ 0.34 so the summit stands clean on the left while bio sits bottom-right
  const puyDome =
    0.36 * Math.exp(-Math.pow((x - 0.34) / 0.135, 2)) +
    0.065 * Math.exp(-Math.pow((x - 0.34) / 0.026, 2))
  const puyPariou = 0.22 * Math.exp(-Math.pow((x - 0.14) / 0.10, 2)) - 0.03 * Math.exp(-Math.pow((x - 0.14) / 0.028, 2))
  const puyCome = 0.21 * Math.exp(-Math.pow((x - 0.64) / 0.12, 2))
  const puyRight = 0.17 * Math.exp(-Math.pow((x - 0.88) / 0.11, 2))

  const r0 =
    0.36 +
    0.16 * Math.exp(-Math.pow((x - 0.22) / 0.16, 2)) +
    0.20 * Math.exp(-Math.pow((x - 0.54) / 0.18, 2)) +
    0.17 * Math.exp(-Math.pow((x - 0.82) / 0.15, 2)) +
    0.014 * Math.sin(x * 11 + t * 0.25)

  const r1 =
    0.26 +
    puyPariou +
    puyCome +
    puyRight +
    0.022 * Math.sin(x * 8.5 - t * 0.18)

  const r2 =
    0.18 +
    puyDome +
    0.10 * Math.exp(-Math.pow((x - 0.72) / 0.15, 2)) +
    0.010 * Math.sin(x * 14 + t * 0.14)

  const r3 =
    0.10 +
    0.08 * Math.exp(-Math.pow((x - 0.26) / 0.22, 2)) +
    0.07 * Math.exp(-Math.pow((x - 0.76) / 0.2, 2)) +
    0.008 * Math.sin(x * 9 - t * 0.1)

  return [r0, r1, r2, r3]
}

interface Palette {
  bg: [number, number, number]
  wash: [number, number, number]
  mid: [number, number, number]
  ink: [number, number, number]
  accent: [number, number, number]
}

function getPalette(): Palette {
  const dark = document.documentElement.dataset.theme === "dark"
  if (dark) {
    return {
      bg: [17, 20, 29],        // #11141d
      wash: [28, 35, 51],      // #1c2333
      mid: [71, 85, 105],      // #475569
      ink: [226, 232, 240],    // #e2e8f0
      accent: [96, 165, 250],  // #60a5fa
    }
  }
  return {
    bg: [255, 255, 255],       // #ffffff (pure white!)
    wash: [226, 232, 240],     // #e2e8f0 (cool slate)
    mid: [100, 116, 139],      // #64748b
    ink: [10, 12, 16],         // #0a0c10
    accent: [29, 78, 216],     // #1d4ed8 (cobalt)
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
  const pointer = { x: 0.34, y: 0.38, tx: 0.34, ty: 0.38, active: 0, tActive: 0 }

  const resize = () => {
    const r = canvas.getBoundingClientRect()
    w = Math.max(80, Math.min(380, Math.ceil(r.width / CELL)))
    h = Math.max(60, Math.min(260, Math.ceil(r.height / CELL)))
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
      const meters = Math.round(780 + Math.min(1, r2 / 0.6) * 685)
      const nearPeak = Math.abs(pointer.tx - 0.34) < 0.09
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
    const intro = reduce ? 1 : Math.min(1, t / 0.9)
    const easedIntro = 1 - Math.pow(1 - intro, 3)

    pointer.x += (pointer.tx - pointer.x) * 0.1
    pointer.y += (pointer.ty - pointer.y) * 0.1
    pointer.active += (pointer.tActive - pointer.active) * 0.08

    const data = imgData.data
    const { bg, wash, mid, ink, accent } = palette
    const pxOffset = (pointer.x - 0.5) * 0.035 * pointer.active
    const pyOffset = (pointer.y - 0.5) * 0.02 * pointer.active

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
      const ny = 1 - y / (h - 1)
      const pyDist = y / h - pointer.y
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

        let col = bg

        if (ny < r3) {
          const depth = (r3 - ny) / Math.max(0.05, r3)
          const contour = Math.abs(((ny * 26) % 1) - 0.5) < 0.06
          const shade = 0.62 + depth * 0.34 - lamp * 0.22
          col = contour && lamp > 0.16 ? accent : shade > bayer ? ink : mid
        } else if (ny < r2) {
          const distFromCrest = r2 - ny
          const isCrest = distFromCrest < 0.018
          const contour = Math.abs(((ny * 22 + nx * 0.8) % 1) - 0.5) < 0.055
          const shade = Math.min(0.95, 0.3 + distFromCrest * 1.9 + lamp * 0.18)
          if (isCrest) {
            col = 0.75 + lamp * 0.25 > bayer ? accent : ink
          } else if (contour) {
            col = 0.45 + lamp * 0.5 > bayer ? accent : wash
          } else {
            col = shade > bayer ? (lamp > 0.28 && bayer > 0.45 ? accent : ink) : wash
          }
        } else if (ny < r1) {
          const distFromCrest = r1 - ny
          const shade = Math.min(0.75, 0.16 + distFromCrest * 1.4 + lamp * 0.16)
          col = distFromCrest < 0.012 ? (0.65 > bayer ? mid : bg) : shade > bayer ? (lamp > 0.38 ? accent : mid) : bg
        } else if (ny < r0) {
          const distFromCrest = r0 - ny
          const shade = Math.min(0.45, 0.08 + distFromCrest * 0.85 + lamp * 0.12)
          col = shade > bayer ? wash : bg
        } else {
          const gridX = x % 22 === 0
          const gridY = y % 22 === 0
          const beaconDx = nx - (0.34 - pxOffset * 1.25)
          const beaconDy = ny - (r2 + 0.045)
          const beacon = Math.exp(-(beaconDx * beaconDx * 420 + beaconDy * beaconDy * 420))
          const pulse = 0.65 + 0.35 * Math.sin(t * 2.2)
          if (beacon * pulse > bayer * 0.85) {
            col = accent
          } else if (lamp * 0.34 > bayer) {
            col = accent
          } else if (gridX && gridY && 0.55 > bayer) {
            col = mid
          } else if (ny < r0 + 0.15) {
            const mist = (1 - (ny - r0) / 0.15) * 0.16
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
