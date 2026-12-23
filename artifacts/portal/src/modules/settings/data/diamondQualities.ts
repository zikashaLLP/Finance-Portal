import { useSyncExternalStore } from "react";
import { mockDiamondQualities, type DiamondQualityItem, type DiamondQualityType } from "./mockGeneralMasters";

/* One shared list of diamond qualities: Settings edits it, stock forms read it.
   Saved in this browser for now; later this is the one place that loads from the API. */
const KEY = "portal.diamondQualities.v1";
let list: DiamondQualityItem[] = load();
const listeners = new Set<() => void>();

function load(): DiamondQualityItem[] {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (Array.isArray(saved)) return saved;
  } catch { /* unreadable */ }
  return mockDiamondQualities;
}

export function setDiamondQualities(next: DiamondQualityItem[] | ((prev: DiamondQualityItem[]) => DiamondQualityItem[])) {
  list = typeof next === "function" ? next(list) : next;
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* storage blocked */ }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export function useDiamondQualities() {
  return useSyncExternalStore(subscribe, () => list);
}

/** Active qualities of one type, for a picker. */
export const activeQualities = (all: DiamondQualityItem[], type: DiamondQualityType) =>
  all.filter((q) => q.type === type && q.status === "Active").map((q) => q.quality_name);
