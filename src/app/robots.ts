import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/url";

const SITE = siteUrl();

// Search engines may read the website, not the app, the login pages or the proposals for prospects.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/app", "/check", "/auth", "/api", "/uitnodiging", "/nieuw-wachtwoord"] },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
