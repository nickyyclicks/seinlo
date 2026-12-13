import { NextResponse } from "next/server";
import { isPerson } from "@/lib/audit/public";
import { createAdminClient } from "@/lib/supabase/admin";
import { amsterdamDay } from "@/lib/tasks/shape";

// Cookieless visitor counts for the website: only the page, the day and the site someone came from.
// No cookie, no IP address, nothing that points to a person, so no cookie banner is needed.
export async function POST(req: Request) {
  if (!isPerson(req.headers.get("user-agent") ?? "")) return new NextResponse(null, { status: 204 });
  let body: { path?: unknown; ref?: unknown };
  try { body = await req.json(); } catch { return new NextResponse(null, { status: 204 }); }
  const path = typeof body.path === "string" && /^\/[a-z0-9\-/]*$/i.test(body.path) ? body.path.slice(0, 200) : null;
  if (!path || path.startsWith("/app") || path.startsWith("/check")) return new NextResponse(null, { status: 204 });
  let ref = "";
  if (typeof body.ref === "string" && body.ref) {
    try {
      const host = new URL(body.ref).hostname.replace(/^www\./, "");
      const own = new URL(req.url).hostname.replace(/^www\./, "");
      if (host !== own) ref = host.slice(0, 120);
    } catch { /* not a web address */ }
  }
  await createAdminClient().rpc("count_page_view", { p_day: amsterdamDay(), p_path: path, p_referrer: ref }).then(() => null, () => null);
  return new NextResponse(null, { status: 204 });
}
