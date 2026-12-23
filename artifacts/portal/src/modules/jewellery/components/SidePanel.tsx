import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";

/** Right side panel for viewing a record, with its own action buttons in the footer. */
export function SidePanel({ open, onClose, icon, tone, title, subtitle, footer, children }: {
  open: boolean; onClose: () => void; icon: React.ReactNode; tone: string; title: string; subtitle: React.ReactNode; footer?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <SheetContent side="right" className="p-0 gap-0 w-full sm:max-w-[620px] flex flex-col bg-card border-l border-border [&>button]:hidden">
        <div className={cn("px-6 pt-5 pb-4 shrink-0", tone)}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl flex items-center justify-center bg-white/80 text-foreground shrink-0">{icon}</div>
              <div>
                <SheetTitle className="text-[15px] font-semibold leading-tight text-foreground">{title}</SheetTitle>
                <SheetDescription asChild><div className="mt-1 text-[11px] text-muted-foreground">{subtitle}</div></SheetDescription>
              </div>
            </div>
            <button type="button" aria-label="Close" onClick={onClose} className="h-7 w-7 rounded-full flex items-center justify-center text-muted-foreground hover:bg-black/10 mt-0.5 shrink-0"><X className="h-4 w-4" /></button>
          </div>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-5">{children}</div>
        {footer && <div className="px-6 py-3.5 border-t border-border flex items-center justify-end gap-2.5 flex-wrap bg-card shrink-0">{footer}</div>}
      </SheetContent>
    </Sheet>
  );
}

export function Facts({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="rounded-xl border border-zinc-200 divide-y divide-zinc-200 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="flex gap-4 px-4 py-2.5"><dt className="w-40 shrink-0 text-muted-foreground">{k}</dt><dd className="font-medium min-w-0 break-words">{v}</dd></div>
      ))}
    </dl>
  );
}

/** Steps with the done ones filled in. */
export function Steps({ steps, at, stopped }: { steps: string[]; at: number; stopped?: string }) {
  return (
    <ol className="flex flex-wrap items-center gap-1.5">
      {steps.map((s, i) => (
        <li key={s} className={cn("px-2.5 py-1 rounded-full text-[11px] font-semibold border",
          stopped ? "border-zinc-200 text-zinc-400" : i < at ? "bg-emerald-50 border-emerald-200 text-emerald-700" : i === at ? "bg-foreground text-background border-foreground" : "border-zinc-200 text-muted-foreground")}>{s}</li>
      ))}
      {stopped && <li className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">{stopped}</li>}
    </ol>
  );
}

export const BTN = "h-9 px-4 rounded-[10px] border border-border text-sm font-medium hover:bg-muted";
export const BTN_MAIN = "h-9 px-5 rounded-[10px] bg-foreground text-background text-sm font-semibold hover:bg-foreground/90";
export const BTN_DANGER = "h-9 px-4 rounded-[10px] border border-rose-200 text-rose-700 text-sm font-medium hover:bg-rose-50";
