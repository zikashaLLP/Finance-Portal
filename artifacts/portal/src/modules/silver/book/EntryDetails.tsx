import { AppModal } from "@/shared/components/AppModal";
import { formatDate } from "@/lib/utils";
import { fmtINR, fmtW, purityLabel } from "@/modules/silver/lib/silverCalc";
import { useSilverBook } from "./SilverBook";
import { entryPhone, showPhone, partyTypeOf, PARTY_TYPE_NAME } from "./contacts";
import { coinName, fine, itemLabel, lotName, r3, type BookEntry } from "./model";

const TITLE: Record<BookEntry["kind"], string> = { purchase: "Purchase", sell: "Sale", issue: "Given to karigar", return: "Returned by karigar" };
const PARTY: Record<BookEntry["kind"], string> = { purchase: "Bought from", sell: "Sold to", issue: "Karigar", return: "Karigar" };
type Row = [label: string, value: React.ReactNode];

function Rows({ rows }: { rows: (Row | false | undefined | "" | 0)[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-3">
      {rows.filter((r): r is Row => !!r).map(([k, v]) => (
        <div key={k}>
          <dt className="text-[11px] text-muted-foreground">{k}</dt>
          <dd className="text-sm font-medium tabular-nums break-words">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Everything recorded for one row: an entry, or all the items of an old silver lot. */
export function EntryDetails({ open, all, icon, onClose }: { open: boolean; all: BookEntry[]; icon: React.ReactNode; onClose: () => void }) {
  const { items, melts } = useSilverBook();
  const e = all[0];
  if (!e) return null;
  const sum = (of: (x: BookEntry) => number) => all.reduce((t, x) => t + of(x), 0);
  const money = e.kind === "purchase" || e.kind === "sell";
  const oldPurchase = e.section === "old" && e.kind === "purchase";
  const weight = r3(sum((x) => x.weight));
  const fineSilver = r3(sum((x) => fine(x.weight, x.purity)));
  const gst = sum((x) => x.gst);
  const phone = entryPhone(e);
  const from = (e.itemIds ?? []).map((id) => items.find((i) => i.id === id)).filter((i) => !!i);

  return (
    <AppModal open={open} onClose={onClose} maxWidth="sm:max-w-[520px]" headerBg="bg-zinc-50"
      icon={<div className="h-10 w-10 rounded-xl flex items-center justify-center bg-white border border-border shrink-0">{icon}</div>}
      title={e.lot ? `Lot ${lotName(e.lot)}` : TITLE[e.kind]} subtitle={`${e.party} · ${formatDate(e.date)}`}
      primaryLabel="Close" onPrimary={onClose}
      footer={<div className="px-6 py-3.5 border-t border-border flex justify-end"><button onClick={onClose} className="h-9 px-5 rounded-[10px] bg-foreground text-background text-sm font-semibold">Close</button></div>}>
      <div className="px-6 py-4 max-h-[60vh] overflow-y-auto space-y-4">
        <Rows rows={[
          money && [e.kind === "purchase" ? "Source of purchase" : "Selling to", PARTY_TYPE_NAME[partyTypeOf(e) ?? "client"]],
          [PARTY[e.kind], e.party],
          money && ["Mobile", phone ? showPhone(phone) : "—"],
          ["Date", formatDate(e.date)],
          money && ["Payment", e.payment ?? "—"],
        ]} />

        {oldPurchase ? all.map((x) => {
          const it = items.find((i) => i.id === x.id);
          const melt = melts.find((m) => m.id === it?.usedBy);
          return (
            <section key={x.id} className="rounded-xl border border-border p-4 space-y-3">
              <h3 className="text-sm font-semibold">{x.item}</h3>
              <Rows rows={[
                ["Gross weight", fmtW(x.gross ?? x.weight)],
                ["Wastage", fmtW(r3((x.gross ?? x.weight) - x.weight))],
                ["Net weight", fmtW(x.weight)],
                ["Purity", purityLabel(x.purity)],
                ["Fine silver", fmtW(r3(fine(x.weight, x.purity)))],
                ["Rate / g", fmtINR(x.rate)],
                ["Amount", fmtINR(x.amount)],
                ["Status", melt?.karigar ? `${it?.status} · ${melt.karigar}` : it?.status ?? "—"],
              ]} />
            </section>
          );
        }) : (
          <Rows rows={[
            e.section === "old" && ["Stock", e.stock === "melted" ? "Available silver" : "Old silver"],
            from.length > 0 && ["Items", from.map(itemLabel).join(", ")],
            e.item && ["Item", e.item],
            e.coins && ["Coins", e.coins.map((c) => `${coinName(c)} × ${c.pieces}`).join(", ")],
            ["Weight", fmtW(weight)],
            ["Purity", purityLabel(e.purity)],
            ["Fine silver", fmtW(fineSilver)],
            money && ["Rate / g", fmtINR(e.rate)],
          ]} />
        )}

        {money && (
          <Rows rows={[
            all.length > 1 && ["Net weight, all items", fmtW(weight)],
            all.length > 1 && ["Fine silver, all items", fmtW(fineSilver)],
            ["Amount before GST", fmtINR(sum((x) => x.amount))],
            gst > 0 && ["GST (3%)", fmtINR(gst)],
            ["Total", fmtINR(sum((x) => x.amount) + gst)],
            oldPurchase && ["Recorded in client ledger", e.ledger === "silver" ? `Fine silver · ${fmtW(fineSilver)}` : `Amount · ${fmtINR(sum((x) => x.amount) + gst)}`],
          ]} />
        )}
        <Rows rows={[["Note", e.note || "—"]]} />
      </div>
    </AppModal>
  );
}
