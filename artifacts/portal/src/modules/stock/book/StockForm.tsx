import { useRef, useState } from "react";
import { ImagePlus, Upload, X } from "lucide-react";
import { cn, todayISO } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DateField, INPUT_CLS, PartyPicker } from "@/modules/gold/components/fields";
import { Field, FormBody, Num, Text, Toggle } from "@/modules/gold/book/forms/parts";
import { fmtINR } from "@/modules/gold/lib/goldCalc";
import { useStock } from "./StockStore";
import { blankPiece, CATEGORIES, KARATS, METAL, SILVER_PURITIES, SOURCE, STATUS, type Metal, type Source, type Status, type StockPiece } from "./model";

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
    diamondWeight: str(start.diamondWeight), stoneWeight: str(start.stoneWeight), diamondQuality: start.diamondQuality,
    silverWeight: str(start.silverWeight), silverPurity: str(start.silverPurity),
    labourPct: str(start.labourPct), labourAmount: str(start.labourAmount), totalCost: str(start.totalCost),
    source: start.source, lot: start.lot, vendor: start.vendor, karigar: start.karigar, comment: start.comment, status: start.status,
  });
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
    if (metal === "diamond" && num(f.diamondWeight) <= 0) return "Enter the diamond weight.";
    if (metal === "silver" && num(f.silverWeight) <= 0) return "Enter the silver weight.";
    if (num(f.labourPct) > 100) return "Labour % can't be more than 100.";
    const piece: StockPiece = {
      ...start, id: editing?.id ?? `s-${Date.now()}`, createdAt: editing?.createdAt ?? new Date().toISOString(),
      stockId: f.stockId.trim().toUpperCase(), itemName: f.itemName.trim().toUpperCase(), category: f.category, addedOn: f.addedOn,
      goldWeight: gold ? num(f.goldWeight) : 0, netGoldWeight: gold ? num(f.netGoldWeight) || num(f.goldWeight) : 0, karat: gold ? f.karat : "",
      diamondWeight: metal === "diamond" ? num(f.diamondWeight) : 0, stoneWeight: metal === "diamond" ? num(f.stoneWeight) : 0,
      diamondQuality: metal === "diamond" ? f.diamondQuality.trim().toUpperCase() : "",
      silverWeight: metal === "silver" ? num(f.silverWeight) : 0, silverPurity: metal === "silver" ? num(f.silverPurity) : 0,
      labourPct: num(f.labourPct), labourAmount: num(f.labourAmount), totalCost: num(f.totalCost),
      source: f.source, lot: f.lot.trim(), vendor: f.vendor, karigar: f.karigar, comment: f.comment.trim(), images, status: f.status,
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
          <div className="grid grid-cols-3 gap-3">
            <Field label="Diamond weight (ct)"><Num label="Diamond weight" value={f.diamondWeight} onChange={set("diamondWeight")} /></Field>
            <Field label="Color stone weight (ct)"><Num label="Color stone weight" value={f.stoneWeight} onChange={set("stoneWeight")} /></Field>
            <Field label="Diamond quality"><Text label="Diamond quality" value={f.diamondQuality} onChange={set("diamondQuality")} placeholder="e.g. 1D" /></Field>
          </div>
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

      <Field label="Source">
        <Toggle<Source> value={f.source} onChange={set("source")} options={(Object.keys(SOURCE) as Source[]).map((s) => ({ value: s, label: SOURCE[s] }))} />
      </Field>
      {f.source === "opening_stock" && <p className="-mt-2 text-[11px] text-amber-700">Opening stock: this does not create a purchase record.</p>}
      <div className="grid grid-cols-3 gap-3">
        <Field label="Vendor (optional)"><PartyPicker value={f.vendor} onChange={set("vendor")} entryType="Purchase" only="vendor" /></Field>
        <Field label="Karigar (optional)"><PartyPicker value={f.karigar} onChange={set("karigar")} entryType="Issue" only="karigar" /></Field>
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
function Dropdown({ label, value, onChange, options, placeholder }: { label: string; value: string; onChange: (v: string) => void; options: string[]; placeholder: string }) {
  return (
    <Select value={value || undefined} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="h-10 rounded-lg border-border bg-background text-sm"><SelectValue placeholder={placeholder} /></SelectTrigger>
      <SelectContent className="z-[300] max-h-72">{options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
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
