import { useState } from "react";
import { Diamond } from "lucide-react";
import { todayISO } from "@/lib/utils";
import { DateField, PartyPicker } from "@/modules/gold/components/fields";
import { Field, FormBody, FormModal, Num, Text, Toggle } from "@/modules/gold/book/forms/parts";
import { fmtINR } from "@/modules/gold/lib/goldCalc";
import { Dropdown } from "@/modules/stock/book/StockForm";

export type TxKind = "purchase" | "issue";
export interface Tx { id: string; date: string; weight: number; price?: number; vendor?: string; issuedTo?: string; comment?: string }
/** What the panel is for: a new transaction, or editing one row of a quality. */
export type TxTarget = { mode: "add"; quality: string } | { mode: "edit"; kind: TxKind; quality: string; tx: Tx };

const str = (n?: number) => (n ? String(n) : "");
const num = (s: string) => Number(s) || 0;

export default function DiamondTxForm({ target, qualities, stockOf, onClose, onSave }: {
  target: TxTarget | null;
  qualities: string[];
  /** Carats in stock for a quality, not counting the row being edited. */
  stockOf: (quality: string, exceptIssueId?: string) => number;
  onClose: () => void;
  onSave: (kind: TxKind, quality: string, tx: Tx, before?: { kind: TxKind; quality: string }) => void;
}) {
  return (
    <FormModal open={target !== null} onClose={onClose} icon={<Diamond className="h-5 w-5" />} tone="bg-sky-50"
      title={target?.mode === "edit" ? `Edit ${target.kind === "purchase" ? "purchase" : "issue"}` : "Add diamond transaction"}
      subtitle="Loose diamonds bought from a vendor, or given to a karigar"
      saveLabel={target?.mode === "edit" ? "Save changes" : "Add transaction"}>
      {target && <Body key={target.mode === "edit" ? target.tx.id : "new"} target={target} qualities={qualities} stockOf={stockOf} onSave={(...a) => { onSave(...a); onClose(); }} />}
    </FormModal>
  );
}

function Body({ target, qualities, stockOf, onSave }: { target: TxTarget; qualities: string[]; stockOf: (q: string, except?: string) => number; onSave: (kind: TxKind, quality: string, tx: Tx, before?: { kind: TxKind; quality: string }) => void }) {
  const t = target.mode === "edit" ? target.tx : null;
  const [kind, setKind] = useState<TxKind>(target.mode === "edit" ? target.kind : "purchase");
  const [quality, setQuality] = useState(target.quality);
  const [date, setDate] = useState(t?.date ?? todayISO());
  const [weight, setWeight] = useState(str(t?.weight));
  const [price, setPrice] = useState(str(t?.price));
  const [vendor, setVendor] = useState(t?.vendor ?? "");
  const [issuedTo, setIssuedTo] = useState(t?.issuedTo ?? "");
  const [comment, setComment] = useState(t?.comment ?? "");
  const available = stockOf(quality, kind === "issue" && t && target.mode === "edit" && target.quality === quality ? t.id : undefined);

  function save(): string | null {
    if (!quality) return "Choose the quality.";
    if (!date || date > todayISO()) return "Choose a date up to today.";
    if (num(weight) <= 0) return "Enter the weight in carats.";
    if (kind === "purchase" && num(price) <= 0) return "Enter the total price.";
    if (kind === "issue") {
      if (!issuedTo) return "Choose the karigar.";
      if (num(weight) > available + 1e-9) return `Only ${available.toFixed(3)} ct of ${quality} is in stock.`;
    }
    const tx: Tx = kind === "purchase"
      ? { id: t?.id ?? `tx-${Date.now()}`, date, weight: num(weight), price: num(price), vendor }
      : { id: t?.id ?? `tx-${Date.now()}`, date, weight: num(weight), issuedTo, comment: comment.trim() };
    onSave(kind, quality, tx, target.mode === "edit" ? { kind: target.kind, quality: target.quality } : undefined);
    return null;
  }

  const rate = num(weight) > 0 ? num(price) / num(weight) : 0;
  return (
    <FormBody onSave={save} summary={kind === "purchase" ? [["Rate", rate ? `${fmtINR(rate)} / ct` : "—"], ["Total", num(price) ? fmtINR(num(price)) : "—"]] : [["In stock", `${available.toFixed(3)} ct`], ["After issue", `${Math.max(0, available - num(weight)).toFixed(3)} ct`]]}>
      {target.mode === "add" && (
        <Field label="Type">
          <Toggle<TxKind> value={kind} onChange={setKind} options={[{ value: "purchase", label: "Purchase (from vendor)" }, { value: "issue", label: "Issue (to karigar)" }]} />
        </Field>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Quality"><Dropdown label="Quality" value={quality} onChange={setQuality} options={qualities} placeholder="Select quality" /></Field>
        <Field label="Date"><DateField value={date} onChange={setDate} max={todayISO()} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Weight (ct)"><Num label="Weight" value={weight} onChange={setWeight} autoFocus /></Field>
        {kind === "purchase" && <Field label="Total price (₹)"><Num label="Total price" placeholder="0" value={price} onChange={setPrice} /></Field>}
      </div>
      {kind === "purchase"
        ? <Field label="Vendor (optional)"><PartyPicker value={vendor} onChange={setVendor} entryType="Purchase" only="vendor" /></Field>
        : <>
            <Field label="Issued to"><PartyPicker value={issuedTo} onChange={setIssuedTo} entryType="Issue" only="karigar" /></Field>
            <Field label="Comment (optional)"><Text label="Comment" value={comment} onChange={setComment} placeholder="e.g. Order 2012" /></Field>
          </>}
    </FormBody>
  );
}
