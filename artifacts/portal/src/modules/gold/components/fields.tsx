import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { CalendarDays, Check, ChevronsUpDown, UserPlus } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { mockVendors } from "@/modules/settings/data/mockVendors";
import { mockClients } from "@/modules/settings/data/mockClients";
import { mockKarigarProfiles } from "@/modules/settings/data/mockKarigarProfiles";
import type { EntryType } from "../lib/goldCalc";

export const LABEL_CLS = "text-xs font-semibold text-foreground";
export const INPUT_CLS =
  "w-full h-10 px-3 rounded-lg border border-border bg-background text-sm tabular-nums placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-foreground/15 disabled:bg-muted/50 disabled:text-muted-foreground";

/* ── Date field: ISO in / out, shows "11 Dec 2026" ── */
export function DateField({ value, onChange, max }: { value: string; onChange: (iso: string) => void; max?: string }) {
  const [open, setOpen] = useState(false);
  const date = value ? parseISO(value) : undefined;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" className={cn(INPUT_CLS, "flex items-center gap-2 text-left")}>
          <CalendarDays className="h-4 w-4 text-muted-foreground shrink-0" />
          {date ? format(date, "dd MMM yyyy") : <span className="text-muted-foreground">Select date</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0 z-[300] rounded-2xl overflow-hidden" align="start">
        <Calendar
          mode="single"
          selected={date}
          disabled={max ? { after: parseISO(max) } : undefined}
          onSelect={(d) => { if (d) { onChange(format(d, "yyyy-MM-dd")); setOpen(false); } }}
        />
      </PopoverContent>
    </Popover>
  );
}

/* ── Party picker: searchable list of karigars / vendors / clients, or a new name ── */
type Group = { heading: string; names: string[] };

function groupsFor(entryType: EntryType): Group[] {
  const karigars = { heading: "Karigars", names: mockKarigarProfiles.map((k) => k.name) };
  const vendors  = { heading: "Vendors",  names: mockVendors.map((v) => v.name) };
  const clients  = { heading: "Clients",  names: mockClients.map((c) => c.name).filter(Boolean) };
  if (entryType === "Issue" || entryType === "Receive") return [karigars, vendors];
  if (entryType === "Purchase") return [vendors, clients];
  return [clients, vendors];
}

export function PartyPicker({ value, onChange, entryType, invalid, only }: {
  value: string; onChange: (v: string) => void; entryType: EntryType; invalid?: boolean;
  /** Show only vendors, only clients or only karigars. */
  only?: "vendor" | "client" | "karigar";
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const groups = useMemo(() => {
    const all = groupsFor(entryType);
    if (!only) return all;
    const heading = { vendor: "Vendors", client: "Clients", karigar: "Karigars" }[only];
    const karigars = { heading: "Karigars", names: mockKarigarProfiles.map((k) => k.name) };
    return only === "karigar" ? [karigars] : all.filter((g) => g.heading === heading);
  }, [entryType, only]);
  const known = groups.some((g) => g.names.some((n) => n.toLowerCase() === query.trim().toLowerCase()));
  const placeholder = only ? `Select ${only}…` : entryType === "Issue" || entryType === "Receive" ? "Select karigar…" : "Select vendor or client…";

  function pick(name: string) { onChange(name); setOpen(false); setQuery(""); }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(INPUT_CLS, "flex items-center justify-between text-left", invalid && "border-red-400 ring-2 ring-red-100")}
        >
          <span className={cn("truncate", !value && "text-muted-foreground/60")}>{value || placeholder}</span>
          <ChevronsUpDown className="h-4 w-4 text-muted-foreground shrink-0" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="p-0 z-[300] w-[--radix-popover-trigger-width]" align="start">
        <Command>
          <CommandInput placeholder="Search or type a new name…" value={query} onValueChange={setQuery} />
          <CommandList>
            <CommandEmpty>No match.</CommandEmpty>
            {query.trim() && !known && (
              <CommandGroup>
                <CommandItem value={`__new ${query}`} onSelect={() => pick(query.trim())}>
                  <UserPlus className="h-4 w-4 mr-2" /> Use “{query.trim()}”
                </CommandItem>
              </CommandGroup>
            )}
            {groups.map((g) => (
              <CommandGroup key={g.heading} heading={g.heading}>
                {g.names.map((n) => (
                  <CommandItem key={g.heading + n} value={n} onSelect={() => pick(n)}>
                    <Check className={cn("h-4 w-4 mr-2", value === n ? "opacity-100" : "opacity-0")} />
                    {n}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

/* ── Purity chips: 999 · 995 · 916 · 750 + custom ── */
export const PURITY_PRESETS = [
  { value: 999, label: "999", hint: "24K" },
  { value: 995, label: "995", hint: "24K bar" },
  { value: 916, label: "916", hint: "22K" },
  { value: 750, label: "750", hint: "18K" },
];

export function PurityChips({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const isPreset = PURITY_PRESETS.some((p) => String(p.value) === value);
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {PURITY_PRESETS.map((p) => (
        <button
          key={p.value}
          type="button"
          onClick={() => onChange(String(p.value))}
          className={cn(
            "h-10 px-2.5 rounded-lg border text-sm font-semibold tabular-nums transition-colors leading-none",
            String(p.value) === value
              ? "bg-foreground text-background border-foreground"
              : "bg-background border-border hover:bg-muted",
          )}
        >
          {p.label}
          <span className={cn("block text-[9px] font-medium mt-0.5", String(p.value) === value ? "text-background/70" : "text-muted-foreground")}>{p.hint}</span>
        </button>
      ))}
      <input
        type="number" inputMode="decimal" placeholder="Other"
        value={isPreset ? "" : value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(INPUT_CLS, "w-20", !isPreset && value && "border-foreground")}
        title="Fineness (e.g. 958) or percent (e.g. 95.8)"
      />
    </div>
  );
}
