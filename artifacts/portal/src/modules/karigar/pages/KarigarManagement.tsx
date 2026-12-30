import BulkManagement from "./BulkManagement";
import WorkOrdersTab from "../workorders/WorkOrdersTab";
import LedgerTab from "../workorders/LedgerTab";

/* Karigar Management: each tab is its own submenu page (/karigar/<tab>). */
export type KarigarTab = "work-orders" | "ledger" | "bulk";

export default function KarigarManagement({ tab }: { tab: KarigarTab }) {
  if (tab === "bulk") return <div className="h-full min-h-0"><BulkManagement /></div>;
  return (
    <div className="h-full overflow-y-auto no-scrollbar p-8 min-h-0">
      {tab === "work-orders" ? <WorkOrdersTab /> : <LedgerTab />}
    </div>
  );
}
