import type { NextRequest } from "next/server";

// The public address of the site. Behind Hostinger's proxy, request.nextUrl in route handlers holds
// the internal address (0.0.0.0:3000), so redirects are built from the address the visitor used.
// A visitor's browser cannot be made to send another site's Host header, so this is not an open redirect.
export function publicOrigin(request: NextRequest): string {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (host && !host.startsWith("0.0.0.0")) {
    const proto =
      request.headers.get("x-forwarded-proto")?.split(",")[0].trim() ??
      (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
    return `${proto}://${host}`;
  }
  if (process.env.NEXT_PUBLIC_SITE_URL) return siteUrl();
  return request.nextUrl.origin;
}

// Same, for Server Components and Server Actions (which only have the request headers).
export function originFromHeaders(h: Headers): string {
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (host && !host.startsWith("0.0.0.0")) {
    const proto =
      h.get("x-forwarded-proto")?.split(",")[0].trim() ??
      (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
    return `${proto}://${host}`;
  }
  return process.env.NEXT_PUBLIC_SITE_URL ? siteUrl() : "";
}

// The site address from NEXT_PUBLIC_SITE_URL as a full origin ("https://seinlo.com"). The setting may be
// written without https:// ("seinlo.com"); that is accepted. Anything unusable falls back to seinlo.com.
export function siteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim();
  if (raw) {
    try {
      return new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`).origin;
    } catch {
      // fall through
    }
  }
  return "https://seinlo.com";
}
