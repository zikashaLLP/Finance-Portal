# Reports

Plan and notes for the Reports menu. Frontend only: every report reads the same data as the pages (Gold Management, Diamond Management, Stock Management) or the existing sample data.

## In simple words

Reports become a **menu with one page per report**, like Gold, Stock and Diamond. Each report:
- answers one question ("how much gold did we have on 1 Dec and on 20 Dec?"),
- has the **same toolbar**: date range (with quick picks: Today, This month, Last month, This year), **Export CSV** and **Print**,
- shows **totals first**, then the rows.

## What our docs asked for

| Where it was noted | What it asked for | Report |
|---|---|---|
| gold-management.md, "Not built yet" | Balance by date: opening and closing stock | **Gold Stock** |
| gold-management.md, melting flow | Lots sent to karigars, received back, melting loss | **Melting** |
| Diamond Management (Quality Tracking) | Stock per quality, purchased and issued | **Diamond Stock** |
| stock-management.md | Summary tab removed (totals per metal); "goes to the dashboard" | **Jewellery Stock** (full table; the dashboard keeps the short view) |
| stock-management.md | Stock Tallying moved to Reports | **Stock Tally** (as it is) |
| Existing Reports tabs | Transaction, Karigar, Material reports | Kept, each on its own page |
| gold-management.md, "deleted entries" | List of deleted entries | Already in **Audit → Deletion Audit** (stock); not repeated here |

## The menu: Reports

| Menu item | Path | What it shows |
|---|---|---|
| Gold Stock | `/reports/gold-stock` | For a date range: **opening** (end of the day before From), **change** and **closing** (end of To) for Pure gold, Old gold (not melted), In melting, Available gold (after melting) and Gold coins, in weight and fine. "All time" starts from the openings in Settings. Below: every gold entry in the range (date, stock, type, party, weight, fine, amount). |
| Melting | `/reports/melting` | Melts sent in the range: karigar, sent date, weight and fine sent, received date, weight and fine back, **loss** (g and %), days with the karigar, status (with karigar / received). Totals per karigar on top. |
| Silver Stock | `/reports/silver-stock` | Same as Gold Stock, for Pure Silver, Old Silver (not melted), In melting, Available silver and Silver Coins. Below: every silver entry in the range. See silver-management.md. |
| Diamond Stock | `/reports/diamond-stock` | Per quality for the range: opening, bought (ct and ₹), issued, sold, closing. Below: every purchase, issue and sale in the range. |
| Jewellery Stock | `/reports/jewellery-stock` | Stock pieces by metal and category: available pieces, gold / diamond / silver weight, value, sold pieces. Filter by metal. Uses the "Added on" date for the range. |
| Stock Tally | `/reports/stock-tally` | Unchanged (was a tab). |
| Karigar | `/reports/karigar` | Unchanged (was a tab). |
| Material | `/reports/material` | Unchanged (was a tab). |
| Transactions | `/reports/transactions` | Unchanged (was a tab). |

`/reports` opens Gold Stock.

## How the numbers are worked out

- **Gold Stock**: the balance on a date is worked out the same way as the stock cards, using only entries and melts dated on or before that date (a melt counts as received only if its received date is on or before that date). So opening and closing always agree with the Gold Management cards for today. The entries table marks each entry + (adds: purchase, return) or − (takes: sale, issue). Old gold sent for melting moves from Old gold to "In melting", and received gold goes into Available gold.
- **Diamond Stock**: reads the shared diamond data (`modules/diamond/data/diamondBook.ts`): Purchase adds, issues to karigars and delivered sales take out. Shows opening, bought, issued, sold and closing per quality, the same as Quality Tracking (see diamond-management.md).
- **Export CSV** downloads exactly the rows on screen (with the totals row). **Print** prints the report without the menu.

## Later

- Sales and purchase reports from the new Jewellery Sales / Purchase data once those pages are rebuilt.
- Client ledger report once the ledger is connected.
- PDF export with the shop name.

## Built (23 Dec 2026)

- Reports menu with 8 pages, as in the table above; `/reports` opens Gold Stock.
- Shared frame `modules/reports/components/ReportShell.tsx`: quick date picks, From / To, extra filters, total boxes, tables, Export CSV (all tables, with totals), Print (report only).
- New: `GoldStockReport`, `MeltingReport` (filter: with karigar / received), `DiamondStockReport`, `JewelleryStockReport` (filter: metal) in `modules/reports/pages/`.
- Transactions, Karigar, Material and Stock Tally are the old tabs, each on its own page.
- Checked: Gold Stock closing (All time) equals the dashboard fine gold; Diamond Stock closing equals Quality Tracking's total.
- Added 23 Dec 2026: **Silver Stock** (`SilverStockReport`), reading Silver Management, built the same way as Gold Stock.
