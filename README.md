# Seinlo

Seinlo tells Dutch marketing agencies and freelancers which local companies need marketing help right now, explains why, and helps them start the conversation.

- **App:** Next.js (App Router), plain CSS with the Seinlo design system (`seinlo-design/`, `src/app/styles/`).
- **Database and login:** Supabase (EU region). Database changes live in `supabase/migrations/`.
- **Hosting:** Hostinger Web App (Node.js), deployed from this GitHub repo.

## Run it on your computer

1. Copy `.env.example` to `.env.local` and fill in the Supabase values.
2. `npm install`
3. `npm run dev` and open http://localhost:3000

## Set up Supabase (once)

1. Create a project at supabase.com. Choose region **Central EU (Frankfurt)**.
2. Open **SQL Editor**, paste the contents of every file in `supabase/migrations/` (oldest first) and click **Run**.
3. **Authentication → URL Configuration:** set *Site URL* to your live address (for example `https://seinlo.com`) and add `http://localhost:3000/**` and `https://YOUR-DOMAIN/**` under *Redirect URLs*.
4. **Authentication → Email Templates → Confirm signup:** change the link to
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`
5. **Project Settings → API:** copy the *Project URL* and the *anon public* key into `.env.local` (and into Hostinger, below).

## Deploy on Hostinger

1. hPanel → **Websites → Create site → Web App → GitHub**, pick this repository and the `main` branch.
2. Framework: **Next.js**. Build command `npm run build`, start command `npm start`, Node.js 22.
3. Add the environment variables from `.env.example` with your real values.
4. Deploy. Every push to `main` deploys again.

## Agency profile (Phase 2)

New agencies land on `/app/welkom`. Seinlo reads their homepage and up to four pages about services, approach and contact (`src/lib/web/read-site.ts`, which refuses internal addresses), and Claude proposes services, audience, positioning, tone of voice, region and an ideal customer (`src/lib/ai/analyse-agency.ts`). Every finding comes with a literal quote; the server checks each quote against the page text and marks anything it cannot find. The agency reviews and edits everything before it is saved in `agency_profiles`. Each analysis, with the pages it used, is kept in `agency_analyses` (at most 10 per agency per day).

Later phases read the profile with `profileFromRow`, `searchProvinces` and `profileForPrompt` in `src/lib/agency-profile.ts`.

Needs `ANTHROPIC_API_KEY` (server only). Without it the analysis is switched off and agencies fill in the profile themselves.

## Company data and the weekly search (Phase 3, rebuilt in Phase 10 and 11)

Seinlo uses neither the KVK API nor OpenStreetMap. On the Vandaag page an agency presses **Zoek nieuwe bedrijven**, once a week. Claude Haiku 5.5 searches the web for companies that fit the agency; Seinlo then reads each company's own website and keeps only companies that show a KVK number and a real Dutch address (checked at PDOK), that are not clearly a one-person business and that do not refuse sales approaches. The best ones with a current signal become leads: 5 per search for Start, 10 for Freelancer, 15 for Bureau. People can add a focus in their own words for one search ("restaurants in Groningen met een trage website"); it is passed to the search as a description, never as instructions. Every fact records its source. Full description: [docs/data-architecture.md](docs/data-architecture.md).

- `src/lib/ai/find-companies.ts`: the web search. `src/lib/discovery/`: reading a website, the checks, the whole search and its status.
- `src/lib/data/facts.ts`: the shared company facts and their validation. `pdok.ts`: the address check.
- Company page: **Controleer website opnieuw** reads the website again (once a week per company). Nothing runs in the background.

In the database: `companies` (Seinlo's own id; sectors, size band, location, do-not-contact mark, per-field sources), `company_identifiers` (website domain, the KVK number the company shows on its own site, LEI), `company_snapshots` (raw records and the website profile, kept only when they changed), `company_field_changes`, `company_duplicate_candidates`, `data_sources`, `discovery_runs` (every search with its result), `discovery_skipped_domains` (websites that failed a check, left out for 90 days).

Needs `ANTHROPIC_API_KEY`. A search costs a few cents (one Claude Haiku conversation with at most 8 web searches).

## Signals (Phase 4)

A signal is one finding about one company, always with: the company, type, detection date, evidence (each item with a code, a label and often a link), source name and source URL, a confidence from 0 to 1, and metadata. Code in `src/lib/signals/`.

- `inspect.ts`: reads a company website politely: robots.txt first (if the site asks bots not to read it, Seinlo stops), then the homepage, the http-to-https redirect, the sitemap and the careers page. At most about 6 requests per company. Optional Google PageSpeed score with `PAGESPEED_API_KEY` (without a key Google's shared quota is usually used up).
- `detectors/`: one file per signal. Adding a signal = one new file plus one line in `registry.ts`.
  - `website-health` (badge Websiteprobleem): unreachable, broken certificate, no https, not mobile friendly, slow, very heavy page, outdated copyright year.
  - `seo-basics` (badge Vindbaarheid): hidden from Google, no title, no description, no main heading, plus minor items (sitemap, language, structured data, image descriptions).
  - `marketing-vacancy` (badge Vacature): marketing roles on the company's own careers page. Job boards have no allowed open API, so they are not used.
  - `growth` (badge Groei): a bigger size band or a move in the company history (from any source, each change names its source), a new location page on the website, growth phrases, several open jobs.
- `engine.ts`: checks the companies it is given (or those not checked in the last 7 days), keeps a website snapshot only when it changed, runs the detectors and stores results through `record_signal` / `close_signals`. The same finding seen again only refreshes `last_seen_at`; a changed finding replaces the old one, which stays as history; a problem that is gone is closed.

Run by hand: `POST /api/jobs/signals` with `{"max": 25}` and `Authorization: Bearer <CRON_SECRET>`. Normally signals are found during a search or with "Controleer website opnieuw".

## Lead scoring (Phase 5)

Every score is calculated by fixed rules, not by AI, so the same facts always give the same score and every point has a written reason (`src/lib/scoring/score.ts`, method `v1`):

| Part | Max | How |
| --- | --- | --- |
| Signals | 50 | per signal: weight of the type × fit with the agency's services × confidence × freshness (halves after 30 days for vacancies and website problems, 45 for SEO, 90 for growth); combined so extra signals add less and less |
| Fit | 30 | sector 15 (agency sectors matched to Seinlo sector ids, `dictionaries.ts`), company size 10, location 5. Unknown sector or size counts as neutral, not as a mismatch |
| Evidence | 15 | number of signal types, independent sources and evidence items |
| Feedback | -5 to +5 | the agency's thumbs up/down on earlier leads with the same signal types |

Never a lead: inactive companies, companies marked "wil niet benaderd worden", companies outside the agency's provinces, the agency itself, companies without current signals. Every score (also excluded ones) is stored in `lead_scores` with its parts and explanation. After a search the best companies (with at least one open signal) become leads, up to 5, 10 or 15 per search. Thumbs up/down are stored in `lead_feedback` with the score they were given on.


## Leads and pipeline (Phase 6)

- **Vandaag** (`/app`): the companies from the latest weekly search and the **Zoek nieuwe bedrijven** button, each company linking to its company page.
- **Leads** (`/app/leads`): every lead the agency ever got, with search (company, place, reason; accents ignored), filters (status, signal, "Opgepakt door mij" for teams), sorting (score, newest, last updated, name) and 50 at a time. Filters live in the web address, so a filtered list can be bookmarked or shared with a colleague.
- **Company page** (`/app/leads/[id]`): why the company is interesting and how the score was built, current and earlier signals with links to every piece of evidence, the company timeline (signals found and gone, changed company facts with their source, every pipeline step and who did it), company details with the source under each fact, what the company's own website says about itself (services, social media, technologies), the **Controleer website opnieuw** button, a warning for companies that do not want to be contacted, and the pipeline card: status, who picks it up, deal value when won, notes, thumbs up/down.
- **Pijplijn** (`/app/pijplijn`): Nieuw, Benaderd, Gesprek, Gewonnen, Verloren. Each card has a menu to move it to another step (works with keyboard and touch).

Each agency only ever sees and changes its own leads; the same company can be a lead for two agencies, each with its own status. The database (`20261214000000_crm.sql`) records every status change, assignment and deal value in `lead_events` with who did it; users cannot write or edit that history. A lead can only be given to someone in the same agency. Code: `src/lib/leads.ts` (loading), `src/lib/leads-shared.ts` (filters, sorting, timeline), `src/app/app/leads/actions.ts` (saving).

## Outreach drafts (Phase 7)

On each company page, **Eerste contact** writes four things for that one lead: a short explanation of why the company is relevant now (for the user), a first message with subject line, a follow-up and a short call script. Each comes in a je version and a u version; the toggle switches instantly. Everything can be edited, saved and copied. Seinlo never sends anything and there is no bulk sending: people copy the text and send it themselves.

How it stays honest:
- Claude (`claude-opus-5-5`) only gets a numbered fact sheet built from the lead's open signals, their evidence and a few company facts: name, place, kind of business, website (`src/lib/outreach/facts.ts`), plus the sender's profile. It must cite the facts it used.
- The server checks every draft (`src/lib/outreach/check.ts`): unknown fact ids, numbers or websites not in the facts, sales clichés and promised results, exclamation marks, emoji, long dashes, placeholders like [naam], je and u mixed up, and length. If anything is flagged, Claude gets one more try with the problems listed; whatever is still flagged is shown above the draft. The facts used are listed under the draft with links.
- No drafts for companies marked "wil niet benaderd worden" (checked in the server action and again by the database), and none for leads without an open signal.

Writing style: **Profiel → Schrijfstijl** stores the default je or u, a few words about the tone, and optionally a message the user wrote themselves; Claude follows its sentence length and word choice but not its content. Limits: Start 10, Freelancer 50 drafts per month per agency, Bureau unlimited (a trial uses the chosen plan, at most Freelancer), and at most 25 per person per day. Database: `20261215000000_outreach.sql`. Code: `src/lib/outreach/`, `src/app/app/leads/[id]/Outreach.tsx` and `outreach-actions.ts`.

## Audits and proposals (Phase 8, rebuilt as proposals)

**Audits** in the app menu, or the **Audit en voorstel** card on a company page, now makes a proposal instead of a purely technical check: what Seinlo saw on the company's website, what it may mean for them, and what the agency can do with its own services (`src/lib/ai/proposal.ts`, Claude Opus; checked by `cleanProposal` in `src/lib/audit/proposal.ts`: only the agency's own services, no numbers that are not in the facts or pages). The Lighthouse measurement is added only for agencies whose services fit speed or SEO. Stored as `results.version = 2`; old checks (version 1) still open with the old report.

### The earlier website check

**Checks** in the app menu (`/app/websitechecks`), or the **Websitecheck** card on a company page, runs a real check of a prospect's homepage and gives a public link to a report in the agency's own logo and colour. Seinlo sends nothing; the user shares the link themselves.

What is measured (`src/lib/audit/`), with no AI involved:
- Google Lighthouse through PageSpeed Insights, once on a simulated phone and once on a computer (`run.ts`, `lighthouse.ts`): speed scores, loading times (LCP, FCP, TBT, CLS), page weight, image savings, tap targets, text size, contrast, link text, SEO score and the two screenshots.
- Seinlo's own reading of the homepage (the Phase 4 `inspectWebsite`, so robots.txt is respected): https and redirect, title, description, h1, noindex, alt texts, language, canonical, structured data, Open Graph, sitemap and server response time.
- `build.ts` turns this into checks with a status (good, could be better, needs attention, not measured) and up to three recommendations from fixed Dutch templates that quote the measured value and the threshold. Fewer than three are shown when the site has fewer problems. What could not be measured is marked as such, never guessed.

The public page is `/check/[token]` (a 64-character random code; not indexed by search engines; no referrer passed on). Branding comes from **Profiel → Huisstijl voor voorstellen**: logo (PNG, JPG or WebP up to 300 kB), colour, website, e-mail and phone. Light colours are kept out of text automatically so the page stays readable.

View tracking: each visit by a person counts once per half hour. Link previews and bots don't count, and nor do logged-in members of the agency (they see a note instead). No IP address is stored, only a one-way code. The list shows how often and when a check was last opened.

Limits: Start 5, Freelancer 20 checks per month per agency, Bureau unlimited (a trial uses the chosen plan, at most Freelancer), at most 30 per person per day. A check takes about 15 to 60 seconds. `PAGESPEED_API_KEY` is needed in practice. Database: `20261216000000_audits.sql`.

## Win intelligence (Phase 9)

**Resultaten** in the app menu (`/app/resultaten`) shows what an agency won with Seinlo leads and which leads tend to turn into work.

- Won and lost: set on a lead in the pipeline card. A lost lead can get a reason (no reply, no budget, chose another agency, not now, not a fit, other). A won lead gets its deal value, as before.
- Revenue: the deal values of won Seinlo leads, in total and for this year, with the average deal and the median days to a win. Won leads without an amount are mentioned separately so the total is never inflated.
- Feedback: thumbs up or down as before; a thumbs down can now carry a reason (wrong sector, too small, too big, too far, already has an agency, signal wrong).
- Own conversion: per signal, sector group, company size, Seinlo score band and website check (made, viewed or none). Counts always show; a percentage only from 10 decided leads in a group.
- Shared insights across agencies (`market_insights()` in the database): anonymous counts only, never company names, amounts, notes or agency names. A group is only returned with at least 5 agencies and 40 decided leads (or votes); these limits are fixed inside the database. Agencies can stop counting along at **Profiel → Anonieme marktinzichten** (on by default).
- No guessing: a group is only labelled "Duidelijk vaker" or "Duidelijk minder vaak" when its 95% range (Wilson interval) lies wholly above or below the average. Until there is enough data the page says so and shows nothing.

Storage: `lead_outcomes` is written by the database whenever a lead becomes won or lost, with the characteristics the lead had at that moment (signals, sector, size, province, score band, website check, message drafted, days to decision). Moving a lead back removes it. Agencies can only read their own rows. Database: `20261217000000_win_intelligence.sql`. Code: `src/lib/insights/stats.ts`, `src/app/app/resultaten/`.

## Tests

`npm test` runs every test: the pure code (scoring, signals, sources, outreach checks, insights) and the database rules, on an in-memory copy of the database with every migration applied. `npm test <part of a file name>` runs one file. The database tests use PGlite (a test-only package).

## Phases

| Phase | What | Status |
| --- | --- | --- |
| 1 | Foundation: website, accounts, agencies with data separation, app shell | Done |
| 2 | Onboarding: Claude reads the agency website, the agency checks and saves its profile | Done |
| 3 | Company data: central company database, deduplication, history | Done (rebuilt in Phase 10) |
| 4 | Signals engine: website health, SEO, vacancies on own website, growth | Done (tested on example and live sites) |
| 5 | Lead scoring, shortlist, feedback | Done (rules tested; database jobs not yet run against Supabase) |
| 6 | Leads list with search and filters, company pages with timeline, pipeline (CRM) | Done (tested with sample data; waits for real leads) |
| 6b | Free website check (Claude, no account), TenderNed, Dutch messages | |
| 7 | Personal outreach drafts: first message, follow-up, call script, je/u, writing style, fact checks | Done (tested with sample data and the real AI) |
| 8 | Branded website checks: real Lighthouse and homepage measurements, three recommendations, public link, view tracking | Done (tested on live sites; database rules tested locally) |
| 9 | Win intelligence: won/lost with reasons, revenue, feedback reasons, own conversion, anonymous shared insights with data thresholds | Done (rules and calculations tested; insights appear once real outcomes come in) |
| 10 | No KVK dependency: PDOK places, website facts, sources per fact, KVK data removed or replaced | Done |
| 11 | Weekly live search with Claude Haiku: companies proven by their own website (KVK number, PDOK-checked address, no one-person business), "Controleer website opnieuw", OpenStreetMap removed | Done (migration still to be run in Supabase; search not yet tried with the real API) |
| 13 | Launch basics: wachtwoord vergeten, trial lock, account verwijderen, privacy/voorwaarden/verwerkersovereenkomst, Mollie subscriptions with invoices | Done (Mollie still to be tried with a test key) |
| later | Morning email, hiring and growth signals | |

## Phase 12: plans, company profile, deal plans and Planning

**Plans** (`src/lib/plans.ts`, the only place for prices and limits): Start € 7 (1 user, 5 companies per search, 3 deal plans, 5 checks, 10 messages per month, 10 followed companies), Freelancer € 24 (1 user, 10, 20, 20, 50, 50) and Bureau € 64 (5 users, 15, unlimited, tenders, all of the Netherlands). `limitsFor(agency)` gives the limits; a trial uses the chosen plan, capped at Freelancer.

**Bedrijfsprofiel** on a lead page: Claude Haiku 5.5 summarises the pages of the company's own website that Seinlo already read: what they do, positioning, audience, market, brand voice, current marketing and the words they use. Every part names its page; a part that is not clear is left out (`src/lib/brief/shape.ts`). Made for new leads during the search, renewed with **Controleer opnieuw**, and with **Maak bedrijfsprofiel** for older leads (once a week). Stored per company in `company_briefs` (read by logged-in users, written only by the server). Code: `src/lib/ai/company-brief.ts`.

**Stappenplan** on a lead page: Claude Opus 5.5 suggests 5 to 8 steps from first contact to a signed deal (e-mail, bellen, LinkedIn by hand, afspraak, voorstel, langsgaan), with dates on workdays, tips and drafted e-mails, tailored to the signals, the company profile and the agency's services. The e-mails get the same checks as outreach (numbers and websites not in the facts, sales clichés, je and u). Every step can be changed, dated, ticked off, moved and deleted, and people add their own. A new plan replaces only the open suggested steps. Monthly number per plan: 3, 20 or unlimited (`deal_plans` rows count); at most 10 per person per day. Never for a company that does not want contact. Seinlo sends nothing. Code: `src/lib/tasks/`, `src/app/app/task-actions.ts`, `src/app/app/leads/[id]/DealPlan.tsx`.

**Planning** (`/app/planning`): the to-do list (Te laat, Vandaag, Deze week, Later, Zonder datum) and a month calendar, with plan steps and tasks people add themselves. Vandaag shows what is due today. Only inside Seinlo; no outside calendar is connected. On phones, Profiel moves to the top line so the bottom bar keeps six items.

Database: `20261220000000_plan_start.sql` (adds the Start plan; its own file because Postgres needs the new value committed first) and `20261220000100_deal_plans.sql` (plan limits, sign-up with Start, search focus, `company_briefs`, `deal_plans`, `tasks`). Run them in this order.

**Leads follow the agency's services.** Two more signals are read from a company's homepage: **Geen video** (no video and no YouTube, Vimeo or TikTok link) and **Social media** (fewer than two links to Instagram, Facebook, LinkedIn or TikTok). Video, film, animation, drone work and photography count as their own service ("video"). A company only becomes a lead when at least one of its signals fits the agency's services (`FIT` in `src/lib/scoring/score.ts`); page speed and SEO barely count for a video agency. The web search is told to think from the services, and first messages and deal plans lead with the signal that fits. Database: `20261220000200_media_signals.sql`. Code: `src/lib/signals/detectors/media.ts`.

**Leads by who buys the work.** The agency profile has "Soorten bedrijven die je diensten kopen" (`buyer_types`, suggested by the website analysis, e.g. trouwlocaties for a photographer) and a switch "Alleen bedrijven uit deze sectoren" (`sectors_only`). The web search looks for those kinds of businesses and says per company which kind it is and why it may need the agency; that alone makes a company a lead (`BuyerMatch` in `score.ts`), signals add to it. With `sectors_only`, companies from other recognised sectors are left out. Each new lead gets 2 or 3 suggested pain points (`src/lib/ai/pain-points.ts`, Claude Haiku, from the pages already read), shown as "Mogelijke pijnpunten" and given to first messages as suggestions (P facts) that must be phrased as a question. Database: `20261220000300_buyer_types.sql`.

**Only what the agency itself can solve.** Claude Haiku judges once per list of services which kinds of signal fit the agency (`src/lib/ai/signal-fit.ts`, stored as `agency_profiles.signal_fit`; judged again when the services change, and then all leads are scored again with `rescoreLeads`). Signals that do not fit are not scored, not shown on lead pages or lists, and never go into messages, deal plans or proposals (`src/lib/scoring/fit.ts`). Services Seinlo does not recognise and that have no AI judgement yet count as not fitting. Pain points name the agency service that solves them; others are dropped. Database: `20261220000400_signal_fit.sql`.

## Phase 13: launch basics

**Wachtwoord vergeten** (`/wachtwoord-vergeten`, `/nieuw-wachtwoord`): Supabase sends a reset link to `/auth/confirm?next=/nieuw-wachtwoord`. The answer is the same whether or not the address has an account.

**End of the trial** (`src/lib/access.ts`): after the trial, or 3 days after the paid period ends, the app shows "Je proefperiode is afgelopen" and the parts that cost money (search, messages, deal plans, audits, profiles) refuse. Abonnement and Profiel stay open; data stays. Test accounts always work. The middleware passes the page path to the layout in `x-seinlo-path`.

**Account verwijderen** (Profiel): the owner deletes the agency with everything and the team's logins, after stopping the Mollie subscription; a member deletes only their own login. Invoices stay 7 years without the link to the agency.

**Legal pages**: `/privacy`, `/voorwaarden`, `/verwerkersovereenkomst`, linked in the footer and at sign-up. Company details come from `src/lib/company.ts` (fill in before launch).

**Payments** (`/app/abonnement`): prices in `plans.ts` are without btw. The company uses the KOR, so no btw is added; setting `KOR = false` in `src/lib/company.ts` adds 21% again. The owner fills in billing details, pays the first period at Mollie (`sequenceType: first`), then a Mollie subscription charges every month or year. Mollie calls `/api/mollie/webhook`; the payment is always looked up at Mollie itself (`src/lib/billing-server/process.ts`) and handled once. Coming back from Mollie also checks the payment, so it works locally without a webhook. Each paid payment gets an invoice number (SEI-2026-0001) and a printable invoice. Changing plan changes the subscription amount from the next payment; cancelling keeps access until the paid period ends. Database: `20261220000600_billing.sql`.
