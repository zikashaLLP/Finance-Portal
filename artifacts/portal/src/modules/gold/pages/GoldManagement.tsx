import { useState } from "react";
import { Keyboard, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { AppModal } from "@/shared/components/AppModal";
import { Kbd } from "@/components/ui/kbd";
import PureGoldTab from "../components/PureGoldTab";
import OldGoldTab from "../components/OldGoldTab";
import GoldCoinsTab from "../components/GoldCoinsTab";
import { useShortcut } from "../lib/useShortcut";
import { useGoldStore } from "../store/GoldStore";

type Tab = "pure" | "old" | "coins";

const TABS: { id: Tab; label: string; key: string }[] = [
  { id: "pure",  label: "Pure Gold",  key: "1" },
  { id: "old",   label: "Old Gold",   key: "2" },
  { id: "coins", label: "Gold Coins", key: "3" },
];

const SHORTCUTS: { group: string; items: [string[], string][] }[] = [
  { group: "Anywhere", items: [[["R"], "Update today's gold rates"]] },
  { group: "Gold page", items: [
    [["1"], "Pure Gold tab"], [["2"], "Old Gold tab"], [["3"], "Gold Coins tab"],
    [["N"], "New entry / add old gold"], [["/"], "Search"], [["?"], "This list"],
  ] },
  { group: "Old Gold box", items: [[["M"], "Melt the ticked lots"], [["Esc"], "Clear ticked lots"]] },
  { group: "Detail panel", items: [[["↑", "↓"], "Previous / next row"], [["E"], "Edit"], [["Esc"], "Close"]] },
  { group: "Forms", items: [[["Enter"], "Save"], [["Esc"], "Cancel"]] },
];

export default function GoldManagement() {
  const [tab, setTab] = useState<Tab>("pure");
  const [helpOpen, setHelpOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const { resetDemo } = useGoldStore();

  useShortcut(["1", "2", "3"], (e) => setTab(TABS.find((t) => t.key === e.key)!.id));
  useShortcut("?", () => setHelpOpen(true));

  return (
    <div className="w-full flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-3 border-b border-border grid grid-cols-[1fr_auto_1fr] items-center shrink-0">
        <div />
        {/* Tabs — segmented control */}
        <div className="flex items-center gap-1 bg-zinc-200 rounded-xl p-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              title={`${t.label} (${t.key})`}
              className={`px-5 py-1.5 text-sm font-medium rounded-lg transition-all duration-200 ${
                tab === t.id
                  ? "bg-white text-foreground shadow-sm"
                  : "text-zinc-500 hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-end gap-1">
          <button onClick={() => setHelpOpen(true)} title="Keyboard shortcuts (?)"
            className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted">
            <Keyboard className="h-4 w-4" /> Shortcuts
          </button>
          <button onClick={() => setResetOpen(true)} title="Reset demo data"
            className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted">
            <RotateCcw className="h-3.5 w-3.5" /> Reset demo
          </button>
        </div>
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-8 pt-5 pb-8 space-y-5">
        {tab === "pure"  && <PureGoldTab />}
        {tab === "old"   && <OldGoldTab />}
        {tab === "coins" && <GoldCoinsTab />}
      </div>

      <AppModal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        maxWidth="sm:max-w-[460px]"
        icon={<div className="h-10 w-10 rounded-xl flex items-center justify-center bg-muted text-foreground"><Keyboard className="h-5 w-5" /></div>}
        title="Keyboard shortcuts"
        subtitle="Single keys — they don't work while you're typing in a field"
        primaryLabel="Got it"
        onPrimary={() => setHelpOpen(false)}
        footer={<div className="px-6 py-3.5 border-t border-border flex justify-end"><button onClick={() => setHelpOpen(false)} className="h-9 px-5 rounded-[10px] bg-foreground text-background text-sm font-semibold">Got it</button></div>}
      >
        <div className="px-6 pt-4 pb-5 space-y-4 max-h-[60vh] overflow-y-auto">
          {SHORTCUTS.map((g) => (
            <div key={g.group} className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{g.group}</p>
              {g.items.map(([keys, label]) => (
                <div key={label + keys.join()} className="flex items-center justify-between text-sm">
                  <span>{label}</span>
                  <span className="flex gap-1">{keys.map((k) => <Kbd key={k}>{k}</Kbd>)}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </AppModal>

      <AppModal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        maxWidth="sm:max-w-[420px]"
        headerBg="bg-red-50"
        icon={<div className="h-10 w-10 rounded-xl flex items-center justify-center bg-red-100 text-red-600"><RotateCcw className="h-5 w-5" /></div>}
        title="Reset demo data?"
        subtitle="Clears everything you added in this browser"
        primaryLabel="Reset"
        onPrimary={() => { resetDemo(); setResetOpen(false); toast.success("Demo data restored"); }}
      >
        <p className="px-6 pt-4 pb-5 text-sm text-muted-foreground">
          Your entries, melts, rates and deletions are saved in this browser so they survive a refresh. Resetting puts back the original sample data from 1–10 Dec 2026.
        </p>
      </AppModal>
    </div>
  );
}
