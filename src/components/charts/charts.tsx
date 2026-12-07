"use client";
import { useState } from "react";
import { cn } from "@/lib/utils";

export interface Slice { label: string; value: number; color: string }

export function Donut({ data, size = 156, thickness = 20, center, sub }: { data: Slice[]; size?: number; thickness?: number; center?: string; sub?: string }) {
  const total = data.reduce((a, b) => a + b.value, 0);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Breakdown: ${data.map((d) => `${d.label} ${d.value}`).join(", ")}`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-sage-soft)" strokeWidth={thickness} />
      {total > 0 && data.filter((d) => d.value > 0).map((d) => {
        const len = (d.value / total) * c;
        const el = (
          <circle key={d.label} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={d.color} strokeWidth={thickness}
            strokeDasharray={`${Math.max(0, len - 2)} ${c - Math.max(0, len - 2)}`} strokeDashoffset={-acc} transform={`rotate(-90 ${size / 2} ${size / 2})`}>
            <title>{`${d.label}: ${d.value.toFixed(0)}`}</title>
          </circle>
        );
        acc += len;
        return el;
      })}
      {center && <text x="50%" y={sub ? "47%" : "52%"} textAnchor="middle" className="fill-ink font-display text-xl font-bold">{center}</text>}
      {sub && <text x="50%" y="62%" textAnchor="middle" className="fill-muted text-[10px] uppercase tracking-wider">{sub}</text>}
    </svg>
  );
}

export interface Bar { label: string; values: { value: number; color: string; name?: string }[]; highlight?: boolean }
export function BarChart({ data, height = 160, format = (n: number) => String(Math.round(n)), max: forcedMax, goal }: { data: Bar[]; height?: number; format?: (n: number) => string; max?: number; goal?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = forcedMax ?? Math.max(1, goal ?? 0, ...data.map((d) => d.values.reduce((a, b) => a + b.value, 0)));
  const W = 100 / Math.max(1, data.length);
  const pad = 22;
  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" width="100%" height={height} role="img" aria-label="Bar chart">
        {[0.5, 1].map((t) => <line key={t} x1="0" x2="100" y1={(height - pad) * (1 - t)} y2={(height - pad) * (1 - t)} stroke="var(--color-line)" strokeWidth="0.4" vectorEffect="non-scaling-stroke" />)}
        {data.map((d, i) => {
          let y = height - pad;
          return (
            <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={i * W} y={0} width={W} height={height - pad} fill="transparent" />
              {d.values.map((v, j) => {
                const h = (v.value / max) * (height - pad - 4);
                y -= h;
                return h > 0 ? <rect key={j} x={i * W + W * 0.22} y={y} width={W * 0.56} height={h} rx="0.6" fill={v.color} opacity={hover === null || hover === i ? 1 : 0.55} /> : null;
              })}
            </g>
          );
        })}
        {goal !== undefined && <line x1="0" x2="100" y1={(height - pad) * (1 - goal / max)} y2={(height - pad) * (1 - goal / max)} stroke="var(--color-terracotta-deep)" strokeDasharray="3 2" strokeWidth="1" vectorEffect="non-scaling-stroke" />}
      </svg>
      <div className="flex" style={{ marginTop: -pad + 6 }}>
        {data.map((d, i) => <span key={i} className={cn("flex-1 truncate text-center text-[11px]", d.highlight ? "font-semibold text-ink" : "text-muted")}>{d.label}</span>)}
      </div>
      {hover !== null && (
        <div className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-md bg-ink px-2 py-1 text-xs text-ivory shadow" style={{ left: `${(hover + 0.5) * W}%` }}>
          <div className="font-semibold">{data[hover].label}</div>
          {data[hover].values.map((v, k) => <div key={k} className="tnum">{v.name ? `${v.name}: ` : ""}{format(v.value)}</div>)}
        </div>
      )}
    </div>
  );
}

export function LineChart({ points, height = 120, color = "var(--color-forest)", format = (n: number) => String(Math.round(n)) }: { points: { label: string; value: number }[]; height?: number; color?: string; format?: (n: number) => string }) {
  const [hover, setHover] = useState<number | null>(null);
  if (points.length < 2) return null;
  const max = Math.max(1, ...points.map((p) => p.value));
  const min = Math.min(0, ...points.map((p) => p.value));
  const x = (i: number) => (i / (points.length - 1)) * 100;
  const y = (v: number) => height - 18 - ((v - min) / (max - min || 1)) * (height - 30);
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.value)}`).join(" ");
  return (
    <div className="relative">
      <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" width="100%" height={height} role="img" aria-label="Trend chart">
        <path d={`${path} L100,${height - 18} L0,${height - 18} Z`} fill={color} opacity="0.08" />
        <path d={path} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        {points.map((p, i) => <rect key={i} x={x(i) - 50 / points.length} y="0" width={100 / points.length} height={height} fill="transparent" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} />)}
      </svg>
      <div className="flex justify-between text-[11px] text-muted">{[0, Math.floor(points.length / 2), points.length - 1].map((i) => <span key={i}>{points[i].label}</span>)}</div>
      {hover !== null && <div className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-md bg-ink px-2 py-1 text-xs text-ivory" style={{ left: `${x(hover)}%` }}>{points[hover].label}: {format(points[hover].value)}</div>}
    </div>
  );
}

export function Radar({ axes, size = 260 }: { axes: { label: string; value: number | null; color: string }[]; size?: number }) {
  const cx = size / 2, cy = size / 2, R = size / 2 - 38;
  const n = axes.length;
  const pt = (i: number, v: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return [cx + Math.cos(a) * R * (v / 100), cy + Math.sin(a) * R * (v / 100)];
  };
  const poly = axes.map((a, i) => pt(i, a.value ?? 0).join(",")).join(" ");
  return (
    <svg width="100%" viewBox={`0 0 ${size} ${size}`} style={{ maxWidth: size }} role="img" aria-label={`Life balance: ${axes.map((a) => `${a.label} ${a.value ?? "no data"}`).join(", ")}`}>
      {[25, 50, 75, 100].map((l) => <polygon key={l} points={axes.map((_, i) => pt(i, l).join(",")).join(" ")} fill="none" stroke="var(--color-line)" />)}
      {axes.map((_, i) => <line key={i} x1={cx} y1={cy} x2={pt(i, 100)[0]} y2={pt(i, 100)[1]} stroke="var(--color-line)" />)}
      <polygon points={poly} fill="var(--color-forest)" fillOpacity="0.16" stroke="var(--color-forest)" strokeWidth="2" strokeLinejoin="round" />
      {axes.map((a, i) => {
        const [x, y] = pt(i, a.value ?? 0);
        const [lx, ly] = pt(i, 128);
        return (
          <g key={a.label}>
            <circle cx={x} cy={y} r="4" fill={a.value === null ? "var(--color-paper)" : a.color} stroke={a.color} strokeWidth="2" />
            <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" className="fill-ink text-[11px] font-semibold">{a.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function Ring({ value, size = 64, stroke = 7, color = "var(--color-forest)", label }: { value: number; size?: number; stroke?: number; color?: string; label?: string }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${Math.round(value)} percent`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-sage)" strokeWidth={stroke} opacity={0.6} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(100, value) / 100)} className="transition-all duration-700" />
      </svg>
      <span className="tnum absolute inset-0 flex items-center justify-center font-display text-sm font-bold">{label ?? `${Math.round(value)}%`}</span>
    </div>
  );
}

export function Heat({ days, color = "var(--color-forest)" }: { days: { date: string; on: boolean; muted?: boolean }[]; color?: string }) {
  return (
    <div className="grid grid-flow-col grid-rows-7 justify-start gap-[3px]" role="img" aria-label="Completion calendar">
      {days.map((d) => (
        <div key={d.date} title={d.date} className="h-3.5 w-3.5 rounded-[3px]" style={{ background: d.on ? color : d.muted ? "transparent" : "var(--color-sage)", opacity: d.on ? 1 : d.muted ? 1 : 0.55, border: d.muted ? "1px dashed var(--color-line-strong)" : undefined }} />
      ))}
    </div>
  );
}
