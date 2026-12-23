import { useMemo } from "react";
import { formatDate } from "@/lib/utils";
import { useSilverBook } from "@/modules/silver/book/SilverBook";
import { calcStocks, fine, lotName, type BookEntry, type BookState } from "@/modules/silver/book/model";
import ReportShell, { dayBefore, g3, inRange, rupees, useRange } from "../components/ReportShell";

const STOCK_NAME = { pure: "Pure silver", old: "Old silver", coins: "Silver coins" } as const;
const KIND_NAME = { purchase: "Purchase", sell: "Sale", issue: "Issue to karigar", return: "Return from karigar" } as const;

/** Silver held at the end of `date`: the same calculation as the stock cards, using only what happened by then. */
function balanceAt(s: BookState, date: string) {
  const melts = s.melts.filter((m) => m.date <= date).map((m) => (m.received && m.received.date > date ? { ...m, received: undefined } : m));
  const st = calcStocks({ ...s, entries: s.entries.filter((e) => e.date <= date), melts });
  const out = melts.filter((m) => !m.received);
  return { ...st, melting: { weight: out.reduce((t, m) => t + m.inWeight, 0), fine: out.reduce((t, m) => t + m.inFine, 0) } };
}

const weightOf = (e: BookEntry) => (e.section === "coins" ? (e.coins ?? []).reduce((t, c) => t + c.unit * c.pieces, 0) : e.weight);
const fineOf = (e: BookEntry) => (e.section === "coins" ? (e.coins ?? []).reduce((t, c) => t + fine(c.unit * c.pieces, c.purity), 0) : fine(e.weight, e.purity));

export default function SilverStockReport() {
  const book = useSilverBook();
  const [range, setRange] = useRange("year");
  const { open, close, list } = useMemo(() => ({
    open: balanceAt(book, dayBefore(range.from)),
    close: balanceAt(book, range.to),
    list: book.entries.filter((e) => inRange(e.date, range)).sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt)),
  }), [book, range]);

  const lines: [string, { weight: number; fine: number }, { weight: number; fine: number }, string?][] = [
    ["Pure silver", open.pure, close.pure],
    ["Old silver (not melted)", open.mixed, close.mixed],
    ["In melting (with karigars)", open.melting, close.melting],
    ["Available silver (after melting)", open.melted, close.melted],
    ["Silver coins", open.coins, close.coins, `${open.coins.pieces} → ${close.coins.pieces} pcs`],
  ];
  const tot = (b: typeof open) => ({ weight: b.pure.weight + b.mixed.weight + b.melting.weight + b.melted.weight + b.coins.weight, fine: b.pure.fine + b.mixed.fine + b.melting.fine + b.melted.fine + b.coins.fine });
  const T0 = tot(open), T1 = tot(close);
  const sign = (n: number) => (Math.abs(n) < 0.0005 ? "—" : `${n > 0 ? "+" : "−"}${g3(Math.abs(n))}`);
  const isIn = (e: BookEntry) => e.kind === "purchase" || e.kind === "return";
  const bought = list.filter((e) => e.kind === "purchase").reduce((t, e) => t + e.amount, 0);
  const sold = list.filter((e) => e.kind === "sell").reduce((t, e) => t + e.amount, 0);

  return (
    <ReportShell title="Silver Stock" description="Opening and closing silver, and every silver entry" range={range} onRange={setRange}
      tiles={[
        { label: "Opening fine silver", value: g3(T0.fine), sub: `on ${formatDate(dayBefore(range.from))}` },
        { label: "Closing fine silver", value: g3(T1.fine), sub: `on ${formatDate(range.to)}` },
        { label: "Change", value: sign(T1.fine - T0.fine), sub: "fine silver" },
        { label: "Entries", value: String(list.length), sub: `bought ${rupees(bought)} · sold ${rupees(sold)}` },
      ]}
      sections={[
        {
          title: "Balance by stock", right: [1, 2, 3, 4, 5],
          head: ["Stock", "Opening", "Change", "Closing", "Opening fine", "Closing fine"],
          rows: lines.map(([n, a, b, extra]) => [extra ? `${n} (${extra})` : n, g3(a.weight), sign(b.weight - a.weight), g3(b.weight), g3(a.fine), g3(b.fine)]),
          foot: ["Total", g3(T0.weight), sign(T1.weight - T0.weight), g3(T1.weight), g3(T0.fine), g3(T1.fine)],
        },
        {
          title: "Silver entries in this range", right: [5, 6, 7],
          head: ["Date", "Stock", "Type", "Party", "Item / lot", "Weight", "Fine", "Amount"],
          rows: list.map((e) => [formatDate(e.date), STOCK_NAME[e.section], KIND_NAME[e.kind], e.party || "—", [e.item, lotName(e.lot)].filter(Boolean).join(" · ") || "—",
            `${isIn(e) ? "+" : "−"}${g3(weightOf(e))}`, g3(fineOf(e)), e.amount ? rupees(e.amount) : "—"]),
          foot: [`${list.length} entr${list.length === 1 ? "y" : "ies"}`, "", "", "", "", "", "", rupees(list.reduce((t, e) => t + e.amount, 0))],
        },
      ]}
      note="Worked out the same way as the Silver Management cards, using only entries and melts dated up to each day. + adds to stock, − takes from it." />
  );
}
