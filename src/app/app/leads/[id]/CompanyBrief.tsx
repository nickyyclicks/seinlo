import { BRIEF_PARTS } from "@/lib/brief/shape";
import type { LeadDetail } from "@/lib/leads";
import { onDayText } from "@/lib/leads-shared";
import { BriefButton } from "./BriefButton";

const source = (url: string) => (
  <a className="sn-link sn-brief__source" href={url} target="_blank" rel="noopener noreferrer nofollow">
    Bron<span className="sn-visually-hidden"> (opent in nieuw venster)</span>
  </a>
);

// "Bedrijfsprofiel": positioning, audience, market, brand voice, current marketing and keywords, as the
// company's own website describes them. A part that is not clear on the website is simply not shown.
export function CompanyBrief({ leadId, brief, canMake }: { leadId: string; brief: LeadDetail["company"]["brief"]; canMake: boolean }) {
  if (!brief) {
    if (!canMake) return null;
    return (
      <section className="sn-card sn-stack sn-stack--s" aria-labelledby="h-brief">
        <h2 id="h-brief" className="sn-section__title">Bedrijfsprofiel</h2>
        <p className="sn-body sn-muted">Seinlo kan de website van dit bedrijf samenvatten: wat ze doen, voor wie, hoe ze zich presenteren en wat ze nu aan marketing doen.</p>
        <BriefButton leadId={leadId} />
      </section>
    );
  }
  const parts = BRIEF_PARTS.filter(({ key }) => brief[key]);
  return (
    <section className="sn-card sn-stack sn-stack--s" aria-labelledby="h-brief">
      <h2 id="h-brief" className="sn-section__title">Bedrijfsprofiel</h2>
      <dl className="sn-facts sn-brief">
        {parts.map(({ key, label }) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd>{brief[key]!.text} {source(brief[key]!.url)}</dd>
          </div>
        ))}
        {brief.keywords && (
          <div>
            <dt>Woorden die ze zelf gebruiken</dt>
            <dd>{brief.keywords.words.join(", ")} {source(brief.keywords.url)}</dd>
          </div>
        )}
      </dl>
      <p className="sn-body-s sn-muted">
        Samengevat door AI uit de eigen website van het bedrijf, {onDayText(brief.madeAt)}. Check belangrijke punten via de bron.
      </p>
    </section>
  );
}
