import { useState } from "react";
import { AlertTriangle, ChevronDown, Pencil } from "lucide-react";
import { format } from "date-fns";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn, formatDate } from "@/lib/utils";
import { useGoldStore } from "../store/GoldStore";
import { GoldRatesModal } from "./GoldRatesModal";
import { useShortcut } from "../lib/useShortcut";

const r = (n: number) => (n ? "₹" + n.toLocaleString("en-IN") : "—");

/** Live gold rate in the top header — visible on every page. */
export function HeaderGoldRates() {
  const { rates, ratesAreToday, setRates } = useGoldStore();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const stale = !ratesAreToday;

  const openEditor = () => { setOpen(false); setEditing(true); };
  useShortcut("r", openEditor);

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            title={stale ? "Today's gold rates are not set (R to update)" : "Today's gold rates (R to update)"}
            className={cn(
              "flex items-center gap-3 h-10 pl-3 pr-2.5 rounded-full border text-sm transition-colors",
              stale ? "bg-amber-50 border-amber-300 hover:bg-amber-100" : "bg-card border-border hover:bg-muted",
            )}
          >
            <span className="flex items-center gap-1.5">
              {stale ? (
                <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
              ) : (
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60 animate-ping" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
              )}
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide hidden lg:inline">Gold · 10 g</span>
            </span>
            {rates ? (
              <span className="flex items-center gap-3 tabular-nums">
                <span><span className="text-[11px] text-muted-foreground mr-1">Buy</span><b className="font-semibold">{r(rates.buy.cash100)}</b></span>
                <span><span className="text-[11px] text-muted-foreground mr-1">Sell</span><b className="font-semibold">{r(rates.sell.cash100)}</b></span>
              </span>
            ) : (
              <span className="text-xs font-medium text-amber-800">Set today's rates</span>
            )}
            {stale && rates && <span className="text-[11px] font-semibold text-amber-700 hidden xl:inline">Old · {formatDate(rates.date)}</span>}
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" sideOffset={8} className="w-[340px] p-0 rounded-2xl overflow-hidden">
          <div className={cn("px-4 py-3 border-b border-border", stale ? "bg-amber-50" : "bg-muted/40")}>
            <p className="text-sm font-semibold">Gold rate board · per 10 g</p>
            <p className={cn("text-[11px]", stale ? "text-amber-700 font-medium" : "text-muted-foreground")}>
              {rates
                ? stale
                  ? `Last set ${formatDate(rates.date)} — enter today's rates before billing`
                  : `Updated today at ${format(new Date(rates.updatedAt), "hh:mm a")}`
                : "No rates set yet"}
            </p>
          </div>
          {rates && (
            <table className="w-full text-sm tabular-nums">
              <thead>
                <tr className="text-[11px] text-muted-foreground">
                  <th className="text-left font-medium px-4 pt-3 pb-1.5" />
                  <th className="text-right font-medium px-2 pt-3 pb-1.5">99.5</th>
                  <th className="text-right font-medium px-2 pt-3 pb-1.5">100</th>
                  <th className="text-right font-medium px-4 pt-3 pb-1.5">RTGS 100</th>
                </tr>
              </thead>
              <tbody>
                {([["Buy", rates.buy, "text-amber-700"], ["Sell", rates.sell, "text-emerald-700"]] as const).map(([label, set, cls]) => (
                  <tr key={label}>
                    <td className={cn("px-4 py-1.5 text-xs font-semibold uppercase tracking-wide", cls)}>{label}</td>
                    <td className="px-2 py-1.5 text-right">{r(set.cash995)}</td>
                    <td className="px-2 py-1.5 text-right font-semibold">{r(set.cash100)}</td>
                    <td className="px-4 py-1.5 text-right text-muted-foreground">{r(set.rtgs100)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className="px-4 pt-2 pb-3 flex items-center justify-between gap-3">
            <p className="text-[11px] text-muted-foreground">Cash rates · RTGS adds 3% GST</p>
            <button onClick={openEditor}
              className={cn("flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0",
                stale ? "bg-amber-600 text-white hover:bg-amber-700" : "bg-foreground text-background hover:bg-foreground/90")}>
              <Pencil className="h-3 w-3" /> {stale ? "Set today's rates" : "Update rates"}
            </button>
          </div>
        </PopoverContent>
      </Popover>
      <GoldRatesModal open={editing} onClose={() => setEditing(false)} current={rates} onSave={setRates} />
    </>
  );
}
