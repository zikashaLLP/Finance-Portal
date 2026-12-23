import { useMemo, useState } from "react";
import { useStock } from "@/modules/stock/book/StockStore";
import { METAL, type Metal } from "@/modules/stock/book/model";
import ReportShell, { FilterSelect, ct3, g3, inRange, rupees, useRange } from "../components/ReportShell";

export default function JewelleryStockReport() {
  const { pieces } = useStock();
  const [range, setRange] = useRange("all");
  const [metal, setMetal] = useState<Metal | "all">("all");
  const list = useMemo(() => pieces.filter((p) => inRange(p.addedOn, range) && (metal === "all" || p.metal === metal)), [pieces, range, metal]);
  const avail = list.filter((p) => p.status === "available");

  const groups = [...new Set(list.map((p) => `${p.metal}|${p.category}`))].sort().map((k) => {
    const [m, c] = k.split("|") as [Metal, string];
    const mine = list.filter((p) => p.metal === m && p.category === c), a = mine.filter((p) => p.status === "available");
    const s = (f: (p: (typeof a)[number]) => number) => a.reduce((t, p) => t + f(p), 0);
    return { m, c, n: a.length, sold: mine.length - a.length, gold: s((p) => p.goldWeight), dia: s((p) => p.diamondWeight), silver: s((p) => p.silverWeight), value: s((p) => p.totalCost) };
  });
  const sum = (f: (g: (typeof groups)[number]) => number) => groups.reduce((t, g) => t + f(g), 0);
  const dash = (n: number, f: (n: number) => string) => (n ? f(n) : "—");

  return (
    <ReportShell title="Jewellery Stock" description="Stock pieces by metal and category (by date added)" range={range} onRange={setRange}
      filters={<FilterSelect<Metal | "all"> label="Metal" value={metal} onChange={setMetal} options={[["all", "All"], ["gold", "Gold"], ["diamond", "Diamond"], ["silver", "Silver"]]} />}
      tiles={[
        { label: "Available pieces", value: String(avail.length), sub: `${list.length - avail.length} sold` },
        { label: "Value (available)", value: rupees(sum((g) => g.value)), sub: `${avail.filter((p) => !p.totalCost).length} without value` },
        { label: "Gold weight", value: g3(sum((g) => g.gold)), sub: "gold and diamond pieces" },
        { label: "Diamonds / silver", value: ct3(sum((g) => g.dia)), sub: `${g3(sum((g) => g.silver))} silver` },
      ]}
      sections={[{
        title: "By metal and category", right: [2, 3, 4, 5, 6, 7],
        head: ["Metal", "Category", "Available", "Sold", "Gold", "Diamonds", "Silver", "Value"],
        rows: groups.map((g) => [METAL[g.m].name, g.c, String(g.n), String(g.sold), dash(g.gold, g3), dash(g.dia, ct3), dash(g.silver, g3), dash(g.value, rupees)]),
        foot: ["Total", "", String(sum((g) => g.n)), String(sum((g) => g.sold)), g3(sum((g) => g.gold)), ct3(sum((g) => g.dia)), g3(sum((g) => g.silver)), rupees(sum((g) => g.value))],
        empty: "No stock pieces added in this date range.",
      }]}
      note="Weights and value count available pieces only. Same data as Stock Management." />
  );
}
