// Prices with btw, paid periods, billing details and who may use Seinlo after the trial.
const B = require("../.build/lib/billing.js");
const AC = require("../.build/lib/access.js");
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log(c ? "PASS" : "FAIL", m); };

const f = B.priceFor("freelancer", "month", 0.21);
ok(f.exclCents === 2900 && f.vatCents === 609 && f.totalCents === 3509, "Freelancer per month: € 29 plus 21% btw is € 35,09");
const s = B.priceFor("start", "month", 0.21);
ok(s.totalCents === 847, "Start (no longer on sale, kept for old accounts) per month: € 8,47 with btw");
ok(B.priceFor("agency", "year").exclCents === 79000, "Bureau per year: € 790 without btw");
ok(B.mollieAmount(847).value === "8.47" && B.mollieAmount(2900).value === "29.00", "amounts go to Mollie with two decimals");
const split = B.splitTotal(2904, 0.21);
ok(split.exclCents === 2400 && split.vatCents === 504, "a charged amount splits back into price and btw");
const kor = B.priceFor("start", "month", 0);
ok(kor.totalCents === 700 && kor.vatCents === 0, "with the KOR (no btw): Start costs € 7,00");
ok(B.splitTotal(700, 0).vatCents === 0, "with the KOR a charged amount has no btw part");

const d = (s) => new Date(s + "T10:00:00Z");
ok(B.ymd(B.addInterval(d("2027-01-31"), "month")) === "2027-02-28", "a month after 31 January is 28 February");
ok(B.ymd(B.addInterval(d("2026-12-13"), "month")) === "2027-01-13", "a month after 13 December is 13 January");
ok(B.ymd(B.addInterval(d("2028-02-29"), "year")) === "2029-02-28", "a year after 29 February is 28 February");
const now = d("2026-12-13");
ok(B.ymd(B.nextPaidUntil(null, "month", now)) === "2027-01-13", "first payment: paid until a month from today");
ok(B.ymd(B.nextPaidUntil("2026-12-20T10:00:00Z", "month", now)) === "2027-01-20", "days already paid for are not lost");
ok(B.ymd(B.nextPaidUntil("2026-11-01T10:00:00Z", "month", now)) === "2027-01-13", "an old end date counts from today");

const good = B.cleanBilling({ name: "Kovestudio", address: "Hoofdstraat 1", postcode: "9711ab", city: "Groningen", vat: "nl 123456789 b01" });
ok(good.ok && good.value.postcode === "9711AB" && good.value.vat === "NL123456789B01", "billing details are tidied");
ok(!B.cleanBilling({ name: "X", address: "", postcode: "9711AB", city: "Groningen" }).ok, "an address is required for the invoice");
ok(!B.cleanBilling({ name: "X", address: "A 1", postcode: "12345", city: "G" }).ok, "a postcode must be Dutch");
ok(!B.cleanBilling({ name: "X", address: "A 1", postcode: "9711 AB", city: "G", vat: "123" }).ok, "a wrong btw number is refused");
ok(B.cleanBilling({ name: "X", address: "A 1", postcode: "9711 AB", city: "G", vat: "" }).ok, "a btw number is optional");

const t = Date.parse("2026-12-13T10:00:00Z");
ok(AC.accessFor({ plan: "trial", trial_ends_at: "2026-12-20T00:00:00Z" }, t).active, "during the trial everything works");
ok(!AC.accessFor({ plan: "trial", trial_ends_at: "2026-12-12T00:00:00Z" }, t).active, "after the trial the paid parts stop");
ok(AC.accessFor({ plan: "trial", trial_ends_at: "2026-12-01T00:00:00Z", is_tester: true }, t).active, "test accounts always work");
ok(AC.accessFor({ plan: "freelancer", trial_ends_at: "2026-11-01T00:00:00Z", paid_until: "2026-12-11T10:00:00Z" }, t).active, "a few days of grace while a direct debit is on its way");
ok(!AC.accessFor({ plan: "freelancer", trial_ends_at: "2026-11-01T00:00:00Z", paid_until: "2026-12-05T10:00:00Z" }, t).active, "unpaid after the grace days: the paid parts stop");
ok(AC.accessFor({ plan: "agency", trial_ends_at: "2026-11-01T00:00:00Z", paid_until: null }, t).active, "a plan set by hand keeps working");

process.exit(fails ? 1 : 0);
