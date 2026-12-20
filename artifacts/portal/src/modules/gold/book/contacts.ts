import { mockClients } from "@/modules/settings/data/mockClients";
import { mockVendors } from "@/modules/settings/data/mockVendors";
import type { BookEntry, PartyType } from "./model";

/** One name used for many different people, so a number is never carried over. */
const SHARED_NAME = "walk-in customer";

/** Number saved for this client or vendor in Settings. */
const settingsPhone = (name: string) => [...mockClients, ...mockVendors].find((c) => c.name === name)?.phone ?? "";

/** Number to fill in for a party: the latest one typed for them, else the one in Settings. */
export function knownPhone(name: string, entries: BookEntry[]): string {
  if (!name || name.toLowerCase() === SHARED_NAME) return "";
  const last = entries.filter((e) => e.party === name && e.phone).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  return last?.phone ?? settingsPhone(name);
}

/** Number to show on a purchase or sale. */
export const entryPhone = (e: BookEntry) => (e.kind === "purchase" || e.kind === "sell" ? e.phone ?? settingsPhone(e.party) : "");

/** Vendor or client for a purchase or sale. Entries saved before the choice existed are guessed from the name. */
export function partyTypeOf(e: BookEntry): PartyType | null {
  if (e.kind !== "purchase" && e.kind !== "sell") return null;
  return e.partyType ?? (mockVendors.some((v) => v.name === e.party) ? "vendor" : "client");
}
export const PARTY_TYPE_NAME: Record<PartyType, string> = { vendor: "Vendor", client: "Client" };

/** "+91 98123-45678" → "9812345678" */
export function cleanPhone(text: string): string {
  const d = text.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) return d.slice(2);
  return d.length === 11 && d.startsWith("0") ? d.slice(1) : d;
}
export const showPhone = (p: string) => (p.length === 10 ? `${p.slice(0, 5)} ${p.slice(5)}` : p);
