// Toute la configuration vient de l'environnement (fichier .env, jamais commité).
// Rien n'est codé en dur : domaine, hôtes Poste.io, adresse de Shaï, secrets.

function need(name: string): string {
  const v = process.env[name]
  if (!v || !v.trim()) throw new Error(`Variable d'environnement manquante : ${name}`)
  return v.trim()
}
function opt(name: string, fallback: string): string {
  const v = process.env[name]
  return v && v.trim() ? v.trim() : fallback
}
function num(name: string, fallback: number): number {
  const v = process.env[name]
  if (!v) return fallback
  const n = Number(v)
  if (!Number.isFinite(n)) throw new Error(`${name} doit être un nombre`)
  return n
}
function bool(name: string, fallback: boolean): boolean {
  const v = process.env[name]
  if (!v) return fallback
  return ["1", "true", "yes", "oui"].includes(v.toLowerCase())
}
function secret(name: string): Buffer {
  const raw = need(name)
  const buf = Buffer.from(raw, "base64")
  if (buf.length < 32) throw new Error(`${name} doit faire au moins 32 octets (base64). Génère-le avec : openssl rand -base64 32`)
  return buf
}

export const config = {
  port: num("PORT", 8787),
  host: opt("HOST", "127.0.0.1"),
  dbPath: opt("DB_PATH", "./data/mail.sqlite"),
  trustProxy: bool("TRUST_PROXY", false),

  // Le domaine des adresses proposées et l'URL publique du site
  mailDomain: need("MAIL_DOMAIN"),
  siteUrl: need("SITE_URL").replace(/\/$/, ""),
  apiPublicUrl: opt("API_PUBLIC_URL", `${need("SITE_URL").replace(/\/$/, "")}/api`).replace(/\/$/, ""),

  // Poste.io : API d'administration (compte admin dédié) + IMAP/SMTP
  poste: {
    apiUrl: need("POSTE_API_URL").replace(/\/$/, ""), // ex. https://mail.notianote.fr/admin/api/v1
    apiUser: need("POSTE_API_USER"),
    apiPassword: need("POSTE_API_PASSWORD"),
    tlsInsecure: bool("POSTE_TLS_INSECURE", false),
    quotaMb: num("POSTE_QUOTA_MB", 500),
  },
  imap: {
    host: need("IMAP_HOST"),
    port: num("IMAP_PORT", 993),
    secure: bool("IMAP_SECURE", true),
    tlsInsecure: bool("IMAP_TLS_INSECURE", false),
  },
  smtp: {
    host: need("SMTP_HOST"),
    port: num("SMTP_PORT", 587),
    secure: bool("SMTP_SECURE", false), // false = STARTTLS sur 587
    requireTls: bool("SMTP_REQUIRE_TLS", true),
    tlsInsecure: bool("SMTP_TLS_INSECURE", false),
  },
  // Ce que voient les gens dans « Réglages » pour leur app mail
  publicMail: {
    imapHost: opt("PUBLIC_IMAP_HOST", need("IMAP_HOST")),
    imapPort: num("PUBLIC_IMAP_PORT", 993),
    smtpHost: opt("PUBLIC_SMTP_HOST", need("SMTP_HOST")),
    smtpPort: num("PUBLIC_SMTP_PORT", 587),
  },

  // Mails automatiques (notification à Shaï, acceptation, refus)
  notify: {
    adminEmail: need("ADMIN_EMAIL"),
    from: need("NOTIFY_FROM"), // ex. "shai.biz <noreply@shai.biz>"
    smtpHost: opt("NOTIFY_SMTP_HOST", need("SMTP_HOST")),
    smtpPort: num("NOTIFY_SMTP_PORT", 587),
    smtpSecure: bool("NOTIFY_SMTP_SECURE", false),
    smtpRequireTls: bool("NOTIFY_SMTP_REQUIRE_TLS", true),
    smtpTlsInsecure: bool("NOTIFY_SMTP_TLS_INSECURE", false),
    smtpUser: opt("NOTIFY_SMTP_USER", ""),
    smtpPassword: opt("NOTIFY_SMTP_PASSWORD", ""),
  },

  secrets: {
    links: secret("LINK_SECRET"), // signe les liens Accepter / Refuser
    pow: secret("POW_SECRET"), // signe les défis anti-robot
    data: secret("DATA_KEY"), // chiffre les secrets TOTP en base
    ipSalt: secret("IP_SALT"), // les IP ne sont stockées que hachées
  },

  cookie: {
    secure: bool("COOKIE_SECURE", true),
    sessionHours: num("SESSION_HOURS", 12),
  },

  limits: {
    requestsPerIpPerDay: num("LIMIT_REQUESTS_PER_IP_DAY", 3),
    pendingMax: num("LIMIT_PENDING_MAX", 30),
    loginPerIpPer15m: num("LIMIT_LOGIN_PER_IP_15M", 10),
    loginFailuresBeforeLock: num("LIMIT_LOGIN_FAILURES_LOCK", 5),
    lockMinutes: num("LIMIT_LOCK_MINUTES", 15),
    powMaxNumber: num("POW_MAX_NUMBER", 120000),
    powMinSeconds: num("POW_MIN_SECONDS", 3),
    decisionLinkDays: num("DECISION_LINK_DAYS", 7),
    inviteHours: num("INVITE_HOURS", 72),
  },

  folders: {
    sent: opt("FOLDER_SENT", "Sent"),
    trash: opt("FOLDER_TRASH", "Trash"),
  },
}

export type Config = typeof config
