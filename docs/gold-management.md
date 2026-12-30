# Gold Management: What We Built

> **Date:** 16 Dec 2026
> **Status:** frontend only, with sample data. Entries are saved in the browser, not on a server.
> **Open questions:** [gold-management-questions.md](gold-management-questions.md)
> **Silver:** Silver Management is built the same way; see [silver-management.md](silver-management.md).

**Contents:** [The idea](#the-idea) · [Pure Gold](#pure-gold) · [Old Gold](#old-gold) · [Gold Coins](#gold-coins) · [On every page](#on-every-page) · [Opening stock](#opening-stock) · [Settings changes](#settings-changes-made-with-this) · [Not built yet](#not-built-yet) · [Clean up](#clean-up)

---

## The idea

Gold Management is a menu with three pages: **Pure Gold**, **Old Gold** and **Gold Coins**.

- Each page has its **own stock**. An entry on one page never changes another page's stock.
- Each page has three tabs:

| Tab | Meaning | Stock |
|---|---|---|
| **Purchase** | Gold we buy | Goes up |
| **Sell** | Gold we sell | Goes down |
| **Issue** | Gold given to a karigar for work | Goes down |

- If a karigar gives gold back, it is also recorded in the **Issue** tab, as a return. Stock goes up.
- Stock is always calculated from the opening stock and the entries. Nobody types it in.

---

## Pure Gold

- One stock card: weight and fine gold.
- Purity is **999**, **995**, or any other value typed in.
- The rate is filled in from the rate board at the top of the app. The rate or the amount can be changed.
- **RTGS** adds 3% GST. **Cash** does not.

---

## Old Gold

Old gold has three cards:

| Card | What it holds |
|---|---|
| **Old gold stock** | Gold as bought from customers (22K, 18K, 14K…), not melted yet |
| **In melting** | Gold that is with a karigar for melting now. It has the **Send for melting** button and a **View** link to the Melting tab |
| **Available gold** | Pure gold we have after melting. It has small **Sell** and **Issue** buttons |

Old gold has five tabs: **Purchase · Sell · Issue · Melting · Melted**. Every tab has search and the date filter.

### Buying from a customer

- One customer purchase is **one lot**, such as OG-7.
- A lot can have **several items with different purity**, such as a 22K chain and an 18K ring.
- For each item: gross weight − wastage = **net weight**. Wastage can be in grams or %. Stock counts the net weight.
- **Fine gold** (net weight × purity) is worked out for each item.
- **Record in client ledger as:** the amount (₹) or the fine gold (g). The choice is saved, but nothing is posted yet, because the ledger is not connected.
- The **mobile number is required** here.
- The Purchase tab keeps **every lot ever bought**, as the record of what was bought and paid. It has no status column: where each item went is shown in the Melting, Melted and Sell tabs, and in View details.

### Melting

1. **Send for melting:** from the In melting card, the Melting or Melted tab, or the fire icon on a purchase row. Choose the karigar and tick the old gold items. They leave Old gold stock and move to **In melting**.
2. **Melting tab:** everything with a karigar now: date sent, karigar, items, weight, purity, fine gold. Each row has **Receive** and **Cancel**.
3. **Receive** (only in the Melting tab): enter the pure gold weight and purity that came back. It is added to **Available gold** and the row moves to the Melted tab.
4. **Melted tab:** finished melts: received date, karigar, items, weight given and received, and the loss or extra gold. **Undo** puts it back in the Melting tab, unless that gold has already been sold or issued.

The app shows the melting loss, and a warning when the loss is above 3%. The warning does not stop saving.

### Forms

All add and edit forms on the gold pages open as a **side panel from the right**, so long lots with many items have room. View details and the delete check stay as small popups in the middle.

Every purchase and sale form starts with **Source of purchase** (or **Selling to**): **Vendor** or **Client**. The name list then shows only vendors or only clients. Purchases start on Vendor, sales on Client, and Old Gold purchases on Client. Changing it clears the name. The table and View details show a small Vendor / Client tag. Older entries without the choice are marked by their name (Vendor if the name is in the vendor list, otherwise Client).

### Selling and issuing

- **Sell:** either old gold items as they are, or available (melted) gold.
- **Issue:** only available gold. Old gold that is not melted can't be issued.

---

## Gold Coins

- Coins can have **any weight** and purity. Stock is counted in **pieces** for each coin weight and purity.
- One entry can have several kinds of coin, such as 5 g × 10 and 10 g × 4.

---

## On every page

- Search and a **date filter**.
- **Mobile number** on purchase and sell forms. It is optional, except when buying old gold.
- **View details** (eye button) shows everything recorded for a row, including the note.
- Edit and delete, with **Undo** after a delete.
- Stock can't go below zero.
- Old gold that is already melted, with a karigar, sold or issued is **locked**, so its purchase can't be changed by mistake.

---

## Opening stock

Opening stock is set **once**, in **Settings → Jewellery Settings → Openings**. It was removed from the Gold Management pages so that it is in one place only.

> **Not connected yet.** The stock cards still start from sample openings in the code (`book/sample.ts`). A value set in Settings does not change them. Questions 19 and 20 in the [questions file](gold-management-questions.md) must be answered first.

---

## Settings changes made with this

| Screen | Change |
|---|---|
| Team Management → Roles | The 4 roles are fixed. No add, actions, or created/updated columns |
| Jewellery Categories | Fixed to Gold, Diamond, Silver and Platinum. No add, actions or pagination |
| Gold Type | Removed. Gold is identified by **purity** only |
| Openings | Gold is listed by purity (24K, 22K, 18K, 14K). Columns line up in both tables |
| Sales form | The Gold Type field is removed |
| Purchase form | Item names no longer come from gold types |

---

## Not built yet

- Connecting Settings openings to the stock cards (questions 19 and 20).
- Posting purchases and sales to the client ledger.
- From the old app's screens: balance by date (opening and closing stock), a delete reason with a list of deleted entries, and several purities in one pure gold entry.
- Touch test and Touch Box on the new Old Gold page (questions 4 to 10).
- Old gold taken as payment in a sale (questions 14 and 15).
- Linking an issue to a karigar work order (questions 16 and 17).
- Paying for one purchase partly in cash and partly by RTGS.
- Silver and Platinum as item types in the Purchase and Sales forms.

---

## Clean up

The **old version** of Gold Management is still in the code, but no menu or page opens it. We keep it for now and **remove it later**, once the new version is approved.

All paths are inside `artifacts/portal/src/modules/gold/`.

### 1. Check first: things only the old version has

Decide whether the new pages need these before deleting:

- [ ] Touch test on old gold
- [ ] Daily balance (stock at the end of each day)
- [ ] A reason when deleting, and a list of deleted entries that can be restored
- [ ] "Reset demo data" button

### 2. Delete these files

- [ ] `pages/GoldManagement.tsx`
- [ ] `components/PureGoldTab.tsx`
- [ ] `components/OldGoldTab.tsx`
- [ ] `components/GoldCoinsTab.tsx`
- [ ] `components/GoldLedgerView.tsx`
- [ ] `components/GoldEntryModal.tsx`
- [ ] `components/GoldOpeningBalanceModal.tsx`
- [ ] `components/MeltModal.tsx`
- [ ] `components/TouchTestModal.tsx`
- [ ] `components/DetailSheet.tsx`
- [ ] `components/DeleteEntryDialog.tsx`

### 3. Keep these files, but remove the old parts

| File | Still needed for | Can be removed |
|---|---|---|
| `store/GoldStore.tsx` | Gold rates | Entries, melts, openings, deleted list |
| `data/mockGoldLedger.ts` | `mockGoldRates` | The rest of the sample data |
| `lib/goldCalc.ts` | Rate types, `EntryType`, `fmtW`, `fmtINR`, `purityLabel`, `normalizePurity`, `boardRatePerGram` | Old stock, lot and balance calculations |
| `components/fields.tsx` | `DateField`, `PartyPicker`, input styles | `PurityChips`, `PURITY_PRESETS` |

### 4. Do not delete: still in use

- `components/HeaderGoldRates.tsx` and `components/GoldRatesModal.tsx` (the rate board at the top)
- `lib/useShortcut.ts` (used by the rate board)
- Everything in `book/`, and the three new pages

### 5. After deleting

- [ ] Run the typecheck and build
- [ ] Open all three gold pages and the rate board
