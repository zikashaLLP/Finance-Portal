import { useState } from "react";
import { Link } from "wouter";
import {
  ArrowDownLeft, ArrowRight, ArrowUpRight, Coins, Diamond, Flame, Gem, Hammer,
  Medal, Package, ShoppingCart, TrendingUp, Weight,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import { useGoldBook } from "@/modules/gold/book/GoldBook";
import { r3 } from "@/modules/gold/book/model";
import { useGoldStore } from "@/modules/gold/store/GoldStore";
import { boardRatePerGram, fmtW } from "@/modules/gold/lib/goldCalc";
import { useStock } from "@/modules/stock/book/StockStore";
import { METAL, type Metal, type StockPiece } from "@/modules/stock/book/model";
import { mockSales } from "@/modules/sales/data/mockSales";
import { mockPipelineJobs, type PipelineStatus } from "@/modules/karigar/data/mockPipeline";
import { mockTransactions } from "@/modules/transactions/data/mockTransactions";

/* ── formatting ── */
const inr = (n: number) => "₹" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Math.round(n));
const ct = (n: number) => `${n.toFixed(3)} ct`;

/* Categorical slots 1-5 of the validated reference palette, in fixed order (dataviz skill). */
const SPLIT_COLORS = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac"];
const BAR = "#257de0"; // one hue for magnitude bars

const METAL_ICON: Record<Metal, React.ElementType> = { gold: Gem, diamond: Diamond, silver: Medal };
const METAL_PATH: Record<Metal, string> = { gold: "/stock/gold", diamond: "/stock/diamond", silver: "/stock/silver" };

/* ── building blocks ── */
function Card({ title, href, action, children, className }: { title: string; href?: string; action?: string; children: React.ReactNode; className?: string }) {
  return (
    <section aria-label={title} className={cn("bg-card border border-border rounded-2xl shadow-sm p-5", className)}>
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="text-sm font-semibold">{title}</h2>
        {href && <Link href={href} className="text-xs font-semibold text-muted-foreground hover:text-foreground flex items-center gap-1">{action ?? "Open"} <ArrowRight className="h-3 w-3" /></Link>}
      </div>
      {children}
    </section>
  );
}

function Tile({ label, value, sub, icon: Icon, tint, href }: { label: string; value: string; sub: React.ReactNode; icon: React.ElementType; tint: string; href: string }) {
  return (
    <Link href={href} className="group bg-card border border-border rounded-2xl shadow-sm p-5 hover:border-foreground/20 hover:shadow transition-all">
      <div className="flex items-center gap-2.5">
        <span className={cn("h-8 w-8 rounded-lg flex items-center justify-center", tint)}><Icon className="h-4 w-4" /></span>
        <p className="text-sm text-muted-foreground">{label}</p>
        <ArrowRight className="h-3.5 w-3.5 ml-auto text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>
      <p className="mt-3 text-[28px] leading-none font-semibold tabular-nums tracking-tight">{value}</p>
      <div className="mt-2 text-xs text-muted-foreground tabular-nums">{sub}</div>
    </Link>
  );
}

/** Part-of-whole donut: thin ring, 2px surface gaps, fixed palette order; the legend beside it names every slice. */
function Donut({ parts, center, sub }: { parts: { label: string; value: number; color: string }[]; center: string; sub: string }) {
  const [hover, setHover] = useState<string | null>(null);
  const total = parts.reduce((t, p) => t + p.value, 0);
  const R = 54, W = 12, C = 2 * Math.PI * R, GAP = 2;
  let at = 0;
  const shown = parts.filter((p) => p.value > 0);
  const hp = parts.find((p) => p.label === hover);
  return (
    <svg viewBox="0 0 132 132" className="w-[168px] h-[168px] shrink-0 -rotate-90" role="img"
      aria-label={`Fine gold: ${parts.map((p) => `${p.label} ${fmtW(r3(p.value))}`).join(", ")}`}>
      <circle cx="66" cy="66" r={R} fill="none" stroke="#f4f4f5" strokeWidth={W} />
      {total > 0 && shown.map((p) => {
        const len = (p.value / total) * C;
        const seg = (
          <circle key={p.label} cx="66" cy="66" r={R} fill="none" stroke={p.color} strokeWidth={hover === p.label ? W + 4 : W}
            strokeDasharray={`${Math.max(0, len - (shown.length > 1 ? GAP : 0))} ${C}`} strokeDashoffset={-at}
            onMouseEnter={() => setHover(p.label)} onMouseLeave={() => setHover(null)} className="cursor-pointer transition-[stroke-width]">
            <title>{`${p.label}: ${fmtW(r3(p.value))} fine (${Math.round((p.value / total) * 100)}%)`}</title>
          </circle>
        );
        at += len;
        return seg;
      })}
      <g className="rotate-90 origin-center">
        <text x="66" y="64" textAnchor="middle" className="fill-foreground text-[12px] font-semibold tabular-nums">{hp ? fmtW(r3(hp.value)) : center}</text>
        <text x="66" y="78" textAnchor="middle" className="fill-muted-foreground text-[9px]">{hp ? `${hp.label} · ${Math.round((hp.value / Math.max(total, 1e-9)) * 100)}%` : sub}</text>
      </g>
    </svg>
  );
}

/** Horizontal bars for counts; the number is printed beside each bar. */
function Bars({ rows }: { rows: { label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="text-xs text-muted-foreground">Nothing in stock.</p>;
  return (
    <ul className="space-y-1.5">
      {rows.map((r) => (
        <li key={r.label} title={`${r.label}: ${r.value}`} className="grid grid-cols-[88px_1fr_28px] items-center gap-2 text-xs">
          <span className="truncate text-muted-foreground">{r.label}</span>
          <span className="h-2 rounded-r-[4px] bg-zinc-100 overflow-hidden"><span className="block h-full rounded-r-[4px]" style={{ width: `${(r.value / max) * 100}%`, background: BAR }} /></span>
          <span className="text-right font-semibold tabular-nums">{r.value}</span>
        </li>
      ))}
    </ul>
  );
}

/* ── jewellery stock: one stacked bar per metal (available vs sold) ── */
const SOLD = "#d4d4d8"; // neutral: sold is context, not a series

function StockChart({ pieces }: { pieces: StockPiece[] }) {
  const metals: Metal[] = ["gold", "diamond", "silver"];
  const max = Math.max(1, ...metals.map((m) => pieces.filter((p) => p.metal === m).length));
  const avail = pieces.filter((p) => p.status === "available");
  const cats = Object.entries(avail.reduce<Record<string, number>>((m, p) => ({ ...m, [p.category]: (m[p.category] ?? 0) + 1 }), {}))
    .sort((a, b) => b[1] - a[1]).slice(0, 5).map(([label, value]) => ({ label, value }));
  return (
    <Card title="Jewellery stock" href="/stock/gold" action="Stock Management" className="lg:col-span-3">
      <div className="flex items-center gap-4 text-[11px] text-muted-foreground mb-3">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: BAR }} />Available</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: SOLD }} />Sold</span>
      </div>
      <ul className="space-y-3.5">
        {metals.map((m) => {
          const Icon = METAL_ICON[m];
          const mine = pieces.filter((p) => p.metal === m);
          const a = mine.filter((p) => p.status === "available");
          const sum = (f: (p: StockPiece) => number) => a.reduce((t, p) => t + f(p), 0);
          const weight = m === "silver" ? `${fmtW(r3(sum((p) => p.silverWeight)))} silver`
            : m === "diamond" ? `${ct(sum((p) => p.diamondWeight))} · ${fmtW(r3(sum((p) => p.goldWeight)))} gold`
            : `${fmtW(r3(sum((p) => p.goldWeight)))} gold`;
          return (
            <li key={m}>
              <Link href={METAL_PATH[m]} className="grid grid-cols-[120px_1fr_auto] items-center gap-3 rounded-lg -mx-2 px-2 py-1 hover:bg-zinc-50">
                <span className="flex items-center gap-2 text-sm font-medium"><Icon className="h-4 w-4 text-amber-700" />{METAL[m].name}</span>
                <span className="block">
                  <span className="flex h-3 gap-[2px]" style={{ width: `${(mine.length / max) * 100}%` }}
                    title={`${METAL[m].name}: ${a.length} available, ${mine.length - a.length} sold`}>
                    {a.length > 0 && <span className="h-full rounded-l-[4px] last:rounded-r-[4px]" style={{ flex: a.length, background: BAR }} />}
                    {mine.length - a.length > 0 && <span className="h-full rounded-r-[4px] first:rounded-l-[4px]" style={{ flex: mine.length - a.length, background: SOLD }} />}
                  </span>
                  <span className="block mt-1 text-[11px] text-muted-foreground tabular-nums">{weight}</span>
                </span>
                <span className="text-right tabular-nums">
                  <span className="block text-sm font-semibold">{a.length}<span className="font-normal text-muted-foreground"> / {mine.length}</span></span>
                  <span className="block text-[11px] text-muted-foreground">{inr(sum((p) => p.totalCost))}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 pt-4 border-t border-border">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-2">Top categories in stock</p>
        <Bars rows={cats} />
      </div>
    </Card>
  );
}

export default function Dashboard() {
  const { stocks, melts, items } = useGoldBook();
  const { rates, ratesAreToday } = useGoldStore();
  const { pieces } = useStock();

  /* gold */
  const out = melts.filter((m) => !m.received);
  const outWeight = r3(out.reduce((t, m) => t + m.inWeight, 0));
  const outFine = out.reduce((t, m) => t + m.inFine, 0);
  const split = [
    { label: "Pure gold", value: stocks.pure.fine, color: SPLIT_COLORS[0] },
    { label: "Old gold", value: stocks.mixed.fine, color: SPLIT_COLORS[1] },
    { label: "In melting", value: outFine, color: SPLIT_COLORS[2] },
    { label: "Available gold", value: stocks.melted.fine, color: SPLIT_COLORS[3] },
    { label: "Gold coins", value: stocks.coins.fine, color: SPLIT_COLORS[4] },
  ];
  const fineHeld = r3(stocks.pure.fine + stocks.mixed.fine + stocks.melted.fine + stocks.coins.fine);
  const ratePerGram = boardRatePerGram(rates, "Sale", "Cash", 999);
  const oldInStock = items.filter((i) => i.status === "In stock").length;

  /* jewellery stock */
  const avail = pieces.filter((p) => p.status === "available");
  const stockValue = avail.reduce((t, p) => t + p.totalCost, 0);
  const noValue = avail.filter((p) => !p.totalCost);

  /* sales, karigar, payments (existing sample data) */
  const lastSaleDay = mockSales.reduce((m, s) => (s.date > m ? s.date : m), "");
  const daySales = mockSales.filter((s) => s.date === lastSaleDay);
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(`${lastSaleDay || new Date().toISOString().slice(0, 10)}T12:00:00`);
    d.setDate(d.getDate() - (6 - i));
    const iso = d.toISOString().slice(0, 10);
    const day = mockSales.filter((x) => x.date === iso);
    return { iso, total: day.reduce((t, x) => t + x.totalAmount, 0), bills: day.length };
  });
  const weekMax = Math.max(1, ...week.map((d) => d.total));
  const weekTotal = week.reduce((t, d) => t + d.total, 0);
  const JOB_STATUS: PipelineStatus[] = ["Pending", "Issue", "Processing", "Receive"];
  const payments = [...mockTransactions].sort((a, b) => b.dateTime.localeCompare(a.dateTime)).slice(0, 5);

  const now = new Date();
  const hello = now.getHours() < 12 ? "Good morning" : now.getHours() < 17 ? "Good afternoon" : "Good evening";
  const QUICK: { label: string; href: string; icon: React.ElementType }[] = [
    { label: "Pure gold purchase", href: "/gold/pure", icon: Gem },
    { label: "Old gold purchase", href: "/gold/old", icon: Flame },
    { label: "Add stock piece", href: "/stock/gold", icon: Package },
    { label: "New sale", href: "/sales", icon: ShoppingCart },
  ];

  return (
    <div className="h-full overflow-y-auto no-scrollbar px-8 pt-6 pb-10 space-y-6">
      {/* greeting + quick actions */}
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-semibold">{hello}</h1>
          <p className="text-sm text-muted-foreground">{now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · everything the shop holds, at a glance</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {QUICK.map(({ label, href, icon: Icon }) => (
            <Link key={label} href={href} className="flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-border bg-card text-sm font-medium hover:bg-muted">
              <Icon className="h-4 w-4 text-muted-foreground" /> {label}
            </Link>
          ))}
        </div>
      </div>

      {/* 1. headline numbers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Tile label="Fine gold held" value={fmtW(fineHeld)} icon={Weight} tint="bg-amber-100 text-amber-700" href="/gold/pure"
          sub={outFine > 0 ? `+ ${fmtW(r3(outFine))} fine with karigars for melting` : "Pure, old, melted gold and coins"} />
        <Tile label="Gold value (approx.)" value={ratePerGram ? inr(fineHeld * ratePerGram) : "—"} icon={TrendingUp} tint="bg-emerald-100 text-emerald-700" href="/gold/pure"
          sub={ratePerGram ? <>At sell rate {inr(ratePerGram * 10)} / 10 g{!ratesAreToday && rates && <span className="text-amber-700"> · rate from {formatDate(rates.date)}</span>}</> : "Set today's gold rate"} />
        <Tile label="Jewellery in stock" value={String(avail.length)} icon={Package} tint="bg-sky-100 text-sky-700" href="/stock/gold"
          sub={`of ${pieces.length} pieces · ${pieces.length - avail.length} sold`} />
        <Tile label="Stock value" value={inr(stockValue)} icon={Gem} tint="bg-violet-100 text-violet-700" href="/stock/gold"
          sub={`Cost of available pieces${noValue.length ? ` · ${noValue.length} without value` : ""}`} />
      </div>

      {/* 2 + 3. gold and jewellery stock, side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <Card title="Gold" href="/gold/pure" action="Gold Management" className="lg:col-span-2 flex flex-col">
          <div className="flex-1 flex items-center gap-5">
            <Donut parts={split} center={fmtW(fineHeld)} sub="fine gold" />
            <ul className="flex-1 min-w-0 flex flex-col justify-center gap-2.5">
              {([
                [0, "Pure gold", fmtW(stocks.pure.weight), `fine ${fmtW(r3(stocks.pure.fine))}`, "/gold/pure"],
                [1, "Old gold", fmtW(stocks.mixed.weight), `${oldInStock} item${oldInStock === 1 ? "" : "s"}`, "/gold/old"],
                [2, "In melting", fmtW(outWeight), `${out.length} lot${out.length === 1 ? "" : "s"}`, "/gold/old"],
                [3, "Available gold", fmtW(stocks.melted.weight), "after melting", "/gold/old"],
                [4, "Gold coins", `${stocks.coins.pieces} pcs`, fmtW(stocks.coins.weight), "/gold/coins"],
              ] as const).map(([c, label, value, sub, href]) => (
                <li key={label}>
                  <Link href={href} className="flex items-center gap-2 rounded-lg -mx-2 px-2 py-1 hover:bg-zinc-50">
                    <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ background: SPLIT_COLORS[c] }} />
                    <span className="text-xs text-muted-foreground truncate">{label}</span>
                    <span className="ml-auto text-right leading-tight">
                      <span className="block text-sm font-semibold tabular-nums">{value}</span>
                      <span className="block text-[10px] text-muted-foreground tabular-nums">{sub}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </Card>
        <StockChart pieces={pieces} />
      </div>

      {/* 6. sales, karigar, payments */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card title="Sales" href="/sales">
          <p className="text-xs text-muted-foreground">Latest day · {lastSaleDay ? formatDate(lastSaleDay) : "—"}</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{inr(daySales.reduce((t, s) => t + s.totalAmount, 0))}</p>
          <p className="text-xs text-muted-foreground">{daySales.length} bill{daySales.length === 1 ? "" : "s"}</p>
          <div className="mt-4" role="img" aria-label={`Sales, last 7 days: ${week.map((d) => `${formatDate(d.iso)} ${inr(d.total)}`).join(", ")}`}>
            <div className="flex items-end gap-1.5 h-20">
              {week.map((d) => (
                <div key={d.iso} title={`${formatDate(d.iso)}: ${inr(d.total)} · ${d.bills} bill${d.bills === 1 ? "" : "s"}`} className="flex-1 h-full flex items-end group">
                  <div className="w-full rounded-t-[4px] group-hover:opacity-80" style={{ height: d.total ? `${Math.max(4, (d.total / weekMax) * 100)}%` : "2px", background: d.total ? BAR : "#e4e4e7" }} />
                </div>
              ))}
            </div>
            <div className="flex gap-1.5 mt-1">
              {week.map((d) => <span key={d.iso} className="flex-1 text-center text-[10px] text-muted-foreground tabular-nums">{new Date(`${d.iso}T12:00:00`).toLocaleDateString("en-IN", { weekday: "narrow" })}</span>)}
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">Last 7 days · {inr(weekTotal)} · sample data from the Sales page</p>
          </div>
        </Card>
        <Card title="Karigar jobs" href="/karigar/work-orders">
          <div className="flex items-center gap-2.5 mb-3">
            <span className="h-8 w-8 rounded-lg bg-zinc-100 flex items-center justify-center"><Hammer className="h-4 w-4" /></span>
            <p className="text-2xl font-semibold tabular-nums">{mockPipelineJobs.length}<span className="text-sm font-normal text-muted-foreground"> in progress</span></p>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {JOB_STATUS.map((st) => (
              <Link key={st} href="/karigar/work-orders" className="rounded-xl border border-border px-2 py-2.5 text-center hover:bg-zinc-50">
                <p className="text-lg font-semibold tabular-nums leading-none">{mockPipelineJobs.filter((j) => j.status === st).length}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{st}</p>
              </Link>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground">Sample data from the Karigar page.</p>
        </Card>
        <Card title="Latest payments" href="/transactions">
          <ul className="space-y-2">
            {payments.map((t) => (
              <li key={t.id} className="flex items-center gap-2.5 text-sm">
                <span className={cn("h-7 w-7 rounded-lg flex items-center justify-center shrink-0", t.type === "income" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700")}>
                  {t.type === "income" ? <ArrowDownLeft className="h-3.5 w-3.5" /> : <ArrowUpRight className="h-3.5 w-3.5" />}
                </span>
                <span className="min-w-0 flex-1 truncate">{t.entity}</span>
                <span className={cn("font-semibold tabular-nums", t.type === "income" ? "text-emerald-700" : "text-foreground")}>{t.type === "income" ? "+" : "−"}{inr(Math.abs(t.amount))}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <p className="text-[11px] text-muted-foreground flex items-center gap-1.5"><Coins className="h-3 w-3" /> Gold and stock figures are live from Gold Management and Stock Management. Sales, karigar jobs and payments are sample data until those modules are rebuilt.</p>
    </div>
  );
}
