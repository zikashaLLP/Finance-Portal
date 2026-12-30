# Dashboard: plan

> **Status:** first version built (20 Dec 2026). Frontend only, with sample data. Code: `modules/dashboard/pages/Dashboard.tsx`.

## In simple words

The dashboard is the **first screen** after login. In one look the owner should see:
- **How much gold and stock the shop holds right now**, and roughly what it is worth.
- A click through to the page for details from every card.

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

### 2. Gold overview (donut, left of the stock card)

Both cards share one row (Gold 2/5 wide, Jewellery stock 3/5) to show more in less space.
- A **donut** of where the fine gold is: Pure gold, Old gold, In melting, Available gold (after melting), Gold coins. Fixed colors in that order (dataviz palette slots 1 to 5), 2px gaps between slices.
- The middle shows the total fine gold; hovering a slice shows its fine weight and share.
- A legend beside it lists each part with its weight (and fine, items, lots or pieces) and links to the page.

### 3. Jewellery stock overview (one card)

- One **bar per metal** (Gold, Diamond, Silver): blue = available, grey = sold, bar length = pieces of that metal. Beside it: available / total, weight (gold g, diamond ct, silver g) and value. Each row links to its stock page.
- **Top categories in stock** across all metals (top 5).
- The three separate metal cards were replaced by this card (23 Dec 2026).

### 4. Needs attention and Recent activity: removed (23 Dec 2026)

Both were taken off the dashboard on request. A stale gold rate still shows on the gold value tile.

### 6. Sales and karigar work (from the existing sample data)

- Latest day's sales total, with a **7-day column chart** of daily sales underneath (hover a day for its total and bills).
- Karigar jobs in progress, as **4 number boxes** by status (Pending / Issue / Processing / Receive). Numbers, not bars: with 4 statuses (often equal) bars all looked full.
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
- Silver and diamond **raw material** (Silver Management, Diamond Management): not on this dashboard yet. Silver Management now works like Gold (see silver-management.md), so a silver card can be added the same way as the gold one.

---

## Decisions (20 Dec 2026)

1. Gold value uses the **sell** rate.
2. "Gold with a karigar too long" meant **more than 7 days** (used by Needs attention, now removed).
3. 23 Dec 2026: Needs attention and Recent activity removed from the dashboard.
