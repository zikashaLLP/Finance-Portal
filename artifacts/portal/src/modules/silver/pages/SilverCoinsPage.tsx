import { Coins } from "lucide-react";
import { useSilverBook } from "../book/SilverBook";
import { CoinIssueForm, CoinPurchaseForm, CoinSellForm } from "../book/forms/CoinForms";
import { SectionPage, StockCard, amountCol, dateCol, noteCol, partyCol, typeCol, weightCol, type Column, type TabDef } from "../book/SectionPage";
import { coinKey, coinName, coinPieces, type Tab } from "../book/model";

const coinsCol: Column = {
  head: "Coins", text: (e) => (e.coins ?? []).map(coinName).join(" "),
  cell: (e) => (
    <div className="flex flex-wrap gap-1.5">
      {(e.coins ?? []).map((c, i) => <span key={i} className="text-xs rounded-md bg-muted px-2 py-0.5 whitespace-nowrap">{coinName(c)} <b className="font-semibold">× {c.pieces}</b></span>)}
    </div>
  ),
};
const piecesCol: Column = { head: "Pieces", right: true, cell: (e) => coinPieces(e.coins ?? []) };

const TABS: Record<Tab, TabDef> = {
  purchase: {
    columns: [dateCol, partyCol("Bought from"), coinsCol, piecesCol, weightCol(), amountCol, noteCol],
    Form: CoinPurchaseForm, addLabel: "Add purchase", addTitle: "Purchase silver coins", editTitle: "Edit coin purchase", subtitle: "Adds to coin stock",
  },
  sell: {
    columns: [dateCol, partyCol("Sold to"), coinsCol, piecesCol, weightCol(), amountCol, noteCol],
    Form: CoinSellForm, addLabel: "Add sale", addTitle: "Sell silver coins", editTitle: "Edit coin sale", subtitle: "Takes from coin stock",
  },
  issue: {
    columns: [dateCol, typeCol, partyCol("Karigar"), coinsCol, piecesCol, weightCol("Weight", true), noteCol],
    Form: CoinIssueForm, addLabel: "Add issue", addTitle: "Issue silver coins", editTitle: "Edit coin issue", subtitle: "Given to a karigar, or returned by one",
  },
};

export default function SilverCoinsPage() {
  const { stocks } = useSilverBook();
  return (
    <SectionPage section="coins" icon={<Coins className="h-5 w-5" />} tabs={TABS}
      cards={() =>
        <StockCard title="Silver coin stock" weight={stocks.coins.weight} sub={`${stocks.coins.pieces} pieces`} icon={Coins} tint="bg-amber-100 text-amber-700">
          <div className="flex flex-wrap justify-end gap-1.5">
            {stocks.coins.rows.map((c) => <span key={coinKey(c)} className="text-xs rounded-md bg-muted px-2 py-1 whitespace-nowrap">{coinName(c)} <b className="font-semibold">× {c.pieces}</b></span>)}
          </div>
        </StockCard>
      } />
  );
}
