import { useState } from "react";
import { Diamond, Plus, Edit, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn, formatDate } from "@/lib/utils";
import ConfirmDelete from "../components/ConfirmDelete";
import AnimatedMetricCard from "@/shared/components/AnimatedMetricCard";
import DiamondOrderModal, { STATUS_NAME, type DiamondOrderFormValues, type DiamondOrderType, type OrderStatus } from "../components/DiamondOrderModal";

/* ── DATA ── */

type Order = {
  id: string;
  orderNo: number;
  client: string;
  quality: string;
  weightCt: number;
  soldCt: number;
  estimatedPrice: number | null;
  orderDate: string;
  targetDelivery: string | null;
  status: OrderStatus;
  diamondType?: DiamondOrderType;
  perCaratRate?: number;
  specialInstructions?: string;
};

const ORDERS: Order[] = [
  { id:"o1",  orderNo:2012, client:"JIMIT BHAI CLIENT",          quality:"1D",        weightCt:0.800,  soldCt:0,      estimatedPrice:null,       orderDate:"2026-06-06",   targetDelivery:null, status:"confirmed"  },
  { id:"o2",  orderNo:2011, client:"JAYANT KAKA",                quality:"CVD",       weightCt:0.000,  soldCt:0,      estimatedPrice:595174.31,  orderDate:"2026-04-18",  targetDelivery:null, status:"completed"  },
  { id:"o3",  orderNo:2010, client:"RAMESH SHAH",                quality:"2D",        weightCt:0.500,  soldCt:0,      estimatedPrice:12500,      orderDate:"2026-07-01",   targetDelivery:null, status:"pending"    },
  { id:"o4",  orderNo:2009, client:"PRIYA MEHTA",                quality:"SHADE",     weightCt:1.200,  soldCt:0,      estimatedPrice:null,       orderDate:"2026-06-28",  targetDelivery:null, status:"pending"    },
  { id:"o5",  orderNo:2008, client:"ANKIT C/F BHAVESH",          quality:"1D",        weightCt:0.300,  soldCt:0,      estimatedPrice:null,       orderDate:"2026-06-25",  targetDelivery:null, status:"pending"    },
  { id:"o6",  orderNo:2007, client:"DEEPA MAM",                  quality:"CVD",       weightCt:0.800,  soldCt:0,      estimatedPrice:null,       orderDate:"2026-06-22",  targetDelivery:null, status:"pending"    },
  { id:"o7",  orderNo:2006, client:"HEENA KHATRI",               quality:"VVS1", diamondType:"Solitaire", weightCt:0.500,  soldCt:0,      estimatedPrice:null,       orderDate:"2026-06-20",  targetDelivery:null, status:"pending"    },
  { id:"o8",  orderNo:2005, client:"BISMI (BHAVESH)",            quality:"2D",        weightCt:1.000,  soldCt:0,      estimatedPrice:null,       orderDate:"2026-06-18",  targetDelivery:null, status:"pending"    },
  { id:"o9",  orderNo:2004, client:"TEJAL SOMAIYA",              quality:"CVD",       weightCt:0.600,  soldCt:0,      estimatedPrice:null,       orderDate:"2026-06-15",  targetDelivery:null, status:"pending"    },
  { id:"o10", orderNo:2003, client:"VARSHA TESSI",               quality:"4D",        weightCt:1.500,  soldCt:0,      estimatedPrice:null,       orderDate:"2026-06-12",  targetDelivery:null, status:"pending"    },
  { id:"o11", orderNo:2002, client:"DHEERAJ M",                  quality:"1D",        weightCt:0.300,  soldCt:0,      estimatedPrice:null,       orderDate:"2026-06-10",  targetDelivery:null, status:"confirmed"  },
  { id:"o12", orderNo:2001, client:"SUSHMA GUPTA",               quality:"CVD",       weightCt:2.000,  soldCt:2.000,  estimatedPrice:180000,     orderDate:"2026-05-28",  targetDelivery:null, status:"delivered"  },
];

const STATUS_STYLE: Record<OrderStatus, string> = {
  pending:     "bg-amber-100 text-amber-700",
  confirmed:   "bg-blue-100 text-blue-700",
  "in-progress":"bg-purple-100 text-purple-700",
  ready:       "bg-emerald-100 text-emerald-700",
  delivered:   "bg-muted text-muted-foreground",
  completed:   "bg-foreground/10 text-foreground",
};

const QUALITY_COLORS: Record<string, string> = {
  "1D":       "bg-blue-100 text-blue-700",
  "2D":       "bg-indigo-100 text-indigo-700",
  "4D":       "bg-purple-100 text-purple-700",
  "CVD":      "bg-teal-100 text-teal-700",
  "SHADE":    "bg-slate-100 text-slate-600",
  "Solitaire":"bg-amber-100 text-amber-700",
};

const fmtINR = (n: number) =>
  "₹" + new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

type Tab = "all" | "pending" | "confirmed" | "in-progress" | "ready" | "delivered";

export default function DiamondOrders() {
  const [tab, setTab] = useState<Tab>("all");
  const [orders, setOrders] = useState<Order[]>(ORDERS);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Order | null>(null);
  const [deleting, setDeleting] = useState<Order | null>(null);
  const nextOrderNo = Math.max(...orders.map((order) => order.orderNo), 2000) + 1;

  const counts: Record<Tab, number> = {
    all:         orders.length,
    pending:     orders.filter(o => o.status === "pending").length,
    confirmed:   orders.filter(o => o.status === "confirmed").length,
    "in-progress": orders.filter(o => o.status === "in-progress").length,
    ready:       orders.filter(o => o.status === "ready").length,
    delivered:   orders.filter(o => o.status === "delivered" || o.status === "completed").length,
  };

  const visible = tab === "all"
    ? orders
    : tab === "delivered"
    ? orders.filter(o => o.status === "delivered" || o.status === "completed")
    : orders.filter(o => o.status === tab);

  function handleSaveOrder(form: DiamondOrderFormValues) {
    const values = {
      client: form.clientName, quality: form.quality, weightCt: form.weightCt, estimatedPrice: form.estimatedPrice || null,
      orderDate: form.orderDate, targetDelivery: form.targetDelivery, status: form.status,
      diamondType: form.diamondType, perCaratRate: form.perCaratRate, specialInstructions: form.specialInstructions,
    };
    if (editing) {
      setOrders((current) => current.map((o) => (o.id === editing.id ? { ...o, ...values } : o)));
      toast.success(`Order ${editing.orderNo} saved`);
    } else {
      setOrders((current) => [{ id: `o-${Date.now()}`, orderNo: nextOrderNo, soldCt: 0, ...values }, ...current]);
      toast.success(`Order ${nextOrderNo} created`);
    }
    if (tab !== "all") setTab(form.status === "delivered" || form.status === "completed" ? "delivered" : form.status);
  }

  function doDelete() {
    if (!deleting) return;
    setOrders((current) => current.filter((o) => o.id !== deleting.id));
    toast.success(`Order ${deleting.orderNo} deleted`);
    setDeleting(null);
  }

  const showStatus = tab === "all";
  const heads = ["Order Number","Client","Quality","Weight (ct)","Progress","Estimated Price","Order Date","Target Delivery", ...(showStatus ? ["Status"] : []), "Actions"];

  return (
    <div className="w-full flex flex-col h-full">

      {/* HEADER */}
      <div className="px-8 pt-6 pb-5 border-b border-border shrink-0 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Diamond className="h-5 w-5 text-muted-foreground" />
            <h1 className="text-2xl font-semibold text-foreground tracking-tight">Diamond Orders</h1>
          </div>
          <p className="text-sm text-muted-foreground">Manage client diamond orders and track their progress</p>
        </div>
        <button onClick={() => { setEditing(null); setFormOpen(true); }} className="flex items-center gap-1.5 h-9 px-4 rounded-lg bg-foreground text-background text-sm font-medium hover:bg-foreground/90 transition-colors">
          <Plus className="h-3.5 w-3.5" />
          New Order
        </button>
      </div>

      {/* BODY */}
      <div className="flex-1 overflow-y-auto no-scrollbar p-8 space-y-5">

        {/* STATUS METRIC CARDS */}
        <div className="grid grid-cols-6 gap-3">
          {([
            { key:"all",          label:"Total Orders" },
            { key:"pending",      label:"Pending",      valueColor:"text-amber-600"   },
            { key:"confirmed",    label:"Confirmed",    valueColor:"text-blue-600"    },
            { key:"in-progress",  label:"In Progress"  },
            { key:"ready",        label:"Ready",        valueColor:"text-emerald-600" },
            { key:"delivered",    label:"Delivered"    },
          ] as { key:Tab; label:string; valueColor?:string }[]).map(({ key, label, valueColor }, i) => (
            <AnimatedMetricCard
              key={key}
              label={label}
              value={String(counts[key])}
              index={i}
              onClick={() => setTab(key)}
              selected={tab === key}
              valueColor={valueColor}
            />
          ))}
        </div>

        {/* TABLE CARD */}
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-border">
            <p className="text-sm font-semibold text-foreground mb-3">Diamond Orders</p>
            <p className="text-xs text-muted-foreground -mt-2 mb-3">View and manage all diamond orders by status</p>
            {/* Tab bar */}
            <div className="flex items-center gap-1">
              {(["all","pending","confirmed","in-progress","ready","delivered"] as Tab[]).map(t => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={cn(
                    "px-3 py-1.5 rounded-md text-xs font-medium transition-colors capitalize whitespace-nowrap",
                    tab === t ? "bg-foreground text-background" : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
                  )}
                >
                  {t === "all" ? `All (${counts.all})` :
                   t === "pending" ? `Pending (${counts.pending})` :
                   t === "confirmed" ? `Confirmed (${counts.confirmed})` :
                   t === "in-progress" ? `In Progress (${counts["in-progress"]})` :
                   t === "ready" ? `Ready (${counts.ready})` :
                   `Delivered (${counts.delivered})`}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  {heads.map(h => (
                    <th key={h} className="text-left px-5 py-3.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visible.map(order => {
                  const pct = order.weightCt > 0 ? Math.round((order.soldCt / order.weightCt) * 100) : 0;
                  return (
                    <tr key={order.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-5 py-3.5">
                        <span className="text-sm font-bold text-foreground tabular-nums">{order.orderNo}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="text-sm font-medium text-foreground">{order.client}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={cn("inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold", QUALITY_COLORS[order.quality] ?? "bg-muted text-foreground")}>
                          {order.quality}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="text-xs font-semibold text-foreground tabular-nums">{order.weightCt.toFixed(3)}</span>
                      </td>
                      <td className="px-5 py-3.5 min-w-[120px]">
                        <div className="text-[10px] text-muted-foreground mb-1">
                          {order.soldCt.toFixed(3)} / {order.weightCt.toFixed(3)} ct
                        </div>
                        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                          <div
                            className={cn("h-full rounded-full", pct === 100 ? "bg-emerald-500" : "bg-foreground/40")}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="text-[10px] text-muted-foreground mt-0.5">{pct}% sold</div>
                      </td>
                      <td className="px-5 py-3.5">
                        {order.estimatedPrice
                          ? <span className="text-xs font-semibold text-foreground tabular-nums">{fmtINR(order.estimatedPrice)}</span>
                          : <span className="text-muted-foreground text-xs">—</span>
                        }
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="text-xs text-muted-foreground whitespace-nowrap">{formatDate(order.orderDate)}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="text-xs text-muted-foreground whitespace-nowrap">{order.targetDelivery ? formatDate(order.targetDelivery) : "—"}</span>
                      </td>
                      {showStatus && (
                      <td className="px-5 py-3.5">
                          <span className={cn("inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-semibold capitalize", STATUS_STYLE[order.status])}>
                            {STATUS_NAME[order.status]}
                          </span>
                        </td>
                      )}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1">
                          <button aria-label={`Edit order ${order.orderNo}`} onClick={() => { setEditing(order); setFormOpen(true); }} className="h-7 w-7 rounded border border-border flex items-center justify-center text-muted-foreground hover:bg-sidebar-accent hover:text-foreground transition-colors">
                            <Edit className="h-3.5 w-3.5" />
                          </button>
                          <button aria-label={`Delete order ${order.orderNo}`} onClick={() => setDeleting(order)} className="h-7 w-7 rounded border border-border flex items-center justify-center text-red-400 hover:bg-red-50 hover:border-red-200 transition-colors">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {visible.length === 0 && (
                  <tr>
                    <td colSpan={heads.length} className="px-6 py-10 text-center text-sm text-muted-foreground">
                      No orders in this category.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="px-6 py-3 border-t border-border bg-muted/10">
            <p className="text-xs text-muted-foreground">{visible.length} order{visible.length !== 1 ? "s" : ""} shown</p>
          </div>
        </div>

      </div>

      <DiamondOrderModal
        open={formOpen}
        editing={editing ? { ...editing, clientName: editing.client, targetDelivery: editing.targetDelivery, estimatedPrice: editing.estimatedPrice ?? 0, diamondType: editing.diamondType ?? "Loose Diamond", perCaratRate: editing.perCaratRate ?? (editing.estimatedPrice && editing.weightCt ? editing.estimatedPrice / editing.weightCt : 0) } : null}
        orderNo={nextOrderNo}
        onClose={() => { setFormOpen(false); setEditing(null); }}
        onSave={handleSaveOrder}
      />
      <ConfirmDelete what={deleting ? `order ${deleting.orderNo}` : null} detail={deleting ? `${deleting.client} · ${deleting.weightCt.toFixed(3)} ct ${deleting.quality}. This can't be undone.` : undefined}
        onCancel={() => setDeleting(null)} onConfirm={doDelete} />
    </div>
  );
}
