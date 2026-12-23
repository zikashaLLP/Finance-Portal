import { useState } from "react";
import { ShoppingBag } from "lucide-react";
import { todayISO } from "@/lib/utils";
import { DateField, PartyPicker } from "@/modules/gold/components/fields";
import { Field, FormBody, FormModal, Num, Text, Toggle } from "@/modules/gold/book/forms/parts";
import { fmtINR } from "@/modules/gold/lib/goldCalc";
import { Dropdown } from "@/modules/stock/book/StockForm";
import { activeQualities, useDiamondQualities } from "@/modules/settings/data/diamondQualities";
import type { DiamondKind, DiamondPurchase, PayMode } from "../data/diamondBook";

const PAY: PayMode[] = ["RTGS", "Cash", "Cheque", "UPI"];
const str = (n?: number) => (n ? String(n) : "");
const num = (s: string) => Number(s) || 0;

/** Side panel to add or edit a diamond purchase. `check` lets the page refuse a change that would leave stock below zero. */
export default function DiamondPurchaseForm({ open, editing, onClose, onSave, check }: {
  open: boolean; editing: DiamondPurchase | null; onClose: () => void;
  onSave: (p: DiamondPurchase) => void; check: (p: DiamondPurchase) => string | null;
}) {
  return (
    <FormModal open={open} onClose={onClose} icon={<ShoppingBag className="h-5 w-5" />} tone="bg-emerald-50"
      title={editing ? "Edit diamond purchase" : "New diamond purchase"} subtitle="Loose diamonds or solitaires bought from a vendor. Adds to stock of that quality."
      saveLabel={editing ? "Save changes" : "Add purchase"}>
      {open && <Body key={editing?.id ?? "new"} editing={editing} check={check} onSave={(p) => { onSave(p); onClose(); }} />}
    </FormModal>
  );
}

function Body({ editing, check, onSave }: { editing: DiamondPurchase | null; check: (p: DiamondPurchase) => string | null; onSave: (p: DiamondPurchase) => void }) {
  const qualities = useDiamondQualities();
  const [date, setDate] = useState(editing?.date ?? todayISO());
  const [vendor, setVendor] = useState(editing?.vendor ?? "");
  const [lot, setLot] = useState(editing?.lot ?? "");
  const [kind, setKind] = useState<DiamondKind>(editing?.kind ?? "Loose");
  const [quality, setQuality] = useState(editing?.quality ?? "");
  const [weight, setWeight] = useState(str(editing?.weight));
  const [rate, setRate] = useState(editing && editing.weight ? str(Math.round(editing.total / editing.weight)) : "");
  const [payment, setPayment] = useState<PayMode>(editing?.payment ?? "RTGS");
  const [comment, setComment] = useState(editing?.comment ?? "");

  const list = activeQualities(qualities, kind === "Solitaire" ? "Solitaire" : "Parcel");
  const options = quality && !list.includes(quality) ? [quality, ...list] : list;
  const total = Math.round(num(weight) * num(rate));

  function save(): string | null {
    if (!date || date > todayISO()) return "Choose a date up to today.";
    if (!vendor) return "Choose the vendor.";
    if (!quality) return "Choose the quality.";
    if (num(weight) <= 0) return "Enter the weight in carats.";
    if (num(rate) <= 0) return "Enter the rate per carat.";
    const p: DiamondPurchase = { id: editing?.id ?? `dp-${Date.now()}`, date, vendor, lot: lot.trim(), kind, quality, weight: num(weight), total, payment, comment: comment.trim() };
    const problem = check(p);
    if (problem) return problem;
    onSave(p);
    return null;
  }

  return (
    <FormBody onSave={save} summary={[["Rate", num(rate) ? `${fmtINR(num(rate))} / ct` : "—"], ["Total", total ? fmtINR(total) : "—"]]}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date"><DateField value={date} onChange={setDate} max={todayISO()} /></Field>
        <Field label="Lot / bill no. (optional)"><Text label="Lot" value={lot} onChange={setLot} placeholder="e.g. DB-120" /></Field>
      </div>
      <Field label="Vendor"><PartyPicker value={vendor} onChange={setVendor} entryType="Purchase" only="vendor" /></Field>
      <Field label="Diamond type">
        <Toggle<DiamondKind> value={kind} onChange={(k) => { setKind(k); setQuality(""); }} options={[{ value: "Loose", label: "Loose diamonds" }, { value: "Solitaire", label: "Solitaire" }]} />
      </Field>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Quality"><Dropdown label="Quality" value={quality} onChange={setQuality} options={options} placeholder={options.length ? "Select quality" : "None active in Settings"} /></Field>
        <Field label="Weight (ct)"><Num label="Weight" value={weight} onChange={setWeight} autoFocus /></Field>
        <Field label="Rate per ct (₹)"><Num label="Rate per ct" placeholder="0" value={rate} onChange={setRate} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Payment"><Dropdown label="Payment" value={payment} onChange={(v) => setPayment(v as PayMode)} options={PAY} placeholder="Payment" /></Field>
        <Field label="Comment (optional)"><Text label="Comment" value={comment} onChange={setComment} placeholder="e.g. certificate with bill" /></Field>
      </div>
    </FormBody>
  );
}
