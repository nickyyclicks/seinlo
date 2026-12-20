"use client";

import { useEffect, useRef, useState } from "react";
import type { Activity } from "@/lib/activity";

const H = 300, L = 36, R = 16, T = 16, B = 34;

// Benaderd and Gesprekken per week. One axis, two lines; hover shows the week's numbers.
export function ActivityChart({ weeks }: { weeks: Activity["weeks"] }) {
  const [hover, setHover] = useState<number | null>(null);
  // Drawn at the real width, so text stays 12px on every screen.
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(760);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const max = Math.max(4, ...weeks.map((w) => Math.max(w.contacted, w.meeting)));
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const x = (i: number) => L + (weeks.length === 1 ? 0 : (i * (W - L - R)) / (weeks.length - 1));
  const y = (v: number) => T + (H - T - B) * (1 - v / top);
  const line = (k: "contacted" | "meeting") => weeks.map((w, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(w[k]).toFixed(1)}`).join("");
  const area = `${line("contacted")}L${x(weeks.length - 1)},${y(0)}L${x(0)},${y(0)}Z`;
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);
  const every = Math.ceil(weeks.length / Math.max(2, Math.floor((W - L - R) / 56)));
  const last = weeks.length - 1;
  const h = hover ?? null;
  return (
    <div className="sn-chart" ref={box}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label="Benaderd en gesprekken per week" onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id="sn-chart-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--signal)" stopOpacity=".35" />
            <stop offset="1" stopColor="var(--signal)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="sn-chart__grid" />
            <text x={L - 10} y={y(t) + 4} textAnchor="end" className="sn-chart__tick">{t}</text>
          </g>
        ))}
        {weeks.map((w, i) => (i % every === 0 || i === last) && (
          <text key={w.label + i} x={x(i)} y={H - 10} textAnchor="middle" className="sn-chart__tick">{w.label}</text>
        ))}
        <path d={area} fill="url(#sn-chart-fill)" />
        <path d={line("contacted")} className="sn-chart__line sn-chart__line--a" />
        <path d={line("meeting")} className="sn-chart__line sn-chart__line--b" />
        {h != null && <line x1={x(h)} x2={x(h)} y1={T} y2={y(0)} className="sn-chart__cross" />}
        {(h == null ? [last] : [h]).map((i) => (
          <g key={i}>
            <circle cx={x(i)} cy={y(weeks[i].contacted)} r="5" className="sn-chart__dot sn-chart__dot--a" />
            <circle cx={x(i)} cy={y(weeks[i].meeting)} r="5" className="sn-chart__dot sn-chart__dot--b" />
          </g>
        ))}
        {weeks.map((w, i) => (
          <rect key={i} x={x(i) - (W - L - R) / Math.max(1, weeks.length - 1) / 2} y={T} width={(W - L - R) / Math.max(1, weeks.length - 1)} height={H - T - B}
            fill="transparent" onMouseEnter={() => setHover(i)} />
        ))}
      </svg>
      {h != null && (
        <div className="sn-chart__tip" style={{ left: `${(x(h) / W) * 100}%` }} aria-hidden="true">
          <b>Week {weeks[h].label.slice(1)}</b>
          <span><i className="sn-chart__key sn-chart__key--a" />Benaderd <b>{weeks[h].contacted}</b></span>
          <span><i className="sn-chart__key sn-chart__key--b" />Gesprekken <b>{weeks[h].meeting}</b></span>
        </div>
      )}
      <table className="sn-visually-hidden">
        <caption>Benaderd en gesprekken per week</caption>
        <thead><tr><th scope="col">Week</th><th scope="col">Benaderd</th><th scope="col">Gesprekken</th></tr></thead>
        <tbody>{weeks.map((w, i) => <tr key={i}><th scope="row">{w.label}</th><td>{w.contacted}</td><td>{w.meeting}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

function niceStep(max: number) {
  const raw = max / 4;
  const p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw) ?? 10 * p;
}
