import { useState } from "react";
import {
  ShoppingCart, Plus, Search, FileText, Download,
  Edit, Share2, Trash2,
} from "lucide-react";
import { cn, formatDate, todayISO } from "@/lib/utils";
import AnimatedMetricCard from "@/shared/components/AnimatedMetricCard";
import Pagination from "@/shared/components/Pagination";
import SaleModal, { type SaleFormValues } from "../components/SaleModal";
import { mockSales as SALES, type Sale } from "../data/mockSales";


const fmtINR = (n: number) =>
  "₹" + new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

export default function SalesManagement() {
  const [sales, setSales] = useState<Sale[]>(SALES);
  const [search, setSearch] = useState("");
  const [page,   setPage]   = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [saleModalOpen, setSaleModalOpen] = useState(false);

  const filtered = sales.filter(s => {
    const q = search.toLowerCase();
    return !q || s.customer.toLowerCase().includes(q) || s.billNo.toLowerCase().includes(q);
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage   = Math.min(page, totalPages);
  const paged      = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  function handleSearch(q: string) { setSearch(q); setPage(1); }

  function handleSaveSale(form: SaleFormValues) {
    setSales((current) => [{
      id: `s-${Date.now()}`,
      billNo: form.billNo,
      date: todayISO(),
      customer: form.customerName,
      type: form.saleType,
      item: form.stockItem || form.diamondQuality || form.comment || form.saleType,
      totalAmount: form.salePrice + form.gstAmount,
      payment: form.paymentReceived,
    }, ...current]);
    setPage(1);
  }

  const totalRevenue = sales.reduce((s, r) => s + r.totalAmount, 0);
  const totalPending = sales.reduce((s, r) => s + (r.totalAmount - r.payment), 0);

  return (
    <div className="w-full flex flex-col h-full">

      {/* HEADER */}
      <div className="px-8 pt-6 pb-0 border-b border-border shrink-0">
        <div className="flex items-center justify-end pb-5">
          <div className="flex items-center gap-2 shrink-0">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search bills (name, amount, weight)"
                  value={search}
                  onChange={e => handleSearch(e.target.value)}
                  className="h-9 pl-9 pr-4 rounded-lg border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground/20 transition-colors w-64"
                />
              </div>
              <button onClick={() => setSaleModalOpen(true)} className="flex items-center gap-1.5 h-9 px-4 rounded-lg bg-foreground text-background text-sm font-medium hover:bg-foreground/90 transition-colors">
                <Plus className="h-3.5 w-3.5" />
                New Sale
              </button>
            </div>
        </div>

      </div>

      {/* BODY */}
      <div className="flex-1 overflow-y-auto no-scrollbar p-8 space-y-5">

          <div className="grid grid-cols-3 gap-4">
            {[
              { label:"Total Bills",   value: String(sales.length),    sub:"All records"       },
              { label:"Total Revenue", value: fmtINR(totalRevenue),    sub:"Gross sales value" },
              { label:"Pending",       value: fmtINR(totalPending),    sub:"Unpaid amount"     },
            ].map(({ label, value, sub }, i) => (
              <AnimatedMetricCard key={label} label={label} value={value} sub={sub} index={i} />
            ))}
          </div>

          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-border flex items-center justify-between">
              <span className="text-sm font-semibold text-foreground">Sales Records ({filtered.length})</span>
              <span className="text-xs text-muted-foreground">Page {safePage} of {totalPages}</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    {["Bill Number", "Date", "Customer", "Sale Type", "Item", "Total Amount", "Payment", "Actions"].map(h => (
                      <th key={h} className="text-left px-5 py-3.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {paged.map(sale => {
                    const pending = sale.totalAmount - sale.payment;
                    return (
                      <tr key={sale.id} className="hover:bg-muted/20 transition-colors">
                        <td className="px-5 py-3.5">
                          <span className="text-sm font-semibold text-foreground tabular-nums">{sale.billNo}</span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="text-xs text-muted-foreground whitespace-nowrap">{formatDate(sale.date)}</span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="text-sm text-foreground font-medium">{sale.customer}</span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="inline-flex items-center rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700">{sale.type ?? "—"}</span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="text-xs text-muted-foreground">{sale.item ?? "—"}</span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="text-sm font-semibold text-foreground tabular-nums">{fmtINR(sale.totalAmount)}</span>
                        </td>
                        <td className="px-5 py-3.5">
                          <div>
                            <span className={cn(
                              "text-xs font-semibold tabular-nums",
                              pending > 0 ? "text-red-500" : "text-emerald-600",
                            )}>
                              {fmtINR(sale.payment)}
                            </span>
                            {pending > 0 && (
                              <p className="text-[10px] text-red-400 mt-0.5">Pending: {fmtINR(pending)}</p>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-1">
                            {[
                              { icon: FileText, title:"View Bill"    },
                              { icon: Download, title:"Download"     },
                              { icon: Edit,     title:"Edit"         },
                              { icon: Share2,   title:"Share"        },
                              { icon: Trash2,   title:"Delete", red:true },
                            ].map(({ icon: Icon, title, red }) => (
                              <button
                                key={title}
                                title={title}
                                className={cn(
                                  "h-7 w-7 rounded flex items-center justify-center border border-border transition-colors",
                                  red
                                    ? "text-red-400 hover:bg-red-50 hover:border-red-200"
                                    : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
                                )}
                              >
                                <Icon className="h-3.5 w-3.5" />
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {paged.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-6 py-10 text-center text-sm text-muted-foreground">
                        No sales records match the search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <Pagination
              page={safePage}
              totalPages={totalPages}
              onPageChange={setPage}
              totalItems={filtered.length}
              pageSize={pageSize}
              onPageSizeChange={(s) => { setPageSize(s); setPage(1); }}
              itemLabel="records"
            />
          </div>

      </div>

      <SaleModal
        open={saleModalOpen}
        onClose={() => setSaleModalOpen(false)}
        onSave={handleSaveSale}
      />
    </div>
  );
}
