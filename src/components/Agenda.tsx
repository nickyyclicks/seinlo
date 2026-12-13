import Link from "next/link";
import { CalendarClock, FileText, Mail, MapPin, MessageSquare, Phone, Users } from "lucide-react";
import { addDays, type Task, type TaskKind } from "@/lib/tasks/shape";

// Icon and colour per kind of task, shared by Vandaag, the lead page and Planning.
export const KIND_LOOK: Record<TaskKind, { Icon: typeof Mail; tone: string }> = {
  email: { Icon: Mail, tone: "mail" },
  call: { Icon: Phone, tone: "call" },
  linkedin: { Icon: MessageSquare, tone: "mail" },
  meeting: { Icon: Users, tone: "meet" },
  proposal: { Icon: FileText, tone: "due" },
  visit: { Icon: MapPin, tone: "visit" },
  other: { Icon: CalendarClock, tone: "due" },
};

const DOW = ["zo", "ma", "di", "wo", "do", "vr", "za"];
const short = (day: string) => {
  const d = new Date(`${day}T12:00:00Z`);
  return { dow: DOW[d.getUTCDay()], date: new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "short", timeZone: "UTC" }).format(d).replace(".", "") };
};

// When a task is due, as a coloured pill.
export function DuePill({ task, today }: { task: Task; today: string }) {
  if (task.doneAt) return <span className="sn-st sn-st--mint">Klaar</span>;
  if (!task.dueOn) return <span className="sn-st sn-st--grey">Nog plannen</span>;
  if (task.dueOn < today) return <span className="sn-st sn-st--rose">Te laat</span>;
  if (task.dueOn === today) return <span className="sn-st sn-st--blue">Vandaag</span>;
  if (task.dueOn === addDays(today, 1)) return <span className="sn-st sn-st--sun">Morgen</span>;
  return <span className="sn-st sn-st--grey">Gepland</span>;
}

// A list of tasks: day, icon, what and for whom, and when.
export function Agenda({ tasks, today, showLead = true }: { tasks: Task[]; today: string; showLead?: boolean }) {
  return (
    <ul className="sn-agenda" role="list">
      {tasks.map((t) => {
        const { Icon, tone } = KIND_LOOK[t.kind];
        const when = t.dueOn ? short(t.dueOn) : null;
        const sub = showLead ? (t.companyName ?? "Zonder lead") : null;
        return (
          <li key={t.id} className="sn-ag">
            <span className="sn-ag__t">{when ? <>{when.date}<small>{when.dow}</small></> : <small>Geen datum</small>}</span>
            <span className="sn-hz" style={{ minWidth: 0 }}>
              <span className={`sn-task__icon sn-task__icon--${tone === "due" ? "doc" : tone}`} aria-hidden="true"><Icon /></span>
              <span style={{ minWidth: 0 }}>
                <b className="sn-ag__title">{t.title}</b>
                {sub && (t.leadId ? <Link href={`/app/leads/${t.leadId}`} className="m sn-ag__lead">{sub}</Link> : <span className="m">{sub}</span>)}
              </span>
            </span>
            <DuePill task={t} today={today} />
          </li>
        );
      })}
    </ul>
  );
}
