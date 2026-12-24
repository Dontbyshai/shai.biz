import { Hono, type Context } from "hono"
import { bodyLimit } from "hono/body-limit"
import { getCookie, setCookie, deleteCookie } from "hono/cookie"
import { randomBytes, randomUUID } from "node:crypto"
import QRCode from "qrcode"
import { config } from "./config"
import { b64u, fromB64u, hmac, open, randomToken, safeEqual, seal, sha256, throwawayPassword } from "./crypto"
import { db, type RequestRow, type UserRow } from "./db"
import { esc, mailAccepted, mailAdminNewRequest, mailAdminNotice, mailAdminSubdomainRequest, mailRefused } from "./mailer"
import { checkEmail, checkLocalPart, normalizeLocal } from "./names"
import * as poste from "./poste"
import { newChallenge, verifySolution, type Solution } from "./pow"
import { allow } from "./ratelimit"
import { newTotpSecret, otpauthUri, verifyTotp } from "./totp"
import * as wm from "./webmail"

type Env = { Bindings: { server?: { requestIP(r: Request): { address: string } | null } }; Variables: { session: Session } }
type Session = { idHash: string; user: UserRow; creds: wm.Creds; csrf: string; key: Buffer }

const app = new Hono<Env>().basePath("/api")
const SITE_ORIGIN = new URL(config.siteUrl).origin
const COOKIE = config.cookie.secure ? "__Host-shai_mail" : "shai_mail"
const now = () => Date.now()
const address = (local: string) => `${local}@${config.mailDomain}`

// ---------- outils ----------

function clientIp(c: Context<Env>): string {
  if (config.trustProxy) {
    const h = c.req.header("x-real-ip") ?? c.req.header("x-forwarded-for")?.split(",")[0]
    if (h) return h.trim()
  }
  return c.env?.server?.requestIP(c.req.raw)?.address ?? "inconnue"
}
const ipHash = (c: Context<Env>) => hmac(config.secrets.ipSalt, clientIp(c))

const fail = (c: Context<Env>, status: number, error: string) => c.json({ ok: false, error }, status as 400)

async function body<T = Record<string, unknown>>(c: Context<Env>): Promise<T> {
  try {
    const v = await c.req.json()
    return (v && typeof v === "object" ? v : {}) as T
  } catch {
    return {} as T
  }
}
const str = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "")

function checkPasswordPolicy(pw: string, local: string): string | null {
  if (pw.length < 12) return "Le mot de passe doit faire au moins 12 caractères."
  if (pw.length > 128) return "Le mot de passe est trop long (128 caractères max)."
  if (pw.toLowerCase().includes(local)) return "Le mot de passe ne doit pas contenir ton nom d'adresse."
  if (new Set(pw).size < 6) return "Le mot de passe est trop simple."
  return null
}

const DUMMY_HASH = await Bun.password.hash(randomToken(), { algorithm: "argon2id" })
const hashPassword = (pw: string) => Bun.password.hash(pw, { algorithm: "argon2id", memoryCost: 19456, timeCost: 2 })

// ---------- en-têtes et protections globales ----------

app.use("*", async (c, next) => {
  await next()
  c.header("Cache-Control", "no-store")
  c.header("X-Content-Type-Options", "nosniff")
  c.header("Referrer-Policy", "same-origin") // « no-referrer » ferait envoyer Origin: null par le formulaire de décision
  c.header("X-Frame-Options", "DENY")
  if (!c.res.headers.get("Content-Security-Policy")) c.header("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'")
})

// Toute requête qui modifie quelque chose doit venir du site lui-même.
app.use("*", async (c, next) => {
  if (c.req.method !== "GET" && c.req.method !== "HEAD") {
    const origin = c.req.header("origin")
    if (!origin || origin !== SITE_ORIGIN) return fail(c, 403, "Origine refusée.")
  }
  await next()
})

app.use("*", bodyLimit({ maxSize: 256 * 1024, onError: (c) => fail(c as any, 413, "Message trop gros.") }))

// ---------- sessions ----------

function createSession(c: Context<Env>, user: UserRow, password: string) {
  const sid = randomToken(24)
  const key = randomBytes(32)
  const idHash = sha256(sid)
  const csrf = randomToken(24)
  const t = now()
  const exp = t + config.cookie.sessionHours * 3600_000
  db.query(
    "INSERT INTO sessions (id_hash, user_id, cred_enc, csrf, created_at, expires_at, last_seen) VALUES (?, ?, ?, ?, ?, ?, ?)",
  ).run(idHash, user.id, seal(key, password, idHash), csrf, t, exp, t)
  setCookie(c, COOKIE, `${sid}.${b64u(key)}`, {
    httpOnly: true,
    secure: config.cookie.secure,
    sameSite: "Strict",
    path: "/",
    maxAge: config.cookie.sessionHours * 3600,
  })
  return csrf
}

const IDLE_MS = 2 * 3600_000

function loadSession(c: Context<Env>): Session | null {
  const raw = getCookie(c, COOKIE)
  if (!raw || !raw.includes(".")) return null
  const [sid, k] = raw.split(".", 2) as [string, string]
  const idHash = sha256(sid)
  const row = db.query("SELECT * FROM sessions WHERE id_hash = ?").get(idHash) as any
  if (!row || row.expires_at < now() || now() - row.last_seen > IDLE_MS) {
    if (row) db.query("DELETE FROM sessions WHERE id_hash = ?").run(idHash)
    return null
  }
  const user = db.query("SELECT * FROM users WHERE id = ?").get(row.user_id) as UserRow | null
  if (!user || user.status !== "active") return null
  try {
    const key = fromB64u(k)
    const pass = open(key, row.cred_enc, idHash)
    db.query("UPDATE sessions SET last_seen = ? WHERE id_hash = ?").run(now(), idHash)
    return { idHash, user, creds: { user: user.address, pass }, csrf: row.csrf, key }
  } catch {
    return null
  }
}

const requireSession = async (c: Context<Env>, next: () => Promise<void>) => {
  const s = loadSession(c)
  if (!s) return fail(c, 401, "Connecte-toi pour continuer.")
  if (c.req.method !== "GET") {
    const token = c.req.header("x-csrf") ?? ""
    if (!safeEqual(token, s.csrf)) return fail(c, 403, "Jeton de sécurité invalide, recharge la page.")
  }
  c.set("session", s)
  await next()
}

// ---------- 1. demande d'adresse ----------

app.get("/health", (c) => c.json({ ok: true }))

app.get("/config", (c) =>
  c.json({ domain: config.mailDomain, imap: config.publicMail.imapHost, smtp: config.publicMail.smtpHost }),
)

app.get("/defi", (c) => {
  if (!allow(`defi:${ipHash(c)}`, 30, 10 * 60_000)) return fail(c, 429, "Trop de tentatives, attends un peu.")
  return c.json(newChallenge())
})

async function nameTaken(local: string): Promise<boolean> {
  const addr = address(local)
  if (db.query("SELECT 1 FROM users WHERE address = ?").get(addr)) return true
  if (db.query("SELECT 1 FROM requests WHERE local_part = ? AND status IN ('pending','processing')").get(local)) return true
  return poste.boxExists(addr)
}

app.get("/disponible", async (c) => {
  if (!allow(`dispo:${ipHash(c)}`, 40, 60_000)) return fail(c, 429, "Doucement, réessaie dans une minute.")
  const local = normalizeLocal(c.req.query("nom"))
  const bad = checkLocalPart(local)
  if (bad) return c.json({ ok: false, error: bad })
  try {
    if (await nameTaken(local)) return c.json({ ok: false, error: "Cette adresse est déjà prise." })
  } catch {
    return fail(c, 503, "Le serveur mail ne répond pas, réessaie plus tard.")
  }
  return c.json({ ok: true, address: address(local) })
})


app.post("/sous-domaine", async (c) => {
  const b = await body<{ slug?: string; type?: string; target?: string; description?: string; contact?: string; site?: string; pow?: Solution }>(c)
  if (str(b.site, 100)) return c.json({ ok: true })
  const ih = ipHash(c)
  if (!allow(`sub:${ih}`, 5, 86400_000)) return fail(c, 429, "Tu as déjà envoyé plusieurs demandes aujourd'hui. Réessaie demain.")
  const powErr = verifySolution(b.pow)
  if (powErr) return fail(c, 400, powErr)

  const slug = str(b.slug, 40).toLowerCase()
  if (!/^[a-z0-9](?:[a-z0-9-]{0,30}[a-z0-9])?$/.test(slug) || slug.includes("--"))
    return fail(c, 400, "Nom de sous-domaine invalide.")
  const type = str(b.type, 40)
  const target = str(b.target, 200)
  const description = str(b.description, 500)
  const contact = str(b.contact, 254).toLowerCase()
  if (!type || !target) return fail(c, 400, "Indique le type et la cible.")
  if (description.length < 10) return fail(c, 400, "Décris ton projet en au moins 10 caractères.")
  if (!checkEmail(contact)) return fail(c, 400, "Ton adresse e-mail n'a pas l'air valide.")

  const host = `${slug}.${config.mailDomain}`
  try {
    await mailAdminSubdomainRequest({ host, type, target, description, contact })
  } catch {
    return fail(c, 503, "Impossible d'envoyer la demande pour le moment. Réessaie plus tard.")
  }
  return c.json({ ok: true, host })
})

app.post("/demande", async (c) => {
  const b = await body<{ nom?: string; contact?: string; raison?: string; site?: string; pow?: Solution }>(c)
  const ih = ipHash(c)
  // Pot de miel : un humain ne voit pas ce champ. On fait semblant que tout va bien.
  if (str(b.site)) return c.json({ ok: true })
  const powError = verifySolution(b.pow)
  if (powError) return fail(c, 400, powError)

  const dayAgo = now() - 86400_000
  const fromIp = db.query("SELECT COUNT(*) AS n FROM requests WHERE ip_hash = ? AND created_at > ?").get(ih, dayAgo) as { n: number }
  if (fromIp.n >= config.limits.requestsPerIpPerDay || !allow(`demande:${ih}`, config.limits.requestsPerIpPerDay, 86400_000))
    return fail(c, 429, "Tu as déjà fait plusieurs demandes aujourd'hui. Réessaie demain.")
  const pending = db.query("SELECT COUNT(*) AS n FROM requests WHERE status = 'pending'").get() as { n: number }
  if (pending.n >= config.limits.pendingMax) return fail(c, 503, "Il y a déjà beaucoup de demandes en attente. Réessaie dans quelques jours.")

  const local = normalizeLocal(b.nom)
  const bad = checkLocalPart(local)
  if (bad) return fail(c, 400, bad)
  const contact = str(b.contact, 254).toLowerCase()
  if (!checkEmail(contact)) return fail(c, 400, "Ton adresse mail actuelle n'a pas l'air valide.")
  if (contact.endsWith(`@${config.mailDomain}`)) return fail(c, 400, `Donne une adresse qui n'est pas en @${config.mailDomain}.`)
  const reason = str(b.raison, 500)
  if (reason.length < 10) return fail(c, 400, "Dis-m'en un peu plus (10 caractères minimum).")

  if (db.query("SELECT 1 FROM requests WHERE contact_email = ? AND status = 'pending'").get(contact))
    return fail(c, 409, "Tu as déjà une demande en attente, je te réponds dès que possible.")
  try {
    if (await nameTaken(local)) return fail(c, 409, "Cette adresse est déjà prise.")
  } catch {
    return fail(c, 503, "Le serveur mail ne répond pas, réessaie plus tard.")
  }

  const id = randomUUID()
  db.query("INSERT INTO requests (id, local_part, contact_email, reason, ip_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(
    id, local, contact, reason, ih, now(),
  )
  try {
    await mailAdminNewRequest({
      address: address(local),
      contact,
      reason,
      acceptUrl: decisionUrl(id, "accept"),
      refuseUrl: decisionUrl(id, "refuse"),
      pendingCount: pending.n + 1,
    })
  } catch (e) {
    console.error("Mail admin impossible :", (e as Error).message)
    db.query("DELETE FROM requests WHERE id = ?").run(id)
    return fail(c, 502, "Ta demande n'a pas pu partir, réessaie un peu plus tard.")
  }
  return c.json({ ok: true, address: address(local) })
})

// ---------- 2. décision de Shaï (liens signés, usage unique) ----------

type Action = "accept" | "refuse"
function decisionSig(id: string, action: Action, exp: number) {
  return hmac(config.secrets.links, `decision|${id}|${action}|${exp}`)
}
function decisionUrl(id: string, action: Action) {
  const exp = now() + config.limits.decisionLinkDays * 86400_000
  const q = new URLSearchParams({ r: id, a: action, e: String(exp), s: decisionSig(id, action, exp) })
  return `${config.apiPublicUrl}/decision?${q}`
}
function checkDecision(r: string, a: string, e: string, s: string): { id: string; action: Action } | string {
  if (a !== "accept" && a !== "refuse") return "Lien invalide."
  const exp = Number(e)
  if (!Number.isFinite(exp) || !safeEqual(decisionSig(r, a, exp), s)) return "Lien invalide."
  if (exp < now()) return "Ce lien a expiré."
  return { id: r, action: a }
}

function page(c: Context<Env>, title: string, inner: string, status = 200) {
  c.header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
  return c.html(
    `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)} · shai.biz</title>
<style>body{margin:0;background:#f3eee5;color:#221e19;font:16px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif;display:grid;place-items:center;min-height:100vh;padding:20px;box-sizing:border-box}
main{background:#faf7f1;border:1px solid #ddd3c3;border-radius:12px;padding:32px;max-width:480px;width:100%;box-sizing:border-box}
.k{font:12px ui-monospace,Menlo,monospace;letter-spacing:.08em;text-transform:uppercase;color:#675d50;margin:0}
h1{font-family:Georgia,serif;font-weight:400;font-size:30px;line-height:1.1;margin:8px 0 14px}p{margin:0 0 12px;color:#4a433a}
dl{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;font-size:14px;margin:0 0 20px}dt{color:#675d50}dd{margin:0;white-space:pre-wrap;word-break:break-word}
button,a.b{font:inherit;font-weight:600;border:0;border-radius:10px;padding:12px 20px;cursor:pointer;text-decoration:none;display:inline-block}
.ok{background:#4d7a52;color:#fff}.no{background:#ebe4d8;color:#221e19}a{color:#b7421d}</style></head>
<body><main><p class="k">shai.biz · adresses</p>${inner}</main></body></html>`,
    status as 200,
  )
}

app.get("/decision", (c) => {
  const q = c.req.query()
  const d = checkDecision(q.r ?? "", q.a ?? "", q.e ?? "", q.s ?? "")
  if (typeof d === "string") return page(c, "Lien invalide", `<h1>${esc(d)}</h1>`, 400)
  const r = db.query("SELECT * FROM requests WHERE id = ?").get(d.id) as RequestRow | null
  if (!r) return page(c, "Introuvable", "<h1>Demande introuvable.</h1>", 404)
  if (r.status !== "pending") return page(c, "Déjà traité", `<h1>Déjà traitée</h1><p>Cette demande est déjà ${r.status === "accepted" ? "acceptée" : r.status === "refused" ? "refusée" : "en cours"}.</p>`)
  const accept = d.action === "accept"
  return page(
    c,
    accept ? "Accepter" : "Refuser",
    `<h1>${accept ? "Accepter" : "Refuser"} ${esc(address(r.local_part))} ?</h1>
<dl><dt>Contact</dt><dd>${esc(r.contact_email)}</dd><dt>Pourquoi</dt><dd>${esc(r.reason)}</dd><dt>Reçue le</dt><dd>${new Date(r.created_at).toLocaleString("fr-FR", { timeZone: "Europe/Paris" })}</dd></dl>
<p>${accept ? "La boîte sera créée tout de suite sur le serveur mail, et la personne recevra le lien d'activation." : "La personne recevra un mail de refus poli."}</p>
<form method="post" action="${esc(config.apiPublicUrl)}/decision">
<input type="hidden" name="r" value="${esc(q.r!)}"><input type="hidden" name="a" value="${esc(q.a!)}"><input type="hidden" name="e" value="${esc(q.e!)}"><input type="hidden" name="s" value="${esc(q.s!)}">
<button class="${accept ? "ok" : "no"}" type="submit">${accept ? "Oui, créer l'adresse" : "Oui, refuser"}</button></form>`,
  )
})

app.post("/decision", async (c) => {
  const f = await c.req.parseBody()
  const d = checkDecision(String(f.r ?? ""), String(f.a ?? ""), String(f.e ?? ""), String(f.s ?? ""))
  if (typeof d === "string") return page(c, "Lien invalide", `<h1>${esc(d)}</h1>`, 400)
  // Usage unique : on « prend » la demande de façon atomique.
  const taken = db.query("UPDATE requests SET status = 'processing' WHERE id = ? AND status = 'pending'").run(d.id)
  if (taken.changes === 0) return page(c, "Déjà traité", "<h1>Cette demande est déjà traitée.</h1>")
  const r = db.query("SELECT * FROM requests WHERE id = ?").get(d.id) as RequestRow
  const addr = address(r.local_part)

  if (d.action === "refuse") {
    db.query("UPDATE requests SET status = 'refused', decided_at = ? WHERE id = ?").run(now(), r.id)
    await mailRefused({ to: r.contact_email, address: addr }).catch((e) => console.error("Mail refus :", e.message))
    return page(c, "Refusée", `<h1>Demande refusée</h1><p>${esc(r.contact_email)} a reçu un mail de refus.</p>`)
  }

  try {
    if (db.query("SELECT 1 FROM users WHERE address = ?").get(addr) || (await poste.boxExists(addr)))
      throw new Error("adresse déjà existante sur le serveur")
    await poste.createBox(addr, r.local_part, throwawayPassword())
    const t = now()
    const u = db.query("INSERT INTO users (address, contact_email, status, created_at) VALUES (?, ?, 'invited', ?) RETURNING id").get(
      addr, r.contact_email, t,
    ) as { id: number }
    const token = randomToken(32)
    db.query("INSERT INTO invites (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(sha256(token), u.id, t + config.limits.inviteHours * 3600_000)
    db.query("UPDATE requests SET status = 'accepted', decided_at = ? WHERE id = ?").run(t, r.id)
    await mailAccepted({ to: r.contact_email, address: addr, activateUrl: `${config.siteUrl}/mail/activer/#${token}` })
    return page(c, "Acceptée", `<h1>${esc(addr)} est créée</h1><p>La boîte existe sur le serveur mail et ${esc(r.contact_email)} a reçu son lien d'activation.</p>`)
  } catch (e) {
    console.error("Acceptation :", (e as Error).message)
    db.query("UPDATE requests SET status = 'failed', decided_at = ? WHERE id = ?").run(now(), r.id)
    await mailAdminNotice(`Échec pour ${addr}`, `La création de ${addr} a échoué : ${(e as Error).message}`).catch(() => {})
    return page(c, "Erreur", `<h1>La création a échoué</h1><p>${esc((e as Error).message)}</p>`, 500)
  }
})

// ---------- 3. activation : mot de passe + 2FA obligatoire ----------

function loadInvite(token: string) {
  if (!token || token.length > 100) return null
  const inv = db.query("SELECT * FROM invites WHERE token_hash = ?").get(sha256(token)) as any
  if (!inv || inv.used_at || inv.expires_at < now()) return null
  const user = db.query("SELECT * FROM users WHERE id = ?").get(inv.user_id) as UserRow | null
  if (!user || user.status !== "invited") return null
  return { inv, user }
}

app.post("/activation/infos", async (c) => {
  if (!allow(`act:${ipHash(c)}`, 30, 15 * 60_000)) return fail(c, 429, "Trop de tentatives, attends un peu.")
  const b = await body(c)
  const found = loadInvite(str(b.jeton, 100))
  if (!found) return fail(c, 404, "Ce lien d'activation n'est plus valable. Demande-moi un nouveau lien.")
  let secret: string
  if (found.inv.pending_totp_enc) secret = open(config.secrets.data, found.inv.pending_totp_enc, "totp-pending")
  else {
    secret = newTotpSecret()
    db.query("UPDATE invites SET pending_totp_enc = ? WHERE token_hash = ?").run(seal(config.secrets.data, secret, "totp-pending"), found.inv.token_hash)
  }
  const uri = otpauthUri(secret, found.user.address, "shai.biz")
  const qr = await QRCode.toString(uri, { type: "svg", margin: 1, color: { dark: "#221e19", light: "#00000000" } })
  return c.json({ ok: true, address: found.user.address, secret, uri, qr })
})

app.post("/activation", async (c) => {
  if (!allow(`act:${ipHash(c)}`, 30, 15 * 60_000)) return fail(c, 429, "Trop de tentatives, attends un peu.")
  const b = await body(c)
  const found = loadInvite(str(b.jeton, 100))
  if (!found || !found.inv.pending_totp_enc) return fail(c, 404, "Ce lien d'activation n'est plus valable.")
  const pw = typeof b.motDePasse === "string" ? b.motDePasse : ""
  const local = found.user.address.split("@")[0]!
  const bad = checkPasswordPolicy(pw, local)
  if (bad) return fail(c, 400, bad)
  const secret = open(config.secrets.data, found.inv.pending_totp_enc, "totp-pending")
  const step = verifyTotp(secret, str(b.code, 6))
  if (step === null) return fail(c, 400, "Le code à 6 chiffres n'est pas bon. Vérifie l'heure de ton téléphone.")

  const used = db.query("UPDATE invites SET used_at = ? WHERE token_hash = ? AND used_at IS NULL").run(now(), found.inv.token_hash)
  if (used.changes === 0) return fail(c, 409, "Ce lien a déjà servi.")
  try {
    await poste.setBoxPassword(found.user.address, pw)
  } catch (e) {
    db.query("UPDATE invites SET used_at = NULL WHERE token_hash = ?").run(found.inv.token_hash)
    console.error("Activation :", (e as Error).message)
    return fail(c, 502, "Le serveur mail ne répond pas, réessaie dans un moment.")
  }
  db.query(
    "UPDATE users SET password_hash = ?, totp_secret_enc = ?, totp_last_step = ?, status = 'active', activated_at = ? WHERE id = ?",
  ).run(await hashPassword(pw), seal(config.secrets.data, secret, `totp:${found.user.id}`), step, now(), found.user.id)
  const user = db.query("SELECT * FROM users WHERE id = ?").get(found.user.id) as UserRow
  const csrf = createSession(c, user, pw)
  return c.json({ ok: true, address: user.address, csrf })
})

// ---------- 4. connexion : mot de passe puis code 2FA ----------

const tickets = new Map<string, { userId: number; enc: string; exp: number; tries: number }>()
setInterval(() => {
  for (const [k, v] of tickets) if (v.exp < now()) tickets.delete(k)
}, 60_000).unref?.()

app.post("/connexion", async (c) => {
  const ih = ipHash(c)
  if (!allow(`login:${ih}`, config.limits.loginPerIpPer15m, 15 * 60_000)) return fail(c, 429, "Trop de tentatives. Attends 15 minutes.")
  const b = await body(c)
  let addr = str(b.adresse, 254).toLowerCase()
  if (addr && !addr.includes("@")) addr = address(addr)
  const pw = typeof b.motDePasse === "string" ? b.motDePasse.slice(0, 128) : ""
  const user = db.query("SELECT * FROM users WHERE address = ? AND status = 'active'").get(addr) as UserRow | null
  if (user && user.locked_until > now()) {
    await Bun.password.verify(pw, DUMMY_HASH)
    return fail(c, 429, "Compte bloqué quelques minutes après trop d'essais. Réessaie plus tard.")
  }
  const ok = await Bun.password.verify(pw, user?.password_hash ?? DUMMY_HASH)
  if (!user || !ok) {
    if (user) {
      const n = user.failed_logins + 1
      const lock = n >= config.limits.loginFailuresBeforeLock ? now() + config.limits.lockMinutes * 60_000 : 0
      db.query("UPDATE users SET failed_logins = ?, locked_until = ? WHERE id = ?").run(lock ? 0 : n, lock, user.id)
    }
    return fail(c, 401, "Adresse ou mot de passe incorrect.")
  }
  const id = randomToken(18)
  const key = randomBytes(32)
  tickets.set(sha256(id), { userId: user.id, enc: seal(key, pw, id), exp: now() + 5 * 60_000, tries: 0 })
  return c.json({ ok: true, ticket: `${id}.${b64u(key)}` })
})

app.post("/connexion/code", async (c) => {
  const b = await body(c)
  const [id, k] = str(b.ticket, 200).split(".", 2)
  const t = id && k ? tickets.get(sha256(id)) : undefined
  if (!t || t.exp < now()) return fail(c, 401, "Session expirée, recommence la connexion.")
  if (++t.tries > 5) {
    tickets.delete(sha256(id!))
    return fail(c, 429, "Trop de codes faux, recommence la connexion.")
  }
  const user = db.query("SELECT * FROM users WHERE id = ?").get(t.userId) as UserRow | null
  if (!user || user.status !== "active" || !user.totp_secret_enc) return fail(c, 401, "Compte indisponible.")
  const secret = open(config.secrets.data, user.totp_secret_enc, `totp:${user.id}`)
  const step = verifyTotp(secret, str(b.code, 6), user.totp_last_step)
  if (step === null) return fail(c, 400, "Code incorrect ou déjà utilisé.")
  tickets.delete(sha256(id!))
  let pw: string
  try {
    pw = open(fromB64u(k!), t.enc, id!)
  } catch {
    return fail(c, 401, "Session expirée, recommence la connexion.")
  }
  db.query("UPDATE users SET totp_last_step = ?, failed_logins = 0, locked_until = 0 WHERE id = ?").run(step, user.id)
  const csrf = createSession(c, user, pw)
  return c.json({ ok: true, address: user.address, csrf })
})

app.get("/moi", (c) => {
  const s = loadSession(c)
  if (!s) return c.json({ ok: false })
  return c.json({ ok: true, address: s.user.address, csrf: s.csrf })
})

app.post("/deconnexion", requireSession, (c) => {
  db.query("DELETE FROM sessions WHERE id_hash = ?").run(c.get("session").idHash)
  deleteCookie(c, COOKIE, { path: "/", secure: config.cookie.secure })
  return c.json({ ok: true })
})

// ---------- 5. réglages ----------

app.get("/reglages", requireSession, (c) => {
  const s = c.get("session")
  const sessions = db.query("SELECT COUNT(*) AS n FROM sessions WHERE user_id = ? AND expires_at > ?").get(s.user.id, now()) as { n: number }
  return c.json({
    ok: true,
    address: s.user.address,
    contact: s.user.contact_email,
    since: s.user.activated_at,
    sessions: sessions.n,
    imap: { host: config.publicMail.imapHost, port: config.publicMail.imapPort, security: "SSL/TLS" },
    smtp: { host: config.publicMail.smtpHost, port: config.publicMail.smtpPort, security: "STARTTLS" },
  })
})

app.post("/reglages/mot-de-passe", requireSession, async (c) => {
  const s = c.get("session")
  if (!allow(`pw:${s.user.id}`, 5, 15 * 60_000)) return fail(c, 429, "Trop de tentatives, attends un peu.")
  const b = await body(c)
  const current = typeof b.actuel === "string" ? b.actuel : ""
  const next = typeof b.nouveau === "string" ? b.nouveau : ""
  if (!(await Bun.password.verify(current, s.user.password_hash ?? DUMMY_HASH))) return fail(c, 401, "Mot de passe actuel incorrect.")
  const bad = checkPasswordPolicy(next, s.user.address.split("@")[0]!)
  if (bad) return fail(c, 400, bad)
  const secret = open(config.secrets.data, s.user.totp_secret_enc!, `totp:${s.user.id}`)
  const step = verifyTotp(secret, str(b.code, 6), s.user.totp_last_step)
  if (step === null) return fail(c, 400, "Code 2FA incorrect.")
  try {
    await poste.setBoxPassword(s.user.address, next)
  } catch {
    return fail(c, 502, "Le serveur mail ne répond pas, réessaie dans un moment.")
  }
  db.query("UPDATE users SET password_hash = ?, totp_last_step = ? WHERE id = ?").run(await hashPassword(next), step, s.user.id)
  db.query("DELETE FROM sessions WHERE user_id = ? AND id_hash != ?").run(s.user.id, s.idHash)
  db.query("UPDATE sessions SET cred_enc = ? WHERE id_hash = ?").run(seal(s.key, next, s.idHash), s.idHash)
  return c.json({ ok: true })
})

app.post("/reglages/deconnecter-partout", requireSession, (c) => {
  const s = c.get("session")
  db.query("DELETE FROM sessions WHERE user_id = ? AND id_hash != ?").run(s.user.id, s.idHash)
  return c.json({ ok: true })
})

// ---------- 6. webmail ----------

const folderOk = (f: unknown): f is string => typeof f === "string" && f.length > 0 && f.length <= 200 && !/[\x00-\x1f\\*%]/.test(f)
const uidOk = (u: unknown): u is number => Number.isInteger(u) && (u as number) > 0

async function mailCall<T>(c: Context<Env>, fn: () => Promise<T>) {
  try {
    return c.json({ ok: true, ...((await fn()) ?? {}) })
  } catch (e) {
    const msg = (e as Error).message ?? ""
    console.error("Webmail :", msg)
    if (/auth|login|credentials/i.test(msg)) return fail(c, 401, "Le serveur mail a refusé la connexion. Reconnecte-toi.")
    return fail(c, 502, "Le serveur mail ne répond pas, réessaie.")
  }
}

app.get("/mail/dossiers", requireSession, (c) => mailCall(c, async () => ({ folders: await wm.listFolders(c.get("session").creds) })))

app.get("/mail/messages", requireSession, (c) => {
  const f = c.req.query("dossier") ?? "INBOX"
  const p = Math.max(1, Math.min(1000, Number(c.req.query("page") ?? 1) || 1))
  if (!folderOk(f)) return fail(c, 400, "Dossier invalide.")
  return mailCall(c, () => wm.listMessages(c.get("session").creds, f, p))
})

app.get("/mail/message", requireSession, (c) => {
  const f = c.req.query("dossier") ?? "INBOX"
  const uid = Number(c.req.query("uid"))
  if (!folderOk(f) || !uidOk(uid)) return fail(c, 400, "Message invalide.")
  return mailCall(c, async () => {
    const m = await wm.readMessage(c.get("session").creds, f, uid)
    if (!m) throw new Error("introuvable")
    return { message: m }
  })
})

app.post("/mail/lu", requireSession, async (c) => {
  const b = await body(c)
  if (!folderOk(b.dossier) || !uidOk(b.uid)) return fail(c, 400, "Message invalide.")
  return mailCall(c, () => wm.setSeen(c.get("session").creds, b.dossier as string, b.uid as number, b.lu !== false))
})

app.post("/mail/deplacer", requireSession, async (c) => {
  const b = await body(c)
  if (!folderOk(b.dossier) || !folderOk(b.vers) || !uidOk(b.uid)) return fail(c, 400, "Déplacement invalide.")
  return mailCall(c, () => wm.moveMessage(c.get("session").creds, b.dossier as string, b.uid as number, b.vers as string))
})

app.post("/mail/supprimer", requireSession, async (c) => {
  const b = await body(c)
  if (!folderOk(b.dossier) || !uidOk(b.uid)) return fail(c, 400, "Message invalide.")
  return mailCall(c, () => wm.deleteMessage(c.get("session").creds, b.dossier as string, b.uid as number))
})

app.post("/mail/dossier", requireSession, async (c) => {
  const b = await body(c)
  const name = str(b.nom, 60)
  if (!/^[\p{L}\p{N} ._-]{1,60}$/u.test(name)) return fail(c, 400, "Nom de dossier invalide.")
  return mailCall(c, () => wm.createFolder(c.get("session").creds, name))
})

app.post("/mail/envoyer", requireSession, async (c) => {
  const s = c.get("session")
  // Limite d'envoi pour protéger la réputation du serveur mail
  if (!allow(`send:${s.user.id}`, 20, 3600_000) || !allow(`sendday:${s.user.id}`, 100, 86400_000))
    return fail(c, 429, "Tu as envoyé beaucoup de mails, attends un peu.")
  const b = await body(c)
  const split = (v: unknown) =>
    str(v, 2000).split(/[,;\s]+/).map((x) => x.trim().toLowerCase()).filter(Boolean)
  const to = split(b.a)
  const cc = split(b.cc)
  if (!to.length) return fail(c, 400, "Ajoute au moins un destinataire.")
  if (to.length + cc.length > 20) return fail(c, 400, "20 destinataires maximum.")
  if (![...to, ...cc].every(checkEmail)) return fail(c, 400, "Une des adresses n'est pas valide.")
  const subject = str(b.objet, 200).replace(/[\r\n]+/g, " ")
  const text = typeof b.texte === "string" ? b.texte.slice(0, 100_000) : ""
  if (!text.trim()) return fail(c, 400, "Le message est vide.")
  const inReplyTo = typeof b.reponseA === "string" && /^<[^<>\s]{3,250}>$/.test(b.reponseA) ? b.reponseA : undefined
  return mailCall(c, () => wm.sendMessage(s.creds, { to, cc, subject: subject || "(sans objet)", text, inReplyTo }))
})

app.notFound((c) => fail(c, 404, "Introuvable."))
app.onError((e, c) => {
  console.error(e)
  return fail(c, 500, "Erreur interne.")
})

const server = Bun.serve({
  port: config.port,
  hostname: config.host,
  fetch: (req, srv) => app.fetch(req, { server: srv }),
})
console.log(`shai-mail-api sur http://${server.hostname}:${server.port}/api (domaine ${config.mailDomain})`)
