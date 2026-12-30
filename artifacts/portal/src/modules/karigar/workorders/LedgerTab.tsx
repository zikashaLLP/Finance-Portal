import { useState } from "react";
import { cn, formatDate } from "@/lib/utils";
import { MATERIAL_UNIT, fineGold, useJewelleryState, type Material, type WorkOrder } from "@/modules/jewellery/data/jewelleryBook";
import { useDiamondState, type DiamondState } from "@/modules/diamond/data/diamondBook";

/* Karigar ledger, worked out from work orders. Units: gold in fine grams, diamonds in ct per quality, silver in grams.
   Issued adds to what the karigar holds; returned and "used in piece" (on receive) take it off. */

type Line = { date: string; wo: string; what: string; type: Material["type"]; inQty: number; outQty: number; note: string };
const qty = (m: Pick<Material, "type" | "weight" | "purity">) => (m.type === "gold" ? fineGold(m.weight, m.purity) : m.weight);
const key = (m: Pick<Material, "type" | "quality">) => (m.type === "diamond" ? `Diamond ${m.quality}` : m.type === "gold" ? "Gold (fine)" : "Silver");
const r3 = (n: number) => Math.round(n * 1000) / 1000;

function linesOf(wo: WorkOrder): Line[] {
  const out: Line[] = wo.materials.map((m) => ({ date: m.date, wo: wo.no, what: key(m), type: m.type, inQty: m.dir === "issue" ? qty(m) : 0, outQty: m.dir === "return" ? qty(m) : 0, note: m.dir === "issue" ? m.note || "Issued" : m.note === "leftover" ? "Leftover returned" : "Returned" }));
  if (wo.status === "received") {
    const bal = new Map<string, Line>();
    for (const l of out) {
      const b = bal.get(l.what) ?? { ...l, inQty: 0, outQty: 0 };
      b.inQty += l.inQty - l.outQty; bal.set(l.what, b);
    }
    for (const b of bal.values()) if (b.inQty > 0.0005) out.push({ date: wo.receivedOn ?? b.date, wo: wo.no, what: b.what, type: b.type, inQty: 0, outQty: b.inQty, note: "Used in piece" });
  }
  return out;
}

/** Diamonds issued outside work orders (Quality Tracking) and returned on Diamond Management → Reassortment. */
function diamondLines(ds: DiamondState, karigar: string): Line[] {
  return [
    ...ds.issues.filter((i) => i.issuedTo === karigar && i.weight > 0 && !i.id.startsWith("wo-")).map((i) => ({ date: i.date, wo: i.comment || "—", what: `Diamond ${i.quality}`, type: "diamond" as const, inQty: i.weight, outQty: 0, note: "Issued" })),
    ...ds.returns.filter((x) => x.karigar === karigar).map((x) => ({ date: x.date, wo: x.orderNo ? `Order ${x.orderNo}` : "—", what: `Diamond ${x.quality}`, type: "diamond" as const, inQty: 0, outQty: x.weight, note: "Returned (Reassortment)" })),
  ];
}

export default function LedgerTab() {
  const js = useJewelleryState();
  const ds = useDiamondState();
  const byKarigar = new Map<string, WorkOrder[]>();
  for (const w of js.workOrders) if (w.karigar) byKarigar.set(w.karigar, [...(byKarigar.get(w.karigar) ?? []), w]);
  for (const k of [...ds.issues.filter((i) => i.weight > 0 && !i.id.startsWith("wo-")).map((i) => i.issuedTo), ...ds.returns.map((x) => x.karigar)]) if (k && !byKarigar.has(k)) byKarigar.set(k, []);
  const names = [...byKarigar.keys()].sort();
  const [pick, setPick] = useState<string>("");
  const active = pick && byKarigar.has(pick) ? pick : names[0] ?? "";

  const summary = names.map((n) => {
    const lines = [...byKarigar.get(n)!.flatMap(linesOf), ...diamondLines(ds, n)];
    const bal = (t: Material["type"]) => r3(lines.filter((l) => l.type === t).reduce((s, l) => s + l.inQty - l.outQty, 0));
    const labour = byKarigar.get(n)!.filter((w) => w.status === "received").reduce((s, w) => s + w.labour, 0);
    const open = byKarigar.get(n)!.filter((w) => w.status === "assigned" || w.status === "in_progress").length;
    return { n, gold: bal("gold"), diamond: bal("diamond"), silver: bal("silver"), labour, open };
  });
  const lines = active ? [...byKarigar.get(active)!.flatMap(linesOf), ...diamondLines(ds, active)].sort((a, b) => a.date.localeCompare(b.date)) : [];
  let running = new Map<string, number>();

  return (
    <div className="space-y-5">
      <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
        <p className="px-5 py-3 border-b border-border text-sm font-semibold">Held by each karigar now <span className="font-normal text-xs text-muted-foreground">· gold in fine g, diamonds in ct, silver in g</span></p>
        <table className="w-full text-sm tabular-nums">
          <thead><tr className="bg-zinc-50 border-b border-border">
            {["Karigar", "Open work orders", "Gold (fine g)", "Diamonds (ct)", "Silver (g)", "Labour on received (₹)"].map((h) => <th key={h} className="px-4 first:pl-5 py-2.5 text-left text-xs font-semibold text-muted-foreground">{h}</th>)}
          </tr></thead>
          <tbody>
            {summary.map((s) => (
              <tr key={s.n} onClick={() => setPick(s.n)} className={cn("border-b border-border last:border-0 cursor-pointer hover:bg-zinc-50", active === s.n && "bg-sky-50/60")}>
                <td className="pl-5 px-4 py-2.5 font-semibold">{s.n}</td><td className="px-4 py-2.5">{s.open}</td>
                <td className="px-4 py-2.5">{s.gold.toFixed(3)}</td><td className="px-4 py-2.5">{s.diamond.toFixed(3)}</td><td className="px-4 py-2.5">{s.silver.toFixed(3)}</td>
                <td className="px-4 py-2.5">{s.labour ? `₹${s.labour.toLocaleString("en-IN")}` : "—"}</td>
              </tr>
            ))}
            {!summary.length && <tr><td colSpan={6} className="px-5 py-10 text-center text-muted-foreground">No karigar has a work order yet.</td></tr>}
          </tbody>
        </table>
      </div>

      {active && (
        <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
          <p className="px-5 py-3 border-b border-border text-sm font-semibold">Ledger · {active}</p>
          <table className="w-full text-sm tabular-nums">
            <thead><tr className="bg-zinc-50 border-b border-border">
              {["Date", "Work order", "Material", "In (issued)", "Out", "Balance", "Note"].map((h) => <th key={h} className="px-4 first:pl-5 py-2.5 text-left text-xs font-semibold text-muted-foreground">{h}</th>)}
            </tr></thead>
            <tbody>
              {lines.map((l, i) => {
                const raw = (running.get(l.what) ?? 0) + l.inQty - l.outQty; running = new Map(running).set(l.what, raw);
                const b = Math.abs(raw) < 0.0005 ? 0 : raw;
                const u = l.type === "gold" ? "g fine" : MATERIAL_UNIT[l.type];
                return (
                  <tr key={i} className="border-b border-border last:border-0">
                    <td className="pl-5 px-4 py-2.5 text-muted-foreground whitespace-nowrap">{formatDate(l.date)}</td><td className="px-4 py-2.5">{l.wo}</td><td className="px-4 py-2.5">{l.what}</td>
                    <td className="px-4 py-2.5 text-rose-600">{l.inQty ? `${l.inQty.toFixed(3)} ${u}` : ""}</td>
                    <td className="px-4 py-2.5 text-emerald-700">{l.outQty ? `${l.outQty.toFixed(3)} ${u}` : ""}</td>
                    <td className="px-4 py-2.5 font-semibold">{b.toFixed(3)} {u}</td><td className="px-4 py-2.5 text-muted-foreground">{l.note}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
