import { useSyncExternalStore } from "react";
import { SAMPLE_DIAMOND_ISSUES } from "@/modules/jewellery/data/sample";
import type { DiamondOrderType, OrderStatus } from "../components/DiamondOrderModal";

/* Diamond Management data, one shared store saved in this browser:
   - purchases: Diamond Management → Purchase (adds carats to a quality)
   - issues:    diamonds given to karigars (takes carats out)
   - orders:    Diamond Management → Sell; delivered / completed orders take carats out
   Quality Tracking and Reports → Diamond Stock are worked out from these, never edited directly. */

export type DiamondKind = "Loose" | "Solitaire";
export type PayMode = "Cash" | "RTGS" | "Cheque" | "UPI";
export interface DiamondPurchase { id: string; date: string; vendor: string; lot: string; kind: DiamondKind; quality: string; weight: number; total: number; payment: PayMode; comment: string }
export interface DiamondIssue { id: string; date: string; quality: string; weight: number; issuedTo: string; comment: string }
export interface Order {
  id: string; orderNo: number; client: string; quality: string; weightCt: number; soldCt: number;
  estimatedPrice: number | null; orderDate: string; targetDelivery: string | null; status: OrderStatus;
  diamondType?: DiamondOrderType; perCaratRate?: number; specialInstructions?: string;
}
/** Diamonds a karigar gives back (Diamond Management → Reassortment). Pending until sorted into qualities. */
export interface Reassort { date: string; split: Record<string, number>; by: string; notes: string }
export interface DiamondReturn { id: string; date: string; issueId: string; quality: string; weight: number; karigar: string; orderNo: string; notes: string; reassort?: Reassort }
export interface DiamondState { purchases: DiamondPurchase[]; issues: DiamondIssue[]; orders: Order[]; returns: DiamondReturn[] }

const SAMPLE_RETURNS: DiamondReturn[] = [
  { id: "r-1", date: "2026-08-04", issueId: "i-t16", quality: "2D", weight: 0.15, karigar: "Raju Soni", orderNo: "1539", notes: "" },
  { id: "r-2", date: "2026-09-03", issueId: "i-t16", quality: "2D", weight: 0.115, karigar: "Raju Soni", orderNo: "1350", notes: "12 PC RETURN AAYA HAI" },
  { id: "r-3", date: "2026-07-28", issueId: "i-t16", quality: "2D", weight: 0.4, karigar: "Raju Soni", orderNo: "1512", notes: "Mixed sizes back",
    reassort: { date: "2026-07-30", split: { "1D": 0.1, "2D": 0.25 }, by: "Admin User", notes: "0.050 ct chips lost" } },
];
/** Carats sorted on a reassortment, and what is missing (returned − sorted). */
export const sortedOf = (r: DiamondReturn) => Object.values(r.reassort?.split ?? {}).reduce((t, x) => t + x, 0);
export const discrepancyOf = (r: DiamondReturn) => Math.round((r.weight - sortedOf(r)) * 1000) / 1000;
/** Carats still with the karigar on an issue: issued − returned. */
export const issueLeft = (s: DiamondState, i: DiamondIssue) => Math.round((i.weight - s.returns.filter((r) => r.issueId === i.id).reduce((t, r) => t + r.weight, 0)) * 1000) / 1000;

const SAMPLE_PURCHASES: DiamondPurchase[] = [
  { id:"p-t1", date:"2026-01-28", vendor:"Shree Diamonds", lot:"DB-101", kind:"Loose", quality:"SHADE", weight:3.285, total:10512, payment:"RTGS", comment:"" },
  { id:"p-t2", date:"2025-12-20", vendor:"Kiran Gems", lot:"DB-102", kind:"Loose", quality:"SHADE", weight:4.370, total:15200, payment:"RTGS", comment:"" },
  { id:"p-t3", date:"2025-12-20", vendor:"Surat Diam Co.", lot:"DB-103", kind:"Loose", quality:"SHADE", weight:4.370, total:13064, payment:"RTGS", comment:"" },
  { id:"p-t6", date:"2026-10-07", vendor:"Shree Diamonds", lot:"DB-104", kind:"Loose", quality:"4D", weight:2.500, total:8500, payment:"RTGS", comment:"" },
  { id:"p-t7", date:"2026-09-15", vendor:"Kiran Gems", lot:"DB-105", kind:"Loose", quality:"4D", weight:4.623, total:12000, payment:"RTGS", comment:"" },
  { id:"p-t9", date:"2026-07-10", vendor:"Surat Diam Co.", lot:"DB-106", kind:"Loose", quality:"CVD", weight:2.500, total:48000, payment:"RTGS", comment:"" },
  { id:"p-t10", date:"2026-07-04", vendor:"Shree Diamonds", lot:"DB-107", kind:"Loose", quality:"CVD", weight:0.800, total:16000, payment:"RTGS", comment:"" },
  { id:"p-t11", date:"2026-07-01", vendor:"Kiran Gems", lot:"DB-108", kind:"Loose", quality:"CVD", weight:2.100, total:29400, payment:"RTGS", comment:"" },
  { id:"p-t13", date:"2026-06-20", vendor:"Surat Diam Co.", lot:"DB-109", kind:"Loose", quality:"2D", weight:5.000, total:25000, payment:"RTGS", comment:"" },
  { id:"p-t17", date:"2026-07-13", vendor:"Shree Diamonds", lot:"DB-110", kind:"Loose", quality:"1D", weight:10.000, total:450000, payment:"RTGS", comment:"" },
  { id:"p-t19", date:"2026-07-04", vendor:"Kiran Gems", lot:"DB-111", kind:"Solitaire", quality:"Solitaire", weight:1.500, total:96171, payment:"RTGS", comment:"" },
];

const SAMPLE_ISSUES: DiamondIssue[] = [
  { id:"i-t4", date:"2026-03-18", quality:"SHADE", weight:5.122, issuedTo:"Santosh Kumar", comment:"Order 1490" },
  { id:"i-t5", date:"2026-02-05", quality:"SHADE", weight:4.370, issuedTo:"Raju Soni", comment:"Bulk issue" },
  { id:"i-t8", date:"2026-10-10", quality:"4D", weight:0.300, issuedTo:"Mohan Lal", comment:"Ring set" },
  { id:"i-t12", date:"2026-07-14", quality:"CVD", weight:3.170, issuedTo:"Mohan Lal", comment:"Order 1525" },
  { id:"i-t14", date:"2026-07-14", quality:"2D", weight:0.020, issuedTo:"Mohan Lal", comment:"Order 1524" },
  { id:"i-t15", date:"2026-07-14", quality:"2D", weight:0.050, issuedTo:"Mohan Lal", comment:"Order 1523" },
  { id:"i-t16", date:"2026-07-10", quality:"2D", weight:4.860, issuedTo:"Raju Soni", comment:"Bulk issue" },
  { id:"i-t18", date:"2026-07-14", quality:"1D", weight:1.640, issuedTo:"Santosh Kumar", comment:"Order 2012" },
];

const SAMPLE_ORDERS: Order[] = [
  { id:"o1",  orderNo:2012, client:"JIMIT BHAI CLIENT",          quality:"1D",        weightCt:0.800,  soldCt:0,      estimatedPrice:null,       orderDate:"2026-06-06",   targetDelivery:null, status:"confirmed"  },
  { id:"o2",  orderNo:2011, client:"JAYANT KAKA",                quality:"CVD",       weightCt:0.000,  soldCt:0,      estimatedPrice:595174.31,  orderDate:"2026-04-18",  targetDelivery:null, status:"completed"  },
  { id:"o3",  orderNo:2010, client:"RAMESH SHAH",                quality:"2D",        weightCt:0.500,  soldCt:0,      estimatedPrice:12500,      orderDate:"2026-07-01",   targetDelivery:null, status:"pending"    },
  { id:"o4",  orderNo:2009, client:"PRIYA MEHTA",                quality:"SHADE",     weightCt:1.200,  soldCt:0,      estimatedPrice:null,       orderDate:"2026-06-28",  targetDelivery:null, status:"pending"    },
  { id:"o5",  orderNo:2008, client:"ANKIT C/F BHAVESH",          quality:"1D",        weightCt:0.300,  soldCt:0,      estimatedPrice:null,       orderDate:"2026-06-25",  targetDelivery:null, status:"pending"    },
  { id:"o6",  orderNo:2007, client:"DEEPA MAM",                  quality:"CVD",       weightCt:0.800,  soldCt:0,      estimatedPrice:null,       orderDate:"2026-06-22",  targetDelivery:null, status:"pending"    },
  { id:"o7",  orderNo:2006, client:"HEENA KHATRI",               quality:"VVS1", diamondType:"Solitaire", weightCt:0.500,  soldCt:0,      estimatedPrice:null,       orderDate:"2026-06-20",  targetDelivery:null, status:"pending"    },
  { id:"o8",  orderNo:2005, client:"BISMI (BHAVESH)",            quality:"2D",        weightCt:1.000,  soldCt:0,      estimatedPrice:null,       orderDate:"2026-06-18",  targetDelivery:null, status:"pending"    },
  { id:"o9",  orderNo:2004, client:"TEJAL SOMAIYA",              quality:"CVD",       weightCt:0.600,  soldCt:0,      estimatedPrice:null,       orderDate:"2026-06-15",  targetDelivery:null, status:"pending"    },
  { id:"o10", orderNo:2003, client:"VARSHA TESSI",               quality:"4D",        weightCt:1.500,  soldCt:0,      estimatedPrice:null,       orderDate:"2026-06-12",  targetDelivery:null, status:"pending"    },
  { id:"o11", orderNo:2002, client:"DHEERAJ M",                  quality:"1D",        weightCt:0.300,  soldCt:0,      estimatedPrice:null,       orderDate:"2026-06-10",  targetDelivery:null, status:"confirmed"  },
  { id:"o12", orderNo:2001, client:"SUSHMA GUPTA",               quality:"CVD",       weightCt:2.000,  soldCt:2.000,  estimatedPrice:180000,     orderDate:"2026-05-28",  targetDelivery:null, status:"delivered"  },
];

/** A sale takes carats out of stock once it is delivered or completed, on its delivery date (or order date). */
export const isSold = (o: Order) => o.status === "delivered" || o.status === "completed";
export const soldOn = (o: Order) => o.targetDelivery ?? o.orderDate;

const KEY = "portal.diamondBook.v3";
let state: DiamondState = load();
const listeners = new Set<() => void>();

function load(): DiamondState {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (s && Array.isArray(s.purchases) && Array.isArray(s.issues) && Array.isArray(s.orders)) return { ...s, returns: Array.isArray(s.returns) ? s.returns : [] };
  } catch { /* unreadable */ }
  return { purchases: SAMPLE_PURCHASES, issues: [...SAMPLE_ISSUES, ...SAMPLE_DIAMOND_ISSUES], orders: SAMPLE_ORDERS, returns: SAMPLE_RETURNS };
}

export function setDiamondState(change: (s: DiamondState) => DiamondState) {
  state = change(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked */ }
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useDiamondState = () => useSyncExternalStore(subscribe, () => state);

/* ── derived: stock per quality ── */
export interface QualityRow { date: string; weight: number; who: string; note: string; amount: number; id: string }
export interface Quality { id: string; name: string; purchases: QualityRow[]; issues: QualityRow[]; sales: QualityRow[] }

export function qualitiesOf(s: DiamondState): Quality[] {
  const names: string[] = [];
  const add = (n: string) => { if (n && !names.includes(n)) names.push(n); };
  /* returns: carats back from the karigar (minus on the issue side); a reassortment moves them into the sorted qualities */
  const moves: { id: string; date: string; quality: string; weight: number; who: string; note: string }[] = [];
  for (const r of s.returns ?? []) {
    moves.push({ id: r.id, date: r.date, quality: r.quality, weight: -r.weight, who: r.karigar, note: `Returned · order ${r.orderNo}` });
    if (r.reassort) {
      moves.push({ id: `${r.id}-out`, date: r.reassort.date, quality: r.quality, weight: r.weight, who: r.reassort.by, note: "Sent to reassortment" });
      for (const [q, ct] of Object.entries(r.reassort.split)) if (ct > 0) moves.push({ id: `${r.id}-${q}`, date: r.reassort.date, quality: q, weight: -ct, who: r.reassort.by, note: "From reassortment" });
    }
  }
  s.purchases.forEach((p) => add(p.quality)); s.issues.forEach((i) => add(i.quality)); s.orders.filter(isSold).forEach((o) => add(o.quality)); moves.forEach((m) => add(m.quality));
  return names.map((name) => ({
    id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), name,
    purchases: s.purchases.filter((p) => p.quality === name).map((p) => ({ id: p.id, date: p.date, weight: p.weight, who: p.vendor, note: p.lot, amount: p.total })),
    issues: [...s.issues.filter((i) => i.quality === name).map((i) => ({ id: i.id, date: i.date, weight: i.weight, who: i.issuedTo, note: i.comment, amount: 0 })),
      ...moves.filter((m) => m.quality === name).map((m) => ({ ...m, amount: 0 }))],
    sales: s.orders.filter((o) => isSold(o) && o.quality === name).map((o) => ({ id: o.id, date: soldOn(o), weight: o.weightCt, who: o.client, note: `Order ${o.orderNo}`, amount: o.estimatedPrice ?? 0 })),
  }));
}
const sum = (r: QualityRow[]) => r.reduce((t, x) => t + x.weight, 0);
export const stockOf = (q: Quality) => sum(q.purchases) - sum(q.issues) - sum(q.sales);

/** Carats of a quality in stock, leaving out one purchase or order (the one being edited or deleted). */
export function stockFor(s: DiamondState, quality: string, except?: string) {
  const q = qualitiesOf({ ...s, purchases: s.purchases.filter((p) => p.id !== except), orders: s.orders.filter((o) => o.id !== except) }).find((x) => x.name === quality);
  return q ? stockOf(q) : 0;
}
export const getDiamondState = () => state;
