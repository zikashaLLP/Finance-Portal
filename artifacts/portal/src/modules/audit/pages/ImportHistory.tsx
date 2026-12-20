import { History } from "lucide-react";
import { useStock } from "@/modules/stock/book/StockStore";
import { METAL } from "@/modules/stock/book/model";
import { AuditTable, when } from "./AuditTable";

export default function ImportHistory() {
  const { imports } = useStock();
  return (
    <AuditTable icon={History} title="Import History" subtitle="Stock files imported into the system"
      note={<p className="text-xs text-amber-800 bg-amber-50 rounded-lg px-3 py-2">Sample records. Importing a stock file is not built yet; each import will be listed here when it is.</p>}
      heads={["Imported on", "File", "Stock", "Added", "Failed", "By", "Note"]} empty="Nothing imported yet."
      rows={[...imports].sort((a, b) => b.at.localeCompare(a.at)).map((r) => ({
        id: r.id, date: r.at, metal: r.metal, text: [r.file, r.by, r.note].join(" "),
        cells: [
          <span className="whitespace-nowrap text-muted-foreground">{when(r.at)}</span>,
          <span className="font-medium">{r.file}</span>,
          METAL[r.metal].name,
          <span className="font-semibold text-emerald-700">{r.added}</span>,
          <span className={r.failed ? "font-semibold text-red-600" : "text-muted-foreground"}>{r.failed}</span>,
          <span className="whitespace-nowrap">{r.by}</span>,
          <span className="text-muted-foreground">{r.note || "—"}</span>,
        ],
      }))} />
  );
}
