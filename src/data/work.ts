import type { Localized } from "./types"

export type Repo = {
  name: string
  repo: string
  status: "active" | "wip" | "research" | "done"
  summary: Localized
  stack: string[]
  language: string
  license?: string
  created: string
  site?: string
  blogSlug?: string
  image?: string
}

export const statusLabel: Record<Repo["status"], Localized> = {
  active: { fr: "Actif", en: "Active" },
  wip: { fr: "En cours", en: "In progress" },
  research: { fr: "Recherche", en: "Research" },
  done: { fr: "Terminé", en: "Finished" },
}

export const languageColor: Record<string, string> = {
  TypeScript: "#8330ff",
  JavaScript: "#6a1fe0",
  Python: "#100c53",
  Java: "#e34fdb",
  CSS: "#4b4783",
  HTML: "#6c68a0",
  Astro: "#8330ff",
}

export const repos: Repo[] = [
  {
    name: "KubePlaza",
    repo: "Dontbyshai/KubePlaza",
    status: "active",
    summary: {
      fr: "Serveur Minecraft mini-jeux façon Hypixel, prêt à héberger entre potes.",
      en: "A Hypixel-style Minecraft minigame server, ready to host with friends.",
    },
    stack: ["Java"],
    language: "Java",
    created: "2026-12-22",
    blogSlug: "kubeplaza",
  },
  {
    name: "NSI refont",
    repo: "Dontbyshai/NSI-refont",
    status: "active",
    summary: {
      fr: "Refonte NSI, version 5, en ligne sur nsi.shai.biz.",
      en: "NSI rewrite, version 5, live at nsi.shai.biz.",
    },
    stack: ["CSS", "HTML"],
    language: "CSS",
    created: "2026-12-14",
    site: "https://nsi.shai.biz",
    blogSlug: "nsi-refont",
  },
  {
    name: "NotiaNote Connexion",
    repo: "Shai-Company-Ltd/Notianote-Connexion",
    status: "active",
    summary: {
      fr: "Le module qui connecte NotiaNote aux plateformes scolaires. Licence MIT.",
      en: "The module that connects NotiaNote to school platforms. MIT license.",
    },
    stack: ["JavaScript", "Node"],
    language: "JavaScript",
    license: "MIT",
    created: "2026-05-21",
    blogSlug: "notianote-connexion",
    image: "/images/notianote-icon.webp",
  },
  {
    name: "SolarScan",
    repo: "Dontbyshai/SolarScan",
    status: "wip",
    summary: {
      fr: "Repère les panneaux solaires sur l’imagerie IGN et sort un devis PDF.",
      en: "Spots solar panels on IGN imagery and exports a PDF quote.",
    },
    stack: ["Electron", "FastAPI"],
    language: "JavaScript",
    license: "MIT",
    created: "2026-08-12",
    blogSlug: "solarscan",
    image: "/images/solarscan-icon.webp",
  },
  {
    name: "ShaiCraft Economy",
    repo: "Dontbyshai/shaicraft-economy",
    status: "wip",
    summary: {
      fr: "Mod Minecraft Fabric 1.21.1 : économie de survie et trading en jeu.",
      en: "A Minecraft Fabric 1.21.1 mod: survival economy and in-game trading.",
    },
    stack: ["Java 21", "Fabric"],
    language: "Java",
    license: "MIT",
    created: "2026-08-12",
    blogSlug: "shaicraft-economy",
    image: "/images/shaicraft-icon.webp",
  },
  {
    name: "shai.biz",
    repo: "Dontbyshai/shai.biz",
    status: "active",
    summary: {
      fr: "Ce site. Journal et projets, refonte visuelle fin décembre 2026.",
      en: "This site. Log and projects, visual redesign in late December 2026.",
    },
    stack: ["Astro", "TypeScript"],
    language: "Astro",
    created: "2026-08-17",
    site: "https://shai.biz",
    blogSlug: "shai-biz",
  },
  {
    name: "Serpentix",
    repo: "Dontbyshai/Serpentix",
    status: "done",
    summary: {
      fr: "Projet NSI : Snake multijoueur dans le navigateur.",
      en: "School project: multiplayer Snake in the browser.",
    },
    stack: ["Flask", "SQLite"],
    language: "Python",
    created: "2026-11-06",
    site: "https://shai.biz/serpentix/",
    blogSlug: "serpentix",
  },
  {
    name: "ObsidianRAT",
    repo: "Dontbyshai/ObsidianRAT",
    status: "research",
    summary: {
      fr: "Projet d’étude en cybersécurité, cadre autorisé uniquement.",
      en: "A cybersecurity study project, authorised settings only.",
    },
    stack: ["C#", "Laravel"],
    language: "JavaScript",
    created: "2026-09-02",
    blogSlug: "obsidianrat",
    image: "/images/obsidianrat-logo.webp",
  },
]
