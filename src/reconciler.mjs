import { round2 } from './parser.mjs';

/**
 * Automatic Running-Balance Reconciliation Validator
 * Checks Opening + Credits - Debits == Closing and flags row-level discrepancies.
 */
export function reconcileStatement(transactions = [], metadata = {}) {
  let openingBalance = metadata.openingBalance ?? null;
  let openingInferred = false;

  if (openingBalance == null && transactions.length > 0) {
    const firstWithBal = transactions.find((t) => t.balance != null);
    if (firstWithBal) {
      // Sum signed amounts up to and including firstWithBal
      let prefixNet = 0;
      for (const t of transactions) {
        prefixNet = round2(prefixNet + t.signedAmount);
        if (t === firstWithBal) break;
      }
      openingBalance = round2(firstWithBal.balance - prefixNet);
      openingInferred = true;
    }
  }

  let running = openingBalance;
  let totalCredits = 0;
  let totalDebits = 0;
  const mismatchRows = [];
  const auditedRows = [];

  for (let i = 0; i < transactions.length; i++) {
    const tx = transactions[i];
    totalCredits = round2(totalCredits + (tx.credit || 0));
    totalDebits = round2(totalDebits + (tx.debit || 0));

    let runningExpected = null;
    let rowMismatch = false;
    let discrepancy = 0;

    if (running != null) {
      runningExpected = round2(running + (tx.signedAmount || 0));
      if (tx.balance != null) {
        discrepancy = round2(tx.balance - runningExpected);
        if (Math.abs(discrepancy) > 0.01) {
          rowMismatch = true;
          mismatchRows.push({
            index: i,
            id: tx.id,
            date: tx.date,
            description: tx.description,
            expectedBalance: runningExpected,
            actualBalance: tx.balance,
            discrepancy,
          });
        }
        // Reset running baseline to statement balance after flagging so subsequent rows isolate single errors
        running = tx.balance;
      } else {
        running = runningExpected;
      }
    } else if (tx.balance != null) {
      running = tx.balance;
    }

    auditedRows.push({
      ...tx,
      runningExpected,
      rowMismatch,
      discrepancy,
      reconcileStatus: rowMismatch ? 'MISMATCH' : runningExpected != null ? 'OK' : 'UNVERIFIED',
    });
  }

  const netChange = round2(totalCredits - totalDebits);
  const computedClosing = openingBalance != null ? round2(openingBalance + netChange) : null;

  let statementClosing = metadata.closingBalance ?? null;
  if (statementClosing == null) {
    for (let i = transactions.length - 1; i >= 0; i--) {
      if (transactions[i].balance != null) {
        statementClosing = transactions[i].balance;
        break;
      }
    }
  }

  const closingDifference =
    computedClosing != null && statementClosing != null
      ? round2(statementClosing - computedClosing)
      : null;

  let status = 'PARTIAL';
  if (transactions.length === 0) {
    status = 'EMPTY';
  } else if (
    openingBalance != null &&
    statementClosing != null &&
    mismatchRows.length === 0 &&
    Math.abs(closingDifference) <= 0.01
  ) {
    status = 'BALANCED';
  } else if (
    mismatchRows.length > 0 ||
    (closingDifference != null && Math.abs(closingDifference) > 0.01)
  ) {
    status = 'MISMATCH';
  }

  return {
    status,
    openingBalance,
    openingInferred,
    totalCredits,
    totalDebits,
    netChange,
    computedClosing,
    statementClosing,
    closingDifference,
    mismatchCount: mismatchRows.length,
    mismatchRows,
    rows: auditedRows,
  };
}
