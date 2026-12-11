import { useEffect, useState } from "react";
import { FlaskConical } from "lucide-react";
import { toast } from "sonner";
import { AppModal } from "@/shared/components/AppModal";
import { cn, formatDate, todayISO } from "@/lib/utils";
import { CURRENT_USER, useGoldStore } from "../store/GoldStore";
import { fmtINR, fmtW, normalizePurity, purityLabel, type OldGoldLot } from "../lib/goldCalc";
import { DateField, INPUT_CLS, LABEL_CLS, PurityChips } from "./fields";

/** Testers suggested in the "Tested by" box. */
const TESTERS = ["Ganesh Touch", "In-house (XRF)"];

/**
 * Record the touch (purity) test of an old gold lot.
 * The tested purity replaces the counter estimate; the estimate is kept on the entry for reference.
 */
export function TouchTestModal({ lot, onClose }: { lot: OldGoldLot | null; onClose: () => void }) {
  const { updateEntry, rates } = useGoldStore();
  const [purities, setPurities] = useState<string[]>([]);
  const [by, setBy] = useState(TESTERS[0]);
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const [showErrors, setShowErrors] = useState(false);

  useEffect(() => {
    if (!lot) return;
    setPurities(lot.lines.map((l) => (lot.touch ? String(l.purity) : "")));
    setBy(lot.touch?.by ?? TESTERS[0]);
    setDate(todayISO());
    setNote("");
    setShowErrors(false);
  }, [lot]);

  if (!lot || !lot.entry) return null;
  const entry = lot.entry;
  const estimated = lot.touch?.estimated ?? lot.lines.map((l) => l.purity);
  const tested = purities.map((p) => normalizePurity(Number(p)));
  const fineBefore = lot.lines.reduce((s, l, i) => s + (l.weight * estimated[i]) / 1000, 0);
  const fineAfter = lot.lines.reduce((s, l, i) => s + (l.weight * (tested[i] || 0)) / 1000, 0);
  const diff = fineAfter - fineBefore;
  const perGramFine = (rates?.buy.cash100 ?? 0) / 10;

  const errors = {
    purity: tested.map((p) => !(p > 0 && p <= 1000)),
    by: !by.trim(),
    date: date < lot.date,
  };
  const invalid = errors.purity.some(Boolean) || errors.by || errors.date;
  const err = (b: boolean) => showErrors && b;

  function save() {
    setShowErrors(true);
    if (invalid) return;
    const before = entry;
    updateEntry({
      ...entry,
      lines: entry.lines.map((l, i) => ({ ...l, purity: tested[i] })),
      touch: {
        date, by: by.trim(), note: note.trim(), estimated,
        recordedAt: new Date().toISOString(), recordedBy: CURRENT_USER,
      },
    });
    onClose();
    toast.success(`${lot!.lotNo} tested · ${purityLabel(Math.round((fineAfter / lot!.weight) * 10000) / 10)}`, {
      description: Math.abs(diff) < 0.0005 ? "Same as the estimate." : `Fine gold ${diff > 0 ? "+" : "−"}${fmtW(Math.abs(diff))} against the estimate.`,
      action: { label: "Undo", onClick: () => updateEntry(before) },
    });
  }

  return (
    <AppModal
      open
      onClose={onClose}
      maxWidth="sm:max-w-[560px]"
      headerBg="bg-sky-50"
      icon={<div className="h-10 w-10 rounded-xl flex items-center justify-center bg-sky-100 text-sky-700"><FlaskConical className="h-5 w-5" /></div>}
      title={lot.touch ? "Update touch test" : "Record touch test"}
      subtitle={`${lot.lotNo} · ${lot.party} · ${fmtW(lot.weight)} net`}
      primaryLabel={lot.touch ? "Save new result" : "Save result"}
      onPrimary={save}
    >
      <form onSubmit={(e) => { e.preventDefault(); save(); }} className="px-6 py-4 space-y-4">
        <div className="space-y-2.5">
          {lot.lines.map((l, i) => (
            <div key={i} className="rounded-xl border border-border p-3 space-y-2 bg-muted/20">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">{lot.lines.length > 1 ? `Item ${i + 1}` : "Tested purity"} · {fmtW(l.weight)}</span>
                <span className="text-muted-foreground">Estimated {purityLabel(estimated[i])}</span>
              </div>
              <PurityChips value={purities[i] ?? ""} onChange={(v) => setPurities((ps) => ps.map((p, j) => (j === i ? v : p)))} />
              {err(errors.purity[i]) && <p className="text-[11px] text-red-600">Enter the tested purity (1–1000).</p>}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className={LABEL_CLS} htmlFor="touch-by">Tested by</label>
            <input id="touch-by" list="touch-testers" value={by} onChange={(e) => setBy(e.target.value)}
              className={cn(INPUT_CLS, err(errors.by) && "border-red-400")} />
            <datalist id="touch-testers">{TESTERS.map((t) => <option key={t} value={t} />)}</datalist>
          </div>
          <div className="space-y-1.5">
            <label className={LABEL_CLS}>Test date</label>
            <DateField value={date} onChange={setDate} max={todayISO()} />
            {err(errors.date) && <p className="text-[11px] text-red-600">Can't be before the lot came in ({formatDate(lot.date)}).</p>}
          </div>
        </div>
        <div className="space-y-1.5">
          <label className={LABEL_CLS} htmlFor="touch-note">Note <span className="font-normal text-muted-foreground">(optional)</span></label>
          <input id="touch-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. certificate no., sample weight" className={INPUT_CLS} />
        </div>

        <div className="rounded-xl bg-foreground text-background px-4 py-3 grid grid-cols-3 gap-3">
          <div><p className="text-[10px] uppercase tracking-wide text-background/60">Fine (estimate)</p><p className="text-sm font-bold tabular-nums">{fmtW(fineBefore)}</p></div>
          <div><p className="text-[10px] uppercase tracking-wide text-background/60">Fine (tested)</p><p className="text-sm font-bold tabular-nums">{tested.every((p) => p > 0) ? fmtW(fineAfter) : "—"}</p></div>
          <div>
            <p className="text-[10px] uppercase tracking-wide text-background/60">Difference</p>
            <p className={cn("text-sm font-bold tabular-nums", tested.every((p) => p > 0) && diff < -0.0005 && "text-red-400", diff > 0.0005 && "text-emerald-400")}>
              {tested.every((p) => p > 0) ? `${diff >= 0 ? "+" : "−"}${fmtW(Math.abs(diff))}` : "—"}
            </p>
            {tested.every((p) => p > 0) && Math.abs(diff) >= 0.0005 && perGramFine > 0 && (
              <p className="text-[10px] text-background/60 tabular-nums">≈ {diff < 0 ? "−" : ""}{fmtINR(Math.abs(diff) * perGramFine)} at today's rate</p>
            )}
          </div>
        </div>
        <p className="text-[11px] text-muted-foreground -mt-1">
          The net weight and the amount paid stay as they are. Only the purity (and so the fine gold) changes.
        </p>
        <button type="submit" className="hidden" />
      </form>
    </AppModal>
  );
}
