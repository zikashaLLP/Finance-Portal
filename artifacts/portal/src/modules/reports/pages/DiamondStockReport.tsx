import { useMemo } from "react";
import { formatDate } from "@/lib/utils";
import { qualitiesOf, useDiamondState, type QualityRow } from "@/modules/diamond/data/diamondBook";
import ReportShell, { ct3, inRange, rupees, useRange } from "../components/ReportShell";

export default function DiamondStockReport() {
  const qualities = qualitiesOf(useDiamondState());
  const [range, setRange] = useRange("year");
  const { rows, moves } = useMemo(() => {
    const w = (r: QualityRow[]) => r.reduce((t, x) => t + x.weight, 0);
    const before = (r: QualityRow[]) => r.filter((x) => x.date < range.from);
    const within = (r: QualityRow[]) => r.filter((x) => inRange(x.date, range));
    const rows = qualities.map((q) => {
      const opening = w(before(q.purchases)) - w(before(q.issues)) - w(before(q.sales));
      const bought = within(q.purchases), issued = within(q.issues), sold = within(q.sales);
      const b = w(bought), iss = w(issued), s = w(sold);
      return { name: q.name, opening, b, cost: bought.reduce((t, p) => t + p.amount, 0), iss, s, sales: sold.reduce((t, x) => t + x.amount, 0), closing: opening + b - iss - s };
    });
    const moves = qualities.flatMap((q) => [
      ...within(q.purchases).map((x) => ({ ...x, q: q.name, kind: "Purchase", sign: 1 })),
      ...within(q.issues).map((x) => ({ ...x, q: q.name, kind: "Issue to karigar", sign: -1 })),
      ...within(q.sales).map((x) => ({ ...x, q: q.name, kind: "Sale", sign: -1 })),
    ]).sort((a, b) => a.date.localeCompare(b.date));
    return { rows, moves };
  }, [qualities, range]);
  const sum = (f: (r: (typeof rows)[number]) => number) => rows.reduce((t, r) => t + f(r), 0);

  return (
    <ReportShell title="Diamond Stock" description="Loose diamonds per quality: opening, bought, issued, sold, closing" range={range} onRange={setRange}
      tiles={[
        { label: "Opening", value: ct3(sum((r) => r.opening)), sub: `${rows.length} qualities` },
        { label: "Bought", value: ct3(sum((r) => r.b)), sub: rupees(sum((r) => r.cost)) },
        { label: "Issued and sold", value: ct3(sum((r) => r.iss + r.s)), sub: `issued ${ct3(sum((r) => r.iss))} · sold ${ct3(sum((r) => r.s))}` },
        { label: "Closing", value: ct3(sum((r) => r.closing)), sub: `on ${formatDate(range.to)}` },
      ]}
      sections={[
        {
          title: "By quality", right: [1, 2, 3, 4, 5, 6, 7],
          head: ["Quality", "Opening", "Bought", "Cost", "Avg rate / ct", "Issued", "Sold", "Closing"],
          rows: rows.map((r) => [r.name, ct3(r.opening), ct3(r.b), r.cost ? rupees(r.cost) : "—", r.b ? rupees(r.cost / r.b) : "—", ct3(r.iss), ct3(r.s), ct3(r.closing)]),
          foot: ["Total", ct3(sum((r) => r.opening)), ct3(sum((r) => r.b)), rupees(sum((r) => r.cost)), "", ct3(sum((r) => r.iss)), ct3(sum((r) => r.s)), ct3(sum((r) => r.closing))],
        },
        {
          title: "Purchases, issues and sales in this range", right: [4, 5],
          head: ["Date", "Quality", "Type", "Vendor / karigar / client", "Weight", "Amount", "Note"],
          rows: moves.map((m) => [formatDate(m.date), m.q, m.kind, m.who || "—", `${m.sign > 0 ? "+" : "−"}${ct3(m.weight)}`, m.amount ? rupees(m.amount) : "—", m.note || "—"]),
        },
      ]}
      note="Same data as Diamond Management: Purchase adds, issues to karigars and delivered sales take out." />
  );
}
