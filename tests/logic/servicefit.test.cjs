// Leads follow the agency's services: a video agency gets video and social signals, not page speed.
const S = require("../.build/lib/scoring/score.js");
const D = require("../.build/lib/scoring/dictionaries.js");
const P = require("../.build/lib/signals/parse.js");
const F = require("../.build/lib/outreach/facts.js");
const M = require("../.build/lib/signals/detectors/media.js");
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log(c ? "PASS" : "FAIL", m); };

ok(D.readServices(["Bedrijfsfilms", "Animatie", "Dronebeelden"]).join() === "video", "film, animation and drone work count as video");
ok(!D.readServices(["Videoproductie"]).includes("content"), "video is no longer counted as copywriting");

// ---- Reading video and social media on a homepage ----
const base = new URL("https://www.bakkerij.nl/");
const m1 = P.readMedia(`<a href="https://www.instagram.com/bakkerij/">IG</a><a href="https://facebook.com/sharer/sharer.php?u=x">deel</a><a href="https://www.facebook.com/">fb</a>`, base);
ok(m1.socials.join() === "Instagram" && m1.videoEmbeds === 0 && m1.videoChannels.length === 0, "an own Instagram counts; share buttons and bare network links do not");
const m2 = P.readMedia(`<iframe src="https://www.youtube-nocookie.com/embed/abc"></iframe><a href="https://www.tiktok.com/@bakkerij">tt</a>`, base);
ok(m2.videoEmbeds === 1 && m2.videoChannels.includes("TikTok") && m2.socials.includes("TikTok"), "an embedded YouTube player and a TikTok account are seen");

// ---- Detectors ----
const ctx = (media, images = 8) => ({ company: { id: "c", name: "B", website_domain: "bakkerij.nl" }, website: { domain: "bakkerij.nl", reachable: true, finalUrl: "https://bakkerij.nl/", checkedAt: "2026-12-12T00:00:00Z", home: { images, media } }, now: new Date() });
const v = M.noVideo.detect(ctx({ videoEmbeds: 0, videoChannels: [], socials: ["Instagram"] }));
ok(v.type === "video" && v.confidence === 0.7 && v.summary.includes("Geen video"), "no video on a picture-rich homepage: a Geen video signal");
ok(M.noVideo.detect(ctx({ videoEmbeds: 1, videoChannels: [], socials: [] })) === "none", "a homepage with video: no signal");
ok(M.noVideo.detect(ctx(undefined)) === "skip", "a check from before video was read: skipped, not guessed");
const so = M.socialGap.detect(ctx({ videoEmbeds: 0, videoChannels: [], socials: [] }));
ok(so.type === "social" && so.fingerprint === "no_socials", "no social links: a Social media signal");
ok(M.socialGap.detect(ctx({ videoEmbeds: 0, videoChannels: [], socials: ["Instagram", "LinkedIn"] })) === "none", "two social accounts: no signal");

// ---- Scoring ----
const agency = (services) => ({ website: "", services, target_audience: "", positioning: "", tone: "", default_formality: "je", ideal_clients: "", ideal_sectors: [], ideal_sizes: [], provinces: [], whole_country: true, analysis_id: null, onboarded_at: "x" });
const company = { id: "c", name: "Bakkerij", sectors: [], size_band: null, province: "Groningen", municipality: "Groningen", website_domain: "bakkerij.nl", do_not_contact: false, is_active: true };
const now = new Date("2026-12-12T00:00:00Z");
const sig = (type, summary) => ({ id: type, type, summary, confidence: 0.8, detected_at: now.toISOString(), last_seen_at: now.toISOString(), source_name: "Website", evidence_count: 2 });
const speedOnly = S.scoreLead({ agency: agency(["Videoproductie", "Animatie"]), company, signals: [sig("speed", "De homepage laadt traag"), sig("seo", "Geen omschrijving voor Google")], feedback: {}, now });
ok(speedOnly.excluded === "geen signaal dat past bij je diensten", "video agency: a company with only page speed and SEO is not a lead");
const withVideo = S.scoreLead({ agency: agency(["Videoproductie"]), company, signals: [sig("speed", "De homepage laadt traag"), sig("video", "Geen video op de homepage")], feedback: {}, now });
ok(!withVideo.excluded && withVideo.reason.startsWith("Geen video") && !withVideo.reason.includes("traag"), "video agency: the reason talks about video, not page speed");
const web = S.scoreLead({ agency: agency(["Webdesign"]), company, signals: [sig("speed", "De homepage laadt traag")], feedback: {}, now });
ok(!web.excluded && web.score > 0, "a web agency still gets page speed leads");
ok(S.scoreLead({ agency: agency(["Maatwerk software"]), company, signals: [sig("speed", "x")], feedback: {}, now }).excluded === "geen signaal dat past bij je diensten", "services Seinlo does not understand: website signals do not count");

// ---- Messages start with the fitting signal ----
const ds = (type, confidence, summary) => ({ id: type, type, summary, confidence, sourceName: "Website", sourceUrl: "https://bakkerij.nl/", detectedAt: now.toISOString(), lastSeenAt: now.toISOString(), resolvedAt: null, evidence: [] });
const facts = F.buildFacts({ company: { name: "Bakkerij", place: "Groningen", province: null, sectors: [], website: "bakkerij.nl" }, services: ["Videoproductie"],
  signals: [ds("speed", 0.95, "Traag"), ds("video", 0.6, "Geen video op de homepage")] });
ok(facts.find((f) => f.id === "S1").text.includes("Geen video") && !facts.some((f) => f.text.includes("Traag")), "video agency: the message facts lead with video and leave page speed out");

process.exit(fails ? 1 : 0);
