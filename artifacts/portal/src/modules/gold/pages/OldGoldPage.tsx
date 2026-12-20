import { useState } from "react";
import { Flame, Package, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { inRange } from "../book/DateFilter";
import { cn, formatDate } from "@/lib/utils";
import { fmtINR, fmtW, purityLabel } from "../lib/goldCalc";
import { useGoldBook } from "../book/GoldBook";
import { OldIssueForm, OldPurchaseForm, OldSellForm, ReceiveMeltForm, STOCK_NAME, SendMeltForm, itemLabels, meltItems } from "../book/forms/OldGoldForms";
import { FormModal } from "../book/forms/parts";
import { SectionPage, StockCard, amountCol, dateCol, noteCol, partyCol, purityCol, typeCol, weightCol, type Column, type ExtraTab, type TabDef } from "../book/SectionPage";
import { avgPurity, fine, lotName, r3, type BookEntry, type Melt, type OldItem, type Tab } from "../book/model";

const STATUS: Record<OldItem["status"], string> = {
  "In stock": "bg-amber-50 text-amber-800", "With karigar": "bg-sky-50 text-sky-700", Melted: "bg-violet-50 text-violet-700", Sold: "bg-rose-50 text-rose-700", Issued: "bg-orange-50 text-orange-700",
};

export default function OldGoldPage() {
  const { entries, stocks, items, melts, cancelMelt, receiveMelt } = useGoldBook();
  const [melt, setMelt] = useState<{ open: boolean; preset: string[]; n: number }>({ open: false, preset: [], n: 0 });
  const [receive, setReceive] = useState<{ open: boolean; melt: Melt | null; n: number }>({ open: false, melt: null, n: 0 });
  const byDate = [...melts].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const out = byDate.filter((m) => !m.received);
  const done = byDate.filter((m) => m.received);
  const outWeight = out.reduce((t, m) => t + m.inWeight, 0);
  const outFine = out.reduce((t, m) => t + m.inFine, 0);
  const openReceive = (m: Melt) => setReceive((r) => ({ open: true, melt: m, n: r.n + 1 }));
  const closeReceive = () => setReceive((r) => ({ ...r, open: false }));
  const item = (e: BookEntry) => items.find((i) => i.id === e.id);
  const inStock = items.filter((i) => i.status === "In stock").length;
  const openMelt = (preset: string[]) => setMelt((m) => ({ open: true, preset, n: m.n + 1 }));
  const closeMelt = () => setMelt((m) => ({ ...m, open: false }));

  /* a lot is one row; its items are listed line by line, with a total when there is more than one */
  const lotOf = (e: BookEntry) => (e.lot ? entries.filter((x) => x.lot === e.lot) : [e]);
  const lines = (e: BookEntry, line: (x: BookEntry) => React.ReactNode, total?: (all: BookEntry[]) => React.ReactNode) => {
    const all = lotOf(e);
    return (
      <div className="whitespace-nowrap">
        {all.map((x) => <div key={x.id} className="h-6 flex items-center [td.text-right_&]:justify-end">{line(x)}</div>)}
        {all.length > 1 && <div className="h-6 mt-1 pt-1 border-t border-border flex items-center font-semibold [td.text-right_&]:justify-end">{total?.(all)}</div>}
      </div>
    );
  };
  const add = (all: BookEntry[], of: (x: BookEntry) => number) => all.reduce((t, x) => t + of(x), 0);
  const lotCol: Column = { head: "Lot", text: (e) => `${lotName(e.lot)} ${formatDate(e.date)}`, cell: (e) => <><p className="font-semibold leading-6 whitespace-nowrap">{lotName(e.lot)}</p><p className="text-[11px] text-muted-foreground whitespace-nowrap">{formatDate(e.date)}</p></> };
  const itemCol: Column = { head: "Items", text: (e) => lotOf(e).map((x) => x.item).join(" "), cell: (e) => lines(e, (x) => x.item, (all) => `${all.length} items`) };
  const grossCol: Column = { head: "Gross", right: true, cell: (e) => lines(e, (x) => fmtW(x.gross ?? x.weight), (all) => fmtW(add(all, (x) => x.gross ?? x.weight))) };
  const netCol: Column = { head: "Net", right: true, text: (e) => lotOf(e).map((x) => fmtW(x.weight)).join(" "), cell: (e) => lines(e, (x) => <span className="font-semibold">{fmtW(x.weight)}</span>, (all) => fmtW(add(all, (x) => x.weight))) };
  const lotPurityCol: Column = { head: "Purity", text: (e) => lotOf(e).map((x) => purityLabel(x.purity)).join(" "), cell: (e) => lines(e, (x) => purityLabel(x.purity)) };
  const fineCol: Column = { head: "Fine gold", right: true, cell: (e) => lines(e, (x) => fmtW(r3(fine(x.weight, x.purity))), (all) => fmtW(r3(add(all, (x) => fine(x.weight, x.purity))))) };
  const lotAmountCol: Column = {
    head: "Amount", right: true, text: (e) => String(add(lotOf(e), (x) => x.amount + x.gst)),
    cell: (e) => <>{lines(e, (x) => <span className={lotOf(e).length > 1 ? "" : "font-semibold"}>{fmtINR(x.amount + x.gst)}</span>, (all) => fmtINR(add(all, (x) => x.amount + x.gst)))}<p className="text-[11px] text-muted-foreground whitespace-nowrap">{e.payment}{e.gst ? " · with GST" : ""}</p></>,
  };
  const statusCol: Column = {
    head: "Status", text: (e) => lotOf(e).map((x) => item(x)?.status ?? "").join(" "),
    cell: (e) => lines(e, (x) => { const st = item(x)?.status; return st ? <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full", STATUS[st])}>{st}</span> : null; }),
  };
  const names = (e: BookEntry) => e.item ?? itemLabels(e.itemIds ?? [], items);
  const fromCol: Column = {
    head: "Stock", text: (e) => `${STOCK_NAME[e.stock ?? "mixed"]} ${names(e)}`,
    cell: (e) => <><p className="whitespace-nowrap">{STOCK_NAME[e.stock ?? "mixed"]}</p>{names(e) && <p className="text-[11px] text-muted-foreground">{names(e)}</p>}</>,
  };

  const tabs: Record<Tab, TabDef> = {
    purchase: {
      columns: [lotCol, partyCol("Bought from"), itemCol, grossCol, netCol, lotPurityCol, fineCol, lotAmountCol, statusCol],
      Form: OldPurchaseForm, addLabel: "Add purchase", addTitle: "Purchase old gold", editTitle: (e) => `Edit lot ${lotName(e.lot)}`, subtitle: "One lot for the customer, with one or more items",
    },
    sell: {
      columns: [dateCol, partyCol("Sold to"), fromCol, weightCol(), purityCol, amountCol, noteCol],
      Form: OldSellForm, addLabel: "Add sale", addTitle: "Sell old gold", editTitle: "Edit old gold sale", subtitle: "From old gold or available gold",
    },
    issue: {
      columns: [dateCol, typeCol, partyCol("Karigar"), fromCol, weightCol("Weight", true), purityCol, noteCol],
      Form: OldIssueForm, addLabel: "Add issue", addTitle: "Issue melted gold", editTitle: "Edit melted gold issue", subtitle: "Given to a karigar, or returned by one",
    },
  };

  const meltText = (m: Melt) => [m.karigar, meltItems(m, items), m.note, m.received?.note ?? ""].join(" ").toLowerCase();
  const cancel = (m: Melt) => {
    const err = cancelMelt(m.id);
    if (err) toast.error(err); else toast.success("Melting cancelled", { description: "The items are back in old gold stock." });
  };
  const undo = (m: Melt) => {
    const err = receiveMelt(m.id, null);
    if (err) toast.error("Can't undo this melt", { description: `${err} Some of it has already been sold or issued.` });
    else toast.success("Receipt undone", { description: "The gold is back with the karigar." });
  };
  const sendBtn = (
    <button onClick={() => openMelt([])} disabled={!inStock} className="flex items-center gap-1.5 h-9 px-4 rounded-lg bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 disabled:opacity-40 whitespace-nowrap">
      <Flame className="h-4 w-4" /> Send for melting
    </button>
  );

  const extraTabs: ExtraTab[] = [
    {
      id: "melting", label: "Melting", count: out.length, action: sendBtn,
      render: ({ q, range }) => {
        const list = out.filter((m) => inRange(m.date, range) && (!q || meltText(m).includes(q)));
        return (
          <MeltTable heads={["Sent on", "Karigar", "Items", "Weight", "Purity", "Fine gold", "Note"]} right={[3, 5]}
            empty={q ? "Nothing matches your search." : range.from || range.to ? "Nothing sent on these dates." : "No gold is with a karigar right now. Use “Send for melting” to give some."}
            rows={list.map((m) => ({
              id: m.id,
              cells: [
                <span className="text-muted-foreground whitespace-nowrap">{formatDate(m.date)}</span>,
                <span className="font-medium">{m.karigar || "—"}</span>,
                <ItemList m={m} />,
                <span className="font-semibold whitespace-nowrap">{fmtW(m.inWeight)}</span>,
                <span className="whitespace-nowrap">{purityLabel(avgPurity(m.inWeight, m.inFine))}</span>,
                <span className="whitespace-nowrap">{fmtW(r3(m.inFine))}</span>,
                <span className="text-muted-foreground">{m.note || "—"}</span>,
              ],
              actions: <>
                <button onClick={() => cancel(m)} className={SMALL}>Cancel</button>
                <button onClick={() => openReceive(m)} className="h-8 px-3 rounded-lg bg-foreground text-background text-xs font-semibold whitespace-nowrap hover:bg-foreground/90">Receive</button>
              </>,
            }))} />
        );
      },
    },
    {
      id: "melted", label: "Melted", action: sendBtn,
      render: ({ q, range }) => {
        const list = done.filter((m) => inRange(m.received!.date, range) && (!q || meltText(m).includes(q)))
          .sort((a, b) => b.received!.date.localeCompare(a.received!.date));
        return (
          <MeltTable heads={["Received on", "Karigar", "Items", "Given", "Received", "Loss / extra", "Note"]} right={[3, 4, 5]}
            empty={q ? "Nothing matches your search." : range.from || range.to ? "Nothing received on these dates." : "Nothing melted yet."}
            rows={list.map((m) => {
              const r = m.received!;
              const loss = r3(m.inFine - fine(r.weight, r.purity));
              return {
                id: m.id,
                cells: [
                  <><p className="whitespace-nowrap leading-6">{formatDate(r.date)}</p><p className="text-[11px] text-muted-foreground whitespace-nowrap">sent {formatDate(m.date)}</p></>,
                  <span className="font-medium">{m.karigar || "Not recorded"}</span>,
                  <ItemList m={m} />,
                  <><p className="whitespace-nowrap leading-6">{fmtW(m.inWeight)}</p><p className="text-[11px] text-muted-foreground whitespace-nowrap">{purityLabel(avgPurity(m.inWeight, m.inFine))} · fine {fmtW(r3(m.inFine))}</p></>,
                  <><p className="font-semibold whitespace-nowrap leading-6">{fmtW(r.weight)}</p><p className="text-[11px] text-muted-foreground whitespace-nowrap">{purityLabel(r.purity)} · fine {fmtW(r3(fine(r.weight, r.purity)))}</p></>,
                  <span className={cn("font-semibold whitespace-nowrap", loss > 0 ? "text-red-600" : loss < 0 ? "text-emerald-700" : "text-muted-foreground")}>{loss > 0 ? "−" : loss < 0 ? "+" : ""}{fmtW(Math.abs(loss))}</span>,
                  <span className="text-muted-foreground">{[m.note, r.note].filter(Boolean).join(" · ") || "—"}</span>,
                ],
                actions: <button onClick={() => undo(m)} className={SMALL}><Undo2 className="h-3.5 w-3.5" /> Undo</button>,
              };
            })} />
        );
      },
    },
  ];

  return (
    <>
      <SectionPage section="old" icon={<Package className="h-5 w-5" />} tabs={tabs} extraTabs={extraTabs}
        cards={(openForm, show) => <>
          <StockCard title="Old gold stock" weight={stocks.mixed.weight} sub={`${inStock} item${inStock === 1 ? "" : "s"}, as bought · fine gold ${fmtW(stocks.mixed.fine)}`} icon={Package} tint="bg-amber-100 text-amber-700" />
          <StockCard title="In melting" weight={r3(outWeight)} sub={`${out.length} lot${out.length === 1 ? "" : "s"} with karigar · fine gold ${fmtW(r3(outFine))}`} icon={Flame} tint="bg-sky-100 text-sky-700"
            actions={<button onClick={() => openMelt([])} disabled={!inStock} className={CARD_BTN}>Send for melting</button>}>
            <button onClick={() => show("melting")} className="text-xs font-semibold underline underline-offset-2 hover:text-muted-foreground whitespace-nowrap">View</button>
          </StockCard>
          <StockCard title="Available gold" weight={stocks.melted.weight} sub={`After melting · fine gold ${fmtW(stocks.melted.fine)}`} icon={Flame} tint="bg-violet-100 text-violet-700"
            actions={<>
              <button onClick={() => openForm("sell", "melted")} disabled={stocks.melted.weight <= 0} className={CARD_BTN}>Sell</button>
              <button onClick={() => openForm("issue")} disabled={stocks.melted.weight <= 0} className={CARD_BTN}>Issue</button>
            </>} />
        </>}
        groupOf={lotOf}
        rowAction={(e) => {
          if (e.kind !== "purchase") return null;
          const lot = lotOf(e).map(item);
          const ready = lot.filter((i) => i?.status === "In stock").map((i) => i!.id);
          const sent = out.filter((m) => lot.some((i) => i?.usedBy === m.id));
          return (
            <>
              {sent.map((m) => <button key={m.id} aria-label={`Receive ${lotName(e.lot)}`} onClick={() => openReceive(m)} className="h-8 px-2.5 rounded-md border border-sky-200 text-sky-700 text-xs font-semibold hover:bg-sky-50">Receive</button>)}
              {ready.length > 0 && <button aria-label={`Melt ${lotName(e.lot)}`} title="Send for melting" onClick={() => openMelt(ready)} className="h-8 w-8 flex items-center justify-center rounded-md border border-violet-200 text-violet-700 hover:bg-violet-50"><Flame className="h-3.5 w-3.5" /></button>}
            </>
          );
        }}
        lock={(e) => e.kind === "purchase" && lotOf(e).every((x) => item(x)?.status !== "In stock") ? "Nothing in this lot is in stock any more. Undo the melt or sale first to change it." : null}
      />

      <FormModal open={melt.open} onClose={closeMelt} icon={<Flame className="h-5 w-5" />} tone="bg-violet-50" title="Send old gold for melting" subtitle="Given to a karigar to melt" saveLabel="Send">
        <SendMeltForm key={melt.n} preset={melt.preset} onDone={closeMelt} />
      </FormModal>

      <FormModal open={receive.open} onClose={closeReceive} icon={<Flame className="h-5 w-5" />} tone="bg-violet-50" title="Receive melted gold" subtitle="Adds to available gold" saveLabel="Save">
        {receive.melt && <ReceiveMeltForm key={receive.n} melt={receive.melt} onDone={closeReceive} />}
      </FormModal>
    </>
  );

  function ItemList({ m }: { m: Melt }) {
    const list = m.itemIds.map((id) => items.find((i) => i.id === id)).filter((i) => !!i);
    return (
      <div className="min-w-[160px]">
        {list.map((i) => <p key={i.id} className="leading-6 whitespace-nowrap">{itemLabels([i.id], items)}</p>)}
        {list.length > 1 && <p className="text-[11px] text-muted-foreground">{list.length} items</p>}
      </div>
    );
  }
}

const CARD_BTN = "h-7 px-3 rounded-lg border border-border text-xs font-semibold hover:bg-muted disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap";
const SMALL = "flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border text-xs font-medium hover:bg-muted whitespace-nowrap";

function MeltTable({ heads, right, rows, empty }: { heads: string[]; right: number[]; empty: string; rows: { id: string; cells: React.ReactNode[]; actions: React.ReactNode }[] }) {
  return (
    <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm tabular-nums">
          <thead>
            <tr className="border-b border-border bg-zinc-50">
              {heads.map((h, i) => <th key={h} className={cn("px-3 first:pl-4 py-3 text-xs font-semibold text-muted-foreground whitespace-nowrap", right.includes(i) ? "text-right" : "text-left")}>{h}</th>)}
              <th className="px-3 py-3 sticky right-0 bg-zinc-50"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-border last:border-0 group hover:bg-zinc-50">
                {r.cells.map((c, i) => <td key={heads[i]} className={cn("px-3 first:pl-4 py-3 align-top", right.includes(i) && "text-right")}>{c}</td>)}
                <td className="px-3 py-3 sticky right-0 bg-card group-hover:bg-zinc-50 align-top"><div className="flex items-center justify-end gap-1.5">{r.actions}</div></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={heads.length + 1} className="px-4 py-14 text-center text-sm text-muted-foreground">{empty}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
