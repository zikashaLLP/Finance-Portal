import { useState } from "react";
import { toast } from "sonner";
import { todayISO } from "@/lib/utils";
import { fmtINR, fmtW } from "@/modules/silver/lib/silverCalc";
import { useSilverBook } from "../SilverBook";
import { EPS, r3, type BookEntry } from "../model";
import { Field, FormBody, GiveOrReturn, MoneyFields, Num, PurityPick, Text, CustomerRow, WhoWhen, identity, moneyPart, noMoney, toPurity, useBoardRate, useCustomer, useMoney, type FormProps } from "./parts";

const PRESETS = [999, 925];

function TradeForm({ kind, editing, onDone }: FormProps & { kind: "purchase" | "sell" }) {
  const { saveEntry, stocksWithout } = useSilverBook();
  const c = useCustomer(editing, kind === "purchase" ? "vendor" : "client");
  const [date, setDate] = useState(editing?.date ?? todayISO());
  const [weight, setWeight] = useState(editing ? String(editing.weight) : "");
  const [purity, setPurity] = useState(String(editing?.purity ?? 999));
  const [note, setNote] = useState(editing?.note ?? "");
  const board = useBoardRate(kind);
  const w = r3(Number(weight) || 0);
  const p = toPurity(purity);
  const m = useMoney(kind, w, (pay) => w * board(p, pay), editing);
  const before = stocksWithout(editing?.id).pure.weight;
  const after = before + (kind === "purchase" ? w : -w);

  function save() {
    if (!c.party) return kind === "purchase" ? "Choose who you bought from." : "Choose who you sold to.";
    const badPhone = c.phoneProblem();
    if (badPhone) return badPhone;
    if (w <= 0) return "Enter the weight.";
    if (p <= 0 || p > 1000) return "Enter a purity between 1 and 1000.";
    if (after < -EPS) return `Only ${fmtW(before)} of pure silver is in stock.`;
    if (m.amount <= 0) return "Enter the rate or the amount.";
    const entry: BookEntry = { ...identity(editing), section: "pure", kind, date, party: c.party, partyType: c.partyType, phone: c.clean, weight: w, purity: p, note: note.trim(), ...moneyPart(m) };
    const err = saveEntry(entry);
    if (err) return err;
    toast.success(editing ? "Pure silver entry updated" : kind === "purchase" ? `${fmtW(w)} pure silver purchased` : `${fmtW(w)} pure silver sold`);
    onDone();
    return null;
  }

  return (
    <FormBody onSave={save} summary={[[m.gst ? "Total with GST" : "Total", fmtINR(m.total)], ["Pure silver stock after", fmtW(after)]]}>
      <CustomerRow kind={kind} label={kind === "purchase" ? "Bought from" : "Sold to"} c={c} date={date} onDate={setDate} />
      <div className="grid grid-cols-[150px_minmax(0,1fr)] gap-3">
        <Field label="Weight (g)"><Num label="Weight" value={weight} onChange={setWeight} autoFocus /></Field>
        <Field label="Purity"><PurityPick value={purity} onChange={setPurity} presets={PRESETS} /></Field>
      </div>
      <MoneyFields m={m} />
      <Field label="Note (optional)"><Text label="Note" value={note} onChange={setNote} placeholder="e.g. 999 bar" /></Field>
    </FormBody>
  );
}

export const PurePurchaseForm = (p: FormProps) => <TradeForm kind="purchase" {...p} />;
export const PureSellForm = (p: FormProps) => <TradeForm kind="sell" {...p} />;

export function PureIssueForm({ editing, onDone }: FormProps) {
  const { saveEntry, stocksWithout } = useSilverBook();
  const [kind, setKind] = useState<"issue" | "return">(editing?.kind === "return" ? "return" : "issue");
  const [party, setParty] = useState(editing?.party ?? "");
  const [date, setDate] = useState(editing?.date ?? todayISO());
  const [weight, setWeight] = useState(editing ? String(editing.weight) : "");
  const [purity, setPurity] = useState(String(editing?.purity ?? 999));
  const [note, setNote] = useState(editing?.note ?? "");
  const w = r3(Number(weight) || 0);
  const p = toPurity(purity);
  const before = stocksWithout(editing?.id).pure.weight;
  const after = before + (kind === "return" ? w : -w);

  function save() {
    if (!party) return "Choose the karigar.";
    if (w <= 0) return "Enter the weight.";
    if (p <= 0 || p > 1000) return "Enter a purity between 1 and 1000.";
    if (after < -EPS) return `Only ${fmtW(before)} of pure silver is in stock.`;
    const err = saveEntry({ ...identity(editing), section: "pure", kind, date, party, weight: w, purity: p, note: note.trim(), ...noMoney });
    if (err) return err;
    toast.success(editing ? "Issue entry updated" : kind === "issue" ? `${fmtW(w)} issued to ${party}` : `${fmtW(w)} returned by ${party}`);
    onDone();
    return null;
  }

  return (
    <FormBody onSave={save} summary={[["Pure silver stock now", fmtW(before)], ["Stock after", fmtW(after)]]}>
      <GiveOrReturn value={kind} onChange={setKind} />
      <WhoWhen kind={kind} label="Karigar" party={party} onParty={setParty} date={date} onDate={setDate} />
      <div className="grid grid-cols-[150px_minmax(0,1fr)] gap-3">
        <Field label="Weight (g)"><Num label="Weight" value={weight} onChange={setWeight} autoFocus /></Field>
        <Field label="Purity"><PurityPick value={purity} onChange={setPurity} presets={PRESETS} /></Field>
      </div>
      <Field label="Note (optional)"><Text label="Note" value={note} onChange={setNote} placeholder="e.g. Necklace order #1530" /></Field>
    </FormBody>
  );
}
