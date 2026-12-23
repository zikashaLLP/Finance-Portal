import { useState } from "react";
import { Link } from "wouter";
import { ClipboardList } from "lucide-react";
import { toast } from "sonner";
import { cn, formatDate } from "@/lib/utils";
import { useStock } from "@/modules/stock/book/StockStore";
import { specs } from "@/modules/stock/book/model";
import { ORDER_CLS, ORDER_STATUS, WO_STATUS, specLine, useJewelleryState, type JewelleryOrder } from "../data/jewelleryBook";
import { useFlow } from "../data/useFlow";
import { BTN, BTN_DANGER, BTN_MAIN, Facts, SidePanel, Steps } from "./SidePanel";

export const StatusPill = ({ o }: { o: JewelleryOrder }) => <span className={cn("text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap", ORDER_CLS[o.status])}>{ORDER_STATUS[o.status]}</span>;

const STOCK_STEPS = ["Pending", "Confirmed", "Completed", "Delivered"];
const MAKE_STEPS = ["Pending", "Confirmed", "In Process", "Completed", "Delivered"];
const stepAt = (o: JewelleryOrder) => (o.mode === "stock" ? STOCK_STEPS : MAKE_STEPS).indexOf(ORDER_STATUS[o.status]);

/** Side panel for one order, with the next step as a button. */
export default function OrderDetails({ order, onClose, onEdit }: { order: JewelleryOrder | null; onClose: () => void; onEdit: (o: JewelleryOrder) => void }) {
  const js = useJewelleryState();
  const { pieces } = useStock();
  const flow = useFlow();
  const [askCancel, setAskCancel] = useState(false);
  const o = order ? js.orders.find((x) => x.id === order.id) ?? order : null;
  const piece = o ? pieces.find((p) => p.id === o.pieceId) : undefined;
  const wo = o ? js.workOrders.find((w) => w.id === o.workOrderId) : undefined;

  const run = (label: string, f: () => string | null) => { const e = f(); if (e) toast.error(e); else toast.success(label); setAskCancel(false); };
  const close = () => { setAskCancel(false); onClose(); };

  let footer: React.ReactNode = null;
  if (o) {
    const open = o.status !== "delivered" && o.status !== "cancelled";
    footer = askCancel ? (
      <>
        <span className="mr-auto text-sm text-rose-700">Cancel {o.no}? {o.mode === "stock" ? "The piece goes back to Available." : "The work order is cancelled; what the karigar holds comes back to our stock."}</span>
        <button className={BTN} onClick={() => setAskCancel(false)}>Keep order</button>
        <button className={BTN_DANGER} onClick={() => run(`${o.no} cancelled`, () => flow.cancelOrder(o))}>Yes, cancel</button>
      </>
    ) : (
      <>
        {open && <button className={cn(BTN_DANGER, "mr-auto")} onClick={() => setAskCancel(true)}>Cancel order</button>}
        {o.status === "pending" && <button className={BTN} onClick={() => { close(); onEdit(o); }}>Edit</button>}
        {o.status === "pending" && <button className={BTN_MAIN} onClick={() => run(o.mode === "stock" ? `${o.no} confirmed · piece reserved` : `${o.no} confirmed · work order created`, () => flow.confirm(o))}>Confirm</button>}
        {o.status === "confirmed" && o.mode === "stock" && <button className={BTN_MAIN} onClick={() => run(`${o.no} completed`, () => flow.complete(o))}>Mark completed</button>}
        {(o.status === "confirmed" || o.status === "in_process") && o.mode === "make" && wo && <Link href={`/karigar/work-orders?wo=${wo.id}`} className={cn(BTN_MAIN, "inline-flex items-center")}>Open work order {wo.no}</Link>}
        {o.status === "completed" && <button className={BTN_MAIN} onClick={() => run(`${o.no} delivered · piece sold`, () => flow.deliver(o))}>Mark delivered</button>}
        {!open && <button className={BTN} onClick={close}>Close</button>}
      </>
    );
  }

  return (
    <SidePanel open={!!o} onClose={close} icon={<ClipboardList className="h-5 w-5" />} tone="bg-amber-50"
      title={o ? `${o.no} · ${o.client}` : ""} subtitle={o ? <>{o.mode === "stock" ? "From stock" : "New (make)"} · <StatusPill o={o} /></> : ""} footer={footer}>
      {o && <>
        <Steps steps={o.mode === "stock" ? STOCK_STEPS : MAKE_STEPS} at={stepAt(o)} stopped={o.status === "cancelled" ? "Cancelled" : undefined} />
        <Facts rows={[
          ["Client", o.client], ["Order date", formatDate(o.orderDate)], ["Target delivery", o.target ? formatDate(o.target) : "—"],
          ...(o.mode === "make" ? [["What to make", o.spec.itemName], ["Details", specLine(o.spec, o.metal) || "—"],
            ...o.spec.diamonds.map((d, i) => [`Diamond ${i + 1}`, `${d.kind === "Solitaire" ? "Solitaire" : "Loose"} · ${d.quality} · ${d.weight.toFixed(3)} ct`])] as [string, string][] : []),
          ["Stock piece", piece ? <span key="p">{piece.stockId} · {piece.itemName}<span className="block text-xs font-normal text-muted-foreground">{specs(piece).join(" · ")} · {piece.status}</span></span> : o.mode === "make" ? "Comes into stock when the karigar hands it over" : "—"],
          ...(wo ? [["Work order", <span key="w">{wo.no} · {WO_STATUS[wo.status]}{wo.karigar ? ` · ${wo.karigar}` : ""}</span>]] as [string, React.ReactNode][] : []),
          ...(o.deliveredOn ? [["Delivered on", formatDate(o.deliveredOn)]] as [string, string][] : []),
          ["Notes", o.notes || "—"],
        ]} />
        {o.mode === "make" && (o.status === "confirmed" || o.status === "in_process") && (
          <p className="text-xs text-muted-foreground">This order moves by itself: <b>In Process</b> when the karigar starts, <b>Completed</b> when the piece is received in Karigar Management.</p>
        )}
      </>}
    </SidePanel>
  );
}
