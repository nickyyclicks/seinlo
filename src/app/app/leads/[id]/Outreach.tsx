"use client";

import { useState, useTransition } from "react";
import { toast } from "@/components/Feedback";
import { Check, Copy, Mail, PenLine, RotateCcw, TriangleAlert } from "lucide-react";
import type { OutreachDraft, OutreachVersion } from "@/lib/outreach/store";
import { dayText } from "@/lib/leads-shared";
import { SignalPill } from "@/components/Pieces";
import type { SignalType } from "@/components/SignalBadge";
import { generateOutreach, saveOutreachVersion } from "./outreach-actions";

type Texts = Pick<OutreachVersion, "subject" | "body" | "followUp" | "callScript">;
const textsOf = (v: OutreachVersion | null): Texts => ({ subject: v?.subject ?? "", body: v?.body ?? "", followUp: v?.followUp ?? "", callScript: v?.callScript ?? "" });
const rowsFor = (t: string, min = 4) => Math.min(22, Math.max(min, t.split("\n").reduce((n, line) => n + Math.max(1, Math.ceil(line.length / 64)), 0) + 1));

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="sn-btn sn-btn--ghost sn-btn--small"
      disabled={!text.trim()}
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
    >
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      {copied ? "Gekopieerd" : "Kopieer"}
      <span className="sn-visually-hidden"> {label}</span>
    </button>
  );
}

// "Open in je mail": opens the user's own mail program with the subject and message filled in.
// Seinlo sends nothing itself; the user picks the address and presses send.
const mailtoLink = (subject: string, body: string) =>
  `mailto:?subject=${encodeURIComponent(subject.trim())}&body=${encodeURIComponent(body.trim().replace(/\r?\n/g, "\r\n"))}`;

function CopyMessageButton({ subject, body }: { subject: string; body: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="sn-btn sn-btn--secondary sn-btn--small"
      disabled={!body.trim()}
      onClick={async () => {
        await navigator.clipboard.writeText(subject.trim() ? `${subject.trim()}\n\n${body.trim()}` : body.trim());
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
    >
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      {copied ? "Gekopieerd" : "Kopieer bericht"}
    </button>
  );
}

export function Outreach({ leadId, initial, defaultFormality, blocked, basis = "signals", signals = [] }: {
  leadId: string;
  initial: OutreachDraft | null;
  defaultFormality: "je" | "u";
  blocked: "do_not_contact" | "no_signals" | null;
  basis?: "signals" | "website";
  // The lead's open signals, shown as tags under "Waarom dit bericht".
  signals?: SignalType[];
}) {
  const [draft, setDraft] = useState(initial);
  const [form, setForm] = useState<"je" | "u">(defaultFormality);
  const [texts, setTexts] = useState({ je: textsOf(initial?.je ?? null), u: textsOf(initial?.u ?? null) });
  const [saved, setSaved] = useState({ je: textsOf(initial?.je ?? null), u: textsOf(initial?.u ?? null) });
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  // Not a transition: that stays "busy" until the whole lead page has refreshed in the background,
  // long after the texts are back (test report 13 December 2026).
  const [writing, setWriting] = useState(false);
  const [saving, startSaving] = useTransition();

  const dirty = (f: "je" | "u") => JSON.stringify(texts[f]) !== JSON.stringify(saved[f]);
  const anyDirty = dirty("je") || dirty("u");
  const t = texts[form];
  const set = (key: keyof Texts) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setStatus(null);
    setTexts((prev) => ({ ...prev, [form]: { ...prev[form], [key]: e.target.value } }));
  };

  const write = () => {
    if (anyDirty && !window.confirm("Je aanpassingen zijn nog niet opgeslagen. Toch nieuwe berichten laten schrijven?")) return;
    setError(null);
    setStatus(null);
    setWriting(true);
    generateOutreach(leadId)
      .then((res) => {
        if (!res.ok) return setError(res.message);
        const fresh = { je: textsOf(res.draft.je), u: textsOf(res.draft.u) };
        setDraft(res.draft);
        setTexts(fresh);
        setSaved(fresh);
        setStatus("Je bericht is klaar. Lees het na en verstuur het vanuit je eigen mail.");
        toast("Je bericht is klaar.");
      })
      .catch(() => setError("Het schrijven lukte niet. Probeer het opnieuw."))
      .finally(() => setWriting(false));
  };

  const save = () => {
    setError(null);
    startSaving(async () => {
      for (const f of ["je", "u"] as const) {
        const id = draft?.[f]?.id;
        if (!id || !dirty(f)) continue;
        const res = await saveOutreachVersion(id, texts[f]);
        if (!res.ok) return setError(res.message);
        setSaved((prev) => ({ ...prev, [f]: texts[f] }));
      }
      setStatus("Je aanpassingen zijn opgeslagen.");
      toast("Je aanpassingen zijn opgeslagen.");
    });
  };

  if (blocked) {
    return (
      <section className="sn-stack sn-stack--s" aria-labelledby="h-outreach">
        <div className="sn-section"><h2 id="h-outreach" className="sn-section__title">Eerste contact</h2></div>
        <div className="sn-card">
          <p className="sn-body sn-muted">
            {blocked === "do_not_contact"
              ? "Voor dit bedrijf schrijft Seinlo geen berichten, omdat het heeft aangegeven niet benaderd te willen worden."
              : "Seinlo zag nog geen signaal en dit bedrijf heeft geen website om iets over te zeggen. Zodra er een signaal is, kan Seinlo hier een eerste bericht schrijven."}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="sn-stack sn-stack--s" aria-labelledby="h-outreach">
      <div className="sn-section"><h2 id="h-outreach" className="sn-section__title">Eerste contact</h2></div>

      {!draft ? (
        <div className="sn-card sn-stack sn-stack--s">
          <p className="sn-body">
            {basis === "signals" ? "Seinlo schrijft een eerste bericht, een opvolgbericht en een kort belscript, op basis van de signalen van dit bedrijf en in je eigen schrijfstijl. Jij keurt het goed en verstuurt het." : "Er is nog geen signaal. Seinlo schrijft daarom een voorzichtig eerste bericht op basis van wat op hun eigen website staat, met een opvolgbericht en een kort belscript, in je eigen schrijfstijl. Jij keurt het goed en verstuurt het."}
          </p>
          {error && <p className="sn-notice sn-notice--error" role="alert">{error}</p>}
          <div>
            <button type="button" className="sn-btn sn-btn--primary" onClick={write} disabled={writing}>
              <PenLine aria-hidden="true" />
              {writing ? "Bezig met schrijven…" : "Schrijf berichten"}
            </button>
          </div>
          <p className="sn-body-s sn-muted" aria-live="polite">
            {writing ? "Dit duurt meestal 20 tot 40 seconden." : "Seinlo schrijft, jij verstuurt: vanaf je eigen adres, met één klik."}
          </p>
        </div>
      ) : (
        <div className="sn-card sn-stack sn-outreach">
          <div className="sn-outreach__head">
            <div className="sn-seg" role="group" aria-label="Aanspreekvorm">
              {(["je", "u"] as const).map((f) => (
                <button key={f} type="button" aria-pressed={form === f} onClick={() => setForm(f)}>{f}</button>
              ))}
            </div>
            <button type="button" className="sn-btn sn-btn--ghost sn-btn--small" onClick={write} disabled={writing || saving}>
              <RotateCcw aria-hidden="true" />
              {writing ? "Bezig met schrijven…" : "Opnieuw schrijven"}
            </button>
          </div>

          {error && <p className="sn-notice sn-notice--error" role="alert">{error}</p>}

          <div className="sn-outreach__why">
            <h3 className="sn-outreach__label">Waarom dit bericht</h3>
            {draft.explanation && <p className="sn-body">{draft.explanation}</p>}
            <span className="sn-outreach__tags">
              {signals.map((type) => <SignalPill key={type} type={type} />)}
              <span className="sn-st sn-st--grey">Aanspreekvorm: {form}</span>
            </span>
          </div>

          {draft.facts.length > 0 && (
            <details className="sn-sources">
              <summary>Waar dit bericht op gebaseerd is</summary>
              <ul>
                {draft.facts.map((f) => (
                  <li key={f.id}>
                    <span>{f.text}</span>
                    {f.url && (
                      <a className="sn-link sn-sources__meta" href={f.url} target="_blank" rel="noopener noreferrer nofollow">
                        {f.url}<span className="sn-visually-hidden"> (opent in nieuw venster)</span>
                      </a>
                    )}

          {draft.warnings.length > 0 && (
            <div className="sn-notice sn-notice--warn" role="note">
              <TriangleAlert strokeWidth={2} aria-hidden="true" />
              <div>
                <p>Lees dit even na voordat je het verstuurt:</p>
                <ul className="sn-outreach__warnings">{draft.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
              </div>
            </div>
          )}

          <div className="sn-field">
            <div className="sn-outreach__row">
              <label className="sn-outreach__label" htmlFor="o-subject">Onderwerp</label>
              <CopyButton text={t.subject} label="onderwerp" />
            </div>
            <input id="o-subject" className="sn-input" value={t.subject} onChange={set("subject")} maxLength={200} />
          </div>

          <div className="sn-field">
            <div className="sn-outreach__row">
              <label className="sn-outreach__label" htmlFor="o-body">Eerste bericht</label>
              <CopyButton text={t.body} label="eerste bericht" />
            </div>
            <textarea id="o-body" className="sn-input sn-input--area sn-outreach__text" rows={rowsFor(t.body, 8)} value={t.body} onChange={set("body")} maxLength={4000} />
          </div>

          <div className="sn-outreach__send">
            {t.body.trim() ? (
              <a className="sn-btn sn-btn--beacon" href={mailtoLink(t.subject, t.body)}>
                <Mail aria-hidden="true" />Open in je mail
              </a>
            ) : (
              <button type="button" className="sn-btn sn-btn--beacon" disabled><Mail aria-hidden="true" />Open in je mail</button>
            )}
            <CopyMessageButton subject={t.subject} body={t.body} />
            <p className="sn-body-s sn-muted">Je mailprogramma opent met het onderwerp en het bericht erin. Jij vult het adres in en verstuurt het, vanaf je eigen adres.</p>
          </div>

          <div className="sn-field">
            <div className="sn-outreach__row">
              <label className="sn-outreach__label" htmlFor="o-follow">Opvolgbericht</label>
              <CopyButton text={t.followUp} label="opvolgbericht" />
            </div>
            <textarea id="o-follow" className="sn-input sn-input--area sn-outreach__text" rows={rowsFor(t.followUp)} value={t.followUp} onChange={set("followUp")} maxLength={4000} />
            <span className="sn-field__hint">Voor als je na een paar werkdagen nog niets gehoord hebt.</span>
          </div>

          <div className="sn-field">
            <div className="sn-outreach__row">
              <label className="sn-outreach__label" htmlFor="o-call">Belscript</label>
              <CopyButton text={t.callScript} label="belscript" />
            </div>
            <textarea id="o-call" className="sn-input sn-input--area sn-outreach__text" rows={rowsFor(t.callScript, 6)} value={t.callScript} onChange={set("callScript")} maxLength={4000} />
          </div>

          <div className="sn-outreach__save">
            <button type="button" className="sn-btn sn-btn--secondary sn-btn--small" onClick={save} disabled={!anyDirty || saving || writing}>
              {saving ? "Opslaan…" : "Aanpassingen opslaan"}
            </button>
            <p className="sn-body-s sn-muted" aria-live="polite">
              {status ?? (anyDirty ? "Je hebt aanpassingen die nog niet zijn opgeslagen." : `Geschreven ${dayText(draft.createdAt).toLowerCase()}${draft.editedAt ? ", daarna door jou aangepast" : ""}.`)}
            </p>
          </div>

                  </li>
                ))}
              </ul>
            </details>
          )}

          <p className="sn-body-s sn-muted">Seinlo verstuurt niets zelf. Een bericht van je eigen adres wordt geopend, een bericht van een tool niet. Liever LinkedIn of bellen? Kopieer de tekst of gebruik het belscript.</p>
        </div>
      )}
    </section>
  );
}
