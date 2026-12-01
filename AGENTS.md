# ShopLedger

## Stack

- Node.js with CommonJS, Express 4, and `body-parser` for JSON requests.
- `server.js` serves the HTML, CSS, and browser JavaScript in `public/`, mounts the API routers, and serves printable HTML invoices.
- `config.js` holds shop and application settings. `data/db.json` stores products, orders, customer accounts, settlements, and audit entries.

## Module map

- `routes/customers.js` lists Khata accounts and records settlements.
- `routes/orders.js` lists, retrieves, places, and cancels orders.
- `routes/products.js` lists catalog products and active coupons.
- `routes/reports.js` serves dashboard and GST reconciliation reports, pricing previews, and database export.
- `lib/coupons.js` normalizes and validates coupon codes, calculates discounts, and lists active coupons.
- `lib/dates.js` formats dates, normalizes date keys, and derives fiscal years.
- `lib/inventory.js` looks up products, checks sellable stock, updates inventory, and summarizes stock.
- `lib/invoice.js` computes invoice figures and renders printable HTML.
- `lib/ledger.js` calculates Khata balances, charges orders, reverses debits, and records settlements.
- `lib/orders.js` creates, retrieves, filters, and cancels orders.
- `lib/pricing.js` calculates checkout discounts, line GST, and cart totals.
- `lib/reports.js` builds dashboard summaries and compares invoice figures with saved checkout figures.
- `lib/store.js` reads and writes the JSON database and adds audit entries.
- `lib/tax.js` resolves item GST rates and splits GST into CGST and SGST.

## Commands

- Start the app from the repo root with `node server.js` or `npm start`.
- Run tests with `node --test`. The repo currently has no test files, and `npm test` is a placeholder that exits with an error.

## Rules

1. Write characterization tests before changing behaviour.
2. Change only the modules the ticket is about.
3. Tests must use in-memory data. Never read or write `data/db.json` in tests.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket

The printable invoice total and GST breakdown can differ from what the customer was billed. Checkout saves its totals on the order. The invoice recomputes GST on gross line amounts and applies percentage coupons after tax.

Allowed files for the fix: `lib/invoice.js` and, only if truly needed, `lib/tax.js`.
