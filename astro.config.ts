import sitemap from "@astrojs/sitemap"
import type { AstroIntegration } from "astro"
import { defineConfig } from "astro/config"
import { request as httpRequest } from "node:http"

// En local seulement : /api/ part vers le service mail (server/, port 8787).
// En ligne, c'est nginx qui fait ce relais (location /api/).
function addMailApiProxy(server: any) {
  const target = new URL(process.env.MAIL_API_DEV ?? "http://127.0.0.1:8787")
  const ghCache = new Map<string, { at: number; body: string }>()
  server.middlewares.stack.unshift({
    route: "",
    handle: (req: any, res: any, next: () => void) => {
      if (req.url?.startsWith("/gh/api/")) {
        const path = req.url.slice("/gh/api/".length)
        const cached = ghCache.get(path)
        if (cached && Date.now() - cached.at < 120_000) {
          res.statusCode = 200
          res.setHeader("Content-Type", "application/json; charset=utf-8")
          res.setHeader("Cache-Control", "public, max-age=120")
          res.end(cached.body)
          return
        }
        fetch(`https://api.github.com/${path}`, {
          headers: { "User-Agent": "shai.biz", Accept: "application/vnd.github+json" },
        })
          .then(async (r) => {
            const body = await r.text()
            if (r.ok) ghCache.set(path, { at: Date.now(), body })
            if (!r.ok && cached) {
              res.statusCode = 200
              res.setHeader("Content-Type", "application/json; charset=utf-8")
              res.end(cached.body)
              return
            }
            res.statusCode = r.ok ? 200 : r.status
            res.setHeader("Content-Type", "application/json; charset=utf-8")
            res.setHeader("Cache-Control", "public, max-age=120")
            res.end(body)
          })
          .catch(() => {
            if (cached) {
              res.statusCode = 200
              res.setHeader("Content-Type", "application/json; charset=utf-8")
              res.end(cached.body)
              return
            }
            res.statusCode = 502
            res.end(JSON.stringify({ error: "github unavailable" }))
          })
        return
      }
      if (req.url?.startsWith("/gh/contributions")) {
        fetch(`https://github.com/users/Dontbyshai/contributions`, {
          headers: { "User-Agent": "shai.biz", Accept: "text/html" },
        })
          .then(async (r) => {
            res.statusCode = r.status
            res.setHeader("Content-Type", "text/html; charset=utf-8")
            res.setHeader("Cache-Control", "public, max-age=300")
            res.end(await r.text())
          })
          .catch(() => {
            res.statusCode = 502
            res.end("contributions unavailable")
          })
        return
      }
      if (!req.url?.startsWith("/api/")) return next()
      const up = httpRequest(
        { host: target.hostname, port: target.port, path: req.url, method: req.method, headers: req.headers },
        (r) => {
          res.writeHead(r.statusCode ?? 502, r.headers)
          r.pipe(res)
        },
      )
      up.on("error", () => {
        res.statusCode = 502
        res.setHeader("Content-Type", "application/json")
        res.end(JSON.stringify({ ok: false, error: "Le service mail local ne tourne pas (cd server && bun run dev)." }))
      })
      req.pipe(up)
    },
  })
}

const mailApiDev: AstroIntegration = {
  name: "mail-api-dev-proxy",
  hooks: {
    // Ajouté en tête de pile une fois qu'Astro a posé ses propres middlewares
    "astro:server:setup": ({ server }) => {
      setTimeout(() => addMailApiProxy(server), 0)
    },
  },
}

export default defineConfig({
  site: "https://shai.biz",
  server: { port: 4321 },
  trailingSlash: "always",
  i18n: {
    defaultLocale: "fr",
    locales: ["fr", "en"],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    mailApiDev,
    sitemap({
      filter: (page) => !/\/mail\/(activer|boite|connexion|reglages)\//.test(page),
      i18n: { defaultLocale: "fr", locales: { fr: "fr-FR", en: "en-US" } },
    }),
  ],
  devToolbar: { enabled: false },
  redirects: {
    "/music": "/",
    "/projects": "/work/",
  },
})
