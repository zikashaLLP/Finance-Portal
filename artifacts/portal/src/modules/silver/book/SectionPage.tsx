import { useState } from "react";
import { Eye, Lock, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppModal } from "@/shared/components/AppModal";
import Pagination from "@/shared/components/Pagination";
import { cn, formatDate } from "@/lib/utils";
import { fmtINR, fmtW, purityLabel } from "@/modules/silver/lib/silverCalc";
import { useSilverBook } from "./SilverBook";
import { EntryDetails } from "./EntryDetails";
import { FormModal, type FormProps } from "./forms/parts";
import { ALL_DATES, DateFilter, inRange, type DateRange } from "./DateFilter";
import { entryPhone, partyTypeOf, PARTY_TYPE_NAME, showPhone } from "./contacts";
import { isIn, lotName, r3, tabOf, type BookEntry, type OldStock, type Section, type Tab } from "./model";

export interface Column { head: string; right?: boolean; cell: (e: BookEntry) => React.ReactNode; text?: (e: BookEntry) => string }
export interface TabDef {
  columns: Column[];
  Form: React.ComponentType<FormProps>;
  addLabel: string;
  addTitle: string;
  editTitle: string | ((e: BookEntry) => string);
  subtitle: string;
}

/** A tab that isn't a list of entries, e.g. melting in Old Silver. It gets the same search and date filter. */
export interface ExtraTab { id: string; label: string; count?: number; render: (filter: { q: string; range: DateRange }) => React.ReactNode; action?: React.ReactNode }

const TABS: { id: Tab; label: string }[] = [{ id: "purchase", label: "Purchase" }, { id: "sell", label: "Sell" }, { id: "issue", label: "Issue" }];
const TONE: Record<Tab, string> = { purchase: "bg-emerald-50", sell: "bg-rose-50", issue: "bg-orange-50" };

/* ── shared columns ── */
export const dateCol: Column = { head: "Date", cell: (e) => <span className="text-muted-foreground whitespace-nowrap">{formatDate(e.date)}</span>, text: (e) => formatDate(e.date) };
export const partyCol = (head: string): Column => ({
  head,
  text: (e) => `${e.party} ${entryPhone(e)} ${showPhone(entryPhone(e))} ${PARTY_TYPE_NAME[partyTypeOf(e) ?? "client"]}`,
  cell: (e) => <><p className="font-medium leading-6 flex items-center gap-1.5 whitespace-nowrap">{e.party}{partyTypeOf(e) && <PartyTag e={e} />}</p>{entryPhone(e) && <p className="text-[11px] text-muted-foreground whitespace-nowrap">{showPhone(entryPhone(e))}</p>}</>,
});
function PartyTag({ e }: { e: BookEntry }) {
  const t = partyTypeOf(e);
  if (!t) return null;
  return <span className={cn("text-[10px] font-semibold px-1.5 py-px rounded", t === "vendor" ? "bg-indigo-50 text-indigo-700" : "bg-teal-50 text-teal-700")}>{PARTY_TYPE_NAME[t]}</span>;
}
export const purityCol: Column = { head: "Purity", cell: (e) => <span className="whitespace-nowrap">{purityLabel(e.purity)}</span>, text: (e) => purityLabel(e.purity) };
export const weightCol = (head = "Weight", signed = false): Column => ({
  head, right: true, text: (e) => fmtW(e.weight),
  cell: (e) => (
    <span className={cn("font-semibold whitespace-nowrap", signed && (isIn(e.kind) ? "text-emerald-700" : "text-orange-700"))}>
      {signed ? (isIn(e.kind) ? "+" : "−") : ""}{fmtW(e.weight)}
    </span>
  ),
});
export const rateCol: Column = { head: "Rate / g", right: true, cell: (e) => <span className="whitespace-nowrap">{fmtINR(e.rate)}</span> };
export const amountCol: Column = {
  head: "Amount", right: true, text: (e) => String(e.amount + e.gst),
  cell: (e) => <><p className="font-semibold whitespace-nowrap">{fmtINR(e.amount + e.gst)}</p><p className="text-[11px] text-muted-foreground whitespace-nowrap">{e.payment}{e.gst ? " · with GST" : ""}</p></>,
};
export const noteCol: Column = { head: "Note", cell: (e) => <span className="text-muted-foreground">{e.note || "—"}</span>, text: (e) => e.note };
export const typeCol: Column = {
  head: "Type", text: (e) => (e.kind === "return" ? "Returned" : "Given"),
  cell: (e) => (
    <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full", e.kind === "return" ? "bg-emerald-50 text-emerald-700" : "bg-orange-50 text-orange-700")}>
      {e.kind === "return" ? "Returned" : "Given"}
    </span>
  ),
};

export function StockCard({ title, weight, sub, icon: Icon, tint, corner, actions, children }: {
  title: string; weight: number; sub: string; icon: React.ElementType; tint: string; children?: React.ReactNode;
  /** Small item in the top right corner. */
  corner?: React.ReactNode;
  /** Buttons beside the weight. */
  actions?: React.ReactNode;
}) {
  return (
    <section aria-label={title} className="w-fit min-w-[320px] bg-card border border-border rounded-2xl shadow-sm px-4 py-3.5">
      <div className="flex items-center gap-2.5">
        <span className={cn("h-8 w-8 rounded-lg flex items-center justify-center", tint)}><Icon className="h-4 w-4" /></span>
        <h2 className="text-sm font-medium text-muted-foreground whitespace-nowrap">{title}</h2>
        {corner && <div className="ml-auto pl-2">{corner}</div>}
      </div>
      <div className="mt-2 flex items-center justify-between gap-4">
        <p className="text-3xl font-semibold tabular-nums tracking-tight">{fmtW(weight)}</p>
        {actions && <div className="flex gap-1.5">{actions}</div>}
      </div>
      <div className="flex items-center justify-between gap-4 min-h-6">
        <p className="text-xs text-muted-foreground">{sub}</p>
        {children}
      </div>
    </section>
  );
}

const PAGE = 10;

function describe(all: BookEntry[]) {
  const what = all.length > 1 ? `${all.length} items` : all[0].item;
  return [all[0].party, what, fmtW(r3(all.reduce((t, e) => t + e.weight, 0))), formatDate(all[0].date)].filter(Boolean).join(" · ");
}

export function SectionPage({ section, icon, cards, tabs, extraTabs = [], rowAction, groupOf, lock }: {
  section: Section;
  icon: React.ReactNode;
  /** `show` switches to a tab, e.g. one of the extra tabs. */
  cards: (add: (tab: Tab, stock?: OldStock) => void, show: (tab: string) => void) => React.ReactNode;
  tabs: Record<Tab, TabDef>;
  /** Tabs after Purchase, Sell and Issue. */
  extraTabs?: ExtraTab[];
  rowAction?: (e: BookEntry) => React.ReactNode;
  /** Entries shown and deleted as one row (an old silver lot). The first one stands for the row. */
  groupOf?: (e: BookEntry) => BookEntry[];
  /** Why a row can't be changed, or null. */
  lock?: (e: BookEntry) => string | null;
}) {
  const { entries, saveEntries } = useSilverBook();
  const [current, setTab] = useState<string>("purchase");
  const other = extraTabs.find((t) => t.id === current) ?? null;
  const tab: Tab = other ? "purchase" : (current as Tab); // the entry tab behind an extra one, so the code below stays simple
  const [search, setSearch] = useState("");
  const [range, setRange] = useState(ALL_DATES); // stays on when the tab changes
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(PAGE);
  /* kept while the modal fades out, so its content doesn't jump */
  const [form, setForm] = useState<{ open: boolean; tab: Tab; editing: BookEntry | null; stock?: OldStock; n: number }>({ open: false, tab: "purchase", editing: null, n: 0 });
  /* holds the entries themselves: they are gone from the store while the dialog fades out */
  const [del, setDel] = useState<{ open: boolean; all: BookEntry[] }>({ open: false, all: [] });

  const [view, setView] = useState<{ open: boolean; all: BookEntry[] }>({ open: false, all: [] });

  const def = tabs[tab];
  const q = search.trim().toLowerCase();
  const mine = entries.filter((e) => e.section === section);
  const rows = mine
    .filter((e) => tabOf(e.kind) === tab && inRange(e.date, range) && (!groupOf || groupOf(e)[0].id === e.id))
    .filter((e) => !q || [...def.columns.map((c) => c.text?.(e) ?? ""), e.note].some((t) => t.toLowerCase().includes(q)))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const at = Math.min(page, pages);
  const shown = rows.slice((at - 1) * size, at * size);

  const openForm = (editing: BookEntry | null) => setForm((f) => ({ open: true, tab, editing, n: f.n + 1 }));
  /* from a stock card: show the matching tab too, so the new entry is in view */
  const show = (to: string) => { setTab(to); setPage(1); setSearch(""); };
  const add = (to: Tab, stock?: OldStock) => {
    setTab(to); setPage(1); setSearch("");
    setForm((f) => ({ open: true, tab: to, editing: null, stock, n: f.n + 1 }));
  };
  const closeForm = () => setForm((f) => ({ ...f, open: false }));
  const formDef = tabs[form.tab];

  function remove() {
    const all = del.all;
    const e = all[0];
    setDel((d) => ({ ...d, open: false }));
    if (!e) return;
    const err = saveEntries([], all.map((x) => x.id));
    if (err) { toast.error("Can't delete this entry", { description: err }); return; }
    toast(e.lot ? `Lot ${lotName(e.lot)} deleted` : "Entry deleted", { action: { label: "Undo", onClick: () => { const bad = saveEntries(all); if (bad) toast.error(bad); } } });
  }

  return (
    <div className="h-full overflow-y-auto no-scrollbar px-8 pt-6 pb-8 space-y-6">
      <div className="flex flex-wrap gap-4">{cards(add, show)}</div>

      <div className="space-y-4">
        <div className="flex items-center gap-3 flex-wrap">
          <div role="tablist" className="flex items-center gap-1 bg-zinc-200 rounded-xl p-1">
            {[...TABS, ...extraTabs].map((t) => (
              <button key={t.id} role="tab" aria-selected={current === t.id} onClick={() => show(t.id)}
                className={cn("flex items-center gap-1.5 px-5 py-1.5 text-sm font-medium rounded-lg transition-colors", current === t.id ? "bg-white text-foreground shadow-sm" : "text-zinc-600 hover:text-foreground")}>
                {t.label}
                {"count" in t && !!t.count && <span className="text-[11px] font-semibold min-w-5 h-5 px-1.5 rounded-full bg-zinc-900/10 flex items-center justify-center">{t.count}</span>}
              </button>
            ))}
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <input aria-label="Search" placeholder="Search…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="h-9 w-52 pl-8 pr-3 rounded-lg border border-border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-foreground/15" />
          </div>
          <DateFilter value={range} onChange={(r) => { setRange(r); setPage(1); }} />
          <div className="flex items-center gap-2 ml-auto">
            {other ? other.action : <button onClick={() => openForm(null)} className="flex items-center gap-1.5 h-9 px-4 rounded-lg bg-foreground text-background text-sm font-semibold hover:bg-foreground/90 whitespace-nowrap">
              <Plus className="h-4 w-4" /> {def.addLabel}
            </button>}
          </div>
        </div>

        {other ? other.render({ q, range }) : <>
        <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead>
                <tr className="border-b border-border bg-zinc-50">
                  {def.columns.map((c) => <th key={c.head} className={cn("px-3 first:pl-4 py-3 text-xs font-semibold text-muted-foreground whitespace-nowrap", c.right ? "text-right" : "text-left")}>{c.head}</th>)}
                  <th className="px-3 py-3 sticky right-0 bg-zinc-50"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {shown.map((e) => {
                  const locked = lock?.(e) ?? null;
                  return (
                    <tr key={e.id} className="border-b border-border last:border-0 group hover:bg-zinc-50">
                      {def.columns.map((c) => <td key={c.head} className={cn("px-3 first:pl-4 py-3", groupOf && "align-top", c.right && "text-right")}>{c.cell(e)}</td>)}
                      <td className={cn("px-3 py-3 sticky right-0 bg-card group-hover:bg-zinc-50", groupOf && "align-top")}>
                        <div className="flex items-center justify-end gap-1.5">
                          {rowAction?.(e)}
                          <button aria-label={`View ${e.party}`} title="View details" onClick={() => setView({ open: true, all: groupOf?.(e) ?? [e] })} className="h-8 w-8 flex items-center justify-center rounded-md border border-border text-muted-foreground hover:text-foreground hover:bg-muted"><Eye className="h-3.5 w-3.5" /></button>
                          {locked ? (
                            <span title={locked} className="h-8 px-2 flex items-center gap-1 text-[11px] text-muted-foreground whitespace-nowrap"><Lock className="h-3 w-3" /> Locked</span>
                          ) : (
                            <>
                              <button aria-label={`Edit ${e.party}`} title="Edit" onClick={() => openForm(e)} className="h-8 w-8 flex items-center justify-center rounded-md border border-border text-muted-foreground hover:text-foreground hover:bg-muted"><Pencil className="h-3.5 w-3.5" /></button>
                              <button aria-label={`Delete ${e.party}`} title="Delete" onClick={() => setDel({ open: true, all: groupOf?.(e) ?? [e] })} className="h-8 w-8 flex items-center justify-center rounded-md border border-border text-muted-foreground hover:text-red-600 hover:bg-red-50"><Trash2 className="h-3.5 w-3.5" /></button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!shown.length && (
                  <tr><td colSpan={def.columns.length + 1} className="px-4 py-14 text-center text-sm text-muted-foreground">{q ? "Nothing matches your search." : range.from || range.to ? "Nothing on these dates." : `Nothing here yet. Use “${def.addLabel}” to add the first one.`}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        {rows.length > PAGE && <Pagination page={at} totalPages={pages} onPageChange={setPage} totalItems={rows.length} pageSize={size} onPageSizeChange={(s) => { setSize(s); setPage(1); }} itemLabel="entries" />}
        </>}
      </div>

      <FormModal open={form.open} onClose={closeForm} icon={icon} tone={TONE[form.tab]}
        title={!form.editing ? formDef.addTitle : typeof formDef.editTitle === "string" ? formDef.editTitle : formDef.editTitle(form.editing)} subtitle={formDef.subtitle} saveLabel={form.editing ? "Save changes" : "Save"}>
        <formDef.Form key={form.n} editing={form.editing} stock={form.stock} onDone={closeForm} />
      </FormModal>

      <EntryDetails open={view.open} all={view.all} icon={icon} onClose={() => setView((v) => ({ ...v, open: false }))} />

      <AppModal open={del.open} onClose={() => setDel((d) => ({ ...d, open: false }))} maxWidth="sm:max-w-[400px]" headerBg="bg-red-50"
        icon={<div className="h-10 w-10 rounded-xl flex items-center justify-center bg-red-100 text-red-600"><Trash2 className="h-5 w-5" /></div>}
        title={del.all[0]?.lot ? `Delete lot ${lotName(del.all[0].lot)}?` : "Delete this entry?"} subtitle={del.all.length ? describe(del.all) : ""}
        primaryLabel="Delete" onPrimary={remove}>
        <p className="px-6 py-4 text-sm text-muted-foreground">The stock is recalculated straight away.</p>
      </AppModal>
    </div>
  );
}
