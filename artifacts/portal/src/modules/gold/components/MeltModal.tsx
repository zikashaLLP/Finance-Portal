import { useEffect, useMemo, useState } from "react";
import { Flame, AlertTriangle, X, FlaskConical } from "lucide-react";
import { toast } from "sonner";
import { AppModal } from "@/shared/components/AppModal";
import { cn, formatDate, todayISO } from "@/lib/utils";
import { CURRENT_USER, useGoldStore } from "../store/GoldStore";
import { fmtW, mixPurityLabel, normalizePurity } from "../lib/goldCalc";
import { DateField, INPUT_CLS, LABEL_CLS, PurityChips } from "./fields";

/** Loss above this share of the fine gold that went in needs a confirmation. */
const HIGH_LOSS = 0.03;

export function MeltModal({ open, onClose, lotIds, onDone }: {
  open: boolean;
  onClose: () => void;
  lotIds: string[];
  onDone?: () => void;
}) {
  const { lots, addMelt, stock } = useGoldStore();
  const [ids, setIds] = useState<string[]>([]);
  const [date, setDate] = useState(todayISO());
  const [weight, setWeight] = useState("");
  const [purity, setPurity] = useState("999");
  const [note, setNote] = useState("");
  const [okLoss, setOkLoss] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  useEffect(() => {
    if (!open) return;
    setIds(lotIds); setDate(todayISO()); setWeight(""); setPurity("999"); setNote(""); setOkLoss(false); setShowErrors(false);
  }, [open, lotIds]);

  const chosen = useMemo(() => lots.filter((l) => ids.includes(l.id) && l.status === "In Box"), [lots, ids]);
  const inW = chosen.reduce((s, l) => s + l.weight, 0);
  const inFine = chosen.reduce((s, l) => s + l.fine, 0);
  const outW = Number(weight) || 0;
  const outP = normalizePurity(Number(purity));
  const outFine = (outW * outP) / 1000;
  const loss = inFine - outFine;
  const lossPct = inFine > 0 ? loss / inFine : 0;
  const latestLot = chosen.reduce((d, l) => (l.date > d ? l.date : d), "");
  const untested = chosen.filter((l) => l.purityState === "Estimated");

  const errors = {
    lots: chosen.length === 0,
    weight: outW <= 0,
    purity: outP <= 0 || outP > 1000,
    tooMuch: outW > 0 && outFine > inFine + 0.0005,
    date: !!latestLot && date < latestLot,
  };
  const invalid = Object.values(errors).some(Boolean);
  const highLoss = !errors.tooMuch && outW > 0 && lossPct > HIGH_LOSS;
  const err = (b: boolean) => showErrors && b;

  function save() {
    setShowErrors(true);
    if (invalid || (highLoss && !okLoss)) return;
    addMelt({
      id: crypto.randomUUID(), date, createdAt: new Date().toISOString(),
      lotIds: chosen.map((l) => l.id),
      inputWeight: Math.round(inW * 1000) / 1000, inputFine: inFine,
      outputWeight: outW, outputPurity: outP, note: note.trim(), by: CURRENT_USER,
    });
    toast.success(`Melted ${chosen.length} lot${chosen.length > 1 ? "s" : ""} → ${fmtW(outW)} Pure Gold`, {
      description: `Loss ${fmtW(loss)} fine (${(lossPct * 100).toFixed(2)}%)`,
    });
    onDone?.();
    onClose();
  }

  return (
    <AppModal
      open={open}
      onClose={onClose}
      maxWidth="sm:max-w-[600px]"
      headerBg="bg-violet-50"
      icon={<div className="h-10 w-10 rounded-xl flex items-center justify-center bg-violet-100 text-violet-600"><Flame className="h-5 w-5" /></div>}
      title="Melt old gold"
      subtitle="Lots leave the box · the pure gold you get back is added to Pure Gold stock"
      primaryLabel="Save melt"
      onPrimary={save}
    >
      <div className="px-6 pt-4 pb-5 space-y-4 max-h-[70vh] overflow-y-auto">
        {/* lots going in */}
        <div className="space-y-1.5">
          <label className={LABEL_CLS}>Lots going in</label>
          <div className="rounded-xl border border-border divide-y divide-border">
            {chosen.map((l) => (
              <div key={l.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                <span className="font-mono text-xs w-[92px] shrink-0">{l.lotNo}</span>
                <span className="flex-1 min-w-0 truncate text-muted-foreground">{l.description || l.party}</span>
                <span className="tabular-nums">{fmtW(l.weight)}</span>
                <span className="text-[11px] text-muted-foreground w-[72px] text-right">{mixPurityLabel(l.lines)}</span>
                <button type="button" title="Remove" onClick={() => setIds((x) => x.filter((i) => i !== l.id))}
                  className="h-6 w-6 flex items-center justify-center rounded text-muted-foreground hover:text-red-600 hover:bg-red-50">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            {chosen.length === 0 && <p className="px-3 py-3 text-xs text-red-600">No lots selected — tick lots in the box first.</p>}
            <div className="flex items-center justify-between px-3 py-2 bg-muted/40 text-xs font-semibold tabular-nums">
              <span>{chosen.length} lot{chosen.length === 1 ? "" : "s"}</span>
              <span>{fmtW(inW)} · fine {fmtW(inFine)}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className={LABEL_CLS}>Melt date</label>
            <DateField value={date} onChange={setDate} max={todayISO()} />
            {err(errors.date) && <p className="text-[11px] text-red-600">Can't be before the newest lot ({formatDate(latestLot)}).</p>}
          </div>
          <div className="space-y-1.5">
            <label className={LABEL_CLS}>Pure gold received (g)</label>
            <input autoFocus type="number" inputMode="decimal" step="0.001" placeholder="0.000" value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className={cn(INPUT_CLS, err(errors.weight || errors.tooMuch) && "border-red-400 ring-2 ring-red-100")} />
            {err(errors.weight) && <p className="text-[11px] text-red-600">Enter the weight you got back.</p>}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className={LABEL_CLS}>Purity of the melted gold</label>
          <PurityChips value={purity} onChange={setPurity} />
        </div>

        <div className="space-y-1.5">
          <label className={LABEL_CLS}>Note <span className="font-normal text-muted-foreground">(optional)</span></label>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Refinery batch #12" className={INPUT_CLS} />
        </div>

        {errors.tooMuch && (
          <p className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
            Pure gold out ({fmtW(outFine)} fine) can't be more than the fine gold that went in ({fmtW(inFine)}). Check the weight or purity.
            {untested.length > 0 && " If a lot was purer than estimated, record its touch test first."}
          </p>
        )}
        {untested.length > 0 && !errors.tooMuch && (
          <p className="flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs text-sky-900">
            <FlaskConical className="h-3.5 w-3.5 mt-0.5 shrink-0" />
            <span>{untested.map((l) => l.lotNo).join(", ")} {untested.length > 1 ? "have" : "has"} only an estimated purity, so the fine gold in and the loss are approximate.</span>
          </p>
        )}
        {highLoss && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 space-y-1.5">
            <p className="flex items-start gap-2 text-xs font-medium text-amber-900">
              <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
              Melting loss is {(lossPct * 100).toFixed(2)}% — higher than the usual {HIGH_LOSS * 100}%.
            </p>
            <label className="flex items-center gap-2 text-xs text-amber-900 cursor-pointer pl-5">
              <input type="checkbox" checked={okLoss} onChange={(e) => setOkLoss(e.target.checked)} className="accent-amber-600" />
              The weight is correct
            </label>
          </div>
        )}
        {showErrors && highLoss && !okLoss && <p className="text-[11px] font-medium text-red-600">Confirm the warning above to save.</p>}

        <div className="rounded-xl bg-foreground text-background px-4 py-3 grid grid-cols-4 gap-3">
          <Stat label="Fine in" value={fmtW(inFine)} />
          <Stat label="Fine out" value={fmtW(outFine)} />
          <Stat label="Loss" value={outW > 0 ? fmtW(loss) : "—"} sub={outW > 0 ? `${(lossPct * 100).toFixed(2)}%` : undefined} danger={errors.tooMuch || highLoss} />
          <Stat label="Pure Gold after" value={fmtW(stock["Pure Gold"].weight + outW)} />
        </div>
      </div>
    </AppModal>
  );
}

function Stat({ label, value, sub, danger }: { label: string; value: string; sub?: string; danger?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] uppercase tracking-wide text-background/60 truncate">{label}</p>
      <p className={cn("text-sm font-bold tabular-nums truncate", danger && "text-amber-300")}>{value}</p>
      {sub && <p className="text-[10px] text-background/60 tabular-nums truncate">{sub}</p>}
    </div>
  );
}
