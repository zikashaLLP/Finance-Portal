import { useState } from "react";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import { cn, todayISO } from "@/lib/utils";
import { fmtINR, fmtW } from "@/modules/silver/lib/silverCalc";
import { INPUT_CLS } from "@/modules/gold/components/fields";
import { useSilverBook } from "../SilverBook";
import { avgPurity, coinKey, coinName, coinPieces, coinWeight, fine, type CoinRow, type CoinStock } from "../model";
import { Field, FormBody, GiveOrReturn, MoneyFields, Num, Text, CustomerRow, WhoWhen, identity, moneyPart, noMoney, toPurity, useBoardRate, useCustomer, useMoney, type FormProps } from "./parts";

export interface RowForm { unit: string; purity: string; pieces: string }
const newRow = (): RowForm => ({ unit: "", purity: "999", pieces: "" });
export const toRowForms = (rows?: CoinRow[]): RowForm[] => (rows?.length ? rows.map((c) => ({ unit: String(c.unit), purity: String(c.purity), pieces: String(c.pieces) })) : [newRow()]);
export const toCoins = (rows: RowForm[]): CoinRow[] => rows.map((r) => ({ unit: Number(r.unit) || 0, purity: toPurity(r.purity), pieces: Number(r.pieces) || 0, rate: 0 }));

/** Problem with the typed coins; `stock` is given when coins leave. */
export function checkCoins(rows: CoinRow[], stock?: CoinStock): string | null {
  if (rows.some((c) => c.unit <= 0)) return stock ? "Choose a coin on every row." : "Enter the weight of each coin.";
  if (rows.some((c) => c.pieces <= 0 || !Number.isInteger(c.pieces))) return "Enter how many pieces, as a whole number.";
  if (rows.some((c) => c.purity <= 0 || c.purity > 1000)) return "Enter a purity between 1 and 1000.";
  if (!stock) return null;
  const want = new Map<string, number>();
  for (const c of rows) want.set(coinKey(c), (want.get(coinKey(c)) ?? 0) + c.pieces);
  for (const [k, n] of want) {
    const have = stock.rows.find((s) => coinKey(s) === k)?.pieces ?? 0;
    if (n > have) return `Only ${have} × ${k.split("|")[0]} g coins are in stock.`;
  }
  return null;
}

/** Coin weight × pieces, one row per kind of coin. With `stock`, coins are chosen from what is in stock. */
export function CoinRows({ rows, onChange, stock }: { rows: RowForm[]; onChange: (r: RowForm[]) => void; stock?: CoinStock }) {
  const set = (i: number, patch: Partial<RowForm>) => onChange(rows.map((r, x) => (x === i ? { ...r, ...patch } : r)));
  const cols = stock ? "grid-cols-[minmax(0,1fr)_90px_100px_32px]" : "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_90px_100px_32px]";
  return (
    <div className="space-y-2">
      <div className={cn("grid gap-2 text-xs font-semibold", cols)}>
        {stock ? <span>Coin</span> : <><span>Coin weight (g)</span><span>Purity</span></>}
        <span>Pieces</span><span className="text-right">Weight</span><span />
      </div>
      {rows.map((r, i) => {
        const w = (Number(r.unit) || 0) * (Number(r.pieces) || 0);
        return (
          <div key={i} className={cn("grid gap-2 items-center", cols)}>
            {stock ? (
              <select aria-label={`Coin ${i + 1}`} value={r.unit ? `${Number(r.unit)}|${Number(r.purity)}` : ""}
                onChange={(e) => { const [unit, purity] = e.target.value.split("|"); set(i, { unit: unit ?? "", purity: purity ?? "999" }); }} className={INPUT_CLS}>
                <option value="">Select coin…</option>
                {stock.rows.filter((c) => c.pieces > 0).map((c) => <option key={coinKey(c)} value={coinKey(c)}>{coinName(c)} ({c.pieces} in stock)</option>)}
              </select>
            ) : (
              <>
                <Num label={`Coin ${i + 1} weight`} placeholder="5" value={r.unit} onChange={(unit) => set(i, { unit })} />
                <select aria-label={`Coin ${i + 1} purity`} value={r.purity} onChange={(e) => set(i, { purity: e.target.value })} className={INPUT_CLS}>
                  {[999, 925, 800].map((p) => <option key={p} value={p}>{p}</option>)}
                  {![999, 925, 800].includes(Number(r.purity)) && <option value={r.purity}>{r.purity}</option>}
                </select>
              </>
            )}
            <Num label={`Coin ${i + 1} pieces`} placeholder="0" value={r.pieces} onChange={(pieces) => set(i, { pieces })} />
            <span className="text-sm font-semibold tabular-nums text-right">{w ? fmtW(w) : "—"}</span>
            <button type="button" aria-label={`Remove coin ${i + 1}`} disabled={rows.length === 1} onClick={() => onChange(rows.filter((_, x) => x !== i))}
              className="h-8 w-8 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"><X className="h-4 w-4" /></button>
          </div>
        );
      })}
      <button type="button" onClick={() => onChange([...rows, newRow()])} className="flex items-center gap-1 text-xs font-semibold hover:underline"><Plus className="h-3.5 w-3.5" /> Add another coin weight</button>
    </div>
  );
}

const totals = (coins: CoinRow[]) => {
  const weight = coinWeight(coins);
  return { weight, pieces: coinPieces(coins), purity: avgPurity(weight, coins.reduce((s, c) => s + fine(c.unit * c.pieces, c.purity), 0)) };
};

function TradeForm({ kind, editing, onDone }: FormProps & { kind: "purchase" | "sell" }) {
  const { saveEntry, stocksWithout } = useSilverBook();
  const c = useCustomer(editing, kind === "purchase" ? "vendor" : "client");
  const [date, setDate] = useState(editing?.date ?? todayISO());
  const [rows, setRows] = useState(() => toRowForms(editing?.coins));
  const [note, setNote] = useState(editing?.note ?? "");
  const board = useBoardRate(kind);
  const coins = toCoins(rows);
  const t = totals(coins);
  const m = useMoney(kind, t.weight, (pay) => coins.reduce((s, c) => s + c.unit * c.pieces * board(c.purity, pay), 0), editing);
  const stock = stocksWithout(editing?.id).coins;
  const sign = kind === "purchase" ? 1 : -1;

  function save() {
    if (!c.party) return kind === "purchase" ? "Choose who you bought from." : "Choose who you sold to.";
    const badPhone = c.phoneProblem();
    if (badPhone) return badPhone;
    const bad = checkCoins(coins, kind === "sell" ? stock : undefined);
    if (bad) return bad;
    if (m.amount <= 0) return "Enter the rate or the amount.";
    const err = saveEntry({ ...identity(editing), section: "coins", kind, date, party: c.party, partyType: c.partyType, phone: c.clean, weight: t.weight, purity: t.purity, coins, note: note.trim(), ...moneyPart(m) });
    if (err) return err;
    toast.success(editing ? "Coin entry updated" : `${t.pieces} coins ${kind === "purchase" ? "purchased" : "sold"} · ${fmtW(t.weight)}`);
    onDone();
    return null;
  }

  return (
    <FormBody onSave={save} summary={[["Coins", `${t.pieces} pcs · ${fmtW(t.weight)}`], [m.gst ? "Total with GST" : "Total", fmtINR(m.total)], ["Coin stock after", `${stock.pieces + sign * t.pieces} pcs · ${fmtW(stock.weight + sign * t.weight)}`]]}>
      <CustomerRow kind={kind} label={kind === "purchase" ? "Bought from" : "Sold to"} c={c} date={date} onDate={setDate} />
      <CoinRows rows={rows} onChange={setRows} stock={kind === "sell" ? stock : undefined} />
      <MoneyFields m={m} />
      <Field label="Note (optional)"><Text label="Note" value={note} onChange={setNote} /></Field>
    </FormBody>
  );
}

export const CoinPurchaseForm = (p: FormProps) => <TradeForm kind="purchase" {...p} />;
export const CoinSellForm = (p: FormProps) => <TradeForm kind="sell" {...p} />;

export function CoinIssueForm({ editing, onDone }: FormProps) {
  const { saveEntry, stocksWithout } = useSilverBook();
  const [kind, setKind] = useState<"issue" | "return">(editing?.kind === "return" ? "return" : "issue");
  const [party, setParty] = useState(editing?.party ?? "");
  const [date, setDate] = useState(editing?.date ?? todayISO());
  const [rows, setRows] = useState(() => toRowForms(editing?.coins));
  const [note, setNote] = useState(editing?.note ?? "");
  const coins = toCoins(rows);
  const t = totals(coins);
  const stock = stocksWithout(editing?.id).coins;
  const sign = kind === "return" ? 1 : -1;

  function save() {
    if (!party) return "Choose the karigar.";
    const bad = checkCoins(coins, kind === "issue" ? stock : undefined);
    if (bad) return bad;
    const err = saveEntry({ ...identity(editing), section: "coins", kind, date, party, weight: t.weight, purity: t.purity, coins, note: note.trim(), ...noMoney });
    if (err) return err;
    toast.success(editing ? "Issue entry updated" : kind === "issue" ? `${t.pieces} coins issued to ${party}` : `${t.pieces} coins returned by ${party}`);
    onDone();
    return null;
  }

  return (
    <FormBody onSave={save} summary={[["Coins", `${t.pieces} pcs · ${fmtW(t.weight)}`], ["Coin stock after", `${stock.pieces + sign * t.pieces} pcs · ${fmtW(stock.weight + sign * t.weight)}`]]}>
      <GiveOrReturn value={kind} onChange={(k) => { setKind(k); setRows([newRow()]); }} />
      <WhoWhen kind={kind} label="Karigar" party={party} onParty={setParty} date={date} onDate={setDate} />
      <CoinRows rows={rows} onChange={setRows} stock={kind === "issue" ? stock : undefined} />
      <Field label="Note (optional)"><Text label="Note" value={note} onChange={setNote} placeholder="e.g. Coin pendant #1541" /></Field>
    </FormBody>
  );
}
