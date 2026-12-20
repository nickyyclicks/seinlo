const P = require("../.build/lib/plans.js");
const B = require("../.build/lib/brief/shape.js");
const T = require("../.build/lib/tasks/shape.js");
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log(c ? "PASS" : "FAIL", m); };

// ---- Plans ----
ok(P.PLANS.map((p) => p.monthly).join() === "29,79", "two plans on sale: € 29 and € 79");
ok(P.LOWEST_PRICE === 29, "lowest price is € 29");
ok(P.planById("start").monthly === 7, "Start is no longer on sale but still known, for old accounts");
ok(P.toOfferedPlanId("start") === "freelancer" && P.toOfferedPlanId("agency") === "agency" && P.toOfferedPlanId("x") === "freelancer", "sign-up and checkout only offer Freelancer and Bureau");
ok(P.toPlanId("start") === "start" && P.toPlanId("agency") === "agency" && P.toPlanId("x") === "freelancer" && P.toPlanId(undefined) === "freelancer", "unknown plan names become Freelancer");
ok(P.limitsFor({ plan: "start", chosen_plan: "start" }).dealPlansPerMonth === 3, "Start: 3 deal plans a month");
ok(P.limitsFor({ plan: "freelancer", chosen_plan: "start" }).dealPlansPerMonth === 20, "a paid plan decides, not the plan chosen at sign-up");
ok(P.limitsFor({ plan: "agency", chosen_plan: "start" }).dealPlansPerMonth === null, "Bureau: unlimited deal plans");
ok(P.limitsFor({ plan: "trial", chosen_plan: "start" }).leadsPerSearch === 5, "trial with Start: Start limits");
ok(P.limitsFor({ plan: "trial", chosen_plan: "agency" }).auditsPerMonth === 20 && P.limitsFor({ plan: "trial", chosen_plan: "agency" }).leadsPerSearch === 10, "trial with Bureau: capped at Freelancer");

// ---- Company brief ----
const pages = ["https://zaak.nl/", "https://zaak.nl/over-ons"];
const brief = B.cleanBrief({
  profiel: { tekst: "  Bakkerij   met  eigen  lunchroom. ", bron: "https://zaak.nl/" },
  positionering: { tekst: "Onbekend", bron: "https://zaak.nl/" },
  doelgroep: { tekst: "Gezinnen en kantoren in de buurt.", bron: "https://ander.nl/" },
  markt: null,
  merkstem: { tekst: "Warm en informeel, spreekt klanten aan met je.", bron: "https://zaak.nl/over-ons" },
  trefwoorden: { woorden: ["Zuurdesem", "zuurdesem", "taart", "x"], bron: "https://zaak.nl/" },
}, pages);
ok(brief.profiel && brief.profiel.text === "Bakkerij met eigen lunchroom.", "brief text cleaned up");
ok(!brief.positionering, "a vague part ('Onbekend') is left out");
ok(!brief.doelgroep, "a part pointing to a page Seinlo did not read is left out");
ok(!brief.markt, "a missing part is left out");
ok(brief.merkstem && brief.merkstem.url === pages[1], "a part keeps its source page");
ok(brief.keywords && brief.keywords.words.join() === "zuurdesem,taart", "keywords: no doubles, no tiny words");
ok(B.briefIsEmpty(B.cleanBrief({ profiel: { tekst: "n.v.t.", bron: pages[0] } }, pages)), "nothing useful: empty brief");

// ---- Dates ----
ok(T.workday("2026-12-12") === "2026-12-14" && T.workday("2026-12-13") === "2026-12-14" && T.workday("2026-12-15") === "2026-12-15", "weekend steps move to Monday");
ok(T.stepDate("2026-12-11", 3) === "2026-12-14", "day 3 from a Friday is the Monday after");
ok(T.bucketOf("2026-12-10", "2026-12-14") === "late" && T.bucketOf("2026-12-14", "2026-12-14") === "today" && T.bucketOf("2026-12-20", "2026-12-14") === "week"
  && T.bucketOf("2026-12-21", "2026-12-14") === "later" && T.bucketOf(null, "2026-12-14") === "none", "to-do groups by date");
const grid = T.monthGrid("2026-12");
ok(grid.length % 7 === 0 && grid[0] === "2026-11-30" && grid.includes("2026-12-31") && grid[grid.length - 1] === "2027-01-03", "month calendar: whole weeks from Monday");
ok(T.monthGrid("2027-02").length === 28 || T.monthGrid("2027-02").length === 35, "February calendar has whole weeks");
ok(T.isDay("2026-12-14") && !T.isDay("14-12-2026") && !T.isDay("2026-13-01"), "date check");
ok(T.dayLabel("2026-12-14", "2026-12-14") === "Vandaag" && T.dayLabel("2026-12-15", "2026-12-14") === "Morgen", "day labels");

// ---- Deal plan steps ----
const { steps, warnings } = T.planSteps([
  { title: "Eerste mail over de laadtijd!", kind: "email", day: 0, why: "Begin met wat je zag.", tip: null, email: { subject: "Je homepage", body: "Hoi,\n\nIk zag dat je homepage traag laadt — op mobiel.\n\nGroet,\nSanne" } },
  { title: "Bellen", kind: "call", day: 3, why: "Kort nabellen.", tip: "Vraag wie de website doet.", email: { subject: "x", body: "niet nodig" } },
  { title: "Rare stap", kind: "fax", day: 1, why: "x", tip: null, email: null },
  { title: "Voorstel", kind: "proposal", day: 14, why: "Na het gesprek.", tip: null, email: null },
], "2026-12-14");
ok(steps[0].title === "Eerste mail over de laadtijd." && !steps[0].draftBody.includes("—"), "no exclamation marks or long dashes");
ok(steps[1].draftBody === null && steps[1].note.includes("Vraag wie"), "only e-mail steps keep an e-mail; tip goes in the note");
ok(steps[2].kind === "other" && steps[2].dueOn >= steps[1].dueOn, "unknown kinds become Overig; dates never go backwards");
ok(steps.every((s) => ![0, 6].includes(new Date(s.dueOn + "T12:00:00Z").getUTCDay())), "no steps in the weekend");
ok(warnings.length === 0, "a normal plan has no warnings");
ok(T.planSteps([{ title: "x", kind: "email", day: 0, why: "", email: { subject: "s", body: "Hoi [naam]," } }], "2026-12-14").warnings.length === 2, "warns about a placeholder and a short plan");
const w = T.checkPlanEmails([{ title: "Mail", kind: "email", dueOn: "2026-12-14", note: "", draftSubject: "Snel", draftBody: "Hoi, je site laadt in 9,4 seconden. Wij garanderen meer omzet. Kijk op voorbeeld.nl. Mag ik u bellen?" }],
  "Laadtijd op mobiel: 6,1 s. Website: zaak.nl", "je");
ok(w.some((x) => x.includes("9,4")) && w.some((x) => x.includes("voorbeeld.nl")) && w.some((x) => x.includes("meer omzet")) && w.some((x) => x.includes("met u")), "e-mail checks: numbers, websites, claims, je/u");

process.exit(fails ? 1 : 0);
