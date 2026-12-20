import { useState } from "react";
import { Eye, ShieldAlert } from "lucide-react";
import { useStock } from "@/modules/stock/book/StockStore";
import { PieceDetails, Thumb } from "@/modules/stock/book/StockPage";
import { METAL, type StockPiece } from "@/modules/stock/book/model";
import { AuditTable, when } from "./AuditTable";

export default function DeletionAudit() {
  const { deletions } = useStock();
  const [view, setView] = useState<StockPiece | null>(null);
  return (
    <>
      <AuditTable icon={ShieldAlert} title="Deletion Audit" subtitle="Every stock piece that was deleted: when, by whom and why"
        heads={["Deleted on", "Piece", "Stock", "Reason", "Deleted by", "Now"]} empty="Nothing has been deleted."
        rows={[...deletions].sort((a, b) => b.at.localeCompare(a.at)).map((d) => ({
          id: d.id, date: d.at, metal: d.piece.metal,
          text: [d.piece.stockId, d.piece.itemName, d.reason, d.by].join(" "),
          cells: [
            <span className="whitespace-nowrap text-muted-foreground">{when(d.at)}</span>,
            <div className="flex items-center gap-2.5"><Thumb p={d.piece} size="h-9 w-9" /><div><p className="font-semibold whitespace-nowrap">{d.piece.stockId}</p><p className="text-[11px] text-muted-foreground">{d.piece.itemName}</p></div></div>,
            METAL[d.piece.metal].name,
            <span className="block max-w-[280px]">{d.reason}</span>,
            <span className="whitespace-nowrap">{d.by}</span>,
            d.restoredAt
              ? <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 whitespace-nowrap">Restored {when(d.restoredAt)}</span>
              : <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700">Deleted</span>,
          ],
          actions: <button aria-label={`View ${d.piece.stockId}`} title="View the deleted piece" onClick={() => setView(d.piece)} className="h-8 w-8 flex items-center justify-center rounded-md border border-border text-muted-foreground hover:text-foreground hover:bg-muted"><Eye className="h-3.5 w-3.5" /></button>,
        }))} />
      <PieceDetails piece={view} onClose={() => setView(null)} />
    </>
  );
}
