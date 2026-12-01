// pm2 start deploy/ecosystem.config.cjs   (depuis /opt/shai-mail-api)
// Bun est lancé comme un exécutable (interpreter "none") : le conteneur Bun de pm2 utilise require(),
// incompatible avec le « await » de haut niveau de src/index.ts.
module.exports = {
  apps: [
    {
      name: "shai-mail-api",
      cwd: "/opt/shai-mail-api",
      script: "/root/.bun/bin/bun",
      args: "--env-file=.env src/index.ts",
      interpreter: "none",
      exec_mode: "fork",
      max_memory_restart: "150M",
      autorestart: true,
      env: { NODE_ENV: "production" },
    },
  ],
}
