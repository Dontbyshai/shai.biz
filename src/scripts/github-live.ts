type Day = { date: string; level: number; count: number }
type Contributions = { user: string; total: number; days: Day[]; source: string; fetchedAt: string }
type GithubRepo = {
  name: string
  fullName: string
  htmlUrl: string
  description: string | null
  language: string | null
  stars: number
  fork: boolean
  updatedAt: string
}
type GithubProfile = {
  login: string
  publicRepos: number
  followers: number
  following: number
  htmlUrl: string
  repos: GithubRepo[]
  languages: { name: string; share: number }[]
  source: string
  fetchedAt: string
}

const USER = "Dontbyshai"
const CACHE_KEY = "shai.biz.github.v1"
const TTL = 30 * 60 * 1000

type Cache = { at: number; profile?: GithubProfile; contributions?: Contributions }

function readCache(): Cache | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const data = JSON.parse(raw) as Cache
    if (!data.at || Date.now() - data.at > TTL) return data
    return data
  } catch {
    return null
  }
}

function writeCache(next: Cache) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(next))
  } catch {
    /* quota */
  }
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { Accept: "application/json" } })
  if (res.status === 403 || res.status === 429) throw new Error("rate-limit")
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as T
}

async function githubJson<T>(path: string): Promise<T> {
  const local = location.hostname === "localhost" || location.hostname === "127.0.0.1"
  if (local) return fetchJson<T>(`/gh/api/${path}`)
  try {
    return await fetchJson<T>(`https://api.github.com/${path}`)
  } catch {
    throw new Error("github")
  }
}

async function loadProfile(): Promise<GithubProfile> {
  const user = await githubJson<{
    login: string
    public_repos: number
    followers: number
    following: number
    html_url: string
  }>(`users/${USER}`)
  const raw = await githubJson<
    {
      name: string
      full_name: string
      html_url: string
      description: string | null
      language: string | null
      stargazers_count: number
      fork: boolean
      updated_at: string
    }[]
  >(`users/${USER}/repos?per_page=100&sort=updated`)

  const counts = new Map<string, number>()
  for (const r of raw.filter((repo) => !repo.fork && repo.language)) {
    counts.set(r.language!, (counts.get(r.language!) ?? 0) + 1)
  }
  const total = [...counts.values()].reduce((n, v) => n + v, 0) || 1
  const languages = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name, n]) => ({ name, share: Math.round((n / total) * 1000) / 10 }))

  return {
    login: user.login,
    publicRepos: user.public_repos,
    followers: user.followers,
    following: user.following,
    htmlUrl: user.html_url,
    repos: raw.map((r) => ({
      name: r.name,
      fullName: r.full_name,
      htmlUrl: r.html_url,
      description: r.description,
      language: r.language,
      stars: r.stargazers_count,
      fork: r.fork,
      updatedAt: r.updated_at,
    })),
    languages,
    source: "live",
    fetchedAt: new Date().toISOString(),
  }
}

async function loadContributions(): Promise<Contributions> {
  try {
    const data = await fetchJson<{ total: { lastYear: number }; contributions: Day[] }>(
      `https://github-contributions-api.jogruber.de/v4/${USER}?y=last`,
    )
    if (!data.contributions?.length) throw new Error("empty")
    return {
      user: USER,
      total: data.total?.lastYear ?? data.contributions.reduce((n, d) => n + d.count, 0),
      days: data.contributions,
      source: "live",
      fetchedAt: new Date().toISOString(),
    }
  } catch {
    const local = location.hostname === "localhost" || location.hostname === "127.0.0.1"
    if (!local) throw new Error("no-contrib-proxy")
    const html = await fetch(`/gh/contributions`).then((r) => {
      if (!r.ok) throw new Error("contrib")
      return r.text()
    })
    const days: Day[] = []
    for (const m of html.matchAll(/data-date="(\d{4}-\d{2}-\d{2})"[^>]*data-level="(\d)"/g)) {
      days.push({ date: m[1]!, level: Number(m[2]), count: 0 })
    }
    if (days.length < 300) throw new Error("parse")
    return { user: USER, total: 0, days, source: "live", fetchedAt: new Date().toISOString() }
  }
}

function weeksOf(days: Day[]) {
  const weeks: (Day | null)[][] = []
  if (!days.length) return weeks
  const first = new Date(`${days[0]!.date}T12:00:00Z`)
  let week: (Day | null)[] = Array.from({ length: first.getUTCDay() }, () => null)
  for (const d of days) {
    week.push(d)
    if (week.length === 7) {
      weeks.push(week)
      week = []
    }
  }
  if (week.length) weeks.push([...week, ...Array.from({ length: 7 - week.length }, () => null)])
  return weeks
}

function renderCalendar(root: HTMLElement, data: Contributions, locale: string) {
  const weeks = weeksOf(data.days)
  const grid = root.querySelector<HTMLElement>("[data-grid]")
  const readout = root.querySelector<HTMLElement>("[data-readout]")
  const foot = root.querySelector<HTMLElement>("[data-foot]")
  if (!grid) return
  grid.style.setProperty("--weeks", String(weeks.length))
  root.querySelector<HTMLElement>(".c-body")?.style.setProperty("--weeks", String(weeks.length))
  const tag = locale === "fr" ? "fr-FR" : "en-GB"
  const totalText =
    locale === "fr"
      ? `${data.total.toLocaleString(tag)} contributions sur les 12 derniers mois`
      : `${data.total.toLocaleString(tag)} contributions in the last year`
  if (readout) {
    readout.textContent = totalText
    readout.dataset.default = totalText
  }
  const monthFmt = new Intl.DateTimeFormat(tag, { month: "short", timeZone: "UTC" })
  const dayFmt = new Intl.DateTimeFormat(tag, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
  const months: { col: number; label: string }[] = []
  weeks.forEach((w, i) => {
    const firstDay = w.find((c) => c !== null)
    if (!firstDay) return
    const dt = new Date(`${firstDay.date}T12:00:00Z`)
    const prev = i > 0 ? weeks[i - 1]?.find((c) => c !== null) : null
    if (!prev || new Date(`${prev.date}T12:00:00Z`).getUTCMonth() !== dt.getUTCMonth()) {
      if (i < weeks.length - 1) months.push({ col: i + 1, label: monthFmt.format(dt).replace(".", "") })
    }
  })
  const cells = [
    ...months.map((m) => `<span class="c-month" style="grid-column:${m.col}">${m.label}</span>`),
    ...weeks.flatMap((w, wi) =>
      w.map((c, di) => {
        if (!c) return `<span class="c-cell empty" style="grid-column:${wi + 1};grid-row:${di + 2}"></span>`
        const when = dayFmt.format(new Date(`${c.date}T12:00:00Z`))
        const tip =
          locale === "fr"
            ? `${c.count === 0 ? "Aucune" : c.count} contribution${c.count > 1 ? "s" : ""} · ${when}`
            : `${c.count === 0 ? "No" : c.count} contribution${c.count === 1 ? "" : "s"} · ${when}`
        return `<span class="c-cell l${c.level}" style="grid-column:${wi + 1};grid-row:${di + 2}" data-tip="${tip}"></span>`
      }),
    ),
  ]
  grid.innerHTML = cells.join("")
  grid.setAttribute("aria-label", totalText)
  const active = data.days.filter((d) => d.count > 0).length
  let streak = 0
  let best = 0
  for (const d of data.days) {
    streak = d.count > 0 ? streak + 1 : 0
    best = Math.max(best, streak)
  }
  if (foot) {
    foot.textContent =
      locale === "fr" ? `${active} jours actifs · série max. ${best} j` : `${active} active days · best streak ${best}d`
  }
}

function applyProfile(profile: GithubProfile, locale: string) {
  document.querySelectorAll<HTMLElement>("[data-gh-repos]").forEach((el) => {
    el.textContent = String(profile.publicRepos)
  })
  document.querySelectorAll<HTMLElement>("[data-gh-followers]").forEach((el) => {
    el.textContent = String(profile.followers)
  })
  document.querySelectorAll<HTMLElement>("[data-gh-source]").forEach((el) => {
    const when = new Date(profile.fetchedAt)
    const stamp = when.toLocaleString(locale === "fr" ? "fr-FR" : "en-GB")
    el.textContent =
      locale === "fr"
        ? `Données GitHub @${profile.login} · ${profile.source === "live" ? "à jour" : "copie locale"} · ${stamp}`
        : `GitHub data @${profile.login} · ${profile.source === "live" ? "live" : "local copy"} · ${stamp}`
  })
  const list = document.querySelector<HTMLElement>("[data-gh-repo-list]")
  if (list) {
    const rows = profile.repos
      .filter((r) => !r.fork)
      .map((r) => {
        const updated = r.updatedAt.slice(0, 10)
        return `<li><a href="${r.htmlUrl}" rel="noopener"><time datetime="${updated}">${updated}</time><div><h3>${r.name}</h3><p>${r.description ?? ""}</p></div><span class="meta">${r.language ?? "—"}</span></a></li>`
      })
    list.innerHTML = rows.join("")
  }
  document.querySelectorAll<HTMLElement>("[data-gh-toplang]").forEach((el) => {
    el.textContent = profile.languages[0]?.name ?? "—"
  })
  const langRows = document.querySelector<HTMLElement>("[data-gh-lang-rows]")
  if (langRows && profile.languages.length) {
    const colors = ["#1d4ed8", "#0ea5e9", "#10b981", "#f59e0b", "#64748b"]
    const top = profile.languages.slice(0, 4)
    const sum = top.reduce((s, l) => s + l.share, 0)
    const rest = Math.max(0, Math.round((100 - sum) * 10) / 10)
    const items = rest >= 1 ? [...top, { name: locale === "fr" ? "Autres" : "Other", share: rest }] : top
    const tag = locale === "fr" ? "fr-FR" : "en-GB"
    langRows.innerHTML = items
      .map(
        (l, i) =>
          `<li><div class="lang-row-top"><span class="lang-name"><i class="sw" style="background:${colors[i % colors.length]}"></i>${l.name}</span><span class="mono pct">${l.share.toLocaleString(tag)} %</span></div><div class="lang-track" aria-hidden="true"><span style="width:${Math.max(4, Math.min(100, l.share))}%;background:${colors[i % colors.length]}"></span></div></li>`,
      )
      .join("")
  }
}

export async function hydrateGithub(locale: string) {
  const cache = readCache()
  const fresh = cache && Date.now() - cache.at < TTL
  if (fresh && cache.profile) applyProfile(cache.profile, locale)
  if (fresh && cache.contributions) {
    document.querySelectorAll<HTMLElement>("[data-contrib]").forEach((root) => renderCalendar(root, cache.contributions!, locale))
  }

  const next: Cache = { at: Date.now(), profile: cache?.profile, contributions: cache?.contributions }
  try {
    next.profile = await loadProfile()
    applyProfile(next.profile, locale)
  } catch {
    document.querySelectorAll<HTMLElement>("[data-gh-source]").forEach((el) => {
      el.textContent = locale === "fr" ? "GitHub indisponible pour le moment, copie locale affichée." : "GitHub unavailable, showing the local copy."
    })
  }
  try {
    next.contributions = await loadContributions()
    document.querySelectorAll<HTMLElement>("[data-contrib]").forEach((root) => renderCalendar(root, next.contributions!, locale))
  } catch {
    /* keep SSR snapshot */
  }
  writeCache(next)
}
