export function initSiteMotion() {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches

  // 1. Sticky header state
  const header = document.querySelector<HTMLElement>("[data-header]")
  if (header) {
    const syncHeader = () => header.classList.toggle("is-scrolled", window.scrollY > 12)
    syncHeader()
    window.addEventListener("scroll", syncHeader, { passive: true })
  }

  // 2. Mobile menu toggle
  const menuBtn = document.querySelector<HTMLButtonElement>("[data-menu-toggle]")
  const menuPanel = document.querySelector<HTMLElement>("[data-menu-panel]")
  if (menuBtn && menuPanel) {
    const setOpen = (open: boolean) => {
      menuBtn.setAttribute("aria-expanded", String(open))
      menuPanel.hidden = !open
      document.body.classList.toggle("menu-open", open)
    }
    menuBtn.addEventListener("click", () => setOpen(Boolean(menuPanel.hidden)))
    menuPanel.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setOpen(false)))
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !menuPanel.hidden) setOpen(false)
    })
  }

  // 3. Theme toggle (Light / Dark)
  const themeBtns = document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]")
  const applyTheme = (theme: "light" | "dark", persist = true) => {
    document.documentElement.dataset.theme = theme
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (meta) meta.content = theme === "dark" ? "#090b10" : "#f8fafc"
    if (persist) {
      try {
        localStorage.setItem("shai-theme", theme)
      } catch {}
    }
    window.dispatchEvent(new CustomEvent("themechange", { detail: { theme } }))
  }
  themeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark"
      applyTheme(next, true)
    })
  })
  const mq = matchMedia("(prefers-color-scheme: dark)")
  mq.addEventListener("change", (e) => {
    let saved: string | null = null
    try {
      saved = localStorage.getItem("shai-theme")
    } catch {}
    if (saved !== "dark" && saved !== "light") applyTheme(e.matches ? "dark" : "light", false)
  })

  // 4. Live Paris clock (Europe/Paris)
  const clocks = document.querySelectorAll<HTMLElement>("[data-paris-time]")
  if (clocks.length > 0) {
    const fmt = new Intl.DateTimeFormat("fr-FR", {
      timeZone: "Europe/Paris",
      hour: "2-digit",
      minute: "2-digit",
    })
    const tick = () => {
      const str = fmt.format(new Date())
      clocks.forEach((el) => {
        el.textContent = `${str} CET`
      })
    }
    tick()
    setInterval(tick, 30_000)
  }

  // 5. Scroll reveal with gentle stagger
  const revealEls = [...document.querySelectorAll<HTMLElement>("[data-reveal]")]
  if (revealEls.length > 0) {
    if (reduce || !("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("is-visible"))
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue
            entry.target.classList.add("is-visible")
            io.unobserve(entry.target)
          }
        },
        { rootMargin: "0px 0px -6% 0px", threshold: 0.05 },
      )
      revealEls.forEach((el) => io.observe(el))
    }
  }

  // 6. Animated numeric counters
  const counters = [...document.querySelectorAll<HTMLElement>("[data-count]")]
  if (counters.length > 0 && !reduce && "IntersectionObserver" in window) {
    const cio = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const el = entry.target as HTMLElement
          cio.unobserve(el)
          const target = Number(el.dataset.count)
          if (!Number.isFinite(target) || target <= 0) continue
          const t0 = performance.now()
          const dur = 680
          const locale = document.documentElement.lang === "en" ? "en-GB" : "fr-FR"
          const step = (now: number) => {
            const p = Math.min(1, (now - t0) / dur)
            const eased = 1 - Math.pow(1 - p, 3)
            const val = Math.round(target * eased)
            el.textContent = val.toLocaleString(locale)
            if (p < 1) requestAnimationFrame(step)
          }
          requestAnimationFrame(step)
        }
      },
      { threshold: 0.25 },
    )
    counters.forEach((el) => cio.observe(el))
  }
}
