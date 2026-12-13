// Seinlo's own company details: shown on invoices, the legal pages and in the footer. These are not secret.
export const COMPANY = {
  brand: "Seinlo",
  legalName: "Scents Of Groningen", // the name in the KVK register; Seinlo is a trade name of it
  kvk: "42069726",
  vat: "NL255118302B01", // btw-identificatienummer
  address: "Grote Beerstraat 206E14",
  postcode: "9742 SJ",
  city: "Groningen",
  email: "venessaindo@gmail.com",
  website: "seinlo.com",
};

// The company uses the kleineondernemersregeling (KOR): no btw is charged. If turnover goes above
// € 20.000 a year, the KOR stops: set KOR to false and 21% btw is added to every price again.
export const KOR = true;
export const VAT_RATE = KOR ? 0 : 0.21;

// With the KOR the prices page and the subscription page say there is no btw (test report 13 December 2026), and the invoice says why.
// Without the KOR: the short text after a price, and the sentence that explains it.
export const PRICE_NOTE = KOR ? "" : "zonder btw";
export const VAT_SENTENCE = KOR ? "Je betaalt geen btw: Seinlo valt onder de kleineondernemersregeling (KOR)." : "De prijzen zijn zonder btw; bij het betalen komt er 21% btw bij.";

export const filled = (v: string) => v.trim() || "nog invullen";
