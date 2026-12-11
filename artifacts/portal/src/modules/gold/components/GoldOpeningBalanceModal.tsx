import { useEffect, useState } from "react";
import { AlertTriangle, Scale } from "lucide-react";
import { toast } from "sonner";
import { AppModal } from "@/shared/components/AppModal";
import { cn, formatDate, todayISO } from "@/lib/utils";
import { useGoldStore } from "../store/GoldStore";
import { GOLD_TYPES, fmtW, normalizePurity, type GoldType } from "../lib/goldCalc";
import { DateField, PurityChips, INPUT_CLS, LABEL_CLS } from "./fields";

interface Props {
  open: boolean;
  onClose: () => void;
  defaultGoldType: GoldType;
  lockGoldType?: boolean;
}

/** Sets the starting stock of a gold type. Entries before this date are ignored in balances. */
export function GoldOpeningBalanceModal({ open, onClose, defaultGoldType, lockGoldType }: Props) {
  const { openings, entries, setOpening, lots } = useGoldStore();
  const openingLot = lots.find((l) => l.isOpening);
  const [goldType, setGoldType] = useState<GoldType>(defaultGoldType);
  const [date, setDate] = useState(todayISO());
  const [weight, setWeight] = useState("");
  const [purity, setPurity] = useState("999");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [showErrors, setShowErrors] = useState(false);

  /* load the current opening for the chosen type */
  useEffect(() => {
    if (!open) return;
    setGoldType(defaultGoldType);
    setShowErrors(false);
  }, [open, defaultGoldType]);

  useEffect(() => {
    if (!open) return;
    const cur = openings[goldType];
    setDate(cur?.date ?? todayISO());
    setWeight(cur ? String(cur.weight) : "");
    setPurity(cur ? String(cur.purity) : "999");
    setAmount(cur?.amount ? String(cur.amount) : "");
    setDescription(cur?.description ?? "Opening stock");
  }, [open, goldType, openings]);

  const current = openings[goldType];
  const w = Number(weight);
  const p = normalizePurity(Number(purity));
  const ignored = entries.filter((e) => e.goldType === goldType && e.date < date).length;
  const invalid = !(w >= 0) || weight === "" || p <= 0 || p > 1000;

  function save() {
    setShowErrors(true);
    if (invalid) return;
    const amt = Number(amount) || 0;
    setOpening({
      goldType, date, weight: w, purity: p,
      rate: w > 0 && amt ? Math.round((amt / w) * 100) / 100 : 0, amount: amt,
      description: description.trim(), setAt: new Date().toISOString(),
    });
    toast.success(`${goldType} opening balance set to ${fmtW(w)}`);
    onClose();
  }

  return (
    <AppModal
      open={open}
      onClose={onClose}
      maxWidth="sm:max-w-[520px]"
      headerBg="bg-amber-50"
      icon={<div className="h-10 w-10 rounded-xl flex items-center justify-center bg-amber-100 text-amber-600"><Scale className="h-5 w-5" /></div>}
      title="Opening balance"
      subtitle="Starting stock for a gold type — balances are counted from this date"
      primaryLabel="Save opening balance"
      onPrimary={save}
    >
      <div className="px-6 pt-4 pb-5 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className={LABEL_CLS}>Gold type</label>
            <select disabled={lockGoldType} value={goldType} onChange={(e) => setGoldType(e.target.value as GoldType)} className={INPUT_CLS}>
              {GOLD_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className={LABEL_CLS}>As of date</label>
            <DateField value={date} onChange={setDate} max={todayISO()} />
          </div>
        </div>

        {current && (
          <p className="text-[11px] text-muted-foreground">
            Current: <span className="font-semibold text-foreground">{fmtW(current.weight)}</span> as of {formatDate(current.date)}. Saving replaces it.
          </p>
        )}

        <div className="grid grid-cols-[120px_1fr] gap-3 items-start">
          <div className="space-y-1.5">
            <label className={LABEL_CLS}>Weight (g)</label>
            <input type="number" inputMode="decimal" step="0.001" placeholder="0.000" value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className={cn(INPUT_CLS, showErrors && weight === "" && "border-red-400 ring-2 ring-red-100")} />
          </div>
          <div className="space-y-1.5">
            <label className={LABEL_CLS}>Purity</label>
            <PurityChips value={purity} onChange={setPurity} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className={LABEL_CLS}>Value (₹) <span className="font-normal text-muted-foreground">(optional)</span></label>
            <input type="number" inputMode="decimal" placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value)} className={INPUT_CLS} />
          </div>
          <div className="space-y-1.5">
            <label className={LABEL_CLS}>Description</label>
            <input value={description} onChange={(e) => setDescription(e.target.value)} className={INPUT_CLS} />
          </div>
        </div>

        {ignored > 0 && (
          <p className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900">
            <AlertTriangle className="h-3.5 w-3.5 mt-px shrink-0" />
            {ignored} existing {goldType} {ignored === 1 ? "entry is" : "entries are"} dated before {formatDate(date)} and will no longer count towards stock.
          </p>
        )}
        {goldType === "Old Gold" && openingLot?.usedBy && (
          <p className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900">
            <AlertTriangle className="h-3.5 w-3.5 mt-px shrink-0" />
            The opening box was already {openingLot.status.toLowerCase()} on {formatDate(openingLot.usedBy.kind === "melt" ? openingLot.usedBy.melt.date : openingLot.usedBy.entry.date)}.
            Changing its weight now will make the box and the stock disagree — undo that first if the opening was wrong.
          </p>
        )}
      </div>
    </AppModal>
  );
}
