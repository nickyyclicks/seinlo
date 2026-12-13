import { kindLabel, type Task } from "./shape";

// A calendar file (.ics) with the planned steps, to open in Google Calendar, Outlook or Apple Agenda.
// Each step becomes an all-day item on its date. Pure code: runs in the browser.

const esc = (v: string) => v.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/[,;]/g, (m) => `\\${m}`);
const day = (d: string) => d.replace(/-/g, "");
const nextDay = (d: string) => {
  const x = new Date(`${d}T12:00:00Z`);
  x.setUTCDate(x.getUTCDate() + 1);
  return x.toISOString().slice(0, 10).replace(/-/g, "");
};

export function tasksToIcs(tasks: Task[], company: string, now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const events = tasks.filter((t) => t.dueOn && !t.doneAt).map((t) => {
    const details = [kindLabel(t.kind), t.note, t.draftBody ? `E-mail:\n${t.draftSubject ? `Onderwerp: ${t.draftSubject}\n` : ""}${t.draftBody}` : null].filter(Boolean).join("\n\n");
    return [
      "BEGIN:VEVENT", `UID:${t.id}@seinlo.com`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${day(t.dueOn!)}`, `DTEND;VALUE=DATE:${nextDay(t.dueOn!)}`,
      `SUMMARY:${esc(`${t.title} (${company})`)}`, `DESCRIPTION:${esc(details)}`, "END:VEVENT",
    ].join("\r\n");
  });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Seinlo//Stappenplan//NL", "CALSCALE:GREGORIAN", ...events, "END:VCALENDAR", ""].join("\r\n");
}

export function downloadIcs(tasks: Task[], company: string) {
  const blob = new Blob([tasksToIcs(tasks, company)], { type: "text/calendar;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `stappenplan-${company.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "lead"}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
