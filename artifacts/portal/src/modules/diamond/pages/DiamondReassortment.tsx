import { useState } from "react";
import { Edit, PackageOpen, Shuffle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn, formatDate, todayISO } from "@/lib/utils";
import { DateField, PartyPicker } from "@/modules/gold/components/fields";
import { Field, FormBody, FormModal, Num, Text } from "@/modules/gold/book/forms/parts";
import { Dropdown } from "@/modules/stock/book/StockForm";
import { activeQualities, useDiamondQualities } from "@/modules/settings/data/diamondQualities";
import ConfirmDelete from "../components/ConfirmDelete";
import { discrepancyOf, issueLeft, setDiamondState, sortedOf, useDiamondState, type DiamondReturn } from "../data/diamondBook";

/* Diamond Management → Reassortment: karigars give diamonds back (Receive Returns), then the box is sorted into
   qualities (Reassortment). Stock in Quality Tracking and the karigar's diamond balance follow automatically. */

type Tab = "receive" | "reassort" | "history" | "completed";
const TABS: { key: Tab; label: string }[] = [
  { key: "receive", label: "Receive Returns" }, { key: "reassort", label: "Reassortment" },
  { key: "history", label: "Return History" }, { key: "completed", label: "Completed" },
];
const num = (s: string) => Number(s) || 0;
const ct = (n: number) => `${n.toFixed(3)} ct`;
const CARD = "bg-card border border-border rounded-2xl shadow-sm";
const INPUT = "w-full h-10 px-3 rounded-lg border border-zinc-200 bg-zinc-50 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-foreground/10";
const Badge = ({ q }: { q: string }) => <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700">{q}</span>;
const Pill = ({ done }: { done: boolean }) => <span className={cn("text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap", done ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800")}>{done ? "reassorted" : "pending reassortment"}</span>;
const orderOf = (comment: string) => comment.match(/\d{3,}/)?.[0] ?? "";

export default function DiamondReassortment() {
  const s = useDiamondState();
  const qualities = activeQualities(useDiamondQualities(), "Parcel");
  const [tab, setTab] = useState<Tab>("receive");
  const [editing, setEditing] = useState<DiamondReturn | null>(null);
  const [deleting, setDeleting] = useState<DiamondReturn | null>(null);

  /* issues still (partly) with a karigar; work order issues are returned on the work order instead */
  const open = s.issues.filter((i) => i.weight > 0 && !i.id.startsWith("wo-") && issueLeft(s, i) > 0.0005).sort((a, b) => b.date.localeCompare(a.date));
  const pending = s.returns.filter((r) => !r.reassort).sort((a, b) => b.date.localeCompare(a.date));
  const done = s.returns.filter((r) => r.reassort).sort((a, b) => b.reassort!.date.localeCompare(a.reassort!.date));
  const history = [...s.returns].sort((a, b) => b.date.localeCompare(a.date));

  /* ── Receive Returns form ── */
  const [karigar, setKarigar] = useState("");
  const [issueId, setIssueId] = useState("");
  const [rDate, setRDate] = useState(todayISO());
  const [rWeight, setRWeight] = useState("");
  const [rNotes, setRNotes] = useState("");
  const issue = s.issues.find((i) => i.id === issueId);
  /* pick the karigar first; the issue list then shows only what that karigar holds */
  const mine = karigar ? open.filter((i) => i.issuedTo === karigar) : [];
  const issueNames = Object.fromEntries(mine.map((i) => [i.id, `${i.quality} · ${issueLeft(s, i).toFixed(3)} ct · ${i.comment} · ${formatDate(i.date)}`]));
  function receive(): void {
    if (!karigar) { toast.error("Select the karigar."); return; }
    if (!issue) { toast.error("Select the diamond issue."); return; }
    const left = issueLeft(s, issue), w = num(rWeight);
    if (w <= 0) { toast.error("Enter the returned weight."); return; }
    if (w > left + 1e-9) { toast.error(`Only ${ct(left)} of this issue is with ${issue.issuedTo}.`); return; }
    const r: DiamondReturn = { id: `r-${Date.now()}`, date: rDate, issueId: issue.id, quality: issue.quality, weight: w, karigar: issue.issuedTo, orderNo: orderOf(issue.comment), notes: rNotes.trim() };
    setDiamondState((x) => ({ ...x, returns: [r, ...x.returns] }));
    toast.success(`${ct(w)} ${issue.quality} returned by ${issue.issuedTo}`, { description: "Back in stock; now pending reassortment." });
    setIssueId(""); setRWeight(""); setRNotes("");  // keep the karigar: often several issues come back together
  }

  /* ── Reassortment form ── */
  const [boxId, setBoxId] = useState("");
  const [split, setSplit] = useState<Record<string, string>>({});
  const [by, setBy] = useState("");
  const [qcNotes, setQcNotes] = useState("");
  const box = pending.find((r) => r.id === boxId);
  const sorted = Object.values(split).reduce((t, v) => t + num(v), 0);
  const boxNames = Object.fromEntries(pending.map((r) => [r.id, `${r.quality} · ${ct(r.weight)} · order ${r.orderNo || "—"} · ${formatDate(r.date)}`]));
  function reassort(): void {
    if (!box) { toast.error("Select the return box entry."); return; }
    if (sorted <= 0) { toast.error("Enter the carats for at least one quality."); return; }
    if (sorted > box.weight + 1e-9) { toast.error(`Sorted ${ct(sorted)} is more than the ${ct(box.weight)} returned.`); return; }
    if (!by.trim()) { toast.error("Enter who did the reassortment."); return; }
    const clean = Object.fromEntries(Object.entries(split).map(([q, v]) => [q, num(v)]).filter(([, v]) => (v as number) > 0));
    setDiamondState((x) => ({ ...x, returns: x.returns.map((r) => (r.id === box.id ? { ...r, reassort: { date: todayISO(), split: clean, by: by.trim(), notes: qcNotes.trim() } } : r)) }));
    const gap = Math.round((box.weight - sorted) * 1000) / 1000;
    toast.success("Reassortment completed", { description: gap > 0 ? `${ct(gap)} discrepancy recorded as loss.` : "All carats sorted." });
    setBoxId(""); setSplit({}); setBy(""); setQcNotes("");
  }

  return (
    <div className="h-full overflow-y-auto no-scrollbar px-8 pt-6 pb-10 space-y-5">
      <div className="flex items-start gap-3">
        <span className="h-10 w-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center"><Shuffle className="h-5 w-5" /></span>
        <div>
          <h2 className="text-lg font-semibold leading-tight">Diamond Return & Reassortment</h2>
          <p className="text-xs text-muted-foreground">Diamonds back from karigars, sorted into qualities. Stock and the karigar ledger update by themselves.</p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-zinc-100">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} className={cn("py-2 rounded-lg text-sm font-medium", tab === t.key ? "bg-white shadow-sm" : "text-muted-foreground hover:text-foreground")}>
            {t.label}{t.key === "reassort" && pending.length ? <span className="ml-1.5 text-xs text-amber-700">{pending.length}</span> : null}
          </button>
        ))}
      </div>

      {tab === "receive" && (
        <div className="grid grid-cols-2 gap-5 items-start">
          <div className={cn(CARD, "p-5 space-y-4")}>
            <h3 className="font-semibold flex items-center gap-2"><PackageOpen className="h-4 w-4" /> Record Diamond Return</h3>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Karigar"><PartyPicker value={karigar} onChange={(k) => { setKarigar(k); setIssueId(""); }} entryType="Receive" only="karigar" /></Field>
              <Field label="Return date"><DateField value={rDate} onChange={setRDate} max={todayISO()} /></Field>
            </div>
            <Field label="Original issue" hint={karigar && !mine.length ? `${karigar} holds no diamonds` : undefined}>
              <Dropdown label="Original issue" value={issueId} onChange={setIssueId} options={mine.map((i) => i.id)} names={issueNames} placeholder={karigar ? (mine.length ? "Select diamond issue" : "Nothing with this karigar") : "Select the karigar first"} />
            </Field>
            <Field label="Returned weight (ct)" hint={issue ? `${ct(issueLeft(s, issue))} with the karigar` : undefined}><Num label="Returned weight" value={rWeight} onChange={setRWeight} /></Field>
            <Field label="Notes (optional)"><textarea aria-label="Return notes" value={rNotes} onChange={(e) => setRNotes(e.target.value)} placeholder="Additional notes about the return…" rows={3} className={cn(INPUT, "h-auto py-2")} /></Field>
            <button onClick={receive} className="w-full h-10 rounded-lg bg-foreground text-background text-sm font-semibold hover:bg-foreground/90">Record return</button>
          </div>
          <div className={cn(CARD, "p-5 space-y-3")}>
            <h3 className="font-semibold">Pending Diamond Issues{karigar && <span className="ml-2 text-xs font-normal text-muted-foreground">· {karigar} <button onClick={() => { setKarigar(""); setIssueId(""); }} className="underline">show all</button></span>}</h3>
            {(karigar ? mine : open).map((i) => (
              <button key={i.id} onClick={() => { setKarigar(i.issuedTo); setIssueId(i.id); }} className={cn("w-full text-left rounded-xl border p-3.5 hover:bg-zinc-50", issueId === i.id ? "border-foreground" : "border-zinc-200")}>
                <div className="flex items-center justify-between"><Badge q={i.quality} /><span className="font-semibold tabular-nums">{ct(issueLeft(s, i))}</span></div>
                <p className="mt-2 text-xs text-muted-foreground">{i.comment} · Issued to {i.issuedTo} · {formatDate(i.date)}</p>
              </button>
            ))}
            {!open.length && <p className="text-sm text-muted-foreground">No diamonds are with a karigar.</p>}
          </div>
        </div>
      )}

      {tab === "reassort" && (
        <div className="grid grid-cols-2 gap-5 items-start">
          <div className={cn(CARD, "p-5 space-y-4")}>
            <h3 className="font-semibold flex items-center gap-2"><Shuffle className="h-4 w-4" /> Diamond Reassortment</h3>
            <Field label="Return box entry"><Dropdown label="Return box entry" value={boxId} onChange={(v) => { setBoxId(v); setSplit({}); }} options={pending.map((r) => r.id)} names={boxNames} placeholder={pending.length ? "Select return box entry" : "Nothing pending"} /></Field>
            <div className="grid grid-cols-3 gap-3">
              {qualities.map((q) => (
                <Field key={q} label={`${q} (ct)`}><Num label={`${q} ct`} value={split[q] ?? ""} onChange={(v) => setSplit((x) => ({ ...x, [q]: v }))} /></Field>
              ))}
            </div>
            {box && (
              <p className={cn("text-xs rounded-lg px-3 py-2", sorted > box.weight + 1e-9 ? "bg-rose-50 text-rose-700" : "bg-zinc-50 text-muted-foreground")}>
                Returned {ct(box.weight)} · sorted {ct(sorted)} · discrepancy {ct(Math.max(0, box.weight - sorted))}
              </p>
            )}
            <Field label="Reassorted by"><Text label="Reassorted by" value={by} onChange={setBy} placeholder="Person who did the reassortment" /></Field>
            <Field label="Quality control notes (optional)"><textarea aria-label="Quality control notes" value={qcNotes} onChange={(e) => setQcNotes(e.target.value)} placeholder="Notes about quality discrepancies or findings…" rows={3} className={cn(INPUT, "h-auto py-2")} /></Field>
            <button onClick={reassort} className="w-full h-10 rounded-lg bg-foreground text-background text-sm font-semibold hover:bg-foreground/90">Complete reassortment</button>
          </div>
          <div className={cn(CARD, "p-5 space-y-3")}>
            <h3 className="font-semibold">Pending Reassortments</h3>
            {pending.map((r) => (
              <button key={r.id} onClick={() => { setBoxId(r.id); setSplit({}); }} className={cn("w-full text-left rounded-xl border p-3.5 hover:bg-zinc-50", boxId === r.id ? "border-foreground" : "border-zinc-200")}>
                <div className="flex items-center justify-between"><Badge q={r.quality} /><Pill done={false} /></div>
                <p className="mt-2 text-sm">Weight: <b className="tabular-nums">{ct(r.weight)}</b></p>
                <p className="text-xs text-muted-foreground">Order {r.orderNo || "—"} · {r.karigar} · returned {formatDate(r.date)}</p>
              </button>
            ))}
            {!pending.length && <p className="text-sm text-muted-foreground">Nothing waiting to be sorted.</p>}
          </div>
        </div>
      )}

      {tab === "history" && (
        <div className={cn(CARD, "overflow-hidden")}>
          <p className="px-5 py-3 border-b border-border font-semibold">Return Box History</p>
          <table className="w-full text-sm tabular-nums">
            <thead><tr className="bg-zinc-50 border-b border-border">
              {["Return date", "Order", "Karigar", "Original quality", "Returned weight", "Status", "Notes", "Actions"].map((h) => <th key={h} className="px-4 first:pl-5 py-2.5 text-left text-xs font-semibold text-muted-foreground">{h}</th>)}
            </tr></thead>
            <tbody>
              {history.map((r) => (
                <tr key={r.id} className="border-b border-border last:border-0">
                  <td className="pl-5 px-4 py-2.5 text-muted-foreground whitespace-nowrap">{formatDate(r.date)}</td>
                  <td className="px-4 py-2.5">{r.orderNo || "—"}</td><td className="px-4 py-2.5">{r.karigar}</td>
                  <td className="px-4 py-2.5"><Badge q={r.quality} /></td><td className="px-4 py-2.5 font-semibold">{ct(r.weight)}</td>
                  <td className="px-4 py-2.5"><Pill done={!!r.reassort} /></td>
                  <td className="px-4 py-2.5 text-muted-foreground max-w-[240px] truncate">{r.notes || "—"}</td>
                  <td className="px-4 py-2.5">
                    {r.reassort ? <span className="text-xs text-muted-foreground">Sorted — locked</span> : (
                      <div className="flex gap-1">
                        <button aria-label={`Edit return ${r.id}`} onClick={() => setEditing(r)} className="h-7 w-7 rounded border border-border flex items-center justify-center text-muted-foreground hover:text-foreground"><Edit className="h-3.5 w-3.5" /></button>
                        <button aria-label={`Delete return ${r.id}`} onClick={() => setDeleting(r)} className="h-7 w-7 rounded border border-border flex items-center justify-center text-red-400 hover:bg-red-50"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {!history.length && <tr><td colSpan={8} className="px-5 py-10 text-center text-muted-foreground">No returns yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === "completed" && (
        <div className={cn(CARD, "overflow-hidden")}>
          <p className="px-5 py-3 border-b border-border font-semibold">Completed Reassortments</p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead><tr className="bg-zinc-50 border-b border-border">
                {["Date", "Original", ...qualities, "Discrepancy", "Reassorted by", "Notes", ""].map((h) => <th key={h} className="px-3 first:pl-5 py-2.5 text-left text-xs font-semibold text-muted-foreground whitespace-nowrap">{h}</th>)}
              </tr></thead>
              <tbody>
                {done.map((r) => (
                  <tr key={r.id} className="border-b border-border last:border-0">
                    <td className="pl-5 px-3 py-2.5 text-muted-foreground whitespace-nowrap">{formatDate(r.reassort!.date)}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap"><Badge q={r.quality} /> {ct(r.weight)}</td>
                    {qualities.map((q) => <td key={q} className="px-3 py-2.5">{r.reassort!.split[q] ? r.reassort!.split[q].toFixed(3) : "—"}</td>)}
                    <td className={cn("px-3 py-2.5 font-semibold", discrepancyOf(r) > 0 ? "text-rose-600" : "text-emerald-700")}>{ct(discrepancyOf(r))}</td>
                    <td className="px-3 py-2.5">{r.reassort!.by}</td>
                    <td className="px-3 py-2.5 text-muted-foreground max-w-[200px] truncate">{r.reassort!.notes || "—"}</td>
                    <td className="px-3 py-2.5"><button onClick={() => { setDiamondState((x) => ({ ...x, returns: x.returns.map((y) => (y.id === r.id ? { ...y, reassort: undefined } : y)) })); toast.success("Reassortment undone", { description: "The box is pending again." }); }} className="text-xs font-semibold text-sky-700 hover:underline">Undo</button></td>
                  </tr>
                ))}
                {!done.length && <tr><td colSpan={qualities.length + 6} className="px-5 py-10 text-center text-muted-foreground">No reassortments yet.</td></tr>}
              </tbody>
            </table>
          </div>
          {done.length > 0 && <p className="px-5 py-2.5 border-t border-border text-[11px] text-muted-foreground">Total sorted {ct(done.reduce((t, r) => t + sortedOf(r), 0))} · discrepancy {ct(done.reduce((t, r) => t + discrepancyOf(r), 0))}</p>}
        </div>
      )}

      <EditReturn r={editing} onClose={() => setEditing(null)} />
      <ConfirmDelete what={deleting ? `this return of ${ct(deleting.weight)} ${deleting.quality}` : null} detail="The carats count as with the karigar again."
        onCancel={() => setDeleting(null)} onConfirm={() => { if (deleting) { setDiamondState((x) => ({ ...x, returns: x.returns.filter((y) => y.id !== deleting.id) })); toast.success("Return deleted"); } setDeleting(null); }} />
    </div>
  );
}

/** Side panel: change a pending return's date, weight or notes. */
function EditReturn({ r, onClose }: { r: DiamondReturn | null; onClose: () => void }) {
  return (
    <FormModal open={!!r} onClose={onClose} icon={<PackageOpen className="h-5 w-5" />} tone="bg-sky-50" title={r ? `Edit return · ${r.quality}` : ""} subtitle="Only returns not yet reassorted can be changed." saveLabel="Save changes">
      {r && <EditBody key={r.id} r={r} onDone={onClose} />}
    </FormModal>
  );
}
function EditBody({ r, onDone }: { r: DiamondReturn; onDone: () => void }) {
  const s = useDiamondState();
  const [date, setDate] = useState(r.date);
  const [weight, setWeight] = useState(String(r.weight));
  const [notes, setNotes] = useState(r.notes);
  const issue = s.issues.find((i) => i.id === r.issueId);
  const max = issue ? issueLeft(s, issue) + r.weight : r.weight;
  return (
    <FormBody onSave={() => {
      const w = num(weight);
      if (w <= 0) return "Enter the returned weight.";
      if (w > max + 1e-9) return `Only ${ct(max)} of this issue was with ${r.karigar}.`;
      setDiamondState((x) => ({ ...x, returns: x.returns.map((y) => (y.id === r.id ? { ...y, date, weight: w, notes: notes.trim() } : y)) }));
      toast.success("Return saved"); onDone(); return null;
    }}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Return date"><DateField value={date} onChange={setDate} max={todayISO()} /></Field>
        <Field label="Returned weight (ct)" hint={`Up to ${ct(max)}`}><Num label="Returned weight" value={weight} onChange={setWeight} /></Field>
      </div>
      <Field label="Notes"><Text label="Notes" value={notes} onChange={setNotes} placeholder="Notes about the return" /></Field>
      <p className="text-xs text-muted-foreground">Karigar {r.karigar} · order {r.orderNo || "—"} · original quality {r.quality}</p>
    </FormBody>
  );
}
