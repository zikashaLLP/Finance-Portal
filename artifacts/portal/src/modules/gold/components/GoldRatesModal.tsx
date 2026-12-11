import { useEffect, useState } from "react";
import { Coins } from "lucide-react";
import { AppModal } from "@/shared/components/AppModal";
import { cn, todayISO } from "@/lib/utils";
import type { GoldRates, RateSet } from "../lib/goldCalc";

type Side = "buy" | "sell";
type FormSet = Record<keyof RateSet, string>;

const EMPTY: FormSet = { cash995: "", cash100: "", rtgs995: "", rtgs100: "" };
const toForm = (r?: RateSet): FormSet =>
  r ? { cash995: String(r.cash995 || ""), cash100: String(r.cash100 || ""), rtgs995: String(r.rtgs995 || ""), rtgs100: String(r.rtgs100 || "") } : { ...EMPTY };
const toSet = (f: FormSet): RateSet => ({
  cash995: Number(f.cash995) || 0, cash100: Number(f.cash100) || 0,
  rtgs995: Number(f.rtgs995) || 0, rtgs100: Number(f.rtgs100) || 0,
});

interface Props {
  open: boolean;
  onClose: () => void;
  current: GoldRates | null;
  onSave: (rates: GoldRates) => void;
}

function RateInput({ label, value, onChange, accent }: { label: string; value: string; onChange: (v: string) => void; accent: string }) {
  const perGram = Number(value) > 0 ? `₹${(Number(value) / 10).toLocaleString("en-IN", { maximumFractionDigits: 2 })} / g` : "";
  return (
    <div className="space-y-1">
      <label className={cn("text-xs font-semibold", accent)}>{label}</label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">₹</span>
        <input
          type="number" inputMode="decimal" min={0} value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="per 10 g"
          className="w-full h-10 pl-7 pr-3 rounded-lg border border-border bg-background text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-foreground/15"
        />
      </div>
      <p className="text-[11px] text-muted-foreground h-4 tabular-nums">{perGram}</p>
    </div>
  );
}

export function GoldRatesModal({ open, onClose, current, onSave }: Props) {
  const [side, setSide] = useState<Side>("buy");
  const [form, setForm] = useState<Record<Side, FormSet>>({ buy: { ...EMPTY }, sell: { ...EMPTY } });
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setSide("buy");
    setError("");
    setForm({ buy: toForm(current?.buy), sell: toForm(current?.sell) });
  }, [open, current]);

  const set = (key: keyof RateSet, v: string) =>
    setForm((f) => ({ ...f, [side]: { ...f[side], [key]: v } }));

  function handleSave() {
    const buy = toSet(form.buy);
    const sell = toSet(form.sell);
    if (!buy.cash995 && !buy.cash100) { setSide("buy"); setError("Enter at least one cash buying rate."); return; }
    if (!sell.cash995 && !sell.cash100) { setSide("sell"); setError("Enter at least one cash selling (Levali) rate."); return; }
    onSave({ date: todayISO(), updatedAt: new Date().toISOString(), buy, sell });
    onClose();
  }

  const f = form[side];
  const isBuy = side === "buy";

  return (
    <AppModal
      open={open}
      onClose={onClose}
      maxWidth="sm:max-w-[560px]"
      headerBg="bg-amber-50"
      icon={<div className="h-10 w-10 rounded-xl flex items-center justify-center bg-amber-100 text-amber-600"><Coins className="h-5 w-5" /></div>}
      title="Today's Gold Rates"
      subtitle="Per 10 grams · used to auto-fill rates on new entries"
      primaryLabel="Save rates"
      onPrimary={handleSave}
    >
      <div className="px-6 pt-4 pb-5 space-y-4">
        <div className="grid grid-cols-2 gap-1 p-1 bg-muted rounded-xl">
          {(["buy", "sell"] as Side[]).map((s) => (
            <button
              key={s}
              onClick={() => { setSide(s); setError(""); }}
              className={cn(
                "h-8 rounded-lg text-sm font-medium transition-colors",
                side === s ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {s === "buy" ? "Buying (Purchase)" : "Selling (Levali)"}
            </button>
          ))}
        </div>

        <div className={cn("rounded-xl border p-4", isBuy ? "bg-amber-50/50 border-amber-200" : "bg-emerald-50/50 border-emerald-200")}>
          <p className={cn("text-sm font-semibold", isBuy ? "text-amber-800" : "text-emerald-800")}>Cash</p>
          <p className="text-[11px] text-muted-foreground mb-3">{isBuy ? "Market rate when buying gold for cash" : "Selling rate for cash sales"}</p>
          <div className="grid grid-cols-2 gap-3">
            <RateInput label="99.5% purity" value={f.cash995} onChange={(v) => set("cash995", v)} accent={isBuy ? "text-amber-800" : "text-emerald-800"} />
            <RateInput label="100% purity"  value={f.cash100} onChange={(v) => set("cash100", v)} accent={isBuy ? "text-amber-800" : "text-emerald-800"} />
          </div>
        </div>

        <div className="rounded-xl border p-4 bg-sky-50/50 border-sky-200">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-sky-800">RTGS (bank transfer)</p>
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-sky-100 text-sky-700">+3% GST</span>
          </div>
          <p className="text-[11px] text-muted-foreground mb-3">Base rate excluding GST — 3% GST is added on the entry</p>
          <div className="grid grid-cols-2 gap-3">
            <RateInput label="99.5% purity" value={f.rtgs995} onChange={(v) => set("rtgs995", v)} accent="text-sky-800" />
            <RateInput label="100% purity"  value={f.rtgs100} onChange={(v) => set("rtgs100", v)} accent="text-sky-800" />
          </div>
        </div>

        {error && <p className="text-xs font-medium text-red-600">{error}</p>}
        {current && current.date !== todayISO() && (
          <p className="text-[11px] text-muted-foreground">Pre-filled with the last saved rates — change what moved today and save.</p>
        )}
      </div>
    </AppModal>
  );
}
