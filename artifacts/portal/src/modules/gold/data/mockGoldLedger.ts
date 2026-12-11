import {
  GST_RATE,
  type GoldEntry, type GoldRates, type GoldType, type OpeningBalance, type PaymentMethod,
  type EntryType, type PurityLine, type MeltRecord, OPENING_LOT_ID,
} from "../lib/goldCalc";

/* Rates were last entered yesterday, so the page prompts for today's rates. */
export const mockGoldRates: GoldRates = {
  date: "2026-12-10",
  updatedAt: "2026-12-10T10:05:00",
  buy:  { cash995: 76000, cash100: 76400, rtgs995: 73800, rtgs100: 74200 },
  sell: { cash995: 76500, cash100: 76900, rtgs995: 74300, rtgs100: 74700 },
};

export const mockOpeningBalances: Record<GoldType, OpeningBalance> = {
  "Pure Gold": { goldType: "Pure Gold", date: "2026-12-01", weight: 450,   purity: 999, rate: 0, amount: 0, description: "Opening stock — December", setAt: "2026-12-01T09:00:00" },
  "Old Gold":  { goldType: "Old Gold",  date: "2026-12-01", weight: 42.3,  purity: 916, rate: 0, amount: 0, description: "Opening box — mixed old ornaments", setAt: "2026-12-01T09:00:00" },
  "Coins":     { goldType: "Coins",     date: "2026-12-01", weight: 80,    purity: 999, rate: 0, amount: 0, description: "Opening stock — 20 × 4 g coins", setAt: "2026-12-01T09:00:00" },
};

let seq = 0;
function e(
  date: string, time: string, goldType: GoldType, entryType: EntryType, party: string,
  lines: PurityLine[], description: string, paymentMethod?: PaymentMethod,
  extra: { id?: string; lotNo?: string; lotIds?: string[]; touch?: GoldEntry["touch"] } = {},
): GoldEntry {
  const amount = Math.round(lines.reduce((s, l) => s + l.weight * l.rate, 0));
  return {
    id: extra.id ?? `ge${++seq}`, lotNo: extra.lotNo, lotIds: extra.lotIds, touch: extra.touch, date, createdAt: `${date}T${time}:00`, goldType, entryType, party,
    paymentMethod, lines, amount,
    gst: paymentMethod === "RTGS" ? Math.round(amount * GST_RATE) : 0,
    description,
  };
}

export const mockGoldEntries: GoldEntry[] = [
  e("2026-12-01", "11:10", "Pure Gold", "Purchase", "Gold Bullion Suppliers", [{ weight: 100,    purity: 995, rate: 7600 }], "995 bar — weekly stock", "Cash"),
  e("2026-12-01", "15:40", "Pure Gold", "Issue",    "Raju Soni",              [{ weight: 25,     purity: 999, rate: 0 }],    "Necklace order #1530"),
  e("2026-12-02", "12:05", "Coins",     "Sale",     "Meena Iyer",             [{ weight: 10,     purity: 999, rate: 7690 }], "2 × 5 g coins", "Cash"),
  e("2026-12-03", "10:30", "Pure Gold", "Receive",  "Raju Soni",              [{ weight: 3.25,   purity: 999, rate: 0 }],    "Excess gold returned — order #1530"),
  e("2026-12-03", "14:15", "Pure Gold", "Sale",     "Precious Metals Co.",    [{ weight: 50,     purity: 995, rate: 7430 }], "995 bar sold", "RTGS"),
  e("2026-12-04", "11:45", "Pure Gold", "Purchase", "Precious Metals Co.",    [{ weight: 200,    purity: 999, rate: 7420 }], "Refinery purchase", "RTGS"),
  e("2026-12-05", "12:30", "Pure Gold", "Issue",    "Mohan Lal",              [{ weight: 40,     purity: 999, rate: 0 }],    "Bangles order #1532"),
  e("2026-12-06", "11:00", "Coins",     "Purchase", "Gold Bullion Suppliers", [{ weight: 50,     purity: 999, rate: 7420 }], "10 × 5 g coins", "RTGS"),
  e("2026-12-06", "16:50", "Pure Gold", "Issue",    "Santosh Kumar",          [{ weight: 18.5,   purity: 999, rate: 0 }],    "Ring set #1535"),
  e("2026-12-08", "10:15", "Pure Gold", "Receive",  "Mohan Lal",              [{ weight: 1.8,    purity: 999, rate: 0 }],    "Scrap returned — order #1532"),
  e("2026-12-09", "13:40", "Coins",     "Sale",     "Anjali Mehta",           [{ weight: 8,      purity: 999, rate: 7690 }], "2 × 4 g coins — gift", "Cash"),
  e("2026-12-10", "12:10", "Pure Gold", "Sale",     "Suresh Patel",           [{ weight: 30,     purity: 995, rate: 7650 }], "995 bar — retail", "Cash"),
  e("2026-12-10", "17:30", "Pure Gold", "Purchase", "Gold Bullion Suppliers", [{ weight: 75,     purity: 995, rate: 7600 }], "995 bar — top-up", "Cash"),

  /* Old Gold — every purchase / receive is a lot in the box */
  e("2026-12-01", "10:40", "Old Gold", "Purchase", "Rajesh Sharma",    [{ weight: 18.4, purity: 916, rate: 6998 }], "Old bangles — exchange", "Cash", { id: "og101", lotNo: "OG-2026-101" }),
  e("2026-12-02", "16:20", "Old Gold", "Purchase", "Walk-in Customer", [{ weight: 6.2,  purity: 916, rate: 6998 }, { weight: 4.1, purity: 750, rate: 5730 }], "Chain (22K) + earrings (18K)", "Cash", { id: "og102", lotNo: "OG-2026-102" }),
  e("2026-12-03", "12:15", "Old Gold", "Purchase", "Anjali Mehta",     [{ weight: 32.6, gross: 34.1, purity: 916, rate: 6998 }], "Old necklace set — exchange", "Cash", { id: "og103", lotNo: "OG-2026-103" }),
  e("2026-12-04", "11:30", "Old Gold", "Purchase", "Meena Iyer",       [{ weight: 12.8, purity: 750, rate: 5730 }], "18K bracelet + ring", "Cash", { id: "og104", lotNo: "OG-2026-104" }),
  e("2026-12-05", "17:10", "Old Gold", "Receive",  "Mohan Lal",        [{ weight: 5.4,  purity: 916, rate: 0 }],    "Old scrap returned — order #1532", undefined,
    { id: "og105", lotNo: "OG-2026-105", touch: { date: "2026-12-06", by: "Ganesh Touch", note: "", estimated: [916], recordedAt: "2026-12-06T11:00:00", recordedBy: "Admin User" } }),
  e("2026-12-07", "12:45", "Old Gold", "Purchase", "Suresh Patel",     [{ weight: 48.5, gross: 52.4, purity: 910, rate: 6797 }], "Kundan bangles pair — stones removed", "RTGS",
    { id: "og106", lotNo: "OG-2026-106", touch: { date: "2026-12-08", by: "Ganesh Touch", note: "Slightly below the 22K estimate", estimated: [916], recordedAt: "2026-12-08T13:00:00", recordedBy: "Admin User" } }),
  e("2026-12-08", "15:25", "Old Gold", "Sale",     "Precious Metals Co.", [{ weight: 12.8, purity: 750, rate: 5760 }], "18K lot sold to refiner", "Cash", { lotIds: ["og104"] }),
  e("2026-12-09", "11:20", "Old Gold", "Purchase", "Walk-in Customer", [{ weight: 9.3,  purity: 585, rate: 4469 }], "14K chain", "Cash", { id: "og107", lotNo: "OG-2026-107" }),
  e("2026-12-10", "15:05", "Old Gold", "Purchase", "Rajesh Sharma",    [{ weight: 22,   gross: 23.15, purity: 916, rate: 6998 }], "Earrings + nose pins", "Cash", { id: "og108", lotNo: "OG-2026-108" }),
];

/* Opening box + two lots melted on 6 Dec → 84.9 g pure (999). */
export const mockMelts: MeltRecord[] = [
  {
    id: "melt1", date: "2026-12-06", createdAt: "2026-12-06T15:00:00",
    lotIds: [OPENING_LOT_ID, "og101", "og103"],
    inputWeight: 93.3, inputFine: 85.4628,
    outputWeight: 84.9, outputPurity: 999,
    note: "Weekly melt — refinery", by: "Admin User",
  },
];
