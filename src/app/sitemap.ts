import type { MetadataRoute } from "next";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://seinlo.com";

// The public pages of the website, for search engines.
const PAGES: [string, number][] = [
  ["", 1], ["/hoe-het-werkt", 0.9], ["/signalen", 0.8], ["/websitecheck", 0.8], ["/prijzen", 0.9],
  ["/verantwoord", 0.6], ["/help", 0.6], ["/aanmelden", 0.7], ["/privacy", 0.3], ["/voorwaarden", 0.3], ["/verwerkersovereenkomst", 0.3],
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map(([path, priority]) => ({ url: `${SITE}${path}`, changeFrequency: "monthly", priority }));
}
