// Carte pixel « Landogne & les Puys » — même rendu Bayer 4×4 que la bannière de présentation.
// Vue du dessus : Landogne (Combrailles) à l'ouest, Chaîne des Puys au centre, Clermont-Ferrand à l'est.
// Positions relatives en km autour de Landogne (aucune coordonnée affichée).

const BAYER4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
].map((v) => (v + 0.5) / 16)

type RGB = [number, number, number]
interface Palette { bg: RGB; wash: RGB; mid: RGB; ink: RGB; accent: RGB }

function getPalette(): Palette {
  const dark = document.documentElement.dataset.theme === "dark"
  if (dark) {
    return {
      bg: [17, 20, 29],
      wash: [28, 35, 51],
      mid: [71, 85, 105],
      ink: [226, 232, 240],
      accent: [96, 165, 250],
    }
  }
  return {
    bg: [255, 255, 255],
    wash: [226, 232, 240],
    mid: [100, 116, 139],
    ink: [10, 12, 16],
    accent: [29, 78, 216],
  }
}

// km est / km nord depuis Landogne
interface Peak { id: string; x: number; y: number; h: number; s: number }
const PEAKS: Peak[] = [
  { id: "louchadiere", x: 21.6, y: -3.4, h: 0.42, s: 1.15 },
  { id: "sarcoui", x: 25.2, y: -7.05, h: 0.38, s: 1.0 },
  { id: "come", x: 22.4, y: -9.6, h: 0.5, s: 1.25 },
  { id: "pariou", x: 24.4, y: -10.2, h: 0.44, s: 1.05 },
  { id: "dome", x: 23.8, y: -11.75, h: 0.78, s: 1.35 },
  { id: "laschamp", x: 23.6, y: -15.6, h: 0.46, s: 1.15 },
  { id: "lassolas", x: 23.35, y: -18.5, h: 0.4, s: 1.05 },
  { id: "gravenoire", x: 29.6, y: -13.6, h: 0.22, s: 0.9 },
]
const LANDOGNE = { x: 0, y: 0 }
const CLERMONT = { x: 33, y: -11.3 }

function hash(ix: number, iy: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295
}
function noise(x: number, y: number): number {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = x - ix
  const fy = y - iy
  const sx = fx * fx * (3 - 2 * fx)
  const sy = fy * fy * (3 - 2 * fy)
  const a = hash(ix, iy)
  const b = hash(ix + 1, iy)
  const c = hash(ix, iy + 1)
  const d = hash(ix + 1, iy + 1)
  return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy
}
function fbm(x: number, y: number): number {
  return 0.55 * noise(x, y) + 0.3 * noise(x * 2.1 + 7.3, y * 2.1 - 3.1) + 0.15 * noise(x * 4.3 - 1.7, y * 4.3 + 5.9)
}

function elevation(x: number, y: number): number {
  // Combrailles : plateau vallonné autour de 650–750 m
  let e = 0.3 + 0.16 * fbm(x * 0.16 + 2, y * 0.16 + 5) + 0.05 * fbm(x * 0.45, y * 0.45)
  // plateau des Dômes : socle allongé nord-sud sous la chaîne
  const ridgeX = 23.7 + 0.5 * Math.sin(y * 0.14)
  e += 0.2 * Math.exp(-Math.pow((x - ridgeX) / 4.2, 2)) * Math.exp(-Math.pow((y + 11) / 16, 4))
  for (const p of PEAKS) {
    const dx = x - p.x
    const dy = y - p.y
    e += p.h * Math.exp(-(dx * dx + dy * dy) / (2 * p.s * p.s))
    // cratère léger sur les puys à cratère
    if (p.id === "pariou" || p.id === "come" || p.id === "lassolas") {
      e -= p.h * 0.22 * Math.exp(-(dx * dx + dy * dy) / (2 * 0.32 * 0.32))
    }
  }
  // faille de Limagne : descente vers la plaine à l'est
  const fault = 28.3 + 0.7 * Math.sin(y * 0.11 + 1)
  const east = 1 / (1 + Math.exp(-(x - fault) / 0.9))
  const plain = 0.1 + 0.05 * fbm(x * 0.2 + 9, y * 0.2)
  e = e * (1 - east) + plain * east
  return e
}

export function mountLandogneMap(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>("canvas")
  if (!canvas) return null
  const ctx = canvas.getContext("2d", { alpha: false })
  if (!ctx) return null

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches
  const CELL = 3
  let w = 1
  let h = 1
  let imgData = ctx.createImageData(1, 1)
  let palette = getPalette()
  let field = new Float32Array(1)
  let visible = true
  let raf = 0
  const start = performance.now()
  const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, active: 0, tActive: 0 }

  // projection km -> cellules
  let scale = 1 // cellules par km
  let ox = 0
  let oy = 0
  const toCell = (p: { x: number; y: number }) => ({ cx: ox + p.x * scale, cy: oy - p.y * scale })

  const placeLabels = () => {
    const labels = root.querySelectorAll<HTMLElement>("[data-map-pt]")
    const pts: Record<string, { x: number; y: number }> = { landogne: LANDOGNE, clermont: CLERMONT }
    for (const p of PEAKS) pts[p.id] = p
    labels.forEach((el) => {
      const p = pts[el.dataset.mapPt || ""]
      if (!p) return
      const { cx, cy } = toCell(p)
      el.style.left = `${(cx / w) * 100}%`
      el.style.top = `${(cy / h) * 100}%`
    })
  }

  const resize = () => {
    const r = canvas.getBoundingClientRect()
    w = Math.max(60, Math.ceil(r.width / CELL))
    h = Math.max(60, Math.ceil(r.height / CELL))
    canvas.width = w
    canvas.height = h
    imgData = ctx.createImageData(w, h)

    // fenêtre : de l'ouest de Landogne jusqu'à l'est de Clermont, toute la chaîne nord-sud
    const xMin = -7.5
    const xMax = 40.5
    const yMax = 6.5
    const yMin = -25.5
    const spanX = xMax - xMin
    const spanY = yMax - yMin
    scale = Math.min(w / spanX, h / spanY)
    // centre la fenêtre requise, puis étend pour remplir tout le canvas
    const cxKm = (xMin + xMax) / 2
    const cyKm = (yMin + yMax) / 2
    ox = w / 2 - cxKm * scale
    oy = h / 2 + cyKm * scale

    field = new Float32Array(w * h)
    for (let y = 0; y < h; y++) {
      const ky = (oy - y) / scale
      for (let x = 0; x < w; x++) {
        const kx = (x - ox) / scale
        field[y * w + x] = elevation(kx, ky)
      }
    }
    placeLabels()
    draw(performance.now())
  }

  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    if (e.clientX < r.left - 40 || e.clientX > r.right + 40 || e.clientY < r.top - 40 || e.clientY > r.bottom + 40) {
      pointer.tActive = 0
      return
    }
    pointer.tx = Math.min(1, Math.max(0, (e.clientX - r.left) / Math.max(1, r.width)))
    pointer.ty = Math.min(1, Math.max(0, (e.clientY - r.top) / Math.max(1, r.height)))
    pointer.tActive = 1
    if (reduce) draw(performance.now())
  }
  const onLeave = () => {
    pointer.tActive = 0
  }
  const onTheme = () => {
    palette = getPalette()
    draw(performance.now())
  }

  const STEP = 0.045

  function draw(now: number) {
    const t = reduce ? 2 : (now - start) / 1000
    pointer.x += (pointer.tx - pointer.x) * 0.12
    pointer.y += (pointer.ty - pointer.y) * 0.12
    pointer.active += (pointer.tActive - pointer.active) * 0.1

    const data = imgData.data
    const { bg, wash, mid, ink, accent } = palette
    const L = toCell(LANDOGNE)
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.2)
    const ring = ((t * 0.45) % 1) * 9

    for (let y = 0; y < h; y++) {
      const by = (y & 3) << 2
      for (let x = 0; x < w; x++) {
        const i = y * w + x
        const e = field[i]!
        const bayer = BAYER4[by + (x & 3)]!
        const dxp = x / w - pointer.x
        const dyp = y / h - pointer.y
        const lamp = Math.exp(-(dxp * dxp + dyp * dyp) * 16) * pointer.active

        // courbes de niveau
        const lv = e / STEP
        const f = lv - Math.floor(lv)
        const idx5 = Math.floor(lv) % 5 === 0
        const contour = f < (idx5 ? 0.16 : 0.09)

        let col: RGB
        if (e < 0.2) {
          // plaine de Limagne
          col = contour ? (0.55 > bayer ? mid : wash) : 0.22 + lamp * 0.2 > bayer ? wash : bg
        } else if (e < 0.42) {
          col = contour ? (0.6 + lamp * 0.3 > bayer ? mid : wash) : 0.3 + lamp * 0.25 > bayer ? wash : bg
        } else if (e < 0.62) {
          col = contour ? (0.7 > bayer ? mid : wash) : 0.42 + lamp * 0.25 > bayer ? mid : wash
        } else if (e < 0.82) {
          col = contour ? (0.6 > bayer ? ink : mid) : 0.5 + lamp * 0.2 > bayer ? mid : wash
        } else {
          col = contour ? (0.7 > bayer ? ink : mid) : 0.55 + lamp * 0.2 > bayer ? ink : mid
        }
        if (lamp > 0.35 && contour && lamp > bayer) col = accent

        // halo et point de Landogne
        const dl = Math.hypot(x - L.cx, y - L.cy)
        if (dl < 1.6) col = accent
        else if (dl < 3.2 + pulse * 0.8 && dl > 2.2 && 0.55 + pulse * 0.3 > bayer) col = accent
        else if (Math.abs(dl - ring) < 0.7 && ring > 3 && (1 - ring / 9) * 0.8 > bayer) col = accent

        const k = i << 2
        data[k] = col[0]
        data[k + 1] = col[1]
        data[k + 2] = col[2]
        data[k + 3] = 255
      }
    }

    // Clermont-Ferrand : petit carré accent
    const C = toCell(CLERMONT)
    for (let yy = -1; yy <= 1; yy++) {
      for (let xx = -1; xx <= 1; xx++) {
        const x = Math.round(C.cx) + xx
        const y = Math.round(C.cy) + yy
        if (x < 0 || y < 0 || x >= w || y >= h) continue
        if (Math.abs(xx) === 1 && Math.abs(yy) === 1) continue
        const k = (y * w + x) << 2
        data[k] = accent[0]
        data[k + 1] = accent[1]
        data[k + 2] = accent[2]
      }
    }
    // sommets : petit triangle pixel
    for (const p of PEAKS) {
      const P = toCell(p)
      const px = Math.round(P.cx)
      const py = Math.round(P.cy)
      const col = p.id === "dome" ? accent : ink
      const rows = [[0, 0], [-1, 1], [0, 1], [1, 1]]
      for (const [dx, dy] of rows) {
        const x = px + dx!
        const y = py + dy!
        if (x < 0 || y < 0 || x >= w || y >= h) continue
        const k = (y * w + x) << 2
        data[k] = col[0]
        data[k + 1] = col[1]
        data[k + 2] = col[2]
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
