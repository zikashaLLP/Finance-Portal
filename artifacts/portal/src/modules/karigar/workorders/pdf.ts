import { jsPDF } from "jspdf";
import { formatDate } from "@/lib/utils";
import { METAL } from "@/modules/stock/book/model";
import { MATERIAL_UNIT, held, type WorkOrder } from "@/modules/jewellery/data/jewelleryBook";

const SHOP = "Accounting Portal";

/** Work order sheet for the karigar: specs, materials and signatures. No client name or price. */
export function downloadWorkOrderPdf(wo: WorkOrder) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const L = 18, R = 192;
  let y = 20;
  const line = () => { doc.setDrawColor(200); doc.line(L, y, R, y); y += 6; };
  const row = (k: string, v: string) => { doc.setFont("helvetica", "normal"); doc.setTextColor(110); doc.text(k, L, y); doc.setTextColor(20); doc.text(doc.splitTextToSize(v || "-", 120), 70, y); y += 7 * Math.max(1, doc.splitTextToSize(v || "-", 120).length); };
  const head = (t: string) => { y += 2; doc.setFont("helvetica", "bold"); doc.setFontSize(12); doc.setTextColor(20); doc.text(t, L, y); doc.setFontSize(10); y += 7; };

  doc.setFont("helvetica", "bold"); doc.setFontSize(18); doc.text(SHOP, L, y);
  doc.setFontSize(11); doc.text(`WORK ORDER ${wo.no}`, R, y, { align: "right" }); y += 7;
  doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(110);
  doc.text(`Date ${formatDate(wo.assignedOn ?? wo.createdAt.slice(0, 10))}`, R, y, { align: "right" }); y += 5; line();

  head("Karigar");
  row("Karigar", wo.karigar || "Not assigned");
  row("Target date", wo.target ? formatDate(wo.target) : "-");
  row("Labour / making", wo.labour ? `Rs ${wo.labour.toLocaleString("en-IN")}` : "-");

  head("Item to make");
  const s = wo.spec;
  row("Item", s.itemName); row("Category", s.category); row("Metal", METAL[wo.metal].name);
  row(wo.metal === "silver" ? "Silver purity" : "Karat", wo.metal === "silver" ? String(s.silverPurity || "-") : s.karat);
  row("Approx. weight", s.metalWeight ? `${s.metalWeight.toFixed(3)} g` : "-");
  s.diamonds.forEach((d, i) => row(`Diamond ${i + 1}`, `${d.kind === "Solitaire" ? "Solitaire" : "Loose"} - ${d.quality} - ${d.weight.toFixed(3)} ct`));

  head("Materials issued");
  const issued = wo.materials.filter((m) => m.dir === "issue");
  if (!issued.length) row("", "None yet");
  issued.forEach((m) => row(formatDate(m.date), `${m.type === "diamond" ? `Diamond ${m.quality}` : `${m.type === "gold" ? "Gold" : "Silver"} ${m.purity}`} - ${m.weight.toFixed(3)} ${MATERIAL_UNIT[m.type]}`));
  const h = held(wo);
  if (h.length) row("With karigar now", h.map((x) => `${x.type === "diamond" ? x.quality : `${x.type} ${x.purity}`} ${x.weight.toFixed(3)} ${MATERIAL_UNIT[x.type]}`).join(", "));

  head("Notes"); row("", wo.notes);

  y = Math.max(y + 20, 250);
  doc.setDrawColor(120); doc.line(L, y, L + 60, y); doc.line(R - 60, y, R, y); y += 5;
  doc.setTextColor(110); doc.text("Karigar signature", L, y); doc.text("Issued by", R, y, { align: "right" });
  doc.save(`${wo.no}.pdf`);
}
