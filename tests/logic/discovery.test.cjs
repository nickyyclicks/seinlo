// "Zoek nieuwe bedrijven" (Phase 11): reading a company's own website and deciding whether it may
// become a lead. No internet: the pages and the PDOK answers are fixtures.
const { readCompany, findAddresses, pickCompanyPages, cleanCompanyName } = require("../.build/lib/discovery/read-company.js");
const { ownPlaceOnly } = require("../.build/lib/scoring/score.js");
const { checkCompany } = require("../.build/lib/discovery/check.js");
const { findAddress } = require("../.build/lib/data/pdok.js");
const { findKvk } = require("../.build/lib/signals/parse.js");
const { ownPage, searchBrief, parseCandidates } = require("../.build/lib/discovery/search-brief.js");
const { scoreLead } = require("../.build/lib/scoring/score.js");
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log(c ? "PASS" : "FAIL", m); };

// ---------- A real-looking company website ----------
const home = `<html lang="nl"><head><title>Bakkerij Jansen | Ambachtelijk brood in Groningen</title>
<meta name="description" content="Brood en banket, elke dag vers.">
<meta property="og:site_name" content="Bakkerij Jansen">
<script src="https://www.googletagmanager.com/gtm.js?id=GTM-ABC123"></script>
<link rel="stylesheet" href="/wp-content/themes/x/style.css"></head><body>
<h1>Vers brood van de bakker</h1>
<h2>Brood</h2><h2>Taarten op bestelling</h2><h2>Volg ons</h2>
<p>Wij zijn een familiebedrijf met een team van twaalf bakkers.</p>
<a href="/contact">Contact</a> <a href="/over-ons">Over ons</a> <a href="/werken-bij">Werken bij</a> <a href="/algemene-voorwaarden">Voorwaarden</a>
<a href="https://www.instagram.com/bakkerijjansen">Instagram</a> <a href="https://www.facebook.com/sharer/sharer.php?u=x">Deel</a>
<a href="https://www.linkedin.com/company/bakkerij-jansen/">LinkedIn</a> <a href="tel:0501234567">Bel ons</a>
<footer><p>© 2026 Bakkerij Jansen B.V.</p><p>KvK 12345678</p><p>Openingstijden: ma - vr 8:00 tot 18:00</p></footer>
</body></html>`;
const contact = `<html><body><h1>Contact</h1><p>Bezoekadres</p><p>Brugstraat 19</p><p>9712 AB Groningen</p>
<form><input name="naam"><input name="email"><textarea name="bericht"></textarea></form><a href="mailto:info@jansen.nl">Mail</a></body></html>`;
const pages = [{ url: "https://jansen.nl/", html: home }, { url: "https://jansen.nl/contact", html: contact }];
const reading = readCompany(pages, "Jansen");

ok(reading.kvk && reading.kvk.number === "12345678" && reading.kvk.url === "https://jansen.nl/", "KVK number from the footer, with the page it is on");
ok(reading.addresses.length === 1 && reading.addresses[0].street === "Brugstraat" && reading.addresses[0].house_number === "19" && reading.addresses[0].postcode === "9712AB" && reading.addresses[0].city === "Groningen",
  "address over two lines, without the label: " + JSON.stringify(reading.addresses));
ok(reading.legalForm && reading.legalForm.form === "B.V.", "company form from the copyright line");
ok(reading.name === "Bakkerij Jansen", "name from og:site_name, not what the search said");
ok(!reading.oneMan && !reading.noAcquisition, "a team business that does not refuse sales approaches");
const p = reading.profile;
ok(p.socials.map((s) => s.network).join() === "Instagram,LinkedIn", "social media: company pages only, share links ignored");
ok(p.technologies.some((t) => t.name === "WordPress") && p.technologies.some((t) => t.name === "Google Tag Manager"), "technologies recognised from the page code");
ok(p.contact.form && p.contact.phone && p.contact.email && p.contact.contactPage === "https://jansen.nl/contact", "contact routes noted as present, without storing numbers or addresses");
ok(JSON.stringify(p).indexOf("0501234567") === -1 && JSON.stringify(p).indexOf("info@jansen.nl") === -1, "no phone number or e-mail address is kept");
ok(p.services.map((s) => s.name).join() === "Brood,Taarten op bestelling", "services from headings, without 'Volg ons'");
ok(p.careersPage === "https://jansen.nl/werken-bij" && !!p.openingHours, "careers page and opening hours noticed");
ok(p.sectors.includes("bakkerijen"), "sector from the company's own words");

// ---------- KVK numbers and addresses in other forms ----------
ok(findKvk("KVK-nummer: 1234 5678") === "12345678" && findKvk("Kamer van Koophandel nr. 87654321") === "87654321" && findKvk("kvk 123456789") === null, "KVK number formats; nine digits is not a KVK number");
ok(findAddresses("Hoofdweg 12a, 9401 AA Assen", "u")[0].house_number === "12a", "house number with a letter");
ok(findAddresses("Postbus 123, 9700 AA Groningen", "u").length === 0, "a PO box is not an address");

// ---------- Which pages to read ----------
const picked = pickCompanyPages(home, "https://jansen.nl/", 9);
ok(picked[0] === "https://jansen.nl/contact" && picked.includes("https://jansen.nl/algemene-voorwaarden") && picked.length === 4, "contact first, then terms, about, careers: " + picked.join(" "));

// ---------- One-person businesses (lenient rule) and opt-outs ----------
const solo = readCompany([{ url: "https://piet.nl/", html: "<title>Piet Fotografie</title><p>Ik ben Piet, fotograaf. Ik help ondernemers. Ik werk in heel Drenthe. Ik maak portretten.</p><p>KvK 11112222</p><p>Markt 1, 9401 GS Assen</p>" }]);
ok(solo.oneMan && /één persoon/.test(solo.oneMan.reason), "written by one person without a team: skipped");
const zzp = readCompany([{ url: "https://x.nl/", html: "<p>© 2026 Klusbedrijf Bram, eenmanszaak</p><p>KvK 11113333</p>" }]);
ok(zzp.oneMan && zzp.legalForm && zzp.legalForm.form === "eenmanszaak", "says it is an eenmanszaak: skipped");
const bv = readCompany([{ url: "https://y.nl/", html: "<p>Ik help je graag. Ik ben bereikbaar. Ik werk snel. Ik maak het.</p><p>© Bureau Y B.V. KvK 11114444</p>" }]);
ok(!bv.oneMan, "first person, but a B.V.: not a one-person business");
const noAcq = readCompany([{ url: "https://z.nl/", html: "<p>Acquisitie naar aanleiding van deze website wordt niet op prijs gesteld.</p><p>KvK 11115555</p>" }]);
ok(!!noAcq.noAcquisition, "'acquisitie niet op prijs gesteld' is respected");

(async () => {
  // ---------- PDOK address check ----------
  const json = (body) => ({ ok: true, json: async () => body });
  const pdok = (docs) => async () => json({ response: { docs } });
  const real = { postcode: "9712AB", huisnummer: 19, straatnaam: "Brugstraat", woonplaatsnaam: "Groningen", gemeentenaam: "Groningen", provincienaam: "Groningen", centroide_ll: "POINT(6.56 53.21)" };
  const a = await findAddress("9712AB", "19", pdok([real]));
  ok(a && a.street === "Brugstraat" && a.province === "Groningen" && a.latitude === 53.21, "PDOK confirms postcode + house number and gives street and place");
  ok((await findAddress("9712AB", "20", pdok([real]))) === null, "a different house number in the answer is not accepted");
  ok((await findAddress("9712AB", "19", async () => { throw new Error("offline"); })) === null, "PDOK offline: no address, no crash");

  // ---------- The decision ----------
  const groningen = { provinces: ["Groningen"], wholeCountry: false };
  const pass = await checkCompany("jansen.nl", reading, groningen, async () => a);
  ok(pass.ok && pass.facts.identifiers.some((i) => i.kind === "kvk" && i.value === "12345678") && pass.facts.street === "Brugstraat" && pass.facts.province === "Groningen" && pass.facts.legal_form === "B.V.",
    "passes: KVK number, real address in the area, company form");
  ok(pass.ok && pass.evidence.kvkUrl === "https://jansen.nl/" && pass.evidence.addressUrl === "https://jansen.nl/contact", "the pages behind each fact are kept");
  const out = await checkCompany("jansen.nl", reading, { provinces: ["Limburg"], wholeCountry: false }, async () => a);
  ok(!out.ok && out.reason === "buiten het werkgebied", "address outside the agency's provinces: skipped");
  ok((await checkCompany("jansen.nl", reading, { provinces: [], wholeCountry: true }, async () => a)).ok, "whole country: any province");
  const unknown = await checkCompany("jansen.nl", reading, groningen, async () => null);
  ok(!unknown.ok && unknown.reason === "adres niet gevonden bij PDOK", "address PDOK does not know: skipped");
  // Since 13 December 2026 a KVK number is no longer required: a real address that PDOK knows is enough.
  const noKvk = readCompany([{ url: "https://q.nl/", html: "<p>Wij zijn een team.</p><p>Markt 1, 9401 GS Assen</p>" }], "Bakkerij Q");
  const nk = await checkCompany("q.nl", noKvk, groningen, async () => a);
  ok(nk.ok && !nk.facts.identifiers.some((i) => i.kind === "kvk") && nk.evidence.kvkUrl === null, "no KVK number on the site: accepted on the PDOK address, without a KVK identifier");
  ok((await checkCompany("piet.nl", solo, { provinces: ["Drenthe"], wholeCountry: false }, async () => a)).reason === "lijkt een eenmanszaak", "one-person business: skipped before PDOK");
  ok((await checkCompany("z.nl", noAcq, groningen, async () => a)).reason === "wil geen acquisitie", "no sales approaches wanted: skipped");
  // ---------- Test report 13 December 2026 ----------
  ok(cleanCompanyName("Alle rechten voorbehouden Moos B.V.") === "Moos B.V.", "name: 'Alle rechten voorbehouden' removed");
  ok(cleanCompanyName("© 2026 Moos B.V. All rights reserved") === "Moos B.V.", "name: copyright line removed");
  ok(cleanCompanyName("De website van Pietersen Trading!") === "Pietersen Trading", "name: 'De website van' and '!' removed");
  ok(cleanCompanyName("Interesse? Vraag vrijblijvend een offerte aan bij ons team") === null, "name: a sentence is not a name");
  ok(findKvk("Ingeschreven bij de Kamer van Koophandel onder nummer 12345678.") === "12345678", "KVK: 'Kamer van Koophandel onder nummer'");
  ok(findKvk("KvK-nr.: 1234 5678") === "12345678", "KVK: 'KvK-nr.' with a space in the number");
  ok(ownPlaceOnly("Bouwbedrijf met lange ervaring in Tilburg dat planning kan digitaliseren.", ["Amsterdam", "Amsterdam"]) === "Bouwbedrijf met lange ervaring dat planning kan digitaliseren.", "need: another town is dropped");
  ok(ownPlaceOnly("Bakkerij in Haren met een nieuwe winkel.", ["Haren", "Groningen"]) === "Bakkerij in Haren met een nieuwe winkel.", "need: the company's own town stays");
  // ---------- Wider search with match types, 13 December 2026 ----------
  ok(ownPage("https://www.bakker.nl/over-ons", "bakker.nl") === "https://www.bakker.nl/over-ons", "evidence: a page on the company's own site is kept");
  ok(ownPage("shop.bakker.nl/x", "bakker.nl") === "https://shop.bakker.nl/x", "evidence: a subdomain of the own site is kept");
  ok(ownPage("https://www.kvk.nl/bakker", "bakker.nl") === null, "evidence: a page on another site is dropped");
  ok(ownPage("https://evilbakker.nl/", "bakker.nl") === null, "evidence: a look-alike domain is dropped");
  ok(ownPage("javascript:alert(1)", "bakker.nl") === null, "evidence: no script links");
  const stekz = { website: "stekz.com", services: ["Maatwerk software", "Automatisering", "AI agents", "Koppelingen"], target_audience: "Mkb", positioning: "", tone: "", default_formality: "je",
    ideal_clients: "", problems_solved: "Veel handwerk en losse systemen", ideal_sectors: ["Productie", "Logistiek"], sectors_only: false, buyer_types: ["Productiebedrijven"], ideal_sizes: ["mkb"],
    provinces: ["Noord-Brabant"], whole_country: false, analysis_id: null, onboarded_at: null, signal_fit: null };
  const brief = searchBrief(stekz, "Stekz", 10, ["oud.nl"], null);
  ok(brief.includes("Veel handwerk en losse systemen") && brief.includes("nee (aangrenzende sectoren mogen ook)") && brief.includes("oud.nl") && !brief.includes("<wens>"), "brief: problems, open sectors and known sites included; no focus when none given");
  ok(searchBrief({ ...stekz, sectors_only: true }, "Stekz", 10, [], "groothandels").includes("ja (harde grens)") , "brief: 'only these sectors' becomes a hard limit");
  const base = { agency: { ...stekz, ideal_sizes: [] }, company: { id: "c", name: "X", sectors: [], size_band: null, province: "Noord-Brabant", city: "Breda", municipality: "Breda", do_not_contact: false, legal_form: null, is_active: true }, signals: [], feedback: {}, now: new Date() };
  const direct = scoreLead({ ...base, match: { buyerType: "Productiebedrijf", need: null, fitType: "direct" } });
  const explore = scoreLead({ ...base, match: { buyerType: "Verhuurbedrijf", need: null, fitType: "exploratory" } });
  ok(!direct.excluded && !explore.excluded && direct.score > explore.score, `score: a direct match counts more than an exploratory one (${direct.score} > ${explore.score})`);
  const loose = parseCandidates('Hier is de lijst:\n```json\n{"companies":[{"name":"A BV","website":"a.nl","fit_type":"Direct","match_score":"80"},{"name":"Geen site"},{"name":"B","url":"b.nl","fit_type":"verkennend"}]}\n```');
  ok(loose && loose.companies.length === 2 && loose.companies[0].fit_type === "direct" && loose.companies[0].match_score === 80 && loose.companies[1].website === "b.nl" && loose.companies[1].fit_type === "exploratory", "list: small slips are forgiven and one bad company does not drop the rest");
  ok(parseCandidates("geen json") === null, "list: no JSON gives nothing");
  process.exit(fails ? 1 : 0);
})();
