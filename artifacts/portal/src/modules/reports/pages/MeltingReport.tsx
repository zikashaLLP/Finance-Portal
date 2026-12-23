import { useMemo, useState } from "react";
import { formatDate, todayISO } from "@/lib/utils";
import { useGoldBook } from "@/modules/gold/book/GoldBook";
import { fine } from "@/modules/gold/book/model";
import ReportShell, { FilterSelect, g3, inRange, useRange } from "../components/ReportShell";

const DAY = 86_400_000;
const days = (a: string, b: string) => Math.round((new Date(`${b}T12:00:00`).getTime() - new Date(`${a}T12:00:00`).getTime()) / DAY);

export default function MeltingReport() {
  const { melts } = useGoldBook();
  const [range, setRange] = useRange("year");
  const [status, setStatus] = useState<"all" | "out" | "back">("all");
  const rows = useMemo(() => melts
    .filter((m) => inRange(m.date, range) && (status === "all" || (status === "out" ? !m.received : !!m.received)))
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((m) => {
      const backFine = m.received ? fine(m.received.weight, m.received.purity) : 0;
      return { m, backFine, loss: m.received ? m.inFine - backFine : 0, days: days(m.date, m.received?.date ?? todayISO()) };
    }), [melts, range, status]);

  const back = rows.filter((r) => r.m.received);
  const sentFine = rows.reduce((t, r) => t + r.m.inFine, 0);
  const lossFine = back.reduce((t, r) => t + r.loss, 0);
  const backSentFine = back.reduce((t, r) => t + r.m.inFine, 0);
  const pct = (loss: number, of: number) => (of > 0 ? `${((loss / of) * 100).toFixed(2)}%` : "—");

  const byKarigar = [...new Set(rows.map((r) => r.m.karigar || "—"))].map((k) => {
    const mine = rows.filter((r) => (r.m.karigar || "—") === k);
    const done = mine.filter((r) => r.m.received);
    const l = done.reduce((t, r) => t + r.loss, 0), of = done.reduce((t, r) => t + r.m.inFine, 0);
    return [k, String(mine.length), String(mine.length - done.length), g3(mine.reduce((t, r) => t + r.m.inWeight, 0)), g3(done.reduce((t, r) => t + (r.m.received?.weight ?? 0), 0)), g3(l), pct(l, of)];
  });

  return (
    <ReportShell title="Melting" description="Old gold sent to karigars for melting and what came back" range={range} onRange={setRange}
      filters={<FilterSelect<"all" | "out" | "back"> label="Status" value={status} onChange={setStatus} options={[["all", "All"], ["out", "With karigar"], ["back", "Received"]]} />}
      tiles={[
        { label: "Lots sent", value: String(rows.length), sub: `${rows.length - back.length} still with karigars` },
        { label: "Fine gold sent", value: g3(sentFine), sub: g3(rows.reduce((t, r) => t + r.m.inWeight, 0)) + " weight" },
        { label: "Fine gold back", value: g3(back.reduce((t, r) => t + r.backFine, 0)), sub: `${back.length} lot${back.length === 1 ? "" : "s"} received` },
        { label: "Melting loss", value: g3(lossFine), sub: `${pct(lossFine, backSentFine)} of fine sent (received lots)` },
      ]}
      sections={[
        { title: "By karigar", right: [1, 2, 3, 4, 5, 6], head: ["Karigar", "Lots", "Still out", "Sent", "Back", "Loss (fine)", "Loss %"], rows: byKarigar },
        {
          title: "Every melting lot", right: [2, 3, 5, 6, 7, 8, 9],
          head: ["Sent on", "Karigar", "Items", "Sent", "Received on", "Back", "Sent fine", "Back fine", "Loss", "Days"],
          rows: rows.map((r) => [formatDate(r.m.date), r.m.karigar || "—", String(r.m.itemIds.length), g3(r.m.inWeight), r.m.received ? formatDate(r.m.received.date) : "With karigar",
            r.m.received ? g3(r.m.received.weight) : "—", g3(r.m.inFine), r.m.received ? g3(r.backFine) : "—", r.m.received ? `${g3(r.loss)} (${pct(r.loss, r.m.inFine)})` : "—", String(r.days)]),
          foot: [`${rows.length} lot${rows.length === 1 ? "" : "s"}`, "", String(rows.reduce((t, r) => t + r.m.itemIds.length, 0)), g3(rows.reduce((t, r) => t + r.m.inWeight, 0)), "", g3(back.reduce((t, r) => t + (r.m.received?.weight ?? 0), 0)), g3(sentFine), g3(back.reduce((t, r) => t + r.backFine, 0)), g3(lossFine), ""],
        },
      ]}
      note="Loss is the fine gold sent minus the fine gold received, for received lots. Days counts up to today for lots still with the karigar." />
  );
}
