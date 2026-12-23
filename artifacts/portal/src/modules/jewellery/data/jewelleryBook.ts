import { useSyncExternalStore } from "react";
import type { DiamondKind, Metal } from "@/modules/stock/book/model";
import { sampleStock } from "@/modules/stock/book/sample";
import { SAMPLE_ORDERS, SAMPLE_WORK_ORDERS } from "./sample";

/* Jewellery Management data, shared and saved in this browser:
   - orders:     jewellery orders (Jewellery Management → Gold / Diamond / Silver)
   - workOrders: karigar work orders for "New (make)" orders (Karigar Management → Work Orders)
   Material issued on a work order lives in Gold / Diamond / Silver stock as well, linked by `ref`. */

export type OrderStatus = "pending" | "confirmed" | "in_process" | "completed" | "delivered" | "cancelled";
export type OrderMode = "stock" | "make";
export const ORDER_STATUS: Record<OrderStatus, string> = { pending: "Pending", confirmed: "Confirmed", in_process: "In Process", completed: "Completed", delivered: "Delivered", cancelled: "Cancelled" };
export const ORDER_CLS: Record<OrderStatus, string> = {
  pending: "bg-amber-50 text-amber-800", confirmed: "bg-sky-50 text-sky-700", in_process: "bg-violet-50 text-violet-700",
  completed: "bg-teal-50 text-teal-700", delivered: "bg-emerald-50 text-emerald-700", cancelled: "bg-zinc-100 text-zinc-500",
};

export interface SpecDiamond { kind: DiamondKind; quality: string; weight: number }
/** What to make: copied onto the work order and the PDF. */
export interface Spec { itemName: string; category: string; karat: string; metalWeight: number; silverPurity: number; diamonds: SpecDiamond[] }

export interface JewelleryOrder {
  id: string; no: string; metal: Metal; client: string; mode: OrderMode;
  /** From stock: the piece picked. New: the piece received from the karigar ("" until then). */
  pieceId: string;
  spec: Spec; orderDate: string; target: string | null; status: OrderStatus; notes: string;
  workOrderId: string; createdAt: string; deliveredOn?: string;
}

export type WOStatus = "pending" | "assigned" | "in_progress" | "received" | "cancelled";
export const WO_STATUS: Record<WOStatus, string> = { pending: "Pending", assigned: "Karigar assigned", in_progress: "In progress", received: "Received", cancelled: "Cancelled" };
export const WO_CLS: Record<WOStatus, string> = {
  pending: "bg-amber-50 text-amber-800", assigned: "bg-sky-50 text-sky-700", in_progress: "bg-violet-50 text-violet-700",
  received: "bg-emerald-50 text-emerald-700", cancelled: "bg-zinc-100 text-zinc-500",
};

export type MaterialType = "gold" | "diamond" | "silver";
export const MATERIAL_UNIT: Record<MaterialType, string> = { gold: "g", diamond: "ct", silver: "g" };
/** One issue to the karigar, or one return from them. `ref` is the linked gold entry / diamond issue / silver move. */
export interface Material { id: string; date: string; dir: "issue" | "return"; type: MaterialType; weight: number; purity: number; quality: string; note: string; ref: string }

export interface WorkOrder {
  id: string; no: string; orderId: string; orderNo: string; metal: Metal; spec: Spec;
  karigar: string; labour: number; target: string | null; status: WOStatus; notes: string;
  materials: Material[]; pieceId: string; createdAt: string; assignedOn?: string; startedOn?: string; receivedOn?: string;
}

export interface JewelleryState { orders: JewelleryOrder[]; workOrders: WorkOrder[] }

const KEY = "portal.jewellery.v1";
let state: JewelleryState = (() => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (s && Array.isArray(s.orders) && Array.isArray(s.workOrders)) return s;
  } catch { /* unreadable */ }
  return sampleState();
})();

/** Sample orders point at stock pieces by stock ID; look up their ids in the stock sample. */
function sampleState(): JewelleryState {
  const ids = new Map(sampleStock().pieces.map((p) => [p.stockId, p.id]));
  const orders = SAMPLE_ORDERS.map(({ stock, ...o }) => ({ ...o, pieceId: stock ? ids.get(stock) ?? "" : "" }));
  const workOrders = SAMPLE_WORK_ORDERS.map((w) => (w.status === "received" ? { ...w, pieceId: orders.find((o) => o.id === w.orderId)?.pieceId ?? "" } : w));
  return { orders, workOrders };
}
const listeners = new Set<() => void>();
export function setJewelleryState(change: (s: JewelleryState) => JewelleryState) {
  state = change(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked */ }
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useJewelleryState = () => useSyncExternalStore(subscribe, () => state);
export const getJewelleryState = () => state;

const nextNo = (list: { no: string }[], prefix: string) => `${prefix}-${Math.max(1000, ...list.map((x) => Number(x.no.split("-")[1]) || 0)) + 1}`;
export const nextOrderNo = (s: JewelleryState) => nextNo(s.orders, "JO");
export const nextWorkOrderNo = (s: JewelleryState) => nextNo(s.workOrders, "WO");

/** What the karigar still holds on a work order, per material / quality / purity: issued − returned. */
export function held(wo: WorkOrder) {
  const map = new Map<string, { type: MaterialType; quality: string; purity: number; weight: number }>();
  for (const m of wo.materials) {
    const k = `${m.type}|${m.quality}|${m.purity}`;
    const row = map.get(k) ?? { type: m.type, quality: m.quality, purity: m.purity, weight: 0 };
    row.weight = Math.round((row.weight + (m.dir === "issue" ? m.weight : -m.weight)) * 1000) / 1000;
    map.set(k, row);
  }
  return [...map.values()].filter((r) => r.weight > 0.0005);
}
export const fineGold = (w: number, purity: number) => (w * purity) / 1000;
export const specLine = (s: Spec, metal: Metal) => [
  s.category, metal === "silver" ? (s.silverPurity ? `${s.silverPurity} silver` : "") : s.karat,
  s.metalWeight ? `~${s.metalWeight.toFixed(3)} g` : "",
  s.diamonds.length ? `${s.diamonds.reduce((t, d) => t + d.weight, 0).toFixed(3)} ct diamonds` : "",
].filter(Boolean).join(" · ");
