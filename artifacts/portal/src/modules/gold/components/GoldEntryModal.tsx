import { useEffect, useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, AlertTriangle, Hammer, PackageCheck, Plus, Trash2, Scale, Package } from "lucide-react";
import { toast } from "sonner";
import { AppModal } from "@/shared/components/AppModal";
import { Switch } from "@/components/ui/switch";
import { cn, todayISO } from "@/lib/utils";
import { useGoldStore } from "../store/GoldStore";
import {
  GOLD_TYPES, GST_RATE, mixPurityLabel, boardRatePerGram, hasMoney, isInward, normalizePurity, fmtW, fmtINR, purityLabel,
  type EntryType, type GoldEntry, type GoldType, type PaymentMethod,
} from "../lib/goldCalc";
import { DateField, PartyPicker, PurityChips, INPUT_CLS, LABEL_CLS } from "./fields";

/* ── entry type options ── */
const TYPE_META: Record<EntryType, { icon: React.ElementType; hint: string; on: string }> = {
  Purchase: { icon: ArrowDownLeft,  hint: "Buy gold",          on: "bg-emerald-600 border-emerald-600 text-white" },
  Sale:     { icon: ArrowUpRight,   hint: "Sell gold",         on: "bg-rose-600 border-rose-600 text-white" },
  Issue:    { icon: Hammer,         hint: "Give to karigar",   on: "bg-orange-500 border-orange-500 text-white" },
  Receive:  { icon: PackageCheck,   hint: "Back from karigar", on: "bg-sky-600 border-sky-600 text-white" },
};

interface LineForm { weight: string; purity: string; rate: string; rateTouched: boolean; label?: string; gross?: string; less?: string }
const emptyLine = (purity = "999"): LineForm => ({ weight: "", purity, rate: "", rateTouched: false, gross: "", less: "" });
type WasteUnit = "g" | "%";
const r3 = (n: number) => Math.round(n * 1000) / 1000;
/** Old gold in: net = gross − wastage (grams or % of gross). */
const netOf = (l: LineForm, unit: WasteUnit) => {
  const gross = Number(l.gross) || 0; const less = Number(l.less) || 0;
  return r3(gross - (unit === "%" ? (gross * less) / 100 : less));
};

interface Props {
  open: boolean;
  onClose: () => void;
  /** Entry to edit; null/undefined = new entry. */
  editing?: GoldEntry | null;
  defaultGoldType: GoldType;
  lockGoldType?: boolean;
  /** Start a new entry as this type (default Purchase). */
  defaultEntryType?: EntryType;
  /** Old Gold sale / issue: lots ticked in the box. */
  presetLotIds?: string[];
}

function Segmented<T extends string>({ options, value, onChange }: { options: T[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex gap-1 p-1 bg-muted rounded-lg h-10">
      {options.map((o) => (
        <button
          key={o} type="button" onClick={() => onChange(o)}
          className={cn(
            "flex-1 rounded-md text-sm font-medium transition-colors px-2 whitespace-nowrap",
            value === o ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >{o}</button>
      ))}
    </div>
  );
}

export function GoldEntryModal({ open, onClose, editing, defaultGoldType, lockGoldType, defaultEntryType, presetLotIds }: Props) {
  const { rates, ratesAreToday, addEntry, updateEntry, stockExcluding, lots, nextLotNo } = useGoldStore();

  const [entryType, setEntryType] = useState<EntryType>("Purchase");
  const [goldType, setGoldType]   = useState<GoldType>(defaultGoldType);
  const [date, setDate]           = useState(todayISO());
  const [party, setParty]         = useState("");
  const [method, setMethod]       = useState<PaymentMethod>("Cash");
  const [mix, setMix]             = useState(false);
  const [lines, setLines]         = useState<LineForm[]>([emptyLine()]);
  const [description, setDescription] = useState("");
  const [allowNegative, setAllowNegative] = useState(false);
  const [allowLowRate, setAllowLowRate]   = useState(false);
  const [showErrors, setShowErrors]       = useState(false);
  const [lotIds, setLotIds]               = useState<string[]>([]);
  /** Rate typed per lot line, keyed `${lotId}:${lineIndex}`. */
  const [lotRates, setLotRates]           = useState<Record<string, string>>({});
  const [wasteUnit, setWasteUnit]         = useState<WasteUnit>("g");

  /* reset when opened */
  useEffect(() => {
    if (!open) return;
    setShowErrors(false); setAllowNegative(false); setAllowLowRate(false);
    if (editing) {
      setEntryType(editing.entryType); setGoldType(editing.goldType); setDate(editing.date);
      setParty(editing.party); setMethod(editing.paymentMethod ?? "Cash");
      setMix(editing.lines.length > 1);
      setLines(editing.lines.map((l) => {
        const gross = l.gross ?? l.weight;
        return { weight: String(l.weight), purity: String(l.purity), rate: l.rate ? String(l.rate) : "", rateTouched: true,
          gross: String(gross), less: gross > l.weight ? String(r3(gross - l.weight)) : "" };
      }));
      setWasteUnit("g");
      setDescription(editing.description);
      const ids = editing.lotIds ?? [];
      setLotIds(ids);
      const rateMap: Record<string, string> = {};
      let k = 0;
      for (const id of ids) {
        const lot = lots.find((l) => l.id === id);
        lot?.lines.forEach((_, i) => { const r = editing.lines[k++]?.rate; if (r) rateMap[`${id}:${i}`] = String(r); });
      }
      setLotRates(rateMap);
    } else {
      setEntryType(defaultEntryType ?? "Purchase"); setGoldType(defaultGoldType); setDate(todayISO());
      setParty(""); setMethod("Cash"); setMix(false); setLines([emptyLine()]); setDescription("");
      setLotIds(presetLotIds ?? []); setLotRates({}); setWasteUnit("g");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing, defaultGoldType, defaultEntryType, presetLotIds]);

  /* Old Gold leaving the box goes by lot */
  const lotMode = goldType === "Old Gold" && !isInward(entryType);
  /** Old gold coming in: weighed gross, less stones / dust = net. */
  const oldIn = goldType === "Old Gold" && isInward(entryType);
  const availableLots = useMemo(
    () => lots.filter((l) => l.status === "In Box" || (editing && l.usedBy?.kind === "entry" && l.usedBy.entry.id === editing.id)),
    [lots, editing],
  );
  const chosenLots = availableLots.filter((l) => lotIds.includes(l.id));
  const effLines: LineForm[] = lotMode
    ? chosenLots.flatMap((l) => l.lines.map((ln, i) => {
        const key = `${l.id}:${i}`;
        return { weight: String(ln.weight), purity: String(ln.purity), rate: lotRates[key] ?? "", rateTouched: key in lotRates, label: key };
      }))
    : lines;
  const toggleLot = (id: string) => setLotIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  const money = hasMoney(entryType);

  /* effective numbers per line (auto rate unless the user typed one) */
  const calc = useMemo(() => {
    const rows = effLines.map((l) => {
      const weight = oldIn ? Math.max(0, netOf(l, wasteUnit)) : Number(l.weight) || 0;
      const gross = oldIn ? Number(l.gross) || 0 : weight;
      const purity = normalizePurity(Number(l.purity));
      const board = boardRatePerGram(rates, entryType, method, purity);
      const rate = !money ? 0 : l.rateTouched ? Number(l.rate) || 0 : board;
      return { weight, gross, purity, board, rate, amount: weight * rate };
    });
    const weight = rows.reduce((s, r) => s + r.weight, 0);
    const gross = rows.reduce((s, r) => s + r.gross, 0);
    const fine = rows.reduce((s, r) => s + (r.weight * r.purity) / 1000, 0);
    const amount = Math.round(rows.reduce((s, r) => s + r.amount, 0));
    const gst = money && method === "RTGS" ? Math.round(amount * GST_RATE) : 0;
    return { rows, weight, gross, fine, amount, gst };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(effLines), rates, entryType, method, money, oldIn, wasteUnit]);

  const stockBefore = stockExcluding(goldType, editing?.id ?? undefined).weight;
  const stockAfter = stockBefore + (isInward(entryType) ? calc.weight : -calc.weight);
  const goesNegative = !isInward(entryType) && stockAfter < -0.0005;
  const lowRate = money && calc.rows.some((r) => r.rate > 0 && r.board > 0 && r.rate < r.board * 0.8);

  /* validation */
  const errors = {
    lots: lotMode && chosenLots.length === 0,
    party: !party.trim(),
    weight: calc.rows.map((r, i) => r.weight <= 0 || (oldIn && netOf(effLines[i], wasteUnit) <= 0)),
    purity: calc.rows.map((r) => r.purity <= 0 || r.purity > 1000),
    rate: calc.rows.map((r) => money && r.rate <= 0),
  };
  const hasErrors = errors.lots || errors.party || errors.weight.some(Boolean) || errors.purity.some(Boolean) || errors.rate.some(Boolean);
  const blocked = (goesNegative && !allowNegative) || (lowRate && !allowLowRate);

  function updateLine(i: number, patch: Partial<LineForm>) {
    if (lotMode) {
      const key = effLines[i]?.label;
      if (key) setLotRates((m) => {
        const next = { ...m };
        if (patch.rateTouched === false) delete next[key]; else if (patch.rate !== undefined) next[key] = patch.rate;
        return next;
      });
      return;
    }
    setLines((ls) => ls.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  }
  function setSingleAmount(v: string) {
    const amt = Number(v) || 0;
    const w = calc.rows[0]?.weight || 0;
    updateLine(0, { rate: w > 0 ? String(Math.round((amt / w) * 100) / 100) : "", rateTouched: true });
  }
  function toggleMix(on: boolean) {
    setMix(on);
    setLines((ls) => (on ? (ls.length < 2 ? [...ls, emptyLine(ls[0]?.purity)] : ls) : [ls[0] ?? emptyLine()]));
  }

  function save(addAnother: boolean) {
    setShowErrors(true);
    if (hasErrors || blocked) return;
    const newLines = calc.rows.map((r) => ({
      weight: r3(r.weight), purity: r.purity, rate: money ? r.rate : 0,
      ...(oldIn && r.gross > r.weight + 0.0005 ? { gross: r3(r.gross) } : {}),
    }));
    /* a touch test stays valid only while the tested purities are unchanged */
    const keepTouch = editing?.touch && editing.lines.length === newLines.length && editing.lines.every((l, i) => l.purity === newLines[i].purity);
    const entry: GoldEntry = {
      id: editing?.id ?? crypto.randomUUID(),
      createdAt: editing?.createdAt ?? new Date().toISOString(),
      date, goldType, entryType, party: party.trim(),
      paymentMethod: money ? method : undefined,
      lines: newLines,
      amount: money ? calc.amount : 0,
      gst: calc.gst,
      description: description.trim(),
    };
    if (goldType === "Old Gold" && isInward(entryType)) entry.lotNo = editing?.lotNo ?? nextLotNo;
    if (lotMode) entry.lotIds = chosenLots.map((l) => l.id);
    if (keepTouch) entry.touch = editing!.touch;
    if (editing) {
      updateEntry(entry);
      toast.success("Entry updated", editing.touch && !keepTouch ? { description: "Purity changed — the lot is marked Estimated again." } : undefined);
    } else {
      addEntry(entry);
      toast.success(
        entry.lotNo ? `Lot ${entry.lotNo} added to the old gold box` : `${entryType} saved · ${fmtW(calc.weight)} ${goldType}`,
        lotMode ? { description: `${chosenLots.length} lot${chosenLots.length > 1 ? "s" : ""} left the box` } : undefined,
      );
    }
    if (addAnother && !editing) {
      setLines([emptyLine(lines[0]?.purity)]); setMix(false); setDescription(""); setWasteUnit("g");
      setAllowNegative(false); setAllowLowRate(false); setShowErrors(false); setLotIds([]); setLotRates({});
    } else {
      onClose();
    }
  }

  const err = (on: boolean) => showErrors && on;
  const partyLabel = entryType === "Issue" || entryType === "Receive" ? "Karigar" : entryType === "Purchase" ? "Bought from" : "Sold to";
  const r0 = calc.rows[0];

  const footer = (
    <div className="px-6 py-3.5 border-t border-border flex items-center gap-2.5 bg-card">
      <span className="text-[11px] text-muted-foreground mr-auto hidden sm:block">Press Enter to save</span>
      <button type="button" onClick={onClose} className="h-9 px-4 rounded-[10px] border border-border text-sm font-medium hover:bg-muted">Cancel</button>
      {!editing && (
        <button type="button" onClick={() => save(true)} className="h-9 px-4 rounded-[10px] border border-border text-sm font-medium hover:bg-muted">
          Save &amp; add another
        </button>
      )}
      <button type="submit" form="gold-entry-form" className="h-9 px-5 rounded-[10px] bg-foreground text-background text-sm font-semibold hover:bg-foreground/90">
        {editing ? "Save changes" : `Save ${entryType.toLowerCase()}`}
      </button>
    </div>
  );

  return (
    <AppModal
      open={open}
      onClose={onClose}
      maxWidth="sm:max-w-[680px]"
      headerBg="bg-amber-50"
      icon={<div className="h-10 w-10 rounded-xl flex items-center justify-center bg-amber-100 text-amber-600"><Scale className="h-5 w-5" /></div>}
      title={editing ? "Edit gold entry" : "New gold entry"}
      subtitle={editing ? `${editing.entryType} · ${editing.goldType}` : "Purchase, sale, issue or receive — stock updates instantly"}
      primaryLabel="Save"
      onPrimary={() => save(false)}
      footer={footer}
    >
      <form
        id="gold-entry-form"
        onSubmit={(e) => { e.preventDefault(); save(false); }}
        className="flex flex-col max-h-[72vh]"
      >
        <div className="px-6 pt-4 pb-4 space-y-3.5 overflow-y-auto flex-1">
        {/* 1 — what happened */}
        <div className="grid grid-cols-4 gap-2">
          {(Object.keys(TYPE_META) as EntryType[]).map((t) => {
            const m = TYPE_META[t]; const Icon = m.icon; const on = entryType === t;
            return (
              <button
                key={t} type="button" onClick={() => { setEntryType(t); setAllowNegative(false); }}
                className={cn(
                  "rounded-xl border px-3 py-2.5 text-left transition-colors",
                  on ? m.on : "bg-background border-border hover:bg-muted",
                )}
              >
                <Icon className="h-4 w-4 mb-1" />
                <p className="text-sm font-semibold leading-tight">{t}</p>
                <p className={cn("text-[11px] leading-tight", on ? "text-white/80" : "text-muted-foreground")}>{m.hint}</p>
              </button>
            );
          })}
        </div>

        {/* 2 — gold type + date */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className={LABEL_CLS}>Gold type</label>
            {lockGoldType
              ? <div className={cn(INPUT_CLS, "flex items-center bg-muted/40")}>{goldType}</div>
              : <Segmented<GoldType> options={GOLD_TYPES} value={goldType} onChange={setGoldType} />}
          </div>
          <div className="space-y-1.5">
            <label className={LABEL_CLS}>Date</label>
            <DateField value={date} onChange={setDate} max={todayISO()} />
          </div>
        </div>

        {/* 3 — party + payment */}
        <div className={cn("grid gap-3", money ? "grid-cols-2" : "grid-cols-1")}>
          <div className="space-y-1.5">
            <label className={LABEL_CLS}>{partyLabel}</label>
            <PartyPicker value={party} onChange={setParty} entryType={entryType} invalid={err(errors.party)} />
            {err(errors.party) && <p className="text-[11px] text-red-600">Select who this is with.</p>}
          </div>
          {money && (
            <div className="space-y-1.5">
              <label className={LABEL_CLS}>Payment</label>
              <Segmented<PaymentMethod> options={["Cash", "RTGS"]} value={method} onChange={setMethod} />
            </div>
          )}
        </div>

        {/* 4a — Old Gold out: pick lots */}
        {lotMode && (
          <div className="rounded-xl border border-border p-3.5 space-y-2.5 bg-muted/20">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold flex items-center gap-1.5"><Package className="h-3.5 w-3.5" /> Lots from the old gold box</p>
              <span className="text-[11px] text-muted-foreground">{chosenLots.length} of {availableLots.length} selected</span>
            </div>
            {availableLots.length === 0 ? (
              <p className="text-xs text-muted-foreground py-2">The box is empty — add old gold first.</p>
            ) : (
              <div className="max-h-44 overflow-y-auto space-y-1 pr-1">
                {availableLots.map((l) => {
                  const on = lotIds.includes(l.id);
                  return (
                    <label key={l.id} className={cn(
                      "flex items-center gap-3 px-3 py-2 rounded-lg border cursor-pointer text-sm bg-card transition-colors",
                      on ? "border-foreground" : "border-border hover:bg-muted/50",
                    )}>
                      <input type="checkbox" checked={on} onChange={() => toggleLot(l.id)} className="accent-foreground h-3.5 w-3.5" />
                      <span className="font-mono text-xs w-[92px] shrink-0">{l.lotNo}</span>
                      <span className="flex-1 min-w-0 truncate text-muted-foreground">{l.description || l.party}</span>
                      <span className="tabular-nums font-medium">{fmtW(l.weight)}</span>
                      <span className="text-[11px] text-muted-foreground w-[72px] text-right">{mixPurityLabel(l.lines)}</span>
                    </label>
                  );
                })}
              </div>
            )}
            {err(errors.lots) && <p className="text-[11px] text-red-600">Tick at least one lot.</p>}
            {money && calc.rows.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <div className="grid grid-cols-[1fr_140px] gap-2 text-[11px] font-semibold text-muted-foreground"><span>Item</span><span>Rate (₹/g)</span></div>
                {calc.rows.map((r, i) => (
                  <div key={effLines[i].label} className="grid grid-cols-[1fr_140px] gap-2 items-center">
                    <span className="text-xs tabular-nums">
                      {chosenLots.find((l) => effLines[i].label?.startsWith(l.id + ":"))?.lotNo} · {fmtW(r.weight)} · {purityLabel(r.purity)}
                    </span>
                    <input type="number" inputMode="decimal" placeholder="0"
                      value={effLines[i].rateTouched ? effLines[i].rate : r.board ? String(r.board) : ""}
                      onChange={(e) => updateLine(i, { rate: e.target.value, rateTouched: true })}
                      className={cn(INPUT_CLS, "h-9", err(errors.rate[i]) && "border-red-400")} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 4 — weight / purity / rate */}
        {!lotMode && (
        <div className="rounded-xl border border-border p-3.5 space-y-3 bg-muted/20">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold">{mix ? "Items" : "Weight & purity"}</p>
            <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
              Mix purity
              <Switch checked={mix} onCheckedChange={toggleMix} />
            </label>
          </div>

          {!mix && r0 && oldIn && (
            <OldGoldWeights line={lines[0]} unit={wasteUnit} onUnit={setWasteUnit} invalid={err(errors.weight[0])}
              onChange={(patch) => updateLine(0, patch)} />
          )}
          {!mix && r0 && (
            <>
              {oldIn ? (
                <div className="space-y-1.5">
                  <label className={LABEL_CLS}>{editing?.touch ? "Tested purity" : "Estimated purity"}</label>
                  <PurityChips value={lines[0].purity} onChange={(v) => updateLine(0, { purity: v })} />
                  {err(errors.purity[0]) ? <p className="text-[11px] text-red-600">Enter a purity between 1 and 1000.</p>
                    : <p className="text-[11px] text-muted-foreground">
                        {editing?.touch ? `Tested by ${editing.touch.by} on ${editing.touch.date.split("-").reverse().join("/")}` : "Your best guess at the counter — confirm it later with a touch test."}
                      </p>}
                </div>
              ) : (
              <div className="grid grid-cols-[160px_1fr] gap-3 items-start">
                <div className="space-y-1.5">
                  <label className={LABEL_CLS}>Weight (g)</label>
                  <input
                    autoFocus type="number" inputMode="decimal" step="0.001" placeholder="0.000"
                    value={lines[0].weight} onChange={(e) => updateLine(0, { weight: e.target.value })}
                    className={cn(INPUT_CLS, err(errors.weight[0]) && "border-red-400 ring-2 ring-red-100")}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={LABEL_CLS}>Purity</label>
                  <PurityChips value={lines[0].purity} onChange={(v) => updateLine(0, { purity: v })} />
                  {err(errors.purity[0]) && <p className="text-[11px] text-red-600">Enter a purity between 1 and 1000.</p>}
                </div>
              </div>
              )}
              {money && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className={LABEL_CLS}>Rate (₹ / g)</label>
                    <input
                      type="number" inputMode="decimal" placeholder="0"
                      value={lines[0].rateTouched ? lines[0].rate : r0.board ? String(r0.board) : ""}
                      onChange={(e) => updateLine(0, { rate: e.target.value, rateTouched: true })}
                      className={cn(INPUT_CLS, err(errors.rate[0]) && "border-red-400 ring-2 ring-red-100")}
                    />
                    <RateHint board={r0.board} touched={lines[0].rateTouched} ratesToday={ratesAreToday}
                      onReset={() => updateLine(0, { rate: "", rateTouched: false })} />
                  </div>
                  <div className="space-y-1.5">
                    <label className={LABEL_CLS}>Amount (₹)</label>
                    <input
                      type="number" inputMode="decimal" placeholder="0"
                      value={calc.amount ? String(calc.amount) : ""}
                      onChange={(e) => setSingleAmount(e.target.value)}
                      className={INPUT_CLS}
                    />
                    <p className="text-[11px] text-muted-foreground">Weight × rate · edit to back-calculate the rate</p>
                  </div>
                </div>
              )}
            </>
          )}

          {mix && oldIn && (
            <div className="space-y-2">
              <div className="flex items-center justify-end gap-2 text-[11px] text-muted-foreground">
                Wastage in <UnitToggle unit={wasteUnit} onUnit={setWasteUnit} />
              </div>
              <div className={cn("grid gap-2 text-[11px] font-semibold text-muted-foreground", money ? "grid-cols-[1fr_0.8fr_0.8fr_0.9fr_1fr_28px]" : "grid-cols-[1fr_0.8fr_0.8fr_0.9fr_28px]")}>
                <span>Gross (g)</span><span>Wastage ({wasteUnit})</span><span>Net (g)</span><span>Est. purity</span>{money && <span>Rate (₹/g)</span>}<span />
              </div>
              {lines.map((l, i) => {
                const net = netOf(l, wasteUnit);
                return (
                  <div key={i} className={cn("grid gap-2 items-center", money ? "grid-cols-[1fr_0.8fr_0.8fr_0.9fr_1fr_28px]" : "grid-cols-[1fr_0.8fr_0.8fr_0.9fr_28px]")}>
                    <input type="number" inputMode="decimal" step="0.001" placeholder="0.000" value={l.gross ?? ""} aria-label={`Item ${i + 1} gross weight`}
                      onChange={(e) => updateLine(i, { gross: e.target.value })}
                      className={cn(INPUT_CLS, err(errors.weight[i]) && "border-red-400")} />
                    <input type="number" inputMode="decimal" step="0.001" placeholder="0" value={l.less ?? ""} aria-label={`Item ${i + 1} wastage`}
                      onChange={(e) => updateLine(i, { less: e.target.value })} className={INPUT_CLS} />
                    <span className={cn("text-sm tabular-nums font-semibold px-1", net <= 0 && Number(l.gross) > 0 && "text-red-600")}>{Number(l.gross) > 0 ? fmtW(net) : "—"}</span>
                    <input type="number" inputMode="decimal" placeholder="916" value={l.purity} aria-label={`Item ${i + 1} purity`}
                      onChange={(e) => updateLine(i, { purity: e.target.value })}
                      className={cn(INPUT_CLS, err(errors.purity[i]) && "border-red-400")} />
                    {money && (
                      <input type="number" inputMode="decimal" placeholder="0"
                        value={l.rateTouched ? l.rate : calc.rows[i]?.board ? String(calc.rows[i].board) : ""}
                        onChange={(e) => updateLine(i, { rate: e.target.value, rateTouched: true })}
                        className={cn(INPUT_CLS, err(errors.rate[i]) && "border-red-400")} />
                    )}
                    <button type="button" disabled={lines.length <= 2} onClick={() => setLines((ls) => ls.filter((_, idx) => idx !== i))}
                      className="h-7 w-7 flex items-center justify-center rounded-md text-muted-foreground hover:text-red-600 hover:bg-red-50 disabled:opacity-30">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
              <button type="button" onClick={() => setLines((ls) => [...ls, emptyLine(ls[ls.length - 1]?.purity)])}
                className="flex items-center gap-1 text-xs font-semibold text-foreground hover:underline">
                <Plus className="h-3.5 w-3.5" /> Add item
              </button>
            </div>
          )}

          {mix && !oldIn && (
            <div className="space-y-2">
              <div className={cn("grid gap-2 text-[11px] font-semibold text-muted-foreground", money ? "grid-cols-[1fr_1fr_1fr_28px]" : "grid-cols-[1fr_1fr_28px]")}>
                <span>Weight (g)</span><span>Purity</span>{money && <span>Rate (₹/g)</span>}<span />
              </div>
              {lines.map((l, i) => (
                <div key={i} className={cn("grid gap-2 items-center", money ? "grid-cols-[1fr_1fr_1fr_28px]" : "grid-cols-[1fr_1fr_28px]")}>
                  <input type="number" inputMode="decimal" step="0.001" placeholder="0.000" value={l.weight}
                    onChange={(e) => updateLine(i, { weight: e.target.value })}
                    className={cn(INPUT_CLS, err(errors.weight[i]) && "border-red-400")} />
                  <input type="number" inputMode="decimal" placeholder="916" value={l.purity}
                    onChange={(e) => updateLine(i, { purity: e.target.value })}
                    className={cn(INPUT_CLS, err(errors.purity[i]) && "border-red-400")} />
                  {money && (
                    <input type="number" inputMode="decimal" placeholder="0"
                      value={l.rateTouched ? l.rate : calc.rows[i]?.board ? String(calc.rows[i].board) : ""}
                      onChange={(e) => updateLine(i, { rate: e.target.value, rateTouched: true })}
                      className={cn(INPUT_CLS, err(errors.rate[i]) && "border-red-400")} />
                  )}
                  <button type="button" disabled={lines.length <= 2} onClick={() => setLines((ls) => ls.filter((_, idx) => idx !== i))}
                    className="h-7 w-7 flex items-center justify-center rounded-md text-muted-foreground hover:text-red-600 hover:bg-red-50 disabled:opacity-30">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              <button type="button" onClick={() => setLines((ls) => [...ls, emptyLine(ls[ls.length - 1]?.purity)])}
                className="flex items-center gap-1 text-xs font-semibold text-foreground hover:underline">
                <Plus className="h-3.5 w-3.5" /> Add item
              </button>
            </div>
          )}
        </div>
        )}

        {/* 5 — note */}
        <div className="space-y-1.5">
          <label className={LABEL_CLS}>Description <span className="font-normal text-muted-foreground">(optional)</span></label>
          <input value={description} onChange={(e) => setDescription(e.target.value)}
            placeholder={entryType === "Issue" ? "e.g. Necklace order #1540" : "e.g. 995 bar — weekly stock"} className={INPUT_CLS} />
        </div>

        </div>

        {/* pinned: warnings + live summary */}
        <div className="px-6 pt-3 pb-3 space-y-2 border-t border-border bg-card">
        {goesNegative && (
          <Warning
            text={`Only ${fmtW(stockBefore)} of ${goldType} in stock — this ${entryType.toLowerCase()} would take it to ${fmtW(stockAfter)}.`}
            checkLabel="Record anyway (stock correction)" checked={allowNegative} onCheck={setAllowNegative} />
        )}
        {lowRate && (
          <Warning
            text="Rate is more than 20% below today's board rate. Please double-check it."
            checkLabel="The rate is correct" checked={allowLowRate} onCheck={setAllowLowRate} />
        )}
        {showErrors && blocked && <p className="text-[11px] font-medium text-red-600">Confirm the warning above to save.</p>}

        {/* summary */}
        <div className="rounded-xl bg-foreground text-background px-4 py-3 grid grid-cols-4 gap-3">
          <Stat label={oldIn ? "Net weight" : "Weight"} value={fmtW(calc.weight)}
            sub={oldIn && calc.gross > calc.weight + 0.0005 ? `gross ${fmtW(calc.gross)}` : undefined} />
          <Stat label="Fine gold" value={fmtW(calc.fine)} sub={calc.weight > 0 ? purityLabel(Math.round((calc.fine / calc.weight) * 10000) / 10) : undefined} />
          <Stat label={money ? (calc.gst ? "Total incl. GST" : "Amount") : "Amount"}
            value={money ? fmtINR(calc.amount + calc.gst) : "—"}
            sub={calc.gst ? `${fmtINR(calc.amount)} + ${fmtINR(calc.gst)} GST` : undefined} />
          <Stat label={`${goldType} stock after`} value={fmtW(stockAfter)} danger={stockAfter < 0} />
        </div>
        </div>
      </form>
    </AppModal>
  );
}

function RateHint({ board, touched, ratesToday, onReset }: { board: number; touched: boolean; ratesToday: boolean; onReset: () => void }) {
  if (!board) return <p className="text-[11px] text-amber-700">No board rate — enter the rate manually.</p>;
  if (touched) return (
    <p className="text-[11px] text-muted-foreground">
      Board rate ₹{board.toLocaleString("en-IN")}/g · <button type="button" onClick={onReset} className="underline hover:text-foreground">use it</button>
    </p>
  );
  return <p className={cn("text-[11px]", ratesToday ? "text-emerald-700" : "text-amber-700")}>
    {ratesToday ? "From today's rate board" : "From the last saved rates — not updated today"}
  </p>;
}

function Warning({ text, checkLabel, checked, onCheck }: { text: string; checkLabel: string; checked: boolean; onCheck: (v: boolean) => void }) {
  return (
    <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 space-y-1.5">
      <p className="flex items-start gap-2 text-xs font-medium text-amber-900">
        <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" /> {text}
      </p>
      <label className="flex items-center gap-2 text-xs text-amber-900 cursor-pointer pl-5">
        <input type="checkbox" checked={checked} onChange={(e) => onCheck(e.target.checked)} className="accent-amber-600" />
        {checkLabel}
      </label>
    </div>
  );
}

function Stat({ label, value, sub, danger }: { label: string; value: string; sub?: string; danger?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] uppercase tracking-wide text-background/60 truncate">{label}</p>
      <p className={cn("text-sm font-bold tabular-nums truncate", danger && "text-red-400")}>{value}</p>
      {sub && <p className="text-[10px] text-background/60 tabular-nums truncate">{sub}</p>}
    </div>
  );
}

function UnitToggle({ unit, onUnit }: { unit: WasteUnit; onUnit: (u: WasteUnit) => void }) {
  return (
    <span className="inline-flex p-0.5 bg-muted rounded-md">
      {(["g", "%"] as WasteUnit[]).map((u) => (
        <button key={u} type="button" onClick={() => onUnit(u)} aria-pressed={unit === u}
          className={cn("px-2 h-6 rounded text-[11px] font-semibold", unit === u ? "bg-background shadow-sm text-foreground" : "text-muted-foreground")}>
          {u === "g" ? "grams" : "%"}
        </button>
      ))}
    </span>
  );
}

/** Old gold in: gross weight − wastage (stones, dust, solder) = net weight. */
function OldGoldWeights({ line, unit, onUnit, invalid, onChange }: {
  line: LineForm; unit: WasteUnit; onUnit: (u: WasteUnit) => void; invalid: boolean; onChange: (p: Partial<LineForm>) => void;
}) {
  const gross = Number(line.gross) || 0;
  const net = netOf(line, unit);
  const less = r3(gross - net);
  return (
    <div className="space-y-1.5">
      <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] gap-2 items-end">
        <div className="space-y-1.5">
          <label className={cn(LABEL_CLS, "h-6 flex items-center")}>Gross weight (g)</label>
          <input autoFocus type="number" inputMode="decimal" step="0.001" placeholder="0.000"
            value={line.gross ?? ""} onChange={(e) => onChange({ gross: e.target.value })}
            className={cn(INPUT_CLS, invalid && gross <= 0 && "border-red-400 ring-2 ring-red-100")} />
        </div>
        <span className="pb-2.5 text-muted-foreground font-semibold">−</span>
        <div className="space-y-1.5">
          <label className={cn(LABEL_CLS, "h-6 flex items-center justify-between gap-2")}>Wastage <UnitToggle unit={unit} onUnit={onUnit} /></label>
          <input type="number" inputMode="decimal" step="0.001" placeholder={unit === "g" ? "0.000" : "e.g. 3"}
            value={line.less ?? ""} onChange={(e) => onChange({ less: e.target.value })}
            className={cn(INPUT_CLS, gross > 0 && net <= 0 && "border-red-400 ring-2 ring-red-100")} />
        </div>
        <span className="pb-2.5 text-muted-foreground font-semibold">=</span>
        <div className="space-y-1.5">
          <label className={cn(LABEL_CLS, "h-6 flex items-center")}>Net weight (g)</label>
          <div className={cn(INPUT_CLS, "flex items-center bg-muted/40 font-semibold tabular-nums", gross > 0 && net <= 0 && "text-red-600")}>
            {gross > 0 ? fmtW(net) : "—"}
          </div>
        </div>
      </div>
      <p className={cn("text-[11px]", gross > 0 && net <= 0 ? "text-red-600" : "text-muted-foreground")}>
        {gross > 0 && net <= 0 ? "Wastage can't be more than the gross weight."
          : gross > 0 && less > 0 ? `${fmtW(less)} less for stones / dust${unit === "%" ? "" : ` (${((less / gross) * 100).toFixed(1)}%)`} · stock counts the net weight`
          : "Weight as brought in, less stones / dust / solder. Stock counts the net weight."}
      </p>
    </div>
  );
}
