import snapshot from "../data/contributions.json"
import profileSnapshot from "../data/github-profile.json"

export type Day = { date: string; level: number; count: number }
export type Contributions = {
  user: string
  total: number
  days: Day[]
  source: "live" | "snapshot"
  fetchedAt: string
}

export type GithubRepo = {
  name: string
  fullName: string
  htmlUrl: string
  description: string | null
  language: string | null
  stars: number
  fork: boolean
  updatedAt: string
  createdAt: string
}

export type GithubProfile = {
  login: string
  name: string | null
  publicRepos: number
  followers: number
  following: number
  htmlUrl: string
  repos: GithubRepo[]
  languages: { name: string; share: number; bytes: number }[]
  source: "live" | "snapshot"
  fetchedAt: string
}

export const GITHUB_USER = "Dontbyshai"

const UA = { "User-Agent": "shai.biz", Accept: "application/vnd.github+json" }

/** Lit la page publique des contributions GitHub (aucun jeton nécessaire). */
export function parseContributions(html: string): { days: Day[]; total: number } {
  const counts = new Map<string, number>()
  for (const m of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    const id = m[1] ?? ""
    const text = m[2] ?? ""
    const n = /^(\d[\d,]*) contribution/.exec(text.trim())
    counts.set(id, n ? Number((n[1] ?? "0").replaceAll(",", "")) : 0)
  }
  const days: Day[] = []
  for (const m of html.matchAll(/<td[^>]*>/g)) {
    const tag = m[0]
    const date = /data-date="(\d{4}-\d{2}-\d{2})"/.exec(tag)?.[1]
    const level = /data-level="(\d)"/.exec(tag)?.[1]
    const id = /\bid="([^"]+)"/.exec(tag)?.[1]
    if (!date || level === undefined) continue
    days.push({ date, level: Number(level), count: (id && counts.get(id)) || 0 })
  }
  days.sort((a, b) => a.date.localeCompare(b.date))
  const total = days.reduce((n, d) => n + d.count, 0)
  return { days, total }
}

function snapshotContributions(): Contributions {
  return { ...(snapshot as Omit<Contributions, "source">), source: "snapshot" }
}

function snapshotProfile(): GithubProfile {
  return { ...(profileSnapshot as Omit<GithubProfile, "source">), source: "snapshot" }
}

async function fetchContributionsLive(): Promise<Contributions> {
  const res = await fetch(`https://github.com/users/${GITHUB_USER}/contributions`, {
    headers: { "User-Agent": "shai.biz build", Accept: "text/html" },
    signal: AbortSignal.timeout(8000),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const parsed = parseContributions(await res.text())
  if (parsed.days.length < 300) throw new Error("page inattendue")
  return { user: GITHUB_USER, ...parsed, source: "live", fetchedAt: new Date().toISOString() }
}

type GhUser = {
  login: string
  name: string | null
  public_repos: number
  followers: number
  following: number
  html_url: string
}

type GhRepo = {
  name: string
  full_name: string
  html_url: string
  description: string | null
  language: string | null
  stargazers_count: number
  fork: boolean
  updated_at: string
  created_at: string
  languages_url: string
}

async function fetchProfileLive(): Promise<GithubProfile> {
  const [userRes, reposRes] = await Promise.all([
    fetch(`https://api.github.com/users/${GITHUB_USER}`, { headers: UA, signal: AbortSignal.timeout(8000) }),
    fetch(`https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=updated`, {
      headers: UA,
      signal: AbortSignal.timeout(8000),
    }),
  ])
  if (!userRes.ok) throw new Error(`user HTTP ${userRes.status}`)
  if (!reposRes.ok) throw new Error(`repos HTTP ${reposRes.status}`)
  const user = (await userRes.json()) as GhUser
  const rawRepos = (await reposRes.json()) as GhRepo[]
  const repos: GithubRepo[] = rawRepos.map((r) => ({
    name: r.name,
    fullName: r.full_name,
    htmlUrl: r.html_url,
    description: r.description,
    language: r.language,
    stars: r.stargazers_count,
    fork: r.fork,
    updatedAt: r.updated_at,
    createdAt: r.created_at,
  }))

  const bytes = new Map<string, number>()
  await Promise.all(
    rawRepos
      .filter((r) => !r.fork)
      .map(async (r) => {
        try {
          const langRes = await fetch(r.languages_url, { headers: UA, signal: AbortSignal.timeout(8000) })
          if (!langRes.ok) return
          const langs = (await langRes.json()) as Record<string, number>
          for (const [name, n] of Object.entries(langs)) bytes.set(name, (bytes.get(name) ?? 0) + n)
        } catch {
          /* un dépôt sans langues ne bloque pas le reste */
        }
      }),
  )
  const totalBytes = [...bytes.values()].reduce((n, v) => n + v, 0) || 1
  const languages = [...bytes.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name, n]) => ({ name, bytes: n, share: Math.round((n / totalBytes) * 1000) / 10 }))

  return {
    login: user.login,
    name: user.name,
    publicRepos: user.public_repos,
    followers: user.followers,
    following: user.following,
    htmlUrl: user.html_url,
    repos,
    languages,
    source: "live",
    fetchedAt: new Date().toISOString(),
  }
}

let contribCache: Promise<Contributions> | undefined
let profileCache: Promise<GithubProfile> | undefined

export function getContributions(): Promise<Contributions> {
  contribCache ??= fetchContributionsLive().catch((error) => {
    console.warn(`[contributions] GitHub indisponible (${String(error)}), repli sur la copie locale.`)
    return snapshotContributions()
  })
  return contribCache
}

export function getGithubProfile(): Promise<GithubProfile> {
  profileCache ??= fetchProfileLive().catch((error) => {
    console.warn(`[github] profil indisponible (${String(error)}), repli sur la copie locale.`)
    return snapshotProfile()
  })
  return profileCache
}

export { snapshotContributions, snapshotProfile }
