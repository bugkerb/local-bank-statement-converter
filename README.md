# Local Bank Statement Converter (MIT Lite Core)

Convert PDF bank statements to clean CSV **100% locally in your browser or Node.js** — **0 bytes uploaded** to any server or third-party AI API.

- **Live Offline-Ready App:** https://local-bank-statement.pages.dev
- **Pro Lifetime Unlock ($29 one-time, unlimited pages, multi-PDF merge, Excel `.xlsx` & QuickBooks `.qbo`):** https://bugkerb.gumroad.com/l/local-bank-statement-pro

## Why Local-First Instead of $29–$299/mo Cloud Tools?

| Converter | Pricing | Server Uploads | Running-Balance Audit |
| --- | --- | --- | --- |
| DocuClipper | $29–$299 / mo | Cloud upload required | Yes |
| BankStatementConverter | $30–$99 / mo | Cloud upload required | Partial |
| **LocalStatement Pro** | **$29 once (Lifetime)** | **0 bytes uploaded** | **Automatic (`Opening + Credits − Debits == Closing`)** |

## What's Included in This MIT Lite Repo

- `src/parser.mjs`: PDF.js X/Y coordinate row & column clustering, multi-page header skipping, wrapped multi-line description merging, US/UK/EU/Thai Buddhist Era date parsing, and negative/`()`/`CR`/`DR` amount extraction.
- `src/reconciler.mjs`: Automatic `Opening + Credits − Debits == Closing` validator that flags exact mismatching rows for CPA/bookkeeper audit.
- `src/exporter.mjs`: QuickBooks/Xero-ready RFC-4180 CSV exporter with spreadsheet formula-injection protection.
- `test/`: Automated `node --test` suite.

## Quick Start (Node.js)

```bash
npm test
```

```js
import { parseStatementFromItems } from './src/parser.mjs';
import { reconcileStatement } from './src/reconciler.mjs';
import { toCSV } from './src/exporter.mjs';

const parsed = parseStatementFromItems(pdfJsTextItems);
const audit = reconcileStatement(parsed.transactions, parsed.metadata);
console.log(audit.status); // 'BALANCED' or 'MISMATCH'
console.log(toCSV(audit.rows.slice(0, 15)));
```

## Pro Lifetime Bundle ($29 One-Time)

Need **unlimited pages**, **multi-PDF chronological merge**, **2-sheet Excel (`.xlsx`) with Audit tab**, **QuickBooks Web Connect (`.qbo`)**, and the **standalone offline desktop/browser ZIP**?

👉 Get **LocalStatement Pro** ($29 once, no recurring fees): https://bugkerb.gumroad.com/l/local-bank-statement-pro (Direct Checkout: https://gumroad.com/checkout?product=dxsnxc&quantity=1)

## License

MIT © 2026 LocalStatement
