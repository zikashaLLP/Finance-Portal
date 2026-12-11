import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from "react";
import { todayISO } from "@/lib/utils";
import {
  buildLots, buildMovements, currentStock, runningBalances, dailyBalances, nextLotNo, GOLD_TYPES,
  type GoldEntry, type GoldRates, type GoldType, type OpeningBalance, type DeletedEntry, type StockSummary,
  type MeltRecord, type UndoneMelt,
} from "../lib/goldCalc";
import { mockGoldEntries, mockGoldRates, mockMelts, mockOpeningBalances } from "../data/mockGoldLedger";

/** Mock signed-in user — matches the sidebar profile. */
export const CURRENT_USER = "Admin User";

interface State {
  rates: GoldRates | null;
  entries: GoldEntry[];
  melts: MeltRecord[];
  openings: Partial<Record<GoldType, OpeningBalance>>;
  deleted: DeletedEntry[];
  undoneMelts: UndoneMelt[];
}

type Action =
  | { type: "setRates"; rates: GoldRates }
  | { type: "addEntry"; entry: GoldEntry }
  | { type: "updateEntry"; entry: GoldEntry }
  | { type: "deleteEntry"; id: string; reason: string; note: string }
  | { type: "restoreEntry"; deletedId: string }
  | { type: "undoDelete"; entryId: string }
  | { type: "setOpening"; opening: OpeningBalance }
  | { type: "addMelt"; melt: MeltRecord }
  | { type: "undoMelt"; id: string; reason: string; note: string }
  | { type: "restoreMelt"; undoneId: string }
  | { type: "redoMelt"; meltId: string }
  | { type: "reset" };

/* ── saved in this browser so test entries survive a refresh (frontend-only prototype) ── */
const STORAGE_KEY = "portal.gold.v2"; // v2: gross weight + touch tests in the sample data

function sampleState(): State {
  return {
    rates: mockGoldRates,
    entries: mockGoldEntries,
    melts: mockMelts,
    openings: mockOpeningBalances,
    deleted: [],
    undoneMelts: [],
  };
}

function loadState(): State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return sampleState();
    const saved = JSON.parse(raw) as Partial<State> & { version?: number };
    if (saved.version !== 1 || !Array.isArray(saved.entries)) return sampleState();
    return { ...sampleState(), ...saved } as State;
  } catch {
    return sampleState();
  }
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "setRates":
      return { ...state, rates: action.rates };
    case "addEntry":
      return { ...state, entries: [...state.entries, action.entry] };
    case "updateEntry":
      return { ...state, entries: state.entries.map((e) => (e.id === action.entry.id ? action.entry : e)) };
    case "deleteEntry": {
      const entry = state.entries.find((e) => e.id === action.id);
      if (!entry) return state;
      const log: DeletedEntry = {
        id: crypto.randomUUID(), entry, deletedAt: new Date().toISOString(),
        deletedBy: CURRENT_USER, reason: action.reason, note: action.note,
      };
      return { ...state, entries: state.entries.filter((e) => e.id !== action.id), deleted: [log, ...state.deleted] };
    }
    case "restoreEntry": {
      const log = state.deleted.find((d) => d.id === action.deletedId);
      if (!log) return state;
      return { ...state, entries: [...state.entries, log.entry], deleted: state.deleted.filter((d) => d.id !== action.deletedId) };
    }
    case "undoDelete": {
      const log = state.deleted.find((d) => d.entry.id === action.entryId);
      return log ? reducer(state, { type: "restoreEntry", deletedId: log.id }) : state;
    }
    case "setOpening":
      return { ...state, openings: { ...state.openings, [action.opening.goldType]: action.opening } };
    case "addMelt":
      return { ...state, melts: [...state.melts, action.melt] };
    case "undoMelt": {
      const melt = state.melts.find((m) => m.id === action.id);
      if (!melt) return state;
      const log: UndoneMelt = {
        id: crypto.randomUUID(), melt, undoneAt: new Date().toISOString(),
        undoneBy: CURRENT_USER, reason: action.reason, note: action.note,
      };
      return { ...state, melts: state.melts.filter((m) => m.id !== action.id), undoneMelts: [log, ...state.undoneMelts] };
    }
    case "restoreMelt": {
      const log = state.undoneMelts.find((u) => u.id === action.undoneId);
      if (!log) return state;
      return { ...state, melts: [...state.melts, log.melt], undoneMelts: state.undoneMelts.filter((u) => u.id !== action.undoneId) };
    }
    case "redoMelt": {
      const log = state.undoneMelts.find((u) => u.melt.id === action.meltId);
      return log ? reducer(state, { type: "restoreMelt", undoneId: log.id }) : state;
    }
    case "reset":
      return sampleState();
  }
}

function useGoldState() {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, version: 1 })); } catch { /* storage full / blocked */ }
  }, [state]);

  const derived = useMemo(() => {
    const movements = buildMovements(state.entries, state.melts);
    const stock = Object.fromEntries(
      GOLD_TYPES.map((t) => [t, currentStock(t, movements, state.openings[t])]),
    ) as Record<GoldType, StockSummary>;
    const lots = buildLots(state.entries, state.melts, state.openings["Old Gold"]);
    return {
      movements,
      stock,
      lots,
      nextLotNo: nextLotNo(state.entries),
      balances: runningBalances(movements, state.openings),
      daily: dailyBalances(movements, state.openings),
      ratesAreToday: state.rates?.date === todayISO(),
    };
  }, [state]);

  const actions = useMemo(() => {
    const lotIndex = new Map(derived.lots.map((l) => [l.id, l]));
    return {
      setRates: (rates: GoldRates) => dispatch({ type: "setRates", rates }),
      /** Throws away saved changes and reloads the sample data. */
      resetDemo: () => dispatch({ type: "reset" }),
      addEntry: (entry: GoldEntry) => dispatch({ type: "addEntry", entry }),
      updateEntry: (entry: GoldEntry) => dispatch({ type: "updateEntry", entry }),
      deleteEntry: (id: string, reason: string, note: string) => dispatch({ type: "deleteEntry", id, reason, note }),
      restoreEntry: (deletedId: string) => dispatch({ type: "restoreEntry", deletedId }),
      /** Restores the most recent deletion of an entry (toast "Undo"). */
      undoDelete: (entryId: string) => dispatch({ type: "undoDelete", entryId }),
      setOpening: (opening: OpeningBalance) => dispatch({ type: "setOpening", opening }),
      addMelt: (melt: MeltRecord) => dispatch({ type: "addMelt", melt }),
      undoMelt: (id: string, reason: string, note: string) => dispatch({ type: "undoMelt", id, reason, note }),
      restoreMelt: (undoneId: string) => dispatch({ type: "restoreMelt", undoneId }),
      /** Puts back a melt just undone (toast "Undo"). */
      redoMelt: (meltId: string) => dispatch({ type: "redoMelt", meltId }),
      /** Stock for a type, optionally ignoring one movement (used while editing it). */
      stockExcluding: (type: GoldType, excludeId?: string) =>
        currentStock(type, derived.movements, state.openings[type], excludeId),
      /**
       * Lot numbers that can't go out again: gone from the box (melted / sold / issued)
       * or no longer existing. `ownerId` = the entry or melt that may already hold them.
       */
      unavailableLots: (lotIds: string[], ownerId?: string) =>
        lotIds.flatMap((id) => {
          const lot = lotIndex.get(id);
          if (!lot) return [id === "opening:Old Gold" ? "OPENING" : "a deleted lot"];
          if (lot.status === "In Box") return [];
          const owner = lot.usedBy?.kind === "melt" ? lot.usedBy.melt.id : lot.usedBy?.entry.id;
          return owner === ownerId ? [] : [lot.lotNo];
        }),
    };
  }, [derived, state.openings]);

  return { ...state, ...derived, ...actions };
}

type GoldStore = ReturnType<typeof useGoldState>;
const Ctx = createContext<GoldStore | null>(null);

export function GoldStoreProvider({ children }: { children: ReactNode }) {
  const store = useGoldState();
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useGoldStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useGoldStore must be used inside <GoldStoreProvider>");
  return s;
}
