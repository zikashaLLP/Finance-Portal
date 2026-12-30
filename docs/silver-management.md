# Silver Management: What We Built

> **Date:** 23 Dec 2026
> **Status:** frontend only, with sample data. Entries are saved in the browser (`portal.silverbook.v2`), not on a server.
> **Works like:** [gold-management.md](gold-management.md). Everything there applies to silver, except where this page says otherwise.

## The idea

Silver Management is a menu with three pages, the same as Gold:

| Menu item | Path | Holds |
|---|---|---|
| **Pure Silver** | `/silver/pure` | Silver bars and fine silver |
| **Old Silver** | `/silver/old` | Old silver bought from customers, kept as bought or melted |
| **Silver Coins** | `/silver/coins` | Coins by weight and purity, counted in pieces |

`/silver` opens Pure Silver.

- Each page has its **own stock**, worked out from the opening stock and the entries. Nobody types it in.
- Each page has **Purchase**, **Sell** and **Issue** tabs. Returns from a karigar go in the Issue tab and add to stock.
- Opening stock, date filter, search, entry details, delete with a reason, side panel forms: all the same as gold.
- **Old Silver** has melting: send lots to a karigar, receive the melted silver back, see the loss.

## What is different from gold

| | Gold | Silver |
|---|---|---|
| Purities | 999, 995, 916, 750, 585 (with karats) | Pure 999 / 925; old 925 / 800 / 650 (no karats) |
| Rate | From the rate board at the top of the app | Sample rate: ₹95 / g to buy, ₹97 / g to sell, for 999, scaled by purity. The rate or amount can be changed on each entry. |
| Sample data | Gold bars, old ornaments, coins | Silver bars, old payal and utensils, 10 / 20 / 50 g coins, one melt |

## Linked to other pages

- **Karigar Management → Work Orders**: silver issued on a work order is an Issue entry in **Pure Silver** (note starts with the WO number). It is refused if there isn't enough pure silver. Leftovers and cancelled work orders come back as returns.
- **Reports → Silver Stock** (`/reports/silver-stock`): opening, change and closing for pure silver, old silver, in melting, available silver and coins, plus every silver entry in the range. Same as the Gold Stock report.

## Code

- `modules/silver/book/`: a copy of the gold book (store, model, sample, section page, forms) with silver names and purities.
- `modules/silver/lib/silverCalc.ts`: the gold helpers, with silver purity labels and the sample rate.
- Shared with gold, not copied: form fields and pickers (`modules/gold/components/fields.tsx`) and the calculation helpers.

## Removed

- The old single Silver Management page (Purchase / Sale, Karigar Issue / Return and Stock Summary tabs) and its mock data. Silver jewellery pieces stay in **Stock Management → Silver**.

## Not built yet

- A silver rate on the rate board at the top of the app (today a fixed sample rate is used).
- Silver on the dashboard.
