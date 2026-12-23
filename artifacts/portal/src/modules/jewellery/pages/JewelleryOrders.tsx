import { useState } from "react";
import { Edit, Eye, Plus, Search, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { cn, formatDate } from "@/lib/utils";
import { useStock } from "@/modules/stock/book/StockStore";
import { METAL, type Metal } from "@/modules/stock/book/model";
import { ORDER_STATUS, specLine, useJewelleryState, type JewelleryOrder, type OrderStatus } from "../data/jewelleryBook";
import { useFlow } from "../data/useFlow";
import OrderForm from "../components/OrderForm";
import OrderDetails, { StatusPill } from "../components/OrderDetails";

const TABS: ("all" | OrderStatus)[] = ["all", "pending", "confirmed", "in_process", "completed", "delivered", "cancelled"];
const ICON_BTN = "h-7 w-7 rounded border border-border flex items-center justify-center text-muted-foreground hover:bg-sidebar-accent hover:text-foreground";

/** Jewellery Management → Gold / Diamond / Silver: the same page for each metal. */
export default function JewelleryOrders({ metal }: { metal: Metal }) {
  const js = useJewelleryState();
  const { pieces } = useStock();
  const flow = useFlow();
  const [tab, setTab] = useState<(typeof TABS)[number]>("all");
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<JewelleryOrder | null>(null);
  const [view, setView] = useState<JewelleryOrder | null>(null);

  const mine = js.orders.filter((o) => o.metal === metal);
  const q = search.trim().toLowerCase();
  const pieceOf = (o: JewelleryOrder) => pieces.find((p) => p.id === o.pieceId);
  const rows = mine
    .filter((o) => tab === "all" || o.status === tab)
    .filter((o) => !q || [o.no, o.client, o.spec.itemName, pieceOf(o)?.stockId ?? "", pieceOf(o)?.itemName ?? "", o.notes].some((t) => t.toLowerCase().includes(q)))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const count = (s: (typeof TABS)[number]) => (s === "all" ? mine.length : mine.filter((o) => o.status === s).length);
  const woNo = (o: JewelleryOrder) => js.workOrders.find((w) => w.id === o.workOrderId)?.no;

  function save(o: JewelleryOrder) {
    const isNew = !js.orders.some((x) => x.id === o.id);
    const e = flow.saveOrder(o);
    if (!e) toast.success(isNew ? `Order ${o.no} added` : `Order ${o.no} saved`);
    return e;
  }

  const name = METAL[metal].name;
  return (
    <div className="h-full overflow-y-auto no-scrollbar px-8 pt-6 pb-10 space-y-5">
      <div className="flex items-start gap-3 flex-wrap">
        <span className="h-10 w-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center"><ShoppingBag className="h-5 w-5" /></span>
        <div>
          <h2 className="text-lg font-semibold leading-tight">{name} Jewellery Orders</h2>
          <p className="text-xs text-muted-foreground">Sell a piece from stock, or have a karigar make it. Delivered orders mark the stock piece Sold.</p>
        </div>
        <button onClick={() => { setEditing(null); setFormOpen(true); }} className="ml-auto flex items-center gap-1.5 h-9 px-4 rounded-lg bg-foreground text-background text-sm font-medium hover:bg-foreground/90">
          <Plus className="h-4 w-4" /> New order
        </button>
      </div>

      <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
        <div className="flex items-center gap-1 px-4 border-b border-border overflow-x-auto no-scrollbar">
          {TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)} className={cn("px-3.5 py-3 text-sm font-medium border-b-2 -mb-px whitespace-nowrap", tab === t ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
              {t === "all" ? "All" : ORDER_STATUS[t]} <span className="ml-1 text-xs tabular-nums text-muted-foreground">{count(t)}</span>
            </button>
          ))}
        </div>
        <div className="px-5 py-3 border-b border-border">
          <div className="relative w-72 max-w-full">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input aria-label="Search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search order, client, item…" className="h-9 w-full pl-9 pr-3 rounded-lg border border-zinc-200 bg-zinc-50 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-foreground/10" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="bg-zinc-50 border-b border-border">
              {["Order", "Date", "Client", "Type", "Item", "Target", ...(tab === "all" ? ["Status"] : []), "Work order", "Actions"].map((h) => (
                <th key={h} className="px-4 first:pl-5 py-2.5 text-left text-xs font-semibold text-muted-foreground whitespace-nowrap">{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {rows.map((o) => {
                const p = pieceOf(o);
                return (
                  <tr key={o.id} className="border-b border-border last:border-0 hover:bg-zinc-50/60">
                    <td className="pl-5 px-4 py-2.5 font-semibold whitespace-nowrap">{o.no}</td>
                    <td className="px-4 py-2.5 text-muted-foreground whitespace-nowrap">{formatDate(o.orderDate)}</td>
                    <td className="px-4 py-2.5 font-medium whitespace-nowrap">{o.client}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap">{o.mode === "stock" ? "From stock" : "New (make)"}</td>
                    <td className="px-4 py-2.5 max-w-[280px]">
                      {p ? <><p className="font-medium">{p.stockId} · {p.itemName}</p>{o.mode === "make" && <p className="text-[11px] text-muted-foreground">made on {woNo(o)}</p>}</>
                        : <><p className="font-medium">{o.spec.itemName || "—"}</p><p className="text-[11px] text-muted-foreground">{specLine(o.spec, metal)}</p></>}
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground whitespace-nowrap">{o.target ? formatDate(o.target) : "—"}</td>
                    {tab === "all" && <td className="px-4 py-2.5"><StatusPill o={o} /></td>}
                    <td className="px-4 py-2.5 text-muted-foreground whitespace-nowrap">{woNo(o) ?? "—"}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-1">
                        <button aria-label={`View ${o.no}`} onClick={() => setView(o)} className={ICON_BTN}><Eye className="h-3.5 w-3.5" /></button>
                        {o.status === "pending" && <button aria-label={`Edit ${o.no}`} onClick={() => { setEditing(o); setFormOpen(true); }} className={ICON_BTN}><Edit className="h-3.5 w-3.5" /></button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!rows.length && <tr><td colSpan={9} className="px-5 py-12 text-center text-sm text-muted-foreground">{mine.length ? "No orders match." : `No ${name.toLowerCase()} jewellery orders yet. Add one with New order.`}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <OrderForm open={formOpen} metal={metal} editing={editing} onSave={save} onClose={() => { setFormOpen(false); setEditing(null); }} />
      <OrderDetails order={view} onClose={() => setView(null)} onEdit={(o) => { setEditing(o); setFormOpen(true); }} />
    </div>
  );
}
