import { useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Plus, Scale, Search, Pencil, Trash2, RotateCcw, CalendarDays, X, Gem, CircleDot, Coins, Inbox, Flame, Lock,
} from "lucide-react";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import Pagination from "@/shared/components/Pagination";
import { cn, formatDate } from "@/lib/utils";
import { useGoldStore } from "../store/GoldStore";
import {
  ENTRY_TYPES, GOLD_TYPES, dayBalance, entryFine, entryPurity, entryTotal, entryWeight, fmtINR, fmtW,
  isInward, purityLabel, meltOutputFine, mixPurityLabel, type EntryType, type GoldEntry, type GoldType, type MeltRecord,
} from "../lib/goldCalc";
import { GoldEntryModal } from "./GoldEntryModal";
import { DeleteEntryDialog } from "./DeleteEntryDialog";
import { GoldOpeningBalanceModal } from "./GoldOpeningBalanceModal";
import { EntryDetailSheet, MeltDetailSheet } from "./DetailSheet";
import { Kbd } from "@/components/ui/kbd";
import { useShortcut } from "../lib/useShortcut";

type SubTab = "transactions" | "daily" | "audit";
type Row =
  | { kind: "entry"; id: string; date: string; createdAt: string; e: GoldEntry }
  | { kind: "melt"; id: string; date: string; createdAt: string; m: MeltRecord; side: "in" | "out" };

const ENTRY_BADGE: Record<EntryType, string> = {
  Purchase: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Sale:     "bg-rose-50 text-rose-700 border-rose-200",
  Issue:    "bg-orange-50 text-orange-700 border-orange-200",
  Receive:  "bg-sky-50 text-sky-700 border-sky-200",
};
const TYPE_META: Record<GoldType, { icon: React.ElementType; accent: string }> = {
  "Pure Gold": { icon: Gem,       accent: "#D97706" },
  "Old Gold":  { icon: CircleDot, accent: "#EA580C" },
  "Coins":     { icon: Coins,     accent: "#CA8A04" },
};

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={cn(
      "h-8 px-3 rounded-full border text-xs font-medium transition-colors whitespace-nowrap",
      on ? "bg-foreground text-background border-foreground" : "bg-card border-border text-muted-foreground hover:text-foreground",
    )}>{children}</button>
  );
}

function StockCard({ type, title, value, sub, danger, active, onClick, index }: {
  type: GoldType; title: string; value: string; sub: string; danger?: boolean; active?: boolean; onClick?: () => void; index: number;
}) {
  const { icon: Icon, accent } = TYPE_META[type];
  return (
    <motion.button
      type="button" onClick={onClick} disabled={!onClick}
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: index * 0.06 }}
      className={cn(
        "text-left bg-card border rounded-[18px] p-5 shadow-sm transition-all",
        onClick && "hover:shadow-md",
        active ? "border-foreground ring-1 ring-foreground" : "border-border",
      )}
    >
      <div className="flex items-center justify-between mb-3">
        <p className="text-[13px] font-medium text-muted-foreground">{title}</p>
        <div className="p-2 rounded-full" style={{ backgroundColor: accent + "20", color: accent }}><Icon className="h-4 w-4" /></div>
      </div>
      <p className={cn("text-[26px] font-semibold tracking-tight tabular-nums", danger ? "text-red-600" : "text-foreground")}>{value}</p>
      <p className={cn("text-xs mt-0.5 tabular-nums", danger ? "text-red-600 font-medium" : "text-muted-foreground")}>{sub}</p>
    </motion.button>
  );
}

export default function GoldLedgerView({ lockedType }: { lockedType?: GoldType }) {
  const store = useGoldStore();
  const { entries, melts, lots, movements, deleted, stock, balances, daily, openings, restoreEntry, unavailableLots } = store;
  const lotById = useMemo(() => new Map(lots.map((l) => [l.id, l])), [lots]);
  /** Why an entry can't be edited / deleted (a lot that already left the box), or null. */
  const lockReason = (e: GoldEntry) => {
    const lot = lotById.get(e.id);
    if (!lot || lot.status === "In Box" || !lot.usedBy) return null;
    const how = lot.usedBy.kind === "melt" ? `melted on ${formatDate(lot.usedBy.melt.date)}` : `${lot.status.toLowerCase()} on ${formatDate(lot.usedBy.entry.date)}`;
    return `Lot ${lot.lotNo} was ${how} — undo that first`;
  };

  const [subTab, setSubTab] = useState<SubTab>("transactions");
  const [typeFilter, setTypeFilter] = useState<GoldType | "All">(lockedType ?? "Pure Gold");
  const [entryFilter, setEntryFilter] = useState<EntryType | "All" | "Melt">("All");
  const [date, setDate] = useState<string | undefined>();
  const [calOpen, setCalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [entryModal, setEntryModal] = useState<{ open: boolean; editing: GoldEntry | null }>({ open: false, editing: null });
  const [deleting, setDeleting] = useState<GoldEntry | null>(null);
  const [openingOpen, setOpeningOpen] = useState(false);
  /** Row shown in the side panel (by row id, so it follows edits). */
  const [detailId, setDetailId] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  /* keyboard: N new entry · / search */
  useShortcut("n", () => setEntryModal({ open: true, editing: null }));
  useShortcut("/", () => { setSubTab("transactions"); setTimeout(() => searchRef.current?.focus(), 0); });

  const goldType = lockedType ?? typeFilter;
  const scopedType: GoldType | undefined = goldType === "All" ? undefined : goldType;

  /* ── filtered rows, newest first ── */
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const lotNo = (id: string) => lotById.get(id)?.lotNo ?? "";
    const entryRows: Row[] = entries
      .filter((e) => (scopedType ? e.goldType === scopedType : true))
      .filter((e) => (entryFilter === "All" ? true : e.entryType === entryFilter))
      .filter((e) => {
        if (!q) return true;
        return [e.party, e.description, e.entryType, e.goldType, entryWeight(e).toFixed(3), String(entryTotal(e)), e.lotNo ?? "", ...(e.lotIds ?? []).map(lotNo)]
          .some((s) => s.toLowerCase().includes(q));
      })
      .map((e) => ({ kind: "entry" as const, id: e.id, date: e.date, createdAt: e.createdAt, e }));
    const meltRows: Row[] = entryFilter !== "All" && entryFilter !== "Melt" ? [] : melts.flatMap((m) => {
      if (q && ![m.note, "melt", ...m.lotIds.map(lotNo)].some((s) => s.toLowerCase().includes(q))) return [];
      const sides: ("in" | "out")[] = !scopedType ? ["in", "out"] : scopedType === "Pure Gold" ? ["in"] : scopedType === "Old Gold" ? ["out"] : [];
      return sides.map((side) => ({ kind: "melt" as const, id: `${m.id}:${side}`, date: m.date, createdAt: m.createdAt, m, side }));
    });
    return [...(entryFilter === "Melt" ? [] : entryRows), ...meltRows]
      .filter((r) => (date ? r.date === date : true))
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [entries, melts, lotById, scopedType, entryFilter, date, search]);

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = rows.slice((safePage - 1) * pageSize, safePage * pageSize);
  const resetPage = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setPage(1); };

  const detailIdx = detailId ? rows.findIndex((r) => r.id === detailId) : -1;
  const detailRow = detailIdx >= 0 ? rows[detailIdx] : null;
  const stepDetail = (d: number) => {
    const next = rows[detailIdx + d];
    if (!next) return;
    setDetailId(next.id);
    setPage(Math.floor((detailIdx + d) / pageSize) + 1);
  };
  const openEdit = (e: GoldEntry) => { setDetailId(null); setEntryModal({ open: true, editing: e }); };
  const openDelete = (e: GoldEntry) => { setDetailId(null); setDeleting(e); };

  const daySummary = scopedType && date ? dayBalance(scopedType, date, movements, openings[scopedType]) : null;
  const dailyRows = daily.filter((r) => (scopedType ? r.goldType === scopedType : true));
  const auditRows = deleted.filter((d) => (lockedType ? d.entry.goldType === lockedType : true));

  /* ── cards ── */
  const cards = lockedType
    ? (() => {
        const list = entries.filter((e) => e.goldType === lockedType && (!openings[lockedType] || e.date >= openings[lockedType]!.date));
        const inW = list.filter((e) => isInward(e.entryType)).reduce((s, e) => s + entryWeight(e), 0);
        const outW = list.filter((e) => !isInward(e.entryType)).reduce((s, e) => s + entryWeight(e), 0);
        const st = stock[lockedType];
        return [
          { type: lockedType, title: "Current stock", value: fmtW(st.weight), sub: st.weight < 0 ? "Below zero — check entries" : `Fine ${fmtW(st.fine)}`, danger: st.weight < 0 },
          { type: lockedType, title: "In since opening", value: fmtW(inW), sub: "Purchase + receive" },
          { type: lockedType, title: "Out since opening", value: fmtW(outW), sub: "Sale + issue" },
        ];
      })()
    : GOLD_TYPES.map((t) => ({
        type: t, title: `${t} stock`, value: fmtW(stock[t].weight),
        sub: stock[t].weight < 0 ? "Below zero — check entries" : `Fine ${fmtW(stock[t].fine)}`,
        danger: stock[t].weight < 0,
      }));

  const SUBTABS: { key: SubTab; label: string }[] = [
    { key: "transactions", label: "Transactions" },
    { key: "daily", label: "Daily Balance" },
    { key: "audit", label: `Deletion Audit${auditRows.length ? ` (${auditRows.length})` : ""}` },
  ];

  return (
    <div className="space-y-5">
      {/* Stock cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {cards.map((c, i) => (
          <StockCard
            key={c.title} index={i} {...c}
            active={!lockedType && typeFilter === c.type}
            onClick={lockedType ? undefined : () => { setTypeFilter(c.type); setPage(1); }}
          />
        ))}
      </div>

      {/* Sub tabs + actions */}
      <div className="flex items-center justify-between gap-3 border-b border-border">
        <div className="flex">
          {SUBTABS.map((t) => (
            <button key={t.key} onClick={() => setSubTab(t.key)}
              className={cn(
                "px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors whitespace-nowrap",
                subTab === t.key ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}>{t.label}</button>
          ))}
        </div>
        <div className="flex items-center gap-2 pb-2">
          <button onClick={() => setOpeningOpen(true)}
            className="flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-border bg-card text-sm font-medium hover:bg-muted">
            <Scale className="h-3.5 w-3.5" /> Opening balance
          </button>
          <button onClick={() => setEntryModal({ open: true, editing: null })}
            className="flex items-center gap-1.5 h-9 px-4 rounded-lg bg-foreground text-background text-sm font-semibold hover:bg-foreground/90 shadow-sm">
            <Plus className="h-4 w-4" /> New entry <Kbd className="ml-1 bg-background/20 text-background">N</Kbd>
          </button>
        </div>
      </div>

      {/* Filters (transactions + daily) */}
      {subTab !== "audit" && (
        <div className="flex items-center gap-2 flex-wrap">
          {!lockedType && (
            <>
              {(["All", ...GOLD_TYPES] as const).map((t) => (
                <Chip key={t} on={typeFilter === t} onClick={() => resetPage(setTypeFilter)(t)}>{t}</Chip>
              ))}
              <div className="h-5 w-px bg-border mx-1" />
            </>
          )}
          {subTab === "transactions" && (
            <>
              {(["All", ...ENTRY_TYPES, ...(lockedType === "Coins" ? [] : ["Melt" as const])] as const).map((t) => (
                <Chip key={t} on={entryFilter === t} onClick={() => resetPage(setEntryFilter)(t)}>{t === "All" ? "All entries" : t}</Chip>
              ))}
              <div className="flex-1" />
              <Popover open={calOpen} onOpenChange={setCalOpen}>
                <PopoverTrigger asChild>
                  <button className={cn("flex items-center gap-2 h-8 px-3 rounded-lg border text-xs font-medium bg-card",
                    date ? "border-foreground" : "border-border text-muted-foreground")}>
                    <CalendarDays className="h-3.5 w-3.5" />
                    {date ? format(parseISO(date), "dd MMM yyyy") : "Any date"}
                    {date && (
                      <span role="button" onClick={(e) => { e.stopPropagation(); resetPage(setDate)(undefined); }}>
                        <X className="h-3 w-3" />
                      </span>
                    )}
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 rounded-2xl overflow-hidden" align="end">
                  <Calendar mode="single" selected={date ? parseISO(date) : undefined}
                    onSelect={(d) => { resetPage(setDate)(d ? format(d, "yyyy-MM-dd") : undefined); setCalOpen(false); }} />
                </PopoverContent>
              </Popover>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <input ref={searchRef} value={search} onChange={(e) => resetPage(setSearch)(e.target.value)} placeholder="Search party, note, weight…"
                  onKeyDown={(e) => { if (e.key === "Escape") { resetPage(setSearch)(""); e.currentTarget.blur(); } }}
                  className="h-8 w-60 pl-8 pr-8 rounded-lg border border-border bg-card text-xs focus:outline-none focus:ring-2 focus:ring-foreground/15" />
                {!search && <Kbd className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">/</Kbd>}
              </div>
            </>
          )}
        </div>
      )}

      {/* Day summary */}
      {subTab === "transactions" && daySummary && (
        <div className="flex items-center gap-6 px-4 py-2.5 rounded-xl bg-muted/50 border border-border text-sm">
          <span className="text-muted-foreground">{scopedType} on {formatDate(date)}</span>
          <span>Opening <b className="tabular-nums">{fmtW(daySummary.opening)}</b></span>
          <span>Closing <b className="tabular-nums">{fmtW(daySummary.closing)}</b></span>
          <span>{daySummary.count} {daySummary.count === 1 ? "entry" : "entries"}</span>
        </div>
      )}

      {/* ── TRANSACTIONS ── */}
      {subTab === "transactions" && (
        <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left">
                  {["Date", "Entry", "Party / note", "Weight", "Purity", "Rate", "Amount", "Balance", ""].map((h, i) => (
                    <th key={i} className={cn("px-3 py-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap",
                      ["Weight", "Rate", "Amount", "Balance"].includes(h) && "text-right")}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paged.map((row) => {
                  if (row.kind === "melt") return <MeltRow key={row.id} onOpen={() => setDetailId(row.id)} m={row.m} side={row.side} showType={!scopedType} bal={balances.get(row.id)}
                    lotNos={row.m.lotIds.map((id) => lotById.get(id)?.lotNo ?? "deleted lot")} />;
                  const e = row.e;
                  const w = entryWeight(e); const inward = isInward(e.entryType);
                  const bal = balances.get(e.id);
                  const locked = lockReason(e);
                  return (
                    <tr key={e.id} onClick={() => setDetailId(e.id)} title="Click for details"
                      className={cn("border-b border-border last:border-0 hover:bg-muted/30 group cursor-pointer", detailId === e.id && "bg-muted/50")}>
                      <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">{formatDate(e.date)}</td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full border", ENTRY_BADGE[e.entryType])}>{e.entryType}</span>
                        {!scopedType && <p className="text-[11px] text-muted-foreground mt-1">{e.goldType}</p>}
                      </td>
                      <td className="px-3 py-3 max-w-[240px]">
                        <p className="font-medium text-foreground truncate">
                          {e.party}
                          {e.lotNo && <span className="ml-1.5 font-mono text-[10px] font-normal text-muted-foreground">{e.lotNo}</span>}
                        </p>
                        {!!e.lotIds?.length && (
                          <p className="text-[11px] text-muted-foreground truncate">Lots {e.lotIds.map((id) => lotById.get(id)?.lotNo ?? "deleted").join(", ")}</p>
                        )}
                        {e.description && <p className="text-[11px] text-muted-foreground truncate" title={e.description}>{e.description}</p>}
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap tabular-nums">
                        <p className={cn("font-semibold", inward ? "text-emerald-600" : "text-rose-600")}>{inward ? "+" : "−"}{fmtW(w)}</p>
                        <p className="text-[11px] text-muted-foreground">fine {fmtW(entryFine(e))}</p>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className="text-xs font-semibold bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded">{mixPurityLabel(e.lines)}</span>
                        {e.lines.length > 1 && <p className="text-[11px] text-muted-foreground mt-1">{e.lines.length} items</p>}
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap tabular-nums text-muted-foreground">
                        {e.amount ? `₹${Math.round(e.amount / w).toLocaleString("en-IN")}/g` : "—"}
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap tabular-nums">
                        {e.amount ? (
                          <>
                            <p className="font-semibold">{fmtINR(entryTotal(e))}</p>
                            <p className="text-[11px] text-muted-foreground">{e.paymentMethod}{e.gst ? " · incl. GST" : ""}</p>
                          </>
                        ) : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className={cn("px-3 py-3 text-right whitespace-nowrap tabular-nums font-medium", bal !== undefined && bal < 0 && "text-red-600")}>
                        {bal !== undefined ? fmtW(bal) : <span className="text-[11px] text-muted-foreground" title="Dated before the opening balance">not counted</span>}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        {locked ? (
                          <div className="flex justify-end" title={locked} onClick={(ev) => ev.stopPropagation()}>
                            <span className="h-7 px-2 flex items-center gap-1 rounded-md bg-muted text-[11px] text-muted-foreground"><Lock className="h-3 w-3" /> Used</span>
                          </div>
                        ) : (
                        <div className="flex items-center gap-1 justify-end" onClick={(ev) => ev.stopPropagation()}>
                          <button title="Edit" onClick={() => setEntryModal({ open: true, editing: e })}
                            className="h-7 w-7 flex items-center justify-center rounded-md border border-border text-muted-foreground hover:text-foreground hover:bg-muted">
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button title="Delete" onClick={() => setDeleting(e)}
                            className="h-7 w-7 flex items-center justify-center rounded-md border border-red-200 text-red-400 hover:text-red-600 hover:bg-red-50">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {paged.length === 0 && (
                  <tr><td colSpan={9} className="py-14 text-center">
                    <Inbox className="h-8 w-8 mx-auto text-muted-foreground/40 mb-2" />
                    <p className="text-sm font-medium">No entries match</p>
                    <p className="text-xs text-muted-foreground">Try another filter, or add a new entry.</p>
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} totalItems={rows.length}
            pageSize={pageSize} onPageSizeChange={(s) => { setPageSize(s); setPage(1); }} itemLabel="entries" />
        </div>
      )}

      {/* ── DAILY BALANCE ── */}
      {subTab === "daily" && (
        <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  {["Date", "Gold type", "Opening", "Purchase", "Receive", "Sale", "Issue", "Melt", "Closing", "Entries"].map((h) => (
                    <th key={h} className={cn("px-3 py-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap",
                      h === "Date" || h === "Gold type" ? "text-left" : "text-right")}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dailyRows.map((r) => {
                  const cell = (v: number, cls: string, sign: string) => v > 0 ? <span className={cls}>{sign}{fmtW(v)}</span> : <span className="text-muted-foreground/40">—</span>;
                  return (
                    <tr key={r.date + r.goldType} className="border-b border-border last:border-0 hover:bg-muted/20 tabular-nums">
                      <td className="px-3 py-3 whitespace-nowrap">{formatDate(r.date)}</td>
                      <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">{r.goldType}</td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">{fmtW(r.opening)}</td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">{cell(r.purchase, "text-emerald-600", "+")}</td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">{cell(r.receive, "text-sky-600", "+")}</td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">{cell(r.sale, "text-rose-600", "−")}</td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">{cell(r.issue, "text-orange-600", "−")}</td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">{r.meltIn ? cell(r.meltIn, "text-violet-600", "+") : cell(r.meltOut, "text-violet-600", "−")}</td>
                      <td className={cn("px-3 py-3 text-right whitespace-nowrap font-semibold", r.closing < 0 && "text-red-600")}>{fmtW(r.closing)}</td>
                      <td className="px-3 py-3 text-right whitespace-nowrap text-muted-foreground">{r.count || "opening"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="px-4 py-2.5 text-[11px] text-muted-foreground border-t border-border">
            Calculated automatically from the opening balance and entries — edit or delete an entry to correct a day.
          </p>
        </div>
      )}

      {/* ── DELETION AUDIT ── */}
      {subTab === "audit" && (
        <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left">
                {["Deleted", "Entry", "Reason", "Deleted by", ""].map((h, i) => (
                  <th key={i} className="px-3 py-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {auditRows.map((d) => (
                <tr key={d.id} className="border-b border-border last:border-0">
                  <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">{format(new Date(d.deletedAt), "dd MMM yyyy, hh:mm a")}</td>
                  <td className="px-3 py-3">
                    <p className="font-medium">{d.entry.entryType} · {d.entry.goldType} · {fmtW(entryWeight(d.entry))}</p>
                    <p className="text-[11px] text-muted-foreground">{d.entry.party} · {formatDate(d.entry.date)}{d.entry.amount ? ` · ${fmtINR(entryTotal(d.entry))}` : ""}</p>
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-medium">{d.reason}</p>
                    {d.note && <p className="text-[11px] text-muted-foreground">{d.note}</p>}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">{d.deletedBy}</td>
                  <td className="px-3 py-3 text-right">
                    <button onClick={() => {
                      const busy = unavailableLots(d.entry.lotIds ?? []);
                      if (busy.length) { toast.error("Can't restore", { description: `Lot ${busy.join(", ")} has already left the box.` }); return; }
                      restoreEntry(d.id); toast.success("Entry restored");
                    }}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border text-xs font-medium hover:bg-muted">
                      <RotateCcw className="h-3.5 w-3.5" /> Restore
                    </button>
                  </td>
                </tr>
              ))}
              {auditRows.length === 0 && (
                <tr><td colSpan={5} className="py-14 text-center text-sm text-muted-foreground">No deleted entries. Deleting an entry asks for a reason and logs it here.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <GoldEntryModal
        open={entryModal.open}
        editing={entryModal.editing}
        onClose={() => setEntryModal({ open: false, editing: null })}
        defaultGoldType={scopedType ?? "Pure Gold"}
        lockGoldType={!!lockedType}
      />
      <DeleteEntryDialog entry={deleting} onClose={() => setDeleting(null)} />
      <EntryDetailSheet
        entry={detailRow?.kind === "entry" ? detailRow.e : null}
        onClose={() => setDetailId(null)} onEdit={openEdit} onDelete={openDelete} lockReason={lockReason}
        onPrev={detailIdx > 0 ? () => stepDetail(-1) : undefined}
        onNext={detailIdx >= 0 && detailIdx < rows.length - 1 ? () => stepDetail(1) : undefined}
        position={detailIdx >= 0 ? `${detailIdx + 1} of ${rows.length}` : undefined}
      />
      <MeltDetailSheet
        melt={detailRow?.kind === "melt" ? detailRow.m : null}
        onClose={() => setDetailId(null)}
        onPrev={detailIdx > 0 ? () => stepDetail(-1) : undefined}
        onNext={detailIdx >= 0 && detailIdx < rows.length - 1 ? () => stepDetail(1) : undefined}
        position={detailIdx >= 0 ? `${detailIdx + 1} of ${rows.length}` : undefined}
      />
      <GoldOpeningBalanceModal
        open={openingOpen}
        onClose={() => setOpeningOpen(false)}
        defaultGoldType={scopedType ?? "Pure Gold"}
        lockGoldType={!!lockedType}
      />
    </div>
  );
}

function MeltRow({ m, side, showType, bal, lotNos, onOpen }: { m: MeltRecord; side: "in" | "out"; showType: boolean; bal?: number; lotNos: string[]; onOpen: () => void }) {
  const inSide = side === "in";
  const w = inSide ? m.outputWeight : m.inputWeight;
  const fine = inSide ? meltOutputFine(m) : m.inputFine;
  const purity = inSide ? m.outputPurity : Math.round((m.inputFine / m.inputWeight) * 10000) / 10;
  return (
    <tr onClick={onOpen} title="Click for details" className="border-b border-border last:border-0 bg-violet-50/30 hover:bg-violet-50/60 cursor-pointer">
      <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">{formatDate(m.date)}</td>
      <td className="px-3 py-3 whitespace-nowrap">
        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full border bg-violet-50 text-violet-700 border-violet-200">
          <Flame className="h-3 w-3" /> Melt
        </span>
        {showType && <p className="text-[11px] text-muted-foreground mt-1">{inSide ? "Pure Gold" : "Old Gold"}</p>}
      </td>
      <td className="px-3 py-3 max-w-[240px]">
        <p className="font-medium text-foreground truncate">{inSide ? "Pure gold from melting" : `Melted ${lotNos.length} lot${lotNos.length > 1 ? "s" : ""}`}</p>
        <p className="text-[11px] text-muted-foreground truncate" title={lotNos.join(", ")}>{lotNos.join(", ")}{m.note ? ` · ${m.note}` : ""}</p>
      </td>
      <td className="px-3 py-3 text-right whitespace-nowrap tabular-nums">
        <p className={cn("font-semibold", inSide ? "text-emerald-600" : "text-rose-600")}>{inSide ? "+" : "−"}{fmtW(w)}</p>
        <p className="text-[11px] text-muted-foreground">fine {fmtW(fine)}</p>
      </td>
      <td className="px-3 py-3 whitespace-nowrap">
        <span className="text-xs font-semibold bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded">{inSide ? purityLabel(purity) : `avg ${purity.toFixed(1)}`}</span>
      </td>
      <td className="px-3 py-3 text-right text-muted-foreground">—</td>
      <td className="px-3 py-3 text-right text-muted-foreground">—</td>
      <td className={cn("px-3 py-3 text-right whitespace-nowrap tabular-nums font-medium", bal !== undefined && bal < 0 && "text-red-600")}>
        {bal !== undefined ? fmtW(bal) : "—"}
      </td>
      <td className="px-3 py-3 text-right text-[11px] text-muted-foreground whitespace-nowrap" title="Undo from Old Gold → Melting records">Old Gold tab</td>
    </tr>
  );
}
