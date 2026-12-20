/**
 * Built-in 1-Click Sample Multi-Page Bank Statement (PDF.js X/Y coordinate fixture)
 * Demonstrates wrapped descriptions, CR/DR/negative amounts, 2 pages, and exact reconciliation.
 */

export const SAMPLE_STATEMENT_ITEMS = [
  // Page 1 Header
  { page: 1, x: 40, y: 40, width: 220, str: 'PACIFIC COAST BUSINESS BANK' },
  { page: 1, x: 40, y: 58, width: 160, str: 'Account Number: XXXX-4829' },
  { page: 1, x: 40, y: 76, width: 180, str: 'Statement Period: Nov 2026' },
  { page: 1, x: 40, y: 100, width: 120, str: 'Opening Balance' },
  { page: 1, x: 500, y: 100, width: 65, str: '$12,450.00' },

  // Column Headers (Page 1)
  { page: 1, x: 40, y: 130, width: 40, str: 'Date' },
  { page: 1, x: 115, y: 130, width: 85, str: 'Description' },
  { page: 1, x: 335, y: 130, width: 45, str: 'Debit' },
  { page: 1, x: 415, y: 130, width: 45, str: 'Credit' },
  { page: 1, x: 500, y: 130, width: 55, str: 'Balance' },

  // Page 1 Transactions (14 rows, some wrapped)
  { page: 1, x: 40, y: 155, width: 55, str: '11/02/2026' },
  { page: 1, x: 115, y: 155, width: 160, str: 'STRIPE PAYOUT *ACME LABS' },
  { page: 1, x: 415, y: 155, width: 55, str: '3,250.00' },
  { page: 1, x: 500, y: 155, width: 65, str: '15,700.00' },
  { page: 1, x: 115, y: 168, width: 150, str: 'SETTLEMENT REF #994821' },

  { page: 1, x: 40, y: 190, width: 55, str: '11/03/2026' },
  { page: 1, x: 115, y: 190, width: 140, str: 'AWS CLOUD SERVICES' },
  { page: 1, x: 335, y: 190, width: 48, str: '-184.50' },
  { page: 1, x: 500, y: 190, width: 65, str: '15,515.50' },

  { page: 1, x: 40, y: 212, width: 55, str: '11/05/2026' },
  { page: 1, x: 115, y: 212, width: 170, str: 'GUSTO PAYROLL TAX DEBIT' },
  { page: 1, x: 335, y: 212, width: 55, str: '(2,410.00)' },
  { page: 1, x: 500, y: 212, width: 65, str: '13,105.50' },

  { page: 1, x: 40, y: 234, width: 55, str: '11/06/2026' },
  { page: 1, x: 115, y: 234, width: 160, str: 'FIGMA ENTERPRISE PLAN' },
  { page: 1, x: 335, y: 234, width: 42, str: '45.00 DR' },
  { page: 1, x: 500, y: 234, width: 65, str: '13,060.50' },

  { page: 1, x: 40, y: 256, width: 55, str: '11/08/2026' },
  { page: 1, x: 115, y: 256, width: 185, str: 'CLIENT WIRE - NORTHSTAR CO' },
  { page: 1, x: 415, y: 256, width: 55, str: '4,800.00 CR' },
  { page: 1, x: 500, y: 256, width: 65, str: '17,860.50' },

  { page: 1, x: 40, y: 278, width: 55, str: '11/09/2026' },
  { page: 1, x: 115, y: 278, width: 140, str: 'VERIZON WIRELESS AUTOPAY' },
  { page: 1, x: 335, y: 278, width: 42, str: '129.99' },
  { page: 1, x: 500, y: 278, width: 65, str: '17,730.51' },

  { page: 1, x: 40, y: 300, width: 55, str: '11/10/2026' },
  { page: 1, x: 115, y: 300, width: 155, str: 'GOOGLE WORKSPACE SUB' },
  { page: 1, x: 335, y: 300, width: 42, str: '72.00' },
  { page: 1, x: 500, y: 300, width: 65, str: '17,658.51' },

  { page: 1, x: 40, y: 322, width: 55, str: '11/12/2026' },
  { page: 1, x: 115, y: 322, width: 165, str: 'SHOPIFY CAPITAL REPAY' },
  { page: 1, x: 335, y: 322, width: 48, str: '620.00' },
  { page: 1, x: 500, y: 322, width: 65, str: '17,038.51' },

  { page: 1, x: 40, y: 344, width: 55, str: '11/13/2026' },
  { page: 1, x: 115, y: 344, width: 165, str: 'FEDEX SHIPPING ACCOUNT' },
  { page: 1, x: 335, y: 344, width: 42, str: '94.25' },
  { page: 1, x: 500, y: 344, width: 65, str: '16,944.26' },

  { page: 1, x: 40, y: 366, width: 55, str: '11/14/2026' },
  { page: 1, x: 115, y: 366, width: 160, str: 'INTEREST EARNED CREDIT' },
  { page: 1, x: 415, y: 366, width: 42, str: '18.74' },
  { page: 1, x: 500, y: 366, width: 65, str: '16,963.00' },

  { page: 1, x: 40, y: 388, width: 55, str: '11/15/2026' },
  { page: 1, x: 115, y: 388, width: 165, str: 'ADOBE CREATIVE CLOUD' },
  { page: 1, x: 335, y: 388, width: 42, str: '59.99' },
  { page: 1, x: 500, y: 388, width: 65, str: '16,903.01' },

  { page: 1, x: 40, y: 410, width: 55, str: '11/16/2026' },
  { page: 1, x: 115, y: 410, width: 165, str: 'STAPLES OFFICE SUPPLY' },
  { page: 1, x: 335, y: 410, width: 48, str: '214.11' },
  { page: 1, x: 500, y: 410, width: 65, str: '16,688.90' },

  { page: 1, x: 40, y: 432, width: 55, str: '11/17/2026' },
  { page: 1, x: 115, y: 432, width: 165, str: 'ACH DEPOSIT - SUMMIT LLC' },
  { page: 1, x: 415, y: 432, width: 55, str: '1,950.00' },
  { page: 1, x: 500, y: 432, width: 65, str: '18,638.90' },

  { page: 1, x: 40, y: 454, width: 55, str: '11/18/2026' },
  { page: 1, x: 115, y: 454, width: 165, str: 'CLOUDFLARE PRO PLAN' },
  { page: 1, x: 335, y: 454, width: 42, str: '25.00' },
  { page: 1, x: 500, y: 454, width: 65, str: '18,613.90' },
  { page: 1, x: 250, y: 760, width: 70, str: 'Page 1 of 2' },

  // Page 2 Repeated Header + 6 more rows (tests 15-row free limit vs Pro multi-page!)
  { page: 2, x: 40, y: 40, width: 220, str: 'PACIFIC COAST BUSINESS BANK' },
  { page: 2, x: 40, y: 70, width: 40, str: 'Date' },
  { page: 2, x: 115, y: 70, width: 85, str: 'Description' },
  { page: 2, x: 335, y: 70, width: 45, str: 'Debit' },
  { page: 2, x: 415, y: 70, width: 45, str: 'Credit' },
  { page: 2, x: 500, y: 70, width: 55, str: 'Balance' },

  { page: 2, x: 40, y: 95, width: 55, str: '11/20/2026' },
  { page: 2, x: 115, y: 95, width: 165, str: 'OFFICE LEASE RENT - NOV' },
  { page: 2, x: 335, y: 95, width: 55, str: '1,850.00' },
  { page: 2, x: 500, y: 95, width: 65, str: '16,763.90' },

  { page: 2, x: 40, y: 117, width: 55, str: '11/22/2026' },
  { page: 2, x: 115, y: 117, width: 165, str: 'PAYPAL INSTANT TRANSFER' },
  { page: 2, x: 415, y: 117, width: 55, str: '1,120.00' },
  { page: 2, x: 500, y: 117, width: 65, str: '17,883.90' },

  { page: 2, x: 40, y: 139, width: 55, str: '11/24/2026' },
  { page: 2, x: 115, y: 139, width: 165, str: 'INTUIT QUICKBOOKS ONLINE' },
  { page: 2, x: 335, y: 139, width: 42, str: '90.00' },
  { page: 2, x: 500, y: 139, width: 65, str: '17,793.90' },

  { page: 2, x: 40, y: 161, width: 55, str: '11/26/2026' },
  { page: 2, x: 115, y: 161, width: 165, str: 'DELTA AIR LINES TRAVEL' },
  { page: 2, x: 335, y: 161, width: 55, str: '482.40' },
  { page: 2, x: 500, y: 161, width: 65, str: '17,311.50' },
  { page: 2, x: 115, y: 174, width: 140, str: 'TICKET #0062381920' },

  { page: 2, x: 40, y: 196, width: 55, str: '11/28/2026' },
  { page: 2, x: 115, y: 196, width: 165, str: 'CLIENT INVOICE #1042 PAID' },
  { page: 2, x: 415, y: 196, width: 55, str: '2,600.00' },
  { page: 2, x: 500, y: 196, width: 65, str: '19,911.50' },

  { page: 2, x: 40, y: 218, width: 55, str: '11/30/2026' },
  { page: 2, x: 115, y: 218, width: 165, str: 'MONTHLY ACCOUNT FEE' },
  { page: 2, x: 335, y: 218, width: 42, str: '15.00' },
  { page: 2, x: 500, y: 218, width: 65, str: '19,896.50' },

  { page: 2, x: 40, y: 252, width: 120, str: 'Closing Balance' },
  { page: 2, x: 500, y: 252, width: 65, str: '$19,896.50' },
  { page: 2, x: 250, y: 760, width: 70, str: 'Page 2 of 2' },
];
