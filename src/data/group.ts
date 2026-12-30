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
  name: "SHAI COMPANY FRANCE SAS",
  kind: { fr: "Société mère · France", en: "Parent company · France" } as Localized,
  facts: {
    fr: [
      "Société mère française fondée et présidée par Shaï Chomette-Dugat",
      "Exploite le nom commercial Shai Company et détient les sociétés filles Kesag SAS et Bitixe OÜ",
      "Base juridique centrale des activités logicielles et applicatives",
    ],
    en: [
      "French parent company founded and chaired by Shaï Chomette-Dugat",
      "Operates the Shai Company trade name and owns subsidiaries Kesag SAS and Bitixe OÜ",
      "Central legal entity for software and app operations",
    ],
  },
  links: [{ label: "shaicompany.com", href: "https://shaicompany.com", external: true }],
}

export const branches: Branch[] = [
  {
    id: "shai-company",
    name: "Shai Company",
    kind: {
      fr: "Nom commercial de SHAI COMPANY FRANCE SAS",
      en: "Trade name of SHAI COMPANY FRANCE SAS",
    },
    status: "live",
    facts: {
      fr: [
        "Nom commercial exploité par SHAI COMPANY FRANCE SAS",
        "Porte NotiaNote (NotiaNote App + NotiaNote IA) et Left to Live",
        "Site vitrine sur shaicompany.com",
      ],
      en: [
        "Trade name operated by SHAI COMPANY FRANCE SAS",
        "Carries NotiaNote (NotiaNote App + NotiaNote IA) and Left to Live",
        "Showcase website at shaicompany.com",
      ],
    },
    links: [{ label: "shaicompany.com", href: "https://shaicompany.com", external: true }],
    projects: [
      {
        id: "notianote",
        name: "NotiaNote",
        icon: "/images/notianote-icon.webp",
        slug: "notianote",
        href: "https://notianote.fr",
        note: {
          fr: "Écosystème scolaire complet : application mobile/web et assistante IA.",
          en: "Complete school ecosystem: mobile/web app and AI study assistant.",
        },
        status: "live",
        children: [
          {
            id: "notianote-app",
            name: "NotiaNote App",
            icon: "/images/notianote-icon.webp",
            slug: "notianote",
            href: "https://notianote.fr",
            note: {
              fr: "Notes, emploi du temps, devoirs et l'IA Notia sur iPhone, Android et web.",
              en: "Grades, timetable, homework and the Notia AI on iPhone, Android and web.",
            },
            status: "live",
          },
          {
            id: "notianote-ia",
            name: "NotiaNote IA",
            icon: "/images/notianote-icon.webp",
            slug: "notianote-ia",
            href: "https://ia.notianote.fr",
            note: {
              fr: "Assistante scolaire IA : guidage par étapes, fiches et QCM, sur ia.notianote.fr et dans l'app mobile.",
              en: "AI study assistant: step-by-step guidance, revision sheets and quizzes, on ia.notianote.fr and in the mobile app.",
            },
            status: "live",
          },
        ],
      },
      {
        id: "left-to-live",
        name: "Left to Live",
        icon: "/images/lefttolive-icon.webp",
        slug: "left-to-live",
        href: "https://apps.apple.com/fr/app/left-to-live/id6749830106",
        note: {
          fr: "Temps restant en années, jours et battements de cœur sur iPhone et Apple Watch.",
          en: "Remaining time in years, days and heartbeats on iPhone and Apple Watch.",
        },
        status: "live",
      },
    ],
  },
  {
    id: "ndf",
    name: "Kesag SAS",
    kind: {
      fr: "Société fille de SHAI COMPANY FRANCE SAS",
      en: "Subsidiary of SHAI COMPANY FRANCE SAS",
    },
    status: "live",
    facts: {
      fr: [
        "Société fille de SHAI COMPANY FRANCE SAS",
        "Regroupe NotiaNote Éducation, Tracker (Fuel Tracker + AutoTracker), ProbaGoal, Love Map et 1 jour 1 fait",
      ],
      en: [
        "Subsidiary of SHAI COMPANY FRANCE SAS",
        "Holds NotiaNote Éducation, Tracker (Fuel Tracker + AutoTracker), ProbaGoal, Love Map and 1 jour 1 fait",
      ],
    },
    links: [{ label: "kesag.com", href: "https://kesag.com", external: true }],
    projects: [
      {
        id: "notianote-education",
        name: "NotiaNote Éducation",
        icon: "/images/notianote-icon.webp",
        href: "https://education.notianote.fr",
        note: {
          fr: "Déclinaison établissement et équipes pédagogiques.",
          en: "School and teaching-staff edition.",
        },
        status: "live",
      },
      {
        id: "tracker",
        name: "Tracker",
        icon: "/images/fuel-tracker-icon.webp",
        note: {
          fr: "Gamme d’applications de suivi automobile : carburants (Fuel Tracker) et entretien (AutoTracker).",
          en: "Automotive tracking suite: fuel prices (Fuel Tracker) and vehicle maintenance (AutoTracker).",
        },
        status: "live",
        children: [
          {
            id: "fuel-tracker",
            name: "Fuel Tracker",
            icon: "/images/fuel-tracker-icon.webp",
            slug: "fuel-tracker",
            href: "https://fueltracker.fr",
            note: {
              fr: "Suivi des prix des carburants et des stations sur iPhone, iPad et web.",
              en: "Fuel prices and nearby stations on iPhone, iPad and web.",
            },
            status: "live",
          },
          {
            id: "autotracker",
            name: "AutoTracker",
            icon: "/images/autotracker-icon.webp",
            href: "https://autotracker.fr",
            note: {
              fr: "Suivi d’entretien, dépenses et historique de véhicule sur autotracker.fr.",
              en: "Vehicle maintenance, expenses and history at autotracker.fr.",
            },
            status: "live",
          },
        ],
      },
      {
        id: "probagoal",
        name: "ProbaGoal",
        icon: "/images/probagoal-icon.png",
        slug: "probagoal",
        href: "https://probagoal.com",
        note: {
          fr: "Analyse statistique et probabilités de matchs de football sur probagoal.com.",
          en: "Football match statistics and probabilities at probagoal.com.",
        },
        status: "live",
      },
      {
        id: "love-map",
        name: "Love Map",
        icon: "/images/lovemap-icon.webp",
        slug: "love-map",
        note: {
          fr: "Carte personnelle de lieux et souvenirs privés à garder ou partager.",
          en: "Personal map of private places and memories to keep or share.",
        },
        status: "live",
      },
      {
        id: "un-jour-un-fait",
        name: "1 jour 1 fait",
        icon: "/images/1jour1fait-icon.png",
        slug: "un-jour-un-fait",
        note: {
          fr: "Un fait court et sourcé par jour, pensé pour être lu en trente secondes.",
          en: "One short, sourced fact a day, built to read in thirty seconds.",
        },
        status: "live",
      },
    ],
  },
  {
    id: "bitixe-ou",
    name: "Bitixe OÜ",
    kind: {
      fr: "Société fille de SHAI COMPANY FRANCE SAS · en création",
      en: "Subsidiary of SHAI COMPANY FRANCE SAS · being formed",
    },
    status: "soon",
    facts: {
      fr: [
        "Société fille de SHAI COMPANY FRANCE SAS, en cours de création en Estonie (OÜ)",
        "Dédiée à l’exploitation de Soul Tracker sur bitixe.com",
      ],
      en: [
        "Subsidiary of SHAI COMPANY FRANCE SAS, being incorporated in Estonia (OÜ)",
        "Dedicated to operating Soul Tracker at bitixe.com",
      ],
    },
    links: [{ label: "bitixe.com", href: "https://bitixe.com", external: true }],
    projects: [
      {
        id: "bitixe",
        name: "Soul Tracker",
        icon: "/images/bitixe-icon.webp",
        slug: "bitixe",
        href: "https://bitixe.com",
        note: {
          fr: "Plateforme de trading crypto rapide : marchés, graphiques et ordres au même endroit, sur bitixe.com.",
          en: "Fast crypto trading platform: markets, charts and orders in one place, at bitixe.com.",
        },
        status: "soon",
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
    href: "https://github.com/Dontbyshai/kubeplaza",
    note: { fr: "Serveur Minecraft mini-jeux", en: "Minecraft mini-game server" },
    status: "live",
  },
  {
    id: "serpentix",
    name: "Serpentix",
    icon: "/images/serpentix-icon.svg",
    slug: "serpentix",
    href: "https://shai.biz/serpentix/",
    note: { fr: "Jeu Snake 1v1, jouable en ligne sur shai.biz", en: "1v1 Snake game, playable online at shai.biz" },
    status: "live",
  },
  {
    id: "snowbound",
    name: "Snowbound",
    icon: "/images/snowbound-icon.svg",
    slug: "snowbound",
    href: "https://snowbound.fr",
    note: { fr: "Boutique en ligne", en: "Online store" },
    status: "live",
  },
  {
    id: "shai-biz",
    name: "shai.biz",
    icon: "/favicon.svg",
    href: "https://shai.biz",
    note: { fr: "Site personnel & services", en: "Personal site & services" },
    status: "live",
  },
]

export const openSourceProjects: GroupProject[] = [
  {
    id: "obsidianrat",
    name: "ObsidianRAT",
    icon: "/images/obsidianrat-logo.webp",
    slug: "obsidianrat",
    href: "https://github.com/Dontbyshai/ObsidianRAT",
    note: { fr: "Outil de recherche cybersécurité", en: "Cybersecurity research tool" },
    status: "live",
  },
  {
    id: "solarscan",
    name: "SolarScan",
    icon: "/images/solarscan-icon.webp",
    slug: "solarscan",
    href: "https://github.com/Dontbyshai/SolarScan",
    note: { fr: "Détection de panneaux solaires · IGN", en: "Solar panel detection · IGN" },
    status: "live",
  },
  {
    id: "shaicraft-economy",
    name: "ShaiCraft Economy",
    icon: "/images/shaicraft-icon.webp",
    slug: "shaicraft-economy",
    href: "https://github.com/Dontbyshai/ShaiCraft-Economy",
    note: { fr: "Mod Minecraft Fabric économique", en: "Fabric Minecraft economy mod" },
    status: "live",
  },
]
