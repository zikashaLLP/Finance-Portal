import { useState } from "react";
import { Link } from "wouter";
import { cn, formatDate } from "@/lib/utils";
import { qualitiesOf, stockOf, useDiamondState, type QualityRow } from "../data/diamondBook";

/* Read-only: stock per quality is worked out from Diamond Management → Purchase, issues to karigars,
   and delivered sales in Diamond Management → Sell. Nothing is edited here. */

const inr = (n: number) => "₹" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n);
type Sub = "purchases" | "issues" | "sales";
const SUBS: { key: Sub; label: string; who: string; note: string; empty: string; link?: [string, string] }[] = [
  { key: "purchases", label: "Purchase History", who: "Vendor", note: "Lot / bill", empty: "No purchases of this quality.", link: ["/diamond/purchase", "Add or change purchases in Diamond Management → Purchase"] },
  { key: "issues", label: "Issue History", who: "Issued to", note: "Comment", empty: "Nothing issued to karigars." },
  { key: "sales", label: "Sale History", who: "Client", note: "Order", empty: "No delivered sales of this quality.", link: ["/diamond/sell", "Sales count once delivered in Diamond Management → Sell"] },
];

function History({ rows, sub }: { rows: QualityRow[]; sub: (typeof SUBS)[number] }) {
  const list = [...rows].sort((a, b) => b.date.localeCompare(a.date));
  const total = rows.reduce((t, r) => t + r.weight, 0);
  const money = sub.key !== "issues";
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-border bg-muted/30">
          {["Date", "Weight (ct)", ...(money ? ["Rate (₹/ct)", "Amount"] : []), sub.who, sub.note].map((h) => (
            <th key={h} className="text-left px-5 py-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">{h}</th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {list.map((r) => (
          <tr key={r.id} className="hover:bg-muted/20">
            <td className="px-5 py-3.5 text-xs text-muted-foreground whitespace-nowrap">{formatDate(r.date)}</td>
            <td className="px-5 py-3.5 text-xs font-semibold tabular-nums">{r.weight.toFixed(3)}</td>
            {money && <td className="px-5 py-3.5 text-xs tabular-nums">{r.amount && r.weight ? inr(r.amount / r.weight) : "—"}</td>}
            {money && <td className="px-5 py-3.5 text-xs tabular-nums">{r.amount ? inr(r.amount) : "—"}</td>}
            <td className="px-5 py-3.5 text-xs">{r.who || "—"}</td>
            <td className="px-5 py-3.5 text-xs text-muted-foreground">{r.note || "—"}</td>
          </tr>
        ))}
        {!list.length && <tr><td colSpan={money ? 6 : 4} className="px-5 py-8 text-center text-xs text-muted-foreground">{sub.empty}</td></tr>}
      </tbody>
      <tfoot><tr className="border-t border-border"><td colSpan={money ? 6 : 4} className="px-5 py-3 text-xs font-semibold">
        Total: {total.toFixed(3)} ct <span className="float-right font-normal text-muted-foreground">{rows.length} records</span>
      </td></tr></tfoot>
    </table>
  );
}

export default function DiamondQualityTracking() {
  const qualities = qualitiesOf(useDiamondState());
  const [activeId, setActiveId] = useState(qualities[0]?.id ?? "");
  const [sub, setSub] = useState<Sub>("purchases");
  const active = qualities.find((q) => q.id === activeId) ?? qualities[0];
  const totalStock = qualities.reduce((s, q) => s + stockOf(q), 0);
  const meta = SUBS.find((s) => s.key === sub)!;

  return (
    <div className="w-full flex flex-col h-full">
      <div className="px-8 py-3 border-b border-border shrink-0 flex items-center gap-3">
        <p className="text-xs text-muted-foreground">Worked out from Purchase, karigar issues and delivered sales. Read only.</p>
        <div className="ml-auto px-4 py-1.5 rounded-lg border border-border bg-card text-xs font-semibold text-muted-foreground">
          Total Stock: <span className="text-foreground tabular-nums">{totalStock.toFixed(3)} ct</span>
        </div>
      </div>

      <div className="border-b border-border bg-muted/20 px-4 shrink-0 overflow-x-auto no-scrollbar flex items-center gap-1">
        {qualities.map((q) => (
          <button key={q.id} onClick={() => setActiveId(q.id)}
            className={cn("flex items-center gap-2 shrink-0 px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap border-b-2 -mb-px",
              active?.id === q.id ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
            {q.name}
            <span className={cn("text-[11px] tabular-nums px-1.5 py-0.5 rounded-full font-semibold", active?.id === q.id ? "bg-emerald-100 text-emerald-700" : "bg-muted text-muted-foreground")}>
              {stockOf(q).toFixed(2)}ct
            </span>
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar p-8">
        {active ? (
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-border gap-3 flex-wrap">
              <div className="flex items-center gap-1 bg-muted/40 rounded-lg p-1">
                {SUBS.map((s) => (
                  <button key={s.key} onClick={() => setSub(s.key)}
                    className={cn("px-4 py-1.5 rounded-md text-xs font-semibold transition-colors", sub === s.key ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}>
                    {s.label} <span className="ml-1 tabular-nums">({active[s.key].length})</span>
                  </button>
                ))}
              </div>
              <div className="text-sm font-semibold">Stock: <span className="text-emerald-600 tabular-nums">{stockOf(active).toFixed(3)} ct</span></div>
            </div>
            <History rows={active[sub]} sub={meta} />
            {meta.link && <p className="px-5 py-2.5 border-t border-border text-[11px] text-muted-foreground"><Link href={meta.link[0]} className="underline underline-offset-2 hover:text-foreground">{meta.link[1]}</Link></p>}
          </div>
        ) : <p className="text-sm text-muted-foreground">No diamonds yet. Add a purchase in Diamond Management → Purchase.</p>}
      </div>
    </div>
  );
}
