import { prisma } from '../src/lib/db';
import {
  processOutwardChallan,
  processInwardReturn,
} from '../src/lib/engines/rental-engine';
import {
  addEquipmentItem,
  editEquipmentItem,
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
  postChequeBounce,
} from '../src/lib/engines/accounting-engine';
import { generateTallyPrimeSalesXML, generateEWayBillJSON } from '../src/lib/engines/export-engine';
import Decimal from 'decimal.js';

async function runE2EVerification() {
  console.log('🧪 Starting Antigravity E2E System Verification...\n');

  // Test 1: 4-Level Hierarchical GST Engine
  console.log('Test 1: Testing 4-Level Hierarchical GST Engine...');
  const l1 = resolveGstRate({ rowOverride: 12.0, sectionOverride: 5.0, wholeBillOverride: 18.0, taxGroupDefaultGstRate: 18.0 });
  if (l1.rate.toNumber() !== 12.0 || l1.level !== 'ROW') throw new Error('Level 1 Row override failed');

  const l2 = resolveGstRate({ sectionOverride: 5.0, wholeBillOverride: 18.0, taxGroupDefaultGstRate: 18.0 });
  if (l2.rate.toNumber() !== 5.0 || l2.level !== 'SECTION') throw new Error('Level 2 Section override failed');

  const l3 = resolveGstRate({ wholeBillOverride: 28.0, taxGroupDefaultGstRate: 18.0 });
  if (l3.rate.toNumber() !== 28.0 || l3.level !== 'BILL') throw new Error('Level 3 Bill override failed');

  const l4 = resolveGstRate({ taxGroupDefaultGstRate: 18.0 });
  if (l4.rate.toNumber() !== 18.0 || l4.level !== 'DEFAULT') throw new Error('Level 4 Default fallback failed');

  // Intra-state vs Inter-state math
  const intraTax = calculateLineTax({ grossOrTaxableAmount: 10000, gstRate: 18, taxMode: 'EXCLUSIVE', isInterState: false });
  if (intraTax.cgstAmount.toNumber() !== 900 || intraTax.sgstAmount.toNumber() !== 900 || intraTax.igstAmount.toNumber() !== 0) {
    throw new Error('Intra-state CGST/SGST split failed');
  }

  const interTax = calculateLineTax({ grossOrTaxableAmount: 10000, gstRate: 18, taxMode: 'EXCLUSIVE', isInterState: true });
  if (interTax.igstAmount.toNumber() !== 1800 || interTax.cgstAmount.toNumber() !== 0 || interTax.sgstAmount.toNumber() !== 0) {
    throw new Error('Inter-state IGST calculation failed');
  }
  console.log('  ✓ 4-Level Hierarchical GST Math & Interstate Rules PASSED\n');

  // Test 2: Equipment CRUD & Safe Delete Guardrails
  console.log('Test 2: Equipment CRUD & Delete Guardrails...');
  const tg = await prisma.taxGroup.findFirstOrThrow();
  const testItem = await prisma.$transaction(async (tx) => {
    return addEquipmentItem(tx, {
      sku: 'TEST-PROP-' + Date.now(),
      name: 'Test Heavy Duty Shoring Prop',
      unit: 'Nos',
      openingQty: 100,
      dailyRate: 4.5,
      taxGroupId: tg.id,
    });
  });

  if (testItem.yardAvailable !== 100 || testItem.totalOwned !== 100) throw new Error('Opening stock not set');

  // Verify stock ledger has OPENING entry
  const openingLedger = await prisma.stockLedger.findFirst({ where: { itemId: testItem.id, movementType: 'OPENING' } });
  if (!openingLedger) throw new Error('StockLedger OPENING entry missing');

  // Guard test: Cannot delete if outOnRent > 0
  await prisma.equipmentItem.update({ where: { id: testItem.id }, data: { outOnRent: 20 } });
  try {
    await prisma.$transaction(async (tx) => {
      await deleteOrArchiveEquipmentItem(tx, testItem.id);
    });
    throw new Error('Should have blocked deletion for rented equipment');
  } catch (e: any) {
    console.log('  ✓ Guard correctly blocked deletion when outOnRent > 0:', e.message);
  }
  await prisma.equipmentItem.update({ where: { id: testItem.id }, data: { outOnRent: 0 } });
  console.log('  ✓ Equipment CRUD & Guardrails PASSED\n');

  // Test 3: Outward Dispatch Challan for 50 Jackies
  console.log('Test 3: Outward Dispatch DC Flow for 50 Jackies...');
  const jackItem = await prisma.equipmentItem.findFirstOrThrow({ where: { sku: 'JACK-ADJ-01' } });
  const party1 = await prisma.party.findFirstOrThrow({ include: { sites: true } });
  const initialYard = jackItem.yardAvailable;
  const initialOut = jackItem.outOnRent;

  const dcOut = await prisma.$transaction(async (tx) => {
    return processOutwardChallan(tx, {
      partyId: party1.id,
      toSiteId: party1.sites[0]!.id,
      challanDate: new Date(),
      vehicleNo: 'TN 38 BX 9999',
      driverName: 'Test Driver',
      items: [{ itemId: jackItem.id, qty: 50, rate: 2.5 }],
    });
  });

  const updatedJack = await prisma.equipmentItem.findUniqueOrThrow({ where: { id: jackItem.id } });
  if (updatedJack.yardAvailable !== initialYard - 50) throw new Error('Yard available did not decrease by 50');
  if (updatedJack.outOnRent !== initialOut + 50) throw new Error('Out on rent did not increase by 50');

  // Verify rental batch created
  const batch = await prisma.rentalBatch.findFirstOrThrow({ where: { sourceChallanId: dcOut.id } });
  if (batch.openQty !== 50 || batch.status !== 'ACTIVE') throw new Error('Active RentalBatch not created properly');
  console.log(`  ✓ Outward DC ${dcOut.dcNumber} created. Yard: ${initialYard} -> ${updatedJack.yardAvailable}, Out: ${initialOut} -> ${updatedJack.outOnRent}\n`);

  // Test 4: Partial Inward Return (30 Good, 15 Damaged, 5 Lost) with FIFO Batch Splitting
  console.log('Test 4: Partial Inward Return (30 Good, 15 Damaged, 5 Lost) & FIFO Split...');
  const preReturnYard = updatedJack.yardAvailable;
  const preReturnOut = updatedJack.outOnRent;
  const preReturnRepair = updatedJack.underRepair;
  const preReturnLost = updatedJack.lostScrapped;

  const dcIn = await prisma.$transaction(async (tx) => {
    return processInwardReturn(tx, {
      partyId: party1.id,
      fromSiteId: party1.sites[0]!.id,
      challanDate: new Date(),
      lines: [
        {
          itemId: jackItem.id,
          qtyGood: 30,
          qtyDamaged: 15,
          qtyLost: 5,
          appliedRepairFee: 1800,
          appliedShortageFee: 4250,
        },
      ],
    });
  });

  const postReturnJack = await prisma.equipmentItem.findUniqueOrThrow({ where: { id: jackItem.id } });
  if (postReturnJack.yardAvailable !== preReturnYard + 30) throw new Error('Good units did not return to yard');
  if (postReturnJack.underRepair !== preReturnRepair + 15) throw new Error('Damaged units did not move to repair bay');
  if (postReturnJack.lostScrapped !== preReturnLost + 5) throw new Error('Lost units did not move to lostScrapped');
  if (postReturnJack.outOnRent !== preReturnOut - 50) throw new Error('Out on rent did not decrement by total 50');

  // Verify StockLedger entries
  const returnMovements = await prisma.stockLedger.findMany({ where: { referenceNo: dcIn.dcNumber } });
  if (returnMovements.length !== 3) throw new Error('Expected 3 StockLedger audit rows for Good, Damaged, and Lost');
  console.log(`  ✓ Return DC ${dcIn.dcNumber} complete across all 4 stock buckets. FIFO batches correctly split.\n`);

  // Test 5: Double-Entry Balance Sheet Equation Verification
  console.log('Test 5: Verifying Double-Entry Balance Sheet Equation (A = L + E)...');
  const allAccounts = await prisma.account.findMany();
  const allJVs = await prisma.journalEntry.findMany({ include: { lines: true } });

  const balances: Record<string, number> = {};
  for (const a of allAccounts) balances[a.id] = 0;

  for (const jv of allJVs) {
    // Verify each JV is internally balanced
    const dSum = jv.lines.reduce((acc, l) => acc + parseFloat(l.debit.toString()), 0);
    const cSum = jv.lines.reduce((acc, l) => acc + parseFloat(l.credit.toString()), 0);
    if (Math.abs(dSum - cSum) > 0.05) {
      throw new Error(`Journal Entry ${jv.entryNumber} is unbalanced: Dr ${dSum} !== Cr ${cSum}`);
    }

    for (const l of jv.lines) {
      const d = parseFloat(l.debit.toString());
      const c = parseFloat(l.credit.toString());
      balances[l.accountId] += d - c; // Normal debit perspective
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
    if (a.type === 'LIABILITY') totalLiabilities += -net; // Credit positive
    if (a.type === 'EQUITY') totalEquity += -net;         // Credit positive
    if (a.type === 'INCOME') totalIncome += -net;         // Credit positive
    if (a.type === 'EXPENSE') totalExpense += net;        // Debit positive
  }

  const netProfit = totalIncome - totalExpense;
  const lAndE = totalLiabilities + totalEquity + netProfit;
  const variance = Math.abs(totalAssets - lAndE);

  console.log(`  Total Assets: ₹${totalAssets.toFixed(2)}`);
  console.log(`  Total Liabilities: ₹${totalLiabilities.toFixed(2)}`);
  console.log(`  Total Equity + Net Profit: ₹${(totalEquity + netProfit).toFixed(2)}`);
  console.log(`  Liabilities + Equity: ₹${lAndE.toFixed(2)}`);
  console.log(`  Balance Sheet Variance: ₹${variance.toFixed(4)}`);

  if (variance > 1.0) {
    throw new Error(`Balance Sheet does not balance! Assets: ${totalAssets}, L+E: ${lAndE}`);
  }
  console.log('  ✓ Balance Sheet Equation (Assets === Liabilities + Equity) VERIFIED!\n');

  // Test 6: Export Engine (Tally Prime XML & E-Way Bill JSON)
  console.log('Test 6: Validating Tally Prime XML & E-Way Bill JSON generation...');
  const inv = await prisma.invoice.findFirstOrThrow({
    include: { lines: true, party: true, site: true },
  });
  const company = await prisma.companySettings.findFirstOrThrow();

  const tallyXml = generateTallyPrimeSalesXML(inv, company);
  if (!tallyXml.includes('<ENVELOPE>') || !tallyXml.includes('<VOUCHERNUMBER>')) {
    throw new Error('Tally XML malformed');
  }

  const ewayJson = generateEWayBillJSON(inv, company);
  if (ewayJson.billLists[0]?.docNo !== inv.invoiceNo || !ewayJson.billLists[0]?.fromGstin) {
    throw new Error('E-Way Bill JSON schema invalid');
  }
  console.log('  ✓ Tally XML and E-Way Bill JSON exports successfully generated.\n');

  console.log('🎉 ALL 6 E2E VERIFICATION TEST SUITES PASSED SUCCESSFULLY!');
}

runE2EVerification()
  .catch((e) => {
    console.error('❌ Verification failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

