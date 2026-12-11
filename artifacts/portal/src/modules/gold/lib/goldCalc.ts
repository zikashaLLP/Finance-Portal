/* ═══════════════════════════════════════════════
   Gold ledger — types and pure calculation helpers.
   Every stock / balance figure in the Gold module is derived
   from opening balances + entries using these functions.
═══════════════════════════════════════════════ */

export type GoldType = "Pure Gold" | "Old Gold" | "Coins";
export type EntryType = "Purchase" | "Sale" | "Issue" | "Receive";
export type PaymentMethod = "Cash" | "RTGS";

export const GOLD_TYPES: GoldType[] = ["Pure Gold", "Old Gold", "Coins"];
export const ENTRY_TYPES: EntryType[] = ["Purchase", "Sale", "Issue", "Receive"];

/** One weighed item. Purity is fineness in parts per thousand (999, 995, 916, 750…). */
export interface PurityLine {
  /** Net weight (g) — what counts for stock. */
  weight: number;
  /** Old gold: weight as brought in, with stones / dust. Net = gross − wastage. */
  gross?: number;
  purity: number;
  /** ₹ per gram of this line's gross weight (0 for Issue / Receive). */
  rate: number;
}

export interface GoldEntry {
  id: string;
  date: string;            // ISO yyyy-MM-dd
  createdAt: string;       // ISO datetime — orders entries within a day
  goldType: GoldType;
  entryType: EntryType;
  party: string;
  paymentMethod?: PaymentMethod;
  lines: PurityLine[];     // >1 line = mix purity
  amount: number;          // ₹ excl. GST
  gst: number;             // ₹ (3% on RTGS)
  description: string;
  /** Old Gold purchase / receive: the lot number it was boxed under. */
  lotNo?: string;
  /** Old Gold sale / issue: the box lots that left with it. */
  lotIds?: string[];
  /** Old Gold lot: purity checked by a touch test. Absent = purity is still the estimate. */
  touch?: TouchTest;
}

/** Result of a purity (touch) test on an old gold lot. Line purities hold the tested values. */
export interface TouchTest {
  date: string;
  /** Who tested it, e.g. "Ganesh Touch". */
  by: string;
  note: string;
  /** Purity per line as estimated at the counter, before the test. */
  estimated: number[];
  recordedAt: string;
  recordedBy: string;
}

export const lineGross = (l: PurityLine) => l.gross ?? l.weight;
export const lineWastage = (l: PurityLine) => Math.max(0, lineGross(l) - l.weight);

/** Old gold lots melted into pure gold. */
export interface MeltRecord {
  id: string;
  date: string;
  createdAt: string;
  lotIds: string[];
  inputWeight: number;   // old gold in (g)
  inputFine: number;     // fine gold in (g)
  outputWeight: number;  // pure gold out (g)
  outputPurity: number;
  note: string;
  by: string;
}

export interface UndoneMelt {
  id: string;
  melt: MeltRecord;
  undoneAt: string;
  undoneBy: string;
  reason: string;
  note: string;
}

export interface OpeningBalance {
  goldType: GoldType;
  date: string;
  weight: number;
  purity: number;
  rate: number;
  amount: number;
  description: string;
  setAt: string;
}

/** Per 10 g. RTGS values exclude GST. */
export interface RateSet { cash995: number; cash100: number; rtgs995: number; rtgs100: number }
export interface GoldRates { date: string; updatedAt: string; buy: RateSet; sell: RateSet }

export const DELETE_REASONS = [
  "Wrong entry",
  "Duplicate entry",
  "Wrong weight / purity",
  "Wrong party",
  "Wrong rate / amount",
  "Other",
] as const;

export interface DeletedEntry {
  id: string;
  entry: GoldEntry;
  deletedAt: string;   // ISO datetime
  deletedBy: string;
  reason: string;
  note: string;
}

export const GST_RATE = 0.03;

/* ── formatting ── */
export const fmtW = (g: number) => `${g.toLocaleString("en-IN", { minimumFractionDigits: 3, maximumFractionDigits: 3 })} g`;
export const fmtINR = (n: number) =>
  "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 0 });

/** 999 → "24K · 999", 916 → "22K · 916", 960 → "960". */
export function purityLabel(p: number): string {
  const k = p >= 995 ? "24K" : p === 916 ? "22K" : p === 750 ? "18K" : p === 585 ? "14K" : "";
  const n = Number.isInteger(p) ? String(p) : p.toFixed(1);
  return k ? `${k} · ${n}` : n;
}

/** Purity for a lot / entry: plain label, or "avg 849.9" when items of different purity are mixed. */
export function mixPurityLabel(lines: PurityLine[]): string {
  const purities = new Set(lines.map((l) => l.purity));
  if (purities.size <= 1) return purityLabel(lines[0]?.purity ?? 0);
  const w = lines.reduce((s, l) => s + l.weight, 0);
  const p = w > 0 ? lines.reduce((s, l) => s + l.weight * l.purity, 0) / w : 0;
  return `avg ${(Math.round(p * 10) / 10).toFixed(1)}`;
}

/** Accepts 99.9 / 91.6 / 75 (percent) or 999 / 916 / 750 (fineness); returns fineness. */
export function normalizePurity(input: number): number {
  if (!isFinite(input) || input <= 0) return 0;
  return input <= 100 ? Math.round(input * 10 * 10) / 10 : input;
}

/* ── entry maths ── */
export const isInward = (t: EntryType) => t === "Purchase" || t === "Receive";
export const hasMoney = (t: EntryType) => t === "Purchase" || t === "Sale";

export const entryWeight = (e: { lines: PurityLine[] }) => e.lines.reduce((s, l) => s + l.weight, 0);
export const entryFine = (e: { lines: PurityLine[] }) => e.lines.reduce((s, l) => s + (l.weight * l.purity) / 1000, 0);
/** Weighted-average fineness of an entry. */
export const entryPurity = (e: { lines: PurityLine[] }) => {
  const w = entryWeight(e);
  return w > 0 ? (entryFine(e) / w) * 1000 : 0;
};
export const entryTotal = (e: GoldEntry) => e.amount + e.gst;
export const signedWeight = (e: GoldEntry) => (isInward(e.entryType) ? 1 : -1) * entryWeight(e);
export const signedFine = (e: GoldEntry) => (isInward(e.entryType) ? 1 : -1) * entryFine(e);

/** Today's board rate in ₹/g for a purity, side and payment method. */
export function boardRatePerGram(
  rates: GoldRates | null,
  entryType: EntryType,
  method: PaymentMethod,
  purity: number,
): number {
  if (!rates || !hasMoney(entryType)) return 0;
  const set = entryType === "Purchase" ? rates.buy : rates.sell;
  const r995 = method === "Cash" ? set.cash995 : set.rtgs995;
  const r100 = method === "Cash" ? set.cash100 : set.rtgs100;
  if (!r995 && !r100) return 0;
  if (purity === 995 && r995) return r995 / 10;
  const per10 = r100 || r995;
  if (purity >= 999) return per10 / 10;
  return Math.round((per10 / 10) * (purity / 1000) * 100) / 100;
}

/* ── movements: entries + melts, the single input to every balance ── */
export type MovementKind = EntryType | "Melt in" | "Melt out";
export interface Movement {
  id: string;            // entry id, or `${meltId}:in` / `${meltId}:out`
  date: string;
  createdAt: string;
  goldType: GoldType;
  kind: MovementKind;
  weight: number;        // signed
  fine: number;          // signed
}

export const meltOutputFine = (m: MeltRecord) => (m.outputWeight * m.outputPurity) / 1000;
export const meltLoss = (m: MeltRecord) => m.inputFine - meltOutputFine(m);

export function buildMovements(entries: GoldEntry[], melts: MeltRecord[]): Movement[] {
  const out: Movement[] = entries.map((e) => ({
    id: e.id, date: e.date, createdAt: e.createdAt, goldType: e.goldType, kind: e.entryType,
    weight: signedWeight(e), fine: signedFine(e),
  }));
  for (const m of melts) {
    out.push({ id: `${m.id}:out`, date: m.date, createdAt: m.createdAt, goldType: "Old Gold", kind: "Melt out", weight: -m.inputWeight, fine: -m.inputFine });
    out.push({ id: `${m.id}:in`, date: m.date, createdAt: m.createdAt, goldType: "Pure Gold", kind: "Melt in", weight: m.outputWeight, fine: meltOutputFine(m) });
  }
  return out;
}

/* ── ledger maths ── */
const byTime = (a: Movement, b: Movement) =>
  a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);

/** Movements that count for a type: on/after its opening balance date (if any). */
function movesFor(type: GoldType, mv: Movement[], opening?: OpeningBalance) {
  return mv.filter((m) => m.goldType === type && (!opening || m.date >= opening.date)).sort(byTime);
}

export interface StockSummary { weight: number; fine: number }

export function currentStock(type: GoldType, mv: Movement[], opening?: OpeningBalance, excludeId?: string): StockSummary {
  let weight = opening?.weight ?? 0;
  let fine = opening ? (opening.weight * opening.purity) / 1000 : 0;
  for (const m of movesFor(type, mv, opening)) {
    if (m.id === excludeId) continue;
    weight += m.weight;
    fine += m.fine;
  }
  return { weight, fine };
}

/** Balance (gross g) after each movement, keyed by movement id. */
export function runningBalances(mv: Movement[], openings: Partial<Record<GoldType, OpeningBalance>>) {
  const out = new Map<string, number>();
  for (const type of GOLD_TYPES) {
    let bal = openings[type]?.weight ?? 0;
    for (const m of movesFor(type, mv, openings[type])) {
      bal += m.weight;
      out.set(m.id, bal);
    }
  }
  return out;
}

export interface DailyBalanceRow {
  date: string;
  goldType: GoldType;
  opening: number;
  purchase: number;
  receive: number;
  sale: number;
  issue: number;
  meltIn: number;
  meltOut: number;
  closing: number;
  count: number;
}

/** One row per gold type per day that has activity (plus the opening day). Newest first. */
export function dailyBalances(mv: Movement[], openings: Partial<Record<GoldType, OpeningBalance>>): DailyBalanceRow[] {
  const rows: DailyBalanceRow[] = [];
  for (const type of GOLD_TYPES) {
    const op = openings[type];
    const list = movesFor(type, mv, op);
    const dates = [...new Set([...(op ? [op.date] : []), ...list.map((m) => m.date)])].sort();
    let bal = op?.weight ?? 0;
    for (const date of dates) {
      const day = list.filter((m) => m.date === date);
      const sum = (k: MovementKind) => day.filter((m) => m.kind === k).reduce((s, m) => s + Math.abs(m.weight), 0);
      const row: DailyBalanceRow = {
        date, goldType: type, opening: bal,
        purchase: sum("Purchase"), receive: sum("Receive"), sale: sum("Sale"), issue: sum("Issue"),
        meltIn: sum("Melt in"), meltOut: sum("Melt out"),
        closing: bal + day.reduce((s, m) => s + m.weight, 0), count: day.length,
      };
      bal = row.closing;
      rows.push(row);
    }
  }
  return rows.sort((a, b) => b.date.localeCompare(a.date) || GOLD_TYPES.indexOf(a.goldType) - GOLD_TYPES.indexOf(b.goldType));
}

/** Opening and closing weight for one gold type on one date. */
export function dayBalance(type: GoldType, date: string, mv: Movement[], opening?: OpeningBalance) {
  return rangeBalance(type, date, date, mv, opening);
}

/** Opening (start of `from`), closing (end of `to`) and the movements in between. */
export function rangeBalance(type: GoldType, from: string, to: string, mv: Movement[], opening?: OpeningBalance) {
  let open = opening?.weight ?? 0;
  const list = movesFor(type, mv, opening);
  for (const m of list) if (m.date < from) open += m.weight;
  const inRange = list.filter((m) => m.date >= from && m.date <= to);
  const close = open + inRange.reduce((s, m) => s + m.weight, 0);
  return { opening: open, closing: close, count: inRange.length, moves: inRange };
}

/* ── Old Gold box: every Old Gold purchase / receive is a lot ── */
export const OPENING_LOT_ID = "opening:Old Gold";
export type LotStatus = "In Box" | "Melted" | "Sold" | "Issued";
export const LOT_STATUSES: LotStatus[] = ["In Box", "Melted", "Sold", "Issued"];

export interface OldGoldLot {
  id: string;
  lotNo: string;
  date: string;
  party: string;
  description: string;
  lines: PurityLine[];
  weight: number;        // net
  gross: number;
  fine: number;
  purity: number;
  amount: number;        // incl. GST
  isOpening: boolean;
  /** Estimated until a touch test is recorded (the opening box is taken as known). */
  purityState: "Estimated" | "Tested" | "Known";
  touch?: TouchTest;
  entry?: GoldEntry;
  status: LotStatus;
  /** What took it out of the box. */
  usedBy?: { kind: "melt"; melt: MeltRecord } | { kind: "entry"; entry: GoldEntry };
}

export function buildLots(entries: GoldEntry[], melts: MeltRecord[], opening?: OpeningBalance): OldGoldLot[] {
  const used = new Map<string, OldGoldLot["usedBy"]>();
  for (const m of melts) for (const id of m.lotIds) used.set(id, { kind: "melt", melt: m });
  for (const e of entries) {
    if (e.goldType === "Old Gold" && !isInward(e.entryType)) for (const id of e.lotIds ?? []) used.set(id, { kind: "entry", entry: e });
  }
  const status = (id: string): LotStatus => {
    const u = used.get(id);
    if (!u) return "In Box";
    return u.kind === "melt" ? "Melted" : u.entry.entryType === "Sale" ? "Sold" : "Issued";
  };
  const lots: OldGoldLot[] = [];
  if (opening && opening.weight > 0) {
    const lines = [{ weight: opening.weight, purity: opening.purity, rate: 0 }];
    lots.push({
      id: OPENING_LOT_ID, lotNo: "OPENING", date: opening.date, party: "Opening stock", description: opening.description,
      lines, weight: opening.weight, gross: opening.weight, fine: entryFine({ lines }), purity: opening.purity, amount: opening.amount,
      isOpening: true, purityState: "Known", status: status(OPENING_LOT_ID), usedBy: used.get(OPENING_LOT_ID),
    });
  }
  for (const e of entries) {
    if (e.goldType !== "Old Gold" || !isInward(e.entryType) || (opening && e.date < opening.date)) continue;
    lots.push({
      id: e.id, lotNo: e.lotNo ?? `OG-${e.id.slice(0, 6).toUpperCase()}`, date: e.date, party: e.party, description: e.description,
      lines: e.lines, weight: entryWeight(e), gross: e.lines.reduce((s, l) => s + lineGross(l), 0),
      fine: entryFine(e), purity: entryPurity(e), amount: entryTotal(e),
      isOpening: false, purityState: e.touch ? "Tested" : "Estimated", touch: e.touch, entry: e, status: status(e.id), usedBy: used.get(e.id),
    });
  }
  return lots.sort((a, b) => b.date.localeCompare(a.date) || b.lotNo.localeCompare(a.lotNo));
}

/** Next free lot number for the current year: OG-2026-109. */
export function nextLotNo(entries: GoldEntry[], year = new Date().getFullYear()): string {
  let max = 0;
  for (const e of entries) {
    const m = e.lotNo?.match(/^OG-(\d{4})-(\d+)$/);
    if (m && Number(m[1]) === year) max = Math.max(max, Number(m[2]));
  }
  return `OG-${year}-${String(max + 1).padStart(3, "0")}`;
}
