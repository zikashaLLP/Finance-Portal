import { DIAMOND_STOCK, GOLD_STOCK, type StockItem } from "../data/mockStock";
import { blankPiece, withRows, type Metal, type StockPiece, type StockState } from "./model";

const CAT: [RegExp, string][] = [
  [/MANGALSUTRA/, "Mangalsutra"], [/NECKLACE|NK/, "Necklace"], [/BANGLE/, "Bangles"], [/BRACELET/, "Bracelet"], [/CHAIN/, "Chain"],
  [/PENDANT/, "Pendant"], [/EAR|ER\b/, "Earring"], [/RING/, "Ring"], [/NOSE/, "Nosepin"], [/TANMANIYA/, "Tanmaniya"], [/KADI/, "Kadli"],
];
const category = (name: string) => CAT.find(([re]) => re.test(name))?.[1] ?? "Other";

/** Spread the sample pieces over the last weeks, newest first. */
const day = (i: number) => { const d = new Date(); d.setDate(d.getDate() - i * 2); return d.toISOString().slice(0, 10); };

function fromOld(x: StockItem, metal: Metal, i: number): StockPiece {
  const added = day(i);
  const source = metal === "diamond" ? "purchased" : x.source; // diamond pieces are always bought from a vendor
  return withRows({
    ...blankPiece(metal), id: `s-${x.id}`, stockId: x.stockId, itemName: x.itemName, category: category(x.itemName),
    addedOn: added, createdAt: `${added}T00:00:00.000Z`,
    goldWeight: x.goldWeight, netGoldWeight: x.goldWeight, karat: x.karat ?? "18K",
    diamondWeight: metal === "diamond" ? x.diamondWeight : 0,
    totalCost: x.value, source, comment: x.comment ?? "", status: x.status,
    karigar: source === "karigar" ? ["Raju Soni", "Mohan Lal", "Santosh Kumar"][i % 3] : "",
    vendor: source === "purchased" ? (metal === "diamond" ? ["Shree Diamonds", "Kiran Gems"][i % 2] : "Gold Bullion Suppliers") : "",
    lot: source === "purchased" ? `PB-${1200 + i}` : "",
    diamondQuality: metal === "diamond" ? ["1D", "2D", "SI1"][i % 3] : "",
  } as StockPiece);
}

const SILVER: Partial<StockPiece>[] = [
  { stockId: "SJ925/101", itemName: "PAYAL PAIR - ROOPA", category: "Other", silverWeight: 62.4, totalCost: 6800, source: "karigar", karigar: "Raju Soni" },
  { stockId: "SJ925/102", itemName: "SILVER RAKHI SET", category: "Other", silverWeight: 18.2, totalCost: 2400, source: "purchased", vendor: "Precious Metals Co.", lot: "PB-1311" },
  { stockId: "SJ999/011", itemName: "POOJA THALI", category: "Other", silverWeight: 210.0, silverPurity: 999, totalCost: 21500, source: "opening_stock" },
  { stockId: "SJ925/103", itemName: "KADA - PLAIN", category: "Bracelet", silverWeight: 45.6, totalCost: 5100, source: "purchased", vendor: "Precious Metals Co.", lot: "PB-1312", status: "sold" },
  { stockId: "SJ925/104", itemName: "TOE RING SET", category: "Ring", silverWeight: 8.4, totalCost: 950, source: "karigar", karigar: "Mohan Lal" },
];

export function sampleStock(): StockState {
  const pieces = [
    ...GOLD_STOCK.map((x, i) => fromOld(x, "gold", i)),
    ...DIAMOND_STOCK.map((x, i) => fromOld(x, "diamond", i)),
    ...SILVER.map((x, i) => { const added = day(i * 3); return { ...blankPiece("silver"), id: `s-sv${i}`, addedOn: added, createdAt: `${added}T00:00:00.000Z`, ...x } as StockPiece; }),
  ];
  const deletedAt = (i: number) => `${day(i)}T16:30:00.000Z`;
  return {
    pieces,
    deletions: [
      { id: "del-1", at: deletedAt(1), by: "Admin User", reason: "Entered twice by mistake", piece: { ...pieces[2], id: "s-dup1", stockId: "GP22/1001-A", comment: "" } },
      { id: "del-2", at: deletedAt(4), by: "Admin User", reason: "Piece returned to karigar for remaking", piece: { ...pieces[22], id: "s-dup2", stockId: "DJ18/509", itemName: "RING - HALO" } },
    ],
    imports: [
      { id: "imp-1", at: `${day(6)}T11:05:00.000Z`, by: "Admin User", file: "gold-stock-dec.xlsx", metal: "gold", added: 18, failed: 2, note: "2 rows had a stock ID that already exists" },
      { id: "imp-2", at: `${day(9)}T15:40:00.000Z`, by: "Admin User", file: "diamond-opening-stock.csv", metal: "diamond", added: 10, failed: 0, note: "" },
      { id: "imp-3", at: `${day(12)}T09:20:00.000Z`, by: "Admin User", file: "silver-items.xlsx", metal: "silver", added: 5, failed: 1, note: "1 row had no weight" },
    ],
  };
}
