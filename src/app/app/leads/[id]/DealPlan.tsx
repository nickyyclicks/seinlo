"use client";

import { useEffect, useState } from "react";
import { CalendarPlus, ChevronRight, ListChecks, RotateCcw, Route, TriangleAlert } from "lucide-react";
import { DoneToast, Spinner } from "@/components/Feedback";
import type { PlanInfo } from "@/lib/tasks/load";
import type { Task } from "@/lib/tasks/shape";
import { generateDealPlan, putInPlanning } from "../../task-actions";
import { JourneyMap } from "./Journey";

// "Stappenplan": suggested steps from first contact to a signed deal. On the lead page it is a short
// card with one button; the steps themselves open as a journey map where everything can be edited.
export function DealPlan({ leadId, company, tasks: startTasks, plan: startPlan, today, allowance, blocked }: {
  leadId: string; company: string; tasks: Task[]; plan: PlanInfo; today: string;
  allowance: { left: number | null; total: number | null }; blocked: boolean;
}) {
  const [tasks, setTasks] = useState(startTasks);
  const [plan, setPlan] = useState(startPlan);
  useEffect(() => setTasks(startTasks), [startTasks]);
  useEffect(() => setPlan(startPlan), [startPlan]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [doneAt, setDoneAt] = useState(0);
  const doneCount = tasks.filter((t) => t.doneAt).length;
  const waiting = tasks.filter((t) => !t.inPlanning && !t.doneAt).length;
  const [placedAt, setPlacedAt] = useState(0);
  const place = async () => {
    const r = await putInPlanning(leadId);
    if (!r.ok) return setError(r.message);
    setTasks(tasks.map((t) => (t.doneAt ? t : { ...t, inPlanning: true })));
    setPlacedAt(Date.now());
  };
  const noneLeft = allowance.left !== null && allowance.left <= 0;
  const left = allowance.left === null ? "Onbeperkt stappenplannen in je abonnement." :
    `Nog ${allowance.left} van ${allowance.total} ${allowance.total === 1 ? "stappenplan" : "stappenplannen"} deze maand. Stappen aanpassen telt niet mee.`;

  // Own busy state, not the page refresh: the plan shows as soon as it is made, even while
  // something else (such as an audit) is still loading.
  const make = async () => {
    const openAi = tasks.some((t) => t.planId && !t.doneAt);
    if (openAi && !window.confirm("Een nieuw stappenplan vervangt de voorgestelde stappen die nog openstaan. Afgeronde stappen en stappen die je zelf hebt toegevoegd blijven staan. Doorgaan?")) return;
    setError(null);
    setBusy(true);
    try {
      const r = await generateDealPlan(leadId);
      if (!r.ok) return setError(r.message);
      setTasks(r.tasks);
      setPlan(r.plan);
      setDoneAt(Date.now());
    } catch {
      setError("Het stappenplan lukte niet. Probeer het zo nog eens.");
    } finally {
      setBusy(false);
    }
  };

  if (blocked) {
    return (
      <section className="sn-stack sn-stack--s" aria-labelledby="h-deal">
        <div className="sn-section"><h2 id="h-deal" className="sn-section__title">Stappenplan</h2></div>
        <div className="sn-card"><p className="sn-body sn-muted">Dit bedrijf wil niet benaderd worden, dus Seinlo maakt hier geen stappenplan voor.</p></div>
      </section>
    );
  }

  return (
    <section className="sn-stack sn-stack--s" aria-labelledby="h-deal">
      <div className="sn-section">
        <h2 id="h-deal" className="sn-section__title">Stappenplan</h2>
        {tasks.length > 0 && <span className="sn-body-s sn-muted">{doneCount} van {tasks.length} gedaan</span>}
      </div>
      <div className="sn-card sn-dealbox">
        {busy ? (
          <p className="sn-body sn-busy" role="status"><Spinner /><span>Seinlo maakt het stappenplan. Dit duurt meestal 30 tot 60 seconden; je kunt intussen verder op deze pagina.</span></p>
        ) : tasks.length > 0 ? (
          <>
            <button type="button" className="sn-dealbox__open" onClick={() => setOpen(true)}>
              <Route aria-hidden="true" />
              <span>Bekijk stappenplan<small>{tasks.length} stappen, van eerste contact tot opdracht</small></span>
              <ChevronRight aria-hidden="true" />
            </button>
            <div className="sn-progress" aria-hidden="true"><i style={{ width: `${Math.round((doneCount / tasks.length) * 100)}%` }} /></div>
            {waiting > 0 && (
              <div className="sn-stack sn-stack--s">
                <p className="sn-body-s sn-muted">{waiting === 1 ? "1 stap staat" : `${waiting} stappen staan`} nog niet in je planning.</p>
                <div><button type="button" className="sn-pbtn sn-pbtn--ink" onClick={place}><CalendarPlus aria-hidden="true" />Zet in je planning</button></div>
              </div>
            )}
          </>
        ) : (
          <>
            <p className="sn-body">Seinlo stelt een stappenplan voor van het eerste contact tot een getekende opdracht: wanneer je mailt, belt of langsgaat, met uitgeschreven e-mails, een belscript en tips.</p>
            <p className="sn-body-s sn-muted">Je past alles zelf aan. Seinlo verstuurt niets.</p>
          </>
        )}

        {plan && plan.warnings.length > 0 && !busy && (
          <div className="sn-notice sn-notice--warn" role="note">
            <TriangleAlert strokeWidth={2} aria-hidden="true" />
            <div>
              <p>Lees dit even na voordat je iets verstuurt:</p>
              <ul className="sn-outreach__warnings">{plan.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
            </div>
          </div>
        )}
        {error && <p className="sn-notice sn-notice--error" role="alert">{error}</p>}

        {!busy && (
          <div>
            <button type="button" className={`sn-pbtn ${plan ? "sn-pbtn--line" : "sn-pbtn--ink"}`} onClick={make} disabled={noneLeft}>
              {plan ? <RotateCcw aria-hidden="true" /> : <ListChecks aria-hidden="true" />}
              {plan ? "Nieuw stappenplan" : "Maak stappenplan"}
            </button>
          </div>
        )}
        <p className="sn-body-s sn-muted">{left}</p>
      </div>
      <DoneToast stamp={placedAt} text="De stappen staan in je planning" />
      <DoneToast stamp={doneAt} text={`Stappenplan klaar met ${tasks.length} stappen`} />
      <JourneyMap open={open} onClose={() => setOpen(false)} leadId={leadId} company={company} tasks={tasks} setTasks={setTasks} plan={plan} today={today} />
    </section>
  );
}
