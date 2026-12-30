# Accounts

> **Date:** 23 Dec 2026
> **Status:** frontend only, with sample data.

## The menu: Accounts

Accounts is a menu with two pages:

| Menu item | Path | What it shows |
|---|---|---|
| **Ledger** | `/accounts/ledger` | Balance per party (suppliers, clients, karigars) with their entries |
| **Account** | `/accounts/account` | Cash and bank accounts (HDFC, SBI, Cash…), each with its entries and current balance |

`/accounts` opens Ledger. Both pages show the same three totals on top: total cash in, total cash out, net position.

## Removed from Accounts

- **Transactions** tab
- **Planning** tab

The pages behind them (`modules/transactions`, `modules/finance`) are still in the code, just not in this menu. Reports → Transactions still exists.

## Code

- `modules/accounts/pages/Accounts.tsx` takes `tab: "ledger" | "accounts"`; the router passes it for each submenu page.
