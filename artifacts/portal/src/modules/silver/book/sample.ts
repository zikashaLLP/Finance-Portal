import { SAMPLE_SILVER_MOVES } from "@/modules/jewellery/data/sample";
import { GST, numberLots, coinWeight, fine, avgPurity, type BookEntry, type BookState, type CoinRow, type Opening } from "./model";

const blank = { pure: { weight: 0, purity: 999 }, mixed: { weight: 0, purity: 800 }, melted: { weight: 0, purity: 999 }, coins: [] as CoinRow[] };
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
      pure: opening({ note: "Opening stock — December", pure: { weight: 6500, purity: 999 } }),
      old: opening({ note: "Mixed old silver ornaments", mixed: { weight: 2500, purity: 800 } }),
      coins: opening({ note: "Counted on 1 Dec", coins: [{ unit: 10, purity: 999, pieces: 40, rate: 0 }, { unit: 20, purity: 999, pieces: 25, rate: 0 }, { unit: 50, purity: 999, pieces: 10, rate: 0 }] }),
    },
    entries: [
      /* silver issued on the sample work orders (Karigar Management → Work Orders) */
      ...SAMPLE_SILVER_MOVES.map((g) => entry(g)),
      /* pure silver (rates ₹ per gram) */
      entry({ section: "pure", kind: "purchase", date: "2026-12-02", party: "National Silver Co.", weight: 1000, purity: 999, rate: 94, payment: "RTGS", note: "1 kg bar" }),
      entry({ section: "pure", kind: "purchase", date: "2026-12-07", party: "Bombay Bullion House", weight: 2000, purity: 999, rate: 93, payment: "RTGS", note: "2 × 1 kg bars" }),
      entry({ section: "pure", kind: "purchase", date: "2026-12-14", party: "Mehta Silver Traders", weight: 750, purity: 999, rate: 95, payment: "Cash" }),
      entry({ section: "pure", kind: "sell", date: "2026-12-05", party: "Sunrise Exports", weight: 500, purity: 999, rate: 96, payment: "RTGS", note: "Wholesale" }),
      entry({ section: "pure", kind: "sell", date: "2026-12-12", party: "Suresh Patel", weight: 150, purity: 999, rate: 98, payment: "Cash" }),
      entry({ section: "pure", kind: "issue", date: "2026-12-03", party: "Mohan Lal", weight: 300, purity: 999, note: "Pooja thali order #1530" }),
      entry({ section: "pure", kind: "return", date: "2026-12-08", party: "Mohan Lal", weight: 12.5, purity: 999, note: "Extra silver back — #1530" }),
      /* old silver */
      entry({ id: "o1", section: "old", kind: "purchase", date: "2026-12-02", party: "Rajesh Sharma", item: "Old payal pair", gross: 1270, weight: 1250, purity: 925, rate: 86, payment: "Cash" }),
      entry({ id: "o2", section: "old", kind: "purchase", date: "2026-12-04", party: "Anjali Mehta", item: "Silver utensils", gross: 655, weight: 640, purity: 800, rate: 74, payment: "Cash" }),
      entry({ id: "o3", section: "old", kind: "purchase", date: "2026-12-06", party: "Meena Iyer", item: "Kada + rings", gross: 182, weight: 178, purity: 925, rate: 86, payment: "Cash" }),
      entry({ id: "o4", section: "old", kind: "purchase", date: "2026-12-09", party: "Suresh Patel", item: "Old glass set", gross: 420, weight: 410, purity: 800, rate: 73, payment: "RTGS" }),
      entry({ id: "o5", section: "old", kind: "purchase", date: "2026-12-12", party: "Walk-in Customer", item: "Chain", gross: 64, weight: 64, purity: 650, rate: 60, payment: "Cash" }),
      entry({ section: "old", kind: "sell", date: "2026-12-10", party: "Mehta Silver Traders", stock: "mixed", itemIds: ["o3"], weight: 178, purity: 925, rate: 88, payment: "Cash" }),
      entry({ section: "old", kind: "sell", date: "2026-12-13", party: "National Silver Co.", stock: "melted", weight: 400, purity: 999, rate: 95, payment: "Cash" }),
      entry({ section: "old", kind: "issue", date: "2026-12-11", party: "Santosh Kumar", stock: "melted", weight: 250, purity: 999, note: "Diya set #1535" }),
      entry({ section: "old", kind: "return", date: "2026-12-14", party: "Santosh Kumar", stock: "melted", weight: 8, purity: 999, note: "Extra silver back — #1535" }),
      /* coins */
      coins({ kind: "purchase", date: "2026-12-07", party: "Bombay Bullion House", payment: "RTGS" }, [{ unit: 10, purity: 999, pieces: 50, rate: 95 }, { unit: 20, purity: 999, pieces: 20, rate: 95 }]),
      coins({ kind: "sell", date: "2026-12-09", party: "Meena Iyer", payment: "Cash" }, [{ unit: 10, purity: 999, pieces: 5, rate: 110 }]),
      coins({ kind: "sell", date: "2026-12-13", party: "Anjali Mehta", payment: "Cash", note: "Diwali gifts" }, [{ unit: 20, purity: 999, pieces: 6, rate: 108 }, { unit: 50, purity: 999, pieces: 1, rate: 105 }]),
      coins({ kind: "issue", date: "2026-12-12", party: "Raju Soni", note: "Coin pendant #1541" }, [{ unit: 10, purity: 999, pieces: 2, rate: 0 }]),
    ],
    melts: [
      { id: "m1", date: "2026-12-08", createdAt: "2026-12-08T15:00:00", karigar: "Mohan Lal", itemIds: ["opening", "o1", "o2"], inWeight: 4390, inFine: 3668.25, note: "", received: { date: "2026-12-08", weight: 3616.8, purity: 999 } },
    ],
  });
}
