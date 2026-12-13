import Link from "next/link";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { AddTask } from "@/components/tasks/AddTask";
import { TaskItem } from "@/components/tasks/TaskItem";
import { Agenda, KIND_LOOK } from "@/components/Agenda";
import { SignalTile } from "@/components/Pieces";
import { euros } from "@/lib/dashboard";
import { STATUS_LABELS, STATUS_PILLS, type LeadListItem, type LeadStatus } from "@/lib/leads-shared";
import { addDays, type Task } from "@/lib/tasks/shape";
import { MonthView } from "./MonthView";

const STAGES: { id: LeadStatus; bar: string }[] = [
  { id: "new", bar: "var(--signal)" },
  { id: "saved", bar: "var(--beacon)" },
  { id: "contacted", bar: "var(--sun)" },
  { id: "meeting", bar: "var(--rose)" },
  { id: "won", bar: "var(--mint)" },
];
const DOW = ["ma", "di", "wo", "do", "vr", "za", "zo"];
const fmt = (day: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("nl-NL", { ...o, timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));

type Props = { tasks: Task[]; leads: LeadListItem[]; today: string; month: string; week: string; view: "week" | "month" };

// Planning: the pipeline as coloured bars, then a week calendar with one row per lead, grouped by stage.
// The month view shows the to-do list and a month calendar. Seinlo does not send or book anything.
export function PlanningView({ tasks, leads, today, month, week, view }: Props) {
  const counts = STAGES.map((s) => ({ ...s, n: leads.filter((l) => l.status === s.id).length }));
  const openLeads = leads.filter((l) => !["won", "lost"].includes(l.status));
  const openValue = openLeads.reduce((sum, l) => sum + (l.dealValueCents ?? 0), 0);
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const end = days[6];
  const range = `${fmt(week, { day: "numeric", month: week.slice(5, 7) === end.slice(5, 7) ? undefined : "long" })} tot ${fmt(end, { day: "numeric", month: "long" })}`;

  return (
    <>
      <div className="sn-head">
        <div className="sn-head__text">
          <h1 className="sn-h1">Planning</h1>
          <p className="sn-sub">Je pijplijn en je agenda in één overzicht. Stappen uit je stappenplannen komen hier vanzelf bij.</p>
        </div>
        <div className="sn-head__actions">
          <nav className="sn-segs" aria-label="Weergave">
            <Link className="sn-segs__a" href="/app/planning" aria-selected={view === "week"}>Week</Link>
            <Link className="sn-segs__a" href="/app/planning?weergave=maand" aria-selected={view === "month"}>Maand</Link>
          </nav>
          {view === "week" && (
            <div className="sn-fld sn-weeknav">
              <Link href={`/app/planning?week=${addDays(week, -7)}`} aria-label="Vorige week"><ChevronLeft aria-hidden="true" /></Link>
              <b>{range}</b>
              <Link href={`/app/planning?week=${addDays(week, 7)}`} aria-label="Volgende week"><ChevronRight aria-hidden="true" /></Link>
            </div>
          )}
        </div>
      </div>

      <section className="sn-bx sn-pipe" aria-label="Pijplijn">
        <div className="sn-pipe__sum">
          <p className="sn-kicker">Pijplijn</p>
          <p className="sn-pipe__total">{openLeads.length} {openLeads.length === 1 ? "lead" : "leads"}{openValue > 0 ? `, ${euros(openValue)} open` : ""}</p>
        </div>
        <div className="sn-pipe__bars">
          {counts.map((s) => (
            <Link key={s.id} href={`/app/leads?status=${s.id}`} className="sn-pipe__stage" style={{ flexGrow: Math.max(1, s.n) }}>
              <span className="sn-pipe__bar" style={{ background: s.bar }} aria-hidden="true" />
              <span className="sn-pipe__lab">{STATUS_LABELS[s.id]}<b>{s.n}</b></span>
            </Link>
          ))}
        </div>
      </section>

      {view === "month" ? <MonthView tasks={tasks} today={today} month={month} leads={openLeads.map((l) => ({ id: l.id, name: l.name }))} /> : <Week tasks={tasks} leads={leads} today={today} days={days} />}
    </>
  );
}

function Week({ tasks, leads, today, days }: { tasks: Task[]; leads: LeadListItem[]; today: string; days: string[] }) {
  const inWeek = tasks.filter((t) => t.dueOn && t.dueOn >= days[0] && t.dueOn <= days[6]);
  const late = tasks.filter((t) => !t.doneAt && t.dueOn && t.dueOn < today && t.dueOn < days[0]);
  const byLead = new Map<string, Task[]>();
  for (const t of inWeek) byLead.set(t.leadId ?? "", [...(byLead.get(t.leadId ?? "") ?? []), t]);
  const leadById = new Map(leads.map((l) => [l.id, l]));
  const groups = STAGES.concat({ id: "lost", bar: "" }).map((s) => ({
    stage: s.id,
    rows: [...byLead.keys()].filter((id) => id && leadById.get(id)?.status === s.id).map((id) => leadById.get(id)!),
  })).filter((g) => g.rows.length);
  const free = byLead.get("") ?? [];

  return (
    <>
      {late.length > 0 && (
        <section className="sn-bx" aria-labelledby="h-late">
          <div className="sn-bx__head"><h2 id="h-late" className="sn-bx__title">Te laat</h2><span className="sn-st sn-st--rose">{late.length}</span></div>
          <ul className="sn-tasks">{late.slice(0, 5).map((t) => <TaskItem key={t.id} task={t} today={today} showLead />)}</ul>
        </section>
      )}
      <section className="sn-bx" aria-label="Deze week">
        {/* Phones: the week as a simple list, so nothing needs sideways scrolling. */}
        {inWeek.length > 0 && <div className="sn-wk-list"><Agenda tasks={[...inWeek].sort((a, b) => (a.dueOn ?? "").localeCompare(b.dueOn ?? ""))} today={today} /></div>}
        <div className="sn-tblwrap sn-wk-grid">
          <div className="sn-wk" aria-label="Acties per lead en per dag">
            <div className="dh sn-wk__corner">Lead en fase</div>
            {days.map((d, i) => (
              <div key={d} className={`dh${d === today ? " today" : ""}`}>{DOW[i]}<b>{Number(d.slice(8))}</b></div>
            ))}
            {groups.map((g) => (
              <Rows key={g.stage} label={<><span className={STATUS_PILLS[g.stage]}>{STATUS_LABELS[g.stage]}</span> {g.rows.length} {g.rows.length === 1 ? "lead" : "leads"}</>}>
                {g.rows.map((l) => <Row key={l.id} name={l.name} href={`/app/leads/${l.id}`} tile={<SignalTile type={l.signals[0]} />} tasks={byLead.get(l.id) ?? []} days={days} today={today} />)}
              </Rows>
            ))}
            {free.length > 0 && (
              <Rows label={<span className="sn-st sn-st--grey">Zonder lead</span>}>
                <Row name="Eigen taken" tile={<SignalTile type={undefined} />} tasks={free} days={days} today={today} />
              </Rows>
            )}
          </div>
        </div>
        {inWeek.length === 0 && <p className="sn-empty-row">Geen acties in deze week. Maak op de pagina van een lead een stappenplan, of zet hieronder zelf een taak in je planning.</p>}
        <div className="sn-foot"><AddTask key={days[0]} leadId={null} defaultDay={days.includes(today) ? today : days[0] > today ? days[0] : today} label="Nieuwe actie" leads={leads.filter((l) => !["won", "lost"].includes(l.status)).map((l) => ({ id: l.id, name: l.name }))} /></div>
      </section>
    </>
  );
}

function Rows({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
  return (<><div className="grp">{label}</div>{children}</>);
}

function Row({ name, href, tile, tasks, days, today }: { name: string; href?: string; tile: React.ReactNode; tasks: Task[]; days: string[]; today: string }) {
  return (
    <>
      <div className="lead">{tile}{href ? <Link href={href} className="sn-wk__name">{name}</Link> : <b className="sn-wk__name">{name}</b>}</div>
      {days.map((d) => (
        <div key={d} className={d === today ? "today" : undefined}>
          {tasks.filter((t) => t.dueOn === d).map((t) => {
            const { Icon, tone } = KIND_LOOK[t.kind];
            const cls = `sn-ev sn-ev--${t.doneAt ? "done" : tone}`;
            const inner = <>{t.doneAt ? <Check aria-hidden="true" /> : <Icon aria-hidden="true" />}<span className="sn-ev__t">{t.title}</span></>;
            return t.leadId
              ? <Link key={t.id} href={`/app/leads/${t.leadId}#task-${t.id}`} className={cls} title={t.title}>{inner}</Link>
              : <span key={t.id} className={cls} title={t.title}>{inner}</span>;
          })}
        </div>
      ))}
    </>
  );
}
