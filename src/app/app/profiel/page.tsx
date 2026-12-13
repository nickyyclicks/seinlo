import { headers } from "next/headers";
import { signOut } from "@/app/(auth)/actions";
import Link from "next/link";
import { BarChart3, Check, CreditCard, LayoutGrid, LogOut, Palette, PenLine, Settings, User, Users } from "lucide-react";
import { COMPANY_SIZES, PROFILE_COLUMNS, profileFromRow } from "@/lib/agency-profile";
import { PLANS } from "@/lib/plans";
import { createClient } from "@/lib/supabase/server";
import { formatDate, getSession, trialDaysLeft } from "@/lib/session";
import { originFromHeaders } from "@/lib/url";
import { removeMember, revokeInvite } from "./actions";
import { CopyLink, CreateInviteButton } from "./TeamControls";
import { WritingStyleForm } from "./WritingStyleForm";
import { BrandingForm } from "./BrandingForm";
import { SharingForm } from "./SharingForm";
import { DeleteAccount } from "./DeleteAccount";

export const metadata = { title: "Instellingen | Seinlo" };

const initialsOf = (name: string) =>
  name.split(" ").filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "?";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ bureau?: string }> }) {
  const { user, fullName, role, agency } = await getSession();
  const planName = agency ? PLANS.find((p) => p.id === (agency.plan === "trial" ? agency.chosen_plan : agency.plan))?.name : undefined;
  const isOwner = role === "owner";

  const supabase = await createClient();
  const [{ data: members }, { data: invites }, { data: seatLimit }] = agency
    ? await Promise.all([
        supabase.from("agency_members").select("user_id, role").eq("agency_id", agency.id).order("created_at"),
        isOwner
          ? supabase
              .from("agency_invites")
              .select("id, token, expires_at")
              .eq("agency_id", agency.id)
              .is("accepted_at", null)
              .gt("expires_at", new Date().toISOString())
              .order("created_at")
          : Promise.resolve({ data: [] as { id: string; token: string; expires_at: string }[] }),
        supabase.rpc("seat_limit", { p_agency: agency.id }),
      ])
    : [{ data: [] }, { data: [] }, { data: 1 }];

  const memberIds = (members ?? []).map((m) => m.user_id as string);
  const { data: profiles } = memberIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", memberIds)
    : { data: [] };
  const nameOf = new Map((profiles ?? []).map((p) => [p.id as string, (p.full_name as string | null) ?? "Collega"]));

  const seatsUsed = (members?.length ?? 0) + (invites?.length ?? 0);
  const limit = Number(seatLimit ?? 1);
  const origin = originFromHeaders(await headers());
  const { data: profileRow } = agency
    ? await supabase.from("agency_profiles").select(PROFILE_COLUMNS).eq("agency_id", agency.id).maybeSingle()
    : { data: null };
  const bureau = profileFromRow(profileRow as Record<string, unknown> | null);
  // Asked separately, so the rest of the profile still shows if this column is not there yet.
  const { data: styleRow } = agency
    ? await supabase.from("agency_profiles").select("writing_sample").eq("agency_id", agency.id).maybeSingle()
    : { data: null };
  const { data: brandRow } = agency
    ? await supabase.from("agency_profiles").select("brand_color, logo_data, contact_email, contact_phone, share_insights").eq("agency_id", agency.id).maybeSingle()
    : { data: null };
  const saved = (await searchParams).bureau === "opgeslagen";
  const sizes = COMPANY_SIZES.filter((s) => bureau.ideal_sizes.includes(s.id)).map((s) => s.label.toLowerCase());

  const menu = [
    { id: "profiel", label: "Profiel", Icon: User },
    { id: "diensten", label: "Diensten en zoekgebied", Icon: LayoutGrid },
    { id: "schrijfstijl", label: "Schrijfstijl", Icon: PenLine },
    { id: "huisstijl", label: "Huisstijl", Icon: Palette },
    { id: "team", label: "Team", Icon: Users },
    { id: "delen", label: "Marktinzichten", Icon: BarChart3 },
    { id: "account", label: "Account", Icon: Settings },
  ];
  const logo = (brandRow?.logo_data as string | null) ?? null;

  return (
    <>
      <div className="sn-head">
        <div className="sn-head__text">
          <h1 className="sn-h1">Instellingen</h1>
          <p className="sn-sub">Hoe beter Seinlo je kent, hoe beter de leads.</p>
        </div>
        <div className="sn-head__actions">
          <form action={signOut}><button className="sn-pbtn sn-pbtn--line"><LogOut aria-hidden="true" />Uitloggen</button></form>
        </div>
      </div>

      <div className="sn-settings">
        <nav className="sn-bx sn-setmenu" aria-label="Instellingen">
          {menu.map(({ id, label, Icon }) => <a key={id} href={`#${id}`}><Icon aria-hidden="true" />{label}</a>)}
          {isOwner && <Link href="/app/abonnement"><CreditCard aria-hidden="true" />Abonnement</Link>}
        </nav>

        <div className="sn-col">
          <section id="profiel" className="sn-bx sn-settings__sec" aria-labelledby="h-profiel">
            <div className="sn-bx__head">
              <div className="sn-hz" style={{ gap: 16 }}>
                <span className="sn-mono sn-mono--l g-mix" aria-hidden="true">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {logo ? <img src={logo} alt="" /> : <span>{initialsOf(agency?.name ?? fullName)}</span>}
                </span>
                <div>
                  <h2 id="h-profiel" className="sn-bx__title">{agency?.name ?? "Geen bureau gevonden"}</h2>
                  <p className="sn-sub">{isOwner ? "Eigenaar" : "Teamlid"}{bureau.services[0] ? `, ${bureau.services.slice(0, 2).join(" en ").toLowerCase()}` : ""}</p>
                </div>
              </div>
            </div>
            <dl className="sn-facts sn-facts--left">
              <dt>Je naam</dt><dd>{fullName}</dd>
              <dt>E-mail</dt><dd>{user.email}</dd>
              {bureau.website && <><dt>Website</dt><dd>{bureau.website}</dd></>}
              {agency && <><dt>Abonnement</dt><dd>{agency.is_tester ? "Testaccount" : agency.plan === "trial" ? `${planName ?? "Proef"}: proefperiode, nog ${trialDaysLeft(agency.trial_ends_at)} dagen (tot ${formatDate(agency.trial_ends_at)})` : `${planName}`}{isOwner && <> <Link href="/app/abonnement" className="sn-link">Beheer</Link></>}</dd></>}
            </dl>
          </section>

          {agency && (
            <section id="diensten" className="sn-bx sn-settings__sec" aria-labelledby="h-diensten">
              <div className="sn-bx__head">
                <h2 id="h-diensten" className="sn-bx__title">Diensten en zoekgebied</h2>
                <Link href="/app/welkom" className="sn-pbtn sn-pbtn--line">{bureau.onboarded_at ? "Aanpassen" : "Invullen"}</Link>
              </div>
              {saved && <p className="sn-notice sn-notice--ok" role="status">Je bureauprofiel is opgeslagen.</p>}
              {bureau.onboarded_at ? (
                <div className="sn-stack">
                  <div className="sn-stack sn-stack--s">
                    <p className="sn-lab">Wat bied je aan?</p>
                    <p className="sn-body-s sn-muted">Seinlo zoekt bedrijven die hier nu baat bij hebben.</p>
                    <div className="sn-chips">{bureau.services.map((x) => <span key={x} className="sn-chipx on"><Check aria-hidden="true" />{x}</span>)}</div>
                  </div>
                  <div className="sn-stack sn-stack--s">
                    <p className="sn-lab">Waar zoek je?</p>
                    <div className="sn-chips">{(bureau.whole_country ? ["Heel Nederland"] : bureau.provinces).map((x) => <span key={x} className="sn-chipx on">{x}</span>)}</div>
                  </div>
                  <dl className="sn-facts sn-facts--left">
                    <dt>Doelgroep</dt><dd>{bureau.target_audience}</dd>
                    {bureau.buyer_types.length > 0 && <><dt>Soorten klanten</dt><dd>{bureau.buyer_types.join(", ")}</dd></>}
                    {(bureau.ideal_sectors.length > 0 || sizes.length > 0) && <><dt>Ideale klant</dt><dd>{[bureau.ideal_sectors.join(", ") + (bureau.sectors_only && bureau.ideal_sectors.length ? " (alleen deze sectoren)" : ""), sizes.join(", ")].filter(Boolean).join("; ")}</dd></>}
                  </dl>
                </div>
              ) : (
                <p className="sn-body-s sn-muted">Nog niet ingevuld. Seinlo heeft dit nodig om leads voor je te zoeken.</p>
              )}
            </section>
          )}

          {agency && (
            <section id="schrijfstijl" className="sn-bx sn-settings__sec" aria-labelledby="h-style">
              <div className="sn-bx__head"><h2 id="h-style" className="sn-bx__title">Schrijfstijl</h2></div>
              <p className="sn-body-s sn-muted">Seinlo schrijft eerste berichten in jouw stijl. Hoe meer je hier invult, hoe meer ze klinken alsof je ze zelf schreef.</p>
              <WritingStyleForm tone={bureau.tone} sample={(styleRow?.writing_sample as string | null) ?? ""} formality={bureau.default_formality} />
            </section>
          )}

          {agency && (
            <section id="huisstijl" className="sn-bx sn-settings__sec" aria-labelledby="h-brand">
              <div className="sn-bx__head"><h2 id="h-brand" className="sn-bx__title">Huisstijl voor audits</h2></div>
              <p className="sn-body-s sn-muted">Je audits en voorstellen verschijnen in je eigen logo en kleur, met je contactgegevens eronder.</p>
              <BrandingForm color={(brandRow?.brand_color as string | null) ?? null} logo={logo}
                email={(brandRow?.contact_email as string | null) ?? ""} phone={(brandRow?.contact_phone as string | null) ?? ""}
                website={bureau.website} agencyName={agency.name} />
            </section>
          )}

          {agency && (
            <section id="team" className="sn-bx sn-settings__sec" aria-labelledby="h-team">
              <div className="sn-bx__head">
                <h2 id="h-team" className="sn-bx__title">Team</h2>
                <span className="sn-count">{seatsUsed} van {limit} {limit === 1 ? "plek" : "plekken"}</span>
              </div>
              <ul className="sn-agenda">
                {(members ?? []).map((m) => {
                  const name = nameOf.get(m.user_id as string) ?? "Collega";
                  return (
                    <li key={m.user_id as string} className="sn-wonrow">
                      <span className="sn-me" aria-hidden="true">{initialsOf(name)}</span>
                      <span className="sn-wonrow__m"><b>{m.user_id === user.id ? `${name} (jij)` : name}</b><small>{m.role === "owner" ? "Eigenaar" : "Teamlid"}</small></span>
                      {isOwner && m.role === "member" && (
                        <form action={removeMember}>
                          <input type="hidden" name="user_id" value={m.user_id as string} />
                          <button className="sn-pbtn sn-pbtn--line">Verwijder</button>
                        </form>
                      )}
                    </li>
                  );
                })}
                {(invites ?? []).map((inv) => (
                  <li key={inv.id} className="sn-wonrow">
                    <span className="sn-me" aria-hidden="true">?</span>
                    <span className="sn-wonrow__m"><b>Open uitnodiging</b><small>Geldig tot {formatDate(inv.expires_at)}</small></span>
                    <CopyLink url={`${origin}/uitnodiging/${inv.token}`} />
                    <form action={revokeInvite}>
                      <input type="hidden" name="id" value={inv.id} />
                      <button className="sn-pbtn sn-pbtn--line">Intrekken</button>
                    </form>
                  </li>
                ))}
              </ul>
              {isOwner && (limit > 1 ? (
                <div className="sn-stack sn-stack--s">
                  <CreateInviteButton disabled={seatsUsed >= limit} />
                  <p className="sn-body-s sn-muted">Stuur de link zelf naar je collega. Een link werkt één keer en blijft 7 dagen geldig.</p>
                </div>
              ) : (
                <p className="sn-body-s sn-muted">Met Freelancer werk je alleen. Met Bureau kun je 4 collega’s uitnodigen.</p>
              ))}
            </section>
          )}

          {agency && (
            <section id="delen" className="sn-bx sn-settings__sec" aria-labelledby="h-insights">
              <div className="sn-bx__head"><h2 id="h-insights" className="sn-bx__title">Anonieme marktinzichten</h2></div>
              <SharingForm share={brandRow?.share_insights !== false} />
            </section>
          )}

          <section id="account" className="sn-bx sn-settings__sec" aria-labelledby="h-delete">
            <div className="sn-bx__head"><h2 id="h-delete" className="sn-bx__title">Account verwijderen</h2></div>
            <DeleteAccount owner={isOwner} agencyName={agency?.name ?? ""} />
          </section>
        </div>
      </div>
    </>
  );
}
