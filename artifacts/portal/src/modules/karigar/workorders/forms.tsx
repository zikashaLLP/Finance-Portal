import { useState } from "react";
import { Hammer, PackageCheck, UserCheck } from "lucide-react";
import { todayISO } from "@/lib/utils";
import { DateField, PartyPicker } from "@/modules/gold/components/fields";
import { Field, FormBody, FormModal, Num, Text, Toggle } from "@/modules/gold/book/forms/parts";
import { useGoldBook } from "@/modules/gold/book/GoldBook";
import { Dropdown } from "@/modules/stock/book/StockForm";
import { useStock } from "@/modules/stock/book/StockStore";
import { blankPiece, CATEGORIES, DIAMOND_KIND, KARATS, METAL, SILVER_PURITIES } from "@/modules/stock/book/model";
import { qualitiesOf, stockOf, useDiamondState } from "@/modules/diamond/data/diamondBook";
import { useSilverBook } from "@/modules/silver/book/SilverBook";
import { MATERIAL_UNIT, held, type MaterialType, type WorkOrder } from "@/modules/jewellery/data/jewelleryBook";
import { useFlow } from "@/modules/jewellery/data/useFlow";

const num = (s: string) => Number(s) || 0;
const str = (n?: number) => (n ? String(n) : "");
type Done = (msg: string) => void;

/* ── Assign karigar ── */
export function AssignForm({ wo, onClose, onDone }: { wo: WorkOrder | null; onClose: () => void; onDone: Done }) {
  return (
    <FormModal open={!!wo} onClose={onClose} icon={<UserCheck className="h-5 w-5" />} tone="bg-sky-50" title={wo ? `Assign karigar · ${wo.no}` : ""}
      subtitle="Choose who makes it. The work order PDF can be downloaded once assigned." saveLabel="Assign">
      {wo && <AssignBody key={wo.id} wo={wo} onDone={(m) => { onDone(m); onClose(); }} />}
    </FormModal>
  );
}
function AssignBody({ wo, onDone }: { wo: WorkOrder; onDone: Done }) {
  const flow = useFlow();
  const [karigar, setKarigar] = useState(wo.karigar);
  const [labour, setLabour] = useState(str(wo.labour));
  const [target, setTarget] = useState(wo.target ?? "");
  const [notes, setNotes] = useState(wo.notes);
  return (
    <FormBody onSave={() => { const e = flow.assign(wo, karigar, num(labour), target || null, notes.trim()); if (!e) onDone(`${karigar} assigned to ${wo.no}`); return e; }}>
      <Field label="Karigar"><PartyPicker value={karigar} onChange={setKarigar} entryType="Issue" only="karigar" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Labour / making charges (₹)"><Num label="Labour" placeholder="0" value={labour} onChange={setLabour} /></Field>
        <Field label="Target date"><DateField value={target} onChange={setTarget} /></Field>
      </div>
      <Field label="Notes for the karigar (on the PDF)"><Text label="Notes" value={notes} onChange={setNotes} placeholder="Size, design, finish…" /></Field>
    </FormBody>
  );
}

/* ── Issue material (also extra material the karigar asks for) ── */
export function IssueForm({ wo, onClose, onDone }: { wo: WorkOrder | null; onClose: () => void; onDone: Done }) {
  return (
    <FormModal open={!!wo} onClose={onClose} icon={<Hammer className="h-5 w-5" />} tone="bg-violet-50" title={wo ? `Issue material · ${wo.no}` : ""}
      subtitle="Taken out of our stock and added to the karigar ledger. Issue again when the karigar needs more." saveLabel="Issue">
      {wo && <IssueBody key={wo.id} wo={wo} onDone={(m) => { onDone(m); onClose(); }} />}
    </FormModal>
  );
}
function IssueBody({ wo, onDone }: { wo: WorkOrder; onDone: Done }) {
  const flow = useFlow();
  const gold = useGoldBook();
  const ds = useDiamondState();
  const silver = useSilverBook();
  const [type, setType] = useState<MaterialType>(wo.metal === "silver" ? "silver" : "gold");
  const [date, setDate] = useState(todayISO());
  const [weight, setWeight] = useState("");
  const [purity, setPurity] = useState("999");
  const [quality, setQuality] = useState(wo.spec.diamonds[0]?.quality ?? "");
  const [note, setNote] = useState("");
  const qs = qualitiesOf(ds).filter((q) => stockOf(q) > 0.0005);
  const qNames = Object.fromEntries(qs.map((q) => [q.name, `${q.name} · ${stockOf(q).toFixed(3)} ct in stock`]));
  const have = type === "gold" ? `${gold.stocks.pure.weight.toFixed(3)} g pure gold in stock` : type === "silver" ? `${silver.stocks.pure.weight.toFixed(3)} g pure silver in stock` : "";
  const types: { value: MaterialType; label: string }[] = [
    ...(wo.metal !== "silver" ? [{ value: "gold" as const, label: "Gold" }] : []),
    ...(wo.metal === "diamond" ? [{ value: "diamond" as const, label: "Diamond" }] : []),
    ...(wo.metal === "silver" ? [{ value: "silver" as const, label: "Silver" }] : []),
  ];
  function save() {
    if (type === "diamond" && !quality) return "Choose the diamond quality.";
    const e = flow.issue(wo, { date, type, weight: num(weight), purity: type === "diamond" ? 0 : num(purity), quality: type === "diamond" ? quality : "", note: note.trim() });
    if (!e) onDone(`${num(weight).toFixed(3)} ${MATERIAL_UNIT[type]} ${type} issued to ${wo.karigar}`);
    return e;
  }
  return (
    <FormBody onSave={save}>
      {types.length > 1 && <Field label="Material"><Toggle<MaterialType> value={type} onChange={setType} options={types} /></Field>}
      <div className="grid grid-cols-3 gap-3">
        <Field label="Date"><DateField value={date} onChange={setDate} max={todayISO()} /></Field>
        {type === "diamond"
          ? <Field label="Quality" className="col-span-1"><Dropdown label="Quality" value={quality} onChange={setQuality} options={qs.map((q) => q.name)} names={qNames} placeholder={qs.length ? "Select quality" : "No diamonds in stock"} /></Field>
          : <Field label="Purity"><Num label="Purity" placeholder="999" value={purity} onChange={setPurity} /></Field>}
        <Field label={`Weight (${MATERIAL_UNIT[type]})`} hint={have}><Num label="Weight" value={weight} onChange={setWeight} autoFocus /></Field>
      </div>
      <Field label="Note (optional)"><Text label="Note" value={note} onChange={setNote} placeholder="e.g. extra for bangle size" /></Field>
    </FormBody>
  );
}

/* ── Receive the finished piece ── */
export function ReceiveForm({ wo, onClose, onDone }: { wo: WorkOrder | null; onClose: () => void; onDone: Done }) {
  return (
    <FormModal open={!!wo} onClose={onClose} icon={<PackageCheck className="h-5 w-5" />} tone="bg-emerald-50" title={wo ? `Receive piece · ${wo.no}` : ""}
      subtitle="The piece goes into jewellery stock (source Karigar, reserved for the order). Leftover material comes back to our stock." saveLabel="Receive">
      {wo && <ReceiveBody key={wo.id} wo={wo} onDone={(m) => { onDone(m); onClose(); }} />}
    </FormModal>
  );
}
function ReceiveBody({ wo, onDone }: { wo: WorkOrder; onDone: Done }) {
  const flow = useFlow();
  const { pieces } = useStock();
  const prefix = METAL[wo.metal].prefix;
  const nextId = `${prefix}/${wo.no.split("-")[1]}`;
  const [stockId, setStockId] = useState(pieces.some((p) => p.stockId === nextId) ? "" : nextId);
  const [itemName, setItemName] = useState(wo.spec.itemName);
  const [category, setCategory] = useState(wo.spec.category);
  const [karat, setKarat] = useState(wo.spec.karat || "18K");
  const [purity, setPurity] = useState(String(wo.spec.silverPurity || 925));
  const [gross, setGross] = useState(str(wo.spec.metalWeight));
  const [net, setNet] = useState("");
  const [rows, setRows] = useState(wo.spec.diamonds.map((d, i) => ({ id: `d${i}`, kind: d.kind, quality: d.quality, weight: str(d.weight), stone: "" })));
  const hold = held(wo);
  const [left, setLeft] = useState<string[]>(hold.map(() => ""));
  const silver = wo.metal === "silver";

  function save() {
    if (!stockId.trim()) return "Enter the stock ID.";
    if (!itemName.trim()) return "Enter the item name.";
    if (!category) return "Choose a category.";
    if (num(gross) <= 0) return `Enter the ${silver ? "silver" : "gold"} weight.`;
    if (!silver && num(net) > num(gross)) return "Net gold weight can't be more than the gold weight.";
    if (rows.some((r) => num(r.weight) <= 0)) return "Enter the weight of every diamond.";
    const diamonds = rows.map((r) => ({ id: `${wo.id}-${r.id}`, kind: r.kind, quality: r.quality, weight: num(r.weight), stoneWeight: num(r.stone) }));
    const piece = {
      ...blankPiece(wo.metal), id: `s-${Date.now()}`, createdAt: new Date().toISOString(), addedOn: todayISO(),
      stockId: stockId.trim().toUpperCase(), itemName: itemName.trim().toUpperCase(), category,
      goldWeight: silver ? 0 : num(gross), netGoldWeight: silver ? 0 : num(net) || num(gross), karat: silver ? "" : karat,
      diamonds, diamondWeight: Math.round(diamonds.reduce((t, d) => t + d.weight, 0) * 1000) / 1000, stoneWeight: Math.round(diamonds.reduce((t, d) => t + d.stoneWeight, 0) * 1000) / 1000,
      silverWeight: silver ? num(gross) : 0, silverPurity: silver ? num(purity) : 0,
      labourAmount: wo.labour, totalCost: 0, comment: `Made on ${wo.no} for order ${wo.orderNo}`,
    };
    const e = flow.receive(wo, piece, hold.map((h, i) => ({ date: todayISO(), type: h.type, weight: num(left[i]), purity: h.purity, quality: h.quality, note: "leftover" })));
    if (!e) onDone(`${piece.stockId} received into stock · order ${wo.orderNo} completed`);
    return e;
  }

  return (
    <FormBody onSave={save}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Stock ID"><Text label="Stock ID" value={stockId} onChange={setStockId} placeholder={`e.g. ${prefix}/1001`} /></Field>
        <Field label="Category"><Dropdown label="Category" value={category} onChange={setCategory} options={CATEGORIES} placeholder="Select category" /></Field>
      </div>
      <Field label="Item name"><Text label="Item name" value={itemName} onChange={setItemName} /></Field>
      <div className="grid grid-cols-3 gap-3">
        {silver
          ? <Field label="Silver purity"><Dropdown label="Silver purity" value={purity} onChange={setPurity} options={SILVER_PURITIES.map(String)} placeholder="Purity" /></Field>
          : <Field label="Karat"><Dropdown label="Karat" value={karat} onChange={setKarat} options={KARATS} placeholder="Karat" /></Field>}
        <Field label={silver ? "Silver weight (g)" : "Gold weight (g)"}><Num label="Gross weight" value={gross} onChange={setGross} /></Field>
        {!silver && <Field label="Net gold weight (g)"><Num label="Net weight" value={net} onChange={setNet} /></Field>}
      </div>
      {rows.length > 0 && (
        <Field label="Diamonds in the piece">
          <div className="space-y-2">
            {rows.map((r, i) => (
              <div key={r.id} className="grid grid-cols-[1fr_110px_110px] gap-2 items-center">
                <p className="text-sm">{DIAMOND_KIND[r.kind]} · {r.quality}</p>
                <Num label={`Diamond ${i + 1} ct`} value={r.weight} onChange={(v) => setRows((x) => x.map((y) => (y.id === r.id ? { ...y, weight: v } : y)))} />
                <Num label={`Diamond ${i + 1} stones`} placeholder="stones ct" value={r.stone} onChange={(v) => setRows((x) => x.map((y) => (y.id === r.id ? { ...y, stone: v } : y)))} />
              </div>
            ))}
          </div>
        </Field>
      )}
      <Field label="Leftover material returned" hint="Comes off the karigar ledger and back into our stock. The rest counts as used in the piece.">
        {hold.length ? (
          <div className="space-y-2">
            {hold.map((h, i) => (
              <div key={i} className="grid grid-cols-[1fr_140px] gap-2 items-center">
                <p className="text-sm">{h.type === "diamond" ? `Diamond ${h.quality}` : `${h.type === "gold" ? "Gold" : "Silver"} ${h.purity}`} <span className="text-muted-foreground">· karigar holds {h.weight.toFixed(3)} {MATERIAL_UNIT[h.type]}</span></p>
                <Num label={`Leftover ${i + 1}`} value={left[i]} onChange={(v) => setLeft((x) => x.map((y, j) => (j === i ? v : y)))} />
              </div>
            ))}
          </div>
        ) : <p className="text-sm text-muted-foreground">No material was issued on this work order.</p>}
      </Field>
    </FormBody>
  );
}
