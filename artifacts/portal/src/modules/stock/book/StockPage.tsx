import { useState } from "react";
import { CheckSquare, Diamond, Eye, Gem, Medal, Package, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { AppModal } from "@/shared/components/AppModal";
import Pagination from "@/shared/components/Pagination";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn, formatDate } from "@/lib/utils";
import { fmtINR } from "@/modules/gold/lib/goldCalc";
import { FormModal } from "@/modules/gold/book/forms/parts";
import { ALL_DATES, DateFilter, inRange } from "@/modules/gold/book/DateFilter";
import { useStock } from "./StockStore";
import { StockForm } from "./StockForm";
import { CATEGORIES, DIAMOND_KIND, METAL, SOURCE, STATUS, specs, type Metal, type Source, type Status, type StockPiece } from "./model";

export const METAL_ICON: Record<Metal, React.ElementType> = { gold: Gem, diamond: Diamond, silver: Medal };
const SOURCE_CLS: Record<Source, string> = { purchased: "bg-emerald-50 text-emerald-700", karigar: "bg-sky-50 text-sky-700", opening_stock: "bg-amber-50 text-amber-800" };
const STATUS_CLS: Record<Status, string> = { available: "bg-emerald-50 text-emerald-700", sold: "bg-rose-50 text-rose-700" };
const PAGE = 10;
const ALL = "all";

export function SourceTag({ s }: { s: Source }) { return <span className={cn("text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap", SOURCE_CLS[s])}>{SOURCE[s]}</span>; }
export function StatusTag({ s }: { s: Status }) { return <span className={cn("text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap", STATUS_CLS[s])}>{STATUS[s]}</span>; }
export function Thumb({ p, size = "h-11 w-11" }: { p: StockPiece; size?: string }) {
  const Icon = METAL_ICON[p.metal];
  return p.images[0]
    ? <img src={p.images[0]} alt={p.itemName} className={cn(size, "rounded-lg object-cover border border-border shrink-0")} />
    : <div className={cn(size, "rounded-lg bg-muted border border-border flex items-center justify-center shrink-0")}><Icon className="h-4 w-4 text-muted-foreground/60" /></div>;
}

export default function StockPage({ metal }: { metal: Metal }) {
  const { pieces, remove, setStatus } = useStock();
  const Icon = METAL_ICON[metal];
  const [search, setSearch] = useState("");
  const [range, setRange] = useState(ALL_DATES);
  const [source, setSource] = useState<string>(ALL);
  const [status, setStat] = useState<string>(ALL);
  const [category, setCategory] = useState<string>(ALL);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(PAGE);
  const [selecting, setSelecting] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [form, setForm] = useState<{ open: boolean; editing: StockPiece | null; n: number }>({ open: false, editing: null, n: 0 });
  const [view, setView] = useState<StockPiece | null>(null);
  const [del, setDel] = useState<{ open: boolean; list: StockPiece[] }>({ open: false, list: [] });
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState(false);

  const mine = pieces.filter((p) => p.metal === metal);
  const q = search.trim().toLowerCase();
  const rows = mine
    .filter((p) => inRange(p.addedOn, range) && (source === ALL || p.source === source) && (status === ALL || p.status === status) && (category === ALL || p.category === category))
    .filter((p) => !q || [p.stockId, p.itemName, p.category, p.comment, p.vendor, p.karigar, p.lot, ...p.diamonds.map((d) => d.quality)].some((t) => t.toLowerCase().includes(q)))
    .sort((a, b) => b.addedOn.localeCompare(a.addedOn) || b.createdAt.localeCompare(a.createdAt));
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const at = Math.min(page, pages);
  const shown = rows.slice((at - 1) * size, at * size);
  const filtered = !!(q || range.from || range.to || source !== ALL || status !== ALL || category !== ALL);
  const available = mine.filter((p) => p.status === "available").length;

  const reset = () => setPage(1);
  const openForm = (editing: StockPiece | null) => setForm((f) => ({ open: true, editing, n: f.n + 1 }));
  const closeForm = () => setForm((f) => ({ ...f, open: false }));
  const toggle = (id: string) => setPicked((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  const allShown = shown.length > 0 && shown.every((p) => picked.includes(p.id));
  const stopSelecting = () => { setSelecting(false); setPicked([]); };
  const askDelete = (list: StockPiece[]) => { setReason(""); setReasonError(false); setDel({ open: true, list }); };

  function confirmDelete() {
    if (!reason.trim()) { setReasonError(true); return; }
    const ids = del.list.map((p) => p.id);
    remove(ids, reason.trim());
    setDel((d) => ({ ...d, open: false }));
    setPicked((l) => l.filter((x) => !ids.includes(x)));
    toast.success(ids.length > 1 ? `${ids.length} pieces deleted` : `${del.list[0].stockId} deleted`, { description: "Logged in Audit → Deletion Audit. It can be brought back from Restore Items." });
  }
  function mark(s: Status) {
    setStatus(picked, s);
    toast.success(`${picked.length} piece${picked.length > 1 ? "s" : ""} marked ${STATUS[s].toLowerCase()}`);
    stopSelecting();
  }

  const filterSel = (label: string, value: string, onChange: (v: string) => void, options: [string, string][]) => (
    <Select value={value} onValueChange={(v) => { onChange(v); reset(); }}>
      <SelectTrigger aria-label={label} className={cn("h-9 w-auto min-w-[130px] rounded-lg text-sm bg-card", value !== ALL && "border-foreground")}><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{label}: All</SelectItem>
        {options.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
      </SelectContent>
    </Select>
  );

  return (
    <div className="h-full overflow-y-auto no-scrollbar px-8 pt-6 pb-8 space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <span className="h-10 w-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center"><Icon className="h-5 w-5" /></span>
        <div>
          <h2 className="text-lg font-semibold leading-tight">{METAL[metal].title}</h2>
          <p className="text-xs text-muted-foreground">{mine.length} pieces · {available} available · {mine.length - available} sold</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => (selecting ? stopSelecting() : setSelecting(true))} aria-pressed={selecting}
            className={cn("flex items-center gap-1.5 h-9 px-4 rounded-lg border text-sm font-semibold", selecting ? "bg-muted border-foreground" : "border-border bg-card hover:bg-muted")}>
            <CheckSquare className="h-4 w-4" /> {selecting ? "Done" : "Select"}
          </button>
          <button onClick={() => openForm(null)} className="flex items-center gap-1.5 h-9 px-4 rounded-lg bg-foreground text-background text-sm font-semibold hover:bg-foreground/90">
            <Plus className="h-4 w-4" /> Add {METAL[metal].name.toLowerCase()} jewellery
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input aria-label="Search" placeholder="Search stock ID, name, karigar…" value={search} onChange={(e) => { setSearch(e.target.value); reset(); }}
            className="h-9 w-64 pl-8 pr-3 rounded-lg border border-border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-foreground/15" />
        </div>
        <DateFilter value={range} onChange={(r) => { setRange(r); reset(); }} />
        {filterSel("Status", status, setStat, Object.entries(STATUS))}
        {filterSel("Source", source, setSource, Object.entries(SOURCE))}
        {filterSel("Category", category, setCategory, CATEGORIES.map((c) => [c, c]))}
        {filtered && (
          <button onClick={() => { setSearch(""); setRange(ALL_DATES); setSource(ALL); setStat(ALL); setCategory(ALL); reset(); }} className="h-9 px-3 text-xs font-semibold text-muted-foreground hover:text-foreground flex items-center gap-1">
            <X className="h-3.5 w-3.5" /> Clear filters
          </button>
        )}
        <span className="ml-auto text-xs text-muted-foreground tabular-nums">{rows.length} of {mine.length}</span>
      </div>

      {selecting && (
        <div className="flex items-center gap-2 rounded-xl border border-border bg-zinc-50 px-4 py-2.5 text-sm">
          <span className="font-semibold">{picked.length} selected</span>
          <span className="text-muted-foreground text-xs">Tick rows to act on several pieces at once.</span>
          <div className="ml-auto flex gap-2">
            <button disabled={!picked.length} onClick={() => mark("sold")} className="h-8 px-3 rounded-lg border border-border bg-card text-xs font-semibold hover:bg-muted disabled:opacity-40">Mark sold</button>
            <button disabled={!picked.length} onClick={() => mark("available")} className="h-8 px-3 rounded-lg border border-border bg-card text-xs font-semibold hover:bg-muted disabled:opacity-40">Mark available</button>
            <button disabled={!picked.length} onClick={() => askDelete(mine.filter((p) => picked.includes(p.id)))} className="h-8 px-3 rounded-lg border border-red-200 bg-card text-red-600 text-xs font-semibold hover:bg-red-50 disabled:opacity-40">Delete</button>
          </div>
        </div>
      )}

      <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="border-b border-border bg-zinc-50 text-left">
                {selecting && <th className="pl-4 py-3 w-8"><input type="checkbox" aria-label="Select all on this page" checked={allShown} onChange={() => setPicked((l) => (allShown ? l.filter((x) => !shown.some((p) => p.id === x)) : [...new Set([...l, ...shown.map((p) => p.id)])]))} /></th>}
                {["Image", "Stock ID", "Item name", "Specifications", "Source / Lot", "Value", "Status", "Comment"].map((h) => (
                  <th key={h} className={cn("px-3 first:pl-4 py-3 text-xs font-semibold text-muted-foreground whitespace-nowrap", h === "Value" && "text-right")}>{h}</th>
                ))}
                <th className="px-3 py-3 sticky right-0 bg-zinc-50"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p.id} className={cn("border-b border-border last:border-0 group hover:bg-zinc-50", picked.includes(p.id) && "bg-sky-50/60")}>
                  {selecting && <td className="pl-4 py-3"><input type="checkbox" aria-label={`Select ${p.stockId}`} checked={picked.includes(p.id)} onChange={() => toggle(p.id)} /></td>}
                  <td className="px-3 first:pl-4 py-2.5"><Thumb p={p} /></td>
                  <td className="px-3 py-3 font-semibold whitespace-nowrap">{p.stockId}<p className="text-[11px] font-normal text-muted-foreground">{formatDate(p.addedOn)}</p></td>
                  <td className="px-3 py-3 max-w-[260px]"><p className="font-medium leading-5">{p.itemName}</p><p className="text-[11px] text-muted-foreground">{p.category}</p></td>
                  <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">{specs(p).map((s) => <p key={s} className="leading-5">{s}</p>)}</td>
                  <td className="px-3 py-3"><SourceTag s={p.source} />{(p.lot || p.karigar || p.vendor) && <p className="mt-1 text-[11px] text-muted-foreground whitespace-nowrap">{[p.lot, p.karigar || p.vendor].filter(Boolean).join(" · ")}</p>}</td>
                  <td className="px-3 py-3 text-right font-semibold whitespace-nowrap">{p.totalCost ? fmtINR(p.totalCost) : <span className="font-normal text-muted-foreground">—</span>}</td>
                  <td className="px-3 py-3"><StatusTag s={p.status} /></td>
                  <td className="px-3 py-3 text-muted-foreground max-w-[160px] truncate" title={p.comment}>{p.comment || "—"}</td>
                  <td className="px-3 py-3 sticky right-0 bg-card group-hover:bg-zinc-50">
                    <div className="flex items-center justify-end gap-1.5">
                      <button aria-label={`View ${p.stockId}`} title="View details" onClick={() => setView(p)} className="h-8 w-8 flex items-center justify-center rounded-md border border-border text-muted-foreground hover:text-foreground hover:bg-muted"><Eye className="h-3.5 w-3.5" /></button>
                      <button aria-label={`Edit ${p.stockId}`} title="Edit" onClick={() => openForm(p)} className="h-8 w-8 flex items-center justify-center rounded-md border border-border text-muted-foreground hover:text-foreground hover:bg-muted"><Pencil className="h-3.5 w-3.5" /></button>
                      <button aria-label={`Delete ${p.stockId}`} title="Delete" onClick={() => askDelete([p])} className="h-8 w-8 flex items-center justify-center rounded-md border border-border text-muted-foreground hover:text-red-600 hover:bg-red-50"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {!shown.length && (
                <tr><td colSpan={selecting ? 10 : 9} className="px-4 py-14 text-center text-sm text-muted-foreground">{filtered ? "Nothing matches these filters." : `No ${METAL[metal].name.toLowerCase()} pieces yet. Use “Add ${METAL[metal].name.toLowerCase()} jewellery” to add the first one.`}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      {rows.length > PAGE && <Pagination page={at} totalPages={pages} onPageChange={setPage} totalItems={rows.length} pageSize={size} onPageSizeChange={(s) => { setSize(s); reset(); }} itemLabel="pieces" />}

      <FormModal open={form.open} onClose={closeForm} icon={<Icon className="h-5 w-5" />} tone="bg-amber-50"
        title={form.editing ? `Edit ${form.editing.stockId}` : `Add ${METAL[metal].name.toLowerCase()} jewellery`} subtitle={form.editing ? form.editing.itemName : "One piece, with its own stock ID"}
        saveLabel={form.editing ? "Save changes" : "Add piece"}>
        <StockForm key={form.n} metal={metal} editing={form.editing} onDone={() => { closeForm(); toast.success(form.editing ? "Changes saved" : "Piece added"); }} />
      </FormModal>

      <PieceDetails piece={view} onClose={() => setView(null)} />

      <AppModal open={del.open} onClose={() => setDel((d) => ({ ...d, open: false }))} maxWidth="sm:max-w-[440px]" headerBg="bg-red-50"
        icon={<div className="h-10 w-10 rounded-xl flex items-center justify-center bg-red-100 text-red-600"><Trash2 className="h-5 w-5" /></div>}
        title={del.list.length > 1 ? `Delete ${del.list.length} pieces?` : `Delete ${del.list[0]?.stockId ?? ""}?`}
        subtitle={del.list.length > 1 ? del.list.map((p) => p.stockId).join(", ") : del.list[0]?.itemName}
        primaryLabel="Delete" onPrimary={confirmDelete}>
        <div className="px-6 py-4 space-y-1.5">
          <label htmlFor="del-reason" className="text-xs font-semibold">Reason for deleting</label>
          <textarea id="del-reason" rows={3} value={reason} onChange={(e) => { setReason(e.target.value); setReasonError(false); }} placeholder="e.g. Entered twice by mistake"
            className={cn("w-full px-3 py-2 rounded-lg border bg-background text-sm resize-none focus:outline-none focus:ring-2 focus:ring-foreground/15", reasonError ? "border-red-400" : "border-border")} />
          {reasonError ? <p role="alert" className="text-xs font-medium text-red-600">Enter a reason. It is saved in the Deletion Audit.</p>
            : <p className="text-[11px] text-muted-foreground">Saved in Audit → Deletion Audit. The piece can be brought back from Restore Items.</p>}
        </div>
      </AppModal>
    </div>
  );
}

export function PieceDetails({ piece: p, onClose, title }: { piece: StockPiece | null; onClose: () => void; title?: string }) {
  const rows: [string, React.ReactNode][] = p ? [
    ["Item name", p.itemName], ["Category", p.category], ["Added on", formatDate(p.addedOn)],
    ...(p.metal !== "silver" ? [["Gold weight", `${p.goldWeight.toFixed(3)} g · ${p.karat}`], ["Net gold weight", `${p.netGoldWeight.toFixed(3)} g`]] as [string, string][] : []),
    ...(p.metal === "diamond" ? [...p.diamonds.map((d, i) => [`Diamond ${i + 1}`, `${DIAMOND_KIND[d.kind]} · ${d.quality || "no quality"} · ${d.weight.toFixed(3)} ct${d.stoneWeight ? ` + ${d.stoneWeight.toFixed(3)} ct stones` : ""}`]), ["Total diamond weight", `${p.diamondWeight.toFixed(3)} ct`], ["Total color stones", `${p.stoneWeight.toFixed(3)} ct`]] as [string, string][] : []),
    ...(p.metal === "silver" ? [["Silver weight", `${p.silverWeight.toFixed(3)} g`], ["Purity", String(p.silverPurity || "—")]] as [string, string][] : []),
    ["Labour", `${p.labourPct || 0}% · ${fmtINR(p.labourAmount)}`], ["Total cost", p.totalCost ? fmtINR(p.totalCost) : "—"],
    ["Source", <SourceTag key="s" s={p.source} />], ["Lot / bill", p.lot || "—"], ["Vendor", p.vendor || "—"], ["Karigar", p.karigar || "—"],
    ["Status", <StatusTag key="t" s={p.status} />], ["Comment", p.comment || "—"],
  ] : [];
  return (
    <AppModal open={!!p} onClose={onClose} maxWidth="sm:max-w-[520px]" headerBg="bg-zinc-50"
      icon={p ? <Thumb p={p} size="h-10 w-10" /> : <Package className="h-5 w-5" />}
      title={title ?? p?.stockId ?? ""} subtitle={p ? `${METAL[p.metal].name} jewellery` : ""} primaryLabel="Close" onPrimary={onClose}
      footer={<div className="px-6 py-3.5 border-t border-border flex justify-end"><button onClick={onClose} className="h-9 px-5 rounded-[10px] bg-foreground text-background text-sm font-semibold">Close</button></div>}>
      <div className="px-6 py-4 max-h-[60vh] overflow-y-auto space-y-4">
        {p && p.images.length > 0 && <div className="flex gap-2 flex-wrap">{p.images.map((src, i) => <img key={i} src={src} alt={`Image ${i + 1}`} className="h-20 w-20 rounded-lg object-cover border border-border" />)}</div>}
        <dl className="divide-y divide-border">
          {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2 text-sm"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium text-right">{v}</dd></div>)}
        </dl>
      </div>
    </AppModal>
  );
}
