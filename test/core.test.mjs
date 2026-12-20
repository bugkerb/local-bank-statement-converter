import test from 'node:test';
import assert from 'node:assert/strict';
import { parseStatementFromItems, mergeStatements } from '../src/parser.mjs';
import { reconcileStatement } from '../src/reconciler.mjs';
import { toCSV, toQBO } from '../src/exporter.mjs';
import { SAMPLE_STATEMENT_ITEMS } from '../src/sample-statement.mjs';

test('parses, reconciles, and exports sample statement cleanly', () => {
  const parsed = parseStatementFromItems(SAMPLE_STATEMENT_ITEMS);
  const rec = reconcileStatement(parsed.transactions, parsed.metadata);
  assert.equal(rec.status, 'BALANCED');
  assert.equal(rec.rows.length, 20);
  const csv = toCSV(rec.rows.slice(0, 15));
  assert.ok(csv.includes('STRIPE PAYOUT *ACME LABS SETTLEMENT REF #994821'));
  const qbo = toQBO(rec.rows, parsed.metadata);
  assert.ok(qbo.includes('<ACCTID>XXXX4829</ACCTID>'));
  assert.ok(!qbo.includes("',"));
});

test('handles Thai headers, reverse-chronological order, and out-of-order merge', () => {
  const thai = parseStatementFromItems([
    { page: 1, x: 40, y: 80, width: 100, str: 'ยอดยกมา' },
    { page: 1, x: 450, y: 80, width: 60, str: '10,000.00' },
    { page: 1, x: 40, y: 110, width: 45, str: 'วันที่' },
    { page: 1, x: 120, y: 110, width: 60, str: 'รายการ' },
    { page: 1, x: 300, y: 110, width: 40, str: 'ถอน' },
    { page: 1, x: 390, y: 110, width: 40, str: 'ฝาก' },
    { page: 1, x: 450, y: 110, width: 55, str: 'คงเหลือ' },
    { page: 1, x: 40, y: 140, width: 70, str: '21/12/2569' },
    { page: 1, x: 120, y: 140, width: 100, str: 'โอนเงิน' },
    { page: 1, x: 300, y: 140, width: 50, str: '500.00' },
    { page: 1, x: 450, y: 140, width: 60, str: '9,500.00' },
  ]);
  assert.ok(thai.detectedColumns);
  assert.equal(thai.transactions[0].debit, 500);

  const rec = reconcileStatement(
    [
      { id: '1', page: 1, date: '2026-11-05', description: 'B', debit: 50, credit: 0, signedAmount: -50, balance: 1250 },
      { id: '2', page: 1, date: '2026-11-04', description: 'A', debit: 0, credit: 300, signedAmount: 300, balance: 1300 },
    ],
    { openingBalance: 1000, closingBalance: 1250 }
  );
  assert.equal(rec.status, 'BALANCED');

  const merged = mergeStatements([
    { pageCount: 1, metadata: { openingBalance: 200, closingBalance: 300 }, transactions: [{ id: '1', date: '2026-12-01', signedAmount: 100, credit: 100, debit: 0 }] },
    { pageCount: 1, metadata: { openingBalance: 100, closingBalance: 200 }, transactions: [{ id: '1', date: '2026-11-01', signedAmount: 100, credit: 100, debit: 0 }] },
  ]);
  assert.equal(merged.metadata.openingBalance, 100);
  assert.equal(merged.metadata.closingBalance, 300);
});
