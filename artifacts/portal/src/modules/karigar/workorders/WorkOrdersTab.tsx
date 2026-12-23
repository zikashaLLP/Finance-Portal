import { useEffect, useState } from "react";
import { Download, Eye, Search, Wrench } from "lucide-react";
import { toast } from "sonner";
import { cn, formatDate } from "@/lib/utils";
import { useStock } from "@/modules/stock/book/StockStore";
import { METAL } from "@/modules/stock/book/model";
import { MATERIAL_UNIT, WO_CLS, WO_STATUS, held, specLine, useJewelleryState, type WorkOrder, type WOStatus } from "@/modules/jewellery/data/jewelleryBook";
import { useFlow } from "@/modules/jewellery/data/useFlow";
import { BTN, BTN_DANGER, BTN_MAIN, Facts, SidePanel, Steps } from "@/modules/jewellery/components/SidePanel";
import { AssignForm, IssueForm, ReceiveForm } from "./forms";
import { downloadWorkOrderPdf } from "./pdf";

const TABS: ("all" | WOStatus)[] = ["all", "pending", "assigned", "in_progress", "received", "cancelled"];
const STEPS = ["Pending", "Karigar assigned", "In progress", "Received"];
export const WOPill = ({ s }: { s: WOStatus }) => <span className={cn("text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap", WO_CLS[s])}>{WO_STATUS[s]}</span>;
const matName = (m: { type: string; quality: string; purity: number }) => (m.type === "diamond" ? `Diamond ${m.quality}` : `${m.type === "gold" ? "Gold" : "Silver"} ${m.purity}`);
/** Open work orders only: once received the rest is in the piece; once cancelled it is back with us. */
const holdText = (wo: WorkOrder) => (wo.status === "received" || wo.status === "cancelled" ? "" : heldText(wo));
const heldText = (wo: WorkOrder) => held(wo).map((h) => `${matName(h)} ${h.weight.toFixed(3)} ${MATERIAL_UNIT[h.type as keyof typeof MATERIAL_UNIT]}`).join(" · ");

/** Karigar Management → Work Orders: made from confirmed "New (make)" jewellery orders. */
export default function WorkOrdersTab() {
  const js = useJewelleryState();
  const { pieces } = useStock();
  const flow = useFlow();
  const [tab, setTab] = useState<(typeof TABS)[number]>("all");
  const [search, setSearch] = useState("");
  const [viewId, setViewId] = useState<string | null>(null);
  const [form, setForm] = useState<{ kind: "assign" | "issue" | "receive"; wo: WorkOrder } | null>(null);
  const [askCancel, setAskCancel] = useState(false);

  /* /karigar?wo=<id> opens that work order (link from the jewellery order) */
  useEffect(() => { const id = new URLSearchParams(window.location.search).get("wo"); if (id) setViewId(id); }, []);

  const q = search.trim().toLowerCase();
  const list = js.workOrders
    .filter((w) => tab === "all" || w.status === tab)
    .filter((w) => !q || [w.no, w.orderNo, w.karigar, w.spec.itemName].some((t) => t.toLowerCase().includes(q)))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const count = (s: (typeof TABS)[number]) => (s === "all" ? js.workOrders.length : js.workOrders.filter((w) => w.status === s).length);
  const wo = js.workOrders.find((w) => w.id === viewId) ?? null;
  const piece = wo ? pieces.find((p) => p.id === wo.pieceId) : undefined;

  const run = (msg: string, f: () => string | null) => { const e = f(); if (e) toast.error(e); else toast.success(msg); setAskCancel(false); };
  const done = (m: string) => toast.success(m);
  const close = () => { setViewId(null); setAskCancel(false); if (window.location.search) window.history.replaceState(null, "", window.location.pathname); };

  let footer: React.ReactNode = null;
  if (wo) {
    const open = wo.status !== "received" && wo.status !== "cancelled";
    footer = askCancel ? (
      <>
        <span className="mr-auto text-sm text-rose-700">Cancel {wo.no} and its order {wo.orderNo}? What the karigar holds comes back to our stock.</span>
        <button className={BTN} onClick={() => setAskCancel(false)}>Keep</button>
        <button className={BTN_DANGER} onClick={() => run(`${wo.no} cancelled`, () => flow.cancelWorkOrder(wo))}>Yes, cancel</button>
      </>
    ) : (
      <>
        {open && <button className={cn(BTN_DANGER, "mr-auto")} onClick={() => setAskCancel(true)}>Cancel</button>}
        {wo.karigar && <button className={cn(BTN, "inline-flex items-center gap-1.5")} onClick={() => downloadWorkOrderPdf(wo)}><Download className="h-3.5 w-3.5" /> Work order PDF</button>}
        {(wo.status === "pending" || wo.status === "assigned") && <button className={wo.status === "pending" ? BTN_MAIN : BTN} onClick={() => setForm({ kind: "assign", wo })}>{wo.status === "pending" ? "Assign karigar" : "Change karigar"}</button>}
        {wo.status === "assigned" && <button className={BTN_MAIN} onClick={() => run(`${wo.no} in progress · order ${wo.orderNo} is In Process`, () => flow.start(wo))}>Start work</button>}
        {wo.status === "in_progress" && <button className={BTN} onClick={() => setForm({ kind: "issue", wo })}>Issue material</button>}
        {wo.status === "assigned" && <button className={BTN} onClick={() => setForm({ kind: "issue", wo })}>Issue material</button>}
        {wo.status === "in_progress" && <button className={BTN_MAIN} onClick={() => setForm({ kind: "receive", wo })}>Receive piece</button>}
      </>
    );
  }

  return (
    <div className="space-y-5">
      <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
        <div className="flex items-center gap-1 px-4 border-b border-border overflow-x-auto no-scrollbar">
          {TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)} className={cn("px-3.5 py-3 text-sm font-medium border-b-2 -mb-px whitespace-nowrap", tab === t ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
              {t === "all" ? "All" : WO_STATUS[t]} <span className="ml-1 text-xs tabular-nums text-muted-foreground">{count(t)}</span>
            </button>
          ))}
        </div>
        <div className="px-5 py-3 border-b border-border flex items-center gap-3 flex-wrap">
          <div className="relative w-72 max-w-full">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input aria-label="Search work orders" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search WO, order, karigar, item…" className="h-9 w-full pl-9 pr-3 rounded-lg border border-zinc-200 bg-zinc-50 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-foreground/10" />
          </div>
          <p className="text-xs text-muted-foreground">Work orders are made when a New (make) jewellery order is confirmed.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="bg-zinc-50 border-b border-border">
              {["Work order", "Order", "Item", "Karigar", "Target", ...(tab === "all" ? ["Status"] : []), "With karigar", ""].map((h) => (
                <th key={h} className="px-4 first:pl-5 py-2.5 text-left text-xs font-semibold text-muted-foreground whitespace-nowrap">{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {list.map((w) => (
                <tr key={w.id} className="border-b border-border last:border-0 hover:bg-zinc-50/60">
                  <td className="pl-5 px-4 py-2.5 font-semibold whitespace-nowrap">{w.no}<p className="text-[11px] font-normal text-muted-foreground">{METAL[w.metal].name}</p></td>
                  <td className="px-4 py-2.5 whitespace-nowrap">{w.orderNo}</td>
                  <td className="px-4 py-2.5 max-w-[260px]"><p className="font-medium">{w.spec.itemName}</p><p className="text-[11px] text-muted-foreground">{specLine(w.spec, w.metal)}</p></td>
                  <td className="px-4 py-2.5 whitespace-nowrap">{w.karigar || <span className="text-muted-foreground">Not assigned</span>}</td>
                  <td className="px-4 py-2.5 text-muted-foreground whitespace-nowrap">{w.target ? formatDate(w.target) : "—"}</td>
                  {tab === "all" && <td className="px-4 py-2.5"><WOPill s={w.status} /></td>}
                  <td className="px-4 py-2.5 text-xs text-muted-foreground">{holdText(w) || "—"}</td>
                  <td className="px-4 py-2.5"><button aria-label={`View ${w.no}`} onClick={() => setViewId(w.id)} className="h-7 w-7 rounded border border-border flex items-center justify-center text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"><Eye className="h-3.5 w-3.5" /></button></td>
                </tr>
              ))}
              {!list.length && <tr><td colSpan={8} className="px-5 py-12 text-center text-sm text-muted-foreground">{js.workOrders.length ? "No work orders match." : "No work orders yet. Confirm a New (make) order in Jewellery Management."}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <SidePanel open={!!wo} onClose={close} icon={<Wrench className="h-5 w-5" />} tone="bg-violet-50" title={wo ? `${wo.no} · ${wo.spec.itemName}` : ""}
        subtitle={wo ? <>For order {wo.orderNo} · <WOPill s={wo.status} /></> : ""} footer={footer}>
        {wo && <>
          <Steps steps={STEPS} at={STEPS.indexOf(WO_STATUS[wo.status])} stopped={wo.status === "cancelled" ? "Cancelled" : undefined} />
          <Facts rows={[
            ["Karigar", wo.karigar || "Not assigned"], ["Labour / making", wo.labour ? `₹${wo.labour.toLocaleString("en-IN")}` : "—"],
            ["Target date", wo.target ? formatDate(wo.target) : "—"], ["Item", `${wo.spec.itemName} · ${specLine(wo.spec, wo.metal)}`],
            ...wo.spec.diamonds.map((d, i) => [`Diamond ${i + 1}`, `${d.kind === "Solitaire" ? "Solitaire" : "Loose"} · ${d.quality} · ${d.weight.toFixed(3)} ct`] as [string, string]),
            wo.status === "received" ? ["Used in piece", heldText(wo) || "—"] : ["With karigar now", holdText(wo) || "—"],
            ...(piece ? [["Received piece", `${piece.stockId} · ${piece.itemName} (${piece.status})`]] as [string, string][] : []),
            ["Notes", wo.notes || "—"],
          ]} />
          <div>
            <p className="text-xs font-semibold text-muted-foreground mb-2">Material issued and returned</p>
            <div className="rounded-xl border border-zinc-200 overflow-hidden">
              <table className="w-full text-sm tabular-nums">
                <tbody>
                  {wo.materials.map((m) => (
                    <tr key={m.id} className="border-b border-zinc-200 last:border-0">
                      <td className="px-3 py-2 text-muted-foreground whitespace-nowrap">{formatDate(m.date)}</td>
                      <td className={cn("px-3 py-2 font-semibold", m.dir === "issue" ? "text-rose-600" : "text-emerald-700")}>{m.dir === "issue" ? "Issued" : "Returned"}</td>
                      <td className="px-3 py-2">{matName(m)}</td>
                      <td className="px-3 py-2 text-right whitespace-nowrap">{m.weight.toFixed(3)} {MATERIAL_UNIT[m.type]}</td>
                      <td className="px-3 py-2 text-muted-foreground">{m.note || ""}</td>
                    </tr>
                  ))}
                  {!wo.materials.length && <tr><td className="px-3 py-4 text-center text-muted-foreground">Nothing issued yet.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </>}
      </SidePanel>

      <AssignForm wo={form?.kind === "assign" ? form.wo : null} onClose={() => setForm(null)} onDone={done} />
      <IssueForm wo={form?.kind === "issue" ? form.wo : null} onClose={() => setForm(null)} onDone={done} />
      <ReceiveForm wo={form?.kind === "receive" ? form.wo : null} onClose={() => setForm(null)} onDone={done} />
    </div>
  );
}
