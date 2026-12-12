"use client";

import { useState, useTransition } from "react";
import { ListChecks, RotateCcw, TriangleAlert } from "lucide-react";
import { AddTask } from "@/components/tasks/AddTask";
import { TaskItem } from "@/components/tasks/TaskItem";
import { onDayText } from "@/lib/leads-shared";
import type { PlanInfo } from "@/lib/tasks/load";
import type { Task } from "@/lib/tasks/shape";
import { generateDealPlan } from "../../task-actions";

// "Stappenplan": suggested steps from first contact to a signed deal, which people edit, plan, tick off
// and add to. Making a plan counts toward the plan's monthly number; editing steps never does.
export function DealPlan({ leadId, tasks, plan, today, allowance, blocked }: {
  leadId: string; tasks: Task[]; plan: PlanInfo; today: string;
  allowance: { left: number | null; total: number | null }; blocked: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const doneCount = tasks.filter((t) => t.doneAt).length;
  const noneLeft = allowance.left !== null && allowance.left <= 0;
  const left = allowance.left === null ? "Onbeperkt stappenplannen in je abonnement." :
    `Nog ${allowance.left} van ${allowance.total} ${allowance.total === 1 ? "stappenplan" : "stappenplannen"} deze maand. Stappen aanpassen telt niet mee.`;

  const make = () => {
    const openAi = tasks.some((t) => t.planId && !t.doneAt);
    if (openAi && !window.confirm("Een nieuw stappenplan vervangt de voorgestelde stappen die nog openstaan. Afgeronde stappen en stappen die je zelf hebt toegevoegd blijven staan. Doorgaan?")) return;
    setError(null);
    setStatus(null);
    start(async () => {
      const r = await generateDealPlan(leadId);
      if (!r.ok) setError(r.message); else setStatus(r.message ?? null);
    });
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
      <div className="sn-card sn-stack sn-deal">
        {!plan && tasks.length === 0 ? (
          <div className="sn-stack sn-stack--s">
            <p className="sn-body">
              Seinlo stelt een stappenplan voor van het eerste contact tot een getekende opdracht, afgestemd op dit bedrijf: wanneer je mailt, belt of langsgaat, met uitgeschreven e-mails en tips voor het gesprek en het voorstel.
            </p>
            <p className="sn-body-s sn-muted">Je past alles zelf aan. Seinlo verstuurt niets.</p>
          </div>
        ) : plan?.summary ? (
          <div className="sn-outreach__why">
            <h3 className="sn-outreach__label">Aanpak</h3>
            <p className="sn-body">{plan.summary}</p>
            <p className="sn-body-s sn-muted">Voorgesteld {onDayText(plan.createdAt)}.</p>
          </div>
        ) : null}

        {plan && plan.warnings.length > 0 && (
          <div className="sn-notice sn-notice--warn" role="note">
            <TriangleAlert strokeWidth={2} aria-hidden="true" />
            <div>
              <p>Lees dit even na voordat je iets verstuurt:</p>
              <ul className="sn-outreach__warnings">{plan.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
            </div>
          </div>
        )}

        {tasks.length > 0 && (
          <ol className="sn-tasks sn-tasks--plan" aria-label="Stappen">
            {tasks.map((t, i) => <TaskItem key={t.id} task={t} today={today} move={{ first: i === 0, last: i === tasks.length - 1 }} />)}
          </ol>
        )}

        {error && <p className="sn-notice sn-notice--error" role="alert">{error}</p>}
        {status && <p className="sn-notice sn-notice--ok" role="status">{status}</p>}

        <div className="sn-deal__foot">
          <AddTask leadId={leadId} defaultDay={today} />
          <button type="button" className={`sn-btn ${plan ? "sn-btn--ghost" : "sn-btn--primary"} sn-btn--small`} onClick={make} disabled={pending || noneLeft}>
            {plan ? <RotateCcw aria-hidden="true" /> : <ListChecks aria-hidden="true" />}
            {pending ? "Bezig met het plan…" : plan ? "Nieuw stappenplan" : "Maak stappenplan"}
          </button>
        </div>
        <p className="sn-body-s sn-muted" aria-live="polite">{pending ? "Dit duurt meestal 30 tot 60 seconden." : left}</p>
      </div>
    </section>
  );
}
