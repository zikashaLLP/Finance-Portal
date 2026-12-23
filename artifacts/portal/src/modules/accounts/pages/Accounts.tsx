import { TrendingUp, TrendingDown, Landmark } from "lucide-react";
import AnimatedMetricCard from "@/shared/components/AnimatedMetricCard";
import Ledger from "../../ledger/pages/Ledger";
import AccountCard from "../components/AccountCard";
import { mockAccounts, accountsSummary } from "../data/mockAccounts";

/** Accounts → Ledger and Accounts → Account, each its own submenu page. */
export type AccountsTab = "ledger" | "accounts";

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

export default function Accounts({ tab }: { tab: AccountsTab }) {

  const { totalCashIn, totalCashOut, netPosition } = accountsSummary;

  return (
    <div className="w-full flex flex-col h-full" data-testid="page-accounts">

      {/* ── Page header ── */}
      <div className="px-8 pt-6 border-b border-border shrink-0">

        {/* Summary metric cards */}
        <div className="grid grid-cols-3 gap-4 mb-5">
          <AnimatedMetricCard
            label="Total Cash In"
            value={fmt(totalCashIn)}
            sub="All accounts combined"
            icon={TrendingDown}
            iconCls="text-emerald-600"
            index={0}
          />
          <AnimatedMetricCard
            label="Total Cash Out"
            value={fmt(totalCashOut)}
            sub="All accounts combined"
            icon={TrendingUp}
            iconCls="text-red-500"
            index={1}
          />
          <AnimatedMetricCard
            label="Net Position"
            value={fmt(Math.abs(netPosition))}
            sub={netPosition >= 0 ? "Net receivable" : "Net payable"}
            icon={Landmark}
            iconCls={netPosition >= 0 ? "text-indigo-600" : "text-red-600"}
            valueColor={netPosition >= 0 ? "text-indigo-600" : "text-red-600"}
            index={2}
          />
        </div>

      </div>

      {/* ── Tab content ── */}
      <div className="flex-1 overflow-hidden min-h-0">

        {tab === "ledger" && (
          <div className="h-full overflow-hidden">
            <Ledger />
          </div>
        )}

        {tab === "accounts" && (
          <div className="h-full overflow-y-auto no-scrollbar px-8 py-6 space-y-4">
            {mockAccounts.map((account, i) => (
              <AccountCard key={account.id} account={account} defaultExpanded={i === 0} />
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
