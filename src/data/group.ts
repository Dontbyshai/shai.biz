import type { Localized } from "./types"

export interface GroupProject {
  name: string
  icon?: string
  slug?: string
  href?: string
  note: Localized
  inDevelopment?: boolean
}

export interface Entity {
  id: string
  name: string
  kind: Localized
  note?: Localized
  facts: Localized<string[]>
  projects: GroupProject[]
}

export const tradeName = {
  name: "Shai Company",
  kind: { fr: "Nom commercial", en: "Trade name" } satisfies Localized,
  facts: {
    fr: [
      "Nom commercial regroupant les sociétés et applications",
      "Conception et édition d’applications grand public",
    ],
    en: [
      "Trade name bringing together the entities and applications",
      "Design and publishing of consumer applications",
    ],
  } satisfies Localized<string[]>,
}

export const entities: Entity[] = [
  {
    id: "sasu",
    name: "SHAI COMPANY FRANCE SASU",
    kind: { fr: "Société", en: "Company" },
    facts: {
      fr: ["Édite NotiaNote App, NotiaNote IA et Left to Live"],
      en: ["Publishes NotiaNote App, NotiaNote IA and Left to Live"],
    },
    projects: [
      {
        name: "NotiaNote App",
        icon: "/images/notianote-icon.webp",
        slug: "notianote-app-store",
        href: "https://app.notianote.fr",
        note: { fr: "iPhone, Android, web", en: "iPhone, Android, web" },
      },
      {
        name: "NotiaNote IA",
        icon: "/images/notianote-icon.webp",
        slug: "notianote-ia",
        href: "https://ia.notianote.fr",
        note: { fr: "Web", en: "Web" },
      },
      {
        name: "Left to Live",
        icon: "/images/lefttolive-icon.webp",
        slug: "left-to-live-app-store",
        href: "https://apps.apple.com/fr/app/left-to-live/id6793693539",
        note: { fr: "iPhone, Apple Watch", en: "iPhone, Apple Watch" },
      },
    ],
  },
  {
    id: "ou",
    name: "Bitixe OÜ",
    kind: { fr: "En cours de création", en: "Being incorporated" },
    note: { fr: "Société estonienne", en: "Estonian company" },
    facts: {
      fr: ["Société estonienne en cours de création", "Accueillera Bitixe"],
      en: ["Estonian company currently being incorporated", "Will operate Bitixe"],
    },
    projects: [
      {
        name: "Bitixe",
        icon: "/images/bitixe-icon.webp",
        slug: "bitixe",
        href: "https://bitixe.com",
        note: { fr: "Site encore fermé, coming soon", en: "Site still closed, coming soon" },
      },
    ],
  },
  {
    id: "ndf",
    name: "NDF",
    kind: { fr: "Non défini", en: "Undefined" },
    facts: {
      fr: [
        "Applications dont l’entité n’est pas encore définie",
        "NotiaNote Éducation, Fuel Tracker et ProbaGoal",
        "En construction : Love Map, 1 jour 1 fait et AutoTracker",
      ],
      en: [
        "Applications whose entity is not yet defined",
        "NotiaNote Éducation, Fuel Tracker and ProbaGoal",
        "In development: Love Map, 1 jour 1 fait and AutoTracker",
      ],
    },
    projects: [
      {
        name: "NotiaNote Éducation",
        icon: "/images/notianote-icon.webp",
        href: "https://notianote.fr/edu/",
        note: { fr: "En préparation", en: "In preparation" },
      },
      {
        name: "Fuel Tracker",
        icon: "/images/fuel-tracker-icon.webp",
        slug: "fuel-tracker-app-store",
        href: "https://fueltracker.fr",
        note: { fr: "iPhone, iPad, web", en: "iPhone, iPad, web" },
      },
      {
        name: "ProbaGoal",
        href: "https://probagoal.com",
        note: { fr: "Web", en: "Web" },
      },
      {
        name: "Love Map",
        icon: "/images/lovemap-icon.webp",
        slug: "love-map",
        note: { fr: "En construction", en: "In development" },
        inDevelopment: true,
      },
      {
        name: "1 jour 1 fait",
        note: { fr: "En construction", en: "In development" },
        inDevelopment: true,
      },
      {
        name: "AutoTracker",
        note: { fr: "En construction · autotracker.fr", en: "In development · autotracker.fr" },
        inDevelopment: true,
      },
    ],
  },
]

export const personalProjects: GroupProject[] = [
  { name: "SolarScan", icon: "/images/solarscan-icon.webp", slug: "solarscan", note: { fr: "Open source", en: "Open source" } },
  { name: "ShaiCraft Economy", icon: "/images/shaicraft-icon.webp", slug: "shaicraft-economy", note: { fr: "Mod Minecraft", en: "Minecraft mod" } },
  { name: "KubePlaza", slug: "kubeplaza", note: { fr: "Serveur Minecraft, 22 déc.", en: "Minecraft server, 22 Dec" } },
  { name: "Serpentix", slug: "serpentix", note: { fr: "Projet NSI", en: "School project" } },
  { name: "NSI refont", href: "https://nsi.shai.biz", note: { fr: "nsi.shai.biz", en: "nsi.shai.biz" } },
  { name: "Snowbound", slug: "snowbound", href: "https://snowbound.fr", note: { fr: "Boutique de Noël, encore ouverte", en: "Christmas shop, still open" } },
  { name: "shai.biz", slug: "shai-biz", note: { fr: "Ce site", en: "This site" } },
]
