import { Link } from "wouter";
import {
  AlertTriangle, ArrowDownLeft, ArrowRight, ArrowUpRight, CheckCircle2, Coins, Diamond, Flame, Gem, Hammer,
  Medal, Package, Plus, ShoppingCart, Trash2, TrendingUp, Weight,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import { useGoldBook } from "@/modules/gold/book/GoldBook";
import { lotName, r3, type BookEntry } from "@/modules/gold/book/model";
import { useGoldStore } from "@/modules/gold/store/GoldStore";
import { boardRatePerGram, fmtW } from "@/modules/gold/lib/goldCalc";
import { useStock } from "@/modules/stock/book/StockStore";
import { METAL, SOURCE, type Metal, type Source, type StockPiece } from "@/modules/stock/book/model";
import { mockSales } from "@/modules/sales/data/mockSales";
import { mockPipelineJobs, type PipelineStatus } from "@/modules/karigar/data/mockPipeline";
import { mockTransactions } from "@/modules/transactions/data/mockTransactions";

/* ── formatting ── */
const inr = (n: number) => "₹" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Math.round(n));
const ct = (n: number) => `${n.toFixed(3)} ct`;
const DAY = 86_400_000;
const daysSince = (iso: string) => Math.floor((Date.now() - new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).getTime()) / DAY);
const MELT_LIMIT_DAYS = 7;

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

/** Small labelled number inside a card. */
function Stat({ label, value, sub, href, swatch }: { label: string; value: string; sub?: string; href: string; swatch?: string }) {
  return (
    <Link href={href} className="block rounded-xl border border-border px-3.5 py-3 hover:bg-zinc-50 transition-colors">
      <p className="text-xs text-muted-foreground flex items-center gap-1.5">{swatch && <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ background: swatch }} />}{label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
      {sub && <p className="text-[11px] text-muted-foreground tabular-nums">{sub}</p>}
    </Link>
  );
}

/** One bar split by part: identity by color, legend in the stats above; hover shows the share. */
function SplitBar({ parts }: { parts: { label: string; value: number; color: string }[] }) {
  const total = parts.reduce((t, p) => t + p.value, 0);
  if (total <= 0) return null;
  return (
    <div role="img" aria-label={`Fine gold split: ${parts.map((p) => `${p.label} ${fmtW(r3(p.value))}`).join(", ")}`} className="flex h-3 gap-[2px] rounded-[4px] overflow-hidden">
      {parts.filter((p) => p.value > 0).map((p) => (
        <div key={p.label} title={`${p.label}: ${fmtW(r3(p.value))} fine (${Math.round((p.value / total) * 100)}%)`}
          className="h-full hover:opacity-80 transition-opacity" style={{ width: `${(p.value / total) * 100}%`, background: p.color }} />
      ))}
    </div>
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

/* ── jewellery stock card, one per metal ── */
function MetalCard({ metal, pieces }: { metal: Metal; pieces: StockPiece[] }) {
  const Icon = METAL_ICON[metal];
  const mine = pieces.filter((p) => p.metal === metal);
  const avail = mine.filter((p) => p.status === "available");
  const sum = (f: (p: StockPiece) => number) => avail.reduce((t, p) => t + f(p), 0);
  const cats = Object.entries(avail.reduce<Record<string, number>>((m, p) => ({ ...m, [p.category]: (m[p.category] ?? 0) + 1 }), {}))
    .sort((a, b) => b[1] - a[1]).slice(0, 4).map(([label, value]) => ({ label, value }));
  const sources = (Object.keys(SOURCE) as Source[]).map((s) => [s, avail.filter((p) => p.source === s).length] as const).filter(([, n]) => n > 0);
  const weight = metal === "silver" ? `${fmtW(r3(sum((p) => p.silverWeight)))} silver`
    : metal === "diamond" ? `${ct(sum((p) => p.diamondWeight))} · ${fmtW(r3(sum((p) => p.goldWeight)))} gold`
    : `${fmtW(r3(sum((p) => p.goldWeight)))} gold`;
  return (
    <Card title={`${METAL[metal].name} jewellery`} href={METAL_PATH[metal]}>
      <div className="flex items-start gap-3">
        <span className="h-10 w-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0"><Icon className="h-5 w-5" /></span>
        <div className="min-w-0">
          <p className="text-2xl font-semibold tabular-nums leading-none">{avail.length}<span className="text-sm font-normal text-muted-foreground"> / {mine.length} available</span></p>
          <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">{weight}</p>
        </div>
        <div className="ml-auto text-right">
          <p className="text-xs text-muted-foreground">Value</p>
          <p className="text-sm font-semibold tabular-nums">{inr(sum((p) => p.totalCost))}</p>
        </div>
      </div>
      <div className="mt-4 pt-4 border-t border-border">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-2">Top categories in stock</p>
        <Bars rows={cats} />
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">
        {sources.length ? sources.map(([s, n]) => `${SOURCE[s]} ${n}`).join(" · ") : "—"}
        {mine.length - avail.length > 0 && ` · ${mine.length - avail.length} sold`}
      </p>
    </Card>
  );
}

/* ── recent activity ── */
interface Event { at: string; icon: React.ElementType; tone: string; title: string; detail: string; href: string }

const GOLD_PAGE = { pure: "/gold/pure", old: "/gold/old", coins: "/gold/coins" } as const;
const SECTION_NAME = { pure: "Pure gold", old: "Old gold", coins: "Gold coins" } as const;
const KIND_NAME = { purchase: "purchase", sell: "sale", issue: "given to karigar", return: "back from karigar" } as const;

function goldEvents(entries: BookEntry[]): Event[] {
  const seen = new Set<number>();
  const out: Event[] = [];
  for (const e of entries) {
    if (e.lot) { if (seen.has(e.lot)) continue; seen.add(e.lot); }
    const lot = e.lot ? entries.filter((x) => x.lot === e.lot) : [e];
    const weight = r3(lot.reduce((t, x) => t + x.weight, 0));
    out.push({
      at: e.createdAt, href: GOLD_PAGE[e.section],
      icon: e.kind === "purchase" || e.kind === "return" ? ArrowDownLeft : ArrowUpRight,
      tone: e.kind === "purchase" || e.kind === "return" ? "bg-emerald-50 text-emerald-700" : "bg-orange-50 text-orange-700",
      title: `${SECTION_NAME[e.section]} ${KIND_NAME[e.kind]}${e.lot ? ` · lot ${lotName(e.lot)}` : ""}`,
      detail: `${e.party} · ${fmtW(weight)}`,
    });
  }
  return out;
}

/* ═══════════════════════════════════════════════ */
export default function Dashboard() {
  const { stocks, entries, melts, items } = useGoldBook();
  const { rates, ratesAreToday } = useGoldStore();
  const { pieces, deletions } = useStock();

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

  /* needs attention */
  const longOut = out.filter((m) => daysSince(m.date) > MELT_LIMIT_DAYS);
  const recentDeletes = deletions.filter((d) => !d.restoredAt && daysSince(d.at) <= 7);
  const attention: { icon: React.ElementType; text: string; href?: string; tone: string }[] = [
    ...(!ratesAreToday ? [{ icon: AlertTriangle, tone: "text-amber-700 bg-amber-50", text: rates ? `Gold rate is from ${formatDate(rates.date)}. Update it from the rate box in the header.` : "No gold rate set. Set it from the rate box in the header." }] : []),
    ...longOut.map((m) => ({ icon: Flame, tone: "text-red-700 bg-red-50", href: "/gold/old", text: `${fmtW(m.inWeight)} with ${m.karigar || "a karigar"} for melting for ${daysSince(m.date)} days` })),
    ...(noValue.length ? [{ icon: Package, tone: "text-amber-700 bg-amber-50", href: METAL_PATH[noValue[0].metal], text: `${noValue.length} stock piece${noValue.length > 1 ? "s have" : " has"} no value (total cost is 0)` }] : []),
    ...(recentDeletes.length ? [{ icon: Trash2, tone: "text-zinc-700 bg-zinc-100", href: "/audit/deletions", text: `${recentDeletes.length} stock piece${recentDeletes.length > 1 ? "s" : ""} deleted in the last 7 days` }] : []),
  ];

  /* recent activity */
  const events: Event[] = [
    ...goldEvents(entries),
    ...melts.map((m) => ({ at: m.createdAt, icon: Flame, tone: "bg-sky-50 text-sky-700", href: "/gold/old", title: "Sent for melting", detail: `${m.karigar || "Karigar"} · ${fmtW(m.inWeight)}` })),
    ...melts.filter((m) => m.received).map((m) => ({ at: `${m.received!.date}T23:59:00`, icon: Flame, tone: "bg-violet-50 text-violet-700", href: "/gold/old", title: "Melted gold received", detail: `${m.karigar || "Karigar"} · ${fmtW(m.received!.weight)}` })),
    ...pieces.map((p) => ({ at: p.createdAt, icon: Plus, tone: "bg-amber-50 text-amber-700", href: METAL_PATH[p.metal], title: `${METAL[p.metal].name} piece added`, detail: `${p.stockId} · ${p.itemName}` })),
    ...deletions.map((d) => ({ at: d.at, icon: Trash2, tone: "bg-zinc-100 text-zinc-700", href: "/audit/deletions", title: `${METAL[d.piece.metal].name} piece deleted`, detail: `${d.piece.stockId} · ${d.reason}` })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);

  /* sales, karigar, payments (existing sample data) */
  const lastSaleDay = mockSales.reduce((m, s) => (s.date > m ? s.date : m), "");
  const daySales = mockSales.filter((s) => s.date === lastSaleDay);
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

      {/* 2. gold overview */}
      <Card title="Gold" href="/gold/pure" action="Gold Management">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <Stat swatch={SPLIT_COLORS[0]} label="Pure gold" value={fmtW(stocks.pure.weight)} sub={`fine ${fmtW(r3(stocks.pure.fine))}`} href="/gold/pure" />
          <Stat swatch={SPLIT_COLORS[1]} label="Old gold" value={fmtW(stocks.mixed.weight)} sub={`${oldInStock} item${oldInStock === 1 ? "" : "s"} · fine ${fmtW(r3(stocks.mixed.fine))}`} href="/gold/old" />
          <Stat swatch={SPLIT_COLORS[2]} label="In melting" value={fmtW(outWeight)} sub={`${out.length} lot${out.length === 1 ? "" : "s"} with karigars`} href="/gold/old" />
          <Stat swatch={SPLIT_COLORS[3]} label="Available gold" value={fmtW(stocks.melted.weight)} sub={`after melting · fine ${fmtW(r3(stocks.melted.fine))}`} href="/gold/old" />
          <Stat swatch={SPLIT_COLORS[4]} label="Gold coins" value={`${stocks.coins.pieces} pcs`} sub={`${fmtW(stocks.coins.weight)} · fine ${fmtW(r3(stocks.coins.fine))}`} href="/gold/coins" />
        </div>
        <div className="mt-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-2">Where the fine gold is</p>
          <SplitBar parts={split} />
        </div>
      </Card>

      {/* 3. jewellery stock */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {(["gold", "diamond", "silver"] as Metal[]).map((m) => <MetalCard key={m} metal={m} pieces={pieces} />)}
      </div>

      {/* 4 + 5. attention and activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card title="Needs attention">
          {attention.length ? (
            <ul className="space-y-2">
              {attention.map((a, i) => {
                const body = (
                  <div className="flex items-start gap-2.5 rounded-xl border border-border px-3 py-2.5 hover:bg-zinc-50">
                    <span className={cn("h-7 w-7 rounded-lg flex items-center justify-center shrink-0", a.tone)}><a.icon className="h-3.5 w-3.5" /></span>
                    <p className="text-sm leading-5">{a.text}</p>
                  </div>
                );
                return <li key={i}>{a.href ? <Link href={a.href} className="block">{body}</Link> : body}</li>;
              })}
            </ul>
          ) : (
            <p className="flex items-center gap-2 text-sm text-emerald-700"><CheckCircle2 className="h-4 w-4" /> All clear.</p>
          )}
        </Card>
        <Card title="Recent activity" className="lg:col-span-2">
          <ul className="divide-y divide-border">
            {events.map((e, i) => (
              <li key={i}>
                <Link href={e.href} className="flex items-center gap-3 py-2.5 hover:bg-zinc-50 -mx-2 px-2 rounded-lg">
                  <span className={cn("h-8 w-8 rounded-lg flex items-center justify-center shrink-0", e.tone)}><e.icon className="h-4 w-4" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{e.title}</p>
                    <p className="text-xs text-muted-foreground truncate">{e.detail}</p>
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">{formatDate(e.at.slice(0, 10))}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* 6. sales, karigar, payments */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card title="Sales" href="/sales">
          <p className="text-xs text-muted-foreground">Latest day · {lastSaleDay ? formatDate(lastSaleDay) : "—"}</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{inr(daySales.reduce((t, s) => t + s.totalAmount, 0))}</p>
          <p className="text-xs text-muted-foreground">{daySales.length} bill{daySales.length === 1 ? "" : "s"}</p>
          <p className="mt-3 text-[11px] text-muted-foreground">Sample data from the Sales page.</p>
        </Card>
        <Card title="Karigar jobs" href="/karigar">
          <div className="flex items-center gap-2.5 mb-3">
            <span className="h-8 w-8 rounded-lg bg-zinc-100 flex items-center justify-center"><Hammer className="h-4 w-4" /></span>
            <p className="text-2xl font-semibold tabular-nums">{mockPipelineJobs.length}<span className="text-sm font-normal text-muted-foreground"> in progress</span></p>
          </div>
          <Bars rows={JOB_STATUS.map((s) => ({ label: s, value: mockPipelineJobs.filter((j) => j.status === s).length }))} />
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
