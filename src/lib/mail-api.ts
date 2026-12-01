// Petit client pour l'API des adresses @shai.biz (même origine : nginx envoie /api/ vers le service).
export const API = "/api"
let csrf = ""

export function setCsrf(token: string) {
  csrf = token
}

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T & { ok: boolean; error?: string }> {
  const method = opts.method ?? (opts.body ? "POST" : "GET")
  try {
    const r = await fetch(API + path, {
      method,
      credentials: "same-origin",
      headers: { ...(opts.body ? { "Content-Type": "application/json" } : {}), ...(csrf && method !== "GET" ? { "X-CSRF": csrf } : {}) },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    })
    const data = await r.json().catch(() => ({ ok: false, error: "Réponse illisible du serveur." }))
    if (r.status === 401 && data.error) data.unauthorized = true
    return data
  } catch {
    return { ok: false, error: "Impossible de joindre le serveur. Vérifie ta connexion." } as any
  }
}

export async function me(): Promise<{ ok: boolean; address?: string; csrf?: string }> {
  const r = await api("/moi")
  if (r.ok && (r as any).csrf) setCsrf((r as any).csrf)
  return r as any
}

// Résout le défi anti-robot (SHA-256) en tâche de fond, sans service tiers.
export async function solveChallenge(onProgress?: (ratio: number) => void) {
  const ch = await api<{ salt: string; challenge: string; maxNumber: number; signature: string; algorithm: string }>("/defi")
  if (!ch.ok && !ch.salt) throw new Error(ch.error ?? "Défi indisponible")
  const enc = new TextEncoder()
  const hex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("")
  const batch = 2000
  for (let start = 0; start <= ch.maxNumber; start += batch) {
    const jobs: Promise<string>[] = []
    const end = Math.min(ch.maxNumber, start + batch - 1)
    for (let n = start; n <= end; n++) jobs.push(crypto.subtle.digest("SHA-256", enc.encode(ch.salt + n)).then(hex))
    const res = await Promise.all(jobs)
    const i = res.indexOf(ch.challenge)
    if (i >= 0) return { salt: ch.salt, challenge: ch.challenge, signature: ch.signature, number: start + i }
    onProgress?.(end / ch.maxNumber)
  }
  throw new Error("Défi non résolu")
}

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)
