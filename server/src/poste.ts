// Client minimal de l'API d'administration Poste.io (/admin/api/v1), en Basic Auth avec un compte admin dédié.
import { config } from "./config"

const auth = "Basic " + Buffer.from(`${config.poste.apiUser}:${config.poste.apiPassword}`).toString("base64")

async function call(method: string, path: string, body?: unknown): Promise<Response> {
  const init: RequestInit & { tls?: { rejectUnauthorized: boolean } } = {
    method,
    headers: { Authorization: auth, Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15_000),
  }
  if (config.poste.tlsInsecure) init.tls = { rejectUnauthorized: false }
  return fetch(`${config.poste.apiUrl}${path}`, init)
}

export async function boxExists(email: string): Promise<boolean> {
  const r = await call("GET", `/boxes/${encodeURIComponent(email)}`)
  if (r.status === 404) return false
  if (r.ok) return true
  throw new Error(`Poste.io GET box : ${r.status}`)
}

export async function createBox(email: string, name: string, password: string): Promise<void> {
  const r = await call("POST", "/boxes", { email, name, passwordPlaintext: password, superAdmin: false })
  if (r.status !== 201 && r.status !== 200 && r.status !== 204) throw new Error(`Poste.io création : ${r.status} ${await r.text()}`)
  if (config.poste.quotaMb > 0) {
    // Quota pour ménager le disque du VPS ; un échec ici n'empêche pas la création.
    const q = await call("PATCH", `/boxes/${encodeURIComponent(email)}/quota`, { storageLimit: config.poste.quotaMb })
    if (!q.ok) console.warn(`Quota non appliqué pour ${email} : ${q.status}`)
  }
}

export async function setBoxPassword(email: string, password: string): Promise<void> {
  const r = await call("PATCH", `/boxes/${encodeURIComponent(email)}`, { passwordPlaintext: password })
  if (!r.ok) throw new Error(`Poste.io mot de passe : ${r.status}`)
}

export async function disableBox(email: string, disabled: boolean): Promise<void> {
  const r = await call("PATCH", `/boxes/${encodeURIComponent(email)}`, { disabled })
  if (!r.ok) throw new Error(`Poste.io disable : ${r.status}`)
}
