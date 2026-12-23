import ExcelJS from "exceljs";
import { todayISO } from "@/lib/utils";
import type { DiamondQualityItem } from "@/modules/settings/data/mockGeneralMasters";
import { activeQualities } from "@/modules/settings/data/diamondQualities";
import { blankPiece, CATEGORIES, KARATS, METAL, sameId, SILVER_PURITIES, SOURCE, STATUS, type DiamondKind, type DiamondRow, type Metal, type Source, type Status, type StockPiece } from "./model";

/* ── the template: one Pieces sheet for every metal, a Diamonds sheet for the diamonds of diamond pieces ── */
const PIECE_COLS = [
  { key: "type", head: "Stock type *", width: 13, note: "Gold, Diamond or Silver", alias: ["type"] },
  { key: "stockId", head: "Stock ID *", width: 14, note: "Your existing ID; must be new in the system and in this file" },
  { key: "itemName", head: "Item name *", width: 30, note: "", alias: ["name"] },
  { key: "category", head: "Category *", width: 14, note: CATEGORIES.join(", ") },
  { key: "addedOn", head: "Added on", width: 12, note: "Date (YYYY-MM-DD). Empty = today" },
  { key: "goldWeight", head: "Gold weight (g)", width: 14, note: "Gold and Diamond: required" },
  { key: "netGoldWeight", head: "Net gold weight (g)", width: 17, note: "Empty = same as gold weight" },
  { key: "karat", head: "Gold karat", width: 11, note: KARATS.join(", ") },
  { key: "silverWeight", head: "Silver weight (g)", width: 15, note: "Silver: required" },
  { key: "silverPurity", head: "Silver purity", width: 12, note: `${SILVER_PURITIES.join(", ")}. Empty = 925` },
  { key: "labourPct", head: "Labour %", width: 10, note: "" },
  { key: "labourAmount", head: "Labour amount (₹)", width: 16, note: "" },
  { key: "totalCost", head: "Total cost (₹)", width: 14, note: "" },
  { key: "source", head: "Source", width: 14, note: `${Object.values(SOURCE).join(", ")}. Empty = Opening stock. Diamond: always Purchased` },
  { key: "lot", head: "Lot / bill no.", width: 13, note: "" },
  { key: "vendor", head: "Vendor", width: 18, note: "" },
  { key: "karigar", head: "Karigar", width: 16, note: "Gold and Silver only" },
  { key: "status", head: "Status", width: 11, note: "Available or Sold. Empty = Available" },
  { key: "comment", head: "Comment", width: 24, note: "" },
  { key: "imageUrl", head: "Image URL", width: 30, note: "Optional link (https://…) to a photo of the piece" },
  /* old opening stock files: one diamond weight and quality per piece, no Diamonds sheet */
  { key: "diamondWeight", head: "Diamond weight (ct)", width: 0, note: "", hidden: true },
  { key: "diamondQuality", head: "Diamond quality", width: 0, note: "", hidden: true },
] as const;
const DIAMOND_COLS = [
  { key: "stockId", head: "Stock ID *", width: 14, note: "Stock ID of a Diamond piece on the Pieces sheet" },
  { key: "kind", head: "Type *", width: 11, note: "Loose or Solitaire" },
  { key: "quality", head: "Quality *", width: 12, note: "From Settings → Diamond Quality (Loose: Parcel qualities, Solitaire: Solitaire qualities)" },
  { key: "weight", head: "Diamond (ct) *", width: 13, note: "" },
  { key: "stoneWeight", head: "Color stone (ct)", width: 15, note: "" },
] as const;

type PieceKey = (typeof PIECE_COLS)[number]["key"];
type DiamondKey = (typeof DIAMOND_COLS)[number]["key"];
const ROWS_WITH_LISTS = 500;

function headerRow(ws: ExcelJS.Worksheet, cols: readonly { head: string; width: number; hidden?: boolean }[]) {
  ws.columns = cols.filter((c) => !c.hidden).map((c) => ({ header: c.head, width: c.width }));
  const h = ws.getRow(1);
  h.font = { bold: true };
  h.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F1F1" } };
  ws.views = [{ state: "frozen", ySplit: 1 }];
}
function listOn(ws: ExcelJS.Worksheet, col: number, values: string[]) {
  for (let r = 2; r <= ROWS_WITH_LISTS; r++) ws.getCell(r, col).dataValidation = { type: "list", allowBlank: true, formulae: [`"${values.join(",")}"`] };
}

export async function templateFile(qualities: DiamondQualityItem[]): Promise<Blob> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Jewellery Portal";

  const info = wb.addWorksheet("Instructions");
  info.columns = [{ width: 24 }, { width: 90 }];
  const lines: [string, string][] = [
    ["Stock import", "Fill the Pieces sheet (one row per piece, gold, diamond and silver mixed) and the Diamonds sheet (one row per diamond of a diamond piece)."],
    ["", "Columns marked * are required. Rows with a problem are shown before importing and are not imported."],
    ["", "Images can't be imported: add them later by editing the piece."],
    ["", ""],
    ["Pieces sheet", ""], ...PIECE_COLS.filter((c) => !("hidden" in c)).map((c) => [c.head, c.note] as [string, string]),
    ["", ""],
    ["Diamonds sheet", ""], ...DIAMOND_COLS.map((c) => [c.head, c.note] as [string, string]),
    ["", ""],
    ["Loose qualities", activeQualities(qualities, "Parcel").join(", ")],
    ["Solitaire qualities", activeQualities(qualities, "Solitaire").join(", ")],
    ["", ""],
    ["Old opening stock files", "A file from the old system (one sheet, Type gold_jewelry / diamond_jewelry, one Diamond Weight and Quality per piece) can be uploaded as it is."],
  ];
  lines.forEach((l) => info.addRow(l));
  [1, 5, 6 + PIECE_COLS.length + 1].forEach((r) => (info.getRow(r).font = { bold: true }));

  const ps = wb.addWorksheet("Pieces");
  headerRow(ps, PIECE_COLS);
  ps.addRow(["Gold", "GJ22/5001", "Chain - sample", "Chain", todayISO(), 10.5, 10.2, "22K", "", "", 12, 1500, 85000, "Purchased", "PB-1400", "Gold Bullion Suppliers", "", "Available", "Delete these sample rows", ""]);
  ps.addRow(["Diamond", "DJ18/5001", "Ring - sample", "Ring", todayISO(), 3.2, 3, "18K", "", "", "", "", 95000, "Purchased", "PB-1401", "Shree Diamonds", "", "Available", "", ""]);
  ps.addRow(["Silver", "SJ925/5001", "Payal - sample", "Other", todayISO(), "", "", "", 60, 925, "", "", 6500, "Opening stock", "", "", "", "Available", "", ""]);
  const col = (k: PieceKey) => PIECE_COLS.findIndex((c) => c.key === k) + 1;
  listOn(ps, col("type"), ["Gold", "Diamond", "Silver"]);
  listOn(ps, col("category"), CATEGORIES);
  listOn(ps, col("karat"), KARATS);
  listOn(ps, col("source"), Object.values(SOURCE));
  listOn(ps, col("status"), Object.values(STATUS));

  const ds = wb.addWorksheet("Diamonds");
  headerRow(ds, DIAMOND_COLS);
  ds.addRow(["DJ18/5001", "Loose", activeQualities(qualities, "Parcel")[0] ?? "", 0.45, 0.1]);
  ds.addRow(["DJ18/5001", "Solitaire", activeQualities(qualities, "Solitaire")[0] ?? "", 1, ""]);
  listOn(ds, 2, ["Loose", "Solitaire"]);

  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

/* ── reading a filled file ── */
type Cell = string;
function text(v: ExcelJS.CellValue): Cell {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "object") {
    if ("result" in v) return text(v.result as ExcelJS.CellValue);
    if ("richText" in v) return v.richText.map((t) => t.text).join("");
    if ("text" in v) return String(v.text);
    return "";
  }
  return String(v).trim();
}

const norm = (h: string) => h.toLowerCase().replace(/[^a-z]/g, "");
function readSheet<K extends string>(ws: ExcelJS.Worksheet | undefined, cols: readonly { key: K; head: string; alias?: readonly string[] }[]) {
  const out: { row: number; v: Record<K, Cell> }[] = [];
  if (!ws) return out;
  /* find columns by their header, so a reordered or extra column still works */
  const at: Partial<Record<K, number>> = {};
  ws.getRow(1).eachCell((cell, n) => {
    const h = norm(text(cell.value));
    const c = cols.find((x) => norm(x.head) === h || x.alias?.some((a) => norm(a) === h));
    if (c && !at[c.key]) at[c.key] = n;
  });
  ws.eachRow((r, n) => {
    if (n === 1) return;
    const v = Object.fromEntries(cols.map((c) => [c.key, at[c.key] ? text(r.getCell(at[c.key]!).value) : ""])) as Record<K, Cell>;
    if (Object.values<Cell>(v).some((x) => x !== "")) out.push({ row: n, v });
  });
  return out;
}

export interface ImportLine { row: number; metal: Metal | null; stockId: string; itemName: string; piece: StockPiece | null; problems: string[] }
export interface ImportCheck { lines: ImportLine[]; strayDiamonds: { row: number; stockId: string; problem: string }[]; missingSheet: string | null }

const pick = <T extends string>(value: string, options: Record<T, string> | readonly T[]): T | null => {
  const entries: [T, string][] = Array.isArray(options) ? (options as readonly T[]).map((o) => [o, o]) : (Object.entries(options) as [T, string][]);
  const v = value.trim().toLowerCase();
  return entries.find(([k, label]) => k.toLowerCase() === v || label.toLowerCase() === v)?.[0] ?? null;
};
const number = (v: string) => (v === "" ? 0 : Number(v.replace(/,/g, "")));
const badNumber = (v: string) => v !== "" && (!Number.isFinite(Number(v.replace(/,/g, ""))) || Number(v.replace(/,/g, "")) < 0);
const r3 = (n: number) => Math.round(n * 1000) / 1000;

/** Read the file and check every row against the rules of the add form. Nothing is saved here. */
export async function checkFile(file: File, existing: StockPiece[], qualities: DiamondQualityItem[]): Promise<ImportCheck> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await file.arrayBuffer());
  const piecesWs = wb.getWorksheet("Pieces") ?? wb.worksheets.find((w) => w.name !== "Diamonds" && w.name !== "Instructions" && text(w.getRow(1).values ? w.getRow(1).getCell(1).value : "").toLowerCase().includes("stock id"));
  if (!piecesWs) return { lines: [], strayDiamonds: [], missingSheet: "Pieces" };
  const pieceRows = readSheet<PieceKey>(piecesWs, PIECE_COLS);
  const diamondRows = readSheet<DiamondKey>(wb.getWorksheet("Diamonds"), DIAMOND_COLS);
  const now = new Date().toISOString();
  const seen = new Map<string, number>();

  const lines: ImportLine[] = pieceRows.map(({ row, v }) => {
    const problems: string[] = [];
    const oldType: Record<string, Metal> = { gold_jewelry: "gold", gold_jewellery: "gold", diamond_jewelry: "diamond", diamond_jewellery: "diamond", silver_jewelry: "silver", silver_jewellery: "silver" };
    const metal = oldType[v.type.toLowerCase()] ?? pick<Metal>(v.type, { gold: METAL.gold.name, diamond: METAL.diamond.name, silver: METAL.silver.name });
    if (!metal) problems.push(/^(pure_gold|loose_diamonds?)$/i.test(v.type) ? `"${v.type}" is not a stock piece: pure gold goes in Gold Management, loose diamonds in Diamond Management.`
      : v.type ? `Stock type "${v.type}" is not Gold, Diamond or Silver.` : "Stock type is empty.");
    const stockId = v.stockId.toUpperCase();
    if (!stockId) problems.push("Stock ID is empty.");
    else if (existing.some((p) => sameId(p.stockId, stockId))) problems.push(`Stock ID ${stockId} is already used in stock.`);
    else if (seen.has(stockId.toLowerCase())) problems.push(`Stock ID ${stockId} is also on row ${seen.get(stockId.toLowerCase())}.`);
    if (stockId) seen.set(stockId.toLowerCase(), row);
    if (!v.itemName) problems.push("Item name is empty.");
    const oldCategory: Record<string, string> = { chain_pendant: "Chain", pendant_set: "Pendant", tanmaniya_chain: "Tanmaniya", nath: "Nosepin", nose_pin: "Nosepin", earrings: "Earring", watch: "Other", other_items: "Other" };
    const category = pick(oldCategory[v.category.toLowerCase()] ?? v.category.replace(/_/g, " "), CATEGORIES);
    if (!category) problems.push(v.category ? `Category "${v.category}" is not in the list.` : "Category is empty.");
    const addedOn = v.addedOn || todayISO();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(addedOn) || addedOn > todayISO()) problems.push(`Added on "${v.addedOn}" is not a valid date up to today.`);
    (["goldWeight", "netGoldWeight", "silverWeight", "silverPurity", "labourPct", "labourAmount", "totalCost"] as const).forEach((k) => {
      if (badNumber(v[k])) problems.push(`${PIECE_COLS.find((c) => c.key === k)!.head} "${v[k]}" is not a number.`);
    });
    if (number(v.labourPct) > 100) problems.push("Labour % can't be more than 100.");
    const source = metal === "diamond" ? (v.source && pick<Source>(v.source, SOURCE) !== "purchased" ? null : "purchased") : v.source ? pick<Source>(v.source, SOURCE) : "opening_stock";
    if (!source) problems.push(metal === "diamond" ? `Diamond pieces are always Purchased (source is "${v.source}").` : `Source "${v.source}" is not Purchased, Karigar or Opening stock.`);
    if (metal === "diamond" && v.karigar) problems.push("Leave Karigar empty: diamond pieces are bought from a vendor.");
    const status = v.status ? pick<Status>(v.status, STATUS) : "available";
    if (!status) problems.push(`Status "${v.status}" is not Available or Sold.`);

    const gold = metal === "gold" || metal === "diamond";
    let karat = "";
    if (gold) {
      if (number(v.goldWeight) <= 0) problems.push("Gold weight is needed for gold and diamond pieces.");
      if (number(v.netGoldWeight) > number(v.goldWeight)) problems.push("Net gold weight can't be more than the gold weight.");
      karat = pick(/^\d+$/.test(v.karat) ? `${v.karat}K` : v.karat, KARATS) ?? "";
      if (!karat) problems.push(v.karat ? `Gold karat "${v.karat}" is not one of ${KARATS.join(", ")}.` : "Gold karat is empty.");
    }
    const purity = v.silverPurity ? number(v.silverPurity) : 925;
    if (metal === "silver") {
      if (number(v.silverWeight) <= 0) problems.push("Silver weight is needed for silver pieces.");
      if (!SILVER_PURITIES.includes(purity)) problems.push(`Silver purity ${v.silverPurity} is not one of ${SILVER_PURITIES.join(", ")}.`);
    }

    const diamonds: DiamondRow[] = [];
    if (metal === "diamond") {
      const mine = diamondRows.filter((d) => sameId(d.v.stockId, stockId));
      /* old file: one diamond weight and quality on the piece row itself */
      if (!mine.length && (v.diamondWeight || v.diamondQuality)) {
        const solitaire = activeQualities(qualities, "Solitaire").some((q) => q.toLowerCase() === v.diamondQuality.toLowerCase());
        mine.push({ row, v: { stockId, kind: solitaire ? "Solitaire" : "Loose", quality: v.diamondQuality, weight: v.diamondWeight, stoneWeight: "" } });
      }
      if (!mine.length) problems.push(`No diamonds for ${stockId || "this piece"} on the Diamonds sheet.`);
      mine.forEach((d, i) => {
        const kind = pick<DiamondKind>(d.v.kind, { Parcel: "Loose", Solitaire: "Solitaire" });
        const where = d.row === row ? "Diamond" : `Diamonds row ${d.row}`;
        if (!kind) problems.push(`${where}: type "${d.v.kind}" is not Loose or Solitaire.`);
        const list = kind ? activeQualities(qualities, kind) : [];
        const quality = list.find((q) => q.toLowerCase() === d.v.quality.toLowerCase());
        if (kind && !quality) problems.push(`${where}: quality "${d.v.quality}" is not an active ${kind === "Parcel" ? "Loose (Parcel)" : "Solitaire"} quality in Settings.`);
        if (badNumber(d.v.weight) || number(d.v.weight) <= 0) problems.push(`${where}: diamond weight is needed.`);
        if (badNumber(d.v.stoneWeight)) problems.push(`${where}: color stone weight "${d.v.stoneWeight}" is not a number.`);
        diamonds.push({ id: `d-imp-${row}-${i}`, kind: kind ?? "Parcel", quality: quality ?? "", weight: number(d.v.weight), stoneWeight: number(d.v.stoneWeight) });
      });
    }

    const piece: StockPiece | null = problems.length || !metal ? null : {
      ...blankPiece(metal), id: `s-imp-${Date.now()}-${row}`, createdAt: now, stockId, itemName: v.itemName.toUpperCase(), category: category!, addedOn,
      goldWeight: gold ? number(v.goldWeight) : 0, netGoldWeight: gold ? number(v.netGoldWeight) || number(v.goldWeight) : 0, karat,
      diamonds, diamondWeight: r3(diamonds.reduce((t, d) => t + d.weight, 0)), stoneWeight: r3(diamonds.reduce((t, d) => t + d.stoneWeight, 0)),
      silverWeight: metal === "silver" ? number(v.silverWeight) : 0, silverPurity: metal === "silver" ? purity : 0,
      labourPct: number(v.labourPct), labourAmount: number(v.labourAmount), totalCost: number(v.totalCost),
      source: source!, lot: v.lot, vendor: v.vendor, karigar: v.karigar, comment: v.comment, status: status!,
      images: /^https?:\/\/\S+$/i.test(v.imageUrl) ? [v.imageUrl] : [],
    };
    return { row, metal, stockId, itemName: v.itemName, piece, problems };
  });

  const diamondIds = new Set(lines.filter((l) => l.metal === "diamond").map((l) => l.stockId.toLowerCase()));
  const strayDiamonds = diamondRows
    .filter((d) => !diamondIds.has(d.v.stockId.toLowerCase()))
    .map((d) => ({ row: d.row, stockId: d.v.stockId, problem: d.v.stockId ? `No Diamond piece with stock ID ${d.v.stockId} on the Pieces sheet.` : "Stock ID is empty." }));
  return { lines, strayDiamonds, missingSheet: null };
}
