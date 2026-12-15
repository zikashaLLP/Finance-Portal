import { Gem } from "lucide-react";
import { fmtW } from "../lib/goldCalc";
import { useGoldBook } from "../book/GoldBook";
import { PureIssueForm, PurePurchaseForm, PureSellForm } from "../book/forms/PureGoldForms";
import { SectionPage, StockCard, amountCol, dateCol, noteCol, partyCol, purityCol, rateCol, typeCol, weightCol, type TabDef } from "../book/SectionPage";
import type { Tab } from "../book/model";

const TABS: Record<Tab, TabDef> = {
  purchase: {
    columns: [dateCol, partyCol("Bought from"), weightCol(), purityCol, rateCol, amountCol, noteCol],
    Form: PurePurchaseForm, addLabel: "Add purchase", addTitle: "Purchase pure gold", editTitle: "Edit pure gold purchase", subtitle: "Adds to pure gold stock",
  },
  sell: {
    columns: [dateCol, partyCol("Sold to"), weightCol(), purityCol, rateCol, amountCol, noteCol],
    Form: PureSellForm, addLabel: "Add sale", addTitle: "Sell pure gold", editTitle: "Edit pure gold sale", subtitle: "Takes from pure gold stock",
  },
  issue: {
    columns: [dateCol, typeCol, partyCol("Karigar"), weightCol("Weight", true), purityCol, noteCol],
    Form: PureIssueForm, addLabel: "Add issue", addTitle: "Issue pure gold", editTitle: "Edit pure gold issue", subtitle: "Given to a karigar, or returned by one",
  },
};

export default function PureGoldPage() {
  const { stocks } = useGoldBook();
  return (
    <SectionPage section="pure" icon={<Gem className="h-5 w-5" />} tabs={TABS}
      cards={() => <StockCard title="Pure gold stock" weight={stocks.pure.weight} sub={`Fine gold ${fmtW(stocks.pure.fine)}`} icon={Gem} tint="bg-amber-100 text-amber-700" />} />
  );
}
