/* ═══════════════════════════════════════════════
   Stock — finished jewellery pieces, one row per piece, split by metal.
   Deleted pieces are kept in a deletion log (Audit) and can be restored.
═══════════════════════════════════════════════ */

export type Metal = "gold" | "diamond" | "silver";
export type Source = "purchased" | "karigar" | "opening_stock";
/** "reserved": on a jewellery order, set by Jewellery Management only. */
export type Status = "available" | "reserved" | "sold";
/** Loose diamonds are graded with Parcel qualities, solitaires with Solitaire qualities (Settings → Diamond Quality). */
export type DiamondKind = "Parcel" | "Solitaire";
export interface DiamondRow { id: string; kind: DiamondKind; quality: string; weight: number; stoneWeight: number }
export const DIAMOND_KIND: Record<DiamondKind, string> = { Parcel: "Loose", Solitaire: "Solitaire" };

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
  diamonds: DiamondRow[]; // one row per lot of loose diamonds or solitaire
  diamondWeight: number;  // ct, total of the rows
  stoneWeight: number;    // color stones, ct, total of the rows
  /** Old single quality, before rows existed; read only when converting. */
  diamondQuality?: string;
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
  /** "mixed" when the file had more than one kind of stock. */
  metal: Metal | "mixed";
  counts?: Partial<Record<Metal, number>>;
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
export const STATUS: Record<Status, string> = { available: "Available", reserved: "Reserved", sold: "Sold" };
/** A piece made by a karigar on a work order: lot holds the WO no. Set only by the work order, never by hand. */
export const isMade = (p: Pick<StockPiece, "source" | "lot">) => p.source === "karigar" && p.lot.startsWith("WO-");
export const CATEGORIES = ["Ring", "Chain", "Earring", "Pendant", "Bracelet", "Bangles", "Necklace", "Necklace set", "Mangalsutra", "Nosepin", "Tanmaniya", "Kadli", "Other"];
export const KARATS = ["14K", "18K", "20K", "22K", "24K"];
export const SILVER_PURITIES = [925, 999, 800];

export const blankPiece = (metal: Metal): StockPiece => ({
  id: "", metal, stockId: "", itemName: "", category: "", addedOn: "", createdAt: "",
  goldWeight: 0, netGoldWeight: 0, karat: metal === "silver" ? "" : "18K",
  diamonds: [], diamondWeight: 0, stoneWeight: 0,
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
    for (const d of p.diamonds) out.push(`${ct(d.weight)} ${DIAMOND_KIND[d.kind].toLowerCase()}${d.quality ? ` · ${d.quality}` : ""}${d.stoneWeight > 0 ? ` + ${ct(d.stoneWeight)} stones` : ""}`);
  }
  return out;
}

/** Pieces saved before diamond rows existed get one loose row with their old weight and quality. */
export function withRows(p: StockPiece): StockPiece {
  /* two sources only: purchased (Jewellery Purchase / this form) or karigar (made on a work order) */
  if (!isMade(p) && (p.source !== "purchased" || p.karigar)) p = { ...p, source: "purchased", karigar: "" };
  if (Array.isArray(p.diamonds) && (p.diamonds.length > 0 || !p.diamondWeight)) {
    /* rows saved before each row had its own color stone weight: the piece's total goes on the first row */
    if (p.diamonds.every((d) => d.stoneWeight !== undefined)) return p;
    return { ...p, diamonds: p.diamonds.map((d, i) => ({ ...d, stoneWeight: d.stoneWeight ?? (i === 0 ? p.stoneWeight : 0) })) };
  }
  const rows: DiamondRow[] = p.metal === "diamond" && p.diamondWeight > 0 ? [{ id: `${p.id}-d1`, kind: "Parcel", quality: p.diamondQuality ?? "", weight: p.diamondWeight, stoneWeight: p.stoneWeight }] : [];
  const { diamondQuality: _old, ...rest } = p;
  return { ...rest, diamonds: rows };
}

export const sameId = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
