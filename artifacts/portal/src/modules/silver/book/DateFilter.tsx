import { useState } from "react";
import { endOfMonth, format, startOfMonth, subDays, subMonths } from "date-fns";
import { CalendarDays, Check, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn, formatDate, todayISO } from "@/lib/utils";
import { DateField } from "@/modules/gold/components/fields";

/** ISO dates, both included. Empty means open on that side. */
export interface DateRange { from: string; to: string; label?: string }
export const ALL_DATES: DateRange = { from: "", to: "" };
export const inRange = (date: string, r: DateRange) => (!r.from || date >= r.from) && (!r.to || date <= r.to);

const iso = (d: Date) => format(d, "yyyy-MM-dd");
const PRESETS: { label: string; range: () => DateRange }[] = [
  { label: "Today", range: () => ({ from: todayISO(), to: todayISO() }) },
  { label: "Yesterday", range: () => { const y = iso(subDays(new Date(), 1)); return { from: y, to: y }; } },
  { label: "Last 7 days", range: () => ({ from: iso(subDays(new Date(), 6)), to: todayISO() }) },
  { label: "This month", range: () => ({ from: iso(startOfMonth(new Date())), to: todayISO() }) },
  { label: "Last month", range: () => { const m = subMonths(new Date(), 1); return { from: iso(startOfMonth(m)), to: iso(endOfMonth(m)) }; } },
];

function nameOf(r: DateRange) {
  if (r.label) return r.label;
  if (r.from && r.to) return r.from === r.to ? formatDate(r.from) : `${formatDate(r.from)} – ${formatDate(r.to)}`;
  if (r.from) return `From ${formatDate(r.from)}`;
  return r.to ? `Up to ${formatDate(r.to)}` : "All dates";
}

export function DateFilter({ value, onChange }: { value: DateRange; onChange: (r: DateRange) => void }) {
  const [open, setOpen] = useState(false);
  const on = !!(value.from || value.to);
  return (
    <div className={cn("flex items-center h-9 rounded-lg border bg-card text-sm", on ? "border-foreground" : "border-border")}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button type="button" aria-label={`Filter by date: ${nameOf(value)}`} className={cn("flex items-center gap-2 h-full pl-3 whitespace-nowrap", on ? "pr-1 font-medium" : "pr-3 text-muted-foreground hover:text-foreground")}>
            <CalendarDays className="h-3.5 w-3.5" /> {nameOf(value)}
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[336px] p-2 rounded-2xl">
          {[{ label: "All dates", range: () => ALL_DATES }, ...PRESETS].map((p) => {
            const picked = on ? value.label === p.label : p.label === "All dates";
            return (
              <button key={p.label} type="button" onClick={() => { const r = p.range(); onChange(r.from ? { ...r, label: p.label } : r); setOpen(false); }}
                className={cn("w-full flex items-center justify-between h-9 px-3 rounded-lg text-sm text-left hover:bg-muted", picked && "font-semibold")}>
                {p.label}{picked && <Check className="h-4 w-4" />}
              </button>
            );
          })}
          <div className="mt-2 pt-3 px-1 pb-1 border-t border-border grid grid-cols-2 gap-2">
            <div className="space-y-1"><p className="text-xs font-semibold">From</p><DateField value={value.from} max={todayISO()} onChange={(from) => onChange({ from, to: value.to && value.to < from ? from : value.to })} /></div>
            <div className="space-y-1"><p className="text-xs font-semibold">To</p><DateField value={value.to} max={todayISO()} onChange={(to) => onChange({ from: value.from > to ? to : value.from, to })} /></div>
          </div>
        </PopoverContent>
      </Popover>
      {on && <button type="button" aria-label="Clear date filter" onClick={() => onChange(ALL_DATES)} className="h-full px-2 text-muted-foreground hover:text-foreground"><X className="h-3.5 w-3.5" /></button>}
    </div>
  );
}
