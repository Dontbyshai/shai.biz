#!/bin/sh
# Remet l'environnement de test à zéro : base locale, faux Poste.io, boîtes GreenMail, mails capturés par Mailpit
cd "$(dirname "$0")/.."
pkill -f "src/index.ts"; pkill -f "dev/mock-poste.ts"; sleep 0.5
rm -f data/mail-test.sqlite*
curl -s -X POST http://127.0.0.1:8081/api/service/reset >/dev/null
curl -s -X DELETE http://127.0.0.1:8025/api/v1/messages >/dev/null
nohup bun --env-file=.env dev/mock-poste.ts > /tmp/mock.log 2>&1 &
nohup bun --env-file=.env src/index.ts > /tmp/api.log 2>&1 &
sleep 1.5
