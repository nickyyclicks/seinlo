"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Check, ChevronLeft, ExternalLink, ImageUp, Plus, RotateCcw, Trash2 } from "lucide-react";
import { DoneToast, Spinner, toast } from "@/components/Feedback";
import { saveProposalEdit, saveProposalImage, type ProposalEdit } from "../edit-actions";

type Finding = ProposalEdit["findings"][number];
type Offer = ProposalEdit["offer"][number];
type Props = { id: string; link: string; subject: string; screenshot: string | null; images: Record<string, string>; initial: ProposalEdit; noContact?: boolean };

const newKey = () => Math.random().toString(36).slice(2, 12).padEnd(8, "0");

// Makes a picture smaller in the browser (at most 1600 px wide, JPG), so it saves quickly.
async function shrink(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.82);
}

function ImageField({ label, src, fallback, busy, onPick, onRemove, removeText = "Verwijder afbeelding" }: {
  label: string; src: string | null; fallback?: string | null; busy: boolean; onPick: (f: File) => void; onRemove: () => void; removeText?: string;
}) {
  const shown = src ?? fallback ?? null;
  return (
    <div className="sn-field">
      <span className="sn-field__label">{label}</span>
      <div className="sn-imgfield">
        <div className="sn-imgfield__preview">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {shown ? <img src={shown} alt="" /> : <span className="sn-body-s sn-muted">Geen afbeelding</span>}
          {busy && <span className="sn-imgfield__busy"><Spinner />Bezig met opslaan</span>}
        </div>
        <div className="sn-hz">
          <label className="sn-pbtn sn-pbtn--line">
            <ImageUp aria-hidden="true" />{src ? "Vervang" : "Kies een afbeelding"}
            <input type="file" accept="image/png,image/jpeg,image/webp" className="sn-visually-hidden" disabled={busy}
              onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onPick(f); }} />
          </label>
          {src && <button type="button" className="sn-pbtn sn-pbtn--soft" onClick={onRemove} disabled={busy}>{fallback ? <RotateCcw aria-hidden="true" /> : <Trash2 aria-hidden="true" />}{removeText}</button>}
        </div>
      </div>
    </div>
  );
}

function move<T>(list: T[], i: number, by: number) {
  const next = [...list];
  const j = i + by;
  if (j < 0 || j >= next.length) return list;
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export function ProposalEditor({ id, link, subject, screenshot, images: startImages, initial, noContact = false }: Props) {
  const router = useRouter();
  const [form, setForm] = useState<ProposalEdit>(initial);
  const [images, setImages] = useState(startImages);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [savedAt, setSavedAt] = useState(0);
  const [imageAt, setImageAt] = useState(0);
  const [saving, setSaving] = useState(false);

  const set = (patch: Partial<ProposalEdit>) => { setForm((f) => ({ ...f, ...patch })); setDirty(true); };
  const setFinding = (i: number, patch: Partial<Finding>) => set({ findings: form.findings.map((f, n) => (n === i ? { ...f, ...patch } : f)) });
  const setOffer = (i: number, patch: Partial<Offer>) => set({ offer: form.offer.map((o, n) => (n === i ? { ...o, ...patch } : o)) });

  const upload = async (key: string, file: File, after?: () => void) => {
    setError(null);
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) return setError("Kies een JPG, PNG of WebP.");
    setBusyKey(key);
    try {
      const data = await shrink(file);
      const res = await saveProposalImage(id, key, data);
      if (!res.ok) return setError(res.message);
      setImages((m) => ({ ...m, [key]: data }));
      after?.();
      setImageAt(Date.now());
    } catch {
      setError("Deze afbeelding kon niet gelezen worden. Probeer een andere.");
    } finally {
      setBusyKey(null);
    }
  };
  const removeImage = async (key: string, after?: () => void) => {
    setBusyKey(key);
    const res = await saveProposalImage(id, key, null);
    setBusyKey(null);
    if (!res.ok) return setError(res.message);
    setImages((m) => { const n = { ...m }; delete n[key]; return n; });
    after?.();
  };

  const save = () => {
    setError(null);
    // Not a transition: the button would stay on "Bezig met opslaan" until the page has refreshed.
    setSaving(true);
    saveProposalEdit(id, form)
      .then((res) => {
        if (!res.ok) return setError(res.message);
        setDirty(false);
        setSavedAt(Date.now());
        toast("Je wijzigingen zijn opgeslagen. Ze staan nu ook op de pagina voor de klant.");
        router.refresh();
      })
      .catch(() => setError("Opslaan lukte niet. Probeer het opnieuw."))
      .finally(() => setSaving(false));
  };

  const saveButton = (
    <button type="button" className="sn-pbtn sn-pbtn--ink" onClick={save} disabled={saving || !!busyKey}>
      {saving ? <><Spinner />Bezig met opslaan</> : "Wijzigingen opslaan"}
    </button>
  );
  const status = dirty
    ? <span className="sn-saved-inline sn-muted">Niet opgeslagen wijzigingen</span>
    : savedAt ? <span className="sn-saved-inline"><Check aria-hidden="true" />Opgeslagen</span> : null;

  return (
    <div className="sn-page sn-stack">
      <div className="sn-head">
        <div className="sn-hz">
          <Link href="/app/websitechecks" className="sn-back" aria-label="Terug naar audits"><ChevronLeft aria-hidden="true" /></Link>
          <div>
            <h1 className="sn-h1">Audit bewerken</h1>
            <p className="sn-sub">Voor {subject}. Alles is aan te passen; de ontvanger ziet het meteen na opslaan.</p>
          </div>
        </div>
        <div className="sn-head__actions">
          <a className="sn-pbtn sn-pbtn--line" href={link} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" />Bekijk voorstel</a>
          {saveButton}
        </div>
      </div>
      {noContact && (
        <p className="sn-notice sn-notice--warn" role="status">
          Er staat nog geen e-mailadres of telefoonnummer bij Huisstijl. De klant ziet nu alleen een knop naar je website.{" "}
          <Link href="/app/profiel#huisstijl">Vul ze in bij Profiel</Link>.
        </p>
      )}

      {error && <p className="sn-notice sn-notice--error" role="alert">{error}</p>}

      <section className="sn-bx sn-stack sn-stack--s" aria-labelledby="ed-top">
        <h2 id="ed-top" className="sn-bx__title">Bovenaan</h2>
        <div className="sn-field">
          <label className="sn-field__label" htmlFor="ed-title">Titel</label>
          <input id="ed-title" className="sn-input" value={form.title} maxLength={160} onChange={(e) => set({ title: e.target.value })} />
        </div>
        <div className="sn-field">
          <label className="sn-field__label" htmlFor="ed-intro">Inleiding</label>
          <textarea id="ed-intro" className="sn-input sn-textarea" rows={4} value={form.intro} maxLength={1500} onChange={(e) => set({ intro: e.target.value })} />
        </div>
        <ImageField label="Afbeelding rechts bovenaan" src={images.hero ?? null} fallback={screenshot} busy={busyKey === "hero"}
          onPick={(f) => upload("hero", f)} onRemove={() => removeImage("hero")} removeText={screenshot ? "Terug naar de schermafbeelding" : "Verwijder afbeelding"} />
        {!images.hero && screenshot && <p className="sn-field__hint">Nu staat hier een schermafbeelding van hun homepage. Je kunt die vervangen door je eigen afbeelding.</p>}
      </section>

      <section className="sn-bx sn-stack sn-stack--s" aria-labelledby="ed-seen">
        <div className="sn-bx__head"><h2 id="ed-seen" className="sn-bx__title">Wat we zagen</h2></div>
        {form.findings.map((f, i) => (
          <div key={i} className="sn-editcard sn-stack sn-stack--s">
            <div className="sn-editcard__head">
              <b>Bevinding {i + 1}</b>
              <span className="sn-hz">
                <button type="button" className="sn-save" onClick={() => set({ findings: move(form.findings, i, -1) })} disabled={i === 0} aria-label="Omhoog"><ArrowUp aria-hidden="true" /></button>
                <button type="button" className="sn-save" onClick={() => set({ findings: move(form.findings, i, 1) })} disabled={i === form.findings.length - 1} aria-label="Omlaag"><ArrowDown aria-hidden="true" /></button>
                <button type="button" className="sn-save" onClick={() => set({ findings: form.findings.filter((_, n) => n !== i) })} aria-label={`Verwijder bevinding ${i + 1}`}><Trash2 aria-hidden="true" /></button>
              </span>
            </div>
            <div className="sn-field">
              <label className="sn-field__label" htmlFor={`f-t-${i}`}>Titel</label>
              <input id={`f-t-${i}`} className="sn-input" value={f.title} maxLength={160} onChange={(e) => setFinding(i, { title: e.target.value })} />
            </div>
            <div className="sn-field">
              <label className="sn-field__label" htmlFor={`f-s-${i}`}>Wat je zag</label>
              <textarea id={`f-s-${i}`} className="sn-input sn-textarea" rows={2} value={f.seen} maxLength={1000} onChange={(e) => setFinding(i, { seen: e.target.value })} />
            </div>
            <div className="sn-field">
              <label className="sn-field__label" htmlFor={`f-m-${i}`}>Wat dit kan betekenen</label>
              <textarea id={`f-m-${i}`} className="sn-input sn-textarea" rows={3} value={f.meaning} maxLength={1000} onChange={(e) => setFinding(i, { meaning: e.target.value })} />
            </div>
            <div className="sn-field">
              <label className="sn-field__label" htmlFor={`f-u-${i}`}>Link naar de pagina (mag leeg)</label>
              <input id={`f-u-${i}`} className="sn-input" value={f.url ?? ""} maxLength={500} placeholder="https://" onChange={(e) => setFinding(i, { url: e.target.value.trim() || null })} />
            </div>
            <ImageField label="Afbeelding (mag leeg)" src={f.imageKey ? images[f.imageKey] ?? null : null} busy={!!f.imageKey && busyKey === f.imageKey}
              onPick={(file) => { const key = f.imageKey ?? newKey(); upload(key, file, () => setFinding(i, { imageKey: key })); }}
              onRemove={() => f.imageKey && removeImage(f.imageKey, () => setFinding(i, { imageKey: null }))} />
          </div>
        ))}
        <div>
          <button type="button" className="sn-pbtn sn-pbtn--line" disabled={form.findings.length >= 10}
            onClick={() => set({ findings: [...form.findings, { title: "", seen: "", meaning: "", url: null, imageKey: null }] })}>
            <Plus aria-hidden="true" />Bevinding toevoegen
          </button>
        </div>
      </section>

      <section className="sn-bx sn-stack sn-stack--s" aria-labelledby="ed-offer">
        <div className="sn-bx__head"><h2 id="ed-offer" className="sn-bx__title">Wat je voor ze kunt doen</h2></div>
        {form.offer.map((o, i) => (
          <div key={i} className="sn-editcard sn-stack sn-stack--s">
            <div className="sn-editcard__head">
              <b>Onderdeel {i + 1}</b>
              <span className="sn-hz">
                <button type="button" className="sn-save" onClick={() => set({ offer: move(form.offer, i, -1) })} disabled={i === 0} aria-label="Omhoog"><ArrowUp aria-hidden="true" /></button>
                <button type="button" className="sn-save" onClick={() => set({ offer: move(form.offer, i, 1) })} disabled={i === form.offer.length - 1} aria-label="Omlaag"><ArrowDown aria-hidden="true" /></button>
                <button type="button" className="sn-save" onClick={() => set({ offer: form.offer.filter((_, n) => n !== i) })} aria-label={`Verwijder onderdeel ${i + 1}`}><Trash2 aria-hidden="true" /></button>
              </span>
            </div>
            <div className="sn-field">
              <label className="sn-field__label" htmlFor={`o-s-${i}`}>Dienst</label>
              <input id={`o-s-${i}`} className="sn-input" value={o.service} maxLength={120} onChange={(e) => setOffer(i, { service: e.target.value })} />
            </div>
            <div className="sn-field">
              <label className="sn-field__label" htmlFor={`o-a-${i}`}>Wat je doet</label>
              <textarea id={`o-a-${i}`} className="sn-input sn-textarea" rows={3} value={o.approach} maxLength={1500} onChange={(e) => setOffer(i, { approach: e.target.value })} />
            </div>
            <ImageField label="Afbeelding (mag leeg)" src={o.imageKey ? images[o.imageKey] ?? null : null} busy={!!o.imageKey && busyKey === o.imageKey}
              onPick={(file) => { const key = o.imageKey ?? newKey(); upload(key, file, () => setOffer(i, { imageKey: key })); }}
              onRemove={() => o.imageKey && removeImage(o.imageKey, () => setOffer(i, { imageKey: null }))} />
          </div>
        ))}
        <div>
          <button type="button" className="sn-pbtn sn-pbtn--line" disabled={form.offer.length >= 10}
            onClick={() => set({ offer: [...form.offer, { service: "", approach: "", imageKey: null }] })}>
            <Plus aria-hidden="true" />Onderdeel toevoegen
          </button>
        </div>
      </section>

      <section className="sn-bx sn-stack sn-stack--s" aria-labelledby="ed-next">
        <h2 id="ed-next" className="sn-bx__title">Volgende stap</h2>
        <div className="sn-field">
          <label className="sn-visually-hidden" htmlFor="ed-nextstep">Volgende stap</label>
          <textarea id="ed-nextstep" className="sn-input sn-textarea" rows={3} value={form.nextStep} maxLength={1000} onChange={(e) => set({ nextStep: e.target.value })} />
          <span className="sn-field__hint">Je logo, kleur en contactgegevens komen uit Instellingen, bij Huisstijl.</span>
        </div>
      </section>

      <div className="sn-formfoot">{saveButton}{status}</div>
      <DoneToast stamp={imageAt} text={dirty ? "Afbeelding opgeslagen. Je andere wijzigingen bewaar je met Wijzigingen opslaan." : "Afbeelding opgeslagen"} />
    </div>
  );
}
