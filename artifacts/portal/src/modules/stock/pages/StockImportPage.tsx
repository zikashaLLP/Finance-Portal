import { useRef, useState } from "react";
import { Link } from "wouter";
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, History, RotateCcw, Upload } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { fmtINR } from "@/modules/gold/lib/goldCalc";
import { useDiamondQualities } from "@/modules/settings/data/diamondQualities";
import { useStock } from "../book/StockStore";
import type { ImportCheck } from "../book/excel";
/* the Excel library is big: load it only when it is used */
const excel = () => import("../book/excel");
import { METAL, specs, type Metal } from "../book/model";

type Step = { at: "pick" } | { at: "reading"; file: string } | { at: "preview"; file: string; check: ImportCheck } | { at: "done"; file: string; added: number; failed: number; counts: Partial<Record<Metal, number>> };

export default function StockImportPage() {
  const { pieces, addImport } = useStock();
  const qualities = useDiamondQualities();
  const [step, setStep] = useState<Step>({ at: "pick" });
  const [onlyProblems, setOnlyProblems] = useState(false);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function download() {
    const blob = await (await excel()).templateFile(qualities);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "stock-import-template.xlsx"; a.click();
    URL.revokeObjectURL(a.href);
  }

  async function read(file: File | undefined) {
    if (!file) return;
    if (!/\.xlsx$/i.test(file.name)) { toast.error("Choose an Excel file (.xlsx)", { description: "Download the template, fill it and upload it here." }); return; }
    setStep({ at: "reading", file: file.name });
    try {
      const check = await (await excel()).checkFile(file, pieces, qualities);
      if (check.missingSheet) { toast.error(`The file has no "${check.missingSheet}" sheet`, { description: "Use the template from “Download template”." }); setStep({ at: "pick" }); return; }
      if (!check.lines.length) { toast.error("No rows found on the Pieces sheet"); setStep({ at: "pick" }); return; }
      setOnlyProblems(false);
      setStep({ at: "preview", file: file.name, check });
    } catch {
      toast.error("Couldn't read this file", { description: "Make sure it is an Excel .xlsx file made from the template." });
      setStep({ at: "pick" });
    }
  }

  function save() {
    if (step.at !== "preview") return;
    const ready = step.check.lines.filter((l) => l.piece).map((l) => l.piece!);
    const failed = step.check.lines.length - ready.length;
    addImport(ready, step.file, failed);
    const counts: Partial<Record<Metal, number>> = {};
    ready.forEach((p) => { counts[p.metal] = (counts[p.metal] ?? 0) + 1; });
    setStep({ at: "done", file: step.file, added: ready.length, failed, counts });
  }

  const preview = step.at === "preview" ? step.check : null;
  const ready = preview?.lines.filter((l) => l.piece) ?? [];
  const bad = preview?.lines.filter((l) => !l.piece) ?? [];
  const shown = preview ? (onlyProblems ? bad : preview.lines) : [];

  return (
    <div className="h-full overflow-y-auto no-scrollbar px-8 pt-6 pb-10 space-y-5">
      <div className="flex items-center gap-3 flex-wrap">
        <span className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center"><FileSpreadsheet className="h-5 w-5" /></span>
        <div>
          <h2 className="text-lg font-semibold leading-tight">Import stock from Excel</h2>
          <p className="text-xs text-muted-foreground">Gold, diamond and silver pieces together in one file. Nothing is saved until you press Import.</p>
        </div>
        <Link href="/audit/imports" className="ml-auto flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-border bg-card text-sm font-medium hover:bg-muted"><History className="h-4 w-4" /> Import history</Link>
      </div>

      <ol className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[
          ["1", "Download the template", "Pieces sheet: one row per piece, Stock type Gold / Diamond / Silver. Diamonds sheet: one row per diamond, by stock ID."],
          ["2", "Fill it and upload", "Every row is checked like the add form: new stock ID, weights, karat, category, diamond qualities from Settings."],
          ["3", "Check and import", "Only rows without problems are imported. The result goes to Audit → Import History."],
        ].map(([n, t, d]) => (
          <li key={n} className="bg-card border border-border rounded-2xl p-4">
            <p className="text-sm font-semibold flex items-center gap-2"><span className="h-6 w-6 rounded-full bg-foreground text-background text-xs flex items-center justify-center">{n}</span>{t}</p>
            <p className="mt-1.5 text-xs text-muted-foreground">{d}</p>
          </li>
        ))}
      </ol>

      {(step.at === "pick" || step.at === "reading") && (
        <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); read(e.dataTransfer.files[0]); }}
          className={cn("rounded-2xl border-2 border-dashed bg-card p-10 text-center transition-colors", over ? "border-foreground bg-muted" : "border-border")}>
          <FileSpreadsheet className="h-8 w-8 mx-auto text-muted-foreground" />
          <p className="mt-2 text-sm font-medium">{step.at === "reading" ? `Reading ${step.file}…` : "Drop the filled Excel file here"}</p>
          <p className="text-xs text-muted-foreground">.xlsx made from the template</p>
          <div className="mt-4 flex justify-center gap-2">
            <button onClick={download} className="flex items-center gap-1.5 h-9 px-4 rounded-lg border border-border bg-background text-sm font-semibold hover:bg-muted"><Download className="h-4 w-4" /> Download template</button>
            <button onClick={() => input.current?.click()} disabled={step.at === "reading"} className="flex items-center gap-1.5 h-9 px-4 rounded-lg bg-foreground text-background text-sm font-semibold hover:bg-foreground/90 disabled:opacity-50"><Upload className="h-4 w-4" /> Upload Excel</button>
          </div>
          <input ref={input} type="file" accept=".xlsx" aria-label="Excel file" className="hidden" onChange={(e) => { read(e.target.files?.[0]); e.target.value = ""; }} />
        </div>
      )}

      {preview && step.at === "preview" && (
        <>
          <div className="flex items-center gap-3 flex-wrap rounded-2xl border border-border bg-card px-5 py-4">
            <FileSpreadsheet className="h-5 w-5 text-emerald-700" />
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">{step.file}</p>
              <p className="text-xs text-muted-foreground"><span className="text-emerald-700 font-semibold">{ready.length} ready</span> · <span className={bad.length ? "text-red-600 font-semibold" : ""}>{bad.length} with problems</span> · {preview.lines.length} rows on the Pieces sheet</p>
            </div>
            <label className="ml-auto flex items-center gap-2 text-xs font-medium"><input type="checkbox" checked={onlyProblems} onChange={(e) => setOnlyProblems(e.target.checked)} /> Show only rows with problems</label>
            <button onClick={() => setStep({ at: "pick" })} className="flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-border text-sm font-medium hover:bg-muted"><RotateCcw className="h-4 w-4" /> Choose another file</button>
            <button onClick={save} disabled={!ready.length} className="h-9 px-4 rounded-lg bg-foreground text-background text-sm font-semibold hover:bg-foreground/90 disabled:opacity-40">Import {ready.length} piece{ready.length === 1 ? "" : "s"}</button>
          </div>

          {preview.strayDiamonds.length > 0 && (
            <div className="rounded-xl bg-amber-50 text-amber-900 text-xs px-4 py-3 space-y-0.5">
              <p className="font-semibold">Diamonds sheet rows not linked to a diamond piece (ignored):</p>
              {preview.strayDiamonds.map((d) => <p key={d.row}>Row {d.row}: {d.problem}</p>)}
            </div>
          )}

          <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm tabular-nums">
                <thead><tr className="border-b border-border bg-zinc-50 text-left">
                  {["Row", "Stock", "Stock ID", "Item name", "Specifications", "Value", "Check"].map((h) => <th key={h} className="px-3 first:pl-4 py-3 text-xs font-semibold text-muted-foreground whitespace-nowrap">{h}</th>)}
                </tr></thead>
                <tbody>
                  {shown.map((l) => (
                    <tr key={l.row} className={cn("border-b border-border last:border-0 align-top", !l.piece && "bg-red-50/40")}>
                      <td className="pl-4 px-3 py-3 text-muted-foreground">{l.row}</td>
                      <td className="px-3 py-3">{l.metal ? METAL[l.metal].name : "—"}</td>
                      <td className="px-3 py-3 font-semibold whitespace-nowrap">{l.stockId || "—"}</td>
                      <td className="px-3 py-3 max-w-[220px]">{l.itemName || "—"}</td>
                      <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">{l.piece ? specs(l.piece).map((s) => <p key={s}>{s}</p>) : "—"}</td>
                      <td className="px-3 py-3 whitespace-nowrap">{l.piece?.totalCost ? fmtINR(l.piece.totalCost) : "—"}</td>
                      <td className="px-3 py-3 min-w-[260px]">
                        {l.piece ? <span className="flex items-center gap-1.5 text-emerald-700 text-xs font-semibold"><CheckCircle2 className="h-4 w-4" /> Ready</span>
                          : <ul className="space-y-0.5">{l.problems.map((p) => <li key={p} className="flex gap-1.5 text-xs text-red-700"><AlertCircle className="h-3.5 w-3.5 mt-px shrink-0" />{p}</li>)}</ul>}
                      </td>
                    </tr>
                  ))}
                  {!shown.length && <tr><td colSpan={7} className="px-4 py-10 text-center text-sm text-muted-foreground">No rows with problems.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {step.at === "done" && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6">
          <p className="flex items-center gap-2 text-base font-semibold text-emerald-800"><CheckCircle2 className="h-5 w-5" /> {step.added} piece{step.added === 1 ? "" : "s"} imported from {step.file}</p>
          <p className="mt-1 text-sm text-emerald-900/80">
            {(Object.keys(step.counts) as Metal[]).map((m) => `${METAL[m].name} ${step.counts[m]}`).join(" · ")}
            {step.failed > 0 && ` · ${step.failed} row${step.failed > 1 ? "s" : ""} with problems were not imported`}
          </p>
          <div className="mt-4 flex gap-2 flex-wrap">
            {(Object.keys(step.counts) as Metal[]).map((m) => <Link key={m} href={`/stock/${m}`} className="h-9 px-4 flex items-center rounded-lg border border-border bg-card text-sm font-medium hover:bg-muted">Open {METAL[m].name.toLowerCase()} stock</Link>)}
            <Link href="/audit/imports" className="h-9 px-4 flex items-center rounded-lg border border-border bg-card text-sm font-medium hover:bg-muted">Import history</Link>
            <button onClick={() => setStep({ at: "pick" })} className="h-9 px-4 rounded-lg bg-foreground text-background text-sm font-semibold">Import another file</button>
          </div>
        </div>
      )}
    </div>
  );
}
