const A = require("../.build/lib/activity.js");
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log(c ? "PASS" : "FAIL", m); };
const now = new Date("2026-12-20T12:00:00Z");
const ago = (d) => new Date(now.getTime() - d * 864e5).toISOString();
const ev = [
  { lead_id: "a", to_value: "contacted", created_at: ago(1) },
  { lead_id: "a", to_value: "contacted", created_at: ago(2) }, // same lead twice counts once
  { lead_id: "b", to_value: "contacted", created_at: ago(20) },
  { lead_id: "b", to_value: "meeting", created_at: ago(10) },
  { lead_id: "c", to_value: "won", created_at: ago(3) },
  { lead_id: "d", to_value: "contacted", created_at: ago(40) }, // previous month window
  { lead_id: "e", to_value: "saved", created_at: ago(1) }, // not counted
  { lead_id: "f", to_value: "contacted", created_at: ago(-2) }, // future: ignored
];
const m = A.activity(ev, "maand", now);
ok(m.weeks.length === 5, "maand has 5 weeks");
ok(m.now.contacted === 2 && m.now.meeting === 1 && m.now.won === 1, "counts distinct leads in the period");
ok(m.before.contacted === 1, "previous period counted separately");
ok(m.weeks[4].contacted === 1 && m.weeks[4].label === "w51", "last week holds the recent move, labelled with the ISO week");
ok(m.weeks.reduce((n, w) => n + w.meeting, 0) === 1, "meeting appears in one week");
ok(A.activity(ev, "kwartaal", now).weeks.length === 13 && A.activity([], "jaar", now).weeks.length === 52, "kwartaal 13, jaar 52 weeks");
ok(A.toPeriod("jaar") === "jaar" && A.toPeriod("x") === "kwartaal" && A.toPeriod(undefined) === "kwartaal", "unknown period falls back to kwartaal");
ok(A.isoWeek(new Date("2026-01-01T12:00:00Z")) === 1 && A.isoWeek(new Date("2027-01-01T12:00:00Z")) === 53, "ISO week numbers");
process.exitCode = fails ? 1 : 0;
