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
- **List of pieces**, as in the old system: Image, Stock ID, Item name, Specifications, Vendor / Lot, Value, Status, Comment, and View / Edit / Delete.
- **Search** (stock ID, name, category, vendor, lot, comment), **date filter** (added on), and filters for **Status** (Available / Sold) and **Category**. "Clear filters" resets them.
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
| Vendor (optional), Lot / bill no. (optional) | ✓ | ✓ | ✓ |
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
- The form follows the old form's order: Stock ID and Item name, Category, gold, diamonds, labour and total cost, then vendor, lot, comment and images.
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

## Import (Stock Management → Import)

- One Excel file can hold **gold, diamond and silver pieces together**. Page: `/stock/import`, code in `modules/stock/book/excel.ts` and `modules/stock/pages/StockImportPage.tsx` (library: `exceljs`).
- **Template** (Download template) has three sheets:
  - **Instructions**: what each column means, and the active Loose and Solitaire qualities from Settings.
  - **Pieces**: one row per piece. *Stock type* (Gold / Diamond / Silver), Stock ID, Item name, Category, Added on, gold weight, net gold weight, karat, silver weight, silver purity, labour %, labour amount, total cost, lot, vendor, status, comment, image URL. Dropdown lists for type, category, karat and status. Three sample rows to delete.
  - **Diamonds**: one row per diamond of a diamond piece. Stock ID, Type (Loose / Solitaire), Quality, Diamond ct, Color stone ct.
- Columns are found by their header, so moved or extra columns still work. Empty rows are skipped.
- **Every row is checked like the add form** before anything is saved: stock ID new in stock and in the file, required fields, numbers, karat, category, silver purity, net gold not above gold, date not in the future, a diamond piece needs at least one row on the Diamonds sheet with an active quality of the right type. Diamonds rows whose stock ID isn't a diamond piece are listed and ignored.
- The **preview** shows each row as Ready or with its problems (filter: only rows with problems). **Import** adds only the ready rows and logs the run in **Audit → Import History** (file, mixed counts like "Gold 1 · Diamond 1 · Silver 1", added, failed).
- Images: an optional **Image URL** column (https link) becomes the piece's photo; otherwise add photos by editing the piece.
- **Old opening stock files** (from the old system: one sheet, Type `gold_jewelry` / `diamond_jewelry`, categories like `necklace_set`, one Diamond Weight + Quality per piece) upload as they are. Their single diamond becomes one row (Solitaire if the quality is a Solitaire quality, else Loose). `pure_gold` and `loose_diamonds` rows are refused: they belong in Gold Management and Diamond Management.
- **Every stock piece is Purchased** from a vendor (23 Dec 2026). Old gold, karigar work and openings are recorded in their own sections (Gold Management, Karigar, Settings), so the gold, diamond and silver forms have no Source choice and no Karigar picker, and the list has no Source filter. In a file, a row with another source or a karigar is refused. Pieces saved earlier as Karigar or Opening stock become Purchased.
- **Later**: Export Excel, Image URL Generator, Opening Stock Mode switch (from the old system).
