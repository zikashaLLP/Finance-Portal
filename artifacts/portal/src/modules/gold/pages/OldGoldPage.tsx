import { useState } from "react";
import { Flame, Package, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { AppModal } from "@/shared/components/AppModal";
import { cn, formatDate } from "@/lib/utils";
import { fmtINR, fmtW, purityLabel } from "../lib/goldCalc";
import { useGoldBook } from "../book/GoldBook";
import { OldIssueForm, OldPurchaseForm, OldSellForm, ReceiveMeltForm, STOCK_NAME, SendMeltForm, itemLabels, meltItems } from "../book/forms/OldGoldForms";
import { FormModal } from "../book/forms/parts";
import { SectionPage, StockCard, amountCol, dateCol, noteCol, partyCol, purityCol, typeCol, weightCol, type Column, type TabDef } from "../book/SectionPage";
import { avgPurity, fine, lotName, r3, type BookEntry, type Melt, type OldItem, type Tab } from "../book/model";

const STATUS: Record<OldItem["status"], string> = {
  "In stock": "bg-amber-50 text-amber-800", "With karigar": "bg-sky-50 text-sky-700", Melted: "bg-violet-50 text-violet-700", Sold: "bg-rose-50 text-rose-700", Issued: "bg-orange-50 text-orange-700",
};

export default function OldGoldPage() {
  const { entries, stocks, items, melts, cancelMelt, receiveMelt } = useGoldBook();
  const [melt, setMelt] = useState<{ open: boolean; preset: string[]; n: number }>({ open: false, preset: [], n: 0 });
  const [receive, setReceive] = useState<{ open: boolean; melt: Melt | null; n: number }>({ open: false, melt: null, n: 0 });
  const [records, setRecords] = useState(false);
  const byDate = [...melts].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const out = byDate.filter((m) => !m.received);
  const done = byDate.filter((m) => m.received);
  const outWeight = out.reduce((t, m) => t + m.inWeight, 0);
  const openReceive = (m: Melt) => { setRecords(false); setReceive((r) => ({ open: true, melt: m, n: r.n + 1 })); };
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
      columns: [lotCol, partyCol("Customer"), itemCol, grossCol, netCol, lotPurityCol, fineCol, lotAmountCol, statusCol],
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

  return (
    <>
      <SectionPage section="old" icon={<Package className="h-5 w-5" />} tabs={tabs}
        cards={(openForm) => <>
          <StockCard title="Old gold stock" weight={stocks.mixed.weight} sub={`${inStock} item${inStock === 1 ? "" : "s"}, as bought · fine gold ${fmtW(stocks.mixed.fine)}`} icon={Package} tint="bg-amber-100 text-amber-700" />
          <StockCard title="Available gold" weight={stocks.melted.weight} sub={`After melting · fine gold ${fmtW(stocks.melted.fine)}`} icon={Flame} tint="bg-violet-100 text-violet-700"
            actions={<>
              <button onClick={() => openForm("sell", "melted")} disabled={stocks.melted.weight <= 0} className={CARD_BTN}>Sell</button>
              <button onClick={() => openForm("issue")} disabled={stocks.melted.weight <= 0} className={CARD_BTN}>Issue</button>
            </>}
            corner={out.length > 0 && <button onClick={() => setRecords(true)} className="text-xs font-semibold rounded-full bg-sky-50 text-sky-700 px-2 py-0.5 hover:bg-sky-100 whitespace-nowrap">{fmtW(outWeight)} with karigar</button>}>
            <button onClick={() => setRecords(true)} className="text-xs font-semibold underline underline-offset-2 hover:text-muted-foreground">Melt records ({melts.length})</button>
          </StockCard>
        </>}
        extra={(tab) => tab === "purchase" && (
          <button onClick={() => openMelt([])} disabled={!inStock} className="flex items-center gap-1.5 h-9 px-4 rounded-lg bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 disabled:opacity-40">
            <Flame className="h-4 w-4" /> Send for melting
          </button>
        )}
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

      <AppModal open={records} onClose={() => setRecords(false)} maxWidth="sm:max-w-[560px]" headerBg="bg-violet-50" title="Melt records" subtitle="Old gold given to karigars to melt"
        icon={<div className="h-10 w-10 rounded-xl flex items-center justify-center bg-white/80"><Flame className="h-5 w-5" /></div>}
        primaryLabel="Close" onPrimary={() => setRecords(false)}
        footer={<div className="px-6 py-3.5 border-t border-border flex justify-end"><button onClick={() => setRecords(false)} className="h-9 px-5 rounded-[10px] bg-foreground text-background text-sm font-semibold">Close</button></div>}>
        <div className="px-6 py-4 max-h-[60vh] overflow-y-auto space-y-5">
          {!melts.length && <p className="py-4 text-center text-sm text-muted-foreground">Nothing sent for melting yet.</p>}
          {out.length > 0 && (
            <section>
              <h3 className="text-xs font-semibold text-muted-foreground">With karigar</h3>
              <ul className="divide-y divide-border">
                {out.map((m) => (
                  <MeltRow key={m.id} title={<>{fmtW(m.inWeight)} <Purity p={avgPurity(m.inWeight, m.inFine)} /></>} items={meltItems(m, items)} meta={[m.karigar, `given ${formatDate(m.date)}`, m.note]}>
                    <button onClick={() => { const err = cancelMelt(m.id); if (err) toast.error(err); else toast.success("Melting cancelled", { description: "The items are back in old gold stock." }); }} className={SMALL}>Cancel melting</button>
                    <button onClick={() => openReceive(m)} className="h-8 px-3 rounded-lg bg-foreground text-background text-xs font-semibold whitespace-nowrap">Receive</button>
                  </MeltRow>
                ))}
              </ul>
            </section>
          )}
          {done.length > 0 && (
            <section>
              <h3 className="text-xs font-semibold text-muted-foreground">Received</h3>
              <ul className="divide-y divide-border">
                {done.map((m) => {
                  const r = m.received!;
                  const loss = m.inFine - fine(r.weight, r.purity);
                  return (
                    <MeltRow key={m.id} title={<>{fmtW(m.inWeight)} <Purity p={avgPurity(m.inWeight, m.inFine)} /> → {fmtW(r.weight)} <Purity p={r.purity} /></>} items={meltItems(m, items)}
                      meta={[m.karigar || "Karigar not recorded", `received ${formatDate(r.date)}`, `${loss < 0 ? "extra" : "loss"} ${fmtW(Math.abs(loss))}`, m.note, r.note ?? ""]}>
                      <button onClick={() => { const err = receiveMelt(m.id, null); if (err) toast.error("Can't undo this melt", { description: `${err} Some of it has already been sold or issued.` }); else toast.success("Receipt undone", { description: "The gold is back with the karigar." }); }} className={SMALL}><Undo2 className="h-3.5 w-3.5" /> Undo</button>
                    </MeltRow>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      </AppModal>
    </>
  );
}

const CARD_BTN = "h-7 px-3 rounded-lg border border-border text-xs font-semibold hover:bg-muted disabled:opacity-40 disabled:pointer-events-none";
const SMALL = "flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border text-xs font-medium hover:bg-muted whitespace-nowrap";

const Purity = ({ p }: { p: number }) => <span className="font-normal text-muted-foreground">({purityLabel(p)})</span>;

function MeltRow({ title, items, meta, children }: { title: React.ReactNode; items: string; meta: string[]; children: React.ReactNode }) {
  return (
    <li className="py-3 flex items-start gap-2">
      <div className="flex-1 min-w-0 text-sm tabular-nums">
        <p className="font-semibold">{title}</p>
        <p className="text-muted-foreground">{items}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{meta.filter(Boolean).join(" · ")}</p>
      </div>
      {children}
    </li>
  );
}
