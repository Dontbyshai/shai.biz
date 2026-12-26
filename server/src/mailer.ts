import nodemailer from "nodemailer"
import { config } from "./config"

const transport = nodemailer.createTransport({
  host: config.notify.smtpHost,
  port: config.notify.smtpPort,
  secure: config.notify.smtpSecure,
  requireTLS: config.notify.smtpRequireTls,
  auth: config.notify.smtpUser ? { user: config.notify.smtpUser, pass: config.notify.smtpPassword } : undefined,
  tls: { rejectUnauthorized: !config.notify.smtpTlsInsecure },
})

export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)

// Gabarit commun : mêmes couleurs que le site (crème, encre, orange).
function layout(title: string, inner: string): string {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(title)}</title></head>
<body style="margin:0;background:#f3eee5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#221e19">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3eee5;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#faf7f1;border:1px solid #ddd3c3;border-radius:12px">
<tr><td style="padding:22px 28px;border-bottom:1px solid #ddd3c3;font-weight:600;font-size:15px">shai<span style="color:#675d50;font-weight:400">.biz</span></td></tr>
<tr><td style="padding:28px">${inner}</td></tr>
<tr><td style="padding:16px 28px;border-top:1px solid #ddd3c3;color:#675d50;font-size:12px">Shaï Chomette-Dugat · <a href="${esc(config.siteUrl)}" style="color:#b7421d">${esc(new URL(config.siteUrl).host)}</a></td></tr>
</table></td></tr></table></body></html>`
}

const button = (href: string, label: string, bg: string, fg = "#ffffff") =>
  `<a href="${esc(href)}" style="display:inline-block;padding:12px 20px;border-radius:10px;background:${bg};color:${fg};text-decoration:none;font-weight:600;font-size:15px;margin:0 8px 8px 0">${esc(label)}</a>`

async function send(to: string, subject: string, html: string, text: string, replyTo?: string) {
  await transport.sendMail({ from: config.notify.from, to, subject, html, text, replyTo })
}

export async function mailAdminNewRequest(p: {
  address: string
  contact: string
  reason: string
  acceptUrl: string
  refuseUrl: string
  pendingCount: number
}) {
  const subject = `Demande d'adresse : ${p.address}`
  const html = layout(
    subject,
    `<p style="margin:0 0 6px;font-family:ui-monospace,Menlo,monospace;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#675d50">Nouvelle demande</p>
<h1 style="margin:0 0 18px;font-family:Georgia,serif;font-weight:400;font-size:30px;line-height:1.1">${esc(p.address)}</h1>
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;font-size:14px;margin-bottom:20px">
<tr><td style="padding:6px 0;color:#675d50;width:120px">Contact</td><td style="padding:6px 0">${esc(p.contact)}</td></tr>
<tr><td style="padding:6px 0;color:#675d50;vertical-align:top">Pourquoi</td><td style="padding:6px 0;white-space:pre-wrap">${esc(p.reason)}</td></tr>
<tr><td style="padding:6px 0;color:#675d50">En attente</td><td style="padding:6px 0">${p.pendingCount} demande${p.pendingCount > 1 ? "s" : ""}</td></tr>
</table>
<div>${button(p.acceptUrl, "Accepter", "#4d7a52")}${button(p.refuseUrl, "Refuser", "#ebe4d8", "#221e19")}</div>
<p style="margin:16px 0 0;color:#675d50;font-size:12px">Chaque bouton ouvre une page de confirmation. Les liens sont signés, valables ${config.limits.decisionLinkDays} jours et utilisables une seule fois.</p>`,
  )
  const text = `Nouvelle demande : ${p.address}\nContact : ${p.contact}\nPourquoi : ${p.reason}\n\nAccepter : ${p.acceptUrl}\nRefuser : ${p.refuseUrl}\n`
  await send(config.notify.adminEmail, subject, html, text, p.contact)
}

export async function mailAccepted(p: { to: string; address: string; activateUrl: string }) {
  const subject = `Ton adresse ${p.address} est prête`
  const html = layout(
    subject,
    `<h1 style="margin:0 0 14px;font-family:Georgia,serif;font-weight:400;font-size:28px;line-height:1.15">C'est bon, ${esc(p.address)} est à toi.</h1>
<p style="margin:0 0 14px;font-size:15px;line-height:1.55">Salut ! J'ai accepté ta demande. Il te reste une étape : choisir ton mot de passe et activer la double authentification avec une app comme Google Authenticator, Authy ou 1Password.</p>
<div style="margin:22px 0">${button(p.activateUrl, "Activer mon adresse", "#d4522a")}</div>
<p style="margin:0 0 8px;font-size:14px;line-height:1.55;color:#4a433a">Ensuite, tu lis tes mails sur ${esc(new URL(config.siteUrl).host)}, ou dans ton app mail (les réglages sont sur le site).</p>
<p style="margin:0;font-size:12px;color:#675d50">Le lien marche une seule fois, pendant ${config.limits.inviteHours} heures. Si tu n'as rien demandé, ignore ce mail.</p>
<p style="margin:18px 0 0;font-size:14px">Shaï</p>`,
  )
  const text = `Salut ! J'ai accepté ta demande : ${p.address} est à toi.\nActive-la (mot de passe + double authentification) ici, dans les ${config.limits.inviteHours} heures :\n${p.activateUrl}\n\nShaï`
  await send(p.to, subject, html, text)
}

export async function mailRefused(p: { to: string; address: string }) {
  const subject = `Ta demande pour ${p.address}`
  const html = layout(
    subject,
    `<h1 style="margin:0 0 14px;font-family:Georgia,serif;font-weight:400;font-size:26px;line-height:1.15">Merci pour ta demande</h1>
<p style="margin:0 0 14px;font-size:15px;line-height:1.55">Salut, j'ai bien lu ta demande pour <strong>${esc(p.address)}</strong>, mais je ne peux pas la valider cette fois. Je garde les adresses @${esc(config.mailDomain)} pour un petit cercle, rien de personnel.</p>
<p style="margin:0;font-size:15px;line-height:1.55">Bonne journée,<br>Shaï</p>`,
  )
  const text = `Salut, j'ai bien lu ta demande pour ${p.address}, mais je ne peux pas la valider cette fois. Je garde les adresses @${config.mailDomain} pour un petit cercle, rien de personnel.\n\nBonne journée,\nShaï`
  await send(p.to, subject, html, text)
}

export async function mailAdminNotice(subject: string, text: string) {
  await send(config.notify.adminEmail, subject, layout(subject, `<p style="font-size:15px;white-space:pre-wrap">${esc(text)}</p>`), text)
}

export async function mailAdminSubdomainRequest(p: {
  host: string
  type: string
  target: string
  description: string
  contact: string
}) {
  const subject = `[shai.biz] Demande de sous-domaine : ${p.host}`
  const text = [
    `Nouvelle demande de sous-domaine sur shai.biz :`,
    ``,
    `Sous-domaine : ${p.host}`,
    `Type : ${p.type}`,
    `Cible : ${p.target}`,
    `Contact : ${p.contact}`,
    ``,
    `Description :`,
    p.description,
  ].join("\n")
  const html = `<p>Nouvelle demande de sous-domaine sur <strong>shai.biz</strong> :</p>
<ul>
  <li><strong>Sous-domaine :</strong> ${esc(p.host)}</li>
  <li><strong>Type :</strong> ${esc(p.type)}</li>
  <li><strong>Cible :</strong> ${esc(p.target)}</li>
  <li><strong>Contact :</strong> ${esc(p.contact)}</li>
</ul>
<p><strong>Description :</strong><br/>${esc(p.description).replace(/\n/g, "<br/>")}</p>`
  await sendMail({ to: config.adminEmail, subject, text, html, replyTo: p.contact })
}
