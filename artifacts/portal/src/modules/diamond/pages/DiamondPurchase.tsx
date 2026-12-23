import { useState } from "react";
import { Edit, Plus, Search, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn, formatDate } from "@/lib/utils";
import ConfirmDelete from "../components/ConfirmDelete";
import DiamondPurchaseForm from "../components/DiamondPurchaseForm";
import { setDiamondState, stockFor, useDiamondState, type DiamondPurchase } from "../data/diamondBook";

const inr = (n: number) => "₹" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n);
const ICON_BTN = "h-7 w-7 rounded border border-border flex items-center justify-center transition-colors";

export default function DiamondPurchase() {
  const store = useDiamondState();
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState<"all" | "Loose" | "Solitaire">("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<DiamondPurchase | null>(null);
  const [deleting, setDeleting] = useState<DiamondPurchase | null>(null);

  const q = search.trim().toLowerCase();
  const rows = store.purchases
    .filter((p) => (kind === "all" || p.kind === kind) && (!q || [p.vendor, p.lot, p.quality, p.comment].some((t) => t.toLowerCase().includes(q))))
    .sort((a, b) => b.date.localeCompare(a.date));
  const ct = rows.reduce((t, p) => t + p.weight, 0), spend = rows.reduce((t, p) => t + p.total, 0);

  /** A change can't leave any quality below zero (its carats may already be issued or sold). */
  function check(p: DiamondPurchase): string | null {
    const after = (quality: string) => stockFor(store, quality, p.id) + (p.quality === quality ? p.weight : 0);
    const old = store.purchases.find((x) => x.id === p.id);
    for (const quality of new Set([p.quality, old?.quality].filter(Boolean) as string[]))
      if (after(quality) < -1e-9) return `${quality} would go below zero: ${(-after(quality)).toFixed(3)} ct more has already been issued or sold.`;
    return null;
  }

  function save(p: DiamondPurchase) {
    const isNew = !store.purchases.some((x) => x.id === p.id);
    setDiamondState((s) => ({ ...s, purchases: isNew ? [p, ...s.purchases] : s.purchases.map((x) => (x.id === p.id ? p : x)) }));
    toast.success(isNew ? `Purchase of ${p.weight.toFixed(3)} ct ${p.quality} added` : "Purchase saved");
  }

  function askDelete(p: DiamondPurchase) {
    const left = stockFor(store, p.quality, p.id);
    if (left < -1e-9) { toast.error("Can't delete this purchase", { description: `More ${p.quality} has already been issued or sold than would be left.` }); return; }
    setDeleting(p);
  }

  return (
    <div className="h-full overflow-y-auto no-scrollbar px-8 pt-6 pb-10 space-y-5">
      <div className="flex items-start gap-3 flex-wrap">
        <span className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center"><ShoppingBag className="h-5 w-5" /></span>
        <div>
          <h2 className="text-lg font-semibold leading-tight">Diamond Purchase</h2>
          <p className="text-xs text-muted-foreground">Diamonds bought from vendors. Each purchase adds to that quality's stock in Quality Tracking.</p>
        </div>
        <button onClick={() => { setEditing(null); setFormOpen(true); }} className="ml-auto flex items-center gap-1.5 h-9 px-4 rounded-lg bg-foreground text-background text-sm font-medium hover:bg-foreground/90">
          <Plus className="h-4 w-4" /> New Purchase
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[["Purchases", String(rows.length)], ["Carats bought", `${ct.toFixed(3)} ct`], ["Amount", inr(spend)]].map(([l, v]) => (
          <div key={l} className="rounded-2xl border border-border bg-card px-4 py-3.5"><p className="text-xs text-muted-foreground">{l}</p><p className="mt-1 text-xl font-semibold tabular-nums">{v}</p></div>
        ))}
      </div>

      <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-3 border-b border-border flex-wrap">
          <div className="relative">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input aria-label="Search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search vendor, lot, quality…"
              className="h-9 w-64 pl-9 pr-3 rounded-lg border border-zinc-200 bg-zinc-50 text-sm focus:outline-none focus:ring-2 focus:ring-foreground/10" />
          </div>
          <div className="flex items-center gap-1 bg-zinc-100 rounded-lg p-1">
            {(["all", "Loose", "Solitaire"] as const).map((k) => (
              <button key={k} onClick={() => setKind(k)} className={cn("px-3 py-1.5 rounded-md text-xs font-semibold", kind === k ? "bg-white shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                {k === "all" ? "All" : k === "Loose" ? "Loose" : "Solitaire"}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm tabular-nums">
            <thead><tr className="bg-zinc-50 border-b border-border">
              {["Date", "Vendor", "Lot / bill", "Type", "Quality", "Weight", "Rate / ct", "Total", "Payment", "Comment", "Actions"].map((h) => (
                <th key={h} className="px-4 first:pl-5 py-2.5 text-left text-xs font-semibold text-muted-foreground whitespace-nowrap">{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="border-b border-border last:border-0 hover:bg-zinc-50/60">
                  <td className="pl-5 px-4 py-2.5 whitespace-nowrap text-muted-foreground">{formatDate(p.date)}</td>
                  <td className="px-4 py-2.5 font-medium whitespace-nowrap">{p.vendor}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{p.lot || "—"}</td>
                  <td className="px-4 py-2.5">{p.kind}</td>
                  <td className="px-4 py-2.5 font-semibold">{p.quality}</td>
                  <td className="px-4 py-2.5 whitespace-nowrap">{p.weight.toFixed(3)} ct</td>
                  <td className="px-4 py-2.5">{p.weight ? inr(p.total / p.weight) : "—"}</td>
                  <td className="px-4 py-2.5 font-semibold">{inr(p.total)}</td>
                  <td className="px-4 py-2.5">{p.payment}</td>
                  <td className="px-4 py-2.5 text-muted-foreground max-w-[200px] truncate">{p.comment || "—"}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-1">
                      <button aria-label={`Edit purchase ${p.lot || p.id}`} onClick={() => { setEditing(p); setFormOpen(true); }} className={cn(ICON_BTN, "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground")}><Edit className="h-3.5 w-3.5" /></button>
                      <button aria-label={`Delete purchase ${p.lot || p.id}`} onClick={() => askDelete(p)} className={cn(ICON_BTN, "text-red-400 hover:bg-red-50 hover:border-red-200")}><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={11} className="px-5 py-10 text-center text-sm text-muted-foreground">{q || kind !== "all" ? "No purchases match." : "No diamond purchases yet."}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <DiamondPurchaseForm open={formOpen} editing={editing} check={check} onSave={save} onClose={() => { setFormOpen(false); setEditing(null); }} />
      <ConfirmDelete what={deleting ? `this purchase of ${deleting.weight.toFixed(3)} ct ${deleting.quality}` : null} detail="That quality's stock goes down by this weight."
        onCancel={() => setDeleting(null)} onConfirm={() => { if (deleting) { setDiamondState((s) => ({ ...s, purchases: s.purchases.filter((x) => x.id !== deleting.id) })); toast.success("Purchase deleted"); } setDeleting(null); }} />
    </div>
  );
}
