import { useState } from "react";
import { Search } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Pagination from "@/shared/components/Pagination";
import { cn } from "@/lib/utils";
import { ALL_DATES, DateFilter, inRange, type DateRange } from "@/modules/gold/book/DateFilter";
import { METAL, type Metal } from "@/modules/stock/book/model";

export interface AuditRow { id: string; date: string; metal: Metal | "mixed"; text: string; cells: React.ReactNode[]; actions?: React.ReactNode }

const PAGE = 10;

/** Header, search, date and metal filter, and a paged table: shared by the Audit pages. */
export function AuditTable({ icon: Icon, title, subtitle, heads, rows, empty, note }: {
  icon: React.ElementType; title: string; subtitle: string; heads: string[]; rows: AuditRow[]; empty: string; note?: React.ReactNode;
}) {
  const [search, setSearch] = useState("");
  const [range, setRange] = useState<DateRange>(ALL_DATES);
  const [metal, setMetal] = useState("all");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(PAGE);
  const q = search.trim().toLowerCase();
  const list = rows.filter((r) => inRange(r.date.slice(0, 10), range) && (metal === "all" || r.metal === metal || r.metal === "mixed") && (!q || r.text.toLowerCase().includes(q)));
  const pages = Math.max(1, Math.ceil(list.length / size));
  const at = Math.min(page, pages);
  const shown = list.slice((at - 1) * size, at * size);
  const hasActions = rows.some((r) => r.actions);

  return (
    <div className="h-full overflow-y-auto no-scrollbar px-8 pt-6 pb-8 space-y-4">
      <div className="flex items-center gap-3">
        <span className="h-10 w-10 rounded-xl bg-zinc-100 flex items-center justify-center"><Icon className="h-5 w-5" /></span>
        <div><h2 className="text-lg font-semibold leading-tight">{title}</h2><p className="text-xs text-muted-foreground">{subtitle}</p></div>
      </div>
      {note}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input aria-label="Search" placeholder="Search…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="h-9 w-60 pl-8 pr-3 rounded-lg border border-border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-foreground/15" />
        </div>
        <DateFilter value={range} onChange={(r) => { setRange(r); setPage(1); }} />
        <Select value={metal} onValueChange={(v) => { setMetal(v); setPage(1); }}>
          <SelectTrigger aria-label="Stock" className={cn("h-9 w-auto min-w-[130px] rounded-lg text-sm bg-card", metal !== "all" && "border-foreground")}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Stock: All</SelectItem>
            {(Object.keys(METAL) as Metal[]).map((m) => <SelectItem key={m} value={m}>{METAL[m].name}</SelectItem>)}
          </SelectContent>
        </Select>
        <span className="ml-auto text-xs text-muted-foreground tabular-nums">{list.length} of {rows.length}</span>
      </div>
      <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="border-b border-border bg-zinc-50 text-left">
                {heads.map((h) => <th key={h} className="px-3 first:pl-4 py-3 text-xs font-semibold text-muted-foreground whitespace-nowrap">{h}</th>)}
                {hasActions && <th className="px-3 py-3"><span className="sr-only">Actions</span></th>}
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} className="border-b border-border last:border-0 hover:bg-zinc-50 align-top">
                  {r.cells.map((c, i) => <td key={heads[i]} className="px-3 first:pl-4 py-3">{c}</td>)}
                  {hasActions && <td className="px-3 py-3"><div className="flex justify-end gap-1.5">{r.actions}</div></td>}
                </tr>
              ))}
              {!shown.length && <tr><td colSpan={heads.length + 1} className="px-4 py-14 text-center text-sm text-muted-foreground">{q || range.from || range.to || metal !== "all" ? "Nothing matches these filters." : empty}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {list.length > PAGE && <Pagination page={at} totalPages={pages} onPageChange={setPage} totalItems={list.length} pageSize={size} onPageSizeChange={(s) => { setSize(s); setPage(1); }} itemLabel="records" />}
    </div>
  );
}

export const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
