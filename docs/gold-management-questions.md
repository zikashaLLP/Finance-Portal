# Gold Management — Open Questions

> **Date:** 11 Dec 2026, updated 16 Dec 2026 for the new Gold Management pages
> **Source:** `screenshots/SJ - UI discussion.pptx` (questions 1–18) and our own work on opening stock (19–20). These are only the questions about the Gold Management module.
> **What is built:** [gold-management.md](gold-management.md)
> **How to use:** write your answer under each question. Where the app already does something, **"Built for now"** says what. That is a default we can change once you answer.

---

## What the deck shows for gold

**Slide 4: Customer old gold**

- A customer brings old gold, for example **50 g**.
- **Kt?** The karat is not known, so it is checked by **Ganesh Touch** (touch test / verification).
- **Melting – Wt:** the weight after melting.
- **Customer: Est. valuation**, worked out as **Gross wt − wastage (estimated) = Net wt**.
- **Vendors: 150 mg – 18 kt**
- **Touch Box: 90 mg – 24 kt**

Slides 1–3 also touch gold:

- A sale can be paid with **old gold or cash** (slide 1 and 2, Account).
- An order records **gold grams and karat** (slide 2).
- The karigar gets **gold at Issue**, and **extra gold** can be added at **Under QC** (slide 3).

---

## A. Weighing and valuing old gold (slide 4)

### 1. Wastage: grams or percentage?

Is the estimated wastage (stones, dust, solder) entered in **grams** or as a **%** of gross weight? Is there a standard % per type of item (bangles, kundan, chains…)?

- **Built for now:** the form has Gross − Wastage = Net. Wastage can be typed in grams or %. Stock counts the **net** weight.
- **Answer:**

### 2. Who decides the final valuation?

Is the customer paid **net weight × purity × today's buying rate**, or is it a negotiated amount? Who is allowed to change the final value: only Admin, or sales staff too?

- **Built for now:** the amount = net weight × rate (the rate is filled from today's rate board, based on purity). It can be edited.
- **Answer:**

### 3. Estimated value first, final value after testing?

The slide says "Est. valuation". Does the customer get an **estimate at the counter** and then a **final value after the touch test or melting**? If the test shows lower purity, do we change what the customer is paid, or does the shop take the difference?

- **Built for now:** a purchase saves one value. There is no separate estimate and final value.
- **Answer:**

---

## B. Touch test (Ganesh Touch)

### 4. What is "Ganesh Touch"?

Is it an outside testing shop/lab, or a person or machine in the shop? Do you use any other testers we should list?

- **Built for now:** nothing on the new Old Gold page. The old version had a touch test with a "Tested by" box.
- **Answer:**

### 5. Is every lot tested?

Is every old gold item sent for a touch test, or only some (e.g. above a certain weight, or when the karat is doubtful)? Should a lot be **blocked from melting until it is tested**, or only show a warning?

- **Built for now:** nothing on the new page. Any old gold in stock can be sent for melting.
- **Answer:**

### 6. When does the test happen?

Before paying the customer (at the counter) or later, after the gold is in the box?

- **Built for now:** nothing on the new page.
- **Answer:**

---

## C. Test samples: "Vendors 150 mg – 18 kt" and "Touch Box 90 mg – 24 kt"

### 7. What do these two numbers mean?

Our guess is that **150 mg** of 18 kt gold is cut as a **sample for testing** and goes to the vendor/tester, and **90 mg** of 24 kt comes back and goes into a **"Touch Box"**. Is that right?

- **Answer:**

### 8. Should the sample be deducted from the lot?

If 150 mg is cut out for testing, should the lot's weight go down by 150 mg?

- **Answer:**

### 9. Should the Touch Box be its own stock?

Should the Touch Box show its own balance (grams, purity), the same as Pure Gold / Old Gold / Coins? What happens to it later: is it melted, sold, or added to Pure Gold?

- **Built for now:** not built.
- **Answer:**

### 10. Is the tester paid?

Is there a testing charge (₹ per test or per gram) that should be recorded?

- **Answer:**

---

## D. Melting

### 11. Melt each customer's gold, or melt in batches?

"Melting – Wt" is listed under the customer. Is each customer's old gold **melted right away** to get its exact weight (for valuation)? Or does it go into the old gold box and get **melted in batches later** (for refining into pure gold)? Or both?

- **Built for now:** batch melting by a karigar. Tick the items → **Send for melting** → later, **Receive** the pure gold. The melting loss is shown.
- **Answer:**

### 12. If melted for valuation, what is the "melting weight" used for?

If the gold is melted to value it, does the melted weight **replace** the net weight on the lot (and the amount paid)?

- **Answer:**

### 13. Is 3% the right "high melting loss" warning level?

- **Built for now:** a loss above 3% shows a warning to check the weight. It does not stop saving.
- **Answer:**

---

## E. Old gold received as payment (slides 1 and 2, Account)

### 14. Should old gold taken as payment for a sale go into the box automatically?

When a customer pays for jewellery with old gold, should the old gold be added to the box **from the sale itself** (one entry)? Or will staff add it separately in Gold Management as they do now?

- **Built for now:** separate. It is added in Gold Management as an Old Gold purchase (a new lot).
- **Answer:**

### 15. How is the old gold value shown on the bill?

Is it deducted from the bill amount, and is GST worked out on the full amount or after deducting the old gold? Is this different for a **kacha bill** and a **GST bill**?

- **Answer:**

---

## F. Gold given to karigars (slide 3)

### 16. Is gold issued against a work order?

When gold is issued at the **Issue** step of a work order, should the Gold Management **Issue** entry carry the **order number**? (The old app shows notes like "@13070" on Issue rows.)

- **Built for now:** Issue entries have a free-text description only. They are not linked to an order.
- **Answer:**

### 17. Is extra gold at "Under QC" a second issue?

When extra gold is needed during QC, is it recorded as another Issue against the same order?

- **Answer:**

### 18. Which gold is issued: pure gold, old gold, or both?

Do karigars get only pure gold (999/995), or are old gold lots also issued directly?

- **Built for now:** in the Issue tab, only pure gold, melted old gold ("Available gold") and coins. Old gold that is not melted goes to a karigar only for melting.
- **Answer:**

---

## G. Opening stock (Settings → Openings)

Opening stock is set only in Settings. It is **not connected** to the Gold Management stock cards yet, because Settings lists gold by purity and Gold Management has separate stocks.

### 19. Which stock should each opening go to?

Our suggestion:

| Opening in Settings | Goes to |
|---|---|
| 24K | Pure Gold stock |
| 22K, 18K, 14K | Old Gold stock |
| Gold coins (new row: coin weight × pieces) | Gold Coins stock |

- **Built for now:** not connected. The stock cards start from sample openings.
- **Answer:**

### 20. Is the 22K, 18K and 14K opening old gold, or ready jewellery?

Is it **old gold bought from customers**, or the shop's **ready jewellery**? The sample notes say "Hallmark inventory" and "base gold for diamond jewellery", which sounds like jewellery. If it is jewellery, it should not go into Old Gold, and we would add a separate "Old gold" row in Openings.

- **Answer:**

---

## Summary: what is waiting on these answers

| Question | Blocks |
|---|---|
| 1–3 | Final valuation rules for old gold purchases |
| 4–6 | Whether untested lots can be melted |
| 7–10 | A possible **Touch Box** stock and test-sample tracking |
| 11–13 | Per-customer melting (on top of batch melting) |
| 14–15 | Linking Sales payments to the old gold box |
| 16–18 | Linking gold issues to karigar work orders |
| 19–20 | Connecting Settings openings to the gold stock cards |
