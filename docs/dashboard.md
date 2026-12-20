# Dashboard: plan

> **Status:** first version built (20 Dec 2026). Frontend only, with sample data. Code: `modules/dashboard/pages/Dashboard.tsx`.

## In simple words

The dashboard is the **first screen** after login. In one look the owner should see:
- **How much gold and stock the shop holds right now**, and roughly what it is worth.
- **What needs attention** (gold out with karigars for a long time, rates not updated…).
- **What happened recently**, with a click through to the page for details.

It **replaces the old "Summary" tab** of Stock Management, which was removed.

Everything on the dashboard is **read-only**. Each card links to the page where the work is done.

---

## Layout (top to bottom)

### 1. Headline numbers (one row of 4 tiles)

| Tile | What it shows | Comes from |
|---|---|---|
| **Fine gold held** | Total fine (pure) gold in the shop: pure gold + old gold + available gold + coins. Gold out with karigars for melting is shown separately, below the number | Gold Management |
| **Gold value (approx.)** | Fine gold held × today's 24K board rate | Gold Management + gold rate |
| **Jewellery in stock** | Pieces available across Gold, Diamond and Silver stock, with total pieces | Stock Management |
| **Stock value** | Total cost of all available pieces | Stock Management |

### 2. Gold overview

One card per gold stock, the same numbers as on the gold pages, each linking there:
- **Pure gold**: weight, fine gold.
- **Old gold** (as bought): weight, number of items in stock.
- **In melting**: weight with karigars, number of lots out.
- **Available gold** (after melting): weight, fine gold.
- **Gold coins**: pieces, weight.

A bar under the cards shows **how the fine gold is split** between these stocks.

### 3. Jewellery stock overview

One card each for **Gold**, **Diamond** and **Silver** jewellery:
- Available pieces of total, sold pieces.
- Weight in stock (gold g, diamond ct, silver g).
- Value of available pieces.
- **Top categories** in stock (Ring, Chain, Earring…) with counts.
- Where the pieces came from: Purchased / Karigar / Opening stock.

### 4. Needs attention

A short list, only when something applies:
- **Gold rate not updated today.**
- **Gold with a karigar for more than 7 days** (melting not received yet).
- **Stock pieces without a value** (total cost is 0).
- **Deleted stock pieces** in the last 7 days (with a link to Deletion Audit).

Each line links to the page that fixes it.

### 5. Recent activity

The latest 8 events across the app, newest first:
- Gold purchases, sales and issues (Pure Gold, Old Gold, Gold Coins).
- Melting sent and received.
- Stock pieces added and deleted.

### 6. Sales and karigar work (from the existing sample data)

- Latest day's sales total.
- Karigar jobs in progress, by status (Pending / Issue / Processing / Receive).
- Latest payments (income and expense).

These modules are not rebuilt yet, so the numbers come from their current sample data.

### 7. Quick actions

Buttons at the top, next to the greeting: Pure gold purchase, Old gold purchase, Add stock piece, New sale. Each opens the right page (the form itself is opened from there).

---

## Rules

- **Same numbers as the pages.** The dashboard reads the same data as Gold Management and Stock Management, so a change there shows here straight away.
- **No editing on the dashboard.** Clicks go to the page.
- **Weights:** grams with 3 decimals, carats with 3 decimals. **Money:** ₹ with Indian grouping, no paise.
- **Value is approximate** (fine gold × today's rate) and says so.
- **Works on a laptop screen** without scrolling sideways; on a narrow screen the cards stack.

---

## How it is built

- Gold numbers come from the same store as the gold pages (`useGoldBook`), stock numbers from the stock store (`useStock`), and the rate from the header rate (`useGoldStore`). Nothing is copied, so the dashboard always matches.
- Gold value = fine gold held × today's 24K (999) cash **sell** rate per gram. If the rate is not from today, the tile says which date it is from.
- The fine gold split bar uses the first five colours of the chart palette, in a fixed order, with a 2 px gap between parts. Each part shows its weight and share on hover, and the same colours mark the five gold cards above it.
- The old dashboard (quick-access tiles and stock counts from the old sample list) was replaced. It is in git history if anything from it is needed.

## Not in this version

- Charts over time (daily sales, stock trend): needs dated history that the sample data doesn't have yet.
- Branch filter: branches exist in Settings but entries don't record a branch yet.
- Silver and diamond **raw material** (Silver Management, Diamond Management): not part of this dashboard until those modules are redesigned.

---

## Decisions (20 Dec 2026)

1. Gold value uses the **sell** rate.
2. "Gold with a karigar too long" means **more than 7 days**.
3. Still open: anything else for "Needs attention", for example low stock of a category.
