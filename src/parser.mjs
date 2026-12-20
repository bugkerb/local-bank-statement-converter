/**
 * LocalStatement Pro — 100% Client-Side PDF Bank Statement Parser
 * Reconstructs rows/columns from PDF.js X/Y text items, handles wrapped descriptions,
 * multi-page statements, US/UK/EU/Thai date formats, and CR/DR/negative amounts.
 */

const THAI_MONTHS = {
  'ม.ค.': 1, 'มค': 1, 'มกราคม': 1,
  'ก.พ.': 2, 'กพ': 2, 'กุมภาพันธ์': 2,
  'มี.ค.': 3, 'มีค': 3, 'มีนาคม': 3,
  'เม.ย.': 4, 'เมย': 4, 'เมษายน': 4,
  'พ.ค.': 5, 'พค': 5, 'พฤษภาคม': 5,
  'มิ.ย.': 6, 'มิย': 6, 'มิถุนายน': 6,
  'ก.ค.': 7, 'กค': 7, 'กรกฎาคม': 7,
  'ส.ค.': 8, 'สค': 8, 'สิงหาคม': 8,
  'ก.ย.': 9, 'กย': 9, 'กันยายน': 9,
  'ต.ค.': 10, 'ตค': 10, 'ตุลาคม': 10,
  'พ.ย.': 11, 'พย': 11, 'พฤศจิกายน': 11,
  'ธ.ค.': 12, 'ธค': 12, 'ธันวาคม': 12,
};

const EN_MONTHS = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

export function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function normalizeYear(rawYear, isThaiContext = false) {
  let y = Number(rawYear);
  if (Number.isNaN(y)) return null;
  if (y >= 2400) return y - 543; // Buddhist Era -> Gregorian
  if (y < 100) {
    if (isThaiContext && y >= 50) return 2500 + y - 543; // e.g., Thai BE 69 -> 2569 -> 2026
    return y >= 70 ? 1900 + y : 2000 + y;
  }
  return y;
}

function isValidYMD(year, month, day) {
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

/**
 * Parse a date string in ISO, US, UK/EU, named-month, or Thai BE formats.
 * Returns YYYY-MM-DD or null.
 */
export function parseDateToken(input, options = {}) {
  if (!input || typeof input !== 'string') return null;
  const text = input.trim().replace(/\s+/g, ' ');
  const { preferDMY = false, defaultYear = new Date().getFullYear() } = options;

  // 1. ISO: YYYY-MM-DD or YYYY/MM/DD
  let m = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (m) {
    const y = normalizeYear(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    if (isValidYMD(y, mo, d)) return `${y}-${pad2(mo)}-${pad2(d)}`;
  }

  // 2. Numeric: DD/MM/YYYY, MM/DD/YYYY, DD.MM.YYYY, DD-MM-YY, etc.
  m = text.match(/^(\d{1,2})[./-](\d{1,2})(?:[./-](\d{2,4}))?$/);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    const rawY = m[3];
    const isThaiBE = rawY && Number(rawY) >= 2400;
    const y = rawY ? normalizeYear(rawY, isThaiBE) : defaultYear;

    let month, day;
    if (a > 12 && b <= 12) {
      day = a;
      month = b;
    } else if (b > 12 && a <= 12) {
      month = a;
      day = b;
    } else if (text.includes('.') || preferDMY || isThaiBE) {
      day = a;
      month = b;
    } else {
      month = a;
      day = b;
    }

    if (isValidYMD(y, month, day)) return `${y}-${pad2(month)}-${pad2(day)}`;
  }

  // 3. Thai month format: "15 ธ.ค. 2569", "15 ธ.ค. 69", "5 มกราคม 2026"
  const thaiPattern = /^(\d{1,2})\s+([^\d\s]+)(?:\s+(\d{2,4}))?$/;
  m = text.match(thaiPattern);
  if (m && THAI_MONTHS[m[2]]) {
    const d = Number(m[1]);
    const mo = THAI_MONTHS[m[2]];
    const y = m[3] ? normalizeYear(m[3], true) : defaultYear;
    if (isValidYMD(y, mo, d)) return `${y}-${pad2(mo)}-${pad2(d)}`;
  }

  // 4. English DD Mon YYYY or DD-Mon-YYYY or DD Mon
  m = text.match(/^(\d{1,2})[\s-]+([A-Za-z]{3,9})(?:[\s,-]+(\d{2,4}))?$/);
  if (m && EN_MONTHS[m[2].toLowerCase()]) {
    const d = Number(m[1]);
    const mo = EN_MONTHS[m[2].toLowerCase()];
    const y = m[3] ? normalizeYear(m[3]) : defaultYear;
    if (isValidYMD(y, mo, d)) return `${y}-${pad2(mo)}-${pad2(d)}`;
  }

  // 5. English Mon DD, YYYY or Mon DD
  m = text.match(/^([A-Za-z]{3,9})\s+(\d{1,2})(?:,?\s+(\d{2,4}))?$/);
  if (m && EN_MONTHS[m[1].toLowerCase()]) {
    const mo = EN_MONTHS[m[1].toLowerCase()];
    const d = Number(m[2]);
    const y = m[3] ? normalizeYear(m[3]) : defaultYear;
    if (isValidYMD(y, mo, d)) return `${y}-${pad2(mo)}-${pad2(d)}`;
  }

  return null;
}

/**
 * Parse currency / numeric amounts including negative signs, parentheses,
 * trailing minus, EU comma decimals, and CR/DR suffixes.
 */
export function parseAmountToken(input) {
  if (input == null) return null;
  let raw = String(input).trim();
  if (!raw) return null;

  let marker = null;
  const markerMatch = raw.match(/\b(CR|DR)\b\.?$/i) || raw.match(/(CR|DR)$/i);
  if (markerMatch) {
    marker = markerMatch[1].toUpperCase();
    raw = raw.slice(0, markerMatch.index).trim();
  }

  let isNegative = false;
  if (/^\(.*\)$/.test(raw)) {
    isNegative = true;
    raw = raw.slice(1, -1).trim();
  }
  if (raw.startsWith('-')) {
    isNegative = true;
    raw = raw.slice(1).trim();
  } else if (raw.endsWith('-')) {
    isNegative = true;
    raw = raw.slice(0, -1).trim();
  } else if (raw.startsWith('+')) {
    raw = raw.slice(1).trim();
  }

  // Strip currency codes/symbols
  raw = raw.replace(/^(USD|THB|GBP|EUR|AUD|SGD|CAD|CHF|JPY|RM|MYR)\s*/i, '');
  raw = raw.replace(/[$฿£€¥₹,\s]/g, (ch, idx, str) => {
    // Keep comma only if it looks like EU decimal (e.g. 1.234,56 or 45,67)
    if (ch === ',') {
      const after = str.slice(idx + 1);
      if (/^\d{2}$/.test(after) && !str.includes('.')) return '.';
      if (/^\d{2}$/.test(after) && str.includes('.')) return '.';
      return '';
    }
    return '';
  });

  // Handle EU thousands dot when decimal comma was converted (e.g. "1.234.56")
  const parts = raw.split('.');
  if (parts.length > 2) {
    const dec = parts.pop();
    raw = parts.join('') + '.' + dec;
  }

  if (!/^\d+(?:\.\d{1,4})?$/.test(raw)) return null;
  const absVal = round2(parseFloat(raw));
  if (!Number.isFinite(absVal)) return null;

  let signed = absVal;
  if (isNegative || marker === 'DR') signed = -absVal;
  if (marker === 'CR') signed = absVal;

  return {
    amount: absVal,
    signed,
    isExplicitNegative: isNegative || marker === 'DR',
    marker,
  };
}

/**
 * Extract normalized top-down text items from a loaded PDF.js document.
 */
export async function extractPdfTextItems(pdfDocument) {
  const allItems = [];
  for (let p = 1; p <= pdfDocument.numPages; p++) {
    const page = await pdfDocument.getPage(p);
    const viewport = page.getViewport({ scale: 1.0 });
    const content = await page.getTextContent();
    for (const item of content.items) {
      const str = (item.str || '').trim();
      if (!str) continue;
      const x = item.transform?.[4] ?? 0;
      const rawY = item.transform?.[5] ?? 0;
      const y = round2(viewport.height - rawY);
      allItems.push({
        str,
        x: round2(x),
        y,
        width: round2(item.width || 0),
        height: round2(item.height || 10),
        page: p,
      });
    }
  }
  return allItems;
}

/**
 * Group raw PDF text items into visual rows sorted by (page, y, x).
 */
export function groupItemsIntoRows(items, yTolerance = 3.5) {
  if (!Array.isArray(items) || items.length === 0) return [];
  const sorted = [...items].sort((a, b) => {
    if (a.page !== b.page) return a.page - b.page;
    if (Math.abs(a.y - b.y) > yTolerance) return a.y - b.y;
    return a.x - b.x;
  });

  const rows = [];
  for (const item of sorted) {
    const last = rows[rows.length - 1];
    if (last && last.page === item.page && Math.abs(last.y - item.y) <= yTolerance) {
      last.items.push(item);
      last.y = round2((last.y * (last.items.length - 1) + item.y) / last.items.length);
    } else {
      rows.push({
        page: item.page,
        y: item.y,
        items: [item],
      });
    }
  }

  for (const row of rows) {
    row.items.sort((a, b) => a.x - b.x);
    row.text = row.items.map((i) => i.str).join(' ').replace(/\s+/g, ' ').trim();
  }
  return rows;
}

function detectColumnCenters(rows) {
  for (const row of rows) {
    const lower = row.text.toLowerCase();
    const hasDate = /\b(date|posted|txn date)\b/i.test(lower) || /วันที่/.test(lower);
    const hasDesc = /\b(description|details|particulars|memo|narrative|transaction)\b/i.test(lower) || /รายการ/.test(lower);
    const hasMoney =
      /\b(debit|credit|withdrawal|deposit|amount|balance|money in|money out)\b/i.test(lower) ||
      /(ถอน|ฝาก|จ่าย|รับ|จำนวนเงิน|คงเหลือ)/.test(lower);
    if (hasDate && (hasDesc || hasMoney)) {
      const cols = {};
      for (const item of row.items) {
        const s = item.str.toLowerCase();
        const cx = item.x + (item.width || 0) / 2;
        if ((/\b(date|posted)\b/.test(s) || /วันที่/.test(s)) && cols.dateX == null) cols.dateX = item.x;
        else if ((/\b(description|details|particulars|memo|narrative)\b/.test(s) || /รายการ/.test(s)) && cols.descX == null) cols.descX = item.x;
        else if (/\b(debit|withdrawal|withdrawals|paid out|money out|dr)\b/.test(s) || /(ถอน|จ่าย)/.test(s)) cols.debitX = cx;
        else if (/\b(credit|deposit|deposits|paid in|money in|cr)\b/.test(s) || /(ฝาก|รับ)/.test(s)) cols.creditX = cx;
        else if (/\b(amount)\b/.test(s) || /จำนวนเงิน/.test(s)) cols.amountX = cx;
        else if (/\b(balance|running balance)\b/.test(s) || /คงเหลือ/.test(s)) cols.balanceX = cx;
      }
      if (cols.debitX != null || cols.creditX != null || cols.amountX != null || cols.balanceX != null) {
        cols.headerText = row.text;
        return cols;
      }
    }
  }
  return null;
}

function isBoilerplateRow(text) {
  const lower = text.toLowerCase().trim();
  if (!lower) return true;
  if (/^page\s+\d+(\s+of\s+\d+)?$/i.test(lower)) return true;
  if (/^continued\s+(from|on)\s+/i.test(lower)) return true;
  if (/^(date|trans\.?\s*date|posting date)\s+.*(description|particulars|details).*(balance|amount|debit|credit)/i.test(lower)) return true;
  if (/^(opening|beginning|previous)\s+balance\b/i.test(lower)) return true;
  if (/^(closing|ending|new)\s+balance\b/i.test(lower)) return true;
  if (/^totals?\s*:/i.test(lower)) return true;
  if (/^statement\s+(period|summary|number)/i.test(lower)) return true;
  return false;
}

/**
 * Extract statement metadata (opening/closing balances, year, currency, account).
 */
export function extractStatementMetadata(rows) {
  const meta = {
    openingBalance: null,
    closingBalance: null,
    statementYear: null,
    currency: 'USD',
    accountMask: null,
    preferDMY: false,
  };

  for (const row of rows) {
    const t = row.text;
    const lower = t.toLowerCase();

    if (/฿|thb|baht|kbank|scb|bbl|krungsri|ม\.ค\.|ธ\.ค\./i.test(t)) {
      meta.currency = 'THB';
      meta.preferDMY = true;
    } else if (/£|gbp|barclays|hsbc uk|lloyds|natwest|monzo/i.test(t)) {
      meta.currency = 'GBP';
      meta.preferDMY = true;
    } else if (/€|eur|iban/i.test(t)) {
      meta.currency = 'EUR';
      meta.preferDMY = true;
    }

    if (!meta.statementYear) {
      const ym = t.match(/\b(20\d{2}|25\d{2})\b/);
      if (ym) meta.statementYear = normalizeYear(ym[1], Number(ym[1]) >= 2400);
    }

    if (!meta.accountMask) {
      const am = t.match(/account(?:\s*no\.?|\s*number)?\s*[:#]?\s*[x*\d-]*?(\d{4})\b/i);
      if (am) meta.accountMask = am[1];
    }

    const extractRightmostAmount = () => {
      for (let i = row.items.length - 1; i >= 0; i--) {
        const parsed = parseAmountToken(row.items[i].str);
        if (parsed) return parsed.signed;
      }
      const m = t.match(/([($£€฿-]?\d[\d,.]*\)?(?:\s*(?:CR|DR))?)\s*$/i);
      if (m) {
        const parsed = parseAmountToken(m[1]);
        if (parsed) return parsed.signed;
      }
      return null;
    };

    if (
      meta.openingBalance == null &&
      /(opening\s+balance|beginning\s+balance|previous\s+balance|balance\s+brought\s+forward|ยอดยกมา)/i.test(lower)
    ) {
      const amt = extractRightmostAmount();
      if (amt != null) meta.openingBalance = amt;
    }

    if (
      /(closing\s+balance|ending\s+balance|new\s+balance|balance\s+carried\s+forward|ยอดคงเหลือสุทธิ)/i.test(lower)
    ) {
      const amt = extractRightmostAmount();
      if (amt != null) meta.closingBalance = amt;
    }
  }

  return meta;
}

function classifyMoneyTokens(moneyItems, cols, prevBalance) {
  // moneyItems sorted left-to-right: [{ item, parsed, cx }]
  let debit = 0;
  let credit = 0;
  let balance = null;

  if (moneyItems.length === 0) return { debit: 0, credit: 0, balance: null, signedAmount: 0 };

  // If explicit Debit/Credit/Balance column positions are known from header
  if (cols && (cols.debitX != null || cols.creditX != null || cols.balanceX != null)) {
    const remaining = [];
    for (const m of moneyItems) {
      const dists = [];
      if (cols.debitX != null) dists.push(['debit', Math.abs(m.cx - cols.debitX)]);
      if (cols.creditX != null) dists.push(['credit', Math.abs(m.cx - cols.creditX)]);
      if (cols.amountX != null) dists.push(['amount', Math.abs(m.cx - cols.amountX)]);
      if (cols.balanceX != null) dists.push(['balance', Math.abs(m.cx - cols.balanceX)]);
      dists.sort((a, b) => a[1] - b[1]);
      const best = dists[0]?.[0];
      if (best === 'balance' && dists[0][1] < 90) {
        balance = m.parsed.signed;
      } else if (best === 'debit' && dists[0][1] < 90) {
        debit = round2(debit + m.parsed.amount);
      } else if (best === 'credit' && dists[0][1] < 90) {
        credit = round2(credit + m.parsed.amount);
      } else {
        remaining.push(m);
      }
    }

    if (remaining.length > 0 && debit === 0 && credit === 0) {
      // Single amount column + maybe balance
      if (remaining.length >= 2 && balance == null) {
        balance = remaining[remaining.length - 1].parsed.signed;
        const amt = remaining[0].parsed;
        if (amt.isExplicitNegative) debit = amt.amount;
        else credit = amt.amount;
      } else {
        const amt = remaining[0].parsed;
        if (amt.isExplicitNegative) debit = amt.amount;
        else if (amt.marker === 'CR') credit = amt.amount;
        else if (prevBalance != null && balance != null) {
          if (round2(prevBalance - amt.amount) === balance) debit = amt.amount;
          else credit = amt.amount;
        } else {
          credit = amt.amount;
        }
      }
    }
    return { debit, credit, balance, signedAmount: round2(credit - debit) };
  }

  // Fallback without column headers: assume rightmost is balance if >=2 numbers, else amount
  if (moneyItems.length >= 2) {
    balance = moneyItems[moneyItems.length - 1].parsed.signed;
    if (moneyItems.length === 3) {
      // likely debit, credit, balance
      const a = moneyItems[0].parsed;
      const b = moneyItems[1].parsed;
      if (prevBalance != null) {
        if (Math.abs(round2(prevBalance - a.amount) - balance) <= 0.01) debit = a.amount;
        else if (Math.abs(round2(prevBalance + b.amount) - balance) <= 0.01) credit = b.amount;
        else {
          debit = a.amount;
          credit = b.amount;
        }
      } else {
        debit = a.amount;
      }
    } else {
      const amt = moneyItems[0].parsed;
      if (amt.isExplicitNegative) debit = amt.amount;
      else if (amt.marker === 'CR') credit = amt.amount;
      else if (prevBalance != null && Math.abs(round2(prevBalance - amt.amount) - balance) <= 0.01) {
        debit = amt.amount;
      } else {
        credit = amt.amount;
      }
    }
  } else {
    const amt = moneyItems[0].parsed;
    if (amt.isExplicitNegative) debit = amt.amount;
    else credit = amt.amount;
  }

  return { debit, credit, balance, signedAmount: round2(credit - debit) };
}

/**
 * Parse grouped PDF rows into normalized transactions + metadata.
 */
export function parseStatementRows(rows, options = {}) {
  const metadata = extractStatementMetadata(rows);
  const cols = detectColumnCenters(rows);
  const preferDMY = options.preferDMY ?? metadata.preferDMY;
  const defaultYear = options.defaultYear ?? metadata.statementYear ?? new Date().getFullYear();

  const transactions = [];
  const warnings = [];
  let currentTx = null;
  let runningPrevBalance = metadata.openingBalance;
  let maxPage = 1;

  for (const row of rows) {
    if (row.page > maxPage) maxPage = row.page;
    if (cols && row.text === cols.headerText) continue;
    if (isBoilerplateRow(row.text)) continue;

    // Try finding a date in the leftmost 1-3 items (to handle multi-token date like "15 Jan 2026")
    let parsedDate = null;
    let dateItemCount = 0;

    for (let take = 1; take <= Math.min(3, row.items.length); take++) {
      const candidate = row.items.slice(0, take).map((i) => i.str).join(' ');
      const d = parseDateToken(candidate, { preferDMY, defaultYear });
      if (d) {
        parsedDate = d;
        dateItemCount = take;
        break;
      }
    }

    if (parsedDate) {
      // Start of a new transaction row
      const restItems = row.items.slice(dateItemCount);
      const moneyItems = [];
      const descParts = [];

      for (const item of restItems) {
        // Ignore pure integer reference numbers inside description zone unless in money zone
        const inMoneyZone = cols
          ? item.x >= Math.min(cols.debitX ?? Infinity, cols.creditX ?? Infinity, cols.amountX ?? Infinity, cols.balanceX ?? Infinity) - 55
          : false;
        const parsedAmt = parseAmountToken(item.str);
        const looksLikeCurrencyOrDecimal = /[.,$฿£€()-]|CR$|DR$/i.test(item.str);
        if (parsedAmt && (looksLikeCurrencyOrDecimal || inMoneyZone)) {
          moneyItems.push({
            item,
            parsed: parsedAmt,
            cx: item.x + (item.width || 0) / 2,
          });
        } else {
          descParts.push(item.str);
        }
      }

      if (moneyItems.length === 0) {
        // Date line with no money yet — treat as new pending tx
        currentTx = {
          id: `tx_${transactions.length + 1}`,
          page: row.page,
          date: parsedDate,
          description: descParts.join(' ').trim(),
          debit: 0,
          credit: 0,
          signedAmount: 0,
          balance: null,
          sourceFile: options.sourceFile || null,
        };
        transactions.push(currentTx);
        continue;
      }

      const classified = classifyMoneyTokens(moneyItems, cols, runningPrevBalance);
      if (classified.balance != null) runningPrevBalance = classified.balance;

      currentTx = {
        id: `tx_${transactions.length + 1}`,
        page: row.page,
        date: parsedDate,
        description: descParts.join(' ').replace(/\s+/g, ' ').trim() || 'Transaction',
        debit: classified.debit,
        credit: classified.credit,
        signedAmount: classified.signedAmount,
        balance: classified.balance,
        sourceFile: options.sourceFile || null,
      };
      transactions.push(currentTx);
    } else if (currentTx) {
      // Check if this is a wrapped continuation description line (no date, no balance column)
      const allMoney = row.items.every((i) => parseAmountToken(i.str) != null);
      if (!allMoney && row.text.length > 1) {
        // If currentTx had 0 amount (e.g. amount was pushed to line 2), check for money on continuation line
        const moneyOnLine = [];
        const textParts = [];
        for (const item of row.items) {
          const parsedAmt = parseAmountToken(item.str);
          if (parsedAmt && /[.,$฿£€()-]|CR$|DR$/i.test(item.str)) {
            moneyOnLine.push({ item, parsed: parsedAmt, cx: item.x + (item.width || 0) / 2 });
          } else {
            textParts.push(item.str);
          }
        }
        if (currentTx.debit === 0 && currentTx.credit === 0 && moneyOnLine.length > 0) {
          const classified = classifyMoneyTokens(moneyOnLine, cols, runningPrevBalance);
          currentTx.debit = classified.debit;
          currentTx.credit = classified.credit;
          currentTx.signedAmount = classified.signedAmount;
          currentTx.balance = classified.balance;
          if (classified.balance != null) runningPrevBalance = classified.balance;
        }
        if (textParts.length > 0) {
          currentTx.description = `${currentTx.description} ${textParts.join(' ')}`.replace(/\s+/g, ' ').trim();
        }
      }
    }
  }

  if (transactions.length === 0) {
    warnings.push('No transaction rows detected. Ensure this PDF contains selectable text (not a flat image scan).');
  }

  return {
    metadata,
    transactions,
    warnings,
    pageCount: maxPage,
    detectedColumns: cols,
  };
}

/**
 * Convenience: parse raw text items directly into statement result.
 */
export function parseStatementFromItems(items, options = {}) {
  const rows = groupItemsIntoRows(items, options.yTolerance);
  return parseStatementRows(rows, options);
}

/**
 * Normalize transactions to ascending chronological order.
 * If ordered newest-first (descending), reverses same-day order deterministically.
 */
export function sortTransactionsChronologically(transactions = []) {
  if (transactions.length <= 1) return transactions.map((tx) => ({ ...tx }));
  const dated = transactions.filter((t) => t.date);
  const isDescending =
    dated.length >= 2 && dated[0].date.localeCompare(dated[dated.length - 1].date) > 0;

  return transactions
    .map((tx, idx) => ({ tx: { ...tx }, idx }))
    .sort((a, b) => {
      const cmp = (a.tx.date || '').localeCompare(b.tx.date || '');
      if (cmp !== 0) return cmp;
      return isDescending ? b.idx - a.idx : a.idx - b.idx;
    })
    .map((entry) => entry.tx);
}

/**
 * Merge multiple parsed PDF statements chronologically.
 */
export function mergeStatements(parsedStatements) {
  const withDates = parsedStatements.map((stmt, idx) => {
    const normalizedTxs = sortTransactionsChronologically(stmt.transactions || []);
    const earliestDate = normalizedTxs.find((t) => t.date)?.date || '';
    const latestDate = [...normalizedTxs].reverse().find((t) => t.date)?.date || earliestDate;
    return { stmt, normalizedTxs, earliestDate, latestDate, idx };
  });

  withDates.sort((a, b) => {
    if (a.earliestDate !== b.earliestDate) {
      if (!a.earliestDate) return 1;
      if (!b.earliestDate) return -1;
      return a.earliestDate.localeCompare(b.earliestDate);
    }
    if (a.latestDate !== b.latestDate) return a.latestDate.localeCompare(b.latestDate);
    return a.idx - b.idx;
  });

  const mergedTransactions = [];
  const warnings = [];
  let totalPages = 0;

  for (const entry of withDates) {
    totalPages += entry.stmt.pageCount || 1;
    if (entry.stmt.warnings?.length) warnings.push(...entry.stmt.warnings);
    for (const tx of entry.normalizedTxs) {
      mergedTransactions.push({ ...tx });
    }
  }

  mergedTransactions.sort((a, b) => (a.date || '').localeCompare(b.date || ''));

  mergedTransactions.forEach((tx, idx) => {
    tx.id = `tx_${idx + 1}`;
  });

  const firstMeta = withDates[0]?.stmt?.metadata || {};
  const lastMeta = withDates[withDates.length - 1]?.stmt?.metadata || {};

  return {
    metadata: {
      ...firstMeta,
      openingBalance: firstMeta.openingBalance ?? null,
      closingBalance: lastMeta.closingBalance ?? null,
    },
    transactions: mergedTransactions,
    warnings,
    pageCount: totalPages,
  };
}
