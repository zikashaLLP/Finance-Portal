import { useState } from "react";
import { X } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { cn, todayISO } from "@/lib/utils";
import { useGoldStore } from "../../store/GoldStore";
import { boardRatePerGram, fmtINR, normalizePurity } from "../../lib/goldCalc";
import { DateField, INPUT_CLS, LABEL_CLS, PartyPicker } from "../../components/fields";
import { useGoldBook } from "../GoldBook";
import { cleanPhone, knownPhone, partyTypeOf } from "../contacts";
import { GST, type BookEntry, type OldStock, type PartyType, type Payment } from "../model";

const FORM_ID = "gold-book-form";

/** `stock`: the old gold stock to start with, when the form is opened from a stock card. */
export interface FormProps { editing: BookEntry | null; onDone: () => void; stock?: OldStock }

/** Side panel from the right: the form body mounts when it opens, so it always starts fresh. */
export function FormModal({ open, onClose, icon, tone, title, subtitle, saveLabel, children }: {
  open: boolean; onClose: () => void; icon: React.ReactNode; tone: string; title: string; subtitle: string; saveLabel: string; children: React.ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <SheetContent side="right" className="p-0 gap-0 w-full sm:max-w-[620px] flex flex-col bg-card border-l border-border [&>button]:hidden">
        <div className={cn("px-6 pt-5 pb-4 shrink-0", tone)}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl flex items-center justify-center bg-white/80 text-foreground shrink-0">{icon}</div>
              <div>
                <SheetTitle className="text-[15px] font-semibold leading-tight text-foreground">{title}</SheetTitle>
                <SheetDescription className="mt-1 text-[11px] text-muted-foreground">{subtitle}</SheetDescription>
              </div>
            </div>
            <button type="button" aria-label="Close" onClick={onClose} className="h-7 w-7 rounded-full flex items-center justify-center text-muted-foreground hover:bg-black/10 transition-colors mt-0.5 shrink-0">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="flex-1 min-h-0 flex flex-col">{children}</div>
        <div className="px-6 py-3.5 border-t border-border flex items-center justify-end gap-2.5 bg-card shrink-0">
          <button type="button" onClick={onClose} className="h-9 px-4 rounded-[10px] border border-border text-sm font-medium hover:bg-muted">Cancel</button>
          <button type="submit" form={FORM_ID} className="h-9 px-5 rounded-[10px] bg-foreground text-background text-sm font-semibold hover:bg-foreground/90">{saveLabel}</button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** `onSave` returns an error to show, or null when saved. */
export function FormBody({ onSave, summary, children }: { onSave: () => string | null; summary?: [string, string][]; children: React.ReactNode }) {
  const [error, setError] = useState<string | null>(null);
  const clear = () => setError(null); // any change makes the last error out of date
  return (
    <form id={FORM_ID} noValidate onInput={clear} onClick={clear} onSubmit={(e) => { e.preventDefault(); setError(onSave()); }} className="flex flex-col flex-1 min-h-0">
      <div className="flex-1 min-h-0 px-6 py-4 space-y-4 overflow-y-auto">{children}</div>
      {(summary || error) && (
        <div className="px-6 py-3 border-t border-border space-y-2">
          {summary && (
            <dl className="grid gap-3" style={{ gridTemplateColumns: `repeat(${summary.length}, minmax(0, 1fr))` }}>
              {summary.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[11px] text-muted-foreground">{k}</dt>
                  <dd className="text-sm font-semibold tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
          )}
          {error && <p role="alert" className="text-xs font-medium text-red-600">{error}</p>}
        </div>
      )}
    </form>
  );
}

export function Field({ label, hint, className, children }: { label: string; hint?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <p className={LABEL_CLS}>{label}</p>
      {children}
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Num({ value, onChange, label, placeholder = "0.000", autoFocus, className }: {
  value: string; onChange: (v: string) => void; label: string; placeholder?: string; autoFocus?: boolean; className?: string;
}) {
  return (
    <input type="number" inputMode="decimal" step="any" min="0" aria-label={label} placeholder={placeholder} autoFocus={autoFocus}
      value={value} onChange={(e) => onChange(e.target.value)} className={cn(INPUT_CLS, className)} />
  );
}

export function Text({ value, onChange, label, placeholder }: { value: string; onChange: (v: string) => void; label: string; placeholder?: string }) {
  return <input aria-label={label} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} className={INPUT_CLS} />;
}

export function Toggle<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex gap-1 p-1 bg-muted rounded-lg h-10">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className={cn("flex-1 rounded-md text-sm font-medium px-2 whitespace-nowrap transition-colors",
            value === o.value ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

const KARAT: Record<number, string> = { 999: "24K", 995: "24K", 916: "22K", 750: "18K", 585: "14K" };

export function PurityPick({ value, onChange, presets }: { value: string; onChange: (v: string) => void; presets: number[] }) {
  const custom = !presets.some((p) => String(p) === value);
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {presets.map((p) => {
        const on = String(p) === value;
        return (
          <button key={p} type="button" aria-pressed={on} onClick={() => onChange(String(p))}
            className={cn("h-10 px-3 rounded-lg border text-sm font-semibold tabular-nums leading-none transition-colors",
              on ? "bg-foreground text-background border-foreground" : "bg-background border-border hover:bg-muted")}>
            {p}<span className={cn("block text-[10px] font-medium mt-0.5", on ? "text-background/70" : "text-muted-foreground")}>{KARAT[p]}</span>
          </button>
        );
      })}
      <Num label="Other purity" placeholder="Other" value={custom ? value : ""} onChange={onChange} className={cn("w-24", custom && value && "border-foreground")} />
    </div>
  );
}

export const toPurity = (v: string) => normalizePurity(Number(v));

/** Who the gold was bought from or sold to (a vendor or a client), with their mobile number (filled in when it is known).
 *  `startType`: vendor or client for a new entry. */
export function useCustomer(editing: BookEntry | null, startType: PartyType, phoneNeeded = false) {
  const { entries } = useGoldBook();
  const [partyType, setType] = useState<PartyType>((editing && partyTypeOf(editing)) ?? startType);
  const [party, setName] = useState(editing?.party ?? "");
  const [typed, setTyped] = useState<string | null>(editing?.phone ?? null);
  const phone = typed ?? knownPhone(party, entries);
  return {
    party, phone, phoneNeeded, setPhone: setTyped, partyType,
    /* a name from the other list doesn't fit any more */
    setPartyType: (t: PartyType) => { if (t !== partyType) { setType(t); setName(""); setTyped(null); } },
    /* a number typed for one customer must not stay on for the next */
    setParty: (name: string) => { if (party && name !== party) setTyped(null); setName(name); },
    clean: cleanPhone(phone),
    phoneProblem: () => {
      if (!phone.trim()) return phoneNeeded ? "Enter the customer's mobile number." : null;
      if (cleanPhone(phone).length === 10) return null;
      return phoneNeeded ? "Enter a 10-digit mobile number." : "Enter a 10-digit mobile number, or leave it empty.";
    },
  };
}
type Customer = ReturnType<typeof useCustomer>;

/** Vendor or client, then the name, mobile and date: the top of every purchase and sale. */
export function CustomerRow({ kind, label, c, date, onDate }: { kind: "purchase" | "sell"; label: string; c: Customer; date: string; onDate: (v: string) => void }) {
  return (
    <>
      <div className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,2fr)] gap-3">
        <Field label={kind === "purchase" ? "Source of purchase" : "Selling to"}>
          <Toggle<PartyType> value={c.partyType} onChange={c.setPartyType} options={[{ value: "vendor", label: "Vendor" }, { value: "client", label: "Client" }]} />
        </Field>
      </div>
      <div className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)] gap-3">
        <Field label={label}><PartyPicker value={c.party} onChange={c.setParty} entryType={kind === "purchase" ? "Purchase" : "Sale"} only={c.partyType} /></Field>
        <Field label={c.phoneNeeded ? "Mobile" : "Mobile (optional)"}>
          <input type="tel" inputMode="tel" aria-label="Mobile number" placeholder="10 digits" maxLength={16} value={c.phone} onChange={(e) => c.setPhone(e.target.value)} className={INPUT_CLS} />
        </Field>
        <Field label="Date"><DateField value={date} onChange={onDate} max={todayISO()} /></Field>
      </div>
    </>
  );
}

/** Karigar + date, at the top of the issue and melting forms. */
export function WhoWhen({ kind, label, party, onParty, date, onDate }: {
  kind: "issue" | "return"; label: string; party: string; onParty: (v: string) => void; date: string; onDate: (v: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Field label={label}><PartyPicker value={party} onChange={onParty} entryType={kind === "issue" ? "Issue" : "Receive"} /></Field>
      <Field label="Date"><DateField value={date} onChange={onDate} max={todayISO()} /></Field>
    </div>
  );
}

/** What was typed: the rate or the amount. Null means "use the header gold rate". */
export type Typed = { by: "rate" | "amount"; text: string } | null;

export function typedFrom(e: BookEntry | null): Typed {
  if (!e) return null;
  return Math.round(e.weight * e.rate) === e.amount ? { by: "rate", text: String(e.rate) } : { by: "amount", text: String(e.amount) };
}

export function calcMoney(typed: Typed, weight: number, board: number, payment: Payment) {
  const n = Number(typed?.text) || 0;
  const amount = Math.round(!typed ? board : typed.by === "rate" ? n * weight : n);
  const rate = typed?.by === "rate" ? n : weight > 0 ? Math.round((amount / weight) * 100) / 100 : 0;
  const gst = payment === "RTGS" ? Math.round(amount * GST) : 0;
  return { amount, rate, gst, total: amount + gst };
}

/** Rate, amount and GST. Type either the rate or the amount; until then the header rate board is used. */
export function useMoney(kind: "purchase" | "sell", weight: number, boardAmount: (payment: Payment) => number, editing: BookEntry | null) {
  const [payment, setPayment] = useState<Payment>(editing?.payment ?? "Cash");
  const [typed, setTyped] = useState<Typed>(() => typedFrom(editing));
  const board = weight > 0 ? boardAmount(payment) : 0;
  return { kind, payment, setPayment, typed, setTyped, board, ...calcMoney(typed, weight, board, payment) };
}
export type Money = ReturnType<typeof useMoney>;

/** ₹ per gram from the header rate board. */
export function useBoardRate(kind: "purchase" | "sell") {
  const { rates } = useGoldStore();
  return (purity: number, payment: Payment) => (purity > 0 ? boardRatePerGram(rates, kind === "purchase" ? "Purchase" : "Sale", payment, purity) : 0);
}

export function PaymentField({ value, onChange }: { value: Payment; onChange: (p: Payment) => void }) {
  return (
    <Field label="Payment" hint={value === "RTGS" ? "3% GST is added to the amount." : undefined}>
      <Toggle<Payment> value={value} onChange={onChange} options={[{ value: "Cash", label: "Cash" }, { value: "RTGS", label: "RTGS" }]} />
    </Field>
  );
}

export function RateAmount({ m }: { m: { typed: Typed; setTyped: (t: Typed) => void; rate: number; amount: number; board: number } }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Rate (₹ / g)">
          <Num label="Rate per gram" placeholder="0" value={m.typed?.by === "rate" ? m.typed.text : m.rate ? String(m.rate) : ""} onChange={(text) => m.setTyped({ by: "rate", text })} />
        </Field>
        <Field label="Amount (₹)">
          <Num label="Amount" placeholder="0" value={m.typed?.by === "amount" ? m.typed.text : m.amount ? String(m.amount) : ""} onChange={(text) => m.setTyped({ by: "amount", text })} />
        </Field>
      </div>
      {m.typed && m.board > 0 && m.amount !== Math.round(m.board) ? (
        <p className="text-[11px] text-muted-foreground -mt-2">
          At the header gold rate this is {fmtINR(m.board)}.{" "}
          <button type="button" onClick={() => m.setTyped(null)} className="underline text-foreground">Use it</button>
        </p>
      ) : !m.typed && m.board > 0 ? (
        <p className="text-[11px] text-muted-foreground -mt-2">Filled from the header gold rate. You can change it.</p>
      ) : null}
    </>
  );
}

export function MoneyFields({ m }: { m: Money }) {
  return <><PaymentField value={m.payment} onChange={m.setPayment} /><RateAmount m={m} /></>;
}

export const moneyPart = (m: Money) => ({ payment: m.payment, rate: m.rate, amount: m.amount, gst: m.gst });
export const noMoney = { rate: 0, amount: 0, gst: 0 };

/** Issue form: gold going to a karigar, or coming back. */
export function GiveOrReturn({ value, onChange }: { value: "issue" | "return"; onChange: (v: "issue" | "return") => void }) {
  return <Toggle value={value} onChange={onChange} options={[{ value: "issue", label: "Give to karigar" }, { value: "return", label: "Return from karigar" }]} />;
}

export const identity = (editing: BookEntry | null) => ({
  id: editing?.id ?? crypto.randomUUID(),
  createdAt: editing?.createdAt ?? new Date().toISOString(),
});
