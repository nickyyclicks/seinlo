// Everything follows the agency's own services, also for niche agencies, and the audit/proposal.
const S = require("../.build/lib/scoring/score.js");
const FT = require("../.build/lib/scoring/fit.js");
const F = require("../.build/lib/outreach/facts.js");
const A = require("../.build/lib/agency-profile.js");
const P = require("../.build/lib/brief/pain.js");
const PR = require("../.build/lib/audit/proposal.js");
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log(c ? "PASS" : "FAIL", m); };

const services = ["Maatwerk software", "Procesautomatisering met AI", "Systeemkoppelingen", "Rapportage en dashboards"];
const judged = { services: [...services].reverse(), fit: { grow: 1, job: 0, speed: 0, seo: 0, tender: 0, video: 0, social: 0 }, madeAt: "2026-12-12T00:00:00Z" };
const now = new Date("2026-12-12T00:00:00Z");
const agency = (o) => ({ ...A.emptyProfile(), services, whole_country: true, onboarded_at: "x", ...o });
const company = { id: "c", name: "Van Dijk Logistiek", sectors: [], size_band: null, province: "Utrecht", municipality: "Utrecht", website_domain: "vandijk.nl", do_not_contact: false, is_active: true };
const sig = (type, summary) => ({ id: type, type, summary, confidence: 0.8, detected_at: now.toISOString(), last_seen_at: now.toISOString(), source_name: "Website", evidence_count: 2 });

// ---- The fit judgement ----
ok(Object.values(FT.fitMapFor({ services })).every((v) => v < FT.FIT), "a software agency Seinlo's word list does not know: no website signal fits");
ok(FT.fitMapFor({ services, signal_fit: judged }).grow === 1, "the AI judgement is used when it was made for the same services (order does not matter)");
ok(FT.fitMapFor({ services: [...services, "SEO"], signal_fit: judged }).grow < 1, "after the services change the old judgement is not used");

// ---- Scoring and what is shown ----
const web = S.scoreLead({ agency: agency({ signal_fit: judged }), company, signals: [sig("speed", "De homepage laadt traag"), sig("seo", "Geen omschrijving voor Google")], feedback: {}, now });
ok(web.excluded === "geen signaal dat past bij je diensten", "software agency: page speed and SEO never make a lead");
const grow = S.scoreLead({ agency: agency({ signal_fit: judged }), company, signals: [sig("speed", "De homepage laadt traag"), sig("grow", "Opent een tweede vestiging")], feedback: {}, now });
ok(!grow.excluded && grow.signals.length === 1 && grow.signals[0].type === "grow" && !grow.reason.includes("traag"), "only the fitting signal is scored, stored and named in the reason");
ok(!grow.explanation.includes("traag"), "the score explanation leaves out signals that do not fit");

// ---- Messages ----
const ds = (type, summary) => ({ id: type, type, summary, confidence: 0.9, sourceName: "Website", sourceUrl: "https://vandijk.nl/", detectedAt: now.toISOString(), lastSeenAt: now.toISOString(), resolvedAt: null, evidence: [] });
const facts = F.buildFacts({ company: { name: "Van Dijk", place: "Utrecht", province: null, sectors: [], website: "vandijk.nl" },
  signals: [ds("seo", "Geen omschrijving voor Google"), ds("speed", "Traag")], fit: FT.fitMapFor({ services, signal_fit: judged }),
  lead: { buyerType: "logistieke dienstverlener", need: null, painPoints: [{ text: "Mogelijk veel handwerk bij orders", why: "Bestellen gaat via een PDF-formulier.", url: null, service: "Procesautomatisering met AI" }] } });
ok(!facts.some((f) => /Google|Traag/.test(f.text)), "no SEO or speed facts for a software agency, not even as a fallback");
ok(facts.find((f) => f.id === "P1").text.includes('dienst "Procesautomatisering met AI"'), "a pain point fact names the agency's service");

// ---- Pain points must name one of the agency's services ----
const pts = P.cleanPainPoints({ pijnpunten: [
  { tekst: "Mogelijk veel handwerk bij orders", waarom: "Bestellen via een PDF-formulier.", dienst: "procesautomatisering met AI", bron: null },
  { tekst: "De website laadt mogelijk traag", waarom: "Grote afbeeldingen.", dienst: "Websites", bron: null },
] }, [], services);
ok(pts.length === 1 && pts[0].service === "Procesautomatisering met AI", "a pain point for a service the agency does not offer is dropped");

// ---- Audit and proposal ----
const ctx = { services, urls: ["https://vandijk.nl/bestellen"], allowedText: "Bestellen gaat via een PDF-formulier. 3 vestigingen.", url: "vandijk.nl", finalUrl: "https://vandijk.nl/", formality: "je", technical: null, now };
const raw = {
  titel: "Minder handwerk in jullie orderverwerking", inleiding: "We keken naar jullie website.", volgende_stap: "Zullen we een keer bellen?",
  bevindingen: [
    { titel: "Bestellen via PDF", gezien: "Bestellen gaat via een PDF-formulier.", betekenis: "Dat kan veel overtypen opleveren!", bron: "https://vandijk.nl/bestellen" },
    { titel: "Groei", gezien: "Jullie hebben 12 vestigingen.", betekenis: "Meer werk.", bron: null },
  ],
  aanbod: [{ dienst: "Procesautomatisering met AI", aanpak: "Orders automatisch uitlezen en in jullie systeem zetten." }, { dienst: "SEO", aanpak: "Beter gevonden worden." }],
};
const pr = PR.cleanProposal(raw, ctx);
ok(pr && pr.findings.length === 1 && pr.findings[0].url === "https://vandijk.nl/bestellen", "a finding with a number that is not on the website is dropped");
ok(pr && pr.offer.length === 1 && pr.offer[0].service === "Procesautomatisering met AI", "only the agency's own services are offered");
ok(pr && !pr.findings[0].meaning.includes("!"), "no exclamation marks in the proposal");
ok(PR.cleanProposal({ ...raw, aanbod: [{ dienst: "SEO", aanpak: "x" }] }, ctx) === null, "no proposal when none of the agency's services fits");

process.exit(fails ? 1 : 0);
