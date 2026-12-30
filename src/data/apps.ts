import type { Localized } from "./types"

export type AppCategory = "shai-company" | "ndf" | "in-dev"

export interface AppItem {
  name: string
  icon?: string
  slug?: string
  href?: string
  entity: Localized
  category: AppCategory
  status: "live" | "soon" | "wip"
  statusLabel: Localized
  platform: Localized
  summary: Localized
  note: Localized
  featured?: boolean
}

export const apps: AppItem[] = [
  {
    name: "NotiaNote App",
    icon: "/images/notianote-icon.webp",
    slug: "notianote-app-store",
    href: "https://app.notianote.fr",
    entity: { fr: "SHAI COMPANY FRANCE SAS", en: "SHAI COMPANY FRANCE SAS" },
    category: "shai-company",
    status: "live",
    statusLabel: { fr: "En ligne", en: "Live" },
    platform: { fr: "iPhone, Android, web", en: "iPhone, Android, web" },
    summary: {
      fr: "Notes, emploi du temps, devoirs et Notia, l'IA scolaire, réunis dans une seule application.",
      en: "Grades, timetable, homework and Notia, the study AI, brought together in one app.",
    },
    note: { fr: "App Store · Web", en: "App Store · Web" },
    featured: true,
  },
  {
    name: "NotiaNote IA",
    icon: "/images/notianote-icon.webp",
    slug: "notianote-ia",
    href: "https://ia.notianote.fr",
    entity: { fr: "SHAI COMPANY FRANCE SAS", en: "SHAI COMPANY FRANCE SAS" },
    category: "shai-company",
    status: "live",
    statusLabel: { fr: "En ligne", en: "Live" },
    platform: { fr: "Web, iPhone, Android", en: "Web, iPhone, Android" },
    summary: {
      fr: "Assistante scolaire qui guide par étapes avant de donner la réponse, avec fiches et QCM. Sur ia.notianote.fr et dans l'app mobile NotiaNote.",
      en: "Study assistant that guides step by step before revealing the answer, with flashcards and quizzes. On ia.notianote.fr and in the NotiaNote mobile app.",
    },
    note: { fr: "Web · App mobile", en: "Web · Mobile app" },
    featured: true,
  },
  {
    name: "Left to Live",
    icon: "/images/lefttolive-icon.webp",
    slug: "left-to-live-app-store",
    href: "https://apps.apple.com/fr/app/left-to-live/id6793693539",
    entity: { fr: "SHAI COMPANY FRANCE SAS", en: "SHAI COMPANY FRANCE SAS" },
    category: "shai-company",
    status: "live",
    statusLabel: { fr: "En ligne", en: "Live" },
    platform: { fr: "iPhone, Apple Watch", en: "iPhone, Apple Watch" },
    summary: {
      fr: "Affiche le temps qu’il reste en années, en jours et en battements de cœur.",
      en: "Shows remaining time in years, days and heartbeats on iPhone and Apple Watch.",
    },
    note: { fr: "App Store", en: "App Store" },
    featured: true,
  },
  {
    name: "Bitixe",
    icon: "/images/bitixe-icon.webp",
    slug: "bitixe",
    href: "https://bitixe.com",
    entity: { fr: "Bitixe OÜ (en création)", en: "Bitixe OÜ (incorporating)" },
    category: "shai-company",
    status: "live",
    statusLabel: { fr: "En ligne", en: "Live" },
    platform: { fr: "Web", en: "Web" },
    summary: {
      fr: "Plateforme de trading crypto pensée pour aller vite : marchés, graphiques et ordres au même endroit, portée par Bitixe OÜ.",
      en: "A crypto trading platform built for speed: markets, charts and orders in one place, operated by Bitixe OÜ.",
    },
    note: { fr: "bitixe.com", en: "bitixe.com" },
    featured: true,
  },
  {
    name: "Fuel Tracker",
    icon: "/images/fuel-tracker-icon.webp",
    slug: "fuel-tracker-app-store",
    href: "https://fueltracker.fr",
    entity: { fr: "Kesag", en: "Kesag" },
    category: "ndf",
    status: "live",
    statusLabel: { fr: "En ligne", en: "Live" },
    platform: { fr: "iPhone, iPad, web", en: "iPhone, iPad, web" },
    summary: {
      fr: "Suivi des prix des carburants et des stations à proximité sur mobile et navigateur.",
      en: "Nearby fuel station and price tracking on mobile and the web.",
    },
    note: { fr: "App Store · Web", en: "App Store · Web" },
    featured: true,
  },
  {
    name: "ProbaGoal",
    icon: "/images/probagoal-icon.png",
    slug: "fin-decembre-2026",
    href: "https://probagoal.com",
    entity: { fr: "Kesag", en: "Kesag" },
    category: "ndf",
    status: "live",
    statusLabel: { fr: "En ligne", en: "Live" },
    platform: { fr: "Web", en: "Web" },
    summary: {
      fr: "Analyse statistique et probabilités autour des matchs de football.",
      en: "Statistical analysis and probabilities around football matches.",
    },
    note: { fr: "probagoal.com", en: "probagoal.com" },
    featured: true,
  },
  {
    name: "NotiaNote Éducation",
    icon: "/images/notianote-icon.webp",
    href: "https://education.notianote.fr",
    entity: { fr: "Kesag", en: "Kesag" },
    category: "ndf",
    status: "live",
    statusLabel: { fr: "Disponible", en: "Available" },
    platform: { fr: "Web", en: "Web" },
    summary: {
      fr: "L'édition de NotiaNote faite pour les établissements et les équipes pédagogiques.",
      en: "The NotiaNote edition built for schools and teaching teams.",
    },
    note: { fr: "education.notianote.fr", en: "education.notianote.fr" },
  },
  {
    name: "Love Map",
    icon: "/images/lovemap-icon.webp",
    slug: "love-map",
    entity: { fr: "Kesag", en: "Kesag" },
    category: "ndf",
    status: "live",
    statusLabel: { fr: "Disponible", en: "Available" },
    platform: { fr: "Mobile", en: "Mobile" },
    summary: {
      fr: "Carte personnelle de lieux et souvenirs privés à garder ou partager.",
      en: "Personal map of private places and memories to keep or share.",
    },
    note: { fr: "Disponible", en: "Available" },
  },
  {
    name: "1 jour 1 fait",
    icon: "/images/1jour1fait-icon.png",
    entity: { fr: "Kesag", en: "Kesag" },
    category: "ndf",
    status: "live",
    statusLabel: { fr: "Disponible", en: "Available" },
    platform: { fr: "Mobile, web", en: "Mobile, web" },
    summary: {
      fr: "Un fait court et sourcé chaque jour, pensé pour être lu en trente secondes.",
      en: "One short, sourced fact each day, built to be read in thirty seconds.",
    },
    note: { fr: "Disponible", en: "Available" },
  },
  {
    name: "AutoTracker",
    icon: "/images/autotracker-icon.webp",
    href: "https://autotracker.fr",
    entity: { fr: "Kesag", en: "Kesag" },
    category: "ndf",
    status: "live",
    statusLabel: { fr: "Disponible", en: "Available" },
    platform: { fr: "Web", en: "Web" },
    summary: {
      fr: "Suivi d’entretien, dépenses et historique de véhicule sur autotracker.fr.",
      en: "Vehicle maintenance, expenses and history tracking at autotracker.fr.",
    },
    note: { fr: "Disponible", en: "Available" },
  },
]
