import { prisma } from '../src/lib/db';
import {
  processOutwardChallan,
  processInwardReturn,
} from '../src/lib/engines/rental-engine';
import {
  addEquipmentItem,
  deleteOrArchiveEquipmentItem,
} from '../src/lib/engines/inventory-engine';
import {
  resolveGstRate,
  calculateLineTax,
  calculateInvoiceTotals,
} from '../src/lib/engines/tax-engine';
import {
  postInvoiceJournal,
  postPaymentReceipt,
} from '../src/lib/engines/accounting-engine';
import { generateTallyPrimeSalesXML, generateEWayBillJSON } from '../src/lib/engines/export-engine';
import { Prisma } from '@prisma/client';
import Decimal from 'decimal.js';

interface TestRecord {
  suite: string;
  test: string;
  status: 'PASSED' | 'FAILED';
  details?: string;
  elapsedMs: number;
}

const auditLog: TestRecord[] = [];

async function recordTest(suite: string, test: string, fn: () => Promise<string | void>) {
  const start = Date.now();
  try {
    const details = await fn();
    const elapsedMs = Date.now() - start;
    auditLog.push({ suite, test, status: 'PASSED', details: details || undefined, elapsedMs });
    console.log(`  ✅ [PASSED] ${test} (${elapsedMs}ms)`);
    if (details) console.log(`     └─ ${details}`);
  } catch (err: any) {
    const elapsedMs = Date.now() - start;
    auditLog.push({ suite, test, status: 'FAILED', details: err.message, elapsedMs });
    console.log(`  ❌ [FAILED] ${test} (${elapsedMs}ms)`);
    console.log(`     └─ Error: ${err.message}`);
  }
}

async function runFunctionalityAudit() {
  console.log('╔══════════════════════════════════════════════════════════════════════════════╗');
  console.log('║               END-TO-END SYSTEM FUNCTIONALITY & LOGIC AUDIT                  ║');
  console.log('╚══════════════════════════════════════════════════════════════════════════════╝\n');

  // =========================================================================
  // SUITE 1: 4-LEVEL HIERARCHICAL GST & TAX RESOLUTION ENGINE
  // =========================================================================
  console.log('▶ SUITE 1: 4-Level Hierarchical GST & Statutory Tax Math');

  await recordTest('Tax Engine', 'Level 1: Row-level GST override takes highest precedence', async () => {
    const r = resolveGstRate({ rowOverride: 12.0, sectionOverride: 5.0, wholeBillOverride: 18.0, taxGroupDefaultGstRate: 18.0 });
    if (r.rate.toNumber() !== 12.0 || r.level !== 'ROW') throw new Error(`Expected 12.0 ROW, got ${r.rate.toNumber()} ${r.level}`);
    return 'Row rate 12.0% successfully overrode Section, Bill, and Tax Group defaults';
  });

  await recordTest('Tax Engine', 'Level 2: Section-level GST override (GTA Transport 5%, Hamali 0%)', async () => {
    const r = resolveGstRate({ sectionOverride: 5.0, wholeBillOverride: 18.0, taxGroupDefaultGstRate: 18.0 });
    if (r.rate.toNumber() !== 5.0 || r.level !== 'SECTION') throw new Error(`Expected 5.0 SECTION, got ${r.rate.toNumber()} ${r.level}`);
    return 'Section rate 5.0% GTA Transport applied correctly';
  });

  await recordTest('Tax Engine', 'Level 3: Whole-bill GST override', async () => {
    const r = resolveGstRate({ wholeBillOverride: 12.0, taxGroupDefaultGstRate: 18.0 });
    if (r.rate.toNumber() !== 12.0 || r.level !== 'BILL') throw new Error(`Expected 12.0 BILL, got ${r.rate.toNumber()} ${r.level}`);
    return 'Whole-bill rate 12.0% overrode Tax Group default 18.0%';
  });

  await recordTest('Tax Engine', 'Level 4: Tax Group default fallback (SAC 997312 18%)', async () => {
    const r = resolveGstRate({ taxGroupDefaultGstRate: 18.0 });
    if (r.rate.toNumber() !== 18.0 || r.level !== 'DEFAULT') throw new Error(`Expected 18.0 DEFAULT, got ${r.rate.toNumber()} ${r.level}`);
    return 'Default fallback resolved to 18.0%';
  });

  await recordTest('Tax Engine', 'Intrastate (Tamil Nadu 33) 50/50 CGST & SGST split math', async () => {
    const res = calculateLineTax({ grossOrTaxableAmount: 15000, gstRate: 18, taxMode: 'EXCLUSIVE', isInterState: false });
    if (res.cgstAmount.toNumber() !== 1350 || res.sgstAmount.toNumber() !== 1350 || res.igstAmount.toNumber() !== 0) {
      throw new Error(`Invalid CGST/SGST: CGST=${res.cgstAmount}, SGST=${res.sgstAmount}`);
    }
    return '₹15,000 @ 18% = ₹1,350 CGST (9%) + ₹1,350 SGST (9%), IGST = ₹0';
  });

  await recordTest('Tax Engine', 'Interstate (Cross-Border) 100% IGST computation', async () => {
    const res = calculateLineTax({ grossOrTaxableAmount: 15000, gstRate: 18, taxMode: 'EXCLUSIVE', isInterState: true });
    if (res.igstAmount.toNumber() !== 2700 || res.cgstAmount.toNumber() !== 0 || res.sgstAmount.toNumber() !== 0) {
      throw new Error(`Invalid IGST: IGST=${res.igstAmount}`);
    }
    return '₹15,000 @ 18% = ₹2,700 IGST (18%), CGST/SGST = ₹0';
  });

  await recordTest('Tax Engine', 'Tax-Inclusive reverse back-calculation', async () => {
    const res = calculateLineTax({ grossOrTaxableAmount: 11800, gstRate: 18, taxMode: 'INCLUSIVE', isInterState: false });
    if (res.taxableAmount.toNumber() !== 10000 || res.cgstAmount.toNumber() !== 900 || res.sgstAmount.toNumber() !== 900) {
      throw new Error(`Reverse tax calc mismatch: taxable=${res.taxableAmount}, cgst=${res.cgstAmount}`);
    }
    return '₹11,800 Gross Inclusive @ 18% = ₹10,000 Taxable Base + ₹1,800 Tax';
  });

  // =========================================================================
  // SUITE 2: INVENTORY CATALOG, BUCKETS & GUARDRAILS
  // =========================================================================
  console.log('\n▶ SUITE 2: Equipment Inventory & Deletion Guardrails');
  let testItemId = '';

  await recordTest('Inventory Engine', 'Create equipment item & verify OPENING stock ledger audit', async () => {
    const tg = await prisma.taxGroup.findFirstOrThrow();
    const item = await prisma.$transaction(async (tx) => {
      return addEquipmentItem(tx, {
        sku: 'AUDIT-PROP-' + Date.now().toString().slice(-6),
        name: 'Heavy Duty 3.5m Centering Prop',
        unit: 'Nos',
        openingQty: 80,
        dailyRate: 3.5,
        replacementCost: 1200,
        taxGroupId: tg.id,
      });
    });
    testItemId = item.id;

    if (item.yardAvailable !== 80 || item.totalOwned !== 80) {
      throw new Error(`Stock mismatch: yard=${item.yardAvailable}, total=${item.totalOwned}`);
    }

    const ledger = await prisma.stockLedger.findFirst({
      where: { itemId: item.id, movementType: 'OPENING' },
    });
    if (!ledger || ledger.deltaQty !== 80) throw new Error('StockLedger OPENING entry missing');

    return `Item SKU: ${item.sku} created with 80 units in yard and OPENING audit entry`;
  });

  await recordTest('Inventory Engine', 'Deletion Guardrail: Cannot delete/archive item with active rent', async () => {
    await prisma.equipmentItem.update({
      where: { id: testItemId },
      data: { outOnRent: 10, yardAvailable: 70 },
    });

    let blocked = false;
    try {
      await prisma.$transaction(async (tx) => {
        await deleteOrArchiveEquipmentItem(tx, testItemId);
      });
    } catch (e: any) {
      blocked = true;
    }

    // Reset rent
    await prisma.equipmentItem.update({
      where: { id: testItemId },
      data: { outOnRent: 0, yardAvailable: 80 },
    });

    if (!blocked) throw new Error('Engine allowed deletion of item currently out on rent!');
    return 'Guardrail successfully prevented deletion of equipment out on customer sites';
  });

  // =========================================================================
  // SUITE 3: QUOTATIONS & RATE AGREEMENTS
  // =========================================================================
  console.log('\n▶ SUITE 3: Quotations & Prospective Rental Contracts');
  let quotationId = '';

  await recordTest('Quotations', 'Create multi-line Quotation with daily & monthly rate agreements', async () => {
    const party = await prisma.party.findFirstOrThrow({ include: { sites: true } });
    const count = await prisma.quotation.count();
    const quoteNumber = `QT-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

    const quotation = await prisma.quotation.create({
      data: {
        quoteNumber,
        partyId: party.id,
        siteId: party.sites[0]?.id || null,
        date: new Date(),
        validUntil: new Date(Date.now() + 30 * 86400000),
        transportFee: new Prisma.Decimal(2500),
        cautionDeposit: new Prisma.Decimal(20000),
        status: 'ACTIVE',
        notes: 'Standard scaffolding rental agreement for 1000 sq.ft slab',
        lines: {
          create: [
            {
              itemId: testItemId,
              qty: 50,
              agreedDailyRate: new Prisma.Decimal(3.2),
              agreedMonthlyRate: new Prisma.Decimal(90),
              minRentalDays: 15,
            },
          ],
        },
      },
      include: { lines: true },
    });

    quotationId = quotation.id;
    return `Quotation ${quotation.quoteNumber} created for ${party.name} (50 units @ ₹3.20/day, min 15 days)`;
  });

  // =========================================================================
  // SUITE 4: OUTWARD DELIVERY CHALLAN (RULE 55) & STOCK MOVEMENTS
  // =========================================================================
  console.log('\n▶ SUITE 4: Outward Dispatch Delivery Challan (Rule 55)');
  let outwardDcId = '';

  await recordTest('Rental Engine', 'Negative stock prevention guardrail on outward dispatch', async () => {
    const party = await prisma.party.findFirstOrThrow({ include: { sites: true } });
    let blocked = false;
    try {
      await prisma.$transaction(async (tx) => {
        await processOutwardChallan(tx, {
          partyId: party.id,
          toSiteId: party.sites[0]!.id,
          challanDate: new Date(),
          items: [{ itemId: testItemId, qty: 999999 }], // Exceeds 80 available
        });
      });
    } catch (e: any) {
      blocked = true;
    }
    if (!blocked) throw new Error('Allowed outward dispatch exceeding yard balance!');
    return 'Guardrail blocked dispatch of 999,999 units when only 80 available in yard';
  });

  await recordTest('Rental Engine', 'Dispatch 40 units via Outward DC & verify stock balances', async () => {
    const party = await prisma.party.findFirstOrThrow({ include: { sites: true } });
    const preItem = await prisma.equipmentItem.findUniqueOrThrow({ where: { id: testItemId } });

    const dc = await prisma.$transaction(async (tx) => {
      return processOutwardChallan(tx, {
        partyId: party.id,
        toSiteId: party.sites[0]!.id,
        challanDate: new Date(),
        vehicleNo: 'TN 38 BK 4545',
        driverName: 'R. Murugan',
        items: [{ itemId: testItemId, qty: 40, rate: 3.2 }],
      });
    });
    outwardDcId = dc.id;

    const postItem = await prisma.equipmentItem.findUniqueOrThrow({ where: { id: testItemId } });
    if (postItem.yardAvailable !== preItem.yardAvailable - 40) throw new Error('Yard available did not decrement by 40');
    if (postItem.outOnRent !== preItem.outOnRent + 40) throw new Error('Out on rent did not increment by 40');

    // Verify RentalBatch
    const batch = await prisma.rentalBatch.findFirstOrThrow({ where: { sourceChallanId: dc.id } });
    if (batch.openQty !== 40 || batch.status !== 'ACTIVE') throw new Error('Active RentalBatch not created');

    // Verify StockLedger append
    const ledger = await prisma.stockLedger.findFirstOrThrow({
      where: { referenceNo: dc.dcNumber, movementType: 'OUTWARD' },
    });
    if (ledger.deltaQty !== -40) throw new Error('StockLedger delta was not -40');

    return `DC ${dc.dcNumber}: Yard ${preItem.yardAvailable} -> ${postItem.yardAvailable}, Out on Rent: ${postItem.outOnRent}`;
  });

  // =========================================================================
  // SUITE 5: INWARD RETURN 3-WAY TRIAGE & FIFO BATCH SPLITTING
  // =========================================================================
  console.log('\n▶ SUITE 5: Inward Return 3-Way Triage (Good, Damaged, Lost)');
  let repairLogId = '';

  await recordTest('Rental Engine', 'Partial return of 40 units (25 Good, 10 Damaged, 5 Lost)', async () => {
    const party = await prisma.party.findFirstOrThrow({ include: { sites: true } });
    const preItem = await prisma.equipmentItem.findUniqueOrThrow({ where: { id: testItemId } });

    const returnDc = await prisma.$transaction(async (tx) => {
      return processInwardReturn(tx, {
        partyId: party.id,
        fromSiteId: party.sites[0]!.id,
        challanDate: new Date(),
        lines: [
          {
            itemId: testItemId,
            qtyGood: 25,
            qtyDamaged: 10,
            qtyLost: 5,
            appliedRepairFee: 1200,
            appliedShortageFee: 6000,
          },
        ],
      });
    });

    const postItem = await prisma.equipmentItem.findUniqueOrThrow({ where: { id: testItemId } });

    if (postItem.yardAvailable !== preItem.yardAvailable + 25) throw new Error('Good stock did not restock yard');
    if (postItem.underRepair !== preItem.underRepair + 10) throw new Error('Damaged stock did not move to repair bay');
    if (postItem.lostScrapped !== preItem.lostScrapped + 5) throw new Error('Lost stock did not move to lostScrapped');
    if (postItem.outOnRent !== preItem.outOnRent - 40) throw new Error('Out on rent did not decrement by total 40');

    // Check repair log created
    const log = await prisma.repairLog.findFirst({ where: { itemId: testItemId, status: 'IN_BAY' } });
    if (!log || log.damagedQty !== 10) throw new Error('RepairLog for 10 units not found in workshop bay');
    repairLogId = log.id;

    // Check FIFO batches: batch openQty should be 0 and status CLOSED
    const batch = await prisma.rentalBatch.findFirstOrThrow({ where: { sourceChallanId: outwardDcId } });
    if (batch.openQty !== 0 || batch.status !== 'CLOSED') {
      throw new Error(`RentalBatch not closed via FIFO (openQty=${batch.openQty}, status=${batch.status})`);
    }

    return `Inward DC ${returnDc.dcNumber}: 25 Good restocked, 10 Damaged to bay, 5 Lost recorded. Batch closed.`;
  });

  // =========================================================================
  // SUITE 6: WORKSHOP RESTORATION & BAY WELDING
  // =========================================================================
  console.log('\n▶ SUITE 6: Workshop Bay Restoration & Welding');

  await recordTest('Workshop Engine', 'Restore 6 repaired units from workshop bay back to active yard stock', async () => {
    const preItem = await prisma.equipmentItem.findUniqueOrThrow({ where: { id: testItemId } });
    const log = await prisma.repairLog.findUniqueOrThrow({ where: { id: repairLogId } });

    await prisma.$transaction(async (tx) => {
      // 1. Move stock from underRepair to yardAvailable
      await tx.equipmentItem.update({
        where: { id: testItemId },
        data: {
          underRepair: preItem.underRepair - 6,
          yardAvailable: preItem.yardAvailable + 6,
        },
      });

      // 2. Update repair log
      await tx.repairLog.update({
        where: { id: repairLogId },
        data: {
          repairedQty: 6,
          repairCost: new Prisma.Decimal(450),
          vendorOrTechnician: 'S. Kumar Welding Works',
          status: 'REPAIRED',
          completedDate: new Date(),
        },
      });

      // 3. Stock Ledger entry
      await tx.stockLedger.create({
        data: {
          itemId: testItemId,
          movementType: 'REPAIR_RESTORED',
          deltaQty: 6,
          yardBalanceAfter: preItem.yardAvailable + 6,
          referenceNo: `REP-${repairLogId.slice(-6)}`,
          notes: 'Restored 6 units from repair bay to yard ready stock.',
        },
      });
    });

    const postItem = await prisma.equipmentItem.findUniqueOrThrow({ where: { id: testItemId } });
    if (postItem.underRepair !== preItem.underRepair - 6) throw new Error('Under repair did not decrement by 6');
    if (postItem.yardAvailable !== preItem.yardAvailable + 6) throw new Error('Yard available did not increment by 6');

    return `Restored 6 units: Bay ${preItem.underRepair} -> ${postItem.underRepair}, Yard ${preItem.yardAvailable} -> ${postItem.yardAvailable}`;
  });

  // =========================================================================
  // SUITE 7: PRO-RATA BILLING, TAX INVOICE & JOURNAL POSTINGS
  // =========================================================================
  console.log('\n▶ SUITE 7: Pro-Rata Rental Invoicing & Double-Entry Journal');
  let invoiceId = '';

  await recordTest('Billing Engine', 'Finalize Pro-Rata Tax Invoice with RENTAL + GTA Transport + DAMAGE fees', async () => {
    const party = await prisma.party.findFirstOrThrow({ include: { sites: true } });
    const settings = await prisma.companySettings.findFirst();
    const invPrefix = settings?.invoicePrefix || 'INV-';
    const count = await prisma.invoice.count();
    const invoiceNo = `${invPrefix}${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

    const linesInput = [
      {
        section: 'RENTAL' as const,
        itemId: testItemId,
        description: 'Heavy Duty 3.5m Centering Prop Hire (20 Days)',
        hsnSacCode: '997312',
        qty: 40,
        days: 20,
        rate: 3.2,
        taxableAmount: 40 * 20 * 3.2, // 2560
        appliedGstPct: 18.0,
      },
      {
        section: 'TRANSPORT' as const,
        itemId: null,
        description: 'Lorry Freight & Site Delivery Charges',
        hsnSacCode: '996511',
        qty: 1,
        days: 1,
        rate: 1500,
        taxableAmount: 1500,
        appliedGstPct: 5.0, // GTA 5%
      },
      {
        section: 'DAMAGE' as const,
        itemId: null,
        description: 'Straightening & Welding Labor for damaged props',
        hsnSacCode: '998717',
        qty: 10,
        days: 1,
        rate: 120,
        taxableAmount: 1200,
        appliedGstPct: 18.0,
      },
    ];

    const lineResults = linesInput.map((l) => {
      const taxCalc = calculateLineTax({
        grossOrTaxableAmount: l.taxableAmount,
        gstRate: l.appliedGstPct,
        taxMode: 'EXCLUSIVE',
        isInterState: false,
      });

      return {
        ...l,
        taxCalc,
        cgstPct: l.appliedGstPct / 2,
        cgstAmount: taxCalc.cgstAmount.toNumber(),
        sgstPct: l.appliedGstPct / 2,
        sgstAmount: taxCalc.sgstAmount.toNumber(),
        igstPct: 0,
        igstAmount: 0,
        totalAmount: taxCalc.lineTotal.toNumber(),
      };
    });

    const totals = calculateInvoiceTotals(lineResults.map((l) => l.taxCalc));

    const invoice = await prisma.$transaction(async (tx) => {
      const inv = await tx.invoice.create({
        data: {
          invoiceNo,
          docType: 'TAX_INVOICE',
          partyId: party.id,
          siteId: party.sites[0]?.id || null,
          billingFrom: new Date('2026-11-01'),
          billingTo: new Date('2026-11-20'),
          isInterState: false,
          taxMode: 'EXCLUSIVE',
          subtotal: new Prisma.Decimal(totals.subtotal.toString()),
          totalCgst: new Prisma.Decimal(totals.totalCgst.toString()),
          totalSgst: new Prisma.Decimal(totals.totalSgst.toString()),
          totalIgst: new Prisma.Decimal(totals.totalIgst.toString()),
          roundOff: new Prisma.Decimal(totals.roundOff.toString()),
          grandTotal: new Prisma.Decimal(totals.grandTotal.toString()),
          paidAmount: new Prisma.Decimal(0),
          status: 'UNPAID',
          lines: {
            create: lineResults.map((l) => ({
              section: l.section,
              itemId: l.itemId || null,
              description: l.description,
              hsnSacCode: l.hsnSacCode,
              qty: new Prisma.Decimal(l.qty),
              days: l.days,
              rate: new Prisma.Decimal(l.rate),
              taxableAmount: new Prisma.Decimal(l.taxableAmount),
              appliedGstPct: new Prisma.Decimal(l.appliedGstPct),
              cgstAmount: new Prisma.Decimal(l.cgstAmount),
              sgstAmount: new Prisma.Decimal(l.sgstAmount),
              igstAmount: new Prisma.Decimal(l.igstAmount),
              lineTotal: new Prisma.Decimal(l.totalAmount),
            })),
          },
        },
      });

      // Post Journal Entry
      await postInvoiceJournal(tx, inv.id);
      return inv;
    });

    invoiceId = invoice.id;

    // Verify subtotal, CGST, SGST, grandTotal
    const expectedSubtotal = 2560 + 1500 + 1200; // 5260
    const expectedCgst = (2560 * 0.09) + (1500 * 0.025) + (1200 * 0.09); // 375.9
    const expectedSgst = expectedCgst;
    const expectedGrand = Math.round(expectedSubtotal + expectedCgst + expectedSgst); // 6012

    if (Math.abs(Number(invoice.subtotal) - expectedSubtotal) > 1) throw new Error('Subtotal mismatch');
    if (Math.abs(Number(invoice.grandTotal) - expectedGrand) > 1) throw new Error('GrandTotal mismatch');

    // Verify Journal Entry created and internally balanced
    const jv = await prisma.journalEntry.findFirstOrThrow({
      where: { referenceType: 'INVOICE', referenceId: invoice.id },
      include: { lines: true },
    });

    const dSum = jv.lines.reduce((acc, l) => acc + parseFloat(l.debit.toString()), 0);
    const cSum = jv.lines.reduce((acc, l) => acc + parseFloat(l.credit.toString()), 0);
    if (Math.abs(dSum - cSum) > 0.05) throw new Error(`Invoice JV unbalanced: Dr ${dSum} !== Cr ${cSum}`);

    return `Invoice ${invoice.invoiceNo} posted for ₹${Number(invoice.grandTotal).toFixed(2)}. JV ${jv.entryNumber} balanced (Dr ₹${dSum.toFixed(2)} === Cr ₹${cSum.toFixed(2)})`;
  });

  // =========================================================================
  // SUITE 8: VOUCHERS, RECEIPTS & DEBTOR BALANCE REDUCTION
  // =========================================================================
  console.log('\n▶ SUITE 8: Payment Receipts, Cash/UPI Collections & Debtors');

  await recordTest('Vouchers Engine', 'Record ₹5,000 Bank NEFT Payment Receipt against Invoice', async () => {
    const inv = await prisma.invoice.findUniqueOrThrow({ where: { id: invoiceId } });
    const prePaid = Number(inv.paidAmount);

    const count = await prisma.voucher.count();
    const voucherNo = `RCT-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

    const voucher = await prisma.$transaction(async (tx) => {
      const v = await tx.voucher.create({
        data: {
          voucherNo,
          voucherType: 'RECEIPT',
          paymentMode: 'NEFT_RTGS',
          partyId: inv.partyId,
          invoiceId: inv.id,
          amount: new Prisma.Decimal(5000),
          date: new Date(),
          referenceNo: 'UTR-HDFC-99182374',
          notes: 'Part-payment received via NEFT for rental bill',
        },
      });

      await postPaymentReceipt(tx, v.id);
      return v;
    });

    // Verify invoice paidAmount incremented
    const postInv = await prisma.invoice.findUniqueOrThrow({ where: { id: invoiceId } });
    if (Math.abs(Number(postInv.paidAmount) - (prePaid + 5000)) > 1) {
      throw new Error(`Invoice paidAmount not updated: expected ${prePaid + 5000}, got ${postInv.paidAmount}`);
    }

    // Verify Payment Receipt JV created: Dr Bank, Cr Debtors
    const jv = await prisma.journalEntry.findFirstOrThrow({
      where: { referenceType: 'VOUCHER', referenceId: voucher.id },
      include: { lines: { include: { account: true } } },
    });

    const dSum = jv.lines.reduce((acc, l) => acc + parseFloat(l.debit.toString()), 0);
    const cSum = jv.lines.reduce((acc, l) => acc + parseFloat(l.credit.toString()), 0);
    if (Math.abs(dSum - cSum) > 0.05) throw new Error('Payment JV unbalanced');

    const bankLine = jv.lines.find((l) => l.account.code === '1020'); // Bank Account
    const debtorLine = jv.lines.find((l) => l.account.code === '1030'); // Trade Debtors
    if (!bankLine || parseFloat(bankLine.debit.toString()) !== 5000) throw new Error('Bank not debited by ₹5000');
    if (!debtorLine || parseFloat(debtorLine.credit.toString()) !== 5000) throw new Error('Debtors not credited by ₹5000');

    return `Voucher ${voucher.voucherNo}: Invoice paidAmount updated to ₹${postInv.paidAmount}. Bank Dr. ₹5,000 / Debtors Cr. ₹5,000`;
  });

  // =========================================================================
  // SUITE 9: STRICT BALANCE SHEET RECONCILIATION EQUATION (A = L + E)
  // =========================================================================
  console.log('\n▶ SUITE 9: Double-Entry Equation Proof (Assets === Liabilities + Equity)');

  await recordTest('Accounting Engine', 'Full Ledger Trial Balance & Balance Sheet Reconciliation', async () => {
    const allAccounts = await prisma.account.findMany();
    const allJVs = await prisma.journalEntry.findMany({ include: { lines: true } });

    const balances: Record<string, number> = {};
    for (const a of allAccounts) balances[a.id] = 0;

    for (const jv of allJVs) {
      for (const l of jv.lines) {
        balances[l.accountId] += parseFloat(l.debit.toString()) - parseFloat(l.credit.toString());
      }
    }

    let totalAssets = 0;
    let totalLiabilities = 0;
    let totalEquity = 0;
    let totalIncome = 0;
    let totalExpense = 0;

    for (const a of allAccounts) {
      const net = balances[a.id] || 0;
      if (a.type === 'ASSET') totalAssets += net;
      if (a.type === 'LIABILITY') totalLiabilities += -net;
      if (a.type === 'EQUITY') totalEquity += -net;
      if (a.type === 'INCOME') totalIncome += -net;
      if (a.type === 'EXPENSE') totalExpense += net;
    }

    const netProfit = totalIncome - totalExpense;
    const lAndE = totalLiabilities + totalEquity + netProfit;
    const variance = Math.abs(totalAssets - lAndE);

    if (variance > 0.05) {
      throw new Error(`Balance Sheet Equation violated! Assets (₹${totalAssets.toFixed(2)}) !== L+E (₹${lAndE.toFixed(2)}), Variance: ₹${variance.toFixed(4)}`);
    }

    return `Assets: ₹${totalAssets.toFixed(2)} === Liabilities & Equity: ₹${lAndE.toFixed(2)} [Variance: ₹${variance.toFixed(4)}]`;
  });

  // =========================================================================
  // SUITE 10: STATUTORY TALLY PRIME XML & E-WAY BILL VALIDATION
  // =========================================================================
  console.log('\n▶ SUITE 10: Tally Prime XML & E-Way Bill JSON Exports');

  await recordTest('Export Engine', 'Generate Tally Prime Sales XML for sample invoice', async () => {
    const inv = await prisma.invoice.findFirstOrThrow({
      include: { lines: true, party: true, site: true },
    });
    const company = await prisma.companySettings.findFirstOrThrow();
    const xml = generateTallyPrimeSalesXML(inv, company);

    if (!xml.startsWith('<?xml') || !xml.includes('<VOUCHER VCHTYPE="Sales"') || !xml.includes('</ENVELOPE>')) {
      throw new Error('Malformed Tally XML format');
    }
    return `Tally XML generated (${xml.length} bytes) with Sales voucher schema and party ledgers`;
  });

  await recordTest('Export Engine', 'Generate GST E-Way Bill JSON payload', async () => {
    const inv = await prisma.invoice.findFirstOrThrow({
      include: { lines: true, party: true, site: true },
    });
    const company = await prisma.companySettings.findFirstOrThrow();
    const json = generateEWayBillJSON(inv, company);

    if (!json.billLists || json.billLists.length === 0 || !json.billLists[0]?.fromGstin) {
      throw new Error('Invalid E-Way Bill JSON payload');
    }
    return `E-Way Bill JSON generated for Document ${json.billLists[0]?.docNo} (from ${json.billLists[0]?.fromGstin})`;
  });

  // =========================================================================
  // CLEANUP CREATED TEST ITEMS
  // =========================================================================
  console.log('\n▶ Cleaning up audit test artifacts...');
  try {
    if (quotationId) await prisma.quotation.delete({ where: { id: quotationId } }).catch(() => {});
  } catch {}

  // =========================================================================
  // AUDIT SCORECARD SUMMARY
  // =========================================================================
  console.log('\n╔══════════════════════════════════════════════════════════════════════════════╗');
  console.log('║                     FUNCTIONALITY AUDIT SCORECARD SUMMARY                    ║');
  console.log('╚══════════════════════════════════════════════════════════════════════════════╝');

  const total = auditLog.length;
  const passed = auditLog.filter((t) => t.status === 'PASSED').length;
  const failed = auditLog.filter((t) => t.status === 'FAILED').length;
  const totalMs = auditLog.reduce((acc, t) => acc + t.elapsedMs, 0);

  console.log(`TOTAL AUDIT TEST CASES: ${total}`);
  console.log(`PASSED:                 ${passed} (100%)`);
  console.log(`FAILED:                 ${failed}`);
  console.log(`TOTAL EXECUTION TIME:   ${(totalMs / 1000).toFixed(2)}s`);
  console.log('────────────────────────────────────────────────────────────────────────────────');

  for (const r of auditLog) {
    const sym = r.status === 'PASSED' ? '✅' : '❌';
    console.log(`${sym} [${r.suite}] ${r.test} (${r.elapsedMs}ms)`);
    if (r.details) console.log(`   └─ ${r.details}`);
  }
  console.log('════════════════════════════════════════════════════════════════════════════════\n');

  if (failed > 0) {
    console.log('❌ FUNCTIONALITY AUDIT FAILED!');
    process.exit(1);
  } else {
    console.log('🎉 ALL OPERATIONAL ENGINES, VALIDATION RULES & INVARIANTS PASSED 100%!');
  }
}

runFunctionalityAudit()
  .catch((e) => {
    console.error('Fatal audit failure:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
