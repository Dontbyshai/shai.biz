import type { Localized } from "./types"

export interface GroupProject {
  name: string
  icon?: string
  slug?: string
  href?: string
  note: Localized
  inDevelopment?: boolean
  status?: "live" | "soon" | "wip"
}

export interface Entity {
  id: string
  name: string
  kind: Localized
  status: "live" | "soon" | "wip"
  note?: Localized
  facts: Localized<string[]>
  projects: GroupProject[]
}

export const tradeName = {
  name: "Shai Company",
  kind: { fr: "Nom commercial", en: "Trade name" } satisfies Localized,
  facts: {
    fr: [
      "Nom commercial regroupant les entités et applications",
      "Ne constitue pas une société d’investissement ni une holding",
      "Conception et édition d’applications grand public",
    ],
    en: [
      "Trade name grouping the entities and applications",
      "Not an investment company or holding company",
      "Design and publishing of consumer applications",
    ],
  } satisfies Localized<string[]>,
}

export const entities: Entity[] = [
  {
    id: "sasu",
    name: "SHAI COMPANY FRANCE SASU",
    kind: { fr: "Société · France", en: "Company · France" },
    status: "live",
    facts: {
      fr: [
        "Fondée et présidée par Shaï Chomette-Dugat",
        "Édite NotiaNote App, NotiaNote IA et Left to Live",
      ],
      en: [
        "Founded and chaired by Shaï Chomette-Dugat",
        "Publishes NotiaNote App, NotiaNote IA and Left to Live",
      ],
    },
    projects: [
      {
        name: "NotiaNote App",
        icon: "/images/notianote-icon.webp",
        slug: "notianote-app-store",
        href: "https://app.notianote.fr",
        status: "live",
        note: { fr: "iPhone, Android, web · En ligne", en: "iPhone, Android, web · Live" },
      },
      {
        name: "NotiaNote IA",
        icon: "/images/notianote-icon.webp",
        slug: "notianote-ia",
        href: "https://ia.notianote.fr",
        status: "live",
        note: { fr: "Web · ia.notianote.fr", en: "Web · ia.notianote.fr" },
      },
      {
        name: "Left to Live",
        icon: "/images/lefttolive-icon.webp",
        slug: "left-to-live-app-store",
        href: "https://apps.apple.com/fr/app/left-to-live/id6793693539",
        status: "live",
        note: { fr: "iPhone, Apple Watch · App Store", en: "iPhone, Apple Watch · App Store" },
      },
    ],
  },
  {
    id: "ou",
    name: "Bitixe OÜ",
    kind: { fr: "En cours de création · Estonie", en: "Being incorporated · Estonia" },
    status: "soon",
    note: { fr: "Société estonienne", en: "Estonian company" },
    facts: {
      fr: [
        "Société estonienne en cours de création",
        "Accueillera la plateforme Bitixe (bitixe.com)",
      ],
      en: [
        "Estonian company currently being incorporated",
        "Will operate the Bitixe platform (bitixe.com)",
      ],
    },
    projects: [
      {
        name: "Bitixe",
        icon: "/images/bitixe-icon.webp",
        slug: "bitixe",
        href: "https://bitixe.com",
        status: "soon",
        note: { fr: "Site en mode coming soon", en: "Site in coming soon mode" },
      },
    ],
  },
  {
    id: "ndf",
    name: "NDF",
    kind: { fr: "Entité non définie", en: "Entity undefined" },
    status: "wip",
    facts: {
      fr: [
        "Applications dont le rattachement juridique n’est pas encore arrêté",
        "Actifs : NotiaNote Éducation, Fuel Tracker et ProbaGoal",
        "En construction : Love Map, 1 jour 1 fait et AutoTracker",
      ],
      en: [
        "Applications whose legal entity is not yet finalized",
        "Active: NotiaNote Éducation, Fuel Tracker and ProbaGoal",
        "In development: Love Map, 1 jour 1 fait and AutoTracker",
      ],
    },
    projects: [
      {
        name: "NotiaNote Éducation",
        icon: "/images/notianote-icon.webp",
        href: "https://notianote.fr/edu/",
        status: "soon",
        note: { fr: "En préparation", en: "In preparation" },
      },
      {
        name: "Fuel Tracker",
        icon: "/images/fuel-tracker-icon.webp",
        slug: "fuel-tracker-app-store",
        href: "https://fueltracker.fr",
        status: "live",
        note: { fr: "iPhone, iPad, web · App Store", en: "iPhone, iPad, web · App Store" },
      },
      {
        name: "ProbaGoal",
        icon: "/images/probagoal-icon.png",
        href: "https://probagoal.com",
        status: "live",
        note: { fr: "Web · probagoal.com", en: "Web · probagoal.com" },
      },
      {
        name: "Love Map",
        icon: "/images/lovemap-icon.webp",
        slug: "love-map",
        status: "wip",
        note: { fr: "En construction", en: "In development" },
        inDevelopment: true,
      },
      {
        name: "1 jour 1 fait",
        icon: "/images/1jour1fait-icon.png",
        status: "wip",
        note: { fr: "En construction", en: "In development" },
        inDevelopment: true,
      },
      {
        name: "AutoTracker",
        href: "https://autotracker.fr",
        status: "wip",
        note: { fr: "En construction · autotracker.fr", en: "In development · autotracker.fr" },
        inDevelopment: true,
      },
    ],
  },
]

export const personalProjects: GroupProject[] = [
  { name: "KubePlaza", slug: "kubeplaza", status: "live", note: { fr: "Serveur Minecraft, déc. 2026", en: "Minecraft server, Dec 2026" } },
  { name: "NSI refont", slug: "nsi-refont", href: "https://nsi.shai.biz", status: "live", note: { fr: "nsi.shai.biz", en: "nsi.shai.biz" } },
  { name: "SolarScan", icon: "/images/solarscan-icon.webp", slug: "solarscan", status: "live", note: { fr: "Open source · Imagerie IGN", en: "Open source · IGN imagery" } },
  { name: "ShaiCraft Economy", icon: "/images/shaicraft-icon.webp", slug: "shaicraft-economy", status: "live", note: { fr: "Mod Minecraft Fabric", en: "Minecraft Fabric mod" } },
  { name: "Serpentix", slug: "serpentix", href: "https://shai.biz/serpentix/", status: "live", note: { fr: "Snake 1v1 en ligne", en: "Online 1v1 Snake" } },
  { name: "Snowbound", slug: "snowbound", href: "https://snowbound.fr", status: "live", note: { fr: "Boutique en ligne", en: "Online shop" } },
  { name: "shai.biz", slug: "shai-biz", status: "live", note: { fr: "Ce site", en: "This site" } },
]

export interface RoadmapStep {
  period: Localized
  title: Localized
  detail: Localized
  state: "done" | "current" | "next"
  slug?: string
}

export const roadmap: RoadmapStep[] = [
  {
    period: { fr: "Nov. 2025 – Mars 2026", en: "Nov 2025 – Mar 2026" },
    title: { fr: "Lancement de NotiaNote sur l’App Store", en: "NotiaNote launches on the App Store" },
    detail: {
      fr: "Premières versions web et mobile, puis publication officielle sur iOS et Android et mise en place de Shai Company.",
      en: "First web and mobile releases, followed by the official iOS and Android launch and setting up Shai Company.",
    },
    state: "done",
    slug: "notianote-app-store",
  },
  {
    period: { fr: "Août – Nov. 2026", en: "Aug – Nov 2026" },
    title: { fr: "Left to Live, NotiaNote IA et Fuel Tracker", en: "Left to Live, NotiaNote IA and Fuel Tracker" },
    detail: {
      fr: "Sortie de Left to Live sur iPhone et Apple Watch, ouverture de Notia sur ia.notianote.fr et publication de Fuel Tracker.",
      en: "Left to Live ships on iPhone and Apple Watch, Notia opens at ia.notianote.fr, and Fuel Tracker hits the App Store.",
    },
    state: "done",
    slug: "fuel-tracker-app-store",
  },
  {
    period: { fr: "Décembre 2026", en: "December 2026" },
    title: { fr: "Centralisation SASU, KubePlaza et refonte shai.biz", en: "SASU focus, KubePlaza and shai.biz redesign" },
    detail: {
      fr: "Clarification entre SHAI COMPANY FRANCE SASU, Bitixe OÜ et NDF, sortie de KubePlaza et nouvelle version de shai.biz.",
      en: "Clear split between SHAI COMPANY FRANCE SASU, Bitixe OÜ and NDF, KubePlaza release and a fresh shai.biz.",
    },
    state: "current",
    slug: "fin-decembre-2026",
  },
  {
    period: { fr: "2027", en: "2027" },
    title: { fr: "Bitixe OÜ et les apps en construction", en: "Bitixe OÜ and upcoming apps" },
    detail: {
      fr: "Création de Bitixe OÜ pour ouvrir Bitixe, poursuite de Love Map, 1 jour 1 fait et AutoTracker, et bac + études en cybersécurité.",
      en: "Incorporating Bitixe OÜ to launch Bitixe, continuing Love Map, 1 jour 1 fait and AutoTracker, plus graduation and cybersecurity studies.",
    },
    state: "next",
  },
]
