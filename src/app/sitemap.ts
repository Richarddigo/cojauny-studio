import type { MetadataRoute } from "next";

import { routing } from "@/i18n/routing";
import { buildAlternates } from "@/lib/seo";

const routes = [
  "",
  "/projects",
  "/services",
  "/contact",
  "/legal/impressum",
  "/legal/privacy",
  "/legal/cookies",
  "/legal/terms",
  "/legal/disclaimer",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];

  for (const route of routes) {
    for (const locale of routing.locales) {
      const { canonical, languages } = buildAlternates(locale, route);
      entries.push({
        url: canonical,
        lastModified: new Date(),
        changeFrequency: route === "" ? "monthly" : "yearly",
        priority: route === "" ? 1 : route === "/contact" ? 0.9 : 0.7,
        alternates: { languages },
      });
    }
  }

  return entries;
}
