import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AddTask } from "@/components/tasks/AddTask";
import { TaskItem } from "@/components/tasks/TaskItem";
import { BUCKETS, bucketOf, monthGrid, type Task } from "@/lib/tasks/shape";

const DOW = ["ma", "di", "wo", "do", "vr", "za", "zo"];

function shiftMonth(month: string, n: number) {
  const d = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1 + n, 1, 12));
  return d.toISOString().slice(0, 7);
}
const monthName = (month: string) =>
  new Intl.DateTimeFormat("nl-NL", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-15T12:00:00Z`));

// Planning: everything to do, from deal plans and from tasks people add themselves. On the left the
// to-do list by urgency, on the right a month calendar. Seinlo does not send or book anything.
export function PlanningView({ tasks, today, month }: { tasks: Task[]; today: string; month: string }) {
  const open = tasks.filter((t) => !t.doneAt);
  const groups = BUCKETS.map((b) => ({ ...b, tasks: open.filter((t) => bucketOf(t.dueOn, today) === b.id) })).filter((g) => g.tasks.length);
  const recentDone = tasks.filter((t) => t.doneAt).sort((a, b) => b.doneAt!.localeCompare(a.doneAt!)).slice(0, 10);
  const byDay = new Map<string, Task[]>();
  for (const t of tasks) if (t.dueOn) byDay.set(t.dueOn, [...(byDay.get(t.dueOn) ?? []), t]);
  const days = monthGrid(month);

  return (
    <div className="sn-wide sn-stack">
      <header className="sn-today__head">
        <h1 className="sn-display-l">Planning</h1>
        <p className="sn-body sn-muted">
          {open.length === 0 ? "Je hebt niets openstaan." : `${open.length} ${open.length === 1 ? "taak staat" : "taken staan"} open.`} Stappen uit je stappenplannen komen hier vanzelf bij.
        </p>
      </header>

      <div className="sn-planning">
        <section className="sn-card sn-stack" aria-labelledby="h-todo">
          <div className="sn-section"><h2 id="h-todo" className="sn-section__title">Te doen</h2></div>
          {groups.length === 0 ? (
            <div className="sn-empty">
              <p className="sn-empty__title">Alles is gedaan</p>
              <p className="sn-empty__text">Maak op de pagina van een lead een stappenplan, of zet hieronder zelf een taak in je planning.</p>
            </div>
          ) : groups.map((g) => (
            <div key={g.id} className="sn-planning__group">
              <h3 className={`sn-planning__grouptitle${g.id === "late" ? " sn-planning__grouptitle--late" : ""}`}>
                {g.label} <span className="sn-muted">{g.tasks.length}</span>
              </h3>
              <ul className="sn-tasks">{g.tasks.map((t) => <TaskItem key={t.id} task={t} today={today} showLead />)}</ul>
            </div>
          ))}
          <AddTask leadId={null} defaultDay={today} label="Taak toevoegen" />
          {recentDone.length > 0 && (
            <details className="sn-sources">
              <summary>Onlangs gedaan ({recentDone.length})</summary>
              <ul className="sn-tasks">{recentDone.map((t) => <TaskItem key={t.id} task={t} today={today} showLead />)}</ul>
            </details>
          )}
        </section>

        <section className="sn-card" aria-labelledby="h-cal">
          <div className="sn-cal__head">
            <h2 id="h-cal" className="sn-cal__month">{monthName(month)}</h2>
            <div className="sn-cal__nav">
              <Link className="sn-iconbtn" href={`/app/planning?maand=${shiftMonth(month, -1)}`} aria-label="Vorige maand"><ChevronLeft aria-hidden="true" /></Link>
              {month !== today.slice(0, 7) && <Link className="sn-btn sn-btn--ghost sn-btn--small" href="/app/planning">Vandaag</Link>}
              <Link className="sn-iconbtn" href={`/app/planning?maand=${shiftMonth(month, 1)}`} aria-label="Volgende maand"><ChevronRight aria-hidden="true" /></Link>
            </div>
          </div>
          <div className="sn-cal__grid" role="grid" aria-labelledby="h-cal">
            <div role="row" style={{ display: "contents" }}>
              {DOW.map((d) => <div key={d} role="columnheader" className="sn-cal__dow">{d}</div>)}
            </div>
            {Array.from({ length: days.length / 7 }, (_, w) => (
              <div key={w} role="row" style={{ display: "contents" }}>
                {days.slice(w * 7, w * 7 + 7).map((day) => {
                  const items = byDay.get(day) ?? [];
                  const cls = ["sn-cal__day", day.slice(0, 7) !== month && "sn-cal__day--other", day === today && "sn-cal__day--today"].filter(Boolean).join(" ");
                  const label = new Intl.DateTimeFormat("nl-NL", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));
                  return (
                    <div key={day} role="gridcell" className={cls} aria-label={`${label}${items.length ? `, ${items.length} ${items.length === 1 ? "taak" : "taken"}` : ""}`}>
                      <span className="sn-cal__date" aria-hidden="true">{Number(day.slice(8))}</span>
                      {items.slice(0, 3).map((t) => {
                        const c = `sn-cal__item${t.doneAt ? " sn-cal__item--done" : !t.doneAt && day < today ? " sn-cal__item--late" : ""}`;
                        const text = t.companyName ? `${t.companyName}: ${t.title}` : t.title;
                        return t.leadId
                          ? <Link key={t.id} className={c} href={`/app/leads/${t.leadId}#task-${t.id}`} title={text}>{text}</Link>
                          : <span key={t.id} className={c} title={text}>{text}</span>;
                      })}
                      {items.length > 3 && <span className="sn-cal__more">+{items.length - 3} meer</span>}
                      {items.length > 0 && <span className="sn-cal__count" aria-hidden="true">{items.length}</span>}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
