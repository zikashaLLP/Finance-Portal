import { useState } from "react";
import { Edit, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn, formatDate } from "@/lib/utils";
import { activeQualities, useDiamondQualities } from "@/modules/settings/data/diamondQualities";
import ConfirmDelete from "../components/ConfirmDelete";
import DiamondTxForm, { type Tx, type TxKind, type TxTarget } from "../components/DiamondTxForm";

/* Each purchase or issue keeps its own row; issues may also carry vendor-free notes. */
type PurchaseRow = Tx & { price: number };
type IssueRow    = Tx & { issuedTo: string; comment: string };

type Quality = {
  id: string;
  name: string;
  purchases: PurchaseRow[];
  issues: IssueRow[];
};

const SAMPLE: Quality[] = [
  {
    id:"shade", name:"SHADE",
    purchases:[
      { id:"t1", date:"2026-01-28", weight:3.285, price:10512   },
      { id:"t2", date:"2025-12-20", weight:4.370, price:15200   },
      { id:"t3", date:"2025-12-20", weight:4.370, price:13064   },
    ],
    issues:[
      { id:"t4", date:"2026-03-18", weight:5.122, issuedTo:"Karigar 7",  comment:"Order 1490" },
      { id:"t5", date:"2026-02-05", weight:4.370, issuedTo:"Karigar 12", comment:"Bulk issue" },
    ],
  },
  {
    id:"4d", name:"4D",
    purchases:[
      { id:"t6", date:"2026-10-07",  weight:2.500, price:8500    },
      { id:"t7", date:"2026-09-15",  weight:4.623, price:12000   },
    ],
    issues:[
      { id:"t8", date:"2026-10-10", weight:0.300, issuedTo:"Karigar 23", comment:"Ring set" },
    ],
  },
  {
    id:"cvd", name:"CVD",
    purchases:[
      { id:"t9", date:"2026-07-10",  weight:2.500, price:48000   },
      { id:"t10", date:"2026-07-04",   weight:0.800, price:16000   },
      { id:"t11", date:"2026-07-01",   weight:2.100, price:29400   },
    ],
    issues:[
      { id:"t12", date:"2026-07-14",  weight:3.170, issuedTo:"Karigar 23", comment:"Order 1525" },
    ],
  },
  {
    id:"2d", name:"2D",
    purchases:[
      { id:"t13", date:"2026-06-20",  weight:5.000, price:25000   },
    ],
    issues:[
      { id:"t14", date:"2026-07-14",  weight:0.020, issuedTo:"Karigar 23", comment:"Order 1524" },
      { id:"t15", date:"2026-07-14",  weight:0.050, issuedTo:"Karigar 23", comment:"Order 1523" },
      { id:"t16", date:"2026-07-10",  weight:4.860, issuedTo:"Karigar 12", comment:"Bulk issue"  },
    ],
  },
  {
    id:"1d", name:"1D",
    purchases:[
      { id:"t17", date:"2026-07-13",  weight:10.000, price:450000 },
    ],
    issues:[
      { id:"t18", date:"2026-07-14",  weight:1.640, issuedTo:"Karigar 7",  comment:"Order 2012" },
    ],
  },
  {
    id:"solitaire", name:"Solitaire",
    purchases:[
      { id:"t19", date:"2026-07-04",   weight:1.500, price:96171   },
    ],
    issues:[],
  },
];

const fmtINR = (n: number) =>
  "₹" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n);

const sum = (rows: Tx[]) => rows.reduce((s, r) => s + r.weight, 0);
const stockOf = (q: Quality) => sum(q.purchases) - sum(q.issues);
const byDate = <T extends Tx>(rows: T[]) => [...rows].sort((a, b) => b.date.localeCompare(a.date));

const ICON_BTN = "h-7 w-7 rounded border border-border flex items-center justify-center transition-colors";

type Pending = { kind: TxKind; quality: string; tx: Tx };

function PurchaseTable({ q, onEdit, onDelete }: { q: Quality; onEdit: (t: Tx) => void; onDelete: (t: Tx) => void }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-border bg-muted/30">
          {["Date", "Weight (ct)", "Rate (₹/ct)", "Vendor", "Actions"].map((h) => <th key={h} className="text-left px-5 py-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">{h}</th>)}
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {byDate(q.purchases).map((r) => (
          <tr key={r.id} className="hover:bg-muted/20">
            <td className="px-5 py-3.5 text-xs text-muted-foreground whitespace-nowrap">{formatDate(r.date)}</td>
            <td className="px-5 py-3.5 text-xs font-semibold tabular-nums">{r.weight.toFixed(3)}</td>
            <td className="px-5 py-3.5 text-xs tabular-nums">{fmtINR(r.price / r.weight)} <span className="text-[10px] text-muted-foreground">({fmtINR(r.price)} total)</span></td>
            <td className="px-5 py-3.5 text-xs">{r.vendor || <span className="text-muted-foreground">—</span>}</td>
            <td className="px-5 py-3.5">
              <div className="flex items-center gap-1">
                <button aria-label={`Edit purchase of ${formatDate(r.date)}`} onClick={() => onEdit(r)} className={cn(ICON_BTN, "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground")}><Edit className="h-3.5 w-3.5" /></button>
                <button aria-label={`Delete purchase of ${formatDate(r.date)}`} onClick={() => onDelete(r)} className={cn(ICON_BTN, "text-red-400 hover:bg-red-50 hover:border-red-200")}><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </td>
          </tr>
        ))}
        {!q.purchases.length && <tr><td colSpan={5} className="px-5 py-8 text-center text-xs text-muted-foreground">No purchases yet.</td></tr>}
      </tbody>
      <tfoot><tr className="border-t border-border"><td colSpan={5} className="px-5 py-3 text-xs font-semibold">Total purchased: {sum(q.purchases).toFixed(3)} ct <span className="float-right font-normal text-muted-foreground">{q.purchases.length} records</span></td></tr></tfoot>
    </table>
  );
}

function IssueTable({ q, onEdit, onDelete }: { q: Quality; onEdit: (t: Tx) => void; onDelete: (t: Tx) => void }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-border bg-muted/30">
          {["Date", "Weight (ct)", "Issued to", "Comment", "Actions"].map((h) => <th key={h} className="text-left px-5 py-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">{h}</th>)}
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {byDate(q.issues).map((r) => (
          <tr key={r.id} className="hover:bg-muted/20">
            <td className="px-5 py-3.5 text-xs text-muted-foreground whitespace-nowrap">{formatDate(r.date)}</td>
            <td className="px-5 py-3.5 text-xs font-semibold tabular-nums">{r.weight.toFixed(3)}</td>
            <td className="px-5 py-3.5 text-xs">{r.issuedTo}</td>
            <td className="px-5 py-3.5 text-xs text-muted-foreground">{r.comment || "—"}</td>
            <td className="px-5 py-3.5">
              <div className="flex items-center gap-1">
                <button aria-label={`Edit issue of ${formatDate(r.date)}`} onClick={() => onEdit(r)} className={cn(ICON_BTN, "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground")}><Edit className="h-3.5 w-3.5" /></button>
                <button aria-label={`Delete issue of ${formatDate(r.date)}`} onClick={() => onDelete(r)} className={cn(ICON_BTN, "text-red-400 hover:bg-red-50 hover:border-red-200")}><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </td>
          </tr>
        ))}
        {!q.issues.length && <tr><td colSpan={5} className="px-5 py-8 text-center text-xs text-muted-foreground">Nothing issued yet.</td></tr>}
      </tbody>
      <tfoot><tr className="border-t border-border"><td colSpan={5} className="px-5 py-3 text-xs font-semibold">Total issued: {sum(q.issues).toFixed(3)} ct <span className="float-right font-normal text-muted-foreground">{q.issues.length} records</span></td></tr></tfoot>
    </table>
  );
}

export default function DiamondQualityTracking() {
  const [qualities, setQualities] = useState<Quality[]>(SAMPLE);
  const [activeId, setActiveId] = useState(SAMPLE[0].id);
  const [sub, setSub] = useState<TxKind>("purchase");
  const [form, setForm] = useState<TxTarget | null>(null);
  const [deleting, setDeleting] = useState<Pending | null>(null);
  const settings = useDiamondQualities();

  const active = qualities.find((q) => q.id === activeId) ?? qualities[0];
  const totalStock = qualities.reduce((s, q) => s + stockOf(q), 0);
  /* the picker offers every tracked quality plus the active loose (Parcel) and solitaire qualities from Settings */
  const names = [...new Set([...qualities.map((q) => q.name), ...activeQualities(settings, "Parcel"), ...activeQualities(settings, "Solitaire")])];

  const stockFor = (name: string, exceptIssueId?: string) => {
    const q = qualities.find((x) => x.name === name);
    return q ? sum(q.purchases) - sum(q.issues.filter((i) => i.id !== exceptIssueId)) : 0;
  };

  function save(kind: TxKind, name: string, tx: Tx, before?: { kind: TxKind; quality: string }) {
    setQualities((list) => {
      let next = before
        ? list.map((q) => q.name !== before.quality ? q : { ...q, purchases: q.purchases.filter((r) => r.id !== tx.id), issues: q.issues.filter((r) => r.id !== tx.id) })
        : list;
      if (!next.some((q) => q.name === name)) next = [...next, { id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), name, purchases: [], issues: [] }];
      return next.map((q) => q.name !== name ? q : kind === "purchase"
        ? { ...q, purchases: [...q.purchases, tx as PurchaseRow] }
        : { ...q, issues: [...q.issues, { ...tx, issuedTo: tx.issuedTo ?? "", comment: tx.comment ?? "" }] });
    });
    const id = qualities.find((q) => q.name === name)?.id ?? name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    setActiveId(id); setSub(kind);
    toast.success(before ? "Changes saved" : kind === "purchase" ? `Purchase of ${tx.weight.toFixed(3)} ct ${name} added` : `${tx.weight.toFixed(3)} ct ${name} issued to ${tx.issuedTo}`);
  }

  function askDelete(kind: TxKind, tx: Tx) {
    if (kind === "purchase" && stockOf(active) - tx.weight < -1e-9) {
      toast.error("Can't delete this purchase", { description: `More ${active.name} has been issued than would be left. Delete or change the issues first.` });
      return;
    }
    setDeleting({ kind, quality: active.name, tx });
  }

  function doDelete() {
    if (!deleting) return;
    const { kind, quality, tx } = deleting;
    setQualities((list) => list.map((q) => q.name !== quality ? q : kind === "purchase" ? { ...q, purchases: q.purchases.filter((r) => r.id !== tx.id) } : { ...q, issues: q.issues.filter((r) => r.id !== tx.id) }));
    toast.success(`${kind === "purchase" ? "Purchase" : "Issue"} deleted`);
    setDeleting(null);
  }

  return (
    <div className="w-full flex flex-col h-full">
      <div className="px-8 py-3 border-b border-border shrink-0 flex items-center justify-end gap-2">
        <div className="px-4 py-1.5 rounded-lg border border-border bg-card text-xs font-semibold text-muted-foreground">
          Total Stock: <span className="text-foreground tabular-nums">{totalStock.toFixed(3)} ct</span>
        </div>
        <button onClick={() => toast.info("Ledger sync needs the server", { description: "It will post diamond purchases and issues to Accounts once the backend is connected." })}
          className="flex items-center gap-1.5 h-9 px-3 rounded-lg border border-border text-sm font-medium hover:bg-sidebar-accent transition-colors">
          <RefreshCw className="h-3.5 w-3.5" /> Sync to Ledger
        </button>
        <button onClick={() => setForm({ mode: "add", quality: active.name })}
          className="flex items-center gap-1.5 h-9 px-4 rounded-lg bg-foreground text-background text-sm font-medium hover:bg-foreground/90 transition-colors">
          <Plus className="h-3.5 w-3.5" /> Add Transaction
        </button>
      </div>

      <div className="border-b border-border bg-muted/20 px-4 shrink-0 overflow-x-auto no-scrollbar flex items-center gap-1">
        {qualities.map((q) => (
          <button key={q.id} onClick={() => setActiveId(q.id)}
            className={cn("flex items-center gap-2 shrink-0 px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap border-b-2 -mb-px",
              active.id === q.id ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
            {q.name}
            <span className={cn("text-[11px] tabular-nums px-1.5 py-0.5 rounded-full font-semibold", active.id === q.id ? "bg-emerald-100 text-emerald-700" : "bg-muted text-muted-foreground")}>
              {stockOf(q).toFixed(2)}ct
            </span>
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar p-8">
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-border">
            <div className="flex items-center gap-1 bg-muted/40 rounded-lg p-1">
              {(["purchase", "issue"] as TxKind[]).map((k) => (
                <button key={k} onClick={() => setSub(k)}
                  className={cn("px-4 py-1.5 rounded-md text-xs font-semibold transition-colors", sub === k ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}>
                  {k === "purchase" ? "Purchase History" : "Issue History"} <span className="ml-1 tabular-nums">({k === "purchase" ? active.purchases.length : active.issues.length})</span>
                </button>
              ))}
            </div>
            <div className="text-sm font-semibold">Stock: <span className="text-emerald-600 tabular-nums">{stockOf(active).toFixed(3)} ct</span></div>
          </div>
          {sub === "purchase"
            ? <PurchaseTable q={active} onEdit={(tx) => setForm({ mode: "edit", kind: "purchase", quality: active.name, tx })} onDelete={(tx) => askDelete("purchase", tx)} />
            : <IssueTable q={active} onEdit={(tx) => setForm({ mode: "edit", kind: "issue", quality: active.name, tx })} onDelete={(tx) => askDelete("issue", tx)} />}
        </div>
      </div>

      <DiamondTxForm target={form} qualities={names} stockOf={stockFor} onClose={() => setForm(null)} onSave={save} />
      <ConfirmDelete what={deleting ? `this ${deleting.kind} of ${deleting.tx.weight.toFixed(3)} ct ${deleting.quality}` : null}
        detail={deleting?.kind === "purchase" ? "The quality's stock goes down by this weight." : "The weight goes back into stock."}
        onCancel={() => setDeleting(null)} onConfirm={doDelete} />
    </div>
  );
}
