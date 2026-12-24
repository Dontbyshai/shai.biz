import type { Localized } from "./types"

export const apps: { name: string; icon: string; slug: string; note: Localized; pixel?: boolean }[] = [
  { name: "NotiaNote", icon: "/images/notianote-icon.webp", slug: "notianote-app-store", note: { fr: "App, IA", en: "App, AI" } },
  { name: "Left to Live", icon: "/images/lefttolive-icon.webp", slug: "left-to-live-app-store", note: { fr: "App Store", en: "App Store" } },
  { name: "Bitixe", icon: "/images/bitixe-icon.webp", slug: "bitixe", note: { fr: "Coming soon", en: "Coming soon" } },
  { name: "Fuel Tracker", icon: "/images/fuel-tracker-icon.webp", slug: "fuel-tracker-app-store", note: { fr: "App Store", en: "App Store" } },
  { name: "Love Map", icon: "/images/lovemap-icon.webp", slug: "love-map", note: { fr: "En construction", en: "In development" } },
  { name: "ProbaGoal", icon: "/images/fuel-tracker-icon.webp", slug: "fin-decembre-2026", note: { fr: "Web", en: "Web" } },
]
