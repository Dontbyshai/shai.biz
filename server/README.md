# shai-mail-api : les adresses @shai.biz

Petit service (Bun + Hono + SQLite) qui gère tout le parcours des adresses @shai.biz.
Le site Astro reste 100 % statique. Les pages `/mail/…` appellent ce service sur `/api/…` (même domaine).

## Parcours

1. **Demande** (`/mail/`) : nom voulu, mail actuel et raison. Anti-robot : pot de miel, preuve de travail SHA-256 auto-hébergée
   (signée HMAC, usage unique, 3 s minimum), 3 demandes par IP et par jour, 1 demande en attente par mail, 30 en attente au maximum.
2. **Mail à Shaï** avec deux boutons **Accepter** et **Refuser**. Les liens sont signés HMAC-SHA256 (id, action, expiration à 7 jours).
   Ils ouvrent une page de confirmation (GET), et l'action ne se fait qu'au clic (POST). Comme ça, les antivirus qui « cliquent »
   les liens des mails ne déclenchent rien. Chaque lien ne sert qu'une fois : la demande passe de `pending` à `processing` de façon atomique.
3. **Accepter** : la boîte est créée dans Poste.io (`POST /admin/api/v1/boxes`) avec un mot de passe aléatoire jamais stocké,
   puis le quota est réglé (`PATCH …/quota`). La personne reçoit un lien d'activation à usage unique, valable 72 h.
   Le jeton est placé après `#`, donc il n'apparaît jamais dans les logs nginx ; seul son sha256 est en base.
   **Refuser** : la personne reçoit un mail de refus poli.
4. **Activation** (`/mail/activer/`) : la personne choisit son mot de passe (12 caractères minimum) et scanne le QR code TOTP.
   La 2FA est obligatoire. Le mot de passe est envoyé à Poste.io (`PATCH /boxes/{email}`) et haché en argon2id en local.
5. **Connexion** (`/mail/connexion/`) : mot de passe, puis code TOTP (un code déjà utilisé est refusé). Limites : 10 essais par IP
   et par quart d'heure, et le compte est bloqué 15 min après 5 échecs.
6. **Webmail** (`/mail/boite/`) : lire, écrire, répondre, marquer comme non lu, déplacer, mettre à la corbeille, créer un dossier.
   Passe par IMAP et SMTP (587) sur Poste.io. Les mails envoyés sont copiés dans « Envoyés ».
   Les mails HTML s'affichent dans une iframe `sandbox` avec une CSP stricte : pas de script, et pas d'image distante, donc pas de pixel espion.
7. **Réglages** (`/mail/reglages/`) : réglages IMAP et SMTP pour l'app mail, changement de mot de passe (mot de passe actuel + code 2FA),
   bouton pour déconnecter les autres appareils.

## Comment le webmail parle à IMAP sans stocker les mots de passe

Poste.io n'a pas de compte « maître » IMAP documenté, et un compte admin qui lit toutes les boîtes serait une clé de trop.
Donc **identifiants chiffrés par session** :

- À la connexion réussie (mot de passe + TOTP), le serveur tire une clé aléatoire K de 32 octets. Il chiffre le mot de passe
  en AES-256-GCM avec K et ne garde en base que le texte chiffré.
- K ne vit **que dans le cookie** `__Host-shai_mail` (httpOnly, Secure, SameSite=Strict), à côté de l'identifiant de session,
  qui n'est stocké en base que haché.
- À chaque requête du webmail, le serveur déchiffre en mémoire, ouvre une connexion IMAP courte, puis l'oublie.
- Une fuite de la base seule ne donne aucun mot de passe. Un vol de cookie seul expire vite (12 h maximum, 2 h d'inactivité).
  La déconnexion efface la session.

Le secret TOTP est chiffré en base avec `DATA_KEY`. Les IP ne sont stockées que hachées (HMAC avec `IP_SALT`).
Toutes les requêtes qui modifient quelque chose doivent venir de l'origine du site (`Origin`), et celles qui sont connectées
doivent en plus porter le jeton CSRF (`X-CSRF`).

## Fichiers

- `src/index.ts` : routes HTTP (demande, décision, activation, connexion, réglages, webmail)
- `src/config.ts` : toute la configuration vient de `.env` (voir `.env.example`)
- `src/db.ts` : schéma SQLite (`requests`, `users`, `invites`, `sessions`, `pow_used`)
- `src/poste.ts` : client de l'API d'administration Poste.io
- `src/webmail.ts` : IMAP (imapflow), lecture (mailparser) et envoi (nodemailer)
- `src/mailer.ts` : les trois mails (demande à Shaï, acceptation, refus)
- `src/totp.ts`, `src/pow.ts`, `src/crypto.ts`, `src/names.ts`, `src/ratelimit.ts`
- `dev/mock-poste.ts` : faux Poste.io pour les tests ; `dev/flow-test.ts` : test de bout en bout ; `dev/reset.sh`
- `deploy/` : unité pm2 ou systemd, et bloc nginx

## Tester en local

```sh
# GreenMail (faux serveur IMAP/SMTP) et Mailpit (capture des mails)
java -Dgreenmail.setup.test.smtp -Dgreenmail.setup.test.imap -Dgreenmail.hostname=127.0.0.1 \
     -Dgreenmail.api.port=8081 -Dgreenmail.api.hostname=127.0.0.1 -jar greenmail-standalone-2.1.3.jar &
mailpit --listen 127.0.0.1:8025 --smtp 127.0.0.1:1025 --smtp-auth-accept-any --smtp-auth-allow-insecure &
cd server && bun install
cp .env.example .env   # puis valeurs de test : Poste.io = http://127.0.0.1:8099/admin/api/v1, IMAP 3143, SMTP 3025, notifications 1025
./dev/reset.sh         # lance le faux Poste.io et l'API
bun dev/flow-test.ts   # parcours complet
cd .. && bun run dev   # le site sur http://localhost:4321 (relaie /api vers 8787) ; les mails sont sur http://127.0.0.1:8025
```

## Ressources

Un seul processus Bun : environ 80 Mo de RAM mesurés en local après un parcours complet (plafond pm2 conseillé : 150 Mo). SQLite fait quelques centaines de Ko. Aucune dépendance native.
Chaque requête du webmail ouvre une connexion IMAP courte, il n'y a pas de connexion qui reste ouverte.
