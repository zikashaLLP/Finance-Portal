/* Sample jewellery orders and work orders (frontend-only prototype), linked to the other samples:
   - stock pieces by stock ID (reserved / sold to match the orders, plus one karigar-made piece)
   - gold, diamond and silver issued to karigars on the work orders (also in those samples) */
import type { JewelleryOrder, Material, Spec, WorkOrder } from "./jewelleryBook";

const none: Spec = { itemName: "", category: "", karat: "", metalWeight: 0, silverPurity: 0, diamonds: [] };
const spec = (s: Partial<Spec>): Spec => ({ ...none, ...s });
const at = (d: string) => `${d}T10:00:00.000Z`;

/** Orders; `stock` is the stock ID of the piece (from stock, or made on the work order). */
export const SAMPLE_ORDERS: (Omit<JewelleryOrder, "pieceId"> & { stock?: string })[] = [
  { id: "jo-1001", no: "JO-1001", metal: "gold", client: "Priya Sharma", mode: "stock", stock: "GJ22/1019", spec: none, orderDate: "2026-12-21", target: "2026-12-28", status: "pending", notes: "Wants it gift wrapped", workOrderId: "", createdAt: at("2026-12-21") },
  { id: "jo-1002", no: "JO-1002", metal: "gold", client: "Anjali Mehta", mode: "stock", stock: "GJ22/1015", spec: none, orderDate: "2026-12-18", target: "2026-12-26", status: "confirmed", notes: "", workOrderId: "", createdAt: at("2026-12-18") },
  { id: "jo-1003", no: "JO-1003", metal: "gold", client: "Suresh Patel", mode: "stock", stock: "GJ18/1010", spec: none, orderDate: "2026-12-15", target: "2026-12-24", status: "completed", notes: "Polish before handing over", workOrderId: "", createdAt: at("2026-12-15") },
  { id: "jo-1004", no: "JO-1004", metal: "gold", client: "Rajesh Sharma", mode: "stock", stock: "GJ22/1018", spec: none, orderDate: "2026-12-10", target: "2026-12-15", status: "delivered", notes: "", workOrderId: "", createdAt: at("2026-12-10"), deliveredOn: "2026-12-15" },
  { id: "jo-1005", no: "JO-1005", metal: "gold", client: "Vikram Mehta", mode: "make", spec: spec({ itemName: "MENS CHAIN", category: "Chain", karat: "22K", metalWeight: 20 }), orderDate: "2026-12-22", target: "2027-01-10", status: "pending", notes: "Box link, 24 inch", workOrderId: "", createdAt: at("2026-12-22") },
  { id: "jo-1006", no: "JO-1006", metal: "gold", client: "Rekha Patel", mode: "make", spec: spec({ itemName: "BANGLES PAIR", category: "Bangles", karat: "22K", metalWeight: 30 }), orderDate: "2026-12-19", target: "2027-01-05", status: "confirmed", notes: "Size 2.6", workOrderId: "wo-1001", createdAt: at("2026-12-19") },
  { id: "jo-1007", no: "JO-1007", metal: "gold", client: "Priya Sharma", mode: "make", spec: spec({ itemName: "TEMPLE NECKLACE", category: "Necklace", karat: "22K", metalWeight: 24 }), orderDate: "2026-12-14", target: "2026-12-30", status: "in_process", notes: "Lakshmi motif", workOrderId: "wo-1002", createdAt: at("2026-12-14") },
  { id: "jo-1008", no: "JO-1008", metal: "diamond", client: "Anjali Mehta", mode: "make", spec: spec({ itemName: "SOLITAIRE RING", category: "Ring", karat: "18K", metalWeight: 3, diamonds: [{ kind: "Solitaire", quality: "Solitaire", weight: 0.3 }] }), orderDate: "2026-12-17", target: "2027-01-08", status: "confirmed", notes: "Size 12, six prong", workOrderId: "wo-1003", createdAt: at("2026-12-17") },
  { id: "jo-1009", no: "JO-1009", metal: "diamond", client: "Vikram Mehta", mode: "make", stock: "DJ/1004", spec: spec({ itemName: "ETERNITY BAND", category: "Ring", karat: "18K", metalWeight: 3.5, diamonds: [{ kind: "Parcel", quality: "4D", weight: 0.4 }] }), orderDate: "2026-12-05", target: "2026-12-20", status: "completed", notes: "", workOrderId: "wo-1004", createdAt: at("2026-12-05") },
  { id: "jo-1010", no: "JO-1010", metal: "diamond", client: "Priya Sharma", mode: "stock", stock: "DJ18/503", spec: none, orderDate: "2026-12-20", target: "2026-12-27", status: "confirmed", notes: "", workOrderId: "", createdAt: at("2026-12-20") },
  { id: "jo-1011", no: "JO-1011", metal: "diamond", client: "Suresh Patel", mode: "stock", stock: "DJ18/501", spec: none, orderDate: "2026-12-22", target: null, status: "pending", notes: "Customer will confirm after seeing", workOrderId: "", createdAt: at("2026-12-22") },
  { id: "jo-1012", no: "JO-1012", metal: "silver", client: "Rekha Patel", mode: "make", spec: spec({ itemName: "PAYAL PAIR", category: "Other", silverPurity: 925, metalWeight: 60 }), orderDate: "2026-12-16", target: "2026-12-29", status: "in_process", notes: "With ghungroo", workOrderId: "wo-1005", createdAt: at("2026-12-16") },
  { id: "jo-1013", no: "JO-1013", metal: "silver", client: "Rajesh Sharma", mode: "stock", stock: "SJ925/102", spec: none, orderDate: "2026-12-23", target: "2026-12-24", status: "pending", notes: "", workOrderId: "", createdAt: at("2026-12-23") },
  { id: "jo-1014", no: "JO-1014", metal: "silver", client: "Anjali Mehta", mode: "make", spec: spec({ itemName: "GLASS SET", category: "Other", silverPurity: 925, metalWeight: 40 }), orderDate: "2026-12-08", target: "2026-12-20", status: "cancelled", notes: "Client cancelled", workOrderId: "wo-1006", createdAt: at("2026-12-08") },
];

const m = (id: string, date: string, dir: Material["dir"], type: Material["type"], weight: number, extra: Partial<Material> = {}): Material =>
  ({ id, date, dir, type, weight, purity: type === "diamond" ? 0 : 999, quality: "", note: "", ref: `wo-${id}`, ...extra });

export const SAMPLE_WORK_ORDERS: WorkOrder[] = [
  { id: "wo-1001", no: "WO-1001", orderId: "jo-1006", orderNo: "JO-1006", metal: "gold", spec: SAMPLE_ORDERS[5].spec, karigar: "", labour: 0, target: "2027-01-05", status: "pending", notes: "Size 2.6", materials: [], pieceId: "", createdAt: at("2026-12-19") },
  { id: "wo-1002", no: "WO-1002", orderId: "jo-1007", orderNo: "JO-1007", metal: "gold", spec: SAMPLE_ORDERS[6].spec, karigar: "Raju Soni", labour: 4500, target: "2026-12-30", status: "in_progress", notes: "Lakshmi motif", pieceId: "", createdAt: at("2026-12-14"), assignedOn: "2026-12-15", startedOn: "2026-12-16",
    materials: [m("s1", "2026-12-16", "issue", "gold", 22), m("s2", "2026-12-19", "issue", "gold", 3, { note: "extra for length" })] },
  { id: "wo-1003", no: "WO-1003", orderId: "jo-1008", orderNo: "JO-1008", metal: "diamond", spec: SAMPLE_ORDERS[7].spec, karigar: "Mohan Lal", labour: 3000, target: "2027-01-08", status: "assigned", notes: "Size 12, six prong", materials: [], pieceId: "", createdAt: at("2026-12-17"), assignedOn: "2026-12-18" },
  { id: "wo-1004", no: "WO-1004", orderId: "jo-1009", orderNo: "JO-1009", metal: "diamond", spec: SAMPLE_ORDERS[8].spec, karigar: "Raju Soni", labour: 2500, target: "2026-12-20", status: "received", notes: "", pieceId: "", createdAt: at("2026-12-05"), assignedOn: "2026-12-06", startedOn: "2026-12-08", receivedOn: "2026-12-14",
    materials: [m("s3", "2026-12-08", "issue", "gold", 4), m("s4", "2026-12-08", "issue", "diamond", 0.4, { quality: "4D" }), m("s5", "2026-12-14", "return", "gold", 0.35, { note: "leftover" })] },
  { id: "wo-1005", no: "WO-1005", orderId: "jo-1012", orderNo: "JO-1012", metal: "silver", spec: SAMPLE_ORDERS[11].spec, karigar: "Mohan Lal", labour: 800, target: "2026-12-29", status: "in_progress", notes: "With ghungroo", pieceId: "", createdAt: at("2026-12-16"), assignedOn: "2026-12-16", startedOn: "2026-12-17",
    materials: [m("s6", "2026-12-17", "issue", "silver", 65)] },
  { id: "wo-1006", no: "WO-1006", orderId: "jo-1014", orderNo: "JO-1014", metal: "silver", spec: SAMPLE_ORDERS[13].spec, karigar: "Raju Soni", labour: 600, target: "2026-12-20", status: "cancelled", notes: "", pieceId: "", createdAt: at("2026-12-08"), assignedOn: "2026-12-09", startedOn: "2026-12-10",
    materials: [m("s7", "2026-12-10", "issue", "silver", 40), m("s8", "2026-12-12", "return", "silver", 40, { note: "order cancelled" })] },
];

/** The same material, as it appears in the Gold, Diamond and Silver samples. */
const all = SAMPLE_WORK_ORDERS.flatMap((w) => w.materials.map((x) => ({ ...x, wo: w })));
export const SAMPLE_GOLD_MOVES = all.filter((x) => x.type === "gold").map((x) => ({ id: x.ref, section: "pure" as const, kind: x.dir, date: x.date, party: x.wo.karigar, weight: x.weight, purity: x.purity, note: `${x.wo.no}${x.note ? ` · ${x.note}` : ""}` }));
export const SAMPLE_DIAMOND_ISSUES = all.filter((x) => x.type === "diamond").map((x) => ({ id: x.ref, date: x.date, quality: x.quality, weight: x.dir === "issue" ? x.weight : -x.weight, issuedTo: x.wo.karigar, comment: x.wo.no }));
export const SAMPLE_SILVER_MOVES = all.filter((x) => x.type === "silver").map((x) => ({ id: x.ref, section: "pure" as const, kind: x.dir, date: x.date, party: x.wo.karigar, weight: x.weight, purity: x.purity, note: `${x.wo.no}${x.note ? ` · ${x.note}` : ""}` }));

/** Stock pieces to change in the stock sample: reserved / sold by orders, and the piece made on WO-1004. */
export const SAMPLE_STOCK_STATUS: Record<string, "reserved" | "sold"> = { "GJ22/1015": "reserved", "GJ18/1010": "reserved", "DJ18/503": "reserved", "DJ/1004": "reserved" };
export const SAMPLE_MADE_PIECE = {
  id: "s-wo1004", stockId: "DJ/1004", itemName: "ETERNITY BAND", category: "Ring", addedOn: "2026-12-14", createdAt: at("2026-12-14"),
  goldWeight: 3.65, netGoldWeight: 3.25, karat: "18K", diamonds: [{ id: "wo1004-d1", kind: "Parcel" as const, quality: "4D", weight: 0.4, stoneWeight: 0 }], diamondWeight: 0.4, stoneWeight: 0,
  labourAmount: 2500, source: "karigar" as const, karigar: "Raju Soni", lot: "WO-1004", vendor: "", comment: "Made on WO-1004 for order JO-1009", status: "reserved" as const,
};
