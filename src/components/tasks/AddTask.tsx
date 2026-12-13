"use client";

import { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { addTask } from "@/app/app/task-actions";
import { TASK_KINDS } from "@/lib/tasks/shape";
import { Spinner } from "@/components/Feedback";

// A small form to add a task yourself, to a lead's plan or to the Planning page.
// On the Planning page (no lead given) people choose the lead the task is for, or none.
export function AddTask({ leadId, defaultDay, label = "Stap toevoegen", leads }: { leadId: string | null; defaultDay: string; label?: string; leads?: { id: string; name: string }[] }) {
  const [forLead, setForLead] = useState("");
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: "", kind: "other", dueOn: defaultDay });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const uid = leadId ?? "free";

  if (!open) {
    return (
      <div>
        <button type="button" className="sn-pbtn sn-pbtn--line" onClick={() => setOpen(true)}>
          <Plus aria-hidden="true" />{label}
        </button>
      </div>
    );
  }
  return (
    <form className="sn-task-add" onSubmit={(e) => {
      e.preventDefault();
      setError(null);
      start(async () => {
        const r = await addTask({ leadId: leadId ?? (forLead || null), title: f.title, kind: f.kind, dueOn: f.dueOn || null });
        if (!r.ok) return setError(r.message);
        setF({ title: "", kind: "other", dueOn: defaultDay });
        setForLead("");
        setOpen(false);
      });
    }}>
      <div className="sn-field sn-task-add__title">
        <label className="sn-field__label" htmlFor={`add-${uid}-title`}>Wat ga je doen</label>
        <input id={`add-${uid}-title`} className="sn-input" value={f.title} maxLength={200} required autoFocus
          placeholder="Bijvoorbeeld: voorstel nabellen" onChange={(e) => setF({ ...f, title: e.target.value })} />
      </div>
      {!leadId && leads && (
        <div className="sn-field">
          <label className="sn-field__label" htmlFor={`add-${uid}-lead`}>Voor welke lead</label>
          <select id={`add-${uid}-lead`} className="sn-input" value={forLead} onChange={(e) => setForLead(e.target.value)}>
            <option value="">Geen lead, eigen taak</option>
            {leads.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </div>
      )}
      <div className="sn-field">
        <label className="sn-field__label" htmlFor={`add-${uid}-kind`}>Soort</label>
        <select id={`add-${uid}-kind`} className="sn-input" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
          {TASK_KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
        </select>
      </div>
      <div className="sn-field">
        <label className="sn-field__label" htmlFor={`add-${uid}-due`}>Datum</label>
        <input id={`add-${uid}-due`} type="date" className="sn-input" value={f.dueOn} onChange={(e) => setF({ ...f, dueOn: e.target.value })} />
      </div>
      {error && <p className="sn-notice sn-notice--error sn-task-add__wide" role="alert">{error}</p>}
      <div className="sn-task__actions sn-task-add__wide">
        <button type="submit" className="sn-pbtn sn-pbtn--ink" disabled={pending}>{pending ? <><Spinner />Bezig met toevoegen</> : "Toevoegen"}</button>
        <button type="button" className="sn-pbtn sn-pbtn--line" onClick={() => setOpen(false)}>Annuleren</button>
      </div>
    </form>
  );
}
