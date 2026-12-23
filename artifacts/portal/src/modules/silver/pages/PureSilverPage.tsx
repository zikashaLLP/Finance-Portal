import { Gem } from "lucide-react";
import { fmtW } from "@/modules/silver/lib/silverCalc";
import { useSilverBook } from "../book/SilverBook";
import { PureIssueForm, PurePurchaseForm, PureSellForm } from "../book/forms/PureSilverForms";
import { SectionPage, StockCard, amountCol, dateCol, noteCol, partyCol, purityCol, rateCol, typeCol, weightCol, type TabDef } from "../book/SectionPage";
import type { Tab } from "../book/model";

const TABS: Record<Tab, TabDef> = {
  purchase: {
    columns: [dateCol, partyCol("Bought from"), weightCol(), purityCol, rateCol, amountCol, noteCol],
    Form: PurePurchaseForm, addLabel: "Add purchase", addTitle: "Purchase pure silver", editTitle: "Edit pure silver purchase", subtitle: "Adds to pure silver stock",
  },
  sell: {
    columns: [dateCol, partyCol("Sold to"), weightCol(), purityCol, rateCol, amountCol, noteCol],
    Form: PureSellForm, addLabel: "Add sale", addTitle: "Sell pure silver", editTitle: "Edit pure silver sale", subtitle: "Takes from pure silver stock",
  },
  issue: {
    columns: [dateCol, typeCol, partyCol("Karigar"), weightCol("Weight", true), purityCol, noteCol],
    Form: PureIssueForm, addLabel: "Add issue", addTitle: "Issue pure silver", editTitle: "Edit pure silver issue", subtitle: "Given to a karigar, or returned by one",
  },
};

export default function PureSilverPage() {
  const { stocks } = useSilverBook();
  return (
    <SectionPage section="pure" icon={<Gem className="h-5 w-5" />} tabs={TABS}
      cards={() => <StockCard title="Pure silver stock" weight={stocks.pure.weight} sub={`Fine silver ${fmtW(stocks.pure.fine)}`} icon={Gem} tint="bg-amber-100 text-amber-700" />} />
  );
}
