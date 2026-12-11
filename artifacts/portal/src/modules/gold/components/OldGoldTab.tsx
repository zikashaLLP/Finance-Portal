import { useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Package, ArrowDownLeft, Flame, ArrowUpRight, Search, Plus, Scale, Eye, Pencil, Trash2, Lock, RotateCcw,
  Hammer, X, Inbox, Undo2, FlaskConical, CheckCircle2,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { Kbd } from "@/components/ui/kbd";
import Pagination from "@/shared/components/Pagination";
import { cn, formatDate, todayISO } from "@/lib/utils";
import { useGoldStore } from "../store/GoldStore";
import {
  entryWeight, mixPurityLabel, fmtINR, fmtW, meltLoss, meltOutputFine, purityLabel, rangeBalance,
  type EntryType, type GoldEntry, type LotStatus, type MeltRecord, type OldGoldLot,
} from "../lib/goldCalc";
import { GoldEntryModal } from "./GoldEntryModal";
import { GoldOpeningBalanceModal } from "./GoldOpeningBalanceModal";
import { DeleteEntryDialog, ReasonDialog } from "./DeleteEntryDialog";
import { MeltModal } from "./MeltModal";
import { TouchTestModal } from "./TouchTestModal";
import { DateField } from "./fields";
import { DetailSheet, Facts, ItemsTable, MeltDetailSheet, Section } from "./DetailSheet";
import { useShortcut } from "../lib/useShortcut";

type SubTab = "box" | "melting" | "balance" | "audit";

const STATUS_BADGE: Record<LotStatus, string> = {
  "In Box": "bg-amber-50 text-amber-700 border-amber-200",
  Melted:   "bg-violet-50 text-violet-700 border-violet-200",
  Sold:     "bg-rose-50 text-rose-700 border-rose-200",
  Issued:   "bg-orange-50 text-orange-700 border-orange-200",
};

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={cn(
      "h-8 px-3 rounded-full border text-xs font-medium transition-colors whitespace-nowrap",
      on ? "bg-foreground text-background border-foreground" : "bg-card border-border text-muted-foreground hover:text-foreground",
    )}>{children}</button>
  );
}

function Card({ title, value, sub, icon: Icon, accent, index, danger }: {
  title: string; value: string; sub: string; icon: React.ElementType; accent: string; index: number; danger?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: index * 0.06 }}
      className="bg-card border border-border rounded-[18px] p-5 shadow-sm"
    >
      <div className="flex items-center justify-between mb-3">
        <p className="text-[13px] font-medium text-muted-foreground">{title}</p>
        <div className="p-2 rounded-full" style={{ backgroundColor: accent + "20", color: accent }}><Icon className="h-4 w-4" /></div>
      </div>
      <p className={cn("text-[24px] font-semibold tracking-tight tabular-nums", danger ? "text-red-600" : "text-foreground")}>{value}</p>
      <p className="text-xs mt-0.5 text-muted-foreground tabular-nums">{sub}</p>
    </motion.div>
  );
}

const TH = "px-3 py-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap";

export default function OldGoldTab() {
  const store = useGoldStore();
  const { lots, melts, stock, openings, deleted, undoneMelts, restoreEntry, restoreMelt, undoMelt, redoMelt, unavailableLots } = store;
  const opening = openings["Old Gold"];

  const [subTab, setSubTab] = useState<SubTab>("box");
  const [status, setStatus] = useState<LotStatus | "All">("In Box");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState<string[]>([]);

  const [entryModal, setEntryModal] = useState<{ open: boolean; editing: GoldEntry | null; type?: EntryType; lotIds?: string[] }>({ open: false, editing: null });
  const [meltIds, setMeltIds] = useState<string[] | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [meltDetailId, setMeltDetailId] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [deleting, setDeleting] = useState<GoldEntry | null>(null);
  const [undoing, setUndoing] = useState<MeltRecord | null>(null);
  const [openingOpen, setOpeningOpen] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [untestedOnly, setUntestedOnly] = useState(false);

  const lotById = useMemo(() => new Map(lots.map((l) => [l.id, l])), [lots]);
  const inBox = lots.filter((l) => l.status === "In Box");
  const untestedInBox = inBox.filter((l) => l.purityState === "Estimated");
  /* only lots still in the box stay selected */
  const sel = selected.filter((id) => lotById.get(id)?.status === "In Box");
  const selLots = sel.map((id) => lotById.get(id)!);
  const selW = selLots.reduce((s, l) => s + l.weight, 0);
  const selFine = selLots.reduce((s, l) => s + l.fine, 0);

  /* keyboard: N add · / search · M melt ticked · Esc clear ticks */
  useShortcut("n", () => setEntryModal({ open: true, editing: null, type: "Purchase" }));
  useShortcut("/", () => { setSubTab("box"); setTimeout(() => searchRef.current?.focus(), 0); });
  useShortcut("m", () => sel.length && setMeltIds(sel), { enabled: sel.length > 0 });
  useShortcut("Escape", () => setSelected([]), { enabled: sel.length > 0 });

  /* ── cards ── */
  const added = lots.filter((l) => !l.isOpening);
  const meltIn = melts.reduce((s, m) => s + m.inputWeight, 0);
  const meltOut = melts.reduce((s, m) => s + m.outputWeight, 0);
  const meltFineIn = melts.reduce((s, m) => s + m.inputFine, 0);
  const loss = melts.reduce((s, m) => s + meltLoss(m), 0);
  const gone = lots.filter((l) => l.status === "Sold" || l.status === "Issued");
  const cards = [
    { title: "In the box", value: fmtW(stock["Old Gold"].weight), sub: `${inBox.length} lot${inBox.length === 1 ? "" : "s"} · fine ${fmtW(stock["Old Gold"].fine)}${untestedInBox.length ? ` · ${untestedInBox.length} not tested` : ""}`, icon: Package, accent: "#D97706", danger: stock["Old Gold"].weight < 0 },
    { title: "Bought & received", value: fmtW(added.reduce((s, l) => s + l.weight, 0)), sub: `${added.length} lot${added.length === 1 ? "" : "s"}${opening ? ` since ${formatDate(opening.date)}` : ""}`, icon: ArrowDownLeft, accent: "#059669" },
    { title: "Melted → Pure Gold", value: fmtW(meltIn), sub: melts.length ? `${fmtW(meltOut)} pure · loss ${fmtW(loss)} (${((loss / meltFineIn) * 100).toFixed(2)}%)` : "Nothing melted yet", icon: Flame, accent: "#7C3AED" },
    { title: "Sold & issued", value: fmtW(gone.reduce((s, l) => s + l.weight, 0)), sub: `${gone.length} lot${gone.length === 1 ? "" : "s"}`, icon: ArrowUpRight, accent: "#E11D48" },
  ];

  /* ── box rows ── */
  const boxRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lots
      .filter((l) => status === "All" || l.status === status)
      .filter((l) => !untestedOnly || l.purityState === "Estimated")
      .filter((l) => !q || [l.lotNo, l.party, l.description, l.weight.toFixed(3)].some((s) => s.toLowerCase().includes(q)));
  }, [lots, status, search, untestedOnly]);
  const totalPages = Math.max(1, Math.ceil(boxRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = boxRows.slice((safePage - 1) * pageSize, safePage * pageSize);
  const pageSelectable = paged.filter((l) => l.status === "In Box").map((l) => l.id);
  const allOnPage = pageSelectable.length > 0 && pageSelectable.every((id) => sel.includes(id));

  const viewIdx = viewingId ? boxRows.findIndex((l) => l.id === viewingId) : -1;
  const viewing = viewingId ? lotById.get(viewingId) ?? null : null;
  const stepView = (d: number) => {
    const next = boxRows[viewIdx + d];
    if (!next) return;
    setViewingId(next.id);
    setPage(Math.floor((viewIdx + d) / pageSize) + 1);
  };
  const sortedMelts = [...melts].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const meltIdx = meltDetailId ? sortedMelts.findIndex((m) => m.id === meltDetailId) : -1;

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const togglePage = () => setSelected((s) => (allOnPage ? s.filter((id) => !pageSelectable.includes(id)) : [...new Set([...s, ...pageSelectable])]));

  const lockReason = (l: OldGoldLot) => {
    if (!l.usedBy) return null;
    return l.usedBy.kind === "melt"
      ? `Melted on ${formatDate(l.usedBy.melt.date)} — undo the melt first`
      : `${l.status} on ${formatDate(l.usedBy.entry.date)} — delete that ${l.usedBy.entry.entryType.toLowerCase()} first`;
  };

  const SUBTABS: { key: SubTab; label: string }[] = [
    { key: "box", label: `Old Gold Box (${inBox.length})` },
    { key: "melting", label: `Melting Records (${melts.length})` },
    { key: "balance", label: "Balance by Date" },
    { key: "audit", label: `Deletion Audit${deleted.filter((d) => d.entry.goldType === "Old Gold").length + undoneMelts.length ? ` (${deleted.filter((d) => d.entry.goldType === "Old Gold").length + undoneMelts.length})` : ""}` },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c, i) => <Card key={c.title} index={i} {...c} />)}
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
          <button onClick={() => setEntryModal({ open: true, editing: null, type: "Purchase" })}
            className="flex items-center gap-1.5 h-9 px-4 rounded-lg bg-foreground text-background text-sm font-semibold hover:bg-foreground/90 shadow-sm">
            <Plus className="h-4 w-4" /> Add old gold <Kbd className="ml-1 bg-background/20 text-background">N</Kbd>
          </button>
        </div>
      </div>

      {/* ── BOX ── */}
      {subTab === "box" && (
        <>
          <div className="flex items-center gap-2 flex-wrap">
            {(["In Box", "Melted", "Sold", "Issued", "All"] as const).map((s) => (
              <Chip key={s} on={status === s} onClick={() => { setStatus(s); setPage(1); }}>
                {s}{s !== "All" && <span className="ml-1 opacity-60">{lots.filter((l) => l.status === s).length}</span>}
              </Chip>
            ))}
            <span className="w-px h-5 bg-border mx-1" />
            <Chip on={untestedOnly} onClick={() => { setUntestedOnly((v) => !v); setPage(1); }}>
              <FlaskConical className="h-3 w-3 inline -mt-0.5 mr-1" />Not tested<span className="ml-1 opacity-60">{lots.filter((l) => l.purityState === "Estimated" && (status === "All" || l.status === status)).length}</span>
            </Chip>
            <div className="flex-1" />
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <input ref={searchRef} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search lot, party, item…"
                onKeyDown={(e) => { if (e.key === "Escape") { setSearch(""); e.currentTarget.blur(); } }}
                className="h-8 w-60 pl-8 pr-8 rounded-lg border border-border bg-card text-xs focus:outline-none focus:ring-2 focus:ring-foreground/15" />
              {!search && <Kbd className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">/</Kbd>}
            </div>
          </div>

          {/* selection bar */}
          {sel.length > 0 && (
            <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
              className="sticky top-0 z-10 flex items-center gap-3 px-4 py-2.5 rounded-xl bg-foreground text-background shadow-lg">
              <span className="text-sm font-semibold">{sel.length} lot{sel.length > 1 ? "s" : ""} selected</span>
              <span className="text-xs text-background/70 tabular-nums">{fmtW(selW)} · fine {fmtW(selFine)}</span>
              <div className="flex-1" />
              <button onClick={() => setMeltIds(sel)} className="flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-violet-500 text-white text-xs font-semibold hover:bg-violet-600">
                <Flame className="h-3.5 w-3.5" /> Melt <Kbd className="ml-0.5 bg-white/20 text-white">M</Kbd>
              </button>
              <button onClick={() => setEntryModal({ open: true, editing: null, type: "Sale", lotIds: sel })}
                className="flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-background/15 text-xs font-semibold hover:bg-background/25">
                <ArrowUpRight className="h-3.5 w-3.5" /> Sell
              </button>
              <button onClick={() => setEntryModal({ open: true, editing: null, type: "Issue", lotIds: sel })}
                className="flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-background/15 text-xs font-semibold hover:bg-background/25">
                <Hammer className="h-3.5 w-3.5" /> Issue
              </button>
              <button onClick={() => setSelected([])} title="Clear selection" className="h-8 w-8 flex items-center justify-center rounded-lg hover:bg-background/15">
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          )}

          <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-left">
                    <th className="pl-4 pr-1 py-3 w-8">
                      <input type="checkbox" aria-label="Select all in box on this page" checked={allOnPage} disabled={!pageSelectable.length}
                        onChange={togglePage} className="accent-foreground h-3.5 w-3.5" />
                    </th>
                    <th className={TH}>Lot</th>
                    <th className={TH}>Date</th>
                    <th className={TH}>From / items</th>
                    <th className={cn(TH, "text-right")}>Weight</th>
                    <th className={TH}>Purity</th>
                    <th className={cn(TH, "text-right")}>Paid</th>
                    <th className={TH}>Status</th>
                    <th className={TH} />
                  </tr>
                </thead>
                <tbody>
                  {paged.map((l) => {
                    const canPick = l.status === "In Box";
                    const on = sel.includes(l.id);
                    const locked = lockReason(l);
                    return (
                      <tr key={l.id} onClick={() => setViewingId(l.id)} title="Click for details"
                        className={cn("border-b border-border last:border-0 hover:bg-muted/30 cursor-pointer", on && "bg-amber-50/50 hover:bg-amber-50/70", viewingId === l.id && "bg-muted/50")}>
                        <td className="pl-4 pr-1 py-3" onClick={(ev) => ev.stopPropagation()}>
                          <input type="checkbox" aria-label={`Select ${l.lotNo}`} checked={on} disabled={!canPick}
                            onChange={() => toggle(l.id)} className="accent-foreground h-3.5 w-3.5 disabled:opacity-30" />
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap font-mono text-xs font-semibold">{l.lotNo}</td>
                        <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">{formatDate(l.date)}</td>
                        <td className="px-3 py-3 max-w-[260px]">
                          <p className="font-medium truncate">{l.party}{l.entry?.entryType === "Receive" && <span className="ml-1.5 text-[11px] font-normal text-sky-700">karigar return</span>}</p>
                          <p className="text-[11px] text-muted-foreground truncate" title={l.description}>{l.description || "—"}</p>
                        </td>
                        <td className="px-3 py-3 text-right whitespace-nowrap tabular-nums">
                          <p className="font-semibold">{fmtW(l.weight)}</p>
                          {l.gross > l.weight + 0.0005 && <p className="text-[11px] text-muted-foreground">gross {fmtW(l.gross)}</p>}
                          <p className="text-[11px] text-muted-foreground">fine {fmtW(l.fine)}</p>
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <span className="text-xs font-semibold bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded">{mixPurityLabel(l.lines)}</span>
                          <PurityState lot={l} />
                          {l.lines.length > 1 && <p className="text-[11px] text-muted-foreground mt-1">{l.lines.length} items</p>}
                        </td>
                        <td className="px-3 py-3 text-right whitespace-nowrap tabular-nums">{l.amount ? fmtINR(l.amount) : <span className="text-muted-foreground">—</span>}</td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full border", STATUS_BADGE[l.status])}>{l.status}</span>
                          {l.usedBy && (
                            <p className="text-[11px] text-muted-foreground mt-1">
                              {l.usedBy.kind === "melt" ? formatDate(l.usedBy.melt.date) : `${l.usedBy.entry.party} · ${formatDate(l.usedBy.entry.date)}`}
                            </p>
                          )}
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-1 justify-end" onClick={(ev) => ev.stopPropagation()}>
                            <button title="View" onClick={() => setViewingId(l.id)}
                              className="h-7 w-7 flex items-center justify-center rounded-md border border-border text-muted-foreground hover:text-foreground hover:bg-muted">
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            {locked ? (
                              <span title={locked} className="h-7 px-2 flex items-center gap-1 rounded-md bg-muted text-[11px] text-muted-foreground"><Lock className="h-3 w-3" /> Used</span>
                            ) : (
                              <>
                                {l.status === "In Box" && !l.isOpening && (
                                  <button title={l.touch ? "Update touch test" : "Record touch test"} onClick={() => setTestingId(l.id)}
                                    className={cn("h-7 w-7 flex items-center justify-center rounded-md border hover:bg-muted",
                                      l.touch ? "border-border text-muted-foreground hover:text-foreground" : "border-sky-200 text-sky-700 bg-sky-50/60")}>
                                    <FlaskConical className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                <button title={l.isOpening ? "Edit opening balance" : "Edit"}
                                  onClick={() => (l.isOpening ? setOpeningOpen(true) : setEntryModal({ open: true, editing: l.entry! }))}
                                  className="h-7 w-7 flex items-center justify-center rounded-md border border-border text-muted-foreground hover:text-foreground hover:bg-muted">
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button title={l.isOpening ? "The opening balance can't be deleted — edit it instead" : "Delete"} disabled={l.isOpening}
                                  onClick={() => l.entry && setDeleting(l.entry)}
                                  className="h-7 w-7 flex items-center justify-center rounded-md border border-red-200 text-red-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30 disabled:pointer-events-none">
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {paged.length === 0 && (
                    <tr><td colSpan={9} className="py-14 text-center">
                      <Inbox className="h-8 w-8 mx-auto text-muted-foreground/40 mb-2" />
                      <p className="text-sm font-medium">{status === "In Box" && !search ? "The box is empty" : "No lots match"}</p>
                      <p className="text-xs text-muted-foreground">Use “Add old gold” to put a lot in the box.</p>
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} totalItems={boxRows.length}
              pageSize={pageSize} onPageSizeChange={(s) => { setPageSize(s); setPage(1); }} itemLabel="lots" />
          </div>
          <p className="text-[11px] text-muted-foreground">Tick lots that are in the box, then Melt, Sell or Issue them together.</p>
        </>
      )}

      {/* ── MELTING ── */}
      {subTab === "melting" && (
        <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left">
                  <th className={TH}>Date</th>
                  <th className={TH}>Lots melted</th>
                  <th className={cn(TH, "text-right")}>Old gold in</th>
                  <th className={cn(TH, "text-right")}>Pure gold out</th>
                  <th className={cn(TH, "text-right")}>Loss</th>
                  <th className={TH}>Note</th>
                  <th className={TH} />
                </tr>
              </thead>
              <tbody>
                {sortedMelts.map((m) => {
                  const ls = meltLoss(m);
                  return (
                    <tr key={m.id} onClick={() => setMeltDetailId(m.id)} title="Click for details" className="border-b border-border last:border-0 hover:bg-muted/30 cursor-pointer">
                      <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">{formatDate(m.date)}</td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1 max-w-[260px]">
                          {m.lotIds.map((id) => (
                            <span key={id} className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-muted">{lotById.get(id)?.lotNo ?? "deleted"}</span>
                          ))}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap tabular-nums">
                        <p className="font-semibold">{fmtW(m.inputWeight)}</p>
                        <p className="text-[11px] text-muted-foreground">fine {fmtW(m.inputFine)}</p>
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap tabular-nums">
                        <p className="font-semibold text-emerald-600">+{fmtW(m.outputWeight)}</p>
                        <p className="text-[11px] text-muted-foreground">{purityLabel(m.outputPurity)} · fine {fmtW(meltOutputFine(m))}</p>
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap tabular-nums">
                        <p className="font-semibold">{fmtW(ls)}</p>
                        <p className="text-[11px] text-muted-foreground">{((ls / m.inputFine) * 100).toFixed(2)}%</p>
                      </td>
                      <td className="px-3 py-3 max-w-[200px]">
                        <p className="truncate">{m.note || "—"}</p>
                        <p className="text-[11px] text-muted-foreground">by {m.by}</p>
                      </td>
                      <td className="px-3 py-3 text-right" onClick={(ev) => ev.stopPropagation()}>
                        <button onClick={() => setUndoing(m)}
                          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border text-xs font-medium hover:bg-muted">
                          <Undo2 className="h-3.5 w-3.5" /> Undo melt
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {melts.length === 0 && (
                  <tr><td colSpan={7} className="py-14 text-center text-sm text-muted-foreground">No melts yet. Tick lots in the Old Gold Box and press Melt.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── BALANCE BY DATE ── */}
      {subTab === "balance" && <BalanceByDate />}

      {/* ── AUDIT ── */}
      {subTab === "audit" && (
        <AuditTable
          rows={[
            ...deleted.filter((d) => d.entry.goldType === "Old Gold").map((d) => ({
              id: d.id, at: d.deletedAt, by: d.deletedBy, reason: d.reason, note: d.note,
              title: d.entry.lotNo ? `Lot ${d.entry.lotNo} · ${d.entry.entryType}` : `${d.entry.entryType} · lots ${(d.entry.lotIds ?? []).map((id) => lotById.get(id)?.lotNo ?? "deleted").join(", ")}`,
              detail: `${d.entry.party} · ${formatDate(d.entry.date)} · ${fmtW(entryWeight(d.entry))}`,
              restore: () => {
                const busy = unavailableLots(d.entry.lotIds ?? []);
                if (busy.length) { toast.error("Can't restore", { description: `Lot ${busy.join(", ")} has already left the box.` }); return; }
                restoreEntry(d.id); toast.success("Entry restored");
              },
            })),
            ...undoneMelts.map((u) => ({
              id: u.id, at: u.undoneAt, by: u.undoneBy, reason: u.reason, note: u.note,
              title: `Melt undone · ${u.melt.lotIds.length} lots`,
              detail: `${formatDate(u.melt.date)} · ${fmtW(u.melt.inputWeight)} in → ${fmtW(u.melt.outputWeight)} pure`,
              restore: () => {
                const busy = unavailableLots(u.melt.lotIds);
                if (busy.length) { toast.error("Can't restore", { description: `Lot ${busy.join(", ")} has already left the box.` }); return; }
                restoreMelt(u.id); toast.success("Melt restored");
              },
            })),
          ].sort((a, b) => b.at.localeCompare(a.at))}
        />
      )}

      {/* ── modals ── */}
      <GoldEntryModal
        open={entryModal.open}
        editing={entryModal.editing}
        onClose={() => { setEntryModal({ open: false, editing: null }); }}
        defaultGoldType="Old Gold"
        lockGoldType
        defaultEntryType={entryModal.type}
        presetLotIds={entryModal.lotIds}
      />
      <MeltModal open={meltIds !== null} lotIds={meltIds ?? []} onClose={() => setMeltIds(null)}
        onDone={() => { setSelected([]); }} />
      <DeleteEntryDialog entry={deleting} onClose={() => setDeleting(null)} />
      <TouchTestModal lot={testingId ? lotById.get(testingId) ?? null : null} onClose={() => setTestingId(null)} />
      <GoldOpeningBalanceModal open={openingOpen} onClose={() => setOpeningOpen(false)} defaultGoldType="Old Gold" lockGoldType />
      <LotDetailSheet
        lot={viewing} lotNo={(id) => lotById.get(id)?.lotNo ?? "deleted"} onClose={() => setViewingId(null)}
        lockReason={lockReason}
        onEdit={(l) => { setViewingId(null); if (l.isOpening) setOpeningOpen(true); else setEntryModal({ open: true, editing: l.entry! }); }}
        onDelete={(l) => { setViewingId(null); if (l.entry) setDeleting(l.entry); }}
        onTest={(l) => { setViewingId(null); setTestingId(l.id); }}
        onToggle={(l) => toggle(l.id)} ticked={viewing ? sel.includes(viewing.id) : false}
        onPrev={viewIdx > 0 ? () => stepView(-1) : undefined}
        onNext={viewIdx >= 0 && viewIdx < boxRows.length - 1 ? () => stepView(1) : undefined}
        position={viewIdx >= 0 ? `${viewIdx + 1} of ${boxRows.length}` : undefined}
      />
      <MeltDetailSheet
        melt={meltIdx >= 0 ? sortedMelts[meltIdx] : null}
        onClose={() => setMeltDetailId(null)}
        onUndo={(m) => { setMeltDetailId(null); setUndoing(m); }}
        onPrev={meltIdx > 0 ? () => setMeltDetailId(sortedMelts[meltIdx - 1].id) : undefined}
        onNext={meltIdx >= 0 && meltIdx < sortedMelts.length - 1 ? () => setMeltDetailId(sortedMelts[meltIdx + 1].id) : undefined}
        position={meltIdx >= 0 ? `${meltIdx + 1} of ${sortedMelts.length}` : undefined}
      />
      <ReasonDialog
        open={undoing !== null}
        onClose={() => setUndoing(null)}
        icon={<Undo2 className="h-5 w-5" />}
        title="Undo this melt?"
        subtitle={undoing ? `${formatDate(undoing.date)} · ${undoing.lotIds.length} lots · ${fmtW(undoing.outputWeight)} pure` : ""}
        info={undoing && (
          <>The lots go back into the box and Pure Gold stock drops by <b className="text-foreground">{fmtW(undoing.outputWeight)}</b>
            {stock["Pure Gold"].weight - undoing.outputWeight < 0 && <span className="text-red-600"> — this takes Pure Gold below zero</span>}.
            {" "}The melt is kept in the Deletion Audit and can be restored.</>
        )}
        confirmLabel="Undo melt"
        reasons={["Wrong weight / purity", "Wrong lots", "Melt not done yet", "Duplicate entry", "Other"]}
        onConfirm={(reason, note) => {
          if (!undoing) return;
          const id = undoing.id;
          undoMelt(id, reason, note);
          setUndoing(null);
          toast("Melt undone", { description: "Lots are back in the box.", action: { label: "Undo", onClick: () => redoMelt(id) } });
        }}
      />
    </div>
  );
}

/* ── Balance by date range ── */
function BalanceByDate() {
    const { openings, movements, melts, daily } = useGoldStore();
    const opening = openings["Old Gold"];
    const start = opening?.date ?? todayISO();
    const [from, setFrom] = useState(start);
    const [to, setTo] = useState(todayISO());
    const presets: { label: string; from: string }[] = [
      { label: "Today", from: todayISO() },
      { label: "Last 7 days", from: format(new Date(Date.now() - 6 * 864e5), "yyyy-MM-dd") },
      { label: "This month", from: format(new Date(), "yyyy-MM-01") },
      ...(opening ? [{ label: "Since opening", from: opening.date }] : []),
    ];
    const bad = from > to;
    const rb = rangeBalance("Old Gold", from, to, movements, opening);
    const sum = (k: string) => rb.moves.filter((m) => m.kind === k).reduce((s, m) => s + Math.abs(m.weight), 0);
    const addedW = sum("Purchase") + sum("Receive");
    const pureOut = melts.filter((m) => m.date >= from && m.date <= to).reduce((s, m) => s + m.outputWeight, 0);
    const rows = daily.filter((r) => r.goldType === "Old Gold" && r.date >= from && r.date <= to);
    const steps = [
      { label: `Opening · ${formatDate(from)}`, value: fmtW(rb.opening) },
      { label: "+ Bought / received", value: fmtW(addedW), cls: "text-emerald-600" },
      { label: "− Melted", value: fmtW(sum("Melt out")), cls: "text-violet-600", sub: pureOut ? `→ ${fmtW(pureOut)} pure` : undefined },
      { label: "− Sold", value: fmtW(sum("Sale")), cls: "text-rose-600" },
      { label: "− Issued", value: fmtW(sum("Issue")), cls: "text-orange-600" },
      { label: `Closing · ${formatDate(to)}`, value: fmtW(rb.closing), strong: true },
    ];
    return (
      <div className="space-y-4">
        <div className="flex items-end gap-3 flex-wrap">
          <div className="w-44 space-y-1"><p className="text-[11px] font-semibold text-muted-foreground">From</p><DateField value={from} onChange={setFrom} max={todayISO()} /></div>
          <div className="w-44 space-y-1"><p className="text-[11px] font-semibold text-muted-foreground">To</p><DateField value={to} onChange={setTo} max={todayISO()} /></div>
          <div className="flex gap-1.5 pb-1">
            {presets.map((p) => <Chip key={p.label} on={from === p.from && to === todayISO()} onClick={() => { setFrom(p.from); setTo(todayISO()); }}>{p.label}</Chip>)}
          </div>
        </div>
        {bad ? (
          <p className="text-sm text-red-600">“From” must be on or before “To”.</p>
        ) : (
          <>
            <div className="grid grid-cols-3 lg:grid-cols-6 gap-2">
              {steps.map((s) => (
                <div key={s.label} className={cn("rounded-xl border px-3.5 py-3", s.strong ? "bg-foreground text-background border-foreground" : "bg-card border-border")}>
                  <p className={cn("text-[11px] truncate", s.strong ? "text-background/70" : "text-muted-foreground")}>{s.label}</p>
                  <p className={cn("text-base font-semibold tabular-nums", s.cls)}>{s.value}</p>
                  {s.sub && <p className="text-[11px] text-muted-foreground tabular-nums">{s.sub}</p>}
                </div>
              ))}
            </div>
            <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    {["Date", "Opening", "Bought / received", "Melted", "Sold", "Issued", "Closing", "Moves"].map((h, i) => (
                      <th key={h} className={cn(TH, i === 0 ? "text-left" : "text-right")}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const cell = (v: number, cls: string, sign: string) => v > 0 ? <span className={cls}>{sign}{fmtW(v)}</span> : <span className="text-muted-foreground/40">—</span>;
                    return (
                      <tr key={r.date} className="border-b border-border last:border-0 hover:bg-muted/20 tabular-nums">
                        <td className="px-3 py-3 whitespace-nowrap">{formatDate(r.date)}</td>
                        <td className="px-3 py-3 text-right whitespace-nowrap">{fmtW(r.opening)}</td>
                        <td className="px-3 py-3 text-right whitespace-nowrap">{cell(r.purchase + r.receive, "text-emerald-600", "+")}</td>
                        <td className="px-3 py-3 text-right whitespace-nowrap">{cell(r.meltOut, "text-violet-600", "−")}</td>
                        <td className="px-3 py-3 text-right whitespace-nowrap">{cell(r.sale, "text-rose-600", "−")}</td>
                        <td className="px-3 py-3 text-right whitespace-nowrap">{cell(r.issue, "text-orange-600", "−")}</td>
                        <td className={cn("px-3 py-3 text-right whitespace-nowrap font-semibold", r.closing < 0 && "text-red-600")}>{fmtW(r.closing)}</td>
                        <td className="px-3 py-3 text-right whitespace-nowrap text-muted-foreground">{r.count || "opening"}</td>
                      </tr>
                    );
                  })}
                  {rows.length === 0 && <tr><td colSpan={8} className="py-10 text-center text-sm text-muted-foreground">No old gold movement in this range.</td></tr>}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    );
  }

/* ── audit table ── */
function AuditTable({ rows }: { rows: { id: string; at: string; by: string; reason: string; note: string; title: string; detail: string; restore: () => void }[] }) {
  return (
    <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/40 text-left">
            {["When", "What", "Reason", "By", ""].map((h, i) => <th key={i} className={TH}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b border-border last:border-0">
              <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">{format(new Date(r.at), "dd MMM yyyy, hh:mm a")}</td>
              <td className="px-3 py-3"><p className="font-medium">{r.title}</p><p className="text-[11px] text-muted-foreground">{r.detail}</p></td>
              <td className="px-3 py-3"><p className="font-medium">{r.reason}</p>{r.note && <p className="text-[11px] text-muted-foreground">{r.note}</p>}</td>
              <td className="px-3 py-3 whitespace-nowrap">{r.by}</td>
              <td className="px-3 py-3 text-right">
                <button onClick={r.restore} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border text-xs font-medium hover:bg-muted">
                  <RotateCcw className="h-3.5 w-3.5" /> Restore
                </button>
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr><td colSpan={5} className="py-14 text-center text-sm text-muted-foreground">Nothing deleted. Deleted lots, sales and undone melts appear here with their reason.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

/* ── lot detail (side panel) ── */
function PurityState({ lot }: { lot: OldGoldLot }) {
  if (lot.purityState === "Known") return null;
  return lot.purityState === "Tested" ? (
    <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-sky-700" title={`Tested by ${lot.touch?.by} on ${formatDate(lot.touch!.date)}`}>
      <CheckCircle2 className="h-3 w-3" /> Tested
    </p>
  ) : (
    <p className="mt-1 text-[11px] font-medium text-amber-700" title="Purity is the counter estimate — record a touch test to confirm it">Estimated</p>
  );
}

function LotDetailSheet({ lot, lotNo, onClose, lockReason, onEdit, onDelete, onTest, onToggle, ticked, onPrev, onNext, position }: {
  lot: OldGoldLot | null;
  lotNo: (id: string) => string;
  onClose: () => void;
  lockReason: (l: OldGoldLot) => string | null;
  onEdit: (l: OldGoldLot) => void;
  onDelete: (l: OldGoldLot) => void;
  onTest: (l: OldGoldLot) => void;
  onToggle: (l: OldGoldLot) => void;
  ticked: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  position?: string;
}) {
  const locked = lot ? lockReason(lot) : null;
  useShortcut("e", () => lot && !locked && onEdit(lot), { enabled: !!lot, inDialog: true });
  if (!lot) return <DetailSheet open={false} onClose={onClose} badge={null} title="" subtitle="">{null}</DetailSheet>;
  const e = lot.entry;
  return (
    <DetailSheet
      open onClose={onClose} onPrev={onPrev} onNext={onNext} position={position}
      badge={<>
        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-muted">{lot.lotNo}</span>
        <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full border", STATUS_BADGE[lot.status])}>{lot.status}</span>
      </>}
      title={lot.description || "Old gold lot"}
      subtitle={`${lot.party} · ${formatDate(lot.date)}`}
      footer={locked ? (
        <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><Lock className="h-3.5 w-3.5" /> {locked}</span>
      ) : (
        <>
          {lot.status === "In Box" && !lot.isOpening && (
            <button onClick={() => onTest(lot)}
              className={cn("flex items-center gap-1.5 h-9 px-3.5 rounded-lg border text-sm font-medium whitespace-nowrap",
                lot.touch ? "border-border hover:bg-muted" : "border-sky-300 bg-sky-50 text-sky-800 hover:bg-sky-100")}>
              <FlaskConical className="h-3.5 w-3.5" /> {lot.touch ? "Retest" : "Test"}
            </button>
          )}
          {lot.status === "In Box" && (
            <button onClick={() => onToggle(lot)} className="h-9 px-3.5 rounded-lg border border-border text-sm font-medium hover:bg-muted whitespace-nowrap">
              {ticked ? "Unselect" : "Select"}
            </button>
          )}
          {!lot.isOpening && (
            <button onClick={() => onDelete(lot)} title="Delete" className="h-9 w-9 flex items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
          <button onClick={() => onEdit(lot)} className="flex items-center gap-1.5 h-9 px-4 rounded-lg bg-foreground text-background text-sm font-semibold hover:bg-foreground/90">
            <Pencil className="h-3.5 w-3.5" /> Edit <Kbd className="ml-1 bg-background/20 text-background">E</Kbd>
          </button>
        </>
      )}
    >
      <Facts items={[
        ...(lot.gross > lot.weight + 0.0005
          ? [["Gross weight", fmtW(lot.gross)], ["Wastage", `− ${fmtW(lot.gross - lot.weight)} (${(((lot.gross - lot.weight) / lot.gross) * 100).toFixed(1)}%)`]] as [string, string][]
          : []),
        ["Net weight", fmtW(lot.weight)],
        ["Fine gold", fmtW(lot.fine)],
        ["Purity", `${mixPurityLabel(lot.lines)}${lot.purityState === "Known" ? "" : ` · ${lot.purityState.toLowerCase()}`}`],
        ["Paid", lot.amount ? `${fmtINR(lot.amount)}${e?.paymentMethod ? ` · ${e.paymentMethod}` : ""}` : "—"],
      ]} />
      <Section title={lot.lines.length > 1 ? `Items (${lot.lines.length})` : "Item"}>
        <ItemsTable lines={lot.lines} money={!!lot.amount && !lot.isOpening} />
      </Section>
      {!lot.isOpening && (
        <Section title="Touch test">
          {lot.touch ? (
            <div className="rounded-lg border border-sky-200 bg-sky-50/50 px-3 py-2.5 space-y-1.5">
              {lot.lines.map((l, i) => {
                const est = lot.touch!.estimated[i] ?? l.purity;
                const d = (l.weight * (l.purity - est)) / 1000;
                return (
                  <p key={i} className="text-sm flex items-center gap-2 tabular-nums">
                    {lot.lines.length > 1 && <span className="text-[11px] text-muted-foreground w-12">Item {i + 1}</span>}
                    <span className="text-muted-foreground">{purityLabel(est)}</span> → <b>{purityLabel(l.purity)}</b>
                    {Math.abs(d) >= 0.0005 && <span className={cn("text-[11px] font-semibold", d < 0 ? "text-red-600" : "text-emerald-700")}>{d > 0 ? "+" : "−"}{fmtW(Math.abs(d))} fine</span>}
                  </p>
                );
              })}
              <p className="text-[11px] text-muted-foreground">
                {lot.touch.by} · {formatDate(lot.touch.date)}{lot.touch.note ? ` · ${lot.touch.note}` : ""}
              </p>
            </div>
          ) : (
            <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Purity is the counter estimate. {lot.status === "In Box" ? "Record a touch test to confirm it before melting." : "It left the box without a test."}
            </p>
          )}
        </Section>
      )}
      <Section title="History">
        <ol className="relative border-l border-border ml-1.5 space-y-3">
          <li className="pl-4">
            <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-emerald-500" />
            <p className="text-sm font-medium">{lot.isOpening ? "In the box at opening" : `${e?.entryType === "Receive" ? "Received from" : "Bought from"} ${lot.party}`}</p>
            <p className="text-[11px] text-muted-foreground">{formatDate(lot.date)} · into the box</p>
          </li>
          {lot.touch && (
            <li className="pl-4">
              <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-sky-500" />
              <p className="text-sm font-medium">Touch tested · {mixPurityLabel(lot.lines)}</p>
              <p className="text-[11px] text-muted-foreground">{formatDate(lot.touch.date)} · {lot.touch.by}</p>
            </li>
          )}
          {lot.usedBy?.kind === "melt" && (
            <li className="pl-4">
              <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-violet-500" />
              <p className="text-sm font-medium">Melted{lot.usedBy.melt.lotIds.length > 1 ? ` with ${lot.usedBy.melt.lotIds.length - 1} other lot${lot.usedBy.melt.lotIds.length > 2 ? "s" : ""}` : ""}</p>
              <p className="text-[11px] text-muted-foreground">
                {formatDate(lot.usedBy.melt.date)} · {lot.usedBy.melt.lotIds.map(lotNo).join(", ")} → {fmtW(lot.usedBy.melt.outputWeight)} pure ({purityLabel(lot.usedBy.melt.outputPurity)})
              </p>
            </li>
          )}
          {lot.usedBy?.kind === "entry" && (
            <li className="pl-4">
              <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-rose-500" />
              <p className="text-sm font-medium">{lot.usedBy.entry.entryType === "Sale" ? "Sold to" : "Issued to"} {lot.usedBy.entry.party}</p>
              <p className="text-[11px] text-muted-foreground">
                {formatDate(lot.usedBy.entry.date)}{lot.usedBy.entry.amount ? ` · ${fmtINR(lot.usedBy.entry.amount + lot.usedBy.entry.gst)}` : ""}
              </p>
            </li>
          )}
          {lot.status === "In Box" && (
            <li className="pl-4">
              <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-amber-400" />
              <p className="text-sm font-medium">Still in the box</p>
              <p className="text-[11px] text-muted-foreground">Tick it to melt, sell or issue.</p>
            </li>
          )}
        </ol>
      </Section>
    </DetailSheet>
  );
}
