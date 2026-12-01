import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto"

export const b64u = (buf: Buffer) => buf.toString("base64url")
export const fromB64u = (s: string) => Buffer.from(s, "base64url")
export const randomToken = (bytes = 32) => b64u(randomBytes(bytes))
export const sha256 = (s: string | Buffer) => createHash("sha256").update(s).digest("hex")

export function hmac(key: Buffer, data: string): string {
  return createHmac("sha256", key).update(data).digest("base64url")
}

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a)
  const bb = Buffer.from(b)
  return ab.length === bb.length && timingSafeEqual(ab, bb)
}

// AES-256-GCM : iv(12) | tag(16) | données, encodé en base64url
export function seal(key: Buffer, plain: string, aad = ""): string {
  const iv = randomBytes(12)
  const c = createCipheriv("aes-256-gcm", key.subarray(0, 32), iv)
  if (aad) c.setAAD(Buffer.from(aad))
  const enc = Buffer.concat([c.update(plain, "utf8"), c.final()])
  return b64u(Buffer.concat([iv, c.getAuthTag(), enc]))
}

export function open(key: Buffer, sealed: string, aad = ""): string {
  const raw = fromB64u(sealed)
  const d = createDecipheriv("aes-256-gcm", key.subarray(0, 32), raw.subarray(0, 12))
  if (aad) d.setAAD(Buffer.from(aad))
  d.setAuthTag(raw.subarray(12, 28))
  return Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8")
}

// Mot de passe aléatoire pour la création de la boîte (jamais stocké, remplacé à l'activation)
export function throwawayPassword(): string {
  return randomBytes(24).toString("base64url") + "!A9"
}
