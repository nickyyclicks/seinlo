# Seinlo design system: rules for building the site and app

Read this file and look at every image in `screens/` before building or changing any UI. Use only what is defined here. Never invent new colours, fonts, radii or one-off styles. If a page needs a piece that doesn't exist, add it to `components.css` using tokens, then use it.

## The look in one line

Light, bright and friendly: white and near-white grounds, dark ink text, pastel shapes and buttons, two typefaces, rounded everything.

## Light mode only

The website and the app are **light mode only**. Do not build a dark mode, a theme switch or a `prefers-color-scheme: dark` style, and do not use `dark:` classes. `tokens.css` sets `color-scheme: light` so the browser also keeps form fields, scrollbars and buttons light, even when the user's phone or computer is set to dark mode. Add `<meta name="color-scheme" content="light">` to the root layout's head.

## Setup (Next.js App Router)

1. Fonts through `next/font/google`, exposed as CSS variables:
   ```ts
   import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
   const display = Bricolage_Grotesque({ subsets: ["latin"], weight: ["400","500","600"], variable: "--font-display" });
   const sans = Instrument_Sans({ subsets: ["latin"], weight: ["400","500","600"], variable: "--font-sans" });
   // <html lang="nl" className={`${display.variable} ${sans.variable}`}>
   ```
   Then remove the two `--font-*` lines from `tokens.css` (next/font sets them).
2. Copy `tokens.css` and `components.css` into `app/styles/` and import them at the top of `globals.css`, tokens first:
   ```css
   @import "./styles/tokens.css";
   @import "./styles/components.css";
   ```
3. Put `<body className="sn-root">` so every page gets the base font, colours and focus rings.
4. Icons: `lucide-react`, 2px stroke, 18–22px.
5. Copy `assets/logos/*.svg` and `assets/patterns/*.svg` to `public/brand/`.

## Colour rules

- Primary colours: `--signal` (pastel blue) and `--beacon` (pastel peach). Supporting: `--mint`, `--sun`, `--rose`, `--sky`.
- Text on any pastel is always `--ink`. Never white text on pastels.
- For coloured text use the `-ink` tokens (`--signal-ink`, `--beacon-ink`, `--mint-ink`, …). Never use a pastel itself as text.
- Grounds: `--paper` behind, `--surface` for cards, `--surface-raised` for floating things.
- Gradients only for the pulse header, the win counter and big brand moments. No purple anywhere.
- There is no dark mode. Every page uses the light colours, whatever the device setting.

## Type

- `--font-display` (Bricolage Grotesque) for headings, company names and big numbers. Headings are regular weight (500), never bold. Big numbers use 600.
- `--font-sans` (Instrument Sans) for everything else.
- Sentence case. No all-caps labels. No exclamation marks or emoji in the interface.

## Shape and space

- Radius: `--radius-s` inputs, `--radius-m` rows, `--radius-l` cards, `--radius-xl` sheets, `--radius-pill` buttons, chips, badges, avatars.
- Spacing only from `--space-1` (4px) to `--space-8` (96px).
- Cards lie flat. `--shadow-float` only on things that float (bottom bar, sheets, menus).
- Touch targets at least 44px.

## Signals have shapes

Every signal type has its own shape and pastel, always shown with a word:

| Signal | Badge class | Shape and colour |
| --- | --- | --- |
| Nieuw bedrijf | `sn-badge--new` | peach circle |
| Vacature | `sn-badge--job` | mint rounded square |
| Trage site | `sn-badge--speed` | sun quarter |
| Groei | `sn-badge--grow` | rose half-disc |
| Aanbesteding | `sn-badge--tender` | aqua half-disc |

## Components (`components.css`)

| Class | Use |
| --- | --- |
| `sn-btn` + `--primary` / `--beacon` / `--secondary` / `--ghost`, `--small`, `--block` | Buttons. One primary per screen. Beacon only for "send to prospect". |
| `sn-chips`, `sn-chip[aria-pressed]` | Filter chips |
| `sn-badge sn-badge--{type}` with `<span class="sn-badge__shape">` | Signal badges, at most two per lead |
| `sn-strength[data-level=1-3]` (+ `--hot`) with `sn-strength__dots` (3 × `<i>`) and `sn-strength__score` | Lead score: 80+ = 3, 65–79 = 2, below = 1. `--hot` only for the day's top lead |
| `sn-lead` (`__top`, `__name`, `__place`, `__why`, `__foot`) | The main lead card |
| `sn-list` > `sn-row` (`__main`, `__title`, `__sub`, `__chev`) | Lead lists and option lists |
| `sn-timeline` > `sn-timeline__item` (`--change`, `--now`) | A company's history |
| `sn-field`, `sn-field__label`, `sn-input`, `sn-field__hint`, `sn-field--error` | Form fields |
| `sn-seg` with `button[aria-pressed]` | Two or three way toggle (je/u, per maand/per jaar) |
| `sn-message` | A drafted message |
| `sn-avatar` (`--l`, `--brand`) | Initials |
| `sn-tabbar` > `sn-tab[aria-current]` | Phone bottom navigation |
| `sn-win` (`__amount`) | Win counter |
| `sn-empty` (`__art`, `__title`, `__text`) | Empty states: say what will happen and when, plus one action |
| `sn-section`, `sn-section__title` | Section heading row |
| `sn-sidenav` (`__logo`, `__item[aria-current]`, `__count`, `__foot`) | Desktop app navigation |
| `sn-topbar` (`__logo`, `__links`, `__actions`) | Website header |
| `sn-stats` > `sn-stat` (`__label`, `__value`, `__delta`) | Number tiles on the dashboard |
| `sn-board` > `sn-board__col` (`__head`, `__card`, `__name`, `__meta`) | Pipeline: Nieuw, Benaderd, Gesprek, Gewonnen |
| `sn-bars` (`__bar`, `__bar--now`, `__fill`, `__val`), `sn-bars__labels` | Simple bar chart from real data |
| `sn-dot` (`--beacon`, `--mint`, `--sun`, `--rose`, `--sky`) | Shape dot for legends and column heads |
| `sn-app`, `sn-main`, `sn-pagehead`, `sn-card` (`__head`, `__title`), `sn-trial` | App shell and cards |
| `sn-tabs` with `button[aria-selected]` | Tabs inside a page |
| `sn-search`, `sn-select`, `sn-toolbar` | Search and filter bar |
| `sn-iconbtn` | Round icon button (thumbs, copy, more) |
| `sn-task` (`__icon--mail/call/visit/meet/doc`, `__title`, `__meta`, `__when`), `sn-group` | Planning tasks |
| `sn-cal` (`__dow`, `__day`, `--today`, `--out`, `__dots`) | Month calendar |
| `sn-steps` with `li[data-state=done/now]` | Onboarding steps |
| `sn-subnav` | Settings menu inside Profiel |
| `sn-tag`, `sn-tag--add` | Removable tags in onboarding |
| `sn-kcol`, `sn-kcard` | Pipeline columns and cards |
| `sn-score-s` (with `sn-strength`) | Small score inside cards |
| `sn-kv` | Label and value list |
| `sn-chevron` | Arrow at the end of a row |
| Type: `sn-display-xl`, `sn-display-l`, `sn-heading`, `sn-title`, `sn-body`, `sn-body-s`, `sn-muted`, `sn-label` | Text styles |

## Logo

Final logo (`assets/logos/`): a light wordmark "seinl" (DM Sans Light, never bold) where the o is a pastel gradient signal light with a small orange notification dot.
- `seinlo-lockup.svg` on light backgrounds, `seinlo-lockup-white.svg` on dark.
- `seinlo-lockup-ink.svg` / `seinlo-lockup-white-mono.svg` where only one colour is allowed.
- `seinlo-mark.svg` (circle with dot) for favicon and small spaces, `seinlo-mark-ink.svg` in one colour.
- `seinlo-app-icon.svg` (white) and `seinlo-app-icon-ink.svg` (dark) for the app icon.
- Height in the app top bar: 28px. Smallest size: 20px. Do not change the colours, add effects or stretch it.
- Remove any older logo (the S made of two half-circles, the 2x2 shapes) from the code.

## Patterns

`assets/patterns/`: one pattern per screen at most, never behind running text. `hero-s` for the website hero, `onboarding` for the phone onboarding, `grid-paper` and `grid-blue` for banners and socials, `crowd` to explain how Seinlo works, `strip` as a border, `empty-waiting` for empty states.

## Reference screens (`screens/`)

These 24 images are the target design (version 4, list-first). Rebuild every page to match them. Older screens are gone; ignore any earlier layout.

Computer (1440 × 900): login, onboarding, betalen, vandaag, leads, lead, planning, audits, resultaten, profiel (instellingen), voorstel (what the prospect sees, may scroll).
Phone (390 × 844): the same 11 screens.
Website: `website-home.png` (computer) and `website-home-telefoon.png` (phone) for seinlo.com. Same top bar style, same pastel gradients, same copy as the live site. Prices (since 20 December 2026): Freelancer € 29 (meest gekozen) and Bureau € 79 per maand, jaarlijks 2 maanden gratis. Start (€ 7) is no longer on sale.

### App layout (computer)

- No side navigation. At the top is one bar: logo, a pill group with Vandaag, Leads, Planning, Audits, Resultaten (`sn-top`, `sn-top__nav`, `sn-top__pill[aria-current=page]` is ink with white text), then on the right the trial pill, search, notifications and the avatar (which opens Instellingen).
- Under the bar: a page head (`sn-head` with `sn-h1` and `sn-sub`, actions on the right), then the content in white boxes (`sn-bx`).
- Lists and tables come first (`sn-tbl`). Each lead row: tile with the signal shape, company name and domain, signal pill, the reason, match dots, status pill, save button.
- Pastel gradient cards (`sn-kpi` with `g-blue`, `g-peach`, `g-rose`, `g-mint`, `g-sun`) are only for the row of key numbers at the top of a page. `g-mix` is for one hero area per screen (login panel, "Waarom nu" on a lead, the proposal header).
- App pages on a computer fit on one screen without scrolling. Long lists get paging ("Toont 1 tot 9 van 15"). Only the proposal page scrolls.
- Never use the old "pulse" block (blue bubble with a big number) or the old side navigation.

### Saving leads

- Every lead row and the lead page have a save button: `sn-save` with the bookmark icon. `aria-pressed="true"` makes it peach with a filled bookmark. On the lead page it is a button with the text "Bewaard".
- The Leads page has a tab "Bewaard" with the count. In the pipeline, "Bewaard" is the stage after "Nieuw".
- Selecting rows with the checkboxes shows "Bewaar selectie" at the bottom.

### Vandaag: one screen

- Greeting and date, buttons "Deze week" and "Alle leads" (goes to Leads).
- Four key-number cards: Nieuwe leads, Bewaard, Gesprekken gepland, Gewonnen deze maand.
- Left: table "Nieuwe leads voor jou" (6 rows, toggle Beste match / Nieuwste). Right: "Deze week" agenda list with time, action, lead and a status pill.

### Planning = pijplijn + agenda (one page)

The old Pijplijn and Planning pages are merged into one page called Planning.
- Top: the pipeline as one row of coloured bars per stage with counts (Nieuw, Bewaard, Benaderd, Gesprek, Gewonnen) and the total open value.
- Below: a week calendar (`sn-wk`). Each row is a lead, grouped under its stage; each column is a day; today is light blue. Actions sit on their day as small coloured blocks (`sn-ev--mail`, `--call`, `--visit`, `--meet`, `--due`, `--done`).
- Toggle Week / Maand, arrows to move a week, button "Nieuwe actie". Drag a lead to another stage, or an action to another day.
- Phone: a week strip with dots for busy days, stage filter chips, then the actions of the chosen day as a list, and "Later deze week".

### Phone

- White floating bottom bar with five tabs: Vandaag, Leads, Planning, Audits, Meer (`sn-ph__tabs`). The active tab is a light blue pill with blue text. Never a black bar. Resultaten and Instellingen live under Meer.
- Lead, onboarding, betalen and voorstel replace the bottom bar with a fixed action bar (`sn-ph__bar`).
- Lists use `sn-plist` > `sn-li`.

### Classes for version 4

All version 4 classes are at the bottom of `components.css` (section "app layer v4"). Use those for the app; the older classes above stay for the website and shared pieces.

## Copy

The product speaks Dutch with informal *je* to the user. Short sentences, real numbers, buttons that say what happens ("Stuur de check", not "Verzenden").
