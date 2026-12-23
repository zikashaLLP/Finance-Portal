import { useState } from "react";
import { Download, Printer } from "lucide-react";
import { cn, formatDate, todayISO } from "@/lib/utils";
import { DateField } from "@/modules/gold/components/fields";

/* ── date range ── */
export interface Range { from: string; to: string }
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export function presetRange(key: Preset): Range {
  const t = new Date();
  if (key === "today") return { from: iso(t), to: iso(t) };
  if (key === "month") return { from: iso(new Date(t.getFullYear(), t.getMonth(), 1)), to: iso(t) };
  if (key === "last") return { from: iso(new Date(t.getFullYear(), t.getMonth() - 1, 1)), to: iso(new Date(t.getFullYear(), t.getMonth(), 0)) };
  if (key === "year") return { from: iso(new Date(t.getFullYear(), 0, 1)), to: iso(t) };
  return { from: "2000-01-01", to: iso(t) };
}
type Preset = "today" | "month" | "last" | "year" | "all";
const PRESETS: [Preset, string][] = [["today", "Today"], ["month", "This month"], ["last", "Last month"], ["year", "This year"], ["all", "All time"]];
export const dayBefore = (d: string) => { const x = new Date(`${d}T12:00:00`); x.setDate(x.getDate() - 1); return iso(x); };
export const inRange = (d: string, r: Range) => d >= r.from && d <= r.to;
export function useRange(start: Preset = "year") { return useState<Range>(() => presetRange(start)); }

/* ── formatting shared by reports ── */
export const g3 = (n: number) => `${(Math.round(n * 1000) / 1000).toFixed(3)} g`;
export const ct3 = (n: number) => `${(Math.round(n * 1000) / 1000).toFixed(3)} ct`;
export const rupees = (n: number) => "₹" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Math.round(n));

/* ── tables ── */
export interface Section { title: string; head: string[]; rows: string[][]; foot?: string[]; empty?: string; right?: number[] }

function toCsv(title: string, range: Range, sections: Section[]) {
  const q = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const lines = [[title], [`${formatDate(range.from)} to ${formatDate(range.to)}`], []];
  for (const s of sections) lines.push([s.title], s.head, ...s.rows, ...(s.foot ? [s.foot] : []), []);
  return lines.map((l) => l.map(q).join(",")).join("\n");
}

export default function ReportShell({ title, description, range, onRange, filters, tiles, sections, note }: {
  title: string; description: string; range: Range; onRange: (r: Range) => void;
  filters?: React.ReactNode; tiles: { label: string; value: string; sub?: string }[]; sections: Section[]; note?: string;
}) {
  const active = PRESETS.find(([k]) => { const r = presetRange(k); return r.from === range.from && r.to === range.to; })?.[0];
  function exportCsv() {
    const blob = new Blob(["﻿" + toCsv(title, range, sections)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `${title.toLowerCase().replace(/\s+/g, "-")}-${range.from}-to-${range.to}.csv`; a.click();
    URL.revokeObjectURL(a.href);
  }
  return (
    <div className="h-full overflow-y-auto no-scrollbar px-8 pt-6 pb-10 space-y-5 print-area">
      <div className="flex items-start gap-3 flex-wrap">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold leading-tight">{title}</h2>
          <p className="text-xs text-muted-foreground">{description} · {formatDate(range.from)} to {formatDate(range.to)}</p>
        </div>
        <div className="ml-auto flex gap-2 print:hidden">
          <button onClick={exportCsv} className="flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-border bg-card text-sm font-medium hover:bg-muted"><Download className="h-4 w-4" /> Export CSV</button>
          <button onClick={() => window.print()} className="flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-border bg-card text-sm font-medium hover:bg-muted"><Printer className="h-4 w-4" /> Print</button>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap rounded-2xl border border-border bg-card px-4 py-3 print:hidden">
        <div className="flex items-center gap-1 bg-zinc-100 rounded-lg p-1">
          {PRESETS.map(([k, label]) => (
            <button key={k} onClick={() => onRange(presetRange(k))}
              className={cn("px-3 py-1.5 rounded-md text-xs font-semibold transition-colors", active === k ? "bg-white shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}>{label}</button>
          ))}
        </div>
        <span className="text-xs text-muted-foreground ml-2">From</span>
        <div className="w-[160px]"><DateField value={range.from} onChange={(from) => onRange({ from, to: from > range.to ? from : range.to })} max={todayISO()} /></div>
        <span className="text-xs text-muted-foreground">To</span>
        <div className="w-[160px]"><DateField value={range.to} onChange={(to) => onRange({ from: to < range.from ? to : range.from, to })} max={todayISO()} /></div>
        {filters}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-2xl border border-border bg-card px-4 py-3.5">
            <p className="text-xs text-muted-foreground">{t.label}</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">{t.value}</p>
            {t.sub && <p className="text-[11px] text-muted-foreground tabular-nums">{t.sub}</p>}
          </div>
        ))}
      </div>

      {sections.map((s) => (
        <section key={s.title} className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden break-inside-avoid">
          <h3 className="px-5 py-3 border-b border-border text-sm font-semibold">{s.title}</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead><tr className="bg-zinc-50 border-b border-border">
                {s.head.map((h, i) => <th key={h} className={cn("px-4 first:pl-5 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap", s.right?.includes(i) ? "text-right" : "text-left")}>{h}</th>)}
              </tr></thead>
              <tbody>
                {s.rows.map((r, n) => (
                  <tr key={n} className="border-b border-border last:border-0 hover:bg-zinc-50/60">
                    {r.map((c, i) => <td key={i} className={cn("px-4 first:pl-5 py-2.5 whitespace-nowrap", s.right?.includes(i) ? "text-right" : "", i === 0 && "font-medium")}>{c}</td>)}
                  </tr>
                ))}
                {!s.rows.length && <tr><td colSpan={s.head.length} className="px-5 py-8 text-center text-sm text-muted-foreground">{s.empty ?? "Nothing in this date range."}</td></tr>}
              </tbody>
              {s.foot && s.rows.length > 0 && (
                <tfoot><tr className="border-t-2 border-border bg-zinc-50 font-semibold">
                  {s.foot.map((c, i) => <td key={i} className={cn("px-4 first:pl-5 py-2.5 whitespace-nowrap", s.right?.includes(i) ? "text-right" : "")}>{c}</td>)}
                </tr></tfoot>
              )}
            </table>
          </div>
        </section>
      ))}
      {note && <p className="text-[11px] text-muted-foreground">{note}</p>}
    </div>
  );
}

/** Small dropdown filter for the toolbar. */
export function FilterSelect<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <label className="flex items-center gap-1.5 text-xs text-muted-foreground ml-2">
      {label}
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)}
        className="h-9 rounded-lg border border-zinc-200 bg-zinc-50 px-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-foreground/10">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}
