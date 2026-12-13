"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Briefcase, Check, Copy, FileText, Mail, MapPin, Pencil, Phone, Trash2, UserPlus, Users } from "lucide-react";
import { deleteTask, moveTask, setTaskDone, updateTask } from "@/app/app/task-actions";
import { dayLabel, kindLabel, TASK_KINDS, type Task, type TaskKind } from "@/lib/tasks/shape";

const ICONS: Record<TaskKind, typeof Mail> = { email: Mail, call: Phone, linkedin: UserPlus, meeting: Users, proposal: FileText, visit: MapPin, other: Briefcase };

export function KindIcon({ kind }: { kind: TaskKind }) {
  const Icon = ICONS[kind];
  return <span className={`sn-task__kind sn-task__kind--${kind}`} title={kindLabel(kind)}><Icon strokeWidth={2} aria-hidden="true" /></span>;
}

export function CopyText({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button type="button" className="sn-btn sn-btn--ghost sn-btn--small" disabled={!text.trim()}
      onClick={async () => { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); }}>
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      {copied ? "Gekopieerd" : `Kopieer ${label}`}
    </button>
  );
}

// One task or plan step: tick it off, open it to read the tip and the e-mail, or change anything.
export function TaskItem({ task, today, showLead = false, move }: {
  task: Task; today: string; showLead?: boolean; move?: { first: boolean; last: boolean };
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [f, setF] = useState({ title: task.title, kind: task.kind as string, dueOn: task.dueOn ?? "", note: task.note ?? "", draftSubject: task.draftSubject ?? "", draftBody: task.draftBody ?? "" });
  const done = !!task.doneAt;
  const late = !done && !!task.dueOn && task.dueOn < today;
  const run = (fn: () => Promise<{ ok: boolean; message?: string }>, after?: () => void) => {
    setError(null);
    start(async () => { const r = await fn(); if (!r.ok) setError(r.message ?? "Dat lukte niet."); else after?.(); });
  };
  const id = `task-${task.id}`;
  const hasDetails = !!(task.note || task.draftBody);

  return (
    <li className={`sn-task${done ? " sn-task--done" : ""}`} id={id}>
      <div className="sn-task__row">
        <input type="checkbox" className="sn-task__check" checked={done} disabled={pending} aria-label={`${task.title} afgerond`}
          onChange={(e) => run(() => setTaskDone(task.id, e.target.checked))} />
        <KindIcon kind={task.kind} />
        <div className="sn-task__main">
          {hasDetails || editing ? (
            <button type="button" className="sn-task__title" aria-expanded={open || editing} aria-controls={`${id}-body`} onClick={() => setOpen(!open)}>{task.title}</button>
          ) : <span className="sn-task__title">{task.title}</span>}
          <span className="sn-task__meta">
            <span className={late ? "sn-task__late" : undefined}>{task.dueOn ? dayLabel(task.dueOn, today) : "Geen datum"}{late ? ", te laat" : ""}</span>
            {showLead && task.companyName && task.leadId && <>, <Link className="sn-link" href={`/app/leads/${task.leadId}#${id}`}>{task.companyName}</Link></>}
            {task.draftBody && <>, e-mail klaar</>}
          </span>
        </div>
        <div className="sn-task__tools">
          {move && <>
            <button type="button" className="sn-iconbtn" aria-label={`${task.title} omhoog`} disabled={pending || move.first} onClick={() => run(() => moveTask(task.id, "up"))}><ArrowUp aria-hidden="true" /></button>
            <button type="button" className="sn-iconbtn" aria-label={`${task.title} omlaag`} disabled={pending || move.last} onClick={() => run(() => moveTask(task.id, "down"))}><ArrowDown aria-hidden="true" /></button>
          </>}
          <button type="button" className="sn-iconbtn" aria-label={`${task.title} aanpassen`} aria-pressed={editing} onClick={() => { setEditing(!editing); setOpen(true); }}><Pencil aria-hidden="true" /></button>
          <button type="button" className="sn-iconbtn" aria-label={`${task.title} verwijderen`} disabled={pending}
            onClick={() => { if (window.confirm(`"${task.title}" verwijderen?`)) run(() => deleteTask(task.id)); }}><Trash2 aria-hidden="true" /></button>
        </div>
      </div>
      {error && <p className="sn-notice sn-notice--error sn-task__error" role="alert">{error}</p>}

      {(open || editing) && (
        <div className="sn-task__body" id={`${id}-body`}>
          {editing ? (
            <form className="sn-stack sn-stack--s" onSubmit={(e) => {
              e.preventDefault();
              run(() => updateTask(task.id, { ...f, dueOn: f.dueOn || null, note: f.note, draftSubject: f.draftSubject, draftBody: f.draftBody }), () => setEditing(false));
            }}>
              <div className="sn-field">
                <label className="sn-field__label" htmlFor={`${id}-title`}>Wat ga je doen</label>
                <input id={`${id}-title`} className="sn-input" value={f.title} maxLength={200} required onChange={(e) => setF({ ...f, title: e.target.value })} />
              </div>
              <div className="sn-task__pair">
                <div className="sn-field">
                  <label className="sn-field__label" htmlFor={`${id}-kind`}>Soort</label>
                  <select id={`${id}-kind`} className="sn-input" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
                    {TASK_KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
                  </select>
                </div>
                <div className="sn-field">
                  <label className="sn-field__label" htmlFor={`${id}-due`}>Datum</label>
                  <input id={`${id}-due`} type="date" className="sn-input" value={f.dueOn} onChange={(e) => setF({ ...f, dueOn: e.target.value })} />
                </div>
              </div>
              <div className="sn-field">
                <label className="sn-field__label" htmlFor={`${id}-note`}>Toelichting en tips</label>
                <textarea id={`${id}-note`} className="sn-input sn-input--area" rows={3} maxLength={2000} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
              </div>
              {(f.kind === "email" || f.draftBody) && <>
                <div className="sn-field">
                  <label className="sn-field__label" htmlFor={`${id}-subject`}>Onderwerp van de e-mail</label>
                  <input id={`${id}-subject`} className="sn-input" maxLength={200} value={f.draftSubject} onChange={(e) => setF({ ...f, draftSubject: e.target.value })} />
                </div>
                <div className="sn-field">
                  <label className="sn-field__label" htmlFor={`${id}-body-text`}>E-mail</label>
                  <textarea id={`${id}-body-text`} className="sn-input sn-input--area" rows={9} maxLength={4000} value={f.draftBody} onChange={(e) => setF({ ...f, draftBody: e.target.value })} />
                </div>
              </>}
              <div className="sn-task__actions">
                <button type="submit" className="sn-btn sn-btn--primary sn-btn--small" disabled={pending}>{pending ? "Bezig met opslaan" : "Opslaan"}</button>
                <button type="button" className="sn-btn sn-btn--ghost sn-btn--small" onClick={() => setEditing(false)}>Annuleren</button>
              </div>
            </form>
          ) : (
            <div className="sn-stack sn-stack--s">
              {task.note && <p className="sn-body sn-task__note">{task.note}</p>}
              {task.draftBody && (
                <div className="sn-task__mail">
                  <div className="sn-task__mailhead">
                    <p className="sn-body-s"><strong>Onderwerp:</strong> {task.draftSubject || "Geen onderwerp"}</p>
                    <span className="sn-task__copies">
                      <CopyText text={task.draftSubject ?? ""} label="onderwerp" />
                      <CopyText text={task.draftBody} label="e-mail" />
                    </span>
                  </div>
                  <p className="sn-body sn-task__mailbody">{task.draftBody}</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </li>
  );
}
