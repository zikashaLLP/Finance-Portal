import { SAMPLE_GOLD_MOVES } from "@/modules/jewellery/data/sample";
import { GST, numberLots, coinWeight, fine, avgPurity, type BookEntry, type BookState, type CoinRow, type Opening } from "./model";

const blank = { pure: { weight: 0, purity: 999 }, mixed: { weight: 0, purity: 916 }, melted: { weight: 0, purity: 999 }, coins: [] as CoinRow[] };
const opening = (o: Partial<Opening>): Opening => ({ date: "2026-12-01", note: "", ...blank, ...o });

let n = 0;
function entry(e: Omit<BookEntry, "id" | "createdAt" | "amount" | "gst" | "note" | "rate"> & { id?: string; rate?: number; note?: string }): BookEntry {
  const rate = e.rate ?? 0;
  const amount = Math.round(e.coins ? e.coins.reduce((s, c) => s + c.unit * c.pieces * c.rate, 0) : e.weight * rate);
  return {
    ...e, id: e.id ?? `s${++n}`, createdAt: `${e.date}T10:${String(10 + (n % 50)).padStart(2, "0")}:00`,
    rate, amount, gst: e.payment === "RTGS" ? Math.round(amount * GST) : 0, note: e.note ?? "",
  };
}
function coins(e: Pick<BookEntry, "kind" | "date" | "party" | "payment"> & { note?: string }, rows: CoinRow[]): BookEntry {
  const weight = coinWeight(rows);
  const f = rows.reduce((s, c) => s + fine(c.unit * c.pieces, c.purity), 0);
  const amt = rows.reduce((s, c) => s + c.unit * c.pieces * c.rate, 0);
  return entry({ ...e, section: "coins", coins: rows, weight, purity: avgPurity(weight, f), rate: Math.round((amt / weight) * 100) / 100 });
}

export function sampleBook(): BookState {
  n = 0;
  return numberLots({
    openings: {
      pure: opening({ note: "Opening stock — December", pure: { weight: 450, purity: 999 } }),
      old: opening({ note: "Mixed old ornaments", mixed: { weight: 42.3, purity: 916 } }),
      coins: opening({ note: "Counted on 1 Dec", coins: [{ unit: 4, purity: 999, pieces: 10, rate: 0 }, { unit: 5, purity: 999, pieces: 8, rate: 0 }, { unit: 8, purity: 916, pieces: 5, rate: 0 }] }),
    },
    entries: [
      /* gold issued on the sample work orders (Karigar Management → Work Orders) */
      ...SAMPLE_GOLD_MOVES.map((g) => entry(g)),
      /* pure gold */
      entry({ section: "pure", kind: "purchase", date: "2026-12-02", party: "Gold Bullion Suppliers", weight: 100, purity: 995, rate: 7600, payment: "Cash", note: "995 bar" }),
      entry({ section: "pure", kind: "purchase", date: "2026-12-07", party: "Precious Metals Co.", weight: 200, purity: 999, rate: 7420, payment: "RTGS", note: "Refinery purchase" }),
      entry({ section: "pure", kind: "purchase", date: "2026-12-14", party: "Gold Bullion Suppliers", weight: 75, purity: 995, rate: 7600, payment: "Cash" }),
      entry({ section: "pure", kind: "sell", date: "2026-12-05", party: "Precious Metals Co.", weight: 50, purity: 995, rate: 7430, payment: "RTGS", note: "995 bar sold" }),
      entry({ section: "pure", kind: "sell", date: "2026-12-12", party: "Suresh Patel", weight: 30, purity: 995, rate: 7650, payment: "Cash" }),
      entry({ section: "pure", kind: "issue", date: "2026-12-03", party: "Raju Soni", weight: 25, purity: 999, note: "Necklace order #1530" }),
      entry({ section: "pure", kind: "return", date: "2026-12-08", party: "Raju Soni", weight: 3.25, purity: 999, note: "Extra gold back — order #1530" }),
      entry({ section: "pure", kind: "issue", date: "2026-12-11", party: "Mohan Lal", weight: 40, purity: 999, note: "Bangles order #1532" }),
      /* old gold */
      entry({ id: "o1", section: "old", kind: "purchase", date: "2026-12-02", party: "Rajesh Sharma", item: "22K bangles", gross: 18.9, weight: 18.4, purity: 916, rate: 6998, payment: "Cash" }),
      entry({ id: "o2", section: "old", kind: "purchase", date: "2026-12-04", party: "Anjali Mehta", item: "22K necklace set", gross: 34.1, weight: 32.6, purity: 916, rate: 6998, payment: "Cash" }),
      entry({ id: "o3", section: "old", kind: "purchase", date: "2026-12-06", party: "Meena Iyer", item: "18K bracelet + ring", gross: 13.2, weight: 12.8, purity: 750, rate: 5730, payment: "Cash" }),
      entry({ id: "o4", section: "old", kind: "purchase", date: "2026-12-09", party: "Suresh Patel", item: "22K kundan bangles", gross: 52.4, weight: 48.5, purity: 916, rate: 6797, payment: "RTGS" }),
      entry({ id: "o5", section: "old", kind: "purchase", date: "2026-12-12", party: "Walk-in Customer", item: "14K chain", gross: 9.3, weight: 9.3, purity: 585, rate: 4469, payment: "Cash" }),
      entry({ id: "o6", section: "old", kind: "purchase", date: "2026-12-15", party: "Rajesh Sharma", item: "18K earrings", gross: 7.2, weight: 6.9, purity: 750, rate: 5730, payment: "Cash" }),
      entry({ section: "old", kind: "sell", date: "2026-12-10", party: "Precious Metals Co.", stock: "mixed", itemIds: ["o3"], weight: 12.8, purity: 750, rate: 5760, payment: "Cash" }),
      entry({ section: "old", kind: "sell", date: "2026-12-13", party: "Gold Bullion Suppliers", stock: "melted", weight: 20, purity: 999, rate: 7690, payment: "Cash" }),
      entry({ section: "old", kind: "issue", date: "2026-12-11", party: "Santosh Kumar", stock: "melted", weight: 18.5, purity: 999, note: "Ring set #1535" }),
      entry({ section: "old", kind: "return", date: "2026-12-14", party: "Santosh Kumar", stock: "melted", weight: 1.2, purity: 999, note: "Extra gold back — #1535" }),
      /* coins */
      coins({ kind: "purchase", date: "2026-12-07", party: "Gold Bullion Suppliers", payment: "RTGS" }, [{ unit: 5, purity: 999, pieces: 10, rate: 7420 }, { unit: 10, purity: 999, pieces: 4, rate: 7420 }]),
      coins({ kind: "sell", date: "2026-12-09", party: "Meena Iyer", payment: "Cash" }, [{ unit: 5, purity: 999, pieces: 2, rate: 7690 }]),
      coins({ kind: "sell", date: "2026-12-13", party: "Anjali Mehta", payment: "Cash", note: "Gift" }, [{ unit: 4, purity: 999, pieces: 2, rate: 7690 }, { unit: 8, purity: 916, pieces: 1, rate: 7044 }]),
      coins({ kind: "issue", date: "2026-12-12", party: "Raju Soni", note: "Coin pendant #1541" }, [{ unit: 10, purity: 999, pieces: 1, rate: 0 }]),
    ],
    melts: [
      { id: "m1", date: "2026-12-08", createdAt: "2026-12-08T15:00:00", karigar: "Mohan Lal", itemIds: ["opening", "o1", "o2"], inWeight: 93.3, inFine: 85.463, note: "", received: { date: "2026-12-08", weight: 84.9, purity: 999 } },
    ],
  });
}
