# Jewellery Management (built 23 Dec 2026, frontend only with sample data)

Status: **decisions agreed 23 Dec 2026** (see Decisions at the end). One point left to confirm: from-stock order steps.

## In simple words

A client asks for a piece of jewellery. There are two ways to fill the order:

1. **From stock**: a piece we already have (available in Stock Management) is put on the order and delivered.
2. **New requirement**: we don't have it, so a karigar makes it. We give the karigar gold / diamonds / silver, the karigar makes the piece, we receive it into stock, and then deliver it to the client.

Either way, when the order is **delivered**, the stock piece becomes **Sold**.

## Menu

**Jewellery Management** (new menu group), one page per metal, same layout on each:

| Item | Path | Holds |
|---|---|---|
| Gold | `/jewellery/gold` | Gold jewellery orders |
| Diamond | `/jewellery/diamond` | Diamond jewellery orders |
| Silver | `/jewellery/silver` | Silver jewellery orders |

Each page: status tabs, search, date filter, **New order** (side panel), View / Edit / Cancel.

## The jewellery order

| Field | Notes |
|---|---|
| Order no. | Automatic (JO-1001…) |
| Client | From Client Management |
| Order type | **From stock** or **New (make)** |
| From stock: piece | Picker of **available** pieces of that metal (stock ID, name, weight, value) |
| New: what to make | Item name, category, karat / purity, approx. gold / silver weight; diamond pieces: diamond rows (Loose / Solitaire, quality, ct), the same as the stock form |
| Order date, target delivery | |
| Notes, reference images | |

### Order statuses

`Pending → Confirmed → In Process → Completed → Delivered`, and `Cancelled` from any step before Delivered.

| Status | From stock | New (make) |
|---|---|---|
| Pending | Order taken | Order taken |
| Confirmed | Piece **reserved** (can't go on another order) | Ready to send to karigar |
| In Process | (skipped) | Karigar work order is open |
| Completed | Piece ready to hand over | Karigar's piece **received into stock** and reserved for this order |
| Delivered | Piece **Sold** | Piece **Sold** |
| Cancelled | Piece back to Available | Work order cancelled, material back to our stock |

## Karigar work order (for "New" orders)

Made from a confirmed jewellery order, in **Karigar Management**.

| Work order status | What happens |
|---|---|
| Pending | Created from the jewellery order |
| Karigar assigned | Karigar chosen; **work order PDF** can be downloaded (client-free: item, specs, materials, target date) |
| In progress | Required **gold / diamonds / silver issued** to the karigar: taken out of our stock, added to the **karigar ledger** |
| In progress (extra material) | Karigar can **demand more**; when given, it's taken from stock and added to the karigar ledger |
| Received | Karigar hands over the piece: it's **added to jewellery stock** (stock ID, weights, diamonds, cost). **Leftover material** comes back: removed from the karigar ledger, added back to our stock |
| Closed | Karigar ledger for this work order is settled |

The jewellery order follows the work order: work order open → order **In Process**; work order Received → order **Completed**.

## Flow chart

```mermaid
flowchart TD
  A[Client asks for jewellery] --> B{Available in stock?}
  B -- Yes --> S1[Jewellery order: From stock<br/>status Pending]
  S1 --> S2[Confirmed<br/>piece reserved]
  S2 --> S3[Completed<br/>ready to hand over]

  B -- No --> N1[Jewellery order: New<br/>status Pending]
  N1 --> N2[Confirmed]
  N2 --> K1[Karigar work order<br/>Pending]
  K1 --> K2[Karigar assigned<br/>download work order PDF]
  K2 --> K3[Issue gold / diamonds / silver<br/>stock out, karigar ledger in]
  K3 --> O1[Order: In Process]
  K3 --> K4{Karigar needs more?}
  K4 -- Yes --> K5[Issue extra material<br/>added to karigar ledger] --> K4
  K4 -- No --> K6[Karigar finishes]
  K6 --> K7[Received<br/>piece added to jewellery stock]
  K7 --> K8[Leftover material returned<br/>karigar ledger out, our stock in]
  K7 --> O2[Order: Completed<br/>piece reserved]

  S3 --> D[Delivered<br/>stock piece Sold]
  O2 --> D

  S1 -. any step before Delivered .-> X[Cancelled<br/>piece back to Available<br/>material back to stock]
  N1 -.-> X
```

## Where each step touches existing pages

| Step | Page today | Change |
|---|---|---|
| Pick an available piece | Stock Management (Gold / Diamond / Silver) | New "Reserved" state, set by an order |
| Received piece goes to stock | Stock Management | Second source **Karigar** (from work order), set automatically |
| Issue gold | Gold Management (Pure gold / Available gold) | An issue linked to a work order |
| Issue diamonds | Diamond Management (Quality Tracking: issues) | Issues come from work orders instead of sample data |
| Karigar ledger | Karigar Management (sample pipeline today) | Real ledger per karigar: material in / out, balance |
| Work order PDF | — | New |
| Reports | Reports → Karigar, Material | Later: read from work orders |

## Decisions (23 Dec 2026)

1. **Stock piece for a new order** is created only when the karigar hands it over (work order Received).
2. **Stock source:** two sources, both set automatically, never picked by hand:
   - **Purchased**: comes from Jewellery Purchase.
   - **Karigar**: comes from a work order (shows WO no. and karigar), because an order already exists for it.
3. **Automatic status changes:** karigar moves the work order Pending → In progress, so the jewellery order moves Confirmed → **In Process** by itself. Work order **Received**, so the order becomes **Completed** by itself. (From-stock orders have no karigar: to confirm, Confirmed → Completed directly.)
4. **Issued material reduces our stock:** gold from Gold Management, diamonds from Diamond Quality Tracking. **Silver gets its own stock page like Gold** (new work).
5. **Karigar ledger units:** gold in fine grams, diamonds in ct per quality, silver in grams. **Labour / making charges on each work order.**
6. **No money** (price, advance, balance) in Jewellery Management for now.
7. **Cancel after material was issued:** the work order is cancelled and what the karigar holds (unused material, any part-made piece) comes back into **our stock as Available**; the karigar ledger for that work order is cleared.
8. **Karigar Management** works as the flow above: work orders replace the sample Workflow tab. Jewellery orders are separate from Diamond Management → Sell (loose diamonds).
9. **Work order PDF:** shop name, WO no., date, karigar, item specs, weights, diamond rows, materials issued, target date, notes, signatures. No client name or price.
