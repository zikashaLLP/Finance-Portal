import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { calcStocks, numberLots, oldItems, problem, type BookEntry, type BookState, type Melt, type MeltResult, type OldItem, type Stocks } from "./model";
import { sampleBook } from "./sample";

/* Saved in this browser so entries survive a refresh (frontend-only prototype). */
const KEY = "portal.silverbook.v2";

/** Melts saved before the karigar step existed were one step: melted and received together. */
function upgrade(m: Melt & { outWeight?: number; outPurity?: number }): Melt {
  if (m.outWeight === undefined) return m;
  const { outWeight, outPurity = 999, ...rest } = m;
  return { ...rest, karigar: m.karigar ?? "", received: { date: m.date, weight: outWeight, purity: outPurity } };
}

function load(): BookState {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as BookState | null;
    if (saved && Array.isArray(saved.entries) && Array.isArray(saved.melts) && saved.openings) return numberLots({ ...saved, melts: saved.melts.map(upgrade) });
  } catch { /* unreadable: start from the sample */ }
  return sampleBook();
}

/** Replace entries that exist, add the rest. */
const merge = (all: BookEntry[], list: BookEntry[]) => [
  ...all.map((x) => list.find((e) => e.id === x.id) ?? x),
  ...list.filter((e) => !all.some((x) => x.id === e.id)),
];

interface Book extends BookState {
  stocks: Stocks;
  items: OldItem[];
  /** Each returns an error message when the change can't be saved, otherwise null. */
  saveEntry: (e: BookEntry) => string | null;
  /** Save several entries as one change, removing the ids in `drop`. */
  saveEntries: (list: BookEntry[], drop?: string[]) => string | null;
  deleteEntry: (id: string) => string | null;
  /** Send old silver to a karigar for melting. */
  sendMelt: (m: Melt) => string | null;
  /** Take back a melt that hasn't been received yet. */
  cancelMelt: (id: string) => string | null;
  /** Record the pure silver that came back; null puts the melt back with the karigar. */
  receiveMelt: (id: string, r: MeltResult | null) => string | null;
  /** Stock as if this entry didn't exist — what is available while editing it. */
  stocksWithout: (id?: string) => Stocks;
}

const Ctx = createContext<Book | null>(null);

export function SilverBookProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<BookState>(load);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked */ }
  }, [state]);

  /* Actions read the latest state, so an "Undo" in an older toast never drops newer entries. */
  const latest = useRef(state);

  const value = useMemo<Book>(() => {
    const apply = (change: (s: BookState) => BookState) => {
      const next = change(latest.current);
      const p = problem(next);
      if (!p) { latest.current = next; setState(next); }
      return p;
    };
    return {
      ...state,
      stocks: calcStocks(state),
      items: oldItems(state),
      saveEntry: (e) => apply((s) => ({ ...s, entries: merge(s.entries, [e]) })),
      saveEntries: (list, drop = []) => apply((s) => ({ ...s, entries: merge(s.entries.filter((e) => !drop.includes(e.id)), list), lastLot: Math.max(s.lastLot, ...list.map((e) => e.lot ?? 0)) })),
      deleteEntry: (id) => apply((s) => ({ ...s, entries: s.entries.filter((e) => e.id !== id) })),
      sendMelt: (m) => apply((s) => ({ ...s, melts: [...s.melts, m] })),
      cancelMelt: (id) => latest.current.melts.some((m) => m.id === id && m.received)
        ? "The pure silver is already received. Undo that first."
        : apply((s) => ({ ...s, melts: s.melts.filter((m) => m.id !== id) })),
      receiveMelt: (id, r) => apply((s) => ({ ...s, melts: s.melts.map((m) => (m.id === id ? { ...m, received: r ?? undefined } : m)) })),
      stocksWithout: (id) => calcStocks(id ? { ...state, entries: state.entries.filter((e) => e.id !== id) } : state),
    };
  }, [state]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSilverBook(): Book {
  const c = useContext(Ctx);
  if (!c) throw new Error("useSilverBook must be used inside SilverBookProvider");
  return c;
}
