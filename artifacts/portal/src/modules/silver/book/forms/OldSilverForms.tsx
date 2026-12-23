import { useState } from "react";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import { cn, formatDate, todayISO } from "@/lib/utils";
import { fmtINR, fmtW, purityLabel } from "@/modules/silver/lib/silverCalc";
import { useSilverBook } from "../SilverBook";
import { EPS, GST, avgPurity, fine, itemLabel, lotName, r3, type BookEntry, type Payment, type Melt, type OldItem, type OldStock } from "../model";
import { DateField } from "@/modules/gold/components/fields";
import { Field, FormBody, GiveOrReturn, MoneyFields, Num, PaymentField, PurityPick, RateAmount, Text, Toggle, CustomerRow, WhoWhen, identity, calcMoney, moneyPart, noMoney, toPurity, typedFrom, useBoardRate, useCustomer, useMoney, type FormProps, type Typed } from "./parts";

const OLD_PRESETS = [925, 800, 650];
const PURE_PRESETS = [999, 925];
export const STOCK_NAME: Record<OldStock, string> = { mixed: "Old silver", melted: "Available silver" };

/* ── Purchase: one lot per customer, holding one or more items. An item is stored as its own entry so it can be melted or sold alone. ── */
interface ItemRow { id: string; item: string; gross: string; waste: string; unit: "g" | "%"; purity: string; typed: Typed }
const newItem = (): ItemRow => ({ id: crypto.randomUUID(), item: "", gross: "", waste: "", unit: "g", purity: "925", typed: null });
function toItemRow(e: BookEntry): ItemRow {
  const gross = e.gross ?? e.weight;
  const waste = r3(gross - e.weight);
  return { id: e.id, item: e.item ?? "", gross: String(gross), waste: waste > 0 ? String(waste) : "", unit: "g", purity: String(e.purity), typed: typedFrom(e) };
}

export function OldPurchaseForm({ editing, onDone }: FormProps) {
  const { entries, items, stocks, lastLot, saveEntries } = useSilverBook();
  /* the whole lot is edited together; items already melted or sold stay as they are */
  const [inLot] = useState(() => (editing ? entries.filter((e) => e.lot === editing.lot) : []));
  const statusOf = (e: BookEntry) => items.find((i) => i.id === e.id)?.status ?? "In stock";
  const locked = inLot.filter((e) => statusOf(e) !== "In stock");
  const open = inLot.filter((e) => statusOf(e) === "In stock");
  const [rows, setRows] = useState<ItemRow[]>(() => (open.length ? open.map(toItemRow) : [newItem()]));
  const c = useCustomer(editing, "client", true);
  const [date, setDate] = useState(editing?.date ?? todayISO());
  const [payment, setPayment] = useState<Payment>(editing?.payment ?? "Cash");
  const [note, setNote] = useState(editing?.note ?? "");
  const [ledger, setLedger] = useState<"price" | "silver">(editing?.ledger ?? "price");
  const boardRate = useBoardRate("purchase");
  const set = (id: string, patch: Partial<ItemRow>) => setRows((all) => all.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  const lines = rows.map((row) => {
    const gross = r3(Number(row.gross) || 0);
    const x = Number(row.waste) || 0;
    const net = r3(gross - (row.unit === "%" ? (gross * x) / 100 : x));
    const purity = toPurity(row.purity);
    const board = net > 0 ? net * boardRate(purity, payment) : 0;
    return { row, gross, x, net, purity, board, ...calcMoney(row.typed, Math.max(0, net), board, payment) };
  });
  const kept = locked.map((e) => ({ ...e, gst: payment === "RTGS" ? Math.round(e.amount * GST) : 0 }));
  const netOpen = lines.reduce((t, l) => t + Math.max(0, l.net), 0);
  const net = netOpen + kept.reduce((t, e) => t + e.weight, 0);
  const fineIn = lines.reduce((t, l) => t + fine(Math.max(0, l.net), l.purity), 0) + kept.reduce((t, e) => t + fine(e.weight, e.purity), 0);
  const total = lines.reduce((t, l) => t + l.total, 0) + kept.reduce((t, e) => t + e.amount + e.gst, 0);
  const after = stocks.mixed.weight - open.reduce((t, e) => t + e.weight, 0) + netOpen;
  const many = rows.length + locked.length > 1;

  function save() {
    if (!c.party) return "Choose the customer.";
    const badPhone = c.phoneProblem();
    if (badPhone) return badPhone;
    for (const [i, l] of lines.entries()) {
      const at = many ? `Item ${i + 1}: ` : "";
      if (!l.row.item.trim()) return `${at}Describe the item, e.g. 22K chain.`;
      if (l.gross <= 0) return `${at}Enter the gross weight.`;
      if (l.net <= 0 || l.x < 0) return `${at}Wastage must be less than the gross weight.`;
      if (l.purity <= 0 || l.purity > 1000) return `${at}Enter a purity between 1 and 1000.`;
      if (l.amount <= 0) return `${at}Enter the rate or the amount.`;
    }
    if (locked.length && date !== editing?.date) return `The date can't be changed, because ${locked[0].item} is already ${statusOf(locked[0]).toLowerCase()}.`;
    const shared = {
      date, party: c.party, partyType: c.partyType, phone: c.clean, payment, ledger, note: note.trim(),
      createdAt: editing?.createdAt ?? new Date().toISOString(),
      lot: editing?.lot ?? lastLot + 1,
    };
    const list: BookEntry[] = [
      ...kept.map((e) => ({ ...e, ...shared })),
      ...lines.map((l): BookEntry => ({
        ...shared, id: l.row.id, section: "old", kind: "purchase", stock: "mixed",
        item: l.row.item.trim(), gross: l.gross, weight: l.net, purity: l.purity, rate: l.rate, amount: l.amount, gst: l.gst,
      })),
    ];
    const err = saveEntries(list, open.filter((e) => !rows.some((x) => x.id === e.id)).map((e) => e.id));
    if (err) return err;
    const what = `${many ? `${rows.length + locked.length} items` : lines[0].row.item.trim()} · ${fmtW(net)}`;
    toast.success(editing ? `Lot ${lotName(shared.lot)} updated` : `Lot ${lotName(shared.lot)} added`, { description: what });
    onDone();
    return null;
  }

  return (
    <FormBody onSave={save} summary={[["Net weight", fmtW(net)], ["Fine silver", fmtW(fineIn)], [payment === "RTGS" ? "Total with GST" : "Total", fmtINR(total)], ["Old silver stock after", fmtW(after)]]}>
      <CustomerRow kind="purchase" label="Bought from" c={c} date={date} onDate={setDate} />
      {locked.map((e) => (
        <p key={e.id} className="rounded-lg bg-muted px-3 py-2.5 text-sm">
          <span className="font-medium">{e.item}</span> · {fmtW(e.weight)} · {purityLabel(e.purity)} · {fmtINR(e.amount)}
          <span className="block text-[11px] text-muted-foreground">Already {statusOf(e).toLowerCase()}, so it can't be changed.</span>
        </p>
      ))}
      {lines.map((l, i) => (
        <div key={l.row.id} role="group" aria-label={`Purchase line ${i + 1}`} className={cn("space-y-4", many && "rounded-xl border border-border p-4")}>
          {many && (
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Item {i + 1}</p>
              {rows.length > 1 && (
                <button type="button" onClick={() => setRows(rows.filter((x) => x.id !== l.row.id))} className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-red-600"><X className="h-3.5 w-3.5" /> Remove</button>
              )}
            </div>
          )}
          <Field label={many ? "Description" : "Item"}><Text label="Item" value={l.row.item} onChange={(item) => set(l.row.id, { item })} placeholder="e.g. 22K chain" /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Gross weight (g)"><Num label="Gross weight" value={l.row.gross} onChange={(gross) => set(l.row.id, { gross })} /></Field>
            <Field label="Wastage">
              <div className="flex gap-1.5">
                <Num label="Wastage" placeholder="0" value={l.row.waste} onChange={(waste) => set(l.row.id, { waste })} />
                <button type="button" onClick={() => set(l.row.id, { unit: l.row.unit === "g" ? "%" : "g" })} title="Switch between grams and %"
                  className="h-10 w-11 shrink-0 rounded-lg border border-border text-sm font-semibold hover:bg-muted">{l.row.unit}</button>
              </div>
            </Field>
            <Field label="Net weight" hint={l.net > 0 && l.purity > 0 ? `Fine silver ${fmtW(r3(fine(l.net, l.purity)))}` : undefined}>
              <p className={cn("h-10 px-3 rounded-lg bg-muted flex items-center text-sm font-semibold tabular-nums", l.gross > 0 && l.net <= 0 && "text-red-600")}>{l.gross > 0 ? fmtW(l.net) : "—"}</p>
            </Field>
          </div>
          <Field label="Purity"><PurityPick value={l.row.purity} onChange={(purity) => set(l.row.id, { purity })} presets={OLD_PRESETS} /></Field>
          <RateAmount m={{ typed: l.row.typed, setTyped: (typed) => set(l.row.id, { typed }), rate: l.rate, amount: l.amount, board: l.board }} />
        </div>
      ))}
      <button type="button" onClick={() => setRows([...rows, newItem()])} className="flex items-center gap-1 text-xs font-semibold hover:underline"><Plus className="h-3.5 w-3.5" /> Add another item</button>
      <PaymentField value={payment} onChange={setPayment} />
      <Field label="Record in client ledger as">
        <Toggle<"price" | "silver"> value={ledger} onChange={setLedger} options={[{ value: "price", label: `Amount${total > 0 ? ` (${fmtINR(total)})` : ""}` }, { value: "silver", label: `Fine silver${fineIn > 0 ? ` (${fmtW(r3(fineIn))})` : ""}` }]} />
      </Field>
      <Field label="Note (optional)"><Text label="Note" value={note} onChange={setNote} placeholder="e.g. Stones removed" /></Field>
    </FormBody>
  );
}

/* ── pick items out of the mixed old silver ── */
function ItemPicker({ items, picked, onChange }: { items: OldItem[]; picked: string[]; onChange: (ids: string[]) => void }) {
  if (!items.length) return <p className="text-sm text-muted-foreground rounded-lg bg-muted px-3 py-3">No old silver in stock.</p>;
  return (
    <div className="max-h-52 overflow-y-auto rounded-lg border border-border divide-y divide-border">
      {items.map((i) => {
        const on = picked.includes(i.id);
        return (
          <label key={i.id} className={cn("flex items-center gap-3 px-3 py-2.5 text-sm cursor-pointer", on ? "bg-amber-50" : "hover:bg-muted/50")}>
            <input type="checkbox" checked={on} onChange={() => onChange(on ? picked.filter((x) => x !== i.id) : [...picked, i.id])} className="h-4 w-4 accent-foreground" />
            <span className="flex-1 min-w-0">
              <span className="block truncate font-medium">{i.name}</span>
              <span className="block truncate text-[11px] text-muted-foreground">{i.lot ? `${lotName(i.lot)} · ` : ""}{i.party} · {formatDate(i.date)}</span>
            </span>
            <span className="text-xs text-muted-foreground whitespace-nowrap">{purityLabel(i.purity)}</span>
            <span className="font-semibold tabular-nums whitespace-nowrap">{fmtW(i.weight)}</span>
          </label>
        );
      })}
    </div>
  );
}

const sum = (items: OldItem[]) => {
  const weight = r3(items.reduce((s, i) => s + i.weight, 0));
  const f = items.reduce((s, i) => s + fine(i.weight, i.purity), 0);
  return { weight, fine: f, purity: avgPurity(weight, f), latest: items.reduce((d, i) => (i.date > d ? i.date : d), "") };
};

/** Silver leaving old silver stock: whole items when mixed, any weight when melted. */
function useOldSource(editing: FormProps["editing"], start: OldStock) {
  const { items, stocksWithout } = useSilverBook();
  const out = editing && editing.kind !== "return" ? editing : null;
  const [stock, setStock] = useState<OldStock>(editing?.stock ?? start);
  const [picked, setPicked] = useState<string[]>(out?.itemIds ?? []);
  const [weight, setWeight] = useState(editing?.stock === "melted" || editing?.kind === "return" ? String(editing.weight) : "");
  const [purity, setPurity] = useState(editing ? String(editing.purity) : "999");
  const free = items.filter((i) => i.status === "In stock" || (editing && i.usedBy === editing.id)).filter((i) => i.id !== editing?.id);
  const chosen = free.filter((i) => picked.includes(i.id));
  const total = sum(chosen);
  const mixed = stock === "mixed";
  const before = stocksWithout(editing?.id)[stock].weight;
  return {
    stock, setStock, picked, setPicked, weight, setWeight, purity, setPurity, free, chosen, mixed, before, latest: total.latest,
    w: mixed ? total.weight : r3(Number(weight) || 0),
    p: mixed ? total.purity : toPurity(purity),
    check(date: string) {
      if (mixed) {
        if (!chosen.length) return "Tick at least one old silver item.";
        if (date < total.latest) return `The date can't be before ${formatDate(total.latest)}, when an item came in.`;
        return null;
      }
      const w = r3(Number(weight) || 0);
      if (w <= 0) return "Enter the weight.";
      if (toPurity(purity) <= 0 || toPurity(purity) > 1000) return "Enter a purity between 1 and 1000.";
      if (w > before + EPS) return `Only ${fmtW(before)} of melted silver is available.`;
      return null;
    },
  };
}
type Source = ReturnType<typeof useOldSource>;

function StockToggle({ src, label }: { src: Source; label: string }) {
  return (
    <Field label={label}>
      <Toggle<OldStock> value={src.stock}
        onChange={(s) => { src.setStock(s); src.setPurity(s === "melted" ? "999" : "925"); }}
        options={[{ value: "mixed", label: "Old silver (as bought)" }, { value: "melted", label: "Available silver (melted)" }]} />
    </Field>
  );
}

function SourceFields({ src }: { src: Source }) {
  return src.mixed ? (
    <Field label="Items" hint="Items leave stock whole."><ItemPicker items={src.free} picked={src.picked} onChange={src.setPicked} /></Field>
  ) : (
    <div className="grid grid-cols-[150px_minmax(0,1fr)] gap-3">
      <Field label="Weight (g)"><Num label="Weight" value={src.weight} onChange={src.setWeight} /></Field>
      <Field label="Purity"><PurityPick value={src.purity} onChange={src.setPurity} presets={PURE_PRESETS} /></Field>
    </div>
  );
}

/* ── Sell ── */
export function OldSellForm({ editing, onDone, stock }: FormProps) {
  const { saveEntry } = useSilverBook();
  const src = useOldSource(editing, stock ?? "mixed");
  const c = useCustomer(editing, "client");
  const [date, setDate] = useState(editing?.date ?? todayISO());
  const [note, setNote] = useState(editing?.note ?? "");
  const board = useBoardRate("sell");
  const m = useMoney("sell", src.w, (pay) => (src.mixed ? src.chosen.reduce((s, i) => s + i.weight * board(i.purity, pay), 0) : src.w * board(src.p, pay)), editing);

  function save() {
    if (!c.party) return "Choose who you sold to.";
    const badPhone = c.phoneProblem();
    if (badPhone) return badPhone;
    const bad = src.check(date);
    if (bad) return bad;
    if (m.amount <= 0) return "Enter the rate or the amount.";
    const err = saveEntry({
      ...identity(editing), section: "old", kind: "sell", stock: src.stock, date, party: c.party, partyType: c.partyType, phone: c.clean, weight: src.w, purity: src.p, note: note.trim(),
      ...(src.mixed ? { itemIds: src.chosen.map((i) => i.id) } : {}), ...moneyPart(m),
    });
    if (err) return err;
    toast.success(editing ? "Sale updated" : `${fmtW(src.w)} ${STOCK_NAME[src.stock].toLowerCase()} sold`);
    onDone();
    return null;
  }

  return (
    <FormBody onSave={save} summary={[["Weight", fmtW(src.w)], [m.gst ? "Total with GST" : "Total", fmtINR(m.total)], [`${STOCK_NAME[src.stock]} after`, fmtW(src.before - src.w)]]}>
      <StockToggle src={src} label="Sell from" />
      <CustomerRow kind="sell" label="Sold to" c={c} date={date} onDate={setDate} />
      <SourceFields src={src} />
      <MoneyFields m={m} />
      <Field label="Note (optional)"><Text label="Note" value={note} onChange={setNote} /></Field>
    </FormBody>
  );
}

/* ── Issue / return: melted silver only. Unmelted silver goes to a karigar through "Send for melting". ── */
export function OldIssueForm({ editing, onDone }: FormProps) {
  const { saveEntry } = useSilverBook();
  const [kind, setKind] = useState<"issue" | "return">(editing?.kind === "return" ? "return" : "issue");
  const src = useOldSource(editing, "melted");
  const [item, setItem] = useState(editing?.item ?? "");
  const [party, setParty] = useState(editing?.party ?? "");
  const [date, setDate] = useState(editing?.date ?? todayISO());
  const [note, setNote] = useState(editing?.note ?? "");
  const back = kind === "return";
  const w = back ? r3(Number(src.weight) || 0) : src.w;
  const p = back ? toPurity(src.purity) : src.p;

  function save() {
    if (!party) return "Choose the karigar.";
    if (back) {
      if (src.mixed && !item.trim()) return "Describe the item that came back.";
      if (w <= 0) return "Enter the weight.";
      if (p <= 0 || p > 1000) return "Enter a purity between 1 and 1000.";
    } else {
      const bad = src.check(date);
      if (bad) return bad;
    }
    const err = saveEntry({
      ...identity(editing), section: "old", kind, stock: src.stock, date, party, weight: w, purity: p, note: note.trim(), ...noMoney,
      ...(back && src.mixed ? { item: item.trim() } : {}), ...(!back && src.mixed ? { itemIds: src.chosen.map((i) => i.id) } : {}),
    });
    if (err) return err;
    toast.success(editing ? "Issue entry updated" : back ? `${fmtW(w)} returned by ${party}` : `${fmtW(w)} issued to ${party}`);
    onDone();
    return null;
  }

  return (
    <FormBody onSave={save} summary={[["Weight", fmtW(w)], [`${STOCK_NAME[src.stock]} after`, fmtW(src.before + (back ? w : -w))]]}>
      <GiveOrReturn value={kind} onChange={(k) => { setKind(k); if (k === "return" && src.mixed) src.setPurity("925"); }} />
      {editing?.stock === "mixed" && <StockToggle src={src} label={back ? "Goes back into" : "Issue from"} />}
      <WhoWhen kind={kind} label="Karigar" party={party} onParty={setParty} date={date} onDate={setDate} />
      {back ? (
        <>
          {src.mixed && <Field label="Item"><Text label="Item" value={item} onChange={setItem} placeholder="e.g. 22K scrap" /></Field>}
          <div className="grid grid-cols-[150px_minmax(0,1fr)] gap-3">
            <Field label="Weight (g)"><Num label="Weight" value={src.weight} onChange={src.setWeight} /></Field>
            <Field label="Purity"><PurityPick value={src.purity} onChange={src.setPurity} presets={src.mixed ? OLD_PRESETS : PURE_PRESETS} /></Field>
          </div>
        </>
      ) : <SourceFields src={src} />}
      <Field label="Note (optional)"><Text label="Note" value={note} onChange={setNote} placeholder="e.g. Ring set #1535" /></Field>
    </FormBody>
  );
}

/* ── Melt, step 1: old silver items go to the karigar ── */
export function SendMeltForm({ preset, onDone }: { preset: string[]; onDone: () => void }) {
  const { items, stocks, sendMelt, cancelMelt } = useSilverBook();
  const free = items.filter((i) => i.status === "In stock");
  const [picked, setPicked] = useState(preset);
  const [karigar, setKarigar] = useState("");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const chosen = free.filter((i) => picked.includes(i.id));
  const total = sum(chosen);

  function save() {
    if (!karigar) return "Choose the karigar.";
    if (!chosen.length) return "Tick the old silver to melt.";
    if (date < total.latest) return `The date can't be before ${formatDate(total.latest)}, when an item came in.`;
    const id = crypto.randomUUID();
    const err = sendMelt({ id, date, createdAt: new Date().toISOString(), karigar, itemIds: chosen.map((i) => i.id), inWeight: total.weight, inFine: r3(total.fine), note: note.trim() });
    if (err) return err;
    toast.success(`${fmtW(total.weight)} given to ${karigar} for melting`, {
      action: { label: "Undo", onClick: () => { const e = cancelMelt(id); if (e) toast.error(e); } },
    });
    onDone();
    return null;
  }

  return (
    <FormBody onSave={save} summary={[["Giving", fmtW(total.weight)], ["Fine silver expected", fmtW(total.fine)], ["Old silver after", fmtW(stocks.mixed.weight - total.weight)]]}>
      <WhoWhen kind="issue" label="Karigar" party={karigar} onParty={setKarigar} date={date} onDate={setDate} />
      <Field label="Old silver to melt"><ItemPicker items={free} picked={picked} onChange={setPicked} /></Field>
      <Field label="Note (optional)"><Text label="Note" value={note} onChange={setNote} /></Field>
    </FormBody>
  );
}

/* ── Melt, step 2: pure silver comes back from the karigar ── */
export function ReceiveMeltForm({ melt, onDone }: { melt: Melt; onDone: () => void }) {
  const { items, stocks, receiveMelt } = useSilverBook();
  const [date, setDate] = useState(todayISO());
  const [weight, setWeight] = useState("");
  const [purity, setPurity] = useState("999");
  const [note, setNote] = useState("");
  const w = r3(Number(weight) || 0);
  const p = toPurity(purity);
  const loss = melt.inFine - fine(w, p);

  function save() {
    if (w <= 0) return "Enter the pure silver weight you received.";
    if (p <= 0 || p > 1000) return "Enter a purity between 1 and 1000.";
    if (w > melt.inWeight + EPS) return "You can't get more silver back than the weight you gave.";
    if (date < melt.date) return `The date can't be before ${formatDate(melt.date)}, when it was given.`;
    const err = receiveMelt(melt.id, { date, weight: w, purity: p, note: note.trim() });
    if (err) return err;
    toast.success(`${fmtW(w)} added to available silver`, {
      description: `Received from ${melt.karigar}`,
      action: { label: "Undo", onClick: () => { const e = receiveMelt(melt.id, null); if (e) toast.error(e); } },
    });
    onDone();
    return null;
  }

  return (
    <FormBody onSave={save} summary={[
      ["Fine silver expected", fmtW(melt.inFine)],
      [w > 0 && loss < 0 ? "Extra over estimate" : "Melting loss", w > 0 ? `${fmtW(Math.abs(loss))} (${((Math.abs(loss) / melt.inFine) * 100).toFixed(2)}%)` : "—"],
      ["Available silver after", fmtW(stocks.melted.weight + w)],
    ]}>
      <div className="rounded-lg bg-muted px-3 py-2.5 text-sm">
        <p className="font-medium">{fmtW(melt.inWeight)} given to {melt.karigar} on {formatDate(melt.date)}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{meltItems(melt, items)}</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Pure silver received (g)"><Num label="Pure silver received" value={weight} onChange={setWeight} /></Field>
        <Field label="Received on"><DateField value={date} onChange={setDate} max={todayISO()} /></Field>
      </div>
      <Field label="Purity after melting"><PurityPick value={purity} onChange={setPurity} presets={PURE_PRESETS} /></Field>
      <Field label="Note (optional)"><Text label="Note" value={note} onChange={setNote} placeholder="e.g. Some stones were still in it" /></Field>
      {w > 0 && loss < -EPS && <p className="text-xs text-amber-800 bg-amber-50 rounded-lg px-3 py-2">This is more fine silver than estimated from the purities. Check the weight and purity before saving.</p>}
      {w > 0 && loss / melt.inFine > 0.03 && <p className="text-xs text-amber-800 bg-amber-50 rounded-lg px-3 py-2">The loss is above 3%. Check the weight before saving.</p>}
    </FormBody>
  );
}

export const meltItems = (m: Melt, items: OldItem[]) => itemLabels(m.itemIds, items);
export const itemLabels = (ids: string[], items: OldItem[]) => ids.map((id) => items.find((i) => i.id === id)).filter((i) => !!i).map(itemLabel).join(", ");
