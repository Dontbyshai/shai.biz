import { Database } from "bun:sqlite"
import { mkdirSync } from "node:fs"
import { dirname } from "node:path"
import { config } from "./config"

mkdirSync(dirname(config.dbPath), { recursive: true })
export const db = new Database(config.dbPath, { create: true, strict: true })
db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;")

db.exec(`
CREATE TABLE IF NOT EXISTS requests (
  id TEXT PRIMARY KEY,
  local_part TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  reason TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- pending | accepted | refused | failed
  created_at INTEGER NOT NULL,
  decided_at INTEGER
);
CREATE INDEX IF NOT EXISTS requests_status ON requests(status);
CREATE INDEX IF NOT EXISTS requests_ip ON requests(ip_hash, created_at);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  address TEXT NOT NULL UNIQUE,
  contact_email TEXT NOT NULL,
  password_hash TEXT,            -- argon2id (Bun.password), jamais le mot de passe
  totp_secret_enc TEXT,          -- secret TOTP chiffré (AES-256-GCM, DATA_KEY)
  totp_last_step INTEGER NOT NULL DEFAULT -1,
  status TEXT NOT NULL DEFAULT 'invited', -- invited | active | disabled
  failed_logins INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  activated_at INTEGER
);

CREATE TABLE IF NOT EXISTS invites (
  token_hash TEXT PRIMARY KEY,   -- sha256 du jeton envoyé par mail
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  pending_totp_enc TEXT,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
);

CREATE TABLE IF NOT EXISTS sessions (
  id_hash TEXT PRIMARY KEY,      -- sha256 de l'identifiant du cookie
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cred_enc TEXT NOT NULL,        -- mot de passe IMAP chiffré avec une clé qui n'existe QUE dans le cookie
  csrf TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  last_seen INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS pow_used (
  salt TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL
);
`)

export function cleanup() {
  const now = Date.now()
  db.query("DELETE FROM sessions WHERE expires_at < ?").run(now)
  db.query("DELETE FROM pow_used WHERE expires_at < ?").run(now)
  db.query("DELETE FROM invites WHERE expires_at < ? AND used_at IS NULL").run(now - 7 * 86400_000)
}
setInterval(cleanup, 10 * 60_000).unref?.()

export type UserRow = {
  id: number
  address: string
  contact_email: string
  password_hash: string | null
  totp_secret_enc: string | null
  totp_last_step: number
  status: string
  failed_logins: number
  locked_until: number
  created_at: number
  activated_at: number | null
}

export type RequestRow = {
  id: string
  local_part: string
  contact_email: string
  reason: string
  ip_hash: string
  status: string
  created_at: number
  decided_at: number | null
}
