/* ═══════════════════════════════════════════════
   Stock — finished jewellery pieces, one row per piece, split by metal.
   Deleted pieces are kept in a deletion log (Audit) and can be restored.
═══════════════════════════════════════════════ */

export type Metal = "gold" | "diamond" | "silver";
export type Source = "purchased" | "karigar" | "opening_stock";
export type Status = "available" | "sold";

export interface StockPiece {
  id: string;
  metal: Metal;
  stockId: string;        // the shop's own ID, e.g. GJ22/1019; unique across all stock
  itemName: string;
  category: string;       // Ring, Chain, Earring…
  addedOn: string;        // ISO yyyy-MM-dd
  createdAt: string;
  /* gold and diamond pieces */
  goldWeight: number;     // g
  netGoldWeight: number;  // g
  karat: string;          // "18K"
  /* diamond pieces */
  diamondWeight: number;  // ct
  stoneWeight: number;    // color stones, ct
  diamondQuality: string; // e.g. "1D"
  /* silver pieces */
  silverWeight: number;   // g
  silverPurity: number;   // per 1000, e.g. 925
  /* money */
  labourPct: number;
  labourAmount: number;   // ₹
  totalCost: number;      // ₹, the value shown in the list
  /* where it came from */
  source: Source;
  lot: string;            // purchase bill / lot, optional
  vendor: string;
  karigar: string;
  comment: string;
  images: string[];       // data URLs (frontend-only prototype)
  status: Status;
}

export interface Deletion {
  id: string;
  at: string;             // ISO date-time
  by: string;
  reason: string;
  piece: StockPiece;
  restoredAt?: string;
}

export interface ImportRun {
  id: string;
  at: string;
  by: string;
  file: string;
  metal: Metal;
  added: number;
  failed: number;
  note: string;
}

export interface StockState { pieces: StockPiece[]; deletions: Deletion[]; imports: ImportRun[] }

export const METAL: Record<Metal, { name: string; title: string; prefix: string }> = {
  gold:    { name: "Gold",    title: "Gold Jewellery Stock",    prefix: "GJ" },
  diamond: { name: "Diamond", title: "Diamond Jewellery Stock", prefix: "DJ" },
  silver:  { name: "Silver",  title: "Silver Jewellery Stock",  prefix: "SJ" },
};
export const SOURCE: Record<Source, string> = { purchased: "Purchased", karigar: "Karigar", opening_stock: "Opening stock" };
export const STATUS: Record<Status, string> = { available: "Available", sold: "Sold" };
export const CATEGORIES = ["Ring", "Chain", "Earring", "Pendant", "Bracelet", "Bangles", "Necklace", "Necklace set", "Mangalsutra", "Nosepin", "Tanmaniya", "Kadli", "Other"];
export const KARATS = ["14K", "18K", "20K", "22K", "24K"];
export const SILVER_PURITIES = [925, 999, 800];

export const blankPiece = (metal: Metal): StockPiece => ({
  id: "", metal, stockId: "", itemName: "", category: "", addedOn: "", createdAt: "",
  goldWeight: 0, netGoldWeight: 0, karat: metal === "silver" ? "" : "18K",
  diamondWeight: 0, stoneWeight: 0, diamondQuality: "",
  silverWeight: 0, silverPurity: metal === "silver" ? 925 : 0,
  labourPct: 0, labourAmount: 0, totalCost: 0,
  source: "purchased", lot: "", vendor: "", karigar: "", comment: "", images: [], status: "available",
});

const g = (n: number) => `${n.toFixed(3)}g`;
const ct = (n: number) => `${n.toFixed(3)}ct`;

/** Short weight line for the list, e.g. "2.930g gold · 0.120ct diamond". */
export function specs(p: StockPiece): string[] {
  if (p.metal === "silver") return [`${g(p.silverWeight)} silver`, p.silverPurity ? `${p.silverPurity}` : ""].filter(Boolean);
  const out = [`${g(p.goldWeight)} gold${p.karat ? ` · ${p.karat}` : ""}`];
  if (p.netGoldWeight > 0 && p.netGoldWeight !== p.goldWeight) out.push(`net ${g(p.netGoldWeight)}`);
  if (p.metal === "diamond") {
    out.push(`${ct(p.diamondWeight)} diamond${p.diamondQuality ? ` · ${p.diamondQuality}` : ""}`);
    if (p.stoneWeight > 0) out.push(`${ct(p.stoneWeight)} stones`);
  }
  return out;
}

export const sameId = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
