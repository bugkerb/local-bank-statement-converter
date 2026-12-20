import { round2 } from './parser.mjs';

function escapeCsvCell(val) {
  if (val == null) return '';
  let s = String(val);
  // Neutralize spreadsheet formula injection when exporting untrusted bank descriptions
  if (/^[=+\-@\t\r]/.test(s) && !/^-\d+(\.\d+)?$/.test(s)) {
    s = "'" + s;
  }
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * Clean QuickBooks / Xero-ready CSV export.
 */
export function toCSV(rows, options = {}) {
  const { includeBOM = false } = options;
  const header = ['Date', 'Description', 'Debit', 'Credit', 'Amount', 'Balance', 'Page', 'ReconcileStatus'];
  const lines = [header.join(',')];

  for (const r of rows) {
    lines.push(
      [
        escapeCsvCell(r.date),
        escapeCsvCell(r.description),
        r.debit ? r.debit.toFixed(2) : '',
        r.credit ? r.credit.toFixed(2) : '',
        round2(r.signedAmount || 0).toFixed(2),
        r.balance != null ? r.balance.toFixed(2) : '',
        r.page ?? 1,
        escapeCsvCell(r.reconcileStatus || 'OK'),
      ].join(',')
    );
  }

  const csv = lines.join('\r\n') + '\r\n';
  return includeBOM ? '\uFEFF' + csv : csv;
}

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function fnv1aHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/**
 * QuickBooks Web Connect (.qbo) / OFX SGML export.
 */
export function toQBO(rows, metadata = {}) {
  const currency = metadata.currency || 'USD';
  const acctId = metadata.accountMask ? `XXXX${metadata.accountMask}` : 'LOCAL0001';
  const nowStr = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
  const dates = rows.map((r) => r.date.replace(/-/g, '')).sort();
  const dtStart = dates[0] || nowStr.slice(0, 8);
  const dtEnd = dates[dates.length - 1] || dtStart;
  const closing =
    metadata.statementClosing ??
    metadata.closingBalance ??
    (rows.length && rows[rows.length - 1].balance != null ? rows[rows.length - 1].balance : 0);

  const txXml = rows
    .map((r, idx) => {
      const dt = (r.date || '').replace(/-/g, '') + '120000';
      const amt = round2(r.signedAmount || 0).toFixed(2);
      const trnType = (r.signedAmount || 0) < 0 ? 'DEBIT' : 'CREDIT';
      const fitid = `${dt.slice(0, 8)}-${idx + 1}-${fnv1aHash(`${r.date}|${r.description}|${amt}`)}`;
      const name = escapeXml((r.description || 'Transaction').slice(0, 32));
      const memo = escapeXml((r.description || '').slice(0, 255));
      return [
        '          <STMTTRN>',
        `            <TRNTYPE>${trnType}</TRNTYPE>`,
        `            <DTPOSTED>${dt}</DTPOSTED>`,
        `            <TRNAMT>${amt}</TRNAMT>`,
        `            <FITID>${fitid}</FITID>`,
        `            <NAME>${name}</NAME>`,
        `            <MEMO>${memo}</MEMO>`,
        '          </STMTTRN>',
      ].join('\n');
    })
    .join('\n');

  return [
    'OFXHEADER:100',
    'DATA:OFXSGML',
    'VERSION:102',
    'SECURITY:NONE',
    'ENCODING:UTF-8',
    'CHARSET:UTF-8',
    'COMPRESSION:NONE',
    'OLDFILEUID:NONE',
    'NEWFILEUID:NONE',
    '',
    '<OFX>',
    '  <SIGNONMSGSRSV1>',
    '    <SONRS>',
    '      <STATUS>',
    '        <CODE>0</CODE>',
    '        <SEVERITY>INFO</SEVERITY>',
    '      </STATUS>',
    `      <DTSERVER>${nowStr}</DTSERVER>`,
    '      <LANGUAGE>ENG</LANGUAGE>',
    '      <INTU.BID>3000</INTU.BID>',
    '    </SONRS>',
    '  </SIGNONMSGSRSV1>',
    '  <BANKMSGSRSV1>',
    '    <STMTTRNRS>',
    '      <TRNUID>1001</TRNUID>',
    '      <STATUS>',
    '        <CODE>0</CODE>',
    '        <SEVERITY>INFO</SEVERITY>',
    '      </STATUS>',
    '      <STMTRS>',
    `        <CURDEF>${escapeXml(currency)}</CURDEF>`,
    '        <BANKACCTFROM>',
    '          <BANKID>000000000</BANKID>',
    `          <ACCTID>${escapeXml(acctId)}</ACCTID>',`,
    '          <ACCTTYPE>CHECKING</ACCTTYPE>',
    '        </BANKACCTFROM>',
    '        <BANKTRANLIST>',
    `          <DTSTART>${dtStart}000000</DTSTART>`,
    `          <DTEND>${dtEnd}235959</DTEND>`,
    txXml,
    '        </BANKTRANLIST>',
    '        <LEDGERBAL>',
    `          <BALAMT>${round2(closing).toFixed(2)}</BALAMT>`,
    `          <DTASOF>${dtEnd}235959</DTASOF>`,
    '        </LEDGERBAL>',
    '      </STMTRS>',
    '    </STMTTRNRS>',
    '  </BANKMSGSRSV1>',
    '</OFX>',
    '',
  ]
    .join('\n')
    .replace("'<", '<');
}

// --- Zero-dependency CRC32 + STORE ZIP Builder for valid OOXML .xlsx ---

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function buildZipStore(entries) {
  const enc = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = enc.encode(entry.name);
    const dataBytes = typeof entry.data === 'string' ? enc.encode(entry.data) : entry.data;
    const crc = crc32(dataBytes);
    const size = dataBytes.length;

    const local = new Uint8Array(30 + nameBytes.length + size);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8
    lv.setUint16(8, 0, true); // STORE
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x5421, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);
    local.set(dataBytes, 30 + nameBytes.length);
    localParts.push(local);

    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    centralParts.push(central);

    offset += local.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLen = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const p of localParts) {
    out.set(p, pos);
    pos += p.length;
  }
  for (const p of centralParts) {
    out.set(p, pos);
    pos += p.length;
  }
  out.set(eocd, pos);
  return out;
}

function colLetter(idx) {
  let s = '';
  let n = idx + 1;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function buildWorksheetXml(tableRows, headerStyleIdx = 1) {
  const xmlRows = tableRows
    .map((cells, rIdx) => {
      const rowNum = rIdx + 1;
      const cellXml = cells
        .map((val, cIdx) => {
          const ref = `${colLetter(cIdx)}${rowNum}`;
          if (val == null || val === '') return '';
          if (typeof val === 'number' && Number.isFinite(val)) {
            const style = rIdx === 0 ? ` s="${headerStyleIdx}"` : ' s="2"';
            return `<c r="${ref}"${style}><v>${val}</v></c>`;
          }
          const style = rIdx === 0 ? ` s="${headerStyleIdx}"` : '';
          return `<c r="${ref}" t="inlineStr"${style}><is><t>${escapeXml(val)}</t></is></c>`;
        })
        .filter(Boolean)
        .join('');
      return `<row r="${rowNum}">${cellXml}</row>`;
    })
    .join('');

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>${xmlRows}</sheetData>
</worksheet>`;
}

/**
 * Generate a genuine multi-sheet OOXML .xlsx file (Uint8Array) with Transactions + Reconciliation Audit.
 */
export function toXLSX(rows, summary = {}) {
  const txTable = [
    ['Date', 'Description', 'Debit', 'Credit', 'Net Amount', 'Balance', 'Page', 'Reconcile Status'],
    ...rows.map((r) => [
      r.date,
      r.description,
      r.debit ? round2(r.debit) : '',
      r.credit ? round2(r.credit) : '',
      round2(r.signedAmount || 0),
      r.balance != null ? round2(r.balance) : '',
      r.page ?? 1,
      r.reconcileStatus || 'OK',
    ]),
  ];

  const auditTable = [
    ['Audit Metric', 'Value'],
    ['Reconciliation Status', summary.status || 'UNKNOWN'],
    ['Opening Balance', summary.openingBalance ?? 'N/A'],
    ['Total Credits (+)', summary.totalCredits ?? 0],
    ['Total Debits (-)', summary.totalDebits ?? 0],
    ['Net Change', summary.netChange ?? 0],
    ['Computed Closing Balance', summary.computedClosing ?? 'N/A'],
    ['Statement Closing Balance', summary.statementClosing ?? 'N/A'],
    ['Closing Difference', summary.closingDifference ?? 0],
    ['Row Mismatch Count', summary.mismatchCount ?? 0],
  ];

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Transactions" sheetId="1" r:id="rId1"/>
    <sheet name="Reconciliation" sheetId="2" r:id="rId2"/>
  </sheets>
</workbook>`;

  const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00"/></numFmts>
  <fonts count="2">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><name val="Calibri"/></font>
  </fonts>
  <fills count="2">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
  </fills>
  <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="3">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
  </cellXfs>
</styleSheet>`;

  return buildZipStore([
    { name: '[Content_Types].xml', data: contentTypes },
    { name: '_rels/.rels', data: rootRels },
    { name: 'xl/workbook.xml', data: workbook },
    { name: 'xl/_rels/workbook.xml.rels', data: workbookRels },
    { name: 'xl/styles.xml', data: styles },
    { name: 'xl/worksheets/sheet1.xml', data: buildWorksheetXml(txTable) },
    { name: 'xl/worksheets/sheet2.xml', data: buildWorksheetXml(auditTable) },
  ]);
}
