import { useState } from "react";
import { Plus, ShoppingBag, X } from "lucide-react";
import { todayISO } from "@/lib/utils";
import { DateField, PartyPicker } from "@/modules/gold/components/fields";
import { Field, FormBody, FormModal, Num, Text, Toggle } from "@/modules/gold/book/forms/parts";
import { Dropdown } from "@/modules/stock/book/StockForm";
import { useStock } from "@/modules/stock/book/StockStore";
import { CATEGORIES, DIAMOND_KIND, KARATS, METAL, SILVER_PURITIES, type DiamondKind, type Metal } from "@/modules/stock/book/model";
import { activeQualities, useDiamondQualities } from "@/modules/settings/data/diamondQualities";
import { nextOrderNo, useJewelleryState, type JewelleryOrder, type OrderMode } from "../data/jewelleryBook";

const str = (n?: number) => (n ? String(n) : "");
const num = (s: string) => Number(s) || 0;

/** Side panel: new jewellery order, or edit a pending one. */
export default function OrderForm({ open, metal, editing, onClose, onSave }: {
  open: boolean; metal: Metal; editing: JewelleryOrder | null; onClose: () => void; onSave: (o: JewelleryOrder) => string | null;
}) {
  return (
    <FormModal open={open} onClose={onClose} icon={<ShoppingBag className="h-5 w-5" />} tone="bg-amber-50"
      title={editing ? `Edit order ${editing.no}` : `New ${METAL[metal].name.toLowerCase()} jewellery order`}
      subtitle="Sell a piece from stock, or have a karigar make a new one." saveLabel={editing ? "Save changes" : "Add order"}>
      {open && <Body key={editing?.id ?? "new"} metal={metal} editing={editing} onSave={(o) => { const e = onSave(o); if (!e) onClose(); return e; }} />}
    </FormModal>
  );
}

type Row = { id: string; kind: DiamondKind; quality: string; weight: string };

function Body({ metal, editing, onSave }: { metal: Metal; editing: JewelleryOrder | null; onSave: (o: JewelleryOrder) => string | null }) {
  const { pieces } = useStock();
  const js = useJewelleryState();
  const qualities = useDiamondQualities();
  const [client, setClient] = useState(editing?.client ?? "");
  const [mode, setMode] = useState<OrderMode>(editing?.mode ?? "stock");
  const [pieceId, setPieceId] = useState(editing?.mode === "stock" ? editing.pieceId : "");
  const sp = editing?.spec;
  const [itemName, setItemName] = useState(sp?.itemName ?? "");
  const [category, setCategory] = useState(sp?.category ?? "");
  const [karat, setKarat] = useState(sp?.karat || "18K");
  const [purity, setPurity] = useState(String(sp?.silverPurity || 925));
  const [weight, setWeight] = useState(str(sp?.metalWeight));
  const [rows, setRows] = useState<Row[]>(() => (sp?.diamonds ?? []).map((d, i) => ({ id: `r${i}`, kind: d.kind, quality: d.quality, weight: str(d.weight) })));
  const [orderDate, setOrderDate] = useState(editing?.orderDate ?? todayISO());
  const [target, setTarget] = useState(editing?.target ?? "");
  const [notes, setNotes] = useState(editing?.notes ?? "");

  /* available pieces of this metal that are not on another open order */
  const busy = new Set(js.orders.filter((o) => o.id !== editing?.id && !["cancelled", "delivered"].includes(o.status)).map((o) => o.pieceId));
  const free = pieces.filter((p) => p.metal === metal && p.status === "available" && !busy.has(p.id));
  const names = Object.fromEntries(free.map((p) => [p.id, `${p.stockId} · ${p.itemName} · ${(metal === "silver" ? p.silverWeight : p.goldWeight).toFixed(3)} g${p.diamondWeight ? ` · ${p.diamondWeight.toFixed(2)} ct` : ""}`]));
  const setRow = (id: string, patch: Partial<Row>) => setRows((r) => r.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  function save(): string | null {
    if (!client) return "Choose the client.";
    if (mode === "stock" && !pieceId) return free.length ? "Choose a piece from stock." : `No ${METAL[metal].name.toLowerCase()} pieces are available. Choose New (make).`;
    if (mode === "make") {
      if (!itemName.trim()) return "Enter what to make.";
      if (!category) return "Choose a category.";
      if (metal === "diamond") {
        const i = rows.findIndex((r) => !r.quality || num(r.weight) <= 0);
        if (i >= 0) return `Enter quality and weight of diamond ${i + 1}.`;
      }
    }
    if (!orderDate) return "Choose the order date.";
    if (target && target < orderDate) return "Target delivery can't be before the order date.";
    return onSave({
      id: editing?.id ?? `jo-${Date.now()}`, no: editing?.no ?? nextOrderNo(js), metal, client, mode,
      pieceId: mode === "stock" ? pieceId : "",
      spec: mode === "make"
        ? { itemName: itemName.trim().toUpperCase(), category, karat: metal === "silver" ? "" : karat, metalWeight: num(weight), silverPurity: metal === "silver" ? num(purity) : 0, diamonds: metal === "diamond" ? rows.map((r) => ({ kind: r.kind, quality: r.quality, weight: num(r.weight) })) : [] }
        : { itemName: "", category: "", karat: "", metalWeight: 0, silverPurity: 0, diamonds: [] },
      orderDate, target: target || null, status: editing?.status ?? "pending", notes: notes.trim(),
      workOrderId: editing?.workOrderId ?? "", createdAt: editing?.createdAt ?? new Date().toISOString(),
    });
  }

  return (
    <FormBody onSave={save}>
      <Field label="Client"><PartyPicker value={client} onChange={setClient} entryType="Sale" only="client" /></Field>
      <Field label="Order type">
        <Toggle<OrderMode> value={mode} onChange={setMode} options={[{ value: "stock", label: "From stock" }, { value: "make", label: "New (make)" }]} />
      </Field>
      {mode === "stock" ? (
        <Field label="Piece from stock" hint={`${free.length} available`}>
          <Dropdown label="Piece" value={pieceId} onChange={setPieceId} options={free.map((p) => p.id)} names={names} placeholder={free.length ? "Select a piece" : "No pieces available"} />
        </Field>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Field label="What to make"><Text label="Item name" value={itemName} onChange={setItemName} placeholder="e.g. Ladies ring" /></Field>
            <Field label="Category"><Dropdown label="Category" value={category} onChange={setCategory} options={CATEGORIES} placeholder="Select category" /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {metal === "silver"
              ? <Field label="Silver purity"><Dropdown label="Silver purity" value={purity} onChange={setPurity} options={SILVER_PURITIES.map(String)} placeholder="Purity" /></Field>
              : <Field label="Karat"><Dropdown label="Karat" value={karat} onChange={setKarat} options={KARATS} placeholder="Karat" /></Field>}
            <Field label={`Approx. ${metal === "silver" ? "silver" : "gold"} weight (g, optional)`}><Num label="Approx weight" value={weight} onChange={setWeight} /></Field>
          </div>
          {metal === "diamond" && (
            <Field label="Diamonds">
              <div className="space-y-2">
                {rows.map((r, i) => {
                  const list = activeQualities(qualities, r.kind);
                  return (
                    <div key={r.id} className="grid grid-cols-[110px_1fr_100px_32px] gap-2 items-center">
                      <Dropdown label={`Diamond ${i + 1} type`} value={r.kind} onChange={(v) => setRow(r.id, { kind: v as DiamondKind, quality: "" })} options={["Parcel", "Solitaire"]} names={DIAMOND_KIND} placeholder="Type" />
                      <Dropdown label={`Diamond ${i + 1} quality`} value={r.quality} onChange={(v) => setRow(r.id, { quality: v })} options={list} placeholder="Quality" />
                      <Num label={`Diamond ${i + 1} weight`} value={r.weight} onChange={(v) => setRow(r.id, { weight: v })} />
                      <button type="button" aria-label={`Remove diamond ${i + 1}`} onClick={() => setRows((x) => x.filter((y) => y.id !== r.id))} className="h-8 w-8 rounded-md border border-border flex items-center justify-center text-muted-foreground hover:text-foreground"><X className="h-3.5 w-3.5" /></button>
                    </div>
                  );
                })}
                <button type="button" onClick={() => setRows((r) => [...r, { id: `r${Date.now()}`, kind: "Parcel", quality: "", weight: "" }])} className="flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:underline"><Plus className="h-3.5 w-3.5" /> Add diamond</button>
              </div>
            </Field>
          )}
        </>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Order date"><DateField value={orderDate} onChange={setOrderDate} max={todayISO()} /></Field>
        <Field label="Target delivery (optional)"><DateField value={target} onChange={setTarget} /></Field>
      </div>
      <Field label="Notes (optional)"><Text label="Notes" value={notes} onChange={setNotes} placeholder="Size, design, finish…" /></Field>
    </FormBody>
  );
}
