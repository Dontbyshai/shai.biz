// pm2 start deploy/ecosystem.config.cjs   (depuis /opt/shai-mail-api)
module.exports = {
  apps: [
    {
      name: "shai-mail-api",
      cwd: "/opt/shai-mail-api",
      script: "src/index.ts",
      interpreter: "/root/.bun/bin/bun",
      interpreter_args: "--env-file=.env",
      max_memory_restart: "150M",
      autorestart: true,
      env: { NODE_ENV: "production" },
    },
  ],
}
