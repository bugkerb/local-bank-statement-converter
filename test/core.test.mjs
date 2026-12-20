import test from 'node:test';
import assert from 'node:assert/strict';
import { parseStatementFromItems } from '../src/parser.mjs';
import { reconcileStatement } from '../src/reconciler.mjs';
import { toCSV } from '../src/exporter.mjs';
import { SAMPLE_STATEMENT_ITEMS } from '../src/sample-statement.mjs';

test('parses, reconciles, and exports sample statement cleanly', () => {
  const parsed = parseStatementFromItems(SAMPLE_STATEMENT_ITEMS);
  const rec = reconcileStatement(parsed.transactions, parsed.metadata);
  assert.equal(rec.status, 'BALANCED');
  assert.equal(rec.rows.length, 20);
  const csv = toCSV(rec.rows.slice(0, 15));
  assert.ok(csv.includes('STRIPE PAYOUT *ACME LABS SETTLEMENT REF #994821'));
});
