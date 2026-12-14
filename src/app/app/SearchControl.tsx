"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { DoneToast, Spinner } from "@/components/Feedback";
import { useRouter } from "next/navigation";
import { RotateCcw, Search } from "lucide-react";
import type { SearchState } from "@/lib/discovery/status";
import { resetSearchForTest, stopSearch, startSearch } from "./search-actions";

const day = (iso: string) =>
  new Intl.DateTimeFormat("nl-NL", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Amsterdam" }).format(new Date(iso));

// The weekly "Zoek nieuwe bedrijven" button with what happens next. While Seinlo searches, the page
// asks the server for news every few seconds and shows the companies as soon as they are there.
export function SearchControl({ state, perSearch }: { state: SearchState; perSearch: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [started, setStarted] = useState(false);
  const [focus, setFocus] = useState("");
  // Busy from the moment the button is pressed: on the live server the start can take as long as
  // the search itself, so the page does not wait for it before saying that Seinlo is searching.
  const busy = state.running || (started && !error);
  // When a search finishes while this page is open, say so clearly, with why it found fewer than asked.
  const seen = useRef(state.lastFound?.id ?? null);
  const seenProblem = useRef(state.lastProblem?.id ?? null);
  const [done, setDone] = useState<{ at: number; leads: number } | null>(null);
  useEffect(() => {
    const id = state.lastFound?.id ?? null;
    if (id && id !== seen.current) { setDone({ at: Date.now(), leads: state.lastFound?.leads ?? 0 }); setStarted(false); }
    seen.current = id;
    const pid = state.lastProblem?.id ?? null;
    if (pid && pid !== seenProblem.current) setStarted(false);
    seenProblem.current = pid;
  }, [state.lastFound, state.lastProblem]);
  const doneText = done ? (done.leads === 1 ? "Klaar: 1 nieuw bedrijf gevonden" : `Klaar: ${done.leads} nieuwe bedrijven gevonden`) : "";
  const fewer = done && state.lastFound && done.leads < perSearch ? fewerText(state.lastFound) : "";

  useEffect(() => {
    if (!state.running && !started) return;
    const t = setInterval(() => router.refresh(), 6000);
    return () => clearInterval(t);
  }, [state.running, started, router]);
  // Safety net: stop asking after 20 minutes, whatever happened.
  useEffect(() => {
    if (!started) return;
    const t = setTimeout(() => setStarted(false), 20 * 60_000);
    return () => clearTimeout(t);
  }, [started]);

  const search = () => {
    setError("");
    setDone(null);
    setStarted(true);
    start(async () => {
      const res = await startSearch(focus);
      if (!res.ok) { setStarted(false); setError(res.message ?? "Het zoeken kon niet starten."); return; }
      router.refresh();
    });
  };

  const stop = () => {
    start(async () => {
      const res = await stopSearch();
      if (!res.ok) { setError(res.message ?? "Stoppen lukte niet."); return; }
      setStarted(false);
      router.refresh();
    });
  };

  const reset = () => {
    setError("");
    start(async () => {
      const res = await resetSearchForTest();
      if (!res.ok) { setError(res.message ?? "Vrijgeven lukte niet."); return; }
      router.refresh();
    });
  };

  if (busy) {
    return (
      <div className="sn-stack sn-stack--s">
        <p className="sn-today__search-note sn-busy" role="status">
          <Spinner />
          <span>Seinlo zoekt nu naar bedrijven die bij je passen en controleert ze op hun eigen website. Dat duurt meestal drie tot tien minuten; je mag deze pagina sluiten.</span>
        </p>
        <div>
          <button type="button" className="sn-btn sn-btn--secondary sn-btn--small" onClick={stop} disabled={pending}>
            {pending ? <><Spinner />Bezig met stoppen</> : "Stop zoeken"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="sn-today__search-action">
      <DoneToast stamp={done?.at ?? null} text={doneText} />
      {done && <p className="sn-notice sn-notice--ok" role="status">{doneText}. Je ziet ze bij Nieuwe leads en op de pagina Leads.{fewer && <> {fewer}</>}</p>}
      {state.lastProblem && (
        <p className="sn-notice sn-notice--error" role="status">
          {state.lastProblem.status === "empty"
            ? "Je laatste zoekronde vond geen bedrijven die door de controle kwamen. Die telt niet als je zoekronde van deze week, dus je kunt het opnieuw proberen."
            : state.lastProblem.message ?? "Je laatste zoekronde lukte niet. Die telt niet als je zoekronde van deze week, dus je kunt het opnieuw proberen."}
        </p>
      )}
      {error && <p className="sn-notice sn-notice--error" role="alert">{error}</p>}
      {state.nextAt ? (
        <p className="sn-today__search-note">Je volgende zoekronde kan vanaf {day(state.nextAt)}.</p>
      ) : state.triesLeft === 0 ? (
        <p className="sn-today__search-note">Je hebt deze week drie keer gezocht zonder resultaat. Kijk of je profiel klopt; volgende week kun je weer zoeken.</p>
      ) : (
        <>
          <div className="sn-field sn-today__search-focus">
            <label className="sn-field__label" htmlFor="search-focus">Waar zoek je deze week naar? (mag leeg)</label>
            <input id="search-focus" className="sn-input" maxLength={200} value={focus} onChange={(e) => setFocus(e.target.value)}
              placeholder="Bijvoorbeeld: restaurants in Groningen met een trage website" aria-describedby="search-focus-hint" />
            <p id="search-focus-hint" className="sn-field__hint">Leeg laten? Dan zoekt Seinlo op je bureauprofiel.</p>
          </div>
          <button type="button" className="sn-btn sn-btn--primary" onClick={search} disabled={pending}>
            {!pending && <Search strokeWidth={2} aria-hidden="true" />}
            {pending ? <><Spinner />Bezig met starten</> : `Zoek tot ${perSearch} nieuwe bedrijven`}
          </button>
          <p className="sn-today__search-note">Eén keer per week. Seinlo zoekt bedrijven die bij je diensten passen en controleert elk bedrijf op zijn eigen website: een echt adres en geen eenmanszaak. Vindt het er minder die echt passen, dan zie je er minder, nooit willekeurige bedrijven.</p>
        </>
      )}
      {(state.nextAt || state.triesLeft === 0) && state.tester && (
        <>
          <button type="button" className="sn-btn sn-btn--secondary" onClick={reset} disabled={pending}>
            <RotateCcw strokeWidth={2} aria-hidden="true" />
            {pending ? "Bezig met vrijgeven" : "Zoekronde opnieuw vrijgeven"}
          </button>
          <p className="sn-today__search-note">Alleen zichtbaar voor testaccounts. Je leads blijven staan.</p>
        </>
      )}
    </div>
  );
}

// Why a search found fewer companies than asked, from what the check turned down.
const REJECT_TEXT: Record<string, string> = {
  "geen adres op de website": "geen adres op de site",
  "adres niet gevonden bij PDOK": "een adres dat niet bestaat",
  "buiten het werkgebied": "buiten je werkgebied",
  "lijkt een eenmanszaak": "een eenmanszaak",
  "wil geen acquisitie": "geen acquisitie gewenst",
  "website niet bereikbaar": "website niet bereikbaar",
  "website vraagt geen bots": "website weert automatische bezoekers",
};
function fewerText(found: NonNullable<SearchState["lastFound"]>) {
  const top = Object.entries(found.rejected).filter(([k]) => REJECT_TEXT[k]).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([k, n]) => `${REJECT_TEXT[k]} (${n})`);
  const base = "Seinlo neemt alleen bedrijven op die door de controle komen";
  return top.length ? `${base}; van de ${found.checked} bekeken bedrijven vielen er af om: ${top.join(", ")}.` : `${base}, en er kwamen er deze keer niet meer door.`;
}
