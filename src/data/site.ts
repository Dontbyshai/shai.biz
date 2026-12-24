import type { Locale } from "@/data/types"

export const SITE = {
  name: "shai.biz",
  author: "Shaï Chomette-Dugat",
  handle: "@dontbyshai",
  email: "hello@shai.biz",
  location: {
    fr: "Puy-de-Dôme (63), Auvergne",
    en: "Puy-de-Dôme (63), Auvergne, France",
  } satisfies Record<Locale, string>,
  coords: "45.77° N · 2.96° E",
  description: {
    fr: "Site personnel de Shaï Chomette-Dugat (@dontbyshai) : projets, apps, journal technique et organisation de Shai Company.",
    en: "Personal site of Shaï Chomette-Dugat (@dontbyshai): projects, apps, build log and Shai Company overview.",
  } satisfies Record<Locale, string>,
}

export const SOCIALS = [
  { href: "https://github.com/Dontbyshai", label: "GitHub", handle: "@Dontbyshai" },
  { href: "https://x.com/dontbyshai", label: "X", handle: "@dontbyshai" },
  {
    href: "https://www.linkedin.com/in/shai-chomette-dugat-276a542a0/",
    label: "LinkedIn",
    handle: "Shaï Chomette-Dugat",
  },
  { href: "https://www.instagram.com/dontbyshai/", label: "Instagram", handle: "@dontbyshai" },
  { href: "mailto:hello@shai.biz", label: "E-mail", handle: "hello@shai.biz" },
] as const
