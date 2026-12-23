/* ═══════════════════════════════════════════════
   Silver book — three independent stocks (Pure Silver, Old Silver, Silver Coins).
   Every stock figure is calculated from opening balance + entries + melts.
═══════════════════════════════════════════════ */

export type Section = "pure" | "old" | "coins";
/** "return" = silver back from a karigar; it is listed on the Issue tab. */
export type Kind = "purchase" | "sell" | "issue" | "return";
export type Tab = "purchase" | "sell" | "issue";
export type Payment = "Cash" | "RTGS";
/** Who a purchase is from, or a sale is to. */
export type PartyType = "vendor" | "client";
/** Old silver is held as bought ("mixed" 22K / 18K / 14K…) or as pure silver after melting ("melted"). */
export type OldStock = "mixed" | "melted";

export interface CoinRow {
  unit: number;     // grams per coin
  purity: number;
  pieces: number;
  rate: number;     // ₹ per gram, 0 when no money is involved
}

export interface BookEntry {
  id: string;
  section: Section;
  kind: Kind;
  date: string;       // ISO yyyy-MM-dd
  createdAt: string;
  party: string;
  phone?: string;     // customer mobile, on purchases and sales
  partyType?: PartyType; // purchases and sales: whether the party is a vendor or a client
  weight: number;     // grams that count for stock (net weight for old silver)
  purity: number;     // fineness per 1000; weighted average when mixed
  rate: number;       // ₹ per gram
  amount: number;     // ₹ before GST
  gst: number;
  payment?: Payment;
  note: string;
  /* old silver */
  lot?: number;       // old silver purchases: one lot per customer visit, holding one or more items
  item?: string;      // e.g. "22K chain"
  gross?: number;     // weight as brought in
  ledger?: "price" | "silver"; // what goes in the client ledger; price when not set
  stock?: OldStock;   // which old silver stock a sale / issue / return touches
  itemIds?: string[]; // mixed old silver: the items that left
  /* coins */
  coins?: CoinRow[];
}

/** Old silver given to a karigar to melt. Until `received` is set the silver is with the karigar. */
export interface Melt {
  id: string;
  date: string;       // sent on
  createdAt: string;
  karigar: string;
  itemIds: string[];
  inWeight: number;
  inFine: number;
  note: string;
  received?: MeltResult;
}
export interface MeltResult { date: string; weight: number; purity: number; note?: string }

export interface Opening {
  date: string;
  note: string;
  pure: { weight: number; purity: number };
  mixed: { weight: number; purity: number };
  melted: { weight: number; purity: number };
  coins: CoinRow[];
}
/** Each section has its own opening date and note. */
export type Openings = Record<Section, Opening>;

export interface BookState { entries: BookEntry[]; melts: Melt[]; openings: Openings; lastLot: number }

export const EPS = 0.0005;
export const GST = 0.03;
export const OPENING_ITEM = "opening";
export const r3 = (n: number) => Math.round(n * 1000) / 1000;
export const fine = (w: number, p: number) => (w * p) / 1000;
export const isIn = (k: Kind) => k === "purchase" || k === "return";
export const tabOf = (k: Kind): Tab => (k === "return" ? "issue" : k);
export const coinWeight = (rows: CoinRow[]) => r3(rows.reduce((s, c) => s + c.unit * c.pieces, 0));
export const coinPieces = (rows: CoinRow[]) => rows.reduce((s, c) => s + c.pieces, 0);
export const avgPurity = (w: number, f: number) => (w > 0 ? Math.round((f / w) * 10000) / 10 : 0);

/* ── old silver items (mixed) ── */
export interface OldItem {
  id: string;
  lot?: number;
  date: string;
  party: string;
  name: string;
  weight: number;
  purity: number;
  status: "In stock" | "With karigar" | "Melted" | "Sold" | "Issued";
  /** The melt or entry that used it. */
  usedBy?: string;
}

export function oldItems(s: BookState): OldItem[] {
  const used = new Map<string, { status: OldItem["status"]; by: string }>();
  for (const m of s.melts) for (const id of m.itemIds) used.set(id, { status: m.received ? "Melted" : "With karigar", by: m.id });
  for (const e of s.entries) for (const id of e.itemIds ?? []) used.set(id, { status: e.kind === "sell" ? "Sold" : "Issued", by: e.id });
  const make = (id: string, rest: Omit<OldItem, "id" | "status" | "usedBy">): OldItem => {
    const u = used.get(id);
    return { id, ...rest, status: u?.status ?? "In stock", usedBy: u?.by };
  };
  const o = s.openings.old;
  const items: OldItem[] = [];
  if (o.mixed.weight > 0) items.push(make(OPENING_ITEM, { date: o.date, party: "Opening balance", name: o.note || "Opening stock", ...o.mixed }));
  for (const e of s.entries) {
    if (e.section !== "old" || !isIn(e.kind) || e.stock === "melted") continue;
    items.push(make(e.id, { lot: e.lot, date: e.date, party: e.party, name: e.item || "Old silver", weight: e.weight, purity: e.purity }));
  }
  return items.sort((a, b) => b.date.localeCompare(a.date) || (b.lot ?? 0) - (a.lot ?? 0));
}

export const lotName = (n?: number) => (n ? `OG-${n}` : "");
/** "22K chain (OG-7)" */
export const itemLabel = (i: OldItem) => (i.lot ? `${i.name} (${lotName(i.lot)})` : i.name);

/** Give a lot number to old silver purchases that don't have one yet, oldest first. */
export function numberLots(s: Omit<BookState, "lastLot"> & { lastLot?: number }): BookState {
  type Old = BookEntry & { billId?: string };
  let last = s.entries.reduce((m, e) => Math.max(m, e.lot ?? 0), s.lastLot ?? 0);
  const given = new Map<string, number>();
  const todo = (s.entries as Old[]).filter((e) => e.section === "old" && e.kind === "purchase" && !e.lot)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
  for (const e of todo) { const key = e.billId ?? e.id; if (!given.has(key)) given.set(key, ++last); }
  const entries = (s.entries as Old[]).map((old) => {
    const { billId, ...e } = old;
    const lot = e.lot ?? given.get(billId ?? e.id);
    return lot ? { ...e, lot } : e;
  });
  return { ...s, entries, lastLot: last };
}

/* ── stock ── */
export interface Stock { weight: number; fine: number }
export interface CoinStock extends Stock { pieces: number; rows: { unit: number; purity: number; pieces: number }[] }
export interface Stocks { pure: Stock; mixed: Stock; melted: Stock; coins: CoinStock }

export function calcStocks(s: BookState): Stocks {
  const start = (o: { weight: number; purity: number }): Stock => ({ weight: o.weight, fine: fine(o.weight, o.purity) });
  const pure = start(s.openings.pure.pure);
  const melted = start(s.openings.old.melted);
  const mixed: Stock = { weight: 0, fine: 0 };
  const add = (t: Stock, w: number, p: number, sign: number) => { t.weight += sign * w; t.fine += sign * fine(w, p); };

  for (const i of oldItems(s)) if (i.status === "In stock") add(mixed, i.weight, i.purity, 1);
  for (const m of s.melts) if (m.received) add(melted, m.received.weight, m.received.purity, 1);

  const coins = new Map<string, { unit: number; purity: number; pieces: number }>();
  const addCoins = (rows: CoinRow[], sign: number) => {
    for (const c of rows) {
      const key = coinKey(c);
      const cur = coins.get(key) ?? { unit: c.unit, purity: c.purity, pieces: 0 };
      cur.pieces += sign * c.pieces;
      coins.set(key, cur);
    }
  };
  addCoins(s.openings.coins.coins, 1);

  for (const e of s.entries) {
    const sign = isIn(e.kind) ? 1 : -1;
    if (e.section === "pure") add(pure, e.weight, e.purity, sign);
    else if (e.section === "coins") addCoins(e.coins ?? [], sign);
    else if (e.stock === "melted") add(melted, e.weight, e.purity, sign);
  }

  const rows = [...coins.values()].filter((c) => c.pieces !== 0).sort((a, b) => a.unit - b.unit || b.purity - a.purity);
  const w = rows.reduce((t, c) => t + c.unit * c.pieces, 0);
  const f = rows.reduce((t, c) => t + fine(c.unit * c.pieces, c.purity), 0);
  const tidy = (t: Stock): Stock => ({ weight: r3(t.weight), fine: r3(t.fine) });
  return { pure: tidy(pure), mixed: tidy(mixed), melted: tidy(melted), coins: { ...tidy({ weight: w, fine: f }), pieces: coinPieces(rows.map((c) => ({ ...c, rate: 0 }))), rows } };
}

export const coinKey = (c: { unit: number; purity: number }) => `${c.unit}|${c.purity}`;
export const coinName = (c: { unit: number; purity: number }) => `${c.unit} g · ${c.purity}`;

/** Why a change can't be saved, or null when it is fine. */
export function problem(s: BookState): string | null {
  const t = calcStocks(s);
  if (t.pure.weight < -EPS) return "Pure silver stock would go below zero.";
  if (t.melted.weight < -EPS) return "Available silver would go below zero.";
  const short = t.coins.rows.find((c) => c.pieces < 0);
  if (short) return `${short.unit} g coins would go below zero.`;
  const seen = new Set<string>();
  for (const id of [...s.melts.flatMap((m) => m.itemIds), ...s.entries.flatMap((e) => e.itemIds ?? [])]) {
    if (seen.has(id)) return "One of these old silver items is already used.";
    seen.add(id);
  }
  const exists = new Set(oldItems(s).map((i) => i.id));
  if ([...seen].some((id) => !exists.has(id))) return "This old silver is already sent for melting, sold or issued.";
  return null;
}
