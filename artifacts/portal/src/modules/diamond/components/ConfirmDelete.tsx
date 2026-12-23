import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

/** Ask before deleting. `what` is shown in bold, e.g. "order 2012". */
export default function ConfirmDelete({ what, detail, onCancel, onConfirm }: { what: string | null; detail?: string; onCancel: () => void; onConfirm: () => void }) {
  return (
    <AlertDialog open={what !== null} onOpenChange={(v) => { if (!v) onCancel(); }}>
      <AlertDialogContent className="sm:max-w-[420px] rounded-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {what}?</AlertDialogTitle>
          <AlertDialogDescription>{detail ?? "This can't be undone."}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} className="bg-red-600 hover:bg-red-700 text-white">Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
