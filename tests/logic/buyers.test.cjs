// Leads by who buys the agency's services, the strict sector filter and suggested pain points.
const S = require("../.build/lib/scoring/score.js");
const F = require("../.build/lib/outreach/facts.js");
const C = require("../.build/lib/outreach/check.js");
const A = require("../.build/lib/agency-profile.js");
const P = require("../.build/lib/brief/pain.js");
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log(c ? "PASS" : "FAIL", m); };

const now = new Date("2026-12-12T00:00:00Z");
const agency = (o) => ({ ...A.emptyProfile(), services: ["Fotografie"], whole_country: true, onboarded_at: "x", ...o });
const company = (o) => ({ id: "c", name: "De Hoeve", sectors: [], size_band: null, province: "Utrecht", municipality: "Utrecht", website_domain: "dehoeve.nl", do_not_contact: false, is_active: true, ...o });
const sig = (type, summary) => ({ id: type, type, summary, confidence: 0.8, detected_at: now.toISOString(), last_seen_at: now.toISOString(), source_name: "Website", evidence_count: 2 });
const match = { buyerType: "trouwlocatie", need: "Ze organiseren bruiloften maar tonen weinig eigen beelden." };

// ---- A wedding venue is a lead for a photographer, even with nothing wrong on its website ----
const venue = S.scoreLead({ agency: agency(), company: company(), signals: [], feedback: {}, now, match });
ok(!venue.excluded && venue.score > 0, "a company found as one of the agency's kinds of clients is a lead without any signal");
ok(venue.reason.startsWith("Trouwlocatie: Ze organiseren bruiloften"), "the reason starts with the kind of client and why it may need the agency");
ok(venue.parts[0].lines[0].startsWith("Soort klant: trouwlocatie"), "the score explanation names the kind of client");
ok(S.scoreLead({ agency: agency(), company: company(), signals: [], feedback: {}, now }).excluded === "geen actuele signalen", "without a match or a signal it is still no lead");
const both = S.scoreLead({ agency: agency(), company: company(), signals: [sig("video", "Geen video op de homepage")], feedback: {}, now, match });
ok(both.score > venue.score && both.reason.includes("Geen video op de homepage"), "a fitting signal on top raises the score and is added to the reason");

// ---- "Alleen bedrijven uit deze sectoren" ----
const resto = agency({ services: ["Social media", "Online marketing"], ideal_sectors: ["horeca"], sectors_only: true });
const garage = S.scoreLead({ agency: resto, company: company({ sectors: ["autobedrijven"] }), signals: [sig("social", "Geen social media")], feedback: {}, now });
ok(typeof garage.excluded === "string" && garage.excluded.startsWith("valt buiten je sectoren"), "restaurant agency with only-these-sectors: a garage is no lead");
const cafe = S.scoreLead({ agency: resto, company: company({ sectors: ["horeca"] }), signals: [sig("social", "Geen social media")], feedback: {}, now });
ok(!cafe.excluded, "restaurant agency: a horeca company is a lead");
ok(!S.scoreLead({ agency: { ...resto, sectors_only: false }, company: company({ sectors: ["autobedrijven"] }), signals: [sig("social", "x")], feedback: {}, now }).excluded, "without the switch other sectors can still come through");

// ---- The search is told who buys the work ----
const text = A.profileForPrompt(agency({ buyer_types: ["trouwlocaties", "makelaars"], ideal_sectors: ["horeca"], sectors_only: true }), "Studio");
ok(text.includes("Soorten klanten (bedrijven die deze diensten kopen): trouwlocaties, makelaars") && text.includes("(alleen deze sectoren)"), "the search prompt includes the kinds of clients and the sector rule");

// ---- Pain points ----
const urls = ["https://dehoeve.nl/", "https://dehoeve.nl/trouwen"];
const pts = P.cleanPainPoints({ pijnpunten: [
  { dienst: "Fotografie", tekst: "Mogelijk weinig eigen foto's van bruiloften", waarom: "De trouwpagina toont vooral tekst.", bron: "https://dehoeve.nl/trouwen" },
  { tekst: "Bel ons op 0612345678 voor info", waarom: "Contactpagina", bron: null },
  { dienst: "Fotografie", tekst: "Mogelijk geen video van de locatie", waarom: "Geen video op de homepage.", bron: "https://elders.nl/" },
  { tekst: "kort", waarom: "x", bron: null },
] }, urls);
ok(pts.length === 2 && pts[0].url === "https://dehoeve.nl/trouwen" && pts[1].url === null, "pain points: phone numbers and too-short items dropped, unknown sources removed");
ok(P.painPointsFromRow("nonsense").length === 0 && P.painPointsFromRow(pts).length === 2, "pain points read back safely from the database");

// ---- Messages can be built on a pain point, phrased as a suggestion ----
const facts = F.buildFacts({ company: { name: "De Hoeve", place: "Utrecht", province: null, sectors: [], website: "dehoeve.nl" }, signals: [], services: ["Fotografie"],
  lead: { buyerType: "trouwlocatie", need: match.need, painPoints: pts } });
const p1 = facts.find((f) => f.id === "P1");
ok(p1 && p1.text.includes("vermoeden van Seinlo") && facts.find((f) => f.id === "K1").text.includes("geen vastgesteld feit"), "pain points and the kind of client are marked as suggestions in the facts");
ok(F.signalFactIds(facts).join() === "P1,P2", "a message may be based on a pain point when there is no signal");
const v = { subject: "Beelden van jullie trouwlocatie", first_message: "Ik vroeg me af of jullie genoeg eigen foto's van bruiloften hebben.", follow_up: "Nog even ter herinnering.", call_script: "Ik bel over foto's van jullie locatie." };
const issues = C.checkDraft({ explanation: "Pijnpunt over foto's.", facts_used: ["P1", "C1"], je: v, u: { ...v, first_message: "Ik vroeg me af of u genoeg eigen foto's van bruiloften heeft." } }, facts, "Fotografie");
ok(!issues.some((i) => i.code === "no_signal"), "the message check accepts a pain point as the basis");

process.exit(fails ? 1 : 0);
