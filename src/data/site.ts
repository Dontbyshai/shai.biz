import type { Locale } from "@/data/types"

export const SITE = {
  name: "shai.biz",
  author: "Shaï Chomette-Dugat",
  handle: "@dontbyshai",
  email: "hello@shai.biz",
  location: {
    fr: "Auvergne, France",
    en: "Auvergne, France",
  } satisfies Record<Locale, string>,
  description: {
    fr: "Site personnel de Shaï Chomette-Dugat (@dontbyshai) : projets, applications, journal technique et parcours.",
    en: "Personal site of Shaï Chomette-Dugat (@dontbyshai): projects, apps, build log and background.",
  } satisfies Record<Locale, string>,
}

export const SOCIALS = [
  { href: "https://github.com/Dontbyshai", label: "GitHub", handle: "@Dontbyshai", icon: "github" },
  { href: "https://x.com/dontbyshai", label: "X", handle: "@dontbyshai", icon: "x" },
  {
    href: "https://www.linkedin.com/in/shai-chomette-dugat-276a542a0/",
    label: "LinkedIn",
    handle: "Shaï Chomette-Dugat",
    icon: "linkedin",
  },
  { href: "https://www.instagram.com/dontbyshai/", label: "Instagram", handle: "@dontbyshai", icon: "instagram" },
  { href: "mailto:hello@shai.biz", label: "E-mail", handle: "hello@shai.biz", icon: "mail" },
] as const
