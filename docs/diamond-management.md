# Diamond Management

Frontend only, sample data saved in the browser (`modules/diamond/data/diamondBook.ts`).

## Menu

| Item | Path | What it does |
|---|---|---|
| Quality Tracking | `/diamond/quality` | **Read only.** Stock per quality, with Purchase, Issue and Sale history. Worked out, never edited here (later it comes from the backend). |
| Sell | `/diamond/sell` | Diamond sales to clients (was "Orders"). Status tabs Pending → Confirmed → In Progress → Ready → Delivered; Status column only on All. Add / edit / delete in the side panel. |
| Purchase | `/diamond/purchase` | Diamonds bought from vendors: date, vendor, lot / bill, Loose / Solitaire, quality (from Settings), weight, rate per ct, total, payment, comment. Search, type filter, add / edit / delete in the side panel. |

`/diamond` opens Quality Tracking; the old `/diamond/orders` link opens Sell.

## How stock is linked (23 Dec 2026)

- **Purchase** adds carats to its quality.
- **Issues to karigars** take carats out (sample data for now).
- A **sale** takes carats out once it is **Delivered or Completed**, on its target delivery date (or order date).
- Rules: a sale can't be marked delivered if there isn't enough of that quality; a purchase can't be deleted or reduced if its carats are already issued or sold.
- Quality Tracking and **Reports → Diamond Stock** both read this, so they always agree.
- Removed from Quality Tracking: Add Transaction, Sync to Ledger, and row Edit / Delete.
