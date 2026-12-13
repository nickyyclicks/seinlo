"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowDown, ArrowUp, CalendarCheck, CalendarPlus, Check, Download, Flag, Pencil, Plus, Send, Trash2, X } from "lucide-react";
import { addTask, deleteTask, moveTask, putInPlanning, setTaskDone, updateTask } from "../../task-actions";
import { CopyText, KindIcon } from "@/components/tasks/TaskItem";
import { DoneToast, Spinner } from "@/components/Feedback";
import { downloadIcs } from "@/lib/tasks/ics";
import { addDays, dayLabel, kindLabel, TASK_KINDS, workday, type Task, type TaskKind } from "@/lib/tasks/shape";
import type { PlanInfo } from "@/lib/tasks/load";

// The stappenplan as a journey: one card per step with the timing between them, a plus to add a
// step in between, and a lightbox per step with the e-mail, the call script and tips, all editable.

function Modal({ open, onClose, label, wide, children }: { open: boolean; onClose: () => void; label: string; wide?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className={`sn-modal${wide ? " sn-modal--wide" : ""}`} aria-label={label}
      // React passes a close event up to the window around it: only react to this window closing itself,
      // so closing a step does not also close the journey map.
      onClose={(e) => { if (e.target === e.currentTarget) onClose(); }}
      onCancel={(e) => e.stopPropagation()}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      {open && children}
    </dialog>
  );
}

type Draft = { title: string; kind: string; dueOn: string; note: string; draftSubject: string; draftBody: string };
const toDraft = (t?: Task): Draft => ({ title: t?.title ?? "", kind: t?.kind ?? "email", dueOn: t?.dueOn ?? "", note: t?.note ?? "", draftSubject: t?.draftSubject ?? "", draftBody: t?.draftBody ?? "" });
const noteLabel = (kind: string) => (kind === "call" ? "Belscript en tips" : kind === "meeting" || kind === "visit" ? "Gespreksleidraad en tips" : "Toelichting en tips");

type Open = { mode: "view" | "edit"; task: Task } | { mode: "new"; afterId: string; day: string; inPlanning: boolean } | null;

function StepDialog({ open, onClose, leadId, today, onChanged }: {
  open: Open; onClose: () => void; leadId: string; today: string; onChanged: (t?: Task) => void;
}) {
  const [mode, setMode] = useState<"view" | "edit" | "new">("view");
  const [f, setF] = useState<Draft>(toDraft());
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [task, setTask] = useState<Task | null>(null);

  useEffect(() => {
    if (!open) return;
    setMode(open.mode);
    setTask(open.mode === "new" ? null : open.task);
    setF(open.mode === "new" ? { ...toDraft(), dueOn: open.day } : toDraft(open.task));
    setError(null);
  }, [open]);

  const save = () => {
    setError(null);
    start(async () => {
      const fields = { title: f.title, kind: f.kind, dueOn: f.dueOn || null, note: f.note, draftSubject: f.draftSubject, draftBody: f.draftBody };
      if (mode === "new" && open?.mode === "new") {
        const r = await addTask({ leadId, title: f.title, kind: f.kind, dueOn: f.dueOn || null, note: f.note || null, afterId: open.afterId, inPlanning: open.inPlanning });
        if (!r.ok) return setError(r.message);
        onChanged();
        onClose();
      } else if (task) {
        const r = await updateTask(task.id, fields);
        if (!r.ok) return setError(r.message);
        const next = { ...task, ...fields, kind: f.kind as TaskKind, note: f.note || null, draftSubject: f.draftSubject || null, draftBody: f.draftBody || null };
        onChanged(next);
        setTask(next);
        setMode("view");
      }
    });
  };

  const shown = task && mode === "view" ? task : null;
  return (
    <Modal open={!!open} onClose={onClose} label={mode === "new" ? "Stap toevoegen" : task?.title ?? "Stap"}>
      <div className="sn-modal__head">
        <div className="sn-hz">
          {shown && <KindIcon kind={shown.kind} />}
          <div>
            <h2 className="sn-bx__title">{mode === "new" ? "Nieuwe stap" : mode === "edit" ? "Stap bewerken" : shown?.title}</h2>
            {shown && <p className="sn-body-s sn-muted">{kindLabel(shown.kind)}{shown.dueOn ? `, ${dayLabel(shown.dueOn, today)}` : ", nog geen datum"}{shown.doneAt ? ", gedaan" : ""}</p>}
          </div>
        </div>
        <button type="button" className="sn-save" onClick={onClose} aria-label="Sluiten"><X aria-hidden="true" /></button>
      </div>

      {error && <p className="sn-notice sn-notice--error" role="alert">{error}</p>}

      {shown ? (
        <div className="sn-stack sn-stack--s">
          {shown.note && (
            <div>
              <h3 className="sn-outreach__label">{noteLabel(shown.kind)}</h3>
              <p className="sn-body sn-prewrap">{shown.note}</p>
            </div>
          )}
          {shown.draftBody && (
            <div className="sn-mailcard">
              <h3 className="sn-outreach__label">E-mail</h3>
              <p className="sn-body-s"><strong>Onderwerp:</strong> {shown.draftSubject || "Geen onderwerp"}</p>
              <p className="sn-body sn-prewrap">{shown.draftBody}</p>
              <div className="sn-hz"><CopyText text={shown.draftSubject ?? ""} label="onderwerp" /><CopyText text={shown.draftBody} label="e-mail" /></div>
            </div>
          )}
          {!shown.note && !shown.draftBody && <p className="sn-body sn-muted">Nog geen uitleg bij deze stap. Klik op Bewerken om iets toe te voegen.</p>}
          <div className="sn-modal__foot">
            <button type="button" className="sn-pbtn sn-pbtn--ink" onClick={() => setMode("edit")}><Pencil aria-hidden="true" />Bewerken</button>
            <button type="button" className="sn-pbtn sn-pbtn--line" disabled={pending}
              onClick={() => start(async () => { const r = await setTaskDone(shown.id, !shown.doneAt); if (r.ok) { const next = { ...shown, doneAt: shown.doneAt ? null : new Date().toISOString() }; onChanged(next); setTask(next); } })}>
              <Check aria-hidden="true" />{shown.doneAt ? "Toch nog niet gedaan" : "Markeer als gedaan"}
            </button>
            {!shown.inPlanning && !shown.doneAt && (
              <button type="button" className="sn-pbtn sn-pbtn--line" disabled={pending}
                onClick={() => start(async () => { const r = await putInPlanning(leadId, shown.id); if (!r.ok) return setError(r.message); const next = { ...shown, inPlanning: true }; onChanged(next); setTask(next); })}>
                <CalendarPlus aria-hidden="true" />Zet in je planning
              </button>
            )}
            <button type="button" className="sn-pbtn sn-pbtn--soft" disabled={pending}
              onClick={() => { if (!window.confirm("Deze stap verwijderen?")) return; start(async () => { const r = await deleteTask(shown.id); if (!r.ok) return setError(r.message); onChanged(); onClose(); }); }}>
              <Trash2 aria-hidden="true" />Verwijder
            </button>
          </div>
        </div>
      ) : (
        <form className="sn-stack sn-stack--s" onSubmit={(e) => { e.preventDefault(); save(); }}>
          <div className="sn-field">
            <label className="sn-field__label" htmlFor="st-title">Wat ga je doen?</label>
            <input id="st-title" className="sn-input" required maxLength={200} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} autoFocus />
          </div>
          <div className="sn-duo sn-duo--even">
            <div className="sn-field">
              <label className="sn-field__label" htmlFor="st-kind">Soort</label>
              <select id="st-kind" className="sn-input" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
                {TASK_KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
              </select>
            </div>
            <div className="sn-field">
              <label className="sn-field__label" htmlFor="st-day">Datum</label>
              <input id="st-day" type="date" className="sn-input" value={f.dueOn} onChange={(e) => setF({ ...f, dueOn: e.target.value })} />
            </div>
          </div>
          <div className="sn-field">
            <label className="sn-field__label" htmlFor="st-note">{noteLabel(f.kind)}</label>
            <textarea id="st-note" className="sn-input sn-input--area" rows={f.kind === "call" ? 8 : 4} maxLength={2000} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
          </div>
          {mode !== "new" && (f.kind === "email" || f.draftBody) && <>
            <div className="sn-field">
              <label className="sn-field__label" htmlFor="st-subj">Onderwerp van de e-mail</label>
              <input id="st-subj" className="sn-input" maxLength={200} value={f.draftSubject} onChange={(e) => setF({ ...f, draftSubject: e.target.value })} />
            </div>
            <div className="sn-field">
              <label className="sn-field__label" htmlFor="st-body">E-mail</label>
              <textarea id="st-body" className="sn-input sn-input--area" rows={10} maxLength={4000} value={f.draftBody} onChange={(e) => setF({ ...f, draftBody: e.target.value })} />
            </div>
          </>}
          <div className="sn-modal__foot">
            <button className="sn-pbtn sn-pbtn--ink" disabled={pending}>{pending ? <><Spinner />Bezig met opslaan</> : mode === "new" ? "Stap toevoegen" : "Opslaan"}</button>
            <button type="button" className="sn-pbtn sn-pbtn--line" onClick={() => (mode === "new" ? onClose() : setMode("view"))}>Annuleren</button>
          </div>
        </form>
      )}
    </Modal>
  );
}

export function JourneyMap({ open, onClose, leadId, company, tasks, setTasks, plan, today }: {
  open: boolean; onClose: () => void; leadId: string; company: string; tasks: Task[]; setTasks: (t: Task[]) => void; plan: PlanInfo; today: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Open>(null);
  const [, start] = useTransition();
  const done = tasks.filter((t) => t.doneAt).length;
  const dated = tasks.filter((t) => t.dueOn && !t.doneAt).length;
  // "Bekijk in je planning" opens on the week of the first open step with a date.
  const firstDue = tasks.filter((t) => !t.doneAt && t.dueOn).map((t) => t.dueOn!).sort()[0] ?? null;
  const waiting = tasks.filter((t) => !t.inPlanning && !t.doneAt);
  const [placing, startPlace] = useTransition();
  const [placedAt, setPlacedAt] = useState(0);
  const place = () => startPlace(async () => {
    const r = await putInPlanning(leadId);
    if (!r.ok) return;
    setTasks(tasks.map((t) => (t.doneAt ? t : { ...t, inPlanning: true })));
    setPlacedAt(Date.now());
    router.refresh();
  });

  const changed = (t?: Task) => {
    if (t) setTasks(tasks.map((x) => (x.id === t.id ? t : x)));
    router.refresh();
  };
  const toggle = (t: Task) => {
    setTasks(tasks.map((x) => (x.id === t.id ? { ...x, doneAt: x.doneAt ? null : new Date().toISOString() } : x)));
    start(async () => { await setTaskDone(t.id, !t.doneAt); router.refresh(); });
  };
  const shift = (i: number, by: -1 | 1) => {
    const j = i + by;
    if (j < 0 || j >= tasks.length) return;
    const next = [...tasks];
    [next[i], next[j]] = [next[j], next[i]];
    setTasks(next);
    start(async () => { await moveTask(tasks[i].id, by < 0 ? "up" : "down"); router.refresh(); });
  };
  // A new step gets a date straight away: two working days after the step before it (or after today).
  const newDay = (afterId: string) => {
    const before = tasks.find((t) => t.id === afterId)?.dueOn;
    const from = before && before > today ? before : today;
    return workday(addDays(from, 2));
  };
  const plus = (afterId: string, label: string) => (
    <div className="sn-jm__link">
      <button type="button" className="sn-jm__plus" onClick={() => setStep({ mode: "new", afterId, day: newDay(afterId), inPlanning: waiting.length === 0 && tasks.length > 0 })} aria-label={label} title="Stap toevoegen"><Plus aria-hidden="true" /></button>
    </div>
  );

  return (
    <Modal open={open} onClose={onClose} label={`Stappenplan voor ${company}`} wide>
      <div className="sn-modal__head">
        <div>
          <h2 className="sn-bx__title">Stappenplan voor {company}</h2>
          <p className="sn-body-s sn-muted">{done} van {tasks.length} gedaan. Klik op een stap om de e-mail, het belscript of de tips te zien.</p>
        </div>
        <div className="sn-hz">
          {waiting.length > 0 ? (
            <button type="button" className="sn-pbtn sn-pbtn--ink" onClick={place} disabled={placing}>
              {placing ? <Spinner /> : <CalendarPlus aria-hidden="true" />}{placing ? "Bezig" : "Zet in je planning"}
            </button>
          ) : tasks.length > 0 && (
            <Link className="sn-pbtn sn-pbtn--line" href={firstDue ? `/app/planning?week=${firstDue}` : "/app/planning"}><CalendarCheck aria-hidden="true" />Bekijk in je planning</Link>
          )}
          <button type="button" className="sn-save" disabled={!dated} onClick={() => downloadIcs(tasks, company)} aria-label="Download voor Google Agenda of Outlook" title="Download voor Google Agenda of Outlook">
            <Download aria-hidden="true" />
          </button>
          <button type="button" className="sn-save" onClick={onClose} aria-label="Sluiten"><X aria-hidden="true" /></button>
        </div>
      </div>

      <div className="sn-jm">
        <div className="sn-jm__flow">
          <div className="sn-jm__node sn-jm__node--start">
            <span className="sn-jm__ico"><Send aria-hidden="true" /></span>
            <div><b>Start</b>{plan?.summary && <p className="sn-body-s sn-muted sn-jm__sum">{plan.summary}</p>}</div>
          </div>
          {plus("start", "Stap toevoegen aan het begin")}
          {tasks.map((t, i) => (
            <div key={t.id} className="sn-jm__item">
              <span className="sn-jm__when">{t.dueOn ? dayLabel(t.dueOn, today) : "Nog geen datum"}</span>
              <div className={`sn-jm__node${t.doneAt ? " is-done" : ""}`}>
                <input type="checkbox" className="sn-jm__check" checked={!!t.doneAt} onChange={() => toggle(t)} aria-label={`${t.title} gedaan`} />
                <button type="button" className="sn-jm__main" onClick={() => setStep({ mode: "view", task: t })}>
                  <KindIcon kind={t.kind} />
                  <span>
                    <b>{t.title}</b>
                    <span className="sn-body-s sn-muted">{kindLabel(t.kind)}{t.draftBody ? ", e-mail klaar" : t.kind === "call" && t.note?.includes("Belscript:") ? ", belscript klaar" : ""}{!t.inPlanning && !t.doneAt ? ", nog niet in je planning" : ""}</span>
                  </span>
                </button>
                <span className="sn-jm__tools">
                  <button type="button" className="sn-save" onClick={() => shift(i, -1)} disabled={i === 0} aria-label="Eerder"><ArrowUp aria-hidden="true" /></button>
                  <button type="button" className="sn-save" onClick={() => shift(i, 1)} disabled={i === tasks.length - 1} aria-label="Later"><ArrowDown aria-hidden="true" /></button>
                  <button type="button" className="sn-save" onClick={() => setStep({ mode: "edit", task: t })} aria-label={`Bewerk ${t.title}`}><Pencil aria-hidden="true" /></button>
                </span>
              </div>
              {plus(t.id, `Stap toevoegen na ${t.title}`)}
            </div>
          ))}
          <div className="sn-jm__node sn-jm__node--end">
            <span className="sn-jm__ico"><Flag aria-hidden="true" /></span>
            <b>Getekende opdracht</b>
          </div>
        </div>
      </div>

      <DoneToast stamp={placedAt} text="De stappen staan in je planning" />
      <StepDialog open={step} onClose={() => setStep(null)} leadId={leadId} today={today} onChanged={changed} />
    </Modal>
  );
}
