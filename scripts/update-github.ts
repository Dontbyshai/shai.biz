import { writeFile } from "node:fs/promises"
import { GITHUB_USER, parseContributions } from "../src/lib/github.ts"

const UA = { "User-Agent": "shai.biz build", Accept: "application/vnd.github+json" }

async function contributions() {
  const res = await fetch(`https://github.com/users/${GITHUB_USER}/contributions`, {
    headers: { "User-Agent": "shai.biz build", Accept: "text/html" },
  })
  if (!res.ok) throw new Error(`contributions HTTP ${res.status}`)
  const parsed = parseContributions(await res.text())
  if (parsed.days.length < 300) throw new Error("page inattendue")
  const data = { user: GITHUB_USER, ...parsed, fetchedAt: new Date().toISOString() }
  await writeFile(new URL("../src/data/contributions.json", import.meta.url), `${JSON.stringify(data)}\n`)
  console.log(`${parsed.days.length} jours, ${parsed.total} contributions.`)
}

async function profile() {
  const [userRes, reposRes] = await Promise.all([
    fetch(`https://api.github.com/users/${GITHUB_USER}`, { headers: UA }),
    fetch(`https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=updated`, { headers: UA }),
  ])
  if (!userRes.ok || !reposRes.ok) throw new Error(`profile HTTP ${userRes.status}/${reposRes.status}`)
  const user = await userRes.json()
  const rawRepos = await reposRes.json()
  const bytes = new Map<string, number>()
  for (const repo of rawRepos) {
    if (repo.fork) continue
    const langRes = await fetch(repo.languages_url, { headers: UA })
    if (!langRes.ok) continue
    const langs = (await langRes.json()) as Record<string, number>
    for (const [name, n] of Object.entries(langs)) bytes.set(name, (bytes.get(name) ?? 0) + n)
  }
  const total = [...bytes.values()].reduce((n, v) => n + v, 0) || 1
  const data = {
    login: user.login,
    name: user.name,
    publicRepos: user.public_repos,
    followers: user.followers,
    following: user.following,
    htmlUrl: user.html_url,
    repos: rawRepos.map((r: Record<string, unknown>) => ({
      name: r.name,
      fullName: r.full_name,
      htmlUrl: r.html_url,
      description: r.description,
      language: r.language,
      stars: r.stargazers_count,
      fork: r.fork,
      updatedAt: r.updated_at,
      createdAt: r.created_at,
    })),
    languages: [...bytes.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name, n]) => ({ name, bytes: n, share: Math.round((n / total) * 1000) / 10 })),
    fetchedAt: new Date().toISOString(),
  }
  await writeFile(new URL("../src/data/github-profile.json", import.meta.url), `${JSON.stringify(data)}\n`)
  console.log(`${data.publicRepos} dépôts publics.`)
}

try {
  await contributions()
  await profile()
} catch (error) {
  console.warn(`[github] mise à jour du snapshot impossible (${String(error)}), on garde la copie locale.`)
}
