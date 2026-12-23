import { useRef, useState } from "react";
import { ImagePlus, Plus, Trash2, Upload, X } from "lucide-react";
import { cn, todayISO } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DateField, INPUT_CLS, PartyPicker } from "@/modules/gold/components/fields";
import { Field, FormBody, Num, Text, Toggle } from "@/modules/gold/book/forms/parts";
import { fmtINR } from "@/modules/gold/lib/goldCalc";
import { useStock } from "./StockStore";
import { activeQualities, useDiamondQualities } from "@/modules/settings/data/diamondQualities";
import { blankPiece, CATEGORIES, DIAMOND_KIND, type DiamondKind, type DiamondRow, KARATS, METAL, SILVER_PURITIES, SOURCE, STATUS, type Metal, type Source, type Status, type StockPiece } from "./model";

const MAX_IMAGES = 10;
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ["image/png", "image/jpeg", "image/webp"];

const str = (n: number) => (n ? String(n) : "");
const num = (v: string) => Math.max(0, Number(v) || 0);

/** Add or edit one piece. Opened inside the gold side panel (FormModal). */
export function StockForm({ metal, editing, onDone }: { metal: Metal; editing: StockPiece | null; onDone: () => void }) {
  const { save } = useStock();
  const start = editing ?? blankPiece(metal);
  const [f, setF] = useState({
    stockId: start.stockId, itemName: start.itemName, category: start.category, addedOn: start.addedOn || todayISO(),
    goldWeight: str(start.goldWeight), netGoldWeight: str(start.netGoldWeight), karat: start.karat,
    
    silverWeight: str(start.silverWeight), silverPurity: str(start.silverPurity),
    labourPct: str(start.labourPct), labourAmount: str(start.labourAmount), totalCost: str(start.totalCost),
    source: start.source, lot: start.lot, vendor: start.vendor, karigar: start.karigar, comment: start.comment, status: start.status,
  });
  /* weights kept as typed text while editing */
  const [rows, setRows] = useState<(Omit<DiamondRow, "weight" | "stoneWeight"> & { weight: string; stoneWeight: string })[]>(() => start.diamonds.map((d) => ({ ...d, weight: str(d.weight), stoneWeight: str(d.stoneWeight) })));
  const qualities = useDiamondQualities();
  const addRow = (kind: DiamondKind) => setRows((r) => [...r, { id: `d-${Date.now()}-${r.length}`, kind, quality: "", weight: "", stoneWeight: "" }]);
  const setRow = (id: string, patch: Partial<(typeof rows)[number]>) => setRows((r) => r.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const totalCt = rows.reduce((t, r) => t + num(r.weight), 0);
  const totalStones = rows.reduce((t, r) => t + num(r.stoneWeight), 0);
  const [images, setImages] = useState<string[]>(start.images);
  const [imageNote, setImageNote] = useState<string | null>(null);
  const set = <K extends keyof typeof f>(k: K) => (v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const gold = metal !== "silver";

  function onSave(): string | null {
    if (!f.stockId.trim()) return "Enter the stock ID.";
    if (!f.itemName.trim()) return "Enter the item name.";
    if (!f.category) return "Choose a category.";
    if (gold && num(f.goldWeight) <= 0) return "Enter the gold weight.";
    if (gold && num(f.netGoldWeight) > num(f.goldWeight)) return "Net gold weight can't be more than the gold weight.";
    if (metal === "diamond") {
      if (!rows.length) return "Add at least one diamond: loose or solitaire.";
      const i = rows.findIndex((r) => num(r.weight) <= 0);
      if (i >= 0) return `Enter the weight of diamond ${i + 1}.`;
      const j = rows.findIndex((r) => !r.quality);
      if (j >= 0) return `Choose the quality of diamond ${j + 1}.`;
    }
    if (metal === "silver" && num(f.silverWeight) <= 0) return "Enter the silver weight.";
    if (num(f.labourPct) > 100) return "Labour % can't be more than 100.";
    const piece: StockPiece = {
      ...start, id: editing?.id ?? `s-${Date.now()}`, createdAt: editing?.createdAt ?? new Date().toISOString(),
      stockId: f.stockId.trim().toUpperCase(), itemName: f.itemName.trim().toUpperCase(), category: f.category, addedOn: f.addedOn,
      goldWeight: gold ? num(f.goldWeight) : 0, netGoldWeight: gold ? num(f.netGoldWeight) || num(f.goldWeight) : 0, karat: gold ? f.karat : "",
      diamonds: metal === "diamond" ? rows.map((r) => ({ ...r, weight: num(r.weight), stoneWeight: num(r.stoneWeight) })) : [],
      diamondWeight: metal === "diamond" ? Math.round(totalCt * 1000) / 1000 : 0, stoneWeight: metal === "diamond" ? Math.round(totalStones * 1000) / 1000 : 0,
      silverWeight: metal === "silver" ? num(f.silverWeight) : 0, silverPurity: metal === "silver" ? num(f.silverPurity) : 0,
      labourPct: num(f.labourPct), labourAmount: num(f.labourAmount), totalCost: num(f.totalCost),
      /* diamond pieces are always bought from a vendor */
      source: metal === "diamond" ? "purchased" : f.source, lot: f.lot.trim(), vendor: f.vendor, karigar: metal === "diamond" ? "" : f.karigar, comment: f.comment.trim(), images, status: f.status,
    };
    const err = save(piece);
    if (err) return err;
    onDone();
    return null;
  }

  return (
    <FormBody onSave={onSave} summary={[["Value", fmtINR(num(f.totalCost))], ["Images", `${images.length} / ${MAX_IMAGES}`]]}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Stock ID" hint="Enter your existing stock ID to keep inventory continuity. It must not be used by another piece.">
          <input aria-label="Stock ID" autoFocus={!editing} value={f.stockId} onChange={(e) => set("stockId")(e.target.value)} placeholder={`e.g. ${METAL[metal].prefix}22/1040`} className={cn(INPUT_CLS, "uppercase")} />
        </Field>
        <Field label="Item name"><Text label="Item name" value={f.itemName} onChange={set("itemName")} placeholder="e.g. Pendant - Sushma Gupta" /></Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Category"><Dropdown label="Category" value={f.category} onChange={set("category")} options={CATEGORIES} placeholder="Select category" /></Field>
        <Field label="Added on"><DateField value={f.addedOn} onChange={set("addedOn")} max={todayISO()} /></Field>
      </div>

      {gold && (
        <Group title={metal === "diamond" ? "Gold in this piece" : undefined}>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Gold weight (g)"><Num label="Gold weight" value={f.goldWeight} onChange={set("goldWeight")} /></Field>
            <Field label="Net gold weight (g)" hint="Empty = same as gold weight"><Num label="Net gold weight" value={f.netGoldWeight} onChange={set("netGoldWeight")} /></Field>
            <Field label="Gold karat"><Dropdown label="Gold karat" value={f.karat} onChange={set("karat")} options={KARATS} placeholder="Select karat" /></Field>
          </div>
        </Group>
      )}
      {metal === "diamond" && (
        <Group title="Diamonds and stones">
          {rows.length > 0 && (
            <div className="space-y-2">
              <div className="grid grid-cols-[104px_1fr_92px_92px_32px] gap-2 text-[11px] font-semibold text-muted-foreground"><span>Type</span><span>Quality</span><span>Diamond (ct)</span><span>Color stone (ct)</span><span /></div>
              {rows.map((r, i) => {
                const list = activeQualities(qualities, r.kind);
                return (
                  <div key={r.id} className="grid grid-cols-[104px_1fr_92px_92px_32px] gap-2 items-center">
                    <Dropdown label={`Diamond ${i + 1} type`} value={r.kind} onChange={(k) => setRow(r.id, { kind: k as DiamondKind, quality: "" })}
                      options={["Parcel", "Solitaire"]} names={DIAMOND_KIND} placeholder="Type" />
                    <Dropdown label={`Diamond ${i + 1} quality`} value={list.includes(r.quality) ? r.quality : ""} onChange={(q) => setRow(r.id, { quality: q })}
                      options={list} placeholder={list.length ? "Select quality" : "No active qualities in Settings"} />
                    <Num label={`Diamond ${i + 1} weight`} value={r.weight} onChange={(w) => setRow(r.id, { weight: w })} />
                    <Num label={`Diamond ${i + 1} color stone weight`} value={r.stoneWeight} onChange={(w) => setRow(r.id, { stoneWeight: w })} />
                    <button type="button" aria-label={`Remove diamond ${i + 1}`} onClick={() => setRows((x) => x.filter((y) => y.id !== r.id))}
                      className="h-10 w-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                  </div>
                );
              })}
            </div>
          )}
          <div className="flex items-center gap-2 flex-wrap">
            <button type="button" onClick={() => addRow("Parcel")} className="flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border text-xs font-semibold hover:bg-muted"><Plus className="h-3.5 w-3.5" /> Add loose diamond</button>
            <button type="button" onClick={() => addRow("Solitaire")} className="flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border text-xs font-semibold hover:bg-muted"><Plus className="h-3.5 w-3.5" /> Add solitaire</button>
            <span className="ml-auto text-xs text-muted-foreground tabular-nums">Total diamonds <span className="font-semibold text-foreground">{totalCt.toFixed(3)} ct</span> · stones <span className="font-semibold text-foreground">{totalStones.toFixed(3)} ct</span></span>
          </div>
          <p className="text-[11px] text-muted-foreground">Qualities come from Settings → Jewellery Settings → Diamond Quality: Parcel ones for loose diamonds, Solitaire ones for solitaires.</p>

        </Group>
      )}
      {metal === "silver" && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Silver weight (g)"><Num label="Silver weight" value={f.silverWeight} onChange={set("silverWeight")} /></Field>
          <Field label="Purity">
            <Toggle<string> value={f.silverPurity} onChange={set("silverPurity")} options={SILVER_PURITIES.map((p) => ({ value: String(p), label: String(p) }))} />
          </Field>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        <Field label="Labour (%)"><Num label="Labour percentage" placeholder="0" value={f.labourPct} onChange={set("labourPct")} /></Field>
        <Field label="Labour amount (₹)"><Num label="Labour amount" placeholder="0" value={f.labourAmount} onChange={set("labourAmount")} /></Field>
        <Field label="Total cost (₹)"><Num label="Total cost" placeholder="0" value={f.totalCost} onChange={set("totalCost")} /></Field>
      </div>

      {metal !== "diamond" && (
        <>
          <Field label="Source">
            <Toggle<Source> value={f.source} onChange={set("source")} options={(Object.keys(SOURCE) as Source[]).map((s) => ({ value: s, label: SOURCE[s] }))} />
          </Field>
          {f.source === "opening_stock" && <p className="-mt-2 text-[11px] text-amber-700">Opening stock: this does not create a purchase record.</p>}
        </>
      )}
      <div className="grid grid-cols-3 gap-3">
        <Field label="Vendor (optional)"><PartyPicker value={f.vendor} onChange={set("vendor")} entryType="Purchase" only="vendor" /></Field>
        {metal !== "diamond" && <Field label="Karigar (optional)"><PartyPicker value={f.karigar} onChange={set("karigar")} entryType="Issue" only="karigar" /></Field>}
        <Field label="Lot / bill no. (optional)"><Text label="Lot" value={f.lot} onChange={set("lot")} placeholder="e.g. PB-1201" /></Field>
      </div>
      {editing && (
        <Field label="Status">
          <Toggle<Status> value={f.status} onChange={set("status")} options={(Object.keys(STATUS) as Status[]).map((s) => ({ value: s, label: STATUS[s] }))} />
        </Field>
      )}
      <Field label="Comment (optional)"><Text label="Comment" value={f.comment} onChange={set("comment")} placeholder="Add any comments about this item…" /></Field>
      <ImageField images={images} onChange={setImages} note={imageNote} onNote={setImageNote} />
    </FormBody>
  );
}

/** Dropdown list for a fixed set of values. */
export function Dropdown({ label, value, onChange, options, placeholder, names }: { label: string; value: string; onChange: (v: string) => void; options: string[]; placeholder: string; names?: Record<string, string> }) {
  return (
    <Select key={value ? "set" : "empty"} value={value || undefined} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="h-10 rounded-lg border-border bg-background text-sm"><SelectValue placeholder={placeholder} /></SelectTrigger>
      <SelectContent className="z-[300] max-h-72">{options.map((o) => <SelectItem key={o} value={o}>{names?.[o] ?? o}</SelectItem>)}</SelectContent>
    </Select>
  );
}

/** Boxed set of fields with a small heading, so a diamond piece shows its gold and its diamonds apart. */
function Group({ title, children }: { title?: string; children: React.ReactNode }) {
  if (!title) return <>{children}</>;
  return (
    <section className="rounded-xl border border-border p-3.5 space-y-2.5">
      <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

function ImageField({ images, onChange, note, onNote }: { images: string[]; onChange: (v: string[]) => void; note: string | null; onNote: (v: string | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  function add(files: FileList | null) {
    if (!files?.length) return;
    const list = Array.from(files);
    const bad = list.filter((x) => !TYPES.includes(x.type) || x.size > MAX_BYTES);
    const room = MAX_IMAGES - images.length;
    const ok = list.filter((x) => !bad.includes(x)).slice(0, Math.max(0, room));
    const skipped = list.length - bad.length - ok.length;
    onNote(bad.length ? `${bad.length} file${bad.length > 1 ? "s" : ""} skipped: only PNG, JPG or WEBP up to 5 MB.` : skipped > 0 ? `Only ${MAX_IMAGES} images per piece.` : null);
    Promise.all(ok.map((file) => new Promise<string>((done) => { const r = new FileReader(); r.onload = () => done(String(r.result)); r.readAsDataURL(file); })))
      .then((urls) => onChange([...images, ...urls]));
  }

  return (
    <Field label="Item images (optional)">
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}
        className={cn("rounded-xl border-2 border-dashed p-4 text-center transition-colors", over ? "border-foreground bg-muted" : "border-border")}>
        <ImagePlus className="h-6 w-6 mx-auto text-muted-foreground" />
        <p className="mt-1.5 text-sm">Click to upload or drag and drop</p>
        <p className="text-[11px] text-muted-foreground">PNG, JPG, WEBP up to 5 MB (max {MAX_IMAGES} images)</p>
        <button type="button" onClick={() => input.current?.click()} disabled={images.length >= MAX_IMAGES}
          className="mt-2.5 inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border text-xs font-semibold hover:bg-muted disabled:opacity-40">
          <Upload className="h-3.5 w-3.5" /> Select images
        </button>
        <input ref={input} type="file" multiple accept={TYPES.join(",")} aria-label="Item images" className="hidden" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      </div>
      {note && <p className="text-[11px] text-amber-700">{note}</p>}
      {images.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {images.map((src, i) => (
            <div key={i} className="relative h-16 w-16 rounded-lg overflow-hidden border border-border">
              <img src={src} alt={`Image ${i + 1}`} className="h-full w-full object-cover" />
              <button type="button" aria-label={`Remove image ${i + 1}`} onClick={() => onChange(images.filter((_, j) => j !== i))}
                className="absolute top-0.5 right-0.5 h-5 w-5 rounded-full bg-black/60 text-white flex items-center justify-center"><X className="h-3 w-3" /></button>
            </div>
          ))}
        </div>
      )}
    </Field>
  );
}
