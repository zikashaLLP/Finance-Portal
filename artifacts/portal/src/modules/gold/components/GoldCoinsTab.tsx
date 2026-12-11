import GoldLedgerView from "./GoldLedgerView";

/** Coins-only ledger: same entries and rules, locked to the Coins gold type. */
export default function GoldCoinsTab() {
  return <GoldLedgerView lockedType="Coins" />;
}
