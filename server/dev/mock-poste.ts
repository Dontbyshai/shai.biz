// Faux Poste.io pour les tests locaux : même forme d'API (/admin/api/v1, Basic Auth),
// qui crée les vraies boîtes dans GreenMail (serveur IMAP/SMTP de test) via son API REST.
const PORT = Number(process.env.MOCK_PORT ?? 8099)
const USER = process.env.POSTE_API_USER ?? ""
const PASS = process.env.POSTE_API_PASSWORD ?? ""
const GREENMAIL = process.env.GREENMAIL_API ?? "http://127.0.0.1:8081"
const boxes = new Map<string, { name: string; disabled: boolean; quota?: number }>()

const authOk = (req: Request) =>
  req.headers.get("authorization") === "Basic " + Buffer.from(`${USER}:${PASS}`).toString("base64")

async function gmCreate(email: string, password: string) {
  await fetch(`${GREENMAIL}/api/user/${encodeURIComponent(email)}`, { method: "DELETE" }).catch(() => {})
  const r = await fetch(`${GREENMAIL}/api/user`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, login: email, password }),
  })
  if (!r.ok) throw new Error(`GreenMail ${r.status} ${await r.text()}`)
}

Bun.serve({
  port: PORT,
  hostname: "127.0.0.1",
  async fetch(req) {
    const url = new URL(req.url)
    const log = (s: number) => console.log(`[mock-poste] ${req.method} ${url.pathname} -> ${s}`)
    if (!url.pathname.startsWith("/admin/api/v1")) return new Response("Not found", { status: 404 })
    if (!authOk(req)) return log(401), new Response("Unauthorized", { status: 401 })
    const path = url.pathname.slice("/admin/api/v1".length)
    const m = path.match(/^\/boxes\/([^/]+)(\/quota)?$/)
    if (path === "/domains" && req.method === "GET")
      return log(200), Response.json({ page: 1, results: [{ name: process.env.MAIL_DOMAIN ?? "shai.biz" }] })
    if (path === "/boxes" && req.method === "POST") {
      const b = (await req.json()) as { email: string; name: string; passwordPlaintext: string }
      if (boxes.has(b.email)) return log(400), Response.json({ message: "exists" }, { status: 400 })
      await gmCreate(b.email, b.passwordPlaintext)
      boxes.set(b.email, { name: b.name, disabled: false })
      return log(201), new Response(null, { status: 201 })
    }
    if (m) {
      const email = decodeURIComponent(m[1]!)
      const box = boxes.get(email)
      if (!box) return log(404), new Response("Not found", { status: 404 })
      if (m[2] && req.method === "PATCH") {
        box.quota = ((await req.json()) as any).storageLimit
        return log(204), new Response(null, { status: 204 })
      }
      if (req.method === "GET") return log(200), Response.json({ address: email, name: box.name, disabled: box.disabled })
      if (req.method === "PATCH") {
        const b = (await req.json()) as { passwordPlaintext?: string; disabled?: boolean }
        if (b.passwordPlaintext) await gmCreate(email, b.passwordPlaintext)
        if (typeof b.disabled === "boolean") box.disabled = b.disabled
        return log(204), new Response(null, { status: 204 })
      }
      if (req.method === "DELETE") {
        boxes.delete(email)
        return log(204), new Response(null, { status: 204 })
      }
    }
    return log(404), new Response("Not found", { status: 404 })
  },
})
console.log(`Faux Poste.io sur http://127.0.0.1:${PORT}/admin/api/v1 -> GreenMail ${GREENMAIL}`)
