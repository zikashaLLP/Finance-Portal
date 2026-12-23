import { todayISO } from "@/lib/utils";
import { useGoldBook } from "@/modules/gold/book/GoldBook";
import type { BookEntry } from "@/modules/gold/book/model";
import { useStock } from "@/modules/stock/book/StockStore";
import type { StockPiece } from "@/modules/stock/book/model";
import { getDiamondState, setDiamondState, stockFor } from "@/modules/diamond/data/diamondBook";
import { useSilverBook } from "@/modules/silver/book/SilverBook";
import {
  getJewelleryState, held, nextWorkOrderNo, setJewelleryState,
  type JewelleryOrder, type Material, type OrderStatus, type WorkOrder, type WOStatus,
} from "./jewelleryBook";

/* The whole jewellery flow in one place. Every action returns an error to show, or null when done.
   Order and work order statuses move together:
   - from stock: Pending → Confirmed (piece reserved) → Completed → Delivered (piece sold)
   - new (make): Pending → Confirmed (work order made) → In Process (work order in progress)
                 → Completed (piece received into stock, reserved) → Delivered (piece sold)
   - Cancelled before Delivered: piece back to Available, what the karigar holds back into our stock. */

const now = () => new Date().toISOString();
const uid = (p: string) => `${p}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

export function useFlow() {
  const gold = useGoldBook();
  const silver = useSilverBook();
  const stock = useStock();

  const setOrder = (id: string, patch: Partial<JewelleryOrder>) =>
    setJewelleryState((s) => ({ ...s, orders: s.orders.map((o) => (o.id === id ? { ...o, ...patch } : o)) }));
  const setWO = (id: string, patch: Partial<WorkOrder>) =>
    setJewelleryState((s) => ({ ...s, workOrders: s.workOrders.map((w) => (w.id === id ? { ...w, ...patch } : w)) }));
  const orderOf = (wo: WorkOrder) => getJewelleryState().orders.find((o) => o.id === wo.orderId);
  const woOf = (o: JewelleryOrder) => getJewelleryState().workOrders.find((w) => w.id === o.workOrderId);
  const pieceStatus = (id: string, status: StockPiece["status"]) => { if (id && stock.pieces.some((p) => p.id === id)) stock.setStatus([id], status); };

  /** Put material into our stock (dir "return") or take it out (dir "issue"), linked to the work order. */
  function moveMaterial(wo: WorkOrder, m: Omit<Material, "id" | "ref">): Material | string {
    const id = uid("m"), note = `${wo.no}${m.note ? ` · ${m.note}` : ""}`;
    if (m.type === "gold") {
      const e: BookEntry = { id: `wo-${id}`, section: "pure", kind: m.dir, date: m.date, createdAt: now(), party: wo.karigar, weight: m.weight, purity: m.purity, rate: 0, amount: 0, gst: 0, note };
      const err = gold.saveEntry(e);
      if (err) return err;
      return { ...m, id, ref: e.id };
    }
    if (m.type === "diamond") {
      if (m.dir === "issue") {
        const have = stockFor(getDiamondState(), m.quality);
        if (m.weight > have + 1e-9) return `Only ${have.toFixed(3)} ct of ${m.quality} is in stock.`;
      }
      const ref = `wo-${id}`;
      setDiamondState((s) => ({ ...s, issues: [...s.issues, { id: ref, date: m.date, quality: m.quality, weight: m.dir === "issue" ? m.weight : -m.weight, issuedTo: wo.karigar, comment: m.dir === "issue" ? note : `Returned · ${note}` }] }));
      return { ...m, id, ref };
    }
    /* silver: pure silver in Silver Management (the book refuses to issue more than is in stock) */
    const e: BookEntry = { id: `wo-${id}`, section: "pure", kind: m.dir, date: m.date, createdAt: now(), party: wo.karigar, weight: m.weight, purity: m.purity, rate: 0, amount: 0, gst: 0, note };
    const err = silver.saveEntry(e as never);
    if (err) return err;
    const ref = e.id;
    return { ...m, id, ref };
  }

  /** Bring back everything the karigar still holds on this work order. */
  function returnAll(wo: WorkOrder, note: string): string | null {
    const back: Material[] = [];
    for (const h of held(wo)) {
      const r = moveMaterial(wo, { date: todayISO(), dir: "return", type: h.type, weight: h.weight, purity: h.purity, quality: h.quality, note });
      if (typeof r === "string") return r;
      back.push(r);
    }
    if (back.length) setWO(wo.id, { materials: [...latestWO(wo).materials, ...back] });
    return null;
  }

  const latestWO = (wo: WorkOrder) => getJewelleryState().workOrders.find((w) => w.id === wo.id) ?? wo;

  const api = {
    saveOrder(o: JewelleryOrder): string | null {
      const s = getJewelleryState();
      const exists = s.orders.some((x) => x.id === o.id);
      if (o.mode === "stock") {
        const p = stock.pieces.find((x) => x.id === o.pieceId);
        if (!p) return "Choose a piece from stock.";
        const taken = s.orders.find((x) => x.id !== o.id && x.pieceId === o.pieceId && x.status !== "cancelled" && x.status !== "delivered");
        if (taken) return `${p.stockId} is already on order ${taken.no}.`;
        if (p.status === "sold") return `${p.stockId} is already sold.`;
      }
      setJewelleryState((st) => ({ ...st, orders: exists ? st.orders.map((x) => (x.id === o.id ? o : x)) : [o, ...st.orders] }));
      return null;
    },

    confirm(o: JewelleryOrder): string | null {
      if (o.status !== "pending") return "Only a pending order can be confirmed.";
      if (o.mode === "stock") {
        const p = stock.pieces.find((x) => x.id === o.pieceId);
        if (!p || p.status !== "available") return "That piece is no longer available.";
        pieceStatus(o.pieceId, "reserved");
        setOrder(o.id, { status: "confirmed" });
        return null;
      }
      const s = getJewelleryState();
      const wo: WorkOrder = {
        id: uid("wo"), no: nextWorkOrderNo(s), orderId: o.id, orderNo: o.no, metal: o.metal, spec: o.spec,
        karigar: "", labour: 0, target: o.target, status: "pending", notes: o.notes, materials: [], pieceId: "", createdAt: now(),
      };
      setJewelleryState((st) => ({ ...st, workOrders: [wo, ...st.workOrders], orders: st.orders.map((x) => (x.id === o.id ? { ...x, status: "confirmed" as OrderStatus, workOrderId: wo.id } : x)) }));
      return null;
    },

    /** From-stock orders only: the piece is ready to hand over. */
    complete(o: JewelleryOrder): string | null {
      if (o.mode !== "stock" || o.status !== "confirmed") return "Only a confirmed from-stock order can be completed here.";
      setOrder(o.id, { status: "completed" });
      return null;
    },

    deliver(o: JewelleryOrder): string | null {
      if (o.status !== "completed") return "Only a completed order can be delivered.";
      pieceStatus(o.pieceId, "sold");
      setOrder(o.id, { status: "delivered", deliveredOn: todayISO() });
      return null;
    },

    cancelOrder(o: JewelleryOrder): string | null {
      if (o.status === "delivered" || o.status === "cancelled") return "This order can't be cancelled.";
      const wo = woOf(o);
      if (wo && wo.status !== "cancelled") {
        const err = returnAll(wo, "order cancelled");
        if (err) return err;
        setWO(wo.id, { status: wo.status === "received" ? "received" : "cancelled" });
      }
      /* a reserved piece (picked from stock, or already made) goes back to Available */
      if (o.pieceId) pieceStatus(o.pieceId, "available");
      setOrder(o.id, { status: "cancelled" });
      return null;
    },

    assign(wo: WorkOrder, karigar: string, labour: number, target: string | null, notes: string): string | null {
      if (wo.status !== "pending" && wo.status !== "assigned") return "The karigar can only be changed before work starts.";
      if (!karigar) return "Choose the karigar.";
      setWO(wo.id, { karigar, labour, target, notes, status: "assigned", assignedOn: wo.assignedOn ?? todayISO() });
      return null;
    },

    /** Karigar starts: the jewellery order moves to In Process by itself. */
    start(wo: WorkOrder): string | null {
      if (wo.status !== "assigned") return "Assign a karigar first.";
      setWO(wo.id, { status: "in_progress", startedOn: todayISO() });
      const o = orderOf(wo);
      if (o) setOrder(o.id, { status: "in_process" });
      return null;
    },

    /** Issue material (also extra material the karigar asks for). Taken out of our stock, into the karigar ledger. */
    issue(wo: WorkOrder, m: Omit<Material, "id" | "ref" | "dir">): string | null {
      if (wo.status !== "assigned" && wo.status !== "in_progress") return "Material can be issued once a karigar is assigned.";
      if (!(m.weight > 0)) return "Enter the weight.";
      const r = moveMaterial(wo, { ...m, dir: "issue" });
      if (typeof r === "string") return r;
      setWO(wo.id, { materials: [...latestWO(wo).materials, r] });
      return null;
    },

    /** Karigar hands over the piece: into jewellery stock (source Karigar, reserved for the order); leftovers back to our stock. */
    receive(wo: WorkOrder, piece: StockPiece, leftovers: Omit<Material, "id" | "ref" | "dir">[]): string | null {
      if (wo.status !== "in_progress") return "Only a work order in progress can be received.";
      const hold = held(wo);
      for (const l of leftovers) {
        const h = hold.find((x) => x.type === l.type && x.quality === l.quality && x.purity === l.purity);
        if (l.weight > (h?.weight ?? 0) + 1e-9) return `Leftover ${l.type} can't be more than the karigar holds (${(h?.weight ?? 0).toFixed(3)}).`;
      }
      const err = stock.save({ ...piece, source: "karigar", karigar: wo.karigar, lot: wo.no, vendor: "", status: "reserved" });
      if (err) return err;
      const back: Material[] = [];
      for (const l of leftovers.filter((x) => x.weight > 0)) {
        const r = moveMaterial(wo, { ...l, dir: "return", note: "leftover" });
        if (typeof r === "string") return r;
        back.push(r);
      }
      setWO(wo.id, { status: "received", receivedOn: todayISO(), pieceId: piece.id, materials: [...latestWO(wo).materials, ...back] });
      const o = orderOf(wo);
      if (o) setOrder(o.id, { status: "completed", pieceId: piece.id });
      return null;
    },

    /** Cancel from Karigar Management: same as cancelling the jewellery order. */
    cancelWorkOrder(wo: WorkOrder): string | null {
      const o = orderOf(wo);
      if (o) return api.cancelOrder(o);
      const err = returnAll(wo, "work order cancelled");
      if (err) return err;
      setWO(wo.id, { status: "cancelled" as WOStatus });
      return null;
    },
  };
  return api;
}
