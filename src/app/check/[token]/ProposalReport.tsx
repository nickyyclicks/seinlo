import Link from "next/link";
import { Globe, Mail, Phone } from "lucide-react";
import { brandColor, brandTextColor, textOn } from "@/lib/audit/brand";
import type { PublicAudit } from "@/lib/audit/public";
import type { ProposalResult } from "@/lib/audit/proposal";
import { hostOf, longDate, Score, webHref } from "./AuditReport";

// The audit and proposal as the recipient sees it: what the agency saw on the website, what it may
// mean, and what the agency can do with its own services. In the agency's colours and logo.

export function ProposalReport({ audit, result, member }: { audit: PublicAudit; result: ProposalResult; member: boolean }) {
  const { agency, screenshots } = audit;
  const brand = brandColor(agency.color);
  const style = { "--brand": brand, "--on-brand": textOn(brand), "--brand-text": brandTextColor(brand) } as React.CSSProperties;
  const host = hostOf(result.finalUrl);
  const subject = audit.companyName ?? host;
  const u = result.formality === "u";
  const we = agency.name || "Wij";
  const hasContact = agency.email || agency.phone || agency.website;
  const t = result.technical;
  const images = result.images ?? {};
  const hero = images.hero ?? null;
  const hasShots = !hero && !!(screenshots.desktop || screenshots.mobile);

  return (
    <div className="sn-ac" style={style}>
      {member && (
        <p className="sn-ac-preview" role="note">
          Zo ziet de ontvanger dit voorstel. Jouw eigen bezoeken tellen niet mee. <Link href={`/app/websitechecks/${audit.id}`}>Bewerk dit voorstel</Link> of <Link href="/app/websitechecks">ga terug naar Seinlo</Link>
        </p>
      )}

      <header className="sn-ac-top">
        <div className="sn-ac-wrap sn-ac-top__inner">
          {agency.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="sn-ac-top__logo" src={agency.logo} alt={agency.name} />
          ) : (
            <span className="sn-ac-top__name">{agency.name}</span>
          )}
          <span className="sn-ac-top__meta">Audit en voorstel, {longDate(result.madeAt)}</span>
        </div>
      </header>

      <main className="sn-ac-wrap sn-ac-main">
        <section className={`sn-ac-hero${hero || hasShots ? "" : " sn-ac-hero--solo"}`} aria-labelledby="ac-title">
          <div className="sn-ac-hero__text">
            <p className="sn-ac-top__meta">Voor {subject}</p>
            <h1 id="ac-title" className="sn-ac-hero__title">{result.title}</h1>
            <p className="sn-ac-hero__lead">{result.intro}</p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {hero && <img className="sn-ac-hero__img" src={hero} alt="" />}
          {hasShots && (
            <figure className="sn-ac-shots">
              <div className="sn-ac-shots__stage">
                {screenshots.desktop && (
                  <div className="sn-ac-shots__desktop">
                    <span className="sn-ac-shots__bar" aria-hidden="true"><i /><i /><i /></span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={screenshots.desktop} alt={`De homepage van ${host} op een computer`} />
                  </div>
                )}
                {screenshots.mobile && (
                  <div className="sn-ac-shots__mobile">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={screenshots.mobile} alt={`De homepage van ${host} op een telefoon`} />
                  </div>
                )}
              </div>
            </figure>
          )}
        </section>

        <section className="sn-ac-section" aria-labelledby="ac-seen">
          <h2 id="ac-seen" className="sn-ac-h2">Wat we zagen</h2>
          <p className="sn-ac-intro">
            Op de website van <a href={result.finalUrl} target="_blank" rel="noopener noreferrer nofollow">{host}</a>, bekeken op {longDate(result.madeAt)}.
          </p>
          <ol className="sn-ac-recs">
            {result.findings.map((f, i) => (
              <li key={`${i}-${f.title}`} className="sn-ac-rec">
                <span className="sn-ac-rec__nr" aria-hidden="true">{i + 1}</span>
                <div className="sn-ac-rec__body">
                  <h3 className="sn-ac-rec__title">{f.title}</h3>
                  <p>{f.seen}</p>
                  <p><strong>Wat dit kan betekenen:</strong> {f.meaning}</p>
                  {f.url && <p><a href={f.url} target="_blank" rel="noopener noreferrer nofollow">Bekijk de pagina</a></p>}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {f.imageKey && images[f.imageKey] && <img className="sn-ac-media" src={images[f.imageKey]} alt="" />}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="sn-ac-section" aria-labelledby="ac-offer">
          <h2 id="ac-offer" className="sn-ac-h2">{u ? "Wat we voor u kunnen doen" : "Wat we voor jullie kunnen doen"}</h2>
          <div className="sn-ac-groups">
            {result.offer.map((o, i) => (
              <div key={`${i}-${o.service}`} className="sn-ac-group">
                <h3 className="sn-ac-group__title">{o.service}</h3>
                <p>{o.approach}</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {o.imageKey && images[o.imageKey] && <img className="sn-ac-media" src={images[o.imageKey]} alt="" />}
              </div>
            ))}
          </div>
        </section>

        {t && (
          <section className="sn-ac-section" aria-labelledby="ac-tech">
            <h2 id="ac-tech" className="sn-ac-h2">Technische meting van de homepage</h2>
            <p className="sn-ac-intro">Echte metingen van Google Lighthouse op {longDate(t.measuredAt)}.</p>
            <div className="sn-ac-scores">
              <Score label="Snelheid op mobiel" value={t.scores.mobile} note="Google Lighthouse, telefoon" />
              <Score label="Snelheid op een computer" value={t.scores.desktop} note="Google Lighthouse, computer" />
              <Score label="Vindbaarheid" value={t.scores.seo} note="Google Lighthouse, basis-SEO" />
            </div>
          </section>
        )}

        <section className="sn-ac-contact" aria-labelledby="ac-next">
          <div>
            <h2 id="ac-next" className="sn-ac-contact__title">Volgende stap</h2>
            <p>{result.nextStep}</p>
          </div>
          {hasContact && (
            <div className="sn-ac-contact__actions">
              {agency.email && <a className="sn-ac-btn sn-ac-btn--brand" href={`mailto:${agency.email}?subject=${encodeURIComponent(`Voorstel ${subject}`)}`}><Mail aria-hidden="true" />{agency.email}</a>}
              {agency.phone && <a className="sn-ac-btn" href={`tel:${agency.phone.replace(/[^0-9+]/g, "")}`}><Phone aria-hidden="true" />{agency.phone}</a>}
              {agency.website && <a className="sn-ac-btn" href={webHref(agency.website)} target="_blank" rel="noopener noreferrer"><Globe aria-hidden="true" />{hostOf(webHref(agency.website))}</a>}
            </div>
          )}
        </section>

        <section className="sn-ac-method" aria-labelledby="ac-method">
          <h2 id="ac-method" className="sn-ac-method__title">Hoe dit voorstel is gemaakt</h2>
          <p>
            {we} heeft de openbare website van {host} bekeken op {longDate(result.madeAt)} en wat daar te zien is gekoppeld aan de eigen diensten.
            Wat iets voor {u ? "u" : "jullie"} kan betekenen, is een inschatting, geen vaststelling. Seinlo hielp bij het lezen van de pagina&apos;s en het opstellen van de tekst.
          </p>
        </section>
      </main>
    </div>
  );
}
