// TOTP (RFC 6238) : 6 chiffres, pas de 30 s, SHA-1 (compatible avec toutes les apps 2FA).
import { createHmac, randomBytes } from "node:crypto"

const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"

export function base32Encode(buf: Buffer): string {
  let bits = 0, value = 0, out = ""
  for (const byte of buf) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      out += ALPHA[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) out += ALPHA[(value << (5 - bits)) & 31]
  return out
}

export function base32Decode(s: string): Buffer {
  const clean = s.toUpperCase().replace(/[^A-Z2-7]/g, "")
  let bits = 0, value = 0
  const out: number[] = []
  for (const ch of clean) {
    value = (value << 5) | ALPHA.indexOf(ch)
    bits += 5
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255)
      bits -= 8
    }
  }
  return Buffer.from(out)
}

export const newTotpSecret = () => base32Encode(randomBytes(20))

export function totpAt(secret: string, step: number): string {
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(step))
  const h = createHmac("sha1", base32Decode(secret)).update(counter).digest()
  const off = h[h.length - 1]! & 15
  const code = (h.readUInt32BE(off) & 0x7fffffff) % 1_000_000
  return code.toString().padStart(6, "0")
}

export const currentStep = (now = Date.now()) => Math.floor(now / 30_000)

// Accepte le pas courant ± 1. Renvoie le pas utilisé (pour refuser un code rejoué), ou null.
export function verifyTotp(secret: string, code: string, lastStep = -1, now = Date.now()): number | null {
  if (!/^\d{6}$/.test(code)) return null
  const step = currentStep(now)
  for (const s of [step - 1, step, step + 1]) {
    if (s <= lastStep) continue
    if (totpAt(secret, s) === code) return s
  }
  return null
}

export function otpauthUri(secret: string, account: string, issuer: string): string {
  const label = encodeURIComponent(`${issuer}:${account}`)
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`
}
