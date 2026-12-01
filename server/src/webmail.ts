// Webmail : une connexion IMAP courte par requête, avec les identifiants de la session (déchiffrés en mémoire).
import { ImapFlow } from "imapflow"
import { simpleParser } from "mailparser"
import nodemailer from "nodemailer"
import MailComposer from "nodemailer/lib/mail-composer"
import { config } from "./config"

export type Creds = { user: string; pass: string }

export async function withImap<T>(creds: Creds, fn: (c: ImapFlow) => Promise<T>): Promise<T> {
  const client = new ImapFlow({
    host: config.imap.host,
    port: config.imap.port,
    secure: config.imap.secure,
    auth: creds,
    logger: false,
    tls: { rejectUnauthorized: !config.imap.tlsInsecure },
    socketTimeout: 30_000,
  } as ConstructorParameters<typeof ImapFlow>[0])
  await client.connect()
  try {
    return await fn(client)
  } finally {
    await client.logout().catch(() => client.close())
  }
}

export async function checkLogin(creds: Creds): Promise<boolean> {
  try {
    await withImap(creds, async () => true)
    return true
  } catch {
    return false
  }
}

const ROLE_LABEL: Record<string, string> = { inbox: "Boîte de réception", sent: "Envoyés", trash: "Corbeille", drafts: "Brouillons", junk: "Indésirables" }

export async function ensureFolders(c: ImapFlow): Promise<{ sent: string; trash: string }> {
  const list = await c.list()
  const find = (use: string, name: string) =>
    list.find((f) => f.specialUse === use)?.path ?? list.find((f) => f.path.toLowerCase() === name.toLowerCase())?.path
  let sent = find("\\Sent", config.folders.sent)
  let trash = find("\\Trash", config.folders.trash)
  if (!sent) sent = (await c.mailboxCreate(config.folders.sent)).path
  if (!trash) trash = (await c.mailboxCreate(config.folders.trash)).path
  return { sent, trash }
}

export async function listFolders(creds: Creds) {
  return withImap(creds, async (c) => {
    const { sent, trash } = await ensureFolders(c)
    const list = await c.list({ statusQuery: { unseen: true, messages: true } })
    const role = (p: string, use?: string) =>
      p === "INBOX" ? "inbox" : p === sent ? "sent" : p === trash ? "trash" : use === "\\Drafts" ? "drafts" : use === "\\Junk" ? "junk" : "custom"
    const order = ["inbox", "sent", "drafts", "junk", "trash", "custom"]
    return list
      .filter((f) => !f.flags.has("\\Noselect"))
      .map((f) => {
        const r = role(f.path, f.specialUse)
        return { path: f.path, role: r, label: ROLE_LABEL[r] ?? f.name, unseen: f.status?.unseen ?? 0, total: f.status?.messages ?? 0 }
      })
      .sort((a, b) => order.indexOf(a.role) - order.indexOf(b.role) || a.label.localeCompare(b.label, "fr"))
  })
}

export async function listMessages(creds: Creds, folder: string, page: number, pageSize = 30) {
  return withImap(creds, async (c) => {
    const lock = await c.getMailboxLock(folder)
    try {
      const mb = c.mailbox
      const total = mb && typeof mb === "object" ? mb.exists : 0
      if (!total) return { total: 0, messages: [] }
      const end = total - (page - 1) * pageSize
      const start = Math.max(1, end - pageSize + 1)
      if (end < 1) return { total, messages: [] }
      const out = []
      for await (const m of c.fetch(`${start}:${end}`, { uid: true, envelope: true, flags: true, internalDate: true, size: true, bodyStructure: true })) {
        const e = m.envelope
        out.push({
          uid: m.uid,
          subject: e?.subject || "(sans objet)",
          from: e?.from?.[0] ? { name: e.from[0].name ?? "", address: e.from[0].address ?? "" } : null,
          to: (e?.to ?? []).map((a) => a.address ?? ""),
          date: (e?.date ?? m.internalDate ?? new Date()).toString(),
          seen: m.flags?.has("\\Seen") ?? false,
          flagged: m.flags?.has("\\Flagged") ?? false,
          attachments: hasAttachment(m.bodyStructure),
        })
      }
      out.reverse()
      return { total, messages: out }
    } finally {
      lock.release()
    }
  })
}

function hasAttachment(node: any): boolean {
  if (!node) return false
  if (node.disposition === "attachment") return true
  return Array.isArray(node.childNodes) && node.childNodes.some(hasAttachment)
}

export async function readMessage(creds: Creds, folder: string, uid: number) {
  return withImap(creds, async (c) => {
    const lock = await c.getMailboxLock(folder)
    try {
      const msg = await c.fetchOne(String(uid), { source: true, flags: true }, { uid: true })
      if (!msg || !msg.source) return null
      await c.messageFlagsAdd(String(uid), ["\\Seen"], { uid: true })
      const p = await simpleParser(msg.source)
      const addr = (v: any) => (v ? (Array.isArray(v) ? v : [v]).flatMap((x: any) => x.value.map((a: any) => ({ name: a.name ?? "", address: a.address ?? "" }))) : [])
      return {
        uid,
        subject: p.subject || "(sans objet)",
        from: addr(p.from)[0] ?? null,
        to: addr(p.to),
        cc: addr(p.cc),
        date: (p.date ?? new Date()).toISOString(),
        messageId: p.messageId ?? null,
        text: p.text ?? "",
        html: typeof p.html === "string" ? p.html : null,
        attachments: p.attachments.map((a) => ({ filename: a.filename ?? "pièce jointe", size: a.size, contentType: a.contentType })),
      }
    } finally {
      lock.release()
    }
  })
}

export async function setSeen(creds: Creds, folder: string, uid: number, seen: boolean) {
  return withImap(creds, async (c) => {
    const lock = await c.getMailboxLock(folder)
    try {
      if (seen) await c.messageFlagsAdd(String(uid), ["\\Seen"], { uid: true })
      else await c.messageFlagsRemove(String(uid), ["\\Seen"], { uid: true })
    } finally {
      lock.release()
    }
  })
}

export async function moveMessage(creds: Creds, folder: string, uid: number, target: string) {
  return withImap(creds, async (c) => {
    const lock = await c.getMailboxLock(folder)
    try {
      await c.messageMove(String(uid), target, { uid: true })
    } finally {
      lock.release()
    }
  })
}

// Supprimer = mettre à la corbeille ; depuis la corbeille = suppression définitive.
export async function deleteMessage(creds: Creds, folder: string, uid: number) {
  return withImap(creds, async (c) => {
    const { trash } = await ensureFolders(c)
    const lock = await c.getMailboxLock(folder)
    try {
      if (folder === trash) await c.messageDelete(String(uid), { uid: true })
      else await c.messageMove(String(uid), trash, { uid: true })
    } finally {
      lock.release()
    }
  })
}

export async function createFolder(creds: Creds, name: string) {
  return withImap(creds, async (c) => {
    await c.mailboxCreate(name)
  })
}

export async function sendMessage(
  creds: Creds,
  m: { to: string[]; cc: string[]; subject: string; text: string; inReplyTo?: string },
) {
  const mail = {
    from: creds.user,
    to: m.to,
    cc: m.cc.length ? m.cc : undefined,
    subject: m.subject,
    text: m.text,
    inReplyTo: m.inReplyTo,
    references: m.inReplyTo,
  }
  const raw: Buffer = await new Promise((res, rej) =>
    new MailComposer(mail).compile().build((err, buf) => (err ? rej(err) : res(buf))),
  )
  const smtp = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    requireTLS: config.smtp.requireTls,
    auth: creds,
    tls: { rejectUnauthorized: !config.smtp.tlsInsecure },
  })
  await smtp.sendMail({ envelope: { from: creds.user, to: [...m.to, ...m.cc] }, raw })
  // Copie dans « Envoyés » (Poste.io ne la fait pas tout seul pour la soumission SMTP)
  await withImap(creds, async (c) => {
    const { sent } = await ensureFolders(c)
    await c.append(sent, raw, ["\\Seen"])
  })
}
