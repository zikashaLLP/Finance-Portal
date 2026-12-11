import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppModal } from "@/shared/components/AppModal";
import { cn, formatDate } from "@/lib/utils";
import { useGoldStore } from "../store/GoldStore";
import { DELETE_REASONS, entryWeight, fmtW, type GoldEntry } from "../lib/goldCalc";
import { INPUT_CLS, LABEL_CLS } from "./fields";

/** Asks for a reason (+ note) before a destructive action that is logged in an audit. */
export function ReasonDialog({ open, onClose, title, subtitle, info, confirmLabel, reasons = DELETE_REASONS, icon, onConfirm }: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  info: React.ReactNode;
  confirmLabel: string;
  reasons?: readonly string[];
  icon?: React.ReactNode;
  onConfirm: (reason: string, note: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [showErrors, setShowErrors] = useState(false);

  useEffect(() => { if (open) { setReason(""); setNote(""); setShowErrors(false); } }, [open]);

  const noteRequired = reason === "Other";
  const invalid = !reason || (noteRequired && !note.trim());

  function confirm() {
    setShowErrors(true);
    if (invalid) return;
    onConfirm(reason, note.trim());
  }

  return (
    <AppModal
      open={open}
      onClose={onClose}
      maxWidth="sm:max-w-[440px]"
      headerBg="bg-red-50"
      icon={<div className="h-10 w-10 rounded-xl flex items-center justify-center bg-red-100 text-red-600">{icon ?? <Trash2 className="h-5 w-5" />}</div>}
      title={title}
      subtitle={subtitle}
      primaryLabel={confirmLabel}
      onPrimary={confirm}
    >
      <div className="px-6 pt-4 pb-5 space-y-3">
        <div className="text-xs text-muted-foreground">{info}</div>
        <div className="space-y-1.5">
          <label className={LABEL_CLS}>Reason</label>
          <div className="flex flex-wrap gap-1.5">
            {reasons.map((r) => (
              <button key={r} type="button" onClick={() => setReason(r)}
                className={cn(
                  "h-8 px-3 rounded-full border text-xs font-medium transition-colors",
                  reason === r ? "bg-foreground text-background border-foreground" : "border-border hover:bg-muted",
                )}>{r}</button>
            ))}
          </div>
          {showErrors && !reason && <p className="text-[11px] text-red-600">Pick a reason.</p>}
        </div>
        <div className="space-y-1.5">
          <label className={LABEL_CLS}>Note {noteRequired ? "" : <span className="font-normal text-muted-foreground">(optional)</span>}</label>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="What was wrong?"
            className={cn(INPUT_CLS, showErrors && noteRequired && !note.trim() && "border-red-400")} />
          {showErrors && noteRequired && !note.trim() && <p className="text-[11px] text-red-600">Add a note for "Other".</p>}
        </div>
      </div>
    </AppModal>
  );
}

export function DeleteEntryDialog({ entry, onClose }: { entry: GoldEntry | null; onClose: () => void }) {
  const { deleteEntry, undoDelete } = useGoldStore();
  return (
    <ReasonDialog
      open={entry !== null}
      onClose={onClose}
      title={entry?.lotNo ? `Delete lot ${entry.lotNo}?` : "Delete entry?"}
      subtitle={entry ? `${entry.entryType} · ${entry.party} · ${fmtW(entryWeight(entry))} · ${formatDate(entry.date)}` : ""}
      info={entry?.lotIds?.length
        ? "Stock will be recalculated and its lots go back into the old gold box. The entry is kept in the Deletion Audit and can be restored."
        : "Stock will be recalculated. The entry is kept in the Deletion Audit and can be restored."}
      confirmLabel="Delete entry"
      onConfirm={(reason, note) => {
        if (!entry) return;
        deleteEntry(entry.id, reason, note);
        onClose();
        toast("Entry deleted", {
          description: "Logged in Deletion Audit.",
          action: { label: "Undo", onClick: () => undoDelete(entry.id) },
        });
      }}
    />
  );
}
