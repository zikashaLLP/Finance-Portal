import { ChevronDown, ChevronUp, Pencil, Trash2, Lock, Flame } from "lucide-react";
import { format } from "date-fns";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Kbd } from "@/components/ui/kbd";
import { cn, formatDate } from "@/lib/utils";
import { useShortcut } from "../lib/useShortcut";
import { useGoldStore } from "../store/GoldStore";
import {
  entryFine, entryTotal, entryWeight, fmtINR, fmtW, isInward, meltLoss, meltOutputFine, mixPurityLabel, purityLabel,
  signedWeight, type GoldEntry, type MeltRecord, type PurityLine,
} from "../lib/goldCalc";

export const ENTRY_BADGE: Record<string, string> = {
  Purchase: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Sale:     "bg-rose-50 text-rose-700 border-rose-200",
  Issue:    "bg-orange-50 text-orange-700 border-orange-200",
  Receive:  "bg-sky-50 text-sky-700 border-sky-200",
  Melt:     "bg-violet-50 text-violet-700 border-violet-200",
};

/** Right-hand panel shell: header, scrolling body, footer; ↑ / ↓ step through rows. */
export function DetailSheet({ open, onClose, badge, title, subtitle, children, footer, onPrev, onNext, position }: {
  open: boolean;
  onClose: () => void;
  badge: React.ReactNode;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  onPrev?: () => void;
  onNext?: () => void;
  position?: string;
}) {
  useShortcut(["ArrowUp", "k"], () => onPrev?.(), { enabled: open && !!onPrev, inDialog: true });
  useShortcut(["ArrowDown", "j"], () => onNext?.(), { enabled: open && !!onNext, inDialog: true });
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-[500px] p-0 flex flex-col gap-0 bg-card">
        <div className="px-6 pt-5 pb-4 border-b border-border pr-12">
          <div className="flex items-center gap-2 mb-2">{badge}</div>
          <SheetTitle className="text-lg font-semibold leading-tight">{title}</SheetTitle>
          <SheetDescription className="text-xs text-muted-foreground mt-0.5">{subtitle}</SheetDescription>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">{children}</div>
        <div className="border-t border-border px-6 py-3 flex items-center gap-2">
          {(onPrev || onNext) && (
            <div className="flex items-center gap-1 mr-auto">
              <button onClick={onPrev} disabled={!onPrev} title="Previous (↑)" className="h-8 w-8 flex items-center justify-center rounded-lg border border-border hover:bg-muted disabled:opacity-30"><ChevronUp className="h-4 w-4" /></button>
              <button onClick={onNext} disabled={!onNext} title="Next (↓)" className="h-8 w-8 flex items-center justify-center rounded-lg border border-border hover:bg-muted disabled:opacity-30"><ChevronDown className="h-4 w-4" /></button>
              {position && <span className="text-[11px] text-muted-foreground ml-1 tabular-nums whitespace-nowrap">{position}</span>}
            </div>
          )}
          {footer}
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function Facts({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-3">
      {items.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <p className="text-[11px] text-muted-foreground">{k}</p>
          <div className="text-sm font-medium tabular-nums truncate">{v}</div>
        </div>
      ))}
    </div>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{title}</p>
      {children}
    </div>
  );
}

export function ItemsTable({ lines, money }: { lines: PurityLine[]; money: boolean }) {
  const hasGross = lines.some((l) => l.gross !== undefined && l.gross > l.weight);
  return (
    <div className="rounded-xl border border-border overflow-x-auto">
      <table className="w-full text-sm tabular-nums">
        <thead><tr className="bg-muted/40 text-left">
          {[...(hasGross ? ["Gross"] : []), hasGross ? "Net" : "Weight", "Purity", "Fine", ...(money ? ["Rate", "Amount"] : [])].map((h) => (
            <th key={h} className={cn("px-3 py-2 text-[11px] font-semibold text-muted-foreground", !["Purity", "Weight", "Net", "Gross"].includes(h) && "text-right")}>{h}</th>
          ))}
        </tr></thead>
        <tbody>
          {lines.map((l, i) => (
            <tr key={i} className="border-t border-border">
              {hasGross && <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">{fmtW(l.gross ?? l.weight)}</td>}
              <td className="px-3 py-2 whitespace-nowrap">{fmtW(l.weight)}</td>
              <td className="px-3 py-2 whitespace-nowrap">{purityLabel(l.purity)}</td>
              <td className="px-3 py-2 text-right whitespace-nowrap">{fmtW((l.weight * l.purity) / 1000)}</td>
              {money && <td className="px-3 py-2 text-right whitespace-nowrap">₹{l.rate.toLocaleString("en-IN")}/g</td>}
              {money && <td className="px-3 py-2 text-right whitespace-nowrap">{fmtINR(Math.round(l.weight * l.rate))}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function StockEffect({ label, before, after }: { label: string; before: number; after: number }) {
  const up = after >= before;
  return (
    <div className="flex items-center justify-between rounded-xl bg-muted/50 border border-border px-4 py-3">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm tabular-nums">
        {fmtW(before)} <span className="text-muted-foreground mx-1">→</span>
        <b className={cn(after < 0 ? "text-red-600" : up ? "text-emerald-700" : "text-rose-700")}>{fmtW(after)}</b>
      </span>
    </div>
  );
}

/* ── entry panel ── */
export function EntryDetailSheet({ entry, onClose, onEdit, onDelete, lockReason, onPrev, onNext, position }: {
  entry: GoldEntry | null;
  onClose: () => void;
  onEdit: (e: GoldEntry) => void;
  onDelete: (e: GoldEntry) => void;
  lockReason: (e: GoldEntry) => string | null;
  onPrev?: () => void;
  onNext?: () => void;
  position?: string;
}) {
  const { balances, lots } = useGoldStore();
  const e = entry;
  const locked = e ? lockReason(e) : null;
  useShortcut("e", () => e && !locked && onEdit(e), { enabled: !!e, inDialog: true });
  if (!e) return <DetailSheet open={false} onClose={onClose} badge={null} title="" subtitle="">{null}</DetailSheet>;

  const after = balances.get(e.id);
  const money = !!e.amount;
  const lot = e.lotNo ? lots.find((l) => l.id === e.id) : undefined;
  const lotNo = (id: string) => lots.find((l) => l.id === id)?.lotNo ?? "deleted lot";

  return (
    <DetailSheet
      open onClose={onClose} onPrev={onPrev} onNext={onNext} position={position}
      badge={<>
        <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full border", ENTRY_BADGE[e.entryType])}>{e.entryType}</span>
        <span className="text-xs text-muted-foreground">{e.goldType}</span>
        {e.lotNo && <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-muted">{e.lotNo}</span>}
      </>}
      title={e.party}
      subtitle={`${formatDate(e.date)} · ${isInward(e.entryType) ? "+" : "−"}${fmtW(entryWeight(e))}${money ? ` · ${fmtINR(entryTotal(e))}` : ""}`}
      footer={locked ? (
        <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><Lock className="h-3.5 w-3.5" /> {locked}</span>
      ) : (
        <>
          <button onClick={() => onDelete(e)} className="flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-red-200 text-red-600 text-sm font-medium hover:bg-red-50">
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </button>
          <button onClick={() => onEdit(e)} className="flex items-center gap-1.5 h-9 px-4 rounded-lg bg-foreground text-background text-sm font-semibold hover:bg-foreground/90">
            <Pencil className="h-3.5 w-3.5" /> Edit <Kbd className="ml-1 bg-background/20 text-background">E</Kbd>
          </button>
        </>
      )}
    >
      <Facts items={[
        ["Weight", fmtW(entryWeight(e))],
        ["Fine gold", fmtW(entryFine(e))],
        ["Purity", mixPurityLabel(e.lines)],
        ["Payment", e.paymentMethod ?? "No money (karigar)"],
      ]} />
      <Section title={e.lines.length > 1 ? `Items (${e.lines.length})` : "Item"}><ItemsTable lines={e.lines} money={money} /></Section>
      {money && (
        <Section title="Amount">
          <div className="rounded-xl border border-border divide-y divide-border text-sm tabular-nums">
            <div className="flex justify-between px-4 py-2"><span className="text-muted-foreground">Gold value</span><span>{fmtINR(e.amount)}</span></div>
            {e.gst > 0 && <div className="flex justify-between px-4 py-2"><span className="text-muted-foreground">GST 3% (RTGS)</span><span>{fmtINR(e.gst)}</span></div>}
            <div className="flex justify-between px-4 py-2 font-semibold"><span>Total</span><span>{fmtINR(entryTotal(e))}</span></div>
          </div>
        </Section>
      )}
      <Section title="Stock">
        {after !== undefined
          ? <StockEffect label={`${e.goldType} after this entry`} before={after - signedWeight(e)} after={after} />
          : <p className="text-xs text-muted-foreground">Dated before the opening balance — not counted in stock.</p>}
      </Section>
      {(lot || e.lotIds?.length) && (
        <Section title="Old gold box">
          {lot && <p className="text-sm">Lot <b className="font-mono">{lot.lotNo}</b> · {lot.status}{lot.usedBy?.kind === "melt" ? ` on ${formatDate(lot.usedBy.melt.date)}` : lot.usedBy ? ` to ${lot.usedBy.entry.party} on ${formatDate(lot.usedBy.entry.date)}` : ""}</p>}
          {!!e.lotIds?.length && (
            <div className="flex flex-wrap gap-1">
              {e.lotIds.map((id) => <span key={id} className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-muted">{lotNo(id)}</span>)}
            </div>
          )}
        </Section>
      )}
      {e.description && <Section title="Note"><p className="text-sm">{e.description}</p></Section>}
      <p className="text-[11px] text-muted-foreground">Recorded {format(new Date(e.createdAt), "dd MMM yyyy, hh:mm a")}</p>
    </DetailSheet>
  );
}

/* ── melt panel ── */
export function MeltDetailSheet({ melt, onClose, onUndo, onPrev, onNext, position }: {
  melt: MeltRecord | null;
  onClose: () => void;
  /** Shown on the Old Gold tab; elsewhere the panel says where to undo. */
  onUndo?: (m: MeltRecord) => void;
  onPrev?: () => void;
  onNext?: () => void;
  position?: string;
}) {
  const { lots, balances } = useGoldStore();
  const m = melt;
  if (!m) return <DetailSheet open={false} onClose={onClose} badge={null} title="" subtitle="">{null}</DetailSheet>;
  const loss = meltLoss(m);
  const pureAfter = balances.get(`${m.id}:in`);
  const oldAfter = balances.get(`${m.id}:out`);
  return (
    <DetailSheet
      open onClose={onClose} onPrev={onPrev} onNext={onNext} position={position}
      badge={<span className={cn("inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full border", ENTRY_BADGE.Melt)}><Flame className="h-3 w-3" /> Melt</span>}
      title={`${m.lotIds.length} lot${m.lotIds.length > 1 ? "s" : ""} melted → ${fmtW(m.outputWeight)} pure`}
      subtitle={`${formatDate(m.date)} · by ${m.by}`}
      footer={onUndo
        ? <button onClick={() => onUndo(m)} className="h-9 px-4 rounded-lg border border-border text-sm font-medium hover:bg-muted">Undo melt</button>
        : <span className="text-[11px] text-muted-foreground">Undo from Old Gold → Melting Records</span>}
    >
      <Facts items={[
        ["Old gold in", fmtW(m.inputWeight)],
        ["Fine in", fmtW(m.inputFine)],
        ["Pure gold out", `${fmtW(m.outputWeight)} · ${purityLabel(m.outputPurity)}`],
        ["Loss", `${fmtW(loss)} (${((loss / m.inputFine) * 100).toFixed(2)}%)`],
      ]} />
      <Section title="Lots">
        <div className="rounded-xl border border-border divide-y divide-border">
          {m.lotIds.map((id) => {
            const l = lots.find((x) => x.id === id);
            return (
              <div key={id} className="flex items-center gap-3 px-3 py-2 text-sm">
                <span className="font-mono text-xs w-[92px] shrink-0">{l?.lotNo ?? "deleted"}</span>
                <span className="flex-1 truncate text-muted-foreground">{l?.description || l?.party}</span>
                <span className="tabular-nums">{l ? fmtW(l.weight) : "—"}</span>
              </div>
            );
          })}
        </div>
      </Section>
      <Section title="Stock">
        {pureAfter !== undefined && <StockEffect label="Pure Gold" before={pureAfter - m.outputWeight} after={pureAfter} />}
        {oldAfter !== undefined && <StockEffect label="Old Gold" before={oldAfter + m.inputWeight} after={oldAfter} />}
        <p className="text-[11px] text-muted-foreground">Fine out {fmtW(meltOutputFine(m))} of {fmtW(m.inputFine)} in.</p>
      </Section>
      {m.note && <Section title="Note"><p className="text-sm">{m.note}</p></Section>}
    </DetailSheet>
  );
}
