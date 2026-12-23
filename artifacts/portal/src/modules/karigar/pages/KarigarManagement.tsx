import BulkManagement from "./BulkManagement";
import WorkOrdersTab from "../workorders/WorkOrdersTab";
import LedgerTab from "../workorders/LedgerTab";
import DiamondReturnWorkflow from "../../diamond/pages/DiamondReturnWorkflow";

/* Karigar Management: each tab is its own submenu page (/karigar/<tab>). */
export type KarigarTab = "work-orders" | "ledger" | "diamond-returns" | "bulk";

export default function KarigarManagement({ tab }: { tab: KarigarTab }) {
  if (tab === "diamond-returns") return <div className="h-full min-h-0"><DiamondReturnWorkflow /></div>;
  if (tab === "bulk") return <div className="h-full min-h-0"><BulkManagement /></div>;
  return (
    <div className="h-full overflow-y-auto no-scrollbar p-8 min-h-0">
      {tab === "work-orders" ? <WorkOrdersTab /> : <LedgerTab />}
    </div>
  );
}
