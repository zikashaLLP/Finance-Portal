import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { sameId, withRows, type Deletion, type Metal, type StockPiece, type StockState, type Status } from "./model";
import { sampleStock } from "./sample";

/* Saved in this browser so changes survive a refresh (frontend-only prototype). */
const KEY = "portal.stock.v1";
const USER = "Admin User"; // no login yet

function load(): StockState {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as StockState | null;
    if (saved && Array.isArray(saved.pieces) && Array.isArray(saved.deletions) && Array.isArray(saved.imports))
      return { ...saved, pieces: saved.pieces.map(withRows), deletions: saved.deletions.map((d) => ({ ...d, piece: withRows(d.piece) })) };
  } catch { /* unreadable: start from the sample */ }
  return sampleStock();
}

interface Store extends StockState {
  /** Add or replace a piece. Returns an error, e.g. a stock ID already in use, or null. */
  save: (p: StockPiece) => string | null;
  /** Delete pieces and log them, with the reason, for the Audit pages. */
  remove: (ids: string[], reason: string) => void;
  setStatus: (ids: string[], status: Status) => void;
  /** Bring a deleted piece back. Returns an error when its stock ID is now used by another piece. */
  restore: (deletionId: string) => string | null;
  /** Add checked pieces from a file in one go and log the import. */
  addImport: (pieces: StockPiece[], file: string, failed: number) => void;
  /** Piece using this stock ID, other than `exceptId`. */
  usedBy: (stockId: string, exceptId?: string) => StockPiece | undefined;
}

const Ctx = createContext<Store | null>(null);

export function StockProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<StockState>(load);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full (images) or blocked */ }
  }, [state]);
  const latest = useRef(state);
  latest.current = state;

  const value = useMemo<Store>(() => {
    const set = (next: StockState) => { latest.current = next; setState(next); };
    const usedBy = (stockId: string, exceptId?: string) => latest.current.pieces.find((p) => p.id !== exceptId && sameId(p.stockId, stockId));
    return {
      ...state,
      usedBy,
      save: (p) => {
        const other = usedBy(p.stockId, p.id);
        if (other) return `Stock ID ${other.stockId} is already used by "${other.itemName}".`;
        const s = latest.current;
        const exists = s.pieces.some((x) => x.id === p.id);
        set({ ...s, pieces: exists ? s.pieces.map((x) => (x.id === p.id ? p : x)) : [p, ...s.pieces] });
        return null;
      },
      remove: (ids, reason) => {
        const s = latest.current;
        const at = new Date().toISOString();
        const gone = s.pieces.filter((p) => ids.includes(p.id));
        const logs: Deletion[] = gone.map((piece, i) => ({ id: `del-${Date.now()}-${i}`, at, by: USER, reason, piece }));
        set({ ...s, pieces: s.pieces.filter((p) => !ids.includes(p.id)), deletions: [...logs, ...s.deletions] });
      },
      addImport: (list, file, failed) => {
        const s = latest.current;
        const counts: Partial<Record<Metal, number>> = {};
        list.forEach((p) => { counts[p.metal] = (counts[p.metal] ?? 0) + 1; });
        const kinds = Object.keys(counts) as Metal[];
        const run = {
          id: `imp-${Date.now()}`, at: new Date().toISOString(), by: USER, file, metal: kinds.length === 1 ? kinds[0] : ("mixed" as const), counts,
          added: list.length, failed, note: failed ? `${failed} row${failed > 1 ? "s" : ""} with problems were not imported` : "",
        };
        set({ ...s, pieces: [...list, ...s.pieces], imports: [run, ...s.imports] });
      },
      setStatus: (ids, status) => {
        const s = latest.current;
        set({ ...s, pieces: s.pieces.map((p) => (ids.includes(p.id) ? { ...p, status } : p)) });
      },
      restore: (deletionId) => {
        const s = latest.current;
        const d = s.deletions.find((x) => x.id === deletionId);
        if (!d || d.restoredAt) return "This piece has already been restored.";
        const other = usedBy(d.piece.stockId);
        if (other) return `Stock ID ${d.piece.stockId} is now used by "${other.itemName}". Change that piece's ID first.`;
        const piece = s.pieces.some((p) => p.id === d.piece.id) ? { ...d.piece, id: `${d.piece.id}-r${Date.now()}` } : d.piece;
        set({ ...s, pieces: [piece, ...s.pieces], deletions: s.deletions.map((x) => (x.id === deletionId ? { ...x, restoredAt: new Date().toISOString() } : x)) });
        return null;
      },
    };
  }, [state]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStock() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStock must be used inside StockProvider");
  return v;
}
