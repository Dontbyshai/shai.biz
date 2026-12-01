// Test de bout en bout en local : demande -> mail à Shaï -> Accepter -> création Poste.io (faux) ->
// mail d'activation -> mot de passe + 2FA -> connexion 2FA -> webmail (lire, envoyer, corbeille).
// Prérequis : GreenMail (IMAP 3143 / SMTP 3025 / API 8081), Mailpit (SMTP 1025 / API 8025), dev/mock-poste.ts, src/index.ts.
import { createHash } from "node:crypto"
import nodemailer from "nodemailer"
import { currentStep, totpAt } from "../src/totp"

const API = process.env.TEST_API ?? "http://127.0.0.1:8787/api"
const ORIGIN = process.env.TEST_ORIGIN ?? "http://localhost:4321"
const MAILPIT = process.env.MAILPIT ?? "http://127.0.0.1:8025"
const NAME = process.env.TEST_NAME ?? `leo${Date.now().toString().slice(-5)}`
const CONTACT = process.env.TEST_CONTACT ?? "leo.martin@exemple.fr"
const PASSWORD = "Montagne-Puy-2026!"
let cookie = ""
let csrf = ""

async function call(method: string, path: string, body?: unknown) {
  const r = await fetch(API + path, {
    method,
    headers: { Origin: ORIGIN, "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}), ...(csrf ? { "X-CSRF": csrf } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
  })
  const set = r.headers.get("set-cookie")
  if (set) cookie = set.split(";")[0]!
  const ct = r.headers.get("content-type") ?? ""
  const data = ct.includes("json") ? await r.json() : await r.text()
  return { status: r.status, data: data as any }
}
const step = (s: string) => console.log(`\n✔ ${s}`)
const must = (cond: unknown, msg: string) => {
  if (!cond) throw new Error(msg)
}

async function mailpitFind(subjectPart: string) {
  for (let i = 0; i < 20; i++) {
    const list = (await (await fetch(`${MAILPIT}/api/v1/messages?limit=50`)).json()) as any
    const m = list.messages.find((x: any) => x.Subject.includes(subjectPart))
    if (m) return (await (await fetch(`${MAILPIT}/api/v1/message/${m.ID}`)).json()) as any
    await Bun.sleep(300)
  }
  throw new Error(`Mail introuvable : ${subjectPart}`)
}

// 1. demande
const defi = (await call("GET", "/defi")).data
let n = 0
for (; n <= defi.maxNumber; n++) if (createHash("sha256").update(defi.salt + n).digest("hex") === defi.challenge) break
step(`preuve de travail résolue (n = ${n})`)
await Bun.sleep(1100)
const dispo = await call("GET", `/disponible?nom=${NAME}`)
must(dispo.data.ok, "nom indisponible")
const bot = await call("POST", "/demande", { nom: NAME, contact: CONTACT, raison: "test robot", site: "http://spam", pow: { ...defi, number: n } })
must(bot.data.ok, "pot de miel : réponse silencieuse attendue")
const defi2 = (await call("GET", "/defi")).data
let n2 = 0
for (; n2 <= defi2.maxNumber; n2++) if (createHash("sha256").update(defi2.salt + n2).digest("hex") === defi2.challenge) break
await Bun.sleep(1100)
const dem = await call("POST", "/demande", {
  nom: NAME,
  contact: CONTACT,
  raison: "Je suis un pote du lycée, j'aimerais une adresse pour mes projets de dev.",
  pow: { ...defi2, number: n2 },
})
must(dem.data.ok, `demande refusée : ${JSON.stringify(dem.data)}`)
const replay = await call("POST", "/demande", { nom: NAME + "x", contact: "autre@exemple.fr", raison: "Je rejoue le même défi pour voir.", pow: { ...defi2, number: n2 } })
must(replay.status === 400, "un défi déjà utilisé doit être refusé")
step(`demande envoyée pour ${dem.data.address}`)
must((await call("GET", `/disponible?nom=${NAME}`)).data.ok === false, "le nom devrait être en attente")

// 2. mail à Shaï + Accepter
const admin = await mailpitFind(`Demande d'adresse : ${NAME}@`)
const accept = String(admin.HTML).match(/href="([^"]*a=accept[^"]*)"/)![1]!.replaceAll("&amp;", "&")
step(`mail reçu par ${admin.To[0].Address} avec le bouton Accepter`)
const acceptUrl = new URL(accept)
const forged = new URL(accept)
forged.searchParams.set("s", "faux")
must((await call("GET", `/decision${forged.search}`)).status === 400, "signature falsifiée acceptée !")
const confirm = await call("GET", `/decision${acceptUrl.search}`)
must(String(confirm.data).includes("créer l'adresse"), "page de confirmation absente")
const form = new URLSearchParams(Object.fromEntries(acceptUrl.searchParams))
const post = await fetch(`${API}/decision`, { method: "POST", headers: { Origin: ORIGIN, "Content-Type": "application/x-www-form-urlencoded" }, body: form })
const postHtml = await post.text()
must(postHtml.includes("est créée"), `acceptation échouée : ${postHtml.slice(0, 300)}`)
const again = await fetch(`${API}/decision`, { method: "POST", headers: { Origin: ORIGIN, "Content-Type": "application/x-www-form-urlencoded" }, body: form })
must((await again.text()).includes("déjà traitée"), "le lien devrait être à usage unique")
step("acceptée : boîte créée dans le (faux) Poste.io, lien à usage unique vérifié")

// 3. mail d'activation + mot de passe + 2FA
const welcome = await mailpitFind(`Ton adresse ${NAME}@`)
const token = String(welcome.HTML).match(/mail\/activer\/#([A-Za-z0-9_-]+)/)![1]!
step(`mail d'activation reçu par ${welcome.To[0].Address}`)
const infos = await call("POST", "/activation/infos", { jeton: token })
must(infos.data.ok && infos.data.secret, "infos d'activation")
const bad = await call("POST", "/activation", { jeton: token, motDePasse: PASSWORD, code: "000000" })
must(bad.status === 400, "un faux code 2FA doit être refusé")
const act = await call("POST", "/activation", { jeton: token, motDePasse: PASSWORD, code: totpAt(infos.data.secret, currentStep()) })
must(act.data.ok, `activation : ${JSON.stringify(act.data)}`)
step("adresse activée (mot de passe + TOTP)")
csrf = act.data.csrf
await call("POST", "/deconnexion")
cookie = ""
csrf = ""

// 4. connexion 2FA
must((await call("POST", "/connexion", { adresse: NAME, motDePasse: "mauvais-mot-de-passe" })).status === 401, "mauvais mot de passe accepté !")
const l1 = await call("POST", "/connexion", { adresse: `${NAME}@shai.biz`, motDePasse: PASSWORD })
must(l1.data.ok, "connexion étape 1")
const replayCode = await call("POST", "/connexion/code", { ticket: l1.data.ticket, code: totpAt(infos.data.secret, currentStep()) })
must(replayCode.status === 400, "un code déjà utilisé doit être refusé")
const l2 = await call("POST", "/connexion/code", { ticket: l1.data.ticket, code: totpAt(infos.data.secret, currentStep() + 1) })
must(l2.data.ok, `connexion 2FA : ${JSON.stringify(l2.data)}`)
csrf = l2.data.csrf
step("connecté avec mot de passe + code 2FA (code rejoué refusé)")

// 5. webmail
const address = `${NAME}@shai.biz`
const ext = nodemailer.createTransport({ host: "127.0.0.1", port: 3025, secure: false, ignoreTLS: true })
await ext.sendMail({
  from: "Shaï <shai@shaiscompany.com>",
  to: address,
  subject: "Bienvenue sur shai.biz",
  text: "Salut !\n\nTon adresse marche. Tu peux répondre à ce mail pour tester l'envoi.\n\nShaï",
  html: "<p>Salut !</p><p>Ton adresse marche. Tu peux répondre à ce mail pour tester l'envoi.</p><p>Shaï</p><img src='https://tracker.exemple/pixel.gif'>",
})
await ext.sendMail({ from: "Lina <lina@exemple.fr>", to: address, subject: "Projet NSI de jeudi", text: "On se met ensemble pour le projet ? J'ai une idée de jeu en Python." })
await Bun.sleep(500)
const folders = await call("GET", "/mail/dossiers")
must(folders.data.ok, `dossiers : ${JSON.stringify(folders.data)}`)
step(`dossiers : ${folders.data.folders.map((f: any) => `${f.label} (${f.path})`).join(", ")}`)
const inbox = await call("GET", "/mail/messages?dossier=INBOX")
must(inbox.data.messages.length >= 2, "messages manquants")
step(`boîte de réception : ${inbox.data.messages.map((m: any) => m.subject).join(" | ")}`)
const first = inbox.data.messages.find((m: any) => m.subject === "Bienvenue sur shai.biz")
const read = await call("GET", `/mail/message?dossier=INBOX&uid=${first.uid}`)
must(read.data.message.text.includes("Ton adresse marche"), "lecture")
step("message lu")
must((await fetch(`${API}/mail/envoyer`, { method: "POST", headers: { Origin: ORIGIN, Cookie: cookie, "Content-Type": "application/json" }, body: "{}" })).status === 403, "envoi sans CSRF accepté !")
const sent = await call("POST", "/mail/envoyer", { a: "shai@shaiscompany.com", objet: "Re: Bienvenue sur shai.biz", texte: "Merci, tout marche de mon côté !", reponseA: read.data.message.messageId })
must(sent.data.ok, `envoi : ${JSON.stringify(sent.data)}`)
const sentFolder = folders.data.folders.find((f: any) => f.role === "sent").path
const sentList = await call("GET", `/mail/messages?dossier=${encodeURIComponent(sentFolder)}`)
must(sentList.data.messages.some((m: any) => m.subject.startsWith("Re: Bienvenue")), "copie dans Envoyés")
step("message envoyé en SMTP et rangé dans Envoyés")
const lina = inbox.data.messages.find((m: any) => m.subject.startsWith("Projet NSI"))
const del = await call("POST", "/mail/supprimer", { dossier: "INBOX", uid: lina.uid })
must(del.data.ok, "suppression")
const trashPath = folders.data.folders.find((f: any) => f.role === "trash").path
const trash = await call("GET", `/mail/messages?dossier=${encodeURIComponent(trashPath)}`)
must(trash.data.messages.length === 1, "corbeille")
const back = await call("POST", "/mail/deplacer", { dossier: trashPath, uid: trash.data.messages[0].uid, vers: "INBOX" })
must(back.data.ok, "restauration")
step("message mis à la corbeille puis remis dans la boîte de réception")
const settings = await call("GET", "/reglages")
must(settings.data.imap.port === 993, "réglages")
step(`réglages : IMAP ${settings.data.imap.host}:${settings.data.imap.port}, SMTP ${settings.data.smtp.host}:${settings.data.smtp.port}`)
console.log(`\nTout le parcours marche. Compte de test : ${address} / secret 2FA ${infos.data.secret}`)
await Bun.write("/tmp/shai-mail-test.json", JSON.stringify({ address, password: PASSWORD, secret: infos.data.secret }))
