// Validation côté serveur du nom demandé (partie avant @).
export const RESERVED = new Set([
  "admin", "administrator", "administrateur", "postmaster", "hostmaster", "webmaster", "abuse", "root", "contact",
  "shai", "shai-company", "shaicompany", "shaï", "dontbyshai", "noreply", "no-reply", "nepasrepondre", "ne-pas-repondre",
  "mailer-daemon", "daemon", "info", "support", "help", "aide", "security", "securite", "sécurité", "ssl-admin", "www",
  "mail", "email", "smtp", "imap", "pop", "pop3", "webmail", "ftp", "api", "dev", "test", "staff", "team", "equipe",
  "billing", "facturation", "sales", "legal", "privacy", "rgpd", "dpo", "news", "newsletter", "notifications", "notify",
  "system", "sysadmin", "moderator", "moderateur", "owner", "president", "ceo", "founder", "fondateur", "bitixe",
  "notianote", "notia", "snowbound", "lovemap", "love-map", "fueltracker", "lefttolive", "official", "officiel",
  "service", "services", "bot", "robot", "null", "nobody", "anonymous", "user", "users", "account", "accounts", "compte",
])

export function normalizeLocal(raw: unknown): string {
  return typeof raw === "string" ? raw.trim().toLowerCase() : ""
}

export function checkLocalPart(name: string): string | null {
  if (name.length < 3) return "Le nom doit faire au moins 3 caractères."
  if (name.length > 30) return "Le nom doit faire 30 caractères maximum."
  if (!/^[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?$/.test(name))
    return "Seulement des lettres minuscules sans accent, des chiffres, et . _ - au milieu."
  if (/[._-]{2,}/.test(name)) return "Pas deux signes . _ - à la suite."
  if (RESERVED.has(name) || RESERVED.has(name.replace(/[._-]/g, ""))) return "Ce nom est réservé."
  if (/^(admin|postmaster|abuse|root|noreply|support|security)/.test(name)) return "Ce nom est réservé."
  return null
}

const EMAIL_RE = /^[^\s@<>()",;:\\]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i
export function checkEmail(email: string): boolean {
  return email.length <= 254 && EMAIL_RE.test(email)
}
