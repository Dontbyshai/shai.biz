import type { Localized } from "./types"

export interface GroupProject {
  id: string
  name: string
  icon: string
  slug?: string
  href?: string
  note: Localized
  inDevelopment?: boolean
  status?: "live" | "soon" | "wip"
  children?: GroupProject[]
}

export interface Branch {
  id: string
  name: string
  kind: Localized
  status: "live" | "soon" | "wip"
  facts: Localized<string[]>
  links?: { label: string; href: string; external?: boolean }[]
  projects: GroupProject[]
}

export const sasu = {
  id: "sasu",
  name: "SHAI COMPANY FRANCE SASU",
  kind: { fr: "Société · France", en: "Company · France" } satisfies Localized,
  facts: {
    fr: [
      "Société par actions simplifiée unipersonnelle, fondée et présidée par Shaï Chomette-Dugat",
      "Regroupe le nom commercial Shai Company, les projets NDF et la future filiale Bitixe OÜ",
    ],
    en: [
      "French single-shareholder company founded and chaired by Shaï Chomette-Dugat",
      "Groups the Shai Company trade name, NDF projects and the upcoming Bitixe OÜ entity",
    ],
  } satisfies Localized<string[]>,
}

export const branches: Branch[] = [
  {
    id: "shai-company",
    name: "Shai Company",
    kind: { fr: "Nom commercial", en: "Trade name" },
    status: "live",
    facts: {
      fr: [
        "Nom commercial regroupant les applications phares publiées",
        "Ne constitue pas une société d’investissement ni une holding",
        "Porte NotiaNote (App et IA) ainsi que Left to Live",
      ],
      en: [
        "Trade name grouping the flagship published applications",
        "Not an investment company or holding company",
        "Carries NotiaNote (App and IA) as well as Left to Live",
      ],
    },
    links: [{ label: "shaicompany.com", href: "https://shaicompany.com", external: true }],
    projects: [
      {
        id: "notianote",
        name: "NotiaNote",
        icon: "/images/notianote-icon.webp",
        slug: "notianote-app-store",
        href: "https://notianote.fr",
        status: "live",
        note: { fr: "Suite scolaire · App et IA", en: "School suite · App and IA" },
        children: [
          {
            id: "notianote-app",
            name: "NotiaNote App",
            icon: "/images/notianote-icon.webp",
            slug: "notianote-app-store",
            href: "https://app.notianote.fr",
            status: "live",
            note: { fr: "iPhone, Android, web · En ligne", en: "iPhone, Android, web · Live" },
          },
          {
            id: "notianote-ia",
            name: "NotiaNote IA",
            icon: "/images/notianote-icon.webp",
            slug: "notianote-ia",
            href: "https://ia.notianote.fr",
            status: "live",
            note: { fr: "Web · ia.notianote.fr", en: "Web · ia.notianote.fr" },
          },
        ],
      },
      {
        id: "left-to-live",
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
        id: "notianote-edu",
        name: "NotiaNote Éducation",
        icon: "/images/notianote-icon.webp",
        href: "https://notianote.fr/edu/",
        status: "soon",
        note: { fr: "Volet établissements", en: "Schools track" },
      },
      {
        id: "fuel-tracker",
        name: "Fuel Tracker",
        icon: "/images/fuel-tracker-icon.webp",
        slug: "fuel-tracker-app-store",
        href: "https://fueltracker.fr",
        status: "live",
        note: { fr: "iPhone, iPad, web · App Store", en: "iPhone, iPad, web · App Store" },
      },
      {
        id: "probagoal",
        name: "ProbaGoal",
        icon: "/images/probagoal-icon.png",
        slug: "probagoal",
        href: "https://probagoal.com",
        status: "live",
        note: { fr: "Web · Statistiques football", en: "Web · Football statistics" },
      },
      {
        id: "love-map",
        name: "Love Map",
        icon: "/images/lovemap-icon.webp",
        slug: "love-map",
        inDevelopment: true,
        status: "wip",
        note: { fr: "En construction · Mobile", en: "In development · Mobile" },
      },
      {
        id: "1-jour-1-fait",
        name: "1 jour 1 fait",
        icon: "/images/1jour1fait-icon.png",
        inDevelopment: true,
        status: "wip",
        note: { fr: "En construction · Culture générale", en: "In development · Daily fact app" },
      },
      {
        id: "autotracker",
        name: "AutoTracker",
        icon: "/images/autotracker-icon.webp",
        inDevelopment: true,
        status: "wip",
        note: { fr: "En construction · Suivi véhicule", en: "In development · Vehicle tracker" },
      },
    ],
  },
  {
    id: "bitixe-ou",
    name: "Bitixe OÜ",
    kind: { fr: "En cours de création · Estonie", en: "Being incorporated · Estonia" },
    status: "soon",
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
        id: "bitixe",
        name: "Bitixe",
        icon: "/images/bitixe-icon.webp",
        slug: "bitixe",
        href: "https://bitixe.com",
        status: "soon",
        note: { fr: "Site en mode coming soon", en: "Site in coming soon mode" },
      },
    ],
  },
]

export const personalProjects: GroupProject[] = [
  {
    id: "kubeplaza",
    name: "KubePlaza",
    icon: "/images/kubeplaza-icon.webp",
    slug: "kubeplaza",
    href: "https://github.com/Dontbyshai/KubePlaza",
    status: "live",
    note: { fr: "Serveur Minecraft mini-jeux", en: "Minecraft mini-games server" },
  },
  {
    id: "serpentix",
    name: "Serpentix",
    icon: "/images/serpentix-icon.svg",
    slug: "serpentix",
    href: "https://github.com/Dontbyshai/Serpentix",
    status: "live",
    note: { fr: "Jeu Snake 1v1 en ligne", en: "Online 1v1 Snake game" },
  },
  {
    id: "snowbound",
    name: "Snowbound",
    icon: "/images/snowbound-icon.svg",
    slug: "snowbound",
    href: "https://snowbound.fr",
    status: "live",
    note: { fr: "Boutique en ligne", en: "Online shop" },
  },
  {
    id: "shai-biz",
    name: "shai.biz",
    icon: "/favicon.svg",
    href: "https://shai.biz",
    status: "live",
    note: { fr: "Site personnel & services", en: "Personal site & services" },
  },
]

export const openSourceProjects: GroupProject[] = [
  {
    id: "obsidianrat",
    name: "ObsidianRAT",
    icon: "/images/obsidianrat-logo.webp",
    slug: "obsidianrat",
    href: "https://github.com/Dontbyshai/ObsidianRAT",
    status: "live",
    note: { fr: "Outil de recherche cybersécurité", en: "Cybersecurity research tool" },
  },
  {
    id: "solarscan",
    name: "SolarScan",
    icon: "/images/solarscan-icon.webp",
    slug: "solarscan",
    href: "https://github.com/Dontbyshai/SolarScan",
    status: "live",
    note: { fr: "Détection de panneaux solaires · IGN", en: "Solar panel detection · IGN" },
  },
  {
    id: "shaicraft",
    name: "ShaiCraft Economy",
    icon: "/images/shaicraft-icon.webp",
    slug: "shaicraft-economy",
    href: "https://github.com/Dontbyshai/shaicraft-economy",
    status: "live",
    note: { fr: "Mod Minecraft Fabric économique", en: "Economic Minecraft Fabric mod" },
  },
]
