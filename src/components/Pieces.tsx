// Small pieces of the version 4 design, used on many pages. No state: safe in server and client components.
import { SIGNAL_LABELS, type SignalType } from "@/components/SignalBadge";
import { STATUS_LABELS, STATUS_PILLS, type LeadStatus } from "@/lib/leads-shared";

// The signal's own shape, as a small inline mark.
export const Shape = ({ type }: { type: SignalType }) => <span className={`sn-sh sn-sh--${type}`} aria-hidden="true" />;

// Shape plus word in the signal's pastel.
export function SignalPill({ type, label }: { type: SignalType; label?: string }) {
  return <span className={`sn-sig sn-sig--${type}`}><Shape type={type} />{label ?? SIGNAL_LABELS[type]}</span>;
}

// Square tile with the shape of the lead's first signal, in front of a company name.
export function SignalTile({ type }: { type: SignalType | undefined }) {
  return <span className={`sn-tile${type ? ` sn-tile--${type}` : ""}`} aria-hidden="true">{type && <Shape type={type} />}</span>;
}

// Company name with a line below it (place or website).
export function Company({ type, name, sub }: { type: SignalType | undefined; name: string; sub?: string | null }) {
  return (
    <span className="sn-co">
      <SignalTile type={type} />
      <span style={{ minWidth: 0 }}><b>{name}</b>{sub && <small>{sub}</small>}</span>
    </span>
  );
}

// Match score: three dots lit by score (80+ = 3, 65 to 79 = 2, lower = 1) and the number.
export function Dots({ score }: { score: number }) {
  const level = score >= 80 ? 3 : score >= 65 ? 2 : 1;
  return (
    <span className="sn-dots" data-l={level} aria-label={`Match ${score} van 100`}>
      <span aria-hidden="true"><i /><i /><i /></span>
      <span aria-hidden="true">{score}</span>
    </span>
  );
}

export const StatusPill = ({ status }: { status: LeadStatus }) => <span className={STATUS_PILLS[status]}>{STATUS_LABELS[status]}</span>;

// Initials of a name, at most two letters.
export function initialsOf(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}
