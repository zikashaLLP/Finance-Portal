/** Read-only table for lists that are fixed in the app: no search, paging or actions. */
export function FixedList<T extends { id: string }>({ rows, columns }: {
  rows: T[];
  columns: { label: string; className?: string; render: (row: T) => React.ReactNode }[];
}) {
  return (
    <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/30 text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            <th className="px-5 py-3.5 w-12">Sr.</th>
            {columns.map((c) => <th key={c.label} className={`px-5 py-3.5 ${c.className ?? ""}`}>{c.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id} className="border-b border-border last:border-0">
              <td className="px-5 py-3.5 text-xs text-muted-foreground tabular-nums">{i + 1}</td>
              {columns.map((c) => <td key={c.label} className="px-5 py-3.5">{c.render(r)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
