// Preuve de travail auto-hébergée (même principe qu'ALTCHA, sans service tiers) :
// le serveur choisit un nombre secret n, envoie salt + sha256(salt + n) signé ;
// le navigateur doit retrouver n en essayant (≈ 1 à 3 s), un robot doit payer ce calcul à chaque demande.
import { randomBytes, randomInt } from "node:crypto"
import { config } from "./config"
import { hmac, safeEqual, sha256 } from "./crypto"
import { db } from "./db"

const TTL = 10 * 60_000

export function newChallenge() {
  const issued = Date.now()
  const salt = `${randomBytes(12).toString("hex")}.${issued}`
  const max = config.limits.powMaxNumber
  const n = randomInt(Math.floor(max / 10), max)
  const challenge = sha256(salt + n)
  return { algorithm: "SHA-256", salt, challenge, maxNumber: max, signature: hmac(config.secrets.pow, challenge) }
}

export type Solution = { salt: string; challenge: string; number: number; signature: string }

export function verifySolution(sol: Solution | undefined): string | null {
  if (!sol || typeof sol.salt !== "string" || typeof sol.challenge !== "string" || typeof sol.signature !== "string")
    return "Vérification anti-robot manquante."
  if (!Number.isInteger(sol.number) || sol.number < 0 || sol.number > config.limits.powMaxNumber) return "Vérification anti-robot invalide."
  if (!safeEqual(hmac(config.secrets.pow, sol.challenge), sol.signature)) return "Vérification anti-robot invalide."
  if (sha256(sol.salt + sol.number) !== sol.challenge) return "Vérification anti-robot invalide."
  const issued = Number(sol.salt.split(".")[1])
  const age = Date.now() - issued
  if (!Number.isFinite(issued) || age > TTL) return "La vérification a expiré, recharge la page."
  if (age < config.limits.powMinSeconds * 1000) return "Trop rapide, réessaie dans quelques secondes."
  const res = db.query("INSERT OR IGNORE INTO pow_used (salt, expires_at) VALUES (?, ?)").run(sol.salt, issued + TTL)
  if (res.changes === 0) return "Cette vérification a déjà servi, recharge la page."
  return null
}
