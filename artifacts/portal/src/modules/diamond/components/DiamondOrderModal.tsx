import { useState } from "react";
import { ClipboardList } from "lucide-react";
import { todayISO } from "@/lib/utils";
import { DateField, PartyPicker } from "@/modules/gold/components/fields";
import { Field, FormBody, FormModal, Num, Text, Toggle } from "@/modules/gold/book/forms/parts";
import { fmtINR } from "@/modules/gold/lib/goldCalc";
import { Dropdown } from "@/modules/stock/book/StockForm";
import { activeQualities, useDiamondQualities } from "@/modules/settings/data/diamondQualities";

export type DiamondOrderType = "Loose Diamond" | "Solitaire";
export type OrderStatus = "pending" | "confirmed" | "in-progress" | "ready" | "delivered" | "completed";
export const STATUS_NAME: Record<OrderStatus, string> = { pending: "Pending", confirmed: "Confirmed", "in-progress": "In Progress", ready: "Ready", delivered: "Delivered", completed: "Completed" };

export interface DiamondOrderFormValues {
  clientName: string;
  diamondType: DiamondOrderType;
  quality: string;
  weightCt: number;
  perCaratRate: number;
  orderDate: string;
  targetDelivery: string | null;
  status: OrderStatus;
  specialInstructions: string;
  estimatedPrice: number;
}

const str = (n?: number | null) => (n ? String(n) : "");
const num = (s: string) => Number(s) || 0;

/** Side panel for a new order or for editing one. `editing` holds the order's current values. */
export default function DiamondOrderModal({ open, editing, orderNo, onClose, onSave, check }: {
  open: boolean; editing: (Partial<DiamondOrderFormValues> & { orderNo: number }) | null; orderNo: number;
  onClose: () => void; onSave: (order: DiamondOrderFormValues) => void;
  /** Extra rule from the page (e.g. enough stock); returns an error to show, or null. */
  check?: (order: DiamondOrderFormValues) => string | null;
}) {
  return (
    <FormModal open={open} onClose={onClose} icon={<ClipboardList className="h-5 w-5" />} tone="bg-violet-50"
      title={editing ? `Edit order ${editing.orderNo}` : "New diamond order"}
      subtitle={editing ? "Change the order or move it to the next status" : `Order ${orderNo} · a client's diamond order`}
      saveLabel={editing ? "Save changes" : "Create order"}>
      {open && <Body key={editing?.orderNo ?? "new"} editing={editing} check={check} onSave={(o) => { onSave(o); onClose(); }} />}
    </FormModal>
  );
}

function Body({ editing, onSave, check }: { editing: Partial<DiamondOrderFormValues> | null; onSave: (o: DiamondOrderFormValues) => void; check?: (o: DiamondOrderFormValues) => string | null }) {
  const qualities = useDiamondQualities();
  const [client, setClient] = useState(editing?.clientName ?? "");
  const [type, setType] = useState<DiamondOrderType>(editing?.diamondType ?? "Loose Diamond");
  const [quality, setQuality] = useState(editing?.quality ?? "");
  const [weight, setWeight] = useState(str(editing?.weightCt));
  const [rate, setRate] = useState(str(editing?.perCaratRate));
  const [orderDate, setOrderDate] = useState(editing?.orderDate ?? todayISO());
  const [target, setTarget] = useState(editing?.targetDelivery ?? "");
  const [status, setStatus] = useState<OrderStatus>(editing?.status ?? "pending");
  const [notes, setNotes] = useState(editing?.specialInstructions ?? "");

  const list = activeQualities(qualities, type === "Solitaire" ? "Solitaire" : "Parcel");
  /* an older order may use a quality that is now turned off: keep it choosable */
  const options = quality && !list.includes(quality) ? [quality, ...list] : list;
  const estimate = num(weight) * num(rate);

  function save(): string | null {
    if (!client) return "Choose the client.";
    if (!quality) return "Choose the quality.";
    if (num(weight) <= 0) return "Enter the diamond weight.";
    if (!orderDate) return "Choose the order date.";
    if (target && target < orderDate) return "Target delivery can't be before the order date.";
    const order: DiamondOrderFormValues = { clientName: client, diamondType: type, quality, weightCt: num(weight), perCaratRate: num(rate), orderDate, targetDelivery: target || null, status, specialInstructions: notes.trim(), estimatedPrice: estimate };
    const problem = check?.(order);
    if (problem) return problem;
    onSave(order);
    return null;
  }

  return (
    <FormBody onSave={save} summary={[["Estimated price", estimate ? fmtINR(estimate) : "—"]]}>
      <Field label="Client"><PartyPicker value={client} onChange={setClient} entryType="Sale" only="client" /></Field>
      <Field label="Diamond type">
        <Toggle<DiamondOrderType> value={type} onChange={(t) => { setType(t); setQuality(""); }} options={[{ value: "Loose Diamond", label: "Loose diamond" }, { value: "Solitaire", label: "Solitaire" }]} />
      </Field>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Quality"><Dropdown label="Quality" value={quality} onChange={setQuality} options={options} placeholder={options.length ? "Select quality" : "None active in Settings"} /></Field>
        <Field label="Weight (ct)"><Num label="Weight" value={weight} onChange={setWeight} /></Field>
        <Field label="Rate per ct (₹, optional)"><Num label="Rate per ct" placeholder="0" value={rate} onChange={setRate} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Order date"><DateField value={orderDate} onChange={setOrderDate} max={todayISO()} /></Field>
        <Field label="Target delivery (optional)"><DateField value={target} onChange={setTarget} /></Field>
      </div>
      <Field label="Status"><Dropdown label="Status" value={status} onChange={(v) => setStatus(v as OrderStatus)} options={Object.keys(STATUS_NAME)} names={STATUS_NAME} placeholder="Status" /></Field>
      <Field label="Special instructions (optional)"><Text label="Special instructions" value={notes} onChange={setNotes} placeholder="e.g. matching pair, certificate needed" /></Field>
    </FormBody>
  );
}
