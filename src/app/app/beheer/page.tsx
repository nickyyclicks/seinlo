import { notFound } from "next/navigation";
import { getSession } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata = { title: "Beheer | Seinlo" };
export const dynamic = "force-dynamic";

// For the owner only (her own test agencies): website visitors without cookies, AI costs this month
// and the latest errors. Everything comes from Seinlo's own database.
export default async function AdminPage() {
  const { agency } = await getSession();
  if (!agency?.is_tester) notFound();
  const db = createAdminClient();
  const since = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  const now = new Date();
  const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  const [{ data: views }, { data: spent }, { data: errors }] = await Promise.all([
    db.from("page_views").select("day, path, referrer, views").gte("day", since).limit(5000),
    db.rpc("ai_spend_since", { since: month }),
    db.from("app_errors").select("created_at, message, path").order("created_at", { ascending: false }).limit(10),
  ]);
  const rows = (views ?? []) as { day: string; path: string; referrer: string; views: number }[];
  const total = rows.reduce((n, r) => n + r.views, 0);
  const sum = (key: "path" | "referrer") => {
    const m = new Map<string, number>();
    for (const r of rows) if (r[key]) m.set(r[key], (m.get(r[key]) ?? 0) + r.views);
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  };
  const limit = Number(process.env.AI_MONTHLY_LIMIT_USD) || 100;
  const fmt = (iso: string) => new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Amsterdam" }).format(new Date(iso));

  return (
    <div className="sn-page sn-stack">
      <div className="sn-head"><div><h1 className="sn-h1">Beheer</h1><p className="sn-sub">Alleen zichtbaar voor jou. Bezoekers worden geteld zonder cookies.</p></div></div>
      <div className="sn-bigstats">
        <div className="sn-bigstat"><p className="sn-bigstat__num">{total}</p><p className="sn-bigstat__lab">Paginabezoeken, laatste 30 dagen</p></div>
        <div className="sn-bigstat"><p className="sn-bigstat__num">{Number(spent ?? 0).toFixed(2)} dollar</p><p className="sn-bigstat__lab">AI-kosten deze maand, limiet {limit} dollar</p></div>
        <div className="sn-bigstat"><p className="sn-bigstat__num">{(errors ?? []).length}</p><p className="sn-bigstat__lab">Laatste foutmeldingen</p></div>
      </div>
      <div className="sn-duo sn-duo--even">
        <section className="sn-bx" aria-labelledby="b-pages">
          <h2 id="b-pages" className="sn-bx__title">Meest bekeken pagina&apos;s</h2>
          {sum("path").length ? <ul className="sn-list--plain">{sum("path").map(([p, n]) => <li key={p} className="sn-row--plain sn-hz" style={{ justifyContent: "space-between" }}><span>{p}</span><b>{n}</b></li>)}</ul> : <p className="sn-body sn-muted">Nog geen bezoekers geteld.</p>}
        </section>
        <section className="sn-bx" aria-labelledby="b-ref">
          <h2 id="b-ref" className="sn-bx__title">Waar bezoekers vandaan komen</h2>
          {sum("referrer").length ? <ul className="sn-list--plain">{sum("referrer").map(([p, n]) => <li key={p} className="sn-row--plain sn-hz" style={{ justifyContent: "space-between" }}><span>{p}</span><b>{n}</b></li>)}</ul> : <p className="sn-body sn-muted">Nog niemand via een andere website.</p>}
        </section>
      </div>
      <section className="sn-bx" aria-labelledby="b-err">
        <h2 id="b-err" className="sn-bx__title">Foutmeldingen</h2>
        {(errors ?? []).length ? (
          <ul className="sn-list--plain">
            {(errors as { created_at: string; message: string; path: string | null }[]).map((e) => (
              <li key={e.created_at} className="sn-row--plain"><p className="sn-body-s sn-muted">{fmt(e.created_at)}, {e.path ?? "onbekende pagina"}</p><p className="sn-body-s">{e.message.slice(0, 300)}</p></li>
            ))}
          </ul>
        ) : <p className="sn-body sn-muted">Geen foutmeldingen.</p>}
      </section>
    </div>
  );
}
