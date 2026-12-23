# Stock Management: plan

> **Status:** built (20 Dec 2026). Frontend only, with sample data. Changes are saved in the browser, not on a server.

## In simple words

Stock Management is the list of **finished jewellery pieces** in the shop. Each piece has its own stock ID (such as `GJ22/1019`), name, weights, karat, where it came from, and its value. A piece is either **available** or **sold**.

Today everything sits on one page with 8 tabs. The plan splits it the same way as Gold Management: a **submenu with one page per metal**, and the extra tabs move to the places they belong.

---

## What is there today (`/stock`)

One page with 8 tabs:

| Tab | What it is today |
|---|---|
| Gold Jewellery | List of gold pieces, with search, filters, add, view and delete |
| Diamond Jewellery | List of diamond pieces, same as gold |
| Stock Tallying | Count check: for each item type, does the counted number match? |
| Summary | Totals per metal: weight, pure gold, value |
| Duplicates | Empty placeholder |
| Import History | Empty placeholder |
| Deletion Audit | Empty placeholder, with a count of 1592 |
| Restore Items | Empty placeholder |

There is no silver stock yet.

---

## New layout

### 1. Stock Management gets a submenu

Like Gold Management (Pure Gold / Old Gold / Gold Coins), the sidebar item opens into 3 pages:

| Submenu | Path | Holds |
|---|---|---|
| **Gold** | `/stock/gold` | Gold jewellery pieces |
| **Diamond** | `/stock/diamond` | Diamond jewellery pieces (gold + diamonds) |
| **Silver** | `/stock/silver` | Silver jewellery pieces (new) |

`/stock` opens Gold.

Each page has its own:
- **List of pieces**, as in the old system: Image, Stock ID, Item name, Specifications, Source / Lot, Value, Status, Comment, and View / Edit / Delete.
- **Search** (stock ID, name, category, karigar, vendor, lot, comment), **date filter** (added on), and filters for **Status** (Available / Sold), **Source** (Purchased / Karigar / Opening stock) and **Category**. "Clear filters" resets them.
- **Select** button: tick several rows, then **Mark sold**, **Mark available** or **Delete** them together.
- **Add / Edit** form opening as a **side panel from the right**, the same as Gold Management. Status (Available / Sold) can be changed when editing.
- **View details** popup with every field and the images.
- A short line under the title: pieces, available, sold. There are no total cards (see Summary below).

### 2. What moves out of Stock

| Today | Moves to | Why |
|---|---|---|
| Stock Tallying | **Reports**, as a new "Stock Tally" tab | It is a check, not stock entry |
| Summary | **Removed for now.** It goes on the **Dashboard**, which is being designed next | Totals belong on the overview |
| Duplicates | **Removed** | Duplicate stock IDs are blocked when an entry is saved, so a separate tab isn't needed |
| Deletion Audit | **New Audit menu** | All audit records in one place |
| Import History | **New Audit menu** | Same |
| Restore Items | **New Audit menu** (see question 4) | Restoring goes with the deletion record |

### 3. New Audit menu

A new sidebar item **Audit** with its own submenu:

| Submenu | Path | Shows |
|---|---|---|
| **Deletion Audit** | `/audit/deletions` | Every deleted entry: what, who, when, and the reason |
| **Import History** | `/audit/imports` | Every file import: date, who, file, rows added / failed |
| **Restore Items** | `/audit/restore` | Deleted stock pieces that can be brought back |

Each Audit page has search, a date filter and a Stock filter (Gold / Diamond / Silver).

- **Deleting a piece asks for a reason.** It can't be deleted without one. The reason, the time and who deleted it go to Deletion Audit.
- **Restore** puts the piece back in its stock. Deletion Audit then shows "Restored" with the date. If its stock ID has been used by another piece in the meantime, restore is refused with a message.
- **Import History** shows sample records only: importing a stock file is not built yet.
- For now only **stock pieces** are logged. Deletions in Gold Management are not in the audit yet.

### 4. Duplicate check at entry level

When a piece is saved, the stock ID must be new. If it is already used, the form shows an error and won't save. This replaces the Duplicates tab.

---

## Fields for each piece

Based on the old system's "Add New Diamond Jewelry" form (screenshots of 20 Dec):

| Field | Gold | Diamond | Silver |
|---|---|---|---|
| Stock ID (keep the existing ID; must be unique) | ✓ | ✓ | ✓ |
| Item name | ✓ | ✓ | ✓ |
| Category (Ring, Chain, Earring…) | ✓ | ✓ | ✓ |
| Gold weight (g) and net gold weight (g) | ✓ | ✓ | – |
| Gold karat | ✓ | ✓ | – |
| Silver weight (g) and purity (925 / 999 / 800) | – | – | ✓ |
| Diamond weight (ct) | – | ✓ | – |
| Color stone weight (ct) | – | ✓ | – (not for now) |
| Diamond quality (e.g. 1D) | – | ✓ | – |
| Labour % and labour amount (₹) | ✓ | ✓ | ✓ |
| Total cost (₹) | ✓ | ✓ | ✓ |
| Source: Purchased / Karigar / Opening stock | ✓ | ✓ | ✓ |
| Vendor (optional), Karigar (optional) | ✓ | ✓ | ✓ |
| Comment | ✓ | ✓ | ✓ |
| Item images (PNG, JPG, WEBP, up to 5 MB, max 10) | ✓ | ✓ | ✓ |

Notes:
- The old form says "Add opening stock: this will not affect purchase records". So adding a piece here does **not** create a purchase entry.
- The old form shows the image upload **twice**. The new form has it once.
- Required: stock ID, item name, category, and the main weight (gold, diamond or silver). Net gold weight left empty means the same as gold weight, and can't be more than it.
- **Category** and **Gold karat** are dropdowns. Karat: 14K, 18K, 20K, 22K, 24K.
- A **diamond piece has gold too**: its form has a "Gold in this piece" box (gold weight, net gold weight, karat) and a "Diamonds and stones" box.
- **Diamonds are rows.** "Add loose diamond" or "Add solitaire" adds a row with Type, Quality, Diamond weight (ct) and Color stone weight (ct); a piece can have any number of rows and needs at least one. The box shows the total diamond and color stone weight.
- **Quality is a dropdown from Settings → Jewellery Settings → Diamond Quality**: only Active qualities, Parcel ones for loose diamonds and Solitaire ones for solitaires. Changing a row's type clears its quality. The list is shared, so a quality added or turned off in Settings shows in the stock form straight away (saved in the browser for now; later it will load from the API in one place: `modules/settings/data/diamondQualities.ts`).
- The list and View details show each row, e.g. "0.450ct loose · 2D, 1.000ct solitaire · VS1". Pieces saved before rows existed get one loose row with their old weight and quality.
- The form follows the old form's order: Stock ID and Item name, Category, gold, diamonds, labour and total cost, then source, vendor, karigar, comment and images.
- Categories are a fixed list for now: Ring, Chain, Earring, Pendant, Bracelet, Bangles, Necklace, Necklace set, Mangalsutra, Nosepin, Tanmaniya, Kadli, Other.

---

## Clean-up (later, after the new pages are approved)

- `modules/stock/pages/StockManagement.tsx`: the old 8-tab page. No longer linked, kept until the new pages are approved.
- `modules/stock/pages/StockSummary.tsx`: keep until the dashboard uses it, then remove.
- `modules/stock/pages/StockTallyReport.tsx`: now shown in Reports; can move to `modules/reports` later.

---

## Answers (20 Dec 2026)

1. Each page is one list of pieces with an Available / Sold status, with search, filters and Select, as in the old system's screenshot.
2. Silver: no color stones for now.
3. Summary: removed. It will be part of the new dashboard, built next.
4. Restore Items: in the Audit menu.
5. "Diamond" and "Silver" under Stock are fine next to Diamond / Silver Management.
6. Deleting asks for a reason.

## Where the code is

- `modules/stock/book/`: `model.ts` (fields), `sample.ts`, `StockStore.tsx` (saved in the browser), `StockPage.tsx` (list, filters, select, details, delete), `StockForm.tsx` (side panel form with images).
- `modules/stock/pages/{Gold,Diamond,Silver}StockPage.tsx`
- `modules/audit/pages/`: `DeletionAudit.tsx`, `ImportHistory.tsx`, `RestoreItems.tsx`, `AuditTable.tsx`.
- Reports → "Stock Tally" tab uses `modules/stock/pages/StockTallyReport.tsx`.

