import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { useStock } from "@/modules/stock/book/StockStore";
import { Thumb } from "@/modules/stock/book/StockPage";
import { METAL, specs } from "@/modules/stock/book/model";
import { AuditTable, when } from "./AuditTable";

export default function RestoreItems() {
  const { deletions, restore } = useStock();
  const open = deletions.filter((d) => !d.restoredAt).sort((a, b) => b.at.localeCompare(a.at));
  return (
    <AuditTable icon={RotateCcw} title="Restore Items" subtitle="Deleted stock pieces that can be brought back"
      heads={["Piece", "Stock", "Specifications", "Deleted on", "Reason"]} empty="No deleted pieces to restore."
      rows={open.map((d) => ({
        id: d.id, date: d.at, metal: d.piece.metal,
        text: [d.piece.stockId, d.piece.itemName, d.reason].join(" "),
        cells: [
          <div className="flex items-center gap-2.5"><Thumb p={d.piece} size="h-9 w-9" /><div><p className="font-semibold whitespace-nowrap">{d.piece.stockId}</p><p className="text-[11px] text-muted-foreground">{d.piece.itemName}</p></div></div>,
          METAL[d.piece.metal].name,
          <span className="text-muted-foreground whitespace-nowrap">{specs(d.piece).join(" · ")}</span>,
          <span className="whitespace-nowrap text-muted-foreground">{when(d.at)}<br /><span className="text-[11px]">by {d.by}</span></span>,
          <span className="block max-w-[240px]">{d.reason}</span>,
        ],
        actions: (
          <button onClick={() => { const err = restore(d.id); if (err) toast.error("Can't restore", { description: err }); else toast.success(`${d.piece.stockId} restored`, { description: `Back in ${METAL[d.piece.metal].name} stock.` }); }}
            className="flex items-center gap-1.5 h-8 px-3 rounded-lg bg-foreground text-background text-xs font-semibold whitespace-nowrap hover:bg-foreground/90">
            <RotateCcw className="h-3.5 w-3.5" /> Restore
          </button>
        ),
      }))} />
  );
}
